import test from 'node:test';
import assert from 'node:assert/strict';
import { createGameModeController } from '../src/host/game-mode-controller.mjs';
import { createTianmingEngine } from '../src/host/create-engine.mjs';
import { dispatchPlayerIntent, INTENT_KINDS } from '../src/ai/intent-router.mjs';
import { apply as applyDshPlugin } from '../src/host/dsh-plugin-index.mjs';
import { compileClassicalEventSentence } from '../src/domains/calendar-chronicle/index.mjs';
import { ACTOR_ROLES } from '../src/kernel/contracts.mjs';
import { letterSummary } from '../src/kernel/letter-summary.mjs';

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
        if (args.id.startsWith('persona.c_empress_zhou.')) capturedSystems.push(args.system);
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

  const quotedSilver = engine.project(state).diplomacyView.worldNodes.japan.expectedReturns.trade;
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
  assert.equal(state.diplomacy.expeditions.at(-1).projectedSilverProfit, quotedSilver);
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

test('本周朝堂事务幂等，重复点击不重复扣精力，下周恢复办理', async () => {
  const engine = createTianmingEngine();
  let state = engine.createScenarioGame({ mode: 'historical', seed: 20261225 });
  const intent = { kind: INTENT_KINDS.MORNING_COURT_ACTION, payload: { action: 'tax_relief' } };
  const first = await dispatchPlayerIntent({ engine, state, intent });
  assert.equal(first.state.emperor.energy, state.emperor.energy - 1);
  await assert.rejects(dispatchPlayerIntent({ engine, state: first.state, intent }), /本周已办理/);
  assert.equal(first.state.emperor.energy, state.emperor.energy - 1);
  state = (await dispatchPlayerIntent({ engine, state: first.state, intent: { kind: INTENT_KINDS.SLEEP_END_DAY } })).state;
  assert.equal(state.emperor.weekOfMonth, 2);
  const next = await dispatchPlayerIntent({ engine, state, intent });
  assert.equal(next.state.emperor.energy, state.emperor.energy - 1);
});

test('廷议选一案，跨入口合办遇重复时整笔退回，异镇仍可调粮', async () => {
  const engine = createTianmingEngine();
  let state = engine.createScenarioGame({ mode: 'historical', scenarioId: 'song_1140', seed: 196 });
  const step = async (kind, payload) => {
    const result = await dispatchPlayerIntent({ engine, state, intent: { kind, payload } });
    state = result.state;
  };
  await step('CONVENE_COURT_DEBATE', { topic: '军饷' });
  const debate = state.chronicle.activeDebate;
  assert.equal(debate.speeches[1].stance, '内帑济急');
  const grain = { type: 'ALLOCATE_EMERGENCY_SUPPLY', garrisonId: 'liaodong' };
  await step('EXECUTE_OPS', { debateId: debate.id, rulingIndex: 1, ops: [grain] });
  assert.equal(state.military.courierQueue.length, 0);
  assert.equal(state.chronicle.activeDebate.adoptedIndex, 1);
  const energy = state.emperor.energy;
  await assert.rejects(step('EXECUTE_OPS', { debateId: debate.id, rulingIndex: 2 }), /已办/);
  await assert.rejects(step('MORNING_COURT_ACTION', { action: 'inner_fund' }), /本周已办理/);
  await assert.rejects(step('EXECUTE_OPS', { ops: [grain, ...debate.rulings[1].ops] }), /本周已办理/);
  assert.equal(state.emperor.energy, energy);
  assert.equal(state.military.courierQueue.length, 0);
  await step('MORNING_COURT_ACTION', { action: 'grain_liaodong' });
  await assert.rejects(step('EXECUTE_OPS', { ops: [grain] }), /本周已办理/);
  await step('EXECUTE_OPS', { ops: [{ ...grain, garrisonId: 'xuanda' }] });
  assert.equal(state.military.courierQueue.length, 2);
});

test('手旨撤销、减免与禁令不反向执行，混写撤销时整旨退回，改写后仍可核准', async () => {
  const { gameModeSpec: game, previewFreeformFromProjection } = createGameModeController();
  const { state } = await game.create({ input: { mode: 'historical', scenarioId: 'ming_1627_chongzhen' } });
  const view = game.project({ state });
  const memorialId = state.court.pendingMemorials[0].id;
  const preview = text => previewFreeformFromProjection(view, text, memorialId);
  for (const text of ['取消加派', '免除加派', '减少加派', '加派援军', '废除考成法', '撤销清丈，发内帑一万两',
    '严禁加派', '莫要给周奎下狱', '是否恢复加税？', '反对开海', '不得行考成法，重开考成法']) {
    const plan = preview(text);
    assert.ok(plan.blocked, text);
    assert.equal(plan.planId, null);
    assert.deepEqual(plan.ops, []);
  }
  assert.match(preview('取消加派').summary, /户部/);
  assert.match(preview('废除考成法').summary, /废止国策/);
  assert.equal(preview('解除海禁').ops[0].policy, 'licensed_trade');
  assert.equal(preview('加税').ops[0].value, 60);
  const planId = preview('减税宽农').planId;
  const issue = text => game.advance({ state, input: { kind: 'FREEFORM_EDICT', payload: { text, memorialId, planId } } });
  await assert.rejects(issue('取消加派'), /户部/);
  assert.equal(state.court.pendingMemorials.length, 3);
  assert.equal(state.emperor.energy, 6);
  const approved = await issue('减税宽农');
  assert.equal(approved.state.fiscal.levers.landTaxRate, 40);
  assert.match(approved.state.chronicle.latestDecreeOutcome.narrative, /田赋档位 50 → 40/);
  assert.equal(approved.state.court.pendingMemorials.some(m => m.id === memorialId), false);
  assert.equal(approved.state.emperor.energy, 5);
});

test('崇祯首周代批保留急奏，旧档与新档的回执和投影均可写入酒馆', async () => {
  const { gameModeSpec: game } = createGameModeController();
  for (const [mode, permanent] of [['chancellor', false], ['eunuch', true]]) {
    const { state } = await game.create({ input: { mode: 'historical', scenarioId: 'ming_1627_chongzhen' } });
    if (!permanent) {
      delete state.court.governanceMode;
      delete state.court.delegatedMonths;
    }
    const step = await game.advance({ state, input: {
      kind: 'DELEGATE_COURT_GOVERNANCE', payload: { mode, permanent, handlePendingNow: true },
    } });
    const view = game.project({ state: step.state });
    assert.deepEqual({ ...step, view }, JSON.parse(JSON.stringify({ ...step, view })));
    assert.equal(step.state.emperor.energy, state.emperor.energy - 1);
    assert.equal(step.state.court.pendingMemorials.length, 1);
    assert.match(step.state.court.pendingMemorials[0].title, /九边积欠/);
    if (permanent) assert.equal(step.state.court.delegatedMonths, 1);
  }
});

test('委政保留御前回奏，空折不能领代批收益', async () => {
  const engine = createTianmingEngine();
  const state = engine.createScenarioGame({ mode: 'historical', scenarioId: 'ming_1542_jiajing', seed: 33 });
  state.court.pendingMemorials = [{ id: 'follow', category: 'reign_return', title: '御前回奏' }];
  const kind = 'DELEGATE_COURT_GOVERNANCE';
  await assert.rejects(dispatchPlayerIntent({ engine, state,
    intent: { kind, payload: { mode: 'eunuch', permanent: false } } }), /常折/);
  state.court.pendingMemorials.push({ id: 'other', title: '常折' });
  const result = await dispatchPlayerIntent({ engine, state, intent: { kind, payload: { mode: 'chancellor' } } });
  assert.deepEqual(result.state.court.pendingMemorials.map(item => item.id), ['follow']);
  assert.equal(result.state.court.delegatedMonths, 1);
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
      if (callArgs.id === 'scene-extractor') {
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
  assert.ok(
    selRes.state.court.scheduledMemorials.some(mem => mem.category === 'first_assignment' && mem.authorName.includes('苏婉清')),
    'Custom harem candidates must receive a first assignment memorial too'
  );
});

test('Regression 4 (P0): Faithful DSH Tavern 2.0.24-next plugin-game-mode keyPattern, acceptAgent & modelText contract', async () => {
  const keyPattern = /^[a-z][a-z0-9._-]{0,63}$/;
  const validText = (value, max) => typeof value === 'string' && value.trim() && value.length <= max;

  let registeredMode = null;
  const dispose = applyDshPlugin({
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
      handle: () => () => {},
      getStorySettingPrefix: async args => {
        requireNonEmptyGameId(args);
        return '【崇祯本纪】岁次丁卯，朔风卷雪。';
      },
      readGenerationPreset: async () => null,
    },
  });

  try {
    const agentLog = [];
    const modelTextLog = [];
    let acceptedCount = 0;

    // Exact faithful replica of real DSH Tavern `actorDraft` + `modelFor`
    function makeStrictHostTools() {
      const pending = new WeakSet();
      const agent = async ({ id, member, system, prompt, conversation, onText }) => {
        if (!keyPattern.test(id) || typeof system !== 'string' || !system.trim() || typeof prompt !== 'string') {
          throw new Error('Agent 需要 id、system、prompt');
        }
        if (member !== undefined && !keyPattern.test(member)) {
          throw new Error('Agent 成员名称无效');
        }
        agentLog.push({ id, conversational: conversation !== undefined, selection: conversation?.selection || null });
        if (conversation === undefined) {
          if (id === 'golden-hall-debate') {
            return {
              text: JSON.stringify({
                speeches: [
                  { speaker: '韩爌', officeTitle: '内阁首辅', factionName: '东林清流', stance: '清核', text: '臣请先查辽饷旧账，再议开源之策。', emotion: '沉稳' },
                  { speaker: '毕自严', officeTitle: '户部尚书', factionName: '东林清流', stance: '节流', text: '太仓岁入有限，须兼顾九边急需与京师备荒。', emotion: '忧虑' },
                ],
                rulings: [
                  { id: 'r_strict', label: '核查太仓旧账', rescript: '着户部即日详查，钦此。', ops: [{ type: 'TIGHTEN_AUDIT_SWEEP' }] },
                ],
              }),
            };
          }
          if (id === 'imperial-sleep-dream') {
            return {
              text: JSON.stringify({
                title: '寒灯紫微梦',
                omen: '玄机',
                narrative: '梦中乾清宫烛影摇曳，雪落琉璃瓦间忽闻远方辽东马嘶，案头朱批隐隐泛出金光，似示来年春汛转机。',
                echoes: ['坤宁红烛尚温'],
                aiTag: '活态记忆 · 梦兆感应',
              }),
            };
          }
          return { text: '{"ok":true}' };
        }
        const { title, chapter, opening, compactionPrompt, selection } = conversation ?? {};
        if (
          member !== undefined ||
          !validText(title, 120) ||
          !validText(chapter, 120) ||
          (opening !== undefined && !validText(opening, 20000)) ||
          (compactionPrompt !== undefined && !validText(compactionPrompt, 20000)) ||
          (onText !== undefined && typeof onText !== 'function') ||
          (selection !== undefined &&
            (!validText(selection?.provider, 256) ||
              !validText(selection?.model, 256) ||
              (selection.reasoningEffort !== undefined && !validText(selection.reasoningEffort, 256))))
        ) {
          throw new Error('玩法连续会话参数无效');
        }
        const result = {
          text:
            '夜深漏永，坤宁宫内暖香袅袅。周皇后亲自捧上一盏温热的参茶，眉目间尽是关切，轻声道：「陛下白日操劳军国大事，夜里便在妾身这儿歇歇心神罢。」',
        };
        pending.add(result);
        return result;
      };

      const acceptAgent = result => {
        if (!pending.has(result)) {
          throw new Error('玩法角色回复不属于当前历史');
        }
        pending.delete(result);
        acceptedCount += 1;
      };

      const modelText = async ({ id, selection, system, prompt }) => {
        if (!keyPattern.test(id)) throw new Error('modelText id 无效');
        if (!selection?.provider || !selection?.model) throw new Error('modelText 需要 selection');
        modelTextLog.push({ id, selection });
        if (id === 'scene-extractor') {
          return {
            text: JSON.stringify({
              partnerMood: '含情凝望',
              stageDirection: '红烛轻晃，参茶氤氲热气。',
              innerThought: '愿陛下今夜安眠无忧。',
              trustDelta: 6,
              fearDelta: -1,
              tensionDelta: 4,
              memoryQuote: '坤宁夜茶，温言安神',
            }),
          };
        }
        if (id === 'imperial-sleep-dream') {
          return {
            text: JSON.stringify({
              title: '玉漏梅雪梦',
              omen: '吉兆',
              narrative: '梦里坤宁宫外雪霁天青，檐下红梅一夜吐蕊，太液池冰面隐现山河澄澈之象，醒来只觉神清气爽。',
              echoes: ['坤宁夜茶，温言安神'],
              aiTag: '活态记忆 · 梦兆感应',
            }),
          };
        }
        return { text: '{}' };
      };

      return { agent, acceptAgent, modelText };
    }

    let { state } = await registeredMode.create({ input: { mode: 'historical', seed: 20261225 } });

    // Configure Dual-Model Routing (writer = claude, logic = gemini)
    state = (
      await registeredMode.advance({
        gameId: 'dsh_real_host_1',
        state,
        input: {
          kind: INTENT_KINDS.UPDATE_AI_CONFIG,
          payload: {
            config: {
              writerSelection: { provider: 'anthropic', model: 'claude-sonnet-4' },
              logicSelection: { provider: 'google', model: 'gemini-2.5-flash' },
            },
          },
        },
        ...makeStrictHostTools(),
      })
    ).state;

    // 4a. Harem intimacy: Writer uses conversational agent + acceptAgent; Extractor routes to modelText WITHOUT acceptAgent!
    const haremAdv = await registeredMode.advance({
      gameId: 'dsh_real_host_1',
      state,
      input: {
        kind: INTENT_KINDS.HAREM_CHAMBER_INTIMATE,
        payload: { consortId: 'c_empress_zhou', action: 'pillow_talk' },
      },
      ...makeStrictHostTools(),
    });
    state = haremAdv.state;
    assert.equal(state.emperor.activeScene.source, 'llm', 'Must succeed via live LLM without falling back offline');
    assert.equal(state.emperor.activeScene.partnerMood, '含情凝望', 'Extractor via modelText must enrich scene');
    assert.equal(acceptedCount, 1, 'Only conversational agent call must call acceptAgent');
    assert.equal(agentLog[0].id, 'persona.c_empress_zhou.' + state.meta.reignId);
    assert.equal(agentLog[0].conversational, true);
    assert.equal(agentLog[0].selection.model, 'claude-sonnet-4');
    assert.equal(modelTextLog[0].id, 'adviser.palace');
    assert.equal(modelTextLog[1].id, 'scene-extractor');
    assert.equal(modelTextLog[1].selection.model, 'gemini-2.5-flash');
    assert.equal(modelTextLog[0].selection.model, 'gemini-2.5-flash');

    for (const kind of [INTENT_KINDS.CONCLUDE_SCENE, INTENT_KINDS.SLEEP_END_DAY]) {
      state = (await registeredMode.advance({ gameId: 'dsh_real_host_1', state, input: { kind } })).state;
    }
    // 4b. Clear logicSelection -> Court Debate routes to stateless agent() WITHOUT calling acceptAgent!
    state = (
      await registeredMode.advance({
        gameId: 'dsh_real_host_1',
        state,
        input: {
          kind: INTENT_KINDS.UPDATE_AI_CONFIG,
          payload: { config: { logicSelection: null } },
        },
        ...makeStrictHostTools(),
      })
    ).state;

    const debateAdv = await registeredMode.advance({
      gameId: 'dsh_real_host_1',
      state,
      input: {
        kind: INTENT_KINDS.CONVENE_COURT_DEBATE,
        payload: { topic: '清核辽饷旧账' },
      },
      ...makeStrictHostTools(),
    });
    state = debateAdv.state;
    const debateCall = agentLog.find(entry => entry.id === 'golden-hall-debate');
    assert.ok(debateCall, 'Stateless court debate must invoke agent with valid keyPattern id');
    assert.equal(debateCall.conversational, false);
    assert.equal(state.chronicle.activeDebate.source, 'llm', 'Stateless agent call must not crash acceptAgent');
    assert.equal(acceptedCount, 1, 'Stateless agent call must NOT call acceptAgent');

    // 4c. SLEEP_END_DAY (composeImperialDream) routes via modelText (since writerSelection is set) & never crashes acceptAgent!
    const sleepAdv = await registeredMode.advance({
      gameId: 'dsh_real_host_1',
      state,
      input: { kind: INTENT_KINDS.SLEEP_END_DAY },
      ...makeStrictHostTools(),
    });
    state = sleepAdv.state;
    assert.equal(state.emperor.sleepDream.source, 'llm');
    assert.equal(state.emperor.sleepDream.title, '玉漏梅雪梦');
    assert.ok(modelTextLog.some(e => e.id === 'imperial-sleep-dream'));
    assert.equal(acceptedCount, 1);
  } finally {
    dispose();
  }
});

test('早朝问策不执行政令，犒军与发帑按实入账', async () => {
  const engine = createTianmingEngine();
  const state = engine.createScenarioGame({ mode: 'historical' });
  const ask = await dispatchPlayerIntent({
    engine, state,
    intent: { kind: 'SPEAK_IN_MORNING_COURT', payload: { mode: 'consult', text: '如何筹饷整军？' } },
    agent: async () => ({ text: JSON.stringify({
      speeches: [{ speaker: '毕自严', text: '臣请核实各镇实存粮草，再议军中饷银的支用。' }],
      safeOps: [{ type: 'APPLY_FISCAL_OUTCOME', treasuryDelta: 50000 }],
    }) }),
  });
  assert.deepEqual(ask.state.fiscal, state.fiscal);
  assert.deepEqual(ask.state.military, state.military);
  assert.equal(ask.state.chronicle.activeDebate.emperorLine, '如何筹饷整军？');

  const council = await dispatchPlayerIntent({
    engine, state: ask.state,
    intent: { kind: 'SPEAK_IN_MORNING_COURT', payload: { mode: 'council', text: '户部、兵部，欠饷先发内帑还是核账？' } },
  });
  const latest = council.state.chronicle.activeDebate.history.at(-1);
  assert.equal(latest.speeches.length, 2);
  assert.deepEqual(latest.options, ['inner_fund', 'audit']);
  const adopt = current => dispatchPlayerIntent({ engine, state: current,
    intent: { kind: 'MORNING_COURT_ACTION', payload: { action: 'inner_fund', debateId: latest.id } },
  });
  const approved = await adopt(council.state);
  assert.equal(approved.state.fiscal.arrearsSilver, state.fiscal.arrearsSilver - 200000);
  await assert.rejects(adopt(approved.state), /已办理/);
  const followUp = await dispatchPlayerIntent({
    engine, state: approved.state,
    intent: { kind: 'AUDIENCE_SPEAK', payload: {
      subjectId: 'm_bi_ziyan', subjectKind: 'minister', text: '上次发帑后还欠多少？不要再拨。',
    } },
    agent: async () => ({ text: '臣查尚欠五万两。还要核对每一镇的签收回册。' }),
  });
  const report = followUp.state.chronicle.audienceLines.at(-1);
  assert.match(report.text, /欠饷 45 万两.*实拨 20 万两.*尚欠 25 万两/);
  assert.doesNotMatch(report.text, /尚欠五万/);
  assert.equal(report.suggestion, null);
  assert.deepEqual(followUp.state.fiscal, approved.state.fiscal);
  const retired = await dispatchPlayerIntent({ engine, state: approved.state,
    intent: { kind: 'SET_DAY_PHASE', payload: { phase: 'after_court', retire: true } },
  });
  await assert.rejects(adopt(retired.state), /退朝/);

  const order = action => dispatchPlayerIntent({
    engine, state, intent: { kind: 'MORNING_COURT_ACTION', payload: { action } },
  });
  const relief = await order('military_aid');
  assert.equal(relief.state.fiscal.treasuryTrue, state.fiscal.treasuryTrue - 60000);
  assert.equal(relief.state.military.garrisons.liaodong.morale, state.military.garrisons.liaodong.morale + 10);
  assert.equal(relief.state.strata.groups.military_household.satisfaction,
    state.strata.groups.military_household.satisfaction + 6);
  const funded = await order('inner_fund');
  assert.equal(funded.state.fiscal.innerTreasury, state.fiscal.innerTreasury - 200000);
  assert.equal(funded.state.fiscal.arrearsSilver, state.fiscal.arrearsSilver - 200000);
});

test('批红失败保留原折，派粮按批扣除，满编募兵不扣款', async () => {
  const engine = createTianmingEngine();
  const state = engine.createScenarioGame({ mode: 'historical' });
  const mem = state.court.pendingMemorials[0];
  state.fiscal.innerTreasury = 0;
  const batch = [
    { type: 'RESOLVE_MEMORIAL', memorialId: mem.id, optionId: mem.options[0].id },
    ...mem.options[0].ops,
  ];
  const result = engine.executeOperations(state, batch, { atomic: true });
  assert.equal(result.committed, false);
  assert.equal(result.state.court.pendingMemorials[0].id, mem.id);
  await assert.rejects(dispatchPlayerIntent({
    engine, state, intent: { kind: 'RESOLVE_MEMORIAL_OPTION', payload: batch[0] },
  }), /不足/);

  const supply = { type: 'ALLOCATE_EMERGENCY_SUPPLY', garrisonId: 'liaodong' };
  state.fiscal.granaryTrue = 250000;
  const preview = engine.previewOperations(state, [supply, supply]);
  assert.deepEqual(preview.receipts.map(r => r.status), ['feasible', 'rejected']);
  assert.equal(state.fiscal.granaryTrue, 250000);
  const sent = engine.executeOperations(state, [supply]);
  assert.equal(sent.state.fiscal.granaryTrue, 0);
  assert.equal(sent.state.military.courierQueue.length, 1);
  state.military.garrisons.liaodong.troops = 300000;
  await assert.rejects(dispatchPlayerIntent({
    engine, state, intent: { kind: 'RECRUIT_GARRISON_TROOPS', payload: { garrisonId: 'liaodong' } },
  }), /满编/);
});

test('安寝四周和直接过月的日期相同，月末事件只计一次，两个写作任务共用模型解析', async () => {
  const calls = [];
  let lookups = 0;
  const { gameModeSpec: mode } = createGameModeController({
    resolveBackgroundModel: async () => {
      lookups++;
      return { provider: 'test', model: 'writer' };
    },
  });
  const { state } = await mode.create({ input: { mode: 'historical' } });
  const month = await mode.advance({
    state, input: { kind: 'END_MONTH' },
    modelText: async ({ id }) => {
      calls.push(id);
      return '{"commentary":"史臣曰，民惟邦本。"}';
    },
  });
  assert.equal(lookups, 1);
  assert.deepEqual(calls.sort(), ['monthly-drama-director', 'royal-historian']);
  let step = { state };
  for (let week = 1; week <= 4; week++) {
    step = await mode.advance({ state: step.state, input: { kind: 'SLEEP_END_DAY' } });
    assert.equal(step.turnEnd, week === 4);
  }
  assert.equal(step.state.emperor.dayNumber, 29);
  for (const key of ['dayNumber', 'weekOfMonth', 'health', 'stress', 'energy', 'absentCourtStreak']) {
    assert.equal(month.state.emperor[key], step.state.emperor[key], key);
  }
  assert.equal(month.state.emperor.absentCourtStreak, 4);
  assert.deepEqual(month.state.fiscal, step.state.fiscal);
  assert.equal(step.events.filter(e => e.type === 'EMPEROR_SLEPT_DREAM').length, 4);
  assert.equal(new Set(step.events.map(e => e.id)).size, step.events.length);
  const announced = new Set(step.events.map(event => event.id));
  const next = await mode.advance({ state: step.state, input: { kind: 'END_MONTH' } });
  assert.ok(next.events.every(event => !announced.has(event.id)));
});

test('同人召对接续前文、隔离旁人，长回复完整入档，私晤问账不会触发捐款', async () => {
  const engine = createTianmingEngine();
  let state = engine.createScenarioGame({ mode: 'historical' });
  // Three audiences, one banquet and three turns of dialogue in the same week.
  state.emperor.maxEnergy = 7;
  state.emperor.energy = 7;
  const prompts = [];
  const longReply = '臣已点收各镇粮册，明日呈上。'.repeat(125);
  const agent = async args => {
    prompts.push(args.prompt);
    return { text: longReply };
  };
  for (const [subjectId, text] of [
    ['m_bi_ziyan', '查清通州旧账，明日回奏。'],
    ['c_empress_zhou', '今日宫中安否？'],
    ['m_bi_ziyan', '上次所议，查得如何？'],
  ]) {
    const subjectKind = subjectId.startsWith('c_') ? 'consort' : 'minister';
    const res = await dispatchPlayerIntent({
      engine, state, agent, intent: { kind: 'AUDIENCE_SPEAK', payload: { subjectId, subjectKind, text } },
    });
    state = res.state;
    assert.equal(state.chronicle.audienceLines.at(-1).text, longReply);
  }
  assert.doesNotMatch(prompts[1], /通州旧账/);
  assert.doesNotMatch(prompts[2], /通州旧账/);
  assert.match(prompts[3], /通州旧账/);
  assert.doesNotMatch(prompts[3], /宫中安否/);
  const opened = await dispatchPlayerIntent({
    engine, state, agent, intent: { kind: 'START_AFTER_COURT_SCENE',
      payload: { venueId: 'private_banquet', partnerKind: 'minister', partnerId: 'm_bi_ziyan' } },
  });
  assert.match(prompts.at(-1), /通州旧账/);
  const asked = await dispatchPlayerIntent({
    engine, state: opened.state, intent: { kind: 'SCENE_INTERACT', payload: { speech: '太仓现银有多少？' } },
  });
  assert.equal(asked.state.fiscal.treasuryTrue, opened.state.fiscal.treasuryTrue);
  assert.match(asked.state.emperor.activeScene.npcSpeech, /太仓现银/);
  const grain = asked.state.emperor.activeScene.choices.find(choice => choice.id === 'ask_grain');
  const reply = await dispatchPlayerIntent({
    engine, state: asked.state, intent: { kind: 'SCENE_INTERACT', payload: { choiceId: grain.id } },
  });
  assert.match(reply.state.emperor.activeScene.npcSpeech, /存粮.*日.*京仓/);
  const more = await dispatchPlayerIntent({
    engine, state: reply.state, intent: { kind: 'SCENE_INTERACT', payload: { action: 'continue' } },
    agent: async () => ({ text: JSON.stringify({
      npcSpeech: '待各镇回报实存，方能确定下一批军粮何日启运。',
      safeOps: [{ type: 'APPLY_FISCAL_OUTCOME', treasuryDelta: 50000 }],
    }) }),
  });
  assert.deepEqual(more.state.fiscal, reply.state.fiscal);
  assert.equal(more.state.emperor.energy, 3);
  assert.equal(more.state.emperor.energy, reply.state.emperor.energy);
  await assert.rejects(dispatchPlayerIntent({ engine, state: more.state,
    intent: { kind: 'SCENE_INTERACT', payload: { speech: '再奏' } } }), /确认续谈/);
  const closed = await dispatchPlayerIntent({ engine, state: more.state, intent: { kind: 'CONCLUDE_SCENE' } });
  const slept = await dispatchPlayerIntent({ engine, state: closed.state, intent: { kind: 'SLEEP_END_DAY' } });
  assert.equal(slept.state.emperor.energy, slept.state.emperor.maxEnergy);
  assert.match(more.state.emperor.npcMemories.m_bi_ziyan.lastReply, /军粮何日启运/);
});

test('暖阁按所问政务呈策，同一答复只能批准一次', async () => {
  const engine = createTianmingEngine();
  const state = engine.createScenarioGame({ mode: 'historical' });
  const answer = await dispatchPlayerIntent({
    engine, state, intent: { kind: 'AUDIENCE_SPEAK', payload: {
      subjectId: 'm_bi_ziyan', subjectKind: 'minister', text: '若发内帑补欠饷，还差多少？',
    } },
  });
  const line = answer.state.chronicle.audienceLines.at(-1);
  assert.match(line.text, /若当廷发帑/);
  const intent = { kind: 'EXECUTE_OPS', payload: { counselLineId: line.id } };
  const approval = await dispatchPlayerIntent({ engine, state: answer.state, intent });
  assert.equal(approval.state.fiscal.arrearsSilver, state.fiscal.arrearsSilver - 200000);
  await assert.rejects(dispatchPlayerIntent({ engine, state: approval.state, intent }), /已办/);
});

test('自定义遴选接入固定人物代理，并生成可追踪的首任请示', async () => {
  const engine = createTianmingEngine();
  let state = engine.createScenarioGame({ mode: 'historical' });
  const calls = [];
  const agent = async args => {
    calls.push(args);
    if (args.id === 'imperial-exam') {
      return { text: JSON.stringify({
        name: '顾衡', factionId: 'imperial_loyalist', governance: 80, loyalty: 84,
        integrity: 88, ambition: 30, prestige: 70, specialty: '水利清丈',
        examEssay: '查水利与田亩', otherRanksNote: '同榜诸生',
      }) };
    }
    return { text: '顾衡拱手道：臣记得初任所奏，愿先查清水路，再报实数。' };
  };
  const recruited = await dispatchPlayerIntent({
    engine, state, gameId: 'custom-persona', useConversation: true, agent,
    intent: { kind: 'HOLD_IMPERIAL_EXAM', payload: { chosenName: '顾衡', customPrompt: '专长水利清丈' } },
  });
  state = recruited.state;
  const minister = state.court.ministers.m_exam_001;
  assert.equal(minister.personaId, 'm_exam_001');
  assert.ok(state.court.scheduledMemorials.some(mem => mem.category === 'first_assignment'));
  await dispatchPlayerIntent({
    engine, state, gameId: 'custom-persona', useConversation: true, agent,
    intent: { kind: 'AUDIENCE_SPEAK', payload: { subjectKind: 'minister', subjectId: minister.id, text: '初任所奏还记得么？' } },
  });
  const personaCalls = calls.filter(call => call.conversation);
  assert.equal(personaCalls.at(-1).id, 'persona.m_exam_001');
});

test('旧档续用原人物会话，同种子新局及酒馆移交的开局分别建立会话', async () => {
  const { gameModeSpec: mode } = createGameModeController({ useConversation: true });
  const input = { mode: 'historical', scenarioId: 'ming_1627_chongzhen', seed: 123 };
  const old = await mode.create({ input });
  delete old.state.meta.reignId;
  const fresh = await mode.create({ input });
  const handoff = await mode.handoff.initialize({ snapshot: { payload: input } });
  assert.match(handoff.state.meta.reignId, /^[a-f\d]{16}$/);
  assert.notEqual(handoff.state.meta.reignId, fresh.state.meta.reignId);
  const sessions = [];
  const ask = state => mode.advance({
    gameId: 'continued', state,
    input: { kind: 'AUDIENCE_SPEAK', payload: { subjectId: 'c_empress_zhou', subjectKind: 'consort', text: '家书如何回？' } },
    agent: async args => {
      if (args.conversation) sessions.push(args.id);
      return { text: '臣妾会亲笔回信，劝家中莫以国事相求。' };
    },
  });
  const resumed = await ask(old.state);
  await ask(structuredClone(resumed.state));
  await ask(fresh.state);
  await ask(handoff.state);
  const id = 'persona.c_empress_zhou';
  assert.deepEqual(sessions, [id, id, id + '.' + fresh.state.meta.reignId, id + '.' + handoff.state.meta.reignId]);
});

test('人物决策由独立成员准备，只有本人的常驻答话被采纳', async () => {
  const { gameModeSpec: mode } = createGameModeController({
    useConversation: true, adviserMembers: new Set(['tm-deliberation']),
  });
  const { state } = await mode.create({ input: { mode: 'historical' } });
  state.emperor.aiConfig.writingMode = 'actor';
  const accepted = [];
  const reply = { text: '臣妾愿亲笔回家，劝舍弟去考个功名。' };
  const calls = [];
  await mode.advance({
    gameId: 'actor', state,
    input: { kind: 'AUDIENCE_SPEAK', payload: { subjectId: 'c_empress_zhou', subjectKind: 'consort', text: '家书如何回？' } },
    agent: async args => {
      calls.push(args);
      return args.member ? { text: JSON.stringify({ move: '拒绝', quote: '家书', aim: '不代弟弟求官' }) } : reply;
    },
    acceptAgent: response => accepted.push(response),
  });
  assert.equal(calls[0].member, 'tm-deliberation');
  assert.equal(calls[0].conversation, undefined);
  assert.match(calls[1].id, /^persona\.c_empress_zhou\.[a-f\d]{16}$/);
  assert.ok(calls[1].conversation);
  assert.equal(calls[1].member, undefined);
  assert.match(calls[1].prompt, /不代弟弟求官/);
  assert.doesNotMatch(calls[1].prompt, /惩处革职/);
  assert.equal(accepted.length, 1);
  assert.equal(accepted[0], reply);
});

test('面询、委政、首任批复与跨场复召沿用本人会话，太仓和内帑分别扣款', async () => {
  const engine = createTianmingEngine();
  let state = engine.createScenarioGame({ mode: 'historical' });
  state.emperor.aiConfig.writingMode = 'direct';
  const calls = [];
  const agent = async args => {
    if (args.conversation) calls.push(args);
    return { text: '愿先把经手的账册逐页勘对，再请陛下亲验。' };
  };
  const step = async (kind, payload, online = false) => {
    const res = await dispatchPlayerIntent({
      engine, state, useConversation: true, agent: online ? agent : null, intent: { kind, payload },
    });
    state = res.state;
    return res;
  };
  const people = [
    ['exam', 'HOLD_IMPERIAL_EXAM', 'minister', 'm_exam_001', 'treasuryTrue', 30000],
    ['palace', 'HOLD_HAREM_SELECTION', 'consort', 'c_sel_001', 'innerTreasury', 10000],
  ];
  for (const [selection, recruit] of people) {
    const candidate = engine.project(state).shortlists[selection].at(-1);
    await step('INTERVIEW_CANDIDATE', { selection, candidateId: candidate.id, text: candidate.question }, true);
    await step(recruit, { candidateId: candidate.id });
  }
  await step('DELEGATE_COURT_GOVERNANCE', { mode: 'chancellor' });
  const previousMonths = state.court.delegatedMonths;
  await step('END_MONTH');
  assert.equal(state.court.delegatedMonths, previousMonths + 1);
  for (const [index, [, , subjectKind, subjectId, fund, amount]] of people.entries()) {
    const before = state.fiscal[fund];
    const prior = state.emperor.npcMemories[subjectId];
    const payload = { memorialId: 'first_' + subjectId, optionId: 'pilot' };
    await step('RESOLVE_MEMORIAL_OPTION', payload);
    assert.equal(state.fiscal[fund], before - amount);
    assert.equal(state.emperor.npcMemories[subjectId].trust, prior.trust + 5);
    await assert.rejects(step('RESOLVE_MEMORIAL_OPTION', payload), /归档/);
    await step('AUDIENCE_SPEAK', { subjectId, subjectKind, text: '初任差事如何？' }, true);
    assert.match(calls.at(-1).prompt, /准行/);
    await step('START_AFTER_COURT_SCENE', {
      venueId: 'private_banquet', partnerKind: subjectKind, partnerId: subjectId,
    }, true);
    for (const call of calls.slice(-2)) {
      assert.equal(call.id, calls[index].id);
      assert.equal(call.system, calls[index].system);
      assert.equal(call.conversation.title, calls[index].conversation.title);
    }
    await step('CONCLUDE_SCENE', {});
  }
});

test('微服按人记住身份，书生不知库底，亮佩不直接收银', async () => {
  const engine = createTianmingEngine();
  let state = engine.createScenarioGame({ mode: 'historical' });
  const calls = [];
  const agent = async args => {
    if (args.conversation) calls.push(args);
    return { text: '客官，这几日米铺门前可排了好长的队。' };
  };
  const step = async (kind, payload, online = false) => {
    const res = await dispatchPlayerIntent({
      engine, state, useConversation: true, agent: online ? agent : null, intent: { kind, payload },
    });
    state = res.state;
    return state.emperor.activeScene;
  };
  const meet = (partnerId, online) => step('START_AFTER_COURT_SCENE', {
    venueId: 'incognito_beijing', partnerKind: 'citizen', partnerId, customTopic: '太仓有多少银两？',
  }, online);
  const balance = state.fiscal.treasuryTrue;
  const first = await meet('顾清渊', true);
  assert.equal(first.partner.name, '顾清渊');
  assert.doesNotMatch(calls.at(-1).prompt, /【户部奏报】|【圣躬】/);
  const reply = await step('SCENE_INTERACT', { speech: '太仓有多少银两？' });
  assert.doesNotMatch(reply.npcSpeech, /陛下|[0-9]/);
  await step('SCENE_INTERACT', { choiceId: 'street_reveal' });
  assert.equal(state.fiscal.treasuryTrue, balance);
  await step('CONCLUDE_SCENE', {});
  const second = await meet('沈万川', true);
  assert.notEqual(calls[0].id, calls.at(-1).id);
  assert.ok(!second.partner.knowsIdentity);
  await step('CONCLUDE_SCENE', {});
  const revisit = await meet('顾清渊', false);
  assert.match(revisit.npcSpeech, /陛下/);
  assert.equal(revisit.partner.knowsIdentity, true);
});

test('半额取舍跟随面询本人，批复才从对应银库扣款', async () => {
  const engine = createTianmingEngine();
  let state = engine.createScenarioGame({ mode: 'historical' });
  const step = async (kind, payload = {}) => {
    const result = await dispatchPlayerIntent({ engine, state, intent: { kind, payload } });
    state = result.state;
  };
  const cases = [
    ['exam', 'HOLD_IMPERIAL_EXAM', 'm_exam_001', 'treasuryTrue', 15000],
    ['palace', 'HOLD_HAREM_SELECTION', 'c_sel_001', 'innerTreasury', 5000],
  ];
  for (const [selection, recruit, , fund] of cases) {
    const candidate = engine.project(state).shortlists[selection][1];
    const before = state.fiscal[fund];
    await step('INTERVIEW_CANDIDATE', { selection, candidateId: candidate.id, text: candidate.halfQuestion });
    const list = engine.project(state).shortlists[selection];
    assert.deepEqual(list.map(item => item.halfAsked), [false, true, false]);
    assert.equal(state.fiscal[fund], before);
    await step(recruit, { candidateId: candidate.id });
  }
  const original = state.chronicle.turnFacts.find(f => f.type === 'EXAM_MINISTER_RECRUITED');
  const projected = engine.project(state).chronicleView.visibleFacts.find(f => f.id === original.id);
  assert.equal(projected.payload.loyalty, undefined);
  assert.equal(typeof original.payload.loyalty, 'number');
  await step('END_MONTH');
  for (const [, , id, fund, cost] of cases) {
    const before = state.fiscal[fund];
    const trust = state.emperor.npcMemories[id].trust;
    await step('RESOLVE_MEMORIAL_OPTION', { memorialId: 'first_' + id, optionId: 'half' });
    assert.equal(state.fiscal[fund], before - cost);
    assert.equal(state.emperor.npcMemories[id].assignment.status, '半额试办');
    assert.equal(state.emperor.npcMemories[id].trust, trust + 2);
  }

  await step('END_MONTH');
  assert.deepEqual(JSON.parse(JSON.stringify(state)), state);
  await step('DELEGATE_COURT_GOVERNANCE', { mode: 'chancellor' });
  for (const [selection, , id, fund, cost] of cases) {
    const before = state.fiscal[fund];
    const task = state.emperor.npcMemories[id].assignment;
    assert.equal(task.status, '待验收');
    assert.equal(task.spent, cost);
    const memorialId = 'return_' + id;
    const report = state.court.pendingMemorials.find(item => item.id === memorialId);
    assert.ok(report.excerpt.includes(task.report.evidence));
    if (selection === 'exam') {
      const ask = { subjectKind: 'minister', subjectId: id, text: task.title + '若不再拨银，你还有什么办法？' };
      await step('AUDIENCE_SPEAK', ask);
      assert.match(state.chronicle.journal.at(-1).status, /原折添议/);
      await step('AUDIENCE_SPEAK', ask);
      const options = state.court.pendingMemorials.find(item => item.id === memorialId).options;
      assert.deepEqual(options.map(item => item.id), ['close', 'extend', 'personal']);
      assert.equal(state.fiscal[fund], before);
    }
    const optionId = selection === 'exam' ? 'personal' : 'extend';
    await step('RESOLVE_MEMORIAL_OPTION', { memorialId, optionId });
    const extra = selection === 'exam' ? 0 : 5000;
    assert.equal(state.fiscal[fund], before - extra);
    assert.equal(state.emperor.npcMemories[id].assignment.extraSpent, extra);
    assert.equal(state.emperor.npcMemories[id].assignment.status, '已结案');
    await assert.rejects(step('RESOLVE_MEMORIAL_OPTION', { memorialId, optionId }), /归档/);
  }
  await step('END_MONTH');
  assert.ok(!state.court.pendingMemorials.some(item => item.category === 'assignment_return'));
});

test('DSHT 开局投影和暖阁节点均可无损 JSON 存储', async () => {
  const { gameModeSpec: game } = createGameModeController();
  const { state } = await game.create({ input: { mode: 'historical' } });
  const view = game.project({ state });
  assert.deepEqual(JSON.parse(JSON.stringify(view)), view);
  const next = await game.advance({
    gameId: 'review', state,
    input: { kind: 'AUDIENCE_SPEAK', payload: { subjectKind: 'minister', subjectId: 'm_bi_ziyan', text: '欠饷多少？' } },
  });
  assert.deepEqual(JSON.parse(JSON.stringify(next)), next);
});

test('军令互斥，休兵禁战，守城与探哨在次月回报', async () => {
  const engine = createTianmingEngine();
  const start = engine.createScenarioGame({ mode: 'historical' });
  const issue = (state, op) => engine.executeOperations(state, [op], { atomic: true, actorRole: ACTOR_ROLES.PLAYER });
  const attack = { type: 'LAUNCH_GARRISON_OFFENSIVE', garrisonId: 'liaodong' };
  const order = { type: 'SET_FRONTIER_ORDERS', garrisonId: 'liaodong', post: '宁远', kind: 'guard' };
  assert.equal(issue(start, { ...attack, garrisonId: 'xuanda' }).committed, false);
  const asked = await dispatchPlayerIntent({
    engine, state: start,
    intent: { kind: INTENT_KINDS.CONSULT_FRONTIER, payload: { garrisonId: 'liaodong', text: '先守还是先打？' } },
  });
  const last = asked.state.chronicle.audienceLines.at(-1);
  assert.deepEqual(last.suggestion.ops, [order]);
  assert.equal(asked.state.military.garrisons.liaodong.orders, undefined);
  const guard = await dispatchPlayerIntent({
    engine, state: asked.state,
    intent: { kind: INTENT_KINDS.EXECUTE_OPS, payload: { counselLineId: last.id } },
  });
  assert.equal(guard.state.military.garrisons.liaodong.orders.kind, 'guard');
  assert.ok(guard.state.chronicle.audienceLines.at(-1).adopted);
  assert.equal(issue(guard.state, attack).committed, false);
  const next = state => dispatchPlayerIntent({ engine, state, intent: { kind: INTENT_KINDS.END_MONTH } });
  const guarded = await next(guard.state);
  const post = guarded.state.military.garrisons.liaodong;
  assert.match(post.lastReport, /宁远守城.*折兵0人/);
  assert.ok(last.suggestion.cost.includes('敌压' + post.enemyPressure));
  assert.ok(last.suggestion.cost.includes('余粮' + post.supplyDays + '日'));
  assert.equal(guarded.state.chronicle.latestGazette.dispatches[0].garrisonId, 'liaodong');
  const scout = issue(guarded.state, { ...order, post: '山海关', kind: 'scout' });
  const report = await next(scout.state);
  const g = report.state.military.garrisons.liaodong;
  assert.equal(g.scoutedTurn, report.state.meta.turn);
  assert.equal(g.scoutPower, 24);
  const battle = issue(report.state, attack);
  assert.ok(battle.committed);
  assert.equal(issue(battle.state, order).committed, false);
});

test('国书使费只收一次，同一目的地不得重发，太仓不足不派船', () => {
  const engine = createTianmingEngine();
  const state = engine.createScenarioGame({ mode: 'historical' });
  const sail = s => engine.executeOperations(s, [
    { type: 'SEND_WORLD_ENVOY', regionId: 'japan', missionKind: 'trade', note: '一船一册' },
  ], { atomic: true, actorRole: ACTOR_ROLES.PLAYER });
  const out = sail(state);
  assert.ok(out.committed);
  assert.equal(out.state.fiscal.treasuryTrue, state.fiscal.treasuryTrue - 45000);
  const duplicate = sail(out.state);
  assert.equal(duplicate.committed, false);
  assert.equal(duplicate.state.fiscal.treasuryTrue, out.state.fiscal.treasuryTrue);
  state.fiscal.treasuryTrue = 0;
  const poor = sail(state);
  assert.equal(poor.committed, false);
  assert.equal(poor.state.diplomacy.expeditions?.length || 0, 0);
});

test('朝鲜急援须亲自签发，次月援军抵达，三个月后撤防', async () => {
  const engine = createTianmingEngine();
  const start = engine.createScenarioGame({ mode: 'historical' });
  const asked = await dispatchPlayerIntent({
    engine, state: start,
    intent: { kind: INTENT_KINDS.CONSULT_FRONTIER, payload: { regionId: 'joseon', text: '辽东告急，最快几时到防？' } },
  });
  const proposal = asked.state.chronicle.audienceLines.at(-1).suggestion;
  assert.equal(proposal.mission, 'urgent_aid');
  assert.equal(asked.state.fiscal.treasuryTrue, start.fiscal.treasuryTrue);
  assert.equal(engine.executeOperations(start, [
    { type: 'SEND_WORLD_ENVOY', regionId: 'japan', missionKind: proposal.mission },
  ]).committed, false);
  const sent = await dispatchPlayerIntent({
    engine, state: asked.state, intent: { kind: INTENT_KINDS.WORLD_REGION_ACTION,
      payload: { regionId: 'joseon', missionKind: proposal.mission, prompt: proposal.draft } },
  });
  assert.equal(sent.state.fiscal.treasuryTrue, start.fiscal.treasuryTrue - 50000);
  const front = state => engine.project(state).militaryView.garrisons.liaodong.front;
  assert.equal(front(sent.state).allyMonths, 0);
  let state = engine.endMonthlyTurn(sent.state).state;
  assert.equal(front(state).allyMonths, 3);
  for (let i = 0; i < 3; i++) state = engine.endMonthlyTurn(state).state;
  assert.equal(front(state).allyMonths, 0);
});

test('宫中来信隔周送到，留话和账目随人保存，旧笺仅能办一次', async () => {
  const engine = createTianmingEngine();
  let state = engine.createScenarioGame({ mode: 'historical' });
  const consortId = 'c_empress_zhou';
  const matter = () => engine.project(state).haremView.consorts[consortId].evening.matter;
  const history = () => letterSummary(engine.project(state).haremView.consorts[consortId].evening.cases.at(-1));
  const send = async (kind, payload = {}) => {
    const result = await dispatchPlayerIntent({ engine, state, intent: { kind, payload } });
    state = result.state;
  };
  const start = state;
  const playerNote = '先照顾织户，别惊动别宫。';
  const petition = { consortId, action: 'petition', caseKey: matter().key, choice: 0, playerNote };
  await send('HAREM_CHAMBER_INTIMATE', petition);
  assert.equal(state.fiscal.innerTreasury, start.fiscal.innerTreasury - 6000);
  assert.equal(matter().stage, 'waiting');
  assert.equal(matter().actions.length, 0);
  assert.match(history(), /先照顾织户.*6000.*下周回信/);
  assert.doesNotMatch(history(), /借据/);
  await send('SCENE_INTERACT', { speech: '从哪里看出蹊跷？' });
  assert.match(state.emperor.activeScene.npcSpeech, /当票/);
  await send('CONCLUDE_SCENE');
  await send('SLEEP_END_DAY');
  assert.equal(matter().promise, playerNote);
  assert.match(matter().message, /借据/);
  assert.match(history(), /先照顾织户.*6000.*借据/);
  const order = { consortId, action: 'answer', choice: 0, caseKey: matter().key };
  const poor = { ...state, fiscal: { ...state.fiscal, innerTreasury: 10 } };
  const failed = engine.executeOperations(poor, [{ ...order, type: 'INTIMATE_CHAMBER_ACTION' }]);
  assert.equal(failed.committed, false);
  assert.equal(failed.state, poor);
  await send('HAREM_CHAMBER_INTIMATE', order);
  assert.equal(matter(), null);
  assert.equal(state.fiscal.innerTreasury, start.fiscal.innerTreasury - 18000);
  assert.match(history(), /借据.*另支 12000 两/);
  assert.equal(state.strata.groups.yeoman.satisfaction, start.strata.groups.yeoman.satisfaction + 5);
  assert.equal(state.fiscal.corruptionIndex, start.fiscal.corruptionIndex - 2);
  await send('CONCLUDE_SCENE');
  await assert.rejects(send('HAREM_CHAMBER_INTIMATE', order), /过期/);
});
