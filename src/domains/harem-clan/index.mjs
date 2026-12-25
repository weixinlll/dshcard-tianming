import { VISIBILITY_LEVELS } from '../../kernel/contracts.mjs';
import { clamp100 } from '../../kernel/invariants.mjs';

/**
 * Domain 7: harem-clan (后宫玉牒、前朝外戚事件驱动联动与宗藩岁禄膨胀)
 * Owned Slice: 'harem'
 * Demonstrates zero-coupling cross-domain interaction: reacts purely to MINISTER_PUNISHED / MINISTER_APPOINTED FactEvents!
 */

export const HaremClanModule = Object.freeze({
  id: 'harem-clan',
  ownedSlices: ['harem'],

  phases: {
    harem_and_clan({ state, turnEvents, balanceConfig }) {
      const harem = structuredClone(state.harem);
      const cfg = balanceConfig.harem;
      const events = [];

      // 1. React to outer-court clan rises and falls without importing court-bureaucracy!
      for (const evt of turnEvents) {
        if (evt.type === 'MINISTER_PUNISHED' && evt.payload?.clanId) {
          const drop = cfg.clanPunishmentFavorDrop[evt.payload.severity] ?? -10;
          for (const consort of Object.values(harem.consorts)) {
            if (consort.clanId === evt.payload.clanId) {
              consort.favor = clamp100(consort.favor + drop);
              events.push({
                type: 'HAREM_CLAN_RESENTMENT',
                visibility: VISIBILITY_LEVELS.SECRET,
                payload: {
                  consortId: consort.id,
                  consortName: consort.name,
                  clanId: consort.clanId,
                  favorDelta: drop,
                },
              });
            }
          }
        } else if (evt.type === 'MINISTER_APPOINTED' && evt.payload?.clanId) {
          for (const consort of Object.values(harem.consorts)) {
            if (consort.clanId === evt.payload.clanId) {
              consort.favor = clamp100(consort.favor + cfg.clanPromotionFavorGain);
            }
          }
        }
      }

      // 2. Year-end Ming hereditary royal clan population & stipend load growth
      if (state.calendar.month === 12) {
        harem.clanPopulation = Math.round(harem.clanPopulation * (1 + cfg.annualClanGrowthRate));
        harem.annualClanStipendLoad = Math.round(harem.clanPopulation * 4.95);
      }

      return { slicePatches: { harem }, events };
    },
  },
});
