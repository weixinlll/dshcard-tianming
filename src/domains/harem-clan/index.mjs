import { ACTOR_ROLES, VISIBILITY_LEVELS } from '../../kernel/contracts.mjs';
import { clamp, clamp100 } from '../../kernel/invariants.mjs';

const HEIR_NAME_POOL = ['皇子·慈炯', '皇子·慈炤', '皇子·承禧', '皇女·坤仪', '皇女·长平', '皇子·允熥'];
const MAX_INDUCTED_CONSORTS = 8;

function clampConsortStat(value, fallback) {
  const num = Number(value);
  return Number.isFinite(num) ? clamp(Math.round(num), 20, 95) : fallback;
}

function inferConsortRankId(rankTitle) {
  const t = String(rankTitle || '').trim();
  if (t.includes('贵妃')) return 'imperial_noble_consort';
  if (t.endsWith('妃')) return 'consort';
  return 'concubine';
}

function resolveConsortClan(state, rawClanId, rawClanName) {
  const clanIdInput = typeof rawClanId === 'string' && rawClanId.trim() ? rawClanId.trim().slice(0, 48) : null;
  const clanNameInput = typeof rawClanName === 'string' && rawClanName.trim() ? rawClanName.trim().slice(0, 32) : null;
  const ministers = Object.values(state.court?.ministers || {});
  const consorts = Object.values(state.harem?.consorts || {});

  if (clanIdInput) {
    const matchedMinister = ministers.find(m => m?.clanId === clanIdInput);
    const matchedConsort = consorts.find(c => c?.clanId === clanIdInput);
    const derivedName =
      clanNameInput ||
      matchedConsort?.clanName ||
      (matchedMinister?.name ? `${matchedMinister.name.slice(0, 1)}氏外戚` : clanIdInput);
    return {
      clanId: clanIdInput,
      clanName: derivedName,
      linkedToExistingClan: Boolean(matchedMinister || matchedConsort),
    };
  }

  if (clanNameInput) {
    const surname = clanNameInput.slice(0, 1);
    const matchedBySurname = ministers.find(
      m => m?.clanId && m.name && (clanNameInput.includes(m.name) || (clanNameInput.startsWith(m.name.slice(0, 1) + '氏') && m.name.startsWith(surname)))
    );
    if (matchedBySurname) {
      return {
        clanId: matchedBySurname.clanId,
        clanName: clanNameInput,
        linkedToExistingClan: true,
      };
    }
    return {
      clanId: null,
      clanName: clanNameInput,
      linkedToExistingClan: false,
    };
  }

  return {
    clanId: null,
    clanName: '寒素清门',
    linkedToExistingClan: false,
  };
}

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

    APPLY_HAREM_TWIST: {
      allowedRoles: [ACTOR_ROLES.PLAYER, ACTOR_ROLES.SCENARIO, ACTOR_ROLES.SYSTEM],
      validate(state, op) {
        const hasConsort = !op.consortId || Boolean(state.harem.consorts[op.consortId]);
        if (!hasConsort) {
          return { ok: false, code: 'CONSORT_NOT_FOUND', reason: '六宫玉牒查无此妃' };
        }
        const keys = ['favorDelta', 'healthDelta', 'schemingDelta', 'clanStipendDelta', 'heirTalentDelta'];
        const hasNumeric = keys.some(k => typeof op[k] === 'number' && Number.isFinite(op[k]));
        if (!hasNumeric && !op.birthHeir) {
          return { ok: false, code: 'EMPTY_HAREM_TWIST', reason: '宫闱变动参数为空' };
        }
        return { ok: true, summary: op.reason ? String(op.reason).slice(0, 80) : '后宫玉牒与宗藩变局' };
      },
      apply(state, op) {
        const harem = structuredClone(state.harem);
        const consort =
          (op.consortId && harem.consorts[op.consortId]) || Object.values(harem.consorts || {})[0] || null;
        const notes = [];

        const favorDelta = clamp(Math.round(Number(op.favorDelta) || 0), -20, 20);
        const healthDelta = clamp(Math.round(Number(op.healthDelta) || 0), -15, 15);
        const schemingDelta = clamp(Math.round(Number(op.schemingDelta) || 0), -15, 15);
        const clanStipendDelta = clamp(Math.round(Number(op.clanStipendDelta) || 0), -80000, 80000);
        const heirTalentDelta = clamp(Math.round(Number(op.heirTalentDelta) || 0), -10, 15);

        if (consort) {
          if (favorDelta) {
            consort.favor = clamp100((consort.favor ?? 60) + favorDelta);
            notes.push(`${consort.name}圣眷 ${favorDelta > 0 ? '+' : ''}${favorDelta}`);
          }
          if (healthDelta) {
            consort.health = clamp((consort.health ?? 80) + healthDelta, 10, 100);
            notes.push(`${consort.name}凤体 ${healthDelta > 0 ? '+' : ''}${healthDelta}`);
          }
          if (schemingDelta) {
            consort.scheming = clamp100((consort.scheming ?? 40) + schemingDelta);
          }
        }

        if (clanStipendDelta) {
          harem.annualClanStipendLoad = Math.max(60000, (harem.annualClanStipendLoad || 120000) + clanStipendDelta);
          notes.push(`宗藩岁禄 ${clanStipendDelta > 0 ? '+' : ''}${(clanStipendDelta / 10000).toFixed(1)}万两`);
        }

        if (!Array.isArray(harem.heirs)) harem.heirs = [];
        if (heirTalentDelta && harem.heirs.length > 0) {
          harem.heirs[0].talent = clamp100((harem.heirs[0].talent || 70) + heirTalentDelta);
          notes.push(`${harem.heirs[0].name}器识 ${heirTalentDelta > 0 ? '+' : ''}${heirTalentDelta}`);
        }

        let bornHeirName = null;
        if (op.birthHeir && harem.heirs.length < 6) {
          const name = HEIR_NAME_POOL[(state.meta.turn + harem.heirs.length) % HEIR_NAME_POOL.length];
          harem.heirs.push({
            id: `h_heir_t${state.meta.turn}_${harem.heirs.length + 1}`,
            name,
            age: 1,
            motherId: consort?.id || null,
            talent: 74,
          });
          bornHeirName = name;
          notes.push(`喜诞皇嗣 ${name}`);
        }

        const reason = op.reason ? String(op.reason).trim().slice(0, 80) : '六宫波澜';
        const summary = `${reason}（${notes.join('，') || '宫闱静谧'}）`;

        return {
          slicePatches: { harem },
          summary,
          previewImpact: { consortId: consort?.id || null, favorDelta, clanStipendDelta, bornHeirName },
          events: [
            {
              type: 'HAREM_TWIST_APPLIED',
              visibility: VISIBILITY_LEVELS.COURT,
              payload: { reason, consortName: consort?.name || null, favorDelta, clanStipendDelta, bornHeirName, summary },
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

    INDUCT_CONSORT: {
      allowedRoles: [ACTOR_ROLES.PLAYER, ACTOR_ROLES.SCENARIO, ACTOR_ROLES.SYSTEM],
      validate(state, op) {
        const name = String(op.name || '').trim();
        if (!name || name.length > 24) {
          return { ok: false, code: 'INVALID_CONSORT_NAME', reason: '秀女芳名须在 1~24 字之间' };
        }
        const selCount = Object.keys(state.harem.consorts || {}).filter(id => id.startsWith('c_sel_')).length;
        if (selCount >= MAX_INDUCTED_CONSORTS) {
          return {
            ok: false,
            code: 'CONSORT_LIMIT_REACHED',
            reason: `后宫新增秀女已满 ${MAX_INDUCTED_CONSORTS} 名上限，六宫宜尚节俭`,
          };
        }
        const rankTitle = String(op.rankTitle || '才人').trim().slice(0, 16) || '才人';
        return { ok: true, summary: `拟钦选「${name}」入宫册为${rankTitle}` };
      },
      apply(state, op) {
        const harem = structuredClone(state.harem);
        const name = String(op.name).trim().slice(0, 24);
        let seq = Object.keys(harem.consorts || {}).filter(id => id.startsWith('c_sel_')).length + 1;
        while (harem.consorts[`c_sel_${String(seq).padStart(3, '0')}`]) {
          seq += 1;
        }
        const id = `c_sel_${String(seq).padStart(3, '0')}`;
        const rankTitle = String(op.rankTitle || '才人').trim().slice(0, 16) || '才人';
        const rankId = inferConsortRankId(rankTitle);
        const favor = clampConsortStat(op.favor, 55);
        const health = clampConsortStat(op.health, 82);
        const scheming = clampConsortStat(op.intrigue ?? op.scheming, 38);
        const personality = String(op.personality || '温婉端庄').trim().slice(0, 48) || '温婉端庄';
        const secretNote = String(op.secretNote || '').trim().slice(0, 200);
        const { clanId, clanName, linkedToExistingClan } = resolveConsortClan(state, op.clanId, op.clanName);
        const eraPrefix = `${state.calendar.eraName}${state.calendar.eraYear}年`;

        harem.consorts[id] = {
          id,
          name,
          title: rankTitle,
          rankId,
          clanId,
          clanName,
          favor,
          health,
          scheming,
          personality,
          secretNote,
          selectedByExam: true,
          inductedTurn: state.meta.turn,
          bio: `${clanName}出身，性情${personality}，${eraPrefix}钦选入宫册为${rankTitle}。`,
        };

        const linkLabel = linkedToExistingClan ? '，已联结前朝外戚' : '';
        return {
          slicePatches: { harem },
          summary: `册封秀女「${name}」（${clanName}）为${rankTitle}${linkLabel}`,
          previewImpact: {
            consortId: id,
            rankTitle,
            clanId,
            clanName,
            linkedToExistingClan,
            favor,
            health,
            scheming,
          },
          events: [
            {
              type: 'CONSORT_INDUCTED',
              visibility: VISIBILITY_LEVELS.COURT,
              payload: {
                consortId: id,
                consortName: name,
                rankTitle,
                rankId,
                clanId,
                clanName,
                linkedToExistingClan,
                favor,
                health,
                scheming,
                personality,
              },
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
