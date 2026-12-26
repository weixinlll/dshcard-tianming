import { formatEraYearLabel, formatLunarMonth } from '../contracts.mjs';

export const EMPEROR_LIFE_MONTH_NAMES = Object.freeze([
  '正月',
  '二月',
  '三月',
  '四月',
  '五月',
  '六月',
  '七月',
  '八月',
  '九月',
  '十月',
  '十一月',
  '腊月',
]);

export const EMPEROR_LIFE_DAY_PHASES = Object.freeze([
  Object.freeze({
    id: 'dawn_wake',
    short: '清晨',
    periodLabel: '清晨',
    label: '清晨 · 乾清宫',
    screenTitle: '紫禁皇城',
    backdropFile: 'bg_14_imperial_morning_chamber.jpg',
    fallbackBackdropFile: 'bg_22_forbidden_city_hall.jpg',
    toneClass: 'phase-dawn',
  }),
  Object.freeze({
    id: 'morning_court',
    short: '上午',
    periodLabel: '上午',
    label: '上午 · 紫禁朝堂',
    screenTitle: '紫禁皇城',
    backdropFile: 'bg_22_forbidden_city_hall.jpg',
    fallbackBackdropFile: 'bg_11_after_court_palace.jpg',
    toneClass: 'phase-court',
  }),
  Object.freeze({
    id: 'midday_rest',
    short: '午后',
    periodLabel: '午后',
    label: '午后 · 太液琼苑',
    screenTitle: '紫禁皇城',
    backdropFile: 'bg_23_taiye_garden_guqin.jpg',
    fallbackBackdropFile: 'bg_11_after_court_palace.jpg',
    toneClass: 'phase-midday',
  }),
  Object.freeze({
    id: 'after_court',
    short: '傍晚',
    periodLabel: '傍晚',
    label: '傍晚 · 暮色宫城',
    screenTitle: '紫禁皇城',
    backdropFile: 'bg_11_after_court_palace.jpg',
    fallbackBackdropFile: 'bg_11_after_court_palace.jpg',
    toneClass: 'phase-dusk',
  }),
  Object.freeze({
    id: 'palace_night',
    short: '夜晚',
    periodLabel: '夜晚',
    label: '夜晚 · 宫灯长明',
    screenTitle: '紫禁皇城',
    backdropFile: 'bg_13_palace_banquet_night.jpg',
    fallbackBackdropFile: 'bg_11_after_court_palace.jpg',
    toneClass: 'phase-night',
  }),
]);

export const EMPEROR_LIFE_PHASE_LABEL_MAP = Object.freeze({
  dawn_wake: '清晨',
  morning_court: '上午',
  midday_rest: '午后',
  after_court: '傍晚',
  palace_night: '夜晚',
});

export const EMPEROR_LIFE_BACKDROP_MAP = Object.freeze({
  after_court: 'bg_11_after_court_palace.jpg',
  imperial_garden: 'bg_23_taiye_garden_guqin.jpg',
  alchemy_stargaze: 'bg_19_observatory_night.jpg',
  night_market: 'bg_12_night_market_beijing.jpg',
  incognito_beijing: 'bg_12_night_market_beijing.jpg',
  capital_market: 'bg_12_night_market_beijing.jpg',
  palace_banquet: 'bg_13_palace_banquet_night.jpg',
  private_banquet: 'bg_13_palace_banquet_night.jpg',
  court_banquet: 'bg_13_palace_banquet_night.jpg',
  kunning_snow: 'bg_08_kunning_snow.jpg',
  harem_night: 'bg_08_kunning_snow.jpg',
  warm_pavilion: 'bg_07_warm_pavilion.jpg',
  imperial_clinic: 'bg_07_warm_pavilion.jpg',
  study_arts: 'bg_20_wenhua_study.jpg',
  imperial_academy: 'bg_20_wenhua_study.jpg',
  midday_banquet: 'bg_21_midday_banquet.jpg',
  morning_chamber: 'bg_14_imperial_morning_chamber.jpg',
  morning_toilette: 'bg_14_imperial_morning_chamber.jpg',
  dawn_wake: 'bg_14_imperial_morning_chamber.jpg',
  morning_court: 'bg_22_forbidden_city_hall.jpg',
  leopard_house: 'bg_15_leopard_house_archery.jpg',
  archery_ground: 'bg_15_leopard_house_archery.jpg',
  grand_hunt: 'bg_15_leopard_house_archery.jpg',
  royal_temple: 'bg_19_observatory_night.jpg',
  foreign_embassy: 'bg_04_golden_hall.jpg',
});

export const EMPEROR_LIFE_ROAM_VENUE_IDS = Object.freeze([
  'capital_market',
  'incognito_beijing',
  'grand_hunt',
  'leopard_house',
  'imperial_academy',
  'royal_temple',
  'foreign_embassy',
]);

export const EMPEROR_LIFE_INNER_VENUE_IDS = Object.freeze([
  'harem_night',
  'private_banquet',
  'imperial_garden',
  'study_arts',
  'imperial_clinic',
  'midday_banquet',
  'court_banquet',
  'morning_toilette',
  'alchemy_stargaze',
]);

export const EMPEROR_LIFE_DEFAULT_VENUES = Object.freeze([
  // ---- 后宫与内廷（9处） ----
  Object.freeze({
    id: 'harem_night',
    hubGroup: 'inner',
    title: '椒房夜话翻牌',
    subtitle: '绿头宣召 · 红烛温存',
    sealGlyph: '椒',
    timeHint: '后宫温存',
    preferredPhases: Object.freeze(['after_court', 'palace_night']),
    energyCost: 1,
    effectPreview: '后宫温存 · 劳心 -14 · 探听枕边风',
    backdropKey: 'bg_08_kunning_snow.jpg',
    sfx: 'lantern',
    pickerKind: 'consort',
  }),
  Object.freeze({
    id: 'private_banquet',
    hubGroup: 'inner',
    title: '乾清夜宴赐酒',
    subtitle: '金屏对弈 · 推杯试心',
    sealGlyph: '宴',
    timeHint: '密晤朝臣',
    preferredPhases: Object.freeze(['after_court', 'palace_night']),
    energyCost: 1,
    effectPreview: '密晤朝臣 · 察言观色 · 套取密闻',
    backdropKey: 'bg_13_palace_banquet_night.jpg',
    sfx: 'goblet',
    pickerKind: 'minister',
  }),
  Object.freeze({
    id: 'imperial_garden',
    hubGroup: 'inner',
    title: '御花园听琴',
    subtitle: '太液澄波 · 抚琴忘机',
    sealGlyph: '琴',
    timeHint: '游园解乏',
    preferredPhases: Object.freeze(['midday_rest', 'after_court']),
    energyCost: 1,
    effectPreview: '劳心 -14 · 圣学 +3 · 龙体 +3',
    backdropKey: 'bg_23_taiye_garden_guqin.jpg',
    sfx: 'scroll',
    pickerKind: null,
  }),
  Object.freeze({
    id: 'study_arts',
    hubGroup: 'inner',
    title: '文华御书房',
    subtitle: '经筵读史 · 密参机务',
    sealGlyph: '书',
    timeHint: '读书修心',
    preferredPhases: Object.freeze(['dawn_wake', 'midday_rest', 'after_court']),
    energyCost: 1,
    effectPreview: '心术 +3 · 圣学 +3 · 洞察朝机',
    backdropKey: 'bg_20_wenhua_study.jpg',
    sfx: 'scroll',
    pickerKind: null,
  }),
  Object.freeze({
    id: 'imperial_clinic',
    hubGroup: 'inner',
    title: '养心太医诊脉',
    subtitle: '御医请脉 · 汤药调摄',
    sealGlyph: '医',
    timeHint: '养生回血',
    preferredPhases: Object.freeze(['dawn_wake', 'midday_rest', 'after_court', 'palace_night']),
    energyCost: 0,
    effectPreview: '龙体 +10 · 劳心 -16 · 延年益寿',
    backdropKey: 'bg_07_warm_pavilion.jpg',
    sfx: 'scroll',
    pickerKind: null,
  }),
  Object.freeze({
    id: 'midday_banquet',
    hubGroup: 'inner',
    title: '午膳赏菜经筵',
    subtitle: '传膳赐臣 · 讲史论政',
    sealGlyph: '膳',
    timeHint: '赐膳笼臣',
    preferredPhases: Object.freeze(['midday_rest']),
    energyCost: 0,
    effectPreview: '免精力 · 龙体 +3 · 劳心 -8 · 笼络臣心',
    backdropKey: 'bg_21_midday_banquet.jpg',
    sfx: 'goblet',
    pickerKind: 'minister',
  }),
  Object.freeze({
    id: 'court_banquet',
    hubGroup: 'inner',
    title: '奉天殿赐宴群臣',
    subtitle: '千秋赐宴 · 君臣同欢',
    sealGlyph: '觞',
    timeHint: '大宴群臣',
    preferredPhases: Object.freeze(['after_court', 'palace_night']),
    energyCost: 1,
    effectPreview: '威望 +4 · 群臣归心 · 缓和党争',
    backdropKey: 'bg_13_palace_banquet_night.jpg',
    sfx: 'goblet',
    pickerKind: 'minister',
  }),
  Object.freeze({
    id: 'morning_toilette',
    hubGroup: 'inner',
    title: '乾清晨起漱盥',
    subtitle: '晨曦听象 · 选膳理容',
    sealGlyph: '晨',
    timeHint: '晨间密报',
    preferredPhases: Object.freeze(['dawn_wake']),
    energyCost: 0,
    effectPreview: '免精力 · 劳心 -6 · 听内侍晨间密报',
    backdropKey: 'bg_14_imperial_morning_chamber.jpg',
    sfx: 'lantern',
    pickerKind: null,
  }),
  Object.freeze({
    id: 'alchemy_stargaze',
    hubGroup: 'inner',
    title: '丹房观星祈雨',
    subtitle: '钦天测象 · 格物求玄',
    sealGlyph: '星',
    timeHint: '观星炼丹',
    preferredPhases: Object.freeze(['palace_night', 'after_court']),
    energyCost: 1,
    effectPreview: '玄修 +4 · 观象占运 · 偶得奇验',
    backdropKey: 'bg_19_observatory_night.jpg',
    sfx: 'bell',
    pickerKind: null,
  }),

  // ---- 出宫巡游 · 京师与外交（7处） ----
  Object.freeze({
    id: 'capital_market',
    hubGroup: 'roam',
    title: '京师东市微服',
    subtitle: '便服出宫 · 坊市访民',
    sealGlyph: '市',
    timeHint: '出宫逛街',
    preferredPhases: Object.freeze(['morning_court', 'midday_rest', 'after_court']),
    energyCost: 1,
    effectPreview: '暗察物价 · 听市井民声 · 偶遇奇人',
    backdropKey: 'bg_12_night_market_beijing.jpg',
    sfx: 'lantern',
    pickerKind: null,
  }),
  Object.freeze({
    id: 'incognito_beijing',
    hubGroup: 'roam',
    title: '前门夜访市井',
    subtitle: '前门雨灯 · 茶楼暗访',
    sealGlyph: '微',
    timeHint: '微服夜行',
    preferredPhases: Object.freeze(['after_court', 'palace_night']),
    energyCost: 1,
    effectPreview: '夜访京师 · 暗察民瘼 · 震慑奸商',
    backdropKey: 'bg_12_night_market_beijing.jpg',
    sfx: 'lantern',
    pickerKind: null,
  }),
  Object.freeze({
    id: 'grand_hunt',
    hubGroup: 'roam',
    title: '皇家秋狝围猎',
    subtitle: '南苑合围 · 驰马逐鹿',
    sealGlyph: '猎',
    timeHint: '京郊秋狝',
    preferredPhases: Object.freeze(['morning_court', 'midday_rest', 'after_court']),
    energyCost: 1,
    effectPreview: '龙体 +8 · 武略 +5 · 振奋勋贵军心',
    backdropKey: 'bg_15_leopard_house_archery.jpg',
    sfx: 'drum',
    pickerKind: null,
  }),
  Object.freeze({
    id: 'leopard_house',
    hubGroup: 'roam',
    title: '西苑校场骑射',
    subtitle: '校场试弓 · 虎贲演武',
    sealGlyph: '射',
    timeHint: '西苑演武',
    preferredPhases: Object.freeze(['midday_rest', 'after_court']),
    energyCost: 1,
    effectPreview: '龙体 +5 · 武略 +4 · 帝威 +3 · 劳心 -10',
    backdropKey: 'bg_15_leopard_house_archery.jpg',
    sfx: 'drum',
    pickerKind: null,
  }),
  Object.freeze({
    id: 'imperial_academy',
    hubGroup: 'roam',
    title: '国子监临雍讲学',
    subtitle: '释奠先师 · 策问贡生',
    sealGlyph: '监',
    timeHint: '兴学育才',
    preferredPhases: Object.freeze(['morning_court', 'midday_rest']),
    energyCost: 1,
    effectPreview: '圣学 +5 · 威望 +3 · 拢络天下士子',
    backdropKey: 'bg_20_wenhua_study.jpg',
    sfx: 'scroll',
    pickerKind: null,
  }),
  Object.freeze({
    id: 'royal_temple',
    hubGroup: 'roam',
    title: '天坛郊外祈福',
    subtitle: '圜丘祭天 · 祈雨安民',
    sealGlyph: '坛',
    timeHint: '祭天祈福',
    preferredPhases: Object.freeze(['dawn_wake', 'morning_court', 'palace_night']),
    energyCost: 1,
    effectPreview: '祈福安民 · 劳心 -10 · 玄修 +3',
    backdropKey: 'bg_19_observatory_night.jpg',
    sfx: 'bell',
    pickerKind: null,
  }),
  Object.freeze({
    id: 'foreign_embassy',
    hubGroup: 'roam',
    title: '鸿胪寺会番使',
    subtitle: '接见使节 · 议约通商',
    sealGlyph: '使',
    timeHint: '外交会晤',
    preferredPhases: Object.freeze(['morning_court', 'midday_rest', 'after_court']),
    energyCost: 1,
    effectPreview: '亲见海外来使 · 外交博弈 · AI对戏',
    backdropKey: 'bg_04_golden_hall.jpg',
    sfx: 'scroll',
    pickerKind: null,
  }),
]);

export const EMPEROR_LIFE_TALENT_META = Object.freeze([
  Object.freeze({ key: 'statecraft', label: '帝王心术', seal: '术', tone: '#E2B662' }),
  Object.freeze({ key: 'learning', label: '圣学文采', seal: '文', tone: '#78C2AC' }),
  Object.freeze({ key: 'martial', label: '弓马武略', seal: '武', tone: '#DF6E5E' }),
  Object.freeze({ key: 'mysticism', label: '玄修格物', seal: '玄', tone: '#98B0E2' }),
]);

export const EMPEROR_LIFE_FOLK_SUMMONS = Object.freeze([
  Object.freeze({
    id: 'folk_storyteller',
    name: '前门老茶客 · 柳敬亭',
    title: '京师说书奇人',
    kind: 'folk',
    venueId: 'incognito_beijing',
    portrait: 'portrait_censor_qingliu.jpg',
    note: '洞悉市井暗流与边关风闻',
  }),
  Object.freeze({
    id: 'folk_merchant',
    name: '徽州大盐商 · 汪伯年',
    title: '通州商帮执耳',
    kind: 'folk',
    venueId: 'capital_market',
    portrait: 'portrait_merchant_salt.jpg',
    note: '熟稔盐引暗账与海贸行情',
  }),
  Object.freeze({
    id: 'palace_eunuch',
    name: '司礼监秉笔 · 王承恩',
    title: '御前贴身大伴',
    kind: 'minister',
    targetId: 'm_wang_chengen',
    venueId: 'study_arts',
    portrait: 'portrait_eunuch_seal.jpg',
    note: '最知宫闱冷暖与内廷密事',
  }),
]);

export const EMPEROR_LIFE_QUICK_EDICT_HINTS = Object.freeze([
  '发内帑二十万两驰援边关军饷',
  '着锦衣卫清查太仓账目并严办贪墨',
  '挑浚京杭运河并开仓赈济灾民',
]);

export const EMPEROR_LIFE_FALLBACK_EMBERS = Object.freeze(
  Array.from({ length: 18 }, (_, i) => {
    const a = ((i * 67 + 23) * 31) % 100;
    const b = ((i * 89 + 11) * 19) % 100;
    const size = 2.5 + (i % 4) * 1.1;
    const dur = 8 + (i % 6) * 2.1;
    return Object.freeze({
      id: i,
      leftPct: 4 + (a % 92),
      topPct: 12 + (b % 78),
      sizePx: Number(size.toFixed(1)),
      durSec: Number(dur.toFixed(1)),
      delaySec: Number((-(i * 0.75)).toFixed(2)),
    });
  })
);

export function emperorLifeToCnNum(n) {
  const num = Math.max(1, Math.round(Number(n) || 1));
  const digits = ['零', '一', '二', '三', '四', '五', '六', '七', '八', '九'];
  if (num < 10) return digits[num];
  if (num === 10) return '十';
  if (num < 20) return `十${digits[num - 10]}`;
  if (num < 100) {
    const t = Math.floor(num / 10);
    const o = num % 10;
    return `${digits[t]}十${o ? digits[o] : ''}`;
  }
  return String(num);
}

export function emperorLifeNormalizeAsset(keyOrFile) {
  const raw = String(keyOrFile || '').trim();
  if (!raw) return '';
  if (EMPEROR_LIFE_BACKDROP_MAP[raw]) return EMPEROR_LIFE_BACKDROP_MAP[raw];
  const stripped = raw
    .replace(/^\/+/, '')
    .replace(/^assets\//i, '')
    .replace(/^art\//i, '');
  if (EMPEROR_LIFE_BACKDROP_MAP[stripped]) return EMPEROR_LIFE_BACKDROP_MAP[stripped];
  return stripped;
}

export function emperorLifeFormatSimpleMonth(monthNum) {
  const idx = Number(monthNum) - 1;
  if (idx >= 0 && idx < EMPEROR_LIFE_MONTH_NAMES.length) {
    return EMPEROR_LIFE_MONTH_NAMES[idx];
  }
  return typeof formatLunarMonth === 'function' ? formatLunarMonth(monthNum || 11) : `${monthNum || 11}月`;
}

export function emperorLifeFormatTopDate(cal, weekOfMonth, periodLabel) {
  const era = cal?.eraName || '崇祯';
  const yr = typeof formatEraYearLabel === 'function' ? formatEraYearLabel(cal?.eraYear || 1) : `${cal?.eraYear || 1}年`;
  const mo = emperorLifeFormatSimpleMonth(cal?.month || 11);
  return `${era}${yr} ${mo} · 第${weekOfMonth}周 · ${periodLabel}`;
}

export function emperorLifeClassifyImpactPill(text) {
  const s = String(text || '').trim();
  const hasLeadingEmoji = /^[\u{1F300}-\u{1FAFF}\u{2600}-\u{27BF}]/u.test(s);
  const hasMinus = /[-－−]\s*\d|下降|减少|跌|怒|流失|扣|损|亏/.test(s);
  const hasPlus = /[+＋]\s*\d|提升|大振|增|获|追|补|喜|倾心/.test(s);
  const isBadMetric = /贪腐|劳心|戒心|醋意|嫉妒|欠饷|危机|怨/.test(s);

  let tone = 'gold';
  if (isBadMetric && hasMinus) tone = 'jade';
  else if (isBadMetric && hasPlus) tone = 'crimson';
  else if (hasMinus) tone = 'crimson';
  else if (/圣眷|好感|亲密|信赖|民心|军心|龙体|威望|恩宠|和睦|归心/.test(s)) tone = 'jade';
  else if (/银|两|内帑|国库|太仓|饷|粮|赋|税/.test(s)) tone = 'gold';
  else if (hasPlus) tone = 'jade';

  let prefix = '';
  if (!hasLeadingEmoji) {
    if (/银|两|内帑|国库|太仓|饷|赋|税/.test(s)) prefix = '💰 ';
    else if (/圣眷|好感|亲密|恩宠|信赖/.test(s)) prefix = '💗 ';
    else if (/贪腐|暗账|把柄|厂卫|密/.test(s)) prefix = '🕵 ';
    else if (/军|兵|战|边|粮/.test(s)) prefix = '⚔ ';
    else if (/民心|自耕农|流民/.test(s)) prefix = '🌾 ';
    else if (/劳心|龙体|安康/.test(s)) prefix = '🌿 ';
    else if (/威望|帝威|心术|圣学|武略|玄修/.test(s)) prefix = '✦ ';
  }

  return { tone, label: `${prefix}${s}` };
}

export function emperorLifeExtractEffects(raw) {
  if (!raw) return [];
  if (Array.isArray(raw)) {
    return raw
      .map(item => (typeof item === 'string' ? item.trim() : item?.label || item?.summary || ''))
      .filter(Boolean);
  }
  if (typeof raw === 'string') {
    return raw
      .split(/[·；;、，,]+/)
      .map(s => s.trim())
      .filter(Boolean);
  }
  return [];
}

export function emperorLifeInferHubGroup(venueId, fallbackGroup = 'inner') {
  if (EMPEROR_LIFE_ROAM_VENUE_IDS.includes(venueId)) return 'roam';
  if (EMPEROR_LIFE_INNER_VENUE_IDS.includes(venueId)) return 'inner';
  return fallbackGroup;
}

export function emperorLifeNormalizeView(data) {
  const ev = data?.emperorView || {};
  const emp = data?.emperor || {};
  const dayPhase = ev.dayPhase || emp.dayPhase || 'midday_rest';
  const phaseIndexRaw = EMPEROR_LIFE_DAY_PHASES.findIndex(p => p.id === dayPhase);
  const phaseIndex = phaseIndexRaw >= 0 ? phaseIndexRaw : 2;
  const phaseMeta = EMPEROR_LIFE_DAY_PHASES[phaseIndex];

  const rawTalents = ev.talents || emp.talents || {};
  const talents = {
    statecraft: Number.isFinite(Number(rawTalents.statecraft)) ? Number(rawTalents.statecraft) : 52,
    learning: Number.isFinite(Number(rawTalents.learning)) ? Number(rawTalents.learning) : 58,
    martial: Number.isFinite(Number(rawTalents.martial)) ? Number(rawTalents.martial) : 44,
    mysticism: Number.isFinite(Number(rawTalents.mysticism)) ? Number(rawTalents.mysticism) : 28,
  };

  const maxEnergy = Math.max(1, Number(ev.maxEnergy ?? emp.maxEnergy ?? 6) || 6);
  const energy = Math.max(0, Math.min(maxEnergy, Number(ev.energy ?? emp.energy ?? maxEnergy)));
  const health = Math.max(0, Math.min(100, Number(ev.health ?? emp.health ?? 84)));
  const stress = Math.max(0, Math.min(100, Number(ev.stress ?? emp.stress ?? 24)));
  const prestige = Math.max(0, Math.min(100, Number(ev.prestige ?? emp.prestige ?? 65)));
  const dread = Math.max(0, Math.min(100, Number(ev.dread ?? emp.dread ?? 35)));

  // Merge domain-supplied venues with complete 16-venue fallback catalog
  const rawVenues = Array.isArray(ev.venues) && ev.venues.length > 0 ? ev.venues : null;
  const venueMap = new Map();
  for (const def of EMPEROR_LIFE_DEFAULT_VENUES) {
    venueMap.set(def.id, { ...def });
  }
  if (rawVenues) {
    for (const v of rawVenues) {
      if (!v || !v.id) continue;
      const base = venueMap.get(v.id) || {
        id: v.id,
        hubGroup: emperorLifeInferHubGroup(v.id, 'inner'),
        title: v.title || v.name || '宫苑私行',
        subtitle: v.subtitle || v.poeticLine || '紫禁清游',
        sealGlyph: String(v.sealBadge || v.title || v.name || '游').slice(0, 1),
        timeHint: v.phaseTag || v.timeHint || '随时可往',
        preferredPhases: v.preferredPhases || (v.preferredPhase ? [v.preferredPhase] : ['after_court', 'palace_night']),
        energyCost: Number.isFinite(Number(v.energyCost)) ? Number(v.energyCost) : 1,
        effectPreview: v.effectPreview || v.summary || '陶冶心境 · 暗察世情',
        backdropKey: v.backdropKey || 'bg_11_after_court_palace.jpg',
        sfx: v.sfx || 'scroll',
        pickerKind:
          v.selectablePartnerKind ||
          (v.id === 'private_banquet' || v.id === 'court_banquet' || v.id === 'midday_banquet'
            ? 'minister'
            : v.id === 'harem_night'
              ? 'consort'
              : null),
      };
      const mergedBackdrop = EMPEROR_LIFE_BACKDROP_MAP[v.id] || base.backdropKey || v.backdropKey || v.backdrop;
      venueMap.set(v.id, {
        ...base,
        ...v,
        hubGroup: base.hubGroup || emperorLifeInferHubGroup(v.id, 'inner'),
        title: v.title || v.name || base.title,
        subtitle: v.subtitle || v.tagline || base.subtitle,
        sealGlyph: v.sealBadge ? String(v.sealBadge).slice(0, 1) : base.sealGlyph,
        timeHint: v.phaseTag || v.timeHint || base.timeHint,
        effectPreview: v.effectPreview || v.preview || v.description || base.effectPreview,
        energyCost: Number.isFinite(Number(v.energyCost)) ? Number(v.energyCost) : base.energyCost,
        backdropKey: mergedBackdrop,
        pickerKind:
          v.selectablePartnerKind !== undefined
            ? v.selectablePartnerKind
            : v.pickerKind !== undefined
              ? v.pickerKind
              : base.pickerKind,
      });
    }
  }

  const doneActivitiesRaw = Array.isArray(ev.activitiesDoneThisMonth)
    ? ev.activitiesDoneThisMonth
    : Array.isArray(emp.activitiesDoneThisMonth)
      ? emp.activitiesDoneThisMonth
      : [];
  const doneVenueIds = doneActivitiesRaw
    .map(item => (typeof item === 'string' ? item : item?.venueId || ''))
    .filter(Boolean);

  const rawTraits =
    ev.reputationTraitEntries ||
    ev.reputationTraits ||
    ev.emperorReputationTraits ||
    ev.personaCard?.traits ||
    emp.reputationTraits ||
    [];
  const reputationTraits = Array.isArray(rawTraits)
    ? rawTraits
        .map(t =>
          typeof t === 'string'
            ? { label: t, hint: '朝野依据天子言行凝练之风评' }
            : { label: t?.label || t?.name || '', hint: t?.hint || '朝野依据天子言行凝练之风评' }
        )
        .filter(t => t.label)
        .slice(0, 4)
    : [];

  const rawThreads = ev.foreshadowThreads || emp.foreshadowThreads || [];
  const foreshadowThreads = Array.isArray(rawThreads) ? rawThreads.filter(Boolean) : [];

  const rawMemories = ev.npcMemories || emp.npcMemories || {};
  const npcMemories = rawMemories && typeof rawMemories === 'object' ? rawMemories : {};
  const rememberedNpcList = Array.isArray(ev.rememberedNpcList) ? ev.rememberedNpcList : null;

  const dailyBrief = ev.dailyBrief || emp.dailyBrief || null;
  const sleepDream = ev.sleepDream || emp.sleepDream || null;
  const dailyLog = Array.isArray(ev.dailyLog || emp.dailyLog) ? ev.dailyLog || emp.dailyLog : [];
  const dayNumber = Math.max(1, Number(ev.dayNumber ?? emp.dayNumber ?? 1) || 1);
  const rawWeekOfMonth = Number(ev.weekOfMonth ?? emp.weekOfMonth);
  const weekOfMonth =
    Number.isFinite(rawWeekOfMonth) && rawWeekOfMonth >= 1
      ? Math.min(4, Math.max(1, Math.round(rawWeekOfMonth)))
      : Math.min(4, Math.floor((dayNumber - 1) / 7) + 1);

  return {
    name: ev.name || emp.name || '朱由检',
    age: Number(ev.age ?? emp.age ?? 18) || 18,
    ageLabel: `${Number(ev.age ?? emp.age ?? 18) || 18} 岁`,
    health,
    healthLabel: ev.healthLabel || '',
    energy,
    maxEnergy,
    stress,
    stressLabel: ev.stressLabel || '',
    prestige,
    dread,
    mood: ev.mood || emp.mood || '沉稳',
    dayPhase,
    phaseIndex,
    periodLabel: EMPEROR_LIFE_PHASE_LABEL_MAP[dayPhase] || phaseMeta.periodLabel,
    dayPhaseLabel: EMPEROR_LIFE_PHASE_LABEL_MAP[dayPhase] || phaseMeta.label,
    dayPhaseBackdropKey: ev.dayPhaseBackdropKey || phaseMeta.backdropFile,
    dayPhases: EMPEROR_LIFE_DAY_PHASES,
    phaseMeta,
    personaTitle: ev.personaTitle || emp.personaTitle || '勤政新君',
    personaTagline: ev.personaTagline || emp.personaTagline || '初登大宝，励精图治，夜阑犹思山河。',
    reputationTraits,
    talents,
    activitiesDoneThisMonth: doneActivitiesRaw,
    doneVenueIds,
    activeScene: ev.activeScene || emp.activeScene || null,
    venues: Array.from(venueMap.values()),
    foreshadowThreads,
    dueForeshadowCount: Number(ev.dueForeshadowCount || 0),
    npcMemories,
    rememberedNpcList,
    dailyBrief,
    sleepDream,
    dailyLog,
    dayNumber,
    weekOfMonth,
    absentCourtStreak: Math.max(0, Number(ev.absentCourtStreak ?? emp.absentCourtStreak ?? 0) || 0),
    haremDaysStreak: Math.max(0, Number(ev.haremDaysStreak ?? emp.haremDaysStreak ?? 0) || 0),
  };
}
