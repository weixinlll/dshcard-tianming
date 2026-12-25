import {
  V4_SCREENS,
  createPlayerIntent,
  formatSilverWan,
  formatEraYearLabel,
  formatLunarMonth,
} from '../contracts.mjs';

/**
 * Layer 4a V4 Museum-Grade Inner Scrolls — Part 3:
 * - 07 暖阁召对 (bg_07_warm_pavilion.jpg · Sunlit Warm Pavilion + Ink-Brush Stage Box)
 * - 08 坤宁宫雪夜 (bg_08_kunning_snow.jpg · Snowfall + Consort Portrait + Celadon Jade Scroll)
 * - 09 九边烽火 (bg_09_frontier_war_scroll.jpg · Charred-Wood Commander Plaque + Chess Map + 4 Command Plaques)
 * - 10 大明实录 (bg_10_chronicle_desk.jpg · Vertical-rl Woodblock Book + Gilt Armillary Sphere + 6-Peak Strata Mountains)
 *
 * Strictly decoupled from Layer 1/2/3/4b. All top-level identifiers globally unique for build.mjs bundling.
 */

const HAREM_V4_RANK_TABS = Object.freeze([
  { rankId: 'empress', label: '皇后' },
  { rankId: 'imperial_noble_consort', label: '皇贵妃' },
  { rankId: 'consort', label: '四妃' },
  { rankId: 'concubine', label: '九嫔' },
]);

const WAR_V4_GARRISON_PINS = Object.freeze({
  shaanxi_three_borders: { x: 34.5, y: 50, short: '陕西三边', commanderTitle: '三边总制' },
  xuanda: { x: 50.5, y: 33, short: '宣大重镇', commanderTitle: '宣大总督' },
  liaodong: { x: 74.5, y: 37, short: '辽东宁锦', commanderTitle: '辽东督师' },
});

const CHRONICLE_V4_STRATA_PEAKS = Object.freeze([
  { id: 'gentry', label: '士绅', baseX: 26 },
  { id: 'yeoman', label: '自耕农', baseX: 66 },
  { id: 'merchant', label: '盐海商', baseX: 108 },
  { id: 'military_household', label: '军户', baseX: 152 },
  { id: 'vagrant', label: '流民', baseX: 194 },
  { id: 'royal_clan', label: '宗室', baseX: 234 },
]);

const CHRONICLE_V4_EVENT_LABELS = Object.freeze({
  MONTHLY_REVENUE_COLLECTED: '户部核收天下岁赋钱粮',
  MONTHLY_EXPENDITURE_SETTLED: '度支核销军饷宗禄正供',
  REFORM_STARTED: '钦定颁诏推行祖制变法',
  REFORM_COMPLETED: '新政毕功，载入大明会典',
  GARRISON_MUTINY_ERUPTED: '边镇积欠军饷，营伍哗变告警',
  ESTATE_CONFISCATED: '锦衣卫籍没贪墨私庄充饷',
  MINISTER_PUNISHED: '圣断申饬惩处朝臣',
  MINISTER_APPOINTED: '吏部铨叙诏授堂官新职',
  MEMORIAL_RESCRIPTED: '乾清宫御案朱批章奏',
  EDICT_QUEUED: '用宝颁降黄绫圣旨',
  EDICT_EXECUTED: '六科挂号督办诏令落地',
  GRAND_CANAL_DREDGED: '发夫挑浚京杭漕运水道',
  VAGRANTS_RESETTLED: '开仓招抚四境流民归农',
  FRONTIER_TRUCE_SIGNED: '许开马市羁縻塞外休兵',
  SEA_BAN_POLICY_CHANGED: '更定海禁市舶通商方略',
  CLAN_STIPEND_CURBED: '铁腕核减远支宗藩冗禄',
  IMPERIAL_HEIR_TUTORED: '开文华殿经筵教习皇嗣',
  DYNASTIC_STRESS_CRITICAL: '四海民力困顿，天命气数告警',
});

const PALACE_WAR_CSS = `
/* ========== 07 暖阁召对 ========== */
.tm07-root {
  position: relative;
  width: 100%;
  height: 100vh;
  min-height: 640px;
  overflow: hidden;
  background: #1B1510;
  color: #F4E9D5;
  font-family: var(--tm-serif, "Noto Serif SC", "Songti SC", serif);
}
.tm07-top-left {
  position: absolute;
  top: 18px;
  left: 24px;
  z-index: 28;
  display: flex;
  align-items: center;
  gap: 10px;
}
.tm07-plaque {
  padding: 7px 18px;
  background: rgba(20, 16, 12, 0.86);
  border: 1.5px solid #B8954F;
  box-shadow: inset 0 0 0 1px rgba(240, 212, 152, 0.2), 0 6px 18px rgba(0, 0, 0, 0.52);
  color: #EFE0BE;
  font-size: 16px;
  font-weight: 700;
  letter-spacing: 0.16em;
}
.tm07-bamboo-toggle {
  font-family: inherit;
  font-size: 12.5px;
  font-weight: 700;
  letter-spacing: 0.12em;
  padding: 7px 13px;
  background: linear-gradient(180deg, #2D4D47 0%, #1C3430 100%);
  color: #EDF6F2;
  border: 1px solid #96B59E;
  cursor: pointer;
  box-shadow: 0 4px 12px rgba(0, 0, 0, 0.45);
}
.tm07-bamboo-drawer {
  position: absolute;
  top: 64px;
  left: 24px;
  z-index: 36;
  width: 280px;
  max-height: 60vh;
  overflow-y: auto;
  background: rgba(22, 18, 14, 0.96);
  border: 1.5px solid #B8954F;
  box-shadow: 0 14px 36px rgba(0, 0, 0, 0.72);
  padding: 12px;
  display: flex;
  flex-direction: column;
  gap: 8px;
}
.tm07-drawer-tabs {
  display: grid;
  grid-template-columns: 1fr 1fr;
  gap: 6px;
}
.tm07-drawer-tab {
  font-family: inherit;
  font-size: 12px;
  padding: 5px;
  background: rgba(45, 38, 30, 0.9);
  color: #DDD0B8;
  border: 1px solid #6E5838;
  cursor: pointer;
}
.tm07-drawer-tab.active {
  background: #9E221B;
  color: #FFF5E6;
  border-color: #E7C278;
}
.tm07-slip-item {
  text-align: left;
  font-family: inherit;
  font-size: 13px;
  padding: 6px 10px;
  background: rgba(235, 224, 200, 0.1);
  color: #EFE3CC;
  border: 1px solid rgba(184, 149, 79, 0.32);
  border-left: 4px solid #3C7263;
  cursor: pointer;
}
.tm07-slip-item.active,
.tm07-slip-item:hover {
  background: rgba(158, 34, 27, 0.45);
  border-left-color: #E7C278;
}

/* Summoned Minister/Consort Palace Scroll Portrait Frame (harmonized with candlelit Warm Pavilion) */
.tm07-actor-stage {
  position: absolute;
  left: 10.5%;
  bottom: 196px;
  height: 58%;
  width: min(23vw, 292px);
  z-index: 12;
  pointer-events: none;
  display: flex;
  align-items: flex-end;
  justify-content: center;
}
.tm07-actor-frame {
  position: relative;
  width: 100%;
  height: 100%;
  border-radius: 6px;
  overflow: hidden;
  border: 1.5px solid rgba(196, 158, 86, 0.78);
  border-top: 10px solid #352417;
  border-bottom: 10px solid #2A1C12;
  box-shadow: 0 18px 44px rgba(0, 0, 0, 0.72), 0 0 26px rgba(184, 149, 79, 0.22);
  background: #241A12;
}
.tm07-actor-frame::after {
  content: "";
  position: absolute;
  inset: 0;
  pointer-events: none;
  box-shadow: inset 0 0 42px 14px rgba(28, 19, 12, 0.62), inset 0 0 0 3px rgba(212, 174, 96, 0.28);
  background: linear-gradient(180deg, rgba(28, 19, 12, 0.14) 0%, rgba(28, 19, 12, 0) 35%, rgba(20, 14, 10, 0.42) 100%);
}
.tm07-actor-frame img {
  width: 100%;
  height: 100%;
  object-fit: cover;
  object-position: center top;
  filter: brightness(0.86) sepia(0.22) contrast(1.06);
  display: block;
}

/* History Popover */
.tm07-history-pop {
  position: absolute;
  left: 5%;
  right: 5%;
  bottom: 204px;
  max-height: 44vh;
  overflow-y: auto;
  z-index: 34;
  background: rgba(20, 16, 12, 0.94);
  border: 1.5px solid #B8954F;
  padding: 14px 18px;
  box-shadow: 0 16px 40px rgba(0, 0, 0, 0.78);
}

/* Bottom Translucent Black-Gold Xuan Stage Box (1:1 vs Concept Art 07) */
.tm07-dialogue-box {
  position: absolute;
  left: 4.5%;
  right: 4.5%;
  bottom: 16px;
  min-height: 166px;
  max-height: 192px;
  z-index: 26;
  background: rgba(16, 13, 10, 0.88);
  border: 1.5px solid rgba(184, 149, 79, 0.75);
  box-shadow: inset 0 0 0 3px rgba(16, 13, 10, 0.9), inset 0 0 0 4px rgba(184, 149, 79, 0.28), 0 14px 34px rgba(0, 0, 0, 0.72);
  padding: 14px 18px;
  display: grid;
  grid-template-columns: auto minmax(0, 1fr) minmax(240px, 310px);
  gap: 18px;
  align-items: stretch;
}
.tm07-vrole-tag {
  writing-mode: vertical-rl;
  text-orientation: upright;
  padding: 10px 8px;
  background: linear-gradient(180deg, #98221A 0%, #68130E 100%);
  border: 1.5px solid #DFB96E;
  color: #FFF4E4;
  font-size: 16px;
  font-weight: 700;
  letter-spacing: 0.22em;
  display: flex;
  align-items: center;
  justify-content: center;
}
.tm07-speech-col {
  display: flex;
  flex-direction: column;
  justify-content: space-between;
  gap: 8px;
  min-width: 0;
}
.tm07-speech-meta {
  display: flex;
  align-items: center;
  justify-content: space-between;
  font-size: 12.5px;
  color: #D8BE86;
  letter-spacing: 0.1em;
}
.tm07-speech-line {
  font-size: clamp(16px, 1.5vw, 20px);
  line-height: 1.62;
  color: #FAF2E3;
  letter-spacing: 0.06em;
  overflow-y: auto;
  max-height: 82px;
}
.tm07-ask-row {
  display: flex;
  gap: 8px;
  align-items: center;
}
.tm07-ask-input {
  flex: 1;
  background: rgba(244, 234, 214, 0.14);
  border: 1px solid rgba(198, 162, 92, 0.65);
  color: #FAF1DF;
  font-family: var(--tm-kaiti, "STKaiti", serif);
  font-size: 14px;
  padding: 5px 10px;
  outline: none;
}
.tm07-ask-input::placeholder {
  color: #D2C3A7;
}
.tm07-ask-btn {
  font-family: inherit;
  font-size: 12.5px;
  font-weight: 700;
  letter-spacing: 0.14em;
  padding: 5px 14px;
  background: #9E221B;
  color: #FFF4E4;
  border: 1px solid #E2BE72;
  cursor: pointer;
}
.tm07-ask-btn:disabled {
  opacity: 0.42;
  cursor: default;
}

/* 3 Ink-Brush Sweep Option Strips (Right side of Warm Pavilion Box) */
.tm07-brush-choices {
  display: flex;
  flex-direction: column;
  justify-content: center;
  gap: 8px;
}
.tm07-brush-strip {
  font-family: inherit;
  font-size: 13.5px;
  font-weight: 700;
  letter-spacing: 0.1em;
  text-align: left;
  padding: 8px 16px 8px 14px;
  color: #F4E6C8;
  background: linear-gradient(90deg, rgba(14, 12, 10, 0.96) 0%, rgba(36, 30, 24, 0.92) 78%, rgba(36, 30, 24, 0.25) 100%);
  border: 0;
  border-left: 3px solid #B8954F;
  clip-path: polygon(0 0, 96% 4%, 100% 50%, 94% 96%, 0 100%);
  cursor: pointer;
  white-space: nowrap;
  overflow: hidden;
  text-overflow: ellipsis;
  transition: transform 0.14s ease, border-color 0.14s ease;
}
.tm07-brush-strip:hover:enabled {
  transform: translateX(4px);
  border-left-color: #E7BC66;
  color: #FFF8EA;
}
.tm07-brush-strip.counsel {
  border-left-color: #E5B95B;
  background: linear-gradient(90deg, rgba(132, 27, 20, 0.95) 0%, rgba(86, 20, 15, 0.88) 78%, rgba(86, 20, 15, 0.25) 100%);
}
.tm07-brush-strip:disabled {
  opacity: 0.45;
  cursor: default;
}

/* ========== 08 坤宁宫雪夜·工笔后宫与玉牒长卷 ========== */
.tm08-root {
  position: relative;
  width: 100%;
  height: 100vh;
  min-height: 640px;
  overflow: hidden;
  background: linear-gradient(180deg, #16212C 0%, #243342 100%);
  font-family: var(--tm-serif, "Noto Serif SC", "Songti SC", serif);
}
.tm08-consort-figure {
  position: absolute;
  left: 11%;
  bottom: 0;
  height: 78%;
  width: min(35vw, 430px);
  z-index: 12;
  pointer-events: none;
  display: flex;
  align-items: flex-end;
  justify-content: center;
}
.tm08-consort-frame {
  position: relative;
  width: 100%;
  height: 100%;
  border-radius: 170px 170px 0 0;
  overflow: hidden;
  box-shadow: 0 0 38px rgba(10, 18, 28, 0.62);
  border: 1px solid rgba(215, 182, 112, 0.38);
  -webkit-mask-image: linear-gradient(to right, transparent 0%, black 10%, black 90%, transparent 100%);
  mask-image: linear-gradient(to right, transparent 0%, black 10%, black 90%, transparent 100%);
}
.tm08-consort-frame::after {
  content: "";
  position: absolute;
  inset: 0;
  pointer-events: none;
  box-shadow: inset 0 0 36px 10px rgba(14, 22, 32, 0.45);
}
.tm08-consort-frame img {
  width: 100%;
  height: 100%;
  object-fit: cover;
  object-position: center top;
  filter: brightness(0.96) contrast(1.04);
}

/* Celadon-Brocade Double-Roller Hanging Scroll (玉牒 · 后宫与外戚录 — Silk damask + carved jade rollers) */
.tm08-jade-scroll-wrap {
  position: absolute;
  right: 8.5%;
  top: 6.5%;
  bottom: 5.5%;
  width: min(41.5%, 540px);
  z-index: 18;
  display: flex;
  flex-direction: column;
}
.tm08-scroll-roller {
  height: 22px;
  flex: none;
  background: linear-gradient(180deg, #74988C 0%, #44665D 48%, #253B36 100%);
  border: 1.5px solid #C8A55C;
  border-radius: 11px;
  box-shadow: inset 0 1px 0 rgba(235, 248, 240, 0.32), 0 6px 16px rgba(0, 0, 0, 0.56);
  position: relative;
}
.tm08-scroll-roller::before,
.tm08-scroll-roller::after {
  content: "";
  position: absolute;
  top: 2px;
  bottom: 2px;
  width: 12px;
  border-radius: 6px;
  background: linear-gradient(180deg, #E6C77A, #947130);
}
.tm08-scroll-roller::before { left: 4px; }
.tm08-scroll-roller::after { right: 4px; }
.tm08-scroll-body {
  position: relative;
  flex: 1;
  min-height: 0;
  margin: 0 14px;
  background:
    repeating-linear-gradient(45deg, rgba(184, 149, 79, 0.055) 0 1px, transparent 1px 9px),
    repeating-linear-gradient(-45deg, rgba(184, 149, 79, 0.045) 0 1px, transparent 1px 9px),
    linear-gradient(180deg, #273E49 0%, #1C2F39 100%);
  border-left: 2px solid #C6A258;
  border-right: 2px solid #C6A258;
  padding: 12px 14px 12px 46px;
  display: flex;
  flex-direction: column;
  gap: 10px;
  box-shadow: 0 20px 44px rgba(0, 0, 0, 0.62), inset 0 0 28px rgba(10, 18, 24, 0.45);
}
.tm08-scroll-banner {
  align-self: center;
  padding: 5px 24px;
  background: linear-gradient(90deg, #CBB380 0%, #EFE2C4 22%, #EFE2C4 78%, #CBB380 100%);
  border: 1.5px solid #8E6E36;
  border-radius: 14px;
  color: #1D1712;
  font-size: clamp(16px, 1.5vw, 20px);
  font-weight: 700;
  letter-spacing: 0.18em;
}
.tm08-rank-rail {
  position: absolute;
  left: 6px;
  top: 62px;
  bottom: 24px;
  display: flex;
  flex-direction: column;
  justify-content: space-around;
  gap: 6px;
  z-index: 4;
}
.tm08-rank-tab {
  writing-mode: vertical-rl;
  text-orientation: upright;
  font-family: inherit;
  font-size: 13px;
  font-weight: 700;
  letter-spacing: 0.16em;
  padding: 10px 6px;
  background: linear-gradient(180deg, #324A53 0%, #1E3139 100%);
  color: #DFD0AE;
  border: 1.5px solid #C8A55C;
  border-radius: 12px;
  text-shadow: 0 1px 3px rgba(0, 0, 0, 0.7);
  cursor: pointer;
}
.tm08-rank-tab.active {
  background: linear-gradient(180deg, #F4E4BE 0%, #D4B26C 100%);
  color: #261A0E;
  border-color: #FFF2CC;
  text-shadow: none;
  box-shadow: 0 0 12px rgba(235, 198, 114, 0.65);
}
.tm08-rank-tab:disabled {
  opacity: 0.68;
  color: #D2C3A1;
  border-color: rgba(200, 165, 92, 0.62);
  cursor: default;
}

.tm08-xuan-inner {
  flex: 1;
  min-height: 0;
  background:
    repeating-linear-gradient(0deg, rgba(112, 88, 58, 0.04) 0 1px, transparent 1px 5px),
    repeating-linear-gradient(118deg, rgba(132, 104, 68, 0.03) 0 1px, transparent 1px 10px),
    radial-gradient(circle at 22% 18%, rgba(255, 250, 236, 0.55), transparent 56%),
    radial-gradient(circle at 84% 86%, rgba(138, 105, 62, 0.24), transparent 58%),
    linear-gradient(180deg, #EFE5D0 0%, #DFCEAF 100%);
  border: 1.5px solid #967B4C;
  box-shadow: inset 0 0 32px rgba(84, 58, 30, 0.24), inset 0 0 0 3px rgba(248, 240, 222, 0.65);
  padding: 14px 16px;
  color: #1F1914;
  display: flex;
  flex-direction: column;
  justify-content: space-between;
  gap: 8px;
  overflow-y: auto;
  scrollbar-width: none;
  -ms-overflow-style: none;
}
.tm08-xuan-inner::-webkit-scrollbar,
.tm07-speech-line::-webkit-scrollbar,
.tm07-history-pop::-webkit-scrollbar,
.tm07-bamboo-drawer::-webkit-scrollbar,
.tm10-vchronicle::-webkit-scrollbar {
  display: none;
}
.tm08-consort-title {
  font-size: clamp(18px, 1.75vw, 24px);
  font-weight: 700;
  letter-spacing: 0.14em;
  color: #1D1712;
  display: flex;
  align-items: center;
  gap: 10px;
}
.tm08-select-consort-btn {
  font-family: inherit;
  font-size: 11px;
  font-weight: 700;
  letter-spacing: 0.1em;
  padding: 3px 9px;
  color: #FFF4E2;
  background: linear-gradient(180deg, #B53328 0%, #7F1A13 100%);
  border: 1px solid #DFB96E;
  border-radius: 3px;
  box-shadow: inset 0 1px 0 rgba(255, 238, 200, 0.35), 0 2px 6px rgba(0, 0, 0, 0.25);
  cursor: pointer;
  white-space: nowrap;
  margin-left: auto;
  transition: transform 0.12s ease, filter 0.12s ease;
}
.tm08-select-consort-btn:hover:enabled {
  transform: translateY(-1px);
  filter: brightness(1.1);
}
.tm08-select-consort-btn:disabled {
  opacity: 0.45;
  cursor: default;
}
.tm08-kin-box {
  padding: 8px 10px;
  border: 2px solid #9E221B;
  box-shadow: inset 0 0 0 2px #EFE5D1, inset 0 0 0 3px rgba(158, 34, 27, 0.45);
  background: rgba(158, 34, 27, 0.05);
  font-size: 13px;
  line-height: 1.5;
  color: #361C16;
}
.tm08-heir-row {
  display: flex;
  align-items: center;
  justify-content: space-between;
  gap: 10px;
  flex-wrap: wrap;
}
.tm08-heir-medallions {
  display: flex;
  align-items: center;
  gap: 8px;
}
.tm08-heir-roundel {
  font-family: inherit;
  padding: 5px 10px;
  border-radius: 20px;
  background: radial-gradient(circle at 35% 30%, #F7EFE0, #D9C9AA);
  border: 1.5px solid #594A38;
  color: #1F1813;
  font-size: 12px;
  font-weight: 700;
  cursor: pointer;
}
.tm08-heir-roundel:hover:enabled {
  border-color: #9E221B;
  color: #9E221B;
}
.tm08-clan-strip {
  display: flex;
  align-items: center;
  justify-content: space-between;
  font-size: 12px;
  color: #544637;
  padding-top: 4px;
  border-top: 1px dashed rgba(94, 74, 52, 0.35);
}
.tm08-curb-seal {
  font-family: inherit;
  font-size: 11.5px;
  font-weight: 700;
  padding: 2px 9px;
  background: #9E221B;
  color: #FFF4E4;
  border: 1px solid #69140E;
  cursor: pointer;
}
.tm08-curb-seal:disabled {
  opacity: 0.4;
  cursor: default;
}
.tm08-btn-trio {
  display: grid;
  grid-template-columns: repeat(3, minmax(0, 1fr));
  gap: 9px;
}
.tm08-vintage-btn {
  font-family: inherit;
  font-size: 13.5px;
  font-weight: 700;
  letter-spacing: 0.12em;
  padding: 9px 6px;
  background: linear-gradient(180deg, #52736A 0%, #334F48 56%, #243A34 100%);
  color: #F6EFE0;
  border: 1.5px solid #C8A55C;
  box-shadow: inset 0 1px 0 rgba(255, 246, 222, 0.28), inset 0 -2px 4px rgba(10, 22, 18, 0.45), 0 3px 8px rgba(0, 0, 0, 0.26);
  border-radius: 4px;
  cursor: pointer;
  transition: transform 0.12s ease, filter 0.12s ease;
}
.tm08-vintage-btn.crimson {
  background: linear-gradient(180deg, #B32E24 0%, #841C14 58%, #63120C 100%);
}
.tm08-vintage-btn:hover:enabled {
  transform: translateY(-1px);
  filter: brightness(1.1);
}
.tm08-vintage-btn:active:enabled {
  transform: translateY(1px) scale(0.985);
}
.tm08-vintage-btn:disabled {
  opacity: 0.42;
  cursor: default;
}

/* ========== 09 九边烽火·狂草焦墨战卷与漕运金脉 ========== */
.tm09-root {
  position: relative;
  width: 100%;
  height: 100vh;
  min-height: 640px;
  overflow: hidden;
  background: #171513;
  font-family: var(--tm-serif, "Noto Serif SC", "Songti SC", serif);
}
.tm09-header-plaque {
  position: absolute;
  left: 11%;
  top: 13%;
  z-index: 22;
  padding: 9px 18px;
  background: rgba(24, 19, 14, 0.92);
  border: 1.5px solid #C5A055;
  box-shadow: inset 0 0 0 2px rgba(24, 19, 14, 0.9), inset 0 0 0 3px rgba(197, 160, 85, 0.35), 0 8px 20px rgba(0, 0, 0, 0.52);
  color: #F2E3C2;
}
.tm09-header-title {
  font-size: clamp(17px, 1.65vw, 22px);
  font-weight: 700;
  letter-spacing: 0.16em;
}
.tm09-header-sub {
  margin-top: 3px;
  font-size: 12.5px;
  color: #D8BE87;
  letter-spacing: 0.08em;
}

/* Hanging Charred-Wood Commander Plaque on Red Cord (1:1 vs Concept Art 09) */
.tm09-commander-cord {
  position: absolute;
  left: 16.5%;
  top: 23.5%;
  width: 3px;
  height: 44px;
  background: linear-gradient(180deg, #9E221B, #5C120D);
  z-index: 20;
}
.tm09-commander-plaque {
  position: absolute;
  left: 11.2%;
  top: 29.5%;
  width: clamp(134px, 11.5vw, 162px);
  z-index: 22;
  padding: 12px 10px 14px;
  background: linear-gradient(180deg, #3A2B20 0%, #241912 60%, #19110C 100%);
  border: 1.5px solid #8A6B3F;
  border-radius: 6px;
  box-shadow: 0 14px 32px rgba(0, 0, 0, 0.68), inset 0 0 0 2px rgba(20, 14, 10, 0.72);
  color: #EFE1C4;
  display: flex;
  flex-direction: column;
  align-items: center;
  gap: 8px;
}
.tm09-cmd-portrait {
  width: 100%;
  height: clamp(118px, 11vw, 148px);
  border: 1px solid #8F7248;
  overflow: hidden;
  background: #2C2119;
}
.tm09-cmd-portrait img {
  width: 100%;
  height: 100%;
  object-fit: cover;
  object-position: center top;
  filter: sepia(0.32) contrast(1.06);
}
.tm09-cmd-stats {
  width: 100%;
  display: flex;
  flex-direction: column;
  gap: 3px;
  font-size: 14px;
  font-weight: 700;
  letter-spacing: 0.14em;
  text-align: center;
}

/* Interactive Garrison Chess Pieces on the War Scroll */
.tm09-garrison-pin {
  position: absolute;
  transform: translate(-50%, -50%);
  z-index: 20;
  background: none;
  border: 0;
  padding: 0;
  cursor: pointer;
  display: flex;
  flex-direction: column;
  align-items: center;
  gap: 3px;
  font-family: inherit;
  transition: transform 0.16s ease;
}
.tm09-garrison-pin:hover {
  transform: translate(-50%, -50%) scale(1.1);
}
.tm09-chess-piece {
  width: 34px;
  height: 44px;
  filter: drop-shadow(0 6px 8px rgba(0, 0, 0, 0.58));
}
.tm09-pin-label {
  padding: 2px 9px;
  background: rgba(244, 234, 214, 0.92);
  border: 1.5px solid #4A3927;
  color: #1D1712;
  font-size: 13px;
  font-weight: 700;
  letter-spacing: 0.12em;
  white-space: nowrap;
}
.tm09-garrison-pin.selected .tm09-pin-label {
  background: #9E221B;
  color: #FFF5E6;
  border-color: #E8C574;
  box-shadow: 0 0 14px rgba(184, 41, 33, 0.65);
}

/* Northern Frontier Foreign Polities Strip & Canal Label */
.tm09-polity-strip {
  position: absolute;
  top: 13.5%;
  right: 17%;
  z-index: 22;
  display: flex;
  gap: 8px;
  flex-wrap: wrap;
}
.tm09-polity-tag {
  padding: 4px 10px;
  background: rgba(24, 19, 14, 0.86);
  border: 1px solid rgba(184, 149, 79, 0.6);
  color: #EAD8B4;
  font-size: 12px;
  letter-spacing: 0.08em;
}
.tm09-polity-tag.hostile {
  border-color: #C93A2B;
  color: #FFC6BE;
}
.tm09-canal-badge {
  position: absolute;
  left: 48%;
  top: 69%;
  transform: translate(-50%, -50%);
  z-index: 18;
  writing-mode: vertical-rl;
  text-orientation: upright;
  padding: 6px 5px;
  background: rgba(242, 232, 210, 0.86);
  border: 1px solid #967740;
  color: #3B2B17;
  font-size: 12px;
  font-weight: 700;
  letter-spacing: 0.12em;
  pointer-events: none;
}

/* Bottom 4 Vertical Engraved Dark-Gold Military Command Plaques (1:1 vs Concept Art 09) */
.tm09-command-bar {
  position: absolute;
  left: 50%;
  bottom: 18px;
  transform: translateX(-50%);
  z-index: 26;
  display: flex;
  align-items: flex-end;
  gap: 16px;
}
.tm09-cmd-tile {
  writing-mode: vertical-rl;
  text-orientation: upright;
  font-family: inherit;
  font-size: 16px;
  font-weight: 700;
  letter-spacing: 0.24em;
  padding: 16px 12px;
  background: linear-gradient(180deg, #2D261F 0%, #15120E 100%);
  color: #EED8A8;
  border: 2px solid #B8954F;
  border-radius: 18px;
  box-shadow: inset 0 0 0 2px #14110E, inset 0 0 0 3px rgba(212, 174, 96, 0.42), 0 10px 24px rgba(0, 0, 0, 0.72);
  cursor: pointer;
  transition: transform 0.15s ease, filter 0.15s ease;
}
.tm09-cmd-tile:hover:enabled {
  transform: translateY(-4px);
  filter: brightness(1.16);
  border-color: #F2D186;
}
.tm09-cmd-tile.primary {
  background: linear-gradient(180deg, #8F221A 0%, #57120D 100%);
  border-color: #E7C374;
  color: #FFF5E5;
}
.tm09-cmd-tile:disabled {
  opacity: 0.42;
  cursor: default;
}

/* ========== 10 大明实录·传世善本与泥金浑天仪轨 ========== */
.tm10-root {
  position: relative;
  width: 100%;
  height: 100vh;
  min-height: 640px;
  overflow: hidden;
  background: radial-gradient(ellipse at 50% 45%, #231D17 0%, #100D0B 100%);
  color: #1D1712;
  font-family: var(--tm-serif, "Noto Serif SC", "Songti SC", serif);
}

/* Book Spread aligned directly onto bg_10_chronicle_desk.jpg painted pages */
.tm10-book-spread {
  position: absolute;
  left: 27.6%;
  right: 27.6%;
  top: 18.6%;
  bottom: 18.6%;
  z-index: 16;
  display: grid;
  grid-template-columns: 1fr 1fr;
  gap: 2.2%;
}
.tm10-book-spread.fallback-paper {
  background: linear-gradient(180deg, #EDE2CD 0%, #DFCFAF 100%);
  border: 2px solid #2A221A;
  padding: 12px;
  box-shadow: 0 22px 46px rgba(0, 0, 0, 0.72);
}

/* Left Page: Vertical-RL Ming Woodblock Veritable Record (strictly inside ink border) */
.tm10-left-page {
  position: relative;
  height: 100%;
  min-height: 0;
  padding: 32px 14px 44px 28px;
  display: flex;
  justify-content: flex-end;
  overflow: hidden;
}
.tm10-vchronicle {
  writing-mode: vertical-rl;
  text-orientation: upright;
  height: 100%;
  max-height: 100%;
  width: 100%;
  overflow-x: auto;
  overflow-y: hidden;
  scrollbar-width: none;
  -ms-overflow-style: none;
  font-size: clamp(11.5px, 0.98vw, 14px);
  line-height: 1.76;
  letter-spacing: 0.1em;
  color: #1B1612;
  padding-bottom: 4px;
}
.tm10-vsection-head {
  font-weight: 700;
  font-size: clamp(12.5px, 1.08vw, 15.5px);
  color: #17120E;
  margin-left: 6px;
}
.tm10-vhistorian {
  color: #42261C;
  margin-left: 8px;
}
.tm10-spine-title {
  position: absolute;
  left: 8px;
  top: 22%;
  writing-mode: vertical-rl;
  text-orientation: upright;
  font-size: 12px;
  font-weight: 700;
  letter-spacing: 0.2em;
  color: #4D4032;
}
.tm10-collector-seals {
  position: absolute;
  left: 10px;
  bottom: 12px;
  display: flex;
  gap: 4px;
  pointer-events: none;
}
.tm10-mini-red-seal {
  width: 24px;
  height: 24px;
  border: 1.5px solid #A2221B;
  color: #A2221B;
  font-size: 9.5px;
  font-weight: 700;
  line-height: 1.05;
  display: grid;
  place-items: center;
  text-align: center;
}
.tm10-folio-pager {
  position: absolute;
  right: 12px;
  bottom: 12px;
  display: flex;
  align-items: center;
  gap: 6px;
  z-index: 6;
}
.tm10-page-btn {
  font-family: inherit;
  font-size: 11px;
  padding: 2px 7px;
  background: rgba(242, 232, 212, 0.92);
  border: 1px solid #6E593F;
  color: #2A2118;
  cursor: pointer;
}
.tm10-page-btn:disabled {
  opacity: 0.36;
  cursor: default;
}

/* Right Page: Upper Armillary Sphere + Lower Six-Strata Ink Mountains */
.tm10-right-page {
  position: relative;
  height: 100%;
  min-height: 0;
  padding: 12px 14px;
  display: grid;
  grid-template-rows: 52% 48%;
  overflow: hidden;
}
.tm10-right-half {
  position: relative;
  display: flex;
  flex-direction: column;
  align-items: center;
  justify-content: space-between;
  min-height: 0;
  padding: 2px 0;
}
.tm10-lower-head {
  width: 100%;
  display: flex;
  align-items: center;
  justify-content: space-between;
  gap: 6px;
  padding: 0 4px;
}
.tm10-diagram-title {
  font-size: clamp(12.5px, 1.08vw, 15px);
  font-weight: 700;
  letter-spacing: 0.14em;
  color: #1D1712;
  text-align: center;
  white-space: nowrap;
}
.tm10-resettle-seal {
  flex: none;
  font-family: inherit;
  font-size: 10.5px;
  font-weight: 700;
  letter-spacing: 0.08em;
  padding: 2px 8px;
  background: #9E221B;
  color: #FFF4E4;
  border: 1px solid #69140E;
  cursor: pointer;
  white-space: nowrap;
}
.tm10-resettle-seal:disabled {
  opacity: 0.4;
  cursor: default;
}

/* Right Desk Return Plaque (合卷归图 directly below carved dragon seal on bg_10) */
.tm10-close-book-btn {
  position: absolute;
  left: 81.5%;
  top: 60%;
  z-index: 30;
  font-family: inherit;
  font-size: 15px;
  font-weight: 700;
  letter-spacing: 0.2em;
  padding: 9px 18px;
  background: linear-gradient(180deg, #EFE4CE 0%, #D9C8A6 100%);
  color: #261A12;
  border: 2px solid #9E221B;
  box-shadow: inset 0 0 0 2px #EFE4CE, inset 0 0 0 3px rgba(158, 34, 27, 0.5), 0 8px 22px rgba(0, 0, 0, 0.65);
  cursor: pointer;
  white-space: nowrap;
  transition: transform 0.15s ease, background 0.15s ease;
}
.tm10-close-book-btn:hover {
  transform: translateY(-2px);
  background: #9E221B;
  color: #FFF5E6;
}
.tm10-verdict-btn {
  position: absolute;
  left: 81.5%;
  top: 68.5%;
  z-index: 30;
  font-family: inherit;
  font-size: 14px;
  font-weight: 700;
  letter-spacing: 0.18em;
  padding: 8px 16px;
  background: linear-gradient(180deg, #F0D99B 0%, #CBA455 60%, #A98135 100%);
  color: #24170B;
  border: 1.5px solid #F7E8BD;
  box-shadow: inset 0 1px 0 rgba(255, 250, 230, 0.65), 0 8px 20px rgba(0, 0, 0, 0.65);
  border-radius: 3px;
  cursor: pointer;
  white-space: nowrap;
  transition: transform 0.14s ease, filter 0.14s ease;
}
.tm10-verdict-btn:hover:enabled {
  transform: translateY(-2px);
  filter: brightness(1.08);
}
.tm10-verdict-btn:disabled {
  opacity: 0.45;
  cursor: default;
}
.tm10-verdict-slip {
  position: absolute;
  left: 16px;
  right: 16px;
  top: 12px;
  z-index: 12;
  padding: 8px 10px;
  background:
    repeating-linear-gradient(0deg, rgba(112, 82, 46, 0.04) 0 1px, transparent 1px 4px),
    linear-gradient(180deg, rgba(251, 245, 231, 0.96) 0%, rgba(235, 221, 193, 0.96) 100%);
  border: 1.5px solid #9E221B;
  box-shadow: inset 0 0 0 2px rgba(249, 241, 224, 0.8), inset 0 0 0 3px rgba(158, 34, 27, 0.42), 0 6px 18px rgba(32, 18, 10, 0.25);
  color: #241812;
  display: flex;
  flex-direction: column;
  gap: 4px;
}
.tm10-verdict-head {
  display: flex;
  align-items: center;
  justify-content: space-between;
  gap: 6px;
  font-size: 12px;
  font-weight: 700;
  color: #8F1E17;
  letter-spacing: 0.08em;
}
.tm10-verdict-tags {
  display: flex;
  flex-wrap: wrap;
  gap: 4px;
}
.tm10-verdict-tag {
  font-size: 10px;
  font-weight: 700;
  padding: 1px 5px;
  background: rgba(158, 34, 27, 0.1);
  border: 1px solid rgba(158, 34, 27, 0.35);
  color: #7D1B14;
}
.tm10-verdict-note {
  font-size: 11px;
  line-height: 1.48;
  color: #3A2C1E;
}

@media (max-width: 1080px) {
  .tm10-book-spread {
    left: 6%;
    right: 6%;
    top: 12%;
    bottom: 10%;
  }
  .tm10-close-book-btn {
    left: auto;
    right: 18px;
    top: 16px;
  }
  .tm07-dialogue-box {
    grid-template-columns: auto 1fr;
  }
  .tm07-brush-choices {
    grid-column: 1 / -1;
    flex-direction: row;
    flex-wrap: wrap;
  }
}
`;

export function createPalaceWarChronicleScreens({
  React,
  atmosphereFx = null,
  resolveAssetUrl = () => '',
  playSfx = () => {},
  triggerSealFx = () => {},
  resolvePortrait = () => 'portrait_elder_cabinet.jpg',
  renderReturnSeal,
  renderStatBar,
}) {
  const h = React.createElement;
  const SmokeFx = atmosphereFx?.IncenseSmokeOverlay || atmosphereFx?.IncenseSmokeFx || null;
  const SnowFx = atmosphereFx?.SnowfallOverlay || null;
  const BeaconFx = atmosphereFx?.BeaconFireMarker || null;

  function assetUrl(file, propResolver) {
    const fn = typeof propResolver === 'function' ? propResolver : resolveAssetUrl;
    return typeof fn === 'function' ? fn(file) || '' : '';
  }

  function sound(kind, propPlay) {
    const fn = typeof propPlay === 'function' ? propPlay : playSfx;
    if (typeof fn === 'function') fn(kind);
  }

  function sealFx(text, props) {
    const fn = props?.triggerSealFx || props?.onTriggerSeal || triggerSealFx;
    if (typeof fn === 'function') fn(text);
  }

  function goBackMap(props) {
    if (typeof props?.onReturnMap === 'function') {
      props.onReturnMap();
      return;
    }
    sound('scroll', props?.playSfx);
    props?.onNavigate?.(V4_SCREENS.INK_MAP);
  }

  function formatYearCn(y) {
    if (typeof formatEraYearLabel === 'function') return formatEraYearLabel(y);
    const n = Number(y) || 1;
    if (n === 1) return '元年';
    const cn = ['零', '一', '二', '三', '四', '五', '六', '七', '八', '九'];
    if (n < 10) return `${cn[n]}年`;
    return `${n}年`;
  }

  function formatClassicalReignDate(rawLabel, cal) {
    const src = String(rawLabel || '').trim();
    const matched = src.match(/^([^\d]+?)(\d+)年(\d+)月/);
    if (matched) {
      const era = matched[1];
      const yr = formatYearCn(Number(matched[2]));
      const mo = typeof formatLunarMonth === 'function' ? formatLunarMonth(Number(matched[3])) : `${matched[3]}月`;
      return `${era}${yr}·${mo}`;
    }
    if (src && !/\d/.test(src)) return src;
    const era = cal?.eraName || '崇祯';
    const yr = formatYearCn(cal?.eraYear || 1);
    const mo = typeof formatLunarMonth === 'function' ? formatLunarMonth(cal?.month || 11) : '仲冬';
    return `${era}${yr}·${mo}`;
  }

  function toChineseHighlight(hl) {
    if (hl?.payload?.summary) return hl.payload.summary;
    if (hl?.payload?.title) return `颁议《${hl.payload.title}》`;
    if (hl?.payload?.reformName) return `变法国策《${hl.payload.reformName}》`;
    if (hl?.payload?.ministerName && hl?.type === 'MINISTER_APPOINTED') {
      return `诏授${hl.payload.ministerName}任${hl.payload.officeTitle || '要职'}`;
    }
    return CHRONICLE_V4_EVENT_LABELS[hl?.type] || '朝堂百司按例循行庶政';
  }

  // =========================================================================
  // 07 暖阁召对·飞白泼墨光影舞台
  // =========================================================================
  function StageAudienceScreen(props) {
    const { data, busy, onIntent } = props;
    const focus = props.navContext || props.screenFocus || null;
    const ministers = Object.values(data?.courtView?.ministers || {});
    const consorts = Object.values(data?.haremView?.consorts || {});

    const initKind = focus?.subjectKind === 'consort' ? 'consort' : 'minister';
    const initId =
      focus?.subjectId || (initKind === 'consort' ? consorts[0]?.id : ministers[0]?.id) || '';

    const [subjectKind, setSubjectKind] = React.useState(initKind);
    const [subjectId, setSubjectId] = React.useState(initId);
    const [drawerOpen, setDrawerOpen] = React.useState(false);
    const [historyOpen, setHistoryOpen] = React.useState(false);
    const [askText, setAskText] = React.useState('');

    // Sync if navigated from 03 Court or 08 Harem with a specific focus target
    React.useEffect(() => {
      if (focus?.subjectId) {
        setSubjectKind(focus.subjectKind === 'consort' ? 'consort' : 'minister');
        setSubjectId(focus.subjectId);
      }
    }, [focus?.subjectKind, focus?.subjectId]);

    const pool = subjectKind === 'consort' ? consorts : ministers;
    const activeSubject = pool.find(p => p.id === subjectId) || pool[0] || null;
    const bgUrl = assetUrl('bg_07_warm_pavilion.jpg', props.resolveAssetUrl);
    const actorPortraitUrl = activeSubject ? assetUrl(resolvePortrait(activeSubject), props.resolveAssetUrl) : '';

    const lines = data?.chronicleView?.audienceLines || [];
    const subjectLines = activeSubject
      ? lines.filter(l => l.speaker && l.speaker.includes(activeSubject.name))
      : [];
    const latestLine = subjectLines.at(-1) || lines.at(-1) || null;
    const latestCounsel = latestLine?.suggestion && Array.isArray(latestLine.suggestion.ops) ? latestLine.suggestion : null;

    const cal = data?.calendar || { eraName: '崇祯', eraYear: 1, season: '冬' };
    const roleLabel = activeSubject?.officeTitle || activeSubject?.title || '廷臣';
    const hasHook =
      subjectKind === 'minister' &&
      activeSubject &&
      activeSubject.hookStrength !== 'none' &&
      !activeSubject.hookConsumed;

    const openingLine = activeSubject
      ? subjectKind === 'consort'
        ? `臣妾${activeSubject.name}恭请圣安。夜深寒重，陛下日理万机，还望珍重龙体。`
        : `臣${activeSubject.name}叩见陛下。今太仓度支吃紧、九边烽燧频仍，不知圣意欲先定何策？`
      : '文华殿暖阁香烟袅袅，请陛下宣召臣妃独对议政。';

    const askQuestion = async q => {
      const clean = String(q || '').trim();
      if (!clean || !activeSubject || busy) return;
      const ok = await onIntent(
        createPlayerIntent('AUDIENCE_SPEAK', {
          subjectKind,
          subjectId: activeSubject.id,
          text: clean,
        }),
        { sfx: 'brush' }
      );
      if (ok !== false) setAskText('');
    };

    return h(
      'section',
      { className: 'tm07-root tm-scene-stage', 'aria-label': '文华殿暖阁召对' },
      h('style', null, PALACE_WAR_CSS),
      h('div', {
        className: 'tm-v4-bg-plate',
        style: bgUrl ? { backgroundImage: `url("${bgUrl}")` } : undefined,
      }),
      SmokeFx
        ? h(SmokeFx, { position: 'pavilion', x: '47%', y: '26%', width: 130, height: 240 })
        : null,

      // Top-Left Minimal Plaque + Green-Headed Bamboo Tag Toggle
      h(
        'div',
        { className: 'tm07-top-left' },
        h('div', { className: 'tm07-plaque' }, `文华殿暖阁 · ${cal.eraName}${formatYearCn(cal.eraYear)}${cal.season || ''}`),
        h(
          'button',
          {
            type: 'button',
            className: 'tm07-bamboo-toggle',
            onClick: () => {
              sound('click', props.playSfx);
              setDrawerOpen(!drawerOpen);
            },
          },
          drawerOpen ? '收起绿头签' : '换召臣妃'
        )
      ),

      // Top-Right Carved Return Seal
      renderReturnSeal({ label: '返回舆图', variant: 'square', onClick: () => goBackMap(props) }),

      // Optional Floating Green-Headed Bamboo Slips Drawer (hidden by default!)
      drawerOpen
        ? h(
            'div',
            { className: 'tm07-bamboo-drawer' },
            h(
              'div',
              { className: 'tm07-drawer-tabs' },
              h(
                'button',
                {
                  type: 'button',
                  className: 'tm07-drawer-tab' + (subjectKind === 'minister' ? ' active' : ''),
                  onClick: () => {
                    sound('click', props.playSfx);
                    setSubjectKind('minister');
                    if (ministers[0]) setSubjectId(ministers[0].id);
                  },
                },
                '前朝臣工'
              ),
              h(
                'button',
                {
                  type: 'button',
                  className: 'tm07-drawer-tab' + (subjectKind === 'consort' ? ' active' : ''),
                  onClick: () => {
                    sound('click', props.playSfx);
                    setSubjectKind('consort');
                    if (consorts[0]) setSubjectId(consorts[0].id);
                  },
                },
                '内廷六宫'
              )
            ),
            pool.map(item =>
              h(
                'button',
                {
                  key: item.id,
                  type: 'button',
                  className: 'tm07-slip-item' + (activeSubject?.id === item.id ? ' active' : ''),
                  onClick: () => {
                    sound('scroll', props.playSfx);
                    setSubjectId(item.id);
                    setDrawerOpen(false);
                  },
                },
                `${item.name} · ${item.officeTitle || item.title || ''}`
              )
            )
          )
        : null,

      // Left Stage: Large Gongbi Character Portrait
      activeSubject
        ? h(
            'div',
            { className: 'tm07-actor-stage' },
            h(
              'div',
              { className: 'tm07-actor-frame' },
              actorPortraitUrl
                ? h('img', { src: actorPortraitUrl, alt: activeSubject.name })
                : h('div', { style: { height: '100%', display: 'grid', placeItems: 'center', fontSize: '24px' } }, activeSubject.name)
            )
          )
        : null,

      // Optional History Scroll Popover
      historyOpen
        ? h(
            'div',
            { className: 'tm07-history-pop' },
            h(
              'div',
              { style: { display: 'flex', justifyContent: 'space-between', marginBottom: '10px', color: '#E2C37E' } },
              h('strong', null, `暖阁起居注前文（共 ${lines.length} 节）`),
              h(
                'button',
                {
                  type: 'button',
                  className: 'tm07-drawer-tab',
                  onClick: () => setHistoryOpen(false),
                },
                '合卷'
              )
            ),
            lines.length === 0
              ? h('div', { style: { fontSize: '13px', color: '#BBAE95' } }, '今日尚无起居注奏对录。')
              : lines.map(ln =>
                  h(
                    'div',
                    {
                      key: ln.id,
                      style: {
                        padding: '6px 10px',
                        marginBottom: '6px',
                        borderLeft: '2px solid #B8954F',
                        fontSize: '13.5px',
                        lineHeight: 1.65,
                      },
                    },
                    ln.speaker ? h('strong', { style: { color: '#E8B86A' } }, `${ln.speaker}：`) : null,
                    h('span', null, ln.text)
                  )
                )
          )
        : null,

      // Bottom Translucent Black-Gold Xuan Dialogue Stage Box (1:1 vs Concept Art 07)
      h(
        'div',
        { className: 'tm07-dialogue-box' },
        h('div', { className: 'tm07-vrole-tag' }, roleLabel),

        h(
          'div',
          { className: 'tm07-speech-col' },
          h(
            'div',
            { className: 'tm07-speech-meta' },
            h(
              'span',
              null,
              activeSubject
                ? `${activeSubject.name}${latestLine?.emotion ? ` · ${latestLine.emotion}` : ''}`
                : '文华殿暖阁'
            ),
            h(
              'button',
              {
                type: 'button',
                className: 'tm07-drawer-tab',
                style: { padding: '2px 9px' },
                onClick: () => {
                  sound('scroll', props.playSfx);
                  setHistoryOpen(!historyOpen);
                },
              },
              historyOpen ? '收起前文' : `查看前文 (${lines.length})`
            )
          ),
          h('div', { className: 'tm07-speech-line' }, latestLine ? latestLine.text : openingLine),
          h(
            'div',
            { className: 'tm07-ask-row' },
            h('input', {
              type: 'text',
              className: 'tm07-ask-input',
              value: askText,
              disabled: busy || !activeSubject,
              placeholder: `向${activeSubject?.name || '臣妃'}御笔垂询军国大计或宫闱密事…`,
              'aria-label': '暖阁天子垂询',
              onChange: e => setAskText(e.target.value),
              onKeyDown: e => {
                if (e.key === 'Enter') askQuestion(askText);
              },
            }),
            h(
              'button',
              {
                type: 'button',
                className: 'tm07-ask-btn',
                disabled: busy || !askText.trim() || !activeSubject,
                onClick: () => askQuestion(askText),
              },
              busy ? '奏对中…' : '宣谕'
            )
          )
        ),

        // 3 Ink-Brush Stroke Option Strips on the right
        h(
          'div',
          { className: 'tm07-brush-choices' },
          latestCounsel
            ? h(
                'button',
                {
                  type: 'button',
                  className: 'tm07-brush-strip counsel',
                  disabled: busy,
                  title: latestCounsel.label,
                  onClick: () => {
                    onIntent(createPlayerIntent('EXECUTE_OPS', { ops: latestCounsel.ops }), {
                      sfx: 'seal',
                      sealText: '准其密策',
                    });
                  },
                },
                `✒ 准其密策：${latestCounsel.label}`
              )
            : h(
                'button',
                {
                  type: 'button',
                  className: 'tm07-brush-strip',
                  disabled: busy || !activeSubject,
                  onClick: () =>
                    askQuestion(subjectKind === 'consort' ? '宫中与外家近日安否？可有隐忧？' : '今太仓空虚，卿有何实策核查户部实账？'),
                },
                subjectKind === 'consort' ? '垂询宫闱与外家近况' : '严词核查户部实账'
              ),

          hasHook
            ? h(
                'button',
                {
                  type: 'button',
                  className: 'tm07-brush-strip counsel',
                  disabled: busy,
                  onClick: () => {
                    onIntent(
                      createPlayerIntent('EXECUTE_OPS', {
                        ops: [
                          { type: 'BLACKMAIL_MINISTER', ministerId: activeSubject.id },
                          { type: 'CONSUME_MINISTER_HOOK', ministerId: activeSubject.id },
                        ],
                      }),
                      { sfx: 'seal', sealText: '亮档施压' }
                    );
                  },
                },
                '亮出厂卫密揭施压'
              )
            : h(
                'button',
                {
                  type: 'button',
                  className: 'tm07-brush-strip',
                  disabled: busy || !activeSubject,
                  onClick: () =>
                    askQuestion(subjectKind === 'consort' ? '东宫皇嗣近来学业与宗藩岁禄如何？' : '九边军饷与塞外战局，卿以为当战当守？'),
                },
                subjectKind === 'consort' ? '垂问皇嗣经筵与宗室' : '问策九边防务与军饷'
              ),

          h(
            'button',
            {
              type: 'button',
              className: 'tm07-brush-strip',
              onClick: () => goBackMap(props),
            },
            '留中不发 · 退朝归图'
          )
        )
      )
    );
  }

  // =========================================================================
  // 08 坤宁宫雪夜·工笔后宫与玉牒长卷
  // =========================================================================
  function HaremJadeScreen(props) {
    const { data, busy, onIntent, onNavigate } = props;
    const harem = data?.haremView || { consorts: {}, heirs: [], clanPopulation: 0, annualClanStipendLoad: 0 };
    const consorts = Object.values(harem.consorts || {});
    const ministers = Object.values(data?.courtView?.ministers || {});

    const [selectedConsortId, setSelectedConsortId] = React.useState(consorts[0]?.id || '');
    const selected = consorts.find(c => c.id === selectedConsortId) || consorts[0] || null;
    const bgUrl = assetUrl('bg_08_kunning_snow.jpg', props.resolveAssetUrl);
    const consortImgUrl = selected ? assetUrl(resolvePortrait(selected), props.resolveAssetUrl) : '';

    const kinMinisters = selected?.clanId ? ministers.filter(m => m.clanId === selected.clanId) : [];
    const kinSummary =
      kinMinisters.length > 0
        ? kinMinisters
            .map(k => `${k.name}（${k.officeId ? k.officeTitle : '闲住/革职'} · 威望 ${k.prestige}）`)
            .join('、')
        : '清门出身 · 无前朝外戚干政';

    const heirs = harem.heirs || [];

    return h(
      'section',
      { className: 'tm08-root tm-scene-stage', 'aria-label': '坤宁宫雪夜与后宫玉牒' },
      h('style', null, PALACE_WAR_CSS),
      h('div', {
        className: 'tm-v4-bg-plate',
        style: bgUrl ? { backgroundImage: `url("${bgUrl}")` } : undefined,
      }),
      SnowFx ? h(SnowFx, { density: 42, intensity: 0.95 }) : null,

      // Top-Right Carved Return Seal
      renderReturnSeal({ label: '返回舆图', variant: 'square', onClick: () => goBackMap(props) }),

      // Left Half: Full-Height Gongbi Consort Portrait
      selected
        ? h(
            'div',
            { className: 'tm08-consort-figure' },
            h(
              'div',
              { className: 'tm08-consort-frame' },
              consortImgUrl
                ? h('img', { src: consortImgUrl, alt: selected.name })
                : h('div', { style: { height: '100%', display: 'grid', placeItems: 'center', color: '#F5EBD8', fontSize: '24px' } }, selected.name)
            )
          )
        : null,

      // Right Half: Celadon-Brocade Double-Roller Hanging Scroll (玉牒 · 后宫与外戚录)
      h(
        'aside',
        { className: 'tm08-jade-scroll-wrap' },
        h('div', { className: 'tm08-scroll-roller', 'aria-hidden': 'true' }),
        h(
          'div',
          { className: 'tm08-scroll-body' },
          h('div', { className: 'tm08-scroll-banner' }, '玉牒 · 后宫与外戚录'),

          // Left-edge 4 vertical golden rank tabs (皇后 / 皇贵妃 / 四妃 / 九嫔)
          h(
            'div',
            { className: 'tm08-rank-rail' },
            HAREM_V4_RANK_TABS.map(tab => {
              const matched = consorts.find(c => c.rankId === tab.rankId);
              const isActive = Boolean(selected && matched && selected.id === matched.id);
              return h(
                'button',
                {
                  key: tab.rankId,
                  type: 'button',
                  className: 'tm08-rank-tab' + (isActive ? ' active' : ''),
                  disabled: !matched,
                  onClick: () => {
                    if (!matched) return;
                    sound('scroll', props.playSfx);
                    setSelectedConsortId(matched.id);
                  },
                },
                tab.label
              );
            })
          ),

          // Inner Aged Xuan Jade Scroll Content
          selected
            ? h(
                'div',
                { className: 'tm08-xuan-inner' },
                h(
                  'div',
                  { className: 'tm08-consort-title' },
                  h('span', null, `${selected.name} · ${selected.title || '六宫嫔御'}`),
                  h(
                    'span',
                    {
                      className: 'tm10-mini-red-seal',
                      style: { width: '26px', height: '26px', fontSize: '10px', lineHeight: 1.1, flex: 'none' },
                    },
                    '玉牒'
                  ),
                  h(
                    'button',
                    {
                      type: 'button',
                      className: 'tm08-select-consort-btn',
                      disabled: busy,
                      title: '钦选良家秀女，册封新妃入宫',
                      onClick: () =>
                        onIntent(createPlayerIntent('HOLD_HAREM_SELECTION', { preference: 'any' }), {
                          sfx: 'lantern',
                          sealText: '钦选秀女',
                        }),
                    },
                    '钦选秀女'
                  )
                ),

                h(
                  'div',
                  { style: { display: 'flex', flexDirection: 'column', gap: '7px' } },
                  renderStatBar({ label: '恩宠', value: selected.favor, displayValue: String(selected.favor), tone: 'ink' }),
                  renderStatBar({ label: '凤体', value: selected.health, displayValue: String(selected.health), tone: 'ink' }),
                  renderStatBar({
                    label: '心计',
                    value: selected.scheming ?? 36,
                    displayValue: String(selected.scheming ?? 36),
                    tone: 'ink',
                  })
                ),

                // Double Cinnabar Frame: Outer-Court Clan Linkage
                h(
                  'div',
                  { className: 'tm08-kin-box' },
                  h('strong', { style: { color: '#9E221B' } }, '外戚关联：'),
                  h('span', null, kinSummary)
                ),

                // Circular Ink-Wash Heir Medallions + Royal Clan Stipend Strip
                h(
                  'div',
                  { style: { display: 'flex', flexDirection: 'column', gap: '6px' } },
                  h(
                    'div',
                    { className: 'tm08-heir-row' },
                    h('strong', { style: { fontSize: '14px', letterSpacing: '0.12em' } }, '皇嗣储君'),
                    h(
                      'div',
                      { className: 'tm08-heir-medallions' },
                      heirs.length > 0
                        ? heirs.map(hr =>
                            h(
                              'button',
                              {
                                key: hr.id,
                                type: 'button',
                                className: 'tm08-heir-roundel',
                                disabled: busy,
                                title: '点击开启文华殿经筵教习皇嗣',
                                onClick: () => {
                                  onIntent(createPlayerIntent('EXECUTE_OPS', { ops: [{ type: 'TUTOR_IMPERIAL_HEIR' }] }), {
                                    sfx: 'brush',
                                  });
                                },
                              },
                              `${hr.name} · 器识 ${hr.talent}`
                            )
                          )
                        : h(
                            'button',
                            {
                              type: 'button',
                              className: 'tm08-heir-roundel',
                              disabled: busy,
                              onClick: () =>
                                onIntent(createPlayerIntent('EXECUTE_OPS', { ops: [{ type: 'TUTOR_IMPERIAL_HEIR' }] }), {
                                  sfx: 'brush',
                                }),
                            },
                            '开经筵育储'
                          )
                    )
                  ),
                  h(
                    'div',
                    { className: 'tm08-clan-strip' },
                    h(
                      'span',
                      null,
                      `宗室 ${(harem.clanPopulation || 0).toLocaleString()} 口 · 岁耗宗禄 ${formatSilverWan(harem.annualClanStipendLoad)}`
                    ),
                    h(
                      'button',
                      {
                        type: 'button',
                        className: 'tm08-curb-seal',
                        disabled: busy || (harem.annualClanStipendLoad || 0) < 80000,
                        onClick: () => {
                          onIntent(createPlayerIntent('EXECUTE_OPS', { ops: [{ type: 'CURB_CLAN_STIPEND' }] }), {
                            sfx: 'seal',
                            sealText: '裁抑宗禄',
                          });
                        },
                      },
                      '裁抑宗禄'
                    )
                  )
                ),

                // Bottom 3 Vintage Crimson/Celadon Buttons (翻牌宣召 directly launches harem_night AI multi-turn theater!)
                h(
                  'div',
                  { className: 'tm08-btn-trio' },
                  h(
                    'button',
                    {
                      type: 'button',
                      className: 'tm08-vintage-btn crimson',
                      disabled: busy,
                      title: `翻牌宣召 ${selected.name}，直启椒房夜话多轮 AI 对手戏剧场`,
                      onClick: async () => {
                        if (data?.emperorView) {
                          const ok = await onIntent(
                            createPlayerIntent('START_AFTER_COURT_SCENE', {
                              venueId: 'harem_night',
                              partnerKind: 'consort',
                              partnerId: selected.id,
                            }),
                            { sfx: 'lantern', sealText: '翻牌宣召' }
                          );
                          if (ok !== false) {
                            onNavigate?.(V4_SCREENS.AI_THEATER || '12_ai_drama_theater', {
                              venueId: 'harem_night',
                              subjectKind: 'consort',
                              subjectId: selected.id,
                            });
                          }
                        } else {
                          sound('scroll', props.playSfx);
                          onNavigate?.(V4_SCREENS.STAGE_AUDIENCE, {
                            subjectKind: 'consort',
                            subjectId: selected.id,
                          });
                        }
                      },
                    },
                    '翻牌宣召'
                  ),
                  h(
                    'button',
                    {
                      type: 'button',
                      className: 'tm08-vintage-btn crimson',
                      disabled: busy,
                      onClick: () => {
                        onIntent(
                          createPlayerIntent('EXECUTE_OPS', {
                            ops: [{ type: 'BESTOW_HAREM_FAVOR', consortId: selected.id }],
                          }),
                          { sfx: 'bell', sealText: '晋封赏赐' }
                        );
                      },
                    },
                    '晋封赏赐'
                  ),
                  h(
                    'button',
                    {
                      type: 'button',
                      className: 'tm08-vintage-btn',
                      disabled: busy,
                      onClick: () => {
                        onIntent(
                          createPlayerIntent('EXECUTE_OPS', {
                            ops: [{ type: 'TUTOR_IMPERIAL_HEIR' }],
                          }),
                          { sfx: 'brush' }
                        );
                      },
                    },
                    '经筵育储'
                  )
                )
              )
            : null
        ),
        h('div', { className: 'tm08-scroll-roller', 'aria-hidden': 'true' })
      )
    );
  }

  // =========================================================================
  // 09 九边烽火·狂草焦墨战卷与漕运金脉
  // =========================================================================
  function FrontierWarScreen(props) {
    const { data, busy, onIntent } = props;
    const focus = props.navContext || props.screenFocus || null;
    const mil = data?.militaryView || { canalIntegrity: 0.8, garrisons: {}, courierQueue: [] };
    const dip = data?.diplomacyView || { seaBanPolicy: 'strict', polities: {} };
    const garrisons = Object.values(mil.garrisons || {});
    const polities = Object.values(dip.polities || {});

    const [selectedGarrisonId, setSelectedGarrisonId] = React.useState(
      focus?.garrisonId || garrisons[0]?.id || 'liaodong'
    );

    React.useEffect(() => {
      if (focus?.garrisonId && mil.garrisons?.[focus.garrisonId]) {
        setSelectedGarrisonId(focus.garrisonId);
      }
    }, [focus?.garrisonId]);

    const selected = mil.garrisons?.[selectedGarrisonId] || garrisons[0] || null;
    const bgUrl = assetUrl('bg_09_frontier_war_scroll.jpg', props.resolveAssetUrl);
    const generalPortraitUrl = assetUrl('portrait_war_general.jpg', props.resolveAssetUrl);

    const warMinisterId = data?.courtView?.offices?.ministry_war;
    const warMinister = warMinisterId ? data?.courtView?.ministers?.[warMinisterId] : null;
    const commanderGov = warMinister?.governance ?? 82;
    const canalPct = Math.round((mil.canalIntegrity || 0.8) * 100);
    const seaOpen = dip.seaBanPolicy === 'licensed_trade';

    function WoodChessSvg({ active }) {
      return h(
        'svg',
        { className: 'tm09-chess-piece', viewBox: '0 0 36 48', 'aria-hidden': 'true' },
        h('ellipse', { cx: 18, cy: 43, rx: 13, ry: 4.5, fill: active ? '#8E1D15' : '#2C2117', stroke: active ? '#F2CE7E' : '#8A6F46', strokeWidth: 1.5 }),
        h('path', {
          d: 'M 10 41 L 13 22 L 23 22 L 26 41 Z',
          fill: active ? '#6E1812' : '#3C2D1F',
          stroke: active ? '#E7C16F' : '#8A6F46',
          strokeWidth: 1.4,
        }),
        h('circle', {
          cx: 18,
          cy: 13,
          r: 8.5,
          fill: active ? '#A8261D' : '#4C3928',
          stroke: active ? '#F5D993' : '#A48554',
          strokeWidth: 1.6,
        })
      );
    }

    return h(
      'section',
      { className: 'tm09-root tm-scene-stage', 'aria-label': '九边烽火战卷与漕运金脉' },
      h('style', null, PALACE_WAR_CSS),
      h('div', {
        className: 'tm-v4-bg-plate',
        style: bgUrl ? { backgroundImage: `url("${bgUrl}")` } : undefined,
      }),

      // Top-Left Antique-Gold Plaque (inside scroll)
      selected
        ? h(
            'div',
            { className: 'tm09-header-plaque' },
            h(
              'div',
              { className: 'tm09-header-title' },
              `九边军务 · ${selected.name}${selected.equippedCannons ? '（红夷火炮列装）' : ''}`
            ),
            h(
              'div',
              { className: 'tm09-header-sub' },
              `欠饷 ${selected.arrearsMonths} 月 ｜ 存粮 ${selected.supplyDays} 日 ｜ 守军 ${(selected.troops / 10000).toFixed(1)} 万${
                (mil.courierQueue || []).length > 0 ? ` ｜ 在途军粮 ${mil.courierQueue.length} 批` : ''
              }`
            )
          )
        : null,

      // Top-Right Carved Return Seal
      renderReturnSeal({ label: '返回舆图', variant: 'square', onClick: () => goBackMap(props) }),

      // Northern Frontier Foreign Polities Tags + Sea Policy Toggle
      h(
        'div',
        { className: 'tm09-polity-strip' },
        polities.slice(0, 2).map(p =>
          h(
            'span',
            { key: p.id, className: 'tm09-polity-tag' + (p.hostility >= 80 && !p.truceMonths ? ' hostile' : '') },
            `${p.name} · ${p.truceMonths > 0 ? `休兵余 ${p.truceMonths} 月` : `敌意 ${p.hostility}`}`
          )
        ),
        h(
          'button',
          {
            type: 'button',
            className: 'tm09-polity-tag',
            style: { cursor: 'pointer' },
            disabled: busy,
            onClick: () => {
              onIntent(
                createPlayerIntent('EXECUTE_OPS', {
                  ops: [{ type: 'SET_SEA_BAN_POLICY', policy: seaOpen ? 'strict' : 'licensed_trade' }],
                }),
                { sfx: 'scroll' }
              );
            },
          },
          seaOpen ? '月港开海纳银（点改严禁）' : '海禁严守（点准开海）'
        )
      ),

      // Hanging Charred-Wood Commander Plaque on Red Cord (Left side of scroll)
      selected
        ? h(
            React.Fragment,
            null,
            h('div', { className: 'tm09-commander-cord', 'aria-hidden': 'true' }),
            h(
              'div',
              { className: 'tm09-commander-plaque' },
              h(
                'div',
                { className: 'tm09-cmd-portrait' },
                generalPortraitUrl
                  ? h('img', { src: generalPortraitUrl, alt: WAR_V4_GARRISON_PINS[selected.id]?.commanderTitle || '九边总兵' })
                  : null
              ),
              h(
                'div',
                { style: { fontSize: '12px', color: '#D7B97E', letterSpacing: '0.16em' } },
                WAR_V4_GARRISON_PINS[selected.id]?.commanderTitle || '九边总兵'
              ),
              h(
                'div',
                { className: 'tm09-cmd-stats' },
                h('div', null, `统率 ${commanderGov}`),
                h('div', null, `忠诚 ${selected.generalLoyalty}`),
                h('div', { style: { color: selected.morale < 50 ? '#F27D6D' : '#EFE1C4' } }, `军心 ${selected.morale}`)
              )
            )
          )
        : null,

      // Grand Canal Label right along the golden dotted supply line
      h('div', { className: 'tm09-canal-badge' }, `漕运粮道 ${canalPct}%`),

      // Clickable Garrison Chess Pieces + Live Beacon Fire Markers on the Map
      garrisons.map(g => {
        const pin = WAR_V4_GARRISON_PINS[g.id] || { x: 55, y: 45, short: g.name };
        const isSel = selected && selected.id === g.id;
        const isAlert = g.arrearsMonths >= 3 || g.supplyDays < 25 || g.morale < 50;
        return h(
          React.Fragment,
          { key: g.id },
          BeaconFx && isAlert
            ? h(BeaconFx, {
                x: pin.x + 3.2,
                y: pin.y - 4.5,
                active: true,
                severity: g.arrearsMonths >= 3 ? 'critical' : 'normal',
                size: 32,
              })
            : null,
          h(
            'button',
            {
              type: 'button',
              className: 'tm09-garrison-pin' + (isSel ? ' selected' : ''),
              style: { left: `${pin.x}%`, top: `${pin.y}%` },
              onClick: () => {
                sound('click', props.playSfx);
                setSelectedGarrisonId(g.id);
              },
            },
            h(WoodChessSvg, { active: isSel }),
            h('span', { className: 'tm09-pin-label' }, pin.short)
          )
        );
      }),

      // Bottom Center: 4 Vertical Engraved Dark-Gold Military Command Plaques (1:1 vs Concept Art 09)
      h(
        'div',
        { className: 'tm09-command-bar' },
        h(
          'button',
          {
            type: 'button',
            className: 'tm09-cmd-tile primary',
            disabled: busy || !selected,
            title: '八百里加急拨漕粮二十五万石驰援当前军镇',
            onClick: () => {
              onIntent(
                createPlayerIntent('EXECUTE_OPS', {
                  ops: [{ type: 'ALLOCATE_EMERGENCY_SUPPLY', garrisonId: selected.id }],
                }),
                { sfx: 'drum', sealText: '急发粮饷' }
              );
            },
          },
          '急发粮饷'
        ),
        h(
          'button',
          {
            type: 'button',
            className: 'tm09-cmd-tile',
            disabled: busy || !selected,
            title: '传旨犒赏当前军镇将士提振军心',
            onClick: () => {
              onIntent(
                createPlayerIntent('EXECUTE_OPS', {
                  ops: [{ type: 'BOOST_GARRISON_MORALE', garrisonId: selected.id, bonus: 6 }],
                }),
                { sfx: 'drum' }
              );
            },
          },
          '犒军振心'
        ),
        h(
          'button',
          {
            type: 'button',
            className: 'tm09-cmd-tile',
            disabled: busy || (mil.canalIntegrity || 0) >= 0.99,
            title: '发夫挑浚京杭漕运水道 (+12% 漕脉)',
            onClick: () => {
              onIntent(
                createPlayerIntent('EXECUTE_OPS', {
                  ops: [{ type: 'DREDGE_GRAND_CANAL' }],
                }),
                { sfx: 'scroll' }
              );
            },
          },
          '浚通漕脉'
        ),
        h(
          'button',
          {
            type: 'button',
            className: 'tm09-cmd-tile',
            disabled: busy,
            title: '遣使许开边关马市羁縻休兵半年',
            onClick: () => {
              onIntent(
                createPlayerIntent('EXECUTE_OPS', {
                  ops: [{ type: 'SIGN_FRONTIER_TRUCE' }],
                }),
                { sfx: 'bell', sealText: '羁縻休兵' }
              );
            },
          },
          '遣使羁縻'
        )
      )
    );
  }

  // =========================================================================
  // 10 大明实录·传世善本与泥金浑天仪轨
  // =========================================================================
  function VeritableRecordScreen(props) {
    const { data, busy, onIntent } = props;
    const entries = [...(data?.chronicleView?.entries || [])].reverse();
    const [rawPageIdx, setPageIdx] = React.useState(0);
    const safePageIdx = entries.length > 0 ? Math.min(Math.max(0, Number(rawPageIdx) || 0), entries.length - 1) : 0;
    const currentEntry = entries[safePageIdx] || null;

    const cal = data?.calendar || { dynastyName: '大明', eraName: '崇祯', eraYear: 1, month: 11 };
    const factions = data?.courtView?.factions || {};
    const groups = data?.strataView?.groups || {};
    const clout = data?.strataView?.clout || {};
    const psi = data?.strataView?.psiEstimate || { low: 45, high: 55 };
    const psiMid = Math.round(((psi.low ?? 50) + (psi.high ?? 50)) / 2);
    const moraleScore = Math.max(0, Math.min(100, 100 - psiMid));
    const mandateLabel = moraleScore >= 60 ? '海晏河清' : moraleScore >= 38 ? '阴阳微调' : '烽烟倾危';

    const bgUrl = assetUrl('bg_10_chronicle_desk.jpg', props.resolveAssetUrl);

    const qingliuPow = factions.qingliu?.power ?? 50;
    const eunuchPow = factions.eunuch?.power ?? 30;
    const milPow = factions.military_nobles?.power ?? 36;
    const kinPow = factions.consort_kin?.power ?? 28;
    const ringTilt = Math.max(-18, Math.min(18, (qingliuPow - eunuchPow) * 0.35));

    const proseText = currentEntry?.literaryProse
      ? currentEntry.literaryProse
      : currentEntry?.highlights?.length
        ? currentEntry.highlights.map(toChineseHighlight).join('；') + '。'
        : `${cal.eraName}${formatYearCn(cal.eraYear)}，上御奉天殿受朝贺，诏天下劝农桑、轻徭役、靖边疆，内阁拟旨，司礼批红。`;

    const historianText =
      currentEntry?.historianCommentary ||
      (moraleScore >= 55
        ? '夫国立制，以文御武，以礼维藩。今圣主日省起居，鉴天命仪轨以衡朝堂，四海犹可致治也。'
        : '然势久必变，党争隐伏，民力渐竭于赋役。非重开考成、轻徭赈恤，何以固社稷之本乎？');

    const vagrantsCount = groups.vagrant?.population ?? 0;
    const latestVerdict = data?.latestVerdict || data?.chronicleView?.latestVerdict || null;
    const [verdictHidden, setVerdictHidden] = React.useState(false);

    React.useEffect(() => {
      if (latestVerdict?.fullTitle) setVerdictHidden(false);
    }, [latestVerdict?.fullTitle, latestVerdict?.computedAtTurn]);

    return h(
      'section',
      { className: 'tm10-root tm-scene-stage', 'aria-label': `${cal.dynastyName}实录善本与天命仪轨` },
      h('style', null, PALACE_WAR_CSS),
      h('div', {
        className: 'tm-v4-bg-plate',
        style: bgUrl ? { backgroundImage: `url("${bgUrl}")` } : undefined,
      }),

      // Right Desk Return Plaque & Historian Temple-Title Verdict Trigger
      h(
        'button',
        {
          type: 'button',
          className: 'tm10-close-book-btn',
          onClick: () => goBackMap(props),
        },
        '合卷归图'
      ),
      h(
        'button',
        {
          type: 'button',
          className: 'tm10-verdict-btn',
          disabled: busy,
          title: '依在位实绩请国史馆拟定庙号、谥号与《史臣曰》先评',
          onClick: () => {
            setVerdictHidden(false);
            onIntent(createPlayerIntent('COMPILE_TEMPLE_VERDICT', {}), {
              sfx: 'seal',
              sealText: '史官拟谥',
            });
          },
        },
        '史官拟谥'
      ),

      // Open Rare Ming Book Spread aligned directly onto bg_10_chronicle_desk.jpg
      h(
        'div',
        { className: 'tm10-book-spread' + (bgUrl ? '' : ' fallback-paper') },
        // Left Page: Genuine writing-mode: vertical-rl Classical Veritable Record
        h(
          'div',
          { className: 'tm10-left-page' },
          h(
            'div',
            { className: 'tm10-vchronicle' },
            h('span', { className: 'tm10-vsection-head' }, `本纪 · ${formatClassicalReignDate(currentEntry?.eraLabel, cal)}`),
            h('span', null, proseText),
            h('span', { className: 'tm10-vsection-head', style: { marginRight: '8px' } }, '史臣曰'),
            h('span', { className: 'tm10-vhistorian' }, historianText)
          ),
          h('div', { className: 'tm10-spine-title' }, `${cal.dynastyName}本纪`),
          h(
            'div',
            { className: 'tm10-collector-seals' },
            h('span', { className: 'tm10-mini-red-seal' }, '御书之宝'),
            h('span', { className: 'tm10-mini-red-seal' }, '史馆珍藏')
          ),
          h(
            'div',
            { className: 'tm10-folio-pager' },
            h(
              'button',
              {
                type: 'button',
                className: 'tm10-page-btn',
                disabled: entries.length <= 1 || safePageIdx >= entries.length - 1,
                onClick: () => {
                  sound('scroll', props.playSfx);
                  setPageIdx(Math.min(entries.length - 1, safePageIdx + 1));
                },
              },
              '‹ 前卷'
            ),
            h(
              'span',
              { style: { fontSize: '10.5px', color: '#4B3E2E' } },
              `${Math.min(entries.length || 1, safePageIdx + 1)}/${Math.max(1, entries.length)}`
            ),
            h(
              'button',
              {
                type: 'button',
                className: 'tm10-page-btn',
                disabled: entries.length <= 1 || safePageIdx <= 0,
                onClick: () => {
                  sound('scroll', props.playSfx);
                  setPageIdx(Math.max(0, safePageIdx - 1));
                },
              },
              '后卷 ›'
            )
          )
        ),

        // Right Page: Upper Gilt-Bronze Armillary Sphere + Lower Six-Strata Ink Mountains
        h(
          'div',
          { className: 'tm10-right-page' },
          latestVerdict && !verdictHidden
            ? h(
                'div',
                { className: 'tm10-verdict-slip', role: 'status' },
                h(
                  'div',
                  { className: 'tm10-verdict-head' },
                  h('span', null, `庙号定谥 · ${latestVerdict.fullTitle || latestVerdict.templeTitle || ''}`),
                  h(
                    'button',
                    {
                      type: 'button',
                      className: 'tm10-page-btn',
                      onClick: () => setVerdictHidden(true),
                    },
                    '收'
                  )
                ),
                Array.isArray(latestVerdict.meritTags) && latestVerdict.meritTags.length > 0
                  ? h(
                      'div',
                      { className: 'tm10-verdict-tags' },
                      latestVerdict.meritTags.slice(0, 5).map((tag, idx) =>
                        h('span', { key: idx, className: 'tm10-verdict-tag' }, tag)
                      )
                    )
                  : null,
                latestVerdict.historianVerdict
                  ? h('div', { className: 'tm10-verdict-note' }, latestVerdict.historianVerdict)
                  : null
              )
            : null,
          // Upper Half: 天命仪轨 · 朝堂四维制衡 (Gilt-Bronze Armillary Sphere SVG)
          h(
            'div',
            { className: 'tm10-right-half' },
            h('div', { className: 'tm10-diagram-title' }, '天命仪轨 · 朝堂四维制衡'),
            h(
              'svg',
              {
                viewBox: '0 0 260 176',
                style: { width: '100%', height: '86%', display: 'block' },
                role: 'img',
                'aria-label': '天命仪轨泥金浑天仪',
              },
              // Outer Graduated Horizon Ring (sized neatly so all 4 cardinal labels breathe inside page margins)
              h('circle', { cx: 130, cy: 88, r: 58, fill: 'rgba(210, 186, 134, 0.14)', stroke: '#6E5629', strokeWidth: 2 }),
              h('circle', { cx: 130, cy: 88, r: 52, fill: 'none', stroke: '#9E7B3B', strokeWidth: 1.2, strokeDasharray: '2.5 3.5' }),
              // Tilted Ecliptic & Equatorial Gilt-Bronze Rings
              h(
                'g',
                { transform: `rotate(${ringTilt} 130 88)` },
                h('ellipse', { cx: 130, cy: 88, rx: 50, ry: 19, fill: 'none', stroke: '#8E6A2A', strokeWidth: 2.1 }),
                h('ellipse', { cx: 130, cy: 88, rx: 21, ry: 50, fill: 'none', stroke: '#B8954F', strokeWidth: 1.9 }),
                h('ellipse', { cx: 130, cy: 88, rx: 40, ry: 40, fill: 'none', stroke: '#6F5528', strokeWidth: 1.3 }),
                h('line', { x1: 80, y1: 88, x2: 180, y2: 88, stroke: 'rgba(110, 86, 41, 0.55)', strokeWidth: 1 }),
                h('line', { x1: 130, y1: 38, x2: 130, y2: 138, stroke: 'rgba(110, 86, 41, 0.55)', strokeWidth: 1 })
              ),
              // Central Mandate Core
              h('circle', {
                cx: 130,
                cy: 88,
                r: 23,
                fill: 'rgba(244, 235, 215, 0.94)',
                stroke: moraleScore < 38 ? '#9E221B' : '#9E7B3B',
                strokeWidth: 2,
              }),
              h(
                'text',
                { x: 130, y: 85, textAnchor: 'middle', fill: moraleScore < 38 ? '#9E221B' : '#261C12', fontSize: '10.5', fontWeight: '700' },
                mandateLabel
              ),
              h(
                'text',
                { x: 130, y: 99, textAnchor: 'middle', fill: '#5B4935', fontSize: '9' },
                `民心 ${moraleScore}`
              ),
              // 4 Cardinal Court Faction Readouts tucked comfortably inward from spine & outer border
              h('text', { x: 38, y: 38, textAnchor: 'middle', fill: '#2B2218', fontSize: '10.5', fontWeight: '700' }, '内阁清流'),
              h('text', { x: 38, y: 52, textAnchor: 'middle', fill: '#6D542A', fontSize: '10' }, String(qingliuPow)),
              h('text', { x: 222, y: 38, textAnchor: 'middle', fill: '#2B2218', fontSize: '10.5', fontWeight: '700' }, '司礼内廷'),
              h('text', { x: 222, y: 52, textAnchor: 'middle', fill: '#6D542A', fontSize: '10' }, String(eunuchPow)),
              h('text', { x: 38, y: 132, textAnchor: 'middle', fill: '#2B2218', fontSize: '10.5', fontWeight: '700' }, '九边勋贵'),
              h('text', { x: 38, y: 146, textAnchor: 'middle', fill: '#6D542A', fontSize: '10' }, String(milPow)),
              h('text', { x: 222, y: 132, textAnchor: 'middle', fill: '#2B2218', fontSize: '10.5', fontWeight: '700' }, '外戚宗室'),
              h('text', { x: 222, y: 146, textAnchor: 'middle', fill: '#6D542A', fontSize: '10' }, String(kinPow))
            )
          ),

          // Lower Half: 天下六民 · 山河势 (Single-row flex header preventing any button/title overlap!)
          h(
            'div',
            { className: 'tm10-right-half', style: { paddingTop: '4px' } },
            h(
              'div',
              { className: 'tm10-lower-head' },
              h('div', { className: 'tm10-diagram-title', style: { textAlign: 'left' } }, '天下六民 · 山河势'),
              h(
                'button',
                {
                  type: 'button',
                  className: 'tm10-resettle-seal',
                  disabled: busy || vagrantsCount <= 50,
                  title: '开仓散粮招抚四境流民编户归农',
                  onClick: () => {
                    onIntent(createPlayerIntent('EXECUTE_OPS', { ops: [{ type: 'RESETTLE_VAGRANTS' }] }), {
                      sfx: 'seal',
                      sealText: '招抚流民',
                    });
                  },
                },
                '开仓招抚流民'
              )
            ),
            h(
              'svg',
              {
                viewBox: '0 0 260 128',
                style: { width: '100%', height: '84%', display: 'block' },
                role: 'img',
                'aria-label': '天下六民水墨山峦周期势',
              },
              h(
                'defs',
                null,
                h(
                  'linearGradient',
                  { id: 'tm10-mtn-ink', x1: '0', y1: '0', x2: '0', y2: '1' },
                  h('stop', { offset: '0%', stopColor: '#1E2A2B', stopOpacity: '0.92' }),
                  h('stop', { offset: '70%', stopColor: '#4B5E5B', stopOpacity: '0.68' }),
                  h('stop', { offset: '100%', stopColor: '#D9C9AE', stopOpacity: '0.15' })
                ),
                h(
                  'linearGradient',
                  { id: 'tm10-mtn-cinnabar', x1: '0', y1: '0', x2: '0', y2: '1' },
                  h('stop', { offset: '0%', stopColor: '#9E291F', stopOpacity: '0.88' }),
                  h('stop', { offset: '65%', stopColor: '#C4684B', stopOpacity: '0.52' }),
                  h('stop', { offset: '100%', stopColor: '#E5D6BA', stopOpacity: '0.12' })
                )
              ),
              // Subtle ink mist horizon line
              h('line', { x1: 6, y1: 102, x2: 254, y2: 102, stroke: 'rgba(60, 48, 36, 0.45)', strokeWidth: 1 }),
              // 6 Dynamic Ink-Wash Peaks scaled by stratum clout & satisfaction
              CHRONICLE_V4_STRATA_PEAKS.map(pk => {
                const g = groups[pk.id] || { population: 200, satisfaction: 50 };
                const share = clout[pk.id] ?? 0.16;
                const heightPx = Math.max(24, Math.min(82, Math.round(28 + share * 95 + (pk.id === 'vagrant' ? Math.min(40, g.population / 35) : (g.satisfaction || 50) * 0.28))));
                const tipY = 102 - heightPx;
                const stressed = (g.satisfaction ?? 50) < 38 || (pk.id === 'vagrant' && g.population > 800);
                const d = `M ${pk.baseX - 30} 102 Q ${pk.baseX - 14} ${tipY + 14} ${pk.baseX} ${tipY} Q ${pk.baseX + 14} ${tipY + 14} ${pk.baseX + 30} 102 Z`;
                return h(
                  'g',
                  { key: pk.id },
                  h('path', {
                    d,
                    fill: stressed ? 'url(#tm10-mtn-cinnabar)' : 'url(#tm10-mtn-ink)',
                    stroke: stressed ? '#7C1A13' : '#26302E',
                    strokeWidth: 1,
                  }),
                  h(
                    'text',
                    {
                      x: pk.baseX,
                      y: 117,
                      textAnchor: 'middle',
                      fill: stressed ? '#8E1D15' : '#261E16',
                      fontSize: '10.5',
                      fontWeight: '700',
                    },
                    pk.label
                  ),
                  h(
                    'text',
                    {
                      x: pk.baseX,
                      y: Math.max(12, tipY - 4),
                      textAnchor: 'middle',
                      fill: stressed ? '#9E221B' : '#4C4338',
                      fontSize: '8.5',
                    },
                    `${g.satisfaction ?? 50}`
                  )
                );
              })
            )
          )
        )
      )
    );
  }

  return Object.freeze({
    [V4_SCREENS.STAGE_AUDIENCE]: StageAudienceScreen,
    [V4_SCREENS.HAREM_JADE]: HaremJadeScreen,
    [V4_SCREENS.FRONTIER_WAR]: FrontierWarScreen,
    [V4_SCREENS.VERITABLE_RECORD]: VeritableRecordScreen,
  });
}
