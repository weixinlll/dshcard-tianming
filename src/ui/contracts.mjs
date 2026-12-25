/**
 * Layer 4a Presentation Layer Contracts & V4 Song-Ming Luxury Chronicle Tokens
 * Strictly decoupled from Layer 2 Domains and raw TruthState.
 * Consumes ONLY `PerceivedView` DTO and emits `PlayerIntent`.
 */

export const V4_LUXURY_TOKENS = Object.freeze({
  palette: Object.freeze({
    pineSootObsidian: '#12110F',
    teaDyedXuanSilk: '#DFD3BC',
    azuriteCeladon: '#3A5659',
    antiqueGoldLeaf: '#B8954F',
    imperialCinnabar: '#9E221B',
  }),
  typography: Object.freeze({
    chronicleBody: '"Huiwen-mincho", "Zhuque Fangsong", "Songti SC", "STSong", serif',
    rescriptBrush: '"LXGW WenKai", "Kaiti SC", "STKaiti", serif',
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

export function createPlayerIntent(kind, payload = {}) {
  if (typeof kind !== 'string' || !kind) {
    throw new TypeError('PlayerIntent requires a non-empty kind string');
  }
  return Object.freeze({ kind, payload: Object.freeze({ ...payload }) });
}
