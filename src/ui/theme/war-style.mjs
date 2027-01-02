export const WAR_SCREEN_STYLE = `
/* ========== 09 兵部战事·可缩放天下军情沙盘 ========== */
.tm09-root {
  position: relative;
  width: 100%;
  height: 100%;
  min-height: 0;
  overflow: hidden;
  touch-action: none;
  cursor: grab;
  background: #171513;
  font-family: var(--tm-ui-font, "Microsoft YaHei UI", "Noto Sans SC", "PingFang SC", sans-serif);
}
.tm09-root.panning {
  cursor: grabbing;
}
.tm09-atlas, .tm09-routes {
  position: absolute;
  inset: 0;
  width: 100%;
  height: 100%;
  pointer-events: none;
}
.tm09-routes polyline, .tm09-routes line {
  fill: none;
  stroke: #392c1db8;
  stroke-width: 1.5;
  stroke-dasharray: 4 5;
  vector-effect: non-scaling-stroke;
}
.tm09-routes polyline.active { stroke: #922715; stroke-width: 2.5; stroke-dasharray: 7 4; }
.tm09-routes line { stroke-dasharray: none; stroke: #3f291d; }
.tm09-routes rect { fill: #5d2a1a; stroke: #ffecb2; stroke-width: 1.4; vector-effect: non-scaling-stroke; }
.tm09-brief { display: grid; gap: 7px; }
.tm09-brief > strong { font: 700 20px/1.3 var(--tm-display); color: #ffe5aa; }
.tm09-brief p, .tm09-brief-details p { margin: 0; line-height: 1.55; font-size: 14px; }
.tm09-intel-card .tm09-brief .tm09-cmd-btn { align-items: center; padding: 8px 6px; font-size: 14px; font-weight: 700; }
.tm09-front-stats { display: flex; justify-content: space-between; font-size: 13px; color: #dec79a; }
.tm09-front-stats b { color: #fff5d7; font-size: 14px; }
.tm09-incoming, .tm09-battle-note { font-size: 13px; line-height: 1.5; color: #ffe0a0; }
.tm09-details { cursor: pointer; padding: 6px; border: 0; background: #fff1c410; color: #ebd2a2; font: inherit; font-size: 13px; }
.tm09-zone-status { color: #ead3a2; font-size: 11px; font-weight: 400; }
.tm09-zone-status.danger { color: #ffce9c; font-weight: 700; }
.tm09-viewport {
  position: absolute;
  inset: 0;
  overflow: hidden;
  z-index: 1;
}
.tm09-panzoom-layer {
  position: absolute;
  inset: 0;
  transform-origin: center center;
  will-change: transform;
}
.tm09-panzoom-layer.smooth {
  transition: transform 240ms cubic-bezier(0.22, 0.85, 0.3, 1);
}
.tm09-header-plaque {
  position: absolute;
  left: 116px;
  top: 12px;
  z-index: 24;
  padding: 7px 14px;
  background: rgba(20, 16, 12, 0.88);
  backdrop-filter: blur(6px);
  border: 1.3px solid rgba(204, 168, 92, 0.82);
  border-radius: 5px;
  box-shadow: inset 0 0 0 1px rgba(240, 212, 152, 0.16), 0 6px 16px rgba(0, 0, 0, 0.44);
  color: #F4E7C9;
  transition: opacity 0.18s ease, background 0.18s ease;
}
.tm09-header-plaque:hover {
  background: rgba(20, 16, 12, 0.96);
}
.tm09-header-title {
  font-size: clamp(14.5px, 1.35vw, 17.5px);
  font-weight: 700;
  letter-spacing: 0.08em;
}
.tm09-header-sub {
  margin-top: 2px;
  font-size: 12px;
  color: #E2CA96;
  letter-spacing: 0.04em;
}

/* Top Clickable Theater Quick-Switch Bar (战区快速切换条) */
.tm09-zone-bar {
  position: absolute;
  left: 38px;
  top: 72px;
  z-index: 24;
  display: flex;
  align-items: center;
  gap: 6px;
  flex-wrap: wrap;
  padding: 4px 8px;
  background: rgba(20, 16, 12, 0.84);
  backdrop-filter: blur(6px);
  border: 1px solid rgba(196, 160, 88, 0.56);
  border-radius: 5px;
  box-shadow: 0 4px 14px rgba(0, 0, 0, 0.36);
}
.tm09-zone-prefix {
  font-size: 11.5px;
  font-weight: 700;
  color: #D6BC88;
  letter-spacing: 0.04em;
  margin-right: 2px;
}
.tm09-zone-pill {
  position: relative;
  display: inline-flex;
  align-items: center;
  gap: 5px;
  font-family: inherit;
  font-size: 12px;
  font-weight: 700;
  letter-spacing: 0.04em;
  padding: 4px 10px;
  background: rgba(44, 36, 28, 0.88);
  color: #EBDAC0;
  border: 1px solid rgba(186, 152, 86, 0.45);
  border-radius: 4px;
  cursor: pointer;
  transition: background 0.15s ease, border-color 0.15s ease, transform 0.12s ease;
}
.tm09-zone-pill:hover {
  background: rgba(68, 54, 40, 0.94);
  border-color: #ECC97A;
  color: #FFF8E8;
  transform: translateY(-1px);
}
.tm09-zone-pill.active {
  background: linear-gradient(180deg, #B32B21 0%, #801912 100%);
  border-color: #F2D082;
  color: #FFF6E6;
  box-shadow: 0 2px 10px rgba(158, 34, 27, 0.48);
}

/* Expanded Left Theater Military Intelligence Card (战区军情与战力总览卡) */
.tm09-intel-card {
  position: absolute;
  left: 38px;
  top: 112px;
  width: clamp(246px, 21.8vw, 282px);
  max-height: calc(100% - 216px);
  overflow-y: auto;
  scrollbar-width: thin;
  scrollbar-color: #94784b transparent;
  z-index: 23;
  padding: 10px 11px;
  background: linear-gradient(180deg, rgba(28, 22, 16, 0.92) 0%, rgba(17, 13, 10, 0.95) 100%);
  backdrop-filter: blur(8px);
  border: 1.3px solid rgba(196, 160, 88, 0.74);
  border-radius: 7px;
  box-shadow: 0 12px 28px rgba(0, 0, 0, 0.54), inset 0 0 0 1px rgba(240, 212, 152, 0.14);
  color: #F4E7CC;
  display: flex;
  flex-direction: column;
  gap: 8px;
}
.tm09-overseas-list::-webkit-scrollbar {
  display: none;
}
.tm09-intel-head {
  display: flex;
  align-items: center;
  gap: 9px;
  padding-bottom: 7px;
  border-bottom: 1px solid rgba(196, 160, 88, 0.28);
}
.tm09-intel-portrait {
  width: 46px;
  height: 54px;
  flex: none;
  border: 1.2px solid #B59150;
  border-radius: 4px;
  overflow: hidden;
  background: #2C2119;
}
.tm09-intel-portrait img {
  width: 100%;
  height: 100%;
  object-fit: cover;
  object-position: center top;
  filter: sepia(0.2) contrast(1.05);
}
.tm09-intel-who {
  min-width: 0;
  flex: 1;
  display: flex;
  flex-direction: column;
  gap: 3px;
}
.tm09-intel-role {
  font-size: 13px;
  font-weight: 700;
  color: #F4DCA4;
  letter-spacing: 0.05em;
  white-space: nowrap;
  overflow: hidden;
  text-overflow: ellipsis;
}
.tm09-intel-cmd-meta {
  display: flex;
  flex-wrap: wrap;
  gap: 6px;
  font-size: 11px;
  color: #D8C7A6;
}
.tm09-intel-badge {
  display: inline-flex;
  align-items: center;
  width: fit-content;
  font-size: 10.5px;
  font-weight: 700;
  padding: 1px 6px;
  border-radius: 3px;
  background: rgba(58, 122, 92, 0.28);
  border: 1px solid rgba(98, 186, 142, 0.45);
  color: #9EE6BE;
}
.tm09-intel-badge.warn {
  background: rgba(168, 36, 26, 0.34);
  border-color: rgba(240, 110, 96, 0.65);
  color: #FFC6BF;
}

.tm09-kpi-label {
  font-size: 10.5px;
  color: #CBB994;
}

.tm09-equip-row {
  padding: 6px 8px;
  background: rgba(196, 160, 88, 0.11);
  border: 1px solid rgba(206, 170, 98, 0.42);
  border-radius: 5px;
  display: flex;
  align-items: center;
  justify-content: space-between;
  gap: 6px;
}
.tm09-equip-left {
  display: flex;
  flex-direction: column;
  gap: 1px;
  min-width: 0;
}
.tm09-equip-name {
  font-size: 12.5px;
  font-weight: 700;
  color: #F6DF9E;
  white-space: nowrap;
}
.tm09-equip-pips {
  display: inline-flex;
  gap: 3px;
  flex: none;
}
.tm09-equip-pip {
  width: 9px;
  height: 9px;
  border-radius: 2px;
  background: rgba(255, 240, 204, 0.14);
  border: 1px solid rgba(196, 160, 88, 0.45);
}
.tm09-equip-pip.on {
  background: linear-gradient(180deg, #F4CE74 0%, #B8862D 100%);
  border-color: #FFF0BE;
  box-shadow: 0 0 6px rgba(242, 202, 108, 0.55);
}

.tm09-forecast-box {
  padding: 7px 9px;
  border-radius: 6px;
  background: rgba(12, 10, 8, 0.66);
  border: 1px solid rgba(196, 160, 88, 0.45);
  display: flex;
  flex-direction: column;
  gap: 3px;
}
.tm09-forecast-box.emerald {
  border-color: rgba(74, 206, 140, 0.62);
  background: rgba(18, 48, 36, 0.58);
}
.tm09-forecast-box.amber {
  border-color: rgba(238, 192, 88, 0.6);
  background: rgba(52, 38, 14, 0.56);
}
.tm09-forecast-box.crimson {
  border-color: rgba(232, 88, 76, 0.62);
  background: rgba(58, 18, 14, 0.58);
}
.tm09-forecast-top {
  display: flex;
  align-items: baseline;
  justify-content: space-between;
  gap: 6px;
}
.tm09-forecast-title {
  font-size: 11.5px;
  font-weight: 700;
  color: #EFE0BE;
}
.tm09-forecast-pct {
  font-size: 17px;
  font-weight: 800;
  letter-spacing: 0.02em;
}
.tm09-forecast-pct.emerald { color: #56E09B; }
.tm09-forecast-pct.amber { color: #F7CB63; }
.tm09-forecast-pct.crimson { color: #FF7B6E; }
.tm09-forecast-power {
  font-size: 10.5px;
  color: #C9B796;
}
.tm09-forecast-advice {
  font-size: 11.5px;
  line-height: 1.4;
  color: #FAF0D8;
  font-weight: 600;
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
  transition: filter 0.16s ease;
}
.tm09-garrison-pin:hover {
  filter: brightness(1.08);
  z-index: 24;
}
.tm09-fort {
  width: 32px;
  height: 24px;
  background: linear-gradient(90deg,#362c21 42%,#e2bf7b 43% 57%,#362c21 58%);
  clip-path: polygon(0 35%, 18% 28%, 32% 12%, 44% 10%, 50% 0, 56% 10%, 68% 12%, 82% 28%, 100% 35%, 78% 42%, 78% 64%, 94% 64%, 100% 100%, 0 100%, 6% 64%, 22% 64%, 22% 42%);
}
.tm09-garrison-pin { filter: drop-shadow(0 1px 1px #fff2bc) drop-shadow(0 3px 5px #25120455); }
.tm09-garrison-pin.selected .tm09-fort {
  background: linear-gradient(90deg,#9c261a 42%,#ffdd93 43% 57%,#9c261a 58%);
}
.tm09-pin-label {
  background: #f6e6be;
  color: #322517;
  font: 700 clamp(14px,1.2vw,18px)/1.4 var(--tm-display);
  border: 1px solid #6d4b2a;
  outline: 1px solid #eddaab;
  border-radius: 2px;
  padding: 1px 10px;
  letter-spacing: .06em;
  white-space: nowrap;
}
.tm09-pin-state { background: #233e36; color: #ffedc0; font-size: 13px; padding: 1px 8px; }
.tm09-garrison-pin.selected .tm09-pin-label { color: #fff0cc; background: #8d241a; border-color: #dda859; }

/* Northern Frontier Foreign Polities Strip & Canal Label (Flush Top Margin — Clear Map!) */
.tm09-polity-strip {
  position: absolute;
  top: 16px;
  right: 112px;
  z-index: 24;
  display: flex;
  gap: 6px;
  flex-wrap: wrap;
  opacity: 0.92;
  transition: opacity 0.18s ease;
}
.tm09-polity-strip:hover {
  opacity: 1;
}
.tm09-polity-tag {
  font-family: inherit;
  padding: 5px 10px;
  background: rgba(20, 16, 12, 0.86);
  backdrop-filter: blur(5px);
  border: 1px solid rgba(196, 160, 88, 0.62);
  color: #EFE0BE;
  font-size: 12px;
  font-weight: 600;
  letter-spacing: 0.04em;
  border-radius: 4px;
}
.tm09-polity-tag.hostile {
  border-color: rgba(214, 62, 46, 0.9);
  color: #FFCEC7;
}

/* Floating Crisp Zoom Control Bar (Bottom-Right Above Command Bar — Zero Collision with Left Intel Card!) */
.tm09-zoom-bar {
  position: absolute;
  right: 38px;
  bottom: 98px;
  z-index: 25;
  display: flex;
  align-items: center;
  gap: 8px;
  flex-wrap: wrap;
}
.tm09-zoom-ctrl {
  display: inline-flex;
  align-items: center;
  height: 30px;
  background: rgba(18, 15, 12, 0.88);
  backdrop-filter: blur(6px);
  border: 1px solid rgba(206, 170, 98, 0.62);
  border-radius: 5px;
  overflow: hidden;
  box-shadow: 0 4px 14px rgba(0, 0, 0, 0.42);
}
.tm09-zoom-btn {
  min-width: 28px;
  height: 28px;
  border: none;
  background: transparent;
  color: #F3E2BA;
  font-family: inherit;
  font-size: 14px;
  font-weight: 700;
  cursor: pointer;
  transition: background 0.14s ease, color 0.14s ease;
}
.tm09-zoom-btn:hover {
  background: rgba(206, 170, 98, 0.24);
  color: #FFF8E8;
}
.tm09-zoom-btn.reset {
  width: auto;
  padding: 0 9px;
  font-size: 11.5px;
  border-left: 1px solid rgba(196, 162, 92, 0.28);
}
.tm09-zoom-readout {
  min-width: 46px;
  text-align: center;
  font-size: 11.5px;
  font-weight: 700;
  color: #EFE0BE;
  padding: 0 4px;
  border-left: 1px solid rgba(196, 162, 92, 0.22);
  border-right: 1px solid rgba(196, 162, 92, 0.22);
  user-select: none;
}
.tm09-zoom-hint {
  padding: 5px 10px;
  background: rgba(20, 16, 12, 0.78);
  backdrop-filter: blur(5px);
  border: 1px solid rgba(196, 160, 88, 0.42);
  border-radius: 5px;
  color: #E2CCA0;
  font-size: 11.5px;
  letter-spacing: 0.03em;
  pointer-events: auto;
}

/* Bottom 3-Group Military Command Bar (强军扩兵 · 粮草后勤 · 战和决断) */
.tm09-command-bar {
  position: absolute;
  left: 34px;
  right: 34px;
  bottom: 12px;
  margin: 0 auto;
  max-width: 1240px;
  z-index: 26;
  display: flex;
  align-items: stretch;
  justify-content: center;
  gap: 8px;
  padding: 6px 8px;
  background: rgba(17, 13, 10, 0.92);
  backdrop-filter: blur(10px);
  border: 1.4px solid rgba(206, 170, 98, 0.72);
  border-radius: 9px;
  box-shadow: 0 12px 30px rgba(0, 0, 0, 0.62), inset 0 1px 0 rgba(255, 240, 206, 0.14);
}
.tm09-cmd-group {
  display: flex;
  flex-direction: column;
  gap: 4px;
  min-width: 0;
  padding: 0 4px;
}
.tm09-cmd-btn.tm09-prepare { flex: 1 1 0; padding-inline: 14px; }
.tm09-cmd-group.g-build { flex: 2.1 1 0; }
.tm09-cmd-group.g-build + .tm09-cmd-group.g-supply { flex: 2.1 1 0; }
.tm09-cmd-group.g-supply { flex: 1.1 1 0; border-left: 1px solid rgba(196, 160, 88, 0.28); padding-left: 8px; }
.tm09-cmd-group.g-war { flex: 3.1 1 0; border-left: 1px solid rgba(196, 160, 88, 0.28); padding-left: 8px; }
.tm09-cmd-group-label {
  font-size: 11px;
  font-weight: 700;
  letter-spacing: 0.12em;
  color: #D7BA7F;
  padding-left: 2px;
  line-height: 1.1;
}
.tm09-cmd-group-btns {
  display: flex;
  align-items: stretch;
  gap: 6px;
  flex: 1;
}
.tm09-cmd-btn {
  font-family: inherit;
  flex: 1 1 0;
  min-width: 0;
  display: flex;
  flex-direction: column;
  align-items: flex-start;
  justify-content: center;
  gap: 2px;
  padding: 6px 8px;
  background: linear-gradient(180deg, rgba(50, 41, 32, 0.95) 0%, rgba(25, 20, 15, 0.98) 100%);
  color: #F4E6C8;
  border: 1.2px solid rgba(196, 160, 88, 0.62);
  border-radius: 5px;
  box-shadow: inset 0 1px 0 rgba(255, 240, 204, 0.14), 0 3px 8px rgba(0, 0, 0, 0.36);
  cursor: pointer;
  text-align: left;
  transition: transform 0.14s ease, filter 0.14s ease, border-color 0.14s ease;
}
.tm09-cmd-btn:hover:enabled {
  transform: translateY(-2px);
  filter: brightness(1.12);
  border-color: #F2D186;
}
.tm09-cmd-btn:active:enabled {
  transform: translateY(0) scale(0.985);
}
.tm09-cmd-btn.build {
  background: linear-gradient(180deg, rgba(66, 52, 30, 0.95) 0%, rgba(38, 29, 17, 0.98) 100%);
  border-color: rgba(218, 180, 96, 0.72);
}
.tm09-cmd-btn.hero {
  background: linear-gradient(180deg, #C02F23 0%, #83170F 100%);
  border-color: #F6D482;
  color: #FFF8EA;
  box-shadow: 0 0 14px rgba(198, 46, 34, 0.45), inset 0 1px 0 rgba(255, 232, 186, 0.32);
}
.tm09-cmd-btn.world {
  background: linear-gradient(180deg, #2E5D57 0%, #1B3D3A 100%);
  border-color: #A4CEBC;
  color: #EFF9F4;
}
.tm09-cmd-btn.world.open {
  border-color: #F2D488;
  box-shadow: 0 0 10px rgba(128, 204, 176, 0.42);
}
.tm09-cmd-btn:disabled {
  opacity: 0.42;
  cursor: default;
}
.tm09-cmd-title {
  font-size: 14px;
  font-weight: 700;
  letter-spacing: 0.03em;
  line-height: 1.25;
  white-space: nowrap;
}
.tm09-cmd-sub {
  font-size: 12px;
  color: rgba(242, 228, 198, 0.88);
  letter-spacing: 0.01em;
  line-height: 1.25;
  white-space: nowrap;
  overflow: hidden;
  text-overflow: ellipsis;
  max-width: 100%;
}

/* Inline Overseas Expedition Slide-Over Drawer (海外万国战局与远征) */
.tm09-overseas-drawer {
  position: absolute;
  top: 58px;
  right: 36px;
  bottom: 98px;
  width: min(392px, calc(100% - 76px));
  z-index: 36;
  background: linear-gradient(180deg, rgba(24, 20, 15, 0.96) 0%, rgba(15, 12, 9, 0.98) 100%);
  backdrop-filter: blur(10px);
  border: 1.5px solid rgba(206, 170, 98, 0.78);
  border-radius: 8px;
  box-shadow: 0 18px 44px rgba(0, 0, 0, 0.72), inset 0 0 0 1px rgba(244, 218, 162, 0.14);
  color: #F4E8CE;
  display: flex;
  flex-direction: column;
  overflow: hidden;
}
.tm09-overseas-head {
  padding: 11px 13px 9px;
  border-bottom: 1px solid rgba(196, 160, 88, 0.34);
  display: flex;
  flex-direction: column;
  gap: 7px;
}
.tm09-overseas-title-row {
  display: flex;
  align-items: center;
  justify-content: space-between;
  gap: 8px;
}
.tm09-overseas-title {
  font-size: 14.5px;
  font-weight: 700;
  color: #F5DCA2;
  letter-spacing: 0.08em;
}
.tm09-overseas-close {
  font-family: inherit;
  width: 24px;
  height: 24px;
  border-radius: 4px;
  border: 1px solid rgba(196, 160, 88, 0.5);
  background: rgba(54, 42, 30, 0.8);
  color: #F2E2BF;
  font-size: 14px;
  cursor: pointer;
}
.tm09-overseas-toolbar {
  display: flex;
  align-items: center;
  justify-content: space-between;
  gap: 6px;
  flex-wrap: wrap;
}
.tm09-overseas-filters {
  display: flex;
  gap: 4px;
}
.tm09-overseas-tab {
  font-family: inherit;
  font-size: 11px;
  font-weight: 700;
  padding: 3px 8px;
  border-radius: 4px;
  border: 1px solid rgba(196, 160, 88, 0.4);
  background: rgba(46, 38, 28, 0.7);
  color: #DCCAA6;
  cursor: pointer;
}
.tm09-overseas-tab.active {
  background: #9E221B;
  border-color: #F0CB7B;
  color: #FFF6E6;
}
.tm09-overseas-maplink {
  font-family: inherit;
  font-size: 11px;
  font-weight: 700;
  padding: 3px 9px;
  border-radius: 4px;
  border: 1px solid #96C4B0;
  background: linear-gradient(180deg, #2D5C54, #1C3C38);
  color: #ECF8F3;
  cursor: pointer;
}
.tm09-overseas-list {
  flex: 1;
  min-height: 0;
  overflow-y: auto;
  scrollbar-width: none;
  padding: 9px 11px;
  display: flex;
  flex-direction: column;
  gap: 8px;
}
.tm09-region-card {
  padding: 8px 10px;
  border-radius: 6px;
  background: rgba(246, 236, 212, 0.06);
  border: 1px solid rgba(196, 160, 88, 0.3);
  display: flex;
  flex-direction: column;
  gap: 6px;
}
.tm09-region-card.at-war {
  border-color: rgba(224, 78, 64, 0.72);
  background: rgba(140, 26, 18, 0.18);
}
.tm09-region-top {
  display: flex;
  align-items: center;
  justify-content: space-between;
  gap: 6px;
}
.tm09-region-name {
  font-size: 13px;
  font-weight: 700;
  color: #FFF4DC;
}
.tm09-region-status {
  font-size: 10.5px;
  font-weight: 700;
  padding: 2px 6px;
  border-radius: 3px;
  white-space: nowrap;
  background: rgba(96, 82, 62, 0.45);
  color: #E8D9B8;
  border: 1px solid rgba(196, 160, 88, 0.42);
}
.tm09-region-status.war {
  background: rgba(168, 30, 22, 0.72);
  color: #FFE4DF;
  border-color: #F49688;
}
.tm09-region-status.vassal {
  background: rgba(42, 108, 86, 0.56);
  color: #D4F7E6;
  border-color: #7ED2AC;
}
.tm09-region-meta {
  font-size: 11px;
  color: #CBB996;
  display: flex;
  flex-wrap: wrap;
  gap: 8px;
}
.tm09-region-actions {
  display: flex;
  gap: 5px;
}
.tm09-region-btn {
  font-family: inherit;
  flex: 1;
  font-size: 11px;
  font-weight: 700;
  padding: 4px 6px;
  border-radius: 4px;
  border: 1px solid rgba(196, 160, 88, 0.55);
  background: rgba(46, 38, 28, 0.9);
  color: #F2E4C4;
  cursor: pointer;
  white-space: nowrap;
}
.tm09-region-btn:hover:enabled {
  filter: brightness(1.14);
  border-color: #F4D284;
}
.tm09-region-btn.invade {
  background: linear-gradient(180deg, #A9281E, #77160F);
  border-color: #F2B58A;
  color: #FFF5E8;
}
.tm09-region-btn.vassal {
  background: linear-gradient(180deg, #8B6926, #5E4516);
  border-color: #F2D387;
  color: #FFF8E6;
}
.tm09-region-btn.explore {
  background: linear-gradient(180deg, #2D5A54, #1B3B37);
  border-color: #9CC7B4;
  color: #ECF8F3;
}
.tm09-region-btn:disabled {
  opacity: 0.42;
  cursor: default;
}

.tm09-intel-card,
.tm09-overseas-list,
.tm09-zone-bar,
.tm09-command-bar {
  -webkit-overflow-scrolling: touch;
  overscroll-behavior: contain;
}

@media (max-width: 900px), (hover: none) and (pointer: coarse) {
  .tm09-header-plaque,
  .tm09-zone-bar,
  .tm09-intel-card,
  .tm09-polity-tag,
  .tm09-zoom-ctrl,
  .tm09-zoom-hint,
  .tm09-command-bar,
  .tm09-overseas-drawer {
    backdrop-filter: none;
    -webkit-backdrop-filter: none;
  }
  .tm09-header-plaque,
  .tm09-zone-bar,
  .tm09-polity-tag,
  .tm09-zoom-ctrl {
    background: rgba(18, 14, 11, 0.94);
  }
  .tm09-intel-card,
  .tm09-command-bar,
  .tm09-overseas-drawer {
    background: rgba(17, 13, 10, 0.96);
  }
  .tm09-garrison-pin {
    filter: drop-shadow(0 2px 4px rgba(20, 10, 4, 0.5));
  }
}

@media (max-width: 860px) {
  .tm09-header-plaque {
    left: 86px;
    top: max(6px, env(safe-area-inset-top, 6px));
    padding: 4px 9px;
    max-width: calc(100% - 94px);
  }
  .tm09-header-title {
    font-size: 13.5px;
  }
  .tm09-header-sub,
  .tm09-polity-strip,
  .tm09-zoom-hint {
    display: none;
  }
  .tm09-zone-bar {
    left: 8px;
    right: 8px;
    top: 44px;
    flex-wrap: nowrap;
    overflow-x: auto;
    padding: 3px 6px;
    gap: 5px;
  }
  .tm09-zone-pill {
    flex-shrink: 0;
    white-space: nowrap;
    padding: 3px 8px;
    font-size: 11.5px;
  }
  .tm09-intel-toggle {
    position: sticky;
    right: 0;
    margin-left: auto;
    background: #271911;
    border-color: rgba(242, 204, 128, 0.85);
    color: #FFF2D2;
    box-shadow: -8px 0 12px rgba(17, 13, 10, 0.94);
    z-index: 2;
  }
  .tm09-intel-card {
    left: 8px;
    top: 82px;
    width: min(268px, calc(100% - 16px));
    max-height: calc(100% - 178px);
    padding: 8px 9px;
    gap: 6px;
  }
  .tm09-zoom-bar {
    right: 8px;
    bottom: calc(92px + env(safe-area-inset-bottom, 0px));
  }
  .tm09-command-bar {
    left: 6px;
    right: 6px;
    bottom: max(6px, env(safe-area-inset-bottom, 6px));
    padding: 4px 6px;
    gap: 6px;
    justify-content: flex-start;
    flex-wrap: nowrap;
    overflow-x: auto;
  }
  .tm09-cmd-group {
    flex: 0 0 auto;
    min-width: max-content;
  }
  .tm09-cmd-group-label {
    white-space: nowrap;
    font-size: 10px;
    padding-right: 4px;
  }
  .tm09-cmd-btn {
    padding: 5px 8px;
    flex: 0 0 auto;
  }
  .tm09-cmd-title {
    font-size: 12.5px;
  }
  .tm09-cmd-sub {
    font-size: 11px;
  }
  .tm09-overseas-drawer {
    left: 8px;
    right: 8px;
    width: auto;
    top: 44px;
    bottom: calc(80px + env(safe-area-inset-bottom, 0px));
  }
}

@media (max-height: 540px) {
  .tm09-header-plaque {
    left: 88px;
    top: 5px;
    padding: 3px 9px;
    max-width: calc(100% - 98px);
  }
  .tm09-header-title {
    font-size: 13px;
  }
  .tm09-header-sub,
  .tm09-polity-strip,
  .tm09-zoom-hint {
    display: none;
  }
  .tm09-zone-bar {
    left: 8px;
    right: 8px;
    top: 38px;
    flex-wrap: nowrap;
    overflow-x: auto;
    padding: 2px 6px;
    gap: 4px;
  }
  .tm09-zone-pill {
    flex-shrink: 0;
    white-space: nowrap;
    padding: 2px 8px;
    font-size: 11px;
  }
  .tm09-intel-card {
    left: 8px;
    top: 70px;
    bottom: 64px;
    width: min(244px, 34vw);
    max-height: none;
    padding: 6px 8px;
    gap: 5px;
  }
  .tm09-brief > strong {
    font-size: 15px;
  }
  .tm09-brief p {
    font-size: 12px;
    line-height: 1.4;
  }
  .tm09-front-stats,
  .tm09-battle-note {
    font-size: 11.5px;
  }
  .tm09-zoom-bar {
    right: 8px;
    bottom: 64px;
  }
  .tm09-command-bar {
    left: 8px;
    right: 8px;
    bottom: 5px;
    padding: 4px 6px;
    gap: 6px;
    flex-wrap: nowrap;
    justify-content: flex-start;
    overflow-x: auto;
  }
  .tm09-cmd-group {
    flex: 0 0 auto;
    gap: 2px;
  }
  .tm09-cmd-group-label {
    font-size: 10px;
  }
  .tm09-cmd-btn {
    padding: 3px 8px;
    flex: 0 0 auto;
    gap: 1px;
  }
  .tm09-cmd-title {
    font-size: 12px;
  }
  .tm09-cmd-sub {
    font-size: 10.5px;
  }
  .tm09-overseas-drawer {
    top: 38px;
    right: 8px;
    bottom: 64px;
    width: min(360px, 50vw);
    left: auto;
  }
}

`;
