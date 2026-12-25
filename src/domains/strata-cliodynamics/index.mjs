import { ACTOR_ROLES, VISIBILITY_LEVELS } from '../../kernel/contracts.mjs';
import { clamp, clamp100 } from '../../kernel/invariants.mjs';

const STRATUM_ZH_MAP = Object.freeze({
  gentry: '士绅',
  yeoman: '自耕农',
  merchant: '盐海商',
  military_household: '军户',
  vagrant: '流民',
  royal_clan: '宗室',
});

/**
 * Domain 3: strata-cliodynamics (天下六民利益集团、流民招抚与王朝周期律 PSI 动力学)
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

  operations: {
    APPLY_STRATA_SHOCK: {
      allowedRoles: [ACTOR_ROLES.PLAYER, ACTOR_ROLES.SCENARIO, ACTOR_ROLES.SYSTEM],
      validate(state, op) {
        const hasSat = typeof op.satisfactionDelta === 'number' && Number.isFinite(op.satisfactionDelta);
        const hasWealth = typeof op.wealthDelta === 'number' && Number.isFinite(op.wealthDelta);
        const hasFlow = typeof op.vagrantToYeoman === 'number' && Number.isFinite(op.vagrantToYeoman);
        const hasMap = op.groupDeltas && typeof op.groupDeltas === 'object' && Object.keys(op.groupDeltas).length > 0;
        if (!hasSat && !hasWealth && !hasFlow && !hasMap) {
          return { ok: false, code: 'EMPTY_STRATA_SHOCK', reason: '天下六民变动参数为空' };
        }
        if (op.groupId && op.groupId !== 'all' && !state.strata.groups[op.groupId]) {
          return { ok: false, code: 'UNKNOWN_STRATUM', reason: `未知民户阶层: ${String(op.groupId)}` };
        }
        return { ok: true, summary: '六民民心与户籍波动' };
      },
      apply(state, op, { balanceConfig }) {
        const strata = structuredClone(state.strata);
        const clioCfg = balanceConfig.cliodynamics;
        const notes = [];

        if (op.groupDeltas && typeof op.groupDeltas === 'object') {
          for (const [gid, deltas] of Object.entries(op.groupDeltas)) {
            const g = strata.groups[gid];
            if (!g || !deltas) continue;
            const sDelta = clamp(Math.round(Number(deltas.satisfactionDelta) || 0), -18, 18);
            const wDelta = clamp(Math.round(Number(deltas.wealthDelta) || 0), -12, 12);
            if (sDelta) {
              g.satisfaction = clamp100(g.satisfaction + sDelta);
              notes.push(`${STRATUM_ZH_MAP[gid] || '民户'}民心${sDelta > 0 ? '+' : ''}${sDelta}`);
            }
            if (wDelta) {
              g.wealth = clamp(g.wealth + wDelta, 1, 100);
            }
          }
        }

        const satDelta = clamp(Math.round(Number(op.satisfactionDelta) || 0), -18, 18);
        const wealthDelta = clamp(Math.round(Number(op.wealthDelta) || 0), -12, 12);
        if (satDelta || wealthDelta) {
          const targetIds =
            op.groupId && op.groupId !== 'all' ? [op.groupId] : Object.keys(strata.groups);
          for (const gid of targetIds) {
            const g = strata.groups[gid];
            if (!g) continue;
            if (satDelta) g.satisfaction = clamp100(g.satisfaction + satDelta);
            if (wealthDelta) g.wealth = clamp(g.wealth + wealthDelta, 1, 100);
          }
          if (satDelta) notes.push(`民心 ${satDelta > 0 ? '+' : ''}${satDelta}`);
        }

        const rawFlow = clamp(Math.round(Number(op.vagrantToYeoman) || 0), -300, 300);
        let actualFlow = 0;
        if (rawFlow > 0 && strata.groups.vagrant && strata.groups.yeoman) {
          actualFlow = Math.min(rawFlow, Math.max(0, strata.groups.vagrant.population - 20));
          strata.groups.vagrant.population -= actualFlow;
          strata.groups.yeoman.population += actualFlow;
          if (actualFlow > 0) notes.push(`流民归农 ${actualFlow} 户`);
        } else if (rawFlow < 0 && strata.groups.vagrant && strata.groups.yeoman) {
          const loss = Math.min(-rawFlow, Math.max(0, strata.groups.yeoman.population - 200));
          strata.groups.yeoman.population -= loss;
          strata.groups.vagrant.population += loss;
          actualFlow = -loss;
          if (loss > 0) notes.push(`失地流民 +${loss} 户`);
        }

        strata.clout = computeStrataClout(strata.groups, clioCfg.wealthExponentAlpha);
        strata.psi = computeCliodynamicsPsi({ ...state, strata }, clioCfg);

        const summary = notes.length ? `天下民生震荡：${notes.join('，')}` : '四海民情微动';
        return {
          slicePatches: { strata },
          summary,
          previewImpact: { psi: strata.psi, vagrantToYeoman: actualFlow },
          events: [
            {
              type: 'STRATA_SHOCK_APPLIED',
              visibility: VISIBILITY_LEVELS.PUBLIC,
              payload: { summary, psi: strata.psi, vagrantToYeoman: actualFlow },
            },
          ],
        };
      },
    },

    RESETTLE_VAGRANTS: {
      allowedRoles: [ACTOR_ROLES.PLAYER, ACTOR_ROLES.SCENARIO],
      validate(state) {
        if ((state.strata.groups.vagrant?.population ?? 0) <= 50) {
          return { ok: false, code: 'NO_VAGRANTS_TO_RESETTLE', reason: '四境流民已尽数编户归农' };
        }
        return { ok: true, summary: '开仓散粮招抚流民编户复业，化盗为民' };
      },
      apply(state) {
        const strata = structuredClone(state.strata);
        const restored = Math.min(220, Math.max(0, strata.groups.vagrant.population - 50));
        strata.groups.vagrant.population -= restored;
        strata.groups.yeoman.population += restored;
        strata.groups.vagrant.satisfaction = clamp100(strata.groups.vagrant.satisfaction + 12);
        strata.groups.yeoman.satisfaction = clamp100(strata.groups.yeoman.satisfaction + 6);

        return {
          slicePatches: { strata },
          summary: `招抚流民 ${restored} 户重归田亩，州县盗风顿减`,
          events: [
            {
              type: 'VAGRANTS_RESETTLED',
              visibility: VISIBILITY_LEVELS.PUBLIC,
              payload: { restoredUnits: restored },
            },
          ],
        };
      },
    },
  },

  phases: {
    strata_cliodynamics({ state, turnEvents, balanceConfig }) {
      const strata = structuredClone(state.strata);
      const clioCfg = balanceConfig.cliodynamics;
      const tax = state.fiscal.levers.landTaxRate;
      const relief = state.fiscal.levers.reliefBudget;

      // 1. Heavy taxation squeezes borderline yeomen into vagrants
      if (tax > (clioCfg.highTaxThreshold || 65)) {
        const converted = Math.min(
          strata.groups.yeoman.population,
          Math.round((tax - (clioCfg.highTaxThreshold || 65)) * 1.5)
        );
        strata.groups.yeoman.population -= converted;
        strata.groups.vagrant.population += converted;
        strata.groups.yeoman.satisfaction = clamp100(strata.groups.yeoman.satisfaction - 3);
      } else if (tax <= (clioCfg.lowTaxRecoveryThreshold || 45) && relief >= 30) {
        // Benevolent relief & low tax gradually reabsorbs vagrants into farming households
        const reabsorbed = Math.min(
          Math.max(0, strata.groups.vagrant.population - 60),
          Math.round(relief * (clioCfg.reliefVagrantReabsorbFactor || 0.45))
        );
        strata.groups.vagrant.population -= reabsorbed;
        strata.groups.yeoman.population += reabsorbed;
        strata.groups.yeoman.satisfaction = clamp100(strata.groups.yeoman.satisfaction + 2);
      }

      // 2. React to cross-domain FactEvents (frontier mutinies & clan stipend cuts & maritime trade)
      for (const evt of turnEvents) {
        if (evt.type === 'GARRISON_MUTINY_ERUPTED') {
          strata.groups.vagrant.population += 65;
          strata.groups.military_household.satisfaction = clamp100(
            strata.groups.military_household.satisfaction - 8
          );
        } else if (evt.type === 'CLAN_STIPEND_CURBED') {
          strata.groups.royal_clan.satisfaction = clamp100(strata.groups.royal_clan.satisfaction - 12);
          strata.groups.yeoman.satisfaction = clamp100(strata.groups.yeoman.satisfaction + 4);
        } else if (evt.type === 'SEA_BAN_POLICY_CHANGED' && evt.payload?.after === 'licensed_trade') {
          strata.groups.merchant.wealth = clamp100(strata.groups.merchant.wealth + 6);
          strata.groups.merchant.satisfaction = clamp100(strata.groups.merchant.satisfaction + 10);
        }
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
