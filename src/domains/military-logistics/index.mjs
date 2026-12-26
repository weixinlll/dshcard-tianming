import { frontStatus, SECTORS } from '../../kernel/frontier.mjs';
import { ACTOR_ROLES, VISIBILITY_LEVELS } from '../../kernel/contracts.mjs';
import { clamp, clamp100 } from '../../kernel/invariants.mjs';

/**
 * Domain 5: military-logistics (九边军务、漕运挑浚、红夷火炮列装、练兵出击与欠饷哗变)
 * Owned Slice: 'military'
 */

const MIL_EQUIPMENT_TIER_NAMES = Object.freeze({
  1: '冷兵常规营',
  2: '鸟铳神机营',
  3: '红夷火炮营',
  4: '天威精锐营',
});

function milDefaultEnemyPressure(garrison) {
  if (typeof garrison?.enemyPressure === 'number' && Number.isFinite(garrison.enemyPressure)) {
    return clamp100(Math.round(garrison.enemyPressure));
  }
  if (garrison?.id === 'liaodong') return 76;
  if (garrison?.id === 'xuanda') return 62;
  return 58;
}

function milResolveEquipLevel(garrison) {
  if (typeof garrison?.equipmentLevel === 'number' && Number.isFinite(garrison.equipmentLevel)) {
    return clamp(Math.round(garrison.equipmentLevel), 1, 4);
  }
  return garrison?.equippedCannons ? 3 : 1;
}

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
      validate(state, op) {
        const garrison = state.military.garrisons[op.garrisonId];
        if (!garrison) return { ok: false, code: 'GARRISON_NOT_FOUND', reason: '九边兵册无此军镇' };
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

    SET_FRONTIER_ORDERS: {
      allowedRoles: [ACTOR_ROLES.PLAYER],
      validate(state, op) {
        const g = state.military.garrisons[op.garrisonId];
        const sector = SECTORS[op.garrisonId];
        if (!g || !sector?.posts.includes(op.post)) return { ok: false, reason: '请选择本镇驻防地点' };
        if (!['guard', 'farm', 'scout'].includes(op.kind)) return { ok: false, reason: '请指定守城、屯田或探哨' };
        if (g.orders?.turn === state.meta.turn || g.lastBattle?.turn === state.meta.turn) {
          return { ok: false, reason: '本镇本月已调兵，下月再议' };
        }
        if (op.kind !== 'farm' && g.supplyDays < 8) return { ok: false, reason: '不足八日粮，请先屯田或调粮' };
        return { ok: true };
      },
      apply(state, op) {
        const military = structuredClone(state.military);
        const g = military.garrisons[op.garrisonId];
        const label = { guard: '守城', farm: '屯田', scout: '探哨' }[op.kind];
        g.orders = { turn: state.meta.turn, post: op.post, kind: op.kind, label };
        return { slicePatches: { military }, summary: g.name + '驻' + op.post + label + '，月底回报' };
      },
    },
    BOOST_GARRISON_MORALE: {
      allowedRoles: [ACTOR_ROLES.PLAYER, ACTOR_ROLES.SCENARIO, ACTOR_ROLES.SYSTEM],
      validate(state, op) {
        if (op.garrisonId && !state.military.garrisons[op.garrisonId]) return { ok: false, reason: '查无此镇' };
        if (op.garrisonId && state.military.garrisons[op.garrisonId].morale >= 100) return { ok: false, reason: '军心已满' };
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

    RECRUIT_GARRISON_TROOPS: {
      allowedRoles: [ACTOR_ROLES.PLAYER, ACTOR_ROLES.SYSTEM, ACTOR_ROLES.SCENARIO],
      validate(state, op) {
        const garrison = state.military?.garrisons?.[op?.garrisonId];
        if (!garrison) return { ok: false, code: 'GARRISON_NOT_FOUND', reason: '九边兵册无此军镇' };
        if (garrison.troops >= 300000) {
          return {
            ok: false,
            code: 'GARRISON_TROOPS_MAX',
            reason: `${garrison.name}驻军已达三十万满编，不宜再行扩编`,
          };
        }
        return { ok: true, summary: `敕令${garrison.name}召募精壮新兵扩充营伍` };
      },
      apply(state, op) {
        const military = structuredClone(state.military);
        const garrison = military.garrisons[op.garrisonId];
        const requestedGain = clamp(Math.round(Number(op.troopsGain) || 15000), 3000, 50000);
        const troopsGain = Math.min(requestedGain, Math.max(0, 300000 - garrison.troops));
        garrison.troops += troopsGain;
        garrison.morale = clamp100(garrison.morale + 3);
        garrison.training = Math.max(30, Math.round((garrison.training ?? 55) - 2));

        return {
          slicePatches: { military },
          summary: `${garrison.name}招兵扩军 +${(troopsGain / 10000).toFixed(1)} 万（总兵力 ${(garrison.troops / 10000).toFixed(1)} 万，士气 ${garrison.morale}，训练 ${garrison.training}）`,
          previewImpact: {
            garrisonId: garrison.id,
            troopsGain,
            totalTroops: garrison.troops,
            morale: garrison.morale,
            training: garrison.training,
          },
          events: [
            {
              type: 'GARRISON_TROOPS_RECRUITED',
              visibility: VISIBILITY_LEVELS.PUBLIC,
              payload: {
                garrisonId: garrison.id,
                garrisonName: garrison.name,
                troopsGain,
                totalTroops: garrison.troops,
              },
            },
          ],
        };
      },
    },

    TRAIN_EQUIP_GARRISON: {
      allowedRoles: [ACTOR_ROLES.PLAYER, ACTOR_ROLES.SYSTEM, ACTOR_ROLES.SCENARIO],
      validate(state, op) {
        const garrison = state.military?.garrisons?.[op?.garrisonId];
        if (!garrison) return { ok: false, code: 'GARRISON_NOT_FOUND', reason: '九边兵册无此军镇' };
        return { ok: true, summary: `督令${garrison.name}操演战阵并换装新式火器` };
      },
      apply(state, op) {
        const military = structuredClone(state.military);
        const garrison = military.garrisons[op.garrisonId];
        const trainingGain = clamp(Math.round(Number(op.trainingGain) || 12), 1, 40);
        garrison.training = clamp100(Math.round((garrison.training ?? 55) + trainingGain));

        const prevLevel = milResolveEquipLevel(garrison);
        let nextLevel = prevLevel;
        if (op.upgradeEquipment !== false && nextLevel < 4) {
          nextLevel += 1;
        }
        garrison.equipmentLevel = nextLevel;
        if (nextLevel >= 3) {
          garrison.equippedCannons = true;
        }
        garrison.morale = clamp100(garrison.morale + 7);
        const equipName = MIL_EQUIPMENT_TIER_NAMES[nextLevel] || '冷兵常规营';

        return {
          slicePatches: { military },
          summary:
            nextLevel > prevLevel
              ? `${garrison.name}整军练兵并升装「${equipName}」（Lv.${nextLevel}，训练 ${garrison.training}，士气 ${garrison.morale}）`
              : `${garrison.name}精训战阵（${equipName} Lv.${nextLevel}，训练 ${garrison.training}，士气 ${garrison.morale}）`,
          previewImpact: {
            garrisonId: garrison.id,
            training: garrison.training,
            equipmentLevel: garrison.equipmentLevel,
            equipmentName: equipName,
            morale: garrison.morale,
          },
          events: [
            {
              type: 'GARRISON_TRAINED_EQUIPPED',
              visibility: VISIBILITY_LEVELS.PUBLIC,
              payload: {
                garrisonId: garrison.id,
                garrisonName: garrison.name,
                training: garrison.training,
                equipmentLevel: garrison.equipmentLevel,
                morale: garrison.morale,
              },
            },
          ],
        };
      },
    },

    LAUNCH_GARRISON_OFFENSIVE: {
      allowedRoles: [ACTOR_ROLES.PLAYER, ACTOR_ROLES.SYSTEM, ACTOR_ROLES.SCENARIO],
      validate(state, op) {
        const garrison = state.military?.garrisons?.[op?.garrisonId];
        if (!garrison) return { ok: false, code: 'GARRISON_NOT_FOUND', reason: '九边兵册无此军镇' };
        const { block } = frontStatus(state, garrison.id);
        if (block) return { ok: false, code: 'OFFENSIVE_BLOCKED', reason: block };
        return { ok: true, summary: `传旨${garrison.name}全军出击，主动讨伐当面敌寇` };
      },
      apply(state, op, ctx = {}) {
        const { rng } = ctx || {};
        const military = structuredClone(state.military);
        const garrison = military.garrisons[op.garrisonId];

        const equipLvl = milResolveEquipLevel(garrison);
        const training = clamp100(Math.round(garrison.training ?? 55));
        const enemyPressure = milDefaultEnemyPressure(garrison);
        const ourPower = Math.round(
          (garrison.troops / 1000) * 0.45 +
            training * 0.55 +
            equipLvl * 16 +
            garrison.morale * 0.45 +
            (garrison.generalLoyalty ?? 70) * 0.15 + (garrison.scoutedTurn === state.meta.turn ? garrison.scoutPower || 18 : 0)
        );
        const enemyPower = Math.round(enemyPressure * 1.65 + 32);
        const winChance = clamp(Math.round(50 + (ourPower - enemyPower) * 0.65), 12, 92);

        const turnNum = Number(state.meta?.turn) || 1;
        const hashVal = Math.abs(Math.trunc(turnNum * 37 + garrison.troops + garrison.morale));
        const roll =
          rng && typeof rng.nextInt === 'function' ? rng.nextInt(1, 100) : (hashVal % 100) + 1;

        let tier = '失利';
        let pressureDelta = 6;
        let moraleDelta = -12;
        let trainingDelta = 0;
        let casualtyRate = 0.18;
        let lootSilver = 0;
        let lootGrain = 0;
        let prestigeDelta = -5;

        if (roll <= winChance - 22) {
          tier = '大捷';
          pressureDelta = -26;
          moraleDelta = 12;
          trainingDelta = 5;
          casualtyRate = 0.04;
          lootSilver = 90000;
          lootGrain = 150000;
          prestigeDelta = 8;
        } else if (roll <= winChance) {
          tier = '险胜';
          pressureDelta = -14;
          moraleDelta = 5;
          trainingDelta = 3;
          casualtyRate = 0.09;
          lootSilver = 45000;
          lootGrain = 80000;
          prestigeDelta = 4;
        } else if (roll <= winChance + 18) {
          tier = '僵持';
          pressureDelta = -5;
          moraleDelta = -4;
          trainingDelta = 0;
          casualtyRate = 0.12;
          lootSilver = 0;
          lootGrain = 0;
          prestigeDelta = 0;
        }

        const plannedCasualties = Math.round(garrison.troops * casualtyRate);
        const troopsAfter = Math.max(10000, garrison.troops - plannedCasualties);
        const casualties = garrison.troops - troopsAfter;

        garrison.troops = troopsAfter;
        garrison.supplyDays = Math.max(0, garrison.supplyDays - 10);
        garrison.morale = clamp100(garrison.morale + moraleDelta);
        garrison.training = clamp100(training + trainingDelta);
        garrison.equipmentLevel = equipLvl;
        const enemyPressureAfter = clamp100(enemyPressure + pressureDelta);
        garrison.enemyPressure = enemyPressureAfter;
        garrison.lastBattle = { turn: state.meta.turn, tier, casualties, enemyPressureAfter };
        garrison.lastReport = garrison.name + '出击' + tier + '，折兵' + casualties + '人，耗粮十日。';

        const payload = {
          garrisonId: garrison.id,
          garrisonName: garrison.name,
          tier,
          winChance,
          ourPower,
          enemyPower,
          casualties,
          enemyPressureAfter,
          lootSilver,
          lootGrain,
          prestigeDelta,
        };

        return {
          slicePatches: { military },
          summary: `${garrison.name}挥师出击——战果「${tier}」（预估胜率 ${winChance}%，损兵 ${casualties} 人，敌压 ${enemyPressureAfter}${
            lootSilver > 0 ? `，缴获银 ${(lootSilver / 10000).toFixed(1)} 万两、粮 ${(lootGrain / 10000).toFixed(1)} 万石` : ''
          }）`,
          previewImpact: payload,
          events: [
            {
              type: 'GARRISON_OFFENSIVE_RESOLVED',
              visibility: VISIBILITY_LEVELS.PUBLIC,
              payload,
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
        if (typeof g.training !== 'number' || !Number.isFinite(g.training)) {
          g.training = 55;
        }
        if (typeof g.equipmentLevel !== 'number' || !Number.isFinite(g.equipmentLevel)) {
          g.equipmentLevel = milResolveEquipLevel(g);
        }
        if (typeof g.enemyPressure !== 'number' || !Number.isFinite(g.enemyPressure)) {
          g.enemyPressure = milDefaultEnemyPressure(g);
        }

        if (cannonJustCompleted) {
          g.equippedCannons = true;
          if (g.equipmentLevel < 3) g.equipmentLevel = 3;
          g.morale = clamp100(g.morale + (balanceConfig.military.cannonMoraleBonus || 6));
        }

        const front = frontStatus(state, g.id);
        const previousPressure = g.enemyPressure;
        const previousSupply = g.supplyDays;
        const hostile = state.diplomacy?.polities?.[front.polityId]?.hostility >= 85;
        const pressure = (front.truce ? -3 : hostile ? 4 : 2) - (front.allyMonths > 0 ? 5 : 0);
        const kind = front.disposition;
        const guard = kind === 'guard';
        const postIndex = front.posts?.indexOf(g.orders?.post);
        const farmLand = kind === 'farm' && postIndex === 1;
        const forwardScout = kind === 'scout' && postIndex === 2;
        const threatened = !front.truce && g.enemyPressure >= 75;
        const extraGrain = kind === 'farm' ? (farmLand ? 18 : 15) : kind ? -3 : 0;
        g.enemyPressure = clamp100(g.enemyPressure + pressure + (guard ? -12 : kind === 'farm' ? 6 : 0));
        g.supplyDays = Math.max(0, g.supplyDays - 5 + extraGrain);
        if (kind === 'scout') {
          g.scoutedTurn = state.meta.turn + 1;
          g.scoutPower = forwardScout ? 24 : 18;
        }
        if (guard && postIndex === 0) g.morale = clamp100(g.morale + 3);
        const loss = threatened && !guard ? Math.min(Math.max(0, g.troops - 10000), Math.round(g.troops * 0.01)) : 0;
        g.troops -= loss;
        if (loss) g.morale = clamp100(g.morale - 3);
        if (kind || threatened || front.truce || front.allyMonths) {
          const lead = kind ? g.orders.post + g.orders.label : front.truce ? '两军休兵' : threatened ? '敌骑袭边' : '边关巡防';
          const detail = loss ? '，折兵' + loss + '人' : guard && threatened ? '，击退敌骑，折兵0人' : '，折兵0人';
          g.lastReport = lead + '，敌压' + previousPressure + '→' + g.enemyPressure +
            '，存粮' + previousSupply + '→' + g.supplyDays + '日' + detail +
            (front.allyMonths ? '，朝鲜协防减敌压5' : '') +
            (kind === 'scout' ? '，下月出战战力加' + g.scoutPower : '') + '。';
          events.push({ type: 'FRONTIER_DISPATCH_REPORTED', visibility: VISIBILITY_LEVELS.COURT,
            payload: { garrisonId: g.id, garrisonName: g.name, summary: g.lastReport, needsReview: Boolean(kind || loss) } });
        }
        delete g.orders;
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
