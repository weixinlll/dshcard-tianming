import { VISIBILITY_LEVELS } from '../../kernel/contracts.mjs';
import { clamp100 } from '../../kernel/invariants.mjs';

/**
 * Domain 3: strata-cliodynamics (天下六民利益集团与王朝周期律 PSI 动力学)
 * Owned Slice: 'strata'
 */

export function computeStrataClout(groups, alpha) {
  const weights = {};
  let total = 0;
  for (const [id, g] of Object.entries(groups)) {
    const raw = Math.max(0, g.population) * Math.pow(Math.max(1, g.wealth), alpha);
    weights[id] = raw;
    total += raw;
  }
  const normalized = {};
  for (const [id, w] of Object.entries(weights)) {
    normalized[id] = total > 0 ? Number((w / total).toFixed(4)) : 0;
  }
  return normalized;
}

export function computeCliodynamicsPsi(state, clioCfg) {
  const groups = state.strata.groups;
  const totalPop = Object.values(groups).reduce((s, g) => s + g.population, 0) || 1;
  const vagrantRatio = (groups.vagrant?.population ?? 0) / totalPop;

  const annualRevenueApprox = Math.max(1, (groups.yeoman?.population ?? 1) * 280);
  const eliteSqueezeRatio = (state.harem.annualClanStipendLoad || 0) / annualRevenueApprox;
  const fiscalDistressRatio = (state.fiscal.arrearsSilver || 0) / annualRevenueApprox;
  const stateCapacity = (100 - state.fiscal.corruptionIndex + state.emperor.prestige) / 2;

  const w = clioCfg.psiWeights;
  const rawPsi =
    w.vagrantMassImmiseration * vagrantRatio +
    w.eliteAndClanSqueeze * eliteSqueezeRatio +
    w.fiscalDistress * fiscalDistressRatio -
    w.stateCapacityRelief * stateCapacity;

  return clamp100(Math.round(rawPsi));
}

export const StrataCliodynamicsModule = Object.freeze({
  id: 'strata-cliodynamics',
  ownedSlices: ['strata'],

  phases: {
    strata_cliodynamics({ state, balanceConfig }) {
      const strata = structuredClone(state.strata);
      const clioCfg = balanceConfig.cliodynamics;

      // High land tax squeezes borderline yeomen into vagrants
      if (state.fiscal.levers.landTaxRate > 65) {
        const converted = Math.min(
          strata.groups.yeoman.population,
          Math.round((state.fiscal.levers.landTaxRate - 65) * 1.5)
        );
        strata.groups.yeoman.population -= converted;
        strata.groups.vagrant.population += converted;
      }

      strata.clout = computeStrataClout(strata.groups, clioCfg.wealthExponentAlpha);
      strata.psi = computeCliodynamicsPsi({ ...state, strata }, clioCfg);

      const events = [];
      if (strata.psi >= clioCfg.thresholds.widespreadRebellion) {
        events.push({
          type: 'DYNASTIC_STRESS_CRITICAL',
          visibility: VISIBILITY_LEVELS.COURT,
          payload: { psi: strata.psi },
        });
      }

      return { slicePatches: { strata }, events };
    },
  },
});
