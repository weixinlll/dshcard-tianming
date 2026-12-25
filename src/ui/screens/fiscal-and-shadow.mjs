import { V4_SCREENS, createPlayerIntent, formatSilverWan, formatRumorSilver } from '../contracts.mjs';

/**
 * Layer 4a V4 Museum-Grade Inner Scrolls — Part 2:
 * - 05 变法国策与户部度支 (bg_05_plum_scroll.jpg · Interactive Ink Plum Blossom Tree + Dual-Ledger Rosewood Abacus Book)
 * - 06 锦衣卫北镇抚司·京师密网 (bg_06_beijing_rubbing.jpg · Forbidden City Red-Silk Web + Bamboo-Slip Wax-Sealed Dossier)
 *
 * Strictly decoupled from Layer 1/2/3/4b. All top-level identifiers globally unique for build.mjs bundling.
 */

const FISCAL_REFORM_NAME_MAP = Object.freeze({
  kaocheng: '考成法',
  kaocheng_law: '考成法',
  six_office_deadline: '六科限销',
  integrity_stipend: '养廉银制',
  capital_evaluation: '京察大计',
  secret_memorial_sys: '密折奏事制',
  post_station_cut: '裁革驿站冗费',
  audit_censorate: '都察总核院',
  single_whip: '一条鞭法',
  land_survey: '清丈田亩',
  silver_conversion: '折银归并',
  fish_scale_register: '重造鱼鳞册',
  meltage_fee_reform: '火耗归公',
  audit_noble_estates: '清查勋戚庄田',
  tanding_rudi: '摊丁入亩试行',
  maritime_trade: '开海通商',
  maritime_opening: '开海通商',
  strict_sea_ban: '申严海禁保漕',
  yuegang_customs: '月港市舶司',
  salt_ticket_reform: '盐引改票法',
  nanyang_silver_fleet: '南洋番银入库',
  chartered_sea_guild: '官督商办海帮',
  merchant_salt_monopoly: '晋商包揽盐引',
  copper_coin_foundry: '开炉铸精铜钱',
  red_barbarian_cannon: '红夷火器',
  hongyi_cannon: '红夷火器',
  western_astronomy: '西洋历法格物',
  tiangong_ordnance: '天工火器营',
  rapid_breech_cannon: '佛郎机连发炮',
  wagon_fire_array: '车营火攻阵',
  kunyu_cartography: '坤舆舆图重测',
  hydraulic_farming: '西洋水车水利',
});

const PLUM_V4_COORDS = Object.freeze({
  single_whip: { x: 11.5, y: 42, labelPos: 'top', desc: '赋役折银合并一条，稳定岁入根基' },
  kaocheng: { x: 28.5, y: 20, labelPos: 'right', desc: '六科立限销号，逐月肃贪并提振执行度' },
  land_survey: { x: 48.0, y: 29, labelPos: 'top', desc: '清丈豪右隐田，大幅缩减江南赋税渗漏' },
  maritime_trade: { x: 51.5, y: 54, labelPos: 'bottom', desc: '月港颁引通商，番银源源充盈太仓' },
  red_barbarian_cannon: { x: 41.0, y: 72, labelPos: 'bottom', desc: '铸造西洋红夷火炮，大幅提振三军军心' },
});

const SHADOW_WEB_SLOTS = Object.freeze([
  { x: 19, y: 26, tagX: 36, tagY: 38, angle: 24 },
  { x: 54.5, y: 17, tagX: 54.5, tagY: 34, angle: 0 },
  { x: 86, y: 31, tagX: 71, tagY: 41, angle: -20 },
  { x: 19, y: 76, tagX: 36, tagY: 64, angle: -25 },
  { x: 84, y: 75, tagX: 69, tagY: 63, angle: 24 },
]);

const FISCAL_SHADOW_CSS = `
/* ========== 05 变法国策与户部度支 ========== */
.tm05-root {
  position: relative;
  width: 100%;
  height: 100%;
  min-height: 0;
  overflow: hidden;
  background: radial-gradient(ellipse at 35% 45%, #EFE6D4 0%, #D9C9AE 100%);
  color: #1D1712;
  font-family: var(--tm-ui-font, "Microsoft YaHei UI", "Noto Sans SC", sans-serif);
}
.tm05-title-stamp {
  position: absolute;
  top: 18px;
  left: 26px;
  z-index: 20;
  display: flex;
  align-items: center;
  gap: 10px;
  padding: 4px 16px 4px 10px;
  background: radial-gradient(ellipse at 45% 50%, rgba(244, 236, 219, 0.88) 58%, rgba(244, 236, 219, 0) 100%);
  border-radius: 12px;
}
.tm05-title-h1 {
  margin: 0;
  font-family: var(--tm-display, "KaiTi", "STKaiti", serif);
  font-size: clamp(24px, 2.4vw, 33px);
  font-weight: 700;
  letter-spacing: 0.14em;
  color: #1A1612;
  text-shadow: 0 1px 0 rgba(255, 250, 238, 0.85);
}
.tm05-title-seal {
  writing-mode: vertical-rl;
  text-orientation: upright;
  padding: 3px 4px;
  background: rgba(249, 242, 228, 0.94);
  border: 1.5px solid #9E221B;
  color: #9E221B;
  font-size: 10.5px;
  font-weight: 700;
  letter-spacing: 0.08em;
  box-shadow: 0 1px 4px rgba(0, 0, 0, 0.14);
}

/* Interactive Plum Blossom Nodes positioned directly on bg_05_plum_scroll.jpg branches */
.tm05-plum-node {
  position: absolute;
  transform: translate(-50%, -50%);
  z-index: 16;
  background: none;
  border: 0;
  padding: 0;
  cursor: pointer;
  display: flex;
  flex-direction: column;
  align-items: center;
  gap: 4px;
  font-family: inherit;
  transition: transform 0.18s ease;
}
.tm05-plum-node:hover {
  transform: translate(-50%, -50%) scale(1.08);
}
.tm05-plum-medallion {
  position: relative;
  width: clamp(66px, 6.2vw, 88px);
  height: clamp(66px, 6.2vw, 88px);
  border-radius: 50%;
  display: grid;
  place-items: center;
  background: radial-gradient(circle, rgba(248, 240, 224, 0.88) 46%, rgba(235, 222, 198, 0.32) 100%);
  border: 2px solid rgba(132, 108, 72, 0.75);
  box-shadow: 0 4px 14px rgba(32, 22, 14, 0.22);
  transition: box-shadow 0.2s ease, border-color 0.2s ease;
}
.tm05-plum-node.unlocked .tm05-plum-medallion {
  border-color: #B87B36;
  box-shadow: 0 0 18px rgba(184, 41, 33, 0.35), 0 0 0 3px rgba(212, 174, 96, 0.35);
}
.tm05-plum-node.active-progress .tm05-plum-medallion {
  border-color: #D4A143;
  box-shadow: 0 0 22px rgba(232, 185, 76, 0.65);
}
.tm05-plum-node.selected .tm05-plum-medallion {
  border-color: #E7B854;
  box-shadow: 0 0 28px rgba(240, 194, 86, 0.92), 0 0 0 4px rgba(158, 34, 27, 0.45);
}
.tm05-plum-label {
  font-size: clamp(14px, 1.3vw, 18px);
  font-weight: 700;
  letter-spacing: 0.14em;
  color: #1D1712;
  background: rgba(244, 236, 220, 0.84);
  padding: 2px 9px;
  border-radius: 10px;
  border: 1px solid rgba(120, 96, 62, 0.34);
  white-space: nowrap;
}
.tm05-plum-node.selected .tm05-plum-label {
  color: #9E221B;
  border-color: rgba(158, 34, 27, 0.65);
  background: rgba(252, 246, 234, 0.96);
}
.tm05-plum-sub {
  font-size: 11px;
  color: #6B231B;
  font-weight: 700;
  letter-spacing: 0.06em;
}
.tm05-reform-note {
  position: absolute;
  left: 26px;
  bottom: 18px;
  z-index: 18;
  max-width: 52%;
  padding: 8px 14px;
  background: rgba(244, 236, 220, 0.9);
  border: 1px solid #8A7350;
  border-left: 4px solid #9E221B;
  font-size: 12.5px;
  line-height: 1.55;
  color: #2A2118;
  box-shadow: 0 4px 12px rgba(0, 0, 0, 0.14);
}

/* Left 59%: Living 29+ Node Song-Ming Ink Plum Policy Tech Tree */
.tm05-tree-stage {
  position: absolute;
  left: 1.8%;
  top: 9.8%;
  bottom: 3.4%;
  right: min(41.5%, 522px);
  z-index: 15;
  display: flex;
  min-width: 0;
  min-height: 0;
}

/* Right 38.5%: Thread-Stitched Dual-Ledger Book (户部度支 · 明暗双账 — 720p zero-scroll fit) */
.tm05-ledger-wrap {
  position: absolute;
  right: 2%;
  top: 10.2%;
  bottom: 3.6%;
  width: min(37.6%, 482px);
  z-index: 18;
  display: flex;
}
.tm05-ledger-book {
  position: relative;
  flex: 1;
  min-height: 0;
  background:
    repeating-linear-gradient(0deg, rgba(112, 88, 58, 0.04) 0 1px, transparent 1px 5px),
    repeating-linear-gradient(122deg, rgba(132, 104, 68, 0.032) 0 1px, transparent 1px 11px),
    radial-gradient(circle at 25% 20%, rgba(255, 250, 236, 0.54), transparent 58%),
    radial-gradient(circle at 80% 86%, rgba(138, 105, 62, 0.24), transparent 56%),
    linear-gradient(180deg, #EFE4CE 0%, #DFCEAE 100%);
  border: 2px solid #2A221A;
  border-right: 20px solid #28364E;
  box-shadow:
    -12px 14px 34px rgba(24, 18, 12, 0.38),
    inset 0 0 34px rgba(84, 58, 30, 0.24),
    inset 0 0 0 4px rgba(238, 226, 202, 0.86),
    inset 0 0 0 5.5px #3D3226;
  padding: 12px 18px 12px;
  display: flex;
  flex-direction: column;
  justify-content: space-between;
  gap: 6px;
  overflow-y: auto;
  overflow-x: hidden;
  scrollbar-width: none;
  -ms-overflow-style: none;
}
.tm05-ledger-book::after {
  content: "";
  position: absolute;
  top: 12%;
  bottom: 12%;
  right: -16px;
  width: 12px;
  pointer-events: none;
  background:
    linear-gradient(90deg, rgba(244, 236, 220, 0.78) 0 100%) 0 0 / 12px 2px no-repeat,
    linear-gradient(90deg, rgba(244, 236, 220, 0.78) 0 100%) 0 33% / 12px 2px no-repeat,
    linear-gradient(90deg, rgba(244, 236, 220, 0.78) 0 100%) 0 66% / 12px 2px no-repeat,
    linear-gradient(90deg, rgba(244, 236, 220, 0.78) 0 100%) 0 100% / 12px 2px no-repeat;
}
.tm05-ledger-book::-webkit-scrollbar,
.tm06-dossier-sheet::-webkit-scrollbar {
  display: none;
}
.tm05-ledger-title {
  text-align: center;
  padding: 4px 10px;
  border: 2px solid #2E251C;
  box-shadow: inset 0 0 0 2px #EFE5D0, inset 0 0 0 3px rgba(46, 37, 28, 0.55);
  font-family: var(--tm-display, "KaiTi", "STKaiti", serif);
  font-size: clamp(18px, 1.55vw, 21px);
  font-weight: 700;
  letter-spacing: 0.18em;
  color: #1E1813;
}
.tm05-dual-box {
  padding: 7px 10px;
  border: 1.5px solid #3C3125;
  background: rgba(249, 243, 231, 0.68);
  display: flex;
  flex-direction: column;
  gap: 4px;
}
.tm05-dual-row {
  display: flex;
  align-items: baseline;
  justify-content: space-between;
  gap: 8px;
  font-size: clamp(13.5px, 1.2vw, 16px);
}
.tm05-audited-num {
  position: relative;
  color: #9E221B;
  font-weight: 700;
  padding-bottom: 3px;
}
.tm05-inner-strip {
  display: flex;
  align-items: center;
  justify-content: space-between;
  gap: 8px;
  padding-top: 5px;
  border-top: 1px dashed rgba(74, 61, 46, 0.35);
  font-size: 11.5px;
  color: #4A3E31;
}
.tm05-inner-seal-btn {
  font-family: inherit;
  font-size: 11.5px;
  font-weight: 700;
  letter-spacing: 0.1em;
  padding: 3px 10px;
  background: linear-gradient(180deg, #B32B21 0%, #861B14 100%);
  color: #FDF3E4;
  border: 1px solid #5E120C;
  border-radius: 2px;
  cursor: pointer;
}
.tm05-inner-seal-btn:disabled {
  opacity: 0.42;
  cursor: default;
}
.tm05-abacus-stack {
  display: flex;
  flex-direction: column;
  gap: 2px;
}
.tm05-launch-btn {
  width: 90%;
  align-self: center;
  font-family: inherit;
  font-size: clamp(13.5px, 1.2vw, 16px);
  font-weight: 700;
  letter-spacing: 0.14em;
  padding: 9px 16px;
  color: #FDF3E4;
  background: linear-gradient(180deg, #BD3529 0%, #8E1E16 55%, #6B130D 100%);
  border: 2px solid #5C110C;
  border-radius: 24px;
  box-shadow:
    inset 0 1px 0 rgba(255, 236, 198, 0.45),
    inset 0 -2px 4px rgba(48, 8, 4, 0.55),
    inset 0 0 0 2px rgba(244, 212, 152, 0.38),
    0 6px 14px rgba(84, 16, 12, 0.42);
  cursor: pointer;
  transition: transform 0.14s ease, filter 0.14s ease;
}
.tm05-launch-btn:hover:enabled {
  transform: translateY(-1px);
  filter: brightness(1.08);
}
.tm05-launch-btn:active:enabled {
  transform: translateY(1px) scale(0.985);
}
.tm05-launch-btn:disabled {
  opacity: 0.56;
  cursor: default;
  background: linear-gradient(180deg, #5A5248 0%, #3E3831 100%);
  border-color: #2C2722;
}

/* ========== 06 锦衣卫北镇抚司·京师密网 ========== */
.tm06-root {
  position: relative;
  width: 100%;
  height: 100%;
  min-height: 0;
  overflow: hidden;
  display: flex;
  flex-direction: column;
  background: #100F0D;
  color: #E7DAC4;
  font-family: var(--tm-ui-font, "Microsoft YaHei UI", "Noto Sans SC", sans-serif);
}
.tm06-header {
  position: relative;
  z-index: 25;
  height: 58px;
  flex: none;
  display: flex;
  align-items: center;
  justify-content: space-between;
  padding: 0 24px;
  background: linear-gradient(180deg, rgba(16, 15, 13, 0.96) 0%, rgba(24, 21, 18, 0.9) 100%);
  border-bottom: 1.5px solid rgba(184, 149, 79, 0.52);
}
.tm06-title-group {
  display: flex;
  align-items: center;
  gap: 10px;
}
.tm06-title {
  font-family: var(--tm-display, "KaiTi", "STKaiti", serif);
  font-size: clamp(20px, 1.9vw, 25px);
  font-weight: 700;
  letter-spacing: 0.14em;
  color: #DFC383;
}
.tm06-header-right {
  display: flex;
  align-items: center;
  gap: 12px;
}
.tm06-agent-badge {
  padding: 5px 14px;
  background: rgba(24, 20, 15, 0.92);
  border: 1.5px solid #B8954F;
  border-radius: 16px;
  color: #EBD29B;
  font-size: 13px;
  font-weight: 700;
  letter-spacing: 0.1em;
}
.tm06-audit-btn {
  font-family: inherit;
  font-size: 13px;
  font-weight: 700;
  letter-spacing: 0.14em;
  padding: 6px 16px;
  background: linear-gradient(180deg, #B32B21 0%, #7C1811 100%);
  color: #FFF6E8;
  border: 1.5px solid #ECC97B;
  box-shadow: inset 0 0 0 1px rgba(255, 240, 206, 0.3), 0 3px 12px rgba(178, 43, 33, 0.48);
  border-radius: 4px;
  cursor: pointer;
  transition: transform 0.14s ease, filter 0.14s ease;
}
.tm06-audit-btn:hover:enabled {
  transform: translateY(-1px);
  filter: brightness(1.12);
}
.tm06-audit-btn:disabled {
  opacity: 0.42;
  cursor: default;
}

.tm06-body {
  position: relative;
  z-index: 10;
  flex: 1;
  min-height: 0;
  display: grid;
  grid-template-columns: 62% 38%;
}
.tm06-web-stage {
  position: relative;
  width: 100%;
  height: 100%;
  min-height: 0;
  overflow: hidden;
}
.tm06-hub-plaque {
  position: absolute;
  left: 54.5%;
  top: 51%;
  transform: translate(-50%, -50%);
  z-index: 10;
  padding: 5px 14px;
  background: rgba(18, 15, 12, 0.9);
  border: 1.5px solid #C8A458;
  color: #F0DAAB;
  font-size: 14px;
  font-weight: 700;
  letter-spacing: 0.2em;
  box-shadow: 0 0 22px rgba(200, 40, 30, 0.48);
  pointer-events: none;
}
.tm06-thread-tag {
  position: absolute;
  transform: translate(-50%, -50%);
  z-index: 12;
  padding: 2px 8px;
  background: rgba(20, 14, 12, 0.92);
  border: 1px solid #B82921;
  color: #F4C3B8;
  font-size: 11px;
  font-weight: 700;
  letter-spacing: 0.08em;
  white-space: nowrap;
  pointer-events: none;
  box-shadow: 0 2px 8px rgba(0, 0, 0, 0.72);
}
.tm06-thread-tag.hooked {
  background: #8F1B14;
  color: #FFF3E5;
  border-color: #E7BC6D;
}
.tm06-target-node {
  position: absolute;
  transform: translate(-50%, -50%);
  z-index: 15;
  background: none;
  border: 0;
  padding: 0;
  cursor: pointer;
  display: flex;
  flex-direction: column;
  align-items: center;
  gap: 5px;
  font-family: inherit;
  transition: transform 0.16s ease;
}
.tm06-target-node:hover {
  transform: translate(-50%, -50%) scale(1.06);
}
.tm06-portrait-ring {
  position: relative;
  width: clamp(82px, 7.6vw, 110px);
  height: clamp(82px, 7.6vw, 110px);
  border-radius: 50%;
  padding: 3px;
  background: linear-gradient(145deg, #A2834A, #3A2C1B);
  box-shadow: 0 8px 24px rgba(0, 0, 0, 0.82);
  overflow: hidden;
  transition: box-shadow 0.18s ease, background 0.18s ease;
}
.tm06-portrait-ring::after {
  content: "";
  position: absolute;
  inset: 3px;
  border-radius: 50%;
  pointer-events: none;
  box-shadow: inset 0 0 22px 8px rgba(14, 11, 8, 0.68);
}
.tm06-target-node.selected .tm06-portrait-ring {
  background: linear-gradient(145deg, #F0C76B, #C82C20, #F0C76B);
  box-shadow: 0 0 26px rgba(235, 190, 92, 0.78), 0 8px 24px rgba(0, 0, 0, 0.88);
}
.tm06-portrait-ring img {
  width: 100%;
  height: 100%;
  border-radius: 50%;
  object-fit: cover;
  object-position: center top;
  filter: brightness(0.84) sepia(0.24) contrast(1.1);
  display: block;
}
.tm06-node-tag {
  padding: 3px 11px;
  background: rgba(18, 15, 12, 0.92);
  border: 1px solid #967740;
  color: #EFE0C2;
  font-size: 12.5px;
  font-weight: 700;
  letter-spacing: 0.1em;
  white-space: nowrap;
}
.tm06-target-node.selected .tm06-node-tag {
  background: #8E1E17;
  border-color: #E7C374;
  color: #FFF7E9;
}
.tm06-swap-bar {
  position: absolute;
  left: 54.5%;
  bottom: 12px;
  transform: translateX(-50%);
  z-index: 16;
  display: flex;
  gap: 6px;
}
.tm06-swap-btn {
  font-family: inherit;
  font-size: 11.5px;
  padding: 3px 10px;
  background: rgba(18, 15, 12, 0.86);
  border: 1px solid rgba(184, 149, 79, 0.55);
  color: #DFC896;
  cursor: pointer;
}

/* Right 38% Bamboo-Slip & Wax-Seal Top-Secret Dossier (北镇抚司绝密档) */
.tm06-dossier-col {
  position: relative;
  height: 100%;
  padding: 16px 26px 20px 8px;
  display: flex;
  min-height: 0;
}
.tm06-dossier-wrap {
  position: relative;
  flex: 1;
  min-height: 0;
  display: flex;
  filter: drop-shadow(-8px 14px 28px rgba(0, 0, 0, 0.72));
}
.tm06-bamboo-spine {
  width: 34px;
  flex: none;
  background:
    repeating-linear-gradient(
      90deg,
      #8E754E 0 7px,
      #59452A 7px 8.5px,
      #A2875C 8.5px 15px,
      #4A3720 15px 16.5px
    );
  border: 1px solid #3B2B18;
  border-radius: 4px 0 0 4px;
  position: relative;
}
.tm06-bamboo-spine::before,
.tm06-bamboo-spine::after {
  content: "";
  position: absolute;
  left: 0;
  right: 0;
  height: 5px;
  background: #2C2115;
  box-shadow: 0 1px 0 rgba(235, 204, 145, 0.35);
}
.tm06-bamboo-spine::before { top: 22%; }
.tm06-bamboo-spine::after { bottom: 22%; }

.tm06-dossier-sheet {
  position: relative;
  flex: 1;
  min-height: 0;
  background:
    repeating-linear-gradient(0deg, rgba(96, 74, 46, 0.048) 0 1px, transparent 1px 5px),
    repeating-linear-gradient(115deg, rgba(114, 86, 52, 0.036) 0 1px, transparent 1px 10px),
    radial-gradient(circle at 24% 20%, rgba(255, 248, 230, 0.52), transparent 56%),
    radial-gradient(circle at 86% 85%, rgba(110, 78, 42, 0.28), transparent 58%),
    linear-gradient(180deg, #E6D6B8 0%, #D1BC97 100%);
  border: 1.5px solid #594630;
  border-left: 0;
  box-shadow: inset 0 0 36px rgba(68, 44, 20, 0.3), inset 0 0 0 3px rgba(244, 232, 206, 0.42);
  padding: 16px 22px 16px;
  color: #1F1813;
  display: flex;
  flex-direction: column;
  justify-content: space-between;
  gap: 9px;
  overflow-y: auto;
  overflow-x: hidden;
  scrollbar-width: none;
  -ms-overflow-style: none;
}
.tm06-dossier-band {
  text-align: center;
  padding: 6px 10px;
  background: linear-gradient(90deg, rgba(126, 26, 20, 0.12), rgba(126, 26, 20, 0.25), rgba(126, 26, 20, 0.12));
  border-top: 2px solid #7E1A14;
  border-bottom: 2px solid #7E1A14;
  font-size: 18px;
  font-weight: 700;
  letter-spacing: 0.22em;
  color: #2B1712;
}
.tm06-case-head {
  font-size: clamp(17px, 1.6vw, 22px);
  font-weight: 700;
  letter-spacing: 0.1em;
  color: #1E1610;
}
.tm06-proof-stamp {
  align-self: flex-end;
  padding: 4px 12px;
  border: 2px solid #9E221B;
  color: #9E221B;
  font-size: 13.5px;
  font-weight: 700;
  letter-spacing: 0.14em;
  transform: rotate(-4.5deg);
  background: rgba(255, 246, 236, 0.6);
}
.tm06-proof-stamp.muted {
  border-color: #5D4E3D;
  color: #5D4E3D;
}
.tm06-case-body {
  font-size: 15px;
  line-height: 1.8;
  color: #261E16;
  padding: 8px 4px;
  border-top: 1px dashed rgba(94, 72, 48, 0.38);
  border-bottom: 1px dashed rgba(94, 72, 48, 0.38);
}
.tm06-wax-seal {
  position: absolute;
  right: 6px;
  top: 50%;
  width: 44px;
  height: 44px;
  pointer-events: none;
  z-index: 20;
  opacity: 0.92;
}
.tm06-action-stack {
  display: flex;
  flex-direction: column;
  gap: 9px;
}
.tm06-dark-btn {
  font-family: inherit;
  font-size: 14.5px;
  font-weight: 700;
  letter-spacing: 0.14em;
  padding: 10px 14px;
  color: #F4E6CA;
  background: linear-gradient(180deg, #352B22 0%, #1C1611 55%, #120E0A 100%);
  border: 1.5px solid #B8954F;
  box-shadow:
    inset 0 1px 0 rgba(255, 236, 194, 0.28),
    inset 0 -2px 4px rgba(0, 0, 0, 0.7),
    0 4px 12px rgba(0, 0, 0, 0.42);
  border-radius: 3px;
  cursor: pointer;
  transition: transform 0.14s ease, filter 0.14s ease;
}
.tm06-dark-btn:hover:enabled {
  transform: translateY(-1px);
  filter: brightness(1.14);
}
.tm06-dark-btn:active:enabled {
  transform: translateY(1px) scale(0.985);
}
.tm06-dark-btn.crimson {
  background: linear-gradient(180deg, #9C251C 0%, #6D150F 58%, #520E09 100%);
  border-color: #E7C374;
}
.tm06-dark-btn:disabled {
  opacity: 0.4;
  cursor: default;
}

@media (max-width: 1020px) {
  .tm05-ledger-wrap {
    position: relative;
    right: auto;
    top: auto;
    bottom: auto;
    width: 94%;
    margin: 220px auto 16px;
  }
  .tm06-body {
    grid-template-columns: 1fr;
    overflow-y: auto;
  }
}
`;

export function createFiscalAndShadowScreens({
  React,
  primitives = {},
  atmosphereFx = null,
  PlumPolicyTree = null,
  resolveAssetUrl = () => '',
  playSfx = () => {},
  triggerSealFx = () => {},
  resolvePortrait = () => 'portrait_revenue_scholar.jpg',
  renderReturnSeal,
}) {
  const h = React.createElement;
  const CarvedAbacus = atmosphereFx?.CarvedAbacusSlider || null;
  const FallbackAbacus = primitives?.AbacusSlider || null;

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

  // Bespoke 5-petal Plum Blossom SVG Medallion
  function PlumBlossomSvg({ unlocked, inProgress }) {
    const petalFill = unlocked ? '#B92921' : inProgress ? '#D48A34' : '#DDD6C9';
    const petalStroke = unlocked ? '#6B130E' : inProgress ? '#8C4E12' : '#6A6257';
    const centerFill = unlocked ? '#F5DC93' : inProgress ? '#FFF0BA' : '#8A7E6E';
    const petals = [0, 72, 144, 216, 288];

    return h(
      'svg',
      { width: 58, height: 58, viewBox: '0 0 64 64', 'aria-hidden': 'true' },
      petals.map(deg => {
        const rad = ((deg - 90) * Math.PI) / 180;
        const cx = 32 + Math.cos(rad) * (unlocked ? 14.5 : inProgress ? 12.5 : 10);
        const cy = 32 + Math.sin(rad) * (unlocked ? 14.5 : inProgress ? 12.5 : 10);
        return h('circle', {
          key: deg,
          cx: Number(cx.toFixed(1)),
          cy: Number(cy.toFixed(1)),
          r: unlocked ? 11.2 : inProgress ? 9.6 : 8.2,
          fill: petalFill,
          stroke: petalStroke,
          strokeWidth: 1.4,
          opacity: unlocked ? 0.96 : inProgress ? 0.92 : 0.75,
        });
      }),
      h('circle', { cx: 32, cy: 32, r: unlocked ? 6.4 : 5.2, fill: centerFill, stroke: petalStroke, strokeWidth: 1 }),
      unlocked
        ? petals.map(deg => {
            const rad = ((deg - 54) * Math.PI) / 180;
            return h('circle', {
              key: `st-${deg}`,
              cx: Number((32 + Math.cos(rad) * 8.5).toFixed(1)),
              cy: Number((32 + Math.sin(rad) * 8.5).toFixed(1)),
              r: 1.6,
              fill: '#FFF3C4',
            });
          })
        : null
    );
  }

  // =========================================================================
  // 05 变法国策与户部度支 (Ink Plum Blossom Tree + Dual-Ledger Rosewood Abacus)
  // =========================================================================
  function PlumReformScreen(props) {
    const { data, busy, onIntent } = props;
    const fis = data?.fiscalView || {
      treasuryReported: 0,
      treasuryAuditedEstimate: 0,
      innerTreasury: 0,
      arrearsReported: 0,
      levers: { landTaxRate: 50, frontierStipendRate: 60, reliefBudget: 20, espionageBudget: 35 },
      reforms: {},
      reformLaunchCost: 150000,
    };
    const reformsMeta = data?.frameworkMeta?.reforms || [];

    // Default select first un-unlocked reform (e.g. 考成法) so CTA button is immediately actionable!
    const defaultReformId =
      reformsMeta.find(r => !fis.reforms?.[r.id]?.unlocked)?.id || reformsMeta[0]?.id || 'kaocheng';
    const [selectedReformId, setSelectedReformId] = React.useState(defaultReformId);
    const [selectedNodeObj, setSelectedNodeObj] = React.useState(null);

    const staticTreeNodes = fis.policyTechTree?.nodes || [];
    const customTreeNodes = Array.isArray(fis.customReformNodes) ? fis.customReformNodes : [];
    const combinedNodes = [...staticTreeNodes, ...customTreeNodes];
    const matchedTreeNode =
      selectedNodeObj && (selectedNodeObj.id === selectedReformId || selectedNodeObj.legacyAlias === selectedReformId)
        ? selectedNodeObj
        : combinedNodes.find(n => n.id === selectedReformId || n.legacyAlias === selectedReformId) || null;

    const legacyMatch = reformsMeta.find(r => r.id === selectedReformId || r.id === matchedTreeNode?.legacyAlias) || null;
    const activeReform = matchedTreeNode || legacyMatch || reformsMeta[0] || { id: 'kaocheng_law', name: '考成法', parentIds: [], prereqs: [] };
    const readReformSt = id => {
      if (!id) return { unlocked: false, progress: 0 };
      const aliasMap = { kaocheng_law: 'kaocheng', maritime_opening: 'maritime_trade', hongyi_cannon: 'red_barbarian_cannon' };
      const a = fis.reforms?.[id];
      const b = aliasMap[id] ? fis.reforms?.[aliasMap[id]] : null;
      return {
        unlocked: Boolean(a?.unlocked || b?.unlocked),
        progress: Math.max(Number(a?.progress) || 0, Number(b?.progress) || 0),
      };
    };
    const activeState = readReformSt(activeReform.id);
    const reqParents = Array.isArray(activeReform.parentIds) ? activeReform.parentIds : activeReform.prereqs || [];
    const prereqsMet = reqParents.every(p => readReformSt(p).unlocked);
    const excludedById = (activeReform.exclusiveWith || []).find(exId => {
      const ex = readReformSt(exId);
      return ex.unlocked || ex.progress > 0;
    });
    const resolvePolicyName = idOrName => {
      const key = String(idOrName || '').trim();
      if (!key) return '前置国策';
      return (
        combinedNodes.find(n => n.id === key || n.legacyAlias === key)?.name ||
        reformsMeta.find(rm => rm.id === key)?.name ||
        FISCAL_REFORM_NAME_MAP[key] ||
        key
      );
    };
    const missingPrereqNames =
      Array.isArray(activeReform.missingParentNames) && activeReform.missingParentNames.length > 0
        ? activeReform.missingParentNames.map(resolvePolicyName)
        : reqParents
            .filter(p => !readReformSt(p).unlocked)
            .map(resolvePolicyName);

    const bgUrl = assetUrl('bg_05_plum_scroll.jpg', props.resolveAssetUrl);

    const corrPer = fis.corruptionPerceived;
    const corrMid =
      typeof corrPer === 'number'
        ? corrPer
        : corrPer && typeof corrPer.low === 'number'
          ? Math.round((corrPer.low + corrPer.high) / 2)
          : 50;

    const commitLever = (lever, val) => {
      onIntent(
        createPlayerIntent('EXECUTE_OPS', {
          ops: [{ type: 'ADJUST_FISCAL_LEVER', lever, value: val }],
        }),
        { sfx: 'abacus' }
      );
    };

    const renderAbacusRow = ({ label, lever, value, hint }) => {
      if (CarvedAbacus) {
        return h(
          'div',
          { key: lever, title: hint },
          h(CarvedAbacus, {
            label,
            value,
            hint: '',
            disabled: busy,
            compact: true,
            onSlideSound: () => sound('abacus', props.playSfx),
            onCommit: v => commitLever(lever, v),
          })
        );
      }
      if (FallbackAbacus) {
        return h(FallbackAbacus, {
          key: lever,
          label,
          value,
          hint: '',
          disabled: busy,
          onCommit: v => commitLever(lever, v),
        });
      }
      return null;
    };

    const launchBtnLabel = activeState.unlocked
      ? `《${activeReform.name}》已成祖制`
      : activeState.progress > 0
        ? `《${activeReform.name}》推行中 · ${activeState.progress}%`
        : excludedById
          ? `与已行互斥路线冲突`
          : !prereqsMet
            ? `需先完成《${missingPrereqNames.slice(0, 2).join('、')}》`
            : `颁行新法 · 开启《${activeReform.name}》`;

    const canLaunchReform = !busy && !activeState.unlocked && activeState.progress === 0 && !excludedById && prereqsMet;

    return h(
      'section',
      { className: 'tm05-root tm-scene-stage', 'aria-label': '变法国策与户部度支' },
      h('style', null, FISCAL_SHADOW_CSS),
      h('div', {
        className: 'tm-v4-bg-plate',
        style: bgUrl ? { backgroundImage: `url("${bgUrl}")` } : undefined,
      }),

      // Top-left calligraphy title
      h(
        'div',
        { className: 'tm05-title-stamp' },
        h('h1', { className: 'tm05-title-h1' }, '变法国策与户部度支'),
        h('span', { className: 'tm05-title-seal' }, '度支考成')
      ),

      // Top-right carved square red seal 回紫禁城
      renderReturnSeal({ label: '回紫禁城', variant: 'square', onClick: () => goBackMap(props) }),

      // Left 59%: Living 29+ Node Song-Ming Ink Plum Policy Tech Tree (with legacy fallback)
      PlumPolicyTree
        ? h(
            'div',
            { className: 'tm05-tree-stage' },
            h(PlumPolicyTree, {
              data,
              reforms: fis.reforms,
              customReformNodes: fis.customReformNodes,
              policyTechTree: fis.policyTechTree,
              busy,
              selectedReformId,
              resolveAssetUrl: props.resolveAssetUrl || resolveAssetUrl,
              playSfx: props.playSfx || playSfx,
              triggerSealFx: props.triggerSealFx || props.onTriggerSeal || triggerSealFx,
              onSelectReform: node => {
                if (node?.id) {
                  setSelectedReformId(node.id);
                  setSelectedNodeObj(node);
                }
              },
              onLaunchReform: reformId => {
                onIntent(
                  createPlayerIntent('EXECUTE_OPS', {
                    ops: [{ type: 'START_REFORM', reformId }],
                  }),
                  { sfx: 'bloom', sealText: '颁行新法' }
                );
              },
              onSproutAiReform: payload => {
                onIntent(createPlayerIntent('SPROUT_AI_REFORM', payload), {
                  sfx: 'bloom',
                  sealText: '御笔续枝',
                });
              },
              onIntent,
            })
          )
        : h(
            React.Fragment,
            null,
            reformsMeta.map(rm => {
              const pt = PLUM_V4_COORDS[rm.id] || { x: 30, y: 40 };
              const st = fis.reforms?.[rm.id] || { unlocked: false, progress: 0 };
              const isSelected = rm.id === activeReform.id;
              const statusClass = st.unlocked ? 'unlocked' : st.progress > 0 ? 'active-progress' : 'locked';
              return h(
                'button',
                {
                  key: rm.id,
                  type: 'button',
                  className: `tm05-plum-node ${statusClass}${isSelected ? ' selected' : ''}`,
                  style: { left: `${pt.x}%`, top: `${pt.y}%` },
                  onClick: () => {
                    sound('bloom', props.playSfx);
                    setSelectedReformId(rm.id);
                  },
                },
                h(
                  'div',
                  { className: 'tm05-plum-medallion' },
                  h(PlumBlossomSvg, { unlocked: st.unlocked, inProgress: st.progress > 0 })
                ),
                h('span', { className: 'tm05-plum-label' }, rm.name),
                st.unlocked
                  ? h('span', { className: 'tm05-plum-sub' }, '朱梅盛放')
                  : st.progress > 0
                    ? h('span', { className: 'tm05-plum-sub' }, `推行 ${st.progress}%`)
                    : null
              );
            }),
            h(
              'div',
              { className: 'tm05-reform-note' },
              h('strong', { style: { color: '#8F1E17' } }, `《${activeReform.name}》`),
              h(
                'span',
                null,
                `：${PLUM_V4_COORDS[activeReform.id]?.desc || '兴利除弊，重振纲纪'} · 开局耗太仓银 ${formatSilverWan(fis.reformLaunchCost)}`
              )
            )
          ),

      // Right 40%: Open Thread-Stitched Dual-Ledger Book (户部度支 · 明暗双账)
      h(
        'aside',
        { className: 'tm05-ledger-wrap' },
        h(
          'div',
          { className: 'tm05-ledger-book tm-stitched-book' },
          h('div', { className: 'tm05-ledger-title' }, '户部度支 · 明暗双账'),

          // Dual Ledger Comparison
          h(
            'div',
            { className: 'tm05-dual-box' },
            h(
              'div',
              { className: 'tm05-dual-row' },
              h('span', { style: { color: '#3F3428' } }, '户部奏报：'),
              h('strong', { style: { fontSize: '18px', color: '#1B1611' } }, formatSilverWan(fis.treasuryReported))
            ),
            h(
              'div',
              { className: 'tm05-dual-row' },
              h('span', { style: { color: '#3F3428' } }, '厂卫实核：'),
              h(
                'span',
                { className: 'tm05-audited-num' },
                `${formatRumorSilver(fis.treasuryAuditedEstimate)}${corrMid >= 50 ? '（截留偏重）' : ''}`,
                h(
                  'svg',
                  {
                    viewBox: '0 0 180 10',
                    preserveAspectRatio: 'none',
                    style: { position: 'absolute', left: 0, right: 0, bottom: 0, width: '100%', height: '6px' },
                    'aria-hidden': 'true',
                  },
                  h('path', {
                    d: 'M 2 6 Q 62 2 128 5 T 178 4',
                    fill: 'none',
                    stroke: '#B2281F',
                    strokeWidth: 3.2,
                    strokeLinecap: 'round',
                  })
                )
              )
            ),
            h(
              'div',
              { className: 'tm05-inner-strip' },
              h(
                'span',
                null,
                `内帑私库 ${formatSilverWan(fis.innerTreasury)} ｜ 积欠 ${formatSilverWan(fis.arrearsReported)}`
              ),
              h(
                'button',
                {
                  type: 'button',
                  className: 'tm05-inner-seal-btn',
                  disabled: busy || (fis.innerTreasury || 0) < 100000,
                  onClick: () => {
                    onIntent(
                      createPlayerIntent('EXECUTE_OPS', {
                        ops: [{ type: 'TRANSFER_INNER_TREASURY', amount: Math.min(200000, fis.innerTreasury) }],
                      }),
                      { sfx: 'abacus' }
                    );
                  },
                },
                '拨内帑'
              )
            )
          ),

          // 4 Tactile Carved Rosewood Abacus Sliders
          h(
            'div',
            { className: 'tm05-abacus-stack' },
            renderAbacusRow({
              label: '田赋税率',
              lever: 'landTaxRate',
              value: fis.levers.landTaxRate,
              hint: '逾六十五则民流，低于四十五配赈可归农',
            }),
            renderAbacusRow({
              label: '战事军饷',
              lever: 'frontierStipendRate',
              value: fis.levers.frontierStipendRate,
              hint: '足额支放消弭哗变之虞',
            }),
            renderAbacusRow({
              label: '赈灾拨款',
              lever: 'reliefBudget',
              value: fis.levers.reliefBudget,
              hint: '平抑民怨、化盗为民',
            }),
            renderAbacusRow({
              label: '厂卫密费',
              lever: 'espionageBudget',
              value: fis.levers.espionageBudget,
              hint: '增明暗双账核查与奏折密签洞察',
            })
          ),

          // Single Carved Vermilion Reform Launch Button
          h(
            'button',
            {
              type: 'button',
              className: 'tm05-launch-btn',
              disabled: !canLaunchReform,
              onClick: () => {
                onIntent(
                  createPlayerIntent('EXECUTE_OPS', {
                    ops: [{ type: 'START_REFORM', reformId: activeReform.id }],
                  }),
                  { sfx: 'bloom', sealText: '颁行新法' }
                );
              },
            },
            launchBtnLabel
          )
        )
      )
    );
  }

  // =========================================================================
  // 06 锦衣卫北镇抚司·京师密网 (Black-Gold Beijing Rubbing + Bamboo Dossier)
  // =========================================================================
  function JinyiweiWebScreen(props) {
    const { data, busy, onIntent } = props;
    const esp = data?.espionageView || {
      agentsTotal: 8,
      agentsActive: 0,
      auditCoverage: 0.25,
      missions: [],
      hooks: {},
    };
    const ministersMap = data?.courtView?.ministers || {};
    const allMinisters = Object.values(ministersMap);
    const officesMap = data?.courtView?.offices || {};

    // Prioritize 5 signature targets matching Concept Art 06 (Revenue, Eunuch, War, Qingliu/Works, Consort-Kin Zhou Kui)
    const preferredIds = [
      officesMap.ministry_revenue,
      officesMap.ceremonial_eunuch,
      officesMap.ministry_war,
      officesMap.ministry_works || officesMap.grand_secretary,
      allMinisters.find(m => m.factionId === 'consort_kin' && !m.officeId)?.id || officesMap.ministry_personnel,
    ].filter(Boolean);

    const orderedPool = [];
    const seen = new Set();
    for (const id of preferredIds) {
      if (ministersMap[id] && !seen.has(id)) {
        seen.add(id);
        orderedPool.push(ministersMap[id]);
      }
    }
    for (const m of allMinisters) {
      if (!seen.has(m.id)) {
        seen.add(m.id);
        orderedPool.push(m);
      }
    }

    const [pageOffset, setPageOffset] = React.useState(0);
    const maxOffset = Math.max(0, orderedPool.length - 5);
    const safeOffset = Math.min(Math.max(0, Number(pageOffset) || 0), maxOffset);
    const visibleTargets = orderedPool.slice(safeOffset, safeOffset + 5);

    const [selectedTargetId, setSelectedTargetId] = React.useState(visibleTargets[0]?.id || '');
    const selected = ministersMap[selectedTargetId] || visibleTargets[0] || allMinisters[0] || null;

    const bgUrl = assetUrl('bg_06_beijing_rubbing.jpg', props.resolveAssetUrl);

    const selectedHook = selected ? esp.hooks?.[selected.id] || null : null;
    const selectedMission = selected ? (esp.missions || []).find(ms => ms.targetMinisterId === selected.id) || null : null;
    const hasUsableHook = Boolean(selectedHook?.investigated && !selectedHook?.consumed);
    const idleAgents = Math.max(0, (esp.agentsTotal || 0) - (esp.agentsActive || 0));

    const proofBadgeText = !selected
      ? '待择密查'
      : hasUsableHook
        ? selectedHook.strength === 'strong'
          ? '铁证如山 · 强把柄'
          : '风闻有据 · 弱把柄'
        : selectedHook?.consumed
          ? '黑档已核销结案'
          : selectedMission
            ? `缇骑暗盯中 · ${selectedMission.progress}%`
            : '风闻待核';

    const integrityText =
      typeof selected?.integrityPerceived === 'number'
        ? `${selected.integrityPerceived}（实核）`
        : selected?.integrityPerceived?.low !== undefined
          ? `风闻 ${selected.integrityPerceived.low}~${selected.integrityPerceived.high}`
          : '未详';

    const dossierNarrative = !selected
      ? ''
      : hasUsableHook
        ? selectedHook.strength === 'strong'
          ? `北镇抚司缇骑查实：${selected.name}暗通门户、侵欺钱粮私庄甚巨。若诏狱抄家可追银二十八万两充饷；若留中敲打则必效死奉旨！`
          : `北镇抚司密报：查获${selected.name}私受炭敬冰敬实据。可籍没私产十一万两充饷，或留柄暖阁敲打以逼推新法。`
        : selected.blackmailed
          ? `${selected.name}旧档留中御前，畏威效死，今后承办圣旨执行度大幅跃升。`
          : selectedMission
            ? `在京暗桩已潜入${selected.name}府邸外围日夜盯梢，当前搜证进度 ${selectedMission.progress}%，月终将续呈密折。`
            : `目下尚无${selected.name}确凿阴私铁证。可密遣余闲缇骑立案暗查，待获把柄后再行要挟或抄家。`;

    return h(
      'section',
      { className: 'tm06-root tm-scene-stage', 'aria-label': '锦衣卫北镇抚司京师密网' },
      h('style', null, FISCAL_SHADOW_CSS),
      h('div', {
        className: 'tm-v4-bg-plate',
        style: bgUrl ? { backgroundImage: `url("${bgUrl}")` } : undefined,
      }),

      // Top Obsidian Bar
      h(
        'header',
        { className: 'tm06-header' },
        h(
          'div',
          { className: 'tm06-title-group' },
          h('span', { className: 'tm06-title' }, '锦衣卫北镇抚司 · 京师密网')
        ),
        h(
          'div',
          { className: 'tm06-header-right' },
          h(
            'div',
            { className: 'tm06-agent-badge' },
            `在京暗桩 ${esp.agentsActive}/${esp.agentsTotal} ｜ 账册暗核 ${Math.round((esp.auditCoverage || 0) * 100)}%`
          ),
          h(
            'button',
            {
              type: 'button',
              className: 'tm06-audit-btn',
              disabled: busy || idleAgents <= 0 || (esp.auditCoverage || 0) >= 0.95,
              title: '命北镇抚司会同六科突击核对太仓黄册 (+22% 透明)',
              onClick: () => {
                onIntent(
                  createPlayerIntent('EXECUTE_OPS', {
                    ops: [{ type: 'TIGHTEN_AUDIT_SWEEP' }],
                  }),
                  { sfx: 'whisper' }
                );
              },
            },
            '✦ 突击查账'
          ),
          renderReturnSeal({ label: '回紫禁城', variant: 'inline', onClick: () => goBackMap(props) })
        )
      ),

      // Main 62% Forbidden City Red-Silk Web | 38% Bamboo-Slip Top-Secret Dossier
      h(
        'div',
        { className: 'tm06-body' },
        h(
          'div',
          { className: 'tm06-web-stage' },
          // SVG Scarlet Silk Threads radiating from Forbidden City Hub (54.5%, 51%)
          h(
            'svg',
            {
              viewBox: '0 0 100 100',
              preserveAspectRatio: 'none',
              style: { position: 'absolute', inset: 0, width: '100%', height: '100%', pointerEvents: 'none', zIndex: 6 },
              'aria-hidden': 'true',
            },
            visibleTargets.map((m, idx) => {
              const slot = SHADOW_WEB_SLOTS[idx];
              if (!slot) return null;
              const isSel = selected && selected.id === m.id;
              const hk = esp.hooks?.[m.id];
              const activeRed = Boolean((hk?.investigated && !hk?.consumed) || isSel);
              return h('line', {
                key: m.id,
                x1: 54.5,
                y1: 51,
                x2: slot.x,
                y2: slot.y,
                stroke: activeRed ? '#D93125' : '#9E221B',
                strokeWidth: activeRed ? 0.55 : 0.35,
                strokeDasharray: hk?.investigated ? undefined : '1.4 0.8',
                opacity: activeRed ? 0.96 : 0.72,
              });
            })
          ),

          // Forbidden City Center Hub
          h('div', { className: 'tm06-hub-plaque' }, '紫禁城'),

          // Thread Status Tags + 5 Target Portraits
          visibleTargets.map((m, idx) => {
            const slot = SHADOW_WEB_SLOTS[idx];
            if (!slot) return null;
            const hk = esp.hooks?.[m.id];
            const ms = (esp.missions || []).find(x => x.targetMinisterId === m.id);
            const hooked = Boolean(hk?.investigated && !hk?.consumed);
            const tagText = hooked
              ? '已掌握把柄'
              : m.blackmailed
                ? '已留柄挟制'
                : ms
                  ? `监听中 ${ms.progress}%`
                  : '未立暗档';
            const isSel = selected && selected.id === m.id;
            const pUrl = assetUrl(resolvePortrait(m), props.resolveAssetUrl);

            return h(
              React.Fragment,
              { key: m.id },
              h(
                'div',
                {
                  className: 'tm06-thread-tag' + (hooked ? ' hooked' : ''),
                  style: {
                    left: `${slot.tagX}%`,
                    top: `${slot.tagY}%`,
                    transform: `translate(-50%, -50%) rotate(${slot.angle}deg)`,
                  },
                },
                tagText
              ),
              h(
                'button',
                {
                  type: 'button',
                  className: 'tm06-target-node' + (isSel ? ' selected' : ''),
                  style: { left: `${slot.x}%`, top: `${slot.y}%` },
                  onClick: () => {
                    sound('whisper', props.playSfx);
                    setSelectedTargetId(m.id);
                  },
                },
                h(
                  'div',
                  { className: 'tm06-portrait-ring' },
                  pUrl
                    ? h('img', { src: pUrl, alt: m.name })
                    : h('div', { style: { width: '100%', height: '100%', display: 'grid', placeItems: 'center', background: '#262019' } }, m.name)
                ),
                h('span', { className: 'tm06-node-tag' }, `${m.officeTitle}·${m.name}`)
              )
            );
          }),

          orderedPool.length > 5
            ? h(
                'div',
                { className: 'tm06-swap-bar' },
                h(
                  'button',
                  {
                    type: 'button',
                    className: 'tm06-swap-btn',
                    onClick: () => {
                      sound('scroll', props.playSfx);
                      setPageOffset(safeOffset === 0 ? maxOffset : 0);
                    },
                  },
                  safeOffset === 0 ? '换察其余京官 ›' : '‹ 返回核心五臣'
                )
              )
            : null
        ),

        // Right 38%: Bamboo-Slip & Wax-Seal Top-Secret Dossier
        h(
          'aside',
          { className: 'tm06-dossier-col' },
          selected
            ? h(
                'div',
                { className: 'tm06-dossier-wrap tm-bamboo-dossier' },
                h('div', { className: 'tm06-bamboo-spine', 'aria-hidden': 'true' }),
                h(
                  'div',
                  { className: 'tm06-dossier-sheet' },
                  // Decorative Crimson Wax Seal on right edge
                  h(
                    'svg',
                    { className: 'tm06-wax-seal', viewBox: '0 0 60 60', 'aria-hidden': 'true' },
                    h('circle', { cx: 30, cy: 30, r: 24, fill: '#9A1F18', stroke: '#63100B', strokeWidth: 2.5 }),
                    h('circle', { cx: 30, cy: 30, r: 17, fill: 'none', stroke: '#D46055', strokeWidth: 1.5 }),
                    h(
                      'text',
                      { x: 30, y: 35, textAnchor: 'middle', fill: '#F7DFC9', fontSize: '14', fontWeight: '700' },
                      '密'
                    )
                  ),

                  h('div', { className: 'tm06-dossier-band' }, '北镇抚司绝密档'),

                  h(
                    'div',
                    { style: { display: 'flex', flexDirection: 'column', gap: '8px' } },
                    h('div', { className: 'tm06-case-head' }, `${selected.officeTitle} · ${selected.name}`),
                    h('div', { className: 'tm06-proof-stamp' + (hasUsableHook ? '' : ' muted') }, proofBadgeText),
                    h(
                      'div',
                      { style: { fontSize: '12.5px', color: '#4E4132', display: 'flex', gap: '12px', flexWrap: 'wrap' } },
                      h('span', null, `派系：${selected.factionName}`),
                      h('span', null, `清廉：${integrityText}`),
                      h('span', null, `忠悃：${selected.loyaltyKnown !== null ? selected.loyaltyKnown : '风闻莫测'}`)
                    ),
                    h('div', { className: 'tm06-case-body' }, dossierNarrative)
                  ),

                  // 3 Black-Gold Lacquer Buttons (1:1 vs Concept Art 06)
                  h(
                    'div',
                    { className: 'tm06-action-stack' },
                    h(
                      'button',
                      {
                        type: 'button',
                        className: 'tm06-dark-btn crimson',
                        disabled: busy || !hasUsableHook,
                        onClick: () => {
                          onIntent(
                            createPlayerIntent('EXECUTE_OPS', {
                              ops: [
                                { type: 'BLACKMAIL_MINISTER', ministerId: selected.id },
                                { type: 'CONSUME_MINISTER_HOOK', ministerId: selected.id },
                              ],
                            }),
                            { sfx: 'seal', sealText: '留柄要挟' }
                          );
                        },
                      },
                      '留柄要挟 · 逼推新法'
                    ),
                    h(
                      'button',
                      {
                        type: 'button',
                        className: 'tm06-dark-btn',
                        disabled: busy || !hasUsableHook,
                        onClick: () => {
                          onIntent(
                            createPlayerIntent('EXECUTE_OPS', {
                              ops: [
                                { type: 'CONFISCATE_ILLICIT_ESTATE', ministerId: selected.id },
                                { type: 'CONSUME_MINISTER_HOOK', ministerId: selected.id },
                              ],
                            }),
                            { sfx: 'seal', sealText: '诏狱抄家' }
                          );
                        },
                      },
                      '诏狱抄家 · 充盈内帑'
                    ),
                    hasUsableHook
                      ? h(
                          'button',
                          {
                            type: 'button',
                            className: 'tm06-dark-btn',
                            disabled: busy,
                            onClick: () => {
                              onIntent(
                                createPlayerIntent('EXECUTE_OPS', {
                                  ops: [
                                    { type: 'PUNISH_MINISTER', ministerId: selected.id, severity: 'dismissed' },
                                    { type: 'CONSUME_MINISTER_HOOK', ministerId: selected.id },
                                  ],
                                }),
                                { sfx: 'drum', sealText: '革职拿问' }
                              );
                            },
                          },
                          '密折示众 · 革职拿问'
                        )
                      : h(
                          'button',
                          {
                            type: 'button',
                            className: 'tm06-dark-btn',
                            disabled: busy || Boolean(selectedMission) || idleAgents <= 0 || Boolean(selectedHook?.investigated),
                            onClick: () => {
                              onIntent(
                                createPlayerIntent('EXECUTE_OPS', {
                                  ops: [{ type: 'DISPATCH_JINYIWEI_INVESTIGATION', targetMinisterId: selected.id }],
                                }),
                                { sfx: 'whisper' }
                              );
                            },
                          },
                          selectedMission
                            ? `缇骑暗查中 (${selectedMission.progress}%)`
                            : selectedHook?.investigated
                              ? '黑档已录库'
                              : '密遣缇骑 · 立案暗查'
                        )
                  )
                )
              )
            : null
        )
      )
    );
  }

  return Object.freeze({
    [V4_SCREENS.PLUM_REFORM]: PlumReformScreen,
    [V4_SCREENS.JINYIWEI_WEB]: JinyiweiWebScreen,
  });
}
