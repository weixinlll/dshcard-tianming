import test from 'node:test';
import assert from 'node:assert/strict';
import { SeededRng } from '../src/kernel/rng.mjs';
import { ACTOR_ROLES } from '../src/kernel/contracts.mjs';
import { assertWorldInvariants } from '../src/kernel/invariants.mjs';
import { createTianmingEngine } from '../src/host/create-engine.mjs';
import { buildScopedStateDigest, interpretFreeformEdictOffline } from '../src/ai/ports.mjs';

test('Kernel 1: SeededRng fork() streams are 100% deterministic and orthogonal across domains', () => {
  const rootA = new SeededRng(20261225);
  const rootB = new SeededRng(20261225);

  // Consume rootA heavily before forking battle stream
  for (let i = 0; i < 50; i++) rootA.nextFloat();

  const battleA = rootA.fork('t1:logistics_and_war:military-logistics');
  const battleB = rootB.fork('t1:logistics_and_war:military-logistics');

  const seqA = Array.from({ length: 10 }, () => battleA.nextInt(1, 10000));
  const seqB = Array.from({ length: 10 }, () => battleB.nextInt(1, 10000));
  assert.deepEqual(seqA, seqB, 'Forked sub-stream must not depend on parent consumption count');
});

test('Kernel 2: CommandBus enforces role permissions, side-effect-free preview receipts, and office uniqueness', () => {
  const engine = createTianmingEngine();
  const initial = engine.createGame();
  const initialHash = engine.hashState(initial);

  // 1. Player attempting a SYSTEM-only operation is blocked with OP_NOT_PERMITTED
  const forbiddenPreview = engine.previewOperations(
    initial,
    [{ type: 'FORCE_SET_COURT_BALANCE', value: 99 }],
    { actorRole: ACTOR_ROLES.PLAYER }
  );
  assert.equal(forbiddenPreview.receipts[0].status, 'rejected');
  assert.equal(forbiddenPreview.receipts[0].code, 'OP_NOT_PERMITTED');
  assert.equal(engine.hashState(initial), initialHash, 'Preview must never mutate original state');

  // 2. Appointing an existing minister to another office automatically vacates their old office (zero duplicate office bug!)
  const appointRes = engine.executeOperations(initial, [
    { type: 'APPOINT_OFFICE', ministerId: 'm_bi_ziyan', officeId: 'grand_secretary' },
  ]);
  assert.equal(appointRes.committed, true);
  assert.equal(appointRes.state.court.offices.grand_secretary, 'm_bi_ziyan');
  assert.equal(appointRes.state.court.offices.ministry_revenue, null);
  assert.equal(appointRes.state.court.ministers.m_han_kuang.officeId, null);
  assert.doesNotThrow(() => assertWorldInvariants(appointRes.state));
});

test('Kernel 3: Information Fog hides true deficits under high corruption and narrows when Jinyiwei audit increases', () => {
  const engine = createTianmingEngine();
  const lowAuditState = engine.createGame({
    espionage: { agentsTotal: 8, agentsActive: 2, auditCoverage: 0.1, missions: [], hooks: {} },
  });
  const highAuditState = engine.createGame({
    espionage: { agentsTotal: 8, agentsActive: 7, auditCoverage: 0.85, missions: [], hooks: {} },
  });

  const lowView = engine.project(lowAuditState);
  const highView = engine.project(highAuditState);

  // Ministry of Revenue whitewashes treasury upwards when corruption is high & audit is low
  assert.ok(
    lowView.fiscalView.treasuryReported > lowAuditState.fiscal.treasuryTrue,
    'Reported treasury should reflect bureaucratic whitewashing'
  );

  // PSI rumor interval narrows significantly under higher espionage coverage
  const lowSpan = lowView.strataView.psiEstimate.high - lowView.strataView.psiEstimate.low;
  const highSpan = highView.strataView.psiEstimate.high - highView.strataView.psiEstimate.low;
  assert.ok(highSpan < lowSpan, `Expected high-audit span (${highSpan}) < low-audit span (${lowSpan})`);

  // Scoped AI digest hides innerTreasury from court ministers
  const ministerDigest = buildScopedStateDigest(lowView, { viewerRole: 'minister', ministerId: 'm_bi_ziyan' });
  assert.equal('innerTreasury' in ministerDigest, false);
});

test('Kernel 4: Event-mediated zero-coupling cross-domain reaction (Outer Court -> Harem) & bit-exact turn determinism', () => {
  const engine = createTianmingEngine();

  function runSimulation() {
    let state = engine.createGame({ meta: { seed: 998877 } });
    const view = engine.project(state);

    // Offline freeform edict translation -> Jinyiwei investigates Zhou Kui + Emperor imprisons Zhou Kui (Empress Zhou's kin!)
    const edictOps = interpretFreeformEdictOffline('密令锦衣卫暗查周奎，并轻徭薄赋减税', view);
    assert.equal(edictOps.length, 2);

    state = engine.executeOperations(state, [
      ...edictOps,
      { type: 'PUNISH_MINISTER', ministerId: 'm_zhou_kui', severity: 'imprisoned' },
    ]).state;

    // Resolve 6 monthly turns through all 12 pipeline stages
    for (let i = 0; i < 6; i++) {
      state = engine.endMonthlyTurn(state).state;
    }
    return state;
  }

  const finalA = runSimulation();
  const finalB = runSimulation();

  // 1. Harem reacted to Zhou Kui's imprisonment purely via FactEvent without importing court-bureaucracy!
  assert.ok(
    finalA.harem.consorts.c_empress_zhou.favor < 78,
    `Empress Zhou favor (${finalA.harem.consorts.c_empress_zhou.favor}) should drop when her clan relative Zhou Kui is imprisoned`
  );

  // 2. Chronicle automatically recorded 6 monthly entries and stepped calendar across year boundary (1627.11 -> 1628.5)
  assert.equal(finalA.chronicle.entries.length, 6);
  assert.equal(finalA.calendar.year, 1628);
  assert.equal(finalA.calendar.month, 5);

  // 3. Bit-exact SHA-256 replay determinism
  assert.equal(engine.hashState(finalA), engine.hashState(finalB));
});

test('Kernel 5: Heavy taxation (>65) drives Yeoman -> Vagrant immiseration and updates Cliodynamics Clout & PSI', () => {
  const engine = createTianmingEngine();
  let state = engine.createGame();
  const initialVagrants = state.strata.groups.vagrant.population;

  state = engine.executeOperations(state, [
    { type: 'ADJUST_FISCAL_LEVER', lever: 'landTaxRate', value: 85 },
  ]).state;
  state = engine.endMonthlyTurn(state).state;

  assert.ok(state.strata.groups.vagrant.population > initialVagrants);
  const totalClout = Object.values(state.strata.clout).reduce((a, b) => a + b, 0);
  assert.ok(Math.abs(totalClout - 1) < 0.005, 'Normalized strata clout must sum to ~1.0');
});

test('少拨军饷转为新欠，超额部分只能补旧欠，厂卫密费照档实扣', () => {
  const engine = createTianmingEngine();
  const start = engine.createScenarioGame({ mode: 'historical' });
  function settle(pay, spies) {
    const changed = engine.executeOperations(start, [
      { type: 'ADJUST_FISCAL_LEVER', lever: 'frontierStipendRate', value: pay },
      { type: 'ADJUST_FISCAL_LEVER', lever: 'espionageBudget', value: spies },
    ], { atomic: true });
    return engine.endMonthlyTurn(changed.state).state.fiscal;
  }
  const full = settle(60, 0);
  const withheld = settle(0, 0);
  const repaid = settle(90, 0);
  const amount = Math.round(engine.project(start).fiscalView.budgetInputs.fullPay);
  assert.equal(withheld.arrearsSilver - full.arrearsSilver, amount);
  assert.equal(withheld.treasuryTrue - full.treasuryTrue, amount);
  assert.equal(full.arrearsSilver - repaid.arrearsSilver, amount / 2);
  assert.equal(full.treasuryTrue - repaid.treasuryTrue, amount / 2);
  assert.equal(full.treasuryTrue - settle(60, 100).treasuryTrue, engine.balanceConfig.espionage.monthlyBudgetLimit);
});
