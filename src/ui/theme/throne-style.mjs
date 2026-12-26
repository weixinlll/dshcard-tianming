export const THRONE_SCREEN_STYLE = `
/* ========== 04 奉天殿早朝 · 临轩听政庄严殿堂样式 ========== */
@keyframes tm04-incense-pulse {
  0%, 100% { opacity: 0.65; }
  50% { opacity: 1; }
}
.tm04-gold-veil {
  position: absolute;
  inset: 0;
  z-index: 1;
  pointer-events: none;
  background:
    radial-gradient(ellipse at 50% 24%, rgba(255, 224, 152, 0.20) 0%, rgba(196, 146, 62, 0.08) 38%, rgba(14, 10, 7, 0.56) 84%, rgba(8, 6, 4, 0.80) 100%),
    linear-gradient(180deg, rgba(13, 9, 6, 0.60) 0%, rgba(13, 9, 6, 0.04) 22%, rgba(13, 9, 6, 0.06) 50%, rgba(10, 7, 5, 0.82) 100%);
}
.tm04-ritual-header {
  position: relative;
  z-index: 26;
  min-height: 58px;
  flex: none;
  display: flex;
  align-items: center;
  justify-content: space-between;
  gap: 12px;
  padding: 7px 18px;
  background: linear-gradient(180deg, rgba(15, 11, 8, 0.94) 0%, rgba(20, 15, 10, 0.86) 100%);
  backdrop-filter: blur(10px);
  -webkit-backdrop-filter: blur(10px);
  border-bottom: 1px solid rgba(212, 174, 98, 0.52);
  box-shadow: 0 6px 24px rgba(0, 0, 0, 0.52);
}
.tm04-ritual-brand {
  display: flex;
  align-items: center;
  gap: 10px;
  min-width: 0;
  flex-shrink: 0;
}
.tm04-imperial-seal-mini {
  width: 36px;
  height: 36px;
  flex: none;
  border-radius: 4px;
  background: linear-gradient(155deg, #B92C21 0%, #7C150F 100%);
  border: 1.5px solid #EAC77C;
  box-shadow: inset 0 0 0 1px rgba(255, 240, 206, 0.34), 0 3px 10px rgba(0, 0, 0, 0.5);
  color: #FFF6E8;
  font-family: var(--tm-display, "KaiTi", "STKaiti", serif);
  font-size: 13px;
  font-weight: 700;
  line-height: 1.05;
  display: grid;
  place-items: center;
  text-align: center;
}
.tm04-ritual-title-col {
  display: flex;
  flex-direction: column;
  gap: 1px;
  min-width: 0;
}
.tm04-ritual-title-row {
  display: flex;
  align-items: center;
  gap: 8px;
}
.tm04-ritual-sub {
  font-size: 11.5px;
  color: #D7C298;
  letter-spacing: 0.05em;
  white-space: nowrap;
  overflow: hidden;
  text-overflow: ellipsis;
}
.tm04-mode-pills {
  display: flex;
  align-items: center;
  gap: 6px;
  flex-wrap: wrap;
  justify-content: center;
}
.tm04-tab-btn {
  font-family: inherit;
  font-size: 13px;
  font-weight: 700;
  padding: 6px 13px;
  border-radius: 999px;
  background: rgba(34, 26, 18, 0.84);
  color: #E7D5B0;
  border: 1px solid rgba(198, 162, 92, 0.42);
  cursor: pointer;
  white-space: nowrap;
  transition: background 0.14s ease, border-color 0.14s ease, transform 0.12s ease;
}
.tm04-tab-btn:hover {
  border-color: #F2D284;
  color: #FFF9EE;
  transform: translateY(-1px);
}
.tm04-tab-btn.active {
  background: linear-gradient(180deg, #B52C22 0%, #801811 100%);
  border-color: #F4D284;
  color: #FFF8EC;
  box-shadow: 0 3px 12px rgba(158, 34, 27, 0.45);
}
.tm04-ritual-right {
  display: flex;
  align-items: center;
  gap: 10px;
  flex-shrink: 0;
}
.tm04-stat-strip {
  display: flex;
  align-items: center;
  gap: 8px;
  padding: 4px 11px;
  border-radius: 999px;
  background: rgba(24, 18, 13, 0.82);
  border: 1px solid rgba(204, 168, 98, 0.36);
  font-size: 12px;
  color: #EAD8B4;
  white-space: nowrap;
}
.tm04-stat-strip strong {
  color: #FCE6B0;
  font-variant-numeric: tabular-nums;
}
.tm04-gov-badge {
  display: inline-flex;
  align-items: center;
  gap: 5px;
  padding: 2px 9px;
  border-radius: 999px;
  font-size: 11px;
  font-weight: 700;
  background: rgba(198, 156, 78, 0.18);
  border: 1px solid rgba(226, 186, 106, 0.56);
  color: #F6DFAD;
  white-space: nowrap;
}
.tm04-gov-badge.delegated {
  background: rgba(168, 42, 30, 0.38);
  border-color: #F2A876;
  color: #FFE7CE;
}

/* Default Tab: 临轩听政 (Open Golden Throne + 2 Flanking Ministers + Obsidian-Gold Audience Scroll) */
.tm04-throne-stage {
  position: relative;
  z-index: 10;
  flex: 1;
  min-height: 0;
  width: 100%;
  display: flex;
  flex-direction: column;
  justify-content: flex-end;
  overflow: hidden;
  padding: 0 20px 14px;
}
.tm04-flank-minister {
  position: absolute;
  bottom: 0;
  z-index: 6;
  width: clamp(190px, 22vw, 315px);
  height: clamp(68%, 82%, 90%);
  display: flex;
  flex-direction: column;
  align-items: center;
  justify-content: flex-end;
  pointer-events: none;
  transition: filter 0.3s ease, transform 0.3s ease, opacity 0.3s ease;
}
.tm04-flank-minister.left {
  left: clamp(6px, 2.2vw, 38px);
}
.tm04-flank-minister.right {
  right: clamp(6px, 2.2vw, 38px);
}
.tm04-flank-minister.speaking {
  z-index: 8;
  filter: drop-shadow(0 0 26px rgba(242, 194, 96, 0.42));
  transform: translateY(-4px);
}
.tm04-flank-minister.idle {
  opacity: 0.90;
  filter: drop-shadow(0 14px 28px rgba(0, 0, 0, 0.65));
}
.tm04-flank-sprite {
  width: 100%;
  height: 100%;
  display: flex;
  align-items: flex-end;
  justify-content: center;
}
.tm04-flank-sprite img {
  max-height: 100%;
  max-width: 100%;
  object-fit: contain;
  object-position: bottom center;
  display: block;
}
.tm04-flank-tag {
  position: absolute;
  top: 14%;
  padding: 4px 10px;
  border-radius: 4px;
  background: rgba(16, 12, 9, 0.80);
  backdrop-filter: blur(6px);
  border: 1px solid rgba(212, 174, 98, 0.56);
  color: #F4E6C8;
  font-size: 12px;
  font-weight: 700;
  letter-spacing: 0.08em;
  white-space: nowrap;
  box-shadow: 0 6px 18px rgba(0, 0, 0, 0.55);
}
.tm04-flank-minister.left .tm04-flank-tag {
  left: 10px;
}
.tm04-flank-minister.right .tm04-flank-tag {
  right: 10px;
}
.tm04-flank-minister.speaking .tm04-flank-tag {
  background: linear-gradient(90deg, rgba(146, 30, 22, 0.92), rgba(78, 22, 16, 0.88));
  border-color: #F7D88A;
  color: #FFF8EA;
}

/* Lower-Center Translucent Obsidian-Gold Imperial Audience Scroll */
.tm04-audience-scroll {
  position: relative;
  z-index: 16;
  width: min(920px, calc(100% - 36px));
  height: clamp(360px, 66%, 535px);
  margin: 0 auto;
  display: flex;
  flex-direction: column;
  overflow: hidden;
  background: linear-gradient(180deg, rgba(16, 12, 9, 0.84) 0%, rgba(11, 8, 6, 0.92) 100%);
  backdrop-filter: blur(12px);
  -webkit-backdrop-filter: blur(12px);
  border: 1px solid rgba(212, 174, 98, 0.58);
  border-top: 2px solid rgba(236, 198, 118, 0.84);
  border-radius: 8px;
  box-shadow:
    0 20px 50px rgba(0, 0, 0, 0.74),
    inset 0 1px 0 rgba(255, 238, 198, 0.16);
  color: #F7EEDD;
}
.tm04-scroll-subbar {
  flex: none;
  display: flex;
  align-items: center;
  justify-content: space-between;
  gap: 10px;
  padding: 7px 14px;
  background: rgba(24, 18, 13, 0.78);
  border-bottom: 1px solid rgba(206, 170, 98, 0.30);
}
.tm04-scroll-subbar-left {
  display: flex;
  align-items: center;
  gap: 8px;
  font-size: 13px;
  font-weight: 700;
  color: #F5DCA2;
}
.tm04-scroll-subbar-right {
  display: flex;
  align-items: center;
  gap: 7px;
}
.tm04-mini-gold-btn {
  font-family: inherit;
  font-size: 12px;
  font-weight: 700;
  padding: 4px 11px;
  border-radius: 999px;
  color: #FAF0DC;
  background: rgba(44, 33, 22, 0.88);
  border: 1px solid rgba(218, 180, 104, 0.62);
  cursor: pointer;
  white-space: nowrap;
  transition: all 0.14s ease;
}
.tm04-mini-gold-btn:hover:enabled {
  background: #8F221A;
  border-color: #F7D88A;
  color: #FFF8EC;
}
.tm04-mini-gold-btn.alert {
  background: rgba(154, 34, 24, 0.82);
  border-color: #F2B89A;
}

.tm04-court-feed {
  flex: 1;
  min-height: 0;
  overflow-y: auto;
  padding: 11px 16px;
  display: flex;
  flex-direction: column;
  gap: 10px;
}
.tm04-emperor-decree {
  padding: 8px 13px;
  background: linear-gradient(90deg, rgba(158, 34, 27, 0.34) 0%, rgba(88, 28, 18, 0.22) 100%);
  border: 1px solid rgba(236, 192, 108, 0.56);
  border-left: 3.5px solid #E5B75B;
  border-radius: 5px;
  font-size: 13.5px;
  line-height: 1.65;
  color: #FFF6E4;
}
.tm04-emperor-decree strong {
  color: #FCE09B;
  margin-right: 4px;
}
.tm04-minister-reply {
  padding: 9px 13px;
  background: rgba(28, 22, 16, 0.72);
  border: 1px solid rgba(206, 170, 98, 0.26);
  border-radius: 6px;
  display: flex;
  flex-direction: column;
  gap: 4px;
}
.tm04-minister-reply-head {
  display: flex;
  align-items: center;
  justify-content: space-between;
  gap: 8px;
  flex-wrap: wrap;
}
.tm04-minister-who {
  font-size: 13px;
  font-weight: 700;
  color: #F4DA9E;
}
.tm04-stance-pill {
  font-size: 11px;
  font-weight: 700;
  padding: 1px 8px;
  border-radius: 999px;
  letter-spacing: 0.06em;
  white-space: nowrap;
}
.tm04-stance-pill.remonstrate {
  background: rgba(164, 34, 26, 0.78);
  border: 1px solid rgba(244, 172, 148, 0.68);
  color: #FFF2EA;
}
.tm04-stance-pill.endorse {
  background: rgba(32, 86, 74, 0.82);
  border: 1px solid rgba(142, 212, 190, 0.68);
  color: #E8FBF4;
}
.tm04-stance-pill.clash {
  background: rgba(142, 82, 20, 0.82);
  border: 1px solid rgba(244, 198, 114, 0.72);
  color: #FFF4DC;
}
.tm04-stance-pill.report {
  background: rgba(68, 52, 32, 0.78);
  border: 1px solid rgba(212, 174, 98, 0.56);
  color: #F6E6C4;
}
.tm04-choice, .tm04-floor-nav {
  display:flex; align-items:center; flex-wrap:wrap; gap:8px;
  color:#f8eddb; font-size:15px; line-height:1.6;
}
.tm04-floor-nav { justify-content:space-between; }
.tm04-choice {
  padding:11px 14px; border-left:3px solid #c49c55;
  background:linear-gradient(100deg,#60482b80,#3123198c);
}
.tm04-choice span {flex:1 1 250px;}
.tm04-choice strong, .tm04-floor-nav strong {color:#ffdd98;}
.tm04-testimony {display:grid; gap:8px; flex:none;}
.tm04-court-feed > * {flex-shrink:0;}
.tm04-past summary {cursor:pointer; padding:6px 0; color:#f5d692;}
.tm04-prompt-chips .tm04-prompt-chip.selected {background:#e1bf7f;color:#291405;}
.tm04-prompt-chips span {align-self:center; color:#e8d5ac; font-size:13px;}
.tm04-minister-text {
  font-size: 15px;
  line-height: 1.68;
  color: #F3E9D6;
  white-space: pre-line;
}
.tm04-effect-echo {
  display: flex;
  align-items: center;
  flex-wrap: wrap;
  gap: 6px;
  padding: 6px 10px;
  background: rgba(24, 36, 30, 0.62);
  border: 1px solid rgba(154, 206, 182, 0.36);
  border-radius: 5px;
  font-size: 12px;
}
.tm04-effect-echo-label {
  font-weight: 700;
  color: #EBD296;
  margin-right: 2px;
}
.tm04-effect-pill {
  display: inline-flex;
  align-items: center;
  padding: 2px 8px;
  border-radius: 999px;
  font-size: 11.5px;
  font-weight: 700;
}
.tm04-effect-pill.gold {
  background: rgba(164, 118, 38, 0.34);
  border: 1px solid rgba(236, 198, 114, 0.62);
  color: #FCE6AD;
}
.tm04-effect-pill.jade {
  background: rgba(34, 96, 80, 0.42);
  border: 1px solid rgba(132, 214, 188, 0.62);
  color: #D9F9EE;
}
.tm04-effect-pill.crimson {
  background: rgba(158, 36, 28, 0.42);
  border: 1px solid rgba(244, 146, 134, 0.62);
  color: #FFDCD4;
}
.tm04-busy-pulse {
  padding: 8px 12px;
  text-align: center;
  font-size: 13px;
  font-weight: 600;
  letter-spacing: 0.1em;
  color: #F5DA9A;
  background: rgba(38, 28, 18, 0.68);
  border: 1px dashed rgba(226, 186, 106, 0.5);
  border-radius: 5px;
  animation: tm04-incense-pulse 1.6s ease-in-out infinite;
}

/* Direct Throne Speech Input Bar */
.tm04-throne-compose {
  flex: none;
  padding: 8px 14px 10px;
  background: rgba(18, 14, 10, 0.90);
  border-top: 1px solid rgba(206, 170, 98, 0.34);
  display: flex;
  flex-direction: column;
  gap: 7px;
}
.tm04-prompt-chips {
  display: flex;
  align-items: center;
  gap: 6px;
  flex-wrap: wrap;
}
.tm04-prompt-chip {
  font-family: inherit;
  font-size: 11.5px;
  font-weight: 600;
  padding: 3px 10px;
  border-radius: 999px;
  background: rgba(42, 32, 22, 0.85);
  border: 1px solid rgba(208, 172, 102, 0.42);
  color: #EBD8B4;
  cursor: pointer;
  transition: all 0.14s ease;
}
.tm04-prompt-chip:hover:enabled {
  background: rgba(146, 32, 24, 0.78);
  border-color: #F4D284;
  color: #FFF8EC;
}
.tm04-prompt-chip:disabled {
  opacity: 0.45;
  cursor: default;
}
.tm04-compose-row {
  display: flex;
  align-items: center;
  gap: 9px;
}
.tm04-throne-input {
  flex: 1;
  min-width: 0;
  padding: 9px 13px;
  font-family: inherit;
  font-size: 14px;
  color: #FFF8EB;
  background: rgba(255, 244, 222, 0.08);
  border: 1px solid rgba(212, 174, 98, 0.56);
  border-radius: 5px;
  outline: none;
  transition: border-color 0.15s ease, background 0.15s ease;
}
.tm04-throne-input:focus {
  border-color: #F7D88A;
  background: rgba(255, 244, 222, 0.13);
}
.tm04-throne-input::placeholder {
  color: #BCA989;
}
.tm04-proclaim-btn {
  flex: none;
  font-family: inherit;
  font-size: 14px;
  font-weight: 700;
  letter-spacing: 0.12em;
  padding: 9px 20px;
  border-radius: 5px;
  color: #FFF8EC;
  background: linear-gradient(180deg, #BA2E23 0%, #821710 100%);
  border: 1.5px solid #F0CE80;
  box-shadow: 0 4px 14px rgba(158, 34, 27, 0.48);
  cursor: pointer;
  white-space: nowrap;
  transition: transform 0.12s ease, filter 0.14s ease;
}
.tm04-proclaim-btn:hover:enabled {
  transform: translateY(-1px);
  filter: brightness(1.08);
}
.tm04-proclaim-btn:disabled {
  opacity: 0.45;
  cursor: default;
}

/* Dark-Lacquer Glass Panels for 六部司务 / 当廷批奏 / 委政与罢朝 (Zero Blinding White Cards!) */
.tm04-panel-wrap {
  position: relative;
  z-index: 12;
  flex: 1;
  min-height: 0;
  overflow-y: auto;
  padding: 16px 24px 20px;
}
.tm04-cards-grid {
  max-width: 1160px;
  margin: 0 auto;
  display: grid;
  grid-template-columns: repeat(3, minmax(0, 1fr));
  gap: 14px;
}
.tm04-cards-grid.two-col {
  grid-template-columns: minmax(0, 0.92fr) minmax(0, 1.25fr);
}
@media (max-width: 980px) {
  .tm04-cards-grid,
  .tm04-cards-grid.two-col {
    grid-template-columns: 1fr;
  }
  .tm04-flank-minister {
    width: 155px;
    opacity: 0.65;
  }
  .tm04-stat-strip {
    display: none;
  }
}
.tm04-lacquer-card {
  background: linear-gradient(168deg, rgba(22, 16, 12, 0.88) 0%, rgba(14, 10, 8, 0.93) 100%);
  backdrop-filter: blur(11px);
  -webkit-backdrop-filter: blur(11px);
  border: 1px solid rgba(212, 174, 98, 0.52);
  border-top: 2px solid rgba(232, 194, 114, 0.76);
  border-radius: 7px;
  padding: 14px 16px;
  color: #F6ECDA;
  display: flex;
  flex-direction: column;
  gap: 10px;
  box-shadow: 0 14px 36px rgba(0, 0, 0, 0.62);
}
.tm04-lacquer-card-head {
  display: flex;
  align-items: center;
  justify-content: space-between;
  gap: 8px;
  border-bottom: 1px solid rgba(206, 170, 98, 0.28);
  padding-bottom: 8px;
}
.tm04-lacquer-card-title {
  margin: 0;
  font-size: 15.5px;
  font-weight: 700;
  color: #FCE2A4;
}
.tm04-lacquer-meta {
  font-size: 12px;
  color: #D4C09A;
}
.tm04-order-btn {
  width: 100%;
  text-align: left;
  font-family: inherit;
  padding: 9px 12px;
  background: rgba(34, 26, 19, 0.84);
  border: 1px solid rgba(206, 170, 98, 0.36);
  border-radius: 5px;
  cursor: pointer;
  display: flex;
  flex-direction: column;
  gap: 3px;
  color: #FAF2E4;
  transition: border-color 0.14s ease, background 0.14s ease, transform 0.12s ease;
}
.tm04-order-btn:hover:enabled {
  border-color: #F2CE80;
  background: rgba(58, 42, 26, 0.92);
  transform: translateY(-1px);
}
.tm04-order-btn:disabled {
  opacity: 0.45;
  cursor: default;
}
.tm04-order-btn.active {
  background: rgba(146, 32, 24, 0.38);
  border-color: #F4CE80;
}
.tm04-order-btn.primary {
  background: linear-gradient(180deg, #B22B21 0%, #7E1710 100%);
  border-color: #ECC97B;
  color: #FFF8EC;
}
.tm04-order-btn.primary small {
  color: #F9E2C4;
}
.tm04-order-btn strong {
  font-size: 13.5px;
  color: inherit;
}
.tm04-order-btn small {
  font-size: 11.5px;
  color: #CEBC9B;
  line-height: 1.45;
}
.tm04-dark-note {
  padding: 9px 11px;
  background: rgba(42, 32, 22, 0.72);
  border: 1px solid rgba(206, 170, 98, 0.32);
  border-left: 3px solid #D9B05B;
  border-radius: 4px;
  font-size: 12.5px;
  line-height: 1.6;
  color: #EDE0C6;
}
.tm04-dark-textarea {
  width: 100%;
  min-height: 76px;
  resize: vertical;
  padding: 9px 11px;
  background: rgba(255, 244, 222, 0.08);
  border: 1px solid rgba(212, 174, 98, 0.5);
  border-radius: 5px;
  font-family: inherit;
  font-size: 13.5px;
  line-height: 1.65;
  color: #FFF7E8;
  outline: none;
  box-sizing: border-box;
}
.tm04-dark-textarea:focus {
  border-color: #F5D68A;
  background: rgba(255, 244, 222, 0.12);
}
.tm04-dark-textarea::placeholder {
  color: #B8A484;
}
.tm04-debate-subbar {
  position: relative;
  z-index: 20;
  flex: none;
  display: flex;
  align-items: center;
  justify-content: space-between;
  gap: 10px;
  flex-wrap: wrap;
  padding: 8px 24px;
  background: rgba(16, 12, 9, 0.84);
  border-bottom: 1px solid rgba(206, 170, 98, 0.32);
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
  font-family: var(--tm-ui-font, "Microsoft YaHei UI", "Noto Sans SC", sans-serif);
  font-size: 14px;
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
  font-family: var(--tm-ui-font, "Microsoft YaHei UI", "Noto Sans SC", sans-serif);
  font-size: 14.5px;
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

`;
