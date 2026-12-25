import { V4_SCREENS, createPlayerIntent, formatSilverWan } from '../contracts.mjs';

/**
 * Layer 4a V4 Museum-Grade Inner Scrolls — Part 1:
 * - 02 御案批红 (bg_02_imperial_desk.jpg · Vertical-rl Concertina Memorial + Cinnabar Brush Preview)
 * - 03 奉天殿·内阁六部水墨官制谱 (bg_03_court_palace.jpg · Octagonal Network + Stitched Assessment Folio)
 * - 04 金銮廷议·三立轴争鸣与黄绫颁诏台 (bg_04_golden_hall.jpg · 3 Silk Hanging Scrolls + Yellow Edict Scroll)
 *
 * Strictly decoupled from Layer 1/2/3/4b. All top-level identifiers globally unique for build.mjs bundling.
 */

const DESK_COURT_OCTAGON_NODES = Object.freeze([
  { officeId: 'grand_secretary', title: '内阁首辅', x: 27, y: 20, side: 'left' },
  { officeId: 'ceremonial_eunuch', title: '司礼监掌印', x: 73, y: 20, side: 'right' },
  { officeId: 'ministry_personnel', title: '吏部尚书', x: 12, y: 50, side: 'left' },
  { officeId: 'ministry_revenue', title: '户部尚书', x: 34, y: 56, side: 'left' },
  { officeId: 'ministry_rites', title: '礼部尚书', x: 66, y: 56, side: 'right' },
  { officeId: 'ministry_works', title: '工部尚书', x: 88, y: 50, side: 'right' },
  { officeId: 'ministry_war', title: '兵部尚书', x: 34, y: 84, side: 'left' },
  { officeId: 'ministry_justice', title: '刑部尚书', x: 66, y: 84, side: 'right' },
]);

const DESK_COURT_CSS = `
/* ========== 02 御案批红 ========== */
.tm02-root {
  position: relative;
  width: 100%;
  height: 100vh;
  min-height: 640px;
  overflow: hidden;
  background: radial-gradient(ellipse at 50% 45%, #241F1A 0%, #100E0C 100%);
  color: #1A1714;
  font-family: var(--tm-serif, "Noto Serif SC", "Songti SC", serif);
}
.tm02-topbar-meta {
  position: absolute;
  top: 16px;
  left: 24px;
  z-index: 24;
  display: flex;
  align-items: center;
  gap: 8px;
  padding: 6px 14px;
  background: rgba(18, 15, 12, 0.82);
  border: 1px solid rgba(184, 149, 79, 0.55);
  box-shadow: 0 6px 18px rgba(0, 0, 0, 0.45);
  color: #EAE0CC;
  font-size: 13px;
  letter-spacing: 0.12em;
}
.tm02-nav-arrow {
  background: rgba(45, 37, 29, 0.9);
  color: #E2C584;
  border: 1px solid rgba(184, 149, 79, 0.55);
  padding: 2px 9px;
  font-family: inherit;
  font-size: 12px;
  cursor: pointer;
}
.tm02-nav-arrow:hover:enabled {
  background: #9E221B;
  color: #FFF5E6;
  border-color: #E2C584;
}
.tm02-nav-arrow:disabled {
  opacity: 0.35;
  cursor: default;
}
.tm02-urgent-dot {
  display: inline-block;
  padding: 1px 7px;
  background: #9E221B;
  color: #FBF1E3;
  font-size: 11px;
  letter-spacing: 0.1em;
  border: 1px solid rgba(235, 198, 130, 0.5);
}
@keyframes tm02-retire-glow {
  0%, 100% { box-shadow: 0 0 8px rgba(214, 172, 92, 0.32), inset 0 1px 0 rgba(255, 240, 200, 0.3); }
  50% { box-shadow: 0 0 18px rgba(235, 186, 94, 0.72), inset 0 1px 0 rgba(255, 246, 218, 0.55); }
}
.tm02-retire-btn {
  margin-left: 4px;
  font-family: inherit;
  font-size: 12px;
  font-weight: 700;
  letter-spacing: 0.12em;
  padding: 4px 12px;
  background: linear-gradient(180deg, #355650 0%, #203734 100%);
  color: #F3EAD6;
  border: 1px solid #C8A55C;
  border-radius: 3px;
  box-shadow: inset 0 1px 0 rgba(255, 242, 206, 0.28), 0 3px 10px rgba(0, 0, 0, 0.45);
  cursor: pointer;
  white-space: nowrap;
  transition: transform 0.14s ease, filter 0.14s ease;
}
.tm02-retire-btn.weary {
  background: linear-gradient(180deg, #6B4D25 0%, #3F2C14 100%);
  border-color: #EBC878;
  color: #FFF4DC;
  animation: tm02-retire-glow 2.4s ease-in-out infinite;
}
.tm02-retire-btn:hover:enabled {
  transform: translateY(-1px);
  filter: brightness(1.14);
}
.tm02-retire-btn:active:enabled {
  transform: translateY(1px) scale(0.98);
}

/* Open concertina memorial aligned directly to bg_02_imperial_desk.jpg painted pages */
.tm02-book-frame {
  position: absolute;
  left: 27.6%;
  right: 27.6%;
  top: 30.8%;
  bottom: 20.5%;
  z-index: 12;
  display: grid;
  grid-template-columns: 1fr 1fr;
  gap: 2.2%;
}
.tm02-book-frame.fallback-book {
  left: 17.5%;
  right: 17.5%;
  top: 25.5%;
  bottom: 19%;
  padding: 12px 20px;
  gap: 0;
  background: linear-gradient(180deg, #242A3E 0%, #1C2132 100%);
  border: 1px solid rgba(184, 149, 79, 0.42);
  box-shadow: 0 22px 48px rgba(0, 0, 0, 0.68);
  border-radius: 3px;
}
.tm02-page {
  position: relative;
  height: 100%;
  min-height: 0;
  padding: 10px 12px;
  overflow: hidden;
  display: flex;
}
.tm02-book-frame.fallback-book .tm02-page {
  background:
    repeating-linear-gradient(
      to left,
      transparent 0 36px,
      rgba(96, 62, 46, 0.24) 36px 37px
    ),
    radial-gradient(ellipse at 50% 45%, #F2E9D6 0%, #E3D4B8 75%, #D3C1A0 100%);
  border: 2px solid #3C3228;
}
.tm02-page-left {
  justify-content: space-between;
  align-items: stretch;
  gap: 8px;
}
.tm02-page-right {
  flex-direction: column;
  justify-content: space-between;
  cursor: pointer;
}
.tm02-slip-rail {
  flex: 0 0 36%;
  min-width: 0;
  height: 100%;
  display: flex;
  flex-direction: column;
  justify-content: flex-end;
  gap: 8px;
  padding: 2px 2px 4px 0;
  z-index: 4;
}
.tm02-vtext-memorial {
  flex: 1 1 62%;
  min-width: 0;
  writing-mode: vertical-rl;
  text-orientation: upright;
  height: 100%;
  overflow-x: auto;
  overflow-y: hidden;
  scrollbar-width: none;
  -ms-overflow-style: none;
  font-size: clamp(12.5px, 1.05vw, 15.5px);
  line-height: 1.72;
  letter-spacing: 0.1em;
  color: #1D1814;
  padding-right: 4px;
}
.tm02-vtext-memorial::-webkit-scrollbar,
.tm02-vtext-rescript::-webkit-scrollbar,
.tm03-stitched-book::-webkit-scrollbar,
.tm04-scroll-summary::-webkit-scrollbar,
.tm04-edict-scroll::-webkit-scrollbar {
  display: none;
}
.tm02-vtext-author {
  font-weight: 700;
  color: #2B2118;
  margin-left: 6px;
}
.tm02-vtext-title {
  font-weight: 700;
  color: #6B231B;
  margin-left: 5px;
}

/* Tilted Cabinet Ticket Slip (内阁票拟贴签 — aged Xuan paper fiber grain, zero text overlap) */
.tm02-cabinet-slip {
  position: relative;
  width: 100%;
  max-height: 55%;
  padding: 7px 6px;
  background:
    repeating-linear-gradient(0deg, rgba(110, 86, 56, 0.045) 0 1px, transparent 1px 4px),
    radial-gradient(circle at 25% 20%, rgba(255, 250, 236, 0.5), transparent 65%),
    linear-gradient(170deg, #F4E9D2 0%, #E0CFAF 100%);
  border: 1px solid #8A7454;
  box-shadow: inset 0 0 14px rgba(102, 74, 42, 0.18), 2px 5px 12px rgba(18, 12, 8, 0.34);
  transform: rotate(-3.2deg);
  writing-mode: vertical-rl;
  text-orientation: upright;
  font-size: 11px;
  line-height: 1.42;
  letter-spacing: 0.06em;
  color: #2C241B;
  overflow: hidden;
  z-index: 4;
}
.tm02-cabinet-slip strong {
  color: #6E241C;
  font-weight: 700;
}

/* Black-gold Jinyiwei Secret Whisper Slip (厂卫密签 — stacked cleanly below cabinet slip) */
.tm02-whisper-tag {
  position: relative;
  width: 100%;
  max-height: 44%;
  padding: 6px 5px;
  background: linear-gradient(175deg, #211C17 0%, #14110E 100%);
  border: 1px solid #C6A055;
  box-shadow: 2px 4px 10px rgba(0, 0, 0, 0.48);
  transform: rotate(2deg);
  writing-mode: vertical-rl;
  text-orientation: upright;
  font-size: 10.5px;
  line-height: 1.4;
  letter-spacing: 0.04em;
  color: #EDD9AE;
  z-index: 5;
  overflow: hidden;
  display: flex;
  align-items: center;
  justify-content: center;
}
.tm02-whisper-tag.locked {
  background: rgba(34, 28, 22, 0.88);
  color: #E2D1AE;
  border-style: dashed;
  white-space: nowrap;
  cursor: pointer;
}

/* Right Page Bold Cinnabar Vertical Brush */
.tm02-right-brush-area {
  flex: 1;
  min-height: 0;
  display: flex;
  justify-content: flex-end;
  align-items: flex-start;
  gap: 10px;
  position: relative;
}
.tm02-vtext-rescript {
  writing-mode: vertical-rl;
  text-orientation: upright;
  max-height: 100%;
  max-width: 100%;
  font-family: var(--tm-kaiti, "LXGW WenKai", "STKaiti", "KaiTi", serif);
  font-size: clamp(16.5px, 1.65vw, 23px);
  font-weight: 700;
  line-height: 1.55;
  letter-spacing: 0.12em;
  color: #A22018;
  text-shadow: 0 1px 0 rgba(255, 235, 220, 0.45);
  padding: 2px 4px;
  overflow-x: auto;
  overflow-y: hidden;
  scrollbar-width: none;
  -ms-overflow-style: none;
}
.tm02-seal-spot {
  position: absolute;
  left: 14px;
  bottom: 8px;
  opacity: 0.92;
  pointer-events: none;
}
.tm02-opt-pills {
  display: flex;
  flex-wrap: wrap;
  gap: 6px;
  padding-top: 8px;
  border-top: 1px dashed rgba(110, 62, 46, 0.34);
  z-index: 3;
}
.tm02-opt-pill {
  font-family: inherit;
  font-size: 11.5px;
  padding: 4px 9px;
  background: rgba(242, 233, 214, 0.92);
  color: #3B2D22;
  border: 1px solid rgba(98, 76, 52, 0.65);
  cursor: pointer;
  letter-spacing: 0.05em;
  max-width: 100%;
  white-space: nowrap;
  overflow: hidden;
  text-overflow: ellipsis;
}
.tm02-opt-pill.active {
  background: #9E221B;
  color: #FBF1E3;
  border-color: #6B130E;
  font-weight: 700;
}

/* Bottom Minimal Lacquer Bar (1:1 vs concept 02 bottom) */
.tm02-bottom-bar {
  position: absolute;
  left: 26px;
  right: 26px;
  bottom: 16px;
  z-index: 25;
  display: flex;
  align-items: flex-end;
  justify-content: space-between;
  gap: 20px;
}
.tm02-left-controls {
  flex: 1;
  max-width: 540px;
  display: flex;
  flex-direction: column;
  gap: 8px;
}
.tm02-exec-header {
  display: flex;
  align-items: center;
  justify-content: space-between;
  font-size: 13px;
  font-weight: 700;
  letter-spacing: 0.12em;
  color: #F4E6C4;
  text-shadow: 0 1px 8px rgba(0, 0, 0, 0.96);
  background: rgba(14, 11, 8, 0.62);
  padding: 3px 10px;
  border-radius: 3px;
  border: 1px solid rgba(184, 149, 79, 0.28);
}
.tm02-exec-pillars {
  display: flex;
  gap: 18px;
  color: #E6D2A2;
  font-size: 12.5px;
  font-weight: 600;
}
.tm02-exec-track {
  position: relative;
  height: 11px;
  background: rgba(20, 16, 13, 0.88);
  border: 1px solid #967742;
  border-radius: 6px;
  overflow: hidden;
  box-shadow: inset 0 2px 4px rgba(0, 0, 0, 0.8), 0 2px 8px rgba(0, 0, 0, 0.6);
}
.tm02-exec-fill {
  height: 100%;
  background: linear-gradient(90deg, #9C7836 0%, #DFC078 65%, #F2DCA2 100%);
  border-radius: 5px;
  transition: width 0.3s ease;
}
.tm02-scroll-input-wrap {
  display: flex;
  align-items: center;
  background: linear-gradient(90deg, #D9C9AA 0%, #EFE4CE 8%, #EFE4CE 92%, #D9C9AA 100%);
  border: 1px solid #7E653B;
  border-left: 7px solid #594122;
  border-right: 7px solid #594122;
  border-radius: 3px;
  box-shadow: 0 6px 18px rgba(0, 0, 0, 0.65);
  padding: 2px 10px;
}
.tm02-scroll-input {
  width: 100%;
  border: 0;
  background: transparent;
  color: #231912;
  font-family: var(--tm-kaiti, "STKaiti", serif);
  font-size: 14.5px;
  padding: 6px 4px;
  outline: none;
}
.tm02-scroll-input::placeholder {
  color: #6B5D4A;
}

.tm02-action-trio {
  display: flex;
  align-items: center;
  gap: 12px;
}
.tm02-lacquer-btn {
  font-family: var(--tm-serif, serif);
  font-size: 15px;
  letter-spacing: 0.16em;
  padding: 10px 22px;
  color: #EFE2C6;
  background: linear-gradient(180deg, #352A20 0%, #1C1611 52%, #130F0B 100%);
  border: 1.5px solid #B8954F;
  box-shadow:
    inset 0 1px 0 rgba(255, 238, 198, 0.3),
    inset 0 -2px 4px rgba(0, 0, 0, 0.65),
    0 6px 18px rgba(0, 0, 0, 0.68);
  border-radius: 3px;
  cursor: pointer;
  transition: transform 0.14s ease, filter 0.14s ease, box-shadow 0.14s ease;
}
.tm02-lacquer-btn:hover:enabled {
  transform: translateY(-1px);
  filter: brightness(1.15);
  box-shadow: inset 0 1px 0 rgba(255, 242, 210, 0.42), 0 8px 22px rgba(0, 0, 0, 0.72);
}
.tm02-lacquer-btn:active:enabled {
  transform: translateY(1px) scale(0.985);
}
.tm02-lacquer-btn:disabled {
  opacity: 0.42;
  cursor: default;
}
.tm02-lacquer-btn.crimson {
  background: linear-gradient(180deg, #A82B21 0%, #7C1811 55%, #5C100B 100%);
  border-color: #E8C577;
  color: #FFF6E8;
  font-weight: 700;
}

/* Dramatic Decree Outcome Slip (AI 天命裁决回响) */
.tm02-outcome-card {
  position: absolute;
  top: 64px;
  left: 50%;
  transform: translateX(-50%);
  width: min(560px, 84vw);
  z-index: 38;
  background: linear-gradient(180deg, rgba(245, 236, 217, 0.98) 0%, rgba(227, 212, 184, 0.98) 100%);
  border: 2px solid #6E241C;
  box-shadow: 0 18px 46px rgba(0, 0, 0, 0.72), inset 0 0 0 3px rgba(184, 149, 79, 0.4);
  padding: 14px 18px;
  color: #1D1712;
}

/* ========== 03 奉天殿·内阁六部官制谱 ========== */
.tm03-root {
  position: relative;
  width: 100%;
  height: 100vh;
  min-height: 640px;
  overflow: hidden;
  display: flex;
  flex-direction: column;
  background: #DDD0B8;
  font-family: var(--tm-serif, "Noto Serif SC", "Songti SC", serif);
}
.tm03-header {
  position: relative;
  z-index: 25;
  height: 60px;
  flex: none;
  display: flex;
  align-items: center;
  justify-content: space-between;
  padding: 0 24px;
  background: linear-gradient(180deg, rgba(21, 18, 15, 0.95) 0%, rgba(28, 24, 19, 0.9) 100%);
  border-bottom: 2px solid #B8954F;
}
.tm03-title-scroll {
  padding: 6px 26px;
  background: linear-gradient(90deg, #D5C5A6 0%, #EFE4CE 18%, #EFE4CE 82%, #D5C5A6 100%);
  border: 1.5px solid #967740;
  border-radius: 18px;
  color: #1E1813;
  font-size: 19px;
  font-weight: 700;
  letter-spacing: 0.18em;
  box-shadow: 0 4px 12px rgba(0, 0, 0, 0.45);
}
.tm03-header-right {
  display: flex;
  align-items: center;
  gap: 10px;
}
.tm03-exam-btn {
  font-family: inherit;
  font-size: 13px;
  font-weight: 700;
  letter-spacing: 0.14em;
  padding: 6px 15px;
  color: #24190C;
  background: linear-gradient(180deg, #F0D99B 0%, #CCA556 58%, #A98237 100%);
  border: 1.5px solid #F7E8BC;
  box-shadow: inset 0 1px 0 rgba(255, 250, 232, 0.7), 0 4px 12px rgba(0, 0, 0, 0.36);
  border-radius: 4px;
  cursor: pointer;
  white-space: nowrap;
  transition: transform 0.14s ease, filter 0.14s ease;
}
.tm03-exam-btn:hover:enabled {
  transform: translateY(-1px);
  filter: brightness(1.08);
}
.tm03-exam-btn:disabled {
  opacity: 0.45;
  cursor: default;
}
.tm03-body {
  position: relative;
  z-index: 10;
  flex: 1;
  min-height: 0;
  display: grid;
  grid-template-columns: 66% 34%;
}
.tm03-network-stage {
  position: relative;
  width: 100%;
  height: 100%;
  min-height: 0;
  overflow: hidden;
}
.tm03-scale-center {
  position: absolute;
  left: 50%;
  top: 19%;
  transform: translate(-50%, -50%);
  display: flex;
  flex-direction: column;
  align-items: center;
  gap: 2px;
  pointer-events: none;
  z-index: 6;
}
.tm03-scale-label {
  font-size: 12.5px;
  font-weight: 700;
  letter-spacing: 0.1em;
  color: #2B2118;
  background: rgba(240, 231, 214, 0.85);
  padding: 2px 10px;
  border-radius: 10px;
  border: 1px solid rgba(150, 118, 62, 0.48);
  white-space: nowrap;
}
.tm03-oct-node {
  position: absolute;
  transform: translate(-50%, -50%);
  display: flex;
  align-items: center;
  gap: 5px;
  cursor: pointer;
  z-index: 12;
  background: none;
  border: 0;
  padding: 0;
  font-family: inherit;
  transition: transform 0.16s ease;
}
.tm03-oct-node:hover {
  transform: translate(-50%, -50%) scale(1.05);
}
.tm03-oct-frame {
  width: clamp(78px, 7.6vw, 108px);
  height: clamp(78px, 7.6vw, 108px);
  padding: 4px;
  background: linear-gradient(135deg, #B8954F, #6D542A);
  clip-path: polygon(28% 0%, 72% 0%, 100% 28%, 100% 72%, 72% 100%, 28% 100%, 0% 72%, 0% 28%);
  display: grid;
  place-items: center;
  transition: filter 0.16s ease;
}
.tm03-oct-node.active .tm03-oct-frame {
  background: linear-gradient(135deg, #E7B95D, #B82921, #E7B95D);
  filter: drop-shadow(0 0 12px rgba(184, 41, 33, 0.72));
}
.tm03-oct-inner {
  width: 100%;
  height: 100%;
  background: #E4D4B6;
  clip-path: polygon(28% 0%, 72% 0%, 100% 28%, 100% 72%, 72% 100%, 28% 100%, 0% 72%, 0% 28%);
  overflow: hidden;
  display: grid;
  place-items: center;
  position: relative;
}
.tm03-oct-inner::after {
  content: "";
  position: absolute;
  inset: 0;
  pointer-events: none;
  box-shadow: inset 0 0 18px 5px rgba(58, 42, 24, 0.34);
}
.tm03-oct-inner img {
  width: 100%;
  height: 100%;
  object-fit: cover;
  object-position: center top;
  filter: sepia(0.14) contrast(1.04) brightness(0.97);
}
.tm03-oct-title-tag {
  writing-mode: vertical-rl;
  text-orientation: upright;
  padding: 5px 4px;
  background: rgba(244, 236, 220, 0.92);
  border: 1px solid #6E583A;
  color: #1E1813;
  font-size: 12px;
  font-weight: 700;
  letter-spacing: 0.12em;
  box-shadow: 0 3px 8px rgba(0, 0, 0, 0.18);
}
.tm03-oct-node.active .tm03-oct-title-tag {
  border-color: #9E221B;
  color: #9E221B;
  background: #FAF2E4;
}
.tm03-extra-roster {
  position: absolute;
  left: 16px;
  bottom: 14px;
  z-index: 16;
  display: flex;
  align-items: center;
  gap: 6px;
  flex-wrap: wrap;
}
.tm03-extra-pill {
  font-family: inherit;
  font-size: 12px;
  padding: 4px 10px;
  background: rgba(244, 236, 220, 0.9);
  border: 1px solid #755E40;
  color: #2A2118;
  cursor: pointer;
}
.tm03-extra-pill.active {
  background: #9E221B;
  color: #FFF6E8;
  border-color: #6B140E;
}

/* Right 34% Stitched Assessment Book (吏部考功册 — Xuan fiber + aged vignette + 4-stitch indigo spine) */
.tm03-book-col {
  position: relative;
  height: 100%;
  padding: 12px 18px 14px 10px;
  display: flex;
  min-height: 0;
}
.tm03-stitched-book {
  position: relative;
  flex: 1;
  min-height: 0;
  background:
    repeating-linear-gradient(0deg, rgba(112, 88, 58, 0.04) 0 1px, transparent 1px 5px),
    repeating-linear-gradient(118deg, rgba(132, 104, 68, 0.032) 0 1px, transparent 1px 11px),
    radial-gradient(circle at 28% 20%, rgba(255, 250, 236, 0.56), transparent 58%),
    radial-gradient(circle at 82% 84%, rgba(138, 105, 62, 0.24), transparent 56%),
    linear-gradient(180deg, #EFE4CD 0%, #DFCEAE 100%);
  border: 2px solid #2A221A;
  border-right: 20px solid #28354C;
  box-shadow:
    -10px 12px 30px rgba(0, 0, 0, 0.42),
    inset 0 0 34px rgba(84, 58, 30, 0.24),
    inset 0 0 0 4px rgba(238, 226, 202, 0.85),
    inset 0 0 0 5px #3D3226;
  padding: 14px 18px;
  display: flex;
  flex-direction: column;
  justify-content: space-between;
  gap: 8px;
  overflow-y: auto;
  scrollbar-width: none;
  -ms-overflow-style: none;
}
.tm03-stitched-book::after {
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
.tm03-book-head {
  text-align: center;
  font-size: 20px;
  font-weight: 700;
  letter-spacing: 0.24em;
  color: #1D1712;
  padding-bottom: 6px;
  border-bottom: 2px solid #2A221A;
  box-shadow: 0 3px 0 -1px #ECE1CC, 0 4px 0 -1px rgba(42, 34, 26, 0.55);
}
.tm03-dossier-hero {
  display: flex;
  align-items: center;
  justify-content: space-between;
  gap: 10px;
  padding: 4px 2px;
}
.tm03-hero-vname {
  writing-mode: vertical-rl;
  text-orientation: upright;
  font-size: 15px;
  font-weight: 700;
  letter-spacing: 0.18em;
  color: #241C16;
  max-height: 156px;
}
.tm03-hero-portrait {
  position: relative;
  width: clamp(108px, 10.6vw, 142px);
  height: clamp(126px, 12.2vw, 160px);
  border: 1.5px solid #7C623E;
  background: #E2D2B4;
  overflow: hidden;
  box-shadow: 0 5px 14px rgba(32, 22, 12, 0.24), inset 0 0 0 2px rgba(244, 232, 206, 0.6);
}
.tm03-hero-portrait::after {
  content: "";
  position: absolute;
  inset: 0;
  pointer-events: none;
  box-shadow: inset 0 0 24px 6px rgba(62, 44, 24, 0.32);
}
.tm03-hero-portrait img {
  width: 100%;
  height: 100%;
  object-fit: cover;
  object-position: center top;
  filter: sepia(0.16) contrast(1.04) brightness(0.96);
}
.tm03-faction-vstamp {
  writing-mode: vertical-rl;
  text-orientation: upright;
  padding: 8px 6px;
  background: #9E221B;
  color: #FBF1E2;
  font-size: 13px;
  font-weight: 700;
  letter-spacing: 0.2em;
  border: 1px solid #69140E;
  border-radius: 3px;
}
.tm03-stats-stack {
  display: flex;
  flex-direction: column;
  gap: 7px;
}
.tm03-hook-stamp {
  align-self: center;
  width: 92%;
  text-align: center;
  padding: 5px 10px;
  border: 2px solid #9E221B;
  color: #9E221B;
  font-weight: 700;
  font-size: 13px;
  letter-spacing: 0.14em;
  background: rgba(158, 34, 27, 0.06);
  transform: rotate(-1.5deg);
}
.tm03-btn-stack {
  display: flex;
  flex-direction: column;
  gap: 7px;
}
.tm03-btn-grid {
  display: grid;
  grid-template-columns: 1fr 1fr;
  gap: 8px;
}
.tm03-btn-grid-3 {
  display: grid;
  grid-template-columns: repeat(3, minmax(0, 1fr));
  gap: 7px;
}
.tm03-wood-btn {
  font-family: inherit;
  font-size: 13.5px;
  font-weight: 700;
  letter-spacing: 0.14em;
  padding: 8px 6px;
  background:
    repeating-linear-gradient(90deg, rgba(112, 82, 44, 0.045) 0 2px, transparent 2px 7px),
    linear-gradient(180deg, #EDE0C7 0%, #D9C49E 58%, #C7AF84 100%);
  color: #1F1813;
  border: 1.5px solid #4F3E2C;
  box-shadow:
    inset 0 1px 0 rgba(255, 250, 236, 0.78),
    inset 0 -2px 3px rgba(84, 58, 30, 0.24),
    0 2px 6px rgba(24, 16, 10, 0.22);
  border-radius: 2px;
  cursor: pointer;
  transition: transform 0.12s ease, filter 0.12s ease, border-color 0.12s ease;
}
.tm03-wood-btn:hover:enabled {
  background: linear-gradient(180deg, #F6ECD9 0%, #E3CFA9 100%);
  border-color: #9E221B;
  color: #9E221B;
  transform: translateY(-1px);
}
.tm03-wood-btn:active:enabled {
  transform: translateY(1px) scale(0.985);
}
.tm03-wood-btn.banquet {
  background: linear-gradient(180deg, #A32A20 0%, #781711 60%, #5B100B 100%);
  color: #FFF4E2;
  border-color: #DFBC72;
  box-shadow: inset 0 1px 0 rgba(255, 238, 198, 0.34), 0 3px 10px rgba(102, 20, 14, 0.35);
}
.tm03-wood-btn.banquet:hover:enabled {
  background: linear-gradient(180deg, #B83126 0%, #8A1C15 100%);
  color: #FFF9EE;
  border-color: #F2D38B;
}
.tm03-wood-btn.danger:hover:enabled {
  background: linear-gradient(180deg, #A6261E 0%, #7C1610 100%);
  color: #FFF5E6;
}
.tm03-wood-btn:disabled {
  opacity: 0.45;
  cursor: default;
}
.tm03-inline-pop {
  padding: 8px 10px;
  background: #F6EEDD;
  border: 1.5px solid #9E221B;
  display: flex;
  flex-direction: column;
  gap: 6px;
  font-size: 12px;
}

/* ========== 04 金銮廷议·三立轴争鸣与黄绫颁诏台 ========== */
.tm04-root {
  position: relative;
  width: 100%;
  height: 100vh;
  min-height: 640px;
  overflow: hidden;
  display: flex;
  flex-direction: column;
  background: radial-gradient(ellipse at 50% 35%, #2B1F16 0%, #110C09 100%);
  font-family: var(--tm-serif, "Noto Serif SC", "Songti SC", serif);
}
.tm04-header {
  position: relative;
  z-index: 25;
  min-height: 58px;
  flex: none;
  display: flex;
  align-items: center;
  justify-content: space-between;
  gap: 12px;
  padding: 8px 24px;
  background: linear-gradient(180deg, rgba(16, 12, 9, 0.94) 0%, rgba(24, 18, 13, 0.84) 100%);
  border-bottom: 1.5px solid rgba(196, 159, 86, 0.65);
}
.tm04-title {
  font-size: clamp(18px, 1.8vw, 24px);
  font-weight: 700;
  letter-spacing: 0.16em;
  color: #E8CE90;
  text-shadow: 0 2px 10px rgba(0, 0, 0, 0.8);
  white-space: nowrap;
}
.tm04-topic-bar {
  display: flex;
  align-items: center;
  gap: 8px;
  flex-wrap: nowrap;
}
.tm04-topic-chip {
  font-family: inherit;
  font-size: 12.5px;
  letter-spacing: 0.1em;
  padding: 5px 12px;
  background: rgba(36, 28, 20, 0.88);
  color: #ECE0C6;
  border: 1px solid rgba(184, 149, 79, 0.58);
  border-radius: 3px;
  white-space: nowrap;
  cursor: pointer;
}
.tm04-topic-chip:hover:enabled,
.tm04-topic-chip.active {
  background: #8F221A;
  color: #FFF4E4;
  border-color: #E8C97F;
}
.tm04-body {
  position: relative;
  z-index: 10;
  flex: 1;
  min-height: 0;
  display: grid;
  grid-template-columns: 64% 36%;
  gap: 18px;
  padding: 12px 26px 14px;
  align-items: stretch;
}
/* Frameless Full-Hall Three-Minister Debate Stage */
.tm04-scrolls-trio {
  position: relative;
  display: grid;
  grid-template-columns: repeat(3, minmax(0, 1fr));
  gap: 10px;
  align-items: end;
  min-height: 0;
  padding-bottom: 4px;
}
.tm04-stage-actor {
  position: relative;
  height: 100%;
  min-height: 0;
  display: flex;
  flex-direction: column;
  align-items: center;
  justify-content: flex-end;
  cursor: pointer;
  transition: transform 0.24s cubic-bezier(0.22, 1, 0.36, 1);
}
.tm04-stage-actor.selected {
  transform: translateY(-6px);
  z-index: 8;
}
.tm04-actor-sprite-slot {
  position: relative;
  flex: 1;
  width: 100%;
  min-height: 0;
  display: flex;
  align-items: flex-end;
  justify-content: center;
  pointer-events: none;
  margin-bottom: -26px;
}
.tm04-actor-vtags {
  position: absolute;
  top: 10px;
  left: 6px;
  right: 6px;
  z-index: 10;
  display: flex;
  justify-content: space-between;
  pointer-events: none;
}
.tm04-voffice {
  writing-mode: vertical-rl;
  text-orientation: upright;
  padding: 6px 5px;
  background: rgba(18, 14, 10, 0.82);
  border: 1px solid rgba(212, 174, 96, 0.7);
  color: #F2E3C2;
  font-size: 12.5px;
  font-weight: 700;
  letter-spacing: 0.14em;
  box-shadow: 0 4px 12px rgba(0, 0, 0, 0.55);
}
.tm04-vstance {
  writing-mode: vertical-rl;
  text-orientation: upright;
  padding: 6px 5px;
  background: rgba(68, 52, 32, 0.88);
  color: #FAF0DC;
  border: 1px solid #DFC079;
  font-size: 12px;
  font-weight: 700;
  letter-spacing: 0.14em;
  box-shadow: 0 4px 12px rgba(0, 0, 0, 0.55);
}
.tm04-stage-actor.selected .tm04-vstance {
  background: #9E221B;
  border-color: #F6D88C;
}
.tm04-actor-plaque {
  position: relative;
  z-index: 12;
  width: 96%;
  background: rgba(18, 14, 11, 0.84);
  backdrop-filter: blur(8px);
  border: 1px solid rgba(184, 149, 79, 0.55);
  border-top: 2px solid rgba(218, 178, 98, 0.75);
  border-radius: 5px;
  padding: 8px 10px 9px;
  display: flex;
  flex-direction: column;
  gap: 6px;
  box-shadow: 0 10px 26px rgba(0, 0, 0, 0.68);
  transition: border-color 0.2s ease, background 0.2s ease;
}
.tm04-stage-actor.selected .tm04-actor-plaque {
  background: rgba(30, 18, 14, 0.9);
  border-color: #EBC470;
  box-shadow: 0 12px 30px rgba(0, 0, 0, 0.75), 0 0 18px rgba(226, 172, 76, 0.28);
}
.tm04-actor-name {
  text-align: center;
  font-size: 13px;
  font-weight: 700;
  letter-spacing: 0.16em;
  color: #EED7A2;
}
.tm04-scroll-summary {
  margin: 0;
  font-size: 12.2px;
  line-height: 1.5;
  color: #F2E8D5;
  text-align: center;
  max-height: 56px;
  overflow-y: auto;
  scrollbar-width: none;
  -ms-overflow-style: none;
}
.tm04-adopt-btn {
  width: 82%;
  align-self: center;
  font-family: inherit;
  font-size: 13px;
  font-weight: 700;
  letter-spacing: 0.16em;
  padding: 6px 10px;
  background: linear-gradient(180deg, #3C534E 0%, #243531 100%);
  color: #F4EBDA;
  border: 1px solid #C6A258;
  border-radius: 3px;
  cursor: pointer;
}
.tm04-stage-actor.selected .tm04-adopt-btn,
.tm04-adopt-btn:hover:enabled {
  background: linear-gradient(180deg, #B22C22 0%, #7C1812 100%);
  border-color: #F0CE82;
  color: #FFF7EA;
}

/* Right 36% Hanging Yellow Silk Imperial Edict Scroll (imperial woven brocade damask + warm vignette) */
.tm04-edict-scroll {
  position: relative;
  display: flex;
  flex-direction: column;
  justify-content: space-between;
  background:
    repeating-linear-gradient(135deg, rgba(142, 102, 32, 0.06) 0 1px, transparent 1px 8px),
    repeating-linear-gradient(45deg, rgba(142, 102, 32, 0.045) 0 1px, transparent 1px 8px),
    radial-gradient(circle at 50% 24%, rgba(255, 248, 220, 0.48), transparent 62%),
    linear-gradient(180deg, #E5CE91 0%, #D7B971 52%, #C4A053 100%);
  border: 2px solid #7C5E28;
  border-top: 15px solid #4A3516;
  border-bottom: 15px solid #4A3516;
  box-shadow:
    0 20px 44px rgba(0, 0, 0, 0.74),
    inset 0 0 36px rgba(96, 66, 20, 0.28),
    inset 0 0 0 4px rgba(132, 97, 36, 0.42);
  padding: 16px 20px 14px;
  color: #24190E;
  min-height: 0;
  overflow-y: auto;
  scrollbar-width: none;
  -ms-overflow-style: none;
}
.tm04-step-title {
  font-size: 14px;
  font-weight: 700;
  letter-spacing: 0.14em;
  color: #3E2A12;
  margin-bottom: 6px;
}
.tm04-step-box {
  position: relative;
  padding: 9px 12px;
  background: rgba(250, 243, 224, 0.72);
  border: 1px solid rgba(117, 88, 37, 0.55);
  font-size: 14px;
  line-height: 1.55;
}
.tm04-red-stamp-tag {
  position: absolute;
  right: 10px;
  bottom: 6px;
  padding: 1px 7px;
  border: 1.5px solid #9E221B;
  color: #9E221B;
  font-size: 11.5px;
  font-weight: 700;
  letter-spacing: 0.14em;
  transform: rotate(-4deg);
  background: rgba(255, 246, 236, 0.85);
}
.tm04-dispatch-row {
  display: grid;
  grid-template-columns: repeat(3, minmax(0, 1fr));
  gap: 8px;
}
.tm04-dispatch-pill {
  font-family: inherit;
  font-size: 12.5px;
  font-weight: 700;
  letter-spacing: 0.06em;
  padding: 8px 4px;
  background: rgba(246, 237, 214, 0.85);
  color: #3A2916;
  border: 1px solid #8A6934;
  border-radius: 3px;
  cursor: pointer;
}
.tm04-dispatch-pill.active {
  background: linear-gradient(180deg, #B22D23 0%, #831A13 100%);
  color: #FFF5E6;
  border-color: #5A100B;
}
.tm04-edict-input {
  width: 100%;
  padding: 8px 10px;
  background: rgba(252, 246, 232, 0.86);
  border: 1px solid #8A6934;
  color: #261B10;
  font-family: var(--tm-kaiti, "STKaiti", serif);
  font-size: 14px;
  outline: none;
}
.tm04-preview-line {
  margin-top: 5px;
  font-size: 11.5px;
  color: #4D371B;
  letter-spacing: 0.04em;
}
.tm04-seal-submit-wrap {
  display: flex;
  justify-content: center;
  padding-top: 6px;
}
.tm04-seal-submit {
  position: relative;
  width: 82px;
  height: 82px;
  background: linear-gradient(155deg, #B92A21 0%, #861812 100%);
  color: #FDF3E4;
  border: 2px solid #590E0A;
  box-shadow: 0 0 0 3px rgba(20, 14, 10, 0.24), 0 8px 20px rgba(0, 0, 0, 0.42);
  border-radius: 5px;
  font-family: var(--tm-kaiti, "STKaiti", serif);
  font-size: 24px;
  font-weight: 700;
  line-height: 1.15;
  letter-spacing: 0.12em;
  cursor: pointer;
  display: grid;
  place-items: center;
  transition: transform 0.14s ease;
}
.tm04-seal-submit:hover:enabled {
  transform: scale(1.05);
}
.tm04-seal-submit:disabled {
  opacity: 0.45;
  cursor: default;
}

@media (max-width: 1020px) {
  .tm02-book-frame {
    left: 4%;
    right: 4%;
    top: 14%;
    bottom: 22%;
  }
  .tm03-body,
  .tm04-body {
    grid-template-columns: 1fr;
    overflow-y: auto;
  }
}
`;

export function createDeskAndCourtScreens({
  React,
  primitives = {},
  atmosphereFx = null,
  resolveAssetUrl = () => '',
  playSfx = () => {},
  triggerSealFx = () => {},
  resolvePortrait = () => 'portrait_elder_cabinet.jpg',
  resolveSprite = () => 'sprite_elder_cabinet.webp',
  renderReturnSeal,
  renderStatBar,
}) {
  const h = React.createElement;
  const { CinnabarSeal } = primitives;
  const SmokeFx = atmosphereFx?.IncenseSmokeOverlay || atmosphereFx?.IncenseSmokeFx || null;
  const SpriteAura = atmosphereFx?.StageSpriteAura || null;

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

  function trimOptionLabel(label) {
    return String(label || '准奏')
      .replace(/^朱批[:：]\s*/, '')
      .slice(0, 14);
  }

  // =========================================================================
  // 02 御案批红 (Black Lacquer Imperial Desk + Vertical-rl Concertina Memorial)
  // =========================================================================
  function MemorialDeskScreen(props) {
    const { data, busy, onIntent, onNavigate } = props;
    const memorials = data?.courtView?.pendingMemorials || [];
    const [rawMemIdx, setMemIdx] = React.useState(0);
    const [rawOptIdx, setOptIdx] = React.useState(0);
    const [decreeText, setDecreeText] = React.useState('');

    const safeMemIdx = memorials.length > 0 ? Math.min(Math.max(0, Number(rawMemIdx) || 0), memorials.length - 1) : 0;
    const currentMem = memorials[safeMemIdx] || null;
    const options = currentMem?.options || [];
    const safeOptIdx = options.length > 0 ? Math.min(Math.max(0, Number(rawOptIdx) || 0), options.length - 1) : 0;
    const activeOpt = options[safeOptIdx] || null;

    // Compute classical Edict Execution Efficiency (%) purely from PerceivedView
    const cabBal = data?.courtView?.cabinetVsEunuchBalance ?? 50;
    const auditPct = Math.round((data?.espionageView?.auditCoverage ?? 0.25) * 100);
    const kaochengOn = Boolean(data?.fiscalView?.reforms?.kaocheng?.unlocked);
    const dread = data?.emperor?.dread ?? 38;
    const corrPer = data?.fiscalView?.corruptionPerceived;
    const corrMid =
      typeof corrPer === 'number'
        ? corrPer
        : corrPer && typeof corrPer.low === 'number'
          ? Math.round((corrPer.low + corrPer.high) / 2)
          : 58;
    const execRatePct = Math.max(
      34,
      Math.min(
        98,
        Math.round(
          64 +
            (dread - 38) * 0.24 +
            (auditPct - 25) * 0.22 +
            (kaochengOn ? 11 : 0) -
            (corrMid - 55) * 0.24 +
            (8 - Math.abs(cabBal - 50) * 0.18)
        )
      )
    );

    const bgUrl = assetUrl('bg_02_imperial_desk.jpg', props.resolveAssetUrl);
    const esp = data?.espionageView || { agentsActive: 0, agentsTotal: 8, auditCoverage: 0.25, hooks: {}, missions: [] };
    const authorId = currentMem?.authorId || null;
    const authorHooked = Boolean(authorId && esp.hooks?.[authorId]?.investigated);
    const authorInFlight = Boolean(authorId && (esp.missions || []).some(m => m.targetMinisterId === authorId));

    const handleApprove = async () => {
      if (busy) return;
      if (decreeText.trim()) {
        const ok = await onIntent(createPlayerIntent('FREEFORM_EDICT', { text: decreeText.trim() }), {
          sfx: 'seal',
          sealText: '钦此准行',
        });
        if (ok !== false) setDecreeText('');
        return;
      }
      if (!currentMem || !activeOpt) return;
      const ok = await onIntent(
        createPlayerIntent('RESOLVE_MEMORIAL_OPTION', {
          memorialId: currentMem.id,
          optionId: activeOpt.id,
        }),
        { sfx: 'seal', sealText: '御览准奏' }
      );
      if (ok !== false) {
        setOptIdx(0);
        setMemIdx(0);
      }
    };

    const handleDefer = () => {
      sound('scroll', props.playSfx);
      if (decreeText.trim()) {
        setDecreeText('');
        return;
      }
      if (memorials.length > 1) {
        setMemIdx((safeMemIdx + 1) % memorials.length);
        setOptIdx(0);
      }
    };

    const handleSpyAuthor = async () => {
      if (busy) return;
      if (authorId && !authorHooked && !authorInFlight && esp.agentsActive < esp.agentsTotal) {
        await onIntent(
          createPlayerIntent('EXECUTE_OPS', {
            ops: [{ type: 'DISPATCH_JINYIWEI_INVESTIGATION', targetMinisterId: authorId }],
          }),
          { sfx: 'whisper' }
        );
        return;
      }
      if (esp.agentsActive < esp.agentsTotal && (esp.auditCoverage ?? 0) < 0.95) {
        await onIntent(
          createPlayerIntent('EXECUTE_OPS', {
            ops: [{ type: 'TIGHTEN_AUDIT_SWEEP' }],
          }),
          { sfx: 'whisper' }
        );
        return;
      }
      sound('whisper', props.playSfx);
      onNavigate?.(V4_SCREENS.JINYIWEI_WEB);
    };

    const spyButtonLabel =
      authorId && !authorHooked && !authorInFlight && esp.agentsActive < esp.agentsTotal
        ? '厂卫密查'
        : esp.agentsActive < esp.agentsTotal && (esp.auditCoverage ?? 0) < 0.95
          ? '厂卫核账'
          : '入北镇抚司';

    const rightBrushText = decreeText.trim()
      ? decreeText.trim()
      : activeOpt
        ? activeOpt.rescriptText || activeOpt.label
        : '本月章奏俱已批红归档，可于御案下栏亲拟圣旨。';

    const cleanedCabinetDraft = String(currentMem?.cabinetDraft || '')
      .replace(/^内阁票拟[:：]\s*/, '')
      .trim();

    return h(
      'section',
      { className: 'tm02-root tm-scene-stage', 'aria-label': '乾清宫御案批红' },
      h('style', null, DESK_COURT_CSS),
      h('div', {
        className: 'tm-v4-bg-plate',
        style: bgUrl ? { backgroundImage: `url("${bgUrl}")` } : undefined,
      }),
      SmokeFx
        ? h(SmokeFx, { position: 'desk', x: '65.5%', y: '0%', width: 120, height: 195 })
        : null,

      // Top-left subtle memorial counter, page-flip arrows & After-Court retreat trigger
      h(
        'div',
        { className: 'tm02-topbar-meta' },
        h(
          'button',
          {
            type: 'button',
            className: 'tm02-nav-arrow',
            disabled: memorials.length <= 1,
            onClick: () => {
              sound('scroll', props.playSfx);
              setMemIdx((safeMemIdx - 1 + memorials.length) % memorials.length);
              setOptIdx(0);
            },
          },
          '‹ 上折'
        ),
        h(
          'span',
          null,
          memorials.length > 0 ? `御案章奏 · 第 ${safeMemIdx + 1}/${memorials.length} 折` : '御案章奏 · 已尽批阅'
        ),
        currentMem?.urgency === 'urgent' ? h('span', { className: 'tm02-urgent-dot' }, '八百里火牌') : null,
        h(
          'button',
          {
            type: 'button',
            className: 'tm02-nav-arrow',
            disabled: memorials.length <= 1,
            onClick: () => {
              sound('scroll', props.playSfx);
              setMemIdx((safeMemIdx + 1) % memorials.length);
              setOptIdx(0);
            },
          },
          '下折 ›'
        ),
        (() => {
          const stress = data?.emperorView?.stress ?? data?.emperor?.stress ?? 24;
          const isWeary = stress >= 55;
          return h(
            'button',
            {
              type: 'button',
              className: 'tm02-retire-btn' + (isWeary ? ' weary' : ''),
              disabled: busy,
              title: '暂离御案退朝散心，移驾御花园或开启退朝燕居戏幕',
              onClick: async () => {
                if (data?.emperorView) {
                  await onIntent(createPlayerIntent('SET_DAY_PHASE', { phase: 'after_court' }), { sfx: 'scroll' });
                } else {
                  sound('scroll', props.playSfx);
                }
                onNavigate?.(V4_SCREENS.AFTER_COURT || '11_after_court_palace');
              },
            },
            isWeary ? `劳心 ${stress} · 倦极退朝` : '倦极退朝 · 往御花园'
          );
        })()
      ),

      // Top-right return seal
      renderReturnSeal({ label: '返回舆图', variant: 'plaque', onClick: () => goBackMap(props) }),

      // Center Concertina Memorial Spread aligned directly onto bg_02_imperial_desk.jpg
      h(
        'div',
        { className: 'tm02-book-frame' + (bgUrl ? '' : ' fallback-book') },
        // Left Page: Non-overlapping Left Slip Rail + Right Vertical-RL Memorial Text
        h(
          'div',
          { className: 'tm02-page tm02-page-left' },
          currentMem
            ? h(
                React.Fragment,
                null,
                h(
                  'div',
                  { className: 'tm02-slip-rail' },
                  h(
                    'div',
                    { className: 'tm02-cabinet-slip', title: currentMem.cabinetDraft || '' },
                    h('strong', null, '内阁票拟：'),
                    h('span', null, cleanedCabinetDraft || '拟准该部议处。')
                  ),
                  currentMem.secretWhisper
                    ? h(
                        'div',
                        { className: 'tm02-whisper-tag', title: currentMem.secretWhisper },
                        h('strong', { style: { color: '#E8C574' } }, '厂卫密签：'),
                        h('span', null, currentMem.secretWhisper)
                      )
                    : currentMem.whisperLocked
                      ? h(
                          'div',
                          {
                            className: 'tm02-whisper-tag locked',
                            title: '点此或下方「厂卫密查」揭破奏臣背后门户私心',
                            onClick: handleSpyAuthor,
                          },
                          '厂卫密签 · 点查'
                        )
                      : null
                ),
                h(
                  'div',
                  { className: 'tm02-vtext-memorial' },
                  h('span', { className: 'tm02-vtext-author' }, `${currentMem.authorName || '廷臣'}谨奏：`),
                  h('span', { className: 'tm02-vtext-title' }, `${currentMem.title || ''} `),
                  h('span', null, currentMem.excerpt || '')
                )
              )
            : h(
                'div',
                { className: 'tm02-vtext-memorial', style: { color: '#5D4E3D' } },
                '本月案头紧要章奏俱已朱批用印，发交六科奉行。陛下可于下方御笔亲拟任意圣旨，或归舆图推进下月。'
              )
        ),

        // Right Page: Bold Cinnabar Vertical KaiTi Rescript Preview + 御览之宝 Seal + Option Pills
        h(
          'div',
          {
            className: 'tm02-page tm02-page-right',
            title: '点击纸面切换朱批拟案',
            onClick: () => {
              if (options.length > 1 && !decreeText.trim()) {
                sound('brush', props.playSfx);
                setOptIdx((safeOptIdx + 1) % options.length);
              }
            },
          },
          h(
            'div',
            { className: 'tm02-right-brush-area' },
            h('div', { className: 'tm02-vtext-rescript' }, rightBrushText),
            h(
              'div',
              { className: 'tm02-seal-spot' },
              CinnabarSeal ? h(CinnabarSeal, { text: '御览之宝', size: 52 }) : null
            )
          ),
          options.length > 0
            ? h(
                'div',
                {
                  className: 'tm02-opt-pills',
                  onClick: e => e.stopPropagation(),
                },
                options.map((opt, idx) =>
                  h(
                    'button',
                    {
                      key: opt.id,
                      type: 'button',
                      className: 'tm02-opt-pill' + (idx === safeOptIdx && !decreeText.trim() ? ' active' : ''),
                      onClick: () => {
                        sound('brush', props.playSfx);
                        setDecreeText('');
                        setOptIdx(idx);
                      },
                    },
                    `${['案一', '案二', '案三'][idx] || `案${idx + 1}`} · ${trimOptionLabel(opt.label)}`
                  )
                )
              )
            : null
        )
      ),

      // Bottom Minimal Lacquer Bar (Execution Gauge + Freeform Parchment Input + 3 Lacquer Buttons)
      h(
        'div',
        { className: 'tm02-bottom-bar' },
        h(
          'div',
          { className: 'tm02-left-controls' },
          h(
            'div',
            { className: 'tm02-exec-header' },
            h('span', null, `圣旨执行度 ${execRatePct}%`),
            h(
              'div',
              { className: 'tm02-exec-pillars' },
              h('span', null, `内阁 ${cabBal}`),
              h('span', null, `户部 ${kaochengOn ? '考成' : '常规'}`),
              h('span', null, `厂卫 ${auditPct}%`)
            )
          ),
          h(
            'div',
            { className: 'tm02-exec-track', role: 'progressbar', 'aria-valuenow': execRatePct, 'aria-valuemin': 0, 'aria-valuemax': 100 },
            h('div', { className: 'tm02-exec-fill', style: { width: `${execRatePct}%` } })
          ),
          h(
            'div',
            { className: 'tm02-scroll-input-wrap' },
            h('input', {
              type: 'text',
              className: 'tm02-scroll-input',
              value: decreeText,
              maxLength: 240,
              disabled: busy,
              placeholder: '御笔亲拟任意圣旨：微服私访、离间后金、抄家筹饷皆可…',
              'aria-label': '御笔亲拟圣旨',
              onChange: e => setDecreeText(e.target.value),
              onKeyDown: e => {
                if (e.key === 'Enter') handleApprove();
              },
            })
          )
        ),

        h(
          'div',
          { className: 'tm02-action-trio' },
          h(
            'button',
            {
              type: 'button',
              className: 'tm02-lacquer-btn crimson',
              disabled: busy || (!decreeText.trim() && (!currentMem || !activeOpt)),
              onClick: handleApprove,
            },
            decreeText.trim() ? '用宝颁旨' : '朱批准奏'
          ),
          h(
            'button',
            {
              type: 'button',
              className: 'tm02-lacquer-btn',
              disabled: busy || (!decreeText.trim() && memorials.length <= 1),
              onClick: handleDefer,
            },
            decreeText.trim() ? '清空重写' : '驳回留中'
          ),
          h(
            'button',
            {
              type: 'button',
              className: 'tm02-lacquer-btn',
              disabled: busy,
              onClick: handleSpyAuthor,
            },
            spyButtonLabel
          )
        )
      )
    );
  }

  // =========================================================================
  // 03 奉天殿·内阁六部水墨官制谱 (Octagonal Hierarchy Network + 吏部考功册)
  // =========================================================================
  function CourtScrollScreen(props) {
    const { data, busy, onIntent, onNavigate } = props;
    const offices = data?.frameworkMeta?.offices || [];
    const officesMap = data?.courtView?.offices || {};
    const ministersMap = data?.courtView?.ministers || {};
    const allMinisters = Object.values(ministersMap);

    // Default to Revenue Minister (Bi Ziyan) to echo Concept Art 03, or first available
    const defaultMinId = officesMap.ministry_revenue || officesMap.grand_secretary || allMinisters[0]?.id || '';
    const [selectedId, setSelectedId] = React.useState(defaultMinId);
    const [activePopover, setActivePopover] = React.useState('none'); // 'none' | 'appoint' | 'punish'
    const [targetOffice, setTargetOffice] = React.useState(offices[0]?.id || 'grand_secretary');
    const [examOpen, setExamOpen] = React.useState(false);
    const [examPrompt, setExamPrompt] = React.useState('');

    const selected = ministersMap[selectedId] || ministersMap[defaultMinId] || allMinisters[0] || null;
    const bgUrl = assetUrl('bg_03_court_palace.jpg', props.resolveAssetUrl);

    const coreOfficeIds = new Set(DESK_COURT_OCTAGON_NODES.map(n => n.officeId));
    const extraMinisters = allMinisters.filter(m => !m.officeId || !coreOfficeIds.has(m.officeId));

    const cabBalance = data?.courtView?.cabinetVsEunuchBalance ?? 50;
    const scaleTiltDeg = Math.max(-12, Math.min(12, ((50 - cabBalance) / 50) * 14));

    const hasActiveHook = Boolean(selected && selected.hookStrength !== 'none' && !selected.hookConsumed);
    const esp = data?.espionageView || { agentsActive: 0, agentsTotal: 8, missions: [] };
    const isSpyingSelected = Boolean(selected && (esp.missions || []).some(ms => ms.targetMinisterId === selected.id));

    const consorts = Object.values(data?.haremView?.consorts || {});
    const linkedConsort = selected?.clanId ? consorts.find(c => c.clanId === selected.clanId) : null;

    const integrityNum =
      typeof selected?.integrityPerceived === 'number'
        ? selected.integrityPerceived
        : selected?.integrityPerceived?.low !== undefined
          ? Math.round((selected.integrityPerceived.low + selected.integrityPerceived.high) / 2)
          : 60;
    const integrityDisplay =
      typeof selected?.integrityPerceived === 'number'
        ? String(selected.integrityPerceived)
        : selected?.integrityPerceived?.low !== undefined
          ? `风闻 ${selected.integrityPerceived.low}~${selected.integrityPerceived.high}`
          : '风闻';

    const loyaltyVal = selected?.loyaltyKnown !== null && selected?.loyaltyKnown !== undefined ? selected.loyaltyKnown : 55;
    const loyaltyDisplay =
      selected?.loyaltyKnown !== null && selected?.loyaltyKnown !== undefined ? String(selected.loyaltyKnown) : '风闻';

    const hookBannerText = !selected
      ? '厂卫暗档 · 未择员臣'
      : selected.blackmailed
        ? '黑档在握 · 畏威效死'
        : hasActiveHook
          ? selected.hookStrength === 'strong'
            ? '厂卫铁证 · 贪墨强把柄'
            : '厂卫密报 · 私受弱把柄'
          : isSpyingSelected
            ? '锦衣卫密探侦缉中…'
            : '厂卫暗档 · 暂无把柄';

    return h(
      'section',
      { className: 'tm03-root tm-scene-stage', 'aria-label': '奉天殿内阁六部官制谱' },
      h('style', null, DESK_COURT_CSS),
      h('div', {
        className: 'tm-v4-bg-plate',
        style: bgUrl ? { backgroundImage: `url("${bgUrl}")` } : undefined,
      }),

      // Top Dark Lacquer Header Strip
      h(
        'header',
        { className: 'tm03-header' },
        h('div', { className: 'tm03-title-scroll' }, '奉天殿 · 内阁六部水墨官制谱'),
        h(
          'div',
          { className: 'tm03-header-right' },
          h(
            'button',
            {
              type: 'button',
              className: 'tm03-exam-btn',
              disabled: busy,
              title: '开科取士或自定人设招纳新官入朝，之后可任免调换六部官职',
              onClick: () => setExamOpen(v => !v),
            },
            examOpen ? '收起恩科' : '诏开恩科'
          ),
          renderReturnSeal({ label: '返回舆图', variant: 'inline', onClick: () => goBackMap(props) })
        )
      ),

      examOpen
        ? h(
            'form',
            {
              style: {
                position: 'relative',
                zIndex: 25,
                margin: '0 22px 8px',
                padding: '7px 12px',
                display: 'flex',
                alignItems: 'center',
                gap: '8px',
                background: 'rgba(24, 19, 14, 0.9)',
                border: '1px solid rgba(208, 170, 96, 0.65)',
                borderRadius: '3px',
              },
              onSubmit: async e => {
                e.preventDefault();
                if (busy) return;
                await onIntent(
                  createPlayerIntent('HOLD_IMPERIAL_EXAM', {
                    focus: 'any',
                    customPrompt: examPrompt.trim(),
                  }),
                  { sfx: 'bell', sealText: '钦点状元' }
                );
                setExamPrompt('');
                setExamOpen(false);
              },
            },
            h('span', { style: { fontSize: '12.5px', color: '#E8C984', whiteSpace: 'nowrap' } }, '恩科取士：'),
            h('input', {
              type: 'text',
              value: examPrompt,
              disabled: busy,
              placeholder: '可选：写下想招纳的才俊姓名、出身或专长（留空由 AI 自由生成；入朝后可随时调换六部官员）',
              style: {
                flex: 1,
                minWidth: 0,
                padding: '5px 9px',
                fontSize: '12.5px',
                fontFamily: 'inherit',
                background: '#FAF3E3',
                color: '#231A12',
                border: '1px solid #9B7B44',
                borderRadius: '2px',
              },
              onChange: e => setExamPrompt(e.target.value),
            }),
            h('button', { type: 'submit', className: 'tm03-exam-btn', disabled: busy }, '开科钦点')
          )
        : null,

      // Main Split: 66% Octagonal Network | 34% Stitched Assessment Book
      h(
        'div',
        { className: 'tm03-body' },
        // Left 66%: Octagonal Hierarchy Network
        h(
          'div',
          { className: 'tm03-network-stage' },
          // SVG Golden Ring & Crimson Cross-Check Arcs (1:1 vs concept art 03)
          h(
            'svg',
            {
              viewBox: '0 0 1000 620',
              preserveAspectRatio: 'none',
              style: { position: 'absolute', inset: 0, width: '100%', height: '100%', pointerEvents: 'none', zIndex: 2 },
              'aria-hidden': 'true',
            },
            // Outer Antique-Gold Hierarchy Ring
            h('path', {
              d: 'M 270 124 Q 145 190 120 310 Q 155 470 340 520 Q 500 548 660 520 Q 845 470 880 310 Q 855 190 730 124',
              fill: 'none',
              stroke: 'rgba(184, 149, 79, 0.72)',
              strokeWidth: 4.5,
            }),
            // Inner Gold Balance Arcs
            h('path', {
              d: 'M 270 124 Q 315 245 340 348 L 340 520',
              fill: 'none',
              stroke: 'rgba(184, 149, 79, 0.45)',
              strokeWidth: 2.5,
            }),
            h('path', {
              d: 'M 730 124 Q 685 245 660 348 L 660 520',
              fill: 'none',
              stroke: 'rgba(184, 149, 79, 0.45)',
              strokeWidth: 2.5,
            }),
            // Crimson Faction Tension Brush Arcs (Cabinet <-> Eunuch & Ministries)
            h('path', {
              d: 'M 175 290 Q 430 220 740 278',
              fill: 'none',
              stroke: 'rgba(158, 34, 27, 0.68)',
              strokeWidth: 4.2,
              strokeLinecap: 'round',
            }),
            h('path', {
              d: 'M 280 246 Q 485 300 692 224',
              fill: 'none',
              stroke: 'rgba(158, 34, 27, 0.48)',
              strokeWidth: 3,
              strokeLinecap: 'round',
            }),
            h('path', {
              d: 'M 380 392 Q 500 448 625 512',
              fill: 'none',
              stroke: 'rgba(158, 34, 27, 0.62)',
              strokeWidth: 3.8,
              strokeLinecap: 'round',
            }),
            h('path', {
              d: 'M 620 392 Q 500 448 378 512',
              fill: 'none',
              stroke: 'rgba(158, 34, 27, 0.62)',
              strokeWidth: 3.8,
              strokeLinecap: 'round',
            })
          ),

          // Center Golden Balance Scales (内阁票拟 — 司礼批红)
          h(
            'div',
            { className: 'tm03-scale-center' },
            h(
              'svg',
              { width: 92, height: 68, viewBox: '0 0 100 74', role: 'img', 'aria-label': '内阁司礼制衡天平' },
              h('line', { x1: 50, y1: 10, x2: 50, y2: 64, stroke: '#9E7937', strokeWidth: 3.5 }),
              h('path', { d: 'M 34 65 L 66 65 L 58 58 L 42 58 Z', fill: '#A8823D' }),
              h(
                'g',
                { transform: `rotate(${scaleTiltDeg} 50 18)` },
                h('line', { x1: 16, y1: 18, x2: 84, y2: 18, stroke: '#B8954F', strokeWidth: 3 }),
                h('line', { x1: 20, y1: 18, x2: 14, y2: 40, stroke: '#9E7937', strokeWidth: 1.4 }),
                h('line', { x1: 20, y1: 18, x2: 26, y2: 40, stroke: '#9E7937', strokeWidth: 1.4 }),
                h('path', { d: 'M 10 40 Q 20 48 30 40 Z', fill: '#C5A054' }),
                h('line', { x1: 80, y1: 18, x2: 74, y2: 40, stroke: '#9E7937', strokeWidth: 1.4 }),
                h('line', { x1: 80, y1: 18, x2: 86, y2: 40, stroke: '#9E7937', strokeWidth: 1.4 }),
                h('path', { d: 'M 70 40 Q 80 48 90 40 Z', fill: '#C5A054' })
              ),
              h('circle', { cx: 50, cy: 14, r: 4, fill: '#D9B669' })
            ),
            h('div', { className: 'tm03-scale-label' }, `内阁票拟 ${cabBalance} — 司礼批红 ${100 - cabBalance}`)
          ),

          // 8 Octagonal Official Nodes
          DESK_COURT_OCTAGON_NODES.map(node => {
            const holderId = officesMap[node.officeId];
            const holder = holderId ? ministersMap[holderId] : null;
            const isSelected = Boolean(holder && selected && holder.id === selected.id);
            const portraitUrl = holder ? assetUrl(resolvePortrait(holder), props.resolveAssetUrl) : '';
            const labelTag = h('span', { className: 'tm03-oct-title-tag' }, node.title);
            const octEl = h(
              'div',
              { className: 'tm03-oct-frame' },
              h(
                'div',
                { className: 'tm03-oct-inner' },
                holder && portraitUrl
                  ? h('img', { src: portraitUrl, alt: `${node.title} ${holder.name}` })
                  : h(
                      'span',
                      { style: { fontSize: '12px', color: holder ? '#2B2219' : '#9E221B', fontWeight: 700, textAlign: 'center', padding: '4px' } },
                      holder ? holder.name : '员缺待补'
                    )
              )
            );
            return h(
              'button',
              {
                key: node.officeId,
                type: 'button',
                className: 'tm03-oct-node' + (isSelected ? ' active' : ''),
                style: { left: `${node.x}%`, top: `${node.y}%` },
                onClick: () => {
                  sound('click', props.playSfx);
                  setActivePopover('none');
                  if (holder) {
                    setSelectedId(holder.id);
                  } else {
                    setTargetOffice(node.officeId);
                    setActivePopover('appoint');
                  }
                },
              },
              node.side === 'left' ? labelTag : null,
              octEl,
              node.side === 'right' ? labelTag : null
            );
          }),

          // Subtle Extra Roster Strip (Jinyiwei Commander / Idle Nobles / Consort Kin)
          extraMinisters.length > 0
            ? h(
                'div',
                { className: 'tm03-extra-roster' },
                extraMinisters.map(m =>
                  h(
                    'button',
                    {
                      key: m.id,
                      type: 'button',
                      className: 'tm03-extra-pill' + (selected?.id === m.id ? ' active' : ''),
                      onClick: () => {
                        sound('click', props.playSfx);
                        setActivePopover('none');
                        setSelectedId(m.id);
                      },
                    },
                    `${m.officeTitle}·${m.name}`
                  )
                )
              )
            : null
        ),

        // Right 34%: Thread-Stitched Assessment Folio (吏部考功册)
        h(
          'aside',
          { className: 'tm03-book-col' },
          selected
            ? h(
                'div',
                { className: 'tm03-stitched-book tm-stitched-book' },
                h('div', { className: 'tm03-book-head' }, '吏部考功册'),

                h(
                  'div',
                  { className: 'tm03-dossier-hero' },
                  h('div', { className: 'tm03-hero-vname' }, `${selected.officeTitle}·${selected.name}`),
                  h(
                    'div',
                    { className: 'tm03-hero-portrait' },
                    assetUrl(resolvePortrait(selected), props.resolveAssetUrl)
                      ? h('img', {
                          src: assetUrl(resolvePortrait(selected), props.resolveAssetUrl),
                          alt: selected.name,
                        })
                      : h('div', { style: { height: '100%', display: 'grid', placeItems: 'center', fontWeight: 700 } }, selected.name)
                  ),
                  h('div', { className: 'tm03-faction-vstamp' }, selected.factionName)
                ),

                h(
                  'div',
                  { className: 'tm03-stats-stack' },
                  renderStatBar({ label: '治政', value: selected.governance, displayValue: String(selected.governance), tone: 'gold' }),
                  renderStatBar({ label: '忠诚', value: loyaltyVal, displayValue: loyaltyDisplay, tone: 'gold' }),
                  renderStatBar({ label: '清廉', value: integrityNum, displayValue: integrityDisplay, tone: 'gold' }),
                  renderStatBar({ label: '威望', value: selected.prestige, displayValue: String(selected.prestige), tone: 'gold' })
                ),

                h('div', { className: 'tm03-hook-stamp' }, hookBannerText),

                // Optional Compact Popover for Office Reassignment or Punishment
                activePopover === 'appoint'
                  ? h(
                      'div',
                      { className: 'tm03-inline-pop' },
                      h('strong', null, `择定调任官职（${selected.name}）：`),
                      h(
                        'div',
                        { style: { display: 'flex', gap: '6px' } },
                        h(
                          'select',
                          {
                            value: targetOffice,
                            onChange: e => setTargetOffice(e.target.value),
                            style: { flex: 1, padding: '5px', background: '#EFE5D1', border: '1px solid #6E5838', fontFamily: 'inherit' },
                          },
                          offices.map(o => h('option', { key: o.id, value: o.id }, o.title))
                        ),
                        h(
                          'button',
                          {
                            type: 'button',
                            className: 'tm03-wood-btn',
                            style: { padding: '5px 10px', fontSize: '12px' },
                            disabled: busy,
                            onClick: async () => {
                              await onIntent(
                                createPlayerIntent('EXECUTE_OPS', {
                                  ops: [{ type: 'APPOINT_OFFICE', ministerId: selected.id, officeId: targetOffice }],
                                }),
                                { sfx: 'seal', sealText: '诏授官职' }
                              );
                              setActivePopover('none');
                            },
                          },
                          '诏授'
                        )
                      )
                    )
                  : activePopover === 'punish'
                    ? h(
                        'div',
                        { className: 'tm03-inline-pop' },
                        h(
                          'strong',
                          { style: { color: '#9E221B' } },
                          linkedConsort
                            ? `慎裁：${selected.name}系「${linkedConsort.name}」外戚同宗`
                            : `择定惩处「${selected.name}」：`
                        ),
                        h(
                          'div',
                          { style: { display: 'flex', gap: '6px' } },
                          h(
                            'button',
                            {
                              type: 'button',
                              className: 'tm03-wood-btn',
                              style: { flex: 1, padding: '5px 6px', fontSize: '12px' },
                              disabled: busy,
                              onClick: async () => {
                                await onIntent(
                                  createPlayerIntent('EXECUTE_OPS', {
                                    ops: [{ type: 'PUNISH_MINISTER', ministerId: selected.id, severity: 'dismissed' }],
                                  }),
                                  { sfx: 'seal', sealText: '削籍革职' }
                                );
                                setActivePopover('none');
                              },
                            },
                            '削籍革职'
                          ),
                          h(
                            'button',
                            {
                              type: 'button',
                              className: 'tm03-wood-btn danger',
                              style: { flex: 1, padding: '5px 6px', fontSize: '12px' },
                              disabled: busy,
                              onClick: async () => {
                                await onIntent(
                                  createPlayerIntent('EXECUTE_OPS', {
                                    ops: [{ type: 'PUNISH_MINISTER', ministerId: selected.id, severity: 'imprisoned' }],
                                  }),
                                  { sfx: 'drum', sealText: '拿送诏狱' }
                                );
                                setActivePopover('none');
                              },
                            },
                            '拿送诏狱'
                          ),
                          h(
                            'button',
                            {
                              type: 'button',
                              className: 'tm03-wood-btn',
                              style: { padding: '5px 8px', fontSize: '12px' },
                              onClick: () => setActivePopover('none'),
                            },
                            '罢'
                          )
                        )
                      )
                    : null,

                // Carved Woodblock & Private Banquet AI Theater Command Bar
                h(
                  'div',
                  { className: 'tm03-btn-stack' },
                  h(
                    'div',
                    { className: 'tm03-btn-grid' },
                    h(
                      'button',
                      {
                        type: 'button',
                        className: 'tm03-wood-btn',
                        onClick: () => {
                          sound('scroll', props.playSfx);
                          onNavigate?.(V4_SCREENS.STAGE_AUDIENCE, {
                            subjectKind: 'minister',
                            subjectId: selected.id,
                          });
                        },
                      },
                      '暖阁召对'
                    ),
                    h(
                      'button',
                      {
                        type: 'button',
                        className: 'tm03-wood-btn banquet',
                        disabled: busy,
                        title: `邀 ${selected.name} 赴乾清宫夜宴赐酒，直启多轮 AI 对手戏剧场`,
                        onClick: async () => {
                          if (data?.emperorView) {
                            const ok = await onIntent(
                              createPlayerIntent('START_AFTER_COURT_SCENE', {
                                venueId: 'private_banquet',
                                partnerKind: 'minister',
                                partnerId: selected.id,
                              }),
                              { sfx: 'goblet', sealText: '乾清夜宴' }
                            );
                            if (ok !== false) {
                              onNavigate?.(V4_SCREENS.AI_THEATER || '12_ai_drama_theater', {
                                venueId: 'private_banquet',
                                subjectKind: 'minister',
                                subjectId: selected.id,
                              });
                            }
                          } else {
                            sound('scroll', props.playSfx);
                            onNavigate?.(V4_SCREENS.STAGE_AUDIENCE, {
                              subjectKind: 'minister',
                              subjectId: selected.id,
                            });
                          }
                        },
                      },
                      '夜宴私晤'
                    )
                  ),
                  h(
                    'div',
                    { className: 'tm03-btn-grid-3' },
                    h(
                      'button',
                      {
                        type: 'button',
                        className: 'tm03-wood-btn',
                        disabled: busy,
                        onClick: () => {
                          sound('click', props.playSfx);
                          setActivePopover(activePopover === 'appoint' ? 'none' : 'appoint');
                        },
                      },
                      '升迁调任'
                    ),
                    h(
                      'button',
                      {
                        type: 'button',
                        className: 'tm03-wood-btn',
                        disabled: busy || (!hasActiveHook && (isSpyingSelected || esp.agentsActive >= esp.agentsTotal)),
                        onClick: async () => {
                          if (hasActiveHook) {
                            await onIntent(
                              createPlayerIntent('EXECUTE_OPS', {
                                ops: [
                                  { type: 'BLACKMAIL_MINISTER', ministerId: selected.id },
                                  { type: 'CONSUME_MINISTER_HOOK', ministerId: selected.id },
                                ],
                              }),
                              { sfx: 'seal', sealText: '留柄施压' }
                            );
                          } else {
                            await onIntent(
                              createPlayerIntent('EXECUTE_OPS', {
                                ops: [{ type: 'DISPATCH_JINYIWEI_INVESTIGATION', targetMinisterId: selected.id }],
                              }),
                              { sfx: 'whisper' }
                            );
                          }
                        },
                      },
                      hasActiveHook ? '以柄施压' : isSpyingSelected ? '暗查在途' : '密遣暗查'
                    ),
                    h(
                      'button',
                      {
                        type: 'button',
                        className: 'tm03-wood-btn danger',
                        disabled: busy,
                        onClick: () => {
                          sound('click', props.playSfx);
                          setActivePopover(activePopover === 'punish' ? 'none' : 'punish');
                        },
                      },
                      '革职下狱'
                    )
                  )
                )
              )
            : null
        )
      )
    );
  }

  // =========================================================================
  // 04 金銮廷议·三立轴争鸣与黄绫颁诏台
  // =========================================================================
  function CourtDebateScreen(props) {
    const { data, busy, onIntent, onPreviewFreeform } = props;
    const topics = data?.debateTopics || [];
    const activeDebate = data?.courtView?.activeDebate || null;
    const officesMap = data?.courtView?.offices || {};
    const ministersMap = data?.courtView?.ministers || {};
    const allMinisters = Object.values(ministersMap);

    const [selectedScrollIdx, setSelectedScrollIdx] = React.useState(1);
    const [selectedDispatchId, setSelectedDispatchId] = React.useState('inner_silver');
    const [customEdict, setCustomEdict] = React.useState('');
    const [customTopic, setCustomTopic] = React.useState('');
    const [showCustomTopic, setShowCustomTopic] = React.useState(false);
    const [previewNote, setPreviewNote] = React.useState('');

    const bgUrl = assetUrl('bg_04_golden_hall.jpg', props.resolveAssetUrl);

    // Build 3 majestic hanging scrolls from live AI debate OR default 3 court pillars
    const pillarCabinet = ministersMap[officesMap.grand_secretary] || allMinisters[0];
    const pillarWar = ministersMap[officesMap.ministry_war] || ministersMap[officesMap.ministry_revenue] || allMinisters[1] || pillarCabinet;
    const pillarEunuch = ministersMap[officesMap.ceremonial_eunuch] || allMinisters[2] || pillarCabinet;

    const fallbackScrolls = [
      {
        speaker: pillarCabinet?.name || '韩爌',
        minister: pillarCabinet,
        officeTitle: pillarCabinet?.officeTitle || '内阁首辅',
        stance: '主和缓征',
        text: '减免三饷 · 严核勋田，先安民心以固国本。',
        ruling: {
          id: 'default_r0',
          label: '轻徭宽农 · 重申考成整饬百司',
          ops: [{ type: 'ADJUST_FISCAL_LEVER', lever: 'landTaxRate', value: 45 }],
        },
      },
      {
        speaker: pillarWar?.name || '袁崇焕',
        minister: pillarWar,
        officeTitle: pillarWar?.officeTitle || '兵部尚书',
        stance: '主战加饷',
        text: '急拨辽饷 · 稳固九边，切莫坐失宁锦战机。',
        ruling: {
          id: 'default_r1',
          label: '星夜拨粮驰援辽东宁锦镇',
          ops: [{ type: 'ALLOCATE_EMERGENCY_SUPPLY', garrisonId: 'liaodong' }],
        },
      },
      {
        speaker: pillarEunuch?.name || '王承恩',
        minister: pillarEunuch,
        officeTitle: pillarEunuch?.officeTitle || '司礼掌印',
        stance: '内库挪补',
        text: '查抄贪官 · 暂发内帑，以济燃眉之急。',
        ruling: {
          id: 'default_r2',
          label: '发御用内帑二十万两充入太仓',
          ops: [{ type: 'TRANSFER_INNER_TREASURY', amount: Math.min(200000, data?.fiscalView?.innerTreasury || 200000) }],
        },
      },
    ];

    const scrolls =
      activeDebate && Array.isArray(activeDebate.speeches) && activeDebate.speeches.length > 0
        ? activeDebate.speeches.slice(0, 3).map((sp, idx) => {
            const matchedMin =
              allMinisters.find(m => m.name === sp.speaker || m.officeTitle === sp.officeTitle) ||
              fallbackScrolls[idx]?.minister;
            return {
              speaker: sp.speaker,
              minister: matchedMin,
              officeTitle: sp.officeTitle || matchedMin?.officeTitle || '朝堂重臣',
              stance: sp.stance || '廷议奏对',
              text: sp.text,
              ruling: activeDebate.rulings?.[idx] || fallbackScrolls[idx]?.ruling,
            };
          })
        : fallbackScrolls;

    const safeIdx = Math.min(Math.max(0, Number(selectedScrollIdx) || 0), Math.max(0, scrolls.length - 1));
    const chosenScroll = scrolls[safeIdx] || scrolls[0];
    const seaOpen = data?.diplomacyView?.seaBanPolicy === 'licensed_trade';

    const quickDispatches = [
      {
        id: 'inner_silver',
        label: '发内帑济边',
        ops: [{ type: 'TRANSFER_INNER_TREASURY', amount: Math.min(200000, Math.max(50000, data?.fiscalView?.innerTreasury || 0)) }],
      },
      {
        id: 'sea_policy',
        label: seaOpen ? '重申海禁' : '开海通商',
        ops: [{ type: 'SET_SEA_BAN_POLICY', policy: seaOpen ? 'strict' : 'licensed_trade' }],
      },
      {
        id: 'resettle',
        label: '招抚流民',
        ops: [{ type: 'RESETTLE_VAGRANTS' }],
      },
    ];
    const activeDispatch = quickDispatches.find(d => d.id === selectedDispatchId) || null;

    const handler = chosenScroll?.minister || pillarCabinet;
    const estExecPct = Math.max(
      45,
      Math.min(
        96,
        Math.round(
          68 +
            ((handler?.governance ?? 75) - 70) * 0.4 +
            ((data?.emperor?.dread ?? 38) - 35) * 0.25 +
            (data?.fiscalView?.reforms?.kaocheng?.unlocked ? 10 : 0)
        )
      )
    );

    const conveneDebate = async topicPrompt => {
      if (busy || !String(topicPrompt || '').trim()) return;
      await onIntent(createPlayerIntent('CONVENE_COURT_DEBATE', { topic: String(topicPrompt).trim() }), {
        sfx: 'bell',
      });
      setShowCustomTopic(false);
    };

    const handlePromulgate = async () => {
      if (busy) return;
      if (customEdict.trim()) {
        const ok = await onIntent(createPlayerIntent('FREEFORM_EDICT', { text: customEdict.trim() }), {
          sfx: 'seal',
          sealText: '用宝颁诏',
        });
        if (ok !== false) {
          setCustomEdict('');
          setPreviewNote('');
        }
        return;
      }

      const ops = [];
      if (chosenScroll?.ruling?.ops?.length) {
        ops.push(...chosenScroll.ruling.ops);
      } else if (activeDispatch?.ops?.length) {
        ops.push(...activeDispatch.ops);
      }
      if (handler?.id) {
        ops.push({
          type: 'QUEUE_EDICT',
          title: chosenScroll?.ruling?.label || `${chosenScroll?.stance || '廷议'}圣裁诏`,
          handlerId: handler.id,
          cabinetStance: safeIdx === 0 ? 'endorse' : 'neutral',
        });
      }
      await onIntent(createPlayerIntent('EXECUTE_OPS', { ops }), { sfx: 'seal', sealText: '用宝颁诏' });
    };

    const handleQuickDispatch = async d => {
      setSelectedDispatchId(d.id);
      if (busy) return;
      await onIntent(createPlayerIntent('EXECUTE_OPS', { ops: d.ops }), { sfx: 'seal', sealText: d.label });
    };

    const headingTopic = activeDebate?.topic
      ? activeDebate.topic.slice(0, 16)
      : '辽东加饷与国本之争';

    const formatTopicShort = rawTitle => {
      const clean = String(rawTitle || '')
        .split(/[：:]/)[0]
        .replace(/海禁开[圈阖]/g, '海禁开关')
        .trim();
      return clean || '廷议要政';
    };

    return h(
      'section',
      { className: 'tm04-root tm-scene-stage', 'aria-label': '金銮廷议与黄绫颁诏台' },
      h('style', null, DESK_COURT_CSS),
      h('div', {
        className: 'tm-v4-bg-plate',
        style: bgUrl ? { backgroundImage: `url("${bgUrl}")` } : undefined,
      }),

      // Top Dark Lacquer Header + Compact Topic Switcher
      h(
        'header',
        { className: 'tm04-header' },
        h('div', { className: 'tm04-title' }, `金銮廷议 · ${headingTopic}`),
        h(
          'div',
          { className: 'tm04-topic-bar' },
          topics.slice(0, 3).map(tp =>
            h(
              'button',
              {
                key: tp.id,
                type: 'button',
                className: 'tm04-topic-chip' + (activeDebate?.topic === tp.prompt ? ' active' : ''),
                disabled: busy,
                title: String(tp.title || '').replace(/海禁开[圈阖]/g, '海禁开关'),
                onClick: () => conveneDebate(tp.prompt),
              },
              formatTopicShort(tp.title)
            )
          ),
          showCustomTopic
            ? h(
                'span',
                { style: { display: 'inline-flex', gap: '4px' } },
                h('input', {
                  type: 'text',
                  value: customTopic,
                  placeholder: '亲书廷议辩题…',
                  onChange: e => setCustomTopic(e.target.value),
                  onKeyDown: e => {
                    if (e.key === 'Enter') conveneDebate(customTopic);
                  },
                  style: {
                    width: '150px',
                    padding: '3px 7px',
                    background: '#F4EBDA',
                    border: '1px solid #B8954F',
                    fontFamily: 'inherit',
                    fontSize: '12px',
                  },
                }),
                h(
                  'button',
                  {
                    type: 'button',
                    className: 'tm04-topic-chip active',
                    disabled: busy || !customTopic.trim(),
                    onClick: () => conveneDebate(customTopic),
                  },
                  '鸣鞭开议'
                )
              )
            : h(
                'button',
                {
                  type: 'button',
                  className: 'tm04-topic-chip',
                  disabled: busy,
                  onClick: () => setShowCustomTopic(true),
                },
                '自拟辩题'
              )
        ),
        renderReturnSeal({ label: '返回舆图', variant: 'inline', onClick: () => goBackMap(props) })
      ),

      // Main 64% Frameless Transparent Stage Sprites | 36% Yellow Silk Imperial Edict Scroll
      h(
        'div',
        { className: 'tm04-body' },
        h(
          'div',
          { className: 'tm04-scrolls-trio' },
          scrolls.map((sc, idx) => {
            const isSel = idx === safeIdx;
            const spriteFile = resolveSprite(sc.minister || { officeTitle: sc.officeTitle, id: sc.speaker });
            const spriteUrl = assetUrl(spriteFile, props.resolveAssetUrl);
            const actorNode = SpriteAura
              ? h(SpriteAura, {
                  src: spriteUrl,
                  alt: `${sc.officeTitle} ${sc.speaker}`,
                  mood: 'court',
                  speaking: isSel,
                  dim: !isSel,
                  height: '100%',
                  maxWidth: '100%',
                })
              : spriteUrl
                ? h('img', {
                    src: spriteUrl,
                    alt: `${sc.officeTitle} ${sc.speaker}`,
                    className: 'tm-stage-sprite-img ' + (isSel ? 'tm-sprite-speaking' : 'tm-sprite-dim'),
                  })
                : null;

            return h(
              'article',
              {
                key: `${sc.speaker}_${idx}`,
                className: 'tm04-stage-actor' + (isSel ? ' selected' : ''),
                onClick: () => {
                  sound('click', props.playSfx);
                  setSelectedScrollIdx(idx);
                },
              },
              h(
                'div',
                { className: 'tm04-actor-vtags' },
                h('div', { className: 'tm04-voffice' }, sc.officeTitle),
                h('div', { className: 'tm04-vstance' }, sc.stance)
              ),
              h('div', { className: 'tm04-actor-sprite-slot' }, actorNode),
              h(
                'div',
                { className: 'tm04-actor-plaque' },
                h('div', { className: 'tm04-actor-name' }, sc.speaker),
                h('div', { className: 'tm04-scroll-summary', title: sc.text }, sc.text),
                h(
                  'button',
                  {
                    type: 'button',
                    className: 'tm04-adopt-btn',
                    disabled: busy,
                    onClick: e => {
                      e.stopPropagation();
                      sound('click', props.playSfx);
                      setSelectedScrollIdx(idx);
                    },
                  },
                  isSel ? '已采此议' : '采纳此议'
                )
              )
            );
          })
        ),

        // Right 36%: Hanging Yellow Silk Edict Platform
        h(
          'aside',
          { className: 'tm04-edict-scroll' },
          h(
            'div',
            null,
            h('div', { className: 'tm04-step-title' }, '壹 · 批答奏疏'),
            h(
              'div',
              { className: 'tm04-step-box' },
              h('div', { style: { fontWeight: 700, marginBottom: '2px' } }, chosenScroll?.ruling?.label || headingTopic),
              h('div', { style: { fontSize: '12px', color: '#5A4326' } }, `主议：${chosenScroll?.speaker}（${chosenScroll?.stance}）`),
              h('span', { className: 'tm04-red-stamp-tag' }, '已批红')
            )
          ),

          h(
            'div',
            null,
            h('div', { className: 'tm04-step-title' }, '贰 · 政令调度'),
            h(
              'div',
              { className: 'tm04-dispatch-row' },
              quickDispatches.map(d =>
                h(
                  'button',
                  {
                    key: d.id,
                    type: 'button',
                    className: 'tm04-dispatch-pill' + (selectedDispatchId === d.id ? ' active' : ''),
                    disabled: busy,
                    onClick: () => handleQuickDispatch(d),
                  },
                  d.label
                )
              )
            )
          ),

          h(
            'div',
            null,
            h('div', { className: 'tm04-step-title' }, '叁 · 御笔敕令'),
            h('input', {
              type: 'text',
              className: 'tm04-edict-input',
              value: customEdict,
              disabled: busy,
              placeholder: '御笔亲拟补充圣旨（留空则依所采廷议颁诏）…',
              'aria-label': '御笔亲拟补充圣旨',
              onChange: async e => {
                const val = e.target.value;
                setCustomEdict(val);
                if (val.trim().length >= 4 && typeof onPreviewFreeform === 'function') {
                  try {
                    const prev = await onPreviewFreeform(val.trim());
                    const firstR = prev?.receipts?.[0];
                    if (firstR) {
                      setPreviewNote(firstR.summary || firstR.reason || '');
                    }
                  } catch {
                    setPreviewNote('');
                  }
                } else {
                  setPreviewNote('');
                }
              },
              onKeyDown: e => {
                if (e.key === 'Enter') handlePromulgate();
              },
            }),
            h(
              'div',
              { className: 'tm04-preview-line' },
              previewNote
                ? `预核回执：${previewNote} · 执行度 ${estExecPct}%`
                : `预核回执：交 ${handler?.name || '首辅'} 奉行 · 太仓 ${formatSilverWan(data?.fiscalView?.treasuryReported)} · 执行度 ${estExecPct}%`
            )
          ),

          h(
            'div',
            { className: 'tm04-seal-submit-wrap' },
            h(
              'button',
              {
                type: 'button',
                className: 'tm04-seal-submit',
                disabled: busy,
                onClick: handlePromulgate,
                title: '钤盖御宝颁降圣旨',
              },
              h('span', null, '用宝'),
              h('span', null, '颁诏')
            )
          )
        )
      )
    );
  }

  return Object.freeze({
    [V4_SCREENS.MEMORIAL_DESK]: MemorialDeskScreen,
    [V4_SCREENS.COURT_SCROLL]: CourtScrollScreen,
    [V4_SCREENS.COURT_DEBATE]: CourtDebateScreen,
  });
}
