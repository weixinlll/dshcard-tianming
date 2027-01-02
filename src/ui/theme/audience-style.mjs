export const AUDIENCE_SCREEN_STYLE = `
/* ========== 07 暖阁召对 ========== */
.tm07-root {
  position: relative;
  width: 100%;
  height: 100%;
  min-height: 0;
  overflow: hidden;
  background: #1B1510;
  color: #F4E9D5;
  font-family: var(--tm-ui-font, "Microsoft YaHei UI", "Noto Sans SC", "PingFang SC", sans-serif);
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

/* Frameless Transparent Stage Sprite (07 Warm Pavilion) */
.tm07-actor-stage {
  position: absolute;
  left: 6%;
  bottom: 158px;
  height: 76%;
  width: min(38vw, 460px);
  z-index: 12;
  pointer-events: none;
  display: flex;
  align-items: flex-end;
  justify-content: center;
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
  min-height: 158px;
  max-height: min(48vh, 370px);
  z-index: 26;
  background: rgba(16, 13, 10, 0.9);
  border: 1.5px solid rgba(184, 149, 79, 0.75);
  box-shadow: inset 0 0 0 3px rgba(16, 13, 10, 0.9), inset 0 0 0 4px rgba(184, 149, 79, 0.28), 0 14px 34px rgba(0, 0, 0, 0.72);
  padding: 14px 18px;
  display: grid;
  grid-template-columns: auto minmax(0, 1fr);
  gap: 16px;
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
  min-height: 0;
  display: flex;
  flex-direction: column;
  justify-content: space-between;
  gap: 8px;
  min-width: 0;
}
.tm07-speech-meta > div { flex-wrap: wrap; }
.tm07-speech-meta {
  flex-wrap: wrap;
  gap: 6px;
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
  max-height: clamp(96px, 23vh, 240px);
  white-space: pre-line;
}
.tm07-ask-row {
  display: flex;
  gap: 8px;
  align-items: center;
}
.tm07-ask-input {
  min-width: 0;
  flex: 1;
  background: rgba(244, 234, 214, 0.14);
  border: 1px solid rgba(198, 162, 92, 0.65);
  color: #FAF1DF;
  font-family: var(--tm-ui-font, "Microsoft YaHei UI", "Noto Sans SC", "PingFang SC", sans-serif);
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

@media (max-width: 820px) {
  .tm07-top-left {
    top: 8px;
    left: 8px;
    right: 98px;
    gap: 6px;
    flex-wrap: wrap;
  }
  .tm07-plaque {
    padding: 4px 10px;
    font-size: 13.5px;
    letter-spacing: 0.08em;
  }
  .tm07-bamboo-toggle {
    padding: 4px 9px;
    font-size: 11.5px;
    letter-spacing: 0.06em;
  }
  .tm07-bamboo-drawer {
    top: 48px;
    left: 8px;
    width: min(280px, calc(100vw - 16px));
    max-height: 62dvh;
  }
  .tm07-actor-stage {
    left: 50%;
    transform: translateX(-50%);
    bottom: 42%;
    height: 52%;
    width: min(76vw, 320px);
    opacity: 0.86;
  }
  .tm07-history-pop {
    left: 8px;
    right: 8px;
    top: 48px;
    bottom: auto;
    max-height: 46dvh;
    padding: 10px 12px;
  }
  .tm07-dialogue-box {
    left: 8px;
    right: 8px;
    bottom: max(8px, env(safe-area-inset-bottom, 8px));
    min-height: 0;
    max-height: 66dvh;
    overflow-y: auto;
    -webkit-overflow-scrolling: touch;
    padding: 10px 11px;
    display: flex;
    flex-direction: column;
    gap: 8px;
  }
  .tm07-vrole-tag {
    writing-mode: horizontal-tb;
    padding: 4px 10px;
    font-size: 13.5px;
    letter-spacing: 0.12em;
    align-self: flex-start;
  }
  .tm07-speech-line {
    font-size: 15px;
    line-height: 1.58;
    max-height: 28dvh;
  }
  .tm07-ask-input {
    font-size: 16px;
    padding: 6px 9px;
  }
  .tm07-brush-choices {
    display: flex;
    flex-direction: column;
    gap: 5px;
  }
  .tm07-brush-strip {
    white-space: normal;
    overflow: visible;
    text-overflow: clip;
    clip-path: none;
    border-radius: 4px;
    padding: 7px 10px;
    font-size: 13px;
    letter-spacing: 0.04em;
    line-height: 1.4;
  }
}

@media (max-height: 540px) {
  .tm07-top-left {
    top: 6px;
    left: 8px;
    right: auto;
    gap: 6px;
    flex-wrap: nowrap;
  }
  .tm07-plaque {
    padding: 3px 10px;
    font-size: 13px;
    letter-spacing: 0.08em;
  }
  .tm07-bamboo-toggle {
    padding: 3px 9px;
    font-size: 11.5px;
  }
  .tm07-bamboo-drawer {
    top: 40px;
    left: 8px;
    width: 250px;
    max-height: calc(100% - 48px);
    padding: 8px;
  }
  .tm07-actor-stage {
    left: 4%;
    transform: none;
    bottom: 100px;
    height: 74%;
    width: min(32vw, 260px);
    opacity: 0.92;
  }
  .tm07-history-pop {
    left: 10px;
    right: 10px;
    top: 40px;
    bottom: auto;
    max-height: 56dvh;
    padding: 10px 12px;
  }
  .tm07-dialogue-box {
    left: 10px;
    right: 10px;
    bottom: 6px;
    min-height: 0;
    max-height: calc(100% - 46px);
    overflow-y: auto;
    -webkit-overflow-scrolling: touch;
    padding: 8px 12px;
    display: grid;
    grid-template-columns: auto minmax(0, 1fr);
    gap: 8px 12px;
  }
  .tm07-vrole-tag {
    writing-mode: vertical-rl;
    padding: 6px 5px;
    font-size: 13px;
    letter-spacing: 0.14em;
    align-self: stretch;
  }
  .tm07-speech-col {
    gap: 5px;
  }
  .tm07-speech-meta {
    font-size: 11.5px;
  }
  .tm07-speech-line {
    font-size: 13.5px;
    line-height: 1.48;
    max-height: 28dvh;
  }
  .tm07-ask-input {
    font-size: 13px;
    padding: 4px 8px;
  }
  .tm07-ask-btn {
    font-size: 12px;
    padding: 4px 10px;
  }
  .tm07-brush-choices {
    grid-column: 1 / -1;
    display: grid;
    grid-template-columns: repeat(3, minmax(0, 1fr));
    gap: 6px;
  }
  .tm07-brush-strip {
    white-space: normal;
    clip-path: none;
    border-radius: 3px;
    padding: 5px 8px;
    font-size: 11.5px;
    line-height: 1.32;
    letter-spacing: 0.03em;
  }
}

`;
