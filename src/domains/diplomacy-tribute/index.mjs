import { ACTOR_ROLES, VISIBILITY_LEVELS } from '../../kernel/contracts.mjs';
import { clamp100 } from '../../kernel/invariants.mjs';

/**
 * Domain 6: diplomacy-tribute (万国朝贡、海禁开关、边塞议款与外部帝国博弈)
 * Owned Slice: 'diplomacy'
 */

export const DiplomacyTributeModule = Object.freeze({
  id: 'diplomacy-tribute',
  ownedSlices: ['diplomacy'],

  operations: {
    SET_SEA_BAN_POLICY: {
      allowedRoles: [ACTOR_ROLES.PLAYER, ACTOR_ROLES.SCENARIO],
      validate(_state, op) {
        if (!['strict', 'licensed_trade'].includes(op.policy)) {
          return { ok: false, code: 'INVALID_SEA_POLICY', reason: '海禁方略仅支持 strict 或 licensed_trade' };
        }
        return {
          ok: true,
          summary: op.policy === 'licensed_trade' ? '准奏月港开海颁引通商' : '重申寸板不许下海禁令',
        };
      },
      apply(state, op) {
        const diplomacy = structuredClone(state.diplomacy);
        const before = diplomacy.seaBanPolicy;
        diplomacy.seaBanPolicy = op.policy;
        return {
          slicePatches: { diplomacy },
          summary: op.policy === 'licensed_trade' ? '市舶司开海纳银，番舶辐辏' : '严行海禁水师巡防',
          events: [
            {
              type: 'SEA_BAN_POLICY_CHANGED',
              visibility: VISIBILITY_LEVELS.PUBLIC,
              payload: { before, after: op.policy },
            },
          ],
        };
      },
    },

    SIGN_FRONTIER_TRUCE: {
      allowedRoles: [ACTOR_ROLES.PLAYER, ACTOR_ROLES.SCENARIO],
      validate(state) {
        const polities = Object.values(state.diplomacy.polities || {});
        if (!polities.length) return { ok: false, code: 'NO_POLITY', reason: '周边无外邦政权' };
        return { ok: true, summary: '许塞外开马市羁縻议款，暂息兵戈半年' };
      },
      apply(state, op, { balanceConfig }) {
        const diplomacy = structuredClone(state.diplomacy);
        const polities = Object.values(diplomacy.polities);
        const target =
          (op.polityId && diplomacy.polities[op.polityId]) ||
          polities.sort((a, b) => b.hostility - a.hostility)[0];
        const months = balanceConfig.diplomacy.peaceTalkTruceMonths || 6;

        target.truceMonths = Math.max(target.truceMonths || 0, months);
        target.hostility = clamp100(target.hostility - 8);

        return {
          slicePatches: { diplomacy },
          summary: `与 ${target.name} 定立关市盟约，休兵 ${months} 个月`,
          events: [
            {
              type: 'FRONTIER_TRUCE_SIGNED',
              visibility: VISIBILITY_LEVELS.PUBLIC,
              payload: { polityId: target.id, polityName: target.name, truceMonths: months },
            },
          ],
        };
      },
    },
  },

  phases: {
    diplomacy_tick({ state, rng, balanceConfig }) {
      const diplomacy = structuredClone(state.diplomacy);
      const events = [];
      const dipCfg = balanceConfig.diplomacy;
      for (const p of Object.values(diplomacy.polities)) {
        if (p.truceMonths > 0) {
          p.truceMonths -= 1;
        } else if (p.hostility >= dipCfg.raidHostilityThreshold && rng.chance(dipCfg.monthlyRaidChance)) {
          p.hostility = clamp100(p.hostility + 2);
          events.push({
            type: 'FRONTIER_RAID_SIGNALED',
            visibility: VISIBILITY_LEVELS.COURT,
            payload: { polityId: p.id, polityName: p.name },
          });
        } else if (p.tributaryStatus === 'loyal' && state.calendar.month === 3 && rng.chance(0.5)) {
          events.push({
            type: 'TRIBUTE_ENVOY_ARRIVED',
            visibility: VISIBILITY_LEVELS.PUBLIC,
            payload: { polityId: p.id, polityName: p.name },
          });
        }
      }
      return { slicePatches: { diplomacy }, events };
    },
  },
});
