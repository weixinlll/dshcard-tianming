import { ACTOR_ROLES, VISIBILITY_LEVELS } from '../../kernel/contracts.mjs';
import { clamp, clamp100 } from '../../kernel/invariants.mjs';

/**
 * Domain 5: military-logistics (九边军务、漕运挑浚、红夷火炮列装与欠饷哗变)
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
        const arrivalBonus = Math.round(
          balanceConfig.military.emergencySupplyDaysGain * clamp(military.canalIntegrity, 0.5, 1.0)
        );
        const dispatch = {
          id: `supply_t${state.meta.turn}_${op.garrisonId}_${military.courierQueue.length + 1}`,
          kind: 'grain_relief',
          garrisonId: garrison.id,
          garrisonName: garrison.name,
          supplyDaysGain: arrivalBonus,
          monthsRemaining: balanceConfig.military.emergencyCourierMonths,
        };
        military.courierQueue.push(dispatch);

        return {
          slicePatches: { military },
          summary: `八百里加急押运军粮赴 ${garrison.name}（预计 ${dispatch.monthsRemaining} 月抵镇，增粮 ${arrivalBonus} 日）`,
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

    DREDGE_GRAND_CANAL: {
      allowedRoles: [ACTOR_ROLES.PLAYER, ACTOR_ROLES.SCENARIO],
      validate(state) {
        if (state.military.canalIntegrity >= 0.99) {
          return { ok: false, code: 'CANAL_ALREADY_OPTIMAL', reason: '京杭漕道目下畅通无阻' };
        }
        return { ok: true, summary: '发夫挑浚淮黄清口与京杭运河淤塞，降低北运漕粮损耗' };
      },
      apply(state, _op, { balanceConfig }) {
        const military = structuredClone(state.military);
        const gain = balanceConfig.military.canalDredgeGain || 0.12;
        military.canalIntegrity = Number(clamp(military.canalIntegrity + gain, 0.2, 1.0).toFixed(2));
        return {
          slicePatches: { military },
          summary: `漕道浚通，京杭漕运完好率升至 ${Math.round(military.canalIntegrity * 100)}%`,
          events: [
            {
              type: 'GRAND_CANAL_DREDGED',
              visibility: VISIBILITY_LEVELS.PUBLIC,
              payload: { canalIntegrity: military.canalIntegrity },
            },
          ],
        };
      },
    },

    BOOST_GARRISON_MORALE: {
      allowedRoles: [ACTOR_ROLES.PLAYER, ACTOR_ROLES.SCENARIO],
      validate() {
        return { ok: true, summary: '传旨宣捷犒赏九边将士，提振军心' };
      },
      apply(state, op) {
        const military = structuredClone(state.military);
        const bonus = clamp(Number(op.bonus) || 8, 1, 25);
        for (const g of Object.values(military.garrisons)) {
          if (!op.garrisonId || op.garrisonId === g.id) {
            g.morale = clamp100(g.morale + bonus);
          }
        }
        return {
          slicePatches: { military },
          summary: `九边欢腾，营伍士气提振 +${bonus}`,
          events: [
            {
              type: 'GARRISON_REWARDED',
              visibility: VISIBILITY_LEVELS.PUBLIC,
              payload: { bonus, garrisonId: op.garrisonId || 'all' },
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
      const cannonJustCompleted = turnEvents.some(
        e => e.type === 'REFORM_COMPLETED' && e.payload?.reformId === 'red_barbarian_cannon'
      );
      const events = [];

      // Little Ice Age winter ice slowly wears down Grand Canal locks unless maintained
      if (state.calendar.season === '冬') {
        military.canalIntegrity = Number(clamp(military.canalIntegrity - 0.015, 0.35, 1.0).toFixed(3));
      }

      for (const g of Object.values(military.garrisons)) {
        if (cannonJustCompleted) {
          g.equippedCannons = true;
          g.morale = clamp100(g.morale + (balanceConfig.military.cannonMoraleBonus || 6));
        }

        g.supplyDays = Math.max(0, g.supplyDays - 5);
        if (hadNewArrears) {
          g.arrearsMonths += 1;
          g.morale = clamp100(g.morale - 4);
        } else if (g.arrearsMonths > 0) {
          g.arrearsMonths = Math.max(0, g.arrearsMonths - 1);
          g.morale = clamp100(g.morale + 3);
        }

        const mutinyProb = computeMutinyProbability(g, balanceConfig.military.mutiny);
        if (mutinyProb > 0 && rng.chance(mutinyProb)) {
          g.morale = clamp100(g.morale - 15);
          g.troops = Math.max(10000, g.troops - 3000);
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
