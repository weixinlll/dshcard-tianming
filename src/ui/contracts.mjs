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
});

export const V4_NAV_ITEMS = Object.freeze([
  { id: V4_SCREENS.INK_MAP, short: '舆图', title: '山河舆图', badgeKey: null },
  { id: V4_SCREENS.MEMORIAL_DESK, short: '批红', title: '御案批红', badgeKey: 'memorials' },
  { id: V4_SCREENS.COURT_SCROLL, short: '六部', title: '内阁六部', badgeKey: null },
  { id: V4_SCREENS.COURT_DEBATE, short: '廷议', title: '金銮颁诏', badgeKey: 'edicts' },
  { id: V4_SCREENS.PLUM_REFORM, short: '度支', title: '变法双账', badgeKey: null },
  { id: V4_SCREENS.JINYIWEI_WEB, short: '厂卫', title: '北镇抚司', badgeKey: null },
  { id: V4_SCREENS.STAGE_AUDIENCE, short: '召对', title: '暖阁召对', badgeKey: null },
  { id: V4_SCREENS.HAREM_JADE, short: '六宫', title: '后宫玉牒', badgeKey: null },
  { id: V4_SCREENS.FRONTIER_WAR, short: '九边', title: '九边烽火', badgeKey: null },
  { id: V4_SCREENS.VERITABLE_RECORD, short: '实录', title: '实录天命', badgeKey: null },
]);

export function createPlayerIntent(kind, payload = {}) {
  if (typeof kind !== 'string' || !kind) {
    throw new TypeError('PlayerIntent requires a non-empty kind string');
  }
  return Object.freeze({ kind, payload: Object.freeze({ ...payload }) });
}

export function formatSilverWan(silver) {
  if (typeof silver !== 'number' || !Number.isFinite(silver)) return '—';
  return `${(silver / 10000).toFixed(1)}万两`;
}

export function formatGrainWan(grain) {
  if (typeof grain !== 'number' || !Number.isFinite(grain)) return '—';
  return `${(grain / 10000).toFixed(1)}万石`;
}

export function formatRumorSilver(valOrRange) {
  if (typeof valOrRange === 'number') return `${formatSilverWan(valOrRange)}（实核）`;
  if (valOrRange && typeof valOrRange.low === 'number') {
    return `约 ${(valOrRange.low / 10000).toFixed(1)}~${(valOrRange.high / 10000).toFixed(1)}万两`;
  }
  return '风闻莫测';
}
