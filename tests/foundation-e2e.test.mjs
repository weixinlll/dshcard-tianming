import test from 'node:test';
import assert from 'node:assert/strict';
import { readFile } from 'node:fs/promises';
import { resolve, dirname } from 'node:path';
import { fileURLToPath } from 'node:url';

import { apply as applyDshPlugin } from '../src/host/dsh-plugin-index.mjs';
import { createTianmingUi } from '../src/ui/app.mjs';
import { V4_SCREENS, V4_ART_ASSETS, createPlayerIntent } from '../src/ui/contracts.mjs';
import { buildDshCard, compileDshClientBundle, UI_BUNDLE_ORDER } from '../build.mjs';
import { readZipEntries } from '../lib/zip-entries.mjs';
import { startDevServer } from '../scripts/dev-server.mjs';

const here = dirname(fileURLToPath(import.meta.url));

function createHeadlessReact() {
  return {
    Fragment: Symbol('Fragment'),
    createElement(type, props, ...children) {
      if (typeof type === 'function') {
        return type({ ...(props || {}), children });
      }
      return { type, props: props || {}, children };
    },
    useState(init) {
      const val = typeof init === 'function' ? init() : init;
      return [val, () => {}];
    },
    useRef(init) {
      return { current: init };
    },
    useMemo(factory) {
      return factory();
    },
    useCallback(fn) {
      return fn;
    },
    useEffect() {},
    useLayoutEffect() {},
  };
}

test('Foundation E2E 1: DSH Plugin registers gameMode, enforces intra-month turnEnd:false and month-end turnEnd:true', async () => {
  let registeredMode = null;
  const handlers = new Map();
  let bgDisabled = false;

  const mockCtx = {
    tavern: {
      capabilities: { gameMode: 1, hostBehavior: 1, gameModeAgentConversation: 1 },
      hostBehavior({ backgroundAgents }) {
        if (backgroundAgents === false) bgDisabled = true;
      },
      gameMode(spec) {
        registeredMode = spec;
      },
      handle(name, fn) {
        handlers.set(name, fn);
      },
    },
  };

  applyDshPlugin(mockCtx);
  assert.ok(bgDisabled, 'Should disable unrelated host backgroundAgents during gameMode');
  assert.equal(registeredMode.name, 'imperial-chronicle');
  assert.ok(handlers.has('dsh-card-tianming:preview-edict'));

  // 1. Auto-create with null input enters 'setup' phase
  const created = await registeredMode.create({ gameId: 'g1', input: null });
  let state = created.state;
  assert.equal(state.meta.turnPhase, 'setup');

  // 2. Inaugurate Historical Chongzhen 1627 scenario (turnEnd: false)
  const step1 = await registeredMode.advance({
    gameId: 'g1',
    state,
    input: createPlayerIntent('SELECT_SCENARIO', { mode: 'historical', seed: 20261225 }),
  });
  assert.equal(step1.turnEnd, false);
  state = step1.state;
  assert.equal(state.meta.turnPhase, 'court');
  assert.equal(state.calendar.dynastyName, '大明');
  assert.equal(state.court.pendingMemorials.length, 3);

  // 3. Red-ink rescript on first memorial (transfers 200,000 inner treasury silver) -> turnEnd: false
  const firstMem = state.court.pendingMemorials[0];
  const step2 = await registeredMode.advance({
    gameId: 'g1',
    state,
    input: createPlayerIntent('RESOLVE_MEMORIAL_OPTION', {
      memorialId: firstMem.id,
      optionId: firstMem.options[0].id,
    }),
  });
  assert.equal(step2.turnEnd, false);
  state = step2.state;
  assert.equal(state.court.pendingMemorials.length, 2);
  assert.equal(state.fiscal.innerTreasury, 650000);

  // 4. Freeform imperial decree (offline fallback: start kaocheng reform & open sea trade) -> turnEnd: false
  const text = '着即重开考成法，并准月港开海通商';
  const preview = await handlers.get('dsh-card-tianming:preview-edict')({ text, perceivedView: registeredMode.project({ state }) });
  assert.equal(preview.status, '待核验');
  const step3 = await registeredMode.advance({
    gameId: 'g1',
    state,
    input: createPlayerIntent('FREEFORM_EDICT', { text, planId: preview.planId }),
  });
  assert.equal(step3.turnEnd, false);
  state = step3.state;
  assert.equal(state.fiscal.reforms.kaocheng.progress, 34);
  assert.equal(state.diplomacy.seaBanPolicy, 'licensed_trade');

  // 5. Warm Pavilion Audience dialogue -> turnEnd: false & appends stable lines to projection
  const step4 = await registeredMode.advance({
    gameId: 'g1',
    state,
    input: createPlayerIntent('AUDIENCE_SPEAK', {
      subjectKind: 'minister',
      subjectId: 'm_bi_ziyan',
      text: '太仓钱粮可足支应辽东否？',
    }),
  });
  assert.equal(step4.turnEnd, false);
  state = step4.state;
  const projectedBeforeEnd = registeredMode.project({ state });
  assert.ok(projectedBeforeEnd.stageView.lines.length >= 3);
  assert.equal(projectedBeforeEnd.fiscalView.treasuryTrue, undefined, 'Truth treasuryTrue must NEVER leak into PerceivedView');

  // 6. End Month -> runs 12-phase deterministic settlement and returns turnEnd: true!
  const step5 = await registeredMode.advance({
    gameId: 'g1',
    state,
    input: createPlayerIntent('END_MONTH'),
  });
  assert.equal(step5.turnEnd, true);
  assert.equal(step5.state.meta.turn, 2);
  assert.equal(step5.state.calendar.month, 12);
  assert.equal(step5.state.fiscal.reforms.kaocheng.progress, 68);
});

test('Foundation E2E 2: Custom Fictional Dynasty Generator is deterministic and preserves outer-court <-> harem clan linkage', async () => {
  let registeredMode = null;
  applyDshPlugin({
    tavern: {
      capabilities: { gameMode: 1 },
      gameMode(spec) {
        registeredMode = spec;
      },
      handle() {},
    },
  });

  const customInput = {
    mode: 'custom',
    dynastyName: '大宸',
    eraName: '永昌',
    emperorName: '萧景琰',
    sealText: '受命于天永昌大宸',
    startYear: 1588,
    difficulty: 'balanced',
    seed: 88881588,
  };

  const a = await registeredMode.create({ input: customInput });
  const b = await registeredMode.create({ input: customInput });
  assert.notEqual(a.state.meta.reignId, b.state.meta.reignId);
  assert.deepEqual(a.state, { ...b.state, meta: { ...b.state.meta, reignId: a.state.meta.reignId } },
    'Same seed must reproduce the world independently of the host conversation namespace');
  assert.equal(a.state.calendar.dynastyName, '大宸');
  assert.equal(a.state.meta.sealText, '受命于天永昌大宸');

  // Punish custom Consort-Kin Marquis -> verify Empress favor drops at month-end without sibling imports!
  const initialEmpressFavor = a.state.harem.consorts.c_custom_empress.favor;
  const punished = await registeredMode.advance({
    state: a.state,
    input: createPlayerIntent('EXECUTE_OPS', {
      ops: [{ type: 'PUNISH_MINISTER', ministerId: 'm_custom_kin', severity: 'imprisoned' }],
    }),
  });
  const settled = await registeredMode.advance({
    state: punished.state,
    input: createPlayerIntent('END_MONTH'),
  });
  assert.ok(
    settled.state.harem.consorts.c_custom_empress.favor < initialEmpressFavor,
    'Custom dynasty Empress must react to her outer-court clan kin imprisonment via FactEvent bus'
  );
});

test('Foundation E2E 3: Headless UI renders Setup, all 10 Song-Ming Workspaces, and DSH Stage Lease cleanly', async () => {
  const React = createHeadlessReact();
  const ui = createTianmingUi({ React });

  let registeredMode = null;
  applyDshPlugin({
    tavern: {
      capabilities: { gameMode: 1 },
      gameMode(spec) {
        registeredMode = spec;
      },
      handle() {},
    },
  });

  const { state } = await registeredMode.create({ input: { mode: 'historical', seed: 20261225 } });
  const perceived = registeredMode.project({ state });

  // Render root surface across default state
  const vnode = ui.ChronicleMainSurface({
    gameId: 'test-ui',
    data: perceived,
    busy: false,
    advance: async () => true,
  });
  assert.equal(vnode.type, 'main');

  // Render every single one of the 10 modular workspaces with atmosphereFx & audio headless check
  const { createImperialAudioEngine } = await import('../src/ui/audio/imperial-audio.mjs');
  const audio = createImperialAudioEngine();
  audio.setSceneMood('map');
  audio.playSfx('seal');
  audio.toggleMute();
  assert.equal(audio.isMuted(), true);
  audio.dispose();

  const { createAtmosphereFx } = await import('../src/ui/components/atmosphere-fx.mjs');
  const { createChroniclePrimitives } = await import('../src/ui/components/primitives.mjs');
  const { createInkMapCanvas } = await import('../src/ui/components/ink-map-canvas.mjs');
  const { createWorkspaceScreens } = await import('../src/ui/screens/workspace-screens.mjs');
  const atmosphereFx = createAtmosphereFx({ React });
  const primitives = createChroniclePrimitives({ React });
  const resolveAssetUrl = rel => (rel ? `/assets/art/${rel}` : '');
  const InkEmpireMap = createInkMapCanvas({ React, primitives, atmosphereFx, resolveAssetUrl, playSfx: () => {} });
  const workspaces = createWorkspaceScreens({
    React,
    primitives,
    atmosphereFx,
    InkEmpireMap,
    resolveAssetUrl,
    playSfx: () => {},
  });

  for (const [screenId, ScreenComp] of Object.entries(workspaces)) {
    const rendered = ScreenComp({
      data: perceived,
      busy: false,
      onIntent: async () => true,
      onNavigate: () => {},
      onReturnMap: () => {},
      resolveAssetUrl,
      playSfx: () => {},
      onPreviewFreeform: async () => ({ ops: [], receipts: [] }),
    });
    assert.ok(rendered, `Workspace ${screenId} must render a valid element tree`);
  }

  const stageOverlayScene = ui.stage.scene({
    gameId: 'test-ui',
    data: perceived,
    advance: async () => true,
  });
  assert.equal(stageOverlayScene.overlay, true);
  assert.ok(Array.isArray(stageOverlayScene.lines));
});

test('Foundation E2E 4: .dshcard builder packages valid archive and client.js executes in DSH ModuleLoader', async () => {
  const clientCode = await compileDshClientBundle();
  for (const rel of UI_BUNDLE_ORDER) {
    assert.ok(clientCode.includes(`// --- ${rel} ---`), `DSH client bundle must include ${rel}`);
  }
  assert.ok(clientCode.includes("hostUi.assetUrl('art/' + clean)"), 'DSH client bundle must inject hostUi.assetUrl');

  let loadedModule = null;
  const mockWindow = {
    __ModuleLoader__: {
      load(def) {
        loadedModule = def;
      },
    },
  };
  new Function('window', clientCode)(mockWindow);
  assert.equal(loadedModule.id, 'dsh-card-tianming');

  // Verify stage-capable host registration & assetUrl wiring
  const registeredViews = [];
  const requestedAssets = [];
  const pluginClient = loadedModule.factory(modName => {
    if (modName === 'react') return createHeadlessReact();
    if (modName === 'react-dom') return { createPortal: child => child };
    throw new Error(`Unexpected require: ${modName}`);
  });
  pluginClient.apply({
    tavernUi: {
      assetUrl: p => {
        requestedAssets.push(p);
        return `/plugin-assets/${p}`;
      },
      callHost: async () => ({ ops: [], receipts: [] }),
      registerGameModeView(view) {
        // Touch view.stage getter like a stage-capable DSH host
        void view.stage;
        registeredViews.push(view);
        return () => {};
      },
    },
  });
  assert.equal(registeredViews.length, 1);
  assert.equal(registeredViews[0].presentation, 'stage');
  assert.equal(registeredViews[0].name, 'imperial-chronicle');

  // Exercise the distributable archive, including portraits chosen by the scenario data.
  const outFile = resolve(here, '../dist/tianming-shanhe.dshcard');
  const buildInfo = await buildDshCard({ outputPath: outFile });
  assert.ok(buildInfo.byteLength > 1500000 && buildInfo.byteLength <= 20_000_000);
  assert.ok(buildInfo.artCount >= 37, `Expected at least 37 art plates (incl. 10 RGBA sprites), got ${buildInfo.artCount}`);

  const zipBytes = await readFile(outFile);
  const entries = readZipEntries(zipBytes);
  const cardJson = JSON.parse(entries.get('card.json').toString('utf8'));
  const dshJson = JSON.parse(entries.get('dsh.json').toString('utf8'));
  assert.equal(cardJson.spec, 'chara_card_v3');
  assert.equal(cardJson.data.extensions.dsh_tavern.gameMode, 'dsh-card-tianming:imperial-chronicle');
  assert.equal(dshJson.format, 'dshcard');
  assert.equal(dshJson.formatVersion, 1);
  assert.equal(dshJson.requires.tavernApi, 8);
  assert.ok(entries.has('assets/icon/images/main.jpg'));
  assert.ok(entries.has('plugins/dsh-card-tianming/index.mjs'));
  assert.ok(entries.has('plugins/dsh-card-tianming/client.js'));
  const allArtFiles = [
    ...Object.values(V4_ART_ASSETS.backgrounds),
    ...Object.values(V4_ART_ASSETS.portraits),
    ...Object.values(V4_ART_ASSETS.sprites || {}),
    ...[
      'hai_rui', 'yansong', 'xia_yan', 'xujie', 'yudayou', 'jiajing', 'taozhongwen',
      'fanghuanghou', 'shufei', 'chongzhen', 'yuan_chonghuan', 'xu_guangqi', 'wang_chengen',
      'lubing', 'yanshifan', 'lishengliang', 'zhangjun', 'zhangsiwei', 'bi_ziyan', 'huzongxian',
    ].map(key => 'sprite_' + key + '.webp'),
  ];
  assert.ok(allArtFiles.length >= 37, `Expected V4_ART_ASSETS to register >= 37 art files, got ${allArtFiles.length}`);
  for (const artFile of allArtFiles) {
    assert.ok(
      entries.has(`plugins/dsh-card-tianming/assets/art/${artFile}`),
      `Missing packaged art plate: plugins/dsh-card-tianming/assets/art/${artFile}`
    );
  }
});

test('Foundation E2E 5: Standalone local dev-server opens straight into Ink Map, serves safe /assets/*, preview, advance, and undo/redo', async () => {
  const srv = await startDevServer({ port: 0 });
  try {
    const htmlRes = await fetch(`${srv.url}/`);
    assert.equal(htmlRes.status, 200);
    const html = await htmlRes.text();
    assert.ok(html.includes('天命·山河'));
    assert.ok(html.includes('resolveAssetUrl'));

    // Security check: path traversal on /assets/ must be rejected (403 or 404)
    const traversalRes = await fetch(`${srv.url}/assets/../package.json`);
    assert.ok(traversalRes.status === 403 || traversalRes.status === 404);
    const encodedTraversalRes = await fetch(`${srv.url}/assets/art/%2e%2e%2f%2e%2e%2fpackage.json`);
    assert.equal(encodedTraversalRes.status, 403);

    // Valid art asset returns image/jpeg + strong cache headers + 304 ETag
    const artRes = await fetch(`${srv.url}/assets/art/bg_01_ink_map.jpg`);
    assert.equal(artRes.status, 200);
    assert.equal(artRes.headers.get('content-type'), 'image/jpeg');
    assert.ok(artRes.headers.get('cache-control')?.includes('max-age='));
    const etag = artRes.headers.get('etag');
    assert.ok(etag);
    const artBytes = await artRes.arrayBuffer();
    assert.ok(artBytes.byteLength > 50000);
    const cachedRes = await fetch(`${srv.url}/assets/art/bg_01_ink_map.jpg`, {
      headers: { 'If-None-Match': etag },
    });
    assert.equal(cachedRes.status, 304);

    // Default first-frame lands directly in Historical Chongzhen 1627 court/map phase
    const stateRes = await fetch(`${srv.url}/api/state`);
    const initJson = await stateRes.json();
    assert.equal(initJson.ok, true);
    assert.equal(initJson.data.meta.turnPhase, 'court');
    assert.equal(initJson.data.calendar.dynastyName, '大明');

    // Re-inaugurate historical scenario explicitly (resets checkpoint cleanly)
    const startRes = await fetch(`${srv.url}/api/advance`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({
        intent: createPlayerIntent('SELECT_SCENARIO', { mode: 'historical', seed: 20261225 }),
      }),
    });
    const started = await startRes.json();
    assert.equal(started.ok, true);
    assert.equal(started.data.meta.turnPhase, 'court');

    // Preview freeform edict
    const prevRes = await fetch(`${srv.url}/api/preview`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ text: '发内帑二十万两' }),
    });
    const prevJson = await prevRes.json();
    assert.equal(prevJson.ok, true);
    assert.equal(prevJson.receipts[0].status, 'feasible');

    // Advance monthly turn -> creates undo checkpoint
    const endRes = await fetch(`${srv.url}/api/advance`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ intent: createPlayerIntent('END_MONTH') }),
    });
    const ended = await endRes.json();
    assert.equal(ended.turnEnd, true);
    assert.equal(ended.canUndo, true);
    assert.equal(ended.data.calendar.month, 12);

    // Undo back to month 11
    const undoRes = await fetch(`${srv.url}/api/undo`, { method: 'POST', headers: { 'Content-Type': 'application/json' }, body: '{}' });
    const undone = await undoRes.json();
    assert.equal(undone.data.calendar.month, 11);
  } finally {
    await new Promise(r => srv.server.close(r));
  }
});
