import { CORE_BALANCE } from '../data/index.mjs';
import { clamp100 } from './invariants.mjs';

export function computeCliodynamicsPsi(state, clioCfg = CORE_BALANCE.cliodynamics) {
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

  // The two historical courts track relief and levies directly in household satisfaction.
  // Preserve the original pressure scale for campaigns balanced around late Ming arrears.
  if (!state.campaign) return clamp100(Math.round(rawPsi));
  const discontent = Object.values(groups).reduce(
    (sum, group) => sum + group.population * (100 - group.satisfaction), 0
  ) / totalPop;
  return clamp100(Math.round(discontent + rawPsi));
}
