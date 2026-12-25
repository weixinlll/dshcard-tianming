/**
 * Layer 4a Song-Ming Luxury Chronicle & Ink-Wash Stylesheet (V4 Polished Museum Edition)
 * Tea-dyed Xuan silk, double woodblock borders, black fishtails, concertina vermilion-ruled memorials,
 * three-scroll court debate, rosewood abacus sliders, dry-brush ink strokes, and weathered cinnabar seals.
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
    radial-gradient(ellipse at 50% 8%, rgba(58, 86, 89, 0.25), transparent 65%),
    linear-gradient(180deg, #171512 0%, #0F0E0C 100%);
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
  background: linear-gradient(90deg, #181512 0%, #231F19 50%, #181512 100%);
  border: 1px solid rgba(184, 149, 79, 0.6);
  box-shadow: inset 0 0 0 2px #12100E, inset 0 0 0 3px rgba(184, 149, 79, 0.25), 0 8px 24px rgba(0, 0, 0, 0.48);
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
  color: #F3E9D7;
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
  color: #E87066;
}
.tm-metric-val.gold {
  color: #E2C383;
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
  background: linear-gradient(180deg, #D5C7AC 0%, #C5B495 100%);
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
  background: linear-gradient(180deg, #F3EAD9 0%, #DFD3BC 100%);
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
  min-height: 550px;
  background:
    radial-gradient(circle at 18% 22%, rgba(255, 250, 240, 0.38), transparent 55%),
    radial-gradient(circle at 82% 78%, rgba(164, 142, 108, 0.24), transparent 50%),
    var(--tm-xuan);
  border: 3px solid #2A241D;
  box-shadow:
    inset 0 0 0 3px var(--tm-xuan),
    inset 0 0 0 4px #2A241D,
    0 14px 38px rgba(0, 0, 0, 0.62);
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
  grid-template-columns: minmax(0, 1.38fr) minmax(300px, 0.95fr);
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
  background: linear-gradient(180deg, rgba(240, 231, 214, 0.94), rgba(222, 209, 185, 0.9));
  border: 1px solid #4A3F32;
  box-shadow: inset 0 0 0 2px rgba(240, 231, 214, 0.82), inset 0 0 0 3px rgba(74, 63, 50, 0.24);
  padding: 13px 15px;
}
/* Concertina Vermilion-Ruled Memorial Card (朱丝栏经折装奏本) */
.tm-memorial-folio {
  background:
    repeating-linear-gradient(90deg, transparent 0 36px, rgba(158, 34, 27, 0.11) 36px 37px),
    linear-gradient(180deg, #EFE6D5 0%, #E1D4BB 100%);
  border: 1px solid #5B3A2E;
  border-top: 4px solid #2A211B;
  box-shadow: inset 0 0 0 2px rgba(245, 238, 224, 0.7), 0 4px 14px rgba(28, 22, 16, 0.12);
  padding: 14px 16px;
}
.tm-whisper-slip {
  margin: 8px 0;
  padding: 7px 11px;
  background: linear-gradient(90deg, #211D19, #2B241E);
  color: #E6D5B8;
  border-left: 3px solid var(--tm-gold);
  font-size: 12.5px;
  line-height: 1.65;
  letter-spacing: 0.04em;
}
.tm-whisper-locked {
  margin: 6px 0;
  padding: 5px 10px;
  background: rgba(42, 36, 29, 0.07);
  border-left: 2px dashed #7D6F5D;
  color: var(--tm-ink-muted);
  font-size: 12px;
}

/* Three-Scroll Golden Hall Debate Layout (皇极门三立轴争鸣) */
.tm-debate-scrolls {
  display: grid;
  grid-template-columns: repeat(3, minmax(0, 1fr));
  gap: 10px;
  margin: 10px 0;
}
.tm-hanging-scroll {
  background: linear-gradient(180deg, #F1E8D7 0%, #DFD1B6 100%);
  border: 1px solid #534636;
  border-top: 6px solid #3A5659;
  border-bottom: 5px solid #2B241C;
  padding: 11px 12px;
  display: flex;
  flex-direction: column;
  gap: 6px;
  box-shadow: 0 5px 14px rgba(0, 0, 0, 0.14);
}
.tm-stance-seal {
  display: inline-block;
  align-self: flex-start;
  padding: 2px 7px;
  background: var(--tm-cinnabar);
  color: #F8EFE2;
  font-size: 11px;
  font-weight: 700;
  letter-spacing: 0.12em;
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
  letter-spacing: 0.09em;
  padding: 7px 13px;
  background: #EAE0CC;
  color: var(--tm-ink);
  border: 1px solid #3B3227;
  cursor: pointer;
  transition: background 0.15s ease, color 0.15s ease, border-color 0.15s ease;
}
.tm-btn:hover:enabled {
  background: #F5EDDF;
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
  background: linear-gradient(180deg, #C13229 0%, #9B211A 100%);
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
  background: rgba(158, 34, 27, 0.065);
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
  min-height: 500px;
  background:
    radial-gradient(circle at 55% 38%, rgba(241, 233, 217, 0.97), rgba(209, 194, 166, 0.95)),
    var(--tm-xuan);
  border: 1px solid #3D3327;
  overflow: hidden;
  display: grid;
  grid-template-columns: minmax(0, 1fr) 320px;
}
.tm-map-canvas-box {
  position: relative;
  min-height: 490px;
  display: flex;
  flex-direction: column;
}
.tm-map-layer-pills {
  position: absolute;
  top: 12px;
  right: 14px;
  z-index: 2;
  display: flex;
  gap: 6px;
  background: rgba(25, 22, 18, 0.82);
  padding: 5px 7px;
  border: 1px solid rgba(184, 149, 79, 0.55);
}
.tm-map-pill {
  font-family: var(--tm-serif);
  font-size: 12px;
  letter-spacing: 0.08em;
  padding: 4px 10px;
  background: transparent;
  color: #DFD3BC;
  border: 1px solid transparent;
  cursor: pointer;
}
.tm-map-pill.active {
  background: var(--tm-cinnabar);
  color: #FAF2E6;
  border-color: #E3C283;
  font-weight: 700;
}
.tm-map-svg {
  width: 100%;
  height: 100%;
  min-height: 490px;
  display: block;
  user-select: none;
}
.tm-map-drawer {
  border-left: 2px solid #2A241D;
  background: linear-gradient(180deg, rgba(236, 226, 208, 0.97), rgba(217, 204, 180, 0.97));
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
  stroke-width: 3.2px;
}
@keyframes tm-canal-flow {
  to { stroke-dashoffset: -30; }
}
.tm-canal-animated {
  animation: tm-canal-flow 2.4s linear infinite;
}
@keyframes tm-beacon-pulse {
  0% { opacity: 0.85; r: 16; }
  100% { opacity: 0; r: 34; }
}
.tm-beacon-wave {
  animation: tm-beacon-pulse 1.9s ease-out infinite;
}

/* Status Toast / Imperial Seal Feedback Ribbon */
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
.tm-toast-ribbon {
  display: flex;
  align-items: center;
  justify-content: space-between;
  gap: 12px;
  padding: 6px 14px;
  background: linear-gradient(90deg, #241F19, #31271D, #241F19);
  border: 1px solid rgba(184, 149, 79, 0.6);
  color: #F0E3CA;
  font-size: 12.5px;
  letter-spacing: 0.08em;
}
.tm-receipt-box {
  margin-top: 8px;
  padding: 9px 12px;
  background: rgba(58, 86, 89, 0.11);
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

@media (max-width: 960px) {
  .tm-workspace-grid,
  .tm-map-stage,
  .tm-setup-wrap,
  .tm-debate-scrolls {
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
