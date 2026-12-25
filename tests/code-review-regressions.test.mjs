import test from 'node:test';
import assert from 'node:assert/strict';
import { createTianmingEngine } from '../src/host/create-engine.mjs';
import { dispatchPlayerIntent, INTENT_KINDS } from '../src/ai/intent-router.mjs';
import { apply as applyDshPlugin } from '../src/host/dsh-plugin-index.mjs';
import { compileClassicalEventSentence } from '../src/domains/calendar-chronicle/index.mjs';
import { ACTOR_ROLES } from '../src/kernel/contracts.mjs';

function requireNonEmptyGameId(args) {
  if (!args || typeof args.gameId !== 'string' || !args.gameId.trim()) {
    throw new Error('gameId 必须是非空字符串');
  }
  return args.gameId.trim();
}

test('Regression 1 (P0): Strict DSH v8 host APIs never emit unhandledRejection on gameId & honor taskModels + AbortSignal', async () => {
  const unhandled = [];
  const onUnhandled = err => unhandled.push(err);
  process.on('unhandledRejection', onUnhandled);

  try {
    const rpcHandlers = new Map();
    let registeredMode = null;
    const prefixCalls = [];

    const strictCtx = {
      tavern: {
        capabilities: {
          gameMode: 1,
          hostBehavior: 1,
          gameModeAgentConversation: 1,
          generationPresets: 1,
        },
        hostBehavior: () => () => {},
        gameMode: spec => {
          registeredMode = spec;
          return () => {};
        },
        handle: (name, fn) => {
          rpcHandlers.set(name, fn);
          return () => rpcHandlers.delete(name);
        },
        // Strictly mimics real DSH Tavern runtime: async + throws if gameId missing/empty!
        getStorySettingPrefix: async args => {
          const gid = requireNonEmptyGameId(args);
          prefixCalls.push(gid);
          return '【世界书设定】崇祯元年紫禁城风雪森严，群臣暗流涌动。';
        },
        taskModels: async args => {
          requireNonEmptyGameId(args);
          return {
            catalog: [
              {
                provider: 'deepseek',
                providerName: 'DeepSeek',
                models: [{ id: 'deepseek-chat', name: 'DeepSeek V3' }],
              },
            ],
            background: { provider: 'deepseek', model: 'deepseek-chat' },
          };
        },
        backgroundModel: async args => {
          requireNonEmptyGameId(args);
          return { provider: 'deepseek', model: 'deepseek-chat' };
        },
        listGenerationPresets: async () => [{ id: 'p_native', name: '原生古风预设' }],
        readGenerationPreset: async args => {
          if (!args?.id) requireNonEmptyGameId(args);
          return {
            id: 'p_native',
            name: '原生古风预设',
            revision: 'r1',
            text: JSON.stringify({ system_prompt: '古风典雅，不夹杂英文。' }),
          };
        },
      },
    };

    const dispose = applyDshPlugin(strictCtx);
    assert.ok(registeredMode);

    // 1a. RPC without gameId must succeed safely without triggering gameId throw
    const catalogRpc = rpcHandlers.get('dsh-card-tianming:host-ai-catalog');
    const emptyCat = await catalogRpc({});
    assert.equal(emptyCat.connected, true);
    assert.equal(emptyCat.presets.length, 1);

    // 1b. RPC with valid gameId pulls models directly via native `tavern.taskModels({ gameId })`
    const validCat = await catalogRpc({ gameId: 'dsh_strict_99' });
    assert.equal(validCat.modelCatalog.length, 1);
    assert.equal(validCat.modelCatalog[0].models[0].id, 'deepseek-chat');
    assert.equal(validCat.defaultModel.model, 'deepseek-chat');
    assert.equal(validCat.gameBoundPreset.id, 'p_native');

    // 1c. advance() awaits getStorySettingPrefix({ gameId }) and injects it into agent system prompt
    const { state: s0 } = await registeredMode.create({ input: { mode: 'historical', seed: 20261225 } });
    const capturedSystems = [];
    const advRes = await registeredMode.advance({
      gameId: 'dsh_strict_99',
      state: s0,
      input: {
        kind: INTENT_KINDS.AUDIENCE_SPEAK,
        payload: { subjectKind: 'consort', subjectId: 'c_empress_zhou', text: '皇后安好？' },
      },
      agent: async args => {
        capturedSystems.push(args.system);
        return { text: '周皇后含笑行礼道：「托陛下洪福，六宫安宁。」' };
      },
      acceptAgent: () => {},
    });
    assert.ok(advRes.state);
    assert.deepEqual(prefixCalls, ['dsh_strict_99']);
    assert.match(capturedSystems[0], /崇祯元年紫禁城风雪森严/);

    // 1d. advance() with empty gameId must not cause unhandledRejection
    const emptyAdv = await registeredMode.advance({
      gameId: '',
      state: advRes.state,
      input: { kind: INTENT_KINDS.SET_DAY_PHASE, payload: { phase: 'after_court' } },
    });
    assert.equal(emptyAdv.state.emperor.dayPhase, 'after_court');

    // 1e. advance() honors AbortSignal immediately (<1s, not 40s timeout!) if aborted while awaiting a slow agent
    const ac = new AbortController();
    const t0 = Date.now();
    const slowPromise = registeredMode.advance({
      gameId: 'dsh_strict_99',
      state: advRes.state,
      signal: ac.signal,
      input: {
        kind: INTENT_KINDS.AUDIENCE_SPEAK,
        payload: { subjectKind: 'consort', subjectId: 'c_empress_zhou', text: '夜色已深。' },
      },
      agent: () => new Promise(() => {}), // never resolves
    });
    setTimeout(() => ac.abort(Object.assign(new Error('用户中止'), { name: 'AbortError' })), 30);
    await assert.rejects(slowPromise, err => err?.name === 'AbortError');
    assert.ok(Date.now() - t0 < 1000, 'AbortSignal must cancel immediately instead of waiting for LLM timeout');

    dispose();
    await new Promise(r => setTimeout(r, 20));
    assert.equal(unhandled.length, 0, `Expected 0 unhandledRejections, got: ${unhandled.map(String).join('; ')}`);
  } finally {
    process.off('unhandledRejection', onUnhandled);
  }
});

test('Regression 2 (P0/P1): Espionage sweep releases agent on month-end, World envoy enqueues & credits silver, Harem Cold Palace & validations', async () => {
  const engine = createTianmingEngine();
  let state = engine.createScenarioGame({ mode: 'historical', seed: 20261225 });

  // 2a. TIGHTEN_AUDIT_SWEEP releases its agent on END_MONTH (no permanent leak)
  const agentsBefore = state.espionage.agentsActive;
  const sweepRes = engine.executeOperations(state, [{ type: 'TIGHTEN_AUDIT_SWEEP' }], {
    actorRole: ACTOR_ROLES.PLAYER,
  });
  assert.equal(sweepRes.committed, true);
  assert.equal(sweepRes.state.espionage.agentsActive, agentsBefore + 1);
  assert.equal(sweepRes.state.espionage.sweepAgentsThisTurn, 1);

  const month1 = await dispatchPlayerIntent({
    engine,
    state: sweepRes.state,
    intent: { kind: INTENT_KINDS.END_MONTH },
  });
  state = month1.state;
  assert.equal(state.espionage.agentsActive, agentsBefore, 'Sweep agent must be returned at month-end');
  assert.equal(state.espionage.sweepAgentsThisTurn, 0);

  // 2b. WORLD_REGION_ACTION actually enqueues an expedition & credits arrival silver without printing 0万两
  const worldRes = await dispatchPlayerIntent({
    engine,
    state,
    intent: {
      kind: INTENT_KINDS.WORLD_REGION_ACTION,
      payload: { regionId: 'japan', regionName: '日本·长崎', missionKind: 'trade', prompt: '通商互市' },
    },
  });
  state = worldRes.state;
  assert.ok(state.diplomacy.expeditions.length >= 1, 'WORLD_REGION_ACTION must enqueue expedition');
  const tradeSentence = compileClassicalEventSentence({
    type: 'WORLD_TRADE_PROFIT',
    payload: { silverProfit: 120000 },
  });
  assert.match(tradeSentence, /12\.0万两/);

  // Advance months until expedition finishes and verify pendingExpeditionSilver is non-zero on arrival
  let sawExpeditionProfit = false;
  for (let i = 0; i < 4; i += 1) {
    const step = await dispatchPlayerIntent({
      engine,
      state,
      intent: { kind: INTENT_KINDS.END_MONTH },
    });
    state = step.state;
    const revEvt = step.events.find(e => e.type === 'MONTHLY_REVENUE_COLLECTED');
    if ((state.diplomacy.pendingExpeditionSilver || 0) > 0 || (revEvt?.payload?.expeditionProfitBonus || 0) > 0) {
      sawExpeditionProfit = true;
    }
  }
  assert.equal(sawExpeditionProfit, true, 'Completed expedition profit must flow into diplomacy/fiscal revenue');

  // 2c. Harem: promote on Empress rejects cleanly; cold_palace projects confined: true; pillow_talk writes string not "true"
  await assert.rejects(
    dispatchPlayerIntent({
      engine,
      state,
      intent: {
        kind: INTENT_KINDS.HAREM_CHAMBER_INTIMATE,
        payload: { consortId: 'c_empress_zhou', action: 'promote' },
      },
    }),
    /尊荣|晋封|皇后/
  );

  const pillowRes = await dispatchPlayerIntent({
    engine,
    state,
    intent: {
      kind: INTENT_KINDS.HAREM_CHAMBER_INTIMATE,
      payload: { consortId: 'c_empress_zhou', action: 'pillow_talk', openTheater: false },
    },
  });
  state = pillowRes.state;
  const memSecret = state.emperor.npcMemories?.c_empress_zhou?.secretKnown;
  assert.ok(typeof memSecret === 'string' && memSecret.length > 0 && memSecret !== 'true');

  const otherConsortId = Object.keys(state.harem.consorts).find(id => id !== 'c_empress_zhou');
  const coldRes = await dispatchPlayerIntent({
    engine,
    state,
    intent: {
      kind: INTENT_KINDS.HAREM_CHAMBER_INTIMATE,
      payload: { consortId: otherConsortId, action: 'cold_palace' },
    },
  });
  state = coldRes.state;
  const projectedConsort = engine.project(state).haremView.consorts[otherConsortId];
  assert.equal(projectedConsort.confined, true, 'Cold palace consort must project confined: true');
});

test('Regression 3 (P1/P2): Monotonic outcome IDs, no absentCourtStreak double-count, NaN-safe extractor, folk summons & chosenName', async () => {
  const engine = createTianmingEngine();
  let state = engine.createScenarioGame({ mode: 'historical', seed: 20261225 });

  // 3a. >8 RECORD_DECREE_OUTCOME calls in one turn produce strictly unique monotonic IDs
  const seenIds = new Set();
  for (let i = 1; i <= 10; i += 1) {
    const r = engine.executeOperations(
      state,
      [
        {
          type: 'RECORD_DECREE_OUTCOME',
          outcome: { headline: `测试圣旨 #${i}`, narrative: `第 ${i} 道御旨顺利颁行。` },
        },
      ],
      { actorRole: ACTOR_ROLES.SYSTEM }
    );
    assert.equal(r.committed, true);
    state = r.state;
    const id = state.chronicle.latestDecreeOutcome.id;
    assert.equal(seenIds.has(id), false, `Duplicate outcome ID detected: ${id}`);
    seenIds.add(id);
  }

  // 3b. SKIP_COURT_TO_HAREM + SLEEP_END_DAY increments absentCourtStreak by 1, not 2
  const beforeStreak = state.emperor.absentCourtStreak || 0;
  const skipRes = await dispatchPlayerIntent({
    engine,
    state,
    intent: { kind: INTENT_KINDS.SKIP_COURT_INDULGE, payload: { destination: 'harem' } },
  });
  assert.equal(skipRes.state.emperor.absentCourtStreak, beforeStreak + 1);
  const sleepRes = await dispatchPlayerIntent({
    engine,
    state: skipRes.state,
    intent: { kind: INTENT_KINDS.SLEEP_END_DAY },
  });
  assert.equal(
    sleepRes.state.emperor.absentCourtStreak,
    beforeStreak + 1,
    'Sleeping after already skipping court today must not double-increment absentCourtStreak'
  );
  state = sleepRes.state;

  // 3c. Folk partner ('folk_storyteller') + customTopic + NaN-safe metadata extractor
  const cfgRes = await dispatchPlayerIntent({
    engine,
    state,
    intent: {
      kind: INTENT_KINDS.UPDATE_AI_CONFIG,
      payload: {
        config: {
          writerSelection: { provider: 'anthropic', model: 'claude-sonnet-4' },
          logicSelection: { provider: 'google', model: 'gemini-2.5-flash' },
        },
      },
    },
  });
  state = cfgRes.state;

  const folkRes = await dispatchPlayerIntent({
    engine,
    state,
    intent: {
      kind: INTENT_KINDS.START_AFTER_COURT_SCENE,
      payload: {
        venueId: 'incognito_beijing',
        partnerId: 'folk_storyteller',
        partnerKind: 'folk',
        customTopic: '两淮盐政暗账',
      },
    },
    agent: async callArgs => {
      if (callArgs.id.endsWith(':scene-extractor')) {
        // Deliberately omit trustDelta / fearDelta / tensionDelta so Number(undefined) would be NaN!
        return { text: JSON.stringify({ partnerMood: '神色凝重' }) };
      }
      return {
        text: '前门老茶楼里灯火摇曳，说书人柳敬亭压低嗓音，将两淮盐政暗账的来龙去脉娓娓道来。',
      };
    },
    acceptAgent: () => {},
  });
  state = folkRes.state;
  assert.equal(state.emperor.activeScene.partner.name, '柳敬亭');
  assert.equal(Number.isFinite(state.emperor.activeScene.trust), true);
  assert.equal(Number.isFinite(state.emperor.activeScene.fear), true);
  assert.equal(Number.isFinite(state.emperor.activeScene.tension), true);

  // 3d. HOLD_HAREM_SELECTION with custom chosenName uses chosenName in headline & courtReaction
  const selRes = await dispatchPlayerIntent({
    engine,
    state,
    intent: {
      kind: INTENT_KINDS.HOLD_HAREM_SELECTION,
      payload: { chosenName: '苏婉清' },
    },
  });
  assert.match(selRes.state.chronicle.latestDecreeOutcome.headline, /苏婉清/);
  assert.match(selRes.state.chronicle.latestDecreeOutcome.courtReaction, /苏婉清/);
});
