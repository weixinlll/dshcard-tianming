import { ACTOR_ROLES, VISIBILITY_LEVELS } from '../../kernel/contracts.mjs';
import { clamp, clamp100 } from '../../kernel/invariants.mjs';

const REIGN_HEIRS = {
  song_1140: ['皇子·璟', '皇子·瑜', '皇子·瑾', '皇女·柔嘉', '皇女·令仪', '皇子·璋'],
  ming_1582: ['皇子·常洵', '皇子·常浩', '皇子·常润', '皇女·轩媖', '皇女·云梦', '皇子·常瀛'],
};
const HEIR_NAME_POOL = ['皇子·慈炯', '皇子·慈炤', '皇子·承禧', '皇女·坤仪', '皇女·长平', '皇子·允熥'];
const MAX_INDUCTED_CONSORTS = 8;
const MAX_CHAMBER_MEMORIES = 12;
const MAX_RECENT_CHAMBER_EVENTS = 12;
const MAX_HEIRS = 12;

const CHAMBER_ACTION_META = Object.freeze({
  bathe: Object.freeze({
    label: '赐浴更衣',
    favorDelta: 5,
    intimacyDelta: 8,
    healthDelta: 4,
    jealousyDelta: -4,
    schemingDelta: 0,
    othersJealousy: 3,
    pregnancyChance: 0,
    liftsColdPalace: true,
    defaultMemory: '华清暖雾，解簪拭香，灯影摇漾温池之畔。',
  }),
  bedchamber: Object.freeze({
    label: '红帐侍寝',
    favorDelta: 9,
    intimacyDelta: 14,
    healthDelta: -2,
    jealousyDelta: -8,
    schemingDelta: 0,
    othersJealousy: 7,
    pregnancyChance: 0.28,
    liftsColdPalace: true,
    defaultMemory: '红烛低垂，芙蓉帐暖，更漏声迟而私语未休。',
  }),
  wine: Object.freeze({
    label: '合卺微醺',
    favorDelta: 6,
    intimacyDelta: 10,
    healthDelta: 0,
    jealousyDelta: -5,
    schemingDelta: 2,
    othersJealousy: 4,
    pregnancyChance: 0.08,
    liftsColdPalace: true,
    defaultMemory: '玉盏对月，浅酌微醺，笑意盈眸而暗藏情愫。',
  }),
  gift: Object.freeze({
    label: '赏赐珠翠',
    favorDelta: 10,
    intimacyDelta: 5,
    healthDelta: 1,
    jealousyDelta: -10,
    schemingDelta: 0,
    othersJealousy: 5,
    pregnancyChance: 0,
    liftsColdPalace: false,
    defaultMemory: '赐东珠步摇与蜀锦霞帔，满殿宫娥无不羡慕。',
  }),
  promote: Object.freeze({
    label: '晋封位分',
    favorDelta: 14,
    intimacyDelta: 6,
    healthDelta: 2,
    jealousyDelta: -14,
    schemingDelta: 4,
    othersJealousy: 10,
    pregnancyChance: 0,
    liftsColdPalace: true,
    defaultMemory: '礼部捧金册宝印宣诏晋封，六宫俱来贺喜。',
  }),
  pillow_talk: Object.freeze({
    label: '枕边密语',
    favorDelta: 4,
    intimacyDelta: 9,
    healthDelta: 0,
    jealousyDelta: -3,
    schemingDelta: 3,
    othersJealousy: 2,
    pregnancyChance: 0,
    liftsColdPalace: true,
    defaultMemory: '银烛微斜，伏枕细陈家世旧闻与前朝风向。',
  }),
  cold_palace: Object.freeze({
    label: '禁足冷宫',
    favorDelta: -22,
    intimacyDelta: -16,
    healthDelta: -6,
    jealousyDelta: 18,
    schemingDelta: 5,
    othersJealousy: -8,
    pregnancyChance: 0,
    liftsColdPalace: false,
    defaultMemory: '撤牌闭门，寒窗孤灯，昔日宠恩瞬成旧梦。',
  }),
});

const RIVALRY_TEMPLATES = Object.freeze([
  Object.freeze({ kind: 'public_slight', label: '宫斗争风' }),
  Object.freeze({ kind: 'soup_probe', label: '送汤试探' }),
  Object.freeze({ kind: 'clan_whisper', label: '外戚私怨' }),
]);

function deterministicRoll01(seedText) {
  let hash = 2166136261;
  const text = String(seedText);
  for (let i = 0; i < text.length; i++) {
    hash ^= text.charCodeAt(i);
    hash = Math.imul(hash, 16777619);
  }
  return ((hash >>> 0) % 10000) / 10000;
}

function inferDefaultSpriteKey(consort) {
  if (!consort) return 'sprite_consort_scholar.webp';
  if (consort.id === 'c_empress_zhou' || consort.rankId === 'empress') return 'sprite_empress_zhou.webp';
  if (consort.id === 'c_consort_tian') return 'sprite_consort_noble.webp';
  if (consort.id === 'c_consort_chen' || consort.personaArchetype === 'exotic_dancer') return 'sprite_consort_dancer.webp';
  return 'sprite_consort_scholar.webp';
}

function ensureConsortDefaults(consort) {
  if (!consort || typeof consort !== 'object') return consort;
  if (!Number.isFinite(consort.intimacy)) {
    consort.intimacy = clamp100(Math.round((Number(consort.favor) || 55) * 0.72));
  }
  if (!Number.isFinite(consort.jealousy)) {
    consort.jealousy = 15;
  }
  if (!Number.isFinite(consort.pregnancyMonths) || consort.pregnancyMonths < 0) {
    consort.pregnancyMonths = 0;
  }
  if (!consort.personaArchetype) {
    consort.personaArchetype =
      consort.rankId === 'empress'
        ? 'dignified_empress'
        : consort.id === 'c_consort_tian'
          ? 'talented_rival'
          : consort.id === 'c_consort_chen'
            ? 'exotic_dancer'
            : 'gentle_scholar';
  }
  if (!consort.spriteKey) {
    consort.spriteKey = inferDefaultSpriteKey(consort);
  }
  if (!Array.isArray(consort.bedchamberMemories)) {
    consort.bedchamberMemories = [];
  }
  if (typeof consort.inColdPalace !== 'boolean') {
    consort.inColdPalace = false;
  }
  return consort;
}

function pushRecentChamberEvent(harem, entry) {
  if (!Array.isArray(harem.recentChamberEvents)) harem.recentChamberEvents = [];
  harem.recentChamberEvents.push(entry);
  if (harem.recentChamberEvents.length > MAX_RECENT_CHAMBER_EVENTS) {
    harem.recentChamberEvents = harem.recentChamberEvents.slice(-MAX_RECENT_CHAMBER_EVENTS);
  }
}

function promoteConsortRank(consort) {
  const currentTitle = String(consort.title || '才人');
  const wingSuffix = currentTitle.includes('·') ? `·${currentTitle.split('·').slice(1).join('·')}` : '';
  if (consort.rankId === 'concubine') {
    consort.rankId = 'consort';
    const baseName = currentTitle.split('·')[0];
    consort.title = baseName.endsWith('妃') ? `宸${baseName}${wingSuffix}` : `${consort.name.slice(0, 1)}淑妃${wingSuffix}`;
    return { promoted: true, newRankId: consort.rankId, newTitle: consort.title };
  }
  if (consort.rankId === 'consort') {
    consort.rankId = 'imperial_noble_consort';
    consort.title = `${consort.name.slice(0, 1)}皇贵妃${wingSuffix}`;
    return { promoted: true, newRankId: consort.rankId, newTitle: consort.title };
  }
  return { promoted: false, newRankId: consort.rankId, newTitle: consort.title };
}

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
          const names = REIGN_HEIRS[state.meta.scenarioId] || HEIR_NAME_POOL;
          const name = names[(state.meta.turn + harem.heirs.length) % names.length];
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
      validate(state) {
        if (!state.harem.heirs?.length) return { ok: false, code: 'NO_HEIR', reason: '尚无皇嗣可供教习' };
        return { ok: true, summary: '选翰林大儒开文华殿经筵教习东宫皇嗣' };
      },
      apply(state, _op, { balanceConfig }) {
        const harem = structuredClone(state.harem);
        const gain = balanceConfig.harem.tutorHeirTalentGain || 5;
        harem.heirs[0].talent = clamp100((harem.heirs[0].talent ?? 70) + gain);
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
          personaArchetype: String(op.personaArchetype || 'gentle_scholar').trim().slice(0, 32) || 'gentle_scholar',
          spriteKey: String(op.spriteKey || 'sprite_consort_scholar.webp').trim().slice(0, 64) || 'sprite_consort_scholar.webp',
          favor,
          intimacy: clamp100(Number.isFinite(Number(op.intimacy)) ? Math.round(Number(op.intimacy)) : Math.round(favor * 0.7)),
          jealousy: clamp100(Number.isFinite(Number(op.jealousy)) ? Math.round(Number(op.jealousy)) : 12),
          health,
          scheming,
          pregnancyMonths: 0,
          bedchamberMemories: [],
          inColdPalace: false,
          personality,
          secretNote,
          personaId: String(op.personaId || id).trim().slice(0, 64) || id,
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

    INTIMATE_CHAMBER_ACTION: {
      allowedRoles: [ACTOR_ROLES.PLAYER, ACTOR_ROLES.SCENARIO, ACTOR_ROLES.SYSTEM],
      validate(state, op) {
        const consort = state.harem?.consorts?.[op.consortId];
        if (!consort) {
          return { ok: false, code: 'CONSORT_NOT_FOUND', reason: '六宫玉牒查无此妃' };
        }
        const meta = CHAMBER_ACTION_META[op.action];
        if (!meta) {
          return {
            ok: false,
            code: 'INVALID_CHAMBER_ACTION',
            reason: '后宫仪注仅支持 bathe / bedchamber / wine / gift / promote / pillow_talk / cold_palace',
          };
        }
        if (op.action === 'cold_palace' && (consort.inColdPalace ?? consort.confined)) {
          return { ok: false, code: 'ALREADY_CONFINED', reason: '已经禁足，毋须再次下令' };
        }
        if (op.action === 'promote' && (consort.rankId === 'empress' || consort.rankId === 'imperial_noble_consort')) {
          return { ok: false, code: 'ALREADY_HIGHEST_RANK', reason: '该妃位分已极尊荣，毋庸再行晋封' };
        }
        return { ok: true, summary: `于内廷对${consort.name}行「${meta.label}」` };
      },
      apply(state, op) {
        const harem = structuredClone(state.harem);
        for (const c of Object.values(harem.consorts || {})) {
          ensureConsortDefaults(c);
        }
        const consort = harem.consorts[op.consortId];
        const meta = CHAMBER_ACTION_META[op.action];
        const turn = Number(state.meta?.turn || 1);
        const dayNumber = Number(state.emperor?.dayNumber || 1);
        const eraLabel = `${state.calendar.eraName}${state.calendar.eraYear}年${state.calendar.month}月`;
        const notes = [];

        let liftedColdPalace = false;
        if (op.action === 'cold_palace') {
          consort.inColdPalace = true;
          notes.push('贬入冷宫');
        } else if (meta.liftsColdPalace && consort.inColdPalace) {
          consort.inColdPalace = false;
          liftedColdPalace = true;
          notes.push('诏赦复宠');
        }

        let promotedToTitle = null;
        let promotedToRankId = consort.rankId;
        if (op.action === 'promote') {
          const prom = promoteConsortRank(consort);
          if (prom.promoted) {
            promotedToTitle = prom.newTitle;
            promotedToRankId = prom.newRankId;
            notes.push(`晋封${prom.newTitle}`);
          }
        }

        consort.favor = clamp100(consort.favor + meta.favorDelta);
        consort.intimacy = clamp100(consort.intimacy + meta.intimacyDelta);
        consort.health = clamp(consort.health + meta.healthDelta, 10, 100);
        consort.jealousy = clamp100(consort.jealousy + meta.jealousyDelta);
        consort.scheming = clamp100((consort.scheming ?? 36) + meta.schemingDelta);

        // Exclusive favor fans jealousy across rival harem chambers
        const jealousRivals = [];
        for (const other of Object.values(harem.consorts || {})) {
          if (other.id === consort.id) continue;
          const mult = meta.othersJealousy > 0 && (other.scheming ?? 35) >= 50 ? 1.25 : 1.0;
          const jDelta = Math.round(meta.othersJealousy * mult);
          if (jDelta !== 0) {
            other.jealousy = clamp100(other.jealousy + jDelta);
            if (jDelta > 0 && other.jealousy >= 65) {
              jealousRivals.push(other.name);
            }
          }
        }

        // Deterministic pregnancy conception check for bedchamber & wine
        let newlyConceived = false;
        if (meta.pregnancyChance > 0 && consort.pregnancyMonths === 0 && consort.health >= 40) {
          const priorNights = consort.bedchamberMemories.filter(m => m.action === 'bedchamber').length;
          const roll = deterministicRoll01(
            `conceive:${state.meta?.seed || 1}:${turn}:${dayNumber}:${consort.id}:${consort.bedchamberMemories.length}:${op.action}`
          );
          if (roll < meta.pregnancyChance || (op.action === 'bedchamber' && priorNights >= 3)) {
            consort.pregnancyMonths = 1;
            newlyConceived = true;
            notes.push('太医诊出喜脉（1月）');
          }
        }

        const customNote =
          typeof op.memoryLine === 'string' && op.memoryLine.trim()
            ? op.memoryLine.trim().slice(0, 140)
            : typeof op.note === 'string' && op.note.trim()
              ? op.note.trim().slice(0, 140)
              : '';
        const memoryNote =
          customNote ||
          (newlyConceived
            ? `${meta.defaultMemory}翌晨太医喜报似有麟儿吉兆。`
            : promotedToTitle
              ? `金册晋封「${promotedToTitle}」，凤烛高照。`
              : liftedColdPalace
                ? `诏赦出冷宫，${meta.defaultMemory}`
                : meta.defaultMemory);

        consort.bedchamberMemories.push({
          id: `bm_t${turn}_${consort.bedchamberMemories.length + 1}`,
          turn,
          dayNumber,
          eraLabel,
          action: op.action,
          actionLabel: meta.label,
          note: memoryNote,
          conceived: newlyConceived,
        });
        if (consort.bedchamberMemories.length > MAX_CHAMBER_MEMORIES) {
          consort.bedchamberMemories = consort.bedchamberMemories.slice(-MAX_CHAMBER_MEMORIES);
        }

        const pillowClue =
          op.action === 'pillow_talk' && consort.clanId
            ? `${consort.name}轻声提及外家（${consort.clanName || consort.clanId}）近来颇盼圣恩照拂。`
            : null;
        if (jealousRivals.length > 0) {
          notes.push(`${jealousRivals.slice(0, 2).join('、')}醋意渐炽`);
        }

        const noteSuffix = notes.length ? `（${notes.join(' · ')}）` : '';
        const summary = `内廷「${meta.label}」· ${consort.name}：圣眷 ${consort.favor} / 情愫 ${consort.intimacy}${noteSuffix}`;

        pushRecentChamberEvent(harem, {
          id: `hce_t${turn}_${(harem.recentChamberEvents?.length || 0) + 1}`,
          type: 'HAREM_CHAMBER_ACTION',
          turn,
          eraLabel,
          consortId: consort.id,
          consortName: consort.name,
          action: op.action,
          actionLabel: meta.label,
          summary,
          conceived: newlyConceived,
        });

        return {
          slicePatches: { harem },
          summary,
          previewImpact: {
            consortId: consort.id,
            action: op.action,
            actionLabel: meta.label,
            favor: consort.favor,
            intimacy: consort.intimacy,
            jealousy: consort.jealousy,
            pregnancyMonths: consort.pregnancyMonths,
            conceived: newlyConceived,
            promotedToTitle,
            liftedColdPalace,
          },
          events: [
            {
              type: 'HAREM_CHAMBER_ACTION',
              visibility: VISIBILITY_LEVELS.COURT,
              payload: {
                consortId: consort.id,
                consortName: consort.name,
                clanId: consort.clanId || null,
                action: op.action,
                actionLabel: meta.label,
                favor: consort.favor,
                intimacy: consort.intimacy,
                jealousy: consort.jealousy,
                pregnancyMonths: consort.pregnancyMonths,
                conceived: newlyConceived,
                promotedToRankId,
                promotedToTitle,
                liftedColdPalace,
                pillowClue,
                summary,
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
      const turn = Number(state.meta?.turn || 1);
      const eraLabel = `${state.calendar.eraName}${state.calendar.eraYear}年${state.calendar.month}月`;
      if (!Array.isArray(harem.heirs)) harem.heirs = [];
      if (!Array.isArray(harem.recentChamberEvents)) harem.recentChamberEvents = [];
      for (const consort of Object.values(harem.consorts || {})) {
        ensureConsortDefaults(consort);
      }

      // Save the public cause alongside the consort's actual (capped) change, including combined sentences.
      const reactions = new Map();
      for (const { type, payload } of turnEvents) {
        if (!['MINISTER_PUNISHED', 'ESTATE_CONFISCATED', 'MINISTER_APPOINTED'].includes(type)) continue;
        const minister = state.court.ministers[payload?.ministerId];
        const clanId = payload?.clanId || minister?.clanId;
        if (!clanId) continue;
        const name = payload.ministerName || minister?.name || '族人';
        const discipline = { imprisoned: '下狱', dismissed: '革职', reprimanded: '申斥' };
        let reason, amount;
        if (type === 'ESTATE_CONFISCATED') {
          reason = name + '被抄没私庄';
          amount = -25;
        } else if (type === 'MINISTER_APPOINTED') {
          reason = name + '获任' + payload.officeTitle;
          amount = cfg.clanPromotionFavorGain;
        } else {
          reason = name + '被' + (discipline[payload.severity] || '惩处');
          amount = cfg.clanPunishmentFavorDrop[payload.severity] ?? -10;
        }
        for (const c of Object.values(harem.consorts)) {
          if (c.clanId !== clanId) continue;
          if (!reactions.has(c.id)) reactions.set(c.id, { initial: c.favor, reasons: [] });
          c.favor = clamp100(c.favor + amount);
          reactions.get(c.id).reasons.push(reason);
        }
      }
      for (const [id, { initial, reasons }] of reactions) {
        const c = harem.consorts[id];
        const favorDelta = c.favor - initial;
        const cause = reasons.join('、');
        c.familyNews = { turn, cause, favorDelta, eraLabel };
        const summary = cause + '，' + c.name + '恩宠 ' + (favorDelta > 0 ? '+' : '') + favorDelta;
        events.push({
          type: favorDelta < 0 ? 'HAREM_CLAN_RESENTMENT' : 'HAREM_CLAN_NEWS',
          visibility: VISIBILITY_LEVELS.SECRET,
          payload: { consortId: id, consortName: c.name, clanId: c.clanId, favorDelta, summary },
        });
      }

      // 2. Deterministic pregnancy progression -> automatic HEIR_BORN at 10 months
      const orderedConsorts = Object.values(harem.consorts || {}).sort((a, b) => a.id.localeCompare(b.id));
      for (const consort of orderedConsorts) {
        if (consort.pregnancyMonths >= 1) {
          consort.pregnancyMonths += 1;
          if (consort.pregnancyMonths >= 10) {
            consort.pregnancyMonths = 0;
            const heirSeq = harem.heirs.length + 1;
            const names = REIGN_HEIRS[state.meta.scenarioId] || HEIR_NAME_POOL;
            const poolName = consort.id === 'ming_1582.wanggongfei' && state.calendar.year === 1582
              ? '皇长子·常洛' : names[(turn + heirSeq) % names.length];
            const heirName = harem.heirs.some(h => h.name === poolName) ? `${poolName}·序${heirSeq}` : poolName;
            const talent =
              68 +
              Math.round(deterministicRoll01(`heir:${state.meta?.seed || 1}:${turn}:${consort.id}:${heirSeq}`) * 24);
            const heirId = `h_born_t${turn}_${heirSeq}`;
            if (harem.heirs.length < MAX_HEIRS) {
              harem.heirs.push({ id: heirId, name: heirName, age: 1, motherId: consort.id, talent });
            }
            consort.favor = clamp100(consort.favor + 8);
            consort.intimacy = clamp100(consort.intimacy + 6);
            consort.jealousy = clamp100(consort.jealousy - 10);
            const birthSummary = `${consort.name}十月怀胎瓜熟蒂落，喜诞${heirName}（器识 ${talent}）`;
            pushRecentChamberEvent(harem, {
              id: `hce_birth_t${turn}_${heirSeq}`,
              type: 'HEIR_BORN',
              turn,
              eraLabel,
              consortId: consort.id,
              consortName: consort.name,
              heirName,
              summary: birthSummary,
            });
            events.push({
              type: 'HEIR_BORN',
              visibility: VISIBILITY_LEVELS.PUBLIC,
              payload: {
                consortId: consort.id,
                consortName: consort.name,
                clanId: consort.clanId || null,
                heirId,
                heirName,
                talent,
                summary: birthSummary,
              },
            });
          }
        }
      }

      // 3. Deterministic palace rivalry trigger when any consort's jealousy >= 65
      const jealousCandidates = orderedConsorts
        .filter(c => (c.jealousy ?? 0) >= 65)
        .sort((a, b) => (b.jealousy ?? 0) - (a.jealousy ?? 0) || a.id.localeCompare(b.id));
      if (jealousCandidates.length > 0 && orderedConsorts.length >= 2) {
        const jealous = jealousCandidates[0];
        const target = orderedConsorts
          .filter(c => c.id !== jealous.id)
          .sort((a, b) => (b.favor ?? 0) - (a.favor ?? 0) || a.id.localeCompare(b.id))[0];
        const tplIdx = Math.floor(
          deterministicRoll01(`rivalry:${state.meta?.seed || 1}:${turn}:${jealous.id}:${target.id}`) *
            RIVALRY_TEMPLATES.length
        );
        const tpl = RIVALRY_TEMPLATES[tplIdx];
        const jealousyBefore = jealous.jealousy;
        let rivalrySummary = '';

        if (tpl.kind === 'public_slight') {
          jealous.scheming = clamp100((jealous.scheming ?? 36) + 2);
          jealous.jealousy = clamp100(jealous.jealousy - 10);
          target.favor = clamp100(target.favor - 4);
          target.jealousy = clamp100(target.jealousy + 4);
          rivalrySummary = `【宫斗争风】${jealous.name}妒火中烧，于御花园当众讥刺${target.name}失仪，六宫侧目`;
        } else if (tpl.kind === 'soup_probe') {
          jealous.scheming = clamp100((jealous.scheming ?? 36) + 3);
          jealous.jealousy = clamp100(jealous.jealousy - 12);
          target.health = clamp((target.health ?? 80) - 3, 10, 100);
          target.jealousy = clamp100(target.jealousy + 6);
          rivalrySummary = `【送汤试探】${jealous.name}遣宫娥向${target.name}呈参汤示好，实则暗探虚实，${target.name}微感不适`;
        } else {
          jealous.favor = clamp100(jealous.favor - 3);
          jealous.jealousy = clamp100(jealous.jealousy - 10);
          target.favor = clamp100(target.favor - 3);
          rivalrySummary = `【外戚私怨】${jealous.name}借${jealous.clanName || '门第'}风闻生隙，暗中掣肘${target.name}，宫闱暗流涌动`;
        }

        pushRecentChamberEvent(harem, {
          id: `hce_rival_t${turn}_${jealous.id}`,
          type: 'HAREM_RIVALRY_EVENT',
          turn,
          eraLabel,
          consortId: jealous.id,
          consortName: jealous.name,
          rivalId: target.id,
          rivalName: target.name,
          summary: rivalrySummary,
        });
        events.push({
          type: 'HAREM_RIVALRY_EVENT',
          visibility: VISIBILITY_LEVELS.COURT,
          payload: {
            kind: tpl.kind,
            kindLabel: tpl.label,
            consortId: jealous.id,
            consortName: jealous.name,
            clanId: jealous.clanId || null,
            targetId: target.id,
            targetName: target.name,
            targetClanId: target.clanId || null,
            jealousyBefore,
            jealousyAfter: jealous.jealousy,
            summary: rivalrySummary,
          },
        });
      }

      // 4. Year-end Ming hereditary royal clan population & stipend load growth + heir aging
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
