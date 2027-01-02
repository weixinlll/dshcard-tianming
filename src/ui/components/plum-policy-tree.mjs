/**
 * Museum-Grade Living Song-Ming Ink Plum Blossom Policy Tech Tree Component
 *
 * Strictly zero coupling to domains/kernel/ai/host.
 * DSH Tavern single-closure safe: NO useMemo / React.memo, globally unique PPT_* identifiers.
 */

const PPT_CANVAS_W = 1000;
const PPT_CANVAS_H = 620;

// Sculpted Wang Mian ink-wash plum canopy coordinates: 4 soaring organic boughs radiating from
// a single gnarled lower-left trunk (no rigid vertical flowchart columns!).
const PPT_ORGANIC_POSITIONS = Object.freeze({
  // Ancient Trunk Heart Forks
  kaocheng_law: { x: 156, y: 148 },
  single_whip: { x: 162, y: 312 },
  // Bough 1: 百官吏治 (high arching crown bough)
  six_office_deadline: { x: 292, y: 92 },
  integrity_stipend: { x: 318, y: 174 },
  capital_evaluation: { x: 488, y: 68 },
  secret_memorial_sys: { x: 514, y: 142 },
  post_station_cut: { x: 690, y: 170 },
  audit_censorate: { x: 878, y: 98 },
  // Bough 2: 户部赋役 (central sweeping heart bough)
  land_survey: { x: 320, y: 258 },
  silver_conversion: { x: 324, y: 342 },
  fish_scale_register: { x: 506, y: 224 },
  meltage_fee_reform: { x: 522, y: 304 },
  audit_noble_estates: { x: 700, y: 230 },
  tanding_rudi: { x: 888, y: 256 },
  // Bough 3: 商贸海疆 (undulating mid-lower bough)
  maritime_opening: { x: 288, y: 426 },
  strict_sea_ban: { x: 228, y: 516 },
  yuegang_customs: { x: 486, y: 382 },
  salt_ticket_reform: { x: 496, y: 454 },
  nanyang_silver_fleet: { x: 690, y: 312 },
  chartered_sea_guild: { x: 706, y: 386 },
  merchant_salt_monopoly: { x: 702, y: 454 },
  copper_coin_foundry: { x: 884, y: 376 },
  // Bough 4: 军工格物 (dramatic sweeping lower-right bough)
  western_astronomy: { x: 374, y: 558 },
  hongyi_cannon: { x: 474, y: 524 },
  hydraulic_farming: { x: 568, y: 574 },
  tiangong_ordnance: { x: 682, y: 528 },
  kunyu_cartography: { x: 764, y: 576 },
  rapid_breech_cannon: { x: 882, y: 472 },
  wagon_fire_array: { x: 884, y: 550 },
});

// Pure-SVG ancient Wang Mian gnarled trunk segments & poetic extending shoots
const PPT_TRUNK_LIMBS = Object.freeze([
  // Main ancient gnarled plum trunk rising from bottom-left into 一条鞭法 heart fork
  {
    id: 'trunk_base',
    pts: [[16, 626], [42, 558], [76, 488], [108, 424], [136, 362], [162, 312]],
    r0: 25,
    r1: 11.5,
    seed: 11,
  },
  // Upper sinuous trunk fork soaring from main bend into 考成法
  {
    id: 'trunk_upper',
    pts: [[134, 366], [116, 294], [112, 224], [130, 178], [156, 148]],
    r0: 13.5,
    r1: 7.4,
    seed: 23,
  },
  // Sweeping ancient back-shoot to upper-left corner for Song painting balance
  {
    id: 'shoot_nw',
    pts: [[116, 232], [86, 188], [62, 132], [44, 78]],
    r0: 5.2,
    r1: 1.0,
    seed: 31,
  },
  // Graceful fine top shoots beyond 考成法 / 京察大计 / 都察总核
  {
    id: 'shoot_top_1',
    pts: [[292, 92], [336, 54], [386, 34]],
    r0: 3.1,
    r1: 0.7,
    seed: 37,
  },
  {
    id: 'shoot_top_2',
    pts: [[488, 68], [556, 36], [634, 24]],
    r0: 2.8,
    r1: 0.65,
    seed: 41,
  },
  {
    id: 'shoot_tip_ne',
    pts: [[878, 98], [928, 74], [972, 48]],
    r0: 2.9,
    r1: 0.65,
    seed: 47,
  },
  {
    id: 'shoot_tip_e1',
    pts: [[888, 256], [942, 238], [982, 212]],
    r0: 2.7,
    r1: 0.6,
    seed: 53,
  },
  {
    id: 'shoot_tip_e2',
    pts: [[884, 376], [938, 362], [978, 336]],
    r0: 2.5,
    r1: 0.6,
    seed: 59,
  },
  {
    id: 'shoot_tip_se',
    pts: [[884, 550], [936, 542], [980, 518]],
    r0: 2.4,
    r1: 0.6,
    seed: 61,
  },
  // Lower gnarled root spur feeding 严禁保漕 / 西洋格物 organically
  {
    id: 'trunk_root_spur',
    pts: [[72, 496], [124, 526], [176, 536], [228, 516]],
    r0: 8.6,
    r1: 3.4,
    seed: 67,
  },
  {
    id: 'shoot_sw_moss',
    pts: [[48, 550], [22, 512], [12, 464]],
    r0: 4.4,
    r1: 0.85,
    seed: 71,
  },
]);

// Subtle decorative unpainted tiny winter ink-buds perched along outer bare shoots
const PPT_DECOR_BUDS = Object.freeze([
  { x: 52, y: 102, r: 2.6, blush: true },
  { x: 358, y: 44, r: 2.4, blush: false },
  { x: 598, y: 29, r: 2.5, blush: true },
  { x: 948, y: 62, r: 2.8, blush: true },
  { x: 960, y: 224, r: 2.5, blush: false },
  { x: 956, y: 348, r: 2.6, blush: true },
  { x: 954, y: 530, r: 2.4, blush: false },
  { x: 18, y: 486, r: 2.3, blush: false },
]);

// Wang Mian ink moss dots (点苔) scattered organically along the gnarled trunk
const PPT_MOSS_DOTS = Object.freeze([
  { x: 34, y: 582, rx: 4.8, ry: 2.6, rot: -28 },
  { x: 56, y: 534, rx: 3.9, ry: 2.2, rot: -16 },
  { x: 84, y: 472, rx: 4.5, ry: 2.4, rot: -22 },
  { x: 108, y: 422, rx: 3.6, ry: 2.0, rot: -12 },
  { x: 124, y: 374, rx: 4.2, ry: 2.2, rot: -34 },
  { x: 118, y: 266, rx: 3.5, ry: 2.0, rot: 14 },
  { x: 122, y: 204, rx: 3.8, ry: 2.1, rot: -18 },
  { x: 102, y: 516, rx: 3.6, ry: 1.9, rot: 12 },
]);

const PPT_LEGACY_ALIAS_MAP = Object.freeze({
  kaocheng_law: 'kaocheng',
  maritime_opening: 'maritime_trade',
  hongyi_cannon: 'red_barbarian_cannon',
});

const PPT_BRANCH_LIST = Object.freeze([
  { id: 'all', name: '全览梅谱', shortName: '全览', accent: '#9E221B', focusBox: { x: 0, y: 0, w: 1000, h: 620 } },
  { id: 'bureaucracy', name: '百官吏治', shortName: '吏治', accent: '#3B6466', focusBox: { x: 18, y: 12, w: 966, h: 200 } },
  { id: 'fiscal', name: '户部赋役', shortName: '赋役', accent: '#9E221B', focusBox: { x: 18, y: 162, w: 966, h: 208 } },
  { id: 'commerce', name: '商贸海疆', shortName: '商海', accent: '#B8842F', focusBox: { x: 180, y: 245, w: 808, h: 295 } },
  { id: 'military_tech', name: '军工格物', shortName: '格物', accent: '#6E3A5E', focusBox: { x: 278, y: 416, w: 710, h: 200 } },
]);

const PPT_BRANCH_MAP = Object.freeze(Object.fromEntries(PPT_BRANCH_LIST.map(b => [b.id, b])));

const PPT_FACTION_LABELS = Object.freeze({
  qingliu: '东林清流',
  eunuch: '司礼内廷',
  military_nobles: '边镇勋贵',
  consort_kin: '外戚宗室',
  imperial_loyalist: '天子孤臣',
  gentry: '士绅门阀',
  yeoman: '自耕农',
  merchant: '盐海商',
  military_household: '军户',
  vagrant: '流民',
  royal_clan: '宗室',
});

const PPT_TIER_LABELS = Object.freeze(['初萌', '分枝', '深耕', '重策', '终极', '御枝']);

const PPT_QUICK_SPROUT_IDEAS = Object.freeze({
  fiscal: ['常平仓贷种济农', '江南官田租佃新制', '常平仓平粜丰歉法'],
  bureaucracy: ['设立御前督办司', '诸路轮流察访制', '州县实学举荐法'],
  commerce: ['闽浙远洋护商水师', '官盐凭券支取', '茶马互市扩充北边'],
  military_tech: ['试造守城重弩', '沿边烽燧传警', '水力锻铁作坊'],
});

// Hand-painted asymmetric Wang Mian plum petal silhouettes (pointing upward from center origin)
const PPT_PETAL_PATHS = Object.freeze([
  'M 0 -2 C -4.8 -4.5, -9.2 -9.4, -7.8 -14.8 C -6.6 -19.2, -1.6 -21.2, 0.8 -20.5 C 4.2 -19.6, 8.2 -16.8, 7.6 -11.4 C 7.1 -6.8, 3.6 -3.8, 0 -2 Z',
  'M 0 -2 C -5.4 -4.2, -9.6 -9.8, -7.2 -15.4 C -5.2 -19.8, -0.4 -21.4, 2.2 -19.9 C 5.8 -17.8, 8.8 -13.6, 6.8 -8.8 C 5.4 -5.2, 2.8 -3.4, 0 -2 Z',
  'M 0 -2 C -4.2 -4.8, -8.5 -9.0, -7.6 -14.4 C -6.9 -18.5, -2.4 -20.8, 1.4 -20.4 C 5.2 -19.9, 8.6 -15.9, 7.2 -10.8 C 6.1 -6.8, 3.2 -3.6, 0 -2 Z',
  'M 0 -2 C -5.1 -4.1, -8.8 -10.1, -6.9 -15.1 C -5.3 -19.2, -1.2 -20.9, 1.9 -20.2 C 5.6 -19.4, 8.4 -14.7, 7.4 -9.9 C 6.4 -5.6, 3.1 -3.3, 0 -2 Z',
  'M 0 -2 C -4.6 -5.0, -9.4 -8.8, -8.1 -14.1 C -7.0 -18.4, -2.1 -21.0, 0.6 -20.6 C 4.6 -20.1, 8.3 -16.1, 7.5 -10.6 C 6.8 -6.1, 3.4 -3.7, 0 -2 Z',
]);

const PPT_FALLING_PETAL_PATH = 'M 0 -4.8 C 3.4 -4.2, 5.8 -1.2, 4.4 2.2 C 3.1 5.0, -0.6 5.6, -2.9 3.8 C -5.2 2.0, -5.0 -1.8, -2.4 -4.0 C -1.4 -4.8, -0.6 -4.9, 0 -4.8 Z';

function pptIsCompactTouchDevice() {
  if (typeof window === 'undefined') return false;
  try {
    if (window.innerWidth > 0 && window.innerWidth <= 960) return true;
    if (window.matchMedia?.('(hover: none) and (pointer: coarse)')?.matches) return true;
  } catch {
    // Ignore
  }
  return false;
}


const PPT_STYLE_CSS = `
.ppt-root {
  position: relative;
  width: 100%;
  height: 100%;
  min-height: 0;
  overflow: hidden;
  border-radius: 6px;
  border: 1.5px solid rgba(132, 101, 58, 0.56);
  background: radial-gradient(ellipse at 30% 45%, #F4ECDC 0%, #DFD0B5 100%);
  box-shadow: inset 0 0 42px rgba(72, 48, 22, 0.22), 0 8px 26px rgba(24, 16, 10, 0.22);
  font-family: var(--tm-ui-font, "Microsoft YaHei UI", "Noto Sans SC", sans-serif);
  color: #1D1712;
  user-select: none;
}
.ppt-bg-art {
  position: absolute;
  inset: 0;
  background:
    radial-gradient(ellipse at 20% 88%, rgba(164, 134, 92, 0.24) 0%, rgba(164, 134, 92, 0) 48%),
    radial-gradient(ellipse at 78% 18%, rgba(252, 246, 232, 0.65) 0%, rgba(235, 222, 198, 0.14) 58%, rgba(196, 172, 134, 0.22) 100%),
    linear-gradient(155deg, #F6EFE0 0%, #EDE2CC 48%, #E2D3B7 100%);
  pointer-events: none;
}
.ppt-paper-wash {
  position: absolute;
  inset: 0;
  background:
    repeating-linear-gradient(0deg, rgba(118, 88, 48, 0.024) 0 1px, transparent 1px 4px),
    repeating-linear-gradient(90deg, rgba(118, 88, 48, 0.016) 0 1px, transparent 1px 13px),
    radial-gradient(ellipse at 55% 46%, rgba(252, 246, 234, 0.18) 0%, rgba(226, 212, 186, 0.08) 58%, rgba(142, 112, 72, 0.26) 100%);
  pointer-events: none;
}
.ppt-topbar {
  position: absolute;
  top: 8px;
  left: 10px;
  right: 10px;
  z-index: 22;
  display: flex;
  align-items: center;
  justify-content: space-between;
  gap: 6px;
  flex-wrap: wrap;
  pointer-events: none;
}
.ppt-tabs, .ppt-tools {
  display: flex;
  align-items: center;
  gap: 4px;
  padding: 3px 5px;
  border-radius: 18px;
  background: rgba(248, 241, 226, 0.86);
  backdrop-filter: blur(6px);
  border: 1px solid rgba(132, 100, 56, 0.45);
  box-shadow: 0 3px 10px rgba(32, 22, 14, 0.14);
  pointer-events: auto;
}
.ppt-tab-btn {
  font-family: inherit;
  font-size: 11.5px;
  font-weight: 700;
  letter-spacing: 0.08em;
  padding: 3px 9px;
  border-radius: 14px;
  border: 1px solid transparent;
  background: transparent;
  color: #3D3124;
  cursor: pointer;
  transition: all 0.18s ease;
  white-space: nowrap;
}
.ppt-tab-btn:hover {
  background: rgba(184, 149, 79, 0.18);
  color: #1D1712;
}
.ppt-tab-btn.active {
  background: linear-gradient(180deg, #AE2B21 0%, #831B14 100%);
  color: #FFF4E2;
  border-color: #6B130E;
  box-shadow: 0 2px 6px rgba(130, 24, 18, 0.3);
}
.ppt-count-pill {
  font-size: 11px;
  font-weight: 700;
  color: #8B2019;
  padding: 2px 7px;
  border-right: 1px solid rgba(132, 100, 56, 0.28);
  letter-spacing: 0.04em;
  white-space: nowrap;
}
.ppt-tool-btn {
  font-family: inherit;
  font-size: 11px;
  font-weight: 700;
  min-width: 24px;
  height: 22px;
  padding: 0 6px;
  border-radius: 11px;
  border: 1px solid rgba(132, 100, 56, 0.42);
  background: rgba(255, 250, 240, 0.88);
  color: #382B1E;
  cursor: pointer;
  transition: background 0.15s ease, color 0.15s ease;
}
.ppt-tool-btn:hover {
  background: #8B2019;
  color: #FFF5E6;
  border-color: #6E1610;
}
.ppt-canvas-stage {
  position: absolute;
  inset: 0;
  cursor: grab;
  touch-action: none;
  z-index: 8;
}
.ppt-canvas-stage.dragging {
  cursor: grabbing;
}
.ppt-canvas-stage.dragging .ppt-ink-multiply {
  mix-blend-mode: normal;
}
.ppt-canvas-stage.dragging .ppt-bud-pulse,
.ppt-canvas-stage.dragging .ppt-sap-flow {
  animation-play-state: paused;
}
@media (max-width: 960px), (hover: none) and (pointer: coarse) {
  .ppt-ink-multiply {
    mix-blend-mode: normal;
  }
  .ppt-tabs, .ppt-tools, .ppt-detail-card {
    backdrop-filter: none;
    -webkit-backdrop-filter: none;
  }
}
.ppt-svg {
  width: 100%;
  height: 100%;
  display: block;
}
.ppt-branch-grow {
  stroke-dasharray: 420;
  stroke-dashoffset: 0;
  animation: ppt-ink-grow 1.25s cubic-bezier(0.22, 0.88, 0.32, 1) forwards;
}
.ppt-sap-flow {
  stroke-dasharray: 10 8;
  animation: ppt-sap-stream 1.55s linear infinite;
}
.ppt-ink-multiply {
  mix-blend-mode: multiply;
}
.ppt-bud-pulse {
  transform-box: fill-box;
  transform-origin: center;
  animation: ppt-bud-breathe 3.1s ease-in-out infinite;
}
.ppt-bloom-pop {
  transform-box: fill-box;
  transform-origin: center;
  animation: ppt-bloom-in 0.62s cubic-bezier(0.18, 1.26, 0.42, 1) forwards;
}
.ppt-wash-outer {
  transform-box: fill-box;
  transform-origin: center;
  animation: ppt-wash-spread-outer 1.48s cubic-bezier(0.14, 0.72, 0.28, 1) forwards;
}
.ppt-wash-mid {
  transform-box: fill-box;
  transform-origin: center;
  animation: ppt-wash-spread-mid 1.22s cubic-bezier(0.16, 0.76, 0.3, 1) forwards;
}
.ppt-wash-core {
  transform-box: fill-box;
  transform-origin: center;
  animation: ppt-wash-spread-core 0.92s cubic-bezier(0.22, 0.82, 0.34, 1) forwards;
}
.ppt-unfold-petal {
  transform-box: fill-box;
  transform-origin: 50% 100%;
  animation: ppt-petal-unfold 0.82s cubic-bezier(0.16, 1.18, 0.38, 1) both;
}
.ppt-ripple {
  transform-box: fill-box;
  transform-origin: center;
  animation: ppt-ripple-ring 1.15s cubic-bezier(0.16, 0.82, 0.34, 1) forwards;
}
.ppt-petal-shot {
  transform-box: fill-box;
  transform-origin: center;
  animation: tm-petal-burst 1.42s cubic-bezier(0.14, 0.78, 0.32, 1) forwards;
}
.ppt-ink-droplet {
  transform-box: fill-box;
  transform-origin: center;
  animation: tm-petal-burst 1.12s cubic-bezier(0.16, 0.82, 0.34, 1) forwards;
}
.ppt-arc-spin {
  transition: stroke-dashoffset 0.6s cubic-bezier(0.22, 0.85, 0.32, 1);
}
.ppt-node-group {
  cursor: pointer;
  transition: filter 0.22s ease;
}
.ppt-node-group:hover .ppt-node-label-bg {
  fill: rgba(252, 245, 230, 0.94);
  stroke: rgba(158, 34, 27, 0.75);
}
.ppt-node-group:hover .ppt-node-scale {
  transform: scale(1.14);
}
.ppt-node-scale {
  transform-box: fill-box;
  transform-origin: center;
  transition: transform 0.22s cubic-bezier(0.22, 1.28, 0.45, 1);
}
@keyframes ppt-ink-grow {
  from { stroke-dashoffset: 420; opacity: 0.2; }
  to { stroke-dashoffset: 0; opacity: 0.94; }
}
@keyframes ppt-sap-stream {
  from { stroke-dashoffset: 36; }
  to { stroke-dashoffset: 0; }
}
@keyframes ppt-bud-breathe {
  0%, 100% { transform: scale(1); opacity: 0.88; }
  50% { transform: scale(1.08); opacity: 1; }
}
@keyframes ppt-bloom-in {
  0% { transform: scale(0.62) rotate(-14deg); opacity: 0.42; }
  62% { transform: scale(1.14) rotate(5deg); opacity: 1; }
  100% { transform: scale(1) rotate(0deg); opacity: 1; }
}
@keyframes ppt-wash-spread-outer {
  0% { transform: scale(0.22); opacity: 0.62; }
  45% { opacity: 0.46; }
  100% { transform: scale(3.15); opacity: 0; }
}
@keyframes ppt-wash-spread-mid {
  0% { transform: scale(0.18); opacity: 0.74; }
  55% { opacity: 0.42; }
  100% { transform: scale(2.25); opacity: 0; }
}
@keyframes ppt-wash-spread-core {
  0% { transform: scale(0.15); opacity: 0.88; }
  60% { opacity: 0.5; }
  100% { transform: scale(1.42); opacity: 0; }
}
@keyframes ppt-petal-unfold {
  0% { transform: scale(0.14); opacity: 0; }
  54% { transform: scale(1.18); opacity: 0.9; }
  100% { transform: scale(1.42); opacity: 0; }
}
@keyframes ppt-ripple-ring {
  0% { transform: scale(0.45); opacity: 0.78; stroke-width: 2.6; }
  100% { transform: scale(2.6); opacity: 0; stroke-width: 0.4; }
}
@keyframes tm-petal-burst {
  0% {
    transform: translate(0px, 0px) scale(0.32) rotate(0deg);
    opacity: 0.96;
  }
  68% {
    opacity: 0.82;
  }
  100% {
    transform: translate(var(--ppt-tx, 34px), var(--ppt-ty, -28px)) scale(1.06) rotate(var(--ppt-rot, 160deg));
    opacity: 0;
  }
}

/* Floating Xuan-paper node detail scroll at bottom */
.ppt-detail-card {
  position: absolute;
  left: 12px;
  right: 12px;
  bottom: 10px;
  z-index: 25;
  background:
    repeating-linear-gradient(0deg, rgba(118, 88, 50, 0.03) 0 1px, transparent 1px 4px),
    linear-gradient(180deg, rgba(251, 246, 234, 0.95) 0%, rgba(235, 222, 196, 0.94) 100%);
  backdrop-filter: blur(8px);
  border: 1.5px solid rgba(118, 88, 48, 0.65);
  border-left: 4px solid #9E221B;
  border-radius: 4px;
  box-shadow: 0 8px 24px rgba(24, 16, 10, 0.28), inset 0 0 0 1px rgba(255, 250, 238, 0.65);
  padding: 9px 12px 10px;
  display: flex;
  flex-direction: column;
  gap: 6px;
}
.ppt-detail-head {
  display: flex;
  align-items: center;
  justify-content: space-between;
  gap: 8px;
  flex-wrap: wrap;
}
.ppt-detail-title {
  display: flex;
  align-items: center;
  gap: 6px;
  flex-wrap: wrap;
}
.ppt-detail-name {
  font-size: 15.5px;
  font-weight: 700;
  letter-spacing: 0.1em;
  color: #1D150F;
}
.ppt-badge {
  font-size: 10.5px;
  font-weight: 700;
  padding: 1px 6px;
  border-radius: 3px;
  letter-spacing: 0.05em;
  white-space: nowrap;
}
.ppt-badge-branch {
  color: #FFF7E9;
}
.ppt-badge-status-completed { background: rgba(158, 34, 27, 0.14); color: #8D1B14; border: 1px solid rgba(158, 34, 27, 0.42); }
.ppt-badge-status-active { background: rgba(212, 138, 52, 0.18); color: #854A0C; border: 1px solid rgba(196, 122, 34, 0.5); }
.ppt-badge-status-unlocked { background: rgba(59, 100, 102, 0.14); color: #264F51; border: 1px solid rgba(59, 100, 102, 0.45); }
.ppt-badge-status-locked { background: rgba(102, 92, 78, 0.12); color: #544A3E; border: 1px solid rgba(102, 92, 78, 0.35); }
.ppt-badge-status-excluded { background: rgba(90, 84, 78, 0.2); color: #4A443E; border: 1px dashed rgba(90, 84, 78, 0.55); }
.ppt-poetic {
  font-size: 11.5px;
  color: #7D2D21;
  font-style: italic;
  letter-spacing: 0.06em;
}
.ppt-effect {
  font-size: 12px;
  line-height: 1.45;
  color: #2B2219;
}
.ppt-stats-row {
  display: flex;
  align-items: center;
  flex-wrap: wrap;
  gap: 5px;
}
.ppt-stat-chip {
  font-size: 10.5px;
  padding: 1px 6px;
  border-radius: 9px;
  background: rgba(255, 250, 240, 0.78);
  border: 1px solid rgba(132, 101, 58, 0.3);
  color: #3D3123;
  white-space: nowrap;
}
.ppt-stat-chip.good { color: #225B4A; border-color: rgba(34, 91, 74, 0.32); }
.ppt-stat-chip.warn { color: #9E221B; border-color: rgba(158, 34, 27, 0.32); }
.ppt-actions-row {
  display: flex;
  align-items: center;
  justify-content: space-between;
  gap: 8px;
  flex-wrap: wrap;
}
.ppt-action-btns {
  display: flex;
  align-items: center;
  gap: 6px;
  flex-wrap: wrap;
}
.ppt-btn-launch {
  font-family: inherit;
  font-size: 12px;
  font-weight: 700;
  letter-spacing: 0.1em;
  padding: 5px 14px;
  border-radius: 18px;
  border: 1.5px solid #5D120D;
  background: linear-gradient(180deg, #BA352A 0%, #861B14 100%);
  color: #FFF4E2;
  cursor: pointer;
  box-shadow: inset 0 0 0 1px rgba(244, 212, 152, 0.38), 0 3px 9px rgba(84, 16, 12, 0.32);
  transition: transform 0.15s ease, filter 0.15s ease;
}
.ppt-btn-launch:hover:enabled {
  transform: translateY(-1px);
  filter: brightness(1.08);
}
.ppt-btn-launch:disabled {
  background: linear-gradient(180deg, #74695D 0%, #524A42 100%);
  border-color: #3D3630;
  opacity: 0.72;
  cursor: default;
}
.ppt-btn-sprout {
  font-family: inherit;
  font-size: 11.5px;
  font-weight: 700;
  letter-spacing: 0.08em;
  padding: 5px 11px;
  border-radius: 18px;
  border: 1.5px solid #B68A3E;
  background: linear-gradient(180deg, #FAF1DC 0%, #E7D2A2 100%);
  color: #54370E;
  cursor: pointer;
  box-shadow: 0 2px 6px rgba(96, 68, 22, 0.2);
  transition: transform 0.15s ease, filter 0.15s ease;
}
.ppt-btn-sprout:hover {
  transform: translateY(-1px);
  filter: brightness(1.04);
}
.ppt-btn-collapse {
  font-family: inherit;
  font-size: 10.5px;
  padding: 2px 7px;
  border: 1px solid rgba(132, 100, 56, 0.36);
  background: rgba(255, 250, 240, 0.72);
  color: #4D3F30;
  border-radius: 10px;
  cursor: pointer;
}
.ppt-sprout-box {
  margin-top: 3px;
  padding: 7px 9px;
  border-radius: 4px;
  border: 1px dashed #B68A3E;
  background: rgba(255, 250, 236, 0.85);
  display: flex;
  flex-direction: column;
  gap: 5px;
}
.ppt-sprout-row {
  display: flex;
  align-items: center;
  gap: 6px;
}
.ppt-sprout-input {
  flex: 1;
  min-width: 140px;
  font-family: inherit;
  font-size: 12px;
  padding: 5px 9px;
  border: 1px solid #9A7D50;
  border-radius: 3px;
  background: #FFFDF7;
  color: #1F1711;
  outline: none;
}
.ppt-sprout-input:focus {
  border-color: #9E221B;
  box-shadow: 0 0 0 2px rgba(158, 34, 27, 0.15);
}
.ppt-quick-chip {
  font-family: inherit;
  font-size: 10.5px;
  padding: 2px 7px;
  border-radius: 10px;
  border: 1px solid rgba(164, 126, 62, 0.45);
  background: rgba(244, 232, 204, 0.75);
  color: #5E3F14;
  cursor: pointer;
}
.ppt-quick-chip:hover {
  background: #E9D09D;
}
.ppt-detail-peek {
  position: absolute;
  left: 14px;
  bottom: 12px;
  z-index: 24;
  font-family: inherit;
  font-size: 12px;
  font-weight: 700;
  letter-spacing: 0.08em;
  padding: 5px 12px;
  border-radius: 16px;
  border: 1.5px solid #9E221B;
  background: rgba(249, 241, 224, 0.92);
  color: #8E1E17;
  cursor: pointer;
  box-shadow: 0 3px 10px rgba(0, 0, 0, 0.2);
}
.ppt-legend {
  position: absolute;
  right: 12px;
  bottom: 12px;
  z-index: 20;
  display: flex;
  align-items: center;
  gap: 8px;
  padding: 3px 10px;
  border-radius: 14px;
  background: rgba(248, 241, 226, 0.84);
  border: 1px solid rgba(132, 100, 56, 0.35);
  font-size: 10.5px;
  color: #4A3D2E;
  pointer-events: none;
}
@media (max-width: 860px), (max-height: 540px) {
  .ppt-topbar {
    top: 5px;
    left: 6px;
    right: 6px;
    gap: 4px;
    flex-wrap: nowrap;
    overflow-x: auto;
    -webkit-overflow-scrolling: touch;
  }
  .ppt-tabs,
  .ppt-tools {
    flex-shrink: 0;
    padding: 2px 4px;
    gap: 3px;
  }
  .ppt-tab-btn {
    font-size: 10.5px;
    padding: 2px 7px;
  }
  .ppt-detail-card {
    left: 6px;
    right: 6px;
    bottom: 6px;
    padding: 6px 9px;
    gap: 4px;
    max-height: 52%;
    overflow-y: auto;
    -webkit-overflow-scrolling: touch;
  }
  .ppt-detail-name {
    font-size: 13.5px;
  }
  .ppt-effect {
    font-size: 11.5px;
    line-height: 1.38;
  }
  .ppt-btn-launch,
  .ppt-btn-sprout {
    font-size: 11.5px;
    padding: 4px 10px;
  }
  .ppt-legend {
    display: none;
  }
}
@media (prefers-reduced-motion: reduce) {
  .ppt-branch-grow, .ppt-sap-flow, .ppt-bud-pulse, .ppt-bloom-pop, .ppt-wash-outer, .ppt-wash-mid, .ppt-wash-core, .ppt-unfold-petal, .ppt-ripple, .ppt-petal-shot, .ppt-ink-droplet {
    animation: none !important;
  }
}
`;

function pptFormatSilverWan(silver) {
  const num = Number(silver);
  if (!Number.isFinite(num)) return '—';
  if (num === 0) return '既成无耗';
  const wan = num / 10000;
  return Number.isInteger(wan) ? `${wan}万两` : `${wan.toFixed(1)}万两`;
}

function pptGetNodeStatus(node, reforms, nodeMap) {
  const readSt = id => {
    if (!id) return { unlocked: false, progress: 0 };
    const alias = PPT_LEGACY_ALIAS_MAP[id];
    const a = reforms?.[id];
    const b = alias ? reforms?.[alias] : null;
    return {
      unlocked: Boolean(a?.unlocked || b?.unlocked),
      progress: Math.max(Number(a?.progress) || 0, Number(b?.progress) || 0),
    };
  };

  const self = readSt(node.id);
  if (self.unlocked) return { status: 'completed', progress: 100, excludedBy: null, missingParents: [] };
  if (self.progress > 0) return { status: 'active', progress: self.progress, excludedBy: null, missingParents: [] };

  const exclList = Array.isArray(node.exclusiveWith) ? node.exclusiveWith : [];
  for (const exId of exclList) {
    const exSt = readSt(exId);
    if (exSt.unlocked || exSt.progress > 0) {
      return {
        status: 'excluded',
        progress: 0,
        excludedBy: nodeMap[exId]?.name || exId,
        missingParents: [],
      };
    }
  }

  const parents = Array.isArray(node.parentIds) ? node.parentIds : [];
  const missingParents = parents.filter(pid => !readSt(pid).unlocked);
  if (missingParents.length === 0) {
    return { status: 'unlocked', progress: 0, excludedBy: null, missingParents: [] };
  }
  return {
    status: 'locked',
    progress: 0,
    excludedBy: null,
    missingParents: missingParents.map(pid => nodeMap[pid]?.name || pid),
  };
}

function pptMakeCubicPath(x1, y1, x2, y2, curveSeed = 0) {
  const dx = x2 - x1;
  const dy = y2 - y1;
  const bend = ((curveSeed % 5) - 2) * 10;
  const cx1 = x1 + dx * 0.36;
  const cy1 = y1 + dy * 0.14 + bend;
  const cx2 = x1 + dx * 0.66;
  const cy2 = y2 - dy * 0.18 - bend * 0.65;
  return `M ${x1.toFixed(1)} ${y1.toFixed(1)} C ${cx1.toFixed(1)} ${cy1.toFixed(1)}, ${cx2.toFixed(1)} ${cy2.toFixed(1)}, ${x2.toFixed(1)} ${y2.toFixed(1)}`;
}

// Pure-SVG calligraphic tapered variable-width ink plum branch generator (折枝焦墨枯笔)
function pptBuildTaperedPolygon(samples, rStart, rEnd, seed = 1) {
  if (!samples || samples.length < 2) return '';
  const n = samples.length;
  const leftPts = [];
  const rightPts = [];
  for (let i = 0; i < n; i++) {
    const t = i / (n - 1);
    const p = samples[i];
    const prev = samples[Math.max(0, i - 1)];
    const next = samples[Math.min(n - 1, i + 1)];
    let tx = next[0] - prev[0];
    let ty = next[1] - prev[1];
    const len = Math.hypot(tx, ty) || 1;
    tx /= len;
    ty /= len;
    const nx = -ty;
    const ny = tx;
    // Slight organic bark gnarl & node swell
    const gnarl = 1 + 0.16 * Math.sin(t * Math.PI * 3.2 + seed * 1.7) + 0.08 * Math.cos(t * Math.PI * 6.5 + seed);
    const r = Math.max(0.45, (rStart + (rEnd - rStart) * Math.pow(t, 0.86)) * gnarl);
    leftPts.push([p[0] + nx * r, p[1] + ny * r]);
    rightPts.push([p[0] - nx * r, p[1] - ny * r]);
  }
  const fwd = leftPts.map((pt, i) => `${i === 0 ? 'M' : 'L'} ${pt[0].toFixed(1)} ${pt[1].toFixed(1)}`).join(' ');
  const bwd = rightPts
    .reverse()
    .map(pt => `L ${pt[0].toFixed(1)} ${pt[1].toFixed(1)}`)
    .join(' ');
  return `${fwd} ${bwd} Z`;
}

function pptSamplePolylineCatmull(ctrlPts, stepsPerSeg = 5) {
  if (!ctrlPts || ctrlPts.length < 2) return ctrlPts || [];
  const out = [];
  for (let i = 0; i < ctrlPts.length - 1; i++) {
    const p0 = ctrlPts[Math.max(0, i - 1)];
    const p1 = ctrlPts[i];
    const p2 = ctrlPts[i + 1];
    const p3 = ctrlPts[Math.min(ctrlPts.length - 1, i + 2)];
    for (let s = 0; s < stepsPerSeg; s++) {
      const t = s / stepsPerSeg;
      const t2 = t * t;
      const t3 = t2 * t;
      const x =
        0.5 *
        (2 * p1[0] +
          (-p0[0] + p2[0]) * t +
          (2 * p0[0] - 5 * p1[0] + 4 * p2[0] - p3[0]) * t2 +
          (-p0[0] + 3 * p1[0] - 3 * p2[0] + p3[0]) * t3);
      const y =
        0.5 *
        (2 * p1[1] +
          (-p0[1] + p2[1]) * t +
          (2 * p0[1] - 5 * p1[1] + 4 * p2[1] - p3[1]) * t2 +
          (-p0[1] + 3 * p1[1] - 3 * p2[1] + p3[1]) * t3);
      out.push([x, y]);
    }
  }
  out.push(ctrlPts[ctrlPts.length - 1]);
  return out;
}

function pptBuildOrganicBranchShapes(x1, y1, x2, y2, rStart, rEnd, curveSeed = 0) {
  const dx = x2 - x1;
  const dy = y2 - y1;
  const bend = ((curveSeed % 5) - 2) * 11;
  // Calligraphic Wang Mian slight angular elbow (梅枝折势)
  const k1x = x1 + dx * 0.34;
  const k1y = y1 + dy * 0.16 + bend;
  const k2x = x1 + dx * 0.67;
  const k2y = y2 - dy * 0.19 - bend * 0.6;
  const samples = [];
  const N = 14;
  for (let i = 0; i <= N; i++) {
    const t = i / N;
    const mt = 1 - t;
    const bx = mt * mt * mt * x1 + 3 * mt * mt * t * k1x + 3 * mt * t * t * k2x + t * t * t * x2;
    const by = mt * mt * mt * y1 + 3 * mt * mt * t * k1y + 3 * mt * t * t * k2y + t * t * t * y2;
    // Tiny calligraphic dry-brush kink mid-branch
    const kink = Math.sin(t * Math.PI) * Math.sin(t * Math.PI * 2 + curveSeed * 1.3) * 3.4;
    samples.push([bx, by + kink]);
  }
  const polyD = pptBuildTaperedPolygon(samples, rStart, rEnd, curveSeed + 3);
  const centerD = `M ${x1.toFixed(1)} ${y1.toFixed(1)} C ${k1x.toFixed(1)} ${k1y.toFixed(1)}, ${k2x.toFixed(1)} ${k2y.toFixed(1)}, ${x2.toFixed(1)} ${y2.toFixed(1)}`;
  return { polyD, centerD };
}

function pptCollectAncestors(nodeId, nodeMap, out = new Set()) {
  const node = nodeMap[nodeId];
  if (!node) return out;
  for (const pid of node.parentIds || []) {
    if (!out.has(pid)) {
      out.add(pid);
      pptCollectAncestors(pid, nodeMap, out);
    }
  }
  return out;
}

function pptCollectDescendants(nodeId, childrenMap, out = new Set()) {
  const kids = childrenMap[nodeId] || [];
  for (const cid of kids) {
    if (!out.has(cid)) {
      out.add(cid);
      pptCollectDescendants(cid, childrenMap, out);
    }
  }
  return out;
}

function pptMergeTreeNodes(staticNodes, customNodes) {
  const out = [];
  const seen = new Set();
  for (const n of staticNodes) {
    if (n && n.id && !seen.has(n.id)) {
      seen.add(n.id);
      const organic = PPT_ORGANIC_POSITIONS[n.id];
      out.push(organic ? { ...n, treeX: organic.x, treeY: organic.y } : n);
    }
  }
  const customs = Array.isArray(customNodes)
    ? customNodes
    : customNodes && typeof customNodes === 'object'
      ? Object.values(customNodes)
      : [];
  for (const c of customs) {
    if (c && c.id && !seen.has(c.id)) {
      seen.add(c.id);
      out.push({ ...c, isCustom: true });
    }
  }
  return out;
}

function pptBuildStatusLabel(status, progress) {
  if (status === 'completed') return '朱梅盛放';
  if (status === 'active') return `抽芽推行 ${progress}%`;
  if (status === 'unlocked') return '金蕊待放';
  if (status === 'excluded') return '枯枝舍弃';
  return '素墨未萌';
}

export function createPlumPolicyTree({ React, resolveAssetUrl = () => '' } = {}) {
  const h = React.createElement;

  function PlumBlossomGlyph({ status, progress, isUltimate, isCustom, hovered, liteGpu = false }) {
    const angles = [-4, 70, 146, 214, 289];
    const petalScale =
      status === 'completed'
        ? 1.06
        : status === 'active'
          ? 0.88
          : status === 'unlocked'
            ? 0.68
            : status === 'excluded'
              ? 0.62
              : 0.54;

    const washFill =
      status === 'completed'
        ? '#E38A7B'
        : status === 'active'
          ? '#E9BC7B'
          : isCustom
            ? '#88BBA9'
            : null;
    const petalFill =
      status === 'completed'
        ? '#A82118'
        : status === 'active'
          ? '#C86E22'
          : status === 'unlocked'
            ? '#F3E9D3'
            : status === 'excluded'
              ? '#9A9288'
              : '#DFD6C5';
    const petalStroke =
      status === 'completed'
        ? '#580D09'
        : status === 'active'
          ? '#7B3C0B'
          : status === 'unlocked'
            ? '#6D563A'
            : status === 'excluded'
              ? '#60584E'
              : '#6E6355';

    const ringRadius = 21.5;
    const circumference = 2 * Math.PI * ringRadius;
    const dashOffset = circumference * (1 - Math.max(0, Math.min(100, progress || 0)) / 100);
    const fltBranch = liteGpu ? undefined : 'url(#ppt-ink-bleed-branch)';
    const fltPetal = liteGpu ? undefined : 'url(#ppt-ink-bleed-petal)';
    const mulCls = liteGpu ? undefined : 'ppt-ink-multiply';

    return h(
      'g',
      { className: status === 'unlocked' ? 'ppt-bud-pulse' : status === 'completed' ? 'ppt-bloom-pop' : '' },
      // Raw-Xuan wet watercolor halo bleed (no sticker border!)
      status === 'completed'
        ? h('circle', { r: 28, fill: 'url(#ppt-halo-crimson)', className: mulCls, filter: fltPetal, opacity: hovered ? 0.96 : 0.78 })
        : status === 'active'
          ? h('circle', { r: 25, fill: 'url(#ppt-halo-amber)', className: mulCls, opacity: 0.85 })
          : status === 'unlocked' && hovered
            ? h('circle', { r: 24, fill: 'url(#ppt-halo-gold)', opacity: 0.88 })
            : isCustom
              ? h('circle', { r: 25, fill: 'url(#ppt-halo-jade)', className: mulCls, opacity: 0.72 })
              : null,

      // Ultimate subtle hand-brushed antique-gold lotus halo
      isUltimate
        ? h('circle', {
            r: 24.5,
            fill: 'none',
            stroke: '#B68934',
            strokeWidth: 1.3,
            strokeDasharray: '6 3 2 3',
            filter: fltBranch,
            opacity: status === 'excluded' ? 0.28 : 0.84,
          })
        : null,

      // Delicate translucent calyx glow only on ready-to-bloom buds (zero loud white sticker circles on locked twigs!)
      status === 'unlocked'
        ? h('circle', {
            r: 13.5,
            fill: 'rgba(252, 246, 232, 0.72)',
            stroke: isCustom ? 'rgba(46, 108, 95, 0.65)' : 'rgba(176, 126, 48, 0.56)',
            strokeWidth: isCustom ? 1.3 : 1.0,
          })
        : status === 'locked'
          ? h('circle', {
              r: 6.2,
              fill: 'rgba(244, 235, 218, 0.62)',
              stroke: 'rgba(84, 70, 54, 0.45)',
              strokeWidth: 0.9,
            })
          : null,

      // Active golden brush progress arc
      status === 'active'
        ? h(
            'g',
            { transform: 'rotate(-90)' },
            h('circle', {
              r: ringRadius,
              fill: 'none',
              stroke: 'rgba(176, 128, 52, 0.28)',
              strokeWidth: 2.8,
            }),
            h('circle', {
              r: ringRadius,
              fill: 'none',
              stroke: '#CA7F1E',
              strokeWidth: 3.1,
              strokeLinecap: 'round',
              strokeDasharray: circumference.toFixed(1),
              strokeDashoffset: dashOffset.toFixed(1),
              filter: fltBranch,
              className: 'ppt-arc-spin',
            })
          )
        : null,

      // Layer 1: Faint blush watercolor soak behind completed/active plum blossom
      washFill
        ? h(
            'g',
            { className: mulCls, filter: fltPetal, opacity: status === 'completed' ? 0.56 : 0.36 },
            angles.map((ang, i) =>
              h('path', {
                key: `wp-${i}`,
                d: PPT_PETAL_PATHS[i % PPT_PETAL_PATHS.length],
                transform: `rotate(${ang}) scale(${(petalScale * 1.18).toFixed(2)})`,
                fill: washFill,
              })
            )
          )
        : null,

      // Layer 2: Authentic asymmetric Wang Mian 5 brushed petals bleeding into Xuan paper
      h(
        'g',
        {
          className: !liteGpu && (status === 'completed' || status === 'active') ? 'ppt-ink-multiply' : '',
          filter: status === 'locked' ? undefined : fltPetal,
        },
        angles.map((ang, i) =>
          h('path', {
            key: `bp-${i}`,
            d: PPT_PETAL_PATHS[i % PPT_PETAL_PATHS.length],
            transform: `rotate(${ang}) scale(${petalScale.toFixed(2)})`,
            fill: petalFill,
            fillOpacity: status === 'completed' ? (i % 2 === 0 ? 0.88 : 0.78) : status === 'active' ? 0.8 : status === 'unlocked' ? 0.74 : status === 'excluded' ? 0.32 : 0.22,
            stroke: petalStroke,
            strokeWidth: status === 'completed' ? 0.75 : status === 'locked' ? 0.95 : 1.05,
            strokeOpacity: status === 'completed' ? 0.48 : status === 'locked' ? 0.46 : 0.65,
          })
        )
      ),

      // Layer 3: Carmine pigment-pooled heart & delicate curved pine-soot stamens (梅须)
      status === 'completed' || status === 'active'
        ? h(
            'g',
            null,
            h('circle', {
              r: status === 'completed' ? 6.2 : 4.6,
              fill: status === 'completed' ? '#5E0E0A' : '#85420C',
              className: mulCls,
              opacity: status === 'completed' ? 0.8 : 0.62,
              filter: fltPetal,
            }),
            // Curved ink filaments radiating like Song brush painting
            [0, 48, 96, 144, 198, 250, 305].map((deg, idx) => {
              const rad = ((deg - 90) * Math.PI) / 180;
              const len = status === 'completed' ? 11.2 + (idx % 2) * 2.2 : 8.4;
              const ex = Math.cos(rad) * len;
              const ey = Math.sin(rad) * len;
              const cx = Math.cos(rad + 0.16) * (len * 0.56);
              const cy = Math.sin(rad + 0.16) * (len * 0.56);
              return h(
                'g',
                { key: `fl-${idx}` },
                h('path', {
                  d: `M 0 0 Q ${cx.toFixed(1)} ${cy.toFixed(1)}, ${ex.toFixed(1)} ${ey.toFixed(1)}`,
                  fill: 'none',
                  stroke: '#2C1B12',
                  strokeWidth: 0.72,
                  opacity: status === 'completed' ? 0.85 : 0.62,
                }),
                h('circle', {
                  cx: ex.toFixed(1),
                  cy: ey.toFixed(1),
                  r: status === 'completed' ? 1.45 : 1.15,
                  fill: status === 'completed' ? '#F3D47C' : '#FBE4A0',
                  stroke: '#6E2B14',
                  strokeWidth: 0.4,
                })
              );
            }),
            // 3 tiny dark-ink calyx specks (椒点)
            h('circle', { cx: -1.8, cy: 1.4, r: 1.2, fill: '#1F140E', opacity: 0.78 }),
            h('circle', { cx: 2.1, cy: -0.9, r: 1.0, fill: '#1F140E', opacity: 0.72 })
          )
        : h(
            'g',
            null,
            h('circle', {
              r: status === 'unlocked' ? 3.4 : 2.3,
              fill: status === 'unlocked' ? '#D6A445' : '#857867',
              opacity: status === 'excluded' ? 0.45 : 0.82,
            }),
            status === 'unlocked'
              ? [0, 120, 240].map(deg => {
                  const rad = ((deg - 90) * Math.PI) / 180;
                  return h('circle', {
                    key: `bgd-${deg}`,
                    cx: (Math.cos(rad) * 6.2).toFixed(1),
                    cy: (Math.sin(rad) * 6.2).toFixed(1),
                    r: 1.25,
                    fill: '#BE8B2E',
                    opacity: 0.9,
                  });
                })
              : null
          ),

      // Excluded dry broken twig cross
      status === 'excluded'
        ? h(
            'g',
            { stroke: '#52493F', strokeWidth: 1.7, strokeLinecap: 'round', opacity: 0.68, filter: fltBranch },
            h('path', { d: 'M -9 -8 L 9 8' }),
            h('path', { d: 'M 8 -9 L -8 8' })
          )
        : null,

      // Custom AI sprout / Ultimate cinnabar chop seal
      isCustom
        ? h(
            'g',
            { transform: 'translate(16, -15)' },
            h('rect', { x: -6.5, y: -6.5, width: 13, height: 13, rx: 2.5, fill: '#2B685B', stroke: '#F5E0A2', strokeWidth: 0.9 }),
            h('text', {
              y: 3.1,
              textAnchor: 'middle',
              fontSize: 8,
              fontWeight: 700,
              fill: '#FFF6DE',
            }, '御')
          )
        : isUltimate
          ? h(
              'g',
              { transform: 'translate(16, -15)' },
              h('rect', { x: -6.5, y: -6.5, width: 13, height: 13, rx: 2.5, fill: '#9C1F18', stroke: '#F5D882', strokeWidth: 0.9 }),
              h('text', {
                y: 3.1,
                textAnchor: 'middle',
                fontSize: 8,
                fontWeight: 700,
                fill: '#FFF6DE',
              }, '终')
            )
          : null
    );
  }

  function PlumPetalBurstFx({ bursts }) {
    if (!bursts || bursts.length === 0) return null;
    return h(
      'g',
      { pointerEvents: 'none' },
      bursts.map(burst => {
        const isBig = burst.intensity === 'big';
        const petalCount = isBig ? 14 : 9;
        const inkCount = isBig ? 8 : 5;
        const particles = [];

        // Drifting irregular ink-painted plum petals (wrapped in local translate so CSS transform stays node-centered!)
        for (let i = 0; i < petalCount; i++) {
          const ang = (i / petalCount) * Math.PI * 2 + (burst.seed || 0) * 0.41;
          const dist = (isBig ? 54 : 34) + ((i * 19) % 30);
          const tx = Math.cos(ang) * dist;
          const ty = Math.sin(ang) * dist - 8;
          const rot = (i % 2 === 0 ? 1 : -1) * (115 + ((i * 33) % 130));
          particles.push(
            h(
              'g',
              { key: `pb-${burst.id}-${i}`, transform: `scale(${isBig ? '1.08' : '0.84'})` },
              h('path', {
                d: PPT_FALLING_PETAL_PATH,
                fill: i % 3 === 0 ? '#DA6856' : i % 3 === 1 ? '#A72118' : '#E8B6A2',
                fillOpacity: 0.85,
                className: 'ppt-petal-shot ppt-ink-multiply',
                filter: 'url(#ppt-ink-bleed-petal)',
                style: {
                  '--ppt-tx': `${tx.toFixed(1)}px`,
                  '--ppt-ty': `${ty.toFixed(1)}px`,
                  '--ppt-rot': `${rot}deg`,
                  animationDelay: `${(i % 5) * 0.045}s`,
                },
              })
            )
          );
        }

        // Flying pine-soot ink droplets (甩墨点)
        for (let k = 0; k < inkCount; k++) {
          const ang = (k / inkCount) * Math.PI * 2 + 0.3 + (burst.seed || 0) * 0.6;
          const dist = (isBig ? 42 : 28) + ((k * 13) % 24);
          particles.push(
            h('circle', {
              key: `ink-${burst.id}-${k}`,
              cx: 0,
              cy: 0,
              r: k % 2 === 0 ? 2.1 : 1.35,
              fill: k % 3 === 0 ? '#5C110C' : '#261C15',
              opacity: 0.72,
              className: 'ppt-ink-droplet',
              style: {
                '--ppt-tx': `${(Math.cos(ang) * dist).toFixed(1)}px`,
                '--ppt-ty': `${(Math.sin(ang) * dist - 4).toFixed(1)}px`,
                '--ppt-rot': '0deg',
                animationDelay: `${k * 0.03}s`,
              },
            })
          );
        }

        // Sequential unfolding 5-petal wet-ink ghost bloom right at node center
        const unfoldingPetals = [0, 72, 144, 216, 288].map((deg, idx) =>
          h(
            'g',
            { key: `uf-${burst.id}-${idx}`, transform: `rotate(${deg})` },
            h('path', {
              d: PPT_PETAL_PATHS[idx % PPT_PETAL_PATHS.length],
              fill: idx % 2 === 0 ? '#BA2C22' : '#DC6E5A',
              fillOpacity: 0.48,
              className: 'ppt-unfold-petal ppt-ink-multiply',
              filter: 'url(#ppt-ink-bleed-petal)',
              style: {
                animationDelay: `${idx * 0.055}s`,
              },
            })
          )
        );

        return h(
          'g',
          { key: burst.id, transform: `translate(${burst.x.toFixed(1)}, ${burst.y.toFixed(1)})` },
          // 3-layer ink-wash watercolor ripple (淡绯 -> 朱砂 -> 浓墨花心)
          h('circle', {
            cx: 0,
            cy: 0,
            r: isBig ? 22 : 16,
            fill: 'url(#ppt-wash-outer)',
            className: 'ppt-wash-outer ppt-ink-multiply',
            filter: 'url(#ppt-ink-bleed-petal)',
          }),
          h('circle', {
            cx: 0,
            cy: 0,
            r: isBig ? 18 : 13,
            fill: 'url(#ppt-wash-cinnabar)',
            className: 'ppt-wash-mid ppt-ink-multiply',
            filter: 'url(#ppt-ink-bleed-petal)',
            style: { animationDelay: '0.1s' },
          }),
          h('circle', {
            cx: 0,
            cy: 0,
            r: isBig ? 12 : 9,
            fill: 'url(#ppt-wash-core)',
            className: 'ppt-wash-core ppt-ink-multiply',
          }),
          unfoldingPetals,
          h('circle', {
            cx: 0,
            cy: 0,
            r: 17,
            fill: 'none',
            stroke: isBig ? 'rgba(182, 42, 32, 0.56)' : 'rgba(196, 138, 52, 0.52)',
            className: 'ppt-ripple',
          }),
          particles
        );
      })
    );
  }

  return function PlumPolicyTree(props = {}) {
    const {
      data,
      reforms: reformsProp,
      customReformNodes: customProp,
      policyTechTree: treeProp,
      nodes: nodesProp,
      busy = false,
      onIntent,
      onLaunchReform,
      onSproutAiReform,
      onSelectReform,
      selectedReformId: controlledId,
      playSfx,
      triggerSealFx,
      onTriggerSeal,
      resolveAssetUrl: propResolver,
      initialBranch = 'all',
      hideDetailPanel = false,
    } = props;

    const fis = data?.fiscalView || {};
    const reforms = reformsProp || fis.reforms || {};
    const customNodes = customProp || fis.customReformNodes || [];
    const staticNodes = nodesProp || treeProp?.nodes || fis.policyTechTree?.nodes || [];
    const allNodes = pptMergeTreeNodes(staticNodes, customNodes);
    const nodeMap = Object.fromEntries(allNodes.map(n => [n.id, n]));

    const childrenMap = {};
    for (const n of allNodes) {
      for (const pid of n.parentIds || []) {
        if (!childrenMap[pid]) childrenMap[pid] = [];
        childrenMap[pid].push(n.id);
      }
    }

    const [activeBranch, setActiveBranch] = React.useState(initialBranch);
    const [onlySprouted, setOnlySprouted] = React.useState(false);
    const [internalSelectedId, setInternalSelectedId] = React.useState('kaocheng_law');
    const [hoveredId, setHoveredId] = React.useState(null);
    const [detailCollapsed, setDetailCollapsed] = React.useState(true);
    const [sproutOpen, setSproutOpen] = React.useState(false);
    const [sproutText, setSproutText] = React.useState('');
    const [bursts, setBursts] = React.useState([]);

    const [viewBox, setViewBox] = React.useState({ x: 0, y: 0, w: PPT_CANVAS_W, h: PPT_CANVAS_H });
    const [isDraggingStage, setIsDraggingStage] = React.useState(false);
    const stageRef = React.useRef(null);
    const svgRef = React.useRef(null);
    const pointersRef = React.useRef(new Map());
    const pinchRef = React.useRef(null);
    const rafViewRef = React.useRef(0);
    const viewBoxRef = React.useRef(viewBox);
    viewBoxRef.current = viewBox;
    const dragRef = React.useRef(null);
    const animFrameRef = React.useRef(null);
    const prevCompletedRef = React.useRef(null);
    const burstSeqRef = React.useRef(1);
    const liteGpu = pptIsCompactTouchDevice() || isDraggingStage;

    const selectedId = controlledId && nodeMap[controlledId] ? controlledId : nodeMap[internalSelectedId] ? internalSelectedId : allNodes[0]?.id || 'single_whip';
    const selectedNode = nodeMap[selectedId] || allNodes[0];

    const safeSfx = kind => {
      if (typeof playSfx !== 'function') return;
      playSfx(kind);
    };

    const safeSeal = text => {
      const fn = typeof triggerSealFx === 'function' ? triggerSealFx : typeof onTriggerSeal === 'function' ? onTriggerSeal : null;
      if (fn) fn(text);
    };

    const spawnBurst = (node, intensity = 'normal') => {
      if (!node) return;
      const bid = burstSeqRef.current++;
      const entry = {
        id: bid,
        x: Number(node.treeX) || 500,
        y: Number(node.treeY) || 310,
        intensity,
        seed: bid,
      };
      setBursts(prev => [...prev.slice(-6), entry]);
      if (typeof setTimeout === 'function') {
        setTimeout(() => {
          setBursts(prev => prev.filter(b => b.id !== bid));
        }, 1400);
      }
    };

    const animateViewBoxTo = target => {
      if (typeof requestAnimationFrame !== 'function') {
        setViewBox(target);
        return;
      }
      if (animFrameRef.current) cancelAnimationFrame(animFrameRef.current);
      const start = { ...viewBox };
      const t0 = typeof performance !== 'undefined' && performance.now ? performance.now() : 0;
      const dur = 380;
      const step = now => {
        const p = Math.min(1, t0 ? (now - t0) / dur : 1);
        const ease = 1 - Math.pow(1 - p, 3);
        setViewBox({
          x: start.x + (target.x - start.x) * ease,
          y: start.y + (target.y - start.y) * ease,
          w: start.w + (target.w - start.w) * ease,
          h: start.h + (target.h - start.h) * ease,
        });
        if (p < 1) {
          animFrameRef.current = requestAnimationFrame(step);
        }
      };
      animFrameRef.current = requestAnimationFrame(step);
    };

    // Detect newly completed nodes to erupt celebratory crimson plum bloom bursts!
    React.useEffect(() => {
      const nowCompleted = new Set();
      for (const n of allNodes) {
        const st = pptGetNodeStatus(n, reforms, nodeMap);
        if (st.status === 'completed') nowCompleted.add(n.id);
      }
      if (prevCompletedRef.current !== null) {
        for (const id of nowCompleted) {
          if (!prevCompletedRef.current.has(id) && nodeMap[id]) {
            spawnBurst(nodeMap[id], 'big');
            safeSfx('bloom');
          }
        }
      }
      prevCompletedRef.current = nowCompleted;
    });

    React.useEffect(() => {
      return () => {
        if (animFrameRef.current && typeof cancelAnimationFrame === 'function') {
          cancelAnimationFrame(animFrameRef.current);
        }
        if (rafViewRef.current && typeof cancelAnimationFrame === 'function') {
          cancelAnimationFrame(rafViewRef.current);
        }
      };
    }, []);

    // Compute statuses for all nodes
    const statusMap = {};
    let completedCount = 0;
    for (const n of allNodes) {
      const st = pptGetNodeStatus(n, reforms, nodeMap);
      statusMap[n.id] = st;
      if (st.status === 'completed') completedCount += 1;
    }

    const focusId = hoveredId || selectedId;
    const focusAncestors = pptCollectAncestors(focusId, nodeMap);
    const focusDescendants = pptCollectDescendants(focusId, childrenMap);

    const visibleNodeIds = new Set();
    for (const n of allNodes) {
      const st = statusMap[n.id]?.status;
      if (!onlySprouted) {
        visibleNodeIds.add(n.id);
      } else if (st === 'completed' || st === 'active' || st === 'unlocked' || n.id === selectedId || n.isCustom) {
        visibleNodeIds.add(n.id);
      }
    }

    const isInActiveBranch = node => activeBranch === 'all' || node.branch === activeBranch;

    const handleSwitchBranch = branchId => {
      setActiveBranch(branchId);
      safeSfx('scroll');
      const bMeta = PPT_BRANCH_MAP[branchId] || PPT_BRANCH_LIST[0];
      animateViewBoxTo(bMeta.focusBox);
      if (branchId !== 'all') {
        const branchNode =
          allNodes.find(n => n.branch === branchId && statusMap[n.id]?.status === 'unlocked') ||
          allNodes.find(n => n.branch === branchId);
        if (branchNode) {
          setInternalSelectedId(branchNode.id);
          if (typeof onSelectReform === 'function') onSelectReform(branchNode);
        }
      }
    };

    const handleZoom = factor => {
      const cur = viewBoxRef.current || viewBox;
      const cx = cur.x + cur.w / 2;
      const cy = cur.y + cur.h / 2;
      const nw = Math.max(360, Math.min(1180, cur.w * factor));
      const nh = Math.max(220, Math.min(730, cur.h * factor));
      setViewBox({
        x: Math.max(-60, Math.min(PPT_CANVAS_W - nw + 60, cx - nw / 2)),
        y: Math.max(-40, Math.min(PPT_CANVAS_H - nh + 40, cy - nh / 2)),
        w: nw,
        h: nh,
      });
    };

    React.useEffect(() => {
      const el = stageRef.current;
      if (!el || typeof el.addEventListener !== 'function') return;
      const onWheel = e => {
        if (!e || typeof e.deltaY !== 'number') return;
        if (e.cancelable && typeof e.preventDefault === 'function') e.preventDefault();
        handleZoom(e.deltaY > 0 ? 1.12 : 0.89);
      };
      el.addEventListener('wheel', onWheel, { passive: false });
      return () => el.removeEventListener('wheel', onWheel);
    }, []);

    const syncSvgViewBoxDom = vb => {
      const svgEl = svgRef.current;
      if (svgEl && typeof svgEl.setAttribute === 'function') {
        svgEl.setAttribute('viewBox', `${vb.x.toFixed(1)} ${vb.y.toFixed(1)} ${vb.w.toFixed(1)} ${vb.h.toFixed(1)}`);
      }
    };

    const scheduleViewBoxCommit = (nextVb, immediate = false) => {
      viewBoxRef.current = nextVb;
      syncSvgViewBoxDom(nextVb);
      if (immediate || typeof requestAnimationFrame !== 'function') {
        if (rafViewRef.current && typeof cancelAnimationFrame === 'function') {
          cancelAnimationFrame(rafViewRef.current);
          rafViewRef.current = 0;
        }
        setViewBox(nextVb);
        return;
      }
      if (rafViewRef.current) return;
      rafViewRef.current = requestAnimationFrame(() => {
        rafViewRef.current = 0;
        setViewBox(viewBoxRef.current);
      });
    };

    const handlePointerDown = e => {
      if (e.button !== undefined && e.button !== 0) return;
      if (e.target && e.target.closest && e.target.closest('.ppt-node-group')) return;
      const pid = e.pointerId ?? 1;
      const cx = e.clientX ?? 0;
      const cy = e.clientY ?? 0;
      pointersRef.current.set(pid, { x: cx, y: cy });
      if (pointersRef.current.size === 2) {
        const pts = Array.from(pointersRef.current.values());
        const startDist = Math.max(12, Math.hypot(pts[1].x - pts[0].x, pts[1].y - pts[0].y));
        const cur = viewBoxRef.current;
        pinchRef.current = {
          startDist,
          startW: cur.w,
          startH: cur.h,
          lastMidX: (pts[0].x + pts[1].x) * 0.5,
          lastMidY: (pts[0].y + pts[1].y) * 0.5,
        };
        if (!isDraggingStage) setIsDraggingStage(true);
        return;
      }
      pinchRef.current = null;
      const cur = viewBoxRef.current;
      dragRef.current = { pointerId: pid, x: cx, y: cy, vx: cur.x, vy: cur.y, moved: false };
    };

    const handlePointerMove = e => {
      const pid = e.pointerId ?? 1;
      const cx = e.clientX ?? 0;
      const cy = e.clientY ?? 0;
      if (pointersRef.current.has(pid)) {
        pointersRef.current.set(pid, { x: cx, y: cy });
      }
      const rect = e.currentTarget?.getBoundingClientRect ? e.currentTarget.getBoundingClientRect() : { width: 800, height: 500 };

      if (pointersRef.current.size >= 2 && pinchRef.current) {
        const pts = Array.from(pointersRef.current.values());
        const dist = Math.max(12, Math.hypot(pts[1].x - pts[0].x, pts[1].y - pts[0].y));
        const midX = (pts[0].x + pts[1].x) * 0.5;
        const midY = (pts[0].y + pts[1].y) * 0.5;
        const p = pinchRef.current;
        const invZoomFactor = p.startDist / dist;
        const nw = Math.max(360, Math.min(1180, p.startW * invZoomFactor));
        const nh = Math.max(220, Math.min(730, p.startH * invZoomFactor));
        const cur = viewBoxRef.current;
        const relX = rect.width > 0 ? (midX - (rect.left || 0)) / rect.width : 0.5;
        const relY = rect.height > 0 ? (midY - (rect.top || 0)) / rect.height : 0.5;
        const panDx = ((midX - p.lastMidX) / Math.max(1, rect.width)) * cur.w;
        const panDy = ((midY - p.lastMidY) / Math.max(1, rect.height)) * cur.h;
        const anchorX = cur.x - panDx + relX * cur.w;
        const anchorY = cur.y - panDy + relY * cur.h;
        p.lastMidX = midX;
        p.lastMidY = midY;
        scheduleViewBoxCommit({
          x: Math.max(-100, Math.min(PPT_CANVAS_W - nw + 100, anchorX - relX * nw)),
          y: Math.max(-60, Math.min(PPT_CANVAS_H - nh + 60, anchorY - relY * nh)),
          w: nw,
          h: nh,
        }, false);
        return;
      }

      if (!dragRef.current || (dragRef.current.pointerId !== null && dragRef.current.pointerId !== pid)) return;
      if (!dragRef.current.moved && Math.hypot(cx - dragRef.current.x, cy - dragRef.current.y) >= 5) {
        dragRef.current.moved = true;
        if (!isDraggingStage) setIsDraggingStage(true);
      }
      const cur = viewBoxRef.current;
      const scaleX = cur.w / Math.max(1, rect.width);
      const scaleY = cur.h / Math.max(1, rect.height);
      const dx = (cx - dragRef.current.x) * scaleX;
      const dy = (cy - dragRef.current.y) * scaleY;
      scheduleViewBoxCommit({
        x: Math.max(-100, Math.min(PPT_CANVAS_W - cur.w + 100, dragRef.current.vx - dx)),
        y: Math.max(-60, Math.min(PPT_CANVAS_H - cur.h + 60, dragRef.current.vy - dy)),
        w: cur.w,
        h: cur.h,
      }, false);
    };

    const handlePointerUp = e => {
      if (e?.type === 'pointerleave' && e?.pointerType && e.pointerType !== 'mouse') {
        return;
      }
      const pid = e?.pointerId ?? dragRef.current?.pointerId;
      if (pid !== null && pid !== undefined) {
        pointersRef.current.delete(pid);
      } else {
        pointersRef.current.clear();
      }
      if (pointersRef.current.size === 1) {
        const [[remId, remPt]] = Array.from(pointersRef.current.entries());
        const cur = viewBoxRef.current;
        pinchRef.current = null;
        dragRef.current = { pointerId: remId, x: remPt.x, y: remPt.y, vx: cur.x, vy: cur.y, moved: true };
        return;
      }
      if (pointersRef.current.size === 0) {
        pinchRef.current = null;
        const hadDrag = Boolean(dragRef.current || isDraggingStage);
        dragRef.current = null;
        if (isDraggingStage) setIsDraggingStage(false);
        if (hadDrag) scheduleViewBoxCommit(viewBoxRef.current, true);
      }
    };

    const handleSelectNode = node => {
      setInternalSelectedId(node.id);
      setDetailCollapsed(false);
      setSproutOpen(false);
      const stInfo = statusMap[node.id];
      const st = stInfo?.status;
      spawnBurst(node, st === 'completed' ? 'big' : 'normal');
      safeSfx(st === 'completed' || st === 'active' ? 'bloom' : 'bell');
      if (typeof onSelectReform === 'function') {
        onSelectReform({
          ...node,
          missingParentNames: stInfo?.missingParents || [],
        });
      }
    };

    const handleLaunch = node => {
      if (!node || busy) return;
      spawnBurst(node, 'big');
      safeSfx('bloom');
      safeSeal(node.shortName || node.name);
      if (typeof onLaunchReform === 'function') {
        onLaunchReform(node.id, node);
        return;
      }
      if (typeof onIntent === 'function') {
        onIntent(
          {
            kind: 'EXECUTE_OPS',
            payload: { ops: [{ type: 'START_REFORM', reformId: node.id }] },
          },
          { sfx: 'seal' }
        );
      }
    };

    const handleSubmitSprout = () => {
      const prompt = sproutText.trim();
      if (!prompt || !selectedNode || busy) return;
      safeSfx('brush');
      spawnBurst(selectedNode, 'big');
      safeSeal('御笔续枝');
      const payload = {
        parentId: selectedNode.id,
        parentName: selectedNode.name,
        branch: selectedNode.branch,
        ideaText: prompt,
        prompt,
      };
      if (typeof onSproutAiReform === 'function') {
        onSproutAiReform(payload);
      } else if (typeof onIntent === 'function') {
        onIntent({ kind: 'SPROUT_AI_REFORM', payload }, { sfx: 'bloom' });
      }
      setSproutText('');
      setSproutOpen(false);
    };

    // Build unique mutual exclusion pairs for dashed withered-branch rendering
    const exclPairs = [];
    const seenPairs = new Set();
    for (const n of allNodes) {
      for (const exId of n.exclusiveWith || []) {
        const key = n.id < exId ? `${n.id}::${exId}` : `${exId}::${n.id}`;
        if (!seenPairs.has(key) && nodeMap[exId] && visibleNodeIds.has(n.id) && visibleNodeIds.has(exId)) {
          seenPairs.add(key);
          exclPairs.push([n, nodeMap[exId]]);
        }
      }
    }

    const selStatusInfo = selectedNode ? statusMap[selectedNode.id] : { status: 'locked', progress: 0, missingParents: [], excludedBy: null };
    const selBranchMeta = PPT_BRANCH_MAP[selectedNode?.branch] || PPT_BRANCH_LIST[0];
    const quickIdeas = PPT_QUICK_SPROUT_IDEAS[selectedNode?.branch] || PPT_QUICK_SPROUT_IDEAS.fiscal;

    const statChips = [];
    if (selectedNode) {
      if (selectedNode.monthlySilverDelta) {
        const sign = selectedNode.monthlySilverDelta > 0 ? '+' : '';
        statChips.push({ label: `月银 ${sign}${(selectedNode.monthlySilverDelta / 10000).toFixed(1)}万`, good: selectedNode.monthlySilverDelta > 0 });
      }
      if (selectedNode.taxEfficiencyDelta) {
        statChips.push({ label: `赋效 +${Math.round(selectedNode.taxEfficiencyDelta * 100)}%`, good: selectedNode.taxEfficiencyDelta > 0 });
      }
      if (selectedNode.corruptionDelta) {
        const sign = selectedNode.corruptionDelta > 0 ? '+' : '';
        statChips.push({ label: `贪腐 ${sign}${selectedNode.corruptionDelta}`, good: selectedNode.corruptionDelta < 0 });
      }
      if (selectedNode.execRateDelta) {
        const sign = selectedNode.execRateDelta > 0 ? '+' : '';
        statChips.push({ label: `执行度 ${sign}${Math.round(selectedNode.execRateDelta * 100)}%`, good: selectedNode.execRateDelta > 0 });
      }
      if (selectedNode.militaryBoost) {
        const sign = selectedNode.militaryBoost > 0 ? '+' : '';
        statChips.push({ label: `军威 ${sign}${selectedNode.militaryBoost}`, good: selectedNode.militaryBoost > 0 });
      }
    }

    return h(
      'div',
      { className: 'ppt-root', 'aria-label': '宋明水墨梅树国策科技树' },
      h('style', null, PPT_STYLE_CSS),
      h('div', { className: 'ppt-bg-art' }),
      h('div', { className: 'ppt-paper-wash' }),

      // Top Branch Navigation & Controls
      h(
        'div',
        { className: 'ppt-topbar' },
        h(
          'div',
          { className: 'ppt-tabs', role: 'tablist', 'aria-label': '国策主干分支' },
          PPT_BRANCH_LIST.map(b =>
            h(
              'button',
              {
                key: b.id,
                type: 'button',
                role: 'tab',
                'aria-selected': activeBranch === b.id,
                className: `ppt-tab-btn${activeBranch === b.id ? ' active' : ''}`,
                onClick: () => handleSwitchBranch(b.id),
              },
              b.name
            )
          )
        ),
        h(
          'div',
          { className: 'ppt-tools' },
          h('span', { className: 'ppt-count-pill' }, `盛放 ${completedCount}/${allNodes.length}`),
          h(
            'button',
            {
              type: 'button',
              className: 'ppt-tool-btn',
              title: onlySprouted ? '展尽全部远景分枝' : '仅看已萌芽与盛放枝干',
              onClick: () => {
                safeSfx('click');
                setOnlySprouted(v => !v);
              },
            },
            onlySprouted ? '展全枝' : '收远景'
          ),
          h('button', { type: 'button', className: 'ppt-tool-btn', title: '放大梅谱', onClick: () => handleZoom(0.84) }, '＋'),
          h('button', { type: 'button', className: 'ppt-tool-btn', title: '缩小梅谱', onClick: () => handleZoom(1.18) }, '－'),
          h(
            'button',
            {
              type: 'button',
              className: 'ppt-tool-btn',
              title: '复位全览',
              onClick: () => handleSwitchBranch('all'),
            },
            '复位'
          )
        )
      ),

      // Interactive SVG Tree Canvas
      h(
        'div',
        {
          ref: stageRef,
          className: `ppt-canvas-stage${isDraggingStage ? ' dragging' : ''}`,
          onPointerDown: handlePointerDown,
          onPointerMove: handlePointerMove,
          onPointerUp: handlePointerUp,
          onPointerCancel: handlePointerUp,
          onPointerLeave: handlePointerUp,
        },
        h(
          'svg',
          {
            ref: svgRef,
            className: 'ppt-svg',
            viewBox: `${viewBox.x.toFixed(1)} ${viewBox.y.toFixed(1)} ${viewBox.w.toFixed(1)} ${viewBox.h.toFixed(1)}`,
            preserveAspectRatio: 'xMidYMid meet',
          },
          h(
            'defs',
            null,
            // Lightweight raw-Xuan paper ink-bleed filters (飞白枯笔 & 生宣洇墨)
            h(
              'filter',
              { id: 'ppt-ink-bleed-branch', x: '-15%', y: '-15%', width: '130%', height: '130%' },
              h('feTurbulence', { type: 'fractalNoise', baseFrequency: '0.032', numOctaves: '2', seed: '7', result: 'noise' }),
              h('feDisplacementMap', { in: 'SourceGraphic', in2: 'noise', scale: '2.8', xChannelSelector: 'R', yChannelSelector: 'G' })
            ),
            h(
              'filter',
              { id: 'ppt-ink-bleed-petal', x: '-35%', y: '-35%', width: '170%', height: '170%' },
              h('feTurbulence', { type: 'fractalNoise', baseFrequency: '0.056', numOctaves: '2', seed: '13', result: 'pnoise' }),
              h('feDisplacementMap', { in: 'SourceGraphic', in2: 'pnoise', scale: '3.2', xChannelSelector: 'R', yChannelSelector: 'G', result: 'warped' }),
              h('feGaussianBlur', { in: 'warped', stdDeviation: '0.4' })
            ),
            h(
              'radialGradient',
              { id: 'ppt-halo-crimson' },
              h('stop', { offset: '0%', stopColor: 'rgba(176, 36, 26, 0.36)' }),
              h('stop', { offset: '56%', stopColor: 'rgba(218, 128, 96, 0.16)' }),
              h('stop', { offset: '100%', stopColor: 'rgba(186, 42, 32, 0)' })
            ),
            h(
              'radialGradient',
              { id: 'ppt-halo-amber' },
              h('stop', { offset: '0%', stopColor: 'rgba(222, 148, 44, 0.42)' }),
              h('stop', { offset: '100%', stopColor: 'rgba(222, 148, 44, 0)' })
            ),
            h(
              'radialGradient',
              { id: 'ppt-halo-gold' },
              h('stop', { offset: '0%', stopColor: 'rgba(212, 166, 72, 0.44)' }),
              h('stop', { offset: '100%', stopColor: 'rgba(212, 166, 72, 0)' })
            ),
            h(
              'radialGradient',
              { id: 'ppt-halo-jade' },
              h('stop', { offset: '0%', stopColor: 'rgba(46, 124, 104, 0.38)' }),
              h('stop', { offset: '100%', stopColor: 'rgba(46, 124, 104, 0)' })
            ),
            // 3-layer ink-wash bloom expansion gradients (淡绯 -> 朱砂 -> 浓墨花心)
            h(
              'radialGradient',
              { id: 'ppt-wash-outer' },
              h('stop', { offset: '0%', stopColor: 'rgba(232, 152, 138, 0.12)' }),
              h('stop', { offset: '62%', stopColor: 'rgba(224, 132, 118, 0.34)' }),
              h('stop', { offset: '100%', stopColor: 'rgba(224, 132, 118, 0)' })
            ),
            h(
              'radialGradient',
              { id: 'ppt-wash-cinnabar' },
              h('stop', { offset: '0%', stopColor: 'rgba(182, 38, 28, 0.22)' }),
              h('stop', { offset: '58%', stopColor: 'rgba(166, 30, 22, 0.46)' }),
              h('stop', { offset: '100%', stopColor: 'rgba(166, 30, 22, 0)' })
            ),
            h(
              'radialGradient',
              { id: 'ppt-wash-core' },
              h('stop', { offset: '0%', stopColor: 'rgba(48, 16, 12, 0.68)' }),
              h('stop', { offset: '60%', stopColor: 'rgba(92, 22, 16, 0.36)' }),
              h('stop', { offset: '100%', stopColor: 'rgba(92, 22, 16, 0)' })
            )
          ),

          // Distant misty Song-Ming mountain wash & subtle poetic calligraphy seal (negative space harmony)
          h(
            'g',
            { pointerEvents: 'none', opacity: 0.22 },
            h('path', {
              d: 'M 0 568 Q 160 492, 330 532 T 660 498 T 1000 540 L 1000 620 L 0 620 Z',
              fill: 'rgba(136, 122, 102, 0.34)',
            }),
            h('path', {
              d: 'M 420 620 Q 590 546, 780 572 T 1000 548 L 1000 620 Z',
              fill: 'rgba(108, 96, 80, 0.22)',
            }),
            // Subtle Song-Ming colophon inscription in serene upper-right sky
            h(
              'text',
              {
                x: 964,
                y: 122,
                fontSize: 12.5,
                fill: '#46382A',
                style: { writingMode: 'vertical-rl', letterSpacing: '0.26em' },
              },
              '宣德墨梅国策谱'
            ),
            h('rect', { x: 954, y: 248, width: 17, height: 17, rx: 1.5, fill: 'none', stroke: '#9E221B', strokeWidth: 1.2, opacity: 0.72 }),
            h('text', { x: 962.5, y: 260, textAnchor: 'middle', fontSize: 9.5, fontWeight: 700, fill: '#9E221B', opacity: 0.78 }, '御')
          ),

          // 100% Pure-SVG Wang Mian Ancient Gnarled Plum Trunk & Artistic Extending Bare Shoots (焦墨老梅干)
          h(
            'g',
            { className: liteGpu ? undefined : 'ppt-ink-multiply', filter: liteGpu ? undefined : 'url(#ppt-ink-bleed-branch)', pointerEvents: 'none' },
            PPT_TRUNK_LIMBS.map(limb => {
              const sampled = pptSamplePolylineCatmull(limb.pts, 6);
              const polyD = pptBuildTaperedPolygon(sampled, limb.r0, limb.r1, limb.seed);
              const innerD = pptBuildTaperedPolygon(sampled, limb.r0 * 0.42, limb.r1 * 0.36, limb.seed + 5);
              return h(
                'g',
                { key: limb.id },
                // Soft ink-wash soak edge
                h('path', { d: polyD, fill: '#2B2219', fillOpacity: limb.r0 >= 10 ? 0.88 : 0.64 }),
                // Dry-brush pale Xuan bark streak (飞白) on thick gnarled trunk
                limb.r0 >= 8
                  ? h('path', { d: innerD, fill: '#E8DCC6', fillOpacity: 0.16, transform: 'translate(-2, -1.5)' })
                  : null
              );
            }),
            // Wang Mian ink moss dots (点苔) along gnarled bark
            PPT_MOSS_DOTS.map((m, idx) =>
              h('ellipse', {
                key: `moss-${idx}`,
                cx: m.x,
                cy: m.y,
                rx: m.rx,
                ry: m.ry,
                transform: `rotate(${m.rot} ${m.x} ${m.y})`,
                fill: '#1A140F',
                fillOpacity: 0.78,
              })
            ),
            // Tiny decorative buds along outer extending shoots
            PPT_DECOR_BUDS.map((b, idx) =>
              h('circle', {
                key: `dbud-${idx}`,
                cx: b.x,
                cy: b.y,
                r: b.r,
                fill: b.blush ? '#B84A3E' : '#3C3025',
                fillOpacity: b.blush ? 0.62 : 0.56,
              })
            )
          ),

          // Organic Tapered Calligraphic Ink Plum Branches (Parent -> Child ARE the living plum boughs!)
          h(
            'g',
            { className: liteGpu ? undefined : 'ppt-ink-multiply', filter: liteGpu ? undefined : 'url(#ppt-ink-bleed-branch)' },
            allNodes.flatMap((child, idx) =>
              (child.parentIds || [])
                .map(pid => nodeMap[pid])
                .filter(parent => parent && visibleNodeIds.has(parent.id) && visibleNodeIds.has(child.id))
                .map((parent, pIdx) => {
                  const pStatus = statusMap[parent.id]?.status;
                  const cStatus = statusMap[child.id]?.status;
                  const isSecondaryLink = pIdx > 0;
                  const baseR0 = Math.max(2.0, (isSecondaryLink ? 3.2 : 6.4) - (child.tier || 0) * 0.95);
                  const baseR1 = Math.max(1.15, baseR0 * 0.58);
                  const { polyD, centerD } = pptBuildOrganicBranchShapes(
                    parent.treeX,
                    parent.treeY,
                    child.treeX,
                    child.treeY,
                    baseR0,
                    baseR1,
                    idx + pIdx * 5
                  );

                  const isDescendantEdge =
                    (focusId === parent.id && focusDescendants.has(child.id)) ||
                    (focusDescendants.has(parent.id) && focusDescendants.has(child.id));
                  const isOnFocusPath =
                    (focusId === child.id && focusAncestors.has(parent.id)) ||
                    (focusAncestors.has(child.id) && focusAncestors.has(parent.id)) ||
                    isDescendantEdge;

                  const dimmed = !isInActiveBranch(child) && !isInActiveBranch(parent) && !isOnFocusPath;
                  const isCompletedEdge = cStatus === 'completed' && pStatus === 'completed';
                  const isActiveTwig = pStatus === 'completed' && cStatus !== 'excluded';
                  const branchColor =
                    cStatus === 'excluded'
                      ? '#8A8074'
                      : isCompletedEdge
                        ? '#231611'
                        : isActiveTwig
                          ? '#2E2319'
                          : '#5E5245';
                  const branchOpacity =
                    cStatus === 'excluded'
                      ? 0.24
                      : isOnFocusPath
                        ? 0.92
                        : isCompletedEdge
                          ? 0.88
                          : isActiveTwig
                            ? 0.72
                            : isSecondaryLink
                              ? 0.22
                              : 0.36;

                  return h(
                    'g',
                    { key: `br-${parent.id}-${child.id}`, opacity: dimmed ? 0.14 : 1 },
                    // Filled organic variable-width calligraphic ink plum limb (NO ugly dashed flowchart lines!)
                    h('path', {
                      d: polyD,
                      fill: branchColor,
                      fillOpacity: branchOpacity,
                    }),
                    // Delicate living crimson-gold sap highlight ONLY along focused/completed ancestral lineage
                    isCompletedEdge || isOnFocusPath || child.isCustom
                      ? h('path', {
                          d: centerD,
                          fill: 'none',
                          stroke: child.isCustom ? '#2F8875' : isDescendantEdge ? '#C88928' : isOnFocusPath ? '#D69F3C' : '#9E3828',
                          strokeWidth: isOnFocusPath ? 1.85 : 1.05,
                          strokeLinecap: 'round',
                          className: isDescendantEdge ? 'ppt-sap-flow' : undefined,
                          opacity: isOnFocusPath ? 0.88 : 0.42,
                        })
                      : null
                  );
                })
            )
          ),

          // Mutual-Exclusion Subtle Crimson Silk Tie (whisper-thin, never clashes with ink branches)
          h(
            'g',
            { fill: 'none' },
            exclPairs.map(([a, b]) => {
              const mx = (a.treeX + b.treeX) / 2;
              const my = (a.treeY + b.treeY) / 2;
              const dimmed = activeBranch !== 'all' && a.branch !== activeBranch && b.branch !== activeBranch;
              const hoveredPair = focusId === a.id || focusId === b.id;
              return h(
                'g',
                { key: `ex-${a.id}-${b.id}`, opacity: dimmed ? 0.12 : hoveredPair ? 0.9 : 0.44 },
                h('path', {
                  d: `M ${a.treeX} ${a.treeY} Q ${mx + 14} ${my}, ${b.treeX} ${b.treeY}`,
                  stroke: '#9B342A',
                  strokeWidth: hoveredPair ? 1.35 : 0.95,
                  strokeDasharray: '3 4',
                }),
                h('rect', {
                  x: mx - 6,
                  y: my - 6.5,
                  width: 24,
                  height: 13,
                  rx: 6.5,
                  fill: 'rgba(248, 239, 224, 0.92)',
                  stroke: '#9E3228',
                  strokeWidth: 0.75,
                }),
                h(
                  'text',
                  {
                    x: mx + 6,
                    y: my + 3,
                    textAnchor: 'middle',
                    fontSize: 8,
                    fontWeight: 700,
                    fill: '#8E231B',
                  },
                  '互斥'
                )
              );
            })
          ),

          // Subtle Branch Watermark Calligraphy Labels integrated into scroll whitespace
          activeBranch === 'all'
            ? h(
                'g',
                { pointerEvents: 'none', opacity: 0.48 },
                h('text', { x: 46, y: 112, fontSize: 12.5, fontWeight: 700, fill: '#2B4A4C', letterSpacing: 2.5 }, '百官吏治'),
                h('text', { x: 46, y: 274, fontSize: 12.5, fontWeight: 700, fill: '#7B1E18', letterSpacing: 2.5 }, '户部赋役'),
                h('text', { x: 186, y: 454, fontSize: 12.5, fontWeight: 700, fill: '#865B1A', letterSpacing: 2.5 }, '商贸海疆'),
                h('text', { x: 256, y: 586, fontSize: 12.5, fontWeight: 700, fill: '#572D4B', letterSpacing: 2.5 }, '军工格物')
              )
            : null,

          // Nodes (29+ Interactive Plum Blossoms)
          allNodes
            .filter(n => visibleNodeIds.has(n.id))
            .map(node => {
              const stInfo = statusMap[node.id] || { status: 'locked', progress: 0 };
              const isSelected = node.id === selectedId;
              const isHovered = node.id === hoveredId;
              const isPathHit = focusAncestors.has(node.id) || focusDescendants.has(node.id);
              const dimmed = !isInActiveBranch(node) && !isSelected && !isPathHit;
              const displayLabel = node.shortName || node.name;
              const labelW = Math.max(48, displayLabel.length * 11.2 + 12);

              return h(
                'g',
                {
                  key: node.id,
                  className: 'ppt-node-group',
                  transform: `translate(${node.treeX}, ${node.treeY})`,
                  opacity: dimmed ? 0.22 : 1,
                  onClick: e => {
                    if (e && typeof e.stopPropagation === 'function') e.stopPropagation();
                    handleSelectNode(node);
                  },
                  onMouseEnter: () => setHoveredId(node.id),
                  onMouseLeave: () => setHoveredId(prev => (prev === node.id ? null : prev)),
                },
                h(
                  'g',
                  { className: 'ppt-node-scale' },
                  isSelected
                    ? h('circle', {
                        r: 25.5,
                        fill: 'none',
                        stroke: '#D99E30',
                        strokeWidth: 2.3,
                        opacity: 0.96,
                      })
                    : null,
                  h(PlumBlossomGlyph, {
                    status: stInfo.status,
                    progress: stInfo.progress,
                    isUltimate: Boolean(node.isUltimate),
                    isCustom: Boolean(node.isCustom),
                    hovered: isHovered || isSelected,
                    liteGpu,
                  })
                ),
                // Whisper-thin calligrapher mist tag beneath blossom (raw Xuan harmony)
                h('rect', {
                  className: 'ppt-node-label-bg',
                  x: (-labelW / 2).toFixed(1),
                  y: 22,
                  width: labelW.toFixed(1),
                  height: 16.5,
                  rx: 4,
                  fill: isSelected
                    ? 'rgba(252, 244, 226, 0.92)'
                    : stInfo.status === 'completed'
                      ? 'rgba(248, 239, 220, 0.78)'
                      : 'rgba(246, 238, 222, 0.64)',
                  stroke: isSelected
                    ? 'rgba(158, 34, 27, 0.8)'
                    : stInfo.status === 'completed'
                      ? 'rgba(158, 34, 27, 0.36)'
                      : 'rgba(112, 88, 56, 0.22)',
                  strokeWidth: isSelected ? 1.2 : 0.7,
                }),
                h(
                  'text',
                  {
                    y: 33.4,
                    textAnchor: 'middle',
                    fontSize: 10.2,
                    fontWeight: isSelected || stInfo.status === 'completed' ? 700 : 600,
                    fill: isSelected ? '#8E1D16' : stInfo.status === 'excluded' ? '#6D655E' : '#1E1712',
                    letterSpacing: 0.5,
                  },
                  displayLabel
                ),
                // Compact progress pill on active sprouting nodes
                stInfo.status === 'active'
                  ? h(
                      'text',
                      {
                        y: -25,
                        textAnchor: 'middle',
                        fontSize: 9.2,
                        fontWeight: 700,
                        fill: '#9C5810',
                      },
                      `${stInfo.progress}%`
                    )
                  : null
              );
            }),

          // Blossom Petal Burst & Ripple FX overlay on SVG coordinates
          h(PlumPetalBurstFx, { bursts })
        )
      ),

      // Subtle Legend when detail panel collapsed
      detailCollapsed || hideDetailPanel
        ? h(
            'div',
            { className: 'ppt-legend' },
            h('span', { style: { color: '#A3241C' } }, '● 朱梅盛放'),
            h('span', { style: { color: '#C17A22' } }, '◐ 抽芽推行'),
            h('span', { style: { color: '#8C6B2E' } }, '○ 金蕊待放'),
            h('span', { style: { color: '#6E665C' } }, '✕ 枯枝舍弃')
          )
        : null,

      // Floating Detail & AI Sprout Scroll
      hideDetailPanel
        ? null
        : detailCollapsed
          ? h(
              'button',
              {
                type: 'button',
                className: 'ppt-detail-peek',
                onClick: () => setDetailCollapsed(false),
              },
              `展开《${selectedNode?.name || '国策'}》详签`
            )
          : selectedNode
            ? h(
                'div',
                { className: 'ppt-detail-card', role: 'region', 'aria-label': `国策详签：${selectedNode.name}` },
                h(
                  'div',
                  { className: 'ppt-detail-head' },
                  h(
                    'div',
                    { className: 'ppt-detail-title' },
                    h('span', { className: 'ppt-detail-name' }, `《${selectedNode.name}》`),
                    h(
                      'span',
                      { className: 'ppt-badge ppt-badge-branch', style: { background: selBranchMeta.accent } },
                      `${selBranchMeta.name}·${PPT_TIER_LABELS[selectedNode.tier] || '分枝'}`
                    ),
                    h(
                      'span',
                      { className: `ppt-badge ppt-badge-status-${selStatusInfo.status}` },
                      pptBuildStatusLabel(selStatusInfo.status, selStatusInfo.progress)
                    ),
                    selectedNode.isCustom
                      ? h('span', { className: 'ppt-badge', style: { background: '#2C6A5E', color: '#FFF6DE' } }, '御笔续枝')
                      : null
                  ),
                  h(
                    'button',
                    {
                      type: 'button',
                      className: 'ppt-btn-collapse',
                      onClick: () => setDetailCollapsed(true),
                    },
                    '收起'
                  )
                ),
                selectedNode.poeticLine ? h('div', { className: 'ppt-poetic' }, `「${selectedNode.poeticLine}」`) : null,
                h('div', { className: 'ppt-effect' }, selectedNode.effectSummary || '兴利除弊，重振纲纪。'),
                h(
                  'div',
                  { className: 'ppt-stats-row' },
                  h('span', { className: 'ppt-stat-chip' }, `开局银：${pptFormatSilverWan(selectedNode.costSilver)}`),
                  selectedNode.durationMonths
                    ? h('span', { className: 'ppt-stat-chip' }, `历时：${selectedNode.durationMonths}月`)
                    : null,
                  statChips.map((chip, idx) =>
                    h(
                      'span',
                      { key: idx, className: `ppt-stat-chip ${chip.good ? 'good' : 'warn'}` },
                      chip.label
                    )
                  ),
                  (selectedNode.factionSupport || []).length > 0
                    ? h(
                        'span',
                        { className: 'ppt-stat-chip good' },
                        `支持：${selectedNode.factionSupport.map(f => data?.courtView?.factions?.[f]?.name || PPT_FACTION_LABELS[f] || f).join('、')}`
                      )
                    : null,
                  (selectedNode.factionOppose || []).length > 0
                    ? h(
                        'span',
                        { className: 'ppt-stat-chip warn' },
                        `反对：${selectedNode.factionOppose.map(f => data?.courtView?.factions?.[f]?.name || PPT_FACTION_LABELS[f] || f).join('、')}`
                      )
                    : null
                ),
                h(
                  'div',
                  { className: 'ppt-actions-row' },
                  h(
                    'span',
                    { style: { fontSize: '11px', color: selStatusInfo.status === 'excluded' ? '#8E1E17' : '#5D4C3A' } },
                    selStatusInfo.status === 'excluded'
                      ? `因已行互斥国策《${selStatusInfo.excludedBy}》，此枝枯萎`
                      : selStatusInfo.missingParents.length > 0
                        ? `前置需先完成：《${selStatusInfo.missingParents.join('》《')}》`
                        : selStatusInfo.status === 'completed'
                          ? '此枝已盛开，可续衍御笔新策'
                          : selStatusInfo.status === 'active'
                            ? '逐月结算中，梅花将渐次盛放'
                            : '前置已齐，颁诏即可抽芽开花'
                  ),
                  h(
                    'div',
                    { className: 'ppt-action-btns' },
                    h(
                      'button',
                      {
                        type: 'button',
                        className: 'ppt-btn-launch',
                        disabled: busy || selStatusInfo.status !== 'unlocked',
                        onClick: () => handleLaunch(selectedNode),
                      },
                      selStatusInfo.status === 'completed'
                        ? '已成祖制'
                        : selStatusInfo.status === 'active'
                          ? `推行中 ${selStatusInfo.progress}%`
                          : selStatusInfo.status === 'excluded'
                            ? '已因互斥舍弃'
                            : selStatusInfo.status === 'locked'
                              ? '前置未开'
                              : `颁行新法 · 盛放此枝`
                    ),
                    h(
                      'button',
                      {
                        type: 'button',
                        className: 'ppt-btn-sprout',
                        disabled: busy,
                        onClick: () => {
                          safeSfx('bell');
                          setSproutOpen(v => !v);
                        },
                      },
                      sproutOpen ? '收起续枝' : '御笔续枝 · 衍生新策'
                    )
                  )
                ),
                sproutOpen
                  ? h(
                      'div',
                      { className: 'ppt-sprout-box' },
                      h(
                        'div',
                        { style: { fontSize: '11px', color: '#6E4C1B', fontWeight: 700 } },
                        `自《${selectedNode.name}》抽出一道新枝（由 AI 拟定数值、诗句与影响）：`
                      ),
                      h(
                        'div',
                        { className: 'ppt-sprout-row' },
                        h('input', {
                          type: 'text',
                          className: 'ppt-sprout-input',
                          value: sproutText,
                          maxLength: 60,
                          placeholder: '如，准各县常平仓借种给灾户',
                          onChange: e => setSproutText(e.target.value),
                          onKeyDown: e => {
                            if (e.key === 'Enter') handleSubmitSprout();
                          },
                        }),
                        h(
                          'button',
                          {
                            type: 'button',
                            className: 'ppt-btn-launch',
                            disabled: busy || !sproutText.trim(),
                            onClick: handleSubmitSprout,
                          },
                          '钦定续枝'
                        )
                      ),
                      h(
                        'div',
                        { className: 'ppt-stats-row' },
                        quickIdeas.map(idea =>
                          h(
                            'button',
                            {
                              key: idea,
                              type: 'button',
                              className: 'ppt-quick-chip',
                              onClick: () => {
                                safeSfx('click');
                                setSproutText(idea);
                              },
                            },
                            idea
                          )
                        )
                      )
                    )
                  : null
              )
            : null
    );
  };
}
