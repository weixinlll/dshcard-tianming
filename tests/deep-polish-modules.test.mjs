import test from 'node:test';
import assert from 'node:assert/strict';

import { createTianmingEngine } from '../src/host/create-engine.mjs';
import { dispatchPlayerIntent } from '../src/ai/intent-router.mjs';
import { computeEdictExecutionRate } from '../src/domains/court-bureaucracy/index.mjs';
import { createPlayerIntent } from '../src/ui/contracts.mjs';
import { runArchetypeSimulation } from '../scripts/sim-balance.mjs';

test('Deep Polish 1: Jinyiwei Hook unlocks Estate Confiscation (抄家充饷) OR Secret Blackmail (+16% execution rate)', () => {
  const engine = createTianmingEngine();
  let state = engine.createScenarioGame({ mode: 'historical', seed: 20261225 });

  // Boost espionage budget & dispatch investigation on corrupt Consort-Kin Marquis Zhou Kui (integrity 34 -> strong hook)
  state = engine.executeOperations(state, [
    { type: 'ADJUST_FISCAL_LEVER', lever: 'espionageBudget', value: 100 },
    { type: 'DISPATCH_JINYIWEI_INVESTIGATION', targetMinisterId: 'm_zhou_kui' },
  ]).state;

  // Advance 2 months until investigation completes (progress >= 100)
  state = engine.endMonthlyTurn(state).state;
  state = engine.endMonthlyTurn(state).state;
  assert.equal(state.espionage.hooks.m_zhou_kui?.investigated, true);
  assert.equal(state.espionage.hooks.m_zhou_kui?.strength, 'strong');

  // Verify dynamic surprise memorial for Hook Confiscation/Blackmail spawned automatically!
  const hookMemorial = state.court.pendingMemorials.find(m => m.templateId === 'tpl_hook_confiscation');
  assert.ok(hookMemorial, 'Acquiring a strong Jinyiwei hook must trigger the secret confiscation/blackmail memorial');

  // Branch A: Confiscate illicit estate -> +280,000 silver & lowers corruption & shocks Empress Zhou at month-end
  const beforeArrears = state.fiscal.arrearsSilver;
  const beforeEmpressFavor = state.harem.consorts.c_empress_zhou.favor;
  const branchA = engine.executeOperations(state, [
    { type: 'CONFISCATE_ILLICIT_ESTATE', ministerId: 'm_zhou_kui' },
    { type: 'CONSUME_MINISTER_HOOK', ministerId: 'm_zhou_kui' },
  ]);
  assert.equal(branchA.committed, true);
  assert.equal(branchA.state.court.pendingMemorials.some(m => m.id === hookMemorial.id), false);
  assert.equal(engine.executeOperations(branchA.state, [
    { type: 'BLACKMAIL_MINISTER', ministerId: 'm_zhou_kui' },
  ]).committed, false);
  assert.ok(
    branchA.state.fiscal.arrearsSilver < beforeArrears || branchA.state.fiscal.treasuryTrue > state.fiscal.treasuryTrue,
    'Confiscating strong hook estate must inject 280,000 silver into Taicang / arrears repayment'
  );
  const settledA = engine.endMonthlyTurn(branchA.state).state;
  assert.ok(
    settledA.harem.consorts.c_empress_zhou.favor < beforeEmpressFavor,
    'Empress Zhou must react to her father Zhou Kui estate confiscation via FactEvent bus'
  );

  const news = settledA.harem.consorts.c_empress_zhou.familyNews;
  assert.match(news.cause, /周奎.*抄没/);
  assert.equal(news.favorDelta, -25);

  // Branch B: Secret Blackmail -> boosts loyalty to >= 88 and raises edict execution rate by +16%
  const baseExec = computeEdictExecutionRate(
    state.court.ministers.m_zhou_kui,
    state.emperor.dread,
    {},
    engine.balanceConfig.execution
  );
  const branchB = engine.executeOperations(state, [
    { type: 'BLACKMAIL_MINISTER', ministerId: 'm_zhou_kui' },
    { type: 'CONSUME_MINISTER_HOOK', ministerId: 'm_zhou_kui' },
  ]);
  assert.equal(branchB.committed, true);
  assert.ok(branchB.state.court.ministers.m_zhou_kui.loyalty >= 88);
  const blackmailedExec = computeEdictExecutionRate(
    branchB.state.court.ministers.m_zhou_kui,
    branchB.state.emperor.dread,
    {},
    engine.balanceConfig.execution
  );
  assert.ok(blackmailedExec >= baseExec + 0.15, 'Blackmailed minister must execute imperial edicts at a substantially higher rate');
});

test('Deep Polish 2: Secret Whisper Bamboo-Slips stay locked under low audit and unlock upon Jinyiwei Audit Sweep', () => {
  const engine = createTianmingEngine();
  let state = engine.createScenarioGame({ mode: 'historical', seed: 20261225 });

  // Force a dynamic memorial with secretWhisper while auditCoverage is 0.25 (< 0.38 threshold)
  state = engine.endMonthlyTurn(state).state;
  const viewLocked = engine.project(state);
  const memBefore = viewLocked.courtView.pendingMemorials.at(-1);
  assert.equal(memBefore.secretWhisper, null);
  assert.equal(memBefore.whisperLocked, true);

  // Execute TIGHTEN_AUDIT_SWEEP (+22% audit coverage -> 0.47 >= 0.38)
  state = engine.executeOperations(state, [{ type: 'TIGHTEN_AUDIT_SWEEP' }]).state;
  const viewUnlocked = engine.project(state);
  const memAfter = viewUnlocked.courtView.pendingMemorials.at(-1);
  assert.equal(memAfter.whisperLocked, false);
  assert.ok(typeof memAfter.secretWhisper === 'string' && memAfter.secretWhisper.length > 4);
});

test('Deep Polish 3: AI Golden Hall Three-Minister Debate works in both LLM Agent mode and Offline Synthesizer mode', async () => {
  const engine = createTianmingEngine();
  const state = engine.createScenarioGame({ mode: 'historical', seed: 20261225 });

  // 1. Offline Classical Synthesizer Mode
  const offlineDebateRes = await dispatchPlayerIntent({
    engine,
    state,
    intent: createPlayerIntent('CONVENE_COURT_DEBATE', { topic: '海禁开阖与月港西洋红夷大炮' }),
  });
  assert.equal(offlineDebateRes.turnEnd, false);
  const projected1 = engine.project(offlineDebateRes.state);
  assert.equal(projected1.courtView.activeDebate.speeches.length, 3);
  assert.equal(projected1.courtView.activeDebate.rulings.length, 3);

  // Execute one of the Debate's proposed rulings directly
  const rulingOps = projected1.courtView.activeDebate.rulings[0].ops;
  const executedRuling = await dispatchPlayerIntent({
    engine,
    state: offlineDebateRes.state,
    intent: createPlayerIntent('EXECUTE_OPS', { ops: rulingOps }),
  });
  assert.equal(executedRuling.state.diplomacy.seaBanPolicy, 'licensed_trade');

  // 2. Mocked LLM Agent Mode (verifying JSON parsing & acceptAgent callback)
  let acceptedCount = 0;
  const mockAgent = async () => ({
    text: JSON.stringify({
      speeches: [
        { speaker: '韩爌', officeTitle: '内阁首辅', factionName: '东林清流', stance: '考成肃贪', text: '宜行考成。', emotion: '沉稳' },
        { speaker: '毕自严', officeTitle: '户部尚书', factionName: '东林清流', stance: '内帑济急', text: '请发内帑。', emotion: '忧虑' },
      ],
      rulings: [
        { id: 'llm_r1', label: '准发内帑十万两', rescript: '准奏。', ops: [{ type: 'TRANSFER_INNER_TREASURY', amount: 100000 }] },
      ],
    }),
  });
  const llmDebateRes = await dispatchPlayerIntent({
    engine,
    state,
    agent: mockAgent,
    acceptAgent: () => {
      acceptedCount += 1;
    },
    intent: createPlayerIntent('CONVENE_COURT_DEBATE', { topic: '太仓筹饷' }),
  });
  assert.equal(acceptedCount, 1);
  assert.equal(llmDebateRes.state.chronicle.activeDebate.source, 'llm');
});

test('Deep Polish 4: Warm Pavilion Clan-Disgrace Memory, Actionable Counsel & AI Royal Historian Month-End Commentary', async () => {
  const engine = createTianmingEngine();
  let state = engine.createScenarioGame({ mode: 'historical', seed: 20261225 });

  // Give Zhou Kui an office first, then dismiss him so clanKinDisgraced triggers for Empress Zhou
  state = engine.executeOperations(state, [
    { type: 'PUNISH_MINISTER', ministerId: 'm_zhou_kui', severity: 'imprisoned' },
  ]).state;

  const audienceRes = await dispatchPlayerIntent({
    engine,
    state,
    intent: createPlayerIntent('AUDIENCE_SPEAK', {
      subjectKind: 'consort',
      subjectId: 'c_empress_zhou',
      text: '梓童近日宫中安否？',
    }),
  });
  const lastLine = audienceRes.state.chronicle.audienceLines.at(-1);
  assert.equal(lastLine.speaker, '周皇后');
  assert.ok(lastLine.text.includes('周奎'), 'Empress Zhou should recall her disgraced kinsman Zhou Kui in Warm Pavilion');
  assert.ok(lastLine.suggestion?.ops?.length > 0, 'Warm Pavilion response should attach an actionable counsel button');

  // Execute the counsel directly (TUTOR_IMPERIAL_HEIR)
  const beforeTalent = audienceRes.state.harem.heirs[0].talent;
  const tutored = await dispatchPlayerIntent({
    engine,
    state: audienceRes.state,
    intent: createPlayerIntent('EXECUTE_OPS', { ops: lastLine.suggestion.ops }),
  });
  assert.ok(tutored.state.harem.heirs[0].talent > beforeTalent);

  // Month-end with Mock AI Royal Historian
  let historianAccepted = 0;
  const monthEnded = await dispatchPlayerIntent({
    engine,
    state: tutored.state,
    agent: async () => ({ text: '{"commentary":"史臣曰：外戚伏法而储教日隆，帝心刚柔并济矣。"}' }),
    acceptAgent: () => {
      historianAccepted += 1;
    },
    intent: createPlayerIntent('END_MONTH'),
  });
  assert.equal(monthEnded.turnEnd, true);
  assert.equal(historianAccepted, 1);
  assert.equal(
    monthEnded.state.chronicle.entries.at(-1).historianCommentary,
    '史臣曰：外戚伏法而储教日隆，帝心刚柔并济矣。'
  );
});

test('Deep Polish 5: 120-Month (10-Year) Multi-Archetype Stability & Cliodynamics Divergence Verification', () => {
  const reformist = runArchetypeSimulation('reformist', { months: 120, seed: 20261225 });
  const tyrant = runArchetypeSimulation('tyrant', { months: 120, seed: 20261225 });

  assert.ok(
    reformist.unlockedReforms.length >= 4,
    `Reformist emperor should unlock >=4 reforms over 10 years (got ${reformist.unlockedReforms.join(',')})`
  );
  assert.ok(
    reformist.corruptionIndex < tyrant.corruptionIndex,
    'Reformist kaocheng governance must substantially lower corruption compared to tyrant'
  );
  assert.ok(
    reformist.psi < tyrant.psi,
    `Reformist PSI (${reformist.psi}) must stay far safer than tyrant PSI (${tyrant.psi})`
  );
  assert.ok(
    tyrant.vagrantPop > reformist.vagrantPop + 1000,
    'Tyrannical over-taxation (>65) must drive massive yeoman -> vagrant immiseration'
  );
});

test('Deep Polish 6: Emergent AI Twist Loop — Freeform Decree Outcome, Random Encounter Quota, Monthly Gazette & Dynasty Goals', async () => {
  const engine = createTianmingEngine();
  let state = engine.createScenarioGame({ mode: 'historical', seed: 20261225 });

  // 1. A handwritten annotation is saved without executing unreviewed orders.
  const freeformRes = await dispatchPlayerIntent({
    engine,
    state,
    intent: createPlayerIntent('FREEFORM_EDICT', { text: '微服出宫去酒楼听百姓骂朕，暗访京师民情', noteOnly: true }),
  });
  assert.equal(freeformRes.turnEnd, false);
  state = freeformRes.state;
  const view1 = engine.project(state);
  assert.ok(view1.latestDecreeOutcome, 'Freeform edict must produce latestDecreeOutcome card');
  assert.ok(typeof view1.latestDecreeOutcome.headline === 'string' && view1.latestDecreeOutcome.headline.length > 0);
  assert.ok(typeof view1.latestDecreeOutcome.narrative === 'string' && view1.latestDecreeOutcome.narrative.length > 10);
  assert.ok(typeof view1.latestDecreeOutcome.outcomeTier === 'string');

  // 2. Trigger Random Encounter (微服听风) up to monthly quota (2/month)
  const enc1 = await dispatchPlayerIntent({
    engine,
    state,
    intent: createPlayerIntent('TRIGGER_RANDOM_ENCOUNTER', { focus: 'any' }),
  });
  assert.equal(enc1.turnEnd, false);
  state = enc1.state;
  const viewEnc1 = engine.project(state);
  assert.equal(viewEnc1.encounterQuota.used, 1);
  assert.equal(viewEnc1.encounterQuota.remaining, 1);
  assert.equal(viewEnc1.latestDecreeOutcome.kind, 'encounter');

  const enc2 = await dispatchPlayerIntent({
    engine,
    state,
    intent: createPlayerIntent('TRIGGER_RANDOM_ENCOUNTER', { focus: 'capital' }),
  });
  state = enc2.state;
  assert.equal(engine.project(state).encounterQuota.remaining, 0);

  // 3. End Month generates pure-Chinese Monthly Gazette, Urgent Briefing & Dynasty Goals (zero English jargon)
  const ended = await dispatchPlayerIntent({
    engine,
    state,
    intent: createPlayerIntent('END_MONTH'),
  });
  assert.equal(ended.turnEnd, true);
  const viewAfter = engine.project(ended.state);
  assert.ok(viewAfter.latestGazette?.headline, 'END_MONTH must generate latestGazette');
  assert.ok(Array.isArray(viewAfter.latestGazette.bullets) && viewAfter.latestGazette.bullets.length >= 1);
  assert.ok(typeof viewAfter.urgentBriefing === 'string' && !/\b(?:PSI|Clout)\b/i.test(viewAfter.urgentBriefing));
  assert.ok(Array.isArray(viewAfter.dynastyGoals) && viewAfter.dynastyGoals.length === 3);
  assert.equal(viewAfter.encounterQuota.used, 0, 'Encounter quota must reset on new month');
});

test('Deep Polish 7: 29-Node Plum Policy Tech Tree (prerequisites + mutual exclusion + AI custom sprout)', async () => {
  const engine = createTianmingEngine();
  let state = engine.createScenarioGame({ mode: 'historical', seed: 20261225 });

  // Mutual exclusion: maritime_opening vs strict_sea_ban
  const openRes = engine.executeOperations(state, [{ type: 'START_REFORM', reformId: 'maritime_opening' }]);
  assert.equal(openRes.committed, true);
  const conflictRes = engine.previewOperations(openRes.state, [{ type: 'START_REFORM', reformId: 'strict_sea_ban' }]);
  assert.equal(conflictRes.receipts[0].status, 'rejected');
  assert.ok(
    conflictRes.receipts[0].code === 'MUTUALLY_EXCLUSIVE_REFORM' ||
      String(conflictRes.receipts[0].reason || '').includes('互斥'),
    `Expected mutual exclusion rejection, got ${JSON.stringify(conflictRes.receipts[0])}`
  );

  // Prerequisite check: tier-3 node without parent unlocked must be rejected
  const lockedRes = engine.previewOperations(openRes.state, [{ type: 'START_REFORM', reformId: 'tanding_rudi' }]);
  assert.equal(lockedRes.receipts[0].status, 'rejected');

  // AI Custom Reform Sprouting (SPROUT_AI_REFORM -> SPROUT_CUSTOM_REFORM)
  const sprouted = await dispatchPlayerIntent({
    engine,
    state: openRes.state,
    intent: createPlayerIntent('SPROUT_AI_REFORM', {
      parentId: 'single_whip',
      ideaText: '试办大明官办银号汇兑军饷',
    }),
  });
  assert.equal(sprouted.turnEnd, false);
  const fiscalView = engine.project(sprouted.state).fiscalView;
  assert.ok(Array.isArray(fiscalView.customReformNodes) && fiscalView.customReformNodes.length === 1);
  assert.ok(fiscalView.customReformNodes[0].name.length >= 2);
  assert.equal(fiscalView.customReformNodes[0].parentIds[0], 'single_whip');
});

test('Deep Polish 8: Full Emperor Day (5 Shichen), Cross-Scene NPC Memory Recall, Foreshadow Payoff & Sleep Dream', async () => {
  const engine = createTianmingEngine();
  let state = engine.createScenarioGame({ mode: 'historical', seed: 20261225 });

  // 1. Advance through Shichen phases into after_court
  const s1 = await dispatchPlayerIntent({
    engine,
    state,
    intent: createPlayerIntent('SET_DAY_PHASE', { phase: 'dawn_wake' }),
  });
  assert.equal(engine.project(s1.state).emperorView.dayPhase, 'dawn_wake');
  const s2 = await dispatchPlayerIntent({
    engine,
    state: s1.state,
    intent: createPlayerIntent('ADVANCE_SHICHEN'),
  });
  assert.equal(engine.project(s2.state).emperorView.dayPhase, 'morning_court');
  state = s2.state;

  // 2. Start scene with Yuan Chonghuan at Leopard House, speak memorable promise, reveal insight, conclude
  const startScene = await dispatchPlayerIntent({
    engine,
    state,
    intent: createPlayerIntent('START_AFTER_COURT_SCENE', {
      venueId: 'leopard_house',
      partnerId: 'm_yuan_chonghuan',
      partnerKind: 'minister',
    }),
  });
  state = startScene.state;
  const viewScene = engine.project(state).emperorView.activeScene;
  assert.ok(viewScene && viewScene.partner.id === 'm_yuan_chonghuan');

  const insight = await dispatchPlayerIntent({
    engine,
    state,
    intent: createPlayerIntent('SCENE_INTERACT', { revealInsight: true }),
  });
  assert.equal(engine.project(insight.state).emperorView.activeScene.insightUnlocked, true);

  const talk = await dispatchPlayerIntent({
    engine,
    state: insight.state,
    intent: createPlayerIntent('SCENE_INTERACT', {
      speech: '袁卿！辽东宁锦欠饷朕必补足，切莫负朕！',
      tone: 'warm',
    }),
  });
  state = talk.state;
  const mem = engine.project(state).emperorView.npcMemories?.m_yuan_chonghuan;
  assert.ok(mem, 'Spoken quote must persist into emperorView.npcMemories');
  assert.ok(mem.rememberedQuotes.some(q => q.includes('辽东宁锦欠饷')));

  const concluded = await dispatchPlayerIntent({
    engine,
    state,
    intent: createPlayerIntent('CONCLUDE_SCENE'),
  });
  state = concluded.state;
  assert.equal(engine.project(state).emperorView.activeScene, null);

  // 3. Re-enter Private Banquet with same minister -> cross-scene memory recall!
  const revisit = await dispatchPlayerIntent({
    engine,
    state,
    intent: createPlayerIntent('START_AFTER_COURT_SCENE', {
      venueId: 'private_banquet',
      partnerId: 'm_yuan_chonghuan',
      partnerKind: 'minister',
    }),
  });
  const revisitedScene = engine.project(revisit.state).emperorView.activeScene;
  assert.ok(revisitedScene.recalledMemoryQuote || revisitedScene.aiBadges?.some(b => b.includes('记忆')));
  state = (await dispatchPlayerIntent({ engine, state: revisit.state, intent: createPlayerIntent('CONCLUDE_SCENE') })).state;

  // 4. Plant a due foreshadow thread and sleep -> triggers Sleep Dream & day rollover
  state = engine.executeOperations(state, [
    {
      type: 'PLANT_FORESHADOW_THREAD',
      title: '密查东林书院匿名揭帖',
      sourceVenue: 'incognito_beijing',
      seedSummary: '茶肆说书先生提及前门书坊藏有匿名手抄奏稿',
      ownerName: '刘宗周',
      dueInDays: 1,
      severity: 'high',
    },
  ]).state;

  const slept = await dispatchPlayerIntent({
    engine,
    state,
    intent: createPlayerIntent('SLEEP_END_DAY'),
  });
  assert.equal(slept.turnEnd, false);
  const afterSleep = engine.project(slept.state);
  assert.equal(afterSleep.emperorView.dayNumber, 8);
  assert.equal(afterSleep.emperorView.weekOfMonth, 2);
  assert.equal(afterSleep.emperorView.dayPhase, 'dawn_wake');
  assert.ok(afterSleep.emperorView.sleepDream?.title, 'SLEEP_END_DAY must record an AI sleepDream');
  assert.ok(afterSleep.emperorView.sleepDream?.narrative?.length > 10);
  assert.ok(!/\b(?:PSI|Clout)\b/i.test(JSON.stringify(afterSleep.emperorView.sleepDream)));
});

test('Deep Polish 9: Phase 4 Freedom (Skip Court to Harem), Kunyu World Diplomacy & Imperial Exams/Consort/Verdict', async () => {
  const { computeTempleVerdict } = await import('../src/domains/calendar-chronicle/index.mjs');
  const engine = createTianmingEngine();
  let state = engine.createScenarioGame({ mode: 'historical', seed: 20261225 });

  // Skip three successive court sessions, advancing the week between sessions.
  for (let i = 0; i < 3; i++) {
    if (i > 0) {
      assert.equal(engine.project(state).emperorView.courtOpen, false);
      state = (await dispatchPlayerIntent({ engine, state, intent: createPlayerIntent('SLEEP_END_DAY') })).state;
    }
    const r = await dispatchPlayerIntent({
      engine,
      state,
      intent: createPlayerIntent('SKIP_COURT_INDULGE', { destination: 'harem', openScene: false }),
    });
    assert.equal(r.turnEnd, false);
    state = r.state;
  }
  const empView = engine.project(state).emperorView;
  assert.ok(empView.absentCourtStreak >= 3);
  assert.ok(empView.haremDaysStreak >= 3);
  assert.ok(typeof empView.freedomStatusLabel === 'string' && empView.freedomStatusLabel.length > 0);

  // 2. Kunyu World Map diplomacy action (Luzon trade envoy)
  const diploRes = await dispatchPlayerIntent({
    engine,
    state,
    intent: createPlayerIntent('WORLD_REGION_ACTION', {
      regionId: 'luzon',
      regionName: '吕宋马尼拉',
      missionKind: 'trade',
      prompt: '遣使通商月港与马尼拉大帆船银路',
    }),
  });
  state = diploRes.state;
  const diploView = engine.project(state).diplomacyView;
  assert.ok(diploView.worldNodes?.luzon, 'diplomacyView.worldNodes must expose luzon');
  assert.ok(Object.keys(diploView.worldNodes).length >= 20, 'diplomacyView.worldNodes must expose all 20 regions');

  // 3. Recruit Imperial Exam Minister + Induct Consort + Compute Temple Verdict
  const examRes = engine.executeOperations(state, [
    {
      type: 'RECRUIT_EXAM_MINISTER',
      name: '顾炎武',
      specialty: '经世实学',
      governance: 88,
      integrity: 94,
    },
    {
      type: 'INDUCT_CONSORT',
      name: '柳如是',
      rankTitle: '昭仪',
      clanName: '江南名门',
      favor: 72,
    },
  ]);
  assert.equal(examRes.committed, true);
  state = examRes.state;
  assert.ok(Object.values(state.court.ministers).some(m => m.name === '顾炎武'));
  assert.ok(Object.values(state.harem.consorts).some(c => c.name === '柳如是'));

  const verdict = computeTempleVerdict(state);
  assert.ok(verdict?.templeTitle && verdict?.posthumousTitle && verdict?.fullTitle);
  const verdictDisplay = JSON.stringify({
    templeTitle: verdict.templeTitle,
    posthumousTitle: verdict.posthumousTitle,
    fullTitle: verdict.fullTitle,
    grade: verdict.grade,
    meritTags: verdict.meritTags,
    historianVerdict: verdict.historianVerdict,
  });
  assert.ok(!/\b(?:PSI|Clout)\b/i.test(verdictDisplay));
});

test('Deep Polish 10: Phase 6 Frameless Stage Sprites Mapping, Deep Harem Intimacy/Jealousy/Pregnancy, AI Counsel & Tavern Foreground', async () => {
  const { resolveSpriteFile } = await import('../src/ui/contracts.mjs');
  const { buildAiImperialCounsel } = await import('../src/ai/context-builder.mjs');
  const { formatForegroundSummary } = await import('../src/host/game-mode-controller.mjs');

  // Regression guard: ministers must NEVER resolve to consort sprites!
  assert.equal(resolveSpriteFile({ id: 'm_wang_chengen', officeId: 'ceremonial_eunuch', name: '王承恩' }), 'sprite_eunuch_seal.webp');
  assert.equal(resolveSpriteFile({ id: 'm_yuan_chonghuan', officeId: 'ministry_war', name: '袁崇焕' }), 'sprite_war_general.webp');
  assert.equal(resolveSpriteFile({ id: 'm_han_kuang', officeId: 'grand_secretary', name: '韩爌' }), 'sprite_elder_cabinet.webp');
  assert.equal(resolveSpriteFile({ id: 'c_consort_chen', rankId: 'concubine', name: '陈良妃' }), 'sprite_consort_dancer.webp');
  assert.equal(resolveSpriteFile({ id: 'c_consort_tian', rankId: 'noble_consort', name: '田贵妃' }), 'sprite_consort_noble.webp');
  assert.equal(resolveSpriteFile({ id: 'c_consort_yuan', rankId: 'consort', name: '袁淑妃' }), 'sprite_consort_scholar.webp');

  const engine = createTianmingEngine();
  let state = engine.createScenarioGame({ mode: 'historical', seed: 20261225 });
  const initialConsorts = Object.keys(engine.project(state).haremView.consorts);
  assert.ok(initialConsorts.length >= 4 && initialConsorts.includes('c_consort_chen'), 'Scenario must include 4th consort 陈良妃');

  // Intimate chamber actions with tavern longform style & author note
  const res1 = await dispatchPlayerIntent({
    engine,
    state,
    intent: createPlayerIntent('HAREM_CHAMBER_INTIMATE', {
      consortId: 'c_consort_chen',
      action: 'bedchamber',
      narrativeStyle: 'tavern_longform',
      customAuthorNote: '重烛影沉香与细腻神态',
    }),
  });
  state = res1.state;
  const hView = engine.project(state).haremView;
  assert.ok(hView.consorts.c_consort_chen.intimacy > 58);
  assert.ok(hView.consorts.c_consort_chen.bedchamberMemories.length >= 1);
  assert.ok(hView.consorts.c_consort_tian.jealousy > 42, 'Favoring Chen Liangfei must raise rival Consort Tian jealousy');

  // AI Imperial Counsel produces 3 actionable recommendations
  const counsel = buildAiImperialCounsel(engine.project(state));
  assert.equal(counsel.length, 3);
  assert.ok(counsel.every(c => c.title && Array.isArray(c.ops) && c.ops.length > 0));

  // Tavern multi-paragraph foreground summary must contain zero PSI/Clout jargon
  const fg = formatForegroundSummary(engine.project(state));
  assert.ok(fg.length > 60 && !/\b(?:PSI|Clout)\b/i.test(fg));

  // Verify all 10 RGBA stage sprites exist on disk & UI has zero redundant "酒馆文风" controls
  const { existsSync, readFileSync } = await import('node:fs');
  const { resolve, dirname } = await import('node:path');
  const { fileURLToPath } = await import('node:url');
  const rootDir = resolve(dirname(fileURLToPath(import.meta.url)), '..');
  const requiredSprites = [
    'sprite_emperor_young.webp',
    'sprite_empress_zhou.webp',
    'sprite_consort_noble.webp',
    'sprite_consort_dancer.webp',
    'sprite_consort_scholar.webp',
    'sprite_elder_cabinet.webp',
    'sprite_revenue_scholar.webp',
    'sprite_war_general.webp',
    'sprite_eunuch_seal.webp',
    'sprite_censor_qingliu.webp',
  ];
  for (const s of requiredSprites) {
    assert.ok(existsSync(resolve(rootDir, 'assets/art', s)), `Missing transparent stage sprite: ${s}`);
  }
  for (const uiFile of [
    'src/ui/app.mjs',
    'src/ui/screens/palace-war-chronicle.mjs',
    'src/ui/screens/emperor-life-theater.mjs',
    'src/ui/screens/desk-and-court.mjs',
  ]) {
    const src = readFileSync(resolve(rootDir, uiFile), 'utf8');
    assert.ok(!src.includes('酒馆文风'), `${uiFile} must not render redundant "酒馆文风" popover UI`);
  }
});
