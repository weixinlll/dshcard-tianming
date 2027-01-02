export const THEATER_SCREEN_STYLE = `
/* ==================== SCREEN 12: MINIMALIST SONG-MING STORY SCROLL THEATER ==================== */
.tm12-minimal-shell {
  position: relative;
  z-index: 16;
  flex: 1;
  min-height: 0;
  width: 100%;
  height: 100%;
  display: grid;
  grid-template-columns: minmax(260px, 42%) minmax(0, 1fr);
  align-items: stretch;
  gap: 14px;
  padding: 16px 20px;
}
.tm12-stage-left {
  position: relative;
  display: flex;
  flex-direction: column;
  justify-content: space-between;
  pointer-events: none;
  min-width: 0;
  min-height: 0;
}
.tm12-stage-plaque {
  align-self: flex-start;
  pointer-events: auto;
  display: inline-flex;
  align-items: center;
  gap: 8px;
  padding: 6px 14px;
  background: rgba(18, 13, 10, 0.84);
  backdrop-filter: blur(8px);
  border: 1px solid rgba(212, 174, 98, 0.58);
  border-radius: 5px;
  color: #FAF0DC;
  font-size: 14px;
  font-weight: 700;
  box-shadow: 0 6px 18px rgba(0, 0, 0, 0.45);
}
.tm12-stage-figure {
  position: absolute;
  left: 50%;
  bottom: -16px;
  transform: translateX(-50%);
  height: 92%;
  max-width: 100%;
  display: flex;
  align-items: flex-end;
  justify-content: center;
  pointer-events: none;
}
.tm12-sprite-standalone {
  height: 100%;
  width: auto;
  max-width: 42vw;
  object-fit: contain;
  object-position: bottom center;
  display: block;
  user-select: none;
  filter: drop-shadow(0 18px 34px rgba(0, 0, 0, 0.65)) drop-shadow(0 0 20px rgba(235, 192, 114, 0.16));
}
.tm12-stage-footplate {
  position: relative;
  z-index: 4;
  align-self: flex-start;
  display: flex;
  flex-direction: column;
  gap: 3px;
  padding: 8px 14px;
  background: linear-gradient(155deg, rgba(16, 12, 9, 0.88) 0%, rgba(16, 12, 9, 0.7) 100%);
  backdrop-filter: blur(6px);
  border-left: 3px solid #C63428;
  border-radius: 4px;
  color: #FAF2E4;
  box-shadow: 0 6px 20px rgba(0, 0, 0, 0.45);
}
.tm12-footplate-top {
  display: flex;
  align-items: center;
  gap: 8px;
}
.tm12-footplate-name {
  font-family: var(--tm-display, "KaiTi", "STKaiti", serif);
  font-size: 20px;
  font-weight: 700;
  color: #FFF6E6;
  line-height: 1.2;
}
.tm12-footplate-mood {
  font-size: 12px;
  font-weight: 600;
  padding: 2px 8px;
  border-radius: 999px;
  background: rgba(168, 42, 32, 0.8);
  border: 1px solid rgba(232, 192, 114, 0.62);
  color: #FFF3E0;
}
.tm12-footplate-meta {
  font-size: 12.5px;
  color: #DED0B4;
}

/* Right Column: Song-Ming Xuan-Paper Story Scroll */
.tm12-scroll-book {
  position: relative;
  z-index: 22;
  display: flex;
  flex-direction: column;
  min-width: 0;
  min-height: 0;
  background: linear-gradient(180deg, #1E3239 0%, #15252B 100%);
  border: 1.5px solid #C8A45D;
  border-radius: 6px;
  padding: 9px 11px;
  box-shadow: 0 20px 46px rgba(0, 0, 0, 0.64), inset 0 0 0 1px rgba(242, 212, 146, 0.25);
  animation: tm12-stage-enter 0.18s ease;
}
.tm12-scroll-book::before,
.tm12-scroll-book::after {
  content: '';
  position: absolute;
  left: -6px;
  right: -6px;
  height: 7px;
  border-radius: 4px;
  background: linear-gradient(180deg, #C7A35B 0%, #7C5C2A 55%, #553D1A 100%);
  border: 1px solid rgba(255, 232, 178, 0.42);
  pointer-events: none;
}
.tm12-scroll-book::before { top: -4px; }
.tm12-scroll-book::after { bottom: -4px; }

.tm12-scroll-paper {
  flex: 1;
  min-height: 0;
  display: flex;
  flex-direction: column;
  background:
    radial-gradient(circle at 86% 12%, rgba(204, 166, 98, 0.14), transparent 44%),
    linear-gradient(180deg, #F9F3E6 0%, #F2E8D2 56%, #ECE2CB 100%);
  border: 1px solid rgba(158, 34, 27, 0.3);
  border-radius: 3px;
  color: #221911;
  overflow: hidden;
}
.tm12-scroll-head {
  flex: none;
  display: flex;
  align-items: center;
  justify-content: space-between;
  gap: 10px;
  padding: 10px 16px 9px;
  border-bottom: 1px solid rgba(138, 108, 62, 0.3);
}
.tm12-scroll-title {
  display: flex;
  align-items: center;
  gap: 8px;
  min-width: 0;
  flex-wrap: wrap;
}
.tm12-scroll-title strong {
  font-size: 16px;
  font-weight: 700;
  color: #221911;
  white-space: nowrap;
}
.tm12-status-badge {
  display: inline-flex;
  align-items: center;
  gap: 4px;
  padding: 2px 9px;
  border-radius: 999px;
  font-family: inherit;
  font-size: 11.5px;
  font-weight: 700;
  white-space: nowrap;
}
.tm12-status-badge.llm {
  background: rgba(34, 102, 86, 0.14);
  border: 1px solid rgba(36, 114, 94, 0.45);
  color: #1B5B4B;
}
.tm12-status-badge.fallback {
  background: rgba(188, 112, 18, 0.16);
  border: 1px solid rgba(188, 112, 18, 0.56);
  color: #8E4B0A;
  cursor: pointer;
}
.tm12-status-badge.fallback:hover:enabled {
  background: rgba(188, 112, 18, 0.28);
}
.tm12-fallback-banner {
  flex: none;
  margin: 8px 16px 0;
  padding: 7px 11px;
  background: rgba(196, 122, 24, 0.13);
  border: 1px solid rgba(186, 112, 20, 0.42);
  border-left: 3px solid #B86B14;
  border-radius: 4px;
  font-size: 12px;
  line-height: 1.5;
  color: #6B3C0C;
  display: flex;
  align-items: center;
  justify-content: space-between;
  gap: 10px;
}
.tm12-impact-strip {
  display: flex;
  align-items: center;
  flex-wrap: wrap;
  gap: 6px;
  padding-top: 3px;
}
.tm12-impact-pill {
  display: inline-flex;
  align-items: center;
  gap: 3px;
  padding: 2px 9px;
  border-radius: 999px;
  font-size: 11.5px;
  font-weight: 700;
  letter-spacing: 0.02em;
}
.tm12-impact-pill.jade {
  background: rgba(30, 108, 88, 0.13);
  border: 1px solid rgba(34, 116, 94, 0.42);
  color: #165445;
}
.tm12-impact-pill.gold {
  background: rgba(176, 124, 34, 0.15);
  border: 1px solid rgba(176, 124, 34, 0.45);
  color: #6E470A;
}
.tm12-impact-pill.crimson {
  background: rgba(164, 34, 27, 0.12);
  border: 1px solid rgba(164, 34, 27, 0.42);
  color: #8E1B14;
}
.tm12-scroll-head-actions {
  display: flex;
  align-items: center;
  gap: 6px;
  flex-shrink: 0;
}
.tm12-paper-link {
  font-family: inherit;
  font-size: 12.5px;
  font-weight: 600;
  padding: 4px 10px;
  color: #4D3721;
  background: rgba(255, 252, 244, 0.76);
  border: 1px solid rgba(138, 108, 62, 0.45);
  border-radius: 4px;
  cursor: pointer;
  white-space: nowrap;
  transition: all 0.14s ease;
}
.tm12-paper-link:hover:enabled,
.tm12-paper-link.active {
  color: #8E1F18;
  border-color: #9E221B;
  background: rgba(158, 34, 27, 0.09);
}
.tm12-paper-exit {
  font-family: inherit;
  font-size: 13px;
  font-weight: 700;
  padding: 4px 12px;
  color: #FFF6E8;
  background: linear-gradient(180deg, #B22A20 0%, #801811 100%);
  border: 1px solid #C89B54;
  border-radius: 4px;
  cursor: pointer;
  white-space: nowrap;
}
.tm12-paper-exit:hover:enabled {
  filter: brightness(1.08);
}

.tm12-inline-insight {
  flex: none;
  margin: 8px 16px 0;
  padding: 8px 12px;
  background: rgba(158, 34, 27, 0.07);
  border-left: 3px solid #9E221B;
  border-radius: 2px;
  font-size: 13px;
  line-height: 1.6;
  color: #6B231A;
  display: flex;
  align-items: center;
  justify-content: space-between;
  gap: 10px;
}
.tm12-story-stream {
  flex: 1;
  min-height: 0;
  overflow-y: auto;
  -webkit-overflow-scrolling: touch;
  overscroll-behavior: contain;
  padding: 14px 18px;
  display: flex;
  flex-direction: column;
  gap: 14px;
}
.tm12-story-turn {
  display: flex;
  flex-direction: column;
  gap: 7px;
}
.tm12-story-turn + .tm12-story-turn {
  padding-top: 13px;
  border-top: 1px dashed rgba(138, 108, 62, 0.3);
}
.tm12-emperor-quote {
  align-self: flex-end;
  max-width: 88%;
  padding: 7px 12px;
  background: rgba(158, 34, 27, 0.09);
  border-right: 3px solid #9E221B;
  border-radius: 3px;
  font-size: 14px;
  font-weight: 500;
  line-height: 1.65;
  color: #4A1F18;
}
.tm12-prose-stage {
  font-family: var(--tm-display, "KaiTi", "STKaiti", serif);
  font-size: 14px;
  line-height: 1.55;
  color: #7D5E38;
}
.tm12-prose-body {
  font-size: 15px;
  line-height: 1.85;
  color: #221911;
  letter-spacing: 0.03em;
  white-space: pre-line;
}
.tm12-micro-tools {
  display: flex;
  align-items: center;
  justify-content: space-between;
  gap: 10px;
  padding-top: 4px;
}
.tm12-micro-group {
  display: flex;
  align-items: center;
  gap: 10px;
  flex-wrap: wrap;
}
.tm12-micro-btn {
  font-family: inherit;
  font-size: 12.5px;
  font-weight: 600;
  padding: 2px 5px;
  background: transparent;
  border: none;
  color: #745A3A;
  cursor: pointer;
}
.tm12-micro-btn:hover:enabled {
  color: #9E221B;
}
.tm12-micro-btn:disabled {
  opacity: 0.42;
  cursor: default;
}
.tm12-paper-edit {
  width: 100%;
  min-height: 125px;
  padding: 10px 12px;
  font-family: inherit;
  font-size: 14.5px;
  line-height: 1.75;
  color: #221911;
  background: #FFFDF7;
  border: 1px solid rgba(158, 34, 27, 0.45);
  border-radius: 4px;
  resize: vertical;
}
.tm12-replies {
  display: flex;
  flex-wrap: wrap;
  gap: 6px;
  margin: 10px 0;
}
.tm12-replies button, .tm12-tone {
  border: 1px solid #b89e73;
  color: #573622;
  background: #fff9eb;
  border-radius: 4px;
  font: inherit;
  font-size: 13px;
  padding: 7px 9px;
  cursor: pointer;
}
.tm12-replies button:hover { color: #96281e; border-color: currentColor; }
.tm12-compose-bar {
  flex: none;
  display: flex;
  align-items: center;
  gap: 8px;
  padding: 10px 16px;
  border-top: 1px solid rgba(138, 108, 62, 0.32);
  background: rgba(235, 224, 198, 0.62);
}
.tm12-compose-input {
  flex: 1;
  min-width: 0;
  padding: 9px 12px;
  font-family: inherit;
  font-size: 14px;
  color: #221911;
  background: #FFFDF8;
  border: 1px solid rgba(138, 108, 62, 0.54);
  border-radius: 4px;
  outline: none;
}
.tm12-compose-input:focus {
  border-color: #9E221B;
}
.tm12-compose-input::placeholder {
  color: #857056;
}
.tm12-compose-send {
  flex-shrink: 0;
  font-family: inherit;
  font-size: 14px;
  font-weight: 700;
  letter-spacing: 0.08em;
  padding: 8px 18px;
  color: #FFF6E8;
  background: linear-gradient(180deg, #B52C22 0%, #831912 100%);
  border: 1px solid #C89B54;
  border-radius: 4px;
  cursor: pointer;
}
.tm12-compose-send:hover:enabled {
  filter: brightness(1.08);
}
.tm12-compose-send:disabled {
  opacity: 0.45;
  cursor: default;
}

@media (max-width: 1120px) {
  .tm11-stage-grid {
    grid-template-columns: minmax(256px, 276px) minmax(0, 1fr);
    gap: 10px;
    padding: 9px 10px;
  }
  .tm11-hall-grid,
  .tm11-venue-grid {
    grid-template-columns: repeat(2, minmax(0, 1fr));
  }
  .tm11-roam-hero-row {
    grid-template-columns: 1fr;
  }
  .tm12-minimal-shell {
    grid-template-columns: minmax(210px, 38%) minmax(0, 1fr);
    padding: 12px 14px;
  }
}
@media (max-width: 900px), (hover: none) and (pointer: coarse) {
  .tm12-stage-plaque,
  .tm12-stage-footplate {
    backdrop-filter: none;
    -webkit-backdrop-filter: none;
    background: rgba(16, 12, 9, 0.94);
  }
  .tm12-sprite-standalone {
    filter: drop-shadow(0 10px 18px rgba(0, 0, 0, 0.6));
  }
}
@media (max-width: 780px) {
  .tm12-minimal-shell {
    grid-template-columns: 1fr;
    grid-template-rows: 108px minmax(0, 1fr);
    gap: 8px;
    padding: max(8px, env(safe-area-inset-top, 8px)) 8px calc(8px + env(safe-area-inset-bottom, 0px));
  }
  .tm12-stage-left {
    flex-direction: column;
    justify-content: space-between;
    overflow: hidden;
  }
  .tm12-stage-plaque,
  .tm12-stage-footplate {
    max-width: 65%;
    padding: 5px 8px;
  }
  .tm12-stage-figure {
    left: auto;
    right: 4px;
    bottom: -8px;
    transform: none;
    height: 114px;
  }
  .tm12-sprite-standalone {
    max-width: 35vw;
  }
  .tm12-scroll-book {
    padding: 6px;
  }
  .tm12-scroll-book::before,
  .tm12-scroll-book::after {
    display: none;
  }
  .tm12-scroll-head {
    padding: 7px 10px;
    flex-wrap: wrap;
    gap: 6px;
  }
  .tm12-story-stream {
    padding: 10px 11px;
  }
  .tm12-replies button,
  .tm12-tone {
    font-size: 12.5px;
    padding: 5px 8px;
  }
  .tm12-compose-bar {
    padding: 7px 9px;
    gap: 6px;
  }
  .tm12-compose-input {
    font-size: 16px;
    padding: 7px 10px;
  }
  .tm12-compose-send {
    padding: 7px 13px;
    font-size: 13px;
  }
}
@media (max-height: 540px) {
  .tm12-minimal-shell {
    grid-template-columns: minmax(150px, 26%) minmax(0, 1fr);
    grid-template-rows: 1fr;
    gap: 8px;
    padding: 6px 10px;
  }
  .tm12-stage-left {
    flex-direction: column;
    justify-content: space-between;
    overflow: hidden;
  }
  .tm12-stage-plaque,
  .tm12-stage-footplate {
    max-width: 100%;
    padding: 4px 8px;
    font-size: 11.5px;
  }
  .tm12-stage-figure {
    left: 50%;
    right: auto;
    bottom: -10px;
    transform: translateX(-50%);
    height: 84%;
  }
  .tm12-sprite-standalone {
    max-width: 100%;
  }
  .tm12-scroll-book {
    padding: 5px 6px;
  }
  .tm12-scroll-book::before,
  .tm12-scroll-book::after {
    display: none;
  }
  .tm12-scroll-head {
    padding: 5px 10px;
    gap: 6px;
    flex-wrap: nowrap;
  }
  .tm12-story-stream {
    padding: 7px 10px;
    gap: 6px;
  }
  .tm12-prose-body {
    font-size: 13.5px;
    line-height: 1.62;
  }
  .tm12-prose-stage {
    font-size: 12.5px;
    line-height: 1.4;
  }
  .tm12-replies {
    margin: 5px 0;
    gap: 4px;
  }
  .tm12-replies button,
  .tm12-tone {
    padding: 4px 7px;
    font-size: 12px;
  }
  .tm12-compose-bar {
    padding: 5px 8px;
    gap: 6px;
  }
  .tm12-compose-input {
    padding: 6px 9px;
    font-size: 13px;
  }
  .tm12-compose-send {
    padding: 6px 12px;
    font-size: 12.5px;
  }
}
@media (prefers-reduced-motion: reduce) {
  .tm11-ember-dot,
  .tm11-resume-lantern {
    animation: none !important;
  }
}
`;
