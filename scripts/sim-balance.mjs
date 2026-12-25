import { resolve } from 'node:path';
import { fileURLToPath } from 'node:url';
import { createTianmingEngine } from '../src/host/create-engine.mjs';
import { assertWorldInvariants } from '../src/kernel/invariants.mjs';

/**
 * 120-Month (10-Year) Headless Cliodynamics & Multi-Domain Stability Simulator (`npm run sim`)
 * Simulates 3 distinct Imperial Governance Archetypes across 120 turns each (360 full 12-step turns)
 * to guarantee zero numeric drift/NaN/deadlock and verify strategic gameplay divergence.
 */

export function runArchetypeSimulation(archetype, { months = 120, seed = 20261225 } = {}) {
  const engine = createTianmingEngine();
  let state = engine.createScenarioGame({ mode: 'historical', seed });
  let mutinyCount = 0;
  let criticalStressMonths = 0;
  let memorialsResolved = 0;

  for (let m = 1; m <= months; m++) {
    if (archetype === 'reformist') {
      if (m === 1) {
        state = engine.executeOperations(state, [
          { type: 'TRANSFER_INNER_TREASURY', amount: 250000 },
          { type: 'ADJUST_FISCAL_LEVER', lever: 'landTaxRate', value: 45 },
          { type: 'ADJUST_FISCAL_LEVER', lever: 'reliefBudget', value: 35 },
          { type: 'ADJUST_FISCAL_LEVER', lever: 'espionageBudget', value: 60 },
          { type: 'SET_SEA_BAN_POLICY', policy: 'licensed_trade' },
          { type: 'CURB_CLAN_STIPEND' },
          { type: 'START_REFORM', reformId: 'kaocheng' },
        ]).state;
      }
      if (m % 6 === 2) {
        const idleTarget = Object.values(state.court.ministers).find(
          min => !state.espionage.hooks[min.id]?.investigated
        );
        if (idleTarget && state.espionage.agentsActive < state.espionage.agentsTotal) {
          const r = engine.executeOperations(state, [
            { type: 'DISPATCH_JINYIWEI_INVESTIGATION', targetMinisterId: idleTarget.id },
          ]);
          if (r.committed) state = r.state;
        }
      }
      // Try launching next available plum reforms when treasury permits
      for (const nextReform of ['maritime_trade', 'land_survey', 'red_barbarian_cannon']) {
        const st = state.fiscal.reforms[nextReform];
        if (!st?.unlocked && (st?.progress ?? 0) === 0 && state.fiscal.treasuryTrue >= 250000) {
          const r = engine.executeOperations(state, [{ type: 'START_REFORM', reformId: nextReform }]);
          if (r.committed) state = r.state;
        }
      }
      // Resolve first pending memorial wisely
      const mem = state.court.pendingMemorials[0];
      if (mem && mem.options?.[0]) {
        const r = engine.executeOperations(state, [
          { type: 'RESOLVE_MEMORIAL', memorialId: mem.id, optionId: mem.options[0].id },
          ...(mem.options[0].ops || []),
        ]);
        if (r.committed) {
          state = r.state;
          memorialsResolved += 1;
        }
      }
      // Keep canal dredged and frontier supplied
      if (state.military.canalIntegrity < 0.85) {
        const r = engine.executeOperations(state, [{ type: 'DREDGE_GRAND_CANAL' }]);
        if (r.committed) state = r.state;
      }
      for (const g of Object.values(state.military.garrisons)) {
        if (g.supplyDays < 20) {
          const r = engine.executeOperations(state, [{ type: 'ALLOCATE_EMERGENCY_SUPPLY', garrisonId: g.id }]);
          if (r.committed) state = r.state;
        }
      }
    } else if (archetype === 'tyrant') {
      if (m === 1) {
        state = engine.executeOperations(state, [
          { type: 'ADJUST_FISCAL_LEVER', lever: 'landTaxRate', value: 85 },
          { type: 'ADJUST_FISCAL_LEVER', lever: 'reliefBudget', value: 0 },
          { type: 'ADJUST_FISCAL_LEVER', lever: 'frontierStipendRate', value: 25 },
        ]).state;
      }
    }

    const { state: nextState, turnReport } = engine.endMonthlyTurn(state);
    assertWorldInvariants(nextState);
    // Also verify player projection never throws on any frame
    engine.project(nextState);

    for (const evt of turnReport.events) {
      if (evt.type === 'GARRISON_MUTINY_ERUPTED') mutinyCount += 1;
      if (evt.type === 'DYNASTIC_STRESS_CRITICAL') criticalStressMonths += 1;
    }
    state = nextState;
  }

  return {
    archetype,
    months,
    finalEra: `${state.calendar.eraName}${state.calendar.eraYear}年${state.calendar.month}月`,
    treasuryTrue: state.fiscal.treasuryTrue,
    arrearsSilver: state.fiscal.arrearsSilver,
    corruptionIndex: state.fiscal.corruptionIndex,
    psi: state.strata.psi,
    yeomanPop: state.strata.groups.yeoman.population,
    vagrantPop: state.strata.groups.vagrant.population,
    unlockedReforms: Object.entries(state.fiscal.reforms)
      .filter(([, v]) => v.unlocked)
      .map(([k]) => k),
    mutinyCount,
    criticalStressMonths,
    memorialsResolved,
  };
}

if (process.argv[1] && resolve(process.argv[1]) === fileURLToPath(import.meta.url)) {
  const results = ['reformist', 'passive', 'tyrant'].map(arch => runArchetypeSimulation(arch, { months: 120 }));
  console.log('=== 《天命·山河》120月（十年国祚）三路线无头动力学推演报告 ===');
  console.table(results);
}
