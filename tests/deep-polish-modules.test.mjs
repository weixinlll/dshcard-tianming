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
  assert.ok(
    branchA.state.fiscal.arrearsSilver < beforeArrears || branchA.state.fiscal.treasuryTrue > state.fiscal.treasuryTrue,
    'Confiscating strong hook estate must inject 280,000 silver into Taicang / arrears repayment'
  );
  const settledA = engine.endMonthlyTurn(branchA.state).state;
  assert.ok(
    settledA.harem.consorts.c_empress_zhou.favor < beforeEmpressFavor,
    'Empress Zhou must react to her father Zhou Kui estate confiscation via FactEvent bus'
  );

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
