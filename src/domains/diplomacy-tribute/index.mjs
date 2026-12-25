import { ACTOR_ROLES, VISIBILITY_LEVELS } from '../../kernel/contracts.mjs';
import { clamp100 } from '../../kernel/invariants.mjs';

/**
 * Domain 6: diplomacy-tribute (万国朝贡、海禁开关与外部帝国博弈)
 * Owned Slice: 'diplomacy'
 */

export const DiplomacyTributeModule = Object.freeze({
  id: 'diplomacy-tribute',
  ownedSlices: ['diplomacy'],

  operations: {
    SET_SEA_BAN_POLICY: {
      allowedRoles: [ACTOR_ROLES.PLAYER, ACTOR_ROLES.SCENARIO],
      validate(state, op) {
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
          summary: op.policy === 'licensed_trade' ? '市舶司开海纳银' : '严行海禁巡防',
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
        }
      }
      return { slicePatches: { diplomacy }, events };
    },
  },
});
