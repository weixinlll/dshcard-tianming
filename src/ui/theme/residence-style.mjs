export const RESIDENCE_SCREEN_STYLE = `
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
  padding: max(7px, env(safe-area-inset-top, 7px)) max(14px, env(safe-area-inset-right, 14px)) 7px max(14px, env(safe-area-inset-left, 14px));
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

@media (max-width: 900px), (hover: none) and (pointer: coarse) {
  .tm11-lacquer-glass {
    backdrop-filter: none;
    -webkit-backdrop-filter: none;
    background: linear-gradient(166deg, rgba(22, 16, 12, 0.95) 0%, rgba(15, 11, 8, 0.96) 100%);
  }
  .tm11-topbar {
    backdrop-filter: none;
    -webkit-backdrop-filter: none;
    background: rgba(15, 11, 8, 0.97);
  }
  .tm11-stat-pills,
  .tm11-left-pane {
    -webkit-overflow-scrolling: touch;
    overscroll-behavior: contain;
  }
}

@media (max-width: 820px) {
  .tm11-topbar {
    flex-wrap: wrap;
    gap: 6px;
    padding: max(6px, env(safe-area-inset-top, 6px)) 10px 6px;
  }
  .tm11-stat-pills {
    order: 3;
    flex: 1 0 100%;
    justify-content: flex-start;
    padding-bottom: 2px;
  }
  .tm11-sys-btn {
    padding: 5px 8px;
    font-size: 12px;
  }
  .tm11-stage-grid {
    display: flex;
    flex-direction: column;
    overflow-y: auto;
    -webkit-overflow-scrolling: touch;
    overscroll-behavior: contain;
    gap: 10px;
    padding: 8px 10px calc(14px + env(safe-area-inset-bottom, 0px));
  }
  .tm11-emperor-panel {
    flex: none;
    overflow: visible;
  }
  .tm11-left-tabs-box {
    max-height: 220px;
  }
}

@media (max-height: 540px) {
  .tm11-topbar {
    min-height: 34px;
    padding: 3px 7px;
    flex-wrap: nowrap;
    gap: 4px;
  }
  .tm11-dynasty-seal {
    font-size: 12px;
    padding: 2px 6px;
  }
  .tm11-time-pill {
    padding: 2px 6px;
    font-size: 11px;
    gap: 4px;
  }
  .tm11-phase-dots {
    display: none;
  }
  .tm11-stat-pills {
    order: 0;
    flex: 1;
    min-width: 0;
    overflow-x: auto;
    justify-content: flex-start;
    gap: 3px;
    padding-bottom: 0;
  }
  .tm11-stat-pill {
    padding: 2px 5px;
    font-size: 10.5px;
    flex-shrink: 0;
  }
  .tm11-sys-btn {
    padding: 2px 6px;
    font-size: 11px;
  }
  .tm11-stage-grid {
    display: grid;
    grid-template-columns: minmax(195px, 232px) minmax(0, 1fr);
    gap: 8px;
    padding: 5px 8px;
    overflow: hidden;
  }
  .tm11-emperor-panel {
    flex: initial;
    padding: 7px 8px;
    gap: 5px;
    overflow-y: auto;
    -webkit-overflow-scrolling: touch;
  }
  .tm11-emperor-medallion {
    width: 38px;
    height: 38px;
  }
  .tm11-emperor-name {
    font-size: 15px;
  }
  .tm11-emperor-age {
    font-size: 11px;
  }
  .tm11-persona-seal,
  .tm11-mood-jade,
  .tm11-streak-chip {
    font-size: 10.5px;
    padding: 1px 6px;
  }
  .tm11-vitals-box {
    padding: 5px 7px;
    gap: 3px;
  }
  .tm11-vital-row {
    font-size: 11px;
    gap: 5px;
  }
  .tm11-vital-label {
    width: 46px;
  }
  .tm11-vital-val {
    font-size: 11px;
    min-width: 32px;
  }
  .tm11-energy-bead {
    width: 9px;
    height: 9px;
  }
  .tm11-left-tabs-box {
    max-height: none;
    flex: none;
    overflow: visible;
  }
  .tm11-left-pane {
    overflow: visible;
    max-height: none;
  }
}

`;
