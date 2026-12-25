import { ACTOR_ROLES, VISIBILITY_LEVELS } from '../../kernel/contracts.mjs';
import { clamp100 } from '../../kernel/invariants.mjs';

/**
 * Domain 7: harem-clan (后宫玉牒、皇嗣经筵教养、前朝外戚联动与宗藩裁禄博弈)
 * Owned Slice: 'harem'
 * Zero sibling imports — reacts strictly to MINISTER_PUNISHED / MINISTER_APPOINTED / ESTATE_CONFISCATED FactEvents!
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

    CURB_CLAN_STIPEND: {
      allowedRoles: [ACTOR_ROLES.PLAYER, ACTOR_ROLES.SCENARIO],
      validate(state) {
        if ((state.harem.annualClanStipendLoad || 0) < 80000) {
          return { ok: false, code: 'CLAN_LOAD_ALREADY_LOW', reason: '宗藩岁禄已减至最低定额' };
        }
        return { ok: true, summary: '核减远支宗藩郡王将军冗禄，纾解太仓岁出重负' };
      },
      apply(state, _op, { balanceConfig }) {
        const harem = structuredClone(state.harem);
        const cutRatio = balanceConfig.harem.clanStipendReformCutRatio || 0.22;
        const before = harem.annualClanStipendLoad;
        harem.annualClanStipendLoad = Math.max(60000, Math.round(before * (1 - cutRatio)));
        for (const c of Object.values(harem.consorts)) {
          c.favor = clamp100(c.favor - 5);
        }
        return {
          slicePatches: { harem },
          summary: `裁抑宗藩冗禄，岁省白银 ${before - harem.annualClanStipendLoad} 两`,
          events: [
            {
              type: 'CLAN_STIPEND_CURBED',
              visibility: VISIBILITY_LEVELS.PUBLIC,
              payload: { before, after: harem.annualClanStipendLoad },
            },
          ],
        };
      },
    },

    TUTOR_IMPERIAL_HEIR: {
      allowedRoles: [ACTOR_ROLES.PLAYER, ACTOR_ROLES.SCENARIO],
      validate() {
        return { ok: true, summary: '选翰林大儒开文华殿经筵教习东宫皇嗣' };
      },
      apply(state, _op, { balanceConfig }) {
        const harem = structuredClone(state.harem);
        if (!Array.isArray(harem.heirs)) harem.heirs = [];
        const gain = balanceConfig.harem.tutorHeirTalentGain || 5;

        if (harem.heirs.length === 0) {
          const empress = Object.values(harem.consorts)[0];
          harem.heirs.push({
            id: `h_heir_t${state.meta.turn}`,
            name: '皇长子·承乾',
            age: 3,
            motherId: empress?.id || null,
            talent: 72,
          });
        } else {
          harem.heirs[0].talent = clamp100((harem.heirs[0].talent || 70) + gain);
        }

        return {
          slicePatches: { harem },
          summary: `东宫讲学日进，${harem.heirs[0].name} 圣学器识升至 ${harem.heirs[0].talent}`,
          events: [
            {
              type: 'IMPERIAL_HEIR_TUTORED',
              visibility: VISIBILITY_LEVELS.PUBLIC,
              payload: { heirName: harem.heirs[0].name, talent: harem.heirs[0].talent },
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

      // 1. React to outer-court clan punishments, confiscations, and promotions without sibling imports!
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
        } else if (evt.type === 'ESTATE_CONFISCATED') {
          const minister = state.court.ministers[evt.payload?.ministerId];
          if (minister?.clanId) {
            for (const consort of Object.values(harem.consorts)) {
              if (consort.clanId === minister.clanId) {
                consort.favor = clamp100(consort.favor - 25);
              }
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

      // 2. Year-end Ming hereditary royal clan population & stipend load growth + heir aging
      if (state.calendar.month === 12) {
        harem.clanPopulation = Math.round(harem.clanPopulation * (1 + cfg.annualClanGrowthRate));
        harem.annualClanStipendLoad = Math.round(harem.clanPopulation * cfg.perCapitaClanStipend);
        for (const heir of harem.heirs || []) {
          heir.age = (heir.age || 1) + 1;
        }
      }

      return { slicePatches: { harem }, events };
    },
  },
});
