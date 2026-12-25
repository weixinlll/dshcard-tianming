import { ACTOR_ROLES, VISIBILITY_LEVELS } from '../../kernel/contracts.mjs';
import { clamp100 } from '../../kernel/invariants.mjs';

/**
 * Domain 7: harem-clan (后宫玉牒、前朝外戚事件驱动联动与宗藩岁禄膨胀)
 * Owned Slice: 'harem'
 * Demonstrates zero-coupling cross-domain interaction: reacts purely to MINISTER_PUNISHED / MINISTER_APPOINTED FactEvents!
 */

export const HaremClanModule = Object.freeze({
  id: 'harem-clan',
  ownedSlices: ['harem'],

  operations: {
    BESTOW_HAREM_FAVOR: {
      allowedRoles: [ACTOR_ROLES.PLAYER, ACTOR_ROLES.SCENARIO],
      validate(state, op) {
        const consort = state.harem.consorts[op.consortId];
        if (!consort) return { ok: false, code: 'CONSORT_NOT_FOUND', reason: '六宫玉牒查无此妃' };
        return { ok: true, summary: `摆驾临幸并赏赐 ${consort.name}` };
      },
      apply(state, op, { balanceConfig }) {
        const harem = structuredClone(state.harem);
        const consort = harem.consorts[op.consortId];
        const gain = balanceConfig.harem.bestowFavorGain;
        consort.favor = clamp100(consort.favor + gain);

        return {
          slicePatches: { harem },
          summary: `恩赏 ${consort.name}，圣眷升至 ${consort.favor}`,
          previewImpact: { consortId: consort.id, favorAfter: consort.favor },
          events: [
            {
              type: 'HAREM_FAVOR_BESTOWED',
              visibility: VISIBILITY_LEVELS.COURT,
              payload: { consortId: consort.id, consortName: consort.name, clanId: consort.clanId, gain },
            },
          ],
        };
      },
    },
  },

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
        harem.annualClanStipendLoad = Math.round(harem.clanPopulation * cfg.perCapitaClanStipend);
      }

      return { slicePatches: { harem }, events };
    },
  },
});
