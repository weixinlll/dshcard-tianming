export const HAREM_SCREEN_STYLE = `
/* ========== 08 坤宁宫雪夜·工笔后宫与玉牒长卷 ========== */
.tm08-root {
  position: relative;
  width: 100%;
  height: 100%;
  min-height: 0;
  overflow: hidden;
  background: linear-gradient(180deg, #16212C 0%, #243342 100%);
  font-family: var(--tm-ui-font, "Microsoft YaHei UI", "Noto Sans SC", "PingFang SC", sans-serif);
}
/* Frameless Full-Height Stage Consort Sprite (08 Kunning Palace Snow Night) */
.tm08-consort-figure {
  position: absolute;
  left: 5.5%;
  bottom: 0;
  height: 88%;
  width: min(44vw, 520px);
  z-index: 12;
  pointer-events: none;
  display: flex;
  align-items: flex-end;
  justify-content: center;
}
.tm08-consort-badges {
  position: absolute;
  left: 24px;
  top: 22px;
  z-index: 24;
  display: flex;
  align-items: center;
  gap: clamp(3px, .5vw, 8px);
  max-width: 46%;
}
.tm08-turn {
  flex: none;
  font-family: inherit;
  font-size: 14px;
  padding: 7px;
  border: 1px solid #b5945d;
  background: #252431df;
  color: #f5dfae;
  cursor: pointer;
}
.tm08-heart-whisper {
  font-family: var(--tm-kaiti, "STKaiti", "KaiTi", serif);
  font-size: 12px;
  line-height: 1.48;
  font-style: italic;
  color: #8E1F17;
  background: linear-gradient(90deg, rgba(255, 246, 236, 0.92), rgba(246, 232, 206, 0.72));
  border-left: 3px solid #A8281E;
  border-radius: 0 4px 4px 0;
  padding: 5px 10px;
  display: -webkit-box;
  -webkit-line-clamp: 2;
  -webkit-box-orient: vertical;
  overflow: hidden;
}
.tm08-heart-whisper.locked {
  font-style: normal;
  color: #6B563F;
  background: rgba(232, 220, 194, 0.52);
  border-left-color: #B49A6A;
}
.tm08-echo-slip {
  font-size: 11.5px;
  line-height: 1.45;
  color: #413122;
  background: rgba(250, 243, 226, 0.88);
  border: 1px solid rgba(182, 148, 86, 0.55);
  border-radius: 4px;
  padding: 5px 9px;
  display: -webkit-box;
  -webkit-line-clamp: 2;
  -webkit-box-orient: vertical;
  overflow: hidden;
}
.tm08-echo-slip.alert {
  border-color: rgba(176, 48, 36, 0.72);
  background: linear-gradient(90deg, rgba(255, 241, 235, 0.92), rgba(250, 241, 222, 0.88));
}
.tm08-echo-slip strong {
  color: #9A2219;
  font-weight: 700;
  margin-right: 4px;
}
.tm08-tavern-hint {
  font-size: 11px;
  line-height: 1.45;
  color: #6B5741;
  text-align: center;
  padding: 2px 6px 0;
  opacity: 0.88;
  letter-spacing: 0.03em;
}
.tm08-status-chip {
  font-size: 11px;
  font-weight: 700;
  padding: 2px 8px;
  border-radius: 10px;
  letter-spacing: 0.06em;
  white-space: nowrap;
}
.tm08-status-chip.pregnant {
  background: linear-gradient(180deg, #B92D22, #861B13);
  color: #FFF4DC;
  border: 1px solid #F2D186;
}
.tm08-status-chip.cold {
  background: rgba(54, 72, 92, 0.9);
  color: #DCE9F5;
  border: 1px solid #96B5CF;
}
.tm08-action-grid-sub {
  display: grid;
  grid-template-columns: repeat(4, minmax(0, 1fr));
  gap: 6px;
}
.tm08-sub-btn {
  font-family: inherit;
  font-size: 12px;
  font-weight: 700;
  letter-spacing: 0.06em;
  padding: 6px 4px;
  background: linear-gradient(180deg, #4B6B62 0%, #2C453E 100%);
  color: #F6EFE0;
  border: 1px solid #C6A258;
  border-radius: 3px;
  cursor: pointer;
  white-space: nowrap;
}
.tm08-sub-btn:hover:enabled {
  filter: brightness(1.12);
}
.tm08-sub-btn:disabled {
  opacity: 0.42;
  cursor: default;
}
.tm08-drawer-toggle {
  font-family: inherit;
  font-size: 11.5px;
  font-weight: 700;
  letter-spacing: 0.08em;
  padding: 4px 10px;
  width: 100%;
  background: rgba(112, 86, 52, 0.14);
  color: #4A3826;
  border: 1px dashed #8E7247;
  border-radius: 3px;
  cursor: pointer;
}
.tm08-detail-drawer {
  display: flex;
  flex-direction: column;
  gap: 7px;
  padding: 8px 10px;
  background: rgba(248, 241, 226, 0.72);
  border: 1px solid rgba(142, 114, 71, 0.45);
  border-radius: 3px;
  font-size: 12px;
  color: #2E2318;
}
.tm08-consort-roster {
  display: flex;
  gap: 5px;
  flex-wrap: wrap;
}
.tm08-roster-dot {
  display: flex;
  align-items: center;
  gap: .4em;
  white-space: nowrap;
  font-family: inherit;
  font-size: clamp(12px, 1vw, 16px);
  font-weight: 700;
  padding: 2px .65em 2px 2px;
  background: rgba(34, 48, 56, 0.85);
  color: #E6D8BC;
  border: 1px solid rgba(196, 160, 88, 0.52);
  border-radius: 12px;
  cursor: pointer;
}
.tm08-roster-dot img {
  width: 2.5em;
  height: 2.5em;
  object-fit: cover;
  object-position: center top;
  border-radius: 50%;
  background: radial-gradient(#ffe4a8, #94754a);
}
@media (max-width: 1150px) {
  .tm08-roster-dot { flex-direction: column; padding: 3px; gap: 1px; }
  .tm08-consort-badges { left: 1.5%; top: 1.5%; max-width: 47%; overflow-x: auto; }
}
.tm08-roster-dot.active {
  background: #9E221B;
  color: #FFF4E2;
  border-color: #F4D58D;
}
.tm08-mem-line {
  font-size: 11.5px;
  line-height: 1.45;
  color: #4A3726;
  padding-left: 6px;
  border-left: 2px solid #9E221B;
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

@media (max-width: 860px) {
  .tm08-root {
    display: flex;
    flex-direction: column;
    padding: max(6px, env(safe-area-inset-top, 6px)) 6px calc(6px + env(safe-area-inset-bottom, 0px));
    gap: 5px;
  }
  .tm08-consort-figure {
    left: auto;
    right: 4px;
    top: 44px;
    bottom: auto;
    height: 210px;
    width: 155px;
    opacity: 0.34;
    z-index: 4;
  }
  .tm08-consort-badges {
    position: relative;
    left: auto;
    top: auto;
    max-width: calc(100% - 94px);
    flex: none;
    overflow-x: auto;
    -webkit-overflow-scrolling: touch;
    padding: 2px;
  }
  .tm08-roster-dot {
    flex-direction: row;
    padding: 2px 8px 2px 2px;
    gap: 4px;
    font-size: 12px;
    flex-shrink: 0;
  }
  .tm08-roster-dot img {
    width: 24px;
    height: 24px;
  }
  .tm08-turn {
    padding: 4px 7px;
    font-size: 12px;
  }
  .tm08-jade-scroll-wrap {
    position: relative;
    right: auto;
    top: auto;
    bottom: auto;
    width: 100%;
    flex: 1;
    min-height: 0;
  }
  .tm08-scroll-roller {
    height: 10px;
    border-radius: 5px;
  }
  .tm08-scroll-body {
    margin: 0 4px;
    padding: 8px;
    gap: 6px;
  }
  .tm08-scroll-banner {
    padding: 3px 14px;
    font-size: 14px;
    letter-spacing: 0.1em;
  }
  .tm08-rank-rail {
    position: static;
    flex-direction: row;
    justify-content: flex-start;
    overflow-x: auto;
    -webkit-overflow-scrolling: touch;
    gap: 4px;
    flex: none;
  }
  .tm08-rank-tab {
    writing-mode: horizontal-tb;
    padding: 3px 9px;
    font-size: 11.5px;
    letter-spacing: 0.06em;
    border-radius: 10px;
    flex-shrink: 0;
  }
  .tm08-xuan-inner {
    padding: 10px 11px;
    gap: 7px;
    justify-content: flex-start;
    -webkit-overflow-scrolling: touch;
  }
  .tm08-consort-title {
    font-size: 17px;
    flex-wrap: wrap;
    gap: 6px;
  }
  .tm08-action-grid-sub {
    grid-template-columns: repeat(2, minmax(0, 1fr));
    gap: 6px;
  }
  .tm08-btn-trio {
    gap: 6px;
  }
  .tm08-vintage-btn {
    padding: 7px 4px;
    font-size: 12.5px;
    letter-spacing: 0.05em;
  }
}

@media (max-height: 540px) {
  .tm08-root {
    display: block;
    padding: 0;
  }
  .tm08-consort-figure {
    left: 1%;
    right: auto;
    top: auto;
    bottom: 0;
    height: 86%;
    width: min(36vw, 320px);
    opacity: 0.96;
    z-index: 12;
  }
  .tm08-consort-badges {
    position: absolute;
    left: 8px;
    top: 6px;
    max-width: 38%;
    overflow-x: auto;
    gap: 4px;
  }
  .tm08-roster-dot {
    flex-direction: row;
    padding: 2px 7px 2px 2px;
    font-size: 11.5px;
    gap: 4px;
    flex-shrink: 0;
  }
  .tm08-roster-dot img {
    width: 22px;
    height: 22px;
  }
  .tm08-turn {
    padding: 3px 6px;
    font-size: 11.5px;
  }
  .tm08-jade-scroll-wrap {
    position: absolute;
    right: 10px;
    top: 40px;
    bottom: 6px;
    width: min(61%, 540px);
  }
  .tm08-scroll-roller {
    height: 10px;
    border-radius: 5px;
  }
  .tm08-scroll-body {
    margin: 0 6px;
    padding: 6px 8px 6px 34px;
    gap: 5px;
  }
  .tm08-scroll-banner {
    padding: 2px 14px;
    font-size: 13px;
    letter-spacing: 0.1em;
  }
  .tm08-rank-rail {
    position: absolute;
    left: 4px;
    top: 34px;
    bottom: 8px;
    flex-direction: column;
    justify-content: space-around;
    overflow: visible;
    gap: 3px;
  }
  .tm08-rank-tab {
    writing-mode: vertical-rl;
    padding: 4px 3px;
    font-size: 10.5px;
    letter-spacing: 0.06em;
    border-radius: 8px;
  }
  .tm08-xuan-inner {
    padding: 8px 10px;
    gap: 5px;
    justify-content: flex-start;
    -webkit-overflow-scrolling: touch;
  }
  .tm08-consort-title {
    font-size: 15px;
    gap: 6px;
  }
  .tm08-kin-box {
    padding: 5px 8px;
    font-size: 11.5px;
    line-height: 1.4;
  }
  .tm08-action-grid-sub {
    grid-template-columns: repeat(4, minmax(0, 1fr));
    gap: 4px;
  }
  .tm08-sub-btn {
    font-size: 11px;
    padding: 4px 3px;
  }
  .tm08-btn-trio {
    gap: 5px;
  }
  .tm08-vintage-btn {
    padding: 5px 4px;
    font-size: 12px;
    letter-spacing: 0.06em;
  }
  .tm08-tavern-hint {
    display: none;
  }
}

`;
