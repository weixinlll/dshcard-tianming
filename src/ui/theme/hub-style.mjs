export const HUB_SCREEN_STYLE = `
/* Emperor's dashboard */
.tm11-left-tabs-box {
  flex: 1;
  min-height: 0;
  display: flex;
  flex-direction: column;
  overflow: hidden;
  background: rgba(12, 9, 7, 0.56);
  border: 1px solid rgba(206, 170, 98, 0.34);
  border-radius: 5px;
}
.tm11-left-tabs {
  flex: none;
  display: grid;
  grid-template-columns: repeat(2, minmax(0, 1fr));
  background: rgba(28, 21, 15, 0.9);
  border-bottom: 1px solid rgba(206, 170, 98, 0.32);
}
.tm11-left-tab {
  font-family: inherit;
  font-size: 14px;
  font-weight: 700;
  padding: 7px 4px;
  border: 0;
  border-bottom: 2px solid transparent;
  background: transparent;
  color: #C9B898;
  cursor: pointer;
  white-space: nowrap;
  transition: all 0.14s ease;
}
.tm11-left-tab:hover {
  color: #FAF2E4;
}
.tm11-left-tab.active {
  color: #FCE09B;
  background: rgba(164, 42, 32, 0.28);
  border-bottom-color: #E8BC64;
}
.tm11-left-pane {
  flex: 1;
  min-height: 0;
  overflow-y: auto;
  padding: 9px;
  display: flex;
  flex-direction: column;
  justify-content: flex-start;
  gap: 8px;
}
.tm11-whisper-box {
  padding: 8px 10px;
  background: rgba(38, 28, 20, 0.85);
  border: 1px solid rgba(208, 170, 98, 0.32);
  border-left: 3px solid #D44234;
  border-radius: 4px;
  font-size: 12.5px;
  line-height: 1.55;
  color: #F7ECDA;
}
.tm11-whisper-head {
  font-size: 12px;
  font-weight: 700;
  color: #F2CC7E;
  margin-bottom: 2px;
}
.tm11-todo-list {
  display: flex;
  flex-direction: column;
  gap: 6px;
}
.tm11-todo-card {
  font-family: inherit;
  width: 100%;
  display: flex;
  align-items: center;
  justify-content: space-between;
  gap: 8px;
  text-align: left;
  padding: 7px 10px;
  border-radius: 5px;
  background: rgba(34, 26, 19, 0.88);
  border: 1px solid rgba(206, 170, 98, 0.36);
  color: #FAF2E4;
  font-size: 12.5px;
  font-weight: 600;
  cursor: pointer;
  transition: all 0.14s ease;
}
.tm11-todo-card:hover {
  background: rgba(62, 42, 26, 0.94);
  border-color: #F2CE80;
  transform: translateX(2px);
}
.tm11-todo-card.urgent {
  background: rgba(132, 30, 24, 0.56);
  border-color: rgba(242, 146, 128, 0.68);
  color: #FFF2EC;
}
.tm11-todo-card.joy {
  background: rgba(126, 76, 22, 0.56);
  border-color: rgba(244, 204, 114, 0.72);
  color: #FFF4D6;
}
.tm11-todo-arrow {
  flex: none;
  color: #E8C478;
  font-weight: 700;
}
.tm11-summary-grid {
  display: grid;
  grid-template-columns: repeat(2, minmax(0, 1fr));
  gap: 6px;
}
.tm11-summary-tile {
  font-family: inherit;
  display: flex;
  flex-direction: column;
  gap: 1px;
  text-align: left;
  padding: 6px 9px;
  border-radius: 4px;
  background: rgba(28, 22, 16, 0.85);
  border: 1px solid rgba(206, 170, 98, 0.28);
  color: #FAF2E4;
  cursor: pointer;
  transition: all 0.14s ease;
}
.tm11-summary-tile:hover {
  border-color: #EBC878;
  background: rgba(48, 36, 24, 0.92);
}
.tm11-summary-k {
  font-size: 11.5px;
  color: #C9B898;
}
.tm11-summary-v {
  font-size: 13px;
  font-weight: 700;
  color: #FFF6E4;
}
.tm11-summary-v.alert {
  color: #FF9C8C;
}
.tm11-log-box {
  padding: 6px 8px;
  background: rgba(22, 17, 13, 0.7);
  border: 1px dashed rgba(206, 170, 98, 0.26);
  border-radius: 4px;
  display: flex;
  flex-direction: column;
  gap: 3px;
  font-size: 12px;
  color: #D2C1A2;
}
.tm11-benefit-note {display:block;color:#efdfbc;font-size:13.5px;line-height:1.6;}
.tm11-talents-list {
  display: flex;
  flex-direction: column;
  gap: 7px;
}
.tm11-talent-card {
  padding: 7px 9px;
  background: rgba(28, 22, 16, 0.86);
  border: 1px solid rgba(206, 170, 98, 0.34);
  border-radius: 5px;
  display: flex;
  align-items: center;
  gap: 9px;
}
.tm11-talent-seal {
  width: 28px;
  height: 28px;
  flex: none;
  border-radius: 4px;
  border: 1px solid rgba(226, 188, 112, 0.62);
  background: rgba(152, 34, 26, 0.72);
  color: #FFF4E0;
  display: grid;
  place-items: center;
  font-family: var(--tm-display, "KaiTi", "STKaiti", serif);
  font-size: 15px;
  font-weight: 700;
}
.tm11-talent-info {
  flex: 1;
  min-width: 0;
  display: flex;
  flex-direction: column;
  gap: 4px;
}
.tm11-talent-head {
  display: flex;
  justify-content: space-between;
  align-items: baseline;
  font-size: 13px;
  color: #F4E8D2;
  font-weight: 600;
}
.tm11-talent-bar {
  height: 5px;
  border-radius: 999px;
  background: rgba(255, 245, 225, 0.14);
  overflow: hidden;
}
.tm11-talent-bar-fill {
  height: 100%;
  border-radius: 999px;
}
.tm11-trait-row {
  display: flex;
  flex-wrap: wrap;
  gap: 5px;
}
.tm11-trait-chip {
  font-size: 12px;
  font-weight: 600;
  padding: 2px 8px;
  border-radius: 4px;
  color: #F5DA9A;
  background: rgba(196, 152, 68, 0.18);
  border: 1px solid rgba(212, 174, 100, 0.45);
}
.tm11-thread-item {
  padding: 7px 9px;
  background: rgba(48, 22, 18, 0.72);
  border: 1px solid rgba(226, 128, 108, 0.45);
  border-left: 3px solid #D9483B;
  border-radius: 4px;
  color: #F7EAE2;
  font-size: 12.5px;
}
.tm11-thread-title {
  display: flex;
  justify-content: space-between;
  align-items: center;
  gap: 6px;
  font-weight: 700;
  color: #FFD2B8;
}
.tm11-memory-item {
  padding: 7px 9px;
  background: rgba(24, 38, 35, 0.72);
  border: 1px solid rgba(132, 192, 174, 0.4);
  border-left: 3px solid #6BBFA4;
  border-radius: 4px;
  display: flex;
  flex-direction: column;
  gap: 3px;
  color: #EBF7F2;
  font-size: 12.5px;
}
.tm11-mini-chat-btn {
  font-family: inherit;
  font-size: 11.5px;
  font-weight: 600;
  padding: 2px 7px;
  border-radius: 4px;
  color: #FFF5E2;
  background: rgba(158, 36, 26, 0.8);
  border: 1px solid rgba(232, 194, 118, 0.65);
  cursor: pointer;
}
.tm11-mini-chat-btn:hover {
  filter: brightness(1.12);
}

/* ==================== RIGHT COLUMN: 3-TAB EMPEROR GROWTH PLAN PALACE HUB ==================== */
.tm11-right-area {
  display: flex;
  flex-direction: column;
  gap: 10px;
  min-height: 0;
  overflow: hidden;
}

/* Mode Switcher Bar */
.tm11-mode-bar {
  flex: none;
  display: flex;
  align-items: center;
  justify-content: space-between;
  flex-wrap: wrap;
  gap: 8px;
  padding: 7px 10px;
  background: linear-gradient(90deg, rgba(18, 13, 10, 0.9) 0%, rgba(22, 16, 12, 0.84) 100%);
  backdrop-filter: blur(8px);
  -webkit-backdrop-filter: blur(8px);
  border: 1px solid rgba(212, 174, 100, 0.46);
  border-radius: 6px;
}
.tm11-hub-tabs {
  display: flex;
  align-items: center;
  gap: 6px;
  flex-wrap: wrap;
}
.tm11-hub-tab {
  font-family: inherit;
  font-size: 14px;
  font-weight: 700;
  letter-spacing: 0.04em;
  padding: 6px 14px;
  border-radius: 5px;
  border: 1px solid rgba(206, 170, 98, 0.36);
  background: rgba(34, 25, 18, 0.8);
  color: #DFD0B4;
  cursor: pointer;
  white-space: nowrap;
  transition: all 0.15s ease;
}
.tm11-hub-tab:hover {
  color: #FFF8EA;
  border-color: rgba(236, 198, 118, 0.72);
  background: rgba(58, 40, 26, 0.9);
}
.tm11-hub-tab.active {
  color: #FFF9EE;
  background: linear-gradient(180deg, #B52C22 0%, #7F1811 100%);
  border-color: #F0CA7A;
  box-shadow: 0 3px 12px rgba(154, 34, 24, 0.46);
}
.tm11-quick-actions {
  display: flex;
  align-items: center;
  gap: 6px;
  flex-wrap: wrap;
}
.tm11-gilded-pill-btn {
  font-family: inherit;
  font-size: 12.5px;
  font-weight: 600;
  padding: 5px 11px;
  border-radius: 999px;
  color: #FAF0DC;
  background: linear-gradient(180deg, rgba(46, 35, 24, 0.92) 0%, rgba(24, 18, 13, 0.95) 100%);
  border: 1px solid rgba(218, 180, 104, 0.62);
  cursor: pointer;
  white-space: nowrap;
  transition: all 0.15s ease;
}
.tm11-gilded-pill-btn:hover:enabled {
  border-color: #F7D88B;
  background: rgba(74, 52, 32, 0.96);
  color: #FFFDF8;
  transform: translateY(-1px);
}
.tm11-gilded-pill-btn.map-pill {
  background: linear-gradient(180deg, rgba(36, 76, 68, 0.92) 0%, rgba(20, 48, 42, 0.96) 100%);
  border-color: rgba(146, 208, 188, 0.68);
  color: #EBF9F4;
}
.tm11-gilded-pill-btn:disabled {
  opacity: 0.45;
  cursor: default;
}
.tm11-resume-lantern {
  font-family: inherit;
  font-size: 12.5px;
  font-weight: 700;
  padding: 5px 12px;
  color: #FFF6DF;
  background: linear-gradient(90deg, rgba(144, 82, 22, 0.92) 0%, rgba(182, 106, 28, 0.92) 50%, rgba(136, 74, 20, 0.92) 100%);
  border: 1px solid #F4D284;
  border-radius: 999px;
  cursor: pointer;
  white-space: nowrap;
  animation: tm11-lantern-breathe 2.6s ease-in-out infinite;
}

/* Scrollable Grid Container */
.tm11-hub-scroll {
  flex: 1;
  min-height: 0;
  overflow-y: auto;
  padding: 2px 2px 4px;
  display: flex;
  flex-direction: column;
  gap: 10px;
}

/* TAB 1: 3x3 ILLUSTRATED PALACE HALL GRID (紫禁理政) */
.tm11-hall-grid {
  display: grid;
  grid-template-columns: repeat(3, minmax(0, 1fr));
  grid-auto-rows: minmax(136px, 1fr);
  gap: 10px;
  flex: 1;
}
.tm11-hall-card {
  position: relative;
  overflow: hidden;
  min-height: 136px;
  padding: 10px 12px 11px;
  display: flex;
  flex-direction: column;
  justify-content: space-between;
  gap: 6px;
  text-align: left;
  font-family: inherit;
  background: #17120D;
  border: 1.5px solid rgba(212, 174, 100, 0.58);
  border-radius: 6px;
  box-shadow: 0 10px 24px rgba(0, 0, 0, 0.52);
  cursor: pointer;
  transition: transform 0.18s ease, border-color 0.18s ease, box-shadow 0.18s ease;
}
.tm11-hall-card:hover:enabled {
  transform: translateY(-2px);
  border-color: #FCE09B;
  box-shadow: 0 14px 30px rgba(0, 0, 0, 0.66), 0 0 18px rgba(232, 184, 92, 0.3);
}
.tm11-hall-card.has-alert {
  border-color: rgba(238, 128, 108, 0.84);
}
.tm11-card-art-bg {
  position: absolute;
  inset: 0;
  width: 100%;
  height: 100%;
  object-fit: cover;
  object-position: center 35%;
  z-index: 0;
  pointer-events: none;
  filter: brightness(0.84) saturate(1.06);
  transition: transform 0.4s ease, filter 0.25s ease;
}
.tm11-hall-card:hover .tm11-card-art-bg,
.tm11-venue-card:hover .tm11-card-art-bg,
.tm11-roam-hero-card:hover .tm11-card-art-bg {
  transform: scale(1.05);
  filter: brightness(0.96) saturate(1.12);
}
.tm11-card-veil {
  position: absolute;
  inset: 0;
  z-index: 1;
  pointer-events: none;
  background: linear-gradient(
    180deg,
    rgba(12, 9, 7, 0.36) 0%,
    rgba(12, 9, 7, 0.16) 36%,
    rgba(11, 8, 6, 0.84) 74%,
    rgba(9, 7, 5, 0.96) 100%
  );
}
.tm11-card-layer {
  position: relative;
  z-index: 3;
}
.tm11-card-top {
  display: flex;
  align-items: flex-start;
  justify-content: space-between;
  gap: 8px;
}
.tm11-card-seal {
  width: 30px;
  height: 30px;
  flex: none;
  border-radius: 4px;
  background: linear-gradient(160deg, #B22A20 0%, #74150F 100%);
  border: 1px solid #E8C478;
  color: #FFF6E6;
  font-family: var(--tm-display, "KaiTi", "STKaiti", serif);
  font-size: 16px;
  font-weight: 700;
  display: grid;
  place-items: center;
  box-shadow: 0 2px 8px rgba(0, 0, 0, 0.5);
}
.tm11-card-seal.jade {
  background: linear-gradient(160deg, #2D6A5E 0%, #1B423B 100%);
  border-color: #9ED6C4;
}
.tm11-card-badge {
  display: inline-flex;
  align-items: center;
  padding: 2px 8px;
  border-radius: 999px;
  font-size: 11.5px;
  font-weight: 700;
  color: #FCE6AD;
  background: rgba(20, 15, 11, 0.84);
  border: 1px solid rgba(226, 186, 108, 0.64);
  white-space: nowrap;
}
.tm11-card-badge.alert {
  background: rgba(176, 34, 24, 0.92);
  border-color: #FFD0B8;
  color: #FFF7F2;
}
.tm11-card-badge.jade {
  background: rgba(34, 82, 72, 0.9);
  border-color: #9EDBC6;
  color: #E8FBF4;
}
.tm11-card-title {
  font-size: 15.5px;
  font-weight: 700;
  color: #FFF9EE;
  line-height: 1.3;
  text-shadow: 0 2px 6px rgba(0, 0, 0, 0.92);
}
.tm11-card-desc {
  font-size: 12.5px;
  font-weight: 500;
  color: #E5D7BD;
  line-height: 1.42;
  margin-top: 2px;
  text-shadow: 0 1px 4px rgba(0, 0, 0, 0.9);
}

/* TAB 2 & TAB 3: FREEDOM STRIP + HERO BANNER + 3-COLUMN VENUE GRID */
.tm11-freedom-strip {
  flex: none;
  display: flex;
  align-items: center;
  justify-content: space-between;
  flex-wrap: wrap;
  gap: 8px;
  padding: 8px 12px;
  border-radius: 6px;
  background: linear-gradient(90deg, rgba(112, 30, 44, 0.72) 0%, rgba(34, 22, 18, 0.86) 100%);
  border: 1px solid rgba(236, 178, 158, 0.56);
}
.tm11-freedom-text {
  font-size: 13px;
  font-weight: 600;
  color: #FFF0E6;
}
.tm11-indulge-seal {
  font-family: inherit;
  font-size: 13px;
  font-weight: 700;
  padding: 6px 14px;
  color: #FFF5F8;
  background: linear-gradient(180deg, #B8304A 0%, #801A2E 100%);
  border: 1px solid #F5C0B0;
  border-radius: 5px;
  cursor: pointer;
  white-space: nowrap;
  box-shadow: 0 4px 14px rgba(128, 22, 44, 0.48);
  transition: transform 0.14s ease, filter 0.14s ease;
}
.tm11-indulge-seal:hover:enabled {
  transform: translateY(-1px);
  filter: brightness(1.1);
}
.tm11-indulge-seal:disabled {
  opacity: 0.45;
  cursor: default;
}

.tm11-roam-hero-row {
  flex: none;
  display: grid;
  grid-template-columns: 1.35fr 1fr;
  gap: 10px;
}
.tm11-roam-hero-card {
  position: relative;
  overflow: hidden;
  min-height: 102px;
  padding: 11px 14px;
  display: flex;
  flex-direction: column;
  justify-content: space-between;
  gap: 6px;
  text-align: left;
  font-family: inherit;
  background: #16120E;
  border: 1.5px solid rgba(154, 212, 192, 0.66);
  border-radius: 6px;
  cursor: pointer;
  box-shadow: 0 10px 24px rgba(0, 0, 0, 0.5);
  transition: transform 0.16s ease, border-color 0.16s ease;
}
.tm11-roam-hero-card.encounter {
  border-color: rgba(238, 194, 110, 0.72);
}
.tm11-roam-hero-card:hover {
  transform: translateY(-2px);
  border-color: #FCE29E;
}

.tm11-venue-grid {
  display: grid;
  grid-template-columns: repeat(3, minmax(0, 1fr));
  gap: 10px;
}
.tm11-venue-card {
  position: relative;
  overflow: hidden;
  min-height: 142px;
  padding: 10px 12px 10px;
  display: flex;
  flex-direction: column;
  justify-content: space-between;
  gap: 7px;
  text-align: left;
  background: #17120D;
  border: 1.5px solid rgba(212, 174, 100, 0.56);
  border-radius: 6px;
  box-shadow: 0 10px 22px rgba(0, 0, 0, 0.5);
  cursor: pointer;
  transition: transform 0.18s ease, border-color 0.18s ease, box-shadow 0.18s ease;
}
.tm11-venue-card:hover {
  transform: translateY(-2px);
  border-color: #FCE09B;
  box-shadow: 0 14px 28px rgba(0, 0, 0, 0.64), 0 0 18px rgba(232, 184, 92, 0.28);
}
.tm11-venue-effect {
  font-size: 12.5px;
  font-weight: 500;
  color: #EADCC4;
  line-height: 1.42;
  margin-top: 2px;
  text-shadow: 0 1px 4px rgba(0, 0, 0, 0.92);
}
.tm11-green-slip-bar {
  display: flex;
  align-items: center;
  justify-content: space-between;
  gap: 6px;
  padding: 4px 8px;
  background: rgba(24, 56, 48, 0.86);
  border: 1px solid rgba(142, 202, 182, 0.58);
  border-left: 3px solid #7BD0B2;
  border-radius: 4px;
  font-size: 12px;
  font-weight: 600;
  color: #EEF9F5;
}
.tm11-green-slip-change {
  font-family: inherit;
  font-size: 11.5px;
  font-weight: 700;
  padding: 2px 8px;
  color: #FFF6E6;
  background: rgba(16, 13, 10, 0.8);
  border: 1px solid rgba(226, 188, 112, 0.72);
  border-radius: 3px;
  cursor: pointer;
}
.tm11-green-slip-change:hover {
  background: #A9281F;
  border-color: #F6D48A;
}

/* ==================== ZONE 3: PINNED BOTTOM ACTION FOOTER ==================== */
.tm11-footer {
  position: relative;
  z-index: 26;
  flex: none;
  min-height: 50px;
  padding: 7px 14px;
  display: flex;
  align-items: center;
  justify-content: space-between;
  gap: 12px;
  background: linear-gradient(180deg, rgba(16, 12, 9, 0.92) 0%, rgba(10, 8, 6, 0.97) 100%);
  backdrop-filter: blur(10px);
  -webkit-backdrop-filter: blur(10px);
  border-top: 1px solid rgba(212, 174, 100, 0.44);
  box-shadow: 0 -4px 18px rgba(0, 0, 0, 0.45);
}
.tm11-footer-tip {
  font-size: 13px;
  font-weight: 500;
  color: #DED0B6;
  white-space: nowrap;
  overflow: hidden;
  text-overflow: ellipsis;
}
.tm11-footer-tip.notice {
  color: #F7D88A;
  font-weight: 600;
}
.tm11-footer-actions {
  display: flex;
  align-items: center;
  gap: 8px;
  flex-shrink: 0;
}
.tm11-footer-btn {
  font-family: inherit;
  font-size: 13.5px;
  font-weight: 700;
  letter-spacing: 0.04em;
  padding: 7px 16px;
  border-radius: 5px;
  cursor: pointer;
  white-space: nowrap;
  transition: transform 0.14s ease, filter 0.14s ease;
}
.tm11-footer-btn:hover:enabled {
  transform: translateY(-1px);
  filter: brightness(1.08);
}
.tm11-footer-btn:disabled {
  opacity: 0.45;
  cursor: default;
}
.tm11-footer-btn.sleep {
  color: #EDF4FF;
  background: linear-gradient(180deg, #2B3F66 0%, #1A2844 100%);
  border: 1px solid rgba(168, 194, 240, 0.72);
}
.tm11-footer-btn.next-month {
  color: #FFF7EA;
  background: linear-gradient(180deg, #B82C22 0%, #7E1710 100%);
  border: 1px solid #ECC97B;
  box-shadow: 0 3px 12px rgba(154, 34, 24, 0.45);
}

/* ==================== MODALS (PARTNER PICKER / SUMMON / EDICT / DREAM) ==================== */
.tm11-popover-backdrop {
  position: fixed;
  inset: 0;
  z-index: 80;
  background: rgba(8, 6, 5, 0.62);
  backdrop-filter: blur(5px);
  display: grid;
  place-items: center;
  padding: 18px;
}
.tm11-popover-card {
  position: relative;
  width: min(580px, 92vw);
  max-height: 82vh;
  display: flex;
  flex-direction: column;
  gap: 11px;
  padding: 16px 18px;
  background: linear-gradient(168deg, rgba(22, 17, 13, 0.97) 0%, rgba(13, 10, 8, 0.98) 100%);
  border: 1.5px solid #D4AE62;
  box-shadow: 0 22px 54px rgba(0, 0, 0, 0.82);
  border-radius: 7px;
  color: #FAF2E4;
}
.tm11-modal-title {
  font-family: var(--tm-display, "KaiTi", "STKaiti", serif);
  font-size: 20px;
  font-weight: 700;
  color: #FCE9C0;
  line-height: 1.25;
}
.tm11-modal-sub {
  font-size: 12.5px;
  color: #D2C09E;
  margin-top: 2px;
}
.tm11-popover-grid {
  overflow-y: auto;
  display: grid;
  grid-template-columns: repeat(2, minmax(0, 1fr));
  gap: 8px;
}
.tm11-slip-choice {
  display: flex;
  align-items: center;
  gap: 9px;
  text-align: left;
  padding: 8px 10px;
  font-family: inherit;
  color: #FAF2E4;
  background: rgba(34, 48, 44, 0.48);
  border: 1px solid rgba(138, 192, 172, 0.42);
  border-left: 4px solid #62AA91;
  border-radius: 5px;
  cursor: pointer;
  transition: all 0.14s ease;
}
.tm11-slip-choice:hover,
.tm11-slip-choice.selected {
  background: rgba(142, 34, 26, 0.56);
  border-color: #EBC878;
  border-left-color: #F4CE7C;
}
.tm11-slip-avatar {
  width: 40px;
  height: 46px;
  flex: none;
  border-radius: 4px;
  overflow: hidden;
  border: 1px solid rgba(216, 178, 104, 0.62);
  background: #231C15;
}
.tm11-slip-avatar img {
  width: 100%;
  height: 100%;
  object-fit: cover;
  object-position: top center;
}
.tm11-modal-input {
  width: 100%;
  padding: 9px 12px;
  font-family: inherit;
  font-size: 13.5px;
  color: #FFF8EC;
  background: rgba(255, 244, 222, 0.1);
  border: 1px solid rgba(216, 178, 104, 0.62);
  border-radius: 5px;
  outline: none;
}
.tm11-modal-input:focus {
  border-color: #F6D88C;
  background: rgba(255, 244, 222, 0.14);
}
.tm11-modal-input::placeholder {
  color: #C7B698;
}
.tm11-edict-textarea {
  width: 100%;
  min-height: 86px;
  padding: 10px 12px;
  font-family: inherit;
  font-size: 14px;
  line-height: 1.6;
  color: #FFF8EC;
  background: rgba(255, 244, 222, 0.1);
  border: 1px solid rgba(216, 178, 104, 0.64);
  border-radius: 5px;
  outline: none;
  resize: vertical;
}
.tm11-edict-textarea:focus {
  border-color: #F6D88C;
}
.tm11-edict-textarea::placeholder {
  color: #C7B698;
}
.tm11-hint-chip {
  font-family: inherit;
  font-size: 12px;
  font-weight: 500;
  padding: 4px 10px;
  border-radius: 999px;
  color: #F2DFBA;
  background: rgba(44, 34, 24, 0.85);
  border: 1px solid rgba(206, 170, 98, 0.42);
  cursor: pointer;
}
.tm11-hint-chip:hover {
  border-color: #F2CE80;
  color: #FFF9EE;
}
.tm11-dream-scroll {
  position: relative;
  width: min(600px, 92vw);
  max-height: 82vh;
  overflow-y: auto;
  padding: 22px 24px;
  background: linear-gradient(168deg, rgba(16, 22, 36, 0.97) 0%, rgba(14, 14, 24, 0.98) 62%, rgba(20, 15, 14, 0.97) 100%);
  border: 1.5px solid #D8B468;
  box-shadow: 0 26px 64px rgba(0, 0, 0, 0.85);
  border-radius: 7px;
  color: #F5ECD8;
}
.tm12-tone-slip {
  font-family: inherit;
  font-size: 12.5px;
  font-weight: 600;
  padding: 5px 11px;
  border-radius: 4px;
  border: 1px solid rgba(206, 170, 98, 0.42);
  background: rgba(28, 22, 17, 0.86);
  color: #D8C8AA;
  cursor: pointer;
  white-space: nowrap;
}
.tm12-tone-slip.active {
  background: linear-gradient(180deg, #A8281E 0%, #741610 100%);
  border-color: #ECC878;
  color: #FFF6E6;
}
.tm12-speak-seal {
  flex-shrink: 0;
  font-family: inherit;
  font-size: 13.5px;
  font-weight: 700;
  letter-spacing: 0.08em;
  padding: 7px 16px;
  color: #FFF7EA;
  background: linear-gradient(180deg, #B52C22 0%, #811711 100%);
  border: 1.5px solid #E4BE74;
  border-radius: 5px;
  cursor: pointer;
  white-space: nowrap;
}
.tm12-speak-seal:hover:enabled {
  filter: brightness(1.1);
}
.tm12-speak-seal:disabled {
  opacity: 0.45;
  cursor: default;
}
.tm12-ai-crest {
  display: inline-flex;
  align-items: center;
  gap: 4px;
  padding: 3px 10px;
  border-radius: 999px;
  font-size: 12px;
  font-weight: 700;
  color: #FCE6AD;
  background: linear-gradient(90deg, rgba(146, 94, 24, 0.56), rgba(70, 44, 18, 0.72));
  border: 1px solid rgba(238, 198, 114, 0.72);
  white-space: nowrap;
}

@media (max-width: 820px) {
  .tm11-right-area {
    flex: none;
    overflow: visible;
    gap: 8px;
  }
  .tm11-mode-bar {
    padding: 6px 8px;
    gap: 6px;
  }
  .tm11-hub-tabs {
    flex-wrap: nowrap;
    overflow-x: auto;
    width: 100%;
  }
  .tm11-hub-tab {
    padding: 5px 10px;
    font-size: 13px;
    flex-shrink: 0;
  }
  .tm11-hub-scroll {
    flex: none;
    overflow: visible;
  }
  .tm11-hall-grid,
  .tm11-venue-grid {
    grid-template-columns: repeat(2, minmax(0, 1fr));
    grid-auto-rows: minmax(106px, auto);
    gap: 8px;
  }
  .tm11-hall-card,
  .tm11-venue-card {
    min-height: 106px;
    padding: 8px 9px;
  }
  .tm11-card-title {
    font-size: 14px;
  }
  .tm11-card-desc,
  .tm11-venue-effect {
    font-size: 11.5px;
    line-height: 1.36;
  }
  .tm11-footer {
    min-height: 44px;
    padding: 6px 10px calc(6px + env(safe-area-inset-bottom, 0px));
    gap: 8px;
  }
  .tm11-footer-btn {
    padding: 6px 12px;
    font-size: 12.5px;
  }
  .tm11-popover-backdrop {
    padding: 8px;
  }
  .tm11-popover-card,
  .tm11-dream-scroll {
    width: min(580px, 96vw);
    max-height: 90dvh;
    padding: 12px 13px;
    gap: 8px;
  }
}

@media (max-width: 600px) {
  .tm11-footer-tip {
    display: none;
  }
  .tm11-footer-actions {
    width: 100%;
    justify-content: space-between;
  }
  .tm11-footer-btn {
    flex: 1;
    text-align: center;
  }
  .tm11-popover-grid {
    grid-template-columns: 1fr;
  }
}

@media (max-height: 540px) {
  .tm11-right-area {
    flex: initial;
    overflow: hidden;
    gap: 5px;
  }
  .tm11-mode-bar {
    padding: 4px 7px;
    gap: 5px;
    flex-wrap: nowrap;
    overflow-x: auto;
  }
  .tm11-hub-tabs {
    flex-wrap: nowrap;
    gap: 4px;
    width: auto;
  }
  .tm11-hub-tab {
    padding: 3px 9px;
    font-size: 12px;
  }
  .tm11-quick-actions {
    flex-wrap: nowrap;
    gap: 4px;
    flex-shrink: 0;
  }
  .tm11-gilded-pill-btn,
  .tm11-resume-lantern {
    padding: 3px 8px;
    font-size: 11.5px;
  }
  .tm11-hub-scroll {
    flex: 1;
    overflow-y: auto;
    -webkit-overflow-scrolling: touch;
    gap: 6px;
  }
  .tm11-hall-grid,
  .tm11-venue-grid {
    grid-template-columns: repeat(3, minmax(0, 1fr));
    grid-auto-rows: minmax(86px, auto);
    gap: 6px;
  }
  .tm11-hall-card,
  .tm11-venue-card {
    min-height: 86px;
    padding: 6px 8px;
    gap: 3px;
  }
  .tm11-card-seal {
    width: 22px;
    height: 22px;
    font-size: 12px;
  }
  .tm11-card-badge {
    font-size: 10.5px;
    padding: 1px 6px;
  }
  .tm11-card-title {
    font-size: 13px;
  }
  .tm11-card-desc,
  .tm11-venue-effect {
    font-size: 11px;
    line-height: 1.3;
  }
  .tm11-roam-hero-row {
    grid-template-columns: 1.25fr 1fr;
    gap: 6px;
  }
  .tm11-roam-hero-card {
    min-height: 74px;
    padding: 7px 9px;
    gap: 3px;
  }
  .tm11-freedom-strip {
    padding: 5px 8px;
    gap: 6px;
  }
  .tm11-freedom-text {
    font-size: 11.5px;
  }
  .tm11-indulge-seal {
    padding: 4px 10px;
    font-size: 11.5px;
  }
  .tm11-footer {
    min-height: 34px;
    padding: 3px 8px;
    gap: 8px;
  }
  .tm11-footer-tip {
    display: block;
    font-size: 11.5px;
  }
  .tm11-footer-actions {
    width: auto;
    justify-content: flex-end;
  }
  .tm11-footer-btn {
    flex: initial;
    padding: 4px 11px;
    font-size: 12px;
  }
  .tm11-popover-backdrop {
    padding: 6px;
  }
  .tm11-popover-card,
  .tm11-dream-scroll {
    max-height: 92dvh;
    padding: 10px 14px;
    gap: 7px;
  }
  .tm11-popover-grid {
    grid-template-columns: repeat(2, minmax(0, 1fr));
  }
  .tm11-modal-title {
    font-size: 16px;
  }
  .tm11-edict-textarea {
    min-height: 54px;
    padding: 7px 9px;
    font-size: 13px;
  }
}

`;
