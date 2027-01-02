export const OFFICES_SCREEN_STYLE = `
/* ========== 03 奉天殿·内阁六部官制谱 ========== */
.tm03-root {
  position: relative;
  width: 100%;
  height: 100%;
  min-height: 0;
  overflow: hidden;
  display: flex;
  flex-direction: column;
  background: #DDD0B8;
  font-family: var(--tm-ui-font, "Microsoft YaHei UI", "Noto Sans SC", sans-serif);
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
  font-family: var(--tm-display, "KaiTi", "STKaiti", serif);
  font-size: 20px;
  font-weight: 700;
  letter-spacing: 0.16em;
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
  font-family: var(--tm-display, "KaiTi", "STKaiti", serif);
  font-size: 21px;
  font-weight: 700;
  letter-spacing: 0.22em;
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

@media (max-width: 960px) {
  .tm03-header {
    height: auto;
    min-height: 44px;
    padding: 6px 10px;
    flex-wrap: wrap;
    gap: 6px;
  }
  .tm03-title-scroll {
    padding: 3px 12px;
    font-size: 15px;
    letter-spacing: 0.1em;
  }
  .tm03-header-right {
    gap: 6px;
  }
  .tm03-exam-btn {
    padding: 4px 10px;
    font-size: 12px;
    letter-spacing: 0.06em;
  }
  .tm03-body {
    display: flex;
    flex-direction: column;
    overflow-y: auto;
    -webkit-overflow-scrolling: touch;
  }
  .tm03-network-stage {
    height: 310px;
    min-height: 300px;
    flex: none;
    overflow: hidden;
  }
  .tm03-scale-center {
    top: 30%;
    transform: translate(-50%, -50%) scale(0.76);
  }
  .tm03-scale-label {
    font-size: 10.5px;
    padding: 1px 6px;
  }
  .tm03-oct-node {
    gap: 2px;
  }
  .tm03-oct-frame {
    width: 50px;
    height: 50px;
    padding: 2.5px;
  }
  .tm03-oct-title-tag {
    font-size: 10px;
    padding: 2px 2px;
    letter-spacing: 0.04em;
  }
  .tm03-extra-roster {
    left: 6px;
    right: 6px;
    bottom: 4px;
    gap: 4px;
    flex-wrap: nowrap;
    overflow-x: auto;
  }
  .tm03-extra-pill {
    font-size: 11px;
    padding: 2px 7px;
    white-space: nowrap;
    flex-shrink: 0;
  }
  .tm03-book-col {
    height: auto;
    flex: none;
    padding: 8px 10px calc(12px + env(safe-area-inset-bottom, 0px));
  }
  .tm03-stitched-book {
    overflow-y: visible;
    border-right-width: 12px;
    padding: 12px;
    gap: 8px;
  }
  .tm03-book-head {
    font-size: 17px;
  }
  .tm03-hero-portrait {
    width: 92px;
    height: 108px;
  }
  .tm03-wood-btn {
    font-size: 12.5px;
    padding: 7px 5px;
    letter-spacing: 0.08em;
  }
}

@media (max-height: 540px) {
  .tm03-header {
    height: 38px;
    min-height: 38px;
    padding: 0 10px;
    flex-wrap: nowrap;
    gap: 8px;
  }
  .tm03-title-scroll {
    padding: 2px 12px;
    font-size: 14px;
    letter-spacing: 0.1em;
  }
  .tm03-exam-btn {
    padding: 3px 9px;
    font-size: 11.5px;
    letter-spacing: 0.06em;
  }
  .tm03-body {
    display: grid;
    grid-template-columns: 56% 44%;
    overflow: hidden;
  }
  .tm03-network-stage {
    height: 100%;
    min-height: 0;
    flex: initial;
    overflow: hidden;
  }
  .tm03-scale-center {
    top: 16%;
    transform: translate(-50%, -50%) scale(0.68);
  }
  .tm03-oct-frame {
    width: 52px;
    height: 52px;
    padding: 2.5px;
  }
  .tm03-oct-title-tag {
    font-size: 10.5px;
    padding: 3px 2px;
    letter-spacing: 0.05em;
  }
  .tm03-extra-roster {
    left: 6px;
    right: 6px;
    bottom: 4px;
    gap: 4px;
    flex-wrap: nowrap;
    overflow-x: auto;
  }
  .tm03-book-col {
    height: 100%;
    flex: initial;
    padding: 6px 8px 6px 4px;
  }
  .tm03-stitched-book {
    overflow-y: auto;
    -webkit-overflow-scrolling: touch;
    border-right-width: 12px;
    padding: 8px 11px;
    gap: 5px;
  }
  .tm03-book-head {
    font-size: 15px;
    padding-bottom: 4px;
  }
  .tm03-hero-portrait {
    width: 72px;
    height: 84px;
  }
  .tm03-hero-vname {
    font-size: 13px;
    max-height: 92px;
  }
  .tm03-faction-vstamp {
    font-size: 11px;
    padding: 4px 3px;
  }
  .tm03-stats-stack {
    gap: 4px;
  }
  .tm03-hook-stamp {
    padding: 3px 8px;
    font-size: 11.5px;
  }
  .tm03-btn-stack,
  .tm03-btn-grid,
  .tm03-btn-grid-3 {
    gap: 5px;
  }
  .tm03-wood-btn {
    font-size: 12px;
    padding: 5px 4px;
    letter-spacing: 0.06em;
  }
}

`;
