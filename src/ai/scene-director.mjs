import { SeededRng } from '../kernel/rng.mjs';
import { buildAiWorldContext, buildLifestyleDramaHint, buildAiImperialCounsel } from './context-builder.mjs';
import { clamp, clamp100 } from '../kernel/invariants.mjs';
import {
  directAiTheaterTurn,
  getLastAiError,
  sanitizeAiOps,
  validateAndSanitizeMemorial,
} from './ports.mjs';

function resolveAiFallbackReason(agent) {
  if (typeof agent !== 'function') return null;
  const err = agent.__getLastError?.() || getLastAiError(agent);
  if (err && String(err).trim()) return String(err).trim().slice(0, 180);
  return '模型响应超时或未配置，已切本地兜底';
}

/**
 * Layer 3 Multi-Turn AI Immersive Drama Theater Director (`src/ai/scene-director.mjs`)
 * Powers Screen 11 (`after_court`) -> Screen 12 (`ai_theater`) across all 7 after-court venues:
 * - `imperial_garden`  御花园听琴
 * - `leopard_house`    西苑豹房骑射
 * - `study_arts`       文华御书房
 * - `private_banquet`  乾清夜宴赐酒
 * - `harem_night`      椒房夜话翻牌
 * - `alchemy_stargaze` 丹房观星祈雨
 * - `incognito_beijing` 微服出宫夜行
 *
 * Dual-engine design:
 * 1. Online DSH Tavern LLM (`directAiTheaterTurn` in `ports.mjs`) with strict schema & bounded-op guardrails.
 * 2. Rich, reactive, stateful multi-turn offline director (Acts 1..4/5 rising action -> climax -> payoff)
 *    that reads live court/harem/fiscal/military state, player freeform speech keywords, and imperial tones
 *    (`温言抚慰` / `拍案震怒` / `笑里藏刀` / `随性戏谑`) to evolve genuine Ming court drama!
 */

export const EMPEROR_TONES = Object.freeze([
  '温言抚慰',
  '拍案震怒',
  '笑里藏刀',
  '随性戏谑',
]);

export const THEATER_VENUE_SPECS = Object.freeze({
  morning_toilette: Object.freeze({
    id: 'morning_toilette',
    title: '乾清晨起漱盥',
    subtitle: '寅卯朝曦 · 净面闻报',
    backdropKey: 'bg_14_imperial_morning_chamber.jpg',
    atmosphereKind: 'incense',
    targetDayPhase: 'dawn_wake',
    partnerKindDefault: 'eunuch',
    maxTurns: 3,
    activityDelta: {
      energyCost: 0,
      healthDelta: 2,
      stressDelta: -8,
      prestigeDelta: 0,
      dreadDelta: 0,
      talentKey: 'statecraft',
      talentDelta: 2,
      mood: '清朗',
    },
  }),
  midday_banquet: Object.freeze({
    id: 'midday_banquet',
    title: '午膳赏菜经筵',
    subtitle: '雕窗暖午 · 赐膳论政',
    backdropKey: 'bg_07_warm_pavilion.jpg',
    atmosphereKind: 'incense',
    targetDayPhase: 'midday_rest',
    partnerKindDefault: 'minister_scholar',
    maxTurns: 3,
    activityDelta: {
      energyCost: 0,
      healthDelta: 4,
      stressDelta: -10,
      prestigeDelta: 1,
      dreadDelta: 0,
      talentKey: 'learning',
      talentDelta: 2,
      mood: '舒泰',
    },
  }),
  imperial_garden: Object.freeze({
    id: 'imperial_garden',
    title: '御花园听琴',
    subtitle: '太液清波 · 素琴寄怀',
    backdropKey: 'bg_11_after_court_palace.jpg',
    atmosphereKind: 'lantern',
    targetDayPhase: 'after_court',
    partnerKindDefault: 'consort',
    maxTurns: 4,
    activityDelta: {
      energyCost: 1,
      healthDelta: 4,
      stressDelta: -14,
      prestigeDelta: 1,
      dreadDelta: 0,
      talentKey: 'learning',
      talentDelta: 3,
      mood: '雅逸',
    },
  }),
  leopard_house: Object.freeze({
    id: 'leopard_house',
    title: '西苑豹房骑射',
    subtitle: '雕弓满月 · 校场论兵',
    backdropKey: 'bg_15_leopard_house_archery.jpg',
    atmosphereKind: 'lantern',
    targetDayPhase: 'after_court',
    partnerKindDefault: 'minister_war',
    maxTurns: 4,
    activityDelta: {
      energyCost: 1,
      healthDelta: 6,
      stressDelta: -12,
      prestigeDelta: 2,
      dreadDelta: 2,
      talentKey: 'martial',
      talentDelta: 4,
      mood: '英锐',
    },
  }),
  study_arts: Object.freeze({
    id: 'study_arts',
    title: '文华御书房',
    subtitle: '芸香墨韵 · 格物谈政',
    backdropKey: 'bg_07_warm_pavilion.jpg',
    atmosphereKind: 'incense',
    targetDayPhase: 'after_court',
    partnerKindDefault: 'minister_scholar',
    maxTurns: 4,
    activityDelta: {
      energyCost: 1,
      healthDelta: 0,
      stressDelta: -8,
      prestigeDelta: 2,
      dreadDelta: 0,
      talentKey: 'learning',
      talentDelta: 4,
      mood: '明敏',
    },
  }),
  private_banquet: Object.freeze({
    id: 'private_banquet',
    title: '乾清夜宴赐酒',
    subtitle: '秉烛酌茗 · 杯酒探心',
    backdropKey: 'bg_13_palace_banquet_night.jpg',
    atmosphereKind: 'lantern',
    targetDayPhase: 'palace_night',
    partnerKindDefault: 'minister_any',
    maxTurns: 4,
    activityDelta: {
      energyCost: 1,
      healthDelta: -1,
      stressDelta: -10,
      prestigeDelta: 1,
      dreadDelta: 2,
      talentKey: 'statecraft',
      talentDelta: 4,
      mood: '深沉',
    },
  }),
  harem_night: Object.freeze({
    id: 'harem_night',
    title: '椒房夜话翻牌',
    subtitle: '坤宁雪夜 · 宫灯深语',
    backdropKey: 'bg_08_kunning_snow.jpg',
    atmosphereKind: 'snow',
    targetDayPhase: 'palace_night',
    partnerKindDefault: 'consort',
    maxTurns: 4,
    activityDelta: {
      energyCost: 1,
      healthDelta: 3,
      stressDelta: -16,
      prestigeDelta: 0,
      dreadDelta: 0,
      talentKey: 'statecraft',
      talentDelta: 2,
      mood: '温润',
    },
  }),
  alchemy_stargaze: Object.freeze({
    id: 'alchemy_stargaze',
    title: '丹房观星祈雨',
    subtitle: '浑天测象 · 问道玄机',
    backdropKey: 'bg_07_warm_pavilion.jpg',
    atmosphereKind: 'incense',
    targetDayPhase: 'palace_night',
    partnerKindDefault: 'minister_eunuch_or_rites',
    maxTurns: 4,
    activityDelta: {
      energyCost: 1,
      healthDelta: 1,
      stressDelta: -15,
      prestigeDelta: 0,
      dreadDelta: 1,
      talentKey: 'mysticism',
      talentDelta: 4,
      mood: '超然',
    },
  }),
  incognito_beijing: Object.freeze({
    id: 'incognito_beijing',
    title: '微服出宫夜行',
    subtitle: '前门灯市 · 暗访人间',
    backdropKey: 'bg_12_night_market_beijing.jpg',
    atmosphereKind: 'lantern',
    targetDayPhase: 'palace_night',
    partnerKindDefault: 'citizen',
    maxTurns: 4,
    activityDelta: {
      energyCost: 1,
      healthDelta: 0,
      stressDelta: -10,
      prestigeDelta: 2,
      dreadDelta: 1,
      talentKey: 'statecraft',
      talentDelta: 3,
      mood: '机警',
    },
  }),
  imperial_clinic: Object.freeze({
    id: 'imperial_clinic',
    title: '太医院请脉调理',
    subtitle: '养心暖阁 · 调摄龙体',
    backdropKey: 'bg_14_imperial_morning_chamber.jpg',
    atmosphereKind: 'incense',
    targetDayPhase: 'midday_rest',
    partnerKindDefault: 'physician',
    maxTurns: 3,
    activityDelta: {
      energyCost: 0,
      energyRecover: 1,
      healthDelta: 10,
      stressDelta: -16,
      prestigeDelta: 0,
      dreadDelta: 0,
      talentKey: null,
      talentDelta: 0,
      mood: '清朗',
    },
  }),
  grand_hunt: Object.freeze({
    id: 'grand_hunt',
    title: '皇家秋狝围猎',
    subtitle: '南海子猎苑 · 驰马校猎',
    backdropKey: 'bg_15_leopard_house_archery.jpg',
    atmosphereKind: 'lantern',
    targetDayPhase: 'after_court',
    partnerKindDefault: 'minister_war',
    maxTurns: 4,
    activityDelta: {
      energyCost: 1,
      healthDelta: 6,
      stressDelta: -12,
      prestigeDelta: 4,
      dreadDelta: 2,
      talentKey: 'martial',
      talentDelta: 5,
      mood: '豪迈',
    },
  }),
  imperial_academy: Object.freeze({
    id: 'imperial_academy',
    title: '国子监临雍讲学',
    subtitle: '彝伦堂 · 考校举子',
    backdropKey: 'bg_20_wenhua_study.jpg',
    atmosphereKind: 'incense',
    targetDayPhase: 'midday_rest',
    partnerKindDefault: 'minister_scholar',
    maxTurns: 4,
    activityDelta: {
      energyCost: 1,
      healthDelta: 0,
      stressDelta: -4,
      prestigeDelta: 5,
      dreadDelta: 0,
      talentKey: 'learning',
      talentDelta: 6,
      mood: '清朗',
    },
  }),
  court_banquet: Object.freeze({
    id: 'court_banquet',
    title: '奉天殿赐宴群臣',
    subtitle: '丹陛飞觞 · 笼络百官',
    backdropKey: 'bg_21_midday_banquet.jpg',
    atmosphereKind: 'lantern',
    targetDayPhase: 'after_court',
    partnerKindDefault: 'minister_any',
    maxTurns: 4,
    activityDelta: {
      energyCost: 1,
      healthDelta: 0,
      stressDelta: -8,
      prestigeDelta: 6,
      dreadDelta: 0,
      talentKey: 'statecraft',
      talentDelta: 4,
      mood: '愉悦',
    },
  }),
  capital_market: Object.freeze({
    id: 'capital_market',
    title: '京师东市微服',
    subtitle: '出宫逛市 · 奇珍茶肆',
    backdropKey: 'bg_12_night_market_beijing.jpg',
    atmosphereKind: 'lantern',
    targetDayPhase: 'after_court',
    partnerKindDefault: 'market_folk',
    maxTurns: 4,
    activityDelta: {
      energyCost: 1,
      healthDelta: 0,
      stressDelta: -10,
      prestigeDelta: 2,
      dreadDelta: 0,
      talentKey: 'statecraft',
      talentDelta: 4,
      mood: '明察',
    },
  }),
  royal_temple: Object.freeze({
    id: 'royal_temple',
    title: '天坛郊外祈福',
    subtitle: '圜丘松柏 · 祭天安民',
    backdropKey: 'bg_19_observatory_night.jpg',
    atmosphereKind: 'incense',
    targetDayPhase: 'dawn_wake',
    partnerKindDefault: 'temple_officer',
    maxTurns: 4,
    activityDelta: {
      energyCost: 1,
      healthDelta: 4,
      stressDelta: -14,
      prestigeDelta: 5,
      dreadDelta: 0,
      talentKey: 'mysticism',
      talentDelta: 5,
      mood: '玄静',
    },
  }),
  foreign_embassy: Object.freeze({
    id: 'foreign_embassy',
    title: '鸿胪寺会番使',
    subtitle: '四夷馆 · 万国邦交',
    backdropKey: 'bg_07_warm_pavilion.jpg',
    atmosphereKind: 'incense',
    targetDayPhase: 'midday_rest',
    partnerKindDefault: 'foreign_envoy',
    maxTurns: 4,
    activityDelta: {
      energyCost: 1,
      healthDelta: 0,
      stressDelta: -2,
      prestigeDelta: 6,
      dreadDelta: 3,
      talentKey: 'statecraft',
      talentDelta: 5,
      mood: '深沉',
    },
  }),
});

function pickPortraitForMinister(m) {
  if (!m) return 'portrait_elder_cabinet.jpg';
  if (m.officeId === 'grand_secretary') return 'portrait_elder_cabinet.jpg';
  if (m.officeId === 'ministry_revenue') return 'portrait_revenue_scholar.jpg';
  if (m.officeId === 'ministry_war' || m.factionId === 'military_nobles') return 'portrait_war_general.jpg';
  if (m.officeId === 'ceremonial_eunuch' || m.factionId === 'eunuch') return 'portrait_eunuch_seal.jpg';
  if (m.factionId === 'consort_kin') return 'portrait_merchant_salt.jpg';
  return 'portrait_censor_qingliu.jpg';
}

function resolveSpriteForPartner(partner) {
  if (!partner) return 'sprite_elder_cabinet.webp';
  if (partner.kind === 'consort') {
    if (partner.personaArchetype === 'exotic_dancer' || String(partner.name || '').includes('陈')) {
      return 'sprite_consort_dancer.webp';
    }
    if (partner.rankId === 'empress' || String(partner.name || '').includes('皇后')) {
      return 'sprite_empress_zhou.webp';
    }
    if (String(partner.name || '').includes('田')) {
      return 'sprite_consort_noble.webp';
    }
    return 'sprite_consort_scholar.webp';
  }
  if (partner.officeId === 'grand_secretary') return 'sprite_elder_cabinet.webp';
  if (partner.officeId === 'ministry_revenue') return 'sprite_revenue_scholar.webp';
  if (partner.officeId === 'ministry_war' || partner.factionId === 'military_nobles') {
    return 'sprite_war_general.webp';
  }
  if (partner.officeId === 'ceremonial_eunuch' || partner.factionId === 'eunuch') {
    return 'sprite_eunuch_seal.webp';
  }
  if (partner.factionId === 'consort_kin' || partner.archetype === 'salt_merchant') {
    return 'sprite_censor_qingliu.webp';
  }
  return 'sprite_censor_qingliu.webp';
}

function pickPortraitForConsort(c) {
  if (!c) return 'portrait_empress_zhou.jpg';
  if (c.rankId === 'empress' || String(c.name || '').includes('皇后')) return 'portrait_empress_zhou.jpg';
  return 'portrait_consort_noble.jpg';
}

function resolveTheaterPartner({ venueId, partnerId, partnerKind, perceivedView, rng }) {
  const spec = THEATER_VENUE_SPECS[venueId] || THEATER_VENUE_SPECS.imperial_garden;
  const ministers = Object.values(perceivedView?.courtView?.ministers || {});
  const consorts = Object.values(perceivedView?.haremView?.consorts || {});

  // Explicit partner selection from UI (e.g. Screen 03/08/11)
  if (partnerId) {
    if (partnerId === 'folk_storyteller') {
      return {
        kind: 'citizen',
        id: 'folk_storyteller',
        name: '柳敬亭',
        title: '京师说书奇人',
        factionName: '民间士林',
        portraitFile: 'portrait_censor_qingliu.jpg',
        spriteKey: 'sprite_censor_qingliu.webp',
        archetype: 'storyteller',
        bio: '前门老茶楼说书名家，洞悉京师市井暗流与九边风闻。',
      };
    }
    if (partnerId === 'folk_merchant') {
      return {
        kind: 'citizen',
        id: 'folk_merchant',
        name: '汪伯年',
        title: '通州商帮执耳',
        factionName: '江南商帮',
        portraitFile: 'portrait_merchant_salt.jpg',
        spriteKey: 'sprite_merchant_salt.webp',
        archetype: 'salt_merchant',
        bio: '徽州大盐商，熟稔两淮盐引暗账与东南海贸行情。',
      };
    }
    if ((partnerKind === 'consort' || !perceivedView?.courtView?.ministers?.[partnerId]) && perceivedView?.haremView?.consorts?.[partnerId]) {
      const c = perceivedView.haremView.consorts[partnerId];
      return {
        kind: 'consort',
        id: c.id,
        name: c.name,
        title: c.title || '六宫宫妃',
        rankId: c.rankId || 'consort',
        personaArchetype: c.personaArchetype || null,
        factionName: '六宫内廷',
        clanId: c.clanId || null,
        favor: c.favor ?? 70,
        intimacy: c.intimacy ?? 50,
        jealousy: c.jealousy ?? 15,
        pregnancyMonths: c.pregnancyMonths ?? 0,
        portraitFile: pickPortraitForConsort(c),
        spriteKey: resolveSpriteForPartner({ ...c, kind: 'consort' }),
        bio: c.bio || '温婉端方，深谙宫闱进退。',
      };
    }
    const m = perceivedView?.courtView?.ministers?.[partnerId];
    if (m) {
      return {
        kind: 'minister',
        id: m.id,
        name: m.name,
        officeId: m.officeId || null,
        title: m.officeTitle || '朝堂重臣',
        factionId: m.factionId || 'qingliu',
        factionName: m.factionName || '朝堂重臣',
        clanId: m.clanId || null,
        blackmailed: Boolean(m.blackmailed),
        portraitFile: pickPortraitForMinister(m),
        spriteKey: resolveSpriteForPartner({ ...m, kind: 'minister' }),
        bio: m.bio || '历事朝堂，老练持重。',
      };
    }
  }

  // Venue-driven dynamic casting
  if (venueId === 'imperial_clinic') {
    return {
      kind: 'citizen',
      id: 'imperial_physician',
      name: '太医院院判',
      title: '太医院院判 · 御医',
      factionName: '太医院',
      portraitFile: 'portrait_elder_cabinet.jpg',
      spriteKey: 'sprite_elder_cabinet.webp',
      archetype: 'imperial_physician',
      bio: '太医院资深院判，精研岐黄养生与安神调理之道。',
    };
  }
  if (venueId === 'capital_market') {
    return {
      kind: 'citizen',
      id: 'folk_merchant',
      name: '汪伯年',
      title: '通州商帮执耳',
      factionName: '江南商帮',
      portraitFile: 'portrait_merchant_salt.jpg',
      spriteKey: 'sprite_merchant_salt.webp',
      archetype: 'salt_merchant',
      bio: '徽州大盐商，常驻京师东市茶肆，通晓盐引海贸与市井行情。',
    };
  }
  if (venueId === 'royal_temple') {
    return {
      kind: 'citizen',
      id: 'astrologer_chief',
      name: '钦天监监正',
      title: '钦天监监正 · 礼官',
      factionName: '太常礼官',
      portraitFile: 'portrait_elder_cabinet.jpg',
      spriteKey: 'sprite_elder_cabinet.webp',
      archetype: 'mystic_scholar',
      bio: '掌观云气节气与南郊圜丘祭天大典，素以清正稳重闻名。',
    };
  }
  if (venueId === 'foreign_embassy') {
    return {
      kind: 'citizen',
      id: 'foreign_envoy',
      name: '鸿胪寺礼官与泰西番使',
      title: '鸿胪寺序班 · 四夷馆译官',
      factionName: '万国使团',
      portraitFile: 'portrait_revenue_scholar.jpg',
      spriteKey: 'sprite_revenue_scholar.webp',
      archetype: 'foreign_envoy',
      bio: '引领泰西商使与朝鲜、南洋贡使候见，携海图火炮样本议定通商结盟。',
    };
  }

  if (venueId === 'incognito_beijing') {
    const citizenArchetypes = [
      {
        kind: 'citizen',
        id: null,
        name: '沈万川',
        title: '两淮盐商大掌柜',
        factionName: '江南商帮',
        portraitFile: 'portrait_merchant_salt.jpg',
        archetype: 'salt_merchant',
        bio: '前门灯市茶楼座上客，袖中藏着两淮盐引暗账。',
      },
      {
        kind: 'citizen',
        id: null,
        name: '顾清渊',
        title: '落第经世寒士',
        factionName: '民间士林',
        portraitFile: 'portrait_censor_qingliu.jpg',
        archetype: 'prodigy_scholar',
        bio: '醉卧灯市酒肆，胸藏九边火器与漕运实学奇策。',
      },
    ];
    return rng.pick(citizenArchetypes);
  }

  if (spec.partnerKindDefault === 'eunuch') {
    const m =
      ministers.find(x => x.officeId === 'ceremonial_eunuch') ||
      ministers.find(x => x.factionId === 'eunuch') ||
      ministers[0];
    if (m) {
      return {
        kind: 'minister',
        id: m.id,
        name: m.name,
        title: m.officeTitle || '司礼监掌印',
        factionId: m.factionId,
        factionName: m.factionName || '司礼内廷',
        clanId: m.clanId || null,
        blackmailed: Boolean(m.blackmailed),
        portraitFile: 'portrait_eunuch_seal.jpg',
        bio: m.bio || '潜邸旧侍，谨饬忠谨。',
      };
    }
  }

  if (spec.partnerKindDefault === 'consort' && consorts.length > 0) {
    const picked = venueId === 'harem_night' ? rng.pick(consorts) : consorts[0];
    return {
      kind: 'consort',
      id: picked.id,
      name: picked.name,
      title: picked.title || '六宫宫妃',
      factionName: '六宫内廷',
      clanId: picked.clanId || null,
      favor: picked.favor ?? 70,
      portraitFile: pickPortraitForConsort(picked),
      bio: picked.bio || '蕙质兰心，静守六宫。',
    };
  }

  if (spec.partnerKindDefault === 'minister_war') {
    const m =
      ministers.find(x => x.officeId === 'ministry_war') ||
      ministers.find(x => x.factionId === 'military_nobles') ||
      ministers[0];
    if (m) {
      return {
        kind: 'minister',
        id: m.id,
        name: m.name,
        title: m.officeTitle || '兵部尚书',
        factionId: m.factionId,
        factionName: m.factionName || '九边勋贵',
        clanId: m.clanId || null,
        blackmailed: Boolean(m.blackmailed),
        portraitFile: pickPortraitForMinister(m),
        bio: m.bio || '宿将铁骨，志在平辽。',
      };
    }
  }

  if (spec.partnerKindDefault === 'minister_scholar') {
    const m =
      ministers.find(x => x.officeId === 'ministry_rites') ||
      ministers.find(x => x.officeId === 'grand_secretary') ||
      ministers.find(x => x.officeId === 'ministry_works') ||
      ministers[0];
    if (m) {
      return {
        kind: 'minister',
        id: m.id,
        name: m.name,
        title: m.officeTitle || '内阁重臣',
        factionId: m.factionId,
        factionName: m.factionName || '东林清流',
        clanId: m.clanId || null,
        blackmailed: Boolean(m.blackmailed),
        portraitFile: pickPortraitForMinister(m),
        bio: m.bio || '博通经史，志存实学。',
      };
    }
  }

  if (spec.partnerKindDefault === 'minister_eunuch_or_rites') {
    const m =
      ministers.find(x => x.officeId === 'ceremonial_eunuch') ||
      ministers.find(x => x.officeId === 'ministry_rites') ||
      ministers[0];
    if (m) {
      return {
        kind: 'minister',
        id: m.id,
        name: m.name,
        title: m.officeTitle || '司礼内臣',
        factionId: m.factionId,
        factionName: m.factionName || '司礼内廷',
        clanId: m.clanId || null,
        blackmailed: Boolean(m.blackmailed),
        portraitFile: pickPortraitForMinister(m),
        bio: m.bio || '久侍大内，洞悉星象与秘闻。',
      };
    }
  }

  // private_banquet or fallback: pick a vivid active minister
  const activePool = ministers.filter(m => m.officeId);
  const picked = activePool.length > 0 ? rng.pick(activePool) : ministers[0];
  if (picked) {
    return {
      kind: 'minister',
      id: picked.id,
      name: picked.name,
      title: picked.officeTitle || '朝堂重臣',
      factionId: picked.factionId,
      factionName: picked.factionName || '内阁六部',
      clanId: picked.clanId || null,
      blackmailed: Boolean(picked.blackmailed),
      portraitFile: pickPortraitForMinister(picked),
      bio: picked.bio || '朝中要员，进退有度。',
    };
  }

  return {
    kind: 'citizen',
    id: null,
    name: '司礼秉笔',
    title: '御前近侍',
    factionName: '内廷',
    portraitFile: 'portrait_eunuch_seal.jpg',
    bio: '侍立御前，谨听圣谕。',
  };
}

function getWorldCrisisSnapshot(perceivedView) {
  const cal = perceivedView?.calendar || {};
  const fis = perceivedView?.fiscalView || {};
  const garrisons = Object.values(perceivedView?.militaryView?.garrisons || {});
  const worstGarrison =
    garrisons.sort((a, b) => b.arrearsMonths - a.arrearsMonths || a.supplyDays - b.supplyDays)[0] || {
      id: 'liaodong',
      name: '辽东宁锦镇',
      arrearsMonths: 2,
      supplyDays: 38,
    };
  const psiEst = perceivedView?.strataView?.psiEstimate || { low: 45, high: 55 };
  const morale = clamp100(100 - Math.round((psiEst.low + psiEst.high) / 2));
  const arrearsWan = ((fis.arrearsReported ?? 0) / 10000).toFixed(1);
  const ministers = Object.values(perceivedView?.courtView?.ministers || {});
  const rival =
    ministers.find(m => m.factionId === 'consort_kin' || m.factionId === 'eunuch') ||
    ministers[ministers.length - 1] ||
    { id: null, name: '某勋戚' };

  return {
    dynasty: cal.dynastyName || '大明',
    era: `${cal.eraName || '崇祯'}${cal.eraYear || 1}年`,
    season: cal.season || '冬',
    arrearsWan,
    hasArrears: (fis.arrearsReported ?? 0) > 100000,
    morale,
    worstGarrison,
    seaOpen: perceivedView?.diplomacyView?.seaBanPolicy === 'licensed_trade',
    rival,
    emperorName: perceivedView?.emperor?.name || '天子',
    personaTitle: perceivedView?.emperorView?.personaTitle || '勤政新君',
  };
}

function checkConsortKinDisgraced(partner, perceivedView) {
  if (partner?.kind !== 'consort' || !partner.clanId) return { disgraced: false, kinName: null };
  const kin = Object.values(perceivedView?.courtView?.ministers || {}).filter(m => m.clanId === partner.clanId);
  const disgraced = kin.some(m => !m.officeId);
  return { disgraced, kinName: kin[0]?.name || null };
}

function buildOpeningOfflineDrama(venueId, partner, snap, perceivedView) {
  const kinInfo = checkConsortKinDisgraced(partner, perceivedView);

  if (venueId === 'morning_toilette') {
    return {
      title: `乾清晨曦 · ${partner.name}侍奉早膳呈报`,
      stageDirection: `卯辰之交，金阳斜照乾清宫龙帐，铜盆温水冒出白雾。${partner.name}轻手轻脚奉上一盏温润碧螺春与燕窝莲子羹，低声禀告宫内外晨间动静。`,
      npcSpeech: `皇爷早安！昨夜风雪已渐敛，今晨百官已在午门外候驾。奴婢备好了御膳，顺便听闻司礼监与通政司今早又收到边镇与太仓新风声（积欠约 ${snap.arrearsWan} 万两），不知皇爷今日想先整哪一桩、或是先立何等圣心？`,
      partnerMood: '谨饬伺候',
      innerThought: `（早起这一杯茶最见圣上今日龙颜喜怒，我须把宫外风声恰到好处地透出来！）`,
      trust: 72,
      fear: 34,
      tension: 26,
      choices: [
        {
          id: 'mt_ask_rumor',
          stanceTag: '打探',
          tone: '笑里藏刀',
          label: `呷口早茶轻声问：「今日午门外，哪些大臣聚在一起咬耳朵？」`,
          previewHint: '掌握朝堂暗流，心术 +3',
        },
        {
          id: 'mt_calm',
          stanceTag: '养气',
          tone: '温言抚慰',
          label: `舒展眉目：「且慢急，先陪朕安静用完这盏莲子羹，再谈朝局」`,
          previewHint: '大减劳心养龙体',
        },
        {
          id: 'mt_vow',
          stanceTag: '定调',
          tone: '拍案震怒',
          label: `拂袖起身：「今日早朝，朕要让那些尸位素餐的堂官好好出一番汗！」`,
          previewHint: '立扬天威，帝威 +5',
        },
      ],
    };
  }

  if (venueId === 'midday_banquet') {
    return {
      title: `暖午赐膳 · 与${partner.name}对食论政`,
      stageDirection: `日影正午，暖阁摆开松鼠桂鱼、八宝鸭与青梅温酒。${partner.name}受赐同膳，受宠若惊地连连告罪，举箸之际神情渐露真心。`,
      npcSpeech: `臣蒙天子午间赐膳，实乃三生殊荣！如今四海民心约 ${snap.morale}，太仓积欠 ${snap.arrearsWan} 万两，陛下上午批阅章奏辛苦，午后不妨听臣讲一件朝野里不曾写进折子的真事……`,
      partnerMood: '受宠若惊',
      innerThought: `（一顿午膳便胜过十道赏赐！趁着圣心松弛，我定要把最要紧的实话献给皇上。）`,
      trust: 66,
      fear: 26,
      tension: 32,
      choices: [
        {
          id: 'mb_toast',
          stanceTag: '恩赏',
          tone: '温言抚慰',
          label: `夹菜赐酒微笑：「不必拘礼，卿且把没写进折子的真话原原本本说来」`,
          previewHint: '增进信任并减劳心',
        },
        {
          id: 'mb_reform',
          stanceTag: '实学',
          tone: '随性戏谑',
          label: `指点桌上佳肴打趣：「先吃菜，再替朕算算江南那笔盐粮糊涂账」`,
          previewHint: '套出财政实情并增圣学',
        },
        {
          id: 'mb_stern',
          stanceTag: '考成',
          tone: '拍案震怒',
          label: `搁下象牙箸：「这饭菜香是香，可朕念着九边将士咽干粮，着实咽不下！」`,
          previewHint: '激升圣望与边军士气',
        },
      ],
    };
  }

  if (venueId === 'harem_night') {
    const disgracedHook = kinInfo.disgraced
      ? `外家${kinInfo.kinName || '族人'}前番获罪前朝，妾身不敢妄求破例，唯忧前朝有人借此攻讦中宫……`
      : `白日里听宫人窃语，说九边尚欠饷银 ${snap.arrearsWan} 万两，陛下批折至三更，妾身特炖了雪梨参汤候驾。`;
    return {
      title: kinInfo.disgraced ? `坤宁雪夜 · ${partner.name}含泪乞怜` : `椒房灯影 · ${partner.name}夜话宫闱`,
      stageDirection: `窗外飞雪敲打朱红棂窗，暖炉炭火噼啪微响。${partner.name}轻解斗篷执壶斟茶，指尖在温润白瓷盏缘微微一顿，抬眸望向天子。`,
      npcSpeech: `陛下终于得空来宫里歇息片刻了。${disgracedHook}只是今夜宫中刚收到一封外朝递进来的密笺，妾身不知当讲不当讲……`,
      partnerMood: kinInfo.disgraced ? '含泪拉袖' : '柔情暗探',
      innerThought: kinInfo.disgraced
        ? `（外家失势，若今夜不能探明圣意或献上一份前朝政敌的把柄，恐怕连六宫体面都难保！）`
        : `（陛下近来心事重重，若我趁机透露外戚听来的江南盐商秘闻，既可帮陛下筹银，也能固我圣眷。）`,
      trust: clamp100(Math.round((partner.favor ?? 70) * 0.8)),
      fear: kinInfo.disgraced ? 58 : 26,
      tension: kinInfo.disgraced ? 62 : 34,
      choices: [
        {
          id: 'h_warm',
          stanceTag: '温言',
          tone: '温言抚慰',
          label: `执其手温声宽慰：「宫外事不必惊心，密笺何人所递，但说无妨」`,
          previewHint: '提升信任，引出后宫真话',
        },
        {
          id: 'h_probe',
          stanceTag: '权术',
          tone: '笑里藏刀',
          label: `轻抿参汤笑而不语：「外朝书信竟能直入六宫？朕倒想看看是谁的手伸得这么长」`,
          previewHint: '激升戒心，逼出背后主谋',
        },
        {
          id: 'h_stern',
          stanceTag: '天威',
          tone: '拍案震怒',
          label: `将茶盏重重一搁：「祖制后宫不得干政！交出密笺，朕自有决断」`,
          previewHint: '立扬天威，压制外戚干政',
        },
        {
          id: 'h_playful',
          stanceTag: '戏谑',
          tone: '随性戏谑',
          label: `挽袖赏雪轻笑：「今夜不谈那些烦心奏折，爱妃且陪朕弈棋听雪」`,
          previewHint: '大减劳心，融洽六宫恩宠',
        },
      ],
    };
  }

  if (venueId === 'private_banquet') {
    const blackmailNote = partner.blackmailed
      ? '其袖中双手隐隐微颤，显然仍忌惮御前留中的北镇抚司黑档。'
      : '灯影映在其乌纱帽翅上，神色恭谨却深藏几分试探。';
    return {
      title: `乾清夜宴 · 秉烛杯酒探${partner.name}`,
      stageDirection: `乾清宫偏殿红烛高烧，御案撤去奏折，只设两席青花酒盏与江南醉蟹。${partner.name}起身执壶垂首，${blackmailNote}`,
      npcSpeech: `臣${partner.name}叩谢陛下夜宴赐酒！白日里奉天殿上人多口杂，许多肺腑之言臣不便当廷直陈。如今${snap.worstGarrison.name}催饷甚急、太仓又多耗蠹，不知陛下今夜独召微臣，所忧者何事？`,
      partnerMood: partner.blackmailed ? '诚惶诚恐' : '沉吟试探',
      innerThought: partner.blackmailed
        ? `（圣上握我把柄却今夜赐酒，究竟是赏我死力，还是设下鸿门宴试我忠奸？）`
        : `（天子退朝后私设夜宴必有所图！我须先探明圣上究竟倾向清流还是实务，再决定吐露几分机密。）`,
      trust: partner.blackmailed ? 48 : 54,
      fear: partner.blackmailed ? 76 : 38,
      tension: 52,
      choices: [
        {
          id: 'b_toast',
          stanceTag: '温言',
          tone: '温言抚慰',
          label: `亲斟御酒赐饮：「卿乃朕之股肱，今夜不论君臣礼数，只谈朝中真病根」`,
          previewHint: '增进推心置腹，套出实情',
        },
        {
          id: 'b_scheme',
          stanceTag: '权术',
          tone: '笑里藏刀',
          label: `指尖轻叩玉杯：「听闻${snap.rival.name}近来门庭若市，卿素晓朝局，怎看此事？」`,
          previewHint: '借酒试探党争，钓出把柄',
        },
        {
          id: 'b_dread',
          stanceTag: '天威',
          tone: '拍案震怒',
          label: `冷目凝视：「太仓漏银、九边欠饷 ${snap.arrearsWan} 万两，尔等堂官真当朕一无所知？」`,
          previewHint: '雷霆震慑，逼其吐露黑幕',
        },
        {
          id: 'b_joke',
          stanceTag: '戏谑',
          tone: '随性戏谑',
          label: `举箸笑言：「先尝这江南霜蟹，待酒过三巡，卿再替朕算一笔糊涂账」`,
          previewHint: '松弛戒备，暗中观其破绽',
        },
      ],
    };
  }

  if (venueId === 'incognito_beijing') {
    const isMerchant = partner.archetype === 'salt_merchant';
    return {
      title: isMerchant ? `正阳夜灯 · 暗听盐商露马脚` : `前门醉楼 · 微服奇遇落魄才`,
      stageDirection: `前门外花灯如昼，雪风裹着烤肉与烧酒香气扑面而来。你一身青缎员外常服坐于茶楼隔间，屏风那侧，${partner.title}·${partner.name}正压低声音拍着一只紫檀算盘匣。`,
      npcSpeech: isMerchant
        ? `“这位京城来的公子哥儿，你是不知道门道！如今太仓空虚、盐引紧俏，咱家给城里几家大衙门打点三成冰敬，两淮盐船夜夜照发不误！公子若想入伙，今晚便带你见识见识真财路……”`
        : `“这位兄台也是读书人？哼，满朝公卿只知在奉天殿上吵架，却不知京师粮价暗涨、${snap.worstGarrison.name}士卒寒衣未足！若让我见着当今天子，三策便可解太仓与辽东之困！”`,
      partnerMood: isMerchant ? '得意忘形' : '激昂醉语',
      innerThought: isMerchant
        ? `（看这年轻公子通身贵气、手戴羊脂玉扳指，定是哪家豪门纨绔，正可拉他入股共分私盐暴利！）`
        : `（这青衫公子气度非凡、眉宇隐有威严，莫非是哪位内阁大人微服出来采风？我须把平生奇策说透！）`,
      trust: 44,
      fear: 18,
      tension: 56,
      choices: [
        {
          id: 'i_bait',
          stanceTag: '权术',
          tone: '笑里藏刀',
          label: isMerchant
            ? `假作心动端杯凑近：「哦？三成冰敬都送进了哪几座府邸？说来听听我便入股！」`
            : `含笑续酒：「兄台好大口气！且细说这三策妙处，若有真才我便引荐达官」`,
          previewHint: '稳住对方，深挖惊天内幕',
        },
        {
          id: 'i_pendant',
          stanceTag: '亮出龙佩',
          tone: '拍案震怒',
          label: `骤然拍出腰间盘龙御玉佩，冷喝：「睁开眼看清楚，朕就是当今天子！」`,
          previewHint: '全场震骇跪伏，立刻雷霆查办',
        },
        {
          id: 'i_warm',
          stanceTag: '温言',
          tone: '温言抚慰',
          label: `轻声相询：「民间米价与州县催科究竟苦到何等地步？只管实言相告」`,
          previewHint: '体察真民情，大涨民心圣望',
        },
        {
          id: 'i_jest',
          stanceTag: '戏谑',
          tone: '随性戏谑',
          label: `摇扇轻笑：「听说今上最爱抄家肃贪，阁下就不怕锦衣卫此刻就在楼下喝茶？」`,
          previewHint: '借机敲打，观察对方惊惶破绽',
        },
      ],
    };
  }

  if (venueId === 'leopard_house') {
    return {
      title: `西苑校场 · 与${partner.name}弯弓论边`,
      stageDirection: `西苑豹房箭垛前朔风猎猎，你挽开六力硬弓连中红心，引来侍卫齐声喝彩。${partner.name}解下猩红披风单膝抱拳，铠甲霜气未消，双目炯炯盯着沙盘上的九边山川。`,
      npcSpeech: `陛下神射威武，大有太祖成祖雄风！臣斗胆启奏：${snap.worstGarrison.name}目下存粮 ${snap.worstGarrison.supplyDays} 日，将士非不能战，实苦于朝中掣肘与饷银屡拖！陛下若真欲雪关外之耻，今日校场无人，臣敢献一条奇险之策……`,
      partnerMood: '英气勃发',
      innerThought: `（文官只知空谈清议，唯有在西苑校场让天子亲见兵锋锐气，方能争得足饷与火器专权！）`,
      trust: 58,
      fear: 30,
      tension: 48,
      choices: [
        {
          id: 'l_spar',
          stanceTag: '武略',
          tone: '随性戏谑',
          label: `掷过一副强弓大笑：「少说虚言！卿先与朕比试三箭，赢了便依卿所请！」`,
          previewHint: '大增武略与九边将心',
        },
        {
          id: 'l_ask_plan',
          stanceTag: '温言',
          tone: '温言抚慰',
          label: `并肩俯察沙盘：「此地无外臣，卿尽管细陈关外破敌奇策与缺饷实情」`,
          previewHint: '获取军情，大振边军士气',
        },
        {
          id: 'l_warn',
          stanceTag: '权术',
          tone: '笑里藏刀',
          label: `收弓眯眼：「奇策朕爱听，但边镇虚报兵额、吃空饷的旧账，卿也一并算清罢？」`,
          previewHint: '恩威并施，整肃军纪清贪',
        },
        {
          id: 'l_stern',
          stanceTag: '天威',
          tone: '拍案震怒',
          label: `按剑厉声：「朕发内帑筹辽饷，却年年听闻敌骑叩关！军令状你敢不敢立？」`,
          previewHint: '激升帝威，迫其立下死志',
        },
      ],
    };
  }

  if (venueId === 'study_arts') {
    return {
      title: `文华书房 · 与${partner.name}灯下论道`,
      stageDirection: `文华殿御书房松烟墨香袅袅，长案上摊着《大明会典》、泰西坤舆万国图与一叠未盖朱印的密笺。${partner.name}手持竹尺轻点东南漕运图，眉宇间既有忧色又藏兴奋。`,
      npcSpeech: `陛下退朝仍手不释卷，实乃天下之幸！方才臣核对前朝鱼鳞册与泰西历算图，忽见江南隐田与海舶白银流向竟藏着一条惊天暗脉——只是若要动这盘棋，必触怒半朝既得士绅……`,
      partnerMood: '神思敏锐',
      innerThought: `（不知天子真有刮骨疗毒的定力，还是只图清谈雅兴？我须试一试圣上的变法胆魄！）`,
      trust: 62,
      fear: 24,
      tension: 42,
      choices: [
        {
          id: 's_reform',
          stanceTag: '温言',
          tone: '温言抚慰',
          label: `提笔圈点舆图：「卿尽管放手直言，只要利在社稷，清议骂名朕一人担之！」`,
          previewHint: '大幅提升信任，获实学奇策',
        },
        {
          id: 's_probe',
          stanceTag: '权术',
          tone: '笑里藏刀',
          label: `轻敲《大明会典》：「士绅隐田背后，满朝六部堂官又有几人干净？卿敢不敢点名？」`,
          previewHint: '撬开朝堂内幕，提升帝王心术',
        },
        {
          id: 's_calligraphy',
          stanceTag: '雅逸',
          tone: '随性戏谑',
          label: `研墨挥毫笑言：「政事且放一放，先与朕品鉴这幅米芾真迹，顺议历算农政」`,
          previewHint: '舒缓劳心，提升圣学文采',
        },
        {
          id: 's_press',
          stanceTag: '天威',
          tone: '拍案震怒',
          label: `沉声喝问：「空谈误国！朕要的是三月之内让太仓见银、百姓见粮的铁办法！」`,
          previewHint: '高压催生急策，提升威压',
        },
      ],
    };
  }

  if (venueId === 'alchemy_stargaze') {
    return {
      title: `观象丹台 · 夜测荧惑问天命`,
      stageDirection: `夜色苍茫，青铜浑天仪在星光下泛着冷辉，丹炉松香袅袅升腾。${partner.name}仰观西北天际微红星芒，拂尘一顿，神色忽明忽暗。`,
      npcSpeech: `启禀圣上：今夜紫微垣明暗交织，西北隐见赤芒微动。外间方士或言宜炼秘丹祈祥、或言当斋戒改政以应天心；${partner.officeId === 'ceremonial_eunuch' || partner.factionId === 'eunuch' ? '奴婢' : '微臣'}不敢妄断，只觉今夜星象恰映九边与四海民心（当前民心 ${snap.morale}）……`,
      partnerMood: '深不可测',
      innerThought: `（星象本可两解，全看圣上今夜心境倾向玄修清静，还是借天命之说压服朝堂异议。）`,
      trust: 52,
      fear: 34,
      tension: 44,
      choices: [
        {
          id: 'a_mandate',
          stanceTag: '天威',
          tone: '拍案震怒',
          label: `负手立于仪台：「天命岂在方士丹丸！朕以人事胜天变，传旨明日颁诏安民！」`,
          previewHint: '稳固圣望与天下民心',
        },
        {
          id: 'a_meditate',
          stanceTag: '玄修',
          tone: '温言抚慰',
          label: `闭目吐纳静听松风：「且抛开朝堂烦忧，与朕共推星轨、静养元神」`,
          previewHint: '极大舒缓劳心，大增玄修',
        },
        {
          id: 'a_use_omen',
          stanceTag: '权术',
          tone: '笑里藏刀',
          label: `低笑一声：「既然星象可两解，不若令钦天监借天象敲打敲打那帮拥兵自重之徒？」`,
          previewHint: '借天命权术震慑朝臣',
        },
        {
          id: 'a_elixir',
          stanceTag: '试探',
          tone: '随性戏谑',
          label: `饶有兴致端详丹炉：「外间都说炼丹延寿，你实话告诉朕，这里头到底有几分真假？」`,
          previewHint: '揭穿方士虚实，或得秘药奇遇',
        },
      ],
    };
  }

  if (venueId === 'imperial_clinic') {
    return {
      title: `养心暖阁 · 太医院请脉调理`,
      stageDirection: `养心殿东暖阁药香温润，艾草清气氤氲。${partner.name}轻置紫檀脉枕于榻侧，三指搭脉凝神静候片刻，躬身奉上一盏刚煎好的辽东老参安神汤。`,
      npcSpeech: `微臣恭请圣安！观陛下脉象虽因连日批红略见弦紧，幸而元气深厚、根基尚固。微臣已配好人参茯神归脾汤，再辅以舒筋导引，定可令圣躬舒泰、精力复振——不知陛下近日是想温补静养，还是顺便问一问宫中丹药忌讳？`,
      partnerMood: '恭谨关切',
      innerThought: `（圣上日理万机，若能劝得陛下静心休养片刻，远胜百副奇药！）`,
      trust: 76,
      fear: 20,
      tension: 18,
      choices: [
        {
          id: 'ic_tonic',
          stanceTag: '温补',
          tone: '温言抚慰',
          label: `接过药盏饮尽：「有劳院判费心，朕确实觉察眉间郁结，今番且依方静养」`,
          previewHint: '大增龙体安康、大幅减压并复振精力',
        },
        {
          id: 'ic_elixir_warn',
          stanceTag: '辨伪',
          tone: '笑里藏刀',
          label: `拂袖轻问：「外间方士常献金石长生丹，卿实话告诉朕，那些方子有几分毒？」`,
          previewHint: '增长玄修格物与帝王心术',
        },
        {
          id: 'ic_court_care',
          stanceTag: '体恤',
          tone: '随性戏谑',
          label: `舒眉微笑：「也替朕配几副温补汤药，赏赐坤宁宫与几位老阁臣」`,
          previewHint: '舒缓劳心并广布圣恩',
        },
      ],
    };
  }

  if (venueId === 'grand_hunt') {
    return {
      title: `南海子秋狝 · 驰马围猎耀天威`,
      stageDirection: `京南南海子皇家猎苑秋草连天，三千禁军虎贲张开羽翼合围林麓。号角齐鸣间，一头雪白梅花鹿跃出灌木！${partner.name}勒马指向东坡，眸光炽热。`,
      npcSpeech: `万岁请看！那头白鹿正往东坡疾驰！陛下亲御龙驹行秋狝大礼，三军将士无不振奋！如今${snap.worstGarrison.name}尚需整军经武，不知陛下是欲亲发鸣镝一箭定乾坤，还是趁猎苑行营与臣等议一议京营军纪？`,
      partnerMood: '豪情激昂',
      innerThought: `（天子亲临校猎，正可让满朝文武看看什么叫尚武英主！）`,
      trust: 64,
      fear: 28,
      tension: 44,
      choices: [
        {
          id: 'gh_shoot',
          stanceTag: '神射',
          tone: '随性戏谑',
          label: `拍马挽弓长笑：「看朕一箭贯云！赏三军酒肉，今日猎苑不醉不归！」`,
          previewHint: '大涨弓马武略、龙体与军心',
        },
        {
          id: 'gh_inspect',
          stanceTag: '整军',
          tone: '拍案震怒',
          label: `勒马凝视行阵：「射鹿易，肃贪难！趁今番秋狝，把京营吃空饷的蠹虫给朕揪出来！」`,
          previewHint: '振扬帝威并震慑军中积弊',
        },
        {
          id: 'gh_talk',
          stanceTag: '论兵',
          tone: '温言抚慰',
          label: `行营篝火旁并坐：「且慢追猎，卿把关外最新敌情与练兵实策细细道来」`,
          previewHint: '融洽将心并稳固边防筹谋',
        },
      ],
    };
  }

  if (venueId === 'imperial_academy') {
    return {
      title: `国子监彝伦堂 · 临雍讲学拔英才`,
      stageDirection: `国子监古柏森森，彝伦堂内外数百名监生与寒门举子青衫肃立。御案前摊开三份锋芒毕露的治国策论，${partner.name}双手捧呈，眼中满含期许。`,
      npcSpeech: `陛下亲行临雍大典，京师士林无不感奋！这三份策论里，一论均赋清丈、一论水利实学、一论守边筹饷（目下太仓积欠约 ${snap.arrearsWan} 万两），皆非空谈八股之作。伏请陛下亲定策题，明示朝廷取士所向！`,
      partnerMood: '欣然期许',
      innerThought: `（若天子力倡经世实学、不拘一格拔寒门，天下俊才必归心紫禁！）`,
      trust: 66,
      fear: 20,
      tension: 34,
      choices: [
        {
          id: 'ia_practical',
          stanceTag: '实学',
          tone: '温言抚慰',
          label: `提笔御题策问：「空谈误国，实干兴邦！凡精于农政、火器、算学者，皆可破格录用！」`,
          previewHint: '大涨圣学文采与清流贤望',
        },
        {
          id: 'ia_debate',
          stanceTag: '考校',
          tone: '笑里藏刀',
          label: `目光扫过诸生：「若有人问你们，民心（${snap.morale}）与国库银两孰重，你们敢说真话么？」`,
          previewHint: '增长帝王心术并激出奇策',
        },
        {
          id: 'ia_praise',
          stanceTag: '雅赏',
          tone: '随性戏谑',
          label: `朗声笑赞：「这几位寒门举子笔锋犀利，今日一律赐宴翰林院，记名待擢！」`,
          previewHint: '舒缓劳心并广收士林人心',
        },
      ],
    };
  }

  if (venueId === 'court_banquet') {
    return {
      title: `奉天殿恩荣御宴 · 赐酒群臣探丹心`,
      stageDirection: `奉天殿丹陛上下红漆食案林立，教坊丝竹悠扬。文武勋贵按品就座，酒过三巡微醺渐起，白日朝会剑拔弩张的气氛悄然化为杯觥交错间的暗流。${partner.name}离席捧杯伏拜。`,
      npcSpeech: `陛下大宴百官，文武同欢，臣等感戴天恩！酒酣耳热之际，臣敢冒死奏一句白日殿上不便明说的实话：如今各部不是缺人手，而是互相掣肘怕担骂名——陛下今日特赐微臣御酒，可是有肺腑密旨要托付？`,
      partnerMood: '微醺恳挚',
      innerThought: `（御宴赐酒乃天大恩宠，既能借酒表忠，也能趁机看看圣上真正倚重哪一派！）`,
      trust: 62,
      fear: 28,
      tension: 42,
      choices: [
        {
          id: 'cb_trust',
          stanceTag: '恩宠',
          tone: '温言抚慰',
          label: `亲扶起身赐金爵：「满饮此杯！放手替朕把实事办成，流言蜚语朕替你挡着」`,
          previewHint: '大增群臣归心与皇威',
        },
        {
          id: 'cb_probe',
          stanceTag: '权衡',
          tone: '笑里藏刀',
          label: `微笑举杯望向席间：「酒席上人人称忠，卿且悄悄告诉朕，谁的杯中酒最难咽？」`,
          previewHint: '增长心术，摸清派系暗流',
        },
        {
          id: 'cb_warn',
          stanceTag: '警醒',
          tone: '拍案震怒',
          label: `举樽环视百官：「此酒虽醇，莫忘关外将士饮雪！今岁政绩不佳者，莫怪朕不讲情面」`,
          previewHint: '席间立威，提振圣望',
        },
      ],
    };
  }

  if (venueId === 'capital_market') {
    return {
      title: `京师东市聚珍坊 · 微服逛市察民商`,
      stageDirection: `换下龙袍出东华门数里，京师东市商坊车水马龙，古玩阁、绸缎庄与茶肆幌子招展。二楼雅间里，${partner.name}正拨着紫檀算盘查点江南船货，见你青衫落座含笑拱手。`,
      npcSpeech: `哎呀，看公子气度非凡！眼下东市里生丝、西洋自鸣钟与两淮盐引一日三价，百姓米粮也紧得很。在下走南闯北二十年，敢问公子今日出宫——呃，今日出游，是想淘些奇珍异宝，还是打听京城银粮行情背后真正的门道？`,
      partnerMood: '精明热络',
      innerThought: `（这位年轻贵公子举止沉稳、随从皆带铁血气，绝非寻常富户，须得机灵应对！）`,
      trust: 50,
      fear: 20,
      tension: 40,
      choices: [
        {
          id: 'cm_trade',
          stanceTag: '察商',
          tone: '笑里藏刀',
          label: `轻摇折扇含笑：「少绕弯子，把京城米盐囤积居奇与海贸白银流向说透，少不了你的好处」`,
          previewHint: '暗察商情漏税，大增帝王心术',
        },
        {
          id: 'cm_folk',
          stanceTag: '体民',
          tone: '温言抚慰',
          label: `斟茶相询：「且讲讲寻常百姓今年米价炭价过得如何，官府税吏可有苛索？」`,
          previewHint: '体察真实民意，安抚坊市并减压',
        },
        {
          id: 'cm_reveal',
          stanceTag: '亮出龙佩',
          tone: '拍案震怒',
          label: `拍出腰间盘龙御玉佩冷笑：「你方才差点说漏嘴的两个字，朕听得清清楚楚！」`,
          previewHint: '当场震慑豪商，逼出暗账现银',
        },
      ],
    };
  }

  if (venueId === 'royal_temple') {
    return {
      title: `南郊天坛圜丘 · 焚香祭天祈丰年`,
      stageDirection: `御驾出正阳门抵南郊天坛，古柏参天、钟磬清越。白玉圜丘之上青烟直上云霄，${partner.name}捧着新绘节气星象表侍立阶前，神色澄明肃穆。`,
      npcSpeech: `微臣恭迎圣驾！今日南郊风清气朗、瑞云环日，正宜陛下焚香告天、为四海苍生祈求风调雨顺。宫墙之内万机劳神，偶出郊野听松风清钟，最能涵养圣心——不知陛下此番祭天祈福，最愿为社稷祈求何种祥瑞？`,
      partnerMood: '肃穆澄明',
      innerThought: `（天子虔诚祭天、心系苍生，既可安定民心，也能趁郊外清静一解连日劳顿。）`,
      trust: 72,
      fear: 18,
      tension: 20,
      choices: [
        {
          id: 'rt_pray',
          stanceTag: '祈民',
          tone: '温言抚慰',
          label: `亲拈三炷心香肃立：「不为朕一人求长生，只愿四海丰稔、兵戈早息、百姓安居！」`,
          previewHint: '大幅减压并提振天命威望与玄修',
        },
        {
          id: 'rt_omen',
          stanceTag: '问象',
          tone: '笑里藏刀',
          label: `负手望云低声问：「来年各省水旱丰歉，钦天监推演的实话究竟怎样？」`,
          previewHint: '洞察灾祥预兆，增长玄修与心术',
        },
        {
          id: 'rt_rest',
          stanceTag: '听钟',
          tone: '随性戏谑',
          label: `松下烹泉静坐：「今日暂忘案头折子，陪朕听半个时辰松涛古钟」`,
          previewHint: '极大舒缓劳心并恢复龙体安康',
        },
      ],
    };
  }

  if (venueId === 'foreign_embassy') {
    return {
      title: `鸿胪寺四夷馆 · 会见番使议邦交`,
      stageDirection: `鸿胪寺四夷馆朱柱高悬坤舆万国全图，红案上摆着西洋望远镜、自鸣钟与红夷炮缩样，一旁朝鲜与南洋藩属贡使捧表候见。${partner.name}趋前施礼，满堂屏息。`,
      npcSpeech: `启禀大明皇帝陛下！泰西商使携红夷重炮铸法与美洲白银，求准于东南口岸开市通商；藩属使节亦献方物并密报海上与塞外风声。敢问陛下欲准其互市引进火器、厚赐结盟，还是先振天朝国威再议岁贡海税？`,
      partnerMood: '敬畏试探',
      innerThought: `（大明新君气度非凡，今日一言将定东南海贸与万国朝贡格局！）`,
      trust: 56,
      fear: 34,
      tension: 48,
      choices: [
        {
          id: 'fe_trade',
          stanceTag: '互市',
          tone: '笑里藏刀',
          label: `端详红夷炮图含笑：「通商可以谈，但须以西洋新式火器铸法与足额海税为先！」`,
          previewHint: '外交折冲谋实利，大增心术与国威',
        },
        {
          id: 'fe_ally',
          stanceTag: '怀柔',
          tone: '温言抚慰',
          label: `赐茶回礼：「四海皆兄弟，厚赐朝鲜南洋贡使以固藩篱，传旨礼部优待远人」`,
          previewHint: '提升天朝圣望与外邦好感',
        },
        {
          id: 'fe_awe',
          stanceTag: '宣威',
          tone: '拍案震怒',
          label: `按案朗声：「天朝岂缺区区奇技淫巧！凡入我海域者，必守大明律法、岁纳正贡！」`,
          previewHint: '大扬帝威震慑番使，掌握谈判主动',
        },
      ],
    };
  }

  // Default: imperial_garden (御花园听琴)
  return {
    title: `太液秋波 · 御花园听${partner.name}抚琴`,
    stageDirection: `暮色金光洒满太液池残荷，水榭红灯初亮。${partner.name}轻抚焦尾古琴，正奏《梅花三弄》，忽听「铮」的一声商弦骤断，曲音戛然而止！`,
    npcSpeech: `呀，惊扰圣驾了！${partner.kind === 'consort' ? '妾身' : '微臣'}心绪不宁竟崩断琴弦……方才闻宫墙外风声萧瑟，想起天下百姓与朝中纷争，一时失神。这琴囊夹层里，还藏着一首坊间流传的奇诗，陛下可愿一观？`,
    partnerMood: '眸光微闪',
    innerThought: `（这首借古讽今的诗正点中朝中大弊，若陛下宽容雅量，便能借风雅之名进一番忠言。）`,
    trust: 58,
    fear: 26,
    tension: 36,
    choices: [
      {
        id: 'g_warm',
        stanceTag: '温言',
        tone: '温言抚慰',
        label: `微笑接过诗笺：「弦断无妨，朕正愿听几句宫墙之外的真声音」`,
        previewHint: '增进信任，缓和劳心并获真谏',
      },
      {
        id: 'g_music',
        stanceTag: '雅逸',
        tone: '随性戏谑',
        label: `亲手换弦试音：「朝事明日再议，先听朕亲自抚一曲《流水》与卿和之！」`,
        previewHint: '大幅舒缓劳心，提升圣学与好感',
      },
      {
        id: 'g_probe',
        stanceTag: '权术',
        tone: '笑里藏刀',
        label: `捻起诗笺细看字迹：「这笔锋倒似江南名士手笔，是谁悄悄递进禁苑的？」`,
        previewHint: '深挖幕后推手，增长帝王心术',
      },
      {
        id: 'g_stern',
        stanceTag: '天威',
        tone: '拍案震怒',
        label: `眉峰一凛：「宫禁森严，怨谤之诗安得传入御苑？速实言来源！」`,
        previewHint: '威慑宫禁，逼出暗流线索',
      },
    ],
  };
}

function classifyPlayerSpeechIntent(text, tone) {
  const raw = String(text || '');
  if (/龙佩|天子|朕乃|拿人|锦衣卫|侍卫|斩|抄家|下狱|亮明|冷宫|废黜|拖出去/.test(raw)) return 'royal_reveal';
  if (/银|钱|首饰|嫁妆|私蓄|私房|贴补|捐|内帑|库银|拿钱|借钱|筹钱|给钱|资助|献银|变卖|骗.*钱|要.*钱/.test(raw)) return 'coax_money';
  if (/侍寝|宠幸|做爱|欢好|红帐|温存|抱|亲|吻|留宿|宽衣|同榻|床|爱妃|想你|美人|娇/.test(raw)) return 'romance_intimate';
  if (/把柄|秘闻|密账|贪污|贪墨|勾结|实情|坦白|告发|弹劾|黑料|查账|私庄|贿|盐引|冰敬|吃空饷|谁在|是谁/.test(raw)) return 'probe_secret';
  if (/番使|西洋|荷兰|日本|朝鲜|海贸|开海|通商|海外|远征|使团|番银/.test(raw)) return 'diplomacy_foreign';
  if (/打仗|出兵|练兵|军饷|北伐|杀敌|犒赏|辽东|边关|后金|骑射|火炮|军令|兵|战/.test(raw)) return 'military_talk';
  if (/百姓|流民|减税|赈|粮价|漕运|隐田|变法|新政|考成/.test(raw)) return 'statecraft_reform';
  if (/哈哈|笑话|逗|好玩|打赌|猜|吹牛|琴|诗|雪|棋|酒|丹|星|歇息|散心|风景|赏花/.test(raw)) return 'jokes_banter';
  if (tone === '拍案震怒') return 'stern_pressure';
  if (tone === '笑里藏刀') return 'probe_secret';
  if (tone === '随性戏谑') return 'jokes_banter';
  return 'bestow_warmth';
}

function buildTheaterFollowUpMemorial(venueId, partner, snap) {
  if (venueId === 'incognito_beijing') {
    return {
      title: `《夜行奇获：微服查获两淮私盐与京畿黑账急奏》`,
      excerpt: `昨夜圣驾微服夜游前门灯市，亲手从「${partner.name}」口中套出京畿暗通盐引、偷漏商税的铁证线索！今晨司礼监已连夜整理成折，请陛下决断究系雷霆抄没抑或放长线钓大鱼。`,
      cabinetDraft: `内阁票拟：陛下微服暗访竟获如此实据，宜密令北镇抚司顺藤摸瓜追缴巨银！`,
      secretWhisper: `厂卫密夹签：此案牵涉两淮大商与京城数家府邸，立即查封可得现银十五万两！`,
      urgency: 'urgent',
      authorName: `北镇抚司急递`,
      category: 'theater_chain',
      source: 'theater_chain',
      options: [
        {
          id: 'th_raid_salt',
          label: '朱批：雷霆收网！查抄私盐黑栈充实太仓十五万两',
          rescriptText: '朕亲耳所闻岂容抵赖！着即封栈抄没赃银十五万两充饷，钦此！',
          ops: [
            { type: 'APPLY_FISCAL_OUTCOME', treasuryDelta: 150000, corruptionDelta: -5, reason: '依微服夜行密账查抄私盐' },
            { type: 'APPLY_STRATA_SHOCK', groupId: 'yeoman', satisfactionDelta: 6 },
          ],
        },
        {
          id: 'th_recruit_talent',
          label: '朱批：网开一面收为眼线，令其岁贡番盐羡余并探东南情报',
          rescriptText: '水至清则无鱼，准其戴罪效命，每季暗解商税九万两入内帑！',
          ops: [
            { type: 'APPLY_FISCAL_OUTCOME', innerTreasuryDelta: 90000, reason: '收编夜行商线报效内帑' },
            { type: 'APPLY_STRATA_SHOCK', groupId: 'merchant', satisfactionDelta: 7 },
          ],
        },
      ],
    };
  }
  if (venueId === 'morning_toilette') {
    return {
      title: `《晨间密奏余波：${partner.name}核实午门风闻呈报六部滞案疏》`,
      excerpt: `今晨乾清宫早膳间，${partner.name}承旨暗访午门待漏院动向，查明部院有数笔积年银粮核销拖延未报（太仓积欠约 ${snap.arrearsWan} 万两），特赶呈密折候旨定夺！`,
      cabinetDraft: `司礼监密签：此系晨起御前问策牵出之部院滞案，拟请责成六科限期销号。`,
      secretWhisper: `厂卫密夹签：户部书办确有压折吃回扣之举，此刻雷霆清核最易收效。`,
      urgency: 'high',
      authorId: partner.kind === 'minister' ? partner.id : null,
      authorName: `${partner.title || '司礼监'}·${partner.name}`,
      category: 'theater_chain',
      source: 'theater_chain',
      options: [
        {
          id: 'th_mt_audit',
          label: '朱批：即命六科会同厂卫追核滞案，补征亏欠银八万两',
          rescriptText: '晨间一言既明弊端，岂容部院再拖！着限十日清核追缴，钦此！',
          ops: [
            { type: 'APPLY_FISCAL_OUTCOME', treasuryDelta: 80000, corruptionDelta: -3, reason: '依晨间密报清核部院滞案' },
            { type: 'APPLY_EMPEROR_DELTA', prestigeDelta: 3, talentKey: 'statecraft', talentDelta: 2, reason: '明察秋毫振肃朝纲' },
          ],
        },
        {
          id: 'th_mt_warn',
          label: '朱批：密传申饬令部堂自行补齐，不兴大狱以安官心',
          rescriptText: '姑念初犯，着各部堂官自查补齐，若再玩忽定严惩不贷！',
          ops: [
            { type: 'APPLY_FISCAL_OUTCOME', treasuryDelta: 45000, reason: '申饬部堂自行补齐欠账' },
            { type: 'APPLY_EMPEROR_DELTA', stressDelta: -4, prestigeDelta: 2, reason: '宽严相济稳驭百官' },
          ],
        },
      ],
    };
  }

  if (venueId === 'midday_banquet') {
    return {
      title: `《暖午经筵策议：${partner.name}条陈均赋裕民实策疏》`,
      excerpt: `午膳赐食论政后，${partner.name}感念知遇，退回公署即整理出江南赋役与漕运节流条陈呈御（当前四境民心约 ${snap.morale}），乞陛下准予试行！`,
      cabinetDraft: `内阁票拟：此策源于御前赐膳实谈，切合时弊，拟请敕下户部参酌施行。`,
      secretWhisper: `厂卫密夹签：${partner.name}确系倾心效命，所献账目条陈并无私弊。`,
      urgency: 'high',
      authorId: partner.kind === 'minister' ? partner.id : null,
      authorName: `${partner.title || '朝堂重臣'}·${partner.name}`,
      category: 'theater_chain',
      source: 'theater_chain',
      options: [
        {
          id: 'th_mb_adopt',
          label: '朱批：嘉纳实策！拨银恤农并清核江南盐粮',
          rescriptText: '卿午膳之言诚为老成谋国，着即照策试行，以舒民困！',
          ops: [
            { type: 'APPLY_FISCAL_OUTCOME', treasuryDelta: 90000, corruptionDelta: -3, reason: '采纳暖午论政清核盐粮' },
            { type: 'APPLY_STRATA_SHOCK', groupId: 'yeoman', satisfactionDelta: 6 },
          ],
        },
        {
          id: 'th_mb_scholar',
          label: '朱批：留置经筵详议，厚赏进策以励言路',
          rescriptText: '着交文华殿经筵详加推敲，赏赐文绮以嘉忠荩！',
          ops: [
            { type: 'APPLY_EMPEROR_DELTA', talentKey: 'learning', talentDelta: 4, prestigeDelta: 4, reason: '经筵纳谏圣望日隆' },
          ],
        },
      ],
    };
  }

  if (venueId === 'harem_night') {
    return {
      title: `《坤宁密语余波：外戚献策揭发江南隐田与盐课弊案疏》`,
      excerpt: `昨夜坤宁宫雪夜深谈后，${partner.name}感念圣恩/深怀敬畏，今晨密令外家呈上一份江南豪右诡寄隐田与买官贿银的暗册，乞为陛下分忧！`,
      cabinetDraft: `司礼监密签：此系六宫暗线递上之绝密线索，未经外朝知晓，伏候圣明裁夺。`,
      secretWhisper: `厂卫密夹签：暗册所列皆系实情，照册清追可得巨银并大挫贪墨之风。`,
      urgency: 'high',
      authorName: `司礼监密递`,
      category: 'theater_chain',
      source: 'theater_chain',
      options: [
        {
          id: 'th_harem_seize',
          label: '朱批：按密册追缴江南隐田漏赋十二万两，并厚赏后宫！',
          rescriptText: `六宫亦能为社稷分忧，善！着户部照册追征隐田欠赋，赐${partner.name}玉如意！`,
          ops: [
            { type: 'APPLY_FISCAL_OUTCOME', treasuryDelta: 120000, corruptionDelta: -4, reason: '依坤宁密册追缴江南漏赋' },
            ...(partner.id ? [{ type: 'APPLY_HAREM_TWIST', consortId: partner.id, favorDelta: 10, reason: '献策有功赐赏后宫' }] : []),
          ],
        },
        {
          id: 'th_harem_caution',
          label: '朱批：留中密册作握柄敲打百官，严诫外家不得借机揽权',
          rescriptText: '密册留中御览，着传旨申明内外有别，毋许外戚妄干外朝政务。',
          ops: [
            { type: 'APPLY_EMPEROR_DELTA', prestigeDelta: 4, dreadDelta: 4, talentKey: 'statecraft', talentDelta: 3, reason: '借密册稳掌内外廷平衡' },
          ],
        },
      ],
    };
  }
  const venueTitle = THEATER_VENUE_SPECS[venueId]?.title || '宫中私晤';
  return {
    title: `《${venueTitle}密议成案：${partner.name}连夜条陈军国急务密折》`,
    excerpt: `昨番「${venueTitle}」君臣深谈后，${partner.name}连夜秉烛起草密折，详列清核九边军饷、肃清部院积弊之实策，赶在早朝前亲呈御案！`,
    cabinetDraft: `内阁票拟：君臣既已密商定调，若即刻颁行，六部势必雷厉风行。`,
    secretWhisper: `厂卫密夹签：${partner.name}昨夜回去后便遣散了门下几名可疑清客，显然已彻底倒向圣上！`,
    urgency: 'high',
    authorId: partner.kind === 'minister' ? partner.id : null,
    authorName: `${partner.title}·${partner.name}`,
    category: 'theater_chain',
    source: 'theater_chain',
    options: [
      {
        id: 'th_execute_secret_plan',
        label: `朱批：准${partner.name}密策！清核太仓积弊并犒赏${snap.worstGarrison.name}`,
        rescriptText: `昨夜所议正合朕心！着即依议清核银粮、加厚边军赏格，钦此！`,
        ops: [
          { type: 'APPLY_FISCAL_OUTCOME', treasuryDelta: 95000, corruptionDelta: -4, reason: '夜宴密策清核部院耗羡' },
          { type: 'BOOST_GARRISON_MORALE', bonus: 9 },
        ],
      },
      {
        id: 'th_elevate_loyalist',
        label: `朱批：嘉其赤诚，赐尚方密谕令其专司整顿吏治`,
        rescriptText: `得一忠臣胜过十万雄兵！着赐密谕便宜行事，整饬风纪！`,
        ops: [
          ...(partner.kind === 'minister' && partner.id
            ? [{ type: 'SHIFT_COURT_FACTION', ministerId: partner.id, loyaltyDelta: 12, prestigeDelta: 6 }]
            : []),
          { type: 'SHIFT_COURT_FACTION', factionId: 'imperial_loyalist', powerDelta: 7 },
        ],
      },
    ],
  };
}

function buildOfflineTheaterReply({
  activeScene,
  playerText,
  tone,
  intent,
  snippet,
  snap,
  rng,
  nextTurn,
}) {
  const venueId = activeScene.venueId;
  const partner = activeScene.partner || { name: '近臣', kind: 'minister' };
  const isConsort = partner.kind === 'consort' || venueId === 'harem_night';
  const isEunuch = partner.officeId === 'ceremonial_eunuch' || partner.factionId === 'eunuch';
  const selfPronoun = isConsort ? '妾身' : isEunuch ? '奴婢' : '臣';
  const isStreetVenue = venueId === 'incognito_beijing' || venueId === 'capital_market';
  const curTrust = Number(activeScene.trust ?? partner.favor ?? 55);
  const curFear = Number(activeScene.fear ?? 30);

  let trustDelta = 0;
  let fearDelta = 0;
  let tensionDelta = 0;
  let partnerMood = '沉吟凝神';
  let stageDirection = '';
  let npcSpeech = '';
  let innerThought = '';
  const safeOps = [];
  const effectsSummary = [];

  if (intent === 'coax_money') {
    const coerced = tone === '拍案震怒' || /逼|骗|抄|拿来|交出/.test(String(playerText || ''));
    if (isConsort) {
      if (curTrust >= 45 || curFear >= 55) {
        const rankBonus =
          partner.rankId === 'empress'
            ? 25000
            : partner.rankId === 'imperial_noble_consort'
              ? 15000
              : partner.rankId === 'consort'
                ? 8000
                : 0;
        const statBonus = Math.round(clamp((Math.max(curTrust, curFear) - 35) / 65, 0, 1) * 35000);
        const rawAmt = 35000 + rng.nextInt(0, 25) * 1000 + rankBonus + statBonus;
        const amount = clamp(Math.round(rawAmt / 5000) * 5000, 35000, 120000);
        const wanStr = (amount / 10000).toFixed(1);
        trustDelta = coerced ? -6 : 6;
        fearDelta = coerced ? 12 : -2;
        tensionDelta = coerced ? 10 : 4;
        partnerMood = coerced ? '惊惶献奁' : '解囊相助';
        stageDirection = coerced
          ? `${partner.name}听罢「${snippet}」，指尖骤然微颤，赶忙转身命贴身宫女抬出妆台下的紫檀百宝箱，亲手捧出地契银票与成匣东珠首饰跪呈御前。`
          : `红烛映照下，${partner.name}轻叹一声，笑意里带着三分娇嗔与七分疼惜，亲自取来钥匙打开妆奁暗格，将攒下的私房银票与几支点翠赤金步摇悉数推到天子面前。`;
        npcSpeech = coerced
          ? `陛下既开口提及「${snippet}」，${selfPronoun}岂敢私藏半分！这是${selfPronoun}历年积攒的私蓄与外家陪嫁首饰，折银足有 ${wanStr} 万两，悉数奉入内帑，只求陛下息怒莫再疑心${selfPronoun}！`
          : `陛下呀陛下，连${selfPronoun}这几匣压箱底的嫁妆体己都惦记上了？听您说「${snippet}」，叫人怎么狠得下心推辞——这 ${wanStr} 万两银票与南洋东珠便拿去贴补内帑急用罢，往后可不许薄待了${selfPronoun}！`;
        innerThought = coerced
          ? `（圣意莫测，破财免灾要紧！先把这笔私房银交上去稳住圣心再说。）`
          : `（银子散尽还能再攒，若借这笔体己银叫皇上记着我这份体贴情分，六宫之中谁还争得过我？）`;
        safeOps.push({
          type: 'APPLY_FISCAL_OUTCOME',
          innerTreasuryDelta: amount,
          reason: `${partner.name}奉上私蓄/首饰贴补内帑`,
        });
        if (partner.id) {
          safeOps.push({
            type: 'APPLY_HAREM_TWIST',
            consortId: partner.id,
            favorDelta: coerced ? -5 : 5,
            ...(coerced ? { schemingDelta: 4 } : {}),
            reason: coerced ? `${partner.name}慑于圣威交出私蓄` : `${partner.name}倾心献银贴补内帑`,
          });
        }
        effectsSummary.push(`💰 ${partner.name}献出私蓄：内帑 +${wanStr}万两`, coerced ? '圣眷 -5 · 戒心上升' : '圣眷 +5');
      } else {
        trustDelta = -4;
        fearDelta = 4;
        tensionDelta = 8;
        partnerMood = '眸光警觉';
        stageDirection = `${partner.name}听见「${snippet}」，端茶的手指微微一顿，眉梢挑起一丝不易察觉的防备，旋即掩唇轻叹。`;
        npcSpeech = `陛下说笑了，${selfPronoun}平日深居简出、连月例脂粉都时常紧巴巴的，听陛下提起「${snippet}」，倒叫${selfPronoun}好生惶恐——如今情分尚浅，陛下若真缺银两，不如先与${selfPronoun}多亲近些，再容${selfPronoun}慢慢向娘家打听门路罢？`;
        innerThought = `（皇上平日没怎么来过我宫里，一开口就打我私房钱的主意，若不拿捏几分，岂不白白吃亏？）`;
        effectsSummary.push('暂未松口献银（需先增圣眷或施压）');
      }
    } else {
      const statBonus = Math.round(clamp((Math.max(curTrust, curFear) - 30) / 70, 0, 1) * 40000);
      const rawAmt = 45000 + rng.nextInt(0, 30) * 1000 + statBonus;
      const amount = clamp(Math.round(rawAmt / 5000) * 5000, 45000, 120000);
      const wanStr = (amount / 10000).toFixed(1);
      trustDelta = coerced ? -5 : 5;
      fearDelta = coerced ? 14 : 3;
      tensionDelta = 11;
      partnerMood = coerced ? '冷汗应承' : '慷慨报效';
      stageDirection = `${partner.name}听罢圣上这句「${snippet}」，神色骤然凝重，权衡片刻后拱手深揖，立刻从袖中取出几张京城大票号的现银汇单。`;
      npcSpeech = isStreetVenue
        ? `公子开口提及「${snippet}」，小人岂敢不识抬举！商帮愿当场凑出 ${wanStr} 万两银票报效官家军饷，只求往后南北水陆商路行个方便！`
        : `陛下既明言「${snippet}」，${selfPronoun}敢不倾囊报效朝廷！${selfPronoun}即刻变卖几处庄田并联络同乡清流/商号，三日内筹足 ${wanStr} 万两现银解入太仓，以纾九边燃眉之急！`;
      innerThought = `（天子亲自开口要银子，绝不可装穷敷衍！痛快掏出这笔报效银，反倒能保住身家前程。）`;
      safeOps.push({
        type: 'APPLY_FISCAL_OUTCOME',
        treasuryDelta: amount,
        corruptionDelta: -2,
        reason: `${partner.name}感念/慑于圣威捐输报效`,
      });
      if (partner.kind === 'minister' && partner.id) {
        safeOps.push({
          type: 'SHIFT_COURT_FACTION',
          ministerId: partner.id,
          loyaltyDelta: coerced ? -3 : 5,
        });
      }
      effectsSummary.push(`💰 筹得报效银：国库 +${wanStr}万两`, '贪腐 -2');
    }
  } else if (intent === 'romance_intimate') {
    if (isConsort) {
      trustDelta = 14;
      fearDelta = -6;
      tensionDelta = 8;
      partnerMood = '情动微醺';
      stageDirection = `红烛轻爆出一朵金花，暖香愈发缱绻。${partner.name}闻听圣上低语「${snippet}」，双颊瞬间飞起一层绯红，眼波流转似春水荡漾，柔声轻唤着缓缓靠入天子怀中，青丝垂落龙袍袖侧。`;
      npcSpeech = `陛下……夜深人静了，您偏说「${snippet}」这般撩人的话，叫${selfPronoun}一颗心都乱跳起来。外头风雪再大、前朝事再繁，今夜红帐之内便只有您与${selfPronoun}二人——陛下可莫要再起身去碰那些冷冰冰的奏折了，容${selfPronoun}亲手替您解衣温酒罢……`;
      innerThought = `（红烛摇影，圣上此刻卸下所有冷峻防备，这份偏宠与温存，正是深宫长夜里最难得的真心。）`;
      safeOps.push(
        ...(partner.id
          ? [
              {
                type: 'APPLY_HAREM_TWIST',
                consortId: partner.id,
                favorDelta: 10,
                healthDelta: 2,
                reason: `与${partner.name}深宫温存圣眷倍增`,
              },
            ]
          : []),
        {
          type: 'APPLY_EMPEROR_DELTA',
          stressDelta: -10,
          mood: '温润',
          reason: `与${partner.name}深宫温存大舒圣怀`,
        }
      );
      effectsSummary.push('💗 圣眷 +10 · 😌 劳心 -10');
    } else {
      trustDelta = 4;
      fearDelta = 2;
      tensionDelta = 5;
      partnerMood = '啼笑皆非';
      stageDirection = `${partner.name}听闻「${snippet}」不由一怔，随即垂首拱手失笑，神态拘谨中透着几分不敢接话的窘迫。`;
      npcSpeech = `陛下莫拿${selfPronoun}打趣了！这等风月温存之语还是留给六宫娘娘们听罢，${selfPronoun}一个粗人/老臣可消受不起——不过见陛下今夜兴致如此舒展，${selfPronoun}也替圣躬高兴！`;
      innerThought = `（皇上难得露出年轻人的顽心，看来今夜龙颜大悦，正是进言的好时机。）`;
      safeOps.push({
        type: 'APPLY_EMPEROR_DELTA',
        stressDelta: -6,
        mood: '愉悦',
        reason: '殿中笑谈放松心神',
      });
      effectsSummary.push('劳心 -6');
    }
  } else if (intent === 'royal_reveal') {
    fearDelta = 24;
    tensionDelta = 22;
    trustDelta = isStreetVenue && partner.archetype === 'prodigy_scholar' ? 12 : -4;
    partnerMood = '骇然跪伏';
    stageDirection = `话音未落，满室空气骤然凝结！${partner.name}望见天子寒芒慑人的眼神，手中茶盏哐当落地，双膝一软轰然叩伏在地，额头冷汗涔涔。`;
    npcSpeech = isStreetVenue
      ? `草民有眼不识泰山，竟敢在圣驾面前妄言！罪该万死！陛下息怒，小人这就把私藏的账簿与京中勾连名单双手奉上，只求饶过一家老小性命！`
      : `陛下息雷霆之怒！${selfPronoun}闻听圣谕「${snippet}」，肝胆俱裂！${selfPronoun}不敢再有半字隐瞒，这就将暗中知晓的实情和盘托出，只求陛下开恩明鉴！`;
    innerThought = `（完了！天子今日根本不是来消遣的，早已胸有成竹布下天罗地网，唯有立刻交出底牌方能保命！）`;
    safeOps.push({
      type: 'APPLY_EMPEROR_DELTA',
      dreadDelta: 5,
      prestigeDelta: 3,
      talentKey: 'statecraft',
      talentDelta: 3,
      mood: '威严',
      reason: '亮出天威震慑对手',
    });
    effectsSummary.push('帝威 +5', '圣望 +3', '心术 +3');
    if (isStreetVenue) {
      safeOps.push({
        type: 'APPLY_FISCAL_OUTCOME',
        treasuryDelta: 85000,
        corruptionDelta: -3,
        reason: '微服亮佩当场震出贿银漏税',
      });
      effectsSummary.push('太仓实银 +8.5万两', '贪腐 -3');
    } else if (partner.kind === 'minister' && partner.id) {
      safeOps.push({
        type: 'SHIFT_COURT_FACTION',
        ministerId: partner.id,
        loyaltyDelta: 8,
        ambitionDelta: -8,
      });
      effectsSummary.push(`${partner.name}忠诚 +8`, `${partner.name}野心 -8`);
    }
  } else if (intent === 'probe_secret') {
    fearDelta = 11;
    tensionDelta = 14;
    trustDelta = tone === '笑里藏刀' ? 3 : -2;
    partnerMood = '眸光微闪';
    stageDirection = `烛焰轻轻一跳。${partner.name}听罢圣上那句「${snippet}」，袖中手指不易察觉地收紧，沉默三息方缓缓抬眼，声音压得极低。`;
    npcSpeech = isConsort
      ? `陛下果然洞若观火……${selfPronoun}方才犹自踌躇，既然圣上问起「${snippet}」，实不相瞒：前日有盐商托外家递话，想借江南田赋之机买通部曹，账目疑窦皆指向${snap.rival.name}门下！`
      : isStreetVenue
        ? `公子问得如此直白，倒叫小人暗惊！实话告诉你，通州仓与两淮盐引的漏子全出在「耗羡折银」上，每月平白漏掉十余万两，京里大人物人人有份！`
        : `陛下既问到「${snippet}」，${selfPronoun}便冒死直言！如今太仓明账光鲜，暗里却被${snap.rival.name}一系与江南大户吃掉了三成正赋，若陛下敢动真格，${selfPronoun}愿密呈一张实单！`;
    innerThought = `（陛下话里有话、句句直指要害！与其将来被锦衣卫牵连，不如趁今夜先把别人卖给天子作投名状！）`;
    safeOps.push(
      {
        type: 'APPLY_FISCAL_OUTCOME',
        corruptionDelta: -3,
        ...(nextTurn >= 3 ? { treasuryDelta: 65000 } : {}),
        reason: '私晤套得朝中隐情震慑贪墨',
      },
      {
        type: 'APPLY_EMPEROR_DELTA',
        prestigeDelta: 2,
        talentKey: 'statecraft',
        talentDelta: 2,
        dreadDelta: 2,
        mood: '深沉',
        reason: '言语机锋套出朝野密闻',
      }
    );
    effectsSummary.push(
      '🕵 套出秘闻：贪腐 -3 · 权术 +2',
      ...(nextTurn >= 3 ? ['太仓实银 +6.5万两'] : [])
    );
  } else if (intent === 'diplomacy_foreign') {
    trustDelta = 9;
    fearDelta = 1;
    tensionDelta = 7;
    partnerMood = '目露奇光';
    stageDirection = `${partner.name}闻及海外万国之事眼前一亮，略微前倾身子，目光落在案角舆图之上。`;
    npcSpeech = isConsort
      ? `陛下提及「${snippet}」，${selfPronoun}倒想起江南商船常带回泰西自鸣钟与南洋香料，听闻西洋番银堆积如山——陛下胸怀四海，真乃千古罕见之气象！`
      : `陛下洞悉海外大势，一句「${snippet}」发人深省！今泰西红夷巨炮与吕宋番银正改易天下格局，若我朝善用海贸通商与远洋使团，既可充盈太仓，亦能掣肘关外强敌！`;
    innerThought = `（圣上眼光早已越过宫墙直指四海万国，日后海政与外交必成大计！）`;
    safeOps.push({
      type: 'APPLY_EMPEROR_DELTA',
      prestigeDelta: 2,
      talentKey: 'statecraft',
      talentDelta: 3,
      mood: '明敏',
      reason: '纵论四海邦交开阔圣略',
    });
    effectsSummary.push('圣望 +2', '心术 +3');
  } else if (intent === 'military_talk') {
    trustDelta = 12;
    fearDelta = 4;
    tensionDelta = 10;
    partnerMood = '慨然请缨';
    stageDirection = `${partner.name}闻言双眉一扬，步至灯下以茶代墨在案几上勾画辽东山川，声若洪钟，满室豪气顿生！`;
    npcSpeech = `陛下谈及「${snippet}」，正中边防七寸！今${snap.worstGarrison.name}将士最盼天子明察前线疾苦——若能以红夷火器固城、清查吃空饷并厚赏敢死哨探，敌骑岂敢轻叩山海关！`;
    innerThought = `（天子非深宫柔弱之主，竟如此洞悉兵机！有此雄主在朝，九边大有可为！）`;
    safeOps.push(
      {
        type: 'APPLY_EMPEROR_DELTA',
        talentKey: 'martial',
        talentDelta: 3,
        prestigeDelta: 2,
        dreadDelta: 2,
        mood: '豪迈',
        reason: '夜论边防大增武略',
      },
      { type: 'BOOST_GARRISON_MORALE', bonus: 6 }
    );
    effectsSummary.push('⚔ 振奋军心 +6 · 武略 +3', '圣望 +2');
  } else if (intent === 'statecraft_reform') {
    trustDelta = 10;
    fearDelta = 2;
    tensionDelta = 6;
    partnerMood = '击节叹服';
    stageDirection = `${partner.name}提笔疾书几行批注，灯花爆出一点暖金火星，神情既敬且佩。`;
    npcSpeech = `陛下所言「${snippet}」直指治国根本！民惟邦本，如今四境民心约 ${snap.morale}，与其苛征驱民为盗，不若借考成严核隐田、疏通漕脉并招抚流民，此诚中兴第一正道！`;
    innerThought = `（圣上已摸透理财与安民的轻重缓急，明日早朝若顺势推行，保守派怕是拦不住了。）`;
    safeOps.push(
      {
        type: 'APPLY_EMPEROR_DELTA',
        talentKey: 'learning',
        talentDelta: 3,
        prestigeDelta: 3,
        mood: '明敏',
        reason: '深论民生变法',
      },
      {
        type: 'APPLY_STRATA_SHOCK',
        groupId: 'yeoman',
        satisfactionDelta: 6,
        vagrantToYeoman: 60,
      }
    );
    effectsSummary.push('圣学 +3', '自耕农民心 +6', '流民归农 +60户');
  } else if (intent === 'stern_pressure') {
    trustDelta = -6;
    fearDelta = 16;
    tensionDelta = 16;
    partnerMood = '噤若寒蝉';
    stageDirection = `殿中骤然鸦雀无声，只有漏刻滴水清晰可闻。${partner.name}伏地不起，背脊微湿，半晌才战栗作答。`;
    npcSpeech = isConsort
      ? `${selfPronoun}惶恐万分！听陛下震怒喝问「${snippet}」，${selfPronoun}魂飞魄散，绝不敢再有半分妄言！求陛下息怒，${selfPronoun}定严束宫人、警醒外家，唯圣意是从！`
      : `${selfPronoun}惶恐万分！圣上斥责「${snippet}」字字如雷霆惊心。${selfPronoun}回去后立刻自查门下、严饬属吏补齐缺额，绝不敢再有半分敷衍塞责！`;
    innerThought = `（天子喜怒难测、威势日重，日后行事唯有百倍小心，万不可撞在御前刀口上！）`;
    safeOps.push({
      type: 'APPLY_EMPEROR_DELTA',
      dreadDelta: 5,
      stressDelta: 3,
      mood: '威严',
      reason: '雷霆立威震慑近臣',
    });
    effectsSummary.push('帝威 +5', '劳心 +3');
    if (partner.kind === 'minister' && partner.id) {
      safeOps.push({
        type: 'SHIFT_COURT_FACTION',
        ministerId: partner.id,
        loyaltyDelta: 5,
        ambitionDelta: -9,
      });
      effectsSummary.push(`${partner.name}野心 -9`);
    }
  } else if (intent === 'jokes_banter') {
    trustDelta = 11;
    fearDelta = -10;
    tensionDelta = -10;
    partnerMood = '展颜轻笑';
    stageDirection = `一室紧绷骤然化作满堂春风。${partner.name}忍不住${isConsort ? '掩袖' : '抚须'}失笑，亲手添了一炉沉水香，松弛地陪天子谈笑风生。`;
    npcSpeech = isConsort
      ? `噗嗤——陛下可真会逗人开心！方才一句「${snippet}」把${selfPronoun}都说愣了。平日里见您批折总是拧着眉头，难得今夜这般风趣洒脱，且再陪${selfPronoun}多喝半盏梅花酿、说说宫外趣事罢！`
      : `陛下今日好雅兴，一句「${snippet}」倒把满殿肃杀之气都吹散了！古人云「一张一弛，文武之道」，陛下难得偷得浮生半日闲，且尽此杯，把那些烦心俗务暂抛九霄云外罢！`;
    innerThought = `（原以为天子终日冷面苦撑，不想亦有如此洒脱风雅的一面，伴君竟也生出几分真情实意。）`;
    safeOps.push({
      type: 'APPLY_EMPEROR_DELTA',
      stressDelta: -12,
      healthDelta: 3,
      talentKey: venueId === 'alchemy_stargaze' ? 'mysticism' : 'learning',
      talentDelta: 3,
      mood: '怡然',
      reason: '燕居风雅大舒圣怀',
    });
    effectsSummary.push('劳心 -12', '龙体 +3', venueId === 'alchemy_stargaze' ? '玄修 +3' : '圣学 +3');
    if (isConsort && partner.id) {
      safeOps.push({
        type: 'APPLY_HAREM_TWIST',
        consortId: partner.id,
        favorDelta: 8,
        healthDelta: 4,
        reason: '宫中笑谈恩情益笃',
      });
      effectsSummary.push(`${partner.name}恩宠 +8`);
    }
  } else {
    // bestow_warmth / natural responsive conversation (NO canned silver-saving cliché!)
    trustDelta = 14;
    fearDelta = -7;
    tensionDelta = -5;
    partnerMood = isConsort ? '含情动容' : '感泣拱手';
    stageDirection = `暖灯映照下，${partner.name}原本微敛的神色渐渐柔和下来，静静听完圣上这番「${snippet}」，眸底漾起一层真挚暖意。`;
    const consortWarmLines = [
      `听陛下亲口说出「${snippet}」，${selfPronoun}心里头竟比喝了热参汤还要暖上三分。深宫高墙寂寥，平日里谁不揣着七八分小心过日子？唯有在陛下面前，${selfPronoun}才敢吐露这几句肺腑真心话。`,
      `陛下这句「${snippet}」，${selfPronoun}可记在心坎里了。外头都说帝王心如深海难测，今日近身听您娓娓道来，反倒觉得陛下肩上担着万里江山，也不过盼着有个知冷知热的人能静静说几句贴心话罢了。`,
    ];
    npcSpeech = isConsort
      ? consortWarmLines[nextTurn % consortWarmLines.length]
      : isStreetVenue
        ? `这位公子仁厚坦诚，一番「${snippet}」听得小人佩服万分！小人这就把亲手整理的民间米价实录与漕运积弊细细说与公子，盼能上达天听，救一方黎庶！`
        : `陛下推心置腹言及「${snippet}」，${selfPronoun}${partner.name}纵肝脑涂地亦不足报万一！方才尚有几分顾忌未敢尽言，今夜${selfPronoun}便直言相告：只要稳住${snap.worstGarrison.name}军心、清核部院耗蠹，大局必有转机！`;
    innerThought = isConsort
      ? `（陛下愿同我说这些掏心窝的话，可见待我非同寻常，今夜须更加贴心伺候。）`
      : `（明君如此待我，何愁不能大展抱负？从今往后，我这条性命与前程便彻底系于圣上一身了！）`;
    safeOps.push({
      type: 'APPLY_EMPEROR_DELTA',
      stressDelta: -8,
      prestigeDelta: 3,
      mood: '欣慰',
      reason: '推心置腹收服人心',
    });
    effectsSummary.push('劳心 -8', '圣望 +3');
    if (isConsort && partner.id) {
      safeOps.push({
        type: 'APPLY_HAREM_TWIST',
        consortId: partner.id,
        favorDelta: 9,
        healthDelta: 3,
        reason: '深宫温语深得圣眷',
      });
      effectsSummary.push(`${partner.name}恩宠 +9`);
    } else if (partner.kind === 'minister' && partner.id) {
      safeOps.push({
        type: 'SHIFT_COURT_FACTION',
        ministerId: partner.id,
        loyaltyDelta: 10,
        prestigeDelta: 3,
      });
      effectsSummary.push(`${partner.name}忠诚 +10`);
    } else {
      safeOps.push({ type: 'APPLY_STRATA_SHOCK', groupId: 'yeoman', satisfactionDelta: 5 });
      effectsSummary.push('自耕农民心 +5');
    }
  }

  return {
    trustDelta,
    fearDelta,
    tensionDelta,
    partnerMood,
    stageDirection,
    npcSpeech,
    innerThought,
    safeOps,
    effectsSummary,
  };
}

function advanceOfflineTheaterTurn(activeScene, { playerText, tone, perceivedView }) {
  const nextTurn = (activeScene.turnCount || 1) + 1;
  const maxTurns = activeScene.maxTurns || 4;
  const venueId = activeScene.venueId;
  const partner = activeScene.partner;
  const isConsort = partner?.kind === 'consort' || venueId === 'harem_night';
  const seed = perceivedView?.meta?.seed ?? 20261225;
  const rng = new SeededRng(seed).fork(
    `theater:${activeScene.id}:act${nextTurn}:${tone}:${String(playerText).slice(0, 24)}`
  );
  const snap = getWorldCrisisSnapshot(perceivedView);
  const intent = classifyPlayerSpeechIntent(playerText, tone);
  const snippet = String(playerText || '').replace(/[「」"']/g, '').trim().slice(0, 26);

  const built = buildOfflineTheaterReply({
    activeScene,
    playerText,
    tone,
    intent,
    snippet,
    snap,
    rng,
    nextTurn,
  });
  const {
    trustDelta,
    fearDelta,
    tensionDelta,
    partnerMood,
    stageDirection,
    npcSpeech,
    innerThought,
    safeOps,
    effectsSummary,
  } = built;
  let followUpMemorial = null;

  const nextTrust = clamp100((activeScene.trust ?? 50) + trustDelta);
  const nextFear = clamp100((activeScene.fear ?? 30) + fearDelta);
  const nextTension = clamp100((activeScene.tension ?? 40) + tensionDelta);

  // Determine climax & conclusion (Act >= maxTurns OR royal_reveal at Act >= 3)
  const concluded = nextTurn >= maxTurns || (intent === 'royal_reveal' && nextTurn >= 3);
  let conclusionSummary = null;
  let nextChoices = [];

  if (concluded) {
    // Reward climactic payoff & possible next-morning follow-up chain memorial!
    const highDrama = nextTrust >= 68 || nextFear >= 68 || nextTension >= 64;
    if (highDrama) {
      const rawMem = buildTheaterFollowUpMemorial(venueId, partner, snap);
      followUpMemorial = validateAndSanitizeMemorial(rawMem, perceivedView, 'theater_chain');
      if (followUpMemorial) {
        effectsSummary.push(`次日早朝新呈密折${followUpMemorial.title}`);
      }
    }

    if (venueId === 'harem_night' && nextTrust >= 76 && rng.chance(0.35)) {
      safeOps.push({
        type: 'APPLY_HAREM_TWIST',
        consortId: partner.id,
        favorDelta: 8,
        birthHeir: true,
        reason: '雪夜恩浓六宫添喜',
      });
      effectsSummary.push('六宫喜传皇嗣吉兆');
    }

    if (nextTrust >= 70) {
      conclusionSummary = `【起居注】${activeScene.venueTitle}与${partner.name}深谈甚欢，${isConsort ? '君妃' : '君臣'}肺腑相照，圣怀大畅而归。`;
    } else if (nextFear >= 68) {
      conclusionSummary = `【起居注】${activeScene.venueTitle}天子雷霆立威，${partner.name}战栗俯首吐露实情，暗流尽入圣目。`;
    } else {
      conclusionSummary = `【起居注】${activeScene.venueTitle}夜色渐深，陛下尽兴罢席起驾回宫，所闻所见俱录密档。`;
    }
  } else {
    // Generate fresh, escalating choices for next act!
    const isAct3 = nextTurn === maxTurns - 1;
    if (isAct3) {
      nextChoices = [
        {
          id: `act${nextTurn}_climax_trust`,
          stanceTag: '定调',
          tone: '温言抚慰',
          label: `趁势敲定秘约：「今夜之言天知地知，明日早朝便依此策推行，卿可敢担纲？」`,
          previewHint: '收官定计，高概率催生早朝密折',
        },
        {
          id: `act${nextTurn}_climax_dread`,
          stanceTag: venueId === 'incognito_beijing' ? '亮出龙佩' : '摊牌',
          tone: '拍案震怒',
          label:
            venueId === 'incognito_beijing'
              ? `亮出盘龙御佩雷霆收网：「传楼下暗桩拿人封账，一个也不许走脱！」`
              : `骤然摊牌施压：「朕已知底细！交出全部实据，明日朝堂朕保卿无虞！」`,
          previewHint: '震撼收尾，夺银立威',
        },
        {
          id: `act${nextTurn}_climax_scheme`,
          stanceTag: '权术',
          tone: '笑里藏刀',
          label: `举杯微笑：「今日话已透彻，留三分余地，且看明日朝堂谁先坐不住！」`,
          previewHint: '暗布后手，精进帝王心术',
        },
        {
          id: `act${nextTurn}_climax_grace`,
          stanceTag: '尽兴',
          tone: '随性戏谑',
          label: `挥袖止谈大笑：「夜深露重，赏赐御酒锦缎，今日尽兴而散！」`,
          previewHint: '安然收官，大减劳心养龙体',
        },
      ];
    } else {
      nextChoices = [
        {
          id: `act${nextTurn}_dig`,
          stanceTag: '深挖',
          tone: '笑里藏刀',
          label: `顺着话头紧追一句：「方才提及的暗账与幕后人，究竟牵扯朝中哪一派？」`,
          previewHint: '步步紧逼，套取深层秘密',
        },
        {
          id: `act${nextTurn}_warm`,
          stanceTag: '恩赏',
          tone: '温言抚慰',
          label: `亲手赐茶安抚：「不必拘谨，若有难言之隐，朕在此替卿作主」`,
          previewHint: '大幅拉近信任，换取真忠诚',
        },
        {
          id: `act${nextTurn}_pivot_state`,
          stanceTag: '国策',
          tone: '拍案震怒',
          label: `切入要害：「少说虚话！就辽东军饷与太仓亏空，卿今夜给朕一句准话！」`,
          previewHint: '直指军国实务，提振威望',
        },
        {
          id: `act${nextTurn}_ease`,
          stanceTag: '戏谑',
          tone: '随性戏谑',
          label: `举杯轻笑打趣：「瞧把你紧张的，且饮完这盏酒，放宽心再聊」`,
          previewHint: '缓和张力，降低戒心与劳心',
        },
      ];
    }
  }

  return {
    npcSpeech,
    stageDirection,
    partnerMood,
    innerThought,
    trustDelta,
    fearDelta,
    tensionDelta,
    choices: nextChoices,
    worldEffectsSummary: effectsSummary,
    safeOps: sanitizeAiOps(safeOps, perceivedView),
    concluded,
    conclusionSummary,
    followUpMemorial,
    source: 'offline_director',
  };
}

/**
 * Opens a brand-new Multi-Turn AI Theater Scene for Screen 12 (`START_AFTER_COURT_SCENE`)
 */
export async function openAfterCourtScene({
  venueId,
  partnerId = null,
  partnerKind = null,
  customTopic = '',
  narrativeStyle = null,
  proseLength = null,
  writerPreset = null,
  customAuthorNote = null,
  hostStoryPrefix = '',
  aiConfig = null,
  useConversation = false,
  perceivedView,
  gameId = 'local',
  agent = null,
  acceptAgent = null,
} = {}) {
  const cleanTopic = String(customTopic || '').trim().slice(0, 80);
  const cfg = aiConfig || perceivedView?.emperorView?.aiConfig || {};
  const effStyle = narrativeStyle || cfg.narrativeStyle || (venueId === 'harem_night' ? 'palace_romance' : 'chronicle');
  const effLength = proseLength || cfg.proseLength || 'standard';
  const effPreset = writerPreset ?? cfg.writerPreset ?? '';
  const effNote = customAuthorNote ?? cfg.customAuthorNote ?? '';
  const spec = THEATER_VENUE_SPECS[venueId] || THEATER_VENUE_SPECS.imperial_garden;
  const seed = perceivedView?.meta?.seed ?? 20261225;
  const turn = perceivedView?.meta?.turn ?? 1;
  const doneCount = (perceivedView?.emperorView?.activitiesDoneThisMonth || []).length;
  const rng = new SeededRng(seed).fork(`open_theater:t${turn}:${spec.id}:${doneCount}:${partnerId || 'auto'}`);

  const partner = resolveTheaterPartner({
    venueId: spec.id,
    partnerId,
    partnerKind,
    perceivedView,
    rng,
  });
  const ctx = buildAiWorldContext(perceivedView);
  const snap = getWorldCrisisSnapshot(perceivedView);
  const lifestyleHint = buildLifestyleDramaHint(ctx.emperor);

  // Merge any venue metadata provided by emperor-life-domain's `emperorView.venues`
  const domainVenue = Array.isArray(perceivedView?.emperorView?.venues)
    ? perceivedView.emperorView.venues.find(v => v.id === spec.id)
    : null;
  const venueMeta = {
    ...spec,
    title: domainVenue?.title || spec.title,
    subtitle: domainVenue?.subtitle || spec.subtitle,
    backdropKey: domainVenue?.backdropKey || spec.backdropKey,
  };

  // Apply live NPC long-term memory recall inside opening scene!
  const npcMemories = perceivedView?.emperorView?.npcMemories || perceivedView?.emperor?.npcMemories || {};
  const partnerKey = partner.id || partner.name;
  const existingMem = partnerKey ? npcMemories[partnerKey] || null : null;
  const rememberedQuotes = Array.isArray(existingMem?.rememberedQuotes)
    ? existingMem.rememberedQuotes
    : [];
  // Prefer the most memorable / longest promise quote from the player (not just the last short line)
  const recalledMemoryQuote =
    rememberedQuotes.length > 0
      ? rememberedQuotes.reduce((best, q) => (String(q).length >= String(best).length ? q : best), rememberedQuotes[0])
      : null;
  const memImpression = existingMem?.impression || null;
  const memTrust = typeof existingMem?.trust === 'number' ? existingMem.trust : null;
  const memFear = typeof existingMem?.fear === 'number' ? existingMem.fear : null;
  const memBond = typeof existingMem?.bond === 'number' ? existingMem.bond : 0;

  // Try online LLM first; seamlessly fall back to rich offline director
  let opening = await directAiTheaterTurn(
    {
      gameId,
      mode: 'open',
      venue: venueMeta,
      partner,
      perceivedView,
      turnCount: 1,
      maxTurns: spec.maxTurns,
      trust: memTrust ?? 54,
      fear: memFear ?? 30,
      tension: 42,
      history: [],
      npcMemory: existingMem,
      recalledMemoryQuote,
      customTopic: cleanTopic,
      lifestyleHint,
      narrativeStyle: effStyle,
      proseLength: effLength,
      writerPreset: effPreset,
      customAuthorNote: effNote,
      hostStoryPrefix,
      aiConfig: cfg,
      useConversation,
    },
    agent,
    acceptAgent
  );

  let trust = memTrust ?? 54;
  let fear = memFear ?? 30;
  let tension = 42;
  let title = `${venueMeta.title} · ${partner.name}`;
  let safeOps = [];
  let worldEffectsSummary = [];
  let aiFallbackReason = null;

  if (opening) {
    title = opening.title || title;
    trust = clamp100((memTrust ?? 54) + (opening.trustDelta || 0));
    fear = clamp100((memFear ?? 30) + (opening.fearDelta || 0));
    tension = clamp100(42 + (opening.tensionDelta || 0));
    safeOps = opening.safeOps || [];
    worldEffectsSummary = opening.worldEffectsSummary || [];
  } else {
    aiFallbackReason = resolveAiFallbackReason(agent);
    const offline = buildOpeningOfflineDrama(spec.id, partner, snap, perceivedView);
    title = offline.title;
    trust = memTrust !== null ? Math.round(memTrust * 0.65 + offline.trust * 0.35) : offline.trust;
    fear = memFear !== null ? Math.round(memFear * 0.65 + offline.fear * 0.35) : offline.fear;
    tension = offline.tension;
    let openingSpeech = offline.npcSpeech;
    if (cleanTopic) {
      openingSpeech = `（天子此番特为「${cleanTopic}」召晤。）${openingSpeech}`;
    }
    if (recalledMemoryQuote) {
      openingSpeech = `「陛下……${partner.kind === 'consort' ? '妾身' : '臣'}至今还记得前回陛下亲口说过『${recalledMemoryQuote.slice(0, 26)}』，故而今日绝不敢相欺。」${openingSpeech}`;
    } else if (lifestyleHint && (spec.id === 'harem_night' || spec.id === 'private_banquet')) {
      openingSpeech = `${
        ctx.emperor.absentCourtStreak >= 2
          ? `（外朝已议论圣上连日未朝 ${ctx.emperor.absentCourtStreak} 日，司礼监代拟票批。）`
          : `（近日圣驾眷恋深宫 ${ctx.emperor.haremDaysStreak} 日，六宫喜气盈门。）`
      }${openingSpeech}`;
    }
    opening = {
      npcSpeech: openingSpeech,
      stageDirection: offline.stageDirection,
      partnerMood: memFear !== null && memFear >= 68 ? '余悸未消' : offline.partnerMood,
      innerThought: recalledMemoryQuote
        ? `（天子连前回那句『${recalledMemoryQuote.slice(0, 18)}』都记在心上，此番对答更须斟酌分寸！）${offline.innerThought}`
        : offline.innerThought,
      choices: offline.choices,
      source: 'offline_director',
    };
  }

  const statecraft = perceivedView?.emperorView?.talents?.statecraft ?? 52;
  const autoInsight = statecraft >= 80;
  const aiBadges = [];
  if (recalledMemoryQuote) aiBadges.push('活人记忆回响');
  if ((perceivedView?.emperorView?.foreshadowThreads || []).some(t => !t.resolved)) {
    aiBadges.push('暗线伏笔联动');
  }

  const counselHints = buildAiImperialCounsel(perceivedView);
  const initialVersion = {
    id: `v_1_0`,
    npcSpeech: opening.npcSpeech,
    stageDirection: opening.stageDirection,
    partnerMood: opening.partnerMood,
    innerThought: opening.innerThought,
    choices: opening.choices,
    source: opening.source || 'offline_director',
    label: '初稿',
  };
  const scene = {
    id: `scene_t${turn}_${spec.id}_${doneCount + 1}`,
    venueId: spec.id,
    venueTitle: venueMeta.title,
    title,
    backdropKey: venueMeta.backdropKey,
    atmosphereKind: spec.atmosphereKind,
    turnCount: 1,
    maxTurns: spec.maxTurns,
    partner: {
      ...partner,
      spriteKey: partner.spriteKey || resolveSpriteForPartner(partner),
    },
    spriteKey: partner.spriteKey || resolveSpriteForPartner(partner),
    narrativeStyle: effStyle,
    proseLength: effLength,
    partnerMood: opening.partnerMood,
    trust,
    fear,
    tension,
    bond: memBond,
    insightUnlocked: autoInsight,
    innerThought: opening.innerThought,
    stageDirection: opening.stageDirection,
    npcSpeech: opening.npcSpeech,
    text: opening.npcSpeech,
    choices: opening.choices,
    versions: [initialVersion],
    activeVersionIndex: 0,
    lastPlayerInput: '',
    lastPlayerTone: '温言抚慰',
    worldEffectsSummary,
    cumulativeEffects: [...worldEffectsSummary],
    recalledMemoryQuote,
    memoryImpression: memImpression,
    memoryUpdatedNote: recalledMemoryQuote
      ? `已唤起「${partner.name}」对圣上过往言行之记忆`
      : null,
    plantedForeshadow: null,
    aiBadges,
    aiAdvisorHints: counselHints,
    history: [
      {
        turn: 1,
        playerAction: null,
        speaker: partner.name,
        stageDirection: opening.stageDirection,
        text: opening.npcSpeech,
        npcSpeech: opening.npcSpeech,
        partnerMood: opening.partnerMood,
        effects: worldEffectsSummary,
      },
    ],
    concluded: false,
    conclusionSummary: null,
    followUpMemorialTitle: null,
    aiFallbackReason,
    source: opening.source || 'offline_director',
  };

  return {
    scene,
    venueSpec: venueMeta,
    activityOp: {
      type: 'PERFORM_EMPEROR_ACTIVITY',
      venueId: spec.id,
      venueTitle: venueMeta.title,
      ...spec.activityDelta,
      summary: `退朝赴「${venueMeta.title}」，与${partner.title}·${partner.name}对晤`,
    },
    openingSafeOps: safeOps,
    aiFallbackReason,
    source: scene.source,
  };
}

/**
 * Mounts a Harem Chamber Intimate Scene (`HAREM_CHAMBER_INTIMATE`) directly into the In-Card
 * Full-Screen Tavern-Grade Longform Theater (`Screen 12`) so players can keep flirting, continuing,
 * swiping, or editing seamlessly without ever switching back to Tavern chat!
 */
export function buildHaremTheaterSceneFromChamber({
  consort,
  action = 'bedchamber',
  chamberScene,
  perceivedView,
  playerNote = '',
  effectsSummary = '',
  aiConfig = null,
} = {}) {
  const cfg = aiConfig || perceivedView?.emperorView?.aiConfig || {};
  const turn = perceivedView?.meta?.turn ?? 1;
  const consortId = consort?.id || 'c_empress_zhou';
  const consortName = consort?.name || '六宫佳人';
  const consortTitle = consort?.title || consort?.rankTitle || '宫妃';
  const partner = {
    id: consortId,
    name: consortName,
    title: consortTitle,
    kind: 'consort',
    rankId: consort?.rankId || '',
    factionName: '后宫玉牒',
    bio: consort?.bio || '蕙质兰心，深宫长伴',
    portraitKey: pickPortraitForConsort(consort),
    spriteKey: resolveSpriteForPartner({ ...consort, kind: 'consort' }),
  };

  const prose = String(chamberScene?.narrative || '').trim();
  const whisper = String(chamberScene?.whisperLine || '').trim();
  const fullSpeech = whisper && !prose.includes(whisper) ? `${prose}\n\n${consortName}轻声道：「${whisper}」` : prose;
  const stageDir =
    chamberScene?.stageDirection ||
    `红烛映帐，${consortName}${chamberScene?.partnerMood || '含情垂眸'}，暖香漫过鲛绡罗帷。`;
  const choices =
    Array.isArray(chamberScene?.choices) && chamberScene.choices.length > 0
      ? chamberScene.choices
      : [
          {
            id: `harem_ch_${turn}_1`,
            stanceTag: '温存',
            tone: '温言抚慰',
            label: `揽${consortName}入怀轻声安抚，续写今夜红帐温情`,
            previewHint: '情愫升温 · 续写缠绵',
          },
          {
            id: `harem_ch_${turn}_2`,
            stanceTag: '戏谑',
            tone: '随性戏谑',
            label: `含笑轻挑她的下颌打趣，逗她吐露心底醋意`,
            previewHint: '氛围旖旎 · 撩拨心弦',
          },
          {
            id: `harem_ch_${turn}_3`,
            stanceTag: '密语',
            tone: '笑里藏刀',
            label: `趁枕边耳语顺势打探外家与前朝秘辛`,
            previewHint: '前朝暗线 · 枕边探密',
          },
        ];

  const effectsArr = effectsSummary ? [String(effectsSummary).slice(0, 64)] : ['红帐春暖 · 圣眷升温'];
  const trust = clamp100(Number(consort?.favor ?? 70));
  const fear = clamp100(Number(consort?.jealousy ?? 24));
  const tension = clamp100(Math.max(45, Number(consort?.intimacy ?? 60)));

  const initialVersion = {
    id: `v_1_0`,
    npcSpeech: fullSpeech,
    stageDirection: stageDir,
    partnerMood: chamberScene?.partnerMood || '含情脉脉',
    innerThought: chamberScene?.innerThought || whisper || '红烛长夜，妾身唯愿圣心常留此间。',
    choices,
    source: chamberScene?.source || 'offline_romance',
    label: '初稿',
  };

  return {
    id: `scene_harem_t${turn}_${consortId}_${action}`,
    venueId: 'harem_night',
    venueTitle: '坤宁红帐 · 椒房长剧',
    chamberAction: action,
    title: chamberScene?.headline || `红帐夜话 · ${consortName}`,
    backdropKey: 'bg_08_kunning_snow.jpg',
    atmosphereKind: 'snow',
    turnCount: 1,
    maxTurns: 8,
    partner,
    spriteKey: partner.spriteKey,
    narrativeStyle: cfg.narrativeStyle || 'palace_romance',
    proseLength: cfg.proseLength || 'standard',
    partnerMood: initialVersion.partnerMood,
    trust,
    fear,
    tension,
    bond: clamp100(Number(consort?.intimacy ?? 58)),
    insightUnlocked: Boolean(Number(consort?.intimacy ?? 50) >= 50),
    innerThought: initialVersion.innerThought,
    stageDirection: stageDir,
    npcSpeech: fullSpeech,
    text: fullSpeech,
    choices,
    versions: [initialVersion],
    activeVersionIndex: 0,
    lastPlayerInput: String(playerNote || '').trim(),
    lastPlayerTone: '温言抚慰',
    worldEffectsSummary: effectsArr,
    cumulativeEffects: [...effectsArr],
    recalledMemoryQuote: chamberScene?.memoryQuote || null,
    memoryImpression: '红烛恩浓，情愫渐深',
    memoryUpdatedNote: `已与「${consortName}」接续专属角色子代理记忆`,
    plantedForeshadow: chamberScene?.foreshadow || null,
    aiBadges: ['后宫红帐长文', chamberScene?.source === 'llm' ? '专属角色子代理' : '本地演义'],
    aiAdvisorHints: buildAiImperialCounsel(perceivedView),
    history: [
      {
        turn: 1,
        playerAction: playerNote ? { text: String(playerNote).slice(0, 120), tone: '温言抚慰', stanceTag: '红帐宣召' } : null,
        speaker: consortName,
        stageDirection: stageDir,
        text: fullSpeech,
        npcSpeech: fullSpeech,
        partnerMood: initialVersion.partnerMood,
        effects: effectsArr,
      },
    ],
    concluded: false,
    conclusionSummary: null,
    followUpMemorialTitle: null,
    aiFallbackReason: chamberScene?.aiFallbackReason || null,
    source: chamberScene?.source || 'offline_romance',
  };
}

/**
 * Advances an active Multi-Turn AI Theater Scene (`SCENE_INTERACT`)
 * Supports:
 * - `revealInsight: true` (peeks NPC's hidden inner thought using Emperor's statecraft!)
 * - `action: 'switch_version'` (instant 0ms swipe between generated prose versions)
 * - `action: 'edit_text'` (instant 0ms in-card direct prose editing)
 * - `action: 'continue'` (seamless Tavern-style continuation `续写` on the same character subagent!)
 * - `action: 'regenerate'` (Tavern-style swipe regeneration `重写` appending a new version!)
 * - `choiceId` / `speech` + `tone` (normal multi-turn interaction!)
 */
export async function advanceAfterCourtScene({
  activeScene,
  action = 'reply',
  versionIndex = null,
  editedText = '',
  choiceId = null,
  speech = '',
  tone = null,
  revealInsight = false,
  narrativeStyle = null,
  proseLength = null,
  writerPreset = null,
  customAuthorNote = null,
  hostStoryPrefix = '',
  aiConfig = null,
  useConversation = false,
  perceivedView,
  gameId = 'local',
  agent = null,
  acceptAgent = null,
} = {}) {
  if (!activeScene || typeof activeScene !== 'object') {
    throw new Error('当前并无进行中的退朝对手戏剧场');
  }

  const cfg = aiConfig || perceivedView?.emperorView?.aiConfig || {};
  const effStyle = narrativeStyle || cfg.narrativeStyle || activeScene.narrativeStyle || 'chronicle';
  const effLength = proseLength || cfg.proseLength || activeScene.proseLength || 'standard';
  const effPreset = writerPreset ?? cfg.writerPreset ?? '';
  const effNote = customAuthorNote ?? cfg.customAuthorNote ?? '';

  // Ensure existing scenes always have a normalized `versions` list
  const ensureVersions = sc => {
    if (Array.isArray(sc.versions) && sc.versions.length > 0) return sc.versions;
    return [
      {
        id: `v_${sc.turnCount || 1}_0`,
        npcSpeech: sc.npcSpeech || sc.text || '',
        stageDirection: sc.stageDirection || '',
        partnerMood: sc.partnerMood || '沉吟凝神',
        innerThought: sc.innerThought || '',
        choices: Array.isArray(sc.choices) ? sc.choices : [],
        source: sc.source || 'offline_director',
        label: '初稿',
      },
    ];
  };

  // Mode 0a: Instant Swipe Version Switch (`‹ 1/2 ›`, 0ms, zero LLM cost)
  if (action === 'switch_version') {
    const nextScene = structuredClone(activeScene);
    const versions = ensureVersions(nextScene);
    const targetIdx = Math.max(0, Math.min(versions.length - 1, Math.round(Number(versionIndex) || 0)));
    const picked = versions[targetIdx];
    nextScene.versions = versions;
    nextScene.activeVersionIndex = targetIdx;
    nextScene.npcSpeech = picked.npcSpeech;
    nextScene.text = picked.npcSpeech;
    nextScene.stageDirection = picked.stageDirection || nextScene.stageDirection;
    nextScene.partnerMood = picked.partnerMood || nextScene.partnerMood;
    nextScene.innerThought = picked.innerThought || nextScene.innerThought;
    if (Array.isArray(picked.choices) && picked.choices.length > 0) {
      nextScene.choices = picked.choices;
    }
    if (Array.isArray(nextScene.history) && nextScene.history.length > 0) {
      const last = nextScene.history[nextScene.history.length - 1];
      last.npcSpeech = picked.npcSpeech;
      last.text = picked.npcSpeech;
      last.stageDirection = nextScene.stageDirection;
      last.partnerMood = nextScene.partnerMood;
    }
    return { scene: nextScene, safeOps: [], followUpMemorial: null, source: 'version_switch' };
  }

  // Mode 0b: Instant In-Card Direct Text Edit (`润色改文`, 0ms, zero LLM cost)
  if (action === 'edit_text') {
    const cleanEdited = String(editedText || '').trim().slice(0, 11000);
    if (!cleanEdited) throw new Error('改写正文不可为空');
    const nextScene = structuredClone(activeScene);
    const versions = ensureVersions(nextScene);
    const curIdx = Math.max(0, Math.min(versions.length - 1, Number(nextScene.activeVersionIndex) || 0));
    versions[curIdx] = {
      ...versions[curIdx],
      npcSpeech: cleanEdited,
      label: versions[curIdx].label?.includes('已润色') ? versions[curIdx].label : `${versions[curIdx].label || '稿'}·已润色`,
    };
    nextScene.versions = versions;
    nextScene.activeVersionIndex = curIdx;
    nextScene.npcSpeech = cleanEdited;
    nextScene.text = cleanEdited;
    if (Array.isArray(nextScene.history) && nextScene.history.length > 0) {
      const last = nextScene.history[nextScene.history.length - 1];
      last.npcSpeech = cleanEdited;
      last.text = cleanEdited;
    }
    return { scene: nextScene, safeOps: [], followUpMemorial: null, source: 'manual_edit' };
  }

  // Mode 0c: Seamless Tavern Continuation (`续写`) on the same persistent character subagent!
  if (action === 'continue') {
    const nextScene = structuredClone(activeScene);
    const venueSpec = THEATER_VENUE_SPECS[activeScene.venueId] || THEATER_VENUE_SPECS.imperial_garden;
    const existingProse = String(activeScene.npcSpeech || activeScene.text || '').trim();
    const llmCont = await directAiTheaterTurn(
      {
        gameId,
        mode: 'continue',
        venue: { id: activeScene.venueId, title: activeScene.venueTitle, subtitle: venueSpec.subtitle },
        partner: activeScene.partner,
        perceivedView,
        turnCount: activeScene.turnCount || 1,
        maxTurns: activeScene.maxTurns || 6,
        trust: activeScene.trust ?? 50,
        fear: activeScene.fear ?? 30,
        tension: activeScene.tension ?? 40,
        history: activeScene.history || [],
        existingProse,
        playerTone: activeScene.lastPlayerTone || '温言抚慰',
        narrativeStyle: effStyle,
        proseLength: effLength,
        writerPreset: effPreset,
        customAuthorNote: effNote,
        hostStoryPrefix,
        aiConfig: cfg,
        useConversation,
      },
      agent,
      acceptAgent
    );

    const isConsort = activeScene.partner?.kind === 'consort' || activeScene.venueId === 'harem_night';
    const partnerName = activeScene.partner?.name || '对方';
    const offlineCont = isConsort
      ? `红烛悄然滴下一串烛泪，暖香在罗帐间愈发缱绻。${partnerName}微微抬眸望向天子，指尖轻轻摩挲着帝王温热的掌心，低声呢喃道：「外头雪深风紧，陛下今夜便多留片刻……莫急着去想六部那些烦心事，可好？」`
      : `殿内炉火噼啪轻响，茶烟袅袅散开。${partnerName}略一沉吟，复又趋前半步压低嗓音道：「陛下圣明洞鉴，方才臣尚有一句紧要隐情未敢直言——此事牵涉盘根错节，若圣上真欲雷霆一击，臣愿暗中先行查清脉络，再呈密折御览。」`;

    const addedText = (llmCont?.npcSpeech || offlineCont).trim();
    const aiFallbackReason = llmCont ? null : resolveAiFallbackReason(agent);
    const combined = existingProse ? `${existingProse}\n\n${addedText}` : addedText;
    const versions = ensureVersions(nextScene);
    const curIdx = Math.max(0, Math.min(versions.length - 1, Number(nextScene.activeVersionIndex) || 0));
    versions[curIdx] = {
      ...versions[curIdx],
      npcSpeech: combined,
      partnerMood: llmCont?.partnerMood || versions[curIdx].partnerMood,
      innerThought: llmCont?.innerThought || versions[curIdx].innerThought,
      choices: llmCont?.choices?.length ? llmCont.choices : versions[curIdx].choices,
      source: llmCont?.source || nextScene.source,
    };
    nextScene.versions = versions;
    nextScene.activeVersionIndex = curIdx;
    nextScene.npcSpeech = combined;
    nextScene.text = combined;
    nextScene.partnerMood = versions[curIdx].partnerMood;
    nextScene.innerThought = versions[curIdx].innerThought;
    if (versions[curIdx].choices?.length) nextScene.choices = versions[curIdx].choices;
    if (Array.isArray(llmCont?.worldEffectsSummary) && llmCont.worldEffectsSummary.length > 0) {
      nextScene.worldEffectsSummary = llmCont.worldEffectsSummary;
      nextScene.cumulativeEffects = [...(nextScene.cumulativeEffects || []), ...llmCont.worldEffectsSummary].slice(-12);
    }
    nextScene.aiFallbackReason = aiFallbackReason;
    nextScene.source = llmCont?.source || nextScene.source;
    if (Array.isArray(nextScene.history) && nextScene.history.length > 0) {
      const last = nextScene.history[nextScene.history.length - 1];
      last.npcSpeech = combined;
      last.text = combined;
    }
    return {
      scene: nextScene,
      safeOps: llmCont?.safeOps || [],
      followUpMemorial: null,
      aiFallbackReason,
      source: llmCont ? 'llm' : 'offline_continue',
    };
  }

  // Mode 0d: Tavern Swipe Regeneration (`重写` -> appends new version `versions[k]`)
  if (action === 'regenerate') {
    const nextScene = structuredClone(activeScene);
    const venueSpec = THEATER_VENUE_SPECS[activeScene.venueId] || THEATER_VENUE_SPECS.imperial_garden;
    const lastHist = Array.isArray(activeScene.history) && activeScene.history.length > 0
      ? activeScene.history[activeScene.history.length - 1]
      : null;
    const lastInput = activeScene.lastPlayerInput || lastHist?.playerAction?.text || '';
    const lastTone = activeScene.lastPlayerTone || lastHist?.playerAction?.tone || '温言抚慰';

    const llmRegen = await directAiTheaterTurn(
      {
        gameId,
        mode: lastInput ? 'regenerate' : 'open',
        venue: { id: activeScene.venueId, title: activeScene.venueTitle, subtitle: venueSpec.subtitle },
        partner: activeScene.partner,
        perceivedView,
        turnCount: activeScene.turnCount || 1,
        maxTurns: activeScene.maxTurns || 6,
        trust: activeScene.trust ?? 50,
        fear: activeScene.fear ?? 30,
        tension: activeScene.tension ?? 40,
        history: (activeScene.history || []).slice(0, -1),
        playerInput: lastInput,
        playerTone: lastTone,
        narrativeStyle: effStyle,
        proseLength: effLength,
        writerPreset: effPreset,
        customAuthorNote: effNote,
        hostStoryPrefix,
        aiConfig: cfg,
        useConversation,
      },
      agent,
      acceptAgent
    );

    const versions = ensureVersions(nextScene);
    const altCount = versions.length + 1;
    let newVersion;
    if (llmRegen) {
      newVersion = {
        id: `v_${activeScene.turnCount || 1}_${versions.length}`,
        npcSpeech: llmRegen.npcSpeech,
        stageDirection: llmRegen.stageDirection,
        partnerMood: llmRegen.partnerMood,
        innerThought: llmRegen.innerThought,
        choices: llmRegen.choices?.length ? llmRegen.choices : activeScene.choices,
        source: 'llm',
        label: `第${altCount}稿`,
      };
    } else {
      const isConsort = activeScene.partner?.kind === 'consort' || activeScene.venueId === 'harem_night';
      const pName = activeScene.partner?.name || '宫妃';
      if (isConsort) {
        const haremAlts = [
          {
            stageDirection: `红烛摇曳，鲛绡帐影轻晃，${pName}含情抬眸，指尖轻轻搭在天子袖口。`,
            npcSpeech: lastInput
              ? `听陛下轻声提及「${lastInput.slice(0, 24)}」，${pName}双颊微绯，眼波盈盈如春水，缓步依偎至御榻之侧低语道：「宫门深锁，夜雪无声，陛下白日为天下操劳，今夜在臣妾这儿，便只做一回寻常夫婿可好？」`
              : `殿内沉水香袅袅漫过织金红帐，${pName}褪去平日端肃礼数，轻解云鬓上的白玉步摇，含羞垂眸道：「外头雪紧风寒，臣妾早早温好了梅花酿与汤婆子，只盼陛下今夜不必再为前朝奏章费神，多陪臣妾说说话……」`,
            partnerMood: '柔情似水',
            innerThought: `（今夜烛影温柔，天子神色难得松弛，妾身须好生温存，莫让前朝烦忧惊扰良宵。）`,
          },
          {
            stageDirection: `烛花轻爆，暖香扑面，${pName}执起玉壶为天子满上一盏微温桂花酿，眉梢带着几分娇嗔。`,
            npcSpeech: `「陛下瞧瞧，方才还说要歇息，眉头却又悄悄皱起来了。」${pName}说着便伸出温软纤指，轻轻抚平天子眉心，气息温热地凑近耳畔呢喃：「六宫诸事与前朝折子明日再理也不迟，今夜红烛既燃，陛下眼里可只能有臣妾一人。」`,
            partnerMood: '娇嗔醋意',
            innerThought: `（听闻近来别宫姐妹颇受圣眷，今夜可得牢牢留住陛下心神才好。）`,
          },
        ];
        const pickedAlt = haremAlts[versions.length % haremAlts.length];
        newVersion = {
          id: `v_${activeScene.turnCount || 1}_${versions.length}`,
          npcSpeech: pickedAlt.npcSpeech,
          stageDirection: pickedAlt.stageDirection,
          partnerMood: pickedAlt.partnerMood,
          innerThought: pickedAlt.innerThought,
          choices: activeScene.choices?.length ? activeScene.choices : [],
          source: 'offline_romance',
          label: `第${altCount}稿`,
        };
      } else {
        const offlineAlt = advanceOfflineTheaterTurn(
          { ...activeScene, turnCount: Math.max(1, (activeScene.turnCount || 1) - 1) },
          { playerText: lastInput || '朕且听卿细陈底细', tone: lastTone, perceivedView }
        );
        newVersion = {
          id: `v_${activeScene.turnCount || 1}_${versions.length}`,
          npcSpeech: offlineAlt.npcSpeech,
          stageDirection: offlineAlt.stageDirection,
          partnerMood: offlineAlt.partnerMood,
          innerThought: offlineAlt.innerThought,
          choices: offlineAlt.choices?.length ? offlineAlt.choices : activeScene.choices,
          source: 'offline_director',
          label: `第${altCount}稿`,
        };
      }
    }

    const updatedVersions = [...versions, newVersion].slice(-5);
    const newIdx = updatedVersions.length - 1;
    const aiFallbackReason = llmRegen ? null : resolveAiFallbackReason(agent);
    nextScene.versions = updatedVersions;
    nextScene.activeVersionIndex = newIdx;
    nextScene.npcSpeech = newVersion.npcSpeech;
    nextScene.text = newVersion.npcSpeech;
    nextScene.stageDirection = newVersion.stageDirection;
    nextScene.partnerMood = newVersion.partnerMood;
    nextScene.innerThought = newVersion.innerThought;
    if (newVersion.choices?.length) nextScene.choices = newVersion.choices;
    nextScene.aiFallbackReason = aiFallbackReason;
    nextScene.source = newVersion.source;
    if (Array.isArray(nextScene.history) && nextScene.history.length > 0) {
      const last = nextScene.history[nextScene.history.length - 1];
      last.npcSpeech = newVersion.npcSpeech;
      last.text = newVersion.npcSpeech;
      last.stageDirection = newVersion.stageDirection;
      last.partnerMood = newVersion.partnerMood;
    }
    return {
      scene: nextScene,
      safeOps: [],
      followUpMemorial: null,
      aiFallbackReason,
      source: newVersion.source,
    };
  }

  // Mode A: Pure insight peek (`运起心术·察言观色`) without advancing the dramatic act
  if (revealInsight && !choiceId && !String(speech || '').trim()) {
    const nextScene = structuredClone(activeScene);
    nextScene.insightUnlocked = true;
    nextScene.tension = clamp100((nextScene.tension ?? 40) + 3);
    const insightSummary = '已洞察对方心声 · 帝王心术 +1';
    if (!nextScene.worldEffectsSummary.includes(insightSummary)) {
      nextScene.worldEffectsSummary = [insightSummary, ...nextScene.worldEffectsSummary].slice(0, 5);
    }
    return {
      scene: nextScene,
      safeOps: [
        {
          type: 'APPLY_EMPEROR_DELTA',
          talentKey: 'statecraft',
          talentDelta: 1,
          reason: '察言观色洞察人心',
        },
      ],
      followUpMemorial: null,
      source: 'insight',
    };
  }

  if (activeScene.concluded) {
    throw new Error('本幕戏已圆满收尾，请起驾回宫或再赴他处');
  }

  const chosenObj = choiceId
    ? (activeScene.choices || []).find(c => c.id === choiceId) || null
    : null;
  const playerText = String(speech || chosenObj?.label || '').trim();
  if (!playerText) {
    throw new Error('请点选一项抉择或输入御口宣谕');
  }

  const chosenTone = EMPEROR_TONES.includes(tone)
    ? tone
    : chosenObj?.tone && EMPEROR_TONES.includes(chosenObj.tone)
      ? chosenObj.tone
      : '温言抚慰';

  const venueSpec = THEATER_VENUE_SPECS[activeScene.venueId] || THEATER_VENUE_SPECS.imperial_garden;
  const nextTurnCount = (activeScene.turnCount || 1) + 1;

  // Try LLM first, fall back cleanly to rich stateful offline engine
  let turnResult = await directAiTheaterTurn(
    {
      gameId,
      mode: 'turn',
      venue: { id: activeScene.venueId, title: activeScene.venueTitle, subtitle: venueSpec.subtitle },
      partner: activeScene.partner,
      perceivedView,
      turnCount: nextTurnCount,
      maxTurns: activeScene.maxTurns || 4,
      trust: activeScene.trust ?? 50,
      fear: activeScene.fear ?? 30,
      tension: activeScene.tension ?? 40,
      history: activeScene.history || [],
      playerInput: playerText,
      playerTone: chosenTone,
      narrativeStyle: effStyle,
      proseLength: effLength,
      writerPreset: effPreset,
      customAuthorNote: effNote,
      hostStoryPrefix,
      aiConfig: cfg,
      useConversation,
    },
    agent,
    acceptAgent
  );

  let aiFallbackReason = null;
  if (!turnResult) {
    aiFallbackReason = resolveAiFallbackReason(agent);
    turnResult = advanceOfflineTheaterTurn(activeScene, {
      playerText,
      tone: chosenTone,
      perceivedView,
    });
  }

  const nextTrust = clamp100((activeScene.trust ?? 50) + (turnResult.trustDelta || 0));
  const nextFear = clamp100((activeScene.fear ?? 30) + (turnResult.fearDelta || 0));
  const nextTension = clamp100((activeScene.tension ?? 40) + (turnResult.tensionDelta || 0));
  const effects = turnResult.worldEffectsSummary || [];
  const followUpMemorial = turnResult.followUpMemorial || null;

  const historyEntry = {
    turn: nextTurnCount,
    playerAction: {
      text: playerText.slice(0, 120),
      tone: chosenTone,
      stanceTag: chosenObj?.stanceTag || '御口宣谕',
    },
    speaker: activeScene.partner?.name || '近臣',
    stageDirection: turnResult.stageDirection,
    text: turnResult.npcSpeech,
    npcSpeech: turnResult.npcSpeech,
    partnerMood: turnResult.partnerMood,
    effects,
  };

  const statecraft = perceivedView?.emperorView?.talents?.statecraft ?? 52;
  const partnerKey = activeScene.partner?.id || activeScene.partner?.name || 'anon';
  const prevBond = Number(activeScene.bond) || 0;
  const bondDelta = (turnResult.trustDelta || 0) >= 8 ? 6 : (turnResult.fearDelta || 0) >= 12 ? 3 : 2;
  const nextBond = clamp100(prevBond + bondDelta);
  const quoteSnippet = playerText.slice(0, 42);
  const impressionLabel =
    nextFear >= 68
      ? '畏天威如雷霆，不敢轻瞒'
      : nextTrust >= 74
        ? '视天子为知己明君，倾心相报'
        : nextTrust <= 35
          ? '疑忌深重，表面顺从暗藏计较'
          : '谨慎侍奉，暗观圣意风向';

  // Plant a living AI foreshadow thread when a dramatic pivot or climax occurs!
  let plantedForeshadow = activeScene.plantedForeshadow || null;
  const shouldPlantForeshadow =
    !plantedForeshadow &&
    (nextTurnCount >= 2 && (Math.abs(turnResult.tensionDelta || 0) >= 10 || /密|账|盐|辽东|龙佩|把柄|外家|隐田|星/.test(playerText)));
  if (shouldPlantForeshadow) {
    const ctx = buildAiWorldContext(perceivedView);
  const snap = getWorldCrisisSnapshot(perceivedView);
  const lifestyleHint = buildLifestyleDramaHint(ctx.emperor);
    const fsRng = new SeededRng(perceivedView?.meta?.seed ?? 20261225).fork(
      `foreshadow:${activeScene.id}:t${nextTurnCount}`
    );
    const dayNum = perceivedView?.emperorView?.dayNumber || perceivedView?.emperor?.dayNumber || 1;
    const dueDays = fsRng.nextInt(1, 2);
    const partnerName = activeScene.partner?.name || '近臣';
    if (activeScene.venueId === 'incognito_beijing') {
      plantedForeshadow = {
        id: `fs_t${perceivedView?.meta?.turn || 1}_${activeScene.venueId}_${dayNum}`,
        title: `${partnerName}背后盐船暗账`,
        sourceVenue: activeScene.venueTitle,
        seedSummary: `前门灯市夜行中，「${partnerName}」漏口提及京城几家大府暗收盐引冰敬，不日恐有大案发酵。`,
        ownerName: partnerName,
        dueInDays: dueDays,
        severity: 'urgent',
        resolved: false,
      };
    } else if (activeScene.venueId === 'harem_night') {
      plantedForeshadow = {
        id: `fs_t${perceivedView?.meta?.turn || 1}_${activeScene.venueId}_${dayNum}`,
        title: `${partnerName}外家深夜密车`,
        sourceVenue: activeScene.venueTitle,
        seedSummary: `坤宁宫夜谈后，${partnerName}宫外外家似与江南绅商频通密信，数日内或将牵出前朝弹章。`,
        ownerName: partnerName,
        dueInDays: dueDays,
        severity: 'high',
        resolved: false,
      };
    } else if (activeScene.venueId === 'leopard_house') {
      plantedForeshadow = {
        id: `fs_t${perceivedView?.meta?.turn || 1}_${activeScene.venueId}_${dayNum}`,
        title: `${snap.worstGarrison.name}夜不收秘报`,
        sourceVenue: activeScene.venueTitle,
        seedSummary: `西苑校场论兵后，${partnerName}密令边镇夜不收探查关外敌营异动，数日后将递急折。`,
        ownerName: partnerName,
        dueInDays: dueDays,
        severity: 'high',
        resolved: false,
      };
    } else {
      plantedForeshadow = {
        id: `fs_t${perceivedView?.meta?.turn || 1}_${activeScene.venueId}_${dayNum}`,
        title: `${partnerName}所忧朝堂暗流`,
        sourceVenue: activeScene.venueTitle,
        seedSummary: `「${activeScene.venueTitle}」深谈后，${partnerName}正暗自串联旧部核查太仓与党争疑案。`,
        ownerName: partnerName,
        dueInDays: dueDays,
        severity: 'high',
        resolved: false,
      };
    }
  }

  const memoryUpdateOp = {
    type: 'UPDATE_NPC_MEMORY',
    personId: partnerKey,
    name: activeScene.partner?.name || '近臣',
    kind: activeScene.partner?.kind || 'minister',
    impression: impressionLabel,
    trust: nextTrust,
    fear: nextFear,
    bond: nextBond,
    lastTopic: `${activeScene.venueTitle} · ${chosenTone}`,
    rememberedQuote: quoteSnippet,
    secretKnown: Boolean(revealInsight) || Boolean(activeScene.insightUnlocked) || nextFear >= 70,
  };
  const memoryUpdatedNote = `「${activeScene.partner?.name || '对方'}」已铭记圣谕：${impressionLabel}`;
  const aiBadges = ['活人记忆已更新'];
  if (activeScene.recalledMemoryQuote) aiBadges.unshift('活人记忆回响');
  if (plantedForeshadow) aiBadges.push(`埋下伏笔：${plantedForeshadow.title}`);

  const turnVersion = {
    id: `v_${nextTurnCount}_0`,
    npcSpeech: turnResult.npcSpeech,
    stageDirection: turnResult.stageDirection,
    partnerMood: turnResult.partnerMood,
    innerThought: turnResult.innerThought,
    choices: turnResult.concluded ? [] : turnResult.choices || [],
    source: turnResult.source || 'offline_director',
    label: '初稿',
  };

  const nextScene = {
    ...structuredClone(activeScene),
    title: turnResult.title || activeScene.title,
    turnCount: nextTurnCount,
    narrativeStyle: effStyle,
    proseLength: effLength,
    partnerMood: turnResult.partnerMood,
    trust: nextTrust,
    fear: nextFear,
    tension: nextTension,
    bond: nextBond,
    insightUnlocked: Boolean(revealInsight) || statecraft >= 80,
    innerThought: turnResult.innerThought,
    stageDirection: turnResult.stageDirection,
    npcSpeech: turnResult.npcSpeech,
    text: turnResult.npcSpeech,
    choices: turnResult.concluded ? [] : turnResult.choices || [],
    versions: [turnVersion],
    activeVersionIndex: 0,
    lastPlayerInput: playerText.slice(0, 200),
    lastPlayerTone: chosenTone,
    worldEffectsSummary: effects,
    cumulativeEffects: [...(activeScene.cumulativeEffects || []), ...effects].slice(-12),
    memoryImpression: impressionLabel,
    memoryUpdatedNote,
    plantedForeshadow,
    aiBadges,
    history: [...(activeScene.history || []), historyEntry].slice(-10),
    concluded: Boolean(turnResult.concluded),
    conclusionSummary: turnResult.conclusionSummary || null,
    followUpMemorialTitle: followUpMemorial?.title || activeScene.followUpMemorialTitle || null,
    aiFallbackReason,
    source: turnResult.source || 'offline_director',
  };

  return {
    scene: nextScene,
    safeOps: turnResult.safeOps || [],
    memoryUpdateOp,
    plantedForeshadow: shouldPlantForeshadow ? plantedForeshadow : null,
    dailyLogLine: `${activeScene.venueTitle}：以「${chosenTone}」晤${activeScene.partner?.name || '近臣'}（${quoteSnippet.length > 26 ? `「${quoteSnippet.slice(0, 26)}…」` : `「${quoteSnippet}」`}）`,
    followUpMemorial,
    aiFallbackReason,
    source: nextScene.source,
  };
}
