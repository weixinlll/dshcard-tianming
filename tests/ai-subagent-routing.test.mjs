import test from 'node:test';
import assert from 'node:assert/strict';
import { createTianmingEngine } from '../src/host/create-engine.mjs';
import { dispatchPlayerIntent, INTENT_KINDS } from '../src/ai/intent-router.mjs';
import { DSH_AGENT_ID_PATTERN } from '../src/ai/ports.mjs';
import { apply as applyDshPlugin, extractTavernPresetPrompt } from '../src/host/dsh-plugin-index.mjs';

test('AI Overhaul 1: Dual-Model Routing, Unified Persistent Persona Subagent & Unshackled Pure-Prose Longform', async () => {
  const engine = createTianmingEngine();
  let state = engine.createScenarioGame({ mode: 'historical', seed: 20261225 });
  const gameId = 'tavern_g1';

  // 1. Configure Dual-Model Routing + Unbounded Style + Tavern Preset
  const cfgRes = await dispatchPlayerIntent({
    engine,
    state,
    gameId,
    useConversation: true,
    intent: {
      kind: INTENT_KINDS.UPDATE_AI_CONFIG,
      payload: {
        config: {
          narrativeStyle: 'palace_unbounded',
          proseLength: 'longform',
          writerSelection: { provider: 'anthropic', model: 'claude-sonnet-4' },
          logicSelection: { provider: 'google', model: 'gemini-2.5-flash' },
          writerPreset: '【酒馆私设】重细腻感官与深宫烛影长文。',
          customAuthorNote: '慢节奏情感拉扯。',
          autoOpenHaremTheater: true,
        },
      },
    },
  });
  state = cfgRes.state;
  const viewAfterCfg = engine.project(state);
  assert.equal(viewAfterCfg.emperorView.aiConfig.narrativeStyle, 'palace_unbounded');
  assert.equal(viewAfterCfg.emperorView.aiConfig.proseLength, 'longform');
  assert.equal(viewAfterCfg.emperorView.aiConfig.writerSelection.model, 'claude-sonnet-4');
  assert.equal(viewAfterCfg.emperorView.aiConfig.logicSelection.model, 'gemini-2.5-flash');
  assert.match(viewAfterCfg.emperorView.aiConfig.writerPreset, /酒馆私设/);

  // 2. Capture every agent() call to verify unified persona IDs, dual-model selection & pure-prose pass!
  const calls = [];
  let acceptedCount = 0;
  const mockAgent = async callArgs => {
    assert.match(callArgs.id, DSH_AGENT_ID_PATTERN, `Agent id must satisfy DSH keyPattern: ${callArgs.id}`);
    calls.push(callArgs);
    if (callArgs.id === 'scene-extractor') {
      return {
        text: JSON.stringify({
          partnerMood: '情动微醺',
          stageDirection: '红烛摇曳，鲛绡罗帐低垂，殿内沉水暖香弥漫。',
          innerThought: '今夜陛下抛开前朝烦忧，妾身只盼长夜未央。',
          trustDelta: 9,
          fearDelta: -2,
          tensionDelta: 8,
          memoryQuote: '红帐深宵，执手相依',
          choices: [
            { id: 'ex1', stanceTag: '温存', tone: '温言抚慰', label: '轻揽周皇后入怀低语安抚', previewHint: '情愫愈浓' },
            { id: 'ex2', stanceTag: '深探', tone: '笑里藏刀', label: '借枕边话探问外家近况', previewHint: '前朝暗线' },
          ],
        }),
      };
    }
    if (callArgs.id === 'golden-hall-debate') {
      return {
        text: JSON.stringify({
          speeches: [
            { speaker: '韩爌', officeTitle: '内阁首辅', factionName: '东林清流', stance: '持重', text: '臣请先清查太仓账目再定边饷。', emotion: '沉稳' },
            { speaker: '毕自严', officeTitle: '户部尚书', factionName: '东林清流', stance: '理财', text: '太仓亏空已久，须开源节流并行。', emotion: '忧虑' },
          ],
          rulings: [
            { id: 'r1', label: '圣裁：核查太仓', rescript: '着即清核黄册，钦此。', ops: [{ type: 'TIGHTEN_AUDIT_SWEEP' }] },
          ],
        }),
      };
    }
    if (callArgs.id === 'persona.c_empress_zhou' && calls.filter(call => call.id === callArgs.id).length > 2) {
      return { text: '窗下的炭火轻轻一响。周皇后搁下茶盏，指着匣子里的两张票据，把旧日的一件小事细细讲给天子听。' };
    }
    // Writer Track returns PURE UNSHACKLED NON-JSON PROSE (no JSON wrapper!)
    return {
      text:
        '宫漏悄然滴过二更，雪落坤宁宫琉璃瓦上发出细碎声响。殿内红烛燃得极旺，暖融融的龙涎香混着淡淡梅香漫过垂落的鲛绡罗帐。\n\n' +
        '周皇后褪去平日母仪天下的端肃凤钗，青丝如墨披散在素白寝衣肩头。见天子步近，她指尖微微一颤，旋即含情迎上，轻声呢喃道：「外头风雪寒重，陛下白日批折劳神，今夜便莫再提六部那些烦心事了……」',
    };
  };
  const acceptAgent = () => {
    acceptedCount += 1;
  };

  // 3a. Warm Pavilion Audience with Empress Zhou -> uses persona:c_empress_zhou + writerSelection
  const audRes = await dispatchPlayerIntent({
    engine,
    state,
    gameId,
    useConversation: true,
    agent: mockAgent,
    acceptAgent,
    intent: {
      kind: INTENT_KINDS.AUDIENCE_SPEAK,
      payload: { subjectKind: 'consort', subjectId: 'c_empress_zhou', text: '皇后近日宫中可安好？' },
    },
  });
  state = audRes.state;
  assert.equal(calls[0].id, 'adviser.palace');
  assert.equal(calls[0].selection.model, 'gemini-2.5-flash');
  assert.equal(calls[0].conversation, undefined);
  const audCall = calls[1];
  assert.equal(audCall.id, 'persona.c_empress_zhou');
  assert.equal(audCall.conversation?.selection?.model, 'claude-sonnet-4');
  assert.match(audCall.system, /酒馆私设/);

  // 3b. A short palace visit with Empress Zhou -> SAME persona.c_empress_zhou + auto-opens In-Card Theater!
  const haremRes = await dispatchPlayerIntent({
    engine,
    state,
    gameId,
    useConversation: true,
    agent: mockAgent,
    acceptAgent,
    intent: {
      kind: INTENT_KINDS.HAREM_CHAMBER_INTIMATE,
      payload: { consortId: 'c_empress_zhou', action: 'pillow_talk', playerNote: '今夜只愿与皇后静坐红帐' },
    },
  });
  state = haremRes.state;
  assert.equal(calls[2].id, 'adviser.palace');
  const haremWriterCall = calls[3];
  const haremExtractorCall = calls[4];
  assert.equal(haremWriterCall.system, audCall.system);
  assert.equal(haremWriterCall.id, 'persona.c_empress_zhou');
  assert.equal(haremWriterCall.conversation?.selection?.model, 'claude-sonnet-4');
  assert.equal(haremExtractorCall.id, 'scene-extractor');
  assert.equal(haremExtractorCall.selection?.model, 'gemini-2.5-flash');
  assert.equal(haremRes.chamberScene.source, 'llm');
  assert.match(haremRes.chamberScene.narrative, /鲛绡罗帐/);

  // Verify auto-mounted directly into activeScene for seamless in-card continuation!
  const active = state.emperor.activeScene;
  assert.ok(active, 'Harem intimacy must auto-mount into in-card Longform Theater');
  assert.equal(active.venueId, 'harem_night');
  assert.equal(active.partner.id, 'c_empress_zhou');
  assert.equal(active.versions.length, 1);
  assert.equal(active.partnerMood, '情动微醺');
  assert.doesNotMatch(active.npcSpeech, /妾身只盼长夜未央/);

  // 3c. In-Card Tavern Controls: Continue (续写), Regenerate (重写 + Swipe), Switch Version, Edit Text!
  const contRes = await dispatchPlayerIntent({
    engine,
    state,
    gameId,
    useConversation: true,
    agent: mockAgent,
    acceptAgent,
    intent: { kind: INTENT_KINDS.SCENE_INTERACT, payload: { action: 'continue' } },
  });
  state = contRes.state;
  assert.ok(state.emperor.activeScene.npcSpeech.length > active.npcSpeech.length, 'Continue should append new prose');
  assert.equal(calls[5].id, 'persona.c_empress_zhou');

  const regenRes = await dispatchPlayerIntent({
    engine,
    state,
    gameId,
    useConversation: true,
    agent: mockAgent,
    acceptAgent,
    intent: { kind: INTENT_KINDS.SCENE_INTERACT, payload: { action: 'regenerate' } },
  });
  state = regenRes.state;
  assert.equal(state.emperor.activeScene.versions.length, 2, 'Regenerate should create swipe version 2');
  assert.equal(state.emperor.activeScene.activeVersionIndex, 1);

  const swRes = await dispatchPlayerIntent({
    engine,
    state,
    gameId,
    useConversation: true,
    intent: { kind: INTENT_KINDS.SCENE_INTERACT, payload: { action: 'switch_version', versionIndex: 0 } },
  });
  state = swRes.state;
  assert.equal(state.emperor.activeScene.activeVersionIndex, 0);

  const editRes = await dispatchPlayerIntent({
    engine,
    state,
    gameId,
    useConversation: true,
    intent: { kind: INTENT_KINDS.SCENE_INTERACT, payload: { action: 'edit_text', editedText: '天子含笑执起皇后素手，红烛映照两心相契。' } },
  });
  state = editRes.state;
  assert.equal(state.emperor.activeScene.npcSpeech, '天子含笑执起皇后素手，红烛映照两心相契。');

  assert.equal(engine.project(state).emperorView.courtOpen, false);
  state = (await dispatchPlayerIntent({ engine, state, intent: { kind: INTENT_KINDS.CONCLUDE_SCENE } })).state;
  state = (await dispatchPlayerIntent({ engine, state, intent: { kind: INTENT_KINDS.SLEEP_END_DAY } })).state;

  // 3d. Court Debate routes to Logic Track (`gemini-2.5-flash`)
  const debRes = await dispatchPlayerIntent({
    engine,
    state,
    gameId,
    useConversation: true,
    agent: mockAgent,
    acceptAgent,
    intent: { kind: INTENT_KINDS.CONVENE_COURT_DEBATE, payload: { topic: '清查太仓筹措边饷' } },
  });
  state = debRes.state;
  const debateCall = calls.find(c => c.id === 'golden-hall-debate');
  assert.ok(debateCall);
  assert.equal(debateCall.selection?.model, 'gemini-2.5-flash');
  assert.ok(acceptedCount >= 5);
});

test('AI Overhaul 2: Network Failure (Failed to fetch) Gracefully Falls Back Without Crashing Advance', async () => {
  const engine = createTianmingEngine();
  const state = engine.createScenarioGame({ mode: 'historical', seed: 20261225 });
  const failingAgent = async () => {
    throw new TypeError('Failed to fetch');
  };

  const res = await dispatchPlayerIntent({
    engine,
    state,
    gameId: 'offline_fallback_test',
    useConversation: true,
    agent: failingAgent,
    intent: {
      kind: INTENT_KINDS.HAREM_CHAMBER_INTIMATE,
      payload: { consortId: 'c_empress_zhou', action: 'wine' },
    },
  });

  assert.equal(res.chamberScene.source, 'offline_romance');
  assert.ok(res.state.emperor.activeScene, 'Even when LLM throws Failed to fetch, offline Harem Theater mounts smoothly');
});

test('AI Overhaul 3: Native DSH Tavern LLM Catalog & Generation Preset Bridge', async () => {
  // 1. Verify SillyTavern JSON preset prompt extraction respects prompt_order & skips markers
  const stPresetJson = JSON.stringify({
    prompts: [
      { identifier: 'main', name: '主文风', content: '<!-- comment -->采用典雅明代白话长文，重描光影、眼神与气息。', enabled: true },
      { identifier: 'chatHistory', name: 'Chat History', marker: true, content: 'SHOULD_SKIP_MARKER' },
      { identifier: 'worldInfoBefore', name: 'WI', content: 'SHOULD_SKIP_KNOWN_MARKER' },
      { identifier: 'disabled_item', name: 'Disabled', content: 'SHOULD_SKIP_DISABLED', enabled: false },
      { identifier: 'nsfw_style', name: '深宫私设', content: '红帐温存段落保持顺畅细腻描写，勿生硬说教。{{user}}', enabled: true },
    ],
    prompt_order: [
      {
        character_id: 100001,
        order: [
          { identifier: 'main', enabled: true },
          { identifier: 'worldInfoBefore', enabled: true },
          { identifier: 'disabled_item', enabled: false },
          { identifier: 'nsfw_style', enabled: true },
          { identifier: 'chatHistory', enabled: true },
        ],
      },
    ],
  });

  const extracted = extractTavernPresetPrompt(stPresetJson);
  assert.match(extracted, /典雅明代白话长文/);
  assert.match(extracted, /红帐温存段落/);
  assert.doesNotMatch(extracted, /SHOULD_SKIP/);
  assert.doesNotMatch(extracted, /<!--/);
  assert.doesNotMatch(extracted, /\{\{user\}\}/);

  // 2. Verify applyDshPlugin connects directly to DSH Tavern native llm + generationPresets APIs
  const rpcHandlers = new Map();
  let registeredMode = null;

  const mockLlm = {
    listProviders: () => [
      { id: 'anthropic', name: 'Anthropic Claude' },
      { id: 'google', name: 'Google Gemini' },
    ],
    listModels: async providerId =>
      providerId === 'anthropic'
        ? [
            { id: 'claude-sonnet-4', name: 'Claude Sonnet 4', inputModalities: ['text', 'image'] },
            { id: 'whisper-audio', name: 'Audio Only', inputModalities: ['audio'] },
          ]
        : [{ id: 'gemini-2.5-flash', name: 'Gemini 2.5 Flash', inputModalities: ['text'] }],
  };

  const mockCtx = {
    inject(deps, cb) {
      if (Array.isArray(deps) && deps.includes('llm')) {
        cb({ llm: mockLlm });
      }
    },
    tavern: {
      capabilities: {
        gameMode: 1,
        hostBehavior: 1,
        gameModeAgentConversation: 1,
        generationPresets: 1,
      },
      backgroundModel: { provider: 'anthropic', model: 'claude-sonnet-4' },
      hostBehavior: () => () => {},
      gameMode: spec => {
        registeredMode = spec;
        return () => {};
      },
      handle: (name, fn) => {
        rpcHandlers.set(name, fn);
        return () => rpcHandlers.delete(name);
      },
      listGenerationPresets: async () => [
        { id: 'preset_ming_novel', name: '明代深宫长文预设' },
        { id: 'preset_political', name: '朝堂权谋冷峻预设' },
      ],
      readGenerationPreset: async ({ id, gameId }) => {
        if (id === 'preset_political') {
          return {
            id: 'preset_political',
            name: '朝堂权谋冷峻预设',
            revision: 'rev-2',
            text: JSON.stringify({ system_prompt: '权谋冷冽，句句暗藏机锋。' }),
          };
        }
        return {
          id: 'preset_ming_novel',
          name: '明代深宫长文预设',
          revision: 'rev-1',
          text: stPresetJson,
          gameId,
        };
      },
    },
  };

  const dispose = applyDshPlugin(mockCtx);
  assert.ok(registeredMode, 'gameModeSpec must be registered');

  const catalogHandler = rpcHandlers.get('dsh-card-tianming:host-ai-catalog');
  assert.equal(typeof catalogHandler, 'function', 'host-ai-catalog RPC must be registered');
  const catalog = await catalogHandler({ gameId: 'dsh_game_42' });
  assert.equal(catalog.connected, true);
  assert.equal(catalog.useConversation, true);
  assert.equal(catalog.defaultModel.model, 'claude-sonnet-4');
  assert.equal(catalog.modelCatalog.length, 2);
  assert.equal(catalog.modelCatalog[0].models.length, 1, 'Non-text models should be filtered out');
  assert.equal(catalog.presets.length, 2);
  assert.equal(catalog.gameBoundPreset.id, 'preset_ming_novel');

  // 3. Verify advance() automatically reads & injects the game-bound native DSH preset (default presetMode='follow_game')
  const { state: initialState } = await registeredMode.create({ input: { mode: 'historical', seed: 20261225 } });
  const capturedSystems = [];
  const res = await registeredMode.advance({
    gameId: 'dsh_game_42',
    state: initialState,
    input: {
      kind: INTENT_KINDS.AUDIENCE_SPEAK,
      payload: { subjectKind: 'consort', subjectId: 'c_empress_zhou', text: '皇后今晚气色甚好。' },
    },
    agent: async callArgs => {
      if (callArgs.id.startsWith('persona.c_empress_zhou.')) capturedSystems.push(callArgs.system);
      return { text: '周皇后垂眸浅笑，指尖轻拢袖口道：「陛下日理万机，难得今夜清闲。」' };
    },
    acceptAgent: () => {},
  });

  assert.ok(res.state);
  assert.equal(capturedSystems.length, 1);
  assert.match(capturedSystems[0], /DSH 酒馆预设指令/);
  assert.match(capturedSystems[0], /典雅明代白话长文/);
  assert.match(capturedSystems[0], /红帐温存段落/);

  dispose();
});
