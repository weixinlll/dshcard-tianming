import { ACTOR_ROLES, VISIBILITY_LEVELS } from '../../kernel/contracts.mjs';
import { clamp, clamp100 } from '../../kernel/invariants.mjs';

/**
 * Domain 5: military-logistics (九边军务、漕运粮道与欠饷哗变)
 * Owned Slice: 'military'
 */

export function computeMutinyProbability(garrison, mutinyCfg) {
  if (
    garrison.arrearsMonths < mutinyCfg.minArrearsMonthsTrigger &&
    garrison.supplyDays >= mutinyCfg.minSupplyDaysTrigger
  ) {
    return 0;
  }
  const arrearsTerm =
    garrison.arrearsMonths >= mutinyCfg.minArrearsMonthsTrigger
      ? mutinyCfg.arrearsQuadCoeff * Math.pow(garrison.arrearsMonths - 2, 2)
      : 0;
  const moraleTerm = mutinyCfg.lowMoraleSlope * Math.max(0, 50 - garrison.morale);
  const loyaltyDamp = mutinyCfg.generalLoyaltyDampener * garrison.generalLoyalty;
  return Number(clamp(arrearsTerm + moraleTerm - loyaltyDamp, 0, mutinyCfg.maxMonthlyMutinyProb).toFixed(4));
}

export const MilitaryLogisticsModule = Object.freeze({
  id: 'military-logistics',
  ownedSlices: ['military'],

  operations: {
    ALLOCATE_EMERGENCY_SUPPLY: {
      allowedRoles: [ACTOR_ROLES.PLAYER, ACTOR_ROLES.SCENARIO],
      validate(state, op, { balanceConfig }) {
        const garrison = state.military.garrisons[op.garrisonId];
        if (!garrison) return { ok: false, code: 'GARRISON_NOT_FOUND', reason: '九边兵册无此军镇' };
        if (state.fiscal.granaryTrue < balanceConfig.military.emergencySupplyGrainBatch) {
          return { ok: false, code: 'INSUFFICIENT_GRANARY', reason: '京通仓粮不足以拨发紧急军粮' };
        }
        return { ok: true, summary: `由漕运驿道向 ${garrison.name} 星夜调拨军粮` };
      },
      apply(state, op, { balanceConfig }) {
        const military = structuredClone(state.military);
        const garrison = military.garrisons[op.garrisonId];
        const dispatch = {
          id: `supply_t${state.meta.turn}_${op.garrisonId}`,
          kind: 'grain_relief',
          garrisonId: garrison.id,
          garrisonName: garrison.name,
          supplyDaysGain: balanceConfig.military.emergencySupplyDaysGain,
          monthsRemaining: balanceConfig.military.emergencyCourierMonths,
        };
        military.courierQueue.push(dispatch);

        return {
          slicePatches: { military },
          summary: `八百里加急押运军粮赴 ${garrison.name}（预计 ${dispatch.monthsRemaining} 月抵镇）`,
          previewImpact: { garrisonId: garrison.id, supplyDaysGain: dispatch.supplyDaysGain },
          events: [
            {
              type: 'EMERGENCY_SUPPLY_DISPATCHED',
              visibility: VISIBILITY_LEVELS.COURT,
              payload: dispatch,
            },
          ],
        };
      },
    },
  },

  phases: {
    courier_arrival({ state }) {
      const military = structuredClone(state.military);
      const arrived = [];
      const inFlight = [];
      for (const item of military.courierQueue || []) {
        if (item.monthsRemaining <= 1) {
          arrived.push(item);
          if (item.kind === 'grain_relief' && military.garrisons[item.garrisonId]) {
            const g = military.garrisons[item.garrisonId];
            g.supplyDays += item.supplyDaysGain || 20;
            g.morale = clamp100(g.morale + 8);
          }
        } else {
          inFlight.push({ ...item, monthsRemaining: item.monthsRemaining - 1 });
        }
      }
      military.courierQueue = inFlight;
      return {
        slicePatches: { military },
        events: arrived.map(a => ({
          type: 'COURIER_DISPATCH_ARRIVED',
          visibility: VISIBILITY_LEVELS.COURT,
          payload: a,
        })),
      };
    },

    logistics_and_war({ state, rng, turnEvents, balanceConfig }) {
      const military = structuredClone(state.military);
      const unpaidEvent = turnEvents.find(e => e.type === 'MONTHLY_EXPENDITURE_SETTLED');
      const hadNewArrears = (unpaidEvent?.payload?.unpaid ?? 0) > 0;
      const events = [];

      for (const g of Object.values(military.garrisons)) {
        g.supplyDays = Math.max(0, g.supplyDays - 6);
        if (hadNewArrears) {
          g.arrearsMonths += 1;
          g.morale = clamp100(g.morale - 4);
        } else if (g.arrearsMonths > 0) {
          g.arrearsMonths = Math.max(0, g.arrearsMonths - 1);
          g.morale = clamp100(g.morale + 2);
        }

        const mutinyProb = computeMutinyProbability(g, balanceConfig.military.mutiny);
        if (mutinyProb > 0 && rng.chance(mutinyProb)) {
          g.morale = clamp100(g.morale - 15);
          events.push({
            type: 'GARRISON_MUTINY_ERUPTED',
            visibility: VISIBILITY_LEVELS.PUBLIC,
            payload: { garrisonId: g.id, garrisonName: g.name, arrearsMonths: g.arrearsMonths },
          });
        }
      }

      return { slicePatches: { military }, events };
    },
  },
});
