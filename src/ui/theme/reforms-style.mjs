export const REFORMS_SCREEN_STYLE = `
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
  -webkit-overflow-scrolling: touch;
  overscroll-behavior: contain;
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
.tm05-ledger-book > * { flex-shrink: 0; }
.tm05-month-plan {
  display: flex;
  gap: 6px;
  align-items: center;
  justify-content: space-between;
  flex-wrap: wrap;
  padding: 6px 2px;
  color: #762519;
  border-block: 1px solid #8e653a66;
  font-size: 14px;
}
.tm05-abacus-stack .tm-fx-abacus-hint { font-size: 13px; color: #593e22; }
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

@media (max-width: 860px) {
  .tm05-root {
    overflow-y: auto;
    -webkit-overflow-scrolling: touch;
    display: flex;
    flex-direction: column;
    gap: 8px;
    padding: 46px 8px calc(10px + env(safe-area-inset-bottom, 0px));
  }
  .tm05-title-stamp {
    top: max(6px, env(safe-area-inset-top, 6px));
    left: 8px;
    right: 98px;
    padding: 2px 8px;
  }
  .tm05-title-h1 {
    font-size: 18px;
    letter-spacing: 0.08em;
  }
  .tm05-title-seal,
  .tm05-reform-note {
    display: none;
  }
  .tm05-tree-stage {
    position: relative;
    inset: auto;
    width: 100%;
    height: 48dvh;
    min-height: 290px;
    flex: none;
  }
  .tm05-ledger-wrap {
    position: relative;
    inset: auto;
    width: 100%;
    flex: none;
    margin: 0;
  }
  .tm05-ledger-book {
    overflow-y: visible;
    border-right-width: 12px;
    padding: 11px 12px;
    gap: 6px;
  }
}

@media (max-height: 540px) {
  .tm05-root {
    overflow: hidden;
    display: block;
    padding: 0;
  }
  .tm05-title-stamp {
    top: 4px;
    left: 10px;
    right: auto;
    padding: 2px 10px;
  }
  .tm05-title-h1 {
    font-size: 17px;
    letter-spacing: 0.1em;
  }
  .tm05-title-seal,
  .tm05-reform-note {
    display: none;
  }
  .tm05-tree-stage {
    position: absolute;
    left: 8px;
    top: 38px;
    bottom: 6px;
    right: calc(42% + 14px);
    width: auto;
    height: auto;
    min-height: 0;
  }
  .tm05-ledger-wrap {
    position: absolute;
    right: 8px;
    top: 38px;
    bottom: 6px;
    left: auto;
    width: 42%;
    height: auto;
    margin: 0;
  }
  .tm05-ledger-book {
    overflow-y: auto;
    -webkit-overflow-scrolling: touch;
    border-right-width: 12px;
    padding: 8px 11px;
    gap: 4px;
  }
  .tm05-ledger-title {
    font-size: 14px;
    padding: 2px 6px;
  }
  .tm05-dual-box {
    padding: 5px 8px;
    gap: 2px;
  }
  .tm05-dual-row {
    font-size: 12.5px;
  }
  .tm05-month-plan {
    padding: 4px 2px;
    font-size: 12px;
  }
  .tm05-launch-btn {
    padding: 6px 12px;
    font-size: 12.5px;
    width: 96%;
  }
}

`;
