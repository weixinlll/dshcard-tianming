import {
  V4_SCREENS,
  createPlayerIntent,
  resolvePortraitFile,
  resolveSpriteFile,
  formatEraYearLabel,
  formatLunarMonth,
  formatSilverWan,
  formatGrainWan,
  computePopularMorale,
  computeArmyMorale,
} from '../contracts.mjs';

/**
 * Layer 4a Song-Ming Palace Hub & Immersive Drama Screens:
 * - Screen 11 (`after_court`): 「紫禁皇城 · 皇帝成长计划式主界面」（理政九殿 / 后宫内廷 / 出宫巡游与外交）
 * - Screen 12 (`ai_theater`): 「AI 沉浸多轮对手戏剧场」
 *
 * Strictly decoupled from Layer 1/2/3/4b (imports ONLY `../contracts.mjs`).
 * Compatible with Real React (DSH Tavern Shadow DOM), Micro-React (dev-server), and headless Node tests:
 * - Zero `useMemo` / `React.memo`
 * - Zero `Math.random()` inside render
 * - All top-level symbols prefixed with `EMPEROR_LIFE_` / `emperorLife` for `build.mjs` single-closure safety
 * - Crisp legible Chinese UI typography (`Microsoft YaHei UI / Noto Sans SC`) & 100% viewport fit (zero clipping)
 */

const EMPEROR_LIFE_MONTH_NAMES = Object.freeze([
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

const EMPEROR_LIFE_DAY_PHASES = Object.freeze([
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

const EMPEROR_LIFE_PHASE_LABEL_MAP = Object.freeze({
  dawn_wake: '清晨',
  morning_court: '上午',
  midday_rest: '午后',
  after_court: '傍晚',
  palace_night: '夜晚',
});

const EMPEROR_LIFE_BACKDROP_MAP = Object.freeze({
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

const EMPEROR_LIFE_ROAM_VENUE_IDS = Object.freeze([
  'capital_market',
  'incognito_beijing',
  'grand_hunt',
  'leopard_house',
  'imperial_academy',
  'royal_temple',
  'foreign_embassy',
]);

const EMPEROR_LIFE_INNER_VENUE_IDS = Object.freeze([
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

const EMPEROR_LIFE_DEFAULT_VENUES = Object.freeze([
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

const EMPEROR_LIFE_TALENT_META = Object.freeze([
  Object.freeze({ key: 'statecraft', label: '帝王心术', seal: '术', tone: '#E2B662' }),
  Object.freeze({ key: 'learning', label: '圣学文采', seal: '文', tone: '#78C2AC' }),
  Object.freeze({ key: 'martial', label: '弓马武略', seal: '武', tone: '#DF6E5E' }),
  Object.freeze({ key: 'mysticism', label: '玄修格物', seal: '玄', tone: '#98B0E2' }),
]);

const EMPEROR_LIFE_FOLK_SUMMONS = Object.freeze([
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

const EMPEROR_LIFE_QUICK_EDICT_HINTS = Object.freeze([
  '发内帑二十万两驰援边关军饷',
  '着锦衣卫清查太仓账目并严办贪墨',
  '挑浚京杭运河并开仓赈济灾民',
]);

// Deterministic ember particles (zero Math.random in render)
const EMPEROR_LIFE_FALLBACK_EMBERS = Object.freeze(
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

function emperorLifeToCnNum(n) {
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

function emperorLifeNormalizeAsset(keyOrFile) {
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

function emperorLifeFormatSimpleMonth(monthNum) {
  const idx = Number(monthNum) - 1;
  if (idx >= 0 && idx < EMPEROR_LIFE_MONTH_NAMES.length) {
    return EMPEROR_LIFE_MONTH_NAMES[idx];
  }
  return typeof formatLunarMonth === 'function' ? formatLunarMonth(monthNum || 11) : `${monthNum || 11}月`;
}

function emperorLifeFormatTopDate(cal, weekOfMonth, periodLabel) {
  const era = cal?.eraName || '崇祯';
  const yr = typeof formatEraYearLabel === 'function' ? formatEraYearLabel(cal?.eraYear || 1) : `${cal?.eraYear || 1}年`;
  const mo = emperorLifeFormatSimpleMonth(cal?.month || 11);
  return `${era}${yr} ${mo} · 第${weekOfMonth}周 · ${periodLabel}`;
}

function emperorLifeClassifyImpactPill(text) {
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

function emperorLifeExtractEffects(raw) {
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

function emperorLifeInferHubGroup(venueId, fallbackGroup = 'inner') {
  if (EMPEROR_LIFE_ROAM_VENUE_IDS.includes(venueId)) return 'roam';
  if (EMPEROR_LIFE_INNER_VENUE_IDS.includes(venueId)) return 'inner';
  return fallbackGroup;
}

function emperorLifeNormalizeView(data) {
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

const EMPEROR_LIFE_THEATER_CSS = `
/* ============================================================================
 * Screen 11 (紫禁皇城 · 皇帝成长计划式主界面) & Screen 12 (AI 沉浸对手戏剧场)
 * 100% Viewport Flex Layout (Zero Clipping) · Crisp Readable Chinese UI Font
 * ============================================================================ */

@keyframes tm11-ember-float {
  0% {
    opacity: 0;
    transform: translate3d(0, 12px, 0) scale(0.75);
  }
  25% {
    opacity: 0.65;
  }
  75% {
    opacity: 0.45;
    transform: translate3d(12px, -24px, 0) scale(1.08);
  }
  100% {
    opacity: 0;
    transform: translate3d(-6px, -48px, 0) scale(0.65);
  }
}
@keyframes tm11-lantern-breathe {
  0%, 100% {
    box-shadow: 0 0 10px rgba(226, 178, 92, 0.28), inset 0 0 12px rgba(226, 178, 92, 0.14);
  }
  50% {
    box-shadow: 0 0 20px rgba(238, 194, 108, 0.56), inset 0 0 16px rgba(238, 194, 108, 0.24);
  }
}
@keyframes tm12-stage-enter {
  0% {
    opacity: 0.8;
    transform: translateY(6px);
  }
  100% {
    opacity: 1;
    transform: translateY(0);
  }
}

.tm11-root,
.tm12-root {
  position: relative;
  width: 100%;
  height: 100%;
  min-height: 0;
  display: flex;
  flex-direction: column;
  overflow: hidden;
  background: radial-gradient(ellipse at 52% 42%, #291F18 0%, #14100C 66%, #090706 100%);
  color: #FAF2E4;
  font-family: var(--tm-ui-font, "Microsoft YaHei UI", "Noto Sans SC", "PingFang SC", sans-serif);
  font-size: 13.5px;
  line-height: 1.5;
  letter-spacing: 0.03em;
  user-select: none;
}
.tm11-root *,
.tm12-root * {
  box-sizing: border-box;
  scrollbar-width: none;
  -ms-overflow-style: none;
}
.tm11-root *::-webkit-scrollbar,
.tm12-root *::-webkit-scrollbar {
  display: none;
  width: 0;
  height: 0;
}

/* Full-bleed Song-Ming Painting Backdrop */
.tm11-bg-img,
.tm12-bg-img {
  position: absolute;
  inset: 0;
  width: 100%;
  height: 100%;
  object-fit: cover;
  object-position: center;
  z-index: 0;
  pointer-events: none;
  transition: filter 0.5s ease, opacity 0.4s ease;
}
.tm11-bg-img.phase-dawn {
  filter: brightness(0.92) saturate(1.04);
}
.tm11-bg-img.phase-court {
  filter: brightness(0.9) saturate(1.02);
}
.tm11-bg-img.phase-midday {
  filter: brightness(0.88) saturate(1.02);
}
.tm11-bg-img.phase-dusk {
  filter: brightness(0.85) saturate(1.06);
}
.tm11-bg-img.phase-night {
  filter: brightness(0.72) saturate(1.1) contrast(1.05);
}
.tm11-bg-vignette,
.tm12-bg-vignette {
  position: absolute;
  inset: 0;
  z-index: 1;
  pointer-events: none;
  background:
    radial-gradient(ellipse at 56% 42%, rgba(16, 12, 9, 0.14) 20%, rgba(11, 8, 6, 0.56) 82%, rgba(8, 6, 5, 0.78) 100%),
    linear-gradient(180deg, rgba(12, 9, 7, 0.52) 0%, rgba(12, 9, 7, 0.14) 22%, rgba(12, 9, 7, 0.18) 74%, rgba(10, 8, 6, 0.62) 100%);
}
.tm12-bg-vignette {
  background:
    radial-gradient(ellipse at 54% 34%, rgba(16, 12, 9, 0.06) 22%, rgba(11, 8, 6, 0.48) 78%, rgba(7, 5, 4, 0.76) 100%),
    linear-gradient(180deg, rgba(10, 8, 6, 0.5) 0%, rgba(10, 8, 6, 0.06) 20%, rgba(10, 8, 6, 0.14) 55%, rgba(9, 7, 5, 0.78) 100%);
}

/* Subtle Ambient Embers */
.tm11-ember-layer {
  position: absolute;
  inset: 0;
  z-index: 2;
  pointer-events: none;
  overflow: hidden;
}
.tm11-ember-dot {
  position: absolute;
  border-radius: 50%;
  background: radial-gradient(circle, rgba(255, 224, 146, 0.88) 0%, rgba(226, 152, 62, 0.42) 56%, rgba(226, 152, 62, 0) 100%);
  animation-name: tm11-ember-float;
  animation-timing-function: ease-in-out;
  animation-iteration-count: infinite;
}

/* Corner Ornaments */
.tm11-huiwen-corners {
  position: absolute;
  inset: 4px;
  pointer-events: none;
  z-index: 4;
}
.tm11-huiwen-c {
  position: absolute;
  width: 14px;
  height: 14px;
  opacity: 0.68;
}
.tm11-huiwen-c.tl { top: 0; left: 0; }
.tm11-huiwen-c.tr { top: 0; right: 0; transform: scaleX(-1); }
.tm11-huiwen-c.bl { bottom: 0; left: 0; transform: scaleY(-1); }
.tm11-huiwen-c.br { bottom: 0; right: 0; transform: scale(-1, -1); }

/* Dark Lacquer Gold Glass Surface */
.tm11-lacquer-glass {
  position: relative;
  background: linear-gradient(166deg, rgba(22, 16, 12, 0.9) 0%, rgba(16, 12, 9, 0.88) 54%, rgba(12, 9, 7, 0.94) 100%);
  backdrop-filter: blur(10px);
  -webkit-backdrop-filter: blur(10px);
  border: 1px solid rgba(212, 174, 100, 0.56);
  box-shadow: inset 0 1px 0 rgba(255, 236, 194, 0.14), 0 14px 36px rgba(0, 0, 0, 0.58);
  border-radius: 6px;
}

/* ==================== ZONE 1: CRISP TOP IMPERIAL BAR (~54px) ==================== */
.tm11-topbar {
  position: relative;
  z-index: 30;
  flex: none;
  min-height: 54px;
  padding: 7px 14px;
  display: flex;
  align-items: center;
  justify-content: space-between;
  gap: 10px;
  background: linear-gradient(180deg, rgba(16, 12, 9, 0.95) 0%, rgba(14, 11, 8, 0.88) 100%);
  backdrop-filter: blur(10px);
  -webkit-backdrop-filter: blur(10px);
  border-bottom: 1px solid rgba(212, 174, 100, 0.44);
  box-shadow: 0 4px 18px rgba(0, 0, 0, 0.45);
}
.tm11-topbar-left {
  display: flex;
  align-items: center;
  gap: 9px;
  flex-shrink: 0;
}
.tm11-dynasty-seal {
  width: 34px;
  height: 34px;
  flex: none;
  border: 1.5px solid #E5C175;
  background: linear-gradient(160deg, #B52A20 0%, #781610 100%);
  color: #FFF6E6;
  font-family: var(--tm-display, "KaiTi", "STKaiti", serif);
  font-size: 14px;
  font-weight: 700;
  line-height: 1;
  display: grid;
  place-items: center;
  border-radius: 4px;
  cursor: pointer;
  box-shadow: inset 0 0 0 1px rgba(255, 236, 198, 0.25), 0 2px 8px rgba(0, 0, 0, 0.45);
  transition: transform 0.14s ease, filter 0.14s ease;
}
.tm11-dynasty-seal:hover {
  transform: translateY(-1px);
  filter: brightness(1.1);
}
.tm11-time-pill {
  display: inline-flex;
  align-items: center;
  gap: 8px;
  padding: 5px 10px 5px 12px;
  background: rgba(28, 21, 15, 0.9);
  border: 1px solid rgba(212, 174, 100, 0.46);
  border-radius: 999px;
  color: #FAF2E4;
  font-size: 13px;
  font-weight: 600;
  white-space: nowrap;
}
.tm11-time-period {
  color: #F4CF7E;
  font-weight: 700;
}
.tm11-phase-dots {
  display: inline-flex;
  align-items: center;
  gap: 4px;
  padding-left: 2px;
}
.tm11-phase-dot {
  width: 6px;
  height: 6px;
  border-radius: 50%;
  background: rgba(255, 240, 210, 0.2);
  border: 1px solid rgba(226, 186, 108, 0.45);
  transition: all 0.2s ease;
}
.tm11-phase-dot.lit {
  background: #E8BC64;
  border-color: #FFF0BE;
  box-shadow: 0 0 6px rgba(242, 196, 98, 0.72);
}
.tm11-phase-dot.current {
  width: 8px;
  height: 8px;
  background: #FFE296;
}
.tm11-phase-next-btn {
  width: 22px;
  height: 22px;
  padding: 0;
  display: grid;
  place-items: center;
  border-radius: 50%;
  border: 1px solid rgba(218, 180, 106, 0.54);
  background: rgba(58, 42, 26, 0.85);
  color: #F8DF9F;
  font-size: 11px;
  line-height: 1;
  cursor: pointer;
  transition: all 0.14s ease;
}
.tm11-phase-next-btn:hover:enabled {
  background: #A9281F;
  border-color: #F7D88B;
  color: #FFF9EB;
}
.tm11-phase-next-btn:disabled {
  opacity: 0.42;
  cursor: default;
}

/* Center: Live Empire Stat Pills */
.tm11-stat-pills {
  display: flex;
  align-items: center;
  justify-content: center;
  gap: 6px;
  flex: 1;
  min-width: 0;
  overflow-x: auto;
}
.tm11-stat-pill {
  font-family: inherit;
  display: inline-flex;
  align-items: center;
  gap: 4px;
  padding: 4px 10px;
  border-radius: 999px;
  background: rgba(30, 23, 17, 0.86);
  border: 1px solid rgba(204, 168, 98, 0.36);
  color: #FAF2E4;
  font-size: 12.5px;
  font-weight: 600;
  white-space: nowrap;
  cursor: pointer;
  transition: all 0.14s ease;
}
.tm11-stat-pill:hover {
  background: rgba(58, 41, 27, 0.94);
  border-color: #EBC97C;
  transform: translateY(-1px);
}
.tm11-stat-pill-k {
  color: #D2BF9C;
  font-weight: 500;
}
.tm11-stat-pill-v {
  color: #FFF7E8;
  font-weight: 700;
  font-variant-numeric: tabular-nums;
}
.tm11-stat-pill.alert {
  background: rgba(146, 30, 24, 0.72);
  border-color: rgba(244, 152, 134, 0.78);
}
.tm11-stat-pill.alert .tm11-stat-pill-k,
.tm11-stat-pill.alert .tm11-stat-pill-v {
  color: #FFF0EC;
}
.tm11-stat-pill.warn {
  background: rgba(134, 84, 22, 0.65);
  border-color: rgba(244, 200, 110, 0.72);
}

/* Right: Plain-Chinese System Controls */
.tm11-topbar-right {
  position: relative;
  display: flex;
  align-items: center;
  gap: 6px;
  flex-shrink: 0;
}
.tm11-sys-btn {
  font-family: inherit;
  font-size: 12.5px;
  font-weight: 600;
  letter-spacing: 0.03em;
  padding: 5px 10px;
  border-radius: 5px;
  color: #FAF2E4;
  background: rgba(34, 26, 19, 0.92);
  border: 1px solid rgba(206, 170, 98, 0.48);
  cursor: pointer;
  white-space: nowrap;
  transition: all 0.14s ease;
}
.tm11-sys-btn:hover:enabled {
  background: rgba(68, 48, 30, 0.95);
  border-color: #F2CE80;
  color: #FFFDF8;
}
.tm11-sys-btn.accent {
  background: linear-gradient(180deg, rgba(162, 42, 32, 0.92) 0%, rgba(116, 23, 17, 0.96) 100%);
  border-color: #E5BF72;
  color: #FFF8EC;
}
.tm11-sys-btn.active {
  background: rgba(132, 34, 24, 0.85);
  border-color: #F2CE80;
}
.tm11-sys-btn:disabled {
  opacity: 0.45;
  cursor: default;
}
.tm11-sys-popover {
  position: absolute;
  top: calc(100% + 7px);
  right: 0;
  z-index: 70;
  min-width: 210px;
  padding: 8px;
  display: flex;
  flex-direction: column;
  gap: 6px;
  background: rgba(20, 15, 11, 0.97);
  border: 1px solid rgba(216, 178, 102, 0.72);
  border-radius: 6px;
  box-shadow: 0 16px 40px rgba(0, 0, 0, 0.72);
}
.tm11-sys-menu-item {
  font-family: inherit;
  width: 100%;
  text-align: left;
  padding: 7px 10px;
  font-size: 13px;
  font-weight: 600;
  color: #FAF2E4;
  background: rgba(40, 30, 22, 0.7);
  border: 1px solid rgba(206, 170, 98, 0.28);
  border-radius: 4px;
  cursor: pointer;
  transition: all 0.14s ease;
}
.tm11-sys-menu-item:hover {
  background: rgba(146, 36, 26, 0.76);
  border-color: #F0CB7C;
}
.tm11-sys-gamecontrols {
  padding-bottom: 6px;
  border-bottom: 1px solid rgba(206, 170, 98, 0.26);
  display: flex;
  flex-wrap: wrap;
  gap: 6px;
}

/* ==================== ZONE 2: TWO-COLUMN PALACE STAGE ==================== */
.tm11-stage-grid {
  position: relative;
  z-index: 16;
  flex: 1;
  min-height: 0;
  overflow: hidden;
  padding: 11px 14px;
  display: grid;
  grid-template-columns: minmax(285px, 302px) minmax(0, 1fr);
  gap: 14px;
  align-items: stretch;
}

/* LEFT COLUMN: COMPACT EMPEROR SANCTUARY (Zero dead space!) */
.tm11-emperor-panel {
  display: flex;
  flex-direction: column;
  gap: 9px;
  padding: 11px 12px;
  min-height: 0;
  overflow: hidden;
}
.tm11-emperor-head {
  display: flex;
  align-items: center;
  gap: 10px;
  flex: none;
}
.tm11-emperor-medallion {
  width: 58px;
  height: 58px;
  flex: none;
  border-radius: 50%;
  overflow: hidden;
  border: 2px solid rgba(228, 190, 110, 0.86);
  background: radial-gradient(circle at 50% 30%, #3A2C1E 0%, #14100C 84%);
  box-shadow: 0 4px 14px rgba(0, 0, 0, 0.52);
}
.tm11-emperor-medallion img {
  width: 100%;
  height: 100%;
  object-fit: cover;
  object-position: 50% 10%;
  display: block;
}
.tm11-emperor-meta {
  flex: 1;
  min-width: 0;
  display: flex;
  flex-direction: column;
  gap: 4px;
}
.tm11-emperor-name-row {
  display: flex;
  align-items: baseline;
  justify-content: space-between;
  gap: 6px;
}
.tm11-emperor-name {
  font-family: var(--tm-display, "KaiTi", "STKaiti", serif);
  font-size: 20px;
  font-weight: 700;
  letter-spacing: 0.08em;
  color: #FFF7E8;
  line-height: 1.15;
}
.tm11-emperor-age {
  font-size: 12.5px;
  color: #D7C29C;
  font-weight: 500;
}
.tm11-badge-row {
  display: flex;
  align-items: center;
  flex-wrap: wrap;
  gap: 5px;
}
.tm11-persona-seal {
  display: inline-flex;
  align-items: center;
  padding: 2px 8px;
  font-size: 12px;
  font-weight: 700;
  color: #FFF6E8;
  background: linear-gradient(180deg, #B22A21 0%, #7E1812 100%);
  border: 1px solid rgba(236, 200, 128, 0.72);
  border-radius: 4px;
}
.tm11-mood-jade {
  display: inline-flex;
  align-items: center;
  padding: 2px 8px;
  font-size: 12px;
  font-weight: 600;
  color: #E2F6EE;
  background: rgba(42, 86, 78, 0.78);
  border: 1px solid rgba(142, 198, 180, 0.58);
  border-radius: 999px;
}
.tm11-streak-chip {
  display: inline-flex;
  align-items: center;
  padding: 1px 7px;
  font-size: 11.5px;
  font-weight: 600;
  color: #FFDDE4;
  background: rgba(132, 34, 52, 0.72);
  border: 1px solid rgba(238, 168, 178, 0.48);
  border-radius: 999px;
}

/* 3 Crisp Vital Bars */
.tm11-vitals-box {
  flex: none;
  display: flex;
  flex-direction: column;
  gap: 6px;
  padding: 8px 10px;
  background: rgba(10, 8, 6, 0.5);
  border: 1px solid rgba(206, 170, 98, 0.28);
  border-radius: 5px;
}
.tm11-vital-row {
  display: flex;
  align-items: center;
  gap: 8px;
  font-size: 12.5px;
}
.tm11-vital-label {
  width: 58px;
  flex: none;
  color: #E5D6BA;
  font-weight: 600;
}
.tm11-vital-track {
  position: relative;
  flex: 1;
  height: 7px;
  border-radius: 999px;
  background: rgba(255, 244, 222, 0.14);
  overflow: hidden;
}
.tm11-vital-fill {
  height: 100%;
  border-radius: 999px;
  transition: width 0.3s ease;
}
.tm11-vital-fill.jade {
  background: linear-gradient(90deg, #3D8A78 0%, #80D0B8 100%);
}
.tm11-vital-fill.gold {
  background: linear-gradient(90deg, #AA7B2A 0%, #ECC978 100%);
}
.tm11-vital-fill.cinnabar {
  background: linear-gradient(90deg, #98221A 0%, #E85E4C 100%);
}
.tm11-vital-fill.amber {
  background: linear-gradient(90deg, #AD6E24 0%, #F2BE60 100%);
}
.tm11-vital-val {
  min-width: 38px;
  text-align: right;
  font-size: 12.5px;
  font-weight: 700;
  color: #FAF0DC;
  font-variant-numeric: tabular-nums;
}
.tm11-energy-beads {
  flex: 1;
  display: flex;
  align-items: center;
  gap: 5px;
}
.tm11-energy-bead {
  width: 11px;
  height: 11px;
  border-radius: 50%;
  border: 1px solid rgba(226, 188, 110, 0.56);
  background: rgba(255, 240, 210, 0.1);
}
.tm11-energy-bead.lit {
  background: radial-gradient(circle at 35% 35%, #FFF2C4 0%, #E4AE48 65%, #A16018 100%);
  box-shadow: 0 0 7px rgba(242, 194, 96, 0.72);
  border-color: #FCE29C;
}

/* Compact 3-Tab Panel (今日要务 | 帝王属性 | 故人记忆) */
.tm11-left-tabs-box {
  flex: 1;
  min-height: 0;
  display: flex;
  flex-direction: column;
  overflow: hidden;
  background: rgba(12, 9, 7, 0.56);
  border: 1px solid rgba(206, 170, 98, 0.34);
  border-radius: 5px;
}
.tm11-left-tabs {
  flex: none;
  display: grid;
  grid-template-columns: repeat(3, 1fr);
  background: rgba(28, 21, 15, 0.9);
  border-bottom: 1px solid rgba(206, 170, 98, 0.32);
}
.tm11-left-tab {
  font-family: inherit;
  font-size: 12.5px;
  font-weight: 700;
  padding: 7px 4px;
  border: 0;
  border-bottom: 2px solid transparent;
  background: transparent;
  color: #C9B898;
  cursor: pointer;
  white-space: nowrap;
  transition: all 0.14s ease;
}
.tm11-left-tab:hover {
  color: #FAF2E4;
}
.tm11-left-tab.active {
  color: #FCE09B;
  background: rgba(164, 42, 32, 0.28);
  border-bottom-color: #E8BC64;
}
.tm11-left-pane {
  flex: 1;
  min-height: 0;
  overflow-y: auto;
  padding: 9px;
  display: flex;
  flex-direction: column;
  justify-content: flex-start;
  gap: 8px;
}
.tm11-whisper-box {
  padding: 8px 10px;
  background: rgba(38, 28, 20, 0.85);
  border: 1px solid rgba(208, 170, 98, 0.32);
  border-left: 3px solid #D44234;
  border-radius: 4px;
  font-size: 12.5px;
  line-height: 1.55;
  color: #F7ECDA;
}
.tm11-whisper-head {
  font-size: 12px;
  font-weight: 700;
  color: #F2CC7E;
  margin-bottom: 2px;
}
.tm11-todo-list {
  display: flex;
  flex-direction: column;
  gap: 6px;
}
.tm11-todo-card {
  font-family: inherit;
  width: 100%;
  display: flex;
  align-items: center;
  justify-content: space-between;
  gap: 8px;
  text-align: left;
  padding: 7px 10px;
  border-radius: 5px;
  background: rgba(34, 26, 19, 0.88);
  border: 1px solid rgba(206, 170, 98, 0.36);
  color: #FAF2E4;
  font-size: 12.5px;
  font-weight: 600;
  cursor: pointer;
  transition: all 0.14s ease;
}
.tm11-todo-card:hover {
  background: rgba(62, 42, 26, 0.94);
  border-color: #F2CE80;
  transform: translateX(2px);
}
.tm11-todo-card.urgent {
  background: rgba(132, 30, 24, 0.56);
  border-color: rgba(242, 146, 128, 0.68);
  color: #FFF2EC;
}
.tm11-todo-card.joy {
  background: rgba(126, 76, 22, 0.56);
  border-color: rgba(244, 204, 114, 0.72);
  color: #FFF4D6;
}
.tm11-todo-arrow {
  flex: none;
  color: #E8C478;
  font-weight: 700;
}
.tm11-summary-grid {
  display: grid;
  grid-template-columns: repeat(2, minmax(0, 1fr));
  gap: 6px;
}
.tm11-summary-tile {
  font-family: inherit;
  display: flex;
  flex-direction: column;
  gap: 1px;
  text-align: left;
  padding: 6px 9px;
  border-radius: 4px;
  background: rgba(28, 22, 16, 0.85);
  border: 1px solid rgba(206, 170, 98, 0.28);
  color: #FAF2E4;
  cursor: pointer;
  transition: all 0.14s ease;
}
.tm11-summary-tile:hover {
  border-color: #EBC878;
  background: rgba(48, 36, 24, 0.92);
}
.tm11-summary-k {
  font-size: 11.5px;
  color: #C9B898;
}
.tm11-summary-v {
  font-size: 13px;
  font-weight: 700;
  color: #FFF6E4;
}
.tm11-summary-v.alert {
  color: #FF9C8C;
}
.tm11-log-box {
  padding: 6px 8px;
  background: rgba(22, 17, 13, 0.7);
  border: 1px dashed rgba(206, 170, 98, 0.26);
  border-radius: 4px;
  display: flex;
  flex-direction: column;
  gap: 3px;
  font-size: 12px;
  color: #D2C1A2;
}
.tm11-talents-list {
  display: flex;
  flex-direction: column;
  gap: 7px;
}
.tm11-talent-card {
  padding: 7px 9px;
  background: rgba(28, 22, 16, 0.86);
  border: 1px solid rgba(206, 170, 98, 0.34);
  border-radius: 5px;
  display: flex;
  align-items: center;
  gap: 9px;
}
.tm11-talent-seal {
  width: 28px;
  height: 28px;
  flex: none;
  border-radius: 4px;
  border: 1px solid rgba(226, 188, 112, 0.62);
  background: rgba(152, 34, 26, 0.72);
  color: #FFF4E0;
  display: grid;
  place-items: center;
  font-family: var(--tm-display, "KaiTi", "STKaiti", serif);
  font-size: 15px;
  font-weight: 700;
}
.tm11-talent-info {
  flex: 1;
  min-width: 0;
  display: flex;
  flex-direction: column;
  gap: 4px;
}
.tm11-talent-head {
  display: flex;
  justify-content: space-between;
  align-items: baseline;
  font-size: 13px;
  color: #F4E8D2;
  font-weight: 600;
}
.tm11-talent-bar {
  height: 5px;
  border-radius: 999px;
  background: rgba(255, 245, 225, 0.14);
  overflow: hidden;
}
.tm11-talent-bar-fill {
  height: 100%;
  border-radius: 999px;
}
.tm11-trait-row {
  display: flex;
  flex-wrap: wrap;
  gap: 5px;
}
.tm11-trait-chip {
  font-size: 12px;
  font-weight: 600;
  padding: 2px 8px;
  border-radius: 4px;
  color: #F5DA9A;
  background: rgba(196, 152, 68, 0.18);
  border: 1px solid rgba(212, 174, 100, 0.45);
}
.tm11-thread-item {
  padding: 7px 9px;
  background: rgba(48, 22, 18, 0.72);
  border: 1px solid rgba(226, 128, 108, 0.45);
  border-left: 3px solid #D9483B;
  border-radius: 4px;
  color: #F7EAE2;
  font-size: 12.5px;
}
.tm11-thread-title {
  display: flex;
  justify-content: space-between;
  align-items: center;
  gap: 6px;
  font-weight: 700;
  color: #FFD2B8;
}
.tm11-memory-item {
  padding: 7px 9px;
  background: rgba(24, 38, 35, 0.72);
  border: 1px solid rgba(132, 192, 174, 0.4);
  border-left: 3px solid #6BBFA4;
  border-radius: 4px;
  display: flex;
  flex-direction: column;
  gap: 3px;
  color: #EBF7F2;
  font-size: 12.5px;
}
.tm11-mini-chat-btn {
  font-family: inherit;
  font-size: 11.5px;
  font-weight: 600;
  padding: 2px 7px;
  border-radius: 4px;
  color: #FFF5E2;
  background: rgba(158, 36, 26, 0.8);
  border: 1px solid rgba(232, 194, 118, 0.65);
  cursor: pointer;
}
.tm11-mini-chat-btn:hover {
  filter: brightness(1.12);
}

/* ==================== RIGHT COLUMN: 3-TAB EMPEROR GROWTH PLAN PALACE HUB ==================== */
.tm11-right-area {
  display: flex;
  flex-direction: column;
  gap: 10px;
  min-height: 0;
  overflow: hidden;
}

/* Mode Switcher Bar */
.tm11-mode-bar {
  flex: none;
  display: flex;
  align-items: center;
  justify-content: space-between;
  flex-wrap: wrap;
  gap: 8px;
  padding: 7px 10px;
  background: linear-gradient(90deg, rgba(18, 13, 10, 0.9) 0%, rgba(22, 16, 12, 0.84) 100%);
  backdrop-filter: blur(8px);
  -webkit-backdrop-filter: blur(8px);
  border: 1px solid rgba(212, 174, 100, 0.46);
  border-radius: 6px;
}
.tm11-hub-tabs {
  display: flex;
  align-items: center;
  gap: 6px;
  flex-wrap: wrap;
}
.tm11-hub-tab {
  font-family: inherit;
  font-size: 14px;
  font-weight: 700;
  letter-spacing: 0.04em;
  padding: 6px 14px;
  border-radius: 5px;
  border: 1px solid rgba(206, 170, 98, 0.36);
  background: rgba(34, 25, 18, 0.8);
  color: #DFD0B4;
  cursor: pointer;
  white-space: nowrap;
  transition: all 0.15s ease;
}
.tm11-hub-tab:hover {
  color: #FFF8EA;
  border-color: rgba(236, 198, 118, 0.72);
  background: rgba(58, 40, 26, 0.9);
}
.tm11-hub-tab.active {
  color: #FFF9EE;
  background: linear-gradient(180deg, #B52C22 0%, #7F1811 100%);
  border-color: #F0CA7A;
  box-shadow: 0 3px 12px rgba(154, 34, 24, 0.46);
}
.tm11-quick-actions {
  display: flex;
  align-items: center;
  gap: 6px;
  flex-wrap: wrap;
}
.tm11-gilded-pill-btn {
  font-family: inherit;
  font-size: 12.5px;
  font-weight: 600;
  padding: 5px 11px;
  border-radius: 999px;
  color: #FAF0DC;
  background: linear-gradient(180deg, rgba(46, 35, 24, 0.92) 0%, rgba(24, 18, 13, 0.95) 100%);
  border: 1px solid rgba(218, 180, 104, 0.62);
  cursor: pointer;
  white-space: nowrap;
  transition: all 0.15s ease;
}
.tm11-gilded-pill-btn:hover:enabled {
  border-color: #F7D88B;
  background: rgba(74, 52, 32, 0.96);
  color: #FFFDF8;
  transform: translateY(-1px);
}
.tm11-gilded-pill-btn.map-pill {
  background: linear-gradient(180deg, rgba(36, 76, 68, 0.92) 0%, rgba(20, 48, 42, 0.96) 100%);
  border-color: rgba(146, 208, 188, 0.68);
  color: #EBF9F4;
}
.tm11-gilded-pill-btn:disabled {
  opacity: 0.45;
  cursor: default;
}
.tm11-resume-lantern {
  font-family: inherit;
  font-size: 12.5px;
  font-weight: 700;
  padding: 5px 12px;
  color: #FFF6DF;
  background: linear-gradient(90deg, rgba(144, 82, 22, 0.92) 0%, rgba(182, 106, 28, 0.92) 50%, rgba(136, 74, 20, 0.92) 100%);
  border: 1px solid #F4D284;
  border-radius: 999px;
  cursor: pointer;
  white-space: nowrap;
  animation: tm11-lantern-breathe 2.6s ease-in-out infinite;
}

/* Scrollable Grid Container */
.tm11-hub-scroll {
  flex: 1;
  min-height: 0;
  overflow-y: auto;
  padding: 2px 2px 4px;
  display: flex;
  flex-direction: column;
  gap: 10px;
}

/* TAB 1: 3x3 ILLUSTRATED PALACE HALL GRID (紫禁理政) */
.tm11-hall-grid {
  display: grid;
  grid-template-columns: repeat(3, minmax(0, 1fr));
  grid-auto-rows: minmax(136px, 1fr);
  gap: 10px;
  flex: 1;
}
.tm11-hall-card {
  position: relative;
  overflow: hidden;
  min-height: 136px;
  padding: 10px 12px 11px;
  display: flex;
  flex-direction: column;
  justify-content: space-between;
  gap: 6px;
  text-align: left;
  font-family: inherit;
  background: #17120D;
  border: 1.5px solid rgba(212, 174, 100, 0.58);
  border-radius: 6px;
  box-shadow: 0 10px 24px rgba(0, 0, 0, 0.52);
  cursor: pointer;
  transition: transform 0.18s ease, border-color 0.18s ease, box-shadow 0.18s ease;
}
.tm11-hall-card:hover:enabled {
  transform: translateY(-2px);
  border-color: #FCE09B;
  box-shadow: 0 14px 30px rgba(0, 0, 0, 0.66), 0 0 18px rgba(232, 184, 92, 0.3);
}
.tm11-hall-card.has-alert {
  border-color: rgba(238, 128, 108, 0.84);
}
.tm11-card-art-bg {
  position: absolute;
  inset: 0;
  width: 100%;
  height: 100%;
  object-fit: cover;
  object-position: center 35%;
  z-index: 0;
  pointer-events: none;
  filter: brightness(0.84) saturate(1.06);
  transition: transform 0.4s ease, filter 0.25s ease;
}
.tm11-hall-card:hover .tm11-card-art-bg,
.tm11-venue-card:hover .tm11-card-art-bg,
.tm11-roam-hero-card:hover .tm11-card-art-bg {
  transform: scale(1.05);
  filter: brightness(0.96) saturate(1.12);
}
.tm11-card-veil {
  position: absolute;
  inset: 0;
  z-index: 1;
  pointer-events: none;
  background: linear-gradient(
    180deg,
    rgba(12, 9, 7, 0.36) 0%,
    rgba(12, 9, 7, 0.16) 36%,
    rgba(11, 8, 6, 0.84) 74%,
    rgba(9, 7, 5, 0.96) 100%
  );
}
.tm11-card-layer {
  position: relative;
  z-index: 3;
}
.tm11-card-top {
  display: flex;
  align-items: flex-start;
  justify-content: space-between;
  gap: 8px;
}
.tm11-card-seal {
  width: 30px;
  height: 30px;
  flex: none;
  border-radius: 4px;
  background: linear-gradient(160deg, #B22A20 0%, #74150F 100%);
  border: 1px solid #E8C478;
  color: #FFF6E6;
  font-family: var(--tm-display, "KaiTi", "STKaiti", serif);
  font-size: 16px;
  font-weight: 700;
  display: grid;
  place-items: center;
  box-shadow: 0 2px 8px rgba(0, 0, 0, 0.5);
}
.tm11-card-seal.jade {
  background: linear-gradient(160deg, #2D6A5E 0%, #1B423B 100%);
  border-color: #9ED6C4;
}
.tm11-card-badge {
  display: inline-flex;
  align-items: center;
  padding: 2px 8px;
  border-radius: 999px;
  font-size: 11.5px;
  font-weight: 700;
  color: #FCE6AD;
  background: rgba(20, 15, 11, 0.84);
  border: 1px solid rgba(226, 186, 108, 0.64);
  white-space: nowrap;
}
.tm11-card-badge.alert {
  background: rgba(176, 34, 24, 0.92);
  border-color: #FFD0B8;
  color: #FFF7F2;
}
.tm11-card-badge.jade {
  background: rgba(34, 82, 72, 0.9);
  border-color: #9EDBC6;
  color: #E8FBF4;
}
.tm11-card-title {
  font-size: 15.5px;
  font-weight: 700;
  color: #FFF9EE;
  line-height: 1.3;
  text-shadow: 0 2px 6px rgba(0, 0, 0, 0.92);
}
.tm11-card-desc {
  font-size: 12.5px;
  font-weight: 500;
  color: #E5D7BD;
  line-height: 1.42;
  margin-top: 2px;
  text-shadow: 0 1px 4px rgba(0, 0, 0, 0.9);
}

/* TAB 2 & TAB 3: FREEDOM STRIP + HERO BANNER + 3-COLUMN VENUE GRID */
.tm11-freedom-strip {
  flex: none;
  display: flex;
  align-items: center;
  justify-content: space-between;
  flex-wrap: wrap;
  gap: 8px;
  padding: 8px 12px;
  border-radius: 6px;
  background: linear-gradient(90deg, rgba(112, 30, 44, 0.72) 0%, rgba(34, 22, 18, 0.86) 100%);
  border: 1px solid rgba(236, 178, 158, 0.56);
}
.tm11-freedom-text {
  font-size: 13px;
  font-weight: 600;
  color: #FFF0E6;
}
.tm11-indulge-seal {
  font-family: inherit;
  font-size: 13px;
  font-weight: 700;
  padding: 6px 14px;
  color: #FFF5F8;
  background: linear-gradient(180deg, #B8304A 0%, #801A2E 100%);
  border: 1px solid #F5C0B0;
  border-radius: 5px;
  cursor: pointer;
  white-space: nowrap;
  box-shadow: 0 4px 14px rgba(128, 22, 44, 0.48);
  transition: transform 0.14s ease, filter 0.14s ease;
}
.tm11-indulge-seal:hover:enabled {
  transform: translateY(-1px);
  filter: brightness(1.1);
}
.tm11-indulge-seal:disabled {
  opacity: 0.45;
  cursor: default;
}

.tm11-roam-hero-row {
  flex: none;
  display: grid;
  grid-template-columns: 1.35fr 1fr;
  gap: 10px;
}
.tm11-roam-hero-card {
  position: relative;
  overflow: hidden;
  min-height: 102px;
  padding: 11px 14px;
  display: flex;
  flex-direction: column;
  justify-content: space-between;
  gap: 6px;
  text-align: left;
  font-family: inherit;
  background: #16120E;
  border: 1.5px solid rgba(154, 212, 192, 0.66);
  border-radius: 6px;
  cursor: pointer;
  box-shadow: 0 10px 24px rgba(0, 0, 0, 0.5);
  transition: transform 0.16s ease, border-color 0.16s ease;
}
.tm11-roam-hero-card.encounter {
  border-color: rgba(238, 194, 110, 0.72);
}
.tm11-roam-hero-card:hover {
  transform: translateY(-2px);
  border-color: #FCE29E;
}

.tm11-venue-grid {
  display: grid;
  grid-template-columns: repeat(3, minmax(0, 1fr));
  gap: 10px;
}
.tm11-venue-card {
  position: relative;
  overflow: hidden;
  min-height: 142px;
  padding: 10px 12px 10px;
  display: flex;
  flex-direction: column;
  justify-content: space-between;
  gap: 7px;
  text-align: left;
  background: #17120D;
  border: 1.5px solid rgba(212, 174, 100, 0.56);
  border-radius: 6px;
  box-shadow: 0 10px 22px rgba(0, 0, 0, 0.5);
  cursor: pointer;
  transition: transform 0.18s ease, border-color 0.18s ease, box-shadow 0.18s ease;
}
.tm11-venue-card:hover {
  transform: translateY(-2px);
  border-color: #FCE09B;
  box-shadow: 0 14px 28px rgba(0, 0, 0, 0.64), 0 0 18px rgba(232, 184, 92, 0.28);
}
.tm11-venue-effect {
  font-size: 12.5px;
  font-weight: 500;
  color: #EADCC4;
  line-height: 1.42;
  margin-top: 2px;
  text-shadow: 0 1px 4px rgba(0, 0, 0, 0.92);
}
.tm11-green-slip-bar {
  display: flex;
  align-items: center;
  justify-content: space-between;
  gap: 6px;
  padding: 4px 8px;
  background: rgba(24, 56, 48, 0.86);
  border: 1px solid rgba(142, 202, 182, 0.58);
  border-left: 3px solid #7BD0B2;
  border-radius: 4px;
  font-size: 12px;
  font-weight: 600;
  color: #EEF9F5;
}
.tm11-green-slip-change {
  font-family: inherit;
  font-size: 11.5px;
  font-weight: 700;
  padding: 2px 8px;
  color: #FFF6E6;
  background: rgba(16, 13, 10, 0.8);
  border: 1px solid rgba(226, 188, 112, 0.72);
  border-radius: 3px;
  cursor: pointer;
}
.tm11-green-slip-change:hover {
  background: #A9281F;
  border-color: #F6D48A;
}

/* ==================== ZONE 3: PINNED BOTTOM ACTION FOOTER ==================== */
.tm11-footer {
  position: relative;
  z-index: 26;
  flex: none;
  min-height: 50px;
  padding: 7px 14px;
  display: flex;
  align-items: center;
  justify-content: space-between;
  gap: 12px;
  background: linear-gradient(180deg, rgba(16, 12, 9, 0.92) 0%, rgba(10, 8, 6, 0.97) 100%);
  backdrop-filter: blur(10px);
  -webkit-backdrop-filter: blur(10px);
  border-top: 1px solid rgba(212, 174, 100, 0.44);
  box-shadow: 0 -4px 18px rgba(0, 0, 0, 0.45);
}
.tm11-footer-tip {
  font-size: 13px;
  font-weight: 500;
  color: #DED0B6;
  white-space: nowrap;
  overflow: hidden;
  text-overflow: ellipsis;
}
.tm11-footer-tip.notice {
  color: #F7D88A;
  font-weight: 600;
}
.tm11-footer-actions {
  display: flex;
  align-items: center;
  gap: 8px;
  flex-shrink: 0;
}
.tm11-footer-btn {
  font-family: inherit;
  font-size: 13.5px;
  font-weight: 700;
  letter-spacing: 0.04em;
  padding: 7px 16px;
  border-radius: 5px;
  cursor: pointer;
  white-space: nowrap;
  transition: transform 0.14s ease, filter 0.14s ease;
}
.tm11-footer-btn:hover:enabled {
  transform: translateY(-1px);
  filter: brightness(1.08);
}
.tm11-footer-btn:disabled {
  opacity: 0.45;
  cursor: default;
}
.tm11-footer-btn.sleep {
  color: #EDF4FF;
  background: linear-gradient(180deg, #2B3F66 0%, #1A2844 100%);
  border: 1px solid rgba(168, 194, 240, 0.72);
}
.tm11-footer-btn.next-month {
  color: #FFF7EA;
  background: linear-gradient(180deg, #B82C22 0%, #7E1710 100%);
  border: 1px solid #ECC97B;
  box-shadow: 0 3px 12px rgba(154, 34, 24, 0.45);
}

/* ==================== MODALS (PARTNER PICKER / SUMMON / EDICT / DREAM) ==================== */
.tm11-popover-backdrop {
  position: fixed;
  inset: 0;
  z-index: 80;
  background: rgba(8, 6, 5, 0.62);
  backdrop-filter: blur(5px);
  display: grid;
  place-items: center;
  padding: 18px;
}
.tm11-popover-card {
  position: relative;
  width: min(580px, 92vw);
  max-height: 82vh;
  display: flex;
  flex-direction: column;
  gap: 11px;
  padding: 16px 18px;
  background: linear-gradient(168deg, rgba(22, 17, 13, 0.97) 0%, rgba(13, 10, 8, 0.98) 100%);
  border: 1.5px solid #D4AE62;
  box-shadow: 0 22px 54px rgba(0, 0, 0, 0.82);
  border-radius: 7px;
  color: #FAF2E4;
}
.tm11-modal-title {
  font-family: var(--tm-display, "KaiTi", "STKaiti", serif);
  font-size: 20px;
  font-weight: 700;
  color: #FCE9C0;
  line-height: 1.25;
}
.tm11-modal-sub {
  font-size: 12.5px;
  color: #D2C09E;
  margin-top: 2px;
}
.tm11-popover-grid {
  overflow-y: auto;
  display: grid;
  grid-template-columns: repeat(2, minmax(0, 1fr));
  gap: 8px;
}
.tm11-slip-choice {
  display: flex;
  align-items: center;
  gap: 9px;
  text-align: left;
  padding: 8px 10px;
  font-family: inherit;
  color: #FAF2E4;
  background: rgba(34, 48, 44, 0.48);
  border: 1px solid rgba(138, 192, 172, 0.42);
  border-left: 4px solid #62AA91;
  border-radius: 5px;
  cursor: pointer;
  transition: all 0.14s ease;
}
.tm11-slip-choice:hover,
.tm11-slip-choice.selected {
  background: rgba(142, 34, 26, 0.56);
  border-color: #EBC878;
  border-left-color: #F4CE7C;
}
.tm11-slip-avatar {
  width: 40px;
  height: 46px;
  flex: none;
  border-radius: 4px;
  overflow: hidden;
  border: 1px solid rgba(216, 178, 104, 0.62);
  background: #231C15;
}
.tm11-slip-avatar img {
  width: 100%;
  height: 100%;
  object-fit: cover;
  object-position: top center;
}
.tm11-modal-input {
  width: 100%;
  padding: 9px 12px;
  font-family: inherit;
  font-size: 13.5px;
  color: #FFF8EC;
  background: rgba(255, 244, 222, 0.1);
  border: 1px solid rgba(216, 178, 104, 0.62);
  border-radius: 5px;
  outline: none;
}
.tm11-modal-input:focus {
  border-color: #F6D88C;
  background: rgba(255, 244, 222, 0.14);
}
.tm11-modal-input::placeholder {
  color: #C7B698;
}
.tm11-edict-textarea {
  width: 100%;
  min-height: 86px;
  padding: 10px 12px;
  font-family: inherit;
  font-size: 14px;
  line-height: 1.6;
  color: #FFF8EC;
  background: rgba(255, 244, 222, 0.1);
  border: 1px solid rgba(216, 178, 104, 0.64);
  border-radius: 5px;
  outline: none;
  resize: vertical;
}
.tm11-edict-textarea:focus {
  border-color: #F6D88C;
}
.tm11-edict-textarea::placeholder {
  color: #C7B698;
}
.tm11-hint-chip {
  font-family: inherit;
  font-size: 12px;
  font-weight: 500;
  padding: 4px 10px;
  border-radius: 999px;
  color: #F2DFBA;
  background: rgba(44, 34, 24, 0.85);
  border: 1px solid rgba(206, 170, 98, 0.42);
  cursor: pointer;
}
.tm11-hint-chip:hover {
  border-color: #F2CE80;
  color: #FFF9EE;
}
.tm11-dream-scroll {
  position: relative;
  width: min(600px, 92vw);
  max-height: 82vh;
  overflow-y: auto;
  padding: 22px 24px;
  background: linear-gradient(168deg, rgba(16, 22, 36, 0.97) 0%, rgba(14, 14, 24, 0.98) 62%, rgba(20, 15, 14, 0.97) 100%);
  border: 1.5px solid #D8B468;
  box-shadow: 0 26px 64px rgba(0, 0, 0, 0.85);
  border-radius: 7px;
  color: #F5ECD8;
}
.tm12-tone-slip {
  font-family: inherit;
  font-size: 12.5px;
  font-weight: 600;
  padding: 5px 11px;
  border-radius: 4px;
  border: 1px solid rgba(206, 170, 98, 0.42);
  background: rgba(28, 22, 17, 0.86);
  color: #D8C8AA;
  cursor: pointer;
  white-space: nowrap;
}
.tm12-tone-slip.active {
  background: linear-gradient(180deg, #A8281E 0%, #741610 100%);
  border-color: #ECC878;
  color: #FFF6E6;
}
.tm12-speak-seal {
  flex-shrink: 0;
  font-family: inherit;
  font-size: 13.5px;
  font-weight: 700;
  letter-spacing: 0.08em;
  padding: 7px 16px;
  color: #FFF7EA;
  background: linear-gradient(180deg, #B52C22 0%, #811711 100%);
  border: 1.5px solid #E4BE74;
  border-radius: 5px;
  cursor: pointer;
  white-space: nowrap;
}
.tm12-speak-seal:hover:enabled {
  filter: brightness(1.1);
}
.tm12-speak-seal:disabled {
  opacity: 0.45;
  cursor: default;
}
.tm12-ai-crest {
  display: inline-flex;
  align-items: center;
  gap: 4px;
  padding: 3px 10px;
  border-radius: 999px;
  font-size: 12px;
  font-weight: 700;
  color: #FCE6AD;
  background: linear-gradient(90deg, rgba(146, 94, 24, 0.56), rgba(70, 44, 18, 0.72));
  border: 1px solid rgba(238, 198, 114, 0.72);
  white-space: nowrap;
}

/* ==================== SCREEN 12: MINIMALIST SONG-MING STORY SCROLL THEATER ==================== */
.tm12-minimal-shell {
  position: relative;
  z-index: 16;
  flex: 1;
  min-height: 0;
  width: 100%;
  height: 100%;
  display: grid;
  grid-template-columns: minmax(260px, 42%) minmax(0, 1fr);
  align-items: stretch;
  gap: 14px;
  padding: 16px 20px;
}
.tm12-stage-left {
  position: relative;
  display: flex;
  flex-direction: column;
  justify-content: space-between;
  pointer-events: none;
  min-width: 0;
  min-height: 0;
}
.tm12-stage-plaque {
  align-self: flex-start;
  pointer-events: auto;
  display: inline-flex;
  align-items: center;
  gap: 8px;
  padding: 6px 14px;
  background: rgba(18, 13, 10, 0.84);
  backdrop-filter: blur(8px);
  border: 1px solid rgba(212, 174, 98, 0.58);
  border-radius: 5px;
  color: #FAF0DC;
  font-size: 14px;
  font-weight: 700;
  box-shadow: 0 6px 18px rgba(0, 0, 0, 0.45);
}
.tm12-stage-figure {
  position: absolute;
  left: 50%;
  bottom: -16px;
  transform: translateX(-50%);
  height: 92%;
  max-width: 100%;
  display: flex;
  align-items: flex-end;
  justify-content: center;
  pointer-events: none;
}
.tm12-sprite-standalone {
  height: 100%;
  width: auto;
  max-width: 42vw;
  object-fit: contain;
  object-position: bottom center;
  display: block;
  user-select: none;
  filter: drop-shadow(0 18px 34px rgba(0, 0, 0, 0.65)) drop-shadow(0 0 20px rgba(235, 192, 114, 0.16));
}
.tm12-stage-footplate {
  position: relative;
  z-index: 4;
  align-self: flex-start;
  display: flex;
  flex-direction: column;
  gap: 3px;
  padding: 8px 14px;
  background: linear-gradient(155deg, rgba(16, 12, 9, 0.88) 0%, rgba(16, 12, 9, 0.7) 100%);
  backdrop-filter: blur(6px);
  border-left: 3px solid #C63428;
  border-radius: 4px;
  color: #FAF2E4;
  box-shadow: 0 6px 20px rgba(0, 0, 0, 0.45);
}
.tm12-footplate-top {
  display: flex;
  align-items: center;
  gap: 8px;
}
.tm12-footplate-name {
  font-family: var(--tm-display, "KaiTi", "STKaiti", serif);
  font-size: 20px;
  font-weight: 700;
  color: #FFF6E6;
  line-height: 1.2;
}
.tm12-footplate-mood {
  font-size: 12px;
  font-weight: 600;
  padding: 2px 8px;
  border-radius: 999px;
  background: rgba(168, 42, 32, 0.8);
  border: 1px solid rgba(232, 192, 114, 0.62);
  color: #FFF3E0;
}
.tm12-footplate-meta {
  font-size: 12.5px;
  color: #DED0B4;
}

/* Right Column: Song-Ming Xuan-Paper Story Scroll */
.tm12-scroll-book {
  position: relative;
  z-index: 22;
  display: flex;
  flex-direction: column;
  min-width: 0;
  min-height: 0;
  background: linear-gradient(180deg, #1E3239 0%, #15252B 100%);
  border: 1.5px solid #C8A45D;
  border-radius: 6px;
  padding: 9px 11px;
  box-shadow: 0 20px 46px rgba(0, 0, 0, 0.64), inset 0 0 0 1px rgba(242, 212, 146, 0.25);
  animation: tm12-stage-enter 0.18s ease;
}
.tm12-scroll-book::before,
.tm12-scroll-book::after {
  content: '';
  position: absolute;
  left: -6px;
  right: -6px;
  height: 7px;
  border-radius: 4px;
  background: linear-gradient(180deg, #C7A35B 0%, #7C5C2A 55%, #553D1A 100%);
  border: 1px solid rgba(255, 232, 178, 0.42);
  pointer-events: none;
}
.tm12-scroll-book::before { top: -4px; }
.tm12-scroll-book::after { bottom: -4px; }

.tm12-scroll-paper {
  flex: 1;
  min-height: 0;
  display: flex;
  flex-direction: column;
  background:
    radial-gradient(circle at 86% 12%, rgba(204, 166, 98, 0.14), transparent 44%),
    linear-gradient(180deg, #F9F3E6 0%, #F2E8D2 56%, #ECE2CB 100%);
  border: 1px solid rgba(158, 34, 27, 0.3);
  border-radius: 3px;
  color: #221911;
  overflow: hidden;
}
.tm12-scroll-head {
  flex: none;
  display: flex;
  align-items: center;
  justify-content: space-between;
  gap: 10px;
  padding: 10px 16px 9px;
  border-bottom: 1px solid rgba(138, 108, 62, 0.3);
}
.tm12-scroll-title {
  display: flex;
  align-items: center;
  gap: 8px;
  min-width: 0;
  flex-wrap: wrap;
}
.tm12-scroll-title strong {
  font-size: 16px;
  font-weight: 700;
  color: #221911;
  white-space: nowrap;
}
.tm12-status-badge {
  display: inline-flex;
  align-items: center;
  gap: 4px;
  padding: 2px 9px;
  border-radius: 999px;
  font-family: inherit;
  font-size: 11.5px;
  font-weight: 700;
  white-space: nowrap;
}
.tm12-status-badge.llm {
  background: rgba(34, 102, 86, 0.14);
  border: 1px solid rgba(36, 114, 94, 0.45);
  color: #1B5B4B;
}
.tm12-status-badge.fallback {
  background: rgba(188, 112, 18, 0.16);
  border: 1px solid rgba(188, 112, 18, 0.56);
  color: #8E4B0A;
  cursor: pointer;
}
.tm12-status-badge.fallback:hover:enabled {
  background: rgba(188, 112, 18, 0.28);
}
.tm12-fallback-banner {
  flex: none;
  margin: 8px 16px 0;
  padding: 7px 11px;
  background: rgba(196, 122, 24, 0.13);
  border: 1px solid rgba(186, 112, 20, 0.42);
  border-left: 3px solid #B86B14;
  border-radius: 4px;
  font-size: 12px;
  line-height: 1.5;
  color: #6B3C0C;
  display: flex;
  align-items: center;
  justify-content: space-between;
  gap: 10px;
}
.tm12-impact-strip {
  display: flex;
  align-items: center;
  flex-wrap: wrap;
  gap: 6px;
  padding-top: 3px;
}
.tm12-impact-pill {
  display: inline-flex;
  align-items: center;
  gap: 3px;
  padding: 2px 9px;
  border-radius: 999px;
  font-size: 11.5px;
  font-weight: 700;
  letter-spacing: 0.02em;
}
.tm12-impact-pill.jade {
  background: rgba(30, 108, 88, 0.13);
  border: 1px solid rgba(34, 116, 94, 0.42);
  color: #165445;
}
.tm12-impact-pill.gold {
  background: rgba(176, 124, 34, 0.15);
  border: 1px solid rgba(176, 124, 34, 0.45);
  color: #6E470A;
}
.tm12-impact-pill.crimson {
  background: rgba(164, 34, 27, 0.12);
  border: 1px solid rgba(164, 34, 27, 0.42);
  color: #8E1B14;
}
.tm12-scroll-head-actions {
  display: flex;
  align-items: center;
  gap: 6px;
  flex-shrink: 0;
}
.tm12-paper-link {
  font-family: inherit;
  font-size: 12.5px;
  font-weight: 600;
  padding: 4px 10px;
  color: #4D3721;
  background: rgba(255, 252, 244, 0.76);
  border: 1px solid rgba(138, 108, 62, 0.45);
  border-radius: 4px;
  cursor: pointer;
  white-space: nowrap;
  transition: all 0.14s ease;
}
.tm12-paper-link:hover:enabled,
.tm12-paper-link.active {
  color: #8E1F18;
  border-color: #9E221B;
  background: rgba(158, 34, 27, 0.09);
}
.tm12-paper-exit {
  font-family: inherit;
  font-size: 13px;
  font-weight: 700;
  padding: 4px 12px;
  color: #FFF6E8;
  background: linear-gradient(180deg, #B22A20 0%, #801811 100%);
  border: 1px solid #C89B54;
  border-radius: 4px;
  cursor: pointer;
  white-space: nowrap;
}
.tm12-paper-exit:hover:enabled {
  filter: brightness(1.08);
}

.tm12-inline-insight {
  flex: none;
  margin: 8px 16px 0;
  padding: 8px 12px;
  background: rgba(158, 34, 27, 0.07);
  border-left: 3px solid #9E221B;
  border-radius: 2px;
  font-size: 13px;
  line-height: 1.6;
  color: #6B231A;
  display: flex;
  align-items: center;
  justify-content: space-between;
  gap: 10px;
}
.tm12-story-stream {
  flex: 1;
  min-height: 0;
  overflow-y: auto;
  padding: 14px 18px;
  display: flex;
  flex-direction: column;
  gap: 14px;
}
.tm12-story-turn {
  display: flex;
  flex-direction: column;
  gap: 7px;
}
.tm12-story-turn + .tm12-story-turn {
  padding-top: 13px;
  border-top: 1px dashed rgba(138, 108, 62, 0.3);
}
.tm12-emperor-quote {
  align-self: flex-end;
  max-width: 88%;
  padding: 7px 12px;
  background: rgba(158, 34, 27, 0.09);
  border-right: 3px solid #9E221B;
  border-radius: 3px;
  font-size: 14px;
  font-weight: 500;
  line-height: 1.65;
  color: #4A1F18;
}
.tm12-prose-stage {
  font-family: var(--tm-display, "KaiTi", "STKaiti", serif);
  font-size: 14px;
  line-height: 1.55;
  color: #7D5E38;
}
.tm12-prose-body {
  font-size: 15px;
  line-height: 1.85;
  color: #221911;
  letter-spacing: 0.03em;
  white-space: pre-line;
}
.tm12-micro-tools {
  display: flex;
  align-items: center;
  justify-content: space-between;
  gap: 10px;
  padding-top: 4px;
}
.tm12-micro-group {
  display: flex;
  align-items: center;
  gap: 10px;
  flex-wrap: wrap;
}
.tm12-micro-btn {
  font-family: inherit;
  font-size: 12.5px;
  font-weight: 600;
  padding: 2px 5px;
  background: transparent;
  border: none;
  color: #745A3A;
  cursor: pointer;
}
.tm12-micro-btn:hover:enabled {
  color: #9E221B;
}
.tm12-micro-btn:disabled {
  opacity: 0.42;
  cursor: default;
}
.tm12-paper-edit {
  width: 100%;
  min-height: 125px;
  padding: 10px 12px;
  font-family: inherit;
  font-size: 14.5px;
  line-height: 1.75;
  color: #221911;
  background: #FFFDF7;
  border: 1px solid rgba(158, 34, 27, 0.45);
  border-radius: 4px;
  resize: vertical;
}
.tm12-compose-bar {
  flex: none;
  display: flex;
  align-items: center;
  gap: 8px;
  padding: 10px 16px;
  border-top: 1px solid rgba(138, 108, 62, 0.32);
  background: rgba(235, 224, 198, 0.62);
}
.tm12-compose-input {
  flex: 1;
  min-width: 0;
  padding: 9px 12px;
  font-family: inherit;
  font-size: 14px;
  color: #221911;
  background: #FFFDF8;
  border: 1px solid rgba(138, 108, 62, 0.54);
  border-radius: 4px;
  outline: none;
}
.tm12-compose-input:focus {
  border-color: #9E221B;
}
.tm12-compose-input::placeholder {
  color: #857056;
}
.tm12-compose-send {
  flex-shrink: 0;
  font-family: inherit;
  font-size: 14px;
  font-weight: 700;
  letter-spacing: 0.08em;
  padding: 8px 18px;
  color: #FFF6E8;
  background: linear-gradient(180deg, #B52C22 0%, #831912 100%);
  border: 1px solid #C89B54;
  border-radius: 4px;
  cursor: pointer;
}
.tm12-compose-send:hover:enabled {
  filter: brightness(1.08);
}
.tm12-compose-send:disabled {
  opacity: 0.45;
  cursor: default;
}

@media (max-width: 1120px) {
  .tm11-stage-grid {
    grid-template-columns: minmax(256px, 276px) minmax(0, 1fr);
    gap: 10px;
    padding: 9px 10px;
  }
  .tm11-hall-grid,
  .tm11-venue-grid {
    grid-template-columns: repeat(2, minmax(0, 1fr));
  }
  .tm11-roam-hero-row {
    grid-template-columns: 1fr;
  }
  .tm12-minimal-shell {
    grid-template-columns: minmax(210px, 38%) minmax(0, 1fr);
    padding: 12px 14px;
  }
}
@media (prefers-reduced-motion: reduce) {
  .tm11-ember-dot,
  .tm11-resume-lantern {
    animation: none !important;
  }
}
`;

export function createEmperorLifeScreens({
  React,
  primitives = {},
  atmosphereFx = null,
  resolveAssetUrl = () => '',
  playSfx = () => {},
  triggerSealFx = () => {},
  resolvePortrait = null,
}) {
  if (!React || typeof React.createElement !== 'function') {
    throw new Error('createEmperorLifeScreens requires { React }');
  }

  const h = React.createElement;
  const LanternFx = atmosphereFx?.LanternEmbersOverlay || null;
  const SnowFx = atmosphereFx?.SnowfallOverlay || null;
  const SmokeFx = atmosphereFx?.IncenseSmokeOverlay || atmosphereFx?.IncenseSmokeFx || null;
  const ExternalCorners = atmosphereFx?.SongMingFrameCorners || null;
  const StageAura = atmosphereFx?.StageSpriteAura || null;

  function resolveArt(keyOrFile, propResolver) {
    const fn = typeof propResolver === 'function' ? propResolver : resolveAssetUrl;
    const clean = emperorLifeNormalizeAsset(keyOrFile);
    if (!clean || typeof fn !== 'function') return '';
    try {
      return fn(clean) || '';
    } catch {
      return '';
    }
  }

  function resolveSpriteArt(personOrKey, propResolver) {
    const file =
      typeof resolveSpriteFile === 'function'
        ? resolveSpriteFile(personOrKey)
        : 'sprite_elder_cabinet.webp';
    return resolveArt(file, propResolver);
  }

  function resolvePersonPortrait(personOrKey, propResolver) {
    if (!personOrKey) return '';
    if (typeof personOrKey === 'string' && /\.(?:jpe?g|png|webp)$/i.test(personOrKey)) {
      return resolveArt(personOrKey, propResolver);
    }
    const resolver = typeof resolvePortrait === 'function' ? resolvePortrait : resolvePortraitFile;
    const file = typeof resolver === 'function' ? resolver(personOrKey) : 'portrait_elder_cabinet.jpg';
    return resolveArt(file, propResolver);
  }

  function fireSfx(kind, props) {
    const fn = typeof props?.playSfx === 'function' ? props.playSfx : playSfx;
    try {
      fn?.(kind);
    } catch {
      // Headless safe
    }
  }

  function fireSeal(text, props) {
    const fn = props?.triggerSealFx || props?.onTriggerSeal || triggerSealFx;
    try {
      fn?.(text);
    } catch {
      // Headless safe
    }
  }

  function emitIntent(intent, props) {
    const fn = props?.dispatchIntent || props?.onIntent;
    if (typeof fn === 'function') {
      return fn(intent);
    }
    return Promise.resolve(false);
  }

  function goToScreen(screenId, props, focus = null) {
    const fn = props?.navigate || props?.onNavigate;
    if (typeof fn === 'function') {
      fn(screenId, focus);
    }
  }

  function getAfterCourtScreenId() {
    return V4_SCREENS.AFTER_COURT || V4_SCREENS.AFTER_COURT_PALACE || 'after_court';
  }

  function getAiTheaterScreenId() {
    return V4_SCREENS.AI_THEATER || V4_SCREENS.AI_DRAMA_THEATER || 'ai_theater';
  }

  function getMapScreenId() {
    return V4_SCREENS.INK_MAP || '01_ink_mountain_river_map';
  }

  function renderFrameCorners() {
    if (typeof ExternalCorners === 'function') {
      return h(ExternalCorners, { color: '#D4AC60', size: 15, inset: 4, strokeWidth: 1.25, opacity: 0.72, variant: 'huiwen' });
    }
    const cornerSvg = pos =>
      h(
        'svg',
        {
          key: pos,
          className: `tm11-huiwen-c ${pos}`,
          viewBox: '0 0 20 20',
          fill: 'none',
          'aria-hidden': 'true',
        },
        h('path', {
          d: 'M1 19V1H19M5 15V5H15M9 11V9H11',
          stroke: '#D8B165',
          strokeWidth: '1.3',
          strokeLinecap: 'square',
        })
      );
    return h(
      'div',
      { className: 'tm11-huiwen-corners', 'aria-hidden': 'true' },
      cornerSvg('tl'),
      cornerSvg('tr'),
      cornerSvg('bl'),
      cornerSvg('br')
    );
  }

  function renderLanternEmbers(density = 14, mode = 'mixed') {
    if (typeof LanternFx === 'function') {
      return h(LanternFx, { mode, density, intensity: 0.8 });
    }
    return h(
      'div',
      { className: 'tm11-ember-layer', 'aria-hidden': 'true' },
      EMPEROR_LIFE_FALLBACK_EMBERS.slice(0, density).map(em =>
        h('span', {
          key: em.id,
          className: 'tm11-ember-dot',
          style: {
            left: `${em.leftPct}%`,
            top: `${em.topPct}%`,
            width: `${em.sizePx}px`,
            height: `${em.sizePx}px`,
            animationDuration: `${em.durSec}s`,
            animationDelay: `${em.delaySec}s`,
          },
        })
      )
    );
  }

  function FullBleedBackdrop({ primaryFile, fallbackFile = 'bg_11_after_court_palace.jpg', className, propResolver }) {
    const [useFallback, setUseFallback] = React.useState(false);
    React.useEffect(() => {
      setUseFallback(false);
    }, [primaryFile]);

    const chosenFile = useFallback && fallbackFile ? fallbackFile : primaryFile || fallbackFile;
    const src = resolveArt(chosenFile, propResolver);
    if (!src) return null;

    return h('img', {
      className,
      src,
      alt: '',
      'aria-hidden': 'true',
      onError: () => {
        if (!useFallback && fallbackFile && fallbackFile !== primaryFile) {
          setUseFallback(true);
        }
      },
    });
  }

  // =========================================================================
  // SCREEN 11: 「紫禁皇城 · 皇帝成长计划式主界面」(`AfterCourtPalaceScreen`)
  // =========================================================================
  function AfterCourtPalaceScreen(props) {
    const { data, busy = false } = props;
    const ev = emperorLifeNormalizeView(data);
    const cal = data?.calendar || {};
    const dynastyName = String(cal.dynastyName || data?.dynastyName || '大明');
    const dynastySealText = dynastyName.slice(0, 2);
    const topDateLabel = emperorLifeFormatTopDate(cal, ev.weekOfMonth, ev.periodLabel);

    const ministers = Object.values(data?.courtView?.ministers || {});
    const activeMinisters = ministers.filter(m => m.officeId);
    const ministerList = activeMinisters.length > 0 ? activeMinisters : ministers;
    const consorts = Object.values(data?.haremView?.consorts || {});

    const defaultMinister =
      ministerList.find(m => m.id === 'm_yuan_chonghuan') ||
      ministerList.find(m => m.id === 'm_han_kuang') ||
      ministerList[0] ||
      null;
    const defaultConsort =
      consorts.find(c => c.rankId === 'empress') || consorts[0] || null;

    const [hubTab, setHubTab] = React.useState('governance'); // 'governance' | 'inner' | 'roam'
    const [leftTab, setLeftTab] = React.useState('todo'); // 'todo' | 'talents' | 'memory'
    const [selectedMinisterId, setSelectedMinisterId] = React.useState(defaultMinister?.id || '');
    const [selectedConsortId, setSelectedConsortId] = React.useState(defaultConsort?.id || '');
    const [pickerState, setPickerState] = React.useState(null); // { kind: 'minister'|'consort', venueId: string } | null
    const [summonOpen, setSummonOpen] = React.useState(false);
    const [summonTab, setSummonTab] = React.useState('minister'); // 'minister' | 'consort' | 'folk'
    const [summonTopic, setSummonTopic] = React.useState('');
    const [edictModalOpen, setEdictModalOpen] = React.useState(false);
    const [edictDraft, setEdictDraft] = React.useState('');
    const [edictPreview, setEdictPreview] = React.useState(null);
    const [sysMenuOpen, setSysMenuOpen] = React.useState(false);
    const [dreamModalOpen, setDreamModalOpen] = React.useState(false);
    const [localNotice, setLocalNotice] = React.useState('');

    React.useEffect(() => {
      if (!selectedMinisterId && defaultMinister?.id) setSelectedMinisterId(defaultMinister.id);
    }, [defaultMinister?.id, selectedMinisterId]);

    React.useEffect(() => {
      if (!selectedConsortId && defaultConsort?.id) setSelectedConsortId(defaultConsort.id);
    }, [defaultConsort?.id, selectedConsortId]);

    const chosenMinister =
      ministerList.find(m => m.id === selectedMinisterId) || defaultMinister || null;
    const chosenConsort =
      consorts.find(c => c.id === selectedConsortId) || defaultConsort || null;

    // Live Empire Stats
    const fis = data?.fiscalView || {};
    const treasuryReported = Number(fis.treasuryReported);
    const granaryReported = Number(fis.granaryReported);
    const popularMorale =
      typeof computePopularMorale === 'function'
        ? computePopularMorale(data?.strataView?.psiEstimate)
        : 50;
    const armyMorale =
      typeof computeArmyMorale === 'function' ? computeArmyMorale(data?.militaryView) : 55;
    const imperialAura = Math.round((Number(ev.prestige || 50) + Number(ev.dread || 50)) / 2);

    const pendingMemCount = Array.isArray(data?.courtView?.pendingMemorials)
      ? data.courtView.pendingMemorials.length
      : 0;
    const garrisonArr = Object.values(data?.militaryView?.garrisons || {});
    const crisisCount = garrisonArr.filter(
      g =>
        Number(g?.arrearsMonths || 0) >= 3 ||
        Number(g?.supplyDays ?? 45) < 20 ||
        Number(g?.morale ?? 60) < 40
    ).length;
    const pregnantConsort = consorts.find(c => Number(c?.pregnancyMonths || 0) > 0) || null;
    const jealousConsort =
      consorts
        .filter(c => Number(c?.jealousy || 0) >= 60 && !c?.confined)
        .sort((a, b) => Number(b.jealousy || 0) - Number(a.jealousy || 0))[0] || null;
    const agentsTotal = Number(data?.espionageView?.agentsTotal ?? 0);
    const vassalCount = Number(data?.diplomacyView?.empireSphereStats?.vassalCount ?? 0);
    const encounterRemaining =
      typeof data?.encounterQuota?.remaining === 'number' ? data.encounterQuota.remaining : null;
    const todayActionCount = Math.max(ev.dailyLog.length, ev.doneVenueIds.length);

    const activeThreads = ev.foreshadowThreads.filter(t => !t.resolved);
    const memoryEntries =
      Array.isArray(ev.rememberedNpcList) && ev.rememberedNpcList.length > 0
        ? ev.rememberedNpcList.map(mem => ({
            personId: mem.id || mem.personId || mem.name,
            name: mem.name || '故人',
            role: mem.title || mem.role || '朝野故交',
            kind: mem.kind || 'minister',
            impression: mem.impression || '心存敬畏',
            trust: mem.trust,
            fear: mem.fear,
            quote: Array.isArray(mem.rememberedQuotes)
              ? mem.rememberedQuotes[mem.rememberedQuotes.length - 1]
              : mem.latestQuote || '',
            lastTopic: mem.lastTopic || '',
          }))
        : Object.entries(ev.npcMemories || {}).map(([personId, mem]) => {
            const mObj = data?.courtView?.ministers?.[personId];
            const cObj = data?.haremView?.consorts?.[personId];
            return {
              personId,
              name: mem?.name || mObj?.name || cObj?.name || '故人',
              role: mObj?.officeTitle || cObj?.title || mem?.title || mem?.role || '朝野故交',
              kind: cObj ? 'consort' : mObj ? 'minister' : 'folk',
              impression: mem?.impression || '心存敬畏',
              trust: mem?.trust,
              fear: mem?.fear,
              quote: Array.isArray(mem?.rememberedQuotes)
                ? mem.rememberedQuotes[mem.rememberedQuotes.length - 1]
                : '',
              lastTopic: mem?.lastTopic || '',
            };
          });

    const emperorSpriteUrl = resolveSpriteArt('emperor', props.resolveAssetUrl);
    const emperorPortraitUrl = emperorSpriteUrl || resolveArt('portrait_emperor_young.jpg', props.resolveAssetUrl);
    const hasUnfinishedScene = Boolean(ev.activeScene && !ev.activeScene.concluded);
    const doneSet = new Set(ev.doneVenueIds || []);

    // Handlers
    async function handleAdvanceShichen() {
      if (busy) return;
      setLocalNotice('');
      fireSfx('lantern', props);
      const res = await emitIntent(createPlayerIntent('ADVANCE_SHICHEN', {}), props);
      if (res === false) {
        const nextIdx = (ev.phaseIndex + 1) % EMPEROR_LIFE_DAY_PHASES.length;
        const nextPhase = EMPEROR_LIFE_DAY_PHASES[nextIdx];
        if (nextPhase) {
          await emitIntent(createPlayerIntent('SET_DAY_PHASE', { phase: nextPhase.id }), props);
        }
      }
    }

    function handleOpenWorldMap(mapMode = 'china') {
      if (busy) return;
      fireSfx('scroll', props);
      setSysMenuOpen(false);
      goToScreen(getMapScreenId(), props, { mapMode });
    }

    async function handleTriggerEncounter() {
      if (busy) return;
      setLocalNotice('');
      fireSfx('whisper', props);
      if (typeof props.onTriggerEncounter === 'function') {
        props.onTriggerEncounter();
        return;
      }
      await emitIntent(createPlayerIntent('TRIGGER_RANDOM_ENCOUNTER', {}), props);
    }

    async function handleSkipCourtToHarem() {
      if (busy) return;
      setLocalNotice('');
      fireSfx('lantern', props);
      fireSeal('罢朝入宫', props);
      const res = await emitIntent(
        createPlayerIntent('SKIP_COURT_INDULGE', {
          destination: 'harem',
          partnerId: chosenConsort?.id || undefined,
          partnerName: chosenConsort?.name || undefined,
          openScene: true,
        }),
        props
      );
      if (res !== false) {
        goToScreen(getAiTheaterScreenId(), props, { venueId: 'harem_night' });
        return;
      }
      const haremVenue = ev.venues.find(v => v.id === 'harem_night');
      if (haremVenue) {
        await handleStartVenue(
          haremVenue,
          chosenConsort ? { kind: 'consort', id: chosenConsort.id, name: chosenConsort.name } : null
        );
      }
    }

    async function handleStartVenue(venue, overrideTarget = null) {
      if (busy || !venue) return;
      setLocalNotice('');
      const cost = Number(venue.energyCost ?? 1);
      if (ev.energy < cost && cost > 0) {
        setLocalNotice('本周精力已略显不足，您仍可随心移驾，或点击右下角「安寝 · 推进一周」恢复精力。');
      }

      const payload = { venueId: venue.id };
      if (overrideTarget) {
        payload.partnerKind = overrideTarget.kind;
        payload.partnerId = overrideTarget.id;
        payload.partnerName = overrideTarget.name;
        if (overrideTarget.topic) payload.customTopic = overrideTarget.topic;
      } else if (venue.pickerKind === 'minister' && chosenMinister) {
        payload.partnerKind = 'minister';
        payload.partnerId = chosenMinister.id;
        payload.partnerName = chosenMinister.name;
      } else if (venue.pickerKind === 'consort' && chosenConsort) {
        payload.partnerKind = 'consort';
        payload.partnerId = chosenConsort.id;
        payload.partnerName = chosenConsort.name;
      }

      fireSfx(venue.sfx || 'lantern', props);
      const res = await emitIntent(createPlayerIntent('START_AFTER_COURT_SCENE', payload), props);
      if (res !== false) {
        setSummonOpen(false);
        setPickerState(null);
        goToScreen(getAiTheaterScreenId(), props, { venueId: venue.id });
      }
    }

    async function handleSleepAndDream() {
      if (busy) return;
      setLocalNotice('');
      fireSfx('bell', props);
      fireSeal('安寝入梦', props);
      const res = await emitIntent(createPlayerIntent('SLEEP_END_DAY', {}), props);
      if (res === false) {
        await emitIntent(createPlayerIntent('SET_DAY_PHASE', { phase: 'dawn_wake' }), props);
      }
    }

    async function handleEndMonth() {
      if (busy) return;
      setLocalNotice('');
      fireSfx('bell', props);
      if (typeof props.onEndMonth === 'function') {
        props.onEndMonth();
        return;
      }
      await emitIntent(createPlayerIntent('END_MONTH', {}), props);
    }

    async function handleSubmitFreeformEdict(e) {
      if (e && typeof e.preventDefault === 'function') e.preventDefault();
      const trimmed = edictDraft.trim();
      if (!trimmed || busy) return;
      fireSfx('seal', props);
      fireSeal('御笔颁旨', props);
      const res = await emitIntent(createPlayerIntent('FREEFORM_EDICT', { text: trimmed }), props);
      if (res !== false) {
        setEdictDraft('');
        setEdictPreview(null);
        setEdictModalOpen(false);
      }
    }

    async function handlePreviewEdict() {
      const trimmed = edictDraft.trim();
      if (!trimmed || typeof props.onPreviewFreeform !== 'function') return;
      try {
        const res = await props.onPreviewFreeform(trimmed);
        setEdictPreview(res || null);
      } catch {
        setEdictPreview(null);
      }
    }

    const govMode = data?.courtView?.governanceMode || 'personal';
    const govBadge =
      govMode === 'chancellor'
        ? '首辅代政中'
        : govMode === 'eunuch'
          ? '司礼代批中'
          : '天子亲政';

    // 9 Illustrated Governance Halls for Tab 1 (紫禁理政)
    const governanceHalls = [
      {
        id: 'hall_debate',
        title: '奉天殿 · 早朝听政',
        desc: '临轩受百官劝谏、御前自由宣谕、当廷批奏与六部司务',
        seal: '朝',
        art: 'bg_22_forbidden_city_hall.jpg',
        badge: govBadge,
        badgeTone: govMode === 'personal' ? 'normal' : 'alert',
        hasAlert: govMode !== 'personal',
        onClick: () => {
          fireSfx('bell', props);
          goToScreen(V4_SCREENS.COURT_DEBATE || '04_golden_hall_debate_edict', props);
        },
      },
      {
        id: 'hall_memorial',
        title: '乾清宫 · 批阅奏折',
        desc: '横排宣纸清览、御笔手写朱批（AI 自由裁决）',
        seal: '奏',
        art: 'bg_02_imperial_desk.jpg',
        badge: pendingMemCount > 0 ? `待批 ${pendingMemCount} 折` : '案牍清宁',
        badgeTone: pendingMemCount > 0 ? 'alert' : 'jade',
        hasAlert: pendingMemCount > 0,
        onClick: () => {
          fireSfx('scroll', props);
          goToScreen(V4_SCREENS.MEMORIAL_DESK || '02_imperial_memorial_rescript', props);
        },
      },
      {
        id: 'hall_fiscal',
        title: '户部 · 钱粮与国策',
        desc: '调税查账、点亮水墨梅花变法树',
        seal: '财',
        art: 'bg_17_ink_plum_master.jpg',
        badge: Number.isFinite(treasuryReported) ? formatSilverWan(treasuryReported) : '太仓度支',
        badgeTone: Number.isFinite(treasuryReported) && treasuryReported < 600000 ? 'alert' : 'normal',
        hasAlert: Number.isFinite(treasuryReported) && treasuryReported < 600000,
        onClick: () => {
          fireSfx('abacus', props);
          goToScreen(V4_SCREENS.PLUM_REFORM || '05_plum_tree_fiscal_abacus', props);
        },
      },
      {
        id: 'hall_war',
        title: '兵部 · 天下战事',
        desc: '可缩放战事沙盘、运粮犒军、征讨四方',
        seal: '兵',
        art: 'bg_09_frontier_war_scroll.jpg',
        badge: crisisCount > 0 ? `${crisisCount} 处告警` : `军心 ${armyMorale}`,
        badgeTone: crisisCount > 0 ? 'alert' : 'jade',
        hasAlert: crisisCount > 0,
        onClick: () => {
          fireSfx('drum', props);
          goToScreen(V4_SCREENS.FRONTIER_WAR || '09_nine_garrisons_war_scroll', props);
        },
      },
      {
        id: 'hall_harem',
        title: '后宫 · 佳丽与选秀',
        desc: '翻牌侍寝、AI温存聊天、选秀纳新妃',
        seal: '妃',
        art: 'bg_08_kunning_snow.jpg',
        badge: pregnantConsort ? `${pregnantConsort.name}有喜` : `六宫 ${consorts.length} 位`,
        badgeTone: pregnantConsort ? 'normal' : 'jade',
        onClick: () => {
          fireSfx('lantern', props);
          goToScreen(V4_SCREENS.HAREM_JADE || '08_kunning_harem_jade_scroll', props);
        },
      },
      {
        id: 'hall_officials',
        title: '吏部 · 百官与科举',
        desc: '检视内阁六部、科举取士、升降罢免',
        seal: '吏',
        art: 'bg_03_court_palace.jpg',
        badge: `在朝 ${ministerList.length} 臣`,
        badgeTone: 'normal',
        onClick: () => {
          fireSfx('scroll', props);
          goToScreen(V4_SCREENS.COURT_SCROLL || '03_six_ministries_scroll', props);
        },
      },
      {
        id: 'hall_jinyiwei',
        title: '锦衣卫 · 厂卫密探',
        desc: '派密探查贪腐、抄家充库、监听权臣',
        seal: '卫',
        art: 'bg_06_beijing_rubbing.jpg',
        badge: agentsTotal > 0 ? `密探 ${agentsTotal} 员` : '北镇抚司',
        badgeTone: 'normal',
        onClick: () => {
          fireSfx('whisper', props);
          goToScreen(V4_SCREENS.JINYIWEI_WEB || '06_jinyiwei_beijing_web', props);
        },
      },
      {
        id: 'hall_diplomacy',
        title: '鸿胪寺 · 万国邦交',
        desc: '展开坤舆世界图、遣使通商、册封附庸或跨海出征',
        seal: '邦',
        sealTone: 'jade',
        art: 'bg_18_kunyu_world_map.jpg',
        badge: vassalCount > 0 ? `藩属 ${vassalCount} 国` : '坤舆万国',
        badgeTone: 'jade',
        onClick: () => handleOpenWorldMap('world'),
      },
      {
        id: 'hall_chronicle',
        title: '史馆 · 本纪与山河',
        desc: `翻阅${dynastyName}实录、六民民情与史官拟谥`,
        seal: '史',
        art: 'bg_10_chronicle_desk.jpg',
        badge: `民心 ${popularMorale}`,
        badgeTone: popularMorale < 45 ? 'alert' : 'normal',
        hasAlert: popularMorale < 45,
        onClick: () => {
          fireSfx('scroll', props);
          goToScreen(V4_SCREENS.VERITABLE_RECORD || '10_veritable_record_armillary', props);
        },
      },
    ];

    // Partition venues cleanly into Tab 2 (后宫与内廷) & Tab 3 (出宫巡游·京师与外交)
    const innerVenues = ev.venues.filter(v => v.hubGroup !== 'roam');
    const roamVenues = ev.venues.filter(v => v.hubGroup === 'roam');

    // Left-column clickable todo items
    const todoItems = [];
    if (pendingMemCount > 0) {
      todoItems.push({
        id: 'todo_memorial',
        tone: 'urgent',
        text: `📄 御案有 ${pendingMemCount} 道急奏待批`,
        onClick: () => {
          fireSfx('scroll', props);
          goToScreen(V4_SCREENS.MEMORIAL_DESK || '02_imperial_memorial_rescript', props);
        },
      });
    }
    if (crisisCount > 0) {
      todoItems.push({
        id: 'todo_war',
        tone: 'urgent',
        text: `⚔ 战事告急：${crisisCount} 处军镇缺粮欠饷`,
        onClick: () => {
          fireSfx('drum', props);
          goToScreen(V4_SCREENS.FRONTIER_WAR || '09_nine_garrisons_war_scroll', props);
        },
      });
    }
    if (pregnantConsort) {
      todoItems.push({
        id: 'todo_pregnant',
        tone: 'joy',
        text: `🌸 后宫喜讯：${pregnantConsort.name}有孕第${emperorLifeToCnNum(pregnantConsort.pregnancyMonths)}月`,
        onClick: () => {
          fireSfx('lantern', props);
          goToScreen(V4_SCREENS.HAREM_JADE || '08_kunning_harem_jade_scroll', props, { subjectId: pregnantConsort.id });
        },
      });
    } else if (jealousConsort) {
      todoItems.push({
        id: 'todo_jealous',
        tone: 'urgent',
        text: `🌸 后宫风波：${jealousConsort.name}醋意高涨 (${jealousConsort.jealousy})`,
        onClick: () => {
          fireSfx('lantern', props);
          goToScreen(V4_SCREENS.HAREM_JADE || '08_kunning_harem_jade_scroll', props, { subjectId: jealousConsort.id });
        },
      });
    }
    if (Number.isFinite(treasuryReported) && treasuryReported < 600000) {
      todoItems.push({
        id: 'todo_treasury',
        tone: 'urgent',
        text: `💰 国库吃紧：仅余 ${formatSilverWan(treasuryReported)}`,
        onClick: () => {
          fireSfx('abacus', props);
          goToScreen(V4_SCREENS.PLUM_REFORM || '05_plum_tree_fiscal_abacus', props);
        },
      });
    }
    if (todoItems.length === 0) {
      todoItems.push({
        id: 'todo_calm',
        tone: 'normal',
        text: '🏛 前朝清宁：可上朝议政，或出宫巡游散心',
        onClick: () => {
          fireSfx('bell', props);
          goToScreen(V4_SCREENS.COURT_DEBATE || '04_golden_hall_debate_edict', props);
        },
      });
    }

    const isOsFullscreen = Boolean(props.osFullscreen || props.isOsFullscreen);
    const isImmersed = Boolean(props.isImmersed);

    function renderVenueCard(venue) {
      const isVisited = Boolean(venue.visitedThisMonth || doneSet.has(venue.id));
      const isMinisterVenue = venue.pickerKind === 'minister';
      const isConsortVenue = venue.pickerKind === 'consort';
      const pickedPartner = isMinisterVenue ? chosenMinister : isConsortVenue ? chosenConsort : null;
      const costVal = Number(venue.energyCost ?? 1);
      const venueArtUrl = resolveArt(venue.backdropKey || 'bg_11_after_court_palace.jpg', props.resolveAssetUrl);

      return h(
        'div',
        {
          key: venue.id,
          role: 'button',
          tabIndex: busy ? -1 : 0,
          className: 'tm11-venue-card',
          title: `${venue.title}：${venue.effectPreview}`,
          'aria-label': `${venue.title}，${costVal === 0 ? '免精力' : `精力减${costVal}`}`,
          onClick: () => handleStartVenue(venue),
          onKeyDown: e => {
            if (e.key === 'Enter' || e.key === ' ') {
              e.preventDefault();
              handleStartVenue(venue);
            }
          },
        },
        venueArtUrl
          ? h('img', {
              className: 'tm11-card-art-bg',
              src: venueArtUrl,
              alt: '',
              'aria-hidden': 'true',
            })
          : null,
        h('div', { className: 'tm11-card-veil', 'aria-hidden': 'true' }),
        h(
          'div',
          { className: 'tm11-card-layer tm11-card-top' },
          h('span', { className: 'tm11-card-seal' }, venue.sealGlyph || String(venue.title).slice(0, 1)),
          h(
            'div',
            { style: { display: 'flex', alignItems: 'center', gap: '4px', flexWrap: 'wrap', justifyContent: 'flex-end' } },
            costVal === 0
              ? h('span', { className: 'tm11-card-badge jade' }, '免精力')
              : h('span', { className: 'tm11-card-badge' }, `精力 -${costVal}`),
            isVisited ? h('span', { className: 'tm11-card-badge jade' }, '已游') : null
          )
        ),
        h(
          'div',
          { className: 'tm11-card-layer', style: { display: 'flex', flexDirection: 'column', gap: '5px' } },
          h(
            'div',
            null,
            h('div', { className: 'tm11-card-title' }, venue.title),
            h('div', { className: 'tm11-venue-effect' }, venue.effectPreview || venue.subtitle || '')
          ),
          isMinisterVenue || isConsortVenue
            ? h(
                'div',
                {
                  className: 'tm11-green-slip-bar',
                  onClick: e => e.stopPropagation(),
                },
                h(
                  'span',
                  { style: { overflow: 'hidden', textOverflow: 'ellipsis', whiteSpace: 'nowrap' } },
                  pickedPartner ? `陪侍：${pickedPartner.name}` : isMinisterVenue ? '择臣赐酒' : '翻牌宣召'
                ),
                h(
                  'button',
                  {
                    type: 'button',
                    className: 'tm11-green-slip-change',
                    disabled: busy,
                    onClick: e => {
                      e.stopPropagation();
                      fireSfx('scroll', props);
                      setPickerState({ kind: isMinisterVenue ? 'minister' : 'consort', venueId: venue.id });
                    },
                  },
                  '换人'
                )
              )
            : null
        )
      );
    }

    return h(
      'section',
      {
        className: 'tm11-root',
        'aria-label': `${dynastyName}紫禁皇城主界面`,
        onClick: () => {
          if (sysMenuOpen) setSysMenuOpen(false);
        },
      },
      h('style', { 'data-tm-emperor-life': '1' }, EMPEROR_LIFE_THEATER_CSS),

      // Full-bleed Song-Ming Imperial Palace Backdrop
      h(FullBleedBackdrop, {
        primaryFile: ev.phaseMeta.backdropFile || ev.dayPhaseBackdropKey,
        fallbackFile: ev.phaseMeta.fallbackBackdropFile,
        className: `tm11-bg-img ${ev.phaseMeta.toneClass}`,
        propResolver: props.resolveAssetUrl,
      }),
      h('div', { className: 'tm11-bg-vignette', 'aria-hidden': 'true' }),
      renderLanternEmbers(ev.dayPhase === 'palace_night' ? 18 : 12),

      // ==================== ZONE 1: CRISP TOP IMPERIAL BAR ====================
      h(
        'header',
        { className: 'tm11-topbar' },
        // Left: Dynasty Seal + Current Time Pill (with 5 golden dots + subtle advance button)
        h(
          'div',
          { className: 'tm11-topbar-left' },
          h(
            'button',
            {
              type: 'button',
              className: 'tm11-dynasty-seal',
              title: typeof props.onOpenSetup === 'function' ? '点击新开或切换朝代' : dynastyName,
              onClick: () => {
                if (typeof props.onOpenSetup === 'function') {
                  fireSfx('scroll', props);
                  props.onOpenSetup();
                }
              },
            },
            dynastySealText
          ),
          h(
            'div',
            { className: 'tm11-time-pill', title: '每周四重节奏，安寝推进一周，满四周自动进入下月结报' },
            h(
              'span',
              null,
              `${cal.eraName || '崇祯'}${typeof formatEraYearLabel === 'function' ? formatEraYearLabel(cal.eraYear || 1) : `${cal.eraYear || 1}年`} ${emperorLifeFormatSimpleMonth(cal.month || 11)} · 第${ev.weekOfMonth}周 · `,
              h('span', { className: 'tm11-time-period' }, ev.periodLabel)
            ),
            h(
              'span',
              { className: 'tm11-phase-dots', 'aria-label': `当前时段：${topDateLabel}` },
              EMPEROR_LIFE_DAY_PHASES.map((ph, idx) =>
                h('span', {
                  key: ph.id,
                  className:
                    'tm11-phase-dot' +
                    (idx <= ev.phaseIndex ? ' lit' : '') +
                    (idx === ev.phaseIndex ? ' current' : ''),
                  title: ph.periodLabel,
                })
              )
            ),
            h(
              'button',
              {
                type: 'button',
                className: 'tm11-phase-next-btn',
                disabled: busy,
                title: '推进至下一时段',
                'aria-label': '推进至下一时段',
                onClick: handleAdvanceShichen,
              },
              '▸'
            )
          )
        ),

        // Center: Live Empire Stat Pills
        h(
          'div',
          { className: 'tm11-stat-pills', role: 'group', 'aria-label': '实时国势简报' },
          h(
            'button',
            {
              type: 'button',
              className:
                'tm11-stat-pill' +
                (Number.isFinite(treasuryReported) && treasuryReported < 600000 ? ' alert' : ''),
              title: '点击前往户部查看钱粮与变法',
              onClick: () => {
                fireSfx('abacus', props);
                goToScreen(V4_SCREENS.PLUM_REFORM || '05_plum_tree_fiscal_abacus', props);
              },
            },
            h('span', { className: 'tm11-stat-pill-k' }, '国库'),
            h('span', { className: 'tm11-stat-pill-v' }, formatSilverWan(treasuryReported))
          ),
          h(
            'button',
            {
              type: 'button',
              className: 'tm11-stat-pill',
              title: '点击前往户部查看太仓存粮',
              onClick: () => {
                fireSfx('abacus', props);
                goToScreen(V4_SCREENS.PLUM_REFORM || '05_plum_tree_fiscal_abacus', props);
              },
            },
            h('span', { className: 'tm11-stat-pill-k' }, '存粮'),
            h('span', { className: 'tm11-stat-pill-v' }, formatGrainWan(granaryReported))
          ),
          h(
            'button',
            {
              type: 'button',
              className: 'tm11-stat-pill' + (popularMorale < 45 ? ' alert' : ''),
              title: '点击前往史馆查看民心与六民现状',
              onClick: () => {
                fireSfx('scroll', props);
                goToScreen(V4_SCREENS.VERITABLE_RECORD || '10_veritable_record_armillary', props);
              },
            },
            h('span', { className: 'tm11-stat-pill-k' }, '民心'),
            h('span', { className: 'tm11-stat-pill-v' }, popularMorale)
          ),
          h(
            'button',
            {
              type: 'button',
              className: 'tm11-stat-pill' + (armyMorale < 45 || crisisCount > 0 ? ' alert' : ''),
              title: '点击前往兵部查看天下战事与军镇',
              onClick: () => {
                fireSfx('drum', props);
                goToScreen(V4_SCREENS.FRONTIER_WAR || '09_nine_garrisons_war_scroll', props);
              },
            },
            h('span', { className: 'tm11-stat-pill-k' }, '军心'),
            h('span', { className: 'tm11-stat-pill-v' }, armyMorale)
          ),
          h(
            'button',
            {
              type: 'button',
              className: 'tm11-stat-pill',
              title: '点击查看帝王威望与各项修为',
              onClick: () => {
                fireSfx('click', props);
                setLeftTab('talents');
              },
            },
            h('span', { className: 'tm11-stat-pill-k' }, '皇威'),
            h('span', { className: 'tm11-stat-pill-v' }, imperialAura)
          ),
          h(
            'button',
            {
              type: 'button',
              className: 'tm11-stat-pill' + (ev.energy <= 1 ? ' warn' : ''),
              title: '本周行动精力，安寝推进一周即可回满',
              onClick: () => {
                fireSfx('click', props);
                setLeftTab('todo');
              },
            },
            h('span', { className: 'tm11-stat-pill-k' }, '精力'),
            h('span', { className: 'tm11-stat-pill-v' }, `${ev.energy}/${ev.maxEnergy}`)
          )
        ),

        // Right: Plain-Chinese System Controls
        h(
          'div',
          {
            className: 'tm11-topbar-right',
            onClick: e => e.stopPropagation(),
          },
          typeof props.onOpenAiDispatch === 'function'
            ? h(
                'button',
                {
                  type: 'button',
                  className: 'tm11-sys-btn',
                  disabled: busy,
                  onClick: () => props.onOpenAiDispatch(),
                  title: 'AI 文风、篇幅、双模型与写作预设设置',
                },
                'AI设置'
              )
            : null,
          typeof props.onToggleAudio === 'function'
            ? h(
                'button',
                {
                  type: 'button',
                  className: 'tm11-sys-btn',
                  onClick: () => props.onToggleAudio(),
                  title: props.audioMuted ? '开启背景古乐与音效' : '静音',
                },
                props.audioMuted ? '静音' : '♫ 音乐'
              )
            : null,
          typeof props.onToggleOsFullscreen === 'function'
            ? h(
                'button',
                {
                  type: 'button',
                  className: 'tm11-sys-btn',
                  onClick: () => props.onToggleOsFullscreen(),
                  title: isOsFullscreen ? '退出浏览器全屏' : '进入浏览器全屏',
                },
                isOsFullscreen ? '退出全屏' : '⛶ 全屏'
              )
            : null,
          h(
            'button',
            {
              type: 'button',
              className: 'tm11-sys-btn' + (sysMenuOpen ? ' active' : ''),
              onClick: () => {
                fireSfx('click', props);
                setSysMenuOpen(v => !v);
              },
            },
            '系统 ▾'
          ),
          typeof props.onToggleImmersed === 'function'
            ? h(
                'button',
                {
                  type: 'button',
                  className: 'tm11-sys-btn accent',
                  onClick: () => props.onToggleImmersed(),
                  title: isImmersed ? '退出铺满模式、显示宿主酒馆顶栏' : '隐藏宿主顶栏并铺满全屏',
                },
                isImmersed ? '返回酒馆' : '铺满全屏'
              )
            : null,

          sysMenuOpen
            ? h(
                'div',
                { className: 'tm11-sys-popover', role: 'menu' },
                typeof props.GameControls === 'function'
                  ? h('div', { className: 'tm11-sys-gamecontrols' }, h(props.GameControls))
                  : null,
                h(
                  'button',
                  {
                    type: 'button',
                    className: 'tm11-sys-menu-item',
                    onClick: () => handleOpenWorldMap('china'),
                  },
                  '🗺 山河九州大地图'
                ),
                h(
                  'button',
                  {
                    type: 'button',
                    className: 'tm11-sys-menu-item',
                    onClick: () => handleOpenWorldMap('world'),
                  },
                  '🌏 坤舆万国世界图'
                ),
                typeof props.onOpenSetup === 'function'
                  ? h(
                      'button',
                      {
                        type: 'button',
                        className: 'tm11-sys-menu-item',
                        onClick: () => {
                          setSysMenuOpen(false);
                          props.onOpenSetup();
                        },
                      },
                      '🏛 新开 / 切换朝代'
                    )
                  : null,
                typeof props.onToggleImmersed === 'function'
                  ? h(
                      'button',
                      {
                        type: 'button',
                        className: 'tm11-sys-menu-item',
                        onClick: () => {
                          setSysMenuOpen(false);
                          props.onToggleImmersed();
                        },
                      },
                      isImmersed ? '↩ 显示酒馆顶栏' : '⛶ 切换铺满窗口'
                    )
                  : null
              )
            : null
        )
      ),

      // ==================== ZONE 2: MAIN TWO-COLUMN PALACE STAGE ====================
      h(
        'div',
        { className: 'tm11-stage-grid' },

        // LEFT COLUMN (285px-302px, Compact, Zero Blank Void!)
        h(
          'aside',
          { className: 'tm11-lacquer-glass tm11-emperor-panel', 'aria-label': '天子圣躬与今日要务' },
          renderFrameCorners(),

          // Compact Emperor Card
          h(
            'div',
            { className: 'tm11-emperor-head' },
            h(
              'div',
              { className: 'tm11-emperor-medallion', title: `天子御容：${ev.name}` },
              emperorPortraitUrl
                ? h('img', { src: emperorPortraitUrl, alt: ev.name })
                : h(
                    'div',
                    {
                      style: {
                        width: '100%',
                        height: '100%',
                        display: 'grid',
                        placeItems: 'center',
                        color: '#E7CB8F',
                        fontSize: '22px',
                        fontFamily: 'var(--tm-display, "KaiTi", serif)',
                      },
                    },
                    '朕'
                  )
            ),
            h(
              'div',
              { className: 'tm11-emperor-meta' },
              h(
                'div',
                { className: 'tm11-emperor-name-row' },
                h('span', { className: 'tm11-emperor-name' }, ev.name),
                h('span', { className: 'tm11-emperor-age' }, ev.ageLabel)
              ),
              h(
                'div',
                { className: 'tm11-badge-row' },
                h('span', { className: 'tm11-persona-seal' }, ev.personaTitle),
                h('span', { className: 'tm11-mood-jade' }, ev.mood),
                ev.absentCourtStreak > 0
                  ? h('span', { className: 'tm11-streak-chip' }, `罢朝${ev.absentCourtStreak}日`)
                  : null
              )
            )
          ),

          // 3 Crisp Stat Bars (今日精力 / 龙体安康 / 劳心倦怠)
          h(
            'div',
            { className: 'tm11-vitals-box' },
            h(
              'div',
              { className: 'tm11-vital-row' },
              h('span', { className: 'tm11-vital-label' }, '今日精力'),
              h(
                'div',
                { className: 'tm11-energy-beads', 'aria-label': `今日精力 ${ev.energy} / ${ev.maxEnergy}` },
                Array.from({ length: ev.maxEnergy }, (_, idx) =>
                  h('span', {
                    key: idx,
                    className: 'tm11-energy-bead' + (idx < ev.energy ? ' lit' : ''),
                  })
                )
              ),
              h('span', { className: 'tm11-vital-val' }, `${ev.energy}/${ev.maxEnergy}`)
            ),
            h(
              'div',
              { className: 'tm11-vital-row' },
              h('span', { className: 'tm11-vital-label' }, '龙体安康'),
              h(
                'div',
                { className: 'tm11-vital-track' },
                h('div', {
                  className: 'tm11-vital-fill ' + (ev.health < 45 ? 'cinnabar' : 'jade'),
                  style: { width: `${ev.health}%` },
                })
              ),
              h('span', { className: 'tm11-vital-val' }, ev.health)
            ),
            h(
              'div',
              { className: 'tm11-vital-row' },
              h('span', { className: 'tm11-vital-label' }, '劳心倦怠'),
              h(
                'div',
                { className: 'tm11-vital-track' },
                h('div', {
                  className: 'tm11-vital-fill ' + (ev.stress >= 65 ? 'cinnabar' : 'amber'),
                  style: { width: `${ev.stress}%` },
                })
              ),
              h('span', { className: 'tm11-vital-val' }, ev.stress)
            )
          ),

          // Compact 3-Tab Panel (今日要务 | 帝王属性 | 故人记忆)
          h(
            'div',
            { className: 'tm11-left-tabs-box' },
            h(
              'div',
              { className: 'tm11-left-tabs', role: 'tablist' },
              h(
                'button',
                {
                  type: 'button',
                  role: 'tab',
                  'aria-selected': leftTab === 'todo' ? 'true' : 'false',
                  className: 'tm11-left-tab' + (leftTab === 'todo' ? ' active' : ''),
                  onClick: () => setLeftTab('todo'),
                },
                '今日要务'
              ),
              h(
                'button',
                {
                  type: 'button',
                  role: 'tab',
                  'aria-selected': leftTab === 'talents' ? 'true' : 'false',
                  className: 'tm11-left-tab' + (leftTab === 'talents' ? ' active' : ''),
                  onClick: () => setLeftTab('talents'),
                },
                '帝王属性'
              ),
              h(
                'button',
                {
                  type: 'button',
                  role: 'tab',
                  'aria-selected': leftTab === 'memory' ? 'true' : 'false',
                  className: 'tm11-left-tab' + (leftTab === 'memory' ? ' active' : ''),
                  onClick: () => setLeftTab('memory'),
                },
                `故人记忆${activeThreads.length + memoryEntries.length > 0 ? `(${activeThreads.length + memoryEntries.length})` : ''}`
              )
            ),

            h(
              'div',
              { className: 'tm11-left-pane' },
              leftTab === 'todo'
                ? h(
                    React.Fragment,
                    null,
                    // 司礼监禀报
                    h(
                      'div',
                      { className: 'tm11-whisper-box' },
                      h('div', { className: 'tm11-whisper-head' }, '司礼监禀报 · 王承恩'),
                      h(
                        'div',
                        null,
                        ev.dailyBrief?.servantWhisper ||
                          ev.dailyBrief?.breakfastNote ||
                          '皇爷，右侧可直入九殿理政，亦可切换后宫内廷或出宫巡游微服，万事随您心意。'
                      )
                    ),

                    // Clickable Direct Todo Cards
                    h(
                      'div',
                      { className: 'tm11-todo-list' },
                      todoItems.map(item =>
                        h(
                          'button',
                          {
                            key: item.id,
                            type: 'button',
                            className:
                              'tm11-todo-card' +
                              (item.tone === 'urgent' ? ' urgent' : item.tone === 'joy' ? ' joy' : ''),
                            disabled: busy,
                            onClick: item.onClick,
                          },
                          h('span', null, item.text),
                          h('span', { className: 'tm11-todo-arrow', 'aria-hidden': 'true' }, '›')
                        )
                      )
                    ),

                    // Compact Quick Status Summary Grid (2x2)
                    h(
                      'div',
                      { className: 'tm11-summary-grid' },
                      h(
                        'button',
                        {
                          type: 'button',
                          className: 'tm11-summary-tile',
                          onClick: () => {
                            fireSfx('abacus', props);
                            goToScreen(V4_SCREENS.PLUM_REFORM || '05_plum_tree_fiscal_abacus', props);
                          },
                        },
                        h('span', { className: 'tm11-summary-k' }, '户部国库'),
                        h(
                          'span',
                          {
                            className:
                              'tm11-summary-v' +
                              (Number.isFinite(treasuryReported) && treasuryReported < 600000 ? ' alert' : ''),
                          },
                          formatSilverWan(treasuryReported)
                        )
                      ),
                      h(
                        'button',
                        {
                          type: 'button',
                          className: 'tm11-summary-tile',
                          onClick: () => {
                            fireSfx('lantern', props);
                            goToScreen(V4_SCREENS.HAREM_JADE || '08_kunning_harem_jade_scroll', props);
                          },
                        },
                        h('span', { className: 'tm11-summary-k' }, '六宫人数'),
                        h('span', { className: 'tm11-summary-v' }, `${consorts.length} 位佳丽`)
                      ),
                      h(
                        'button',
                        {
                          type: 'button',
                          className: 'tm11-summary-tile',
                          onClick: () => setHubTab('inner'),
                        },
                        h('span', { className: 'tm11-summary-k' }, '今日行程'),
                        h('span', { className: 'tm11-summary-v' }, `已行 ${todayActionCount} 事`)
                      ),
                      h(
                        'button',
                        {
                          type: 'button',
                          className: 'tm11-summary-tile',
                          disabled: busy,
                          onClick: handleTriggerEncounter,
                        },
                        h('span', { className: 'tm11-summary-k' }, '微服奇遇'),
                        h(
                          'span',
                          { className: 'tm11-summary-v' },
                          encounterRemaining !== null ? `本月余 ${encounterRemaining} 次` : '出宫探访'
                        )
                      )
                    ),

                    // Revisit Last Night's Dream Omen if present
                    ev.sleepDream
                      ? h(
                          'button',
                          {
                            type: 'button',
                            className: 'tm11-todo-card',
                            onClick: () => setDreamModalOpen(true),
                          },
                          h('span', null, `☾ 重览昨夜梦兆：${ev.sleepDream.title || '紫禁玄梦'}`),
                          h('span', { className: 'tm11-todo-arrow', 'aria-hidden': 'true' }, '›')
                        )
                      : null,

                    // Compact Today's Log
                    ev.dailyLog.length > 0
                      ? h(
                          'div',
                          { className: 'tm11-log-box' },
                          ev.dailyLog.slice(-2).map((line, idx) =>
                            h(
                              'div',
                              { key: idx },
                              `· ${typeof line === 'string' ? line : line?.text || line?.summary || ''}`
                            )
                          )
                        )
                      : null
                  )
                : leftTab === 'talents'
                  ? h(
                      React.Fragment,
                      null,
                      h(
                        'div',
                        { className: 'tm11-vitals-box', style: { background: 'rgba(28, 22, 16, 0.72)' } },
                        h(
                          'div',
                          { className: 'tm11-vital-row' },
                          h('span', { className: 'tm11-vital-label' }, '天子威望'),
                          h(
                            'div',
                            { className: 'tm11-vital-track' },
                            h('div', { className: 'tm11-vital-fill gold', style: { width: `${ev.prestige}%` } })
                          ),
                          h('span', { className: 'tm11-vital-val' }, ev.prestige)
                        ),
                        h(
                          'div',
                          { className: 'tm11-vital-row' },
                          h('span', { className: 'tm11-vital-label' }, '天威慑众'),
                          h(
                            'div',
                            { className: 'tm11-vital-track' },
                            h('div', { className: 'tm11-vital-fill cinnabar', style: { width: `${ev.dread}%` } })
                          ),
                          h('span', { className: 'tm11-vital-val' }, ev.dread)
                        )
                      ),
                      h(
                        'div',
                        { className: 'tm11-talents-list', 'aria-label': '帝王四项修为' },
                        EMPEROR_LIFE_TALENT_META.map(tm => {
                          const val = Math.max(0, Math.min(100, Number(ev.talents[tm.key] ?? 40)));
                          return h(
                            'div',
                            { key: tm.key, className: 'tm11-talent-card' },
                            h('span', { className: 'tm11-talent-seal' }, tm.seal),
                            h(
                              'div',
                              { className: 'tm11-talent-info' },
                              h(
                                'div',
                                { className: 'tm11-talent-head' },
                                h('span', null, tm.label),
                                h('strong', { style: { color: tm.tone } }, val)
                              ),
                              h(
                                'div',
                                { className: 'tm11-talent-bar' },
                                h('div', {
                                  className: 'tm11-talent-bar-fill',
                                  style: { width: `${val}%`, background: tm.tone },
                                })
                              )
                            )
                          );
                        })
                      ),
                      ev.reputationTraits.length > 0
                        ? h(
                            'div',
                            { className: 'tm11-trait-row' },
                            ev.reputationTraits.map((tr, i) =>
                              h('span', { key: i, className: 'tm11-trait-chip', title: tr.hint }, tr.label)
                            )
                          )
                        : null,
                      h('div', { style: { fontSize: '12px', color: '#CBB99B', lineHeight: 1.5 } }, ev.personaTagline)
                    )
                  : h(
                      React.Fragment,
                      null,
                      activeThreads.slice(0, 4).map((th, idx) =>
                        h(
                          'div',
                          { key: th.id || idx, className: 'tm11-thread-item' },
                          h(
                            'div',
                            { className: 'tm11-thread-title' },
                            h('span', null, `✦ ${th.title || '宫廷暗线'}`),
                            h('span', { style: { fontSize: '11.5px', color: '#FFA890' } }, th.dueInDays ? `${th.dueInDays}日内` : '暗涌')
                          ),
                          h('div', { style: { color: '#EAD8CE', fontSize: '12px', marginTop: '2px' } }, th.seedSummary || '似有隐情待发…')
                        )
                      ),
                      memoryEntries.slice(0, 6).map(mem =>
                        h(
                          'div',
                          { key: mem.personId, className: 'tm11-memory-item' },
                          h(
                            'div',
                            { style: { display: 'flex', justifyContent: 'space-between', alignItems: 'center', gap: '6px' } },
                            h('strong', { style: { color: '#FFF6E8' } }, mem.name),
                            h(
                              'div',
                              { style: { display: 'flex', alignItems: 'center', gap: '5px' } },
                              h('span', { style: { color: '#F5D488', fontSize: '11.5px', fontWeight: 600 } }, mem.impression),
                              h(
                                'button',
                                {
                                  type: 'button',
                                  className: 'tm11-mini-chat-btn',
                                  disabled: busy,
                                  onClick: () => {
                                    const targetVenueId =
                                      mem.kind === 'consort'
                                        ? 'harem_night'
                                        : mem.kind === 'folk'
                                          ? 'incognito_beijing'
                                          : 'private_banquet';
                                    const targetVenue = ev.venues.find(v => v.id === targetVenueId) || ev.venues[0];
                                    handleStartVenue(targetVenue, {
                                      kind: mem.kind || 'minister',
                                      id: mem.personId,
                                      name: mem.name,
                                    });
                                  },
                                },
                                '密召'
                              )
                            )
                          ),
                          mem.quote
                            ? h('div', { style: { color: '#D3ECE2', fontSize: '12px' } }, `「${mem.quote}」`)
                            : null
                        )
                      ),
                      activeThreads.length === 0 && memoryEntries.length === 0
                        ? h(
                            'div',
                            { style: { color: '#CBB99B', fontSize: '12.5px', lineHeight: 1.6, padding: '6px 2px' } },
                            '您与大臣、后妃及民间奇人的每次对话，都会在这里沉淀为长期记忆与宫廷伏笔。点击上方「密召聊天」即可随时唤人畅谈。'
                          )
                        : null
                    )
            )
          )
        ),

        // RIGHT COLUMN: 3-TAB EMPEROR GROWTH PLAN PALACE HUB
        h(
          'div',
          { className: 'tm11-right-area' },

          // Top Mode Switcher Bar (3 Big Clear Tabs + Quick Free Actions)
          h(
            'div',
            { className: 'tm11-mode-bar' },
            h(
              'div',
              { className: 'tm11-hub-tabs', role: 'tablist', 'aria-label': '紫禁皇城功能分区' },
              h(
                'button',
                {
                  type: 'button',
                  role: 'tab',
                  'aria-selected': hubTab === 'governance' ? 'true' : 'false',
                  className: 'tm11-hub-tab' + (hubTab === 'governance' ? ' active' : ''),
                  onClick: () => {
                    fireSfx('click', props);
                    setHubTab('governance');
                  },
                },
                '🏛 紫禁理政'
              ),
              h(
                'button',
                {
                  type: 'button',
                  role: 'tab',
                  'aria-selected': hubTab === 'inner' ? 'true' : 'false',
                  className: 'tm11-hub-tab' + (hubTab === 'inner' ? ' active' : ''),
                  onClick: () => {
                    fireSfx('click', props);
                    setHubTab('inner');
                  },
                },
                '🏮 后宫与内廷'
              ),
              h(
                'button',
                {
                  type: 'button',
                  role: 'tab',
                  'aria-selected': hubTab === 'roam' ? 'true' : 'false',
                  className: 'tm11-hub-tab' + (hubTab === 'roam' ? ' active' : ''),
                  onClick: () => {
                    fireSfx('click', props);
                    setHubTab('roam');
                  },
                },
                '🐎 出宫巡游 · 京师与外交'
              )
            ),
            h(
              'div',
              { className: 'tm11-quick-actions' },
              h(
                'button',
                {
                  type: 'button',
                  className: 'tm11-gilded-pill-btn map-pill',
                  disabled: busy,
                  onClick: () => handleOpenWorldMap('china'),
                  title: '展开九州山河舆图（内可一键切换坤舆世界图）',
                },
                '🗺 山河九州图'
              ),
              h(
                'button',
                {
                  type: 'button',
                  className: 'tm11-gilded-pill-btn',
                  disabled: busy,
                  onClick: () => {
                    fireSfx('scroll', props);
                    setSummonOpen(true);
                  },
                  title: '随时召见任意大臣、后妃或民间奇人开启自由 AI 对话',
                },
                '✦ 密召聊天'
              ),
              h(
                'button',
                {
                  type: 'button',
                  className: 'tm11-gilded-pill-btn',
                  disabled: busy,
                  onClick: () => {
                    fireSfx('scroll', props);
                    setEdictModalOpen(true);
                  },
                  title: '亲笔下达任意自定义圣旨，交由朝廷推演执行',
                },
                '✍ 亲拟圣旨'
              ),
              h(
                'button',
                {
                  type: 'button',
                  className: 'tm11-gilded-pill-btn',
                  disabled: busy,
                  onClick: handleTriggerEncounter,
                  title: '轻车简从出宫暗访，触发随机微服奇遇',
                },
                '🚶 微服奇遇'
              ),
              hasUnfinishedScene
                ? h(
                    'button',
                    {
                      type: 'button',
                      className: 'tm11-resume-lantern',
                      onClick: () => {
                        fireSfx('lantern', props);
                        goToScreen(getAiTheaterScreenId(), props);
                      },
                    },
                    '✦ 续演剧场'
                  )
                : null
            )
          ),

          // Scrollable Tab Content Stage
          h(
            'div',
            { className: 'tm11-hub-scroll' },
            hubTab === 'governance'
              ? h(
                  'div',
                  { className: 'tm11-hall-grid', 'aria-label': '紫禁理政九殿' },
                  governanceHalls.map(hall => {
                    const artUrl = resolveArt(hall.art, props.resolveAssetUrl);
                    return h(
                      'button',
                      {
                        key: hall.id,
                        type: 'button',
                        className: 'tm11-hall-card' + (hall.hasAlert ? ' has-alert' : ''),
                        disabled: busy,
                        onClick: hall.onClick,
                      },
                      artUrl
                        ? h('img', {
                            className: 'tm11-card-art-bg',
                            src: artUrl,
                            alt: '',
                            'aria-hidden': 'true',
                          })
                        : null,
                      h('div', { className: 'tm11-card-veil', 'aria-hidden': 'true' }),
                      h(
                        'div',
                        { className: 'tm11-card-layer tm11-card-top' },
                        h(
                          'span',
                          { className: 'tm11-card-seal' + (hall.sealTone === 'jade' ? ' jade' : '') },
                          hall.seal
                        ),
                        h(
                          'span',
                          {
                            className:
                              'tm11-card-badge' +
                              (hall.badgeTone === 'alert'
                                ? ' alert'
                                : hall.badgeTone === 'jade'
                                  ? ' jade'
                                  : ''),
                          },
                          hall.badge
                        )
                      ),
                      h(
                        'div',
                        { className: 'tm11-card-layer' },
                        h('div', { className: 'tm11-card-title' }, hall.title),
                        h('div', { className: 'tm11-card-desc' }, hall.desc)
                      )
                    );
                  })
                )
              : hubTab === 'inner'
                ? h(
                    React.Fragment,
                    null,
                    h(
                      'div',
                      { className: 'tm11-freedom-strip' },
                      h(
                        'div',
                        { className: 'tm11-freedom-text' },
                        '🌸 皇帝私生活与后宫内廷：不想上朝可直接罢朝逛后宫，点击任一去处即启 AI 对戏'
                      ),
                      h(
                        'div',
                        { style: { display: 'flex', alignItems: 'center', gap: '8px', flexWrap: 'wrap' } },
                        h(
                          'button',
                          {
                            type: 'button',
                            className: 'tm11-indulge-seal',
                            disabled: busy,
                            onClick: handleSkipCourtToHarem,
                          },
                          '今日罢朝 · 径入后宫'
                        ),
                        h(
                          'button',
                          {
                            type: 'button',
                            className: 'tm11-gilded-pill-btn',
                            disabled: busy,
                            onClick: () => {
                              fireSfx('lantern', props);
                              goToScreen(V4_SCREENS.HAREM_JADE || '08_kunning_harem_jade_scroll', props);
                            },
                          },
                          '进入后宫玉牒与选秀'
                        )
                      )
                    ),
                    h(
                      'div',
                      { className: 'tm11-venue-grid', 'aria-label': '后宫与内廷去处' },
                      innerVenues.map(renderVenueCard)
                    )
                  )
                : h(
                    React.Fragment,
                    null,
                    // Prominent Top Cards for 山河大地图 + 微服奇遇
                    h(
                      'div',
                      { className: 'tm11-roam-hero-row' },
                      h(
                        'div',
                        {
                          role: 'button',
                          tabIndex: busy ? -1 : 0,
                          className: 'tm11-roam-hero-card',
                          onClick: () => handleOpenWorldMap('china'),
                          onKeyDown: e => {
                            if (e.key === 'Enter' || e.key === ' ') {
                              e.preventDefault();
                              handleOpenWorldMap('china');
                            }
                          },
                        },
                        resolveArt('bg_18_kunyu_world_map.jpg', props.resolveAssetUrl)
                          ? h('img', {
                              className: 'tm11-card-art-bg',
                              src: resolveArt('bg_18_kunyu_world_map.jpg', props.resolveAssetUrl),
                              alt: '',
                              'aria-hidden': 'true',
                            })
                          : null,
                        h('div', { className: 'tm11-card-veil', 'aria-hidden': 'true' }),
                        h(
                          'div',
                          { className: 'tm11-card-layer tm11-card-top' },
                          h('span', { className: 'tm11-card-badge jade' }, '九州疆域 · 万国邦交'),
                          h(
                            'button',
                            {
                              type: 'button',
                              className: 'tm11-green-slip-change',
                              disabled: busy,
                              onClick: e => {
                                e.stopPropagation();
                                handleOpenWorldMap('world');
                              },
                            },
                            '直开世界外交图 →'
                          )
                        ),
                        h(
                          'div',
                          { className: 'tm11-card-layer' },
                          h('div', { className: 'tm11-card-title' }, '🗺 山河大地图 · 九州与世界'),
                          h(
                            'div',
                            { className: 'tm11-card-desc' },
                            '自由缩放巡视天下各省、开海通商、遣使外交、册封附庸或跨海远征'
                          )
                        )
                      ),
                      h(
                        'button',
                        {
                          type: 'button',
                          className: 'tm11-roam-hero-card encounter',
                          disabled: busy,
                          onClick: handleTriggerEncounter,
                        },
                        resolveArt('bg_12_night_market_beijing.jpg', props.resolveAssetUrl)
                          ? h('img', {
                              className: 'tm11-card-art-bg',
                              src: resolveArt('bg_12_night_market_beijing.jpg', props.resolveAssetUrl),
                              alt: '',
                              'aria-hidden': 'true',
                            })
                          : null,
                        h('div', { className: 'tm11-card-veil', 'aria-hidden': 'true' }),
                        h(
                          'div',
                          { className: 'tm11-card-layer tm11-card-top' },
                          h('span', { className: 'tm11-card-seal' }, '奇'),
                          h(
                            'span',
                            { className: 'tm11-card-badge' },
                            encounterRemaining !== null ? `本月余 ${encounterRemaining} 次` : '随机事件'
                          )
                        ),
                        h(
                          'div',
                          { className: 'tm11-card-layer' },
                          h('div', { className: 'tm11-card-title' }, '🚶 微服奇遇 · 出宫听风'),
                          h('div', { className: 'tm11-card-desc' }, '即刻出宫随机偶遇市井奇闻、暗访贪官或江湖豪杰')
                        )
                      )
                    ),
                    h(
                      'div',
                      { className: 'tm11-venue-grid', 'aria-label': '出宫巡游与外交去处' },
                      roamVenues.map(renderVenueCard)
                    )
                  )
          )
        )
      ),

      // ==================== ZONE 3: PINNED BOTTOM ACTION FOOTER ====================
      h(
        'footer',
        { className: 'tm11-footer' },
        h(
          'div',
          { className: 'tm11-footer-tip' + (localNotice ? ' notice' : '') },
          localNotice || '随心御宇：可上朝理政、亦可罢朝逛后宫或微服出宫，行动自动推进时辰'
        ),
        h(
          'div',
          { className: 'tm11-footer-actions' },
          h(
            'button',
            {
              type: 'button',
              className: 'tm11-footer-btn sleep',
              disabled: busy,
              onClick: handleSleepAndDream,
              title: '安寝恢复满精力并推进一周；满4周自动进入下月结报',
            },
            '☾ 安寝 · 推进一周'
          ),
          h(
            'button',
            {
              type: 'button',
              className: 'tm11-footer-btn next-month',
              disabled: busy,
              onClick: handleEndMonth,
              title: '推进至下个月，进行国库税赋、战事军饷与月度邸报结算',
            },
            '📅 进入下个月'
          )
        )
      ),

      // ==================== MODAL 1: GREEN-HEAD SLIP PARTNER PICKER ====================
      pickerState
        ? h(
            'div',
            {
              className: 'tm11-popover-backdrop',
              role: 'dialog',
              'aria-modal': 'true',
              'aria-label': pickerState.kind === 'minister' ? '择臣赴宴赐酒' : '椒房翻牌选妃',
              onClick: e => {
                if (e.target === e.currentTarget) setPickerState(null);
              },
            },
            h(
              'div',
              { className: 'tm11-popover-card' },
              h(
                'div',
                { style: { display: 'flex', justifyContent: 'space-between', alignItems: 'center', gap: '10px' } },
                h(
                  'div',
                  null,
                  h(
                    'div',
                    { className: 'tm11-modal-title' },
                    pickerState.kind === 'minister' ? '择朝臣密晤赐宴' : '翻牌宣召六宫后妃'
                  ),
                  h(
                    'div',
                    { className: 'tm11-modal-sub' },
                    '点击人物立即起驾，直接进入 AI 多轮沉浸对手戏剧场'
                  )
                ),
                h(
                  'button',
                  { type: 'button', className: 'tm11-gilded-pill-btn', onClick: () => setPickerState(null) },
                  '关闭'
                )
              ),
              h(
                'div',
                { className: 'tm11-popover-grid' },
                (pickerState.kind === 'minister' ? ministerList : consorts).map(person => {
                  const isSel =
                    pickerState.kind === 'minister' ? person.id === chosenMinister?.id : person.id === chosenConsort?.id;
                  const mem = ev.npcMemories[person.id];
                  const pUrl = resolvePersonPortrait(person, props.resolveAssetUrl);
                  return h(
                    'button',
                    {
                      key: person.id,
                      type: 'button',
                      className: 'tm11-slip-choice' + (isSel ? ' selected' : ''),
                      onClick: () => {
                        fireSfx('click', props);
                        if (pickerState.kind === 'minister') setSelectedMinisterId(person.id);
                        else setSelectedConsortId(person.id);
                        const venueObj = ev.venues.find(v => v.id === pickerState.venueId);
                        setPickerState(null);
                        if (venueObj) {
                          handleStartVenue(venueObj, {
                            kind: pickerState.kind,
                            id: person.id,
                            name: person.name,
                          });
                        }
                      },
                    },
                    h('div', { className: 'tm11-slip-avatar' }, pUrl ? h('img', { src: pUrl, alt: person.name }) : null),
                    h(
                      'div',
                      { style: { flex: 1, minWidth: 0 } },
                      h('div', { style: { fontWeight: 700, fontSize: '14px' } }, person.name),
                      h(
                        'div',
                        { style: { fontSize: '12px', color: '#D8C49C' } },
                        person.officeTitle || person.title || '宫廷近臣'
                      ),
                      mem?.impression
                        ? h('div', { style: { fontSize: '11.5px', color: '#9BD6BE', marginTop: '2px' } }, `印象：${mem.impression}`)
                        : null
                    )
                  );
                })
              )
            )
          )
        : null,

      // ==================== MODAL 2: INSTANT SUMMON CHAT ====================
      summonOpen
        ? h(
            'div',
            {
              className: 'tm11-popover-backdrop',
              role: 'dialog',
              'aria-modal': 'true',
              'aria-label': '密召臣妃与民间奇人聊天',
              onClick: e => {
                if (e.target === e.currentTarget) setSummonOpen(false);
              },
            },
            h(
              'div',
              { className: 'tm11-popover-card' },
              h(
                'div',
                { style: { display: 'flex', justifyContent: 'space-between', alignItems: 'center', gap: '10px' } },
                h(
                  'div',
                  null,
                  h('div', { className: 'tm11-modal-title' }, '✦ 密召聊天 · 任意人物即兴对戏'),
                  h('div', { className: 'tm11-modal-sub' }, '可自定开场话题，唤来在朝大臣、六宫后妃或民间奇人随时畅谈')
                ),
                h(
                  'button',
                  { type: 'button', className: 'tm11-gilded-pill-btn', onClick: () => setSummonOpen(false) },
                  '关闭'
                )
              ),
              h('input', {
                type: 'text',
                className: 'tm11-modal-input',
                placeholder: '（可选）输入聊什么话题，如：「探问边关军饷去向」或「赏花品茶闲谈」…',
                value: summonTopic,
                onChange: e => setSummonTopic(e.target.value),
              }),
              h(
                'div',
                { style: { display: 'flex', gap: '6px' } },
                [
                  { id: 'minister', label: '在朝大臣' },
                  { id: 'consort', label: '六宫后妃' },
                  { id: 'folk', label: '近侍与京师奇人' },
                ].map(tb =>
                  h(
                    'button',
                    {
                      key: tb.id,
                      type: 'button',
                      className: 'tm12-tone-slip' + (summonTab === tb.id ? ' active' : ''),
                      onClick: () => setSummonTab(tb.id),
                    },
                    tb.label
                  )
                )
              ),
              h(
                'div',
                { className: 'tm11-popover-grid' },
                (summonTab === 'minister'
                  ? ministerList.map(m => ({
                      id: m.id,
                      name: m.name,
                      role: m.officeTitle || '廷臣',
                      kind: 'minister',
                      venueId: 'private_banquet',
                      portraitObj: m,
                    }))
                  : summonTab === 'consort'
                    ? consorts.map(c => ({
                        id: c.id,
                        name: c.name,
                        role: c.title || '后妃',
                        kind: 'consort',
                        venueId: 'harem_night',
                        portraitObj: c,
                      }))
                    : EMPEROR_LIFE_FOLK_SUMMONS.map(f => ({
                        id: f.targetId || f.id,
                        name: f.name,
                        role: f.title,
                        kind: f.kind,
                        venueId: f.venueId,
                        portraitObj: f.portrait,
                        note: f.note,
                      }))
                ).map(item => {
                  const pUrl = resolvePersonPortrait(item.portraitObj, props.resolveAssetUrl);
                  const mem = ev.npcMemories[item.id];
                  return h(
                    'button',
                    {
                      key: item.id,
                      type: 'button',
                      className: 'tm11-slip-choice',
                      onClick: () => {
                        const targetVenue = ev.venues.find(v => v.id === item.venueId) || ev.venues[0];
                        handleStartVenue(targetVenue, {
                          kind: item.kind,
                          id: item.id,
                          name: item.name,
                          topic: summonTopic.trim() || undefined,
                        });
                      },
                    },
                    h('div', { className: 'tm11-slip-avatar' }, pUrl ? h('img', { src: pUrl, alt: item.name }) : null),
                    h(
                      'div',
                      { style: { flex: 1, minWidth: 0 } },
                      h('div', { style: { fontWeight: 700, fontSize: '13.5px' } }, item.name),
                      h('div', { style: { fontSize: '12px', color: '#D8C49C' } }, item.role),
                      mem?.impression
                        ? h('div', { style: { fontSize: '11.5px', color: '#9BD6BE' } }, `印象：${mem.impression}`)
                        : item.note
                          ? h('div', { style: { fontSize: '11.5px', color: '#CBBBA0' } }, item.note)
                          : null
                    )
                  );
                })
              )
            )
          )
        : null,

      // ==================== MODAL 3: FREEFORM IMPERIAL EDICT (✍ 亲拟圣旨) ====================
      edictModalOpen
        ? h(
            'div',
            {
              className: 'tm11-popover-backdrop',
              role: 'dialog',
              'aria-modal': 'true',
              'aria-label': '亲拟圣旨',
              onClick: e => {
                if (e.target === e.currentTarget) setEdictModalOpen(false);
              },
            },
            h(
              'form',
              { className: 'tm11-popover-card', onSubmit: handleSubmitFreeformEdict },
              h(
                'div',
                { style: { display: 'flex', justifyContent: 'space-between', alignItems: 'center', gap: '10px' } },
                h(
                  'div',
                  null,
                  h('div', { className: 'tm11-modal-title' }, '✍ 亲拟圣旨 · 任意敕令天下'),
                  h('div', { className: 'tm11-modal-sub' }, '输入任何你想颁布的政令、赏罚、调兵或宫廷安排，由 AI 与朝廷系统实时推演后果')
                ),
                h(
                  'button',
                  { type: 'button', className: 'tm11-gilded-pill-btn', onClick: () => setEdictModalOpen(false) },
                  '关闭'
                )
              ),
              h('textarea', {
                className: 'tm11-edict-textarea',
                disabled: busy,
                value: edictDraft,
                placeholder: '例如：「下旨免除陕西今年夏税，并令锦衣卫严查江南盐运司账目」…',
                onChange: e => {
                  setEdictDraft(e.target.value);
                  if (edictPreview) setEdictPreview(null);
                },
              }),
              h(
                'div',
                { style: { display: 'flex', flexWrap: 'wrap', gap: '6px' } },
                EMPEROR_LIFE_QUICK_EDICT_HINTS.map((hint, i) =>
                  h(
                    'button',
                    {
                      key: i,
                      type: 'button',
                      className: 'tm11-hint-chip',
                      onClick: () => setEdictDraft(hint),
                    },
                    `✦ ${hint}`
                  )
                )
              ),
              edictPreview
                ? h(
                    'div',
                    { className: 'tm11-whisper-box' },
                    h('div', { className: 'tm11-whisper-head' }, '内阁拟议预估'),
                    h(
                      'div',
                      null,
                      typeof edictPreview === 'string'
                        ? edictPreview
                        : edictPreview.summary || edictPreview.explanation || '圣旨已拟妥，钤宝即发六科施行。'
                    )
                  )
                : null,
              h(
                'div',
                { style: { display: 'flex', justifyContent: 'flex-end', gap: '8px' } },
                typeof props.onPreviewFreeform === 'function'
                  ? h(
                      'button',
                      {
                        type: 'button',
                        className: 'tm11-gilded-pill-btn',
                        disabled: busy || !edictDraft.trim(),
                        onClick: handlePreviewEdict,
                      },
                      '预演影响'
                    )
                  : null,
                h(
                  'button',
                  {
                    type: 'submit',
                    className: 'tm12-speak-seal',
                    disabled: busy || !edictDraft.trim(),
                  },
                  busy ? '颁行中…' : '钤宝颁旨'
                )
              )
            )
          )
        : null,

      // ==================== MODAL 4: AI SLEEP DREAM OMEN SCROLL ====================
      dreamModalOpen && ev.sleepDream
        ? h(
            'div',
            {
              className: 'tm11-popover-backdrop',
              role: 'dialog',
              'aria-modal': 'true',
              'aria-label': `昨夜梦兆：${ev.sleepDream.title || '紫禁玄梦'}`,
              onClick: e => {
                if (e.target === e.currentTarget) setDreamModalOpen(false);
              },
            },
            h(
              'div',
              { className: 'tm11-dream-scroll' },
              h(
                'div',
                { style: { display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: '10px' } },
                h('span', { className: 'tm12-ai-crest' }, '☾ 昨夜梦兆与伏笔回响'),
                ev.sleepDream.omen ? h('span', { className: 'tm11-persona-seal' }, ev.sleepDream.omen) : null
              ),
              h(
                'h2',
                { className: 'tm11-modal-title', style: { margin: '0 0 10px', fontSize: '22px' } },
                ev.sleepDream.title || '紫禁夜梦 · 暗流初生'
              ),
              h(
                'p',
                { style: { margin: '0 0 12px', fontSize: '14.5px', lineHeight: 1.8, color: '#EFE5D2' } },
                ev.sleepDream.narrative || '更漏将残，殿外风雪微鸣，昨夜私晤之余波已在京师暗处悄然成形……'
              ),
              Array.isArray(ev.sleepDream.echoes) && ev.sleepDream.echoes.length > 0
                ? h(
                    'div',
                    { style: { display: 'flex', flexDirection: 'column', gap: '6px', marginBottom: '14px' } },
                    ev.sleepDream.echoes.map((ec, i) =>
                      h(
                        'div',
                        { key: i, className: 'tm11-thread-item' },
                        `✦ ${typeof ec === 'string' ? ec : ec?.text || ec?.summary || ''}`
                      )
                    )
                  )
                : null,
              h(
                'div',
                { style: { display: 'flex', justifyContent: 'flex-end' } },
                h(
                  'button',
                  {
                    type: 'button',
                    className: 'tm12-speak-seal',
                    onClick: () => {
                      fireSfx('scroll', props);
                      setDreamModalOpen(false);
                    },
                  },
                  '晨钟破晓 · 收卷起驾'
                )
              )
            )
          )
        : null
    );
  }

  // =========================================================================
  // SCREEN 12: 「AI 沉浸多轮对手戏剧场」(`AiDramaTheaterScreen`)
  // =========================================================================
  function AiDramaTheaterScreen(props) {
    const { data, busy = false } = props;
    const ev = emperorLifeNormalizeView(data);
    const scene = ev.activeScene || null;

    const [speechInput, setSpeechInput] = React.useState('');
    const [insightOpen, setInsightOpen] = React.useState(false);
    const [editingProse, setEditingProse] = React.useState(false);
    const [editDraft, setEditDraft] = React.useState('');
    const streamEndRef = React.useRef(null);

    React.useEffect(() => {
      try {
        if (streamEndRef.current && typeof streamEndRef.current.scrollIntoView === 'function') {
          streamEndRef.current.scrollIntoView({ behavior: 'smooth', block: 'end' });
        }
      } catch {
        // Headless SSR safe
      }
    }, [scene?.id, scene?.turnCount, scene?.npcSpeech?.length]);

    // Graceful empty-stage fallback when no activeScene exists
    if (!scene) {
      return h(
        'section',
        { className: 'tm12-root', 'aria-label': 'AI 沉浸多轮对手戏剧场' },
        h('style', { 'data-tm-emperor-life': '1' }, EMPEROR_LIFE_THEATER_CSS),
        h(FullBleedBackdrop, {
          primaryFile: 'bg_13_palace_banquet_night.jpg',
          fallbackFile: 'bg_11_after_court_palace.jpg',
          className: 'tm12-bg-img',
          propResolver: props.resolveAssetUrl,
        }),
        h('div', { className: 'tm12-bg-vignette', 'aria-hidden': 'true' }),
        renderLanternEmbers(14),
        h(
          'div',
          {
            style: {
              position: 'relative',
              zIndex: 20,
              flex: 1,
              display: 'grid',
              placeItems: 'center',
              padding: '24px',
            },
          },
          h(
            'div',
            {
              className: 'tm11-lacquer-glass',
              style: {
                maxWidth: '460px',
                padding: '24px 26px',
                textAlign: 'center',
                display: 'flex',
                flexDirection: 'column',
                gap: '14px',
                alignItems: 'center',
              },
            },
            renderFrameCorners(),
            h('span', { className: 'tm12-ai-crest' }, '✦ AI 沉浸多轮对手戏剧场'),
            h('h2', { className: 'tm11-modal-title', style: { margin: 0, fontSize: '22px' } }, '丝竹暂歇 · 宫灯未冷'),
            h(
              'p',
              { style: { margin: 0, fontSize: '13.5px', lineHeight: 1.7, color: '#DED0B6' } },
              '当下尚无正在进行的对戏。请陛下返回紫禁皇城，择一宫苑去处或密召臣妃奇人，即刻启幕对戏。'
            ),
            h(
              'button',
              {
                type: 'button',
                className: 'tm12-speak-seal',
                onClick: () => {
                  fireSfx('scroll', props);
                  goToScreen(getAfterCourtScreenId(), props);
                },
              },
              '返回紫禁皇城'
            )
          )
        )
      );
    }

    const venueMeta = EMPEROR_LIFE_DEFAULT_VENUES.find(v => v.id === scene.venueId) || null;
    const rawBackdrop =
      (scene.venueId === 'leopard_house' || scene.venueId === 'grand_hunt') &&
      (!scene.backdropKey || scene.backdropKey === 'bg_11_after_court_palace.jpg')
        ? 'bg_15_leopard_house_archery.jpg'
        : scene.backdropKey || scene.backdrop || venueMeta?.backdropKey || 'bg_11_after_court_palace.jpg';
    const backdropFile = emperorLifeNormalizeAsset(rawBackdrop);
    const atmKind = String(scene.atmosphereKind || '');
    const isSnowScene = atmKind === 'snow' || backdropFile.includes('kunning_snow') || scene.venueId === 'harem_night';
    const isIncenseScene =
      atmKind === 'incense' ||
      backdropFile.includes('warm_pavilion') ||
      scene.venueId === 'study_arts' ||
      scene.venueId === 'alchemy_stargaze' ||
      scene.venueId === 'imperial_clinic';

    const partnerId = scene.partner?.id || scene.partnerId || null;
    const partnerObj =
      scene.partner ||
      (partnerId && (data?.courtView?.ministers?.[partnerId] || data?.haremView?.consorts?.[partnerId])) ||
      null;
    const partnerName = scene.partner?.name || scene.partnerName || partnerObj?.name || '宫廷侍从';
    const partnerTitle =
      scene.partner?.title ||
      scene.partnerTitle ||
      scene.partnerRole ||
      partnerObj?.officeTitle ||
      partnerObj?.title ||
      '御前侍对';
    const partnerMood = scene.partnerMood || scene.mood || '拱手凝神';
    const partnerSpriteInput = {
      ...(partnerObj || {}),
      ...(scene.partner || {}),
      id: partnerId || partnerObj?.id || '',
      name: partnerName,
      spriteKey: scene.spriteKey || scene.partner?.spriteKey || partnerObj?.spriteKey || undefined,
    };
    const partnerSpriteUrl = resolveSpriteArt(partnerSpriteInput, props.resolveAssetUrl);

    const history = Array.isArray(scene.history) ? scene.history : Array.isArray(scene.turns) ? scene.turns : [];
    const trustVal = Math.max(0, Math.min(100, Number(scene.trust ?? scene.favor ?? 50)));
    const fearVal = Math.max(0, Math.min(100, Number(scene.fear ?? scene.wariness ?? 30)));

    const latestTurn = history.length > 0 ? history[history.length - 1] : null;
    const stageDirection =
      scene.stageDirection ||
      latestTurn?.stageDirection ||
      `烛影轻摇，${partnerName}微微敛容，静候天子示下。`;
    const dialogueText =
      scene.npcSpeech ||
      scene.text ||
      scene.currentSpeech ||
      latestTurn?.npcSpeech ||
      latestTurn?.text ||
      '「陛下驾临，实乃意外之喜。不知圣意此来，有何垂询？」';

    const effectTags = emperorLifeExtractEffects(
      scene.worldEffectsSummary || scene.effectsSummary || latestTurn?.effects || latestTurn?.worldEffectsSummary
    );

    const innerThought = scene.innerThought || latestTurn?.innerThought || '';
    const insightRevealed = Boolean(
      scene.insightUnlocked ||
        scene.insightRevealed ||
        (innerThought && scene.insightUnlocked !== false && scene.insightLocked !== true && scene.canRevealInsight !== true)
    );

    const isConcluded = Boolean(scene.concluded || scene.status === 'concluded');
    const conclusionSummary =
      scene.conclusionSummary ||
      scene.summary ||
      `是日圣驾游历${scene.venueTitle || venueMeta?.title || '宫苑'}，与${partnerName}深谈数合，起居注已录其始末。`;

    const isLiveLlm = scene.source === 'llm' || scene.source === 'agent' || scene.directorSource === 'llm';
    const aiFallbackReason = String(scene.aiFallbackReason || latestTurn?.aiFallbackReason || '').trim();

    const sceneVersions = Array.isArray(scene.versions) && scene.versions.length > 0 ? scene.versions : [];
    const activeVerIdx = Math.max(
      0,
      Math.min(Math.max(0, sceneVersions.length - 1), Number(scene.activeVersionIndex) || 0)
    );
    const curAiCfg = data?.emperorView?.aiConfig || {};
    const styleShortMap = {
      chronicle: '史传',
      palace_romance: '旖旎',
      palace_unbounded: '欢好',
      political_noir: '权谋',
      tavern_longform: '长文',
    };
    const lengthShortMap = { concise: '精炼', standard: '沉浸', longform: '畅写' };
    const aiBadgeShort = `${styleShortMap[curAiCfg.narrativeStyle || scene.narrativeStyle] || '旖旎'}·${lengthShortMap[curAiCfg.proseLength || scene.proseLength] || '沉浸'}`;

    async function handleTavernAction(actionName, extra = {}) {
      if (busy) return;
      fireSfx(actionName === 'switch_version' ? 'click' : 'scroll', props);
      await emitIntent(
        createPlayerIntent('SCENE_INTERACT', {
          sceneId: scene.id,
          action: actionName,
          ...extra,
        }),
        props
      );
    }

    async function handleRevealInsight() {
      if (busy) return;
      fireSfx('whisper', props);
      setInsightOpen(true);
      await emitIntent(
        createPlayerIntent('SCENE_INTERACT', {
          sceneId: scene.id,
          revealInsight: true,
        }),
        props
      );
    }

    async function handleFreeformSubmit(e) {
      if (e && typeof e.preventDefault === 'function') e.preventDefault();
      const clean = speechInput.trim();
      if (!clean || busy || isConcluded) return;
      fireSfx('scroll', props);
      setSpeechInput('');
      await emitIntent(
        createPlayerIntent('SCENE_INTERACT', {
          sceneId: scene.id,
          speech: clean,
          text: clean,
          tone: '温言抚慰',
          toneId: 'warm',
        }),
        props
      );
    }

    async function handleConcludeAndReturn(destScreen = null) {
      if (busy) return;
      fireSfx('scroll', props);
      fireSeal('起驾回宫', props);
      await emitIntent(createPlayerIntent('CONCLUDE_SCENE', { sceneId: scene.id }), props);
      goToScreen(destScreen || getAfterCourtScreenId(), props);
    }

    const renderHistory =
      history.length > 0
        ? history
        : [
            {
              turn: 1,
              playerAction: null,
              speaker: partnerName,
              stageDirection,
              npcSpeech: dialogueText,
              text: dialogueText,
            },
          ];

    return h(
      'section',
      {
        className: 'tm12-root',
        'aria-label': `AI 对戏卷轴：${scene.venueTitle || '紫禁夜话'}`,
      },
      h('style', { 'data-tm-emperor-life': '1' }, EMPEROR_LIFE_THEATER_CSS),

      // Full-Bleed Palace / Garden / Study Backdrop
      h(FullBleedBackdrop, {
        primaryFile: backdropFile,
        fallbackFile: 'bg_11_after_court_palace.jpg',
        className: 'tm12-bg-img',
        propResolver: props.resolveAssetUrl,
      }),
      h('div', { className: 'tm12-bg-vignette', 'aria-hidden': 'true' }),
      isSnowScene && typeof SnowFx === 'function' ? h(SnowFx, { count: 24 }) : null,
      isIncenseScene && typeof SmokeFx === 'function'
        ? h(SmokeFx, { left: '34%', bottom: '42%', width: 110, height: 170 })
        : null,

      // Clean 2-Column Composition: Unobstructed Stage Sprite (Left) + Mounted Song-Ming Story Scroll (Right)
      h(
        'div',
        { className: 'tm12-minimal-shell' },

        // Left Stage: Full-Height Character Sprite
        h(
          'div',
          { className: 'tm12-stage-left' },
          h('div', { className: 'tm12-stage-plaque' }, `${scene.venueTitle || venueMeta?.title || '紫禁夜话'}`),
          h(
            'div',
            { className: 'tm12-stage-figure', 'aria-hidden': 'true' },
            typeof StageAura === 'function' && partnerSpriteUrl
              ? h(StageAura, {
                  src: partnerSpriteUrl,
                  alt: partnerName,
                  mood: isSnowScene ? 'moon' : 'candle',
                  speaking: true,
                  enterKey: `${scene.id}:${partnerName}`,
                  height: '100%',
                  maxWidth: '100%',
                })
              : partnerSpriteUrl
                ? h('img', {
                    src: partnerSpriteUrl,
                    alt: partnerName,
                    className: 'tm12-sprite-standalone tm-sprite-breathe',
                  })
                : null
          ),
          h(
            'div',
            { className: 'tm12-stage-footplate' },
            h(
              'div',
              { className: 'tm12-footplate-top' },
              h('span', { className: 'tm12-footplate-name' }, partnerName),
              h('span', { className: 'tm12-footplate-mood' }, partnerMood)
            ),
            h('div', { className: 'tm12-footplate-meta' }, `${partnerTitle} · 圣眷 ${trustVal} · 戒心 ${fearVal}`)
          )
        ),

        // Right Column: Xuan-Paper Story Scroll
        h(
          'section',
          { className: 'tm12-scroll-book', 'aria-label': '御前对戏书卷' },
          h(
            'div',
            { className: 'tm12-scroll-paper' },

            // Scroll Header
            h(
              'header',
              { className: 'tm12-scroll-head' },
              h(
                'div',
                { className: 'tm12-scroll-title' },
                h('strong', null, `${partnerName} · ${partnerTitle}`),
                isLiveLlm
                  ? h('span', { className: 'tm12-status-badge llm', title: '由酒馆实时大模型直写演绎' }, '✨ 实时 AI 演绎')
                  : h(
                      'button',
                      {
                        type: 'button',
                        className: 'tm12-status-badge fallback',
                        disabled: busy || isConcluded,
                        title: aiFallbackReason || '模型未响应，点此可重写重试',
                        onClick: () => {
                          if (!busy && !isConcluded) handleTavernAction('regenerate');
                        },
                      },
                      '⚠ 本地兜底'
                    )
              ),
              h(
                'div',
                { className: 'tm12-scroll-head-actions' },
                h(
                  'button',
                  {
                    type: 'button',
                    className: 'tm12-paper-link' + (insightOpen ? ' active' : ''),
                    onClick: () => setInsightOpen(v => !v),
                  },
                  '心声'
                ),
                typeof props.onOpenAiDispatch === 'function'
                  ? h(
                      'button',
                      {
                        type: 'button',
                        className: 'tm12-paper-link',
                        title: '调整写作风格、篇幅、双模型与预设',
                        onClick: () => props.onOpenAiDispatch(),
                      },
                      `AI设置 · ${aiBadgeShort}`
                    )
                  : null,
                h(
                  'button',
                  {
                    type: 'button',
                    className: 'tm12-paper-exit',
                    disabled: busy,
                    onClick: () => handleConcludeAndReturn(getAfterCourtScreenId()),
                  },
                  '起驾回宫'
                )
              )
            ),

            // Transparent AI Fallback Notice Banner when model fell back offline
            !isLiveLlm && aiFallbackReason
              ? h(
                  'div',
                  { className: 'tm12-fallback-banner', role: 'status' },
                  h('span', null, `⚠ 本回合已回退至本地兜底演绎：${aiFallbackReason}`),
                  !isConcluded
                    ? h(
                        'button',
                        {
                          type: 'button',
                          className: 'tm12-paper-link active',
                          disabled: busy,
                          onClick: () => handleTavernAction('regenerate'),
                        },
                        '↻ 重试 AI'
                      )
                    : null
                )
              : null,

            // Optional Inline Heart-Reading Slip
            insightOpen
              ? h(
                  'div',
                  { className: 'tm12-inline-insight' },
                  insightRevealed && innerThought
                    ? h('span', null, `心声：「${innerThought}」`)
                    : h(
                        React.Fragment,
                        null,
                        h('span', null, `${partnerName}眸光深敛，尚难辨其肺腑真意。`),
                        !isConcluded
                          ? h(
                              'button',
                              {
                                type: 'button',
                                className: 'tm12-paper-link active',
                                disabled: busy,
                                onClick: handleRevealInsight,
                              },
                              '察言观色'
                            )
                          : null
                      )
                )
              : null,

            // Continuous Conversation Stream
            h(
              'div',
              { className: 'tm12-story-stream' },
              renderHistory.map((turn, idx) => {
                const isLatest = idx === renderHistory.length - 1;
                const pText = turn.playerAction?.text || turn.playerSpeech || '';
                const sDir = isLatest ? stageDirection : turn.stageDirection || '';
                const prose = isLatest ? dialogueText : turn.npcSpeech || turn.text || '';
                const turnEffects = emperorLifeExtractEffects(
                  turn.worldEffectsSummary ||
                    turn.effects ||
                    (isLatest ? scene.worldEffectsSummary || scene.effectsSummary : null)
                );
                return h(
                  'article',
                  { key: `${turn.turn || idx}-${idx}`, className: 'tm12-story-turn' },
                  pText ? h('div', { className: 'tm12-emperor-quote' }, `朕：「${pText}」`) : null,
                  sDir ? h('div', { className: 'tm12-prose-stage' }, sDir) : null,
                  isLatest && editingProse
                    ? h(
                        'div',
                        { style: { display: 'flex', flexDirection: 'column', gap: '7px' } },
                        h('textarea', {
                          className: 'tm12-paper-edit',
                          value: editDraft,
                          onChange: e => setEditDraft(e.target.value),
                        }),
                        h(
                          'div',
                          { style: { display: 'flex', gap: '6px', justifyContent: 'flex-end' } },
                          h(
                            'button',
                            { type: 'button', className: 'tm12-paper-link', onClick: () => setEditingProse(false) },
                            '取消'
                          ),
                          h(
                            'button',
                            {
                              type: 'button',
                              className: 'tm12-paper-exit',
                              disabled: busy || !editDraft.trim(),
                              onClick: async () => {
                                await handleTavernAction('edit_text', { editedText: editDraft });
                                setEditingProse(false);
                              },
                            },
                            '保存改文'
                          )
                        )
                      )
                    : h('div', { className: 'tm12-prose-body tm12-dialogue-text' }, prose),

                  // Crisp Dialogue Impact Pills right underneath each NPC turn
                  turnEffects.length > 0
                    ? h(
                        'div',
                        { className: 'tm12-impact-strip', 'aria-label': '对话实效回响' },
                        turnEffects.map((effText, eIdx) => {
                          const pill = emperorLifeClassifyImpactPill(effText);
                          return h(
                            'span',
                            { key: eIdx, className: `tm12-impact-pill ${pill.tone}` },
                            pill.label
                          );
                        })
                      )
                    : null,

                  // Micro-Tools right under the latest reply
                  isLatest && !isConcluded && !editingProse
                    ? h(
                        'div',
                        { className: 'tm12-micro-tools tm12-tavern-bar' },
                        h(
                          'div',
                          { className: 'tm12-micro-group' },
                          h(
                            'button',
                            {
                              type: 'button',
                              className: 'tm12-micro-btn',
                              disabled: busy,
                              onClick: () => handleTavernAction('continue'),
                            },
                            busy ? '续写中…' : '✦ 续写'
                          ),
                          h(
                            'button',
                            {
                              type: 'button',
                              className: 'tm12-micro-btn',
                              disabled: busy,
                              onClick: () => handleTavernAction('regenerate'),
                            },
                            '↻ 重写'
                          ),
                          sceneVersions.length > 1
                            ? h(
                                'span',
                                {
                                  className: 'tm12-swipe-group',
                                  style: {
                                    display: 'inline-flex',
                                    alignItems: 'center',
                                    gap: '4px',
                                    fontSize: '12px',
                                    color: '#745A3A',
                                  },
                                },
                                h(
                                  'button',
                                  {
                                    type: 'button',
                                    className: 'tm12-micro-btn',
                                    disabled: busy || activeVerIdx <= 0,
                                    onClick: () =>
                                      handleTavernAction('switch_version', { versionIndex: activeVerIdx - 1 }),
                                  },
                                  '‹'
                                ),
                                h('span', null, `${activeVerIdx + 1}/${sceneVersions.length}`),
                                h(
                                  'button',
                                  {
                                    type: 'button',
                                    className: 'tm12-micro-btn',
                                    disabled: busy || activeVerIdx >= sceneVersions.length - 1,
                                    onClick: () =>
                                      handleTavernAction('switch_version', { versionIndex: activeVerIdx + 1 }),
                                  },
                                  '›'
                                )
                              )
                            : null,
                          h(
                            'button',
                            {
                              type: 'button',
                              className: 'tm12-micro-btn',
                              disabled: busy,
                              onClick: () => {
                                setEditDraft(dialogueText);
                                setEditingProse(true);
                              },
                            },
                            '✎ 改文'
                          )
                        )
                      )
                    : null
                );
              }),
              h('div', { ref: streamEndRef })
            ),

            // Single-Row Freeform Input Bar
            isConcluded
              ? h(
                  'div',
                  { className: 'tm12-compose-bar', style: { justifyContent: 'space-between' } },
                  h('span', { style: { fontSize: '13.5px', color: '#5A4228' } }, conclusionSummary),
                  h(
                    'button',
                    {
                      type: 'button',
                      className: 'tm12-compose-send',
                      disabled: busy,
                      onClick: () => handleConcludeAndReturn(getAfterCourtScreenId()),
                    },
                    '起驾回宫'
                  )
                )
              : h(
                  'form',
                  { className: 'tm12-compose-bar', onSubmit: handleFreeformSubmit },
                  h('input', {
                    type: 'text',
                    className: 'tm12-compose-input',
                    disabled: busy,
                    value: speechInput,
                    placeholder: busy
                      ? '对方思忖回应中…'
                      : `对${partnerName}说点什么，或写下神态动作，回车发送…`,
                    onChange: e => setSpeechInput(e.target.value),
                  }),
                  h(
                    'button',
                    {
                      type: 'submit',
                      className: 'tm12-compose-send',
                      disabled: busy || !speechInput.trim(),
                    },
                    busy ? '推演中…' : '宣谕'
                  )
                )
          )
        )
      )
    );
  }

  return Object.freeze({
    AfterCourtPalaceScreen,
    AiDramaTheaterScreen,
  });
}
