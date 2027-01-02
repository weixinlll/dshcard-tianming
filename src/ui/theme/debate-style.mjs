export const DEBATE_SCREEN_STYLE = `
/* ========== 04 金銮廷议·三立轴争鸣与黄绫颁诏台 ========== */
.tm04-root {
  position: relative;
  width: 100%;
  height: 100%;
  min-height: 0;
  overflow: hidden;
  display: flex;
  flex-direction: column;
  background: radial-gradient(ellipse at 50% 35%, #2B1F16 0%, #110C09 100%);
  font-family: var(--tm-ui-font, "Microsoft YaHei UI", "Noto Sans SC", sans-serif);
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
  font-family: var(--tm-display, "KaiTi", "STKaiti", serif);
  font-size: clamp(20px, 1.9vw, 25px);
  font-weight: 700;
  letter-spacing: 0.14em;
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

/* Right 36% Hanging Yellow Silk Imperial Edict Scroll (smooth warm brocade silk, zero harsh grid lines) */
.tm04-edict-scroll {
  position: relative;
  display: flex;
  flex-direction: column;
  justify-content: space-between;
  background:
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
  font-family: var(--tm-ui-font, "Microsoft YaHei UI", "Noto Sans SC", sans-serif);
  font-size: 13.5px;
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
  font-family: var(--tm-display, "KaiTi", "STKaiti", serif);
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

@media (max-width: 960px) {
  .tm04-body {
    display: flex;
    flex-direction: column;
    overflow-y: auto;
    -webkit-overflow-scrolling: touch;
    gap: 10px;
    padding: 8px 10px calc(12px + env(safe-area-inset-bottom, 0px));
  }
  .tm04-scrolls-trio {
    grid-template-columns: 1fr;
    gap: 8px;
    flex: none;
    padding-bottom: 0;
  }
  .tm04-stage-actor {
    height: auto;
    flex-direction: row;
    align-items: stretch;
  }
  .tm04-stage-actor.selected {
    transform: none;
  }
  .tm04-actor-sprite-slot {
    display: none;
  }
  .tm04-actor-vtags {
    position: static;
    flex-direction: column;
    gap: 4px;
    justify-content: flex-start;
    margin-right: 6px;
    pointer-events: auto;
  }
  .tm04-voffice,
  .tm04-vstance {
    writing-mode: horizontal-tb;
    padding: 2px 6px;
    font-size: 11px;
    white-space: nowrap;
  }
  .tm04-actor-plaque {
    width: 100%;
    padding: 8px 10px;
    backdrop-filter: none;
  }
  .tm04-scroll-summary {
    max-height: none;
    text-align: left;
  }
  .tm04-edict-scroll {
    flex: none;
    overflow-y: visible;
    border-top-width: 8px;
    border-bottom-width: 8px;
    padding: 12px 14px;
    gap: 8px;
  }
  .tm04-seal-submit {
    width: 64px;
    height: 64px;
    font-size: 19px;
  }
}

@media (max-height: 540px) {
  .tm04-body {
    display: grid;
    grid-template-columns: 58% 42%;
    gap: 10px;
    padding: 6px 10px;
    overflow: hidden;
  }
  .tm04-scrolls-trio {
    grid-template-columns: repeat(3, minmax(0, 1fr));
    gap: 6px;
    flex: initial;
    padding-bottom: 0;
  }
  .tm04-stage-actor {
    height: 100%;
    flex-direction: column;
    justify-content: flex-end;
  }
  .tm04-actor-sprite-slot {
    display: flex;
    margin-bottom: -18px;
  }
  .tm04-actor-vtags {
    position: absolute;
    top: 4px;
    left: 3px;
    right: 3px;
    flex-direction: row;
    margin-right: 0;
    pointer-events: none;
  }
  .tm04-voffice,
  .tm04-vstance {
    writing-mode: vertical-rl;
    padding: 3px 2px;
    font-size: 10px;
  }
  .tm04-actor-plaque {
    width: 100%;
    padding: 5px 6px;
    gap: 3px;
    backdrop-filter: none;
  }
  .tm04-actor-name {
    font-size: 11.5px;
    letter-spacing: 0.08em;
  }
  .tm04-scroll-summary {
    font-size: 11px;
    line-height: 1.35;
    max-height: 44px;
    text-align: center;
  }
  .tm04-adopt-btn {
    width: 100%;
    padding: 3px 4px;
    font-size: 11.5px;
    letter-spacing: 0.08em;
  }
  .tm04-edict-scroll {
    flex: initial;
    overflow-y: auto;
    -webkit-overflow-scrolling: touch;
    border-top-width: 6px;
    border-bottom-width: 6px;
    padding: 8px 11px;
    gap: 6px;
  }
  .tm04-step-title {
    font-size: 12px;
    margin-bottom: 3px;
  }
  .tm04-step-box {
    padding: 5px 8px;
    font-size: 12px;
    line-height: 1.4;
  }
  .tm04-dispatch-pill {
    padding: 5px 3px;
    font-size: 11.5px;
  }
  .tm04-edict-input {
    padding: 5px 8px;
    font-size: 12.5px;
  }
  .tm04-seal-submit {
    width: 54px;
    height: 54px;
    font-size: 16px;
  }
}
`;
