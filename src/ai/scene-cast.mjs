import { clamp100 } from '../kernel/invariants.mjs';
import { getLastAiError } from './ports.mjs';

export function resolveAiFallbackReason(agent) {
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
      energyCost: 1,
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
      energyCost: 1,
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
      energyCost: 1,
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

export function resolveSpriteForPartner(partner) {
  if (!partner) return 'sprite_elder_cabinet.webp';
  if (partner.spriteKey) return partner.spriteKey;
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

export function pickPortraitForConsort(c) {
  if (!c) return 'portrait_empress_zhou.jpg';
  if (c.rankId === 'empress' || String(c.name || '').includes('皇后')) return 'portrait_empress_zhou.jpg';
  return 'portrait_consort_noble.jpg';
}

export function resolveTheaterPartner({ venueId, partnerId, partnerKind, perceivedView, rng }) {
  const spec = THEATER_VENUE_SPECS[venueId] || THEATER_VENUE_SPECS.imperial_garden;
  const ministers = Object.values(perceivedView?.courtView?.ministers || {});
  const consorts = Object.values(perceivedView?.haremView?.consorts || {}).filter(c => !c.confined);
  if (partnerKind === 'consort' || venueId === 'harem_night') {
    if (partnerId && !consorts.some(c => c.id === partnerId)) throw new Error('她已撤牌，请先核对玉牒或解除禁足');
    if (!consorts.length) throw new Error('当前无人可召，请先查看后宫玉牒');
  }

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
        spriteKey: 'sprite_storyteller.webp',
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
      if (c.confined) throw new Error('她已撤牌，请先解除禁足');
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
      spriteKey: 'sprite_physician.webp',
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
      spriteKey: 'sprite_astrologer.webp',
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
      spriteKey: 'sprite_envoy_portugal.webp',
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
        spriteKey: 'sprite_merchant_shen.webp',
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
        spriteKey: 'sprite_poor_scholar.webp',
        title: '落第经世寒士',
        factionName: '民间士林',
        portraitFile: 'portrait_censor_qingliu.jpg',
        archetype: 'prodigy_scholar',
        bio: '醉卧灯市酒肆，胸藏九边火器与漕运实学奇策。',
      },
    ];
    return citizenArchetypes.find(c => c.name === partnerId) || rng.pick(citizenArchetypes);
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
        spriteKey: m.spriteKey || null,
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
      spriteKey: picked.spriteKey || null,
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
        spriteKey: m.spriteKey || null,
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
        spriteKey: m.spriteKey || null,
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
        spriteKey: m.spriteKey || null,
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
      spriteKey: picked.spriteKey || null,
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

export function getWorldCrisisSnapshot(perceivedView) {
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

export function checkConsortKinDisgraced(partner, perceivedView) {
  if (partner?.kind !== 'consort' || !partner.clanId) return { disgraced: false, kinName: null };
  const kin = Object.values(perceivedView?.courtView?.ministers || {}).filter(m => m.clanId === partner.clanId);
  const disgraced = kin.some(m => !m.officeId);
  return { disgraced, kinName: kin[0]?.name || null };
}
