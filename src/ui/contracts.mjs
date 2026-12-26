/**
 * Layer 4a Presentation Layer Contracts & V4 Song-Ming Luxury Chronicle Tokens
 * Strictly decoupled from Layer 2 Domains and raw TruthState.
 * Consumes ONLY `PerceivedView` DTO and emits `PlayerIntent`.
 */

export const V4_LUXURY_TOKENS = Object.freeze({
  palette: Object.freeze({
    pineSootObsidian: '#12110F',
    lacquerCharcoal: '#1C1916',
    teaDyedXuanSilk: '#DFD3BC',
    agedXuanLight: '#EAE0CC',
    xuanShadow: '#CBBBA0',
    azuriteCeladon: '#3A5659',
    deepCeladon: '#243A3D',
    antiqueGoldLeaf: '#B8954F',
    imperialCinnabar: '#9E221B',
    vermilionBright: '#B82921',
    inkDense: '#1A1815',
    inkSecondary: '#4A433B',
    inkMuted: '#73695C',
  }),
  typography: Object.freeze({
    chronicleBody: '"Huiwen-mincho", "Zhuque Fangsong", "Noto Serif SC", "Songti SC", "STSong", "SimSun", serif',
    rescriptBrush: '"LXGW WenKai", "STKaiti", "Kaiti SC", "KaiTi", serif',
  }),
});

export const V4_SCREENS = Object.freeze({
  LOBBY: '00_dynasty_lobby',
  INK_MAP: '01_ink_mountain_river_map',
  MEMORIAL_DESK: '02_imperial_memorial_rescript',
  COURT_SCROLL: '03_six_ministries_scroll',
  COURT_DEBATE: '04_golden_hall_debate_edict',
  PLUM_REFORM: '05_plum_tree_fiscal_abacus',
  JINYIWEI_WEB: '06_jinyiwei_beijing_web',
  STAGE_AUDIENCE: '07_wenhua_pavilion_stage',
  HAREM_JADE: '08_kunning_harem_jade_scroll',
  FRONTIER_WAR: '09_nine_garrisons_war_scroll',
  VERITABLE_RECORD: '10_veritable_record_armillary',
  AFTER_COURT: 'after_court',
  AI_THEATER: 'ai_theater',
});

export const V4_ART_ASSETS = Object.freeze({
  backgrounds: Object.freeze({
    map: 'bg_01_ink_map.jpg',
    desk: 'bg_02_imperial_desk.jpg',
    court: 'bg_03_court_palace.jpg',
    debate: 'bg_04_golden_hall.jpg',
    plum: 'bg_05_plum_scroll.jpg',
    shadow: 'bg_06_beijing_rubbing.jpg',
    pavilion: 'bg_07_warm_pavilion.jpg',
    harem: 'bg_08_kunning_snow.jpg',
    war: 'bg_09_frontier_war_scroll.jpg',
    chronicle: 'bg_10_chronicle_desk.jpg',
    afterCourt: 'bg_11_after_court_palace.jpg',
    nightMarket: 'bg_12_night_market_beijing.jpg',
    palaceBanquet: 'bg_13_palace_banquet_night.jpg',
    morningChamber: 'bg_14_imperial_morning_chamber.jpg',
    leopardHouse: 'bg_15_leopard_house_archery.jpg',
    plumCanvas: 'bg_16_plum_scroll_canvas.jpg',
    inkPlumMaster: 'bg_17_ink_plum_master.jpg',
    kunyuWorldMap: 'bg_18_kunyu_world_map.jpg',
    observatoryNight: 'bg_19_observatory_night.jpg',
    wenhuaStudy: 'bg_20_wenhua_study.jpg',
    middayBanquet: 'bg_21_midday_banquet.jpg',
    forbiddenCityHall: 'bg_22_forbidden_city_hall.jpg',
    taiyeGardenGuqin: 'bg_23_taiye_garden_guqin.jpg',
    chronicleXuanFolio: 'bg_24_chronicle_xuan_folio.jpg',
  }),
  portraits: Object.freeze({
    elderCabinet: 'portrait_elder_cabinet.jpg',
    revenueScholar: 'portrait_revenue_scholar.jpg',
    warGeneral: 'portrait_war_general.jpg',
    eunuchSeal: 'portrait_eunuch_seal.jpg',
    censorQingliu: 'portrait_censor_qingliu.jpg',
    merchantSalt: 'portrait_merchant_salt.jpg',
    empressZhou: 'portrait_empress_zhou.jpg',
    consortNoble: 'portrait_consort_noble.jpg',
    emperorYoung: 'portrait_emperor_young.jpg',
  }),
  sprites: Object.freeze({
    emperorYoung: 'sprite_emperor_young.webp',
    empressZhou: 'sprite_empress_zhou.webp',
    consortNoble: 'sprite_consort_noble.webp',
    consortDancer: 'sprite_consort_dancer.webp',
    consortScholar: 'sprite_consort_scholar.webp',
    elderCabinet: 'sprite_elder_cabinet.webp',
    revenueScholar: 'sprite_revenue_scholar.webp',
    warGeneral: 'sprite_war_general.webp',
    eunuchSeal: 'sprite_eunuch_seal.webp',
    censorQingliu: 'sprite_censor_qingliu.webp',
  }),
});

export const V4_NARRATIVE_STYLES = Object.freeze([
  Object.freeze({ id: 'chronicle', label: '史传古雅', shortLabel: '史传', hint: '仿明史起居注，典雅克制，春秋微言。' }),
  Object.freeze({ id: 'palace_romance', label: '旖旎深宫', shortLabel: '旖旎', hint: '红烛罗帐，暗香眼波，偏重情愫与醋意拉扯。' }),
  Object.freeze({ id: 'palace_unbounded', label: '深宫欢好·畅写', shortLabel: '欢好', hint: '无 JSON 束缚纯长文直写，由您自选的酒馆主力模型与破限预设全权演绎亲密红帐戏。' }),
  Object.freeze({ id: 'political_noir', label: '权谋冷峻', shortLabel: '权谋', hint: '机锋暗涌，刀光唇枪，偏重派系与把柄博弈。' }),
  Object.freeze({ id: 'tavern_longform', label: '酒馆长文沉浸', shortLabel: '长文', hint: '多自然段详写氛围神态与心理转折，发挥酒馆大模型长文特色。' }),
]);

export const V4_PROSE_LENGTHS = Object.freeze([
  Object.freeze({ id: 'exchange', label: '对答 · 约百字', shortLabel: '对答', hint: '一问一答，留出追问的机会。' }),
  Object.freeze({ id: 'concise', label: '精炼 · 300字', shortLabel: '精炼', hint: '节奏轻快，适合快速推演日常戏幕。' }),
  Object.freeze({ id: 'standard', label: '沉浸 · 800字', shortLabel: '沉浸', hint: '均衡细腻，兼顾剧情推进与文学描写。' }),
  Object.freeze({ id: 'longform', label: '畅写 · 1500字+', shortLabel: '畅写', hint: '酒馆长文沉浸模式，多段纵深刻画细节与对白。' }),
]);

export const V4_DAY_PHASES = Object.freeze({
  dawn_wake: Object.freeze({
    id: 'dawn_wake',
    shortLabel: '清晨 · 起居',
    fullLabel: '清晨 · 乾清起居',
    sealTop: '清晨',
    sealBottom: '起居',
    backdrop: 'bg_14_imperial_morning_chamber.jpg',
  }),
  morning_court: Object.freeze({
    id: 'morning_court',
    shortLabel: '上午 · 临朝',
    fullLabel: '上午 · 宣政临朝',
    sealTop: '上午',
    sealBottom: '临朝',
    backdrop: 'bg_01_ink_map.jpg',
  }),
  midday_rest: Object.freeze({
    id: 'midday_rest',
    shortLabel: '午后 · 闲暇',
    fullLabel: '午后 · 经筵闲暇',
    sealTop: '午后',
    sealBottom: '闲暇',
    backdrop: 'bg_11_after_court_palace.jpg',
  }),
  after_court: Object.freeze({
    id: 'after_court',
    shortLabel: '傍晚 · 燕居',
    fullLabel: '傍晚 · 退朝燕居',
    sealTop: '傍晚',
    sealBottom: '燕居',
    backdrop: 'bg_11_after_court_palace.jpg',
  }),
  palace_night: Object.freeze({
    id: 'palace_night',
    shortLabel: '深夜 · 夜色',
    fullLabel: '深夜 · 宫闱夜色',
    sealTop: '深夜',
    sealBottom: '夜色',
    backdrop: 'bg_13_palace_banquet_night.jpg',
  }),
});

export const V4_DAY_PHASE_ORDER = Object.freeze([
  'dawn_wake',
  'morning_court',
  'midday_rest',
  'after_court',
  'palace_night',
]);

export const V4_SCREEN_AUDIO_MOOD = Object.freeze({
  [V4_SCREENS.LOBBY]: 'map',
  [V4_SCREENS.INK_MAP]: 'map',
  [V4_SCREENS.MEMORIAL_DESK]: 'desk',
  [V4_SCREENS.COURT_SCROLL]: 'cabinet',
  [V4_SCREENS.COURT_DEBATE]: 'court',
  [V4_SCREENS.PLUM_REFORM]: 'fiscal',
  [V4_SCREENS.JINYIWEI_WEB]: 'shadow',
  [V4_SCREENS.STAGE_AUDIENCE]: 'audience',
  [V4_SCREENS.HAREM_JADE]: 'palace',
  [V4_SCREENS.FRONTIER_WAR]: 'war',
  [V4_SCREENS.VERITABLE_RECORD]: 'chronicle',
  [V4_SCREENS.AFTER_COURT]: 'garden',
  [V4_SCREENS.AI_THEATER]: 'night_street',
});

export const V4_NAV_ITEMS = Object.freeze([
  { id: V4_SCREENS.INK_MAP, short: '舆图', title: '山河舆图', badgeKey: null },
  { id: V4_SCREENS.MEMORIAL_DESK, short: '批红', title: '御案批红', badgeKey: 'memorials' },
  { id: V4_SCREENS.COURT_SCROLL, short: '布政', title: '内阁六部', badgeKey: null },
  { id: V4_SCREENS.COURT_DEBATE, short: '廷议', title: '金銮颁诏', badgeKey: 'edicts' },
  { id: V4_SCREENS.PLUM_REFORM, short: '钱粮', title: '变法双账', badgeKey: null },
  { id: V4_SCREENS.JINYIWEI_WEB, short: '厂卫', title: '北镇抚司', badgeKey: null },
  { id: V4_SCREENS.STAGE_AUDIENCE, short: '召对', title: '暖阁召对', badgeKey: null },
  { id: V4_SCREENS.HAREM_JADE, short: '后宫', title: '后宫玉牒', badgeKey: null },
  { id: V4_SCREENS.FRONTIER_WAR, short: '战事', title: '战事烽火', badgeKey: null },
  { id: V4_SCREENS.VERITABLE_RECORD, short: '实录', title: '本纪史册', badgeKey: null },
  { id: V4_SCREENS.AFTER_COURT, short: '燕居', title: '皇帝一日', badgeKey: null },
  { id: V4_SCREENS.AI_THEATER, short: '剧场', title: '紫禁对戏', badgeKey: null },
]);

export const V4_LUNAR_MONTHS = Object.freeze([
  '孟春',
  '仲春',
  '季春',
  '孟夏',
  '仲夏',
  '季夏',
  '孟秋',
  '仲秋',
  '季秋',
  '孟冬',
  '仲冬',
  '嘉平',
]);

export function createPlayerIntent(kind, payload = {}) {
  if (typeof kind !== 'string' || !kind) {
    throw new TypeError('PlayerIntent requires a non-empty kind string');
  }
  return Object.freeze({ kind, payload: Object.freeze({ ...payload }) });
}

export function formatDayPhase(phaseId) {
  const key = String(phaseId || 'morning_court');
  return V4_DAY_PHASES[key] || V4_DAY_PHASES.morning_court;
}

export function formatSilverWan(silver) {
  if (typeof silver !== 'number' || !Number.isFinite(silver)) return '—';
  const wan = silver / 10000;
  return Number.isInteger(wan) || Math.abs(wan) >= 100 ? `${Math.round(wan)}万两` : `${wan.toFixed(1)}万两`;
}

export function formatGrainWan(grain) {
  if (typeof grain !== 'number' || !Number.isFinite(grain)) return '—';
  const wan = grain / 10000;
  return Number.isInteger(wan) || Math.abs(wan) >= 100 ? `${Math.round(wan)}万石` : `${wan.toFixed(1)}万石`;
}

export function formatRumorSilver(valOrRange) {
  if (typeof valOrRange === 'number') return `${formatSilverWan(valOrRange)}（实核）`;
  if (valOrRange && typeof valOrRange.low === 'number') {
    return `约 ${Math.round(valOrRange.low / 10000)}~${Math.round(valOrRange.high / 10000)}万两`;
  }
  return '风闻莫测';
}

export function formatLunarMonth(month) {
  const idx = Number(month) - 1;
  return V4_LUNAR_MONTHS[idx] || `${month || 1}月`;
}

export function formatEraYearLabel(eraYear) {
  const n = Number(eraYear) || 1;
  if (n === 1) return '元年';
  const digits = ['零', '一', '二', '三', '四', '五', '六', '七', '八', '九'];
  if (n < 10) return `${digits[n]}年`;
  if (n === 10) return '十年';
  if (n < 20) return `十${digits[n - 10]}年`;
  if (n < 100) {
    const tens = Math.floor(n / 10);
    const ones = n % 10;
    return `${digits[tens]}十${ones ? digits[ones] : ''}年`;
  }
  return `${n}年`;
}

export function computePopularMorale(psiEstimate) {
  if (typeof psiEstimate === 'number' && Number.isFinite(psiEstimate)) {
    return Math.max(0, Math.min(100, Math.round(100 - psiEstimate)));
  }
  if (psiEstimate && typeof psiEstimate.low === 'number' && typeof psiEstimate.high === 'number') {
    const mid = (psiEstimate.low + psiEstimate.high) / 2;
    return Math.max(0, Math.min(100, Math.round(100 - mid)));
  }
  return 50;
}

export function computeArmyMorale(militaryView) {
  const list = Object.values(militaryView?.garrisons || {});
  if (list.length === 0) return 60;
  const sum = list.reduce((acc, g) => acc + (Number(g?.morale) || 0), 0);
  return Math.max(0, Math.min(100, Math.round(sum / list.length)));
}

export function emperorSprite(data) {
  const portrait = data?.chapter?.portrait || (data?.meta?.scenarioId === 'ming_1627_chongzhen' ? 'chongzhen' : 'emperor_young');
  return 'sprite_' + portrait + '.webp';
}

export function resolvePortraitFile(personOrRole) {
  if (personOrRole?.spriteKey) return resolveSpriteFile(personOrRole);
  const P = V4_ART_ASSETS.portraits;
  if (!personOrRole) return P.elderCabinet;
  if (typeof personOrRole === 'string') {
    if (personOrRole.endsWith('.jpg') || personOrRole.endsWith('.png') || personOrRole.endsWith('.webp')) {
      return personOrRole;
    }
    if (personOrRole === 'emperor' || personOrRole === 'emperorYoung') return P.emperorYoung;
  }
  const obj = typeof personOrRole === 'object' ? personOrRole : { id: String(personOrRole) };
  const id = String(obj.id || '');
  const role = String(obj.role || obj.kind || '');
  const officeId = String(obj.officeId || '');
  const factionId = String(obj.factionId || '');
  const rankId = String(obj.rankId || '');

  // Young Emperor
  if (role === 'emperor' || id === 'emperor' || id === 'emperor_self') return P.emperorYoung;

  // Consorts / Harem
  if (rankId === 'empress' || id.includes('empress')) return P.empressZhou;
  if (rankId || id.startsWith('c_') || role === 'consort') return P.consortNoble;

  // Historical / Office-specific ministers
  if (officeId === 'grand_secretary' || id === 'm_han_kuang') return P.elderCabinet;
  if (officeId === 'ceremonial_eunuch' || factionId === 'eunuch' || id === 'm_wang_chengen' || role === 'eunuch') {
    return P.eunuchSeal;
  }
  if (
    officeId === 'ministry_war' ||
    officeId === 'jinyiwei_commander' ||
    factionId === 'military_nobles' ||
    id === 'm_yuan_chonghuan' ||
    id === 'm_luo_yangxing'
  ) {
    return P.warGeneral;
  }
  if (officeId === 'ministry_revenue' || officeId === 'ministry_rites' || id === 'm_bi_ziyan' || id === 'm_xu_guangqi') {
    return P.revenueScholar;
  }
  if (factionId === 'consort_kin' || id === 'm_zhou_kui' || id === 'm_wang_yongguang' || role === 'merchant') {
    return P.merchantSalt;
  }
  if (officeId === 'ministry_works' || officeId === 'ministry_justice' || factionId === 'qingliu' || id === 'm_liu_zongzhou') {
    return P.censorQingliu;
  }
  return P.elderCabinet;
}

export function resolveSpriteFile(personOrRole) {
  const S = V4_ART_ASSETS.sprites;
  if (!personOrRole) return S.elderCabinet;
  if (typeof personOrRole === 'string') {
    if (personOrRole.endsWith('.webp') || personOrRole.endsWith('.png')) return personOrRole;
    if (personOrRole === 'emperor' || personOrRole === 'emperorYoung') return S.emperorYoung;
  }
  const obj = typeof personOrRole === 'object' ? personOrRole : { id: String(personOrRole) };
  if (obj.spriteKey && typeof obj.spriteKey === 'string') {
    const key = obj.spriteKey;
    if (key === 'sprite_consort_tian.webp') return S.consortNoble;
    if (key === 'sprite_consort_yuan.webp') return S.consortScholar;
    return key;
  }

  const id = String(obj.id || '');
  const role = String(obj.role || obj.kind || '');
  const archetype = String(obj.personaArchetype || '');
  const officeId = String(obj.officeId || '');
  const factionId = String(obj.factionId || '');
  const rankId = String(obj.rankId || '');
  const name = String(obj.name || '');

  // Young Emperor
  if (role === 'emperor' || id === 'emperor' || id === 'emperor_self') return S.emperorYoung;

  // Consorts / Harem (STRICTLY guarded by isHarem so ministers like 王承恩 / 袁崇焕 NEVER match!)
  const isHarem =
    Boolean(rankId) ||
    id.startsWith('c_') ||
    role === 'consort' ||
    role === 'empress' ||
    role === 'harem' ||
    archetype === 'dignified_empress' ||
    archetype === 'talented_rival' ||
    archetype === 'gentle_scholar' ||
    archetype === 'exotic_dancer';
  if (isHarem) {
    if (rankId === 'empress' || id.includes('empress') || name.includes('周皇后')) return S.empressZhou;
    if (archetype === 'exotic_dancer' || id.includes('chen') || name.includes('陈良妃')) return S.consortDancer;
    if (archetype === 'gentle_scholar' || id.includes('yuan') || name.includes('淑妃')) return S.consortScholar;
    return S.consortNoble;
  }

  // Ministers & Eunuchs (`grand_secretary` checked BEFORE `qingliu` faction!)
  if (officeId === 'grand_secretary' || id === 'm_han_kuang' || role === 'elder') return S.elderCabinet;
  if (officeId === 'ceremonial_eunuch' || factionId === 'eunuch' || id === 'm_wang_chengen' || role === 'eunuch') {
    return S.eunuchSeal;
  }
  if (
    officeId === 'ministry_war' ||
    officeId === 'jinyiwei_commander' ||
    factionId === 'military_nobles' ||
    id === 'm_yuan_chonghuan' ||
    id === 'm_luo_yangxing' ||
    role === 'general'
  ) {
    return S.warGeneral;
  }
  if (officeId === 'ministry_revenue' || officeId === 'ministry_rites' || id === 'm_bi_ziyan' || id === 'm_xu_guangqi') {
    return S.revenueScholar;
  }
  if (officeId === 'ministry_works' || officeId === 'ministry_justice' || factionId === 'qingliu' || id === 'm_liu_zongzhou') {
    return S.censorQingliu;
  }
  if (factionId === 'consort_kin' || id === 'm_zhou_kui' || id === 'm_wang_yongguang' || role === 'merchant') {
    return S.censorQingliu;
  }
  return S.elderCabinet;
}

// Older saves recorded only the speaker. Pair their replies with the preceding imperial question.
export function audienceForSubject(lines, subject) {
  if (!subject) return [];
  const result = [];
  for (const [index, line] of lines.entries()) {
    if (line.subjectId) {
      if (line.subjectId === subject.id) result.push(line);
    } else if (line.speaker === subject.name) {
      const previous = lines[index - 1];
      if (previous?.speaker?.startsWith('圣谕（') && !previous.subjectId) result.push(previous);
      result.push(line);
    }
  }
  return result;
}
