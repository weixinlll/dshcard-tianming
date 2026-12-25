import {
  V4_SCREENS,
  createPlayerIntent,
  resolvePortraitFile,
  resolveSpriteFile,
  formatEraYearLabel,
  formatLunarMonth,
} from '../contracts.mjs';

/**
 * Layer 4a Museum-Grade Song-Ming Couture Screens:
 * - Screen 11 (`after_court`): 「皇帝的一天 · 十二时辰与退朝燕居」
 * - Screen 12 (`ai_theater`): 「AI 沉浸多轮对手戏剧场」
 *
 * Strictly decoupled from Layer 1/2/3/4b (imports ONLY `../contracts.mjs`).
 * Compatible with Real React (DSH Tavern Shadow DOM), Micro-React (dev-server), and headless Node tests:
 * - Zero `useMemo` / `React.memo`
 * - Zero `Math.random()` inside render
 * - All top-level symbols prefixed with `EMPEROR_LIFE_` / `emperorLife` for `build.mjs` single-closure safety
 * - Pure Song-Ming classical Chinese UI (zero English visible text, zero native gray scrollbars)
 */

const EMPEROR_LIFE_DAY_PHASES = Object.freeze([
  Object.freeze({
    id: 'dawn_wake',
    short: '卯辰·晨起',
    label: '卯辰·乾清晨起',
    screenTitle: '乾清晨起',
    prompt: '乾清宫晨曦初透，御茶初沏，可览天象御膳、轻问内侍，或择先召近臣。',
    backdropFile: 'bg_14_imperial_morning_chamber.jpg',
    fallbackBackdropFile: 'bg_11_after_court_palace.jpg',
    toneClass: 'phase-dawn',
  }),
  Object.freeze({
    id: 'morning_court',
    short: '巳时·朝堂',
    label: '巳时·宣政朝堂',
    screenTitle: '紫禁朝堂',
    prompt: '皇极殿金钟微鸣，可临轩议政、披阅章奏、展观山河舆图，亦可径往后宫或微服偷闲。',
    backdropFile: 'bg_22_forbidden_city_hall.jpg',
    fallbackBackdropFile: 'bg_04_golden_hall.jpg',
    toneClass: 'phase-court',
  }),
  Object.freeze({
    id: 'midday_rest',
    short: '午未·午膳',
    label: '午未·午膳经筵',
    screenTitle: '午膳经筵',
    prompt: '午后日影微斜，最宜御书房读史参政、西苑射猎舒筋，或御花园听琴小憩。',
    backdropFile: 'bg_23_taiye_garden_guqin.jpg',
    fallbackBackdropFile: 'bg_11_after_court_palace.jpg',
    toneClass: 'phase-midday',
  }),
  Object.freeze({
    id: 'after_court',
    short: '申酉·退朝',
    label: '申酉·暮色燕居',
    screenTitle: '退朝燕居',
    prompt: '太液暮色初合，红灯渐映琼楼，择一去处私行即启 AI 多轮沉浸对手戏。',
    backdropFile: 'bg_11_after_court_palace.jpg',
    fallbackBackdropFile: 'bg_11_after_court_palace.jpg',
    toneClass: 'phase-dusk',
  }),
  Object.freeze({
    id: 'palace_night',
    short: '戌亥·夜宴',
    label: '戌亥·宫闱夜色',
    screenTitle: '宫闱夜色',
    prompt: '宫灯长明，更鼓初起，最宜乾清赐酒密晤、椒房夜话、微服出宫或安寝占梦。',
    backdropFile: 'bg_13_palace_banquet_night.jpg',
    fallbackBackdropFile: 'bg_11_after_court_palace.jpg',
    toneClass: 'phase-night',
  }),
]);

const EMPEROR_LIFE_PHASE_LABEL_MAP = Object.freeze({
  dawn_wake: '卯辰·乾清晨起',
  morning_court: '巳时·早朝临轩',
  midday_rest: '午未·午膳经筵',
  after_court: '申酉·暮色燕居',
  palace_night: '戌亥·宫闱夜色',
});

const EMPEROR_LIFE_BACKDROP_MAP = Object.freeze({
  after_court: 'bg_11_after_court_palace.jpg',
  imperial_garden: 'bg_23_taiye_garden_guqin.jpg',
  alchemy_stargaze: 'bg_19_observatory_night.jpg',
  night_market: 'bg_12_night_market_beijing.jpg',
  incognito_beijing: 'bg_12_night_market_beijing.jpg',
  palace_banquet: 'bg_13_palace_banquet_night.jpg',
  private_banquet: 'bg_13_palace_banquet_night.jpg',
  kunning_snow: 'bg_08_kunning_snow.jpg',
  harem_night: 'bg_08_kunning_snow.jpg',
  warm_pavilion: 'bg_07_warm_pavilion.jpg',
  study_arts: 'bg_20_wenhua_study.jpg',
  midday_banquet: 'bg_21_midday_banquet.jpg',
  morning_chamber: 'bg_14_imperial_morning_chamber.jpg',
  morning_toilette: 'bg_14_imperial_morning_chamber.jpg',
  dawn_wake: 'bg_14_imperial_morning_chamber.jpg',
  morning_court: 'bg_22_forbidden_city_hall.jpg',
  leopard_house: 'bg_15_leopard_house_archery.jpg',
  archery_ground: 'bg_15_leopard_house_archery.jpg',
});

const EMPEROR_LIFE_DEFAULT_VENUES = Object.freeze([
  Object.freeze({
    id: 'morning_toilette',
    title: '乾清晨起漱盥',
    subtitle: '晨曦听象 · 选膳理容',
    sealGlyph: '晨',
    timeHint: '卯辰·晨起',
    preferredPhases: Object.freeze(['dawn_wake']),
    energyCost: 0,
    effectPreview: '舒缓劳心 · 听天象密禀 · 蓄养晨气',
    backdropKey: 'bg_14_imperial_morning_chamber.jpg',
    sfx: 'lantern',
    pickerKind: null,
  }),
  Object.freeze({
    id: 'midday_banquet',
    title: '午膳赏菜经筵',
    subtitle: '传膳赐臣 · 讲史论政',
    sealGlyph: '膳',
    timeHint: '午未·午膳',
    preferredPhases: Object.freeze(['midday_rest']),
    energyCost: 0,
    effectPreview: '赏膳笼臣 · 恢复龙体 · 探问朝情',
    backdropKey: 'bg_21_midday_banquet.jpg',
    sfx: 'goblet',
    pickerKind: 'minister',
  }),
  Object.freeze({
    id: 'imperial_garden',
    title: '御花园听琴',
    subtitle: '太液澄波 · 抚琴忘机',
    sealGlyph: '琴',
    timeHint: '午未·申酉',
    preferredPhases: Object.freeze(['midday_rest', 'after_court']),
    energyCost: 1,
    effectPreview: '舒缓劳心 · 涵养文采 · 偶遇知音',
    backdropKey: 'bg_23_taiye_garden_guqin.jpg',
    sfx: 'scroll',
    pickerKind: null,
  }),
  Object.freeze({
    id: 'leopard_house',
    title: '西苑豹房骑射',
    subtitle: '校场试弓 · 虎贲演武',
    sealGlyph: '射',
    timeHint: '午未·申酉',
    preferredPhases: Object.freeze(['midday_rest', 'after_court']),
    energyCost: 1,
    effectPreview: '强健龙体 · 精进武略 · 亲近勋贵',
    backdropKey: 'bg_15_leopard_house_archery.jpg',
    sfx: 'drum',
    pickerKind: null,
  }),
  Object.freeze({
    id: 'study_arts',
    title: '文华御书房',
    subtitle: '经筵读史 · 密参机务',
    sealGlyph: '书',
    timeHint: '卯辰·午未',
    preferredPhases: Object.freeze(['dawn_wake', 'midday_rest', 'after_court']),
    energyCost: 1,
    effectPreview: '深研心术 · 增进圣学 · 洞察朝机',
    backdropKey: 'bg_20_wenhua_study.jpg',
    sfx: 'scroll',
    pickerKind: null,
  }),
  Object.freeze({
    id: 'private_banquet',
    title: '乾清夜宴赐酒',
    subtitle: '金屏对弈 · 推杯试心',
    sealGlyph: '宴',
    timeHint: '申酉·戌亥',
    preferredPhases: Object.freeze(['after_court', 'palace_night']),
    energyCost: 1,
    effectPreview: '密晤朝臣 · 察言观色 · 套取密闻',
    backdropKey: 'bg_13_palace_banquet_night.jpg',
    sfx: 'goblet',
    pickerKind: 'minister',
  }),
  Object.freeze({
    id: 'harem_night',
    title: '椒房夜话翻牌',
    subtitle: '绿头宣召 · 红烛温存',
    sealGlyph: '椒',
    timeHint: '戌亥·宫闱',
    preferredPhases: Object.freeze(['after_court', 'palace_night']),
    energyCost: 1,
    effectPreview: '后宫温存 · 抚慰劳心 · 探听枕边风',
    backdropKey: 'bg_08_kunning_snow.jpg',
    sfx: 'lantern',
    pickerKind: 'consort',
  }),
  Object.freeze({
    id: 'alchemy_stargaze',
    title: '丹房观星祈雨',
    subtitle: '钦天测象 · 格物求玄',
    sealGlyph: '星',
    timeHint: '戌亥·夜色',
    preferredPhases: Object.freeze(['palace_night', 'after_court']),
    energyCost: 1,
    effectPreview: '玄修格物 · 观象占运 · 偶得奇验',
    backdropKey: 'bg_19_observatory_night.jpg',
    sfx: 'bell',
    pickerKind: null,
  }),
  Object.freeze({
    id: 'incognito_beijing',
    title: '微服出宫夜行',
    subtitle: '前门雨灯 · 茶楼暗访',
    sealGlyph: '微',
    timeHint: '申酉·戌亥',
    preferredPhases: Object.freeze(['after_court', 'palace_night']),
    energyCost: 1,
    effectPreview: '夜访京师 · 暗察民瘼 · 震慑奸商',
    backdropKey: 'bg_12_night_market_beijing.jpg',
    sfx: 'lantern',
    pickerKind: null,
  }),
]);

const EMPEROR_LIFE_IMPERIAL_TONES = Object.freeze([
  Object.freeze({ id: 'warm', label: '温言抚慰', stamp: '温言', hint: '以情动人，卸其心防' }),
  Object.freeze({ id: 'wrath', label: '拍案震怒', stamp: '天威', hint: '雷霆威压，震慑胆魄' }),
  Object.freeze({ id: 'scheming', label: '笑里藏刀', stamp: '权术', hint: '暗藏机锋，套取真话' }),
  Object.freeze({ id: 'playful', label: '随性戏谑', stamp: '戏谑', hint: '微服雅趣，出其不意' }),
]);

const EMPEROR_LIFE_TALENT_META = Object.freeze([
  Object.freeze({ key: 'statecraft', label: '帝王心术', seal: '术', tone: '#D9AE62' }),
  Object.freeze({ key: 'learning', label: '圣学文采', seal: '文', tone: '#8EC4B4' }),
  Object.freeze({ key: 'martial', label: '弓马武略', seal: '武', tone: '#D46A5B' }),
  Object.freeze({ key: 'mysticism', label: '玄修格物', seal: '玄', tone: '#A8B7E0' }),
]);

const EMPEROR_LIFE_FOLK_SUMMONS = Object.freeze([
  Object.freeze({
    id: 'folk_storyteller',
    name: '前门老茶客 · 柳敬亭',
    title: '京师说书奇人',
    kind: 'folk',
    venueId: 'incognito_beijing',
    portrait: 'portrait_censor_qingliu.jpg',
    note: '洞悉市井暗流与九边风闻',
  }),
  Object.freeze({
    id: 'folk_merchant',
    name: '徽州大盐商 · 汪伯年',
    title: '通州商帮执耳',
    kind: 'folk',
    venueId: 'incognito_beijing',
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

function emperorLifeFormatReignDate(cal) {
  const era = cal?.eraName || '崇祯';
  const yr = typeof formatEraYearLabel === 'function' ? formatEraYearLabel(cal?.eraYear || 1) : `${cal?.eraYear || 1}年`;
  const mo = typeof formatLunarMonth === 'function' ? formatLunarMonth(cal?.month || 11) : `${cal?.month || 11}月`;
  return `${era}${yr}·${mo}`;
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

function emperorLifeNormalizeView(data) {
  const ev = data?.emperorView || {};
  const emp = data?.emperor || {};
  const dayPhase = ev.dayPhase || emp.dayPhase || 'after_court';
  const phaseMeta =
    EMPEROR_LIFE_DAY_PHASES.find(p => p.id === dayPhase) || EMPEROR_LIFE_DAY_PHASES[3];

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

  // Merge domain-supplied venues with museum defaults so all 7 always have crisp metadata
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
        title: v.title || v.name || '宫苑私行',
        subtitle: v.subtitle || v.poeticLine || '紫禁清游',
        sealGlyph: String(v.sealBadge || v.title || v.name || '游').slice(0, 1),
        timeHint: v.phaseTag || v.timeHint || '申酉·戌亥',
        preferredPhases: v.preferredPhases || (v.preferredPhase ? [v.preferredPhase] : ['after_court', 'palace_night']),
        energyCost: Number.isFinite(Number(v.energyCost)) ? Number(v.energyCost) : 1,
        effectPreview: v.effectPreview || v.summary || '陶冶心境 · 暗察世情',
        backdropKey: v.backdropKey || 'bg_11_after_court_palace.jpg',
        sfx: v.sfx || 'scroll',
        pickerKind: v.selectablePartnerKind || (v.id === 'private_banquet' ? 'minister' : v.id === 'harem_night' ? 'consort' : null),
      };
      const mergedPreferred = Array.isArray(v.preferredPhases)
        ? v.preferredPhases
        : v.preferredPhase
          ? Array.from(new Set([v.preferredPhase, ...(base.preferredPhases || [])]))
          : base.preferredPhases;
      const mergedBackdrop = EMPEROR_LIFE_BACKDROP_MAP[v.id] || base.backdropKey || v.backdropKey || v.backdrop;
      venueMap.set(v.id, {
        ...base,
        ...v,
        title: v.title || v.name || base.title,
        subtitle: v.subtitle || v.tagline || base.subtitle,
        sealGlyph: v.sealBadge ? String(v.sealBadge).slice(0, 1) : base.sealGlyph,
        timeHint: v.phaseTag || v.timeHint || base.timeHint,
        preferredPhases: mergedPreferred,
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

  // Respect domain-projected dayPhases if provided (seamless 3-phase -> 5-phase expansion)
  const availableDayPhases =
    Array.isArray(ev.dayPhases) && ev.dayPhases.length > 0
      ? ev.dayPhases.map(dp => {
          const id = typeof dp === 'string' ? dp : dp?.id || dp?.phase;
          const known = EMPEROR_LIFE_DAY_PHASES.find(p => p.id === id);
          if (known) {
            return {
              ...known,
              short: dp?.shortLabel || dp?.short || known.short,
              label: dp?.label || dp?.fullLabel || known.label,
            };
          }
          return {
            id: id || 'after_court',
            short: dp?.shortLabel || dp?.label || '燕居',
            label: dp?.label || '退朝燕居',
            screenTitle: dp?.shortLabel || '退朝燕居',
            prompt: EMPEROR_LIFE_DAY_PHASES[3].prompt,
            backdropFile: 'bg_11_after_court_palace.jpg',
            fallbackBackdropFile: 'bg_11_after_court_palace.jpg',
            toneClass: 'phase-dusk',
            jumpsToMap: id === 'morning_court',
          };
        })
      : EMPEROR_LIFE_DAY_PHASES;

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
            ? { label: t, hint: 'AI 依据天子言行实时凝练之朝野观感' }
            : { label: t?.label || t?.name || '', hint: t?.hint || 'AI 依据天子言行实时凝练之朝野观感' }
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
  const dailyLog = Array.isArray(ev.dailyLog || emp.dailyLog) ? (ev.dailyLog || emp.dailyLog) : [];
  const dayNumber = Math.max(1, Number(ev.dayNumber ?? emp.dayNumber ?? 1) || 1);

  return {
    name: ev.name || emp.name || '朱由检',
    age: Number(ev.age ?? emp.age ?? 18) || 18,
    ageLabel: ev.ageLabel || `圣龄 ${Number(ev.age ?? emp.age ?? 18) || 18} 岁`,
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
    dayPhaseLabel: ev.dayPhaseLabel || EMPEROR_LIFE_PHASE_LABEL_MAP[dayPhase] || phaseMeta.label,
    dayPhaseBackdropKey: ev.dayPhaseBackdropKey || phaseMeta.backdropFile,
    dayPhases: availableDayPhases,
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
    dayLabel: ev.dayLabel || `圣驾第${emperorLifeToCnNum(dayNumber)}日`,
    absentCourtStreak: Math.max(0, Number(ev.absentCourtStreak ?? emp.absentCourtStreak ?? 0) || 0),
    haremDaysStreak: Math.max(0, Number(ev.haremDaysStreak ?? emp.haremDaysStreak ?? 0) || 0),
    lifestyleStyle: ev.lifestyleStyle || emp.lifestyleStyle || 'balanced',
    lifestyleTagline: ev.lifestyleTagline || emp.lifestyleTagline || '',
    freedomStatusLabel: ev.freedomStatusLabel || emp.freedomStatusLabel || '随心御宇 · 无拘时辰',
  };
}

const EMPEROR_LIFE_THEATER_CSS = `
/* ============================================================================
 * Screen 11 (退朝燕居·皇帝的一天) & Screen 12 (AI 沉浸多轮对手戏剧场)
 * Song-Ming Museum Couture: Translucent Black-Lacquer Gold Glass, Silk-Mounted
 * Candlelit Portraits, Carved Jade Seals, Zero Ugly Web Rectangles & Zero Gray Scrollbars
 * ============================================================================ */

@keyframes tm11-ember-float {
  0% {
    opacity: 0;
    transform: translate3d(0, 12px, 0) scale(0.75);
  }
  25% {
    opacity: 0.72;
  }
  75% {
    opacity: 0.55;
    transform: translate3d(12px, -26px, 0) scale(1.1);
  }
  100% {
    opacity: 0;
    transform: translate3d(-6px, -52px, 0) scale(0.65);
  }
}
@keyframes tm11-lantern-breathe {
  0%, 100% {
    box-shadow: 0 0 12px rgba(226, 178, 92, 0.24), inset 0 0 14px rgba(226, 178, 92, 0.12);
  }
  50% {
    box-shadow: 0 0 24px rgba(235, 190, 102, 0.48), inset 0 0 20px rgba(235, 190, 102, 0.22);
  }
}
@keyframes tm12-stage-enter {
  0% {
    opacity: 0.78;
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
  height: 100vh;
  min-height: 620px;
  overflow: hidden;
  background: radial-gradient(ellipse at 52% 42%, #291F18 0%, #14100C 66%, #090706 100%);
  color: #F4EAD6;
  font-family: var(--tm-serif, "Huiwen-mincho", "Zhuque Fangsong", "Noto Serif SC", "Songti SC", "STSong", serif);
  user-select: none;
}
.tm11-root *,
.tm12-root * {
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
  transition: filter 0.6s ease, opacity 0.45s ease;
}
.tm11-bg-img.phase-dawn {
  filter: brightness(0.96) saturate(1.04) contrast(1.02);
}
.tm11-bg-img.phase-midday {
  filter: brightness(0.94) saturate(1.02);
}
.tm11-bg-img.phase-dusk {
  filter: brightness(0.92) saturate(1.06) contrast(1.03);
}
.tm11-bg-img.phase-night {
  filter: brightness(0.76) saturate(1.12) contrast(1.08) hue-rotate(-4deg);
}
.tm11-bg-vignette,
.tm12-bg-vignette {
  position: absolute;
  inset: 0;
  z-index: 1;
  pointer-events: none;
  background:
    radial-gradient(ellipse at 56% 42%, rgba(18, 13, 9, 0.04) 24%, rgba(12, 9, 7, 0.46) 82%, rgba(8, 6, 5, 0.72) 100%),
    linear-gradient(180deg, rgba(12, 9, 7, 0.48) 0%, rgba(12, 9, 7, 0.04) 22%, rgba(12, 9, 7, 0.06) 68%, rgba(10, 8, 6, 0.54) 100%);
}
.tm12-bg-vignette {
  background:
    radial-gradient(ellipse at 54% 34%, rgba(16, 12, 9, 0.04) 22%, rgba(11, 8, 6, 0.48) 78%, rgba(7, 5, 4, 0.76) 100%),
    linear-gradient(180deg, rgba(10, 8, 6, 0.52) 0%, rgba(10, 8, 6, 0.04) 20%, rgba(10, 8, 6, 0.14) 55%, rgba(9, 7, 5, 0.78) 100%);
}

/* Fallback subtle golden lantern embers */
.tm11-ember-layer {
  position: absolute;
  inset: 0;
  z-index: 3;
  pointer-events: none;
  overflow: hidden;
}
.tm11-ember-dot {
  position: absolute;
  border-radius: 50%;
  background: radial-gradient(circle, rgba(255, 224, 146, 0.92) 0%, rgba(226, 152, 62, 0.48) 56%, rgba(226, 152, 62, 0) 100%);
  animation-name: tm11-ember-float;
  animation-timing-function: ease-in-out;
  animation-iteration-count: infinite;
}

/* Song-Ming Carved Huiwen Gold Corner Ornaments (SVG overlay) */
.tm11-huiwen-corners {
  position: absolute;
  inset: 4px;
  pointer-events: none;
  z-index: 4;
}
.tm11-huiwen-c {
  position: absolute;
  width: 16px;
  height: 16px;
  opacity: 0.78;
}
.tm11-huiwen-c.tl { top: 0; left: 0; }
.tm11-huiwen-c.tr { top: 0; right: 0; transform: scaleX(-1); }
.tm11-huiwen-c.bl { bottom: 0; left: 0; transform: scaleY(-1); }
.tm11-huiwen-c.br { bottom: 0; right: 0; transform: scale(-1, -1); }

/* Shared Song-Ming Imperial Chronicle Tome Surface (Carved Dark Walnut + Brocade Grain + Antique Gold Filigree) */
.tm11-lacquer-glass {
  position: relative;
  background:
    repeating-linear-gradient(135deg, rgba(214, 174, 96, 0.032) 0 1px, transparent 1px 9px),
    repeating-linear-gradient(45deg, rgba(164, 42, 32, 0.025) 0 1px, transparent 1px 11px),
    linear-gradient(166deg, rgba(24, 17, 12, 0.88) 0%, rgba(18, 13, 9, 0.86) 54%, rgba(13, 9, 7, 0.92) 100%);
  backdrop-filter: blur(8px);
  -webkit-backdrop-filter: blur(8px);
  border: 1.5px solid rgba(208, 168, 94, 0.68);
  box-shadow:
    inset 0 0 0 2px rgba(14, 10, 7, 0.88),
    inset 0 0 0 3.5px rgba(214, 176, 102, 0.24),
    inset 0 24px 48px rgba(204, 152, 68, 0.07),
    0 16px 40px rgba(0, 0, 0, 0.66);
  border-radius: 3px;
}

/* ==================== SCREEN 11 TOP BAR ==================== */
.tm11-topbar {
  position: relative;
  z-index: 26;
  display: flex;
  align-items: center;
  justify-content: space-between;
  gap: 12px;
  padding: 12px 20px 8px;
}
.tm11-topbar-left {
  display: flex;
  align-items: center;
  gap: 12px;
  flex-wrap: wrap;
  min-width: 0;
}
.tm11-title-plaque {
  position: relative;
  display: inline-flex;
  flex-direction: column;
  gap: 1px;
  padding: 7px 18px 7px 16px;
  background: linear-gradient(95deg, rgba(16, 13, 10, 0.90) 0%, rgba(27, 21, 15, 0.80) 88%, rgba(27, 21, 15, 0.58) 100%);
  backdrop-filter: blur(8px);
  -webkit-backdrop-filter: blur(8px);
  border: 1px solid rgba(208, 172, 102, 0.68);
  box-shadow: inset 0 0 0 2px rgba(13, 10, 8, 0.72), 0 8px 22px rgba(0, 0, 0, 0.5);
  border-radius: 3px;
}
.tm11-title-main {
  margin: 0;
  font-size: clamp(15px, 1.35vw, 19px);
  font-weight: 700;
  letter-spacing: 0.16em;
  color: #F6E9CE;
  line-height: 1.25;
}
.tm11-title-sub {
  font-size: 11.5px;
  color: #D7BD89;
  letter-spacing: 0.1em;
}

/* Five-Phase Imperial Jade Clepsydra Slips */
.tm11-phase-strip {
  display: inline-flex;
  align-items: center;
  gap: 4px;
  padding: 4px 6px;
  background: rgba(14, 11, 9, 0.76);
  backdrop-filter: blur(8px);
  -webkit-backdrop-filter: blur(8px);
  border: 1px solid rgba(196, 160, 90, 0.44);
  border-radius: 999px;
  box-shadow: 0 6px 18px rgba(0, 0, 0, 0.42);
}
.tm11-phase-slip {
  font-family: inherit;
  font-size: 11.5px;
  font-weight: 600;
  letter-spacing: 0.08em;
  padding: 4px 10px;
  border-radius: 999px;
  border: 1px solid transparent;
  background: transparent;
  color: #CFC0A4;
  cursor: pointer;
  white-space: nowrap;
  transition: all 0.16s ease;
}
.tm11-phase-slip:hover:enabled {
  color: #FFF4DC;
  background: rgba(196, 160, 90, 0.16);
}
.tm11-phase-slip.active {
  color: #FFF5E2;
  background: linear-gradient(180deg, rgba(168, 42, 32, 0.90) 0%, rgba(114, 23, 17, 0.92) 100%);
  border-color: rgba(232, 194, 118, 0.78);
  box-shadow: 0 2px 10px rgba(158, 34, 27, 0.48);
}

.tm11-topbar-right {
  display: flex;
  align-items: center;
  gap: 10px;
  flex-shrink: 0;
}
.tm11-resume-lantern {
  font-family: inherit;
  font-size: 12.5px;
  font-weight: 700;
  letter-spacing: 0.12em;
  padding: 7px 14px;
  color: #FFF4D8;
  background: linear-gradient(90deg, rgba(128, 74, 22, 0.88) 0%, rgba(164, 96, 28, 0.86) 50%, rgba(118, 66, 20, 0.88) 100%);
  border: 1px solid #F0CC7E;
  border-radius: 999px;
  cursor: pointer;
  animation: tm11-lantern-breathe 2.6s ease-in-out infinite;
  transition: transform 0.14s ease, filter 0.14s ease;
}
.tm11-resume-lantern:hover {
  transform: translateY(-1px);
  filter: brightness(1.1);
}
/* Freedom / Indulgence Seal Button (今日罢朝 · 径入后宫) */
.tm11-indulge-seal {
  font-family: inherit;
  font-size: 12px;
  font-weight: 700;
  letter-spacing: 0.1em;
  padding: 6px 12px;
  color: #FFEBF0;
  background: linear-gradient(180deg, rgba(138, 42, 62, 0.88) 0%, rgba(92, 24, 38, 0.92) 100%);
  border: 1px solid rgba(242, 186, 168, 0.72);
  border-radius: 999px;
  box-shadow: 0 4px 14px rgba(102, 22, 38, 0.42);
  cursor: pointer;
  white-space: nowrap;
  transition: transform 0.14s ease, filter 0.14s ease, box-shadow 0.14s ease;
}
.tm11-indulge-seal:hover:enabled {
  transform: translateY(-1px);
  filter: brightness(1.12);
  box-shadow: 0 6px 18px rgba(148, 36, 58, 0.56);
}
.tm11-indulge-seal:disabled {
  opacity: 0.48;
  cursor: default;
}
.tm11-free-badge {
  display: inline-flex;
  align-items: center;
  gap: 4px;
  padding: 2px 8px;
  border-radius: 999px;
  font-size: 10.5px;
  font-weight: 600;
  letter-spacing: 0.08em;
  color: #FCE6B4;
  background: rgba(186, 138, 52, 0.18);
  border: 1px solid rgba(226, 184, 102, 0.48);
  white-space: nowrap;
}
.tm11-lifestyle-pill {
  display: inline-flex;
  align-items: center;
  gap: 6px;
  flex-wrap: wrap;
  padding: 4px 8px;
  margin-top: 2px;
  border-radius: 3px;
  background: rgba(116, 36, 52, 0.28);
  border: 1px solid rgba(226, 158, 158, 0.34);
  font-size: 11px;
  color: #F6D8D8;
  line-height: 1.4;
}

.tm11-return-court-seal {
  font-family: inherit;
  font-size: 13px;
  font-weight: 700;
  letter-spacing: 0.16em;
  padding: 7px 15px;
  color: #FCF2E2;
  background: linear-gradient(180deg, #B12A21 0%, #7F1711 100%);
  border: 1.5px solid #DFBA72;
  box-shadow: inset 0 0 0 2px rgba(92, 16, 12, 0.72), 0 6px 18px rgba(0, 0, 0, 0.5);
  border-radius: 3px;
  cursor: pointer;
  white-space: nowrap;
  transition: transform 0.14s ease, filter 0.14s ease;
}
.tm11-return-court-seal:hover:enabled {
  transform: translateY(-1px);
  filter: brightness(1.1);
}
.tm11-return-court-seal:disabled {
  opacity: 0.5;
  cursor: default;
}

/* ==================== SCREEN 11 MAIN TWO-COLUMN STAGE ==================== */
.tm11-stage-grid {
  position: relative;
  z-index: 16;
  height: calc(100% - 122px);
  padding: 4px 20px 10px;
  display: grid;
  grid-template-columns: minmax(276px, 28.5%) minmax(0, 1fr);
  gap: 20px;
  align-items: stretch;
}
/* Bottom Emperor-Sim Free Palace Navigation Dock (皇帝成长计划式自由行宫底栏) */
.tm11-palace-dock {
  position: absolute;
  left: 20px;
  right: 20px;
  bottom: 10px;
  z-index: 26;
  display: flex;
  align-items: center;
  justify-content: space-between;
  gap: 8px;
  padding: 6px 12px;
  background: linear-gradient(180deg, rgba(16, 13, 10, 0.82) 0%, rgba(11, 9, 7, 0.90) 100%);
  backdrop-filter: blur(8px);
  -webkit-backdrop-filter: blur(8px);
  border: 1px solid rgba(206, 170, 98, 0.52);
  box-shadow: inset 0 0 0 1px rgba(10, 8, 6, 0.7), 0 8px 24px rgba(0, 0, 0, 0.52);
  border-radius: 4px;
}
.tm11-dock-group {
  display: flex;
  align-items: center;
  gap: 6px;
  flex-wrap: wrap;
}
.tm11-dock-btn {
  position: relative;
  display: inline-flex;
  align-items: center;
  gap: 7px;
  font-family: inherit;
  font-size: 12px;
  font-weight: 700;
  letter-spacing: 0.1em;
  padding: 4px 10px 4px 5px;
  border-radius: 3px;
  color: #F4E7CC;
  background: linear-gradient(180deg, rgba(38, 27, 19, 0.88) 0%, rgba(22, 16, 11, 0.94) 100%);
  border: 1px solid rgba(206, 168, 94, 0.52);
  box-shadow: inset 0 0 0 1px rgba(14, 10, 7, 0.7), 0 3px 10px rgba(0, 0, 0, 0.42);
  cursor: pointer;
  white-space: nowrap;
  transition: all 0.16s ease;
}
.tm11-dock-thumb {
  width: 28px;
  height: 20px;
  border-radius: 2px;
  object-fit: cover;
  border: 1px solid rgba(224, 186, 108, 0.68);
  box-shadow: 0 1px 4px rgba(0, 0, 0, 0.55);
  flex: none;
}
.tm11-dock-btn:hover:enabled {
  background: linear-gradient(180deg, rgba(132, 32, 24, 0.86) 0%, rgba(86, 18, 13, 0.94) 100%);
  border-color: #F4D284;
  color: #FFF9EB;
  transform: translateY(-1px);
}
.tm11-dock-btn.map-btn {
  background: linear-gradient(180deg, rgba(44, 84, 74, 0.90) 0%, rgba(24, 52, 46, 0.95) 100%);
  border-color: rgba(162, 214, 194, 0.72);
  color: #EAF9F3;
}
.tm11-dock-btn.map-btn:hover:enabled {
  background: linear-gradient(180deg, rgba(58, 110, 98, 0.95) 0%, rgba(34, 72, 64, 0.98) 100%);
  border-color: #BCE8D8;
}
.tm11-dock-btn.month-btn {
  padding: 5px 14px;
  background: linear-gradient(180deg, #A8281E 0%, #70150F 100%);
  border-color: #E8C476;
  color: #FFF5DE;
  box-shadow: inset 0 0 0 1.5px rgba(255, 232, 184, 0.22), 0 4px 12px rgba(0, 0, 0, 0.48);
}
.tm11-dock-badge {
  display: inline-flex;
  align-items: center;
  justify-content: center;
  min-width: 15px;
  height: 15px;
  padding: 0 4px;
  margin-left: 5px;
  border-radius: 999px;
  background: #C42B21;
  color: #FFF6E4;
  font-size: 9.5px;
  font-weight: 700;
}

/* Left Column: Emperor Persona Sanctuary */
.tm11-emperor-panel {
  display: flex;
  flex-direction: column;
  gap: 10px;
  padding: 13px 14px 11px;
  overflow-y: auto;
  min-height: 0;
}
.tm11-emperor-head {
  display: flex;
  gap: 12px;
  align-items: center;
}

/* Silk-Mounted Candlelit Emperor Portrait (Zero hard white borders) */
.tm11-emperor-portrait-mount {
  position: relative;
  width: 82px;
  height: 104px;
  flex: none;
  border-radius: 4px;
  overflow: hidden;
  border: 1.5px solid rgba(214, 178, 108, 0.72);
  background: radial-gradient(circle at 50% 35%, #2B241D, #130F0C);
  box-shadow:
    inset 0 0 0 2px rgba(15, 12, 9, 0.7),
    0 8px 20px rgba(0, 0, 0, 0.56),
    0 0 18px rgba(214, 166, 84, 0.18);
}
.tm11-emperor-portrait-mount::after {
  content: "";
  position: absolute;
  inset: 0;
  pointer-events: none;
  box-shadow: inset 0 0 24px 6px rgba(16, 12, 9, 0.72), inset 0 0 0 1px rgba(235, 202, 136, 0.34);
  background: linear-gradient(180deg, rgba(16, 12, 9, 0.08) 0%, rgba(16, 12, 9, 0) 45%, rgba(14, 10, 8, 0.56) 100%);
}
.tm11-emperor-portrait-mount img {
  width: 100%;
  height: 100%;
  object-fit: cover;
  object-position: center top;
  filter: brightness(0.95) sepia(0.12) contrast(1.04);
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
  font-size: 17px;
  font-weight: 700;
  letter-spacing: 0.14em;
  color: #FAF0DC;
}
.tm11-emperor-age {
  font-size: 11.5px;
  color: #D1BA8E;
  letter-spacing: 0.08em;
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
  font-size: 11.5px;
  font-weight: 700;
  letter-spacing: 0.12em;
  color: #FFF4E0;
  background: linear-gradient(180deg, #A92920 0%, #7C1812 100%);
  border: 1px solid rgba(234, 198, 128, 0.72);
  border-radius: 2px;
}
.tm11-mood-jade {
  display: inline-flex;
  align-items: center;
  padding: 2px 8px;
  font-size: 11px;
  font-weight: 600;
  letter-spacing: 0.1em;
  color: #DDF0E7;
  background: rgba(46, 82, 76, 0.65);
  border: 1px solid rgba(142, 194, 176, 0.56);
  border-radius: 999px;
}
.tm11-persona-tagline {
  font-size: 11.5px;
  line-height: 1.45;
  color: #D7C7AB;
  font-family: var(--tm-kaiti, "LXGW WenKai", "STKaiti", "KaiTi", serif);
}
.tm11-trait-row {
  display: flex;
  flex-wrap: wrap;
  gap: 4px;
  margin-top: 1px;
}
.tm11-trait-chip {
  font-size: 10.5px;
  padding: 1px 7px;
  border-radius: 2px;
  color: #ECD39C;
  background: rgba(196, 160, 90, 0.14);
  border: 1px solid rgba(206, 170, 98, 0.42);
  letter-spacing: 0.08em;
}

/* Four Luminous Ink-Brush Vital Bars */
.tm11-vitals-box {
  display: flex;
  flex-direction: column;
  gap: 7px;
  padding: 8px 10px;
  background: rgba(10, 8, 6, 0.42);
  border: 1px solid rgba(196, 160, 90, 0.24);
  border-radius: 3px;
}
.tm11-vital-row {
  display: flex;
  align-items: center;
  gap: 8px;
  font-size: 12px;
}
.tm11-vital-label {
  width: 58px;
  flex: none;
  color: #DFCFAF;
  letter-spacing: 0.08em;
  font-weight: 600;
}
.tm11-vital-track {
  position: relative;
  flex: 1;
  height: 7px;
  border-radius: 999px;
  background: rgba(255, 244, 222, 0.1);
  overflow: hidden;
  border: 1px solid rgba(196, 160, 90, 0.18);
}
.tm11-vital-fill {
  height: 100%;
  border-radius: 999px;
  transition: width 0.35s cubic-bezier(0.22, 1, 0.36, 1);
  clip-path: polygon(0 8%, 97% 0%, 100% 52%, 95% 100%, 0 92%);
}
.tm11-vital-fill.jade {
  background: linear-gradient(90deg, #3D7A6C 0%, #83C4B0 100%);
}
.tm11-vital-fill.gold {
  background: linear-gradient(90deg, #9C7228 0%, #E7C374 100%);
}
.tm11-vital-fill.cinnabar {
  background: linear-gradient(90deg, #8B2019 0%, #DC5544 100%);
}
.tm11-vital-fill.amber {
  background: linear-gradient(90deg, #9E6524 0%, #F0B85A 100%);
}
.tm11-vital-val {
  min-width: 48px;
  text-align: right;
  font-size: 11.5px;
  font-weight: 700;
  color: #F4E6C8;
  font-variant-numeric: tabular-nums;
}
.tm11-energy-beads {
  flex: 1;
  display: flex;
  align-items: center;
  gap: 5px;
}
.tm11-energy-bead {
  width: 12px;
  height: 12px;
  border-radius: 50%;
  border: 1px solid rgba(224, 186, 108, 0.55);
  background: rgba(255, 240, 210, 0.08);
  transition: all 0.25s ease;
}
.tm11-energy-bead.lit {
  background: radial-gradient(circle at 35% 35%, #FFF1BE 0%, #E2A946 65%, #9B5D16 100%);
  box-shadow: 0 0 8px rgba(242, 192, 92, 0.72);
  border-color: #FCE29C;
}

/* Four Carved Jade Cultivation Seal Cells (2x2) */
.tm11-talents-grid {
  display: grid;
  grid-template-columns: 1fr 1fr;
  gap: 7px;
}
.tm11-talent-jade {
  position: relative;
  padding: 7px 9px;
  background: linear-gradient(155deg, rgba(30, 44, 42, 0.62) 0%, rgba(16, 22, 22, 0.76) 100%);
  border: 1px solid rgba(182, 152, 92, 0.44);
  box-shadow: inset 0 0 0 1px rgba(146, 198, 182, 0.14);
  border-radius: 3px;
  display: flex;
  align-items: center;
  gap: 8px;
}
.tm11-talent-monogram {
  width: 26px;
  height: 26px;
  flex: none;
  border-radius: 3px;
  border: 1px solid rgba(220, 184, 112, 0.62);
  background: rgba(16, 13, 10, 0.65);
  display: grid;
  place-items: center;
  font-family: var(--tm-kaiti, "STKaiti", serif);
  font-size: 13px;
  font-weight: 700;
}
.tm11-talent-info {
  flex: 1;
  min-width: 0;
  display: flex;
  flex-direction: column;
  gap: 3px;
}
.tm11-talent-head {
  display: flex;
  justify-content: space-between;
  align-items: baseline;
  font-size: 11.5px;
  color: #E7DAC0;
}
.tm11-talent-bar {
  height: 3px;
  border-radius: 999px;
  background: rgba(255, 245, 225, 0.12);
  overflow: hidden;
}
.tm11-talent-bar-fill {
  height: 100%;
  border-radius: 999px;
}

/* Left Panel Bottom Living-AI Ming Chronicle Book (大明起居注 · 宣纸朱丝栏线装史册) */
.tm11-ai-drawer {
  position: relative;
  flex: 1;
  min-height: 158px;
  display: flex;
  flex-direction: column;
  background-color: #EBE0C9;
  background-size: cover;
  background-position: center;
  border: 1.5px solid #59452D;
  border-right: 11px solid #233348;
  box-shadow:
    inset 0 0 26px rgba(96, 66, 30, 0.24),
    inset 0 0 0 2.5px rgba(249, 243, 228, 0.72),
    inset 0 0 0 3.5px rgba(158, 34, 27, 0.26),
    0 8px 22px rgba(0, 0, 0, 0.44);
  border-radius: 2px;
  overflow: hidden;
  color: #1F1812;
}
.tm11-ai-drawer::after {
  content: "";
  position: absolute;
  top: 14%;
  bottom: 14%;
  right: -9px;
  width: 7px;
  pointer-events: none;
  background:
    linear-gradient(90deg, rgba(244, 236, 220, 0.8) 0 100%) 0 0 / 7px 1.5px no-repeat,
    linear-gradient(90deg, rgba(244, 236, 220, 0.8) 0 100%) 0 33% / 7px 1.5px no-repeat,
    linear-gradient(90deg, rgba(244, 236, 220, 0.8) 0 100%) 0 66% / 7px 1.5px no-repeat,
    linear-gradient(90deg, rgba(244, 236, 220, 0.8) 0 100%) 0 100% / 7px 1.5px no-repeat;
}
.tm11-ai-tabs {
  display: grid;
  grid-template-columns: repeat(3, 1fr);
  border-bottom: 1.5px solid rgba(158, 34, 27, 0.36);
  background: linear-gradient(180deg, rgba(232, 219, 192, 0.94) 0%, rgba(219, 202, 170, 0.92) 100%);
}
.tm11-ai-tab {
  font-family: inherit;
  font-size: 11.5px;
  font-weight: 700;
  letter-spacing: 0.08em;
  padding: 6px 4px;
  border: 0;
  background: transparent;
  color: #5E4B37;
  cursor: pointer;
  border-bottom: 2px solid transparent;
  transition: all 0.15s ease;
}
.tm11-ai-tab.active {
  color: #9E221B;
  background: rgba(158, 34, 27, 0.09);
  border-bottom-color: #9E221B;
}
.tm11-ai-pane {
  position: relative;
  flex: 1;
  min-height: 0;
  overflow-y: auto;
  padding: 9px 11px 10px;
  display: flex;
  flex-direction: column;
  justify-content: space-between;
  gap: 8px;
  font-size: 11.5px;
  line-height: 1.55;
  color: #261D15;
  background:
    repeating-linear-gradient(
      to left,
      transparent 0 34px,
      rgba(158, 34, 27, 0.11) 34px 35px
    );
}
.tm11-brief-line {
  padding: 6px 9px;
  background: rgba(252, 247, 236, 0.72);
  border: 1px solid rgba(138, 106, 62, 0.34);
  border-left: 3px solid #9E221B;
  color: #241B13;
  font-weight: 500;
  box-shadow: 0 1px 4px rgba(42, 28, 12, 0.08);
}
.tm11-chronicle-ledger-grid {
  display: grid;
  grid-template-columns: repeat(2, minmax(0, 1fr));
  gap: 6px;
}
.tm11-ledger-cell {
  display: flex;
  flex-direction: column;
  gap: 1px;
  text-align: left;
  font-family: inherit;
  padding: 5px 8px;
  background: rgba(250, 243, 229, 0.78);
  border: 1px solid rgba(114, 88, 52, 0.42);
  border-top: 2px solid rgba(158, 34, 27, 0.52);
  border-radius: 2px;
  color: #231B13;
  cursor: pointer;
  transition: transform 0.14s ease, border-color 0.14s ease, background 0.14s ease;
}
.tm11-ledger-cell:hover {
  transform: translateY(-1px);
  background: rgba(255, 250, 238, 0.94);
  border-color: #9E221B;
}
.tm11-ledger-k {
  font-size: 10px;
  color: #6B553E;
  letter-spacing: 0.08em;
}
.tm11-ledger-v {
  font-size: 12px;
  font-weight: 700;
  color: #1C150F;
  letter-spacing: 0.04em;
}
.tm11-ledger-v.alert {
  color: #9E221B;
}
.tm11-chronicle-colophon {
  display: flex;
  align-items: center;
  justify-content: space-between;
  gap: 8px;
  padding-top: 6px;
  border-top: 1px dashed rgba(114, 88, 52, 0.36);
}
.tm11-chronicle-red-seal {
  width: 30px;
  height: 30px;
  flex: none;
  border: 1.6px solid #A4221B;
  color: #A4221B;
  font-family: var(--tm-kaiti, "STKaiti", serif);
  font-size: 10px;
  font-weight: 700;
  line-height: 1.08;
  display: grid;
  place-items: center;
  text-align: center;
  background: rgba(164, 34, 27, 0.06);
  transform: rotate(-3deg);
}
.tm11-thread-item {
  padding: 6px 8px;
  background: rgba(252, 245, 231, 0.80);
  border: 1px solid rgba(158, 34, 27, 0.35);
  border-left: 3px solid #9E221B;
  border-radius: 2px;
  color: #2A1E15;
}
.tm11-thread-title {
  display: flex;
  justify-content: space-between;
  align-items: center;
  gap: 6px;
  font-weight: 700;
  color: #8C1D16;
  font-size: 11.5px;
}
.tm11-memory-item {
  padding: 6px 8px;
  background: rgba(243, 236, 221, 0.82);
  border: 1px solid rgba(46, 90, 82, 0.38);
  border-left: 3px solid #2F6459;
  border-radius: 2px;
  display: flex;
  flex-direction: column;
  gap: 2px;
  color: #231C14;
}
.tm11-ai-drawer .tm11-talent-jade {
  background: rgba(250, 244, 231, 0.82);
  border-color: rgba(124, 96, 58, 0.48);
  box-shadow: inset 0 0 0 1px rgba(255, 250, 236, 0.65);
}
.tm11-ai-drawer .tm11-talent-head {
  color: #2A2016;
}
.tm11-ai-drawer .tm11-talent-monogram {
  background: rgba(158, 34, 27, 0.1);
  border-color: rgba(158, 34, 27, 0.45);
}
.tm11-ai-drawer .tm11-talent-bar {
  background: rgba(88, 66, 38, 0.16);
}
.tm11-ai-drawer .tm11-vital-label,
.tm11-ai-drawer .tm11-vital-val {
  color: #2B2016;
}
.tm11-ai-drawer .tm11-vital-track {
  background: rgba(88, 66, 38, 0.18);
  border-color: rgba(114, 88, 52, 0.32);
}

/* ==================== RIGHT AREA: BREATHING PALACE VENUE GALLERY ==================== */
.tm11-right-area {
  display: flex;
  flex-direction: column;
  gap: 10px;
  min-height: 0;
  padding-top: 2px;
}
.tm11-right-header {
  display: flex;
  align-items: center;
  justify-content: space-between;
  gap: 10px;
  padding: 7px 14px;
  background: linear-gradient(90deg, rgba(16, 13, 10, 0.72) 0%, rgba(20, 16, 12, 0.56) 70%, rgba(16, 13, 10, 0.70) 100%);
  backdrop-filter: blur(6px);
  -webkit-backdrop-filter: blur(6px);
  border: 1px solid rgba(202, 166, 98, 0.42);
  border-radius: 3px;
}
.tm11-freedom-hook-btn {
  display: inline-flex;
  align-items: center;
  gap: 6px;
  max-width: 100%;
  font-family: inherit;
  font-size: 12px;
  font-weight: 700;
  letter-spacing: 0.06em;
  padding: 4px 11px;
  border-radius: 999px;
  border: 1px solid rgba(232, 188, 102, 0.58);
  background: linear-gradient(90deg, rgba(84, 34, 24, 0.62) 0%, rgba(44, 26, 18, 0.68) 100%);
  color: #FCE6B2;
  cursor: pointer;
  white-space: nowrap;
  overflow: hidden;
  text-overflow: ellipsis;
  transition: transform 0.14s ease, border-color 0.14s ease, filter 0.14s ease;
}
.tm11-freedom-hook-btn:hover:enabled {
  transform: translateY(-1px);
  border-color: #F7D98A;
  filter: brightness(1.1);
}
.tm11-freedom-hook-btn.alert {
  border-color: rgba(242, 134, 118, 0.78);
  background: linear-gradient(90deg, rgba(132, 32, 26, 0.74) 0%, rgba(72, 22, 20, 0.78) 100%);
  color: #FFE4DC;
}
.tm11-freedom-hook-btn.joy {
  border-color: rgba(246, 208, 116, 0.84);
  background: linear-gradient(90deg, rgba(132, 82, 24, 0.74) 0%, rgba(74, 46, 18, 0.78) 100%);
  color: #FFF0C4;
}
.tm11-right-prompt {
  font-size: 12.5px;
  letter-spacing: 0.08em;
  color: #F1E3C6;
  text-shadow: 0 1px 3px rgba(0, 0, 0, 0.75);
}
.tm11-right-actions {
  display: flex;
  align-items: center;
  gap: 8px;
  flex-shrink: 0;
}
.tm11-gilded-pill-btn {
  font-family: inherit;
  font-size: 12px;
  font-weight: 700;
  letter-spacing: 0.1em;
  padding: 5px 12px;
  border-radius: 999px;
  color: #F8E8C4;
  background: linear-gradient(180deg, rgba(44, 34, 24, 0.90) 0%, rgba(22, 17, 12, 0.92) 100%);
  border: 1px solid rgba(218, 180, 104, 0.72);
  cursor: pointer;
  white-space: nowrap;
  transition: all 0.15s ease;
}
.tm11-gilded-pill-btn:hover:enabled {
  border-color: #F7D88B;
  color: #FFF9EB;
  transform: translateY(-1px);
}
.tm11-gilded-pill-btn.night-moon {
  background: linear-gradient(180deg, rgba(34, 46, 72, 0.90) 0%, rgba(18, 25, 42, 0.94) 100%);
  border-color: rgba(166, 190, 232, 0.68);
  color: #E7EFFC;
}
.tm11-gilded-pill-btn:disabled {
  opacity: 0.45;
  cursor: default;
}

/* Clean Two-Tier Venue Gallery: Top 3-4 Featured Cards + Compact Anytime Silk Bar */
.tm11-section-heading {
  display: flex;
  align-items: center;
  justify-content: space-between;
  gap: 8px;
  font-size: 11.5px;
  font-weight: 700;
  letter-spacing: 0.14em;
  color: #E8CF98;
  padding: 2px 4px;
  text-shadow: 0 1px 4px rgba(0, 0, 0, 0.72);
}
.tm11-section-sub {
  font-size: 10.5px;
  font-weight: 400;
  letter-spacing: 0.06em;
  color: rgba(226, 212, 184, 0.72);
}
.tm11-venues-scroll {
  flex: 1;
  min-height: 0;
  overflow-y: auto;
  display: flex;
  flex-direction: column;
  gap: 12px;
  padding: 2px 2px 10px;
}
.tm11-featured-grid {
  display: grid;
  grid-template-columns: repeat(2, minmax(0, 1fr));
  gap: 13px;
}
/* Illustrated Song-Ming Album-Leaf Painting Card (宋明宫苑画卷册页卡 — rich art, NOT flat text boxes!) */
.tm11-venue-slip {
  position: relative;
  overflow: hidden;
  min-height: 152px;
  display: flex;
  flex-direction: column;
  justify-content: space-between;
  gap: 8px;
  padding: 10px 13px 11px;
  text-align: left;
  background: #17120D;
  border: 1.5px solid rgba(214, 176, 102, 0.68);
  box-shadow:
    inset 0 0 0 1.5px rgba(14, 10, 7, 0.78),
    inset 0 0 0 3px rgba(226, 188, 112, 0.20),
    0 12px 30px rgba(0, 0, 0, 0.58);
  border-radius: 4px;
  cursor: pointer;
  transition: transform 0.22s cubic-bezier(0.22, 1, 0.36, 1), border-color 0.22s ease, box-shadow 0.22s ease;
}
.tm11-venue-art-bg {
  position: absolute;
  inset: 0;
  width: 100%;
  height: 100%;
  object-fit: cover;
  object-position: center 38%;
  z-index: 0;
  pointer-events: none;
  filter: brightness(0.84) saturate(1.06) contrast(1.05);
  transition: transform 0.45s cubic-bezier(0.22, 1, 0.36, 1), filter 0.3s ease;
}
.tm11-venue-slip:hover .tm11-venue-art-bg {
  transform: scale(1.06);
  filter: brightness(0.95) saturate(1.12) contrast(1.06);
}
.tm11-venue-art-veil {
  position: absolute;
  inset: 0;
  z-index: 1;
  pointer-events: none;
  background:
    linear-gradient(180deg, rgba(16, 11, 8, 0.38) 0%, rgba(16, 11, 8, 0.08) 38%, rgba(14, 10, 7, 0.76) 76%, rgba(11, 8, 6, 0.94) 100%),
    radial-gradient(ellipse at 50% 30%, rgba(242, 198, 112, 0.08) 0%, rgba(10, 8, 6, 0.38) 100%);
}
.tm11-venue-layer {
  position: relative;
  z-index: 3;
}
.tm11-venue-slip.phase-featured {
  border-color: rgba(238, 198, 114, 0.84);
  box-shadow:
    inset 0 0 0 1.5px rgba(14, 10, 7, 0.78),
    inset 0 0 0 3px rgba(238, 198, 114, 0.24),
    0 12px 32px rgba(0, 0, 0, 0.62);
}
.tm11-venue-slip:hover {
  transform: translateY(-3px);
  border-color: #FCE09B;
  box-shadow:
    inset 0 0 0 1.5px rgba(18, 12, 8, 0.78),
    0 16px 36px rgba(0, 0, 0, 0.72),
    0 0 22px rgba(232, 184, 92, 0.34);
}
.tm11-venue-hover-cue {
  font-size: 11px;
  font-weight: 700;
  color: #F6D88C;
  letter-spacing: 0.1em;
  opacity: 0.76;
  transition: opacity 0.18s ease, transform 0.18s ease;
}
.tm11-venue-slip:hover .tm11-venue-hover-cue {
  opacity: 1;
  transform: translateX(2px);
}
/* Compact Secondary Illustrated Medallion Silk Chips */
.tm11-other-venues-row {
  display: flex;
  flex-wrap: wrap;
  gap: 8px;
}
.tm11-venue-chip {
  display: inline-flex;
  align-items: center;
  gap: 7px;
  padding: 4px 11px 4px 4px;
  font-family: inherit;
  color: #F2E5C9;
  background: linear-gradient(180deg, rgba(24, 18, 13, 0.82) 0%, rgba(14, 11, 8, 0.88) 100%);
  backdrop-filter: blur(5px);
  -webkit-backdrop-filter: blur(5px);
  border: 1px solid rgba(206, 168, 96, 0.48);
  box-shadow: 0 4px 12px rgba(0, 0, 0, 0.42);
  border-radius: 999px;
  cursor: pointer;
  transition: all 0.16s ease;
}
.tm11-venue-chip:hover {
  background: linear-gradient(180deg, rgba(46, 28, 18, 0.92) 0%, rgba(24, 16, 11, 0.95) 100%);
  border-color: #F4D284;
  color: #FFF8E6;
  transform: translateY(-1px);
}
.tm11-venue-chip-thumb {
  width: 24px;
  height: 24px;
  border-radius: 50%;
  object-fit: cover;
  border: 1.2px solid rgba(232, 194, 118, 0.78);
  box-shadow: 0 1px 4px rgba(0, 0, 0, 0.55);
  flex: none;
}
.tm11-venue-chip-cost {
  font-size: 10px;
  color: #DFC286;
  opacity: 0.9;
}
.tm11-venue-top {
  display: flex;
  align-items: flex-start;
  justify-content: space-between;
  gap: 8px;
}
.tm11-venue-head-left {
  display: flex;
  align-items: center;
  gap: 9px;
  min-width: 0;
}
.tm11-venue-seal {
  width: 32px;
  height: 32px;
  flex: none;
  border-radius: 4px;
  background: linear-gradient(160deg, #A92920 0%, #6E1510 100%);
  border: 1px solid #E5C175;
  box-shadow: inset 0 0 0 1.5px rgba(252, 236, 206, 0.28), 0 3px 8px rgba(0, 0, 0, 0.45);
  color: #FFF4E0;
  font-family: var(--tm-kaiti, "STKaiti", serif);
  font-size: 16px;
  font-weight: 700;
  display: grid;
  place-items: center;
}
.tm11-venue-title {
  font-size: 15px;
  font-weight: 700;
  letter-spacing: 0.12em;
  color: #FAF0DC;
  line-height: 1.25;
}
.tm11-venue-sub {
  font-size: 11px;
  color: #D2BA8F;
  letter-spacing: 0.08em;
}
.tm11-venue-badges {
  display: flex;
  flex-direction: column;
  align-items: flex-end;
  gap: 3px;
  flex-shrink: 0;
}
.tm11-cost-pill {
  font-size: 10.5px;
  font-weight: 700;
  padding: 2px 7px;
  border-radius: 999px;
  color: #FCE2A0;
  background: rgba(196, 146, 56, 0.22);
  border: 1px solid rgba(226, 184, 102, 0.56);
  white-space: nowrap;
}
.tm11-visited-tag {
  font-size: 10px;
  padding: 1px 6px;
  border-radius: 2px;
  color: #C7E8DC;
  background: rgba(46, 94, 84, 0.52);
  border: 1px solid rgba(132, 194, 174, 0.52);
}
.tm11-featured-tag {
  font-size: 10px;
  padding: 1px 6px;
  border-radius: 2px;
  color: #FFE4A8;
  background: rgba(164, 44, 30, 0.56);
  border: 1px solid rgba(238, 192, 112, 0.65);
}
.tm11-anytime-tag {
  font-size: 10px;
  padding: 1px 6px;
  border-radius: 2px;
  color: #B9AA8E;
  background: rgba(20, 16, 12, 0.38);
  border: 1px solid rgba(196, 160, 90, 0.24);
}
.tm11-venue-effect {
  font-size: 11.5px;
  line-height: 1.5;
  color: #DFD1B7;
  letter-spacing: 0.04em;
}

/* Inline Green-Head Slip (绿头签) Selector right on Banquet / Harem Cards */
.tm11-green-slip-bar {
  display: flex;
  align-items: center;
  justify-content: space-between;
  gap: 6px;
  padding: 4px 8px;
  background: linear-gradient(90deg, rgba(35, 76, 65, 0.62) 0%, rgba(22, 46, 40, 0.68) 100%);
  border: 1px solid rgba(138, 196, 174, 0.52);
  border-left: 4px solid #79C4A8;
  border-radius: 2px;
  font-size: 11.5px;
  color: #EBF7F2;
}
.tm11-green-slip-change {
  font-family: inherit;
  font-size: 11px;
  font-weight: 700;
  padding: 2px 8px;
  color: #FFF4DC;
  background: rgba(16, 13, 10, 0.72);
  border: 1px solid rgba(222, 186, 110, 0.66);
  border-radius: 2px;
  cursor: pointer;
}
.tm11-green-slip-change:hover {
  background: rgba(158, 34, 27, 0.75);
  border-color: #F6D48A;
}

/* Floating Green-Head Slip Popover / Instant Summon Popover */
.tm11-popover-backdrop {
  position: fixed;
  inset: 0;
  z-index: 60;
  background: rgba(8, 6, 5, 0.56);
  backdrop-filter: blur(4px);
  display: grid;
  place-items: center;
  padding: 20px;
}
.tm11-popover-card {
  position: relative;
  width: min(560px, 92vw);
  max-height: 78vh;
  display: flex;
  flex-direction: column;
  gap: 10px;
  padding: 16px 18px;
  background: linear-gradient(168deg, rgba(20, 16, 12, 0.96) 0%, rgba(13, 10, 8, 0.97) 100%);
  border: 1.5px solid #CFA860;
  box-shadow: inset 0 0 0 2px rgba(14, 11, 8, 0.8), 0 22px 54px rgba(0, 0, 0, 0.8);
  border-radius: 4px;
  color: #F5EBD7;
}
.tm11-popover-grid {
  overflow-y: auto;
  display: grid;
  grid-template-columns: repeat(2, minmax(0, 1fr));
  gap: 8px;
  padding-right: 2px;
}
.tm11-slip-choice {
  display: flex;
  align-items: center;
  gap: 9px;
  text-align: left;
  padding: 8px 10px;
  font-family: inherit;
  color: #F2E5CC;
  background: rgba(36, 48, 44, 0.42);
  border: 1px solid rgba(136, 188, 168, 0.36);
  border-left: 4px solid #5B9F87;
  border-radius: 3px;
  cursor: pointer;
  transition: all 0.14s ease;
}
.tm11-slip-choice:hover,
.tm11-slip-choice.selected {
  background: rgba(138, 32, 24, 0.46);
  border-color: #E8C476;
  border-left-color: #F2CB78;
}
.tm11-slip-avatar {
  width: 38px;
  height: 44px;
  flex: none;
  border-radius: 3px;
  overflow: hidden;
  border: 1px solid rgba(212, 174, 102, 0.6);
  background: #231C15;
}
.tm11-slip-avatar img {
  width: 100%;
  height: 100%;
  object-fit: cover;
  object-position: top center;
}

/* AI Dream Omen Indigo-Gold Scroll Modal */
.tm11-dream-scroll {
  position: relative;
  width: min(600px, 92vw);
  max-height: 82vh;
  overflow-y: auto;
  padding: 22px 24px;
  background: linear-gradient(168deg, rgba(16, 22, 36, 0.96) 0%, rgba(14, 14, 24, 0.98) 62%, rgba(20, 15, 14, 0.97) 100%);
  border: 1.5px solid #D8B468;
  box-shadow: inset 0 0 0 3px rgba(14, 18, 30, 0.85), inset 0 0 0 4px rgba(216, 180, 104, 0.28), 0 26px 64px rgba(0, 0, 0, 0.85);
  border-radius: 4px;
  color: #F0E6D2;
}

/* ==================== SCREEN 12: FLAGSHIP FRAMELESS SPRITE AI THEATER ==================== */
.tm12-topbar {
  position: relative;
  z-index: 28;
  display: flex;
  align-items: center;
  justify-content: space-between;
  flex-wrap: nowrap;
  gap: 10px;
  height: 54px;
  padding: 10px 20px 6px;
}
.tm12-marquee {
  display: inline-flex;
  align-items: center;
  gap: 9px;
  padding: 6px 14px;
  min-width: 0;
  max-width: 100%;
  background: linear-gradient(95deg, rgba(14, 11, 8, 0.86) 0%, rgba(24, 18, 13, 0.72) 85%, rgba(24, 18, 13, 0.42) 100%);
  backdrop-filter: blur(8px);
  -webkit-backdrop-filter: blur(8px);
  border: 1px solid rgba(208, 170, 98, 0.64);
  border-radius: 3px;
  box-shadow: 0 8px 22px rgba(0, 0, 0, 0.46);
}
.tm12-act-seal {
  padding: 2px 8px;
  background: linear-gradient(180deg, #A9271F 0%, #771510 100%);
  border: 1px solid #E5C175;
  color: #FFF4E2;
  font-size: 11.5px;
  font-weight: 700;
  letter-spacing: 0.14em;
  border-radius: 2px;
  white-space: nowrap;
  flex-shrink: 0;
}
.tm12-marquee-title {
  font-size: clamp(14px, 1.2vw, 17px);
  font-weight: 700;
  letter-spacing: 0.12em;
  color: #F7EBCE;
  white-space: nowrap;
  overflow: hidden;
  text-overflow: ellipsis;
}
.tm12-ai-crest {
  display: inline-flex;
  align-items: center;
  gap: 4px;
  padding: 2px 8px;
  border-radius: 999px;
  font-size: 10.5px;
  font-weight: 700;
  letter-spacing: 0.06em;
  color: #FCE6AD;
  background: linear-gradient(90deg, rgba(146, 94, 24, 0.52), rgba(70, 44, 18, 0.68));
  border: 1px solid rgba(238, 198, 114, 0.72);
  white-space: nowrap;
  flex-shrink: 0;
}
/* Floating causal ribbon anchored directly below topbar without pushing midground sprite stage */
.tm12-causal-bar {
  position: absolute;
  top: 56px;
  left: 20px;
  right: 20px;
  z-index: 25;
  display: flex;
  align-items: center;
  gap: 7px;
  pointer-events: none;
  flex-wrap: nowrap;
  overflow: hidden;
}
.tm12-causal-ribbon {
  display: inline-flex;
  align-items: center;
  gap: 6px;
  padding: 3px 11px;
  border-radius: 999px;
  background: rgba(14, 26, 28, 0.80);
  backdrop-filter: blur(6px);
  border: 1px solid rgba(146, 202, 184, 0.52);
  color: #D9F2E8;
  font-size: 11px;
  letter-spacing: 0.05em;
  max-width: 48vw;
  white-space: nowrap;
  overflow: hidden;
  text-overflow: ellipsis;
  box-shadow: 0 4px 14px rgba(0, 0, 0, 0.36);
}

/* Full-Bleed Frameless Stage Sprite Anchor (Zero Boxes / Zero Arch Cards!) */
.tm12-sprite-stage-layer {
  position: absolute;
  inset: 0;
  z-index: 12;
  pointer-events: none;
  overflow: hidden;
}
.tm12-sprite-anchor {
  position: absolute;
  left: 11%;
  bottom: 22%;
  height: 75%;
  min-height: 410px;
  max-height: 610px;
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
  filter: drop-shadow(0 18px 34px rgba(0, 0, 0, 0.65)) drop-shadow(0 0 22px rgba(235, 192, 114, 0.16));
}

/* Compact Floating Character Nameplate + Three Filaments (Docked unobtrusively on right midstage) */
.tm12-side-dock {
  position: absolute;
  right: 22px;
  bottom: calc(39% + 16px);
  z-index: 22;
  width: 248px;
  max-width: 28vw;
  display: flex;
  flex-direction: column;
  gap: 7px;
  align-items: stretch;
}
.tm12-nameplate-pill {
  padding: 7px 11px;
  background: rgba(14, 11, 8, 0.78);
  backdrop-filter: blur(8px);
  -webkit-backdrop-filter: blur(8px);
  border: 1px solid rgba(208, 170, 96, 0.56);
  border-radius: 4px;
  box-shadow: 0 8px 22px rgba(0, 0, 0, 0.45);
  display: flex;
  flex-direction: column;
  gap: 2px;
}
.tm12-partner-name-line {
  width: 100%;
  display: flex;
  align-items: center;
  justify-content: space-between;
  gap: 6px;
}
.tm12-partner-name {
  font-size: 15.5px;
  font-weight: 700;
  letter-spacing: 0.12em;
  color: #FFF4DF;
  text-shadow: 0 2px 6px rgba(0, 0, 0, 0.9);
  white-space: nowrap;
}
.tm12-partner-role {
  font-size: 10.5px;
  color: #DFC694;
  letter-spacing: 0.06em;
  white-space: nowrap;
  overflow: hidden;
  text-overflow: ellipsis;
}
.tm12-mood-pill {
  padding: 1.5px 8px;
  border-radius: 999px;
  font-size: 10.5px;
  font-weight: 700;
  letter-spacing: 0.08em;
  color: #FFF2D8;
  background: linear-gradient(180deg, rgba(162, 42, 30, 0.92) 0%, rgba(108, 22, 16, 0.94) 100%);
  border: 1px solid rgba(238, 198, 118, 0.8);
  white-space: nowrap;
}
.tm12-filaments-card {
  padding: 7px 10px;
  background: rgba(14, 11, 9, 0.78);
  backdrop-filter: blur(8px);
  -webkit-backdrop-filter: blur(8px);
  border: 1px solid rgba(198, 162, 92, 0.46);
  border-radius: 4px;
  display: flex;
  flex-direction: column;
  gap: 4px;
  box-shadow: 0 10px 24px rgba(0, 0, 0, 0.48);
}
.tm12-filament-row {
  display: flex;
  align-items: center;
  gap: 7px;
  font-size: 11px;
  color: #DECBA6;
}
.tm12-filament-label {
  width: 30px;
  flex: none;
  font-weight: 700;
  letter-spacing: 0.1em;
}
.tm12-filament-track {
  flex: 1;
  height: 4px;
  border-radius: 999px;
  background: rgba(255, 244, 220, 0.12);
  overflow: hidden;
}
.tm12-filament-bar {
  height: 100%;
  border-radius: 999px;
  transition: width 0.35s ease;
}
.tm12-filament-val {
  min-width: 24px;
  text-align: right;
  font-weight: 700;
  color: #F6E9CE;
  font-variant-numeric: tabular-nums;
}
.tm12-memory-echo-strip {
  font-size: 10.5px;
  color: #CDECE0;
  background: rgba(34, 64, 60, 0.56);
  border-left: 2px solid #86C5AE;
  padding: 2.5px 7px;
  white-space: nowrap;
  overflow: hidden;
  text-overflow: ellipsis;
}

/* Floating Toggleable Heart-Reading Secret Slip & Utility Popovers */
.tm12-insight-dock {
  width: 100%;
  display: flex;
  flex-direction: column;
  gap: 5px;
}
.tm12-dock-chip-row {
  display: flex;
  align-items: center;
  justify-content: flex-end;
  gap: 6px;
  flex-wrap: wrap;
}
.tm12-insight-toggle {
  font-family: inherit;
  font-size: 11px;
  font-weight: 700;
  letter-spacing: 0.08em;
  padding: 4px 10px;
  color: #F7DF9F;
  background: rgba(16, 13, 10, 0.84);
  backdrop-filter: blur(8px);
  border: 1px solid rgba(218, 178, 98, 0.64);
  border-radius: 999px;
  cursor: pointer;
  white-space: nowrap;
  transition: all 0.14s ease;
}
.tm12-insight-toggle:hover,
.tm12-insight-toggle.active {
  background: rgba(126, 40, 28, 0.86);
  border-color: #F5CF80;
  color: #FFF7E6;
}
.tm12-insight-slip {
  position: relative;
  padding: 8px 11px;
  background: linear-gradient(155deg, rgba(20, 15, 11, 0.88) 0%, rgba(14, 11, 9, 0.84) 100%);
  backdrop-filter: blur(10px);
  -webkit-backdrop-filter: blur(10px);
  border: 1px solid rgba(226, 186, 104, 0.6);
  box-shadow: inset 0 0 18px rgba(226, 186, 104, 0.1), 0 10px 26px rgba(0, 0, 0, 0.54);
  border-radius: 4px;
}
.tm12-insight-thought {
  margin: 0;
  font-family: var(--tm-kaiti, "LXGW WenKai", "STKaiti", "KaiTi", serif);
  font-size: 12.5px;
  line-height: 1.5;
  color: #F8E2A8;
  letter-spacing: 0.04em;
}
.tm12-insight-btn {
  margin-top: 6px;
  width: 100%;
  font-family: inherit;
  font-size: 11.5px;
  font-weight: 700;
  letter-spacing: 0.1em;
  padding: 5px 8px;
  color: #FFF4DC;
  background: linear-gradient(90deg, #42301A 0%, #7C5824 50%, #42301A 100%);
  border: 1px solid #EBC674;
  border-radius: 3px;
  cursor: pointer;
}
.tm12-insight-btn:hover:enabled {
  filter: brightness(1.12);
}

/* Subtle DSH Tavern Sync Hint & AI Advisor Counsel Popover */
.tm12-float-popover {
  position: absolute;
  top: 56px;
  right: 22px;
  z-index: 42;
  width: min(376px, 90vw);
  max-height: calc(100vh - 308px);
  overflow-y: auto;
  scrollbar-width: none;
  padding: 10px 12px;
  display: flex;
  flex-direction: column;
  gap: 6px;
}
.tm12-tavern-sync-hint {
  font-size: 10.5px;
  line-height: 1.4;
  color: rgba(218, 200, 162, 0.78);
  letter-spacing: 0.04em;
  text-align: right;
  padding: 1px 4px;
  text-shadow: 0 1px 3px rgba(0, 0, 0, 0.8);
}
.tm12-counsel-item {
  padding: 6px 9px;
  border-radius: 3px;
  background: rgba(34, 26, 18, 0.78);
  border: 1px solid rgba(218, 178, 98, 0.36);
  border-left: 3px solid #E5B95B;
  display: flex;
  flex-direction: column;
  gap: 3px;
}
.tm12-counsel-head {
  display: flex;
  justify-content: space-between;
  align-items: center;
  gap: 6px;
  font-size: 12.5px;
  font-weight: 700;
  color: #F8DF9C;
}
.tm12-counsel-insight {
  font-size: 11.5px;
  line-height: 1.5;
  color: #E3D6BC;
}
.tm12-counsel-foot {
  display: flex;
  justify-content: space-between;
  align-items: center;
  gap: 8px;
  margin-top: 2px;
}
.tm12-emperor-medallion-wrap {
  position: relative;
  width: 78px;
  height: 78px;
  flex: none;
  border-radius: 50%;
  overflow: hidden;
  border: 2px solid rgba(226, 188, 108, 0.82);
  background: radial-gradient(circle at 50% 30%, #3A2C1E 0%, #14100C 82%);
  box-shadow: 0 6px 20px rgba(0, 0, 0, 0.56), 0 0 18px rgba(228, 184, 102, 0.24);
}
.tm12-emperor-medallion-wrap img {
  width: 100%;
  height: 100%;
  object-fit: cover;
  object-position: 50% 8%;
  display: block;
}

/* ==================== BOTTOM CINEMATIC BLACK-LACQUER THEATER DECK ==================== */
.tm12-deck-wrap {
  position: absolute;
  left: 22px;
  right: 22px;
  bottom: 14px;
  height: 44%;
  min-height: 266px;
  max-height: 360px;
  z-index: 24;
  padding: 12px 18px 11px;
  display: flex;
  flex-direction: column;
  justify-content: space-between;
  gap: 8px;
  animation: tm12-stage-enter 0.18s ease;
  transition: height 0.22s ease, max-height 0.22s ease;
}
.tm12-deck-wrap.reading-expanded {
  height: 70%;
  max-height: 76vh;
  background: linear-gradient(175deg, rgba(16, 13, 10, 0.94) 0%, rgba(12, 10, 8, 0.96) 100%);
}
.tm12-script-zone {
  flex: 1;
  min-height: 0;
  overflow-y: auto;
  display: flex;
  flex-direction: column;
  gap: 6px;
  padding-right: 6px;
}
.tm12-stage-direction {
  font-family: var(--tm-kaiti, "LXGW WenKai", "STKaiti", "KaiTi", serif);
  font-style: italic;
  font-size: 13px;
  line-height: 1.5;
  color: #DFBE78;
  letter-spacing: 0.06em;
}
.tm12-dialogue-text {
  font-size: clamp(15px, 1.32vw, 17.5px);
  line-height: 1.78;
  color: #FBF3E4;
  letter-spacing: 0.04em;
  white-space: pre-line;
  text-shadow: 0 1px 4px rgba(0, 0, 0, 0.7);
}
.tm12-tavern-bar {
  display: flex;
  align-items: center;
  justify-content: space-between;
  gap: 8px;
  padding-top: 4px;
  border-top: 1px solid rgba(208, 170, 96, 0.24);
}
.tm12-tavern-actions {
  display: flex;
  align-items: center;
  gap: 5px;
  flex-wrap: wrap;
}
.tm12-mini-tool {
  font-family: inherit;
  font-size: 11.5px;
  padding: 3px 9px;
  color: #EAD8B4;
  background: rgba(24, 19, 15, 0.82);
  border: 1px solid rgba(202, 166, 98, 0.42);
  border-radius: 2px;
  cursor: pointer;
  white-space: nowrap;
  transition: border-color 0.14s ease, color 0.14s ease, background 0.14s ease;
}
.tm12-mini-tool:hover:enabled {
  border-color: #F0C974;
  color: #FFF6E2;
  background: rgba(58, 42, 24, 0.9);
}
.tm12-mini-tool:disabled {
  opacity: 0.45;
  cursor: not-allowed;
}
.tm12-mini-tool.active {
  border-color: #E5B95B;
  color: #FFF4DC;
  background: rgba(132, 34, 24, 0.78);
}
.tm12-edit-box {
  width: 100%;
  box-sizing: border-box;
  min-height: 110px;
  padding: 9px 11px;
  font-family: inherit;
  font-size: 14px;
  line-height: 1.72;
  color: #FBF2E1;
  background: rgba(10, 8, 7, 0.88);
  border: 1px solid rgba(226, 186, 104, 0.65);
  border-radius: 3px;
  resize: vertical;
}
.tm12-outcome-seals {
  display: flex;
  flex-wrap: wrap;
  gap: 6px;
  margin-top: 2px;
}
.tm12-result-seal {
  display: inline-flex;
  align-items: center;
  padding: 2px 9px;
  font-size: 11.5px;
  font-weight: 700;
  letter-spacing: 0.08em;
  border-radius: 2px;
  border: 1px solid rgba(235, 194, 118, 0.6);
  background: rgba(154, 34, 26, 0.72);
  color: #FFF3DE;
}
.tm12-result-seal.jade {
  background: rgba(34, 78, 70, 0.76);
  border-color: rgba(146, 206, 186, 0.64);
  color: #E3F7F0;
}
.tm12-result-seal.gold {
  background: rgba(132, 92, 26, 0.68);
  border-color: rgba(242, 204, 118, 0.75);
  color: #FFF5D4;
}

/* 3-4 One-Click Ink-Brush Choice Strips */
.tm12-choices-grid {
  display: grid;
  grid-template-columns: repeat(2, minmax(0, 1fr));
  gap: 7px 10px;
}
.tm12-choice-strip {
  display: flex;
  align-items: center;
  gap: 8px;
  width: 100%;
  text-align: left;
  font-family: inherit;
  font-size: 13px;
  font-weight: 600;
  letter-spacing: 0.06em;
  padding: 7px 12px;
  color: #F5EBD6;
  background: linear-gradient(90deg, rgba(24, 19, 15, 0.94) 0%, rgba(36, 29, 22, 0.82) 82%, rgba(22, 18, 14, 0.42) 100%);
  border: 1px solid rgba(196, 160, 90, 0.44);
  border-left: 3px solid #D4AA5B;
  border-radius: 2px;
  cursor: pointer;
  transition: transform 0.14s ease, border-color 0.14s ease, background 0.14s ease;
}
.tm12-choice-strip:hover:enabled {
  transform: translateX(3px);
  border-color: #F2CF84;
  border-left-color: #D43B2E;
  background: linear-gradient(90deg, rgba(66, 24, 19, 0.92) 0%, rgba(38, 28, 21, 0.86) 86%, rgba(22, 18, 14, 0.45) 100%);
}
.tm12-choice-strip:disabled {
  opacity: 0.45;
  cursor: default;
}
.tm12-choice-stamp {
  flex: none;
  padding: 1px 5px;
  font-size: 11px;
  font-weight: 700;
  letter-spacing: 0.06em;
  color: #FFF4E2;
  background: linear-gradient(180deg, #A9281F 0%, #7B1610 100%);
  border: 1px solid rgba(236, 198, 124, 0.66);
  border-radius: 2px;
}
.tm12-choice-stamp.gold {
  background: linear-gradient(180deg, #8F6824 0%, #5F4212 100%);
}
.tm12-choice-label {
  flex: 1;
  min-width: 0;
  white-space: nowrap;
  overflow: hidden;
  text-overflow: ellipsis;
}

/* AI Freeform Improvisation Bar (Tone Slips + Wide Xuan-Gold Input + 御口宣谕) */
.tm12-freeform-row {
  display: flex;
  align-items: center;
  gap: 8px;
  flex-wrap: nowrap;
}
.tm12-tone-group {
  display: inline-flex;
  align-items: center;
  gap: 4px;
  flex-shrink: 0;
}
.tm12-tone-slip {
  font-family: inherit;
  font-size: 11.5px;
  font-weight: 600;
  letter-spacing: 0.06em;
  padding: 5px 8px;
  border-radius: 2px;
  border: 1px solid rgba(196, 160, 90, 0.38);
  background: rgba(24, 19, 15, 0.78);
  color: #D6C6A7;
  cursor: pointer;
  white-space: nowrap;
  transition: all 0.14s ease;
}
.tm12-tone-slip:hover {
  border-color: #E7C478;
  color: #FFF5E2;
}
.tm12-tone-slip.active {
  background: linear-gradient(180deg, #9F251D 0%, #70150F 100%);
  border-color: #ECC878;
  color: #FFF5E4;
}
.tm12-freeform-input {
  flex: 1;
  min-width: 140px;
  padding: 7px 12px;
  font-family: var(--tm-kaiti, "LXGW WenKai", "STKaiti", "KaiTi", serif);
  font-size: 14px;
  color: #FFF6E6;
  background: rgba(244, 232, 206, 0.11);
  border: 1px solid rgba(212, 174, 100, 0.62);
  border-radius: 3px;
  outline: none;
  transition: border-color 0.15s ease, background 0.15s ease;
}
.tm12-freeform-input:focus {
  border-color: #F4D284;
  background: rgba(244, 232, 206, 0.17);
}
.tm12-freeform-input::placeholder {
  color: #C9B99B;
}
.tm12-speak-seal {
  flex-shrink: 0;
  font-family: inherit;
  font-size: 13px;
  font-weight: 700;
  letter-spacing: 0.14em;
  padding: 7px 16px;
  color: #FFF5E4;
  background: linear-gradient(180deg, #B52C22 0%, #811711 100%);
  border: 1.5px solid #E4BE74;
  border-radius: 3px;
  cursor: pointer;
  white-space: nowrap;
  box-shadow: 0 4px 14px rgba(132, 24, 18, 0.45);
}
.tm12-speak-seal:hover:enabled {
  filter: brightness(1.1);
}
.tm12-speak-seal:disabled {
  opacity: 0.45;
  cursor: default;
}

/* History Transcript Drawer */
.tm12-history-drawer {
  position: absolute;
  top: 62px;
  right: 22px;
  bottom: 43%;
  width: min(440px, 88vw);
  z-index: 36;
  padding: 14px 16px;
  display: flex;
  flex-direction: column;
  gap: 8px;
}
.tm12-history-list {
  flex: 1;
  min-height: 0;
  overflow-y: auto;
  display: flex;
  flex-direction: column;
  gap: 9px;
}
.tm12-history-turn {
  padding: 8px 10px;
  background: rgba(255, 246, 226, 0.06);
  border-left: 2.5px solid rgba(214, 176, 102, 0.65);
  border-radius: 2px;
  font-size: 12.5px;
  line-height: 1.55;
}

/* Concluded 《起居注》 Panel */
.tm12-conclusion-box {
  display: flex;
  align-items: center;
  justify-content: space-between;
  gap: 16px;
  padding: 10px 14px;
  background: linear-gradient(90deg, rgba(164, 122, 46, 0.18) 0%, rgba(28, 22, 16, 0.72) 100%);
  border: 1px solid rgba(232, 192, 112, 0.62);
  border-radius: 3px;
}
.tm12-conclusion-actions {
  display: flex;
  align-items: center;
  gap: 8px;
  flex-shrink: 0;
}

/* ==================== MINIMALIST SONG-MING STORY SCROLL THEATER (Screen 12) ==================== */
.tm12-minimal-shell {
  position: relative;
  z-index: 16;
  width: 100%;
  height: 100%;
  display: grid;
  grid-template-columns: minmax(280px, 44%) minmax(0, 1fr);
  align-items: stretch;
  gap: 14px;
  padding: 18px 24px 18px 20px;
  box-sizing: border-box;
}
.tm12-stage-left {
  position: relative;
  display: flex;
  flex-direction: column;
  justify-content: space-between;
  pointer-events: none;
  min-width: 0;
}
.tm12-stage-plaque {
  align-self: flex-start;
  pointer-events: auto;
  display: inline-flex;
  align-items: center;
  gap: 8px;
  padding: 5px 14px;
  background: rgba(18, 13, 10, 0.76);
  backdrop-filter: blur(8px);
  border: 1px solid rgba(212, 174, 98, 0.56);
  border-radius: 3px;
  color: #F6E6C4;
  font-size: 13px;
  letter-spacing: 0.14em;
  box-shadow: 0 6px 18px rgba(0, 0, 0, 0.42);
}
.tm12-stage-figure {
  position: absolute;
  left: 50%;
  bottom: -18px;
  transform: translateX(-50%);
  height: 92%;
  max-width: 100%;
  display: flex;
  align-items: flex-end;
  justify-content: center;
  pointer-events: none;
}
.tm12-stage-footplate {
  position: relative;
  z-index: 4;
  align-self: flex-start;
  display: flex;
  flex-direction: column;
  gap: 3px;
  padding: 8px 14px;
  background: linear-gradient(155deg, rgba(16, 12, 9, 0.82) 0%, rgba(16, 12, 9, 0.62) 100%);
  backdrop-filter: blur(6px);
  border-left: 2.5px solid #B83126;
  border-radius: 2px;
  color: #F5E8CE;
  box-shadow: 0 6px 20px rgba(0, 0, 0, 0.45);
}
.tm12-footplate-top {
  display: flex;
  align-items: center;
  gap: 8px;
}
.tm12-footplate-name {
  font-size: 16px;
  font-weight: 700;
  letter-spacing: 0.14em;
  color: #FFF4DF;
}
.tm12-footplate-mood {
  font-size: 11px;
  padding: 1px 7px;
  border-radius: 999px;
  background: rgba(168, 42, 32, 0.72);
  border: 1px solid rgba(232, 192, 114, 0.58);
  color: #FFEED4;
}
.tm12-footplate-meta {
  font-size: 11.5px;
  color: #D8C5A0;
  letter-spacing: 0.06em;
}

/* Right Column: Museum-Mounted Song-Ming Xuan-Paper Story Scroll (echoes 08 坤宁后宫) */
.tm12-scroll-book {
  position: relative;
  z-index: 22;
  display: flex;
  flex-direction: column;
  min-width: 0;
  min-height: 0;
  background: linear-gradient(180deg, #1E3239 0%, #15252B 100%);
  border: 1.5px solid #C8A45D;
  border-radius: 4px;
  padding: 10px 12px;
  box-shadow:
    0 20px 46px rgba(0, 0, 0, 0.64),
    inset 0 0 0 1px rgba(242, 212, 146, 0.25);
  animation: tm12-stage-enter 0.18s ease;
}
.tm12-scroll-book::before,
.tm12-scroll-book::after {
  content: '';
  position: absolute;
  left: -8px;
  right: -8px;
  height: 8px;
  border-radius: 4px;
  background: linear-gradient(180deg, #C7A35B 0%, #7C5C2A 55%, #553D1A 100%);
  border: 1px solid rgba(255, 232, 178, 0.42);
  box-shadow: 0 3px 10px rgba(0, 0, 0, 0.55);
  pointer-events: none;
}
.tm12-scroll-book::before { top: -5px; }
.tm12-scroll-book::after { bottom: -5px; }

.tm12-scroll-paper {
  flex: 1;
  min-height: 0;
  display: flex;
  flex-direction: column;
  background:
    radial-gradient(circle at 86% 12%, rgba(204, 166, 98, 0.14), transparent 44%),
    linear-gradient(180deg, #F7F0E0 0%, #F1E6CE 56%, #EAE0C7 100%);
  border: 1px solid rgba(158, 34, 27, 0.32);
  box-shadow: inset 0 0 0 3px rgba(247, 240, 224, 0.9), inset 0 0 0 4px rgba(158, 34, 27, 0.16);
  color: #241B13;
  overflow: hidden;
}
.tm12-scroll-head {
  flex: none;
  display: flex;
  align-items: center;
  justify-content: space-between;
  gap: 10px;
  padding: 11px 18px 9px;
  border-bottom: 1px solid rgba(138, 108, 62, 0.3);
}
.tm12-scroll-title {
  display: flex;
  align-items: baseline;
  gap: 8px;
  min-width: 0;
}
.tm12-scroll-title strong {
  font-size: 16.5px;
  letter-spacing: 0.12em;
  color: #22170F;
  white-space: nowrap;
}
.tm12-scroll-source {
  font-size: 11px;
  color: #7D6344;
  white-space: nowrap;
}
.tm12-scroll-head-actions {
  display: flex;
  align-items: center;
  gap: 7px;
  flex-shrink: 0;
}
.tm12-paper-link {
  font-family: inherit;
  font-size: 12px;
  padding: 4px 10px;
  color: #553E26;
  background: rgba(255, 252, 244, 0.66);
  border: 1px solid rgba(138, 108, 62, 0.42);
  border-radius: 3px;
  cursor: pointer;
  white-space: nowrap;
  transition: all 0.14s ease;
}
.tm12-paper-link:hover:enabled,
.tm12-paper-link.active {
  color: #8E1F18;
  border-color: #9E221B;
  background: rgba(158, 34, 27, 0.08);
}
.tm12-paper-exit {
  font-family: inherit;
  font-size: 12.5px;
  font-weight: 700;
  letter-spacing: 0.12em;
  padding: 4px 12px;
  color: #FFF6E8;
  background: linear-gradient(180deg, #A9261E 0%, #7C1812 100%);
  border: 1px solid #C89B54;
  border-radius: 3px;
  cursor: pointer;
  white-space: nowrap;
}
.tm12-paper-exit:hover:enabled {
  filter: brightness(1.08);
}

.tm12-inline-insight {
  flex: none;
  margin: 0 18px;
  padding: 8px 12px;
  margin-top: 8px;
  background: rgba(158, 34, 27, 0.06);
  border-left: 3px solid #9E221B;
  font-family: var(--tm-kaiti, "LXGW WenKai", "STKaiti", "KaiTi", serif);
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
  padding: 16px 20px 14px;
  display: flex;
  flex-direction: column;
  gap: 16px;
}
.tm12-story-turn {
  display: flex;
  flex-direction: column;
  gap: 7px;
}
.tm12-story-turn + .tm12-story-turn {
  padding-top: 14px;
  border-top: 1px dashed rgba(138, 108, 62, 0.28);
}
.tm12-emperor-quote {
  align-self: flex-end;
  max-width: 88%;
  padding: 7px 12px;
  background: rgba(158, 34, 27, 0.08);
  border-right: 3px solid #9E221B;
  border-radius: 2px;
  font-size: 14px;
  line-height: 1.68;
  color: #4A1F18;
}
.tm12-prose-stage {
  font-family: var(--tm-kaiti, "LXGW WenKai", "STKaiti", "KaiTi", serif);
  font-style: italic;
  font-size: 13px;
  line-height: 1.55;
  color: #82623B;
}
.tm12-prose-body {
  font-size: 15.5px;
  line-height: 1.88;
  color: #231911;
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
  font-size: 12px;
  padding: 2px 4px;
  background: transparent;
  border: none;
  color: #7A5F3E;
  cursor: pointer;
  transition: color 0.14s ease;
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
  box-sizing: border-box;
  min-height: 130px;
  padding: 10px 12px;
  font-family: inherit;
  font-size: 14.5px;
  line-height: 1.78;
  color: #231911;
  background: #FFFDF7;
  border: 1px solid rgba(158, 34, 27, 0.45);
  border-radius: 3px;
  resize: vertical;
}
.tm12-compose-bar {
  flex: none;
  display: flex;
  align-items: center;
  gap: 8px;
  padding: 11px 16px 12px;
  border-top: 1px solid rgba(138, 108, 62, 0.32);
  background: rgba(235, 224, 198, 0.55);
}
.tm12-compose-input {
  flex: 1;
  min-width: 0;
  padding: 9px 12px;
  font-family: inherit;
  font-size: 14.5px;
  color: #231911;
  background: #FFFDF8;
  border: 1px solid rgba(138, 108, 62, 0.52);
  border-radius: 3px;
  outline: none;
}
.tm12-compose-input:focus {
  border-color: #9E221B;
}
.tm12-compose-input::placeholder {
  color: #8C775D;
}
.tm12-compose-send {
  flex-shrink: 0;
  font-family: inherit;
  font-size: 14px;
  font-weight: 700;
  letter-spacing: 0.16em;
  padding: 8px 18px;
  color: #FFF6E8;
  background: linear-gradient(180deg, #B22B21 0%, #831912 100%);
  border: 1px solid #C89B54;
  border-radius: 3px;
  cursor: pointer;
}
.tm12-compose-send:hover:enabled {
  filter: brightness(1.08);
}
.tm12-compose-send:disabled {
  opacity: 0.45;
  cursor: default;
}

@media (max-width: 1080px) {
  .tm11-stage-grid {
    grid-template-columns: minmax(260px, 34%) minmax(0, 1fr);
    gap: 12px;
  }
  .tm11-venues-grid {
    grid-template-columns: repeat(2, minmax(0, 1fr));
  }
  .tm11-venue-slip.wide-incognito {
    grid-column: span 2;
  }
  .tm12-minimal-shell {
    grid-template-columns: minmax(210px, 38%) minmax(0, 1fr);
    padding: 12px 14px;
  }
}
@media (prefers-reduced-motion: reduce) {
  .tm11-ember-dot,
  .tm11-resume-lantern,
  .tm12-deck-wrap {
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
  const SilkMount = primitives?.SilkPortraitMount || null;

  function resolveSpriteArt(personOrKey, propResolver) {
    const file =
      typeof resolveSpriteFile === 'function'
        ? resolveSpriteFile(personOrKey)
        : 'sprite_elder_cabinet.webp';
    return resolveArt(file, propResolver);
  }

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

  /**
   * Carved Song-Ming Huiwen (回纹) Gold Corner Ornaments
   * Uses `@audio-juice`'s `<SongMingFrameCorners />` when available, otherwise crisp inline SVG.
   */
  function renderFrameCorners() {
    if (typeof ExternalCorners === 'function') {
      return h(ExternalCorners, { color: '#D4AC60', size: 17, inset: 4, strokeWidth: 1.35, opacity: 0.82, variant: 'huiwen' });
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
          strokeWidth: '1.35',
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

  /**
   * Ambient Golden Lantern Embers Layer (uses `atmosphereFx.LanternEmbersOverlay` if loaded)
   */
  function renderLanternEmbers(density = 18, mode = 'mixed') {
    if (typeof LanternFx === 'function') {
      return h(LanternFx, { mode, density, intensity: 0.92 });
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

  /**
   * Graceful full-bleed background plate with fallback when a new plate is still loading
   */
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

  /**
   * Candlelit Silk Portrait with zero hard white borders and graceful ink monogram fallback
   */
  function CandlelitPortrait({ src, alt, fallbackGlyph = '帝', className = 'tm11-emperor-portrait-mount' }) {
    const [failed, setFailed] = React.useState(false);
    React.useEffect(() => {
      setFailed(false);
    }, [src]);

    if (typeof SilkMount === 'function' && className === 'tm11-emperor-portrait-mount' && src && !failed) {
      return h(SilkMount, {
        src,
        alt,
        width: 82,
        height: 104,
        variant: 'framed',
        warmCandle: true,
        showCorners: true,
        fallbackLabel: fallbackGlyph,
        style: { flex: 'none' },
      });
    }

    return h(
      'div',
      { className },
      src && !failed
        ? h('img', {
            src,
            alt,
            onError: () => setFailed(true),
          })
        : h(
            'div',
            {
              style: {
                width: '100%',
                height: '100%',
                display: 'grid',
                placeItems: 'center',
                color: '#E7CB8F',
                fontSize: '30px',
                fontFamily: 'var(--tm-kaiti, "STKaiti", serif)',
                fontWeight: 700,
                background: 'radial-gradient(circle at 50% 35%, #2D231A, #120E0B)',
              },
            },
            String(fallbackGlyph || alt || '帝').slice(0, 1)
          )
    );
  }

  // =========================================================================
  // SCREEN 11: 「皇帝的一天 · 十二时辰与退朝燕居」(`AfterCourtPalaceScreen`)
  // =========================================================================
  function AfterCourtPalaceScreen(props) {
    const { data, busy = false } = props;
    const ev = emperorLifeNormalizeView(data);
    const cal = data?.calendar || {};
    const reignDate = emperorLifeFormatReignDate(cal);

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

    const [selectedMinisterId, setSelectedMinisterId] = React.useState(defaultMinister?.id || '');
    const [selectedConsortId, setSelectedConsortId] = React.useState(defaultConsort?.id || '');
    const [pickerState, setPickerState] = React.useState(null); // { kind: 'minister'|'consort', venueId: string } | null
    const [summonOpen, setSummonOpen] = React.useState(false);
    const [summonTab, setSummonTab] = React.useState('minister'); // 'minister' | 'consort' | 'folk'
    const [summonTopic, setSummonTopic] = React.useState('');
    const [leftTab, setLeftTab] = React.useState('daily'); // 'daily' | 'talents' | 'threads'
    const [showAllVenues, setShowAllVenues] = React.useState(false);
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

    const activeThreads = ev.foreshadowThreads.filter(t => !t.resolved);

    // Live Palace News Hook (`今日宫闻急签`) — one-click jump to the hottest story thread
    const pregnantConsort = consorts.find(c => Number(c?.pregnancyMonths || 0) > 0) || null;
    const jealousConsort = consorts
      .filter(c => Number(c?.jealousy || 0) >= 60 && !c?.confined)
      .sort((a, b) => Number(b.jealousy || 0) - Number(a.jealousy || 0))[0] || null;
    const treasuryReported = Number(data?.fiscalView?.treasuryReported);
    const pendingMemCount = Array.isArray(data?.courtView?.pendingMemorials) ? data.courtView.pendingMemorials.length : 0;

    const palaceHook = (() => {
      if (pregnantConsort) {
        return {
          tone: 'joy',
          text: `✨ 凤喜临门：${pregnantConsort.name}有孕第${emperorLifeToCnNum(pregnantConsort.pregnancyMonths)}月 · 赴坤宁宫`,
          onClick: () => {
            fireSfx('lantern', props);
            goToScreen(V4_SCREENS.HAREM_JADE || '08_kunning_harem_jade_scroll', props, { subjectId: pregnantConsort.id });
          },
        };
      }
      if (jealousConsort) {
        return {
          tone: 'alert',
          text: `⚠ 后宫暗涌：${jealousConsort.name}醋意高涨(${jealousConsort.jealousy}) · 速去安抚`,
          onClick: () => {
            fireSfx('lantern', props);
            goToScreen(V4_SCREENS.HAREM_JADE || '08_kunning_harem_jade_scroll', props, { subjectId: jealousConsort.id });
          },
        };
      }
      if (Number.isFinite(treasuryReported) && treasuryReported < 600000) {
        const revMin = ministerList.find(m => m.officeId === 'ministry_revenue' || m.id === 'm_bi_ziyan') || chosenMinister;
        return {
          tone: 'alert',
          text: '⚡ 国库告急 · 一键密宴户部或微服查账',
          onClick: () => {
            const vObj = ev.venues.find(v => v.id === 'private_banquet') || ev.venues.find(v => v.id === 'incognito_beijing') || ev.venues[0];
            if (vObj) {
              handleStartVenue(vObj, revMin ? { kind: 'minister', id: revMin.id, name: revMin.name } : null);
            }
          },
        };
      }
      if (pendingMemCount > 0) {
        return {
          tone: 'normal',
          text: `御案待批 ${pendingMemCount} 折 · 批奏或偷闲随心`,
          onClick: () => {
            fireSfx('scroll', props);
            goToScreen(V4_SCREENS.MEMORIAL_DESK || '02_imperial_memorial_rescript', props);
          },
        };
      }
      return {
        tone: 'normal',
        text: '✦ 今日随心：点击任一宫苑直启 AI 对手戏',
        onClick: () => {
          const vObj = ev.venues.find(v => v.id === 'incognito_beijing') || ev.venues[0];
          if (vObj) handleStartVenue(vObj);
        },
      };
    })();
    const memoryEntries = Array.isArray(ev.rememberedNpcList) && ev.rememberedNpcList.length > 0
      ? ev.rememberedNpcList.map(mem => ({
          personId: mem.id || mem.personId || mem.name,
          name: mem.name || '故人',
          role: mem.title || mem.role || '朝野故交',
          kind: mem.kind || 'minister',
          impression: mem.impression || '心存敬畏',
          trust: mem.trust,
          fear: mem.fear,
          quote: Array.isArray(mem.rememberedQuotes) ? mem.rememberedQuotes[mem.rememberedQuotes.length - 1] : mem.latestQuote || '',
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
            quote: Array.isArray(mem?.rememberedQuotes) ? mem.rememberedQuotes[mem.rememberedQuotes.length - 1] : '',
            lastTopic: mem?.lastTopic || '',
          };
        });

    const emperorSpriteUrl = resolveSpriteArt('emperor', props.resolveAssetUrl);
    const emperorPortraitUrl = emperorSpriteUrl || resolveArt('portrait_emperor_young.jpg', props.resolveAssetUrl);
    const hasUnfinishedScene = Boolean(ev.activeScene && !ev.activeScene.concluded);

    async function handleSwitchPhase(phaseObj) {
      if (busy) return;
      setLocalNotice('');
      fireSfx(phaseObj.id === 'palace_night' ? 'lantern' : 'click', props);
      await emitIntent(createPlayerIntent('SET_DAY_PHASE', { phase: phaseObj.id }), props);
      if (phaseObj.jumpsToMap) {
        if (typeof props.onReturnMap === 'function') {
          props.onReturnMap();
        } else {
          goToScreen(getMapScreenId(), props);
        }
      }
    }

    async function handleOpenWorldMap() {
      if (busy) return;
      fireSfx('scroll', props);
      goToScreen(getMapScreenId(), props);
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
      // Graceful fallback if engine does not yet register SKIP_COURT_INDULGE
      const haremVenue = ev.venues.find(v => v.id === 'harem_night');
      if (haremVenue) {
        await handleStartVenue(
          haremVenue,
          chosenConsort ? { kind: 'consort', id: chosenConsort.id, name: chosenConsort.name } : null
        );
      }
    }

    async function handleStartVenue(venue, overrideTarget = null) {
      if (busy) return;
      setLocalNotice('');
      // Freedom mode: never block the emperor by time-of-day or strict schedule; gentle hint only if energy is low
      const cost = Number(venue.energyCost ?? 1);
      if (ev.energy < cost && cost > 0) {
        setLocalNotice('圣躬已略倦怠，然天子随心所欲，仍可移驾或随时安寝补气。');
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

    async function handleAdvanceShichen() {
      if (busy) return;
      setLocalNotice('');
      fireSfx('lantern', props);
      const res = await emitIntent(createPlayerIntent('ADVANCE_SHICHEN', {}), props);
      if (res === false) {
        const idx = ev.dayPhases.findIndex(p => p.id === ev.dayPhase);
        const nextPhase = ev.dayPhases[(idx + 1) % ev.dayPhases.length];
        if (nextPhase) await handleSwitchPhase(nextPhase);
      }
    }

    async function handleSleepAndDream() {
      if (busy) return;
      setLocalNotice('');
      fireSfx('bell', props);
      fireSeal('安寝占梦', props);
      // Global dream omen scroll is automatically presented by app.mjs (no double modal stacking)
      const res = await emitIntent(createPlayerIntent('SLEEP_END_DAY', {}), props);
      if (res === false) {
        await emitIntent(createPlayerIntent('SET_DAY_PHASE', { phase: 'palace_night' }), props);
      }
    }

    const doneSet = new Set(ev.doneVenueIds || []);

    return h(
      'section',
      {
        className: 'tm11-root',
        'aria-label': `天子起居与退朝燕居：${ev.dayPhaseLabel}`,
      },
      h('style', { 'data-tm-emperor-life': '1' }, EMPEROR_LIFE_THEATER_CSS),

      // Full-bleed Song-Ming Imperial Palace / Court Hall Backdrop (Golden Hall Courtyard for 朝堂, Palace for leisure)
      h(FullBleedBackdrop, {
        primaryFile: ev.dayPhase === 'morning_court' ? 'bg_22_forbidden_city_hall.jpg' : ev.phaseMeta.backdropFile || ev.dayPhaseBackdropKey,
        fallbackFile: ev.phaseMeta.fallbackBackdropFile,
        className: `tm11-bg-img ${ev.phaseMeta.toneClass}`,
        propResolver: props.resolveAssetUrl,
      }),
      h('div', { className: 'tm11-bg-vignette', 'aria-hidden': 'true' }),
      renderLanternEmbers(ev.dayPhase === 'palace_night' ? 24 : 16),

      // Clean Single-Row Top Bar: Compact Title + Five-Phase Strip + Only 2 Core Right Buttons
      h(
        'header',
        { className: 'tm11-topbar' },
        h(
          'div',
          { className: 'tm11-topbar-left' },
          h(
            'div',
            { className: 'tm11-title-plaque', style: { flexDirection: 'row', alignItems: 'center', gap: '10px' } },
            renderFrameCorners(),
            h(
              'span',
              {
                style: {
                  width: '30px',
                  height: '30px',
                  flex: 'none',
                  border: '1.5px solid #E5C175',
                  background: 'linear-gradient(160deg, #B22A20 0%, #74150F 100%)',
                  color: '#FFF4DE',
                  fontFamily: 'var(--tm-kaiti, "STKaiti", serif)',
                  fontSize: '12px',
                  fontWeight: 700,
                  lineHeight: 1.05,
                  display: 'grid',
                  placeItems: 'center',
                  textAlign: 'center',
                  borderRadius: '2px',
                  boxShadow: 'inset 0 0 0 1px rgba(255, 236, 198, 0.28), 0 2px 6px rgba(0,0,0,0.45)',
                },
                'aria-hidden': 'true',
              },
              (data?.calendar?.dynastyName || data?.dynastyName || '大明').slice(0, 2)
            ),
            h(
              'div',
              { style: { display: 'flex', flexDirection: 'column', gap: '1px' } },
              h('h1', { className: 'tm11-title-main' }, ev.phaseMeta.screenTitle),
              h('div', { className: 'tm11-title-sub' }, `${reignDate} · ${ev.dayLabel}`)
            )
          ),
          h(
            'nav',
            { className: 'tm11-phase-strip', 'aria-label': '时辰切换（随心无拘）' },
            ev.dayPhases.map(ph =>
              h(
                'button',
                {
                  key: ph.id,
                  type: 'button',
                  className: 'tm11-phase-slip' + (ev.dayPhase === ph.id ? ' active' : ''),
                  disabled: busy,
                  onClick: () => handleSwitchPhase(ph),
                  title: `切换至${ph.label}`,
                },
                ph.short
              )
            )
          )
        ),
        h(
          'div',
          { className: 'tm11-topbar-right' },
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
                `✦ 续演 · ${ev.activeScene.title || ev.activeScene.venueTitle || '宫苑对戏'}`
              )
            : null,
          typeof props.onOpenAiDispatch === 'function'
            ? h(
                'button',
                {
                  type: 'button',
                  className: 'tm11-gilded-pill-btn',
                  disabled: busy,
                  onClick: () => props.onOpenAiDispatch(),
                  title: '灵枢 · AI 文风、篇幅速度、双模型分轨与酒馆预设',
                },
                '灵枢'
              )
            : null,
          h(
            'button',
            {
              type: 'button',
              className: 'tm11-indulge-seal',
              disabled: busy,
              onClick: () => {
                fireSfx('lantern', props);
                goToScreen(V4_SCREENS.HAREM_JADE || '08_kunning_harem_jade_scroll', props);
              },
              title: '直入坤宁宫后宫玉牒（可罢朝温存、翻牌侍寝、查看喜脉皇嗣）',
            },
            '玉牒后宫'
          ),
          h(
            'button',
            {
              type: 'button',
              className: 'tm11-return-court-seal',
              disabled: busy,
              onClick: handleOpenWorldMap,
              title: '随时展开九州山河与坤舆世界图（查看疆域、迷雾、舰队与远征）',
            },
            '山河舆图'
          )
        )
      ),

      // Main Split Stage (~28% Sleek Emperor Sanctuary + ~70% Breathing Curated Palace Gallery)
      h(
        'div',
        { className: 'tm11-stage-grid' },

        // LEFT SANCTUARY PANEL (Decluttered: 3 Core Vitals + Folded Tabs for 修为 & 伏笔故人)
        h(
          'aside',
          { className: 'tm11-lacquer-glass tm11-emperor-panel', 'aria-label': '天子圣躬' },
          renderFrameCorners(),

          // Compact Emperor Portrait + Persona Seal
          h(
            'div',
            { className: 'tm11-emperor-head' },
            h(
              'div',
              { className: 'tm12-emperor-medallion-wrap', title: `年轻天子御容：${ev.name}` },
              emperorPortraitUrl
                ? h('img', { src: emperorPortraitUrl, alt: `年轻天子御容：${ev.name}` })
                : h(
                    'div',
                    {
                      style: {
                        width: '100%',
                        height: '100%',
                        display: 'grid',
                        placeItems: 'center',
                        color: '#E7CB8F',
                        fontSize: '26px',
                        fontFamily: 'var(--tm-kaiti, "STKaiti", serif)',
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
                h('span', { className: 'tm11-emperor-age' }, ev.ageLabel || `${ev.age} 岁`)
              ),
              h(
                'div',
                { className: 'tm11-badge-row' },
                h(
                  'span',
                  {
                    className: 'tm11-persona-seal',
                    title: ev.reputationTraits.length > 0 ? `朝野观感：${ev.reputationTraits.map(t => t.label).join('、')}` : ev.personaTagline,
                  },
                  ev.personaTitle
                ),
                h('span', { className: 'tm11-mood-jade' }, ev.mood)
              ),
              ev.absentCourtStreak > 0 || ev.haremDaysStreak > 0
                ? h(
                    'div',
                    { className: 'tm11-lifestyle-pill' },
                    ev.absentCourtStreak > 0 ? h('span', null, `罢朝 ${ev.absentCourtStreak} 日`) : null,
                    ev.haremDaysStreak > 0 ? h('span', null, `后宫 ${ev.haremDaysStreak} 日`) : null
                  )
                : null
            )
          ),

          // Three Essential Vitals (精力 / 龙体 / 劳心 — immediate action clarity!)
          h(
            'div',
            { className: 'tm11-vitals-box' },
            h(
              'div',
              { className: 'tm11-vital-row' },
              h('span', { className: 'tm11-vital-label' }, '时辰精力'),
              h(
                'div',
                { className: 'tm11-energy-beads', 'aria-label': `时辰精力 ${ev.energy} / ${ev.maxEnergy}` },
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
              h('span', { className: 'tm11-vital-val' }, `${ev.health}`)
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
              h('span', { className: 'tm11-vital-val' }, `${ev.stress}`)
            )
          ),

          // Authentic Ming Thread-Stitched Chronicle Folio (大明起居注 · 宣纸朱丝栏)
          (() => {
            const xuanFolioUrl = resolveArt('bg_24_chronicle_xuan_folio.jpg', props.resolveAssetUrl);
            const treasuryText = Number.isFinite(treasuryReported)
              ? `${Math.round(treasuryReported / 10000)}万两`
              : '账目待核';
            const garrisonArr = Object.values(data?.militaryView?.garrisons || {});
            const crisisCount = garrisonArr.filter(
              g =>
                Number(g?.arrearsMonths || 0) >= 3 ||
                Number(g?.supplyDays ?? 45) < 20 ||
                Number(g?.morale ?? 60) < 40
            ).length;
            const borderText = crisisCount > 0 ? `${crisisCount}镇告警` : '九边靖安';
            const haremText = pregnantConsort
              ? `${pregnantConsort.name}有喜`
              : `六宫 ${consorts.length} 位`;

            return h(
              'div',
              {
                className: 'tm11-ai-drawer',
                style: xuanFolioUrl
                  ? {
                      backgroundImage: `linear-gradient(180deg, rgba(246, 238, 222, 0.78), rgba(232, 217, 189, 0.84)), url("${xuanFolioUrl}")`,
                    }
                  : undefined,
              },
              h(
                'div',
                { className: 'tm11-ai-tabs', role: 'tablist' },
                h(
                  'button',
                  {
                    type: 'button',
                    role: 'tab',
                    'aria-selected': leftTab === 'daily' ? 'true' : 'false',
                    className: 'tm11-ai-tab' + (leftTab === 'daily' ? ' active' : ''),
                    onClick: () => setLeftTab('daily'),
                  },
                  '起居实录'
                ),
                h(
                  'button',
                  {
                    type: 'button',
                    role: 'tab',
                    'aria-selected': leftTab === 'talents' ? 'true' : 'false',
                    className: 'tm11-ai-tab' + (leftTab === 'talents' ? ' active' : ''),
                    onClick: () => setLeftTab('talents'),
                  },
                  '圣躬修为'
                ),
                h(
                  'button',
                  {
                    type: 'button',
                    role: 'tab',
                    'aria-selected': leftTab === 'threads' ? 'true' : 'false',
                    className: 'tm11-ai-tab' + (leftTab === 'threads' ? ' active' : ''),
                    onClick: () => setLeftTab('threads'),
                  },
                  `伏笔·故人 (${activeThreads.length + memoryEntries.length})`
                )
              ),
              h(
                'div',
                { className: 'tm11-ai-pane' },
                leftTab === 'daily'
                  ? h(
                      React.Fragment,
                      null,
                      h(
                        'div',
                        { style: { display: 'flex', flexDirection: 'column', gap: '6px' } },
                        ev.dailyBrief
                          ? h(
                              'div',
                              { className: 'tm11-brief-line' },
                              ev.dailyBrief.servantWhisper
                                ? h('div', null, ev.dailyBrief.servantWhisper)
                                : ev.dailyBrief.breakfastNote
                                  ? h('div', null, ev.dailyBrief.breakfastNote)
                                  : h('div', null, ev.dailyBrief.moodHint || '紫禁清宁，可择一宫苑移驾。')
                            )
                          : h(
                              'div',
                              { className: 'tm11-brief-line' },
                              ev.stress >= 60
                                ? '连日劳神，宜往太液听琴或椒房小憩。'
                                : '点击右侧任一宫苑画册，即可直接展开 AI 实景对戏。'
                            ),
                        ev.dailyLog.length > 0
                          ? ev.dailyLog.slice(-2).map((line, idx) =>
                              h(
                                'div',
                                { key: idx, style: { color: '#4E3D2B', fontSize: '11px' } },
                                `· ${typeof line === 'string' ? line : line?.text || line?.summary || ''}`
                              )
                            )
                          : null
                      ),
                      h(
                        'div',
                        { style: { display: 'flex', flexDirection: 'column', gap: '7px' } },
                        h(
                          'div',
                          { className: 'tm11-chronicle-ledger-grid', 'aria-label': '国朝纲纪简录' },
                          h(
                            'button',
                            {
                              type: 'button',
                              className: 'tm11-ledger-cell',
                              onClick: () => {
                                fireSfx('scroll', props);
                                goToScreen(V4_SCREENS.PLUM_REFORM || '05_plum_tree_fiscal_abacus', props);
                              },
                            },
                            h('span', { className: 'tm11-ledger-k' }, '户部太仓'),
                            h('span', { className: 'tm11-ledger-v' + (Number.isFinite(treasuryReported) && treasuryReported < 600000 ? ' alert' : '') }, treasuryText)
                          ),
                          h(
                            'button',
                            {
                              type: 'button',
                              className: 'tm11-ledger-cell',
                              onClick: () => {
                                fireSfx('scroll', props);
                                goToScreen(V4_SCREENS.MEMORIAL_DESK || '02_imperial_memorial_rescript', props);
                              },
                            },
                            h('span', { className: 'tm11-ledger-k' }, '御案章奏'),
                            h('span', { className: 'tm11-ledger-v' + (pendingMemCount > 0 ? ' alert' : '') }, pendingMemCount > 0 ? `待批 ${pendingMemCount} 折` : '案牍清宁')
                          ),
                          h(
                            'button',
                            {
                              type: 'button',
                              className: 'tm11-ledger-cell',
                              onClick: () => {
                                fireSfx('drum', props);
                                goToScreen(V4_SCREENS.FRONTIER_WAR || '09_nine_garrisons_war_scroll', props);
                              },
                            },
                            h('span', { className: 'tm11-ledger-k' }, '九边防务'),
                            h('span', { className: 'tm11-ledger-v' + (crisisCount > 0 ? ' alert' : '') }, borderText)
                          ),
                          h(
                            'button',
                            {
                              type: 'button',
                              className: 'tm11-ledger-cell',
                              onClick: () => {
                                fireSfx('lantern', props);
                                goToScreen(V4_SCREENS.HAREM_JADE || '08_kunning_harem_jade_scroll', props);
                              },
                            },
                            h('span', { className: 'tm11-ledger-k' }, '后宫玉牒'),
                            h('span', { className: 'tm11-ledger-v' }, haremText)
                          )
                        ),
                        h(
                          'div',
                          { className: 'tm11-chronicle-colophon' },
                          h(
                            'div',
                            { style: { fontSize: '10.5px', color: '#5A4632', lineHeight: 1.45 } },
                            ev.sleepDream
                              ? h(
                                  'button',
                                  {
                                    type: 'button',
                                    className: 'tm11-gilded-pill-btn night-moon',
                                    style: { fontSize: '10.5px', padding: '2px 9px' },
                                    onClick: () => setDreamModalOpen(true),
                                  },
                                  '✦ 重览昨夜梦兆'
                                )
                              : `${data?.calendar?.dynastyName || data?.dynastyName || '大明'}起居注 · 史官直笔录`
                          ),
                          h('span', { className: 'tm11-chronicle-red-seal', 'aria-hidden': 'true' }, '御览之宝')
                        )
                      )
                    )
                  : leftTab === 'talents'
                    ? h(
                        'div',
                        { style: { display: 'flex', flexDirection: 'column', gap: '8px' } },
                        h(
                          'div',
                          { className: 'tm11-vital-row', style: { marginBottom: '2px' } },
                          h('span', { className: 'tm11-vital-label' }, '天子威望'),
                          h(
                            'div',
                            { className: 'tm11-vital-track' },
                            h('div', { className: 'tm11-vital-fill gold', style: { width: `${ev.prestige}%` } })
                          ),
                          h('span', { className: 'tm11-vital-val' }, `${ev.prestige}·威${ev.dread}`)
                        ),
                        h(
                          'div',
                          { className: 'tm11-talents-grid', 'aria-label': '天子四维修为' },
                          EMPEROR_LIFE_TALENT_META.map(tm => {
                            const val = Math.max(0, Math.min(100, Number(ev.talents[tm.key] ?? 40)));
                            return h(
                              'div',
                              { key: tm.key, className: 'tm11-talent-jade' },
                              h('span', { className: 'tm11-talent-monogram', style: { color: '#9E221B' } }, tm.seal),
                              h(
                                'div',
                                { className: 'tm11-talent-info' },
                                h(
                                  'div',
                                  { className: 'tm11-talent-head' },
                                  h('span', null, tm.label),
                                  h('strong', { style: { color: '#8C1D16' } }, val)
                                ),
                                h(
                                  'div',
                                  { className: 'tm11-talent-bar' },
                                  h('div', {
                                    className: 'tm11-talent-bar-fill',
                                    style: { width: `${val}%`, background: '#9E221B' },
                                  })
                                )
                              )
                            );
                          })
                        )
                      )
                    : h(
                        'div',
                        { style: { display: 'flex', flexDirection: 'column', gap: '6px' } },
                        activeThreads.slice(0, 3).map((th, idx) =>
                          h(
                            'div',
                            { key: th.id || idx, className: 'tm11-thread-item' },
                            h(
                              'div',
                              { className: 'tm11-thread-title' },
                              h('span', null, `✦ ${th.title || '宫廷暗线'}`),
                              h('span', { style: { fontSize: '10px', color: '#9E221B' } }, th.dueInDays ? `${th.dueInDays}日内` : '暗涌')
                            ),
                            h('div', { style: { color: '#453526', fontSize: '11px', marginTop: '2px' } }, th.seedSummary || '似有隐情待发…')
                          )
                        ),
                        memoryEntries.slice(0, 4).map(mem =>
                          h(
                            'div',
                            { key: mem.personId, className: 'tm11-memory-item' },
                            h(
                              'div',
                              { style: { display: 'flex', justifyContent: 'space-between', alignItems: 'center', gap: '6px' } },
                              h('strong', { style: { color: '#1F3F38' } }, mem.name),
                              h('span', { style: { color: '#8C1D16', fontSize: '10.5px', fontWeight: 700 } }, mem.impression)
                            ),
                            mem.quote
                              ? h('div', { style: { color: '#4B3C2E', fontSize: '11px' } }, `「${mem.quote}」`)
                              : null
                          )
                        ),
                        activeThreads.length === 0 && memoryEntries.length === 0
                          ? h('div', { style: { color: '#614D39', padding: '4px 2px' } }, '私晤臣妃与微服出宫的言行，皆会在此化为暗线与故人印记。')
                          : null
                      )
              )
            );
          })()
        ),

        // RIGHT BREATHING CURATED PALACE GALLERY (Focus First, Freedom Always!)
        h(
          'div',
          { className: 'tm11-right-area' },
          h(
            'div',
            { className: 'tm11-right-header' },
            localNotice
              ? h('div', { className: 'tm11-right-prompt' }, localNotice)
              : h(
                  'button',
                  {
                    type: 'button',
                    className: 'tm11-freedom-hook-btn' + (palaceHook.tone === 'alert' ? ' alert' : palaceHook.tone === 'joy' ? ' joy' : ''),
                    disabled: busy,
                    onClick: palaceHook.onClick,
                    title: '点击直赴当前最紧要剧情',
                  },
                  palaceHook.text
                ),
            h(
              'div',
              { className: 'tm11-right-actions' },
              h(
                'button',
                {
                  type: 'button',
                  className: 'tm11-gilded-pill-btn',
                  disabled: busy,
                  onClick: handleAdvanceShichen,
                  title: '推进至下一时辰',
                },
                '▸ 下一刻'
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
                },
                '✦ 密召奇人'
              ),
              h(
                'button',
                {
                  type: 'button',
                  className: 'tm11-gilded-pill-btn night-moon',
                  disabled: busy,
                  onClick: handleSleepAndDream,
                  title: '结束今日并进入梦兆占卜',
                },
                '☾ 安寝'
              )
            )
          ),

          // Curated 2-Tier Venue Stage: Top 4 Featured Cards + Compact Anytime Row Below!
          (() => {
            const featuredVenues = ev.venues.filter(v => {
              const isPref = Array.isArray(v.preferredPhases) && v.preferredPhases.includes(ev.dayPhase);
              return v.preferredPhase ? v.preferredPhase === ev.dayPhase : isPref;
            });
            const primaryList = showAllVenues
              ? ev.venues
              : (featuredVenues.length >= 2 ? featuredVenues : ev.venues.slice(0, 4)).slice(0, 4);
            const primaryIds = new Set(primaryList.map(v => v.id));
            const secondaryList = ev.venues.filter(v => !primaryIds.has(v.id));

            return h(
              'div',
              { className: 'tm11-venues-scroll', 'aria-label': '起驾去处' },
              h(
                'div',
                { className: 'tm11-section-heading' },
                h('span', null, showAllVenues ? '全部九处宫苑 · 点击即启对戏' : `此时佳处 · 点击起驾`),
                h(
                  'button',
                  {
                    type: 'button',
                    className: 'tm11-gilded-pill-btn',
                    style: { fontSize: '10.5px', padding: '2px 9px' },
                    onClick: () => setShowAllVenues(v => !v),
                  },
                  showAllVenues ? '仅看此时佳处' : `展开全部 (${ev.venues.length})`
                )
              ),
              h(
                'div',
                { className: 'tm11-featured-grid' },
                primaryList.map(venue => {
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
                      className: 'tm11-venue-slip phase-featured',
                      title: `${venue.title}（${venue.effectPreview}）`,
                      'aria-label': `${venue.title}，消耗精力 ${costVal} 点`,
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
                          className: 'tm11-venue-art-bg',
                          src: venueArtUrl,
                          alt: '',
                          'aria-hidden': 'true',
                        })
                      : null,
                    h('div', { className: 'tm11-venue-art-veil', 'aria-hidden': 'true' }),
                    renderFrameCorners(),
                    // Top right delicate badges floating over upper painting sky
                    h(
                      'div',
                      { className: 'tm11-venue-layer', style: { display: 'flex', justifyContent: 'space-between', alignItems: 'flex-start' } },
                      h('span', { className: 'tm11-venue-seal' }, venue.sealGlyph || String(venue.title).slice(0, 1)),
                      h(
                        'div',
                        { className: 'tm11-venue-badges' },
                        costVal === 0
                          ? h('span', { className: 'tm11-visited-tag' }, '免精力')
                          : h('span', { className: 'tm11-cost-pill' }, `精力 -${costVal}`),
                        isVisited ? h('span', { className: 'tm11-visited-tag' }, '已游') : null
                      )
                    ),
                    // Bottom rich calligraphy caption & partner slip resting over dark vignette
                    h(
                      'div',
                      { className: 'tm11-venue-layer', style: { display: 'flex', flexDirection: 'column', gap: '6px' } },
                      h(
                        'div',
                        { style: { display: 'flex', justifyContent: 'space-between', alignItems: 'flex-end', gap: '8px' } },
                        h(
                          'div',
                          null,
                          h('div', { className: 'tm11-venue-title', style: { textShadow: '0 2px 6px rgba(0,0,0,0.85)' } }, venue.title),
                          h('div', { className: 'tm11-venue-sub', style: { textShadow: '0 1px 4px rgba(0,0,0,0.85)' } }, venue.subtitle || venue.timeHint || '')
                        ),
                        !isMinisterVenue && !isConsortVenue
                          ? h('span', { className: 'tm11-venue-hover-cue' }, '起驾 →')
                          : null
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
                })
              ),
              secondaryList.length > 0
                ? h(
                    React.Fragment,
                    null,
                    h(
                      'div',
                      { className: 'tm11-section-heading', style: { marginTop: '4px' } },
                      h('span', null, '其余宫苑 · 随心移驾'),
                      h('span', { className: 'tm11-section-sub' }, '无拘时辰，随时可往')
                    ),
                    h(
                      'div',
                      { className: 'tm11-other-venues-row' },
                      secondaryList.map(venue => {
                        const costVal = Number(venue.energyCost ?? 1);
                        const thumbUrl = resolveArt(venue.backdropKey || 'bg_11_after_court_palace.jpg', props.resolveAssetUrl);
                        return h(
                          'button',
                          {
                            key: venue.id,
                            type: 'button',
                            className: 'tm11-venue-chip',
                            disabled: busy,
                            title: `${venue.title}：${venue.subtitle}（${venue.effectPreview}）`,
                            onClick: () => handleStartVenue(venue),
                          },
                          thumbUrl
                            ? h('img', { className: 'tm11-venue-chip-thumb', src: thumbUrl, alt: '', 'aria-hidden': 'true' })
                            : h('span', { className: 'tm11-venue-chip-seal' }, venue.sealGlyph || String(venue.title).slice(0, 1)),
                          h('span', { style: { fontSize: '12.5px', fontWeight: 700, letterSpacing: '0.06em' } }, venue.title),
                          h('span', { className: 'tm11-venue-chip-cost' }, costVal === 0 ? '免' : `-${costVal}`)
                        );
                      })
                    )
                  )
                : null
            );
          })()
        )
      ),

      // Bottom Emperor-Sim Illustrated Palace Gallery Dock (每殿附宋明古画缩略图，非必选!)
      h(
        'nav',
        { className: 'tm11-palace-dock', 'aria-label': '紫禁宫殿自由入口' },
        h(
          'div',
          { className: 'tm11-dock-group' },
          [
            { id: V4_SCREENS.COURT_DEBATE || '04_golden_hall_debate_edict', label: '宣政上朝', art: 'bg_22_forbidden_city_hall.jpg', sfx: 'bell' },
            { id: V4_SCREENS.MEMORIAL_DESK || '02_imperial_memorial_rescript', label: '御案批奏', art: 'bg_02_imperial_desk.jpg', sfx: 'scroll', badge: pendingMemCount },
            { id: V4_SCREENS.PLUM_REFORM || '05_plum_tree_fiscal_abacus', label: '变法国策', art: 'bg_17_ink_plum_master.jpg', sfx: 'scroll' },
            { id: V4_SCREENS.COURT_SCROLL || '03_six_ministries_scroll', label: '六部布政', art: 'bg_03_court_palace.jpg', sfx: 'scroll' },
            { id: V4_SCREENS.JINYIWEI_WEB || '06_jinyiwei_beijing_web', label: '厂卫密网', art: 'bg_06_beijing_rubbing.jpg', sfx: 'whisper' },
            { id: V4_SCREENS.FRONTIER_WAR || '09_nine_garrisons_war_scroll', label: '九边烽火', art: 'bg_09_frontier_war_scroll.jpg', sfx: 'drum' },
            { id: V4_SCREENS.VERITABLE_RECORD || '10_veritable_record_armillary', label: '大明实录', art: 'bg_10_chronicle_desk.jpg', sfx: 'scroll' },
          ].map(item => {
            const tUrl = resolveArt(item.art, props.resolveAssetUrl);
            return h(
              'button',
              {
                key: item.id,
                type: 'button',
                className: 'tm11-dock-btn',
                disabled: busy,
                onClick: () => {
                  fireSfx(item.sfx, props);
                  goToScreen(item.id, props);
                },
              },
              tUrl ? h('img', { className: 'tm11-dock-thumb', src: tUrl, alt: '', 'aria-hidden': 'true' }) : null,
              h('span', null, item.label),
              item.badge > 0 ? h('span', { className: 'tm11-dock-badge' }, item.badge) : null
            );
          }),
          h(
            'button',
            {
              type: 'button',
              className: 'tm11-dock-btn map-btn',
              disabled: busy,
              onClick: handleOpenWorldMap,
              title: '随时展卷九州山河与坤舆四海，非必选',
            },
            resolveArt('bg_18_kunyu_world_map.jpg', props.resolveAssetUrl)
              ? h('img', {
                  className: 'tm11-dock-thumb',
                  src: resolveArt('bg_18_kunyu_world_map.jpg', props.resolveAssetUrl),
                  alt: '',
                  'aria-hidden': 'true',
                })
              : null,
            h('span', null, '山河舆图')
          )
        ),
        h(
          'div',
          { className: 'tm11-dock-group' },
          h(
            'button',
            {
              type: 'button',
              className: 'tm11-dock-btn month-btn',
              disabled: busy,
              onClick: () => {
                fireSfx('bell', props);
                emitIntent(createPlayerIntent('END_MONTH', {}), props);
              },
              title: '直接颁朔推进至下月（无需上朝亦可自由流转岁月）',
            },
            '颁朔下月'
          )
        )
      ),

      // Green-Head Slip Partner Picker Modal (for 乾清夜宴赐酒 / 午膳赏菜经筵 / 椒房夜话翻牌)
      pickerState
        ? h(
            'div',
            {
              className: 'tm11-popover-backdrop',
              role: 'dialog',
              'aria-modal': 'true',
              'aria-label': pickerState.kind === 'minister' ? '择臣赴宴赐酒' : '椒房翻牌绿头签',
              onClick: e => {
                if (e.target === e.currentTarget) setPickerState(null);
              },
            },
            h(
              'div',
              { className: 'tm11-popover-card' },
              renderFrameCorners(),
              h(
                'div',
                { style: { display: 'flex', justifyContent: 'space-between', alignItems: 'center' } },
                h(
                  'div',
                  null,
                  h(
                    'div',
                    { style: { fontSize: '16px', fontWeight: 700, letterSpacing: '0.14em', color: '#F7E7C4' } },
                    pickerState.kind === 'minister' ? '绿头签 · 择朝臣密晤赐宴' : '绿头签 · 翻牌宣召六宫后妃'
                  ),
                  h(
                    'div',
                    { style: { fontSize: '11.5px', color: '#CBB896', marginTop: '2px' } },
                    '点选对象即刻定签，一键起驾直入 AI 多轮对手戏剧场'
                  )
                ),
                h(
                  'button',
                  {
                    type: 'button',
                    className: 'tm11-gilded-pill-btn',
                    onClick: () => setPickerState(null),
                  },
                  '收签'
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
                    h(
                      'div',
                      { className: 'tm11-slip-avatar' },
                      pUrl ? h('img', { src: pUrl, alt: person.name }) : null
                    ),
                    h(
                      'div',
                      { style: { flex: 1, minWidth: 0 } },
                      h('div', { style: { fontWeight: 700, fontSize: '13.5px' } }, person.name),
                      h(
                        'div',
                        { style: { fontSize: '11px', color: '#D3BE94' } },
                        person.officeTitle || person.title || '宫廷近臣'
                      ),
                      mem?.impression
                        ? h(
                            'div',
                            { style: { fontSize: '10.5px', color: '#9BD6BE', marginTop: '2px' } },
                            `AI 记忆：${mem.impression}`
                          )
                        : null
                    )
                  );
                })
              )
            )
          )
        : null,

      // Instant Any-NPC / Folk Summon Modal (一键唤来任意臣妃/太监/民间奇人即兴对戏)
      summonOpen
        ? h(
            'div',
            {
              className: 'tm11-popover-backdrop',
              role: 'dialog',
              'aria-modal': 'true',
              'aria-label': '密召臣妃与民间奇人即兴对戏',
              onClick: e => {
                if (e.target === e.currentTarget) setSummonOpen(false);
              },
            },
            h(
              'div',
              { className: 'tm11-popover-card' },
              renderFrameCorners(),
              h(
                'div',
                { style: { display: 'flex', justifyContent: 'space-between', alignItems: 'center' } },
                h(
                  'div',
                  null,
                  h(
                    'div',
                    { style: { fontSize: '16px', fontWeight: 700, letterSpacing: '0.14em', color: '#F7E7C4' } },
                    '✨ 密召传唤 · 任意人物即兴对戏'
                  ),
                  h(
                    'div',
                    { style: { fontSize: '11.5px', color: '#CBB896', marginTop: '2px' } },
                    '可自拟开场话题，唤来在朝大臣、六宫后妃或京师奇人即席入戏'
                  )
                ),
                h(
                  'button',
                  { type: 'button', className: 'tm11-gilded-pill-btn', onClick: () => setSummonOpen(false) },
                  '关闭'
                )
              ),
              h('input', {
                type: 'text',
                className: 'tm12-freeform-input',
                placeholder: '（可选）钦定私晤由头，如：「探问辽东军饷暗账」或「闲话江南春茶」…',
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
                        const targetVenue =
                          ev.venues.find(v => v.id === item.venueId) || ev.venues[0];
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
                      h('div', { style: { fontWeight: 700, fontSize: '13px' } }, item.name),
                      h('div', { style: { fontSize: '11px', color: '#D3BE94' } }, item.role),
                      mem?.impression
                        ? h('div', { style: { fontSize: '10.5px', color: '#9BD6BE' } }, `铭记印象：${mem.impression}`)
                        : item.note
                          ? h('div', { style: { fontSize: '10.5px', color: '#C6B79A' } }, item.note)
                          : null
                    )
                  );
                })
              )
            )
          )
        : null,

      // AI Sleep Dream Omen Scroll Overlay (`sleepDream`)
      dreamModalOpen && ev.sleepDream
        ? h(
            'div',
            {
              className: 'tm11-popover-backdrop',
              role: 'dialog',
              'aria-modal': 'true',
              'aria-label': `AI 梦兆卷轴：${ev.sleepDream.title || '昨夜玄梦'}`,
              onClick: e => {
                if (e.target === e.currentTarget) setDreamModalOpen(false);
              },
            },
            h(
              'div',
              { className: 'tm11-dream-scroll' },
              renderFrameCorners(),
              h(
                'div',
                { style: { display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: '10px' } },
                h('span', { className: 'tm12-ai-crest' }, '☾ AI 梦兆与枕边伏笔回响'),
                ev.sleepDream.omen
                  ? h('span', { className: 'tm11-persona-seal' }, ev.sleepDream.omen)
                  : null
              ),
              h(
                'h2',
                { style: { margin: '0 0 10px', fontSize: '21px', letterSpacing: '0.16em', color: '#F9E8C0' } },
                ev.sleepDream.title || '紫禁夜梦 · 暗流初生'
              ),
              h(
                'p',
                {
                  style: {
                    margin: '0 0 12px',
                    fontSize: '14.5px',
                    lineHeight: 1.8,
                    color: '#ECE2CE',
                    fontFamily: 'var(--tm-kaiti, "LXGW WenKai", "STKaiti", serif)',
                  },
                },
                ev.sleepDream.narrative || '更漏将残，殿外风雪微鸣，昨夜私晤之余波已在京师暗处悄然成形……'
              ),
              Array.isArray(ev.sleepDream.echoes) && ev.sleepDream.echoes.length > 0
                ? h(
                    'div',
                    { style: { display: 'flex', flexDirection: 'column', gap: '6px', marginBottom: '14px' } },
                    ev.sleepDream.echoes.map((ec, i) =>
                      h(
                        'div',
                        { key: i, className: 'tm11-thread-item', style: { fontSize: '12px', color: '#F3DFB4' } },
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
  // Flagship Frameless Transparent Stage Sprite + Actionable AI Counsel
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
        renderLanternEmbers(16),
        h(
          'div',
          {
            style: {
              position: 'relative',
              zIndex: 20,
              height: '100%',
              display: 'grid',
              placeItems: 'center',
              padding: '24px',
            },
          },
          h(
            'div',
            {
              className: 'tm11-lacquer-glass',
              style: { maxWidth: '480px', padding: '26px 28px', textAlign: 'center', display: 'flex', flexDirection: 'column', gap: '14px', alignItems: 'center' },
            },
            renderFrameCorners(),
            h('span', { className: 'tm12-ai-crest' }, '✨ AI 沉浸多轮对手戏剧场'),
            h(
              'h2',
              { style: { margin: 0, fontSize: '20px', letterSpacing: '0.16em', color: '#F7EAD0' } },
              '丝竹暂歇 · 宫灯未冷'
            ),
            h(
              'p',
              { style: { margin: 0, fontSize: '13.5px', lineHeight: 1.75, color: '#D8C8AA' } },
              '当下尚无正在演绎之私行戏幕。请陛下移驾退朝燕居，择一宫苑去处或密召臣妃奇人，即刻启幕对戏。'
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
              '返退朝燕居 · 择处起戏'
            )
          )
        )
      );
    }

    const venueMeta = EMPEROR_LIFE_DEFAULT_VENUES.find(v => v.id === scene.venueId) || null;
    const rawBackdrop =
      scene.venueId === 'leopard_house' && (!scene.backdropKey || scene.backdropKey === 'bg_11_after_court_palace.jpg')
        ? 'bg_15_leopard_house_archery.jpg'
        : scene.backdropKey || scene.backdrop || venueMeta?.backdropKey || 'bg_11_after_court_palace.jpg';
    const backdropFile = emperorLifeNormalizeAsset(rawBackdrop);
    const atmKind = String(scene.atmosphereKind || '');
    const isSnowScene = atmKind === 'snow' || backdropFile.includes('kunning_snow') || scene.venueId === 'harem_night';
    const isIncenseScene =
      atmKind === 'incense' ||
      backdropFile.includes('warm_pavilion') ||
      scene.venueId === 'study_arts' ||
      scene.venueId === 'alchemy_stargaze';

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
    const partnerFaction = scene.partner?.factionName || partnerObj?.factionName || '';
    const partnerMood = scene.partnerMood || scene.mood || '拱手凝神';
    const partnerSpriteInput = {
      ...(partnerObj || {}),
      ...(scene.partner || {}),
      id: partnerId || partnerObj?.id || '',
      name: partnerName,
      spriteKey: scene.spriteKey || scene.partner?.spriteKey || partnerObj?.spriteKey || undefined,
    };
    const partnerSpriteUrl = resolveSpriteArt(partnerSpriteInput, props.resolveAssetUrl);
    const partnerMemory = (partnerId && ev.npcMemories[partnerId]) || null;
    const advisorHints = Array.isArray(scene.aiAdvisorHints)
      ? scene.aiAdvisorHints
      : Array.isArray(data?.aiAdvisorHints)
        ? data.aiAdvisorHints
        : [];

    const history = Array.isArray(scene.history) ? scene.history : Array.isArray(scene.turns) ? scene.turns : [];
    const roundNum = Math.max(
      1,
      Number(scene.turnCount ?? scene.round ?? scene.turn ?? (history.length || 1)) || 1
    );
    const maxTurns = Number(scene.maxTurns) > 0 ? Number(scene.maxTurns) : null;
    const trustVal = Math.max(0, Math.min(100, Number(scene.trust ?? scene.favor ?? 50)));
    const fearVal = Math.max(0, Math.min(100, Number(scene.fear ?? scene.wariness ?? 30)));
    const tensionVal = Math.max(0, Math.min(100, Number(scene.tension ?? scene.intensity ?? 40)));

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
      `「陛下驾临，实乃意外之喜。不知圣意此来，有何垂询？」`;

    const effectTags = emperorLifeExtractEffects(
      scene.worldEffectsSummary || scene.effectsSummary || latestTurn?.effects || latestTurn?.worldEffectsSummary
    );

    const innerThought = scene.innerThought || latestTurn?.innerThought || '';
    const insightRevealed = Boolean(
      scene.insightUnlocked ||
        scene.insightRevealed ||
        (innerThought && scene.insightUnlocked !== false && scene.insightLocked !== true && scene.canRevealInsight !== true)
    );

    const rawChoices = Array.isArray(scene.choices) ? scene.choices : [];
    const choices = rawChoices.slice(0, 4).map((ch, idx) => {
      if (typeof ch === 'string') {
        return { id: `choice_${idx}`, label: ch, stamp: idx === 0 ? '温言' : idx === 1 ? '天威' : '权术', previewHint: '' };
      }
      return {
        id: ch.id || `choice_${idx}`,
        label: ch.label || ch.text || '继续追问',
        stamp: ch.stanceTag || ch.stamp || ch.posture || ch.tag || (idx === 0 ? '温言' : idx === 1 ? '天威' : idx === 2 ? '权术' : '奇招'),
        tone: ch.tone || undefined,
        previewHint: ch.previewHint || '',
      };
    });

    const isConcluded = Boolean(scene.concluded || scene.status === 'concluded');
    const conclusionSummary =
      scene.conclusionSummary ||
      scene.summary ||
      `是日圣驾游历${scene.venueTitle || venueMeta?.title || '宫苑'}，与${partnerName}深谈数合，起居注已录其始末。`;
    const followUpMemorialTitle =
      scene.followUpMemorialTitle || scene.followUpMemorial?.title || null;

    const aiSourceBadge =
      scene.source === 'llm' || scene.source === 'agent' || scene.directorSource === 'llm'
        ? '在线模型 · 角色子代理'
        : '本地演义';

    const sceneVersions = Array.isArray(scene.versions) && scene.versions.length > 0 ? scene.versions : [];
    const activeVerIdx = Math.max(0, Math.min(Math.max(0, sceneVersions.length - 1), Number(scene.activeVersionIndex) || 0));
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

    const aiBadges = Array.isArray(scene.aiBadges) ? scene.aiBadges.filter(Boolean).slice(0, 3) : [];
    const plantedTitle =
      typeof scene.plantedForeshadow === 'string'
        ? scene.plantedForeshadow
        : scene.plantedForeshadow?.title || scene.plantedForeshadowTitle || '';

    const causalEchoText =
      scene.recalledMemoryQuote
        ? `前话回响：「${scene.recalledMemoryQuote}」`
        : plantedTitle
          ? `已埋暗线伏笔：${plantedTitle}`
          : scene.memoryUpdatedNote ||
            scene.memoryEcho ||
            scene.foreshadowNote ||
            (partnerMemory?.rememberedQuotes?.length
              ? `对方仍铭记前话：「${partnerMemory.rememberedQuotes[partnerMemory.rememberedQuotes.length - 1]}」`
              : '');

    const displayImpression = scene.memoryImpression || partnerMemory?.impression || '';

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
      isSnowScene && typeof SnowFx === 'function' ? h(SnowFx, { count: 26 }) : null,
      isIncenseScene && typeof SmokeFx === 'function'
        ? h(SmokeFx, { left: '34%', bottom: '42%', width: 110, height: 170 })
        : null,

      // Clean 2-Column Composition: Unobstructed Stage Sprite (Left) + Mounted Song-Ming Story Scroll (Right)
      h(
        'div',
        { className: 'tm12-minimal-shell' },

        // Left Stage: Full-Height Character Sprite with zero covering rectangles!
        h(
          'div',
          { className: 'tm12-stage-left' },
          h(
            'div',
            { className: 'tm12-stage-plaque' },
            `${scene.venueTitle || venueMeta?.title || '紫禁夜话'}`
          ),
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
            h(
              'div',
              { className: 'tm12-footplate-meta' },
              `${partnerTitle} · 圣眷 ${trustVal} · 戒心 ${fearVal}`
            )
          )
        ),

        // Right Column: Museum-Mounted Song-Ming Xuan-Paper Story Scroll (Pure Freeform AI Chat!)
        h(
          'section',
          { className: 'tm12-scroll-book', 'aria-label': '御前对戏书卷' },
          h(
            'div',
            { className: 'tm12-scroll-paper' },

            // Single Minimal Scroll Header
            h(
              'header',
              { className: 'tm12-scroll-head' },
              h(
                'div',
                { className: 'tm12-scroll-title' },
                h('strong', null, `${partnerName} · ${partnerTitle}`),
                h('span', { className: 'tm12-scroll-source' }, aiSourceBadge)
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
                        title: '调整文风、篇幅、双模型与写作预设',
                        onClick: () => props.onOpenAiDispatch(),
                      },
                      `灵枢 · ${aiBadgeShort}`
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

            // Optional 1-Line Inline Heart-Reading Slip (only when toggled)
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

            // Continuous Uninterrupted Novel / Tavern Conversation Stream
            h(
              'div',
              { className: 'tm12-story-stream' },
              renderHistory.map((turn, idx) => {
                const isLatest = idx === renderHistory.length - 1;
                const pText = turn.playerAction?.text || turn.playerSpeech || '';
                const sDir = isLatest ? stageDirection : turn.stageDirection || '';
                const prose = isLatest ? dialogueText : turn.npcSpeech || turn.text || '';
                return h(
                  'article',
                  { key: `${turn.turn || idx}-${idx}`, className: 'tm12-story-turn' },
                  pText
                    ? h('div', { className: 'tm12-emperor-quote' }, `朕：「${pText}」`)
                    : null,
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

                  // Quiet 1-Line Tavern Micro-Tools right under the latest reply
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
                                { className: 'tm12-swipe-group', style: { display: 'inline-flex', alignItems: 'center', gap: '4px', fontSize: '12px', color: '#7A5F3E' } },
                                h(
                                  'button',
                                  {
                                    type: 'button',
                                    className: 'tm12-micro-btn',
                                    disabled: busy || activeVerIdx <= 0,
                                    onClick: () => handleTavernAction('switch_version', { versionIndex: activeVerIdx - 1 }),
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
                                    onClick: () => handleTavernAction('switch_version', { versionIndex: activeVerIdx + 1 }),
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
                        ),
                        effectTags.length > 0
                          ? h('span', { style: { fontSize: '11.5px', color: '#8A6B46' } }, effectTags[0])
                          : null
                      )
                    : null
                );
              }),
              h('div', { ref: streamEndRef })
            ),

            // Clean Single-Row Freeform Input Bar (ZERO canned choices / ZERO tone clutter!)
            isConcluded
              ? h(
                  'div',
                  { className: 'tm12-compose-bar', style: { justifyContent: 'space-between' } },
                  h('span', { style: { fontSize: '13px', color: '#5A4228' } }, conclusionSummary),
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
