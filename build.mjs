import { mkdir, readFile, readdir, stat, writeFile } from 'node:fs/promises';
import { dirname, join, resolve } from 'node:path';
import { fileURLToPath } from 'node:url';
import { pluginManifestProblem } from './lib/plugin-manifest.mjs';
import { writeZipEntries, readZipEntries } from './lib/zip-entries.mjs';
import { GAME_MODE_NAME, PLUGIN_PACKAGE_NAME } from './src/host/game-mode-controller.mjs';

const here = dirname(fileURLToPath(import.meta.url));

export const UI_BUNDLE_ORDER = [
  'src/ui/contracts.mjs',
  'src/ui/theme/chronicle-styles.mjs',
  'src/ui/audio/imperial-score.mjs',
  'src/ui/audio/imperial-audio.mjs',
  'src/ui/components/atmosphere-fx.mjs',
  'src/ui/components/plum-policy-tree.mjs',
  'src/ui/map-engine/world-geo-data.mjs',
  'src/ui/map-engine/frontier-relief.mjs',
  'src/ui/map-engine/parchment-renderer.mjs',
  'src/ui/components/dispatch-council.mjs',
  'src/ui/components/envoy-routes.mjs',
  'src/ui/components/world-map-stage.mjs',
  'src/ui/components/primitives.mjs',
  'src/kernel/action-cost.mjs',
  'src/kernel/weekly-actions.mjs',
  'src/kernel/reign-finance.mjs',
  'src/kernel/monthly-budget.mjs',
  'src/kernel/order-terms.mjs',
  'src/ui/components/confirm-order.mjs',
  'src/ui/components/reply-tray.mjs',
  'src/ui/components/first-week.mjs',
  'src/ui/components/walkthrough-steps.mjs',
  'src/ui/components/walkthrough.mjs',
  'src/ui/components/play-guide.mjs',
  'src/ui/components/ai-settings.mjs',
  'src/ui/theme/ceremony-style.mjs',
  'src/ui/components/selection-ceremony.mjs',
  'src/ui/components/ink-map-canvas.mjs',
  'src/ui/screens/historical-council.mjs',
  'src/ui/screens/setup-lobby.mjs',
  'src/ui/theme/desk-style.mjs',
  'src/ui/theme/throne-style.mjs',
  'src/ui/theme/offices-style.mjs',
  'src/ui/theme/debate-style.mjs',
  'src/ui/screens/desk-and-court-data.mjs',
  'src/ui/screens/memorial-desk.mjs',
  'src/ui/screens/court-scroll.mjs',
  'src/ui/components/court-floor.mjs',
  'src/ui/screens/morning-court.mjs',
  'src/ui/screens/desk-and-court.mjs',
  'src/ui/theme/reforms-style.mjs',
  'src/ui/theme/shadow-style.mjs',
  'src/ui/screens/fiscal-and-shadow-data.mjs',
  'src/ui/screens/plum-reform.mjs',
  'src/ui/screens/jinyiwei-web.mjs',
  'src/ui/screens/fiscal-and-shadow.mjs',
  'src/ui/theme/audience-style.mjs',
  'src/ui/theme/harem-style.mjs',
  'src/ui/theme/war-style.mjs',
  'src/ui/theme/records-style.mjs',
  'src/ui/screens/palace-war-chronicle-data.mjs',
  'src/ui/screens/warm-pavilion.mjs',
  'src/ui/components/palace-invitation.mjs',
  'src/ui/screens/harem-jade.mjs',
  'src/ui/screens/frontier-war.mjs',
  'src/ui/screens/veritable-record.mjs',
  'src/ui/screens/palace-war-chronicle.mjs',
  'src/ui/theme/residence-style.mjs',
  'src/ui/theme/hub-style.mjs',
  'src/ui/theme/theater-style.mjs',
  'src/ui/screens/emperor-life-theater-data.mjs',
  'src/ui/components/emperor-life-timeline.mjs',
  'src/ui/screens/emperor-panel.mjs',
  'src/ui/screens/palace-destinations.mjs',
  'src/ui/screens/palace-hub.mjs',
  'src/ui/screens/ai-theater.mjs',
  'src/ui/screens/emperor-life-theater.mjs',
  'src/ui/screens/workspace-screens.mjs',
  'src/ui/stage-adapter.mjs',
  'src/ui/app.mjs',
];

function stripEsmSyntax(source) {
  return source
    .replace(/^\s*import\s+['"][^'"]+['"];?\s*$/gm, '')
    .replace(/^\s*import\s+[^;]*?\s+from\s+['"][^'"]+['"];?\s*$/gm, '')
    .replace(/^\s*export\s+\{[^}]*\}(?:\s+from\s+['"][^'"]+['"])?;?\s*$/gm, '')
    .replace(/^\s*export\s+(?=(?:const|let|var|function|async\s+function|class)\b)/gm, '');
}

export async function compileDshClientBundle() {
  const chunks = [];
  for (const rel of UI_BUNDLE_ORDER) {
    const raw = await readFile(resolve(here, rel), 'utf8');
    chunks.push(`// --- ${rel} ---\n${stripEsmSyntax(raw).trim()}`);
  }

  const clientCode = `window.__ModuleLoader__.load({
  id: ${JSON.stringify(PLUGIN_PACKAGE_NAME)},
  factory: require => {
    const React = require('react');
    const { createPortal } = require('react-dom');

${chunks.join('\n\n')}

    return {
      name: ${JSON.stringify(PLUGIN_PACKAGE_NAME)},
      inject: ['tavernUi'],
      apply(ctx) {
        const hostUi = ctx?.tavernUi;
        if (!hostUi || typeof hostUi.registerGameModeView !== 'function') return;

        let latestPerceived = null;
        let latestGameId = '';

        function buildSlimPreviewProjection(view, memorialId) {
          if (!view || typeof view !== 'object') return null;
          const ministers = {};
          for (const [id, m] of Object.entries(view.courtView?.ministers || {})) {
            if (!m) continue;
            ministers[id] = { id: m.id, name: m.name, officeId: m.officeId || null, officeTitle: m.officeTitle || '', hookStrength: m.hookStrength, hookConsumed: m.hookConsumed };
          }
          const garrisons = {};
          for (const [id, g] of Object.entries(view.militaryView?.garrisons || {})) {
            if (!g) continue;
            garrisons[id] = { id: g.id, name: g.name, arrearsMonths: g.arrearsMonths || 0, supplyDays: g.supplyDays || 0, front: { posts: g.front?.posts } };
          }
          return {
            meta: view.meta,
            emperorView: { weeklyActions: view.emperorView?.weeklyActions },
            courtView: { ministers, plans: view.courtView?.plans, factions: view.courtView?.factions,
              pendingMemorials: view.courtView?.pendingMemorials?.filter(m => m.id === memorialId) },
            fiscalView: {
              innerTreasury: view.fiscalView?.innerTreasury, arrearsReported: view.fiscalView?.arrearsReported,
              levers: view.fiscalView?.levers, budgetInputs: { collection: view.fiscalView?.budgetInputs?.collection },
              reforms: view.fiscalView?.reforms, reformPrices: view.fiscalView?.reformPrices,
              reformLaunchCost: view.fiscalView?.reformLaunchCost,
            },
            espionageView: view.espionageView,
            haremView: { heirs: view.haremView?.heirs },
            militaryView: { garrisons },
            diplomacyView: { seaBanPolicy: view.diplomacyView?.seaBanPolicy, polities: view.diplomacyView?.polities },
          };
        }

        const ui = createTianmingUi({
          React,
          createPortal,
          resolveAssetUrl: rel => {
            const clean = String(rel || '').replace(/^\\/+/, '');
            return clean && typeof hostUi.assetUrl === 'function' ? hostUi.assetUrl('art/' + clean) : '';
          },
          previewFreeformHandler: ({ text, gameId, memorialId } = {}) =>
            hostUi.callHost(${JSON.stringify(PLUGIN_PACKAGE_NAME + ':preview-edict')}, {
              gameId: gameId || latestGameId || undefined,
              text,
              memorialId, perceivedView: buildSlimPreviewProjection(latestPerceived, memorialId),
            }),
          loadHostAiCatalog: ({ gameId } = {}) =>
            hostUi.callHost(${JSON.stringify(PLUGIN_PACKAGE_NAME + ':host-ai-catalog')}, {
              gameId: gameId || latestGameId || undefined,
            }),
        });

        function WrappedPageView(props) {
          latestPerceived = props.data || null;
          if (props.gameId) latestGameId = String(props.gameId);
          return React.createElement(ui.PageView, props);
        }

        const pageView = {
          name: ${JSON.stringify(GAME_MODE_NAME)},
          presentation: 'page',
          render: WrappedPageView,
          lobby: ui.LobbyView,
        };

        let stageSupported = false;
        const stageView = {
          ...pageView,
          presentation: 'stage',
          get stage() {
            stageSupported = true;
            return {
              scene(props) {
                latestPerceived = props.data || null;
                if (props.gameId) latestGameId = String(props.gameId);
                return ui.stage.scene(props);
              },
              hud: ui.stage.hud,
            };
          },
        };

        let activeDispose = null;
        try {
          const dispose = hostUi.registerGameModeView(stageView);
          if (!stageSupported) {
            try { dispose?.(); } catch {}
            activeDispose = hostUi.registerGameModeView(pageView);
          } else {
            activeDispose = dispose;
          }
        } catch {
          try {
            activeDispose = hostUi.registerGameModeView(pageView);
          } catch {}
        }

        return () => {
          try { activeDispose?.(); } catch {}
          ui.audioEngine.dispose();
        };
      },
    };
  },
});
`;

  // Compile-time syntax verification
  new Function('window', clientCode);
  return clientCode;
}

async function collectDirectoryEntries(absDir, zipPrefix, filePattern = /\.(mjs|js|json)$/) {
  let names;
  try {
    names = await readdir(absDir);
  } catch (err) {
    if (err?.code === 'ENOENT') return [];
    throw err;
  }
  names.sort();
  const out = [];
  for (const name of names) {
    const full = join(absDir, name);
    const st = await stat(full);
    if (st.isDirectory()) {
      out.push(...(await collectDirectoryEntries(full, `${zipPrefix}${name}/`, filePattern)));
    } else if (filePattern.test(name)) {
      out.push({ path: `${zipPrefix}${name}`, content: await readFile(full) });
    }
  }
  return out;
}

export async function buildDshCard({
  outputPath = resolve(here, 'dist/tianming-shanhe.dshcard'),
} = {}) {
  const rootPkg = JSON.parse(await readFile(resolve(here, 'package.json'), 'utf8'));

  const pluginPkg = {
    name: PLUGIN_PACKAGE_NAME,
    version: rootPkg.version,
    description: rootPkg.description,
    type: 'module',
    exports: {
      '.': './index.mjs',
      './client': './client.js',
    },
    dsh: {
      client: {
        platform: 'web',
        inject: ['dsh-tavern-plugin'],
      },
    },
  };

  const problem = pluginManifestProblem(pluginPkg);
  if (problem) throw new Error(problem);

  const pluginIndexWrapper = `export { default, name, inject, apply } from './src/host/dsh-plugin-index.mjs';\n`;
  const clientJs = await compileDshClientBundle();

  const card = {
    spec: 'chara_card_v3',
    spec_version: '3.0',
    data: {
      name: '天命·山河',
      description:
        '从赵构、朱厚熜、朱翊钧、朱由检或自定王朝开始自由治国。每周临朝，逐月经营军政、外交和宫廷。绍兴、嘉靖与万历的史事随日历呈奏，过年后仍可继续施政。',
      personality: '随所选时代呈递军报、奏疏与起居注的宋明君臣群像。',
      scenario: '临安行在的军报，北京文华殿的病疏，崇祯初年的边饷。由你亲断进退。',
      first_mes:
        '奉天承运，天子登极。请开启《天命·山河》专属全屏史书界面，从绍兴、嘉靖、万历、崇祯或自定王朝中择一临朝，钤盖传国御宝以临万机。',
      mes_example: '',
      creator: 'weixinlll',
      character_version: rootPkg.version,
      tags: ['皇帝模拟', '水墨史书', '南宋', '大明', '历史策略', '程序卡', 'DSHT'],
      creator_notes:
        '各朝共用九个领域与十二步月结。御前急奏与国库、军镇共用账目，用印后可继续理政，季议随年月轮转。酒馆支持人物常驻会话时，御前问答可跨场延续。',
      alternate_greetings: [],
      extensions: {
        dsh_tavern: {
          schemaVersion: 1,
          assetBindings: { boundPackIds: [] },
          stage: { enabled: true },
          gameMode: `${PLUGIN_PACKAGE_NAME}:${GAME_MODE_NAME}`,
        },
      },
      assets: [
        {
          type: 'icon',
          uri: 'embeded://assets/icon/images/main.jpg',
          name: 'main',
          ext: 'jpg',
        },
      ],
    },
  };

  const pluginZipRoot = `plugins/${PLUGIN_PACKAGE_NAME}/`;
  const dshManifest = {
    format: 'dshcard',
    formatVersion: 1,
    card: {
      version: rootPkg.version,
      title: card.data.name,
      author: card.data.creator,
    },
    requires: {
      tavernApi: 8,
    },
    plugins: [
      {
        name: PLUGIN_PACKAGE_NAME,
        path: pluginZipRoot,
        purpose: '接管《天命·山河》五层确定性皇帝模拟内核、十卷水墨史书全屏视图与暖阁舞台召对',
      },
    ],
  };

  const coverPath = resolve(here, 'assets/cover.jpg');
  const coverBytes = await readFile(coverPath);

  const serverLayers = ['data', 'kernel', 'domains', 'ai', 'host'];
  const srcEntries = [];
  for (const layer of serverLayers) {
    srcEntries.push(
      ...(await collectDirectoryEntries(resolve(here, 'src', layer), `${pluginZipRoot}src/${layer}/`))
    );
  }

  const artEntries = await collectDirectoryEntries(
    resolve(here, 'assets/art'),
    `${pluginZipRoot}assets/art/`,
    /\.(?:jpe?g|webp|png)$/i
  );

  const entries = [
    { path: 'card.json', content: JSON.stringify(card, null, 2) },
    { path: 'dsh.json', content: JSON.stringify(dshManifest, null, 2) },
    { path: 'assets/icon/images/main.jpg', content: coverBytes },
    { path: `${pluginZipRoot}package.json`, content: JSON.stringify(pluginPkg, null, 2) },
    { path: `${pluginZipRoot}index.mjs`, content: pluginIndexWrapper },
    { path: `${pluginZipRoot}client.js`, content: clientJs },
    ...srcEntries,
    ...artEntries,
  ];

  const zipBuffer = writeZipEntries(entries);
  if (zipBuffer.byteLength > 20_000_000) {
    throw new Error(`.dshcard 体积 ${zipBuffer.byteLength} 字节，超过 20 MB 上限`);
  }

  // Round-trip integrity verification
  const unpacked = readZipEntries(zipBuffer);
  if (!unpacked.has('card.json') || !unpacked.has('dsh.json') || !unpacked.has(`${pluginZipRoot}client.js`)) {
    throw new Error('.dshcard 打包自检失败：缺少核心清单或客户端入口');
  }

  await mkdir(dirname(outputPath), { recursive: true });
  await writeFile(outputPath, zipBuffer);

  return {
    outputPath,
    entryCount: entries.length,
    artCount: artEntries.length,
    byteLength: zipBuffer.byteLength,
  };
}

if (process.argv[1] && resolve(process.argv[1]) === fileURLToPath(import.meta.url)) {
  const customOut = process.argv[2] ? resolve(process.argv[2]) : undefined;
  const info = await buildDshCard({ outputPath: customOut });
  console.log(
    `Built ${info.outputPath} (${info.entryCount} files, ${info.artCount} art plates, ${(info.byteLength / 1024).toFixed(1)} KB)`
  );
}
