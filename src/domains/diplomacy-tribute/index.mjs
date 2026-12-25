import { VISIBILITY_LEVELS } from '../../kernel/contracts.mjs';
import { clamp100 } from '../../kernel/invariants.mjs';

/**
 * Domain 6: diplomacy-tribute (万国朝贡、海禁开关与外部帝国博弈)
 * Owned Slice: 'diplomacy'
 */

export const DiplomacyTributeModule = Object.freeze({
  id: 'diplomacy-tribute',
  ownedSlices: ['diplomacy'],

  phases: {
    diplomacy_tick({ state, rng }) {
      const diplomacy = structuredClone(state.diplomacy);
      const events = [];
      for (const p of Object.values(diplomacy.polities)) {
        if (p.truceMonths > 0) {
          p.truceMonths -= 1;
        } else if (p.hostility >= 85 && rng.chance(0.15)) {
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
