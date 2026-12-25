/**
 * Layer 4a Song-Ming Luxury Chronicle & Ink-Wash Stylesheet
 * Tea-dyed Xuan silk, double woodblock borders, black fishtails, rosewood abacus sliders,
 * dry-brush ink strokes, and weathered cinnabar seals. Zero generic dark-RPG boxes.
 */

export const CHRONICLE_CSS = `
:host {
  display: block;
  width: 100%;
  height: 100%;
  color-scheme: light;
}
*, *::before, *::after {
  box-sizing: border-box;
}
.tm-shell {
  --tm-obsidian: #12110F;
  --tm-lacquer: #1C1915;
  --tm-xuan: #DFD3BC;
  --tm-xuan-light: #EBE1CE;
  --tm-xuan-deep: #CFC0A3;
  --tm-celadon: #3A5659;
  --tm-celadon-deep: #22373A;
  --tm-gold: #B8954F;
  --tm-cinnabar: #9E221B;
  --tm-cinnabar-bright: #B82921;
  --tm-ink: #1A1714;
  --tm-ink-sub: #4A4238;
  --tm-ink-muted: #726759;
  --tm-serif: "Huiwen-mincho", "Zhuque Fangsong", "Noto Serif SC", "Songti SC", "STSong", "SimSun", serif;
  --tm-kaiti: "LXGW WenKai", "STKaiti", "Kaiti SC", "KaiTi", serif;

  position: relative;
  min-height: calc(100vh - 24px);
  width: 100%;
  background:
    radial-gradient(ellipse at 50% 10%, rgba(58, 86, 89, 0.22), transparent 65%),
    linear-gradient(180deg, #171512 0%, #100F0D 100%);
  color: var(--tm-ink);
  font-family: var(--tm-serif);
  padding: 12px 14px;
  display: flex;
  flex-direction: column;
  gap: 10px;
  overflow: hidden;
}
.tm-shell.tm-fullscreen {
  min-height: 100vh;
  padding: 10px 14px;
}

/* Imperial Lacquer & Gold-Leaf Top Header */
.tm-topbar {
  display: flex;
  align-items: center;
  justify-content: space-between;
  flex-wrap: wrap;
  gap: 12px;
  padding: 10px 18px;
  background: linear-gradient(90deg, #191613 0%, #221E19 50%, #191613 100%);
  border: 1px solid rgba(184, 149, 79, 0.55);
  box-shadow: inset 0 0 0 2px #12100E, inset 0 0 0 3px rgba(184, 149, 79, 0.24), 0 8px 24px rgba(0, 0, 0, 0.45);
  color: var(--tm-xuan-light);
}
.tm-era-plaque {
  display: flex;
  align-items: center;
  gap: 12px;
}
.tm-era-title {
  font-size: 21px;
  font-weight: 700;
  letter-spacing: 0.16em;
  color: #F2E8D5;
}
.tm-era-sub {
  font-size: 12px;
  letter-spacing: 0.1em;
  color: #C9B99B;
}
.tm-metrics-strip {
  display: flex;
  align-items: center;
  flex-wrap: wrap;
  gap: 16px;
}
.tm-metric {
  display: flex;
  flex-direction: column;
  padding-right: 14px;
  border-right: 1px solid rgba(184, 149, 79, 0.25);
}
.tm-metric:last-child {
  border-right: 0;
  padding-right: 0;
}
.tm-metric-label {
  font-size: 11px;
  letter-spacing: 0.12em;
  color: #B7A78A;
}
.tm-metric-val {
  font-size: 15px;
  font-weight: 600;
  color: #EFE4CE;
  letter-spacing: 0.04em;
}
.tm-metric-val.cinnabar {
  color: #E56B61;
}
.tm-metric-val.gold {
  color: #DEC081;
}

.tm-top-actions {
  display: flex;
  align-items: center;
  gap: 8px;
}

/* Ten-Screen Bamboo/Woodblock Tab Strip */
.tm-nav {
  display: flex;
  align-items: stretch;
  gap: 4px;
  overflow-x: auto;
  padding-bottom: 2px;
  scrollbar-width: thin;
}
.tm-nav-tab {
  position: relative;
  flex: 1 0 auto;
  min-width: 84px;
  padding: 7px 12px;
  background: linear-gradient(180deg, #D5C7AC 0%, #C6B698 100%);
  color: var(--tm-ink);
  border: 1px solid #5C4F3D;
  border-bottom: 2px solid #2C251D;
  font-family: var(--tm-serif);
  font-size: 13px;
  letter-spacing: 0.12em;
  cursor: pointer;
  transition: transform 0.14s ease, background 0.14s ease;
  display: flex;
  align-items: center;
  justify-content: center;
  gap: 6px;
}
.tm-nav-tab:hover {
  background: linear-gradient(180deg, #EAE0CC 0%, #D9CCB3 100%);
}
.tm-nav-tab[aria-selected="true"] {
  background: linear-gradient(180deg, #F1E8D6 0%, #DFD3BC 100%);
  color: var(--tm-cinnabar);
  font-weight: 700;
  border-color: var(--tm-cinnabar);
  box-shadow: inset 0 2px 0 var(--tm-cinnabar);
  transform: translateY(-1px);
}
.tm-badge {
  display: inline-grid;
  place-items: center;
  min-width: 17px;
  height: 17px;
  padding: 0 4px;
  font-size: 11px;
  background: var(--tm-cinnabar);
  color: #F7EFE2;
  border-radius: 2px;
  letter-spacing: 0;
}

/* Song-Ming Woodblock Double-Border Folio Sheet (四周双边 + 黑鱼尾版心) */
.tm-folio {
  position: relative;
  flex: 1;
  min-height: 540px;
  background:
    radial-gradient(circle at 18% 22%, rgba(255, 250, 240, 0.35), transparent 55%),
    radial-gradient(circle at 82% 78%, rgba(164, 142, 108, 0.22), transparent 50%),
    var(--tm-xuan);
  border: 3px solid #2A241D;
  box-shadow:
    inset 0 0 0 3px var(--tm-xuan),
    inset 0 0 0 4px #2A241D,
    0 14px 38px rgba(0, 0, 0, 0.6);
  padding: 16px 20px;
  display: flex;
  flex-direction: column;
  overflow: hidden;
}
.tm-folio-header {
  display: flex;
  align-items: center;
  justify-content: space-between;
  gap: 12px;
  padding-bottom: 10px;
  margin-bottom: 14px;
  border-bottom: 2px solid #2A241D;
  position: relative;
}
.tm-folio-header::after {
  content: "";
  position: absolute;
  left: 0;
  right: 0;
  bottom: -5px;
  border-bottom: 1px solid rgba(42, 36, 29, 0.55);
}
.tm-fishtail-title {
  display: flex;
  align-items: center;
  gap: 10px;
}
.tm-fishtail-mark {
  display: inline-block;
  width: 14px;
  height: 22px;
  background: #231E18;
  clip-path: polygon(0 0, 100% 0, 100% 100%, 50% 68%, 0 100%);
}
.tm-folio-h2 {
  margin: 0;
  font-size: 20px;
  letter-spacing: 0.18em;
  color: var(--tm-ink);
}
.tm-folio-running {
  font-size: 12px;
  letter-spacing: 0.14em;
  color: var(--tm-ink-sub);
}

/* Grid & Scroll Cards */
.tm-workspace-grid {
  display: grid;
  grid-template-columns: minmax(0, 1.35fr) minmax(290px, 0.95fr);
  gap: 18px;
  flex: 1;
  min-height: 0;
}
.tm-workspace-col {
  display: flex;
  flex-direction: column;
  gap: 12px;
  overflow-y: auto;
  padding-right: 4px;
}
.tm-scroll-card {
  background: linear-gradient(180deg, rgba(238, 229, 211, 0.92), rgba(221, 208, 184, 0.88));
  border: 1px solid #4A3F32;
  box-shadow: inset 0 0 0 2px rgba(238, 229, 211, 0.8), inset 0 0 0 3px rgba(74, 63, 50, 0.25);
  padding: 13px 15px;
}
.tm-scroll-card.dark-rubbing {
  background: linear-gradient(180deg, #1E1B18, #151310);
  color: #E7DCC8;
  border-color: var(--tm-gold);
}
.tm-card-head {
  display: flex;
  align-items: baseline;
  justify-content: space-between;
  gap: 8px;
  border-bottom: 1px solid rgba(74, 63, 50, 0.35);
  padding-bottom: 6px;
  margin-bottom: 9px;
}
.tm-card-title {
  margin: 0;
  font-size: 16px;
  font-weight: 700;
  letter-spacing: 0.1em;
}
.tm-card-meta {
  font-size: 12px;
  color: var(--tm-ink-muted);
}
.dark-rubbing .tm-card-meta {
  color: #BBAE95;
}

/* Classical Buttons & Cinnabar Seal Triggers */
.tm-btn {
  font-family: var(--tm-serif);
  font-size: 13px;
  letter-spacing: 0.1em;
  padding: 7px 14px;
  background: #EAE0CC;
  color: var(--tm-ink);
  border: 1px solid #3B3227;
  cursor: pointer;
  transition: background 0.15s ease, color 0.15s ease;
}
.tm-btn:hover:enabled {
  background: #F4ECDC;
  border-color: var(--tm-cinnabar);
}
.tm-btn:disabled {
  opacity: 0.45;
  cursor: default;
}
.tm-btn-cinnabar {
  background: linear-gradient(180deg, #AB2820 0%, #871B15 100%);
  color: #F8F0E3;
  border: 1px solid #5D100C;
  box-shadow: inset 0 0 0 1px rgba(248, 224, 196, 0.28);
  font-weight: 700;
}
.tm-btn-cinnabar:hover:enabled {
  background: linear-gradient(180deg, #BE3027 0%, #992019 100%);
}
.tm-btn-gold {
  background: linear-gradient(180deg, #C7A35B 0%, #9E7C3B 100%);
  color: #18140F;
  border: 1px solid #6D5322;
  font-weight: 700;
}

/* Rosewood Abacus Slider (紫檀算珠度支拨杆) */
.tm-abacus-row {
  display: flex;
  flex-direction: column;
  gap: 5px;
  padding: 8px 0;
  border-bottom: 1px dashed rgba(74, 63, 50, 0.3);
}
.tm-abacus-label {
  display: flex;
  justify-content: space-between;
  font-size: 13px;
}
.tm-abacus-track {
  position: relative;
  display: flex;
  align-items: center;
  gap: 8px;
}
.tm-abacus-input {
  -webkit-appearance: none;
  appearance: none;
  width: 100%;
  height: 8px;
  background: linear-gradient(180deg, #2D1E16, #4A3224);
  border: 1px solid #1E130D;
  border-radius: 2px;
  outline: none;
}
.tm-abacus-input::-webkit-slider-thumb {
  -webkit-appearance: none;
  appearance: none;
  width: 18px;
  height: 24px;
  background: radial-gradient(circle at 35% 35%, #E4C580, #9B7634 70%, #523B15 100%);
  border: 1px solid #3B280C;
  clip-path: polygon(50% 0%, 100% 35%, 100% 65%, 50% 100%, 0% 65%, 0% 35%);
  cursor: grab;
}
.tm-abacus-input::-moz-range-thumb {
  width: 18px;
  height: 24px;
  background: radial-gradient(circle at 35% 35%, #E4C580, #9B7634 70%, #523B15 100%);
  border: 1px solid #3B280C;
  border-radius: 3px;
  cursor: grab;
}

/* Dry-Brush Ink Sweep Stat Bar (飞白水墨条) */
.tm-inkbar-wrap {
  display: flex;
  align-items: center;
  gap: 10px;
  font-size: 12px;
}
.tm-inkbar-bg {
  flex: 1;
  height: 10px;
  background: rgba(42, 36, 29, 0.14);
  border-left: 2px solid #2A241D;
  position: relative;
  overflow: hidden;
}
.tm-inkbar-fill {
  height: 100%;
  background: linear-gradient(90deg, #1E1B18 0%, #3A5659 75%, rgba(58, 86, 89, 0.55) 100%);
  clip-path: polygon(0 0, 100% 12%, 98% 88%, 0 100%);
  transition: width 0.25s ease;
}
.tm-inkbar-fill.cinnabar {
  background: linear-gradient(90deg, #7C1712 0%, #B42B22 80%, rgba(180, 43, 34, 0.55) 100%);
}

/* Memorial Red-Ink Rescript Typography */
.tm-rescript-quote {
  font-family: var(--tm-kaiti);
  color: var(--tm-cinnabar);
  font-size: 15px;
  line-height: 1.65;
  padding: 6px 10px;
  border-left: 3px solid var(--tm-cinnabar);
  background: rgba(158, 34, 27, 0.06);
  margin: 6px 0;
}
.tm-brush-textarea {
  width: 100%;
  min-height: 76px;
  padding: 10px 12px;
  font-family: var(--tm-kaiti);
  font-size: 15px;
  line-height: 1.6;
  color: var(--tm-cinnabar);
  background: #F2E9D8;
  border: 1px solid #5B4C3A;
  resize: vertical;
  outline: none;
}
.tm-brush-textarea:focus {
  border-color: var(--tm-cinnabar);
  box-shadow: 0 0 0 1px var(--tm-cinnabar);
}

/* Ink-Wash Full-Screen Map Canvas */
.tm-map-stage {
  position: relative;
  flex: 1;
  min-height: 490px;
  background:
    radial-gradient(circle at 60% 35%, rgba(239, 230, 212, 0.96), rgba(212, 198, 171, 0.94)),
    var(--tm-xuan);
  border: 1px solid #3D3327;
  overflow: hidden;
  display: grid;
  grid-template-columns: minmax(0, 1fr) 310px;
}
.tm-map-svg {
  width: 100%;
  height: 100%;
  min-height: 480px;
  display: block;
  user-select: none;
}
.tm-map-drawer {
  border-left: 2px solid #2A241D;
  background: linear-gradient(180deg, rgba(235, 225, 206, 0.96), rgba(217, 204, 180, 0.96));
  padding: 14px 16px;
  display: flex;
  flex-direction: column;
  gap: 10px;
  overflow-y: auto;
}
.tm-region-node {
  cursor: pointer;
}
.tm-region-node:hover .tm-region-ring {
  stroke-width: 3px;
}

/* Status Toast / Error Banner */
.tm-banner {
  display: flex;
  align-items: center;
  justify-content: space-between;
  gap: 12px;
  padding: 8px 14px;
  background: #3A1613;
  border: 1px solid #C85A50;
  color: #FAECE9;
  font-size: 13px;
}
.tm-receipt-box {
  margin-top: 8px;
  padding: 9px 12px;
  background: rgba(58, 86, 89, 0.1);
  border: 1px solid var(--tm-celadon);
  font-size: 13px;
}

/* Setup Charter Scroll */
.tm-setup-wrap {
  max-width: 960px;
  margin: 0 auto;
  width: 100%;
  display: grid;
  grid-template-columns: minmax(0, 1.3fr) 280px;
  gap: 20px;
  align-items: start;
}
.tm-field-grid {
  display: grid;
  grid-template-columns: repeat(2, minmax(0, 1fr));
  gap: 10px;
}
.tm-field label {
  display: block;
  font-size: 12px;
  color: var(--tm-ink-sub);
  margin-bottom: 4px;
}
.tm-field input, .tm-field select {
  width: 100%;
  padding: 7px 10px;
  font-family: var(--tm-serif);
  font-size: 14px;
  background: #F3EBDC;
  color: var(--tm-ink);
  border: 1px solid #594B3A;
}

@media (max-width: 920px) {
  .tm-workspace-grid,
  .tm-map-stage,
  .tm-setup-wrap {
    grid-template-columns: 1fr;
  }
  .tm-map-drawer {
    border-left: 0;
    border-top: 2px solid #2A241D;
  }
}
@media (prefers-reduced-motion: reduce) {
  *, *::before, *::after {
    animation: none !important;
    transition: none !important;
  }
}
`;
