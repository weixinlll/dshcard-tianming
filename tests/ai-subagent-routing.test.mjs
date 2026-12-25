import test from 'node:test';
import assert from 'node:assert/strict';
import { createTianmingEngine } from '../src/host/create-engine.mjs';
import { dispatchPlayerIntent, INTENT_KINDS } from '../src/ai/intent-router.mjs';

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
    calls.push(callArgs);
    if (callArgs.id.endsWith(':scene-extractor')) {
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
    if (callArgs.id.endsWith(':golden-hall-debate')) {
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
  const audCall = calls[0];
  assert.equal(audCall.id, `${gameId}:20261225:persona:c_empress_zhou`);
  assert.equal(audCall.conversation?.selection?.model, 'claude-sonnet-4');
  assert.match(audCall.system, /酒馆私设/);

  // 3b. Harem Bedchamber Intimacy with Empress Zhou -> SAME persona:c_empress_zhou + auto-opens In-Card Theater!
  const haremRes = await dispatchPlayerIntent({
    engine,
    state,
    gameId,
    useConversation: true,
    agent: mockAgent,
    acceptAgent,
    intent: {
      kind: INTENT_KINDS.HAREM_CHAMBER_INTIMATE,
      payload: { consortId: 'c_empress_zhou', action: 'bedchamber', playerNote: '今夜只愿与皇后静坐红帐' },
    },
  });
  state = haremRes.state;
  const haremWriterCall = calls[1];
  const haremExtractorCall = calls[2];
  assert.equal(haremWriterCall.id, `${gameId}:20261225:persona:c_empress_zhou`);
  assert.equal(haremWriterCall.conversation?.selection?.model, 'claude-sonnet-4');
  assert.equal(haremExtractorCall.id, `${gameId}:scene-extractor`);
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
  assert.equal(calls[3].id, `${gameId}:20261225:persona:c_empress_zhou`);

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
  const debateCall = calls.find(c => c.id === `${gameId}:golden-hall-debate`);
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
