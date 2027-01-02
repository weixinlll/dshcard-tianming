/**
 * Layer 4a Song-Ming Luxury Chronicle & Museum Mounting Master Stylesheet (V4.5 Helium Edition)
 * Powers 00 Imperial Gate, 01 Full-Screen Ink Map Hub, 02..10 Inner Scrolls,
 * 11 Emperor's Day (退朝燕居), and 12 AI Multi-Turn Immersive Drama Theater.
 * Features:
 * - Woven tea-dyed Xuan paper fiber texture + warm aged-edge vignette (焦边古韵内晕)
 * - Translucent obsidian-lacquer & antique-gold glass panels (黑漆琉璃描金层)
 * - Tactile carved lacquer seals, silk brocade scroll mounts & zero-sticker portrait blending
 * - Native scrollbar suppression across all antique book/bamboo/scroll containers
 */

export const CHRONICLE_CSS = `
:host {
  display: block;
  width: 100%;
  height: 100%;
  color-scheme: dark;
}
:host(:fullscreen),
:host(:-webkit-full-screen),
[data-tianming-shadow-host]:fullscreen,
[data-tianming-shadow-host]:-webkit-full-screen,
[data-tianming-lobby-host]:fullscreen,
[data-tianming-lobby-host]:-webkit-full-screen {
  width: 100vw !important;
  height: 100vh !important;
  height: 100dvh !important;
}
*, *::before, *::after {
  box-sizing: border-box;
  -webkit-tap-highlight-color: transparent;
}
button,
[role="button"],
input,
select,
textarea,
summary,
label {
  touch-action: manipulation;
}
.tm-stitched-book,
.tm-bamboo-dossier,
.tm-silk-scroll-card,
.tm-modal-scroll,
.tm-lobby-stage {
  -webkit-overflow-scrolling: touch;
  overscroll-behavior: contain;
}

/* Hide intrusive native Windows gray scrollbars inside antique paper/bamboo/scroll containers while preserving wheel scroll */
.tm-shell,
.tm-shell *,
.tm-stitched-book,
.tm-bamboo-dossier,
.tm-vertical-rl,
.tm-silk-scroll-card,
.tm-modal-scroll,
.tm-no-scrollbar {
  scrollbar-width: none;
  -ms-overflow-style: none;
}
.tm-shell::-webkit-scrollbar,
.tm-shell *::-webkit-scrollbar,
.tm-stitched-book::-webkit-scrollbar,
.tm-bamboo-dossier::-webkit-scrollbar,
.tm-vertical-rl::-webkit-scrollbar,
.tm-silk-scroll-card::-webkit-scrollbar,
.tm-modal-scroll::-webkit-scrollbar,
.tm-no-scrollbar::-webkit-scrollbar {
  display: none;
  width: 0;
  height: 0;
}

.tm-shell {
  --tm-obsidian: #100E0C;
  --tm-lacquer: #1B1713;
  --tm-lacquer-soft: rgba(16, 13, 10, 0.80);
  --tm-xuan: #DFD2B8;
  --tm-xuan-light: #EFE6D3;
  --tm-xuan-deep: #C5B393;
  --tm-xuan-aged: rgba(102, 72, 36, 0.25);
  --tm-celadon: #39575A;
  --tm-celadon-jade: #8AB3A3;
  --tm-celadon-deep: #21373A;
  --tm-gold: #C6A15A;
  --tm-gold-bright: #E8CB88;
  --tm-gold-dim: rgba(198, 161, 90, 0.45);
  --tm-cinnabar: #9E221B;
  --tm-cinnabar-bright: #C43026;
  --tm-ink: #1A1612;
  --tm-ink-sub: #4B4237;
  --tm-ink-muted: #736657;
  --tm-ui-font: "Microsoft YaHei UI", "PingFang SC", "Noto Sans SC", "Hiragino Sans GB", sans-serif;
  --tm-serif: "Microsoft YaHei UI", "Noto Sans SC", "PingFang SC", sans-serif;
  --tm-display: "KaiTi", "STKaiti", "LXGW WenKai", "Noto Serif SC", serif;
  --tm-kaiti: "KaiTi", "STKaiti", "LXGW WenKai", "Microsoft YaHei UI", serif;

  position: relative;
  width: 100%;
  height: 100%;
  min-height: 0;
  background: #0D0B09;
  color: var(--tm-ink);
  font-family: var(--tm-ui-font);
  font-size: 14px;
  line-height: 1.55;
  -webkit-font-smoothing: antialiased;
  text-rendering: optimizeLegibility;
  overflow: hidden;
  display: flex;
  flex-direction: column;
}
.tm-shell.tm-fullscreen {
  height: 100%;
  min-height: 0;
}

/* =====================================================================
 * 1. SHARED FULL-BLEED SCENE STAGE (00..12)
 * ===================================================================== */
.tm-scene-stage {
  position: relative;
  width: 100%;
  height: 100%;
  flex: 1;
  min-height: 0;
  overflow: hidden;
  background:
    radial-gradient(ellipse at 52% 45%, #E7DCC5 0%, #D2C3A7 58%, #A9997F 100%);
  user-select: none;
}
.tm-scene-stage.tm-tone-dark {
  background:
    radial-gradient(ellipse at 50% 42%, #241F19 0%, #14110E 68%, #0A0907 100%);
  color: #F2E7D3;
}
.tm-scene-bg {
  position: absolute;
  inset: 0;
  width: 100%;
  height: 100%;
  object-fit: cover;
  object-position: center;
  pointer-events: none;
  z-index: 0;
}
.tm-scene-vignette {
  position: absolute;
  inset: 0;
  pointer-events: none;
  z-index: 1;
  background:
    radial-gradient(ellipse at center, transparent 54%, rgba(12, 10, 8, 0.42) 100%);
}
.tm-scene-content {
  position: relative;
  z-index: 2;
  width: 100%;
  height: 100%;
}

/* =====================================================================
 * 2. SHARED MUSEUM SURFACES: LACQUER GLASS & WOVEN XUAN SILK MOUNTING
 * ===================================================================== */
.tm-lacquer-glass {
  position: relative;
  background:
    linear-gradient(180deg, rgba(255, 232, 186, 0.06) 0%, transparent 22%),
    linear-gradient(155deg, rgba(22, 18, 14, 0.84) 0%, rgba(13, 11, 9, 0.88) 100%);
  backdrop-filter: blur(10px) saturate(1.12);
  -webkit-backdrop-filter: blur(10px) saturate(1.12);
  color: #F3E8D4;
  border: 1px solid rgba(206, 170, 98, 0.54);
  box-shadow:
    inset 0 1px 0 rgba(255, 238, 198, 0.16),
    inset 0 0 0 3px rgba(12, 10, 8, 0.58),
    inset 0 0 0 4px rgba(206, 170, 98, 0.18),
    0 18px 46px rgba(0, 0, 0, 0.62);
  border-radius: 3px;
}

.tm-xuan-silk-panel {
  position: relative;
  background:
    repeating-linear-gradient(0deg, rgba(114, 86, 50, 0.024) 0 1px, transparent 1px 4px),
    repeating-linear-gradient(90deg, rgba(114, 86, 50, 0.02) 0 1px, transparent 1px 6px),
    radial-gradient(ellipse at 50% 35%, rgba(255, 250, 239, 0.62) 0%, rgba(235, 222, 198, 0.25) 60%, rgba(160, 128, 84, 0.22) 100%),
    linear-gradient(180deg, #EFE5D1 0%, #DECFA9 100%);
  color: var(--tm-ink);
  border: 1.5px solid #5D4A34;
  box-shadow:
    inset 0 0 28px rgba(108, 76, 38, 0.22),
    inset 0 0 0 3px rgba(249, 243, 231, 0.72),
    inset 0 0 0 4.5px rgba(96, 74, 48, 0.34),
    0 14px 36px rgba(12, 9, 6, 0.48);
  border-radius: 2px;
}

.tm-huiwen-corners {
  position: absolute;
  inset: 0;
  pointer-events: none;
  z-index: 4;
}
.tm-huiwen-corner-svg {
  position: absolute;
  display: block;
  pointer-events: none;
}

/* Silk Portrait Mount — Zero-sticker warm-candlelight fusion frame */
.tm-silk-portrait-mount {
  position: relative;
  overflow: hidden;
  background: #1B1611;
  border: 1.5px solid rgba(208, 172, 102, 0.68);
  box-shadow:
    inset 0 0 0 2px rgba(18, 14, 10, 0.82),
    0 12px 32px rgba(0, 0, 0, 0.56);
  flex: none;
}
.tm-silk-portrait-mount.variant-scroll {
  border-top: 8px solid #2A2018;
  border-bottom: 8px solid #2A2018;
  box-shadow:
    inset 0 0 0 3px rgba(164, 134, 82, 0.34),
    inset 0 0 0 4.5px rgba(32, 24, 18, 0.72),
    0 14px 34px rgba(0, 0, 0, 0.62);
}
.tm-silk-portrait-mount.variant-arch {
  border-radius: 999px 999px 6px 6px;
}
.tm-silk-portrait-mount.variant-medallion {
  border-radius: 50%;
}
.tm-silk-portrait-mount.active {
  border-color: #F2D28B;
  box-shadow:
    inset 0 0 0 2px rgba(28, 18, 12, 0.7),
    0 0 22px rgba(232, 194, 114, 0.45),
    0 14px 34px rgba(0, 0, 0, 0.64);
}
.tm-silk-portrait-img {
  width: 100%;
  height: 100%;
  object-fit: cover;
  object-position: top center;
  display: block;
  transition: transform 0.3s ease, filter 0.25s ease;
}
.tm-silk-portrait-mount.warm-candle .tm-silk-portrait-img {
  filter: brightness(0.92) contrast(1.04) sepia(0.14);
}
.tm-silk-portrait-vignette {
  position: absolute;
  inset: 0;
  pointer-events: none;
  z-index: 2;
  background:
    radial-gradient(ellipse at 50% 42%, transparent 44%, rgba(22, 16, 10, 0.42) 82%, rgba(14, 10, 7, 0.82) 100%),
    linear-gradient(180deg, rgba(18, 14, 10, 0.16) 0%, transparent 18%, transparent 74%, rgba(14, 10, 7, 0.78) 100%);
}
.tm-silk-portrait-caption {
  position: absolute;
  left: 0;
  right: 0;
  bottom: 0;
  z-index: 3;
  padding: 6px 8px;
  text-align: center;
  font-size: 12.5px;
  letter-spacing: 0.12em;
  color: #F5E7CB;
  text-shadow: 0 1px 4px rgba(0, 0, 0, 0.9);
  background: linear-gradient(180deg, transparent 0%, rgba(14, 11, 8, 0.85) 100%);
}
.tm-silk-portrait-badge {
  position: absolute;
  top: 8px;
  right: 8px;
  z-index: 4;
}

/* =====================================================================
 * 3. SHARED UPPER-LEFT PLAQUE & UPPER-RIGHT RETURN-TO-MAP SEAL (02..12)
 * ===================================================================== */
.tm-scene-plaque {
  position: absolute;
  top: 18px;
  left: 22px;
  z-index: 24;
  display: inline-flex;
  flex-direction: column;
  gap: 2px;
  padding: 9px 22px 9px 18px;
  border-radius: 3px;
  letter-spacing: 0.14em;
}
.tm-scene-plaque.dark {
  background: linear-gradient(90deg, rgba(16, 13, 10, 0.90) 0%, rgba(28, 22, 16, 0.84) 85%, rgba(28, 22, 16, 0.65) 100%);
  backdrop-filter: blur(8px);
  color: #F5E9D0;
  border: 1px solid rgba(206, 170, 98, 0.74);
  box-shadow:
    inset 0 1px 0 rgba(255, 240, 204, 0.18),
    inset 0 0 0 2px rgba(14, 12, 10, 0.7),
    inset 0 0 0 3px rgba(206, 170, 98, 0.24),
    0 10px 28px rgba(0, 0, 0, 0.55);
}
.tm-scene-plaque.light {
  background:
    repeating-linear-gradient(0deg, rgba(114, 86, 50, 0.025) 0 1px, transparent 1px 4px),
    linear-gradient(90deg, rgba(244, 236, 220, 0.95) 0%, rgba(229, 215, 190, 0.92) 100%);
  color: #1A1612;
  border: 1.5px solid #594734;
  box-shadow:
    inset 0 0 14px rgba(110, 78, 38, 0.18),
    inset 0 0 0 2px rgba(250, 244, 232, 0.78),
    0 8px 22px rgba(18, 14, 10, 0.25);
}
.tm-scene-plaque-title {
  margin: 0;
  font-family: var(--tm-display);
  font-size: clamp(18px, 1.65vw, 23px);
  font-weight: 700;
  line-height: 1.25;
}
.tm-scene-plaque-sub {
  font-size: 12px;
  opacity: 0.84;
  letter-spacing: 0.08em;
}

.tm-return-seal {
  position: absolute;
  top: 18px;
  right: 22px;
  z-index: 30;
  display: inline-flex;
  align-items: center;
  justify-content: center;
  padding: 7px 15px;
  font-family: var(--tm-serif);
  font-size: 14px;
  font-weight: 700;
  letter-spacing: 0.18em;
  color: #FCF2E2;
  background: linear-gradient(180deg, #B52C22 0%, #831913 100%);
  border: 1.5px solid #DFB975;
  box-shadow:
    inset 0 1px 0 rgba(255, 228, 198, 0.34),
    inset 0 0 0 2px rgba(92, 16, 12, 0.85),
    inset 0 0 0 3px rgba(246, 224, 188, 0.32),
    0 8px 22px rgba(0, 0, 0, 0.48);
  border-radius: 3px;
  cursor: pointer;
  transition: transform 0.15s ease, box-shadow 0.15s ease, filter 0.15s ease;
}
.tm-return-seal:hover {
  transform: translateY(-1.5px);
  filter: brightness(1.09);
  box-shadow:
    inset 0 1px 0 rgba(255, 232, 204, 0.45),
    inset 0 0 0 2px rgba(92, 16, 12, 0.85),
    inset 0 0 0 3px rgba(246, 224, 188, 0.52),
    0 10px 26px rgba(158, 34, 27, 0.58);
}
.tm-return-seal:active {
  transform: translateY(1px) scale(0.985);
}
.tm-return-seal.square-seal {
  width: 56px;
  height: 56px;
  padding: 4px;
  line-height: 1.15;
  letter-spacing: 0.08em;
  font-size: 16px;
  text-align: center;
}

/* =====================================================================
 * 4. SHARED TYPOGRAPHY, TACTILE BUTTONS & MUSEUM CONTAINERS (02..12)
 * ===================================================================== */
.tm-vertical-rl {
  writing-mode: vertical-rl;
  text-orientation: upright;
  letter-spacing: 0.16em;
}
.tm-brush-red {
  font-family: var(--tm-kaiti);
  color: var(--tm-cinnabar);
  font-weight: 700;
  text-shadow: 0 1px 1px rgba(158, 34, 27, 0.16);
}
.tm-cinnabar-tag {
  display: inline-flex;
  align-items: center;
  justify-content: center;
  padding: 2px 8px;
  background: linear-gradient(180deg, #B22920 0%, #831913 100%);
  color: #FAF0DF;
  border: 1px solid rgba(235, 206, 152, 0.5);
  box-shadow: inset 0 1px 0 rgba(255, 230, 198, 0.28), 0 2px 6px rgba(0, 0, 0, 0.28);
  border-radius: 2px;
  font-size: 11.5px;
  font-weight: 700;
  letter-spacing: 0.12em;
}
.tm-gold-badge {
  display: inline-flex;
  align-items: center;
  gap: 6px;
  padding: 4px 12px;
  background: rgba(18, 15, 11, 0.88);
  color: #EFD69F;
  border: 1px solid rgba(206, 170, 98, 0.68);
  box-shadow: inset 0 1px 0 rgba(255, 238, 198, 0.18), 0 3px 10px rgba(0, 0, 0, 0.36);
  border-radius: 999px;
  font-size: 12px;
  letter-spacing: 0.1em;
}
.tm-ai-badge {
  display: inline-flex;
  align-items: center;
  gap: 5px;
  padding: 3px 10px;
  background: linear-gradient(90deg, rgba(140, 96, 34, 0.28), rgba(198, 161, 90, 0.18));
  color: #F4DB9E;
  border: 1px solid rgba(226, 190, 116, 0.64);
  border-radius: 999px;
  font-size: 11.5px;
  letter-spacing: 0.1em;
  text-shadow: 0 1px 3px rgba(0, 0, 0, 0.65);
}

/* Museum-Grade Tactile Carved Lacquer & Timber Buttons */
.tm-lacquer-btn {
  font-family: var(--tm-serif);
  font-size: 13.5px;
  font-weight: 600;
  letter-spacing: 0.12em;
  padding: 8px 16px;
  color: #F4E7CF;
  background: linear-gradient(180deg, #322A21 0%, #191510 65%, #120F0C 100%);
  border: 1px solid rgba(204, 168, 98, 0.74);
  box-shadow:
    inset 0 1px 0 rgba(255, 236, 196, 0.24),
    inset 0 -2px 4px rgba(0, 0, 0, 0.45),
    inset 0 0 0 2px rgba(14, 12, 9, 0.72),
    0 5px 14px rgba(0, 0, 0, 0.44);
  border-radius: 3px;
  cursor: pointer;
  transition: transform 0.14s ease, border-color 0.14s ease, box-shadow 0.14s ease, background 0.14s ease;
}
.tm-lacquer-btn:hover:enabled {
  transform: translateY(-1.5px);
  border-color: #EED08B;
  background: linear-gradient(180deg, #41362A 0%, #241E17 70%, #18140F 100%);
  box-shadow:
    inset 0 1px 0 rgba(255, 242, 210, 0.34),
    inset 0 0 0 2px rgba(18, 14, 10, 0.72),
    0 7px 18px rgba(0, 0, 0, 0.52),
    0 0 14px rgba(212, 174, 100, 0.25);
}
.tm-lacquer-btn:active:enabled {
  transform: translateY(1px) scale(0.985);
}
.tm-lacquer-btn:disabled {
  opacity: 0.45;
  cursor: default;
}

.tm-crimson-btn {
  font-family: var(--tm-serif);
  font-size: 14px;
  font-weight: 700;
  letter-spacing: 0.14em;
  padding: 9px 18px;
  color: #FDF4E6;
  background: linear-gradient(180deg, #BC2E24 0%, #8A1B14 72%, #6D130E 100%);
  border: 1px solid #E3BE7A;
  box-shadow:
    inset 0 1px 0 rgba(255, 232, 200, 0.34),
    inset 0 -2px 5px rgba(56, 8, 5, 0.48),
    inset 0 0 0 2px rgba(96, 16, 12, 0.62),
    0 6px 18px rgba(114, 20, 14, 0.48);
  border-radius: 3px;
  cursor: pointer;
  transition: transform 0.14s ease, filter 0.14s ease, box-shadow 0.14s ease;
}
.tm-crimson-btn:hover:enabled {
  transform: translateY(-1.5px);
  filter: brightness(1.09);
  box-shadow:
    inset 0 1px 0 rgba(255, 238, 212, 0.42),
    inset 0 0 0 2px rgba(96, 16, 12, 0.62),
    0 8px 24px rgba(158, 34, 27, 0.56);
}
.tm-crimson-btn:active:enabled {
  transform: translateY(1px) scale(0.985);
}
.tm-crimson-btn:disabled {
  opacity: 0.45;
  cursor: default;
}

.tm-jade-btn {
  font-family: var(--tm-serif);
  font-size: 13px;
  font-weight: 700;
  letter-spacing: 0.12em;
  padding: 8px 14px;
  color: #F4EBDA;
  background: linear-gradient(180deg, #436967 0%, #253E3E 74%, #1A2D2D 100%);
  border: 1px solid #CBA864;
  box-shadow:
    inset 0 1px 0 rgba(226, 246, 238, 0.28),
    inset 0 -2px 4px rgba(12, 24, 24, 0.46),
    0 5px 14px rgba(0, 0, 0, 0.38);
  border-radius: 3px;
  cursor: pointer;
  transition: transform 0.14s ease, filter 0.14s ease;
}
.tm-jade-btn:hover:enabled {
  transform: translateY(-1.5px);
  filter: brightness(1.1);
}
.tm-jade-btn:active:enabled {
  transform: translateY(1px) scale(0.985);
}
.tm-jade-btn:disabled {
  opacity: 0.45;
  cursor: default;
}

.tm-woodblock-btn {
  font-family: var(--tm-serif);
  font-size: 13.5px;
  font-weight: 700;
  letter-spacing: 0.12em;
  padding: 8px 12px;
  color: #211B15;
  background:
    repeating-linear-gradient(0deg, rgba(114, 86, 50, 0.03) 0 1px, transparent 1px 3px),
    linear-gradient(180deg, #F5ECDA 0%, #DECBA9 100%);
  border: 1.5px solid #52412E;
  box-shadow:
    inset 0 1px 0 rgba(255, 250, 240, 0.85),
    inset 0 -1.5px 3px rgba(82, 60, 34, 0.22),
    inset 0 0 0 2.5px rgba(248, 242, 228, 0.62),
    0 3px 8px rgba(22, 16, 10, 0.18);
  border-radius: 2px;
  cursor: pointer;
  transition: transform 0.14s ease, border-color 0.14s ease, background 0.14s ease, color 0.14s ease;
}
.tm-woodblock-btn:hover:enabled {
  transform: translateY(-1px);
  border-color: var(--tm-cinnabar);
  background: linear-gradient(180deg, #FBF5E8 0%, #EBDCC0 100%);
  color: var(--tm-cinnabar);
}
.tm-woodblock-btn:active:enabled {
  transform: translateY(1px) scale(0.985);
}
.tm-woodblock-btn:disabled {
  opacity: 0.45;
  cursor: default;
}

.tm-ink-choice-btn {
  width: 100%;
  text-align: left;
  font-family: var(--tm-serif);
  font-size: 13.5px;
  letter-spacing: 0.08em;
  padding: 9px 14px;
  color: #F5EBD7;
  background: linear-gradient(90deg, rgba(20, 16, 12, 0.92) 0%, rgba(36, 29, 22, 0.86) 84%, rgba(20, 16, 12, 0.36) 100%);
  border: 1px solid rgba(204, 168, 98, 0.56);
  border-left: 3.5px solid var(--tm-gold);
  box-shadow: inset 0 1px 0 rgba(255, 238, 198, 0.12), 0 4px 12px rgba(0, 0, 0, 0.32);
  cursor: pointer;
  transition: transform 0.14s ease, border-color 0.14s ease, background 0.14s ease;
}
.tm-ink-choice-btn:hover:enabled {
  transform: translateX(4px);
  border-color: #EED08B;
  border-left-color: var(--tm-cinnabar-bright);
  background: linear-gradient(90deg, rgba(54, 24, 18, 0.94) 0%, rgba(38, 28, 20, 0.90) 86%, rgba(24, 18, 14, 0.42) 100%);
}
.tm-ink-choice-btn:active:enabled {
  transform: translateX(2px) scale(0.99);
}
.tm-ink-choice-btn:disabled {
  opacity: 0.45;
  cursor: default;
}

/* Shared Museum-Mounted Containers for Inner Scrolls (Aged Xuan Paper + Zhu-Si-Lan Vermilion Rulings + Silk Brocade + Vignette) */
.tm-stitched-book {
  position: relative;
  background:
    repeating-linear-gradient(to left, transparent 0 38px, rgba(158, 34, 27, 0.085) 38px 39px),
    repeating-linear-gradient(0deg, rgba(114, 86, 50, 0.025) 0 1px, transparent 1px 4px),
    repeating-linear-gradient(90deg, rgba(114, 86, 50, 0.02) 0 1px, transparent 1px 6px),
    radial-gradient(ellipse at 32% 24%, rgba(255, 251, 242, 0.62) 0%, rgba(236, 224, 200, 0.25) 55%, rgba(154, 120, 76, 0.22) 100%),
    linear-gradient(180deg, #F1E7D4 0%, #DCCCA9 100%);
  color: var(--tm-ink);
  border: 2px solid #2E241A;
  border-right: 15px solid #233346;
  box-shadow:
    inset 0 0 32px rgba(108, 76, 38, 0.24),
    inset 0 0 0 3px rgba(248, 240, 224, 0.78),
    inset 0 0 0 4.5px rgba(158, 34, 27, 0.34),
    0 16px 40px rgba(0, 0, 0, 0.52);
  padding: 16px 18px;
}
.tm-stitched-book.spine-left {
  border-right: 2px solid #2E241A;
  border-left: 15px solid #233346;
}

.tm-silk-scroll-card {
  position: relative;
  background:
    repeating-linear-gradient(0deg, rgba(114, 86, 50, 0.024) 0 1px, transparent 1px 4px),
    radial-gradient(ellipse at 50% 24%, rgba(255, 251, 242, 0.58) 0%, rgba(235, 221, 194, 0.22) 56%, rgba(146, 114, 72, 0.25) 100%),
    linear-gradient(180deg, #F0E6D2 0%, #D8C6A2 100%);
  color: var(--tm-ink);
  border: 2px solid #6E583D;
  border-top: 10px solid #282018;
  border-bottom: 10px solid #282018;
  box-shadow:
    inset 0 0 28px rgba(104, 72, 36, 0.24),
    inset 0 0 0 5px #C8B48B,
    inset 0 0 0 6.5px #584631,
    0 16px 38px rgba(0, 0, 0, 0.60);
  padding: 16px 16px;
}

.tm-bamboo-dossier {
  position: relative;
  background:
    repeating-linear-gradient(0deg, rgba(96, 72, 42, 0.028) 0 1px, transparent 1px 4px),
    radial-gradient(ellipse at 75% 24%, rgba(250, 243, 228, 0.48) 0%, rgba(214, 194, 160, 0.22) 60%, rgba(124, 92, 54, 0.28) 100%),
    linear-gradient(180deg, #EADCC2 0%, #D1BD9A 100%);
  color: var(--tm-ink);
  border: 1.5px solid #4A3B2B;
  border-left: 18px solid #594630;
  box-shadow:
    inset 0 0 26px rgba(84, 58, 28, 0.24),
    inset 5px 0 12px rgba(34, 24, 14, 0.28),
    0 16px 42px rgba(0, 0, 0, 0.65);
  padding: 16px 18px;
}

.tm-octagon-portrait {
  position: relative;
  width: 78px;
  height: 78px;
  padding: 3px;
  background: linear-gradient(135deg, #A3844E, #4D3C28);
  clip-path: polygon(29% 0%, 71% 0%, 100% 29%, 100% 71%, 71% 100%, 29% 100%, 0% 71%, 0% 29%);
  transition: transform 0.16s ease, filter 0.16s ease;
  cursor: pointer;
}
.tm-octagon-portrait-inner {
  width: 100%;
  height: 100%;
  background: #DFD2B9;
  clip-path: polygon(29% 0%, 71% 0%, 100% 29%, 100% 71%, 71% 100%, 29% 100%, 0% 71%, 0% 29%);
  overflow: hidden;
  display: grid;
  place-items: center;
}
.tm-octagon-portrait.active {
  background: linear-gradient(135deg, #F4D388, #B82921, #E0B563);
  transform: scale(1.09);
  filter: drop-shadow(0 0 10px rgba(224, 181, 99, 0.72));
}
.tm-portrait-img {
  width: 100%;
  height: 100%;
  object-fit: cover;
  object-position: top center;
  display: block;
}

.tm-floating-popover {
  background:
    repeating-linear-gradient(0deg, rgba(114, 86, 50, 0.025) 0 1px, transparent 1px 4px),
    radial-gradient(ellipse at 24% 20%, rgba(255, 250, 240, 0.72), rgba(235, 223, 200, 0.96) 70%);
  color: var(--tm-ink);
  border: 1.5px solid #524231;
  box-shadow:
    inset 0 0 18px rgba(108, 76, 38, 0.18),
    inset 0 0 0 2px rgba(249, 243, 231, 0.8),
    inset 0 0 0 3px rgba(92, 74, 52, 0.25),
    0 14px 36px rgba(10, 8, 6, 0.54);
  border-radius: 3px;
  padding: 12px 14px;
}

/* =====================================================================
 * 2B. FRAMELESS TRANSPARENT STAGE CHARACTER SPRITES (Galgame / Stage Quality)
 * Replaces boxed portrait frames across 04 / 07 / 08 / 11 / 12
 * ===================================================================== */
.tm-stage-sprite-layer {
  position: absolute;
  inset: 0;
  pointer-events: none;
  z-index: 6;
  overflow: hidden;
}
.tm-stage-sprite-anchor {
  position: absolute;
  bottom: 0;
  display: flex;
  flex-direction: column;
  align-items: center;
  justify-content: flex-end;
  pointer-events: none;
  transform-origin: bottom center;
  transition: transform 0.35s cubic-bezier(0.22, 1, 0.36, 1), filter 0.3s ease, opacity 0.3s ease;
}
.tm-stage-sprite-anchor.align-left {
  left: 4%;
}
.tm-stage-sprite-anchor.align-center {
  left: 50%;
  transform: translateX(-50%);
}
.tm-stage-sprite-anchor.align-right {
  right: 4%;
}
.tm-stage-sprite-img {
  display: block;
  width: auto;
  height: auto;
  max-width: 100%;
  max-height: 100%;
  object-fit: contain;
  object-position: bottom center;
  filter: drop-shadow(0 16px 28px rgba(8, 6, 4, 0.62));
  transform-origin: bottom center;
  user-select: none;
  -webkit-user-drag: none;
}
.tm-stage-sprite-img.tm-sprite-dim {
  filter: brightness(0.72) saturate(0.86) drop-shadow(0 12px 22px rgba(8, 6, 4, 0.56));
}
.tm-stage-sprite-img.tm-sprite-speaking {
  filter: drop-shadow(0 0 18px rgba(242, 206, 132, 0.42)) drop-shadow(0 18px 30px rgba(8, 6, 4, 0.68));
}
.tm-stage-sprite-img.tm-sprite-candle {
  filter: brightness(0.95) sepia(0.08) drop-shadow(0 0 22px rgba(235, 166, 92, 0.32)) drop-shadow(0 18px 30px rgba(8, 6, 4, 0.65));
}
.tm-stage-sprite-img.tm-sprite-moon {
  filter: brightness(0.94) drop-shadow(0 0 22px rgba(164, 204, 232, 0.30)) drop-shadow(0 18px 30px rgba(8, 10, 18, 0.68));
}

/* Shared Venue & Theater Classes for Screen 11 & Screen 12 */
.tm-venue-card {
  position: relative;
  text-align: left;
  padding: 13px 15px;
  background: linear-gradient(160deg, rgba(24, 19, 14, 0.80) 0%, rgba(14, 11, 9, 0.86) 100%);
  backdrop-filter: blur(8px);
  color: #F4E9D4;
  border: 1px solid rgba(206, 170, 98, 0.48);
  box-shadow: inset 0 1px 0 rgba(255, 236, 196, 0.14), 0 10px 26px rgba(0, 0, 0, 0.46);
  border-radius: 3px;
  cursor: pointer;
  transition: transform 0.16s ease, border-color 0.16s ease, box-shadow 0.16s ease;
}
.tm-venue-card:hover:enabled {
  transform: translateY(-2.5px);
  border-color: #F0D18A;
  box-shadow:
    inset 0 1px 0 rgba(255, 242, 208, 0.24),
    0 14px 32px rgba(0, 0, 0, 0.56),
    0 0 18px rgba(214, 174, 96, 0.24);
}
.tm-theater-console {
  background: linear-gradient(180deg, rgba(16, 13, 10, 0.82) 0%, rgba(11, 9, 7, 0.93) 100%);
  backdrop-filter: blur(11px) saturate(1.1);
  border-top: 1.5px solid rgba(206, 170, 98, 0.62);
  box-shadow: inset 0 1px 0 rgba(255, 238, 196, 0.18), 0 -14px 40px rgba(0, 0, 0, 0.65);
  color: #F4EAD6;
}
.tm-tone-chip {
  font-family: var(--tm-serif);
  font-size: 12px;
  letter-spacing: 0.08em;
  padding: 4px 10px;
  color: #DEC89E;
  background: rgba(28, 22, 16, 0.78);
  border: 1px solid rgba(196, 160, 90, 0.42);
  border-radius: 2px;
  cursor: pointer;
  transition: background 0.14s ease, border-color 0.14s ease, color 0.14s ease;
}
.tm-tone-chip.active,
.tm-tone-chip:hover {
  background: linear-gradient(180deg, rgba(164, 38, 28, 0.88), rgba(116, 22, 16, 0.92));
  border-color: #EBC982;
  color: #FFF6E6;
}
.tm-insight-slip {
  background: linear-gradient(155deg, rgba(26, 21, 16, 0.88), rgba(14, 11, 9, 0.92));
  backdrop-filter: blur(8px);
  color: #F0DFBB;
  border: 1px solid rgba(214, 178, 104, 0.58);
  border-left: 3px solid #D9AF5E;
  box-shadow: 0 10px 28px rgba(0, 0, 0, 0.54);
  border-radius: 3px;
  padding: 10px 13px;
}

/* =====================================================================
 * 5. 01 FULL-SCREEN QIANLI INK MAP HUB (1:1 Replica + Emperor's Day)
 * ===================================================================== */
.tm-map-hub {
  position: relative;
  width: 100%;
  height: 100%;
  overflow: hidden;
  background:
    radial-gradient(circle at 56% 48%, #B2C3B8 0%, #DFD3BC 42%, #C9BA9C 82%, #9D8F76 100%);
}
.tm-map-fallback-svg {
  position: absolute;
  inset: 0;
  width: 100%;
  height: 100%;
  z-index: 0;
  pointer-events: none;
}

/* Upper-Left Pine-Soot Status Ribbon + Circular Dynasty Seal + Young Emperor Medallion */
.tm-map-top-ribbon-wrap {
  position: absolute;
  top: 8px;
  left: 12px;
  z-index: 25;
  display: flex;
  align-items: center;
  max-width: calc(100% - 268px);
  opacity: 0.88;
  transition: opacity 0.18s ease;
}
.tm-map-top-ribbon-wrap:hover {
  opacity: 1;
}
.tm-dynasty-medallion {
  position: relative;
  z-index: 3;
  width: 46px;
  height: 46px;
  flex: none;
  border-radius: 50%;
  border: 2px solid #DFBD7B;
  background:
    radial-gradient(circle at 35% 30%, #C23328 0%, #8C1B14 70%, #63110C 100%);
  box-shadow:
    inset 0 0 0 2px rgba(90, 14, 10, 0.78),
    inset 0 0 0 3.5px rgba(244, 215, 162, 0.55),
    0 4px 14px rgba(0, 0, 0, 0.45);
  color: #FAF0DC;
  font-family: var(--tm-serif);
  font-size: 15.5px;
  font-weight: 700;
  line-height: 1.02;
  letter-spacing: 0.04em;
  display: flex;
  flex-direction: column;
  align-items: center;
  justify-content: center;
  cursor: pointer;
  transition: transform 0.16s ease, filter 0.16s ease;
}
.tm-dynasty-medallion:hover {
  transform: scale(1.06);
  filter: brightness(1.1);
}
.tm-ink-ribbon-bar {
  position: relative;
  margin-left: -16px;
  padding: 4px 36px 4px 22px;
  min-height: 36px;
  display: flex;
  align-items: center;
  flex-wrap: wrap;
  gap: 7px;
  background: linear-gradient(
    90deg,
    rgba(16, 14, 12, 0.78) 0%,
    rgba(22, 19, 15, 0.72) 78%,
    rgba(22, 19, 15, 0.46) 93%,
    rgba(22, 19, 15, 0.0) 100%
  );
  backdrop-filter: blur(5px);
  border-top: 1px solid rgba(212, 178, 112, 0.40);
  border-bottom: 1px solid rgba(212, 178, 112, 0.30);
  color: #F4EAD6;
  transition: background 0.18s ease;
}
.tm-ink-ribbon-bar:hover {
  background: linear-gradient(
    90deg,
    rgba(16, 14, 12, 0.92) 0%,
    rgba(22, 19, 15, 0.88) 78%,
    rgba(22, 19, 15, 0.62) 93%,
    rgba(22, 19, 15, 0.0) 100%
  );
}
.tm-emperor-avatar-pill {
  width: 30px;
  height: 30px;
  flex: none;
  padding: 0;
  border-radius: 50%;
  overflow: hidden;
  border: 1.5px solid #E2BE78;
  background: #1B1611;
  box-shadow: 0 2px 8px rgba(0, 0, 0, 0.55);
  cursor: pointer;
  display: grid;
  place-items: center;
  transition: transform 0.15s ease, border-color 0.15s ease;
}
.tm-emperor-avatar-pill:hover {
  transform: scale(1.1);
  border-color: #FFF0C4;
}
.tm-emperor-avatar-pill img {
  width: 100%;
  height: 100%;
  object-fit: cover;
  object-position: top center;
  display: block;
}
.tm03-oct-inner img, .tm06-portrait-ring img, .tm11-slip-avatar img,
.tm11-emperor-medallion img, .tm-emperor-avatar-pill img {
  object-position: center top;
  transform-origin: center top;
  transform: scale(1.32);
  background: radial-gradient(ellipse at top, #f2ddac, #a48051);
}
.tm-ribbon-stats {
  display: flex;
  align-items: center;
  flex-wrap: wrap;
  gap: 5px;
  font-size: clamp(12px, 0.98vw, 14px);
  letter-spacing: 0.04em;
  text-shadow: 0 1px 3px rgba(0, 0, 0, 0.72);
  cursor: pointer;
}
.tm-ribbon-dot {
  color: rgba(218, 187, 124, 0.62);
}
.tm-ribbon-era {
  color: #ECD39B;
  font-weight: 600;
}
.tm-dayphase-chip {
  display: inline-flex;
  align-items: center;
  padding: 1px 7px;
  border-radius: 2px;
  border: 1px solid rgba(218, 184, 114, 0.48);
  background: linear-gradient(180deg, rgba(168, 126, 56, 0.24), rgba(102, 74, 30, 0.26));
  color: #F3DCAA;
  font-size: 11px;
  letter-spacing: 0.06em;
  line-height: 1.38;
}
.tm-ribbon-expand-hint {
  display: inline-flex;
  align-items: center;
  gap: 2px;
  margin-left: 2px;
  padding: 1px 6px;
  border-radius: 2px;
  border: 1px solid rgba(212, 178, 112, 0.36);
  background: rgba(212, 178, 112, 0.12);
  color: #E7CE98;
  font-size: 11px;
  letter-spacing: 0.06em;
  line-height: 1.35;
  transition: background 0.14s ease, border-color 0.14s ease;
}
.tm-ribbon-stats:hover .tm-ribbon-expand-hint,
.tm-ribbon-expand-hint.open {
  background: rgba(212, 178, 112, 0.24);
  border-color: rgba(235, 204, 138, 0.72);
  color: #FFF4DC;
}
.tm-ribbon-warn {
  color: #F28A7E;
  font-weight: 700;
}
.tm-ribbon-controls {
  display: inline-flex;
  align-items: center;
  gap: 5px;
  margin-left: 4px;
}
.tm-ribbon-mini-btn,
.tm-ribbon-controls button {
  font-family: var(--tm-serif);
  font-size: 11.5px;
  letter-spacing: 0.06em;
  padding: 3px 8px;
  color: #EBD8B2;
  background: rgba(28, 24, 19, 0.78);
  border: 1px solid rgba(196, 160, 90, 0.48);
  border-radius: 2px;
  cursor: pointer;
  transition: background 0.14s ease, border-color 0.14s ease;
}
.tm-ribbon-mini-btn:hover:enabled,
.tm-ribbon-controls button:hover:enabled {
  background: rgba(58, 46, 32, 0.92);
  border-color: #E5C481;
  color: #FFF7E8;
}
.tm-ribbon-mini-btn:disabled,
.tm-ribbon-controls button:disabled {
  opacity: 0.4;
  cursor: default;
}

/* Hover / Click Fiscal, Emperor Persona & Goals Slip under Ribbon */
.tm-ribbon-slip {
  position: absolute;
  top: 62px;
  left: 34px;
  z-index: 32;
  width: 368px;
  max-width: calc(100vw - 44px);
  max-height: calc(100dvh - 76px);
  overflow-y: auto;
  -webkit-overflow-scrolling: touch;
  padding: 13px 15px;
  font-size: 12.5px;
  line-height: 1.7;
}
.tm-ribbon-slip-head {
  display: flex;
  justify-content: space-between;
  align-items: center;
  border-bottom: 1px solid rgba(196, 160, 90, 0.34);
  padding-bottom: 6px;
  margin-bottom: 8px;
  color: #ECCE8C;
  font-weight: 700;
  letter-spacing: 0.12em;
}
.tm-goal-row {
  display: flex;
  justify-content: space-between;
  align-items: center;
  gap: 8px;
  padding: 4px 0;
  border-bottom: 1px dashed rgba(196, 160, 90, 0.22);
}
.tm-goal-row:last-child {
  border-bottom: 0;
}

/* Upper-Right Six Hanging Jade-Tassel Wooden Plaques (Flush Top-Right — Zero Map Obstruction!) */
.tm-jade-plaque-rack {
  position: absolute;
  top: 0;
  right: 16px;
  z-index: 26;
  display: flex;
  align-items: flex-start;
  gap: 7px;
}
.tm-jade-plaque {
  position: relative;
  display: flex;
  flex-direction: column;
  align-items: center;
  background: transparent;
  border: 0;
  padding: 0;
  cursor: pointer;
  opacity: 0.78;
  transform-origin: top center;
  transition: transform 0.22s cubic-bezier(0.22, 1, 0.36, 1), opacity 0.18s ease;
}
.tm-jade-plaque:hover {
  opacity: 1;
  transform: rotate(-2deg) translateY(3px);
}
.tm-jade-plaque:focus-visible {
  outline: 2px solid #E5C887;
  outline-offset: 4px;
  opacity: 1;
}
.tm-jade-cord {
  width: 1.5px;
  height: 10px;
  background: linear-gradient(180deg, rgba(196, 160, 90, 0.35) 0%, #C8A560 100%);
}
.tm-jade-tablet {
  position: relative;
  width: 31px;
  min-height: 70px;
  padding: 8px 3px;
  display: flex;
  align-items: center;
  justify-content: center;
  background: linear-gradient(180deg, rgba(42, 36, 28, 0.90) 0%, rgba(21, 18, 15, 0.92) 55%, rgba(35, 30, 24, 0.90) 100%);
  backdrop-filter: blur(4px);
  border: 1.3px solid rgba(191, 155, 84, 0.85);
  border-radius: 12px / 15px;
  box-shadow:
    inset 0 1px 0 rgba(255, 236, 196, 0.20),
    inset 0 0 0 1.8px rgba(14, 12, 10, 0.74),
    inset 0 0 0 2.6px rgba(210, 176, 108, 0.26),
    0 5px 14px rgba(0, 0, 0, 0.42);
  color: #F4EAD4;
  font-family: var(--tm-serif);
  font-size: 14px;
  font-weight: 600;
  line-height: 1.2;
  writing-mode: vertical-rl;
  text-orientation: upright;
  letter-spacing: 0.18em;
  transition: border-color 0.18s ease, box-shadow 0.18s ease, color 0.18s ease, background 0.18s ease;
}
.tm-jade-plaque:hover .tm-jade-tablet {
  background: linear-gradient(180deg, #2A241C 0%, #15120F 55%, #231E18 100%);
  border-color: #F0D28D;
  color: #FFF7E4;
  box-shadow:
    inset 0 0 0 2px rgba(14, 12, 10, 0.8),
    inset 0 0 0 3px rgba(240, 210, 141, 0.55),
    0 8px 20px rgba(0, 0, 0, 0.60),
    0 0 12px rgba(196, 160, 90, 0.35);
}
.tm-jade-alert-dot {
  position: absolute;
  top: 4px;
  right: 4px;
  width: 6px;
  height: 6px;
  border-radius: 50%;
  background: #E23B2E;
  box-shadow: 0 0 7px #FF5544;
}
.tm-jade-bead {
  width: 6px;
  height: 6px;
  margin-top: 2px;
  border-radius: 50%;
  background: radial-gradient(circle at 35% 30%, #BCE0CF, #5E8B7A 75%, #2B483E 100%);
  box-shadow: 0 1px 3px rgba(0, 0, 0, 0.4);
}
.tm-jade-pendant {
  width: 8px;
  height: 15px;
  margin-top: 2px;
  border-radius: 3px 3px 5px 5px;
  background: linear-gradient(180deg, #B5D9C8 0%, #7EA897 48%, #4F7869 100%);
  border: 1px solid rgba(226, 244, 236, 0.42);
  box-shadow: 0 3px 7px rgba(0, 0, 0, 0.36);
}

/* Lower-Left Two Celadon-Jade Scrolls (Refined Compact Corner Anchor) */
.tm-map-scroll-pair {
  position: absolute;
  bottom: 14px;
  left: 16px;
  z-index: 22;
  display: flex;
  align-items: flex-end;
  gap: 10px;
}
.tm-handscroll-btn {
  position: relative;
  display: flex;
  flex-direction: column;
  align-items: center;
  background: transparent;
  border: 0;
  padding: 0;
  cursor: pointer;
  opacity: 0.80;
  transition: transform 0.18s ease, opacity 0.18s ease;
}
.tm-handscroll-btn:hover {
  opacity: 1;
  transform: translateY(-4px);
}
.tm-handscroll-roller {
  width: 38px;
  height: 9px;
  border-radius: 4px;
  background: linear-gradient(90deg, #648F7E 0%, #9DC4B4 16%, #453526 22%, #6E563F 50%, #453526 78%, #9DC4B4 84%, #577D6E 100%);
  box-shadow: 0 2px 6px rgba(0, 0, 0, 0.44);
  position: relative;
  z-index: 2;
}
.tm-handscroll-knob {
  width: 13px;
  height: 9px;
  border-radius: 50%;
  background: radial-gradient(circle at 35% 30%, #CCE9DB, #75A391 68%, #3B5D51 100%);
  box-shadow: 0 1px 4px rgba(0, 0, 0, 0.36);
}
.tm-handscroll-body {
  position: relative;
  width: 33px;
  min-height: 100px;
  margin: -2px 0;
  padding: 10px 3px;
  display: flex;
  align-items: center;
  justify-content: center;
  background: linear-gradient(90deg, #C7B89B 0%, #EFE5CF 28%, #F7EFE0 52%, #DFD1B5 82%, #B5A486 100%);
  border-left: 1px solid #6E5D47;
  border-right: 1px solid #6E5D47;
  box-shadow: 0 6px 16px rgba(0, 0, 0, 0.38);
  color: #1D1813;
  font-family: var(--tm-serif);
  font-size: 14.5px;
  font-weight: 700;
  writing-mode: vertical-rl;
  text-orientation: upright;
  letter-spacing: 0.2em;
}
.tm-handscroll-btn.has-urgent .tm-handscroll-body {
  box-shadow: 0 0 18px rgba(193, 47, 37, 0.55), 0 8px 20px rgba(0, 0, 0, 0.45);
}
.tm-scroll-count-seal {
  position: absolute;
  top: -10px;
  right: -8px;
  z-index: 4;
  min-width: 24px;
  height: 24px;
  padding: 0 5px;
  border-radius: 50%;
  background: radial-gradient(circle at 35% 30%, #D9382C, #961C15 80%);
  border: 1.5px solid #F7DFAC;
  color: #FFF6E8;
  font-size: 12px;
  font-weight: 700;
  display: grid;
  place-items: center;
  box-shadow: 0 0 12px rgba(217, 56, 44, 0.85);
  animation: tm-cinnabar-pulse 2.2s ease-in-out infinite;
}
@keyframes tm-cinnabar-pulse {
  0%, 100% { transform: scale(1); box-shadow: 0 0 8px rgba(217, 56, 44, 0.72); }
  50% { transform: scale(1.1); box-shadow: 0 0 18px rgba(242, 85, 68, 0.95); }
}
@keyframes tm-gold-breathe {
  0%, 100% { box-shadow: inset 0 1px 0 rgba(255, 240, 200, 0.35), 0 6px 18px rgba(0, 0, 0, 0.5), 0 0 10px rgba(232, 192, 108, 0.45); }
  50% { box-shadow: inset 0 1px 0 rgba(255, 244, 212, 0.52), 0 8px 22px rgba(0, 0, 0, 0.55), 0 0 22px rgba(246, 208, 122, 0.82); }
}

/* Bottom-Center Minimalist Dark-Ink Urgent Briefing Banner (Translucent Ink Whisper) */
.tm-map-urgent-wrap {
  position: absolute;
  bottom: 10px;
  left: 48%;
  transform: translateX(-50%);
  z-index: 22;
  display: flex;
  align-items: center;
  gap: 8px;
  max-width: min(680px, calc(100vw - 380px));
  opacity: 0.80;
  transition: opacity 0.18s ease;
}
.tm-map-urgent-wrap:hover {
  opacity: 1;
}
.tm-urgent-ink-banner {
  flex: 1;
  min-width: 0;
  padding: 5px 16px;
  background: linear-gradient(
    90deg,
    rgba(18, 16, 14, 0.0) 0%,
    rgba(18, 16, 14, 0.68) 8%,
    rgba(22, 19, 16, 0.72) 92%,
    rgba(18, 16, 14, 0.0) 100%
  );
  backdrop-filter: blur(4px);
  border: 0;
  color: #F4EAD6;
  font-family: var(--tm-serif);
  font-size: clamp(11.5px, 0.92vw, 13px);
  letter-spacing: 0.05em;
  text-shadow: 0 1px 4px rgba(0, 0, 0, 0.85);
  white-space: nowrap;
  overflow: hidden;
  text-overflow: ellipsis;
  cursor: pointer;
  transition: color 0.15s ease, transform 0.15s ease;
}
.tm-urgent-ink-banner:hover {
  color: #FFE4A8;
  transform: translateY(-1px);
}
.tm-encounter-seal-btn {
  flex: none;
  padding: 6px 11px;
  font-family: var(--tm-serif);
  font-size: 12px;
  font-weight: 700;
  letter-spacing: 0.1em;
  color: #F7EBD5;
  background: linear-gradient(180deg, rgba(44, 70, 68, 0.95), rgba(24, 41, 41, 0.95));
  border: 1px solid rgba(208, 176, 112, 0.74);
  border-radius: 3px;
  box-shadow: inset 0 1px 0 rgba(226, 244, 236, 0.24), 0 4px 12px rgba(0, 0, 0, 0.45);
  cursor: pointer;
  transition: transform 0.15s ease, filter 0.15s ease;
}
.tm-encounter-seal-btn:hover:enabled {
  transform: translateY(-1px);
  filter: brightness(1.15);
}
.tm-encounter-seal-btn:disabled {
  opacity: 0.45;
  cursor: default;
}

/* Lower-Right Splashed-Ink Seal Triad (退朝燕居 + 下月 + 御笔拟旨) */
.tm-map-bottom-seals {
  position: absolute;
  bottom: 14px;
  right: 16px;
  z-index: 23;
  display: flex;
  align-items: flex-end;
  gap: 8px;
}
.tm-map-ink-splash-base {
  position: absolute;
  right: -10px;
  bottom: -8px;
  width: 228px;
  height: 36px;
  background: radial-gradient(ellipse at 60% 60%, rgba(16, 14, 12, 0.56) 0%, rgba(16, 14, 12, 0.22) 56%, transparent 78%);
  transform: rotate(-4deg);
  pointer-events: none;
  z-index: -1;
}
.tm-emperor-life-seal {
  position: relative;
  width: 54px;
  height: 54px;
  padding: 3px;
  border-radius: 5px;
  background: linear-gradient(150deg, rgba(82, 57, 28, 0.86) 0%, rgba(44, 30, 16, 0.88) 62%, rgba(28, 19, 10, 0.90) 100%);
  border: 1.8px solid rgba(226, 190, 116, 0.86);
  box-shadow:
    inset 0 1px 0 rgba(255, 240, 200, 0.30),
    inset 0 0 0 1.8px rgba(24, 16, 8, 0.72),
    0 6px 16px rgba(0, 0, 0, 0.44);
  color: #FCECC7;
  font-family: var(--tm-serif);
  font-size: 14px;
  font-weight: 700;
  line-height: 1.1;
  letter-spacing: 0.1em;
  display: flex;
  flex-direction: column;
  align-items: center;
  justify-content: center;
  gap: 1px;
  cursor: pointer;
  opacity: 0.84;
  transition: transform 0.16s ease, border-color 0.16s ease, filter 0.16s ease, opacity 0.16s ease;
}
.tm-emperor-life-seal:hover:enabled {
  opacity: 1;
  transform: translateY(-3px);
  border-color: #FFF0C2;
  filter: brightness(1.12);
}
.tm-emperor-life-seal.has-scene {
  background: linear-gradient(150deg, #7A4B1E 0%, #442811 65%, #271509 100%);
  border-color: #F7D88E;
  opacity: 0.94;
  animation: tm-gold-breathe 2.4s ease-in-out infinite;
}
.tm-emperor-life-sub {
  font-size: 9.5px;
  font-weight: 600;
  color: #E7CA88;
  letter-spacing: 0.06em;
}
.tm-imperial-square-seal {
  position: relative;
  width: 60px;
  height: 60px;
  padding: 4px;
  background: linear-gradient(145deg, rgba(248, 242, 231, 0.92) 0%, rgba(231, 220, 200, 0.92) 100%);
  border: 1.8px solid #9E221B;
  border-radius: 5px;
  box-shadow:
    inset 0 0 0 2px #F6EFE2,
    inset 0 0 0 3px #A5251D,
    0 6px 18px rgba(0, 0, 0, 0.42);
  color: #9E221B;
  font-family: var(--tm-kaiti);
  font-size: 19px;
  font-weight: 700;
  line-height: 1.06;
  letter-spacing: 0.06em;
  display: grid;
  place-items: center;
  cursor: pointer;
  opacity: 0.88;
  transition: transform 0.16s ease, box-shadow 0.16s ease, opacity 0.16s ease;
}
.tm-imperial-square-seal:hover:enabled {
  opacity: 1;
  transform: translateY(-3px) scale(1.03);
  box-shadow:
    inset 0 0 0 2px #F6EFE2,
    inset 0 0 0 3.5px #C22C23,
    0 10px 24px rgba(158, 34, 27, 0.45);
}
.tm-next-month-seal {
  width: 54px;
  height: 54px;
  padding: 3px;
  border-radius: 5px;
  background: linear-gradient(155deg, rgba(50, 40, 29, 0.86) 0%, rgba(25, 20, 14, 0.88) 100%);
  border: 1.8px solid rgba(207, 169, 96, 0.84);
  box-shadow:
    inset 0 1px 0 rgba(255, 236, 196, 0.20),
    inset 0 0 0 1.8px rgba(18, 14, 10, 0.78),
    0 6px 16px rgba(0, 0, 0, 0.44);
  color: #F4E4C1;
  font-family: var(--tm-serif);
  font-size: 14px;
  font-weight: 700;
  line-height: 1.1;
  letter-spacing: 0.1em;
  display: flex;
  flex-direction: column;
  align-items: center;
  justify-content: center;
  gap: 1px;
  cursor: pointer;
  opacity: 0.84;
  transition: transform 0.16s ease, border-color 0.16s ease, filter 0.16s ease, opacity 0.16s ease;
}
.tm-next-month-seal:hover:enabled {
  opacity: 1;
  transform: translateY(-3px);
  border-color: #F4D895;
  filter: brightness(1.12);
}
.tm-next-month-seal:disabled {
  opacity: 0.55;
  cursor: default;
}
.tm-next-month-sub {
  font-size: 10px;
  font-weight: 500;
  color: #C9AE79;
  letter-spacing: 0.06em;
}

/* Interactive Cinnabar Province Seals on the Ink Map */
.tm-map-pin-layer {
  position: absolute;
  inset: 0;
  z-index: 12;
  pointer-events: none;
}
.tm-map-pin {
  position: absolute;
  transform: translate(-50%, -50%);
  pointer-events: auto;
  display: flex;
  flex-direction: column;
  align-items: center;
  gap: 2px;
  background: transparent;
  border: 0;
  padding: 2px;
  cursor: pointer;
  opacity: 0.86;
  transition: transform 0.16s ease, opacity 0.16s ease;
}
.tm-map-pin:hover,
.tm-map-pin.selected {
  opacity: 1;
  transform: translate(-50%, -53%) scale(1.1);
  z-index: 18;
}
.tm-pin-stamp {
  position: relative;
  width: 14px;
  height: 14px;
  border-radius: 2px;
  background: rgba(142, 34, 24, 0.78);
  border: 1.2px solid rgba(242, 226, 194, 0.86);
  box-shadow: 0 1px 4px rgba(24, 14, 8, 0.34);
  font-size: 0;
  line-height: 0;
  display: flex;
  align-items: center;
  justify-content: center;
}
.tm-pin-stamp::after {
  content: "";
  width: 4px;
  height: 4px;
  border-radius: 1px;
  background: #F6E6C4;
  opacity: 0.92;
}
.tm-map-pin.capital .tm-pin-stamp {
  width: 18px;
  height: 18px;
  border-radius: 50%;
  border-color: #E7C475;
  background: rgba(154, 30, 22, 0.9);
  box-shadow: 0 0 0 2px rgba(212, 168, 79, 0.45), 0 2px 6px rgba(24, 14, 8, 0.38);
}
.tm-map-pin.minor .tm-pin-stamp {
  width: 10px;
  height: 10px;
  border-radius: 2px;
  background: rgba(118, 52, 34, 0.72);
  border: 1px solid rgba(240, 224, 190, 0.82);
  box-shadow: 0 1px 3px rgba(24, 14, 8, 0.28);
}
.tm-map-pin.minor .tm-pin-stamp::after {
  width: 3px;
  height: 3px;
  background: #F4E6C8;
  opacity: 0.85;
}
.tm-map-pin.minor .tm-pin-label {
  font-size: 11.5px;
  font-weight: 600;
  letter-spacing: 0.1em;
  color: #34281B;
}
.tm-map-pin.minor:hover .tm-pin-label,
.tm-map-pin.minor.selected .tm-pin-label {
  color: #1A120A;
}
.tm-map-pin.selected .tm-pin-stamp {
  box-shadow: 0 0 0 2.5px #E8C57B, 0 2px 10px rgba(158, 34, 27, 0.56);
}
.tm-pin-label {
  font-family: var(--tm-serif);
  font-size: 13px;
  font-weight: 700;
  letter-spacing: 0.14em;
  color: #211910;
  text-shadow:
    0 0 4px rgba(244, 236, 214, 0.98),
    0 0 8px rgba(240, 228, 200, 0.92),
    0 1px 1px rgba(248, 240, 220, 1);
  white-space: nowrap;
}
.tm-pin-beacon-badge {
  position: absolute;
  top: -11px;
  right: -11px;
  pointer-events: none;
}

/* Featherweight Xuan-Paper Region Note Popover */
.tm-map-pin-popover {
  position: absolute;
  z-index: 28;
  width: 268px;
  max-width: calc(100vw - 32px);
  pointer-events: auto;
}
.tm-quick-edict-popover {
  position: absolute;
  right: 22px;
  bottom: 108px;
  z-index: 29;
  width: 356px;
  max-width: calc(100vw - 36px);
}

/* =====================================================================
 * 6. MODALS: DECREE OUTCOME, MONTHLY GAZETTE, AI DREAM & SETUP GATE
 * ===================================================================== */
.tm-guide-bar {
  display: flex; align-items: center; flex: 0 0 34px; gap: 15px; padding: 0 2%;
  max-width: 100%; min-width: 0; overflow-x: auto; -webkit-overflow-scrolling: touch;
  color: #ecd6a6; background: linear-gradient(100deg,#291910,#191310 68%,#322117);
  border-top: 1px solid #9c7949; font-size: 13px;
}
.tm-session-tools {
  position:fixed;right:2vw;bottom:46px;z-index:100000;display:flex;align-items:center;gap:12px;flex-wrap:wrap;
  max-width:min(410px,87vw);padding:16px 20px;background:#241a15;color:#f9e7c1;border:1px solid #b28d50;
  box-shadow:0 8px 40px #14090699;font:15px/1.5 var(--tm-kaiti);pointer-events:auto
}
.tm-session-tools p{width:100%;margin:0}
.tm-guide-bar .tm-session-tools button{padding:5px 10px;border:1px solid #ac8752;background:#4b2f20;color:#fae8bd}
.tm-guide-bar .tm-session-tools button:disabled{opacity:.48;cursor:default}
.tm-guide-bar strong { color: #f7d288; font: 700 16px var(--tm-kaiti); white-space: nowrap; flex-shrink: 0; }
.tm-guide-bar span {flex:1 1 auto; min-width:0; white-space:nowrap; overflow:hidden; text-overflow:ellipsis}
.tm-guide-bar button {white-space:nowrap; flex-shrink:0; font:inherit; background:none; border:none; border-left:1px solid #856543; color:#ffe5b0; cursor:pointer; padding:0 0 0 14px}
.tm-guide-bar button:hover { color: white; text-decoration:underline; }
@media(max-height:700px), (max-width:750px) {
  .tm-guide-bar {flex-basis:28px; font-size:11.5px; gap:6px; padding:0 8px;}
  .tm-guide-bar strong {display:none}
  .tm-guide-bar span {display:none}
  .tm-guide-bar button {padding-left:6px}
  .tm-guide-bar button:first-of-type {border-left:none; padding-left:0}
}
@media(max-width:640px) {
  .tm-guide-energy-note {display:none}
  .tm-guide-bar {gap:5px; font-size:11px; padding:0 6px;}
  .tm-guide-bar button {padding-left:5px}
}
.tm-guide-mixer {
  display: flex;
  flex-wrap: wrap;
  align-items: center;
  gap: 14px;
  border-top: 1px solid #b8a17c;
  padding-top: 12px;
}
.tm-guide-level {
  display: grid;
  flex: 1;
  font-size: 13px;
  gap: 6px;
}
.tm-guide-level input { width: 100%; accent-color: #96281e; }
.tm-modal-backdrop {
  position: fixed;
  inset: 0;
  z-index: 1800;
  background: rgba(10, 8, 6, 0.72);
  backdrop-filter: blur(4px);
  display: grid;
  place-items: center;
  padding: 20px;
}
.tm-modal-scroll {
  position: relative;
  width: min(568px, 94vw);
  max-height: 88vh;
  overflow-y: auto;
  background:
    repeating-linear-gradient(0deg, rgba(114, 86, 50, 0.025) 0 1px, transparent 1px 4px),
    radial-gradient(ellipse at 32% 18%, rgba(255, 251, 242, 0.72) 0%, rgba(235, 222, 196, 0.25) 56%, rgba(146, 114, 70, 0.24) 100%),
    linear-gradient(180deg, #F3E9D6 0%, #DDCBA8 100%);
  color: var(--tm-ink);
  border: 2.5px solid #2C2218;
  border-top: 10px solid #261E16;
  border-bottom: 10px solid #261E16;
  box-shadow:
    inset 0 0 32px rgba(104, 72, 36, 0.24),
    inset 0 0 0 3px #EFE5D1,
    inset 0 0 0 4.5px #4A3D2F,
    0 24px 64px rgba(0, 0, 0, 0.74);
  padding: 22px 26px;
}
.tm-modal-scroll.wide {
  width: min(860px, 95vw);
}
.tm-gazette-kpis {
  display: grid;
  grid-template-columns: repeat(auto-fit, minmax(85px, 1fr));
  gap: 5px;
}
@media (max-width: 900px) {
  .tm-gazette-kpis { grid-template-columns:repeat(4,minmax(0,1fr)); }
}
@media (max-width: 480px) {
  .tm-gazette-kpis { grid-template-columns:repeat(2,minmax(0,1fr)); }
  .tm-gazette-kpi { padding:5px; }
}
.tm05-collection { margin:4px 0; color:#633a20; font-size:13px; line-height:1.55; }
.tm05-collection summary { cursor:pointer; font-weight:bold; }
.tm05-collection p { margin:3px 0; }
.tm-gazette-kpi {
  background: rgba(255, 250, 240, 0.76);
  border: 1px solid rgba(124, 96, 58, 0.34);
  border-radius: 5px;
  padding: 7px 5px;
  display: flex;
  flex-direction: column;
  gap: 2px;
}
.tm-gazette-kpi-label {
  font-size: 11.5px;
  color: #6B563E;
}
.tm-gazette-kpi-val {
  font-size: 14px;
  font-variant-numeric: tabular-nums;
  font-weight: 700;
  color: #211810;
}
.tm-gazette-kpi-delta {
  font-size: 11.5px;
  font-weight: 600;
  color: #6A5844;
}
.tm-gazette-kpi-delta.good { color: #246840; }
.tm-gazette-kpi-delta.warn { color: #A65A16; }
.tm-gazette-kpi-delta.bad { color: #A62118; }
.tm-gazette-pulse {
  background: linear-gradient(90deg, rgba(164, 42, 30, 0.1), rgba(188, 146, 76, 0.12));
  border: 1px solid rgba(154, 44, 34, 0.34);
  border-left: 4px solid #9E241C;
  border-radius: 4px;
  padding: 10px 12px;
  display: flex;
  flex-direction: column;
  gap: 4px;
}
.tm-gazette-petition {
  width: 100%;
  flex-direction: row;
  justify-content: space-between;
  align-items: center;
  font: 15px/1.5 var(--tm-ui-font, sans-serif);
  color: #741c14;
  cursor: pointer;
  text-align: left;
}
.tm-gazette-petition span { white-space: nowrap; }
.tm-gazette-petition:hover { background: #f2dab3; }
.tm-gazette-grid {
  display: grid;
  grid-template-columns: repeat(2, minmax(0, 1fr));
  gap: 10px;
}
@media (max-width: 700px) {
  .tm-gazette-grid {
    grid-template-columns: 1fr;
  }
}
.tm-gazette-sec {
  background: rgba(255, 251, 242, 0.66);
  border: 1px solid rgba(128, 100, 62, 0.32);
  border-radius: 5px;
  padding: 10px 12px;
  display: flex;
  flex-direction: column;
  gap: 6px;
}
.tm-gazette-sec-head {
  display: flex;
  align-items: center;
  justify-content: space-between;
  gap: 8px;
  border-bottom: 1px dashed rgba(128, 100, 62, 0.32);
  padding-bottom: 5px;
  font-size: 13px;
  font-weight: 700;
  color: #2E2014;
}
.tm-gazette-link {
  margin-inline-start: 0.45em;
  white-space: nowrap;
  cursor: pointer;
  color: #8c231a;
  font: inherit;
  background: transparent;
  border: 0;
  padding: 3px;
}
.tm-gazette-link:hover { text-decoration: underline; }
.tm-gazette-sec-badge {
  margin-left: auto;
  font-size: 11px;
  font-weight: 600;
  padding: 1px 7px;
  border-radius: 10px;
  background: rgba(138, 104, 52, 0.14);
  color: #6B4922;
}
.tm-gazette-sec ul {
  margin: 0;
  padding-left: 16px;
  display: flex;
  flex-direction: column;
  gap: 4px;
  font-size: 12.5px;
  line-height: 1.55;
  color: #2B2118;
}
.tm-modal-header {
  display: flex;
  justify-content: space-between;
  align-items: flex-start;
  gap: 14px;
  border-bottom: 2px solid #2E251C;
  padding-bottom: 10px;
  margin-bottom: 14px;
}
.tm-modal-title {
  margin: 0;
  font-family: var(--tm-display);
  font-size: 22px;
  letter-spacing: 0.14em;
  color: var(--tm-ink);
}
.tm-modal-sub {
  font-size: 12.5px;
  color: var(--tm-ink-sub);
  letter-spacing: 0.06em;
  margin-top: 4px;
}

/* Floating non-blocking Toast / Error Pills (bottom-left whisper pill — zero overlap with titlebar/headers) */
.tm-toast-float {
  position: fixed;
  bottom: 18px;
  left: 20px;
  z-index: 95;
  display: inline-flex;
  align-items: center;
  gap: 8px;
  padding: 7px 14px;
  background: rgba(18, 15, 12, 0.90);
  backdrop-filter: blur(6px);
  color: #F4E8D0;
  border: 1px solid rgba(206, 170, 98, 0.62);
  border-left: 3px solid var(--tm-gold);
  border-radius: 3px;
  box-shadow: 0 6px 18px rgba(0, 0, 0, 0.48);
  font-family: var(--tm-ui-font);
  font-size: 13px;
  line-height: 1.35;
  letter-spacing: 0.04em;
  max-width: min(520px, 78vw);
  white-space: nowrap;
  overflow: hidden;
  text-overflow: ellipsis;
  pointer-events: none;
}
.tm-toast-float.error {
  top: 62px;
  bottom: auto;
  left: 50%;
  transform: translateX(-50%);
  border-left: 1px solid #E07B6F;
  background: rgba(68, 18, 14, 0.95);
  border-color: #E07B6F;
  border-radius: 999px;
  color: #FCECE9;
  pointer-events: auto;
}

/* 00 Setup Imperial Gate (水墨卷轴开国门扉 — Museum Silk Brocade Edition) */
.tm-lobby-stage {
  position: relative;
  width: 100%;
  height: 100%;
  display: flex;
  flex-direction: column;
  align-items: center;
  justify-content: center;
  padding: 26px 24px;
  overflow-y: auto;
}
.tm-lobby-win-controls {
  position: absolute;
  top: 14px;
  right: 18px;
  z-index: 32;
  display: flex;
  align-items: center;
  gap: 8px;
}
.tm-lobby-win-controls .tm-return-seal {
  position: relative;
  top: auto;
  right: auto;
  padding: 4px 12px;
  font-size: 12.5px;
  letter-spacing: 0.12em;
}
.tm-lobby-veil {
  position: absolute;
  inset: 0;
  z-index: 1;
  background:
    radial-gradient(ellipse at 50% 24%, rgba(196, 148, 72, 0.16) 0%, transparent 48%),
    radial-gradient(ellipse at 50% 40%, rgba(18, 15, 12, 0.48) 0%, rgba(10, 8, 6, 0.86) 100%);
  pointer-events: none;
}
.tm-lobby-inner {
  position: relative;
  z-index: 2;
  width: min(1180px, 100%);
  display: flex;
  flex-direction: column;
  align-items: center;
  gap: 20px;
}
.tm-lobby-brand {
  text-align: center;
  color: #F7EDDA;
}
.tm-lobby-title {
  margin: 0;
  font-family: var(--tm-display);
  font-size: clamp(34px, 4vw, 48px);
  letter-spacing: 0.36em;
  text-shadow: 0 4px 24px rgba(0, 0, 0, 0.85), 0 0 28px rgba(212, 170, 96, 0.25);
}
.tm-lobby-divider {
  width: 240px;
  height: 1px;
  margin: 10px auto 8px;
  background: linear-gradient(90deg, transparent 0%, rgba(224, 188, 114, 0.82) 50%, transparent 100%);
}
.tm-lobby-tagline {
  margin: 0;
  font-size: 14px;
  letter-spacing: 0.24em;
  color: #E3CD9E;
}
.tm-lobby-scrolls {
  width: 100%;
  display: grid;
  grid-template-columns: repeat(2, minmax(0, 1fr));
  gap: 26px;
  align-items: stretch;
}
.tm-lobby-choice-guide {
  margin:0; text-align:center; color:#faedce; font-size:15px;
  text-shadow:0 1px 5px #190e03;
}
.tm-lobby-scrolls.history { grid-template-columns:repeat(4,minmax(0,1fr)); }
.tm-lobby-scrolls.custom { grid-template-columns:minmax(0,490px); justify-content:center; }
.tm-lobby-stage { justify-content:safe center; }
.tm-lobby-stage .tm-lobby-inner { margin:14px auto; flex-shrink:0; gap:16px; }
.tm-lobby-card.tm-history-card { gap:8px; text-align:center; padding:19px 20px; }
.tm-history-card img { height:clamp(120px,26vh,265px); width:100%; object-fit:contain;
  filter:drop-shadow(0 8px 9px #42220d44); mask-image:linear-gradient(black 82%,transparent); }
.tm-history-card .tm-lobby-card-h3 { margin:0; letter-spacing:.12em; font-size:27px; }
.tm-history-card p { margin:0; text-align:left; flex:1; font-size:15px; line-height:1.65; }
.tm-history-card small { color:#714324; letter-spacing:.15em; }
.tm-history-card .tm-crimson-btn { width:100%; padding:10px; font-size:17px; }
@media(max-height:760px) {
  .tm-lobby-stage .tm-lobby-inner { gap:10px; margin:6px auto; }
  .tm-lobby-brand .tm-lobby-title { font-size:34px; }
  .tm-lobby-card.tm-history-card { padding:14px 18px; gap:5px; }
  .tm-history-card img { height:clamp(95px,22vh,159px); }
}
@media(max-width:1010px) {
  .tm-lobby-scrolls.history {grid-template-columns:repeat(2,minmax(0,1fr)); max-width:770px;}
  .tm-history-card img {height:125px;}
}
@media(max-width:630px) {
  .tm-lobby-scrolls.history {grid-template-columns:1fr; max-width:465px;}
  .tm-lobby-card.tm-history-card { display:grid; grid-template-columns:30% 1fr; gap:6px; text-align:left; }
  .tm-history-card img { grid-column:1;grid-row:1/6; height:160px; }
  .tm-history-card p { font-size:14px; }
  .tm-history-card .tm-lobby-card-kicker { letter-spacing:.04em; }
}
.tm-lobby-scroll-shell {
  position: relative;
  display: flex;
  flex-direction: column;
}
.tm-lobby-roller-bar {
  height: 12px;
  margin: 0 -10px;
  border-radius: 6px;
  background: linear-gradient(
    90deg,
    #4E7466 0%,
    #95BEB0 6%,
    #2E2218 9%,
    #5A4330 50%,
    #2E2218 91%,
    #95BEB0 94%,
    #4E7466 100%
  );
  box-shadow: 0 4px 12px rgba(0, 0, 0, 0.56);
  position: relative;
  z-index: 3;
}
.tm-lobby-card {
  position: relative;
  flex: 1;
  display: flex;
  flex-direction: column;
  justify-content: space-between;
  gap: 14px;
  padding: 22px 24px;
  border-top: 0;
  border-bottom: 0;
}
.tm-lobby-card-kicker {
  font-size: 12px;
  letter-spacing: 0.18em;
  color: var(--tm-cinnabar);
  font-weight: 700;
}
.tm-lobby-card-h3 {
  margin: 4px 0 0;
  font-family: var(--tm-display);
  font-size: 22px;
  letter-spacing: 0.14em;
}
.tm-lobby-form-grid {
  display: grid;
  grid-template-columns: repeat(2, minmax(0, 1fr));
  gap: 10px;
}
.tm-field label {
  display: block;
  font-size: 12px;
  color: var(--tm-ink-sub);
  margin-bottom: 4px;
  letter-spacing: 0.06em;
}
.tm-field input,
.tm-field select {
  width: 100%;
  padding: 7px 10px;
  font-family: var(--tm-serif);
  font-size: 13.5px;
  background: rgba(251, 246, 235, 0.88);
  color: var(--tm-ink);
  border: 1px solid #675540;
  border-radius: 2px;
  outline: none;
  box-shadow: inset 0 1px 3px rgba(52, 38, 22, 0.12);
}
.tm-field input:focus,
.tm-field select:focus {
  border-color: var(--tm-cinnabar);
  background: #FBF6EC;
}

/* =====================================================================
 * 7. COMPATIBILITY CLASSES (Shared helpers across 02..10)
 * ===================================================================== */
.tm-scroll-card {
  background:
    repeating-linear-gradient(0deg, rgba(114, 86, 50, 0.022) 0 1px, transparent 1px 4px),
    linear-gradient(180deg, rgba(244, 236, 220, 0.95), rgba(224, 210, 184, 0.92));
  border: 1px solid #524333;
  box-shadow:
    inset 0 0 16px rgba(108, 76, 38, 0.15),
    inset 0 0 0 2px rgba(248, 242, 228, 0.78),
    0 6px 18px rgba(0, 0, 0, 0.2);
  padding: 13px 15px;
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
.tm-whisper-slip {
  margin: 8px 0;
  padding: 8px 12px;
  background: linear-gradient(90deg, #1E1915, #2B231C);
  color: #ECDAC0;
  border-left: 3px solid var(--tm-gold);
  box-shadow: inset 0 1px 0 rgba(255, 234, 192, 0.08);
  font-size: 12.5px;
  line-height: 1.65;
  letter-spacing: 0.04em;
}
.tm-rescript-quote {
  font-family: var(--tm-kaiti);
  color: var(--tm-cinnabar);
  font-size: 14.5px;
  line-height: 1.65;
  padding: 6px 10px;
  border-left: 3px solid var(--tm-cinnabar);
  background: rgba(158, 34, 27, 0.075);
  margin: 6px 0;
}
.tm-brush-textarea {
  width: 100%;
  min-height: 68px;
  padding: 9px 11px;
  font-family: var(--tm-kaiti);
  font-size: 14.5px;
  line-height: 1.55;
  color: var(--tm-cinnabar);
  background: #F6EFE2;
  border: 1px solid #63513E;
  box-shadow: inset 0 1px 4px rgba(56, 40, 22, 0.12);
  resize: vertical;
  outline: none;
}
.tm-brush-textarea:focus {
  border-color: var(--tm-cinnabar);
}
.tm-btn {
  font-family: var(--tm-serif);
  font-size: 13px;
  letter-spacing: 0.09em;
  padding: 7px 13px;
  background: linear-gradient(180deg, #F0E6D3 0%, #DFD0B4 100%);
  color: var(--tm-ink);
  border: 1px solid #4A3D2F;
  box-shadow: inset 0 1px 0 rgba(255, 250, 240, 0.72), 0 2px 5px rgba(24, 18, 12, 0.14);
  cursor: pointer;
  transition: background 0.14s ease, border-color 0.14s ease;
}
.tm-btn:hover:enabled {
  background: linear-gradient(180deg, #F8F1E3 0%, #E9DBC0 100%);
  border-color: var(--tm-cinnabar);
}
.tm-btn:disabled {
  opacity: 0.45;
  cursor: default;
}
.tm-btn-cinnabar {
  background: linear-gradient(180deg, #B22A21 0%, #871B15 100%);
  color: #F8F0E3;
  border: 1px solid #5D100C;
  font-weight: 700;
}
.tm-btn-gold {
  background: linear-gradient(180deg, #CCA85E 0%, #9E7C3B 100%);
  color: #18140F;
  border: 1px solid #6D5322;
  font-weight: 700;
}
.tm-inkbar-wrap {
  display: flex;
  align-items: center;
  gap: 8px;
  font-size: 12px;
}
.tm-inkbar-bg {
  flex: 1;
  height: 9px;
  background: rgba(42, 36, 29, 0.15);
  border-left: 2px solid #2A241D;
  position: relative;
  overflow: hidden;
}
.tm-inkbar-fill {
  height: 100%;
  background: linear-gradient(90deg, #1E1B18 0%, #3A5659 75%, rgba(58, 86, 89, 0.55) 100%);
  clip-path: polygon(0 0, 100% 14%, 98% 86%, 0 100%);
  transition: width 0.25s ease;
}
.tm-inkbar-fill.cinnabar {
  background: linear-gradient(90deg, #7C1712 0%, #B42B22 80%, rgba(180, 43, 34, 0.55) 100%);
}
.tm-receipt-box {
  margin-top: 8px;
  padding: 8px 10px;
  background: rgba(58, 86, 89, 0.12);
  border: 1px solid var(--tm-celadon);
  font-size: 12.5px;
}

/* =====================================================================
 * 8. RESPONSIVE SCALING (1280x720 ~ 1920x1080 & Narrow Viewports)
 * ===================================================================== */
@media (max-width: 1120px) {
  .tm-jade-plaque-rack {
    right: 12px;
    gap: 6px;
  }
  .tm-jade-tablet {
    width: 31px;
    min-height: 78px;
    font-size: 14px;
  }
  .tm-map-urgent-wrap {
    max-width: calc(100vw - 380px);
  }
}
@media (max-width: 900px), (hover: none) and (pointer: coarse) {
  .tm-lacquer-glass,
  .tm-scene-plaque.dark,
  .tm-venue-card,
  .tm-theater-console,
  .tm-insight-slip,
  .tm-ink-ribbon-bar,
  .tm-jade-tablet,
  .tm-urgent-ink-banner,
  .tm-modal-backdrop,
  .tm-toast-float {
    backdrop-filter: none !important;
    -webkit-backdrop-filter: none !important;
  }
  .tm-lacquer-glass,
  .tm-toast-float {
    background: rgba(18, 14, 10, 0.95);
  }
  .tm-modal-backdrop {
    background: rgba(8, 6, 5, 0.82);
  }
  .tm-portrait-cutout,
  .tm-hero-cutout {
    filter: drop-shadow(0 8px 16px rgba(0, 0, 0, 0.55));
  }
}
@media (max-width: 860px) {
  .tm-shell,
  .tm-shell.tm-fullscreen {
    height: 100%;
    min-height: 0;
    overflow: hidden;
  }
  .tm-scene-plaque {
    top: 8px;
    left: 8px;
    padding: 5px 11px;
    max-width: calc(100vw - 112px);
    letter-spacing: 0.08em;
  }
  .tm-scene-plaque-title {
    font-size: 16px;
  }
  .tm-scene-plaque-sub {
    font-size: 11px;
  }
  .tm-return-seal {
    top: 8px;
    right: 8px;
    padding: 5px 10px;
    font-size: 12px;
    letter-spacing: 0.08em;
  }
  .tm-return-seal.square-seal {
    width: 42px;
    height: 42px;
    font-size: 13px;
  }
  .tm-toast-float {
    left: 8px;
    right: 8px;
    bottom: max(8px, env(safe-area-inset-bottom, 8px));
    max-width: calc(100vw - 16px);
    white-space: normal;
    font-size: 12px;
    padding: 6px 10px;
  }
  .tm-lobby-stage {
    padding: 46px 12px calc(16px + env(safe-area-inset-bottom, 0px));
  }
  .tm-lobby-win-controls {
    top: 8px;
    right: 10px;
    gap: 6px;
  }
  .tm-lobby-scrolls {
    grid-template-columns: 1fr;
  }
  .tm-map-top-ribbon-wrap {
    top: 6px;
    left: 8px;
    max-width: calc(100% - 102px);
  }
  .tm-dynasty-medallion {
    width: 38px;
    height: 38px;
    font-size: 13px;
  }
  .tm-ink-ribbon-bar {
    flex-wrap: nowrap;
    overflow-x: auto;
    -webkit-overflow-scrolling: touch;
    max-width: calc(100% - 22px);
    min-height: 30px;
    padding: 3px 10px 3px 18px;
    gap: 5px;
  }
  .tm-emperor-avatar-pill {
    width: 24px;
    height: 24px;
  }
  .tm-ribbon-stats {
    flex-wrap: nowrap;
    white-space: nowrap;
    font-size: 11px;
    gap: 4px;
  }
  .tm-ribbon-controls {
    flex-shrink: 0;
  }
  .tm-jade-plaque-rack {
    top: 56px;
    right: 8px;
    gap: 4px;
  }
  .tm-jade-cord {
    height: 10px;
  }
  .tm-jade-pendant {
    display: none;
  }
  .tm-map-urgent-wrap {
    left: 50%;
    bottom: 84px;
    max-width: calc(100vw - 16px);
  }
  .tm-ribbon-slip {
    top: 52px;
    left: 8px;
    width: min(350px, calc(100vw - 16px));
    max-height: calc(100dvh - 64px);
    padding: 10px 12px;
  }
  input[type="text"],
  textarea,
  select {
    font-size: 16px;
  }
}
@media (max-width: 680px) {
  .tm-modal-backdrop {
    padding: 8px;
  }
  .tm-modal-scroll {
    max-width: 96vw;
    max-height: 92dvh;
    padding: 14px 14px calc(16px + env(safe-area-inset-bottom, 0px));
  }
  .tm-lobby-form-grid {
    grid-template-columns: 1fr;
    gap: 8px;
  }
  .tm-lobby-card {
    padding: 14px 14px;
    gap: 10px;
  }
  .tm-lobby-brand .tm-lobby-title {
    font-size: 28px;
    letter-spacing: 0.22em;
  }
  .tm-lobby-tagline {
    font-size: 12.5px;
    letter-spacing: 0.12em;
  }
}
@media (max-height: 540px) {
  .tm-scene-plaque {
    top: 6px;
    left: 8px;
    padding: 4px 10px;
    max-width: calc(100vw - 108px);
    letter-spacing: 0.08em;
  }
  .tm-scene-plaque-title {
    font-size: 15px;
  }
  .tm-scene-plaque-sub {
    display: none;
  }
  .tm-return-seal {
    top: 6px;
    right: 8px;
    padding: 4px 10px;
    font-size: 12px;
    letter-spacing: 0.08em;
  }
  .tm-return-seal.square-seal {
    width: 40px;
    height: 40px;
    font-size: 12.5px;
  }
  .tm-guide-bar {
    flex: 0 0 24px;
    font-size: 11px;
    gap: 6px;
    padding: 0 10px;
  }
  .tm-modal-backdrop {
    padding: 6px;
  }
  .tm-modal-scroll {
    max-width: 96vw;
    max-height: 94dvh;
    padding: 10px 14px;
    border-top-width: 6px;
    border-bottom-width: 6px;
  }
  .tm-modal-header {
    padding-bottom: 6px;
    margin-bottom: 8px;
  }
  .tm-modal-title {
    font-size: 17px;
  }
  .tm-modal-sub {
    font-size: 11.5px;
  }
  .tm-toast-float {
    bottom: 6px;
    left: 8px;
    right: auto;
    max-width: min(460px, calc(100vw - 16px));
    padding: 4px 10px;
    font-size: 12px;
  }
  .tm-ribbon-slip {
    top: 44px;
    left: 8px;
    width: min(360px, calc(100vw - 16px));
    max-height: calc(100dvh - 52px);
    padding: 9px 11px;
    font-size: 12px;
    line-height: 1.5;
  }
  .tm-map-top-ribbon-wrap {
    top: 6px;
    left: 8px;
    max-width: calc(100% - 102px);
  }
  .tm-dynasty-medallion {
    width: 38px;
    height: 38px;
    font-size: 13px;
  }
  .tm-ink-ribbon-bar {
    flex-wrap: nowrap;
    overflow-x: auto;
    -webkit-overflow-scrolling: touch;
    max-width: calc(100% - 22px);
    min-height: 30px;
    padding: 3px 10px 3px 18px;
    gap: 5px;
  }
  .tm-emperor-avatar-pill {
    width: 24px;
    height: 24px;
  }
  .tm-ribbon-stats {
    flex-wrap: nowrap;
    white-space: nowrap;
    font-size: 11px;
    gap: 4px;
  }
  .tm-ribbon-controls {
    flex-shrink: 0;
  }
  .tm-jade-plaque-rack {
    top: 0;
    right: 8px;
    gap: 4px;
  }
  .tm-jade-cord {
    height: 6px;
  }
  .tm-jade-tablet {
    width: 26px;
    min-height: 54px;
    padding: 5px 2px;
    font-size: 12px;
  }
  .tm-jade-bead,
  .tm-jade-pendant {
    display: none;
  }
  .tm-map-scroll-pair {
    bottom: 8px;
    left: 8px;
    gap: 6px;
  }
  .tm-handscroll-body {
    width: 28px;
    min-height: 68px;
    padding: 6px 2px;
    font-size: 12px;
  }
  .tm-map-bottom-seals {
    bottom: 8px;
    right: 8px;
    gap: 6px;
  }
  .tm-map-urgent-wrap {
    bottom: 6px;
    max-width: calc(100vw - 240px);
  }
  .tm-lobby-stage {
    padding: 8px 12px 10px;
    justify-content: flex-start;
  }
  .tm-lobby-win-controls {
    top: 6px;
    right: 10px;
    gap: 5px;
  }
  .tm-lobby-stage .tm-lobby-inner {
    gap: 6px;
    margin: 2px auto;
  }
  .tm-lobby-brand .tm-lobby-title {
    font-size: 24px;
    letter-spacing: 0.22em;
  }
  .tm-lobby-divider {
    width: 150px;
    margin: 4px auto 3px;
  }
  .tm-lobby-tagline {
    font-size: 11.5px;
    letter-spacing: 0.14em;
  }
  .tm-lobby-choice-guide {
    font-size: 12px;
  }
  .tm-lobby-scrolls.history {
    grid-template-columns: repeat(4, minmax(0, 1fr));
    max-width: 100%;
    gap: 8px;
  }
  .tm-lobby-roller-bar {
    height: 6px;
    margin: 0 -4px;
  }
  .tm-lobby-card.tm-history-card {
    display: flex;
    flex-direction: column;
    text-align: center;
    padding: 7px 8px;
    gap: 3px;
  }
  .tm-history-card img {
    grid-column: auto;
    grid-row: auto;
    height: 76px;
  }
  .tm-history-card .tm-lobby-card-kicker {
    font-size: 10.5px;
    letter-spacing: 0.06em;
  }
  .tm-history-card .tm-lobby-card-h3 {
    font-size: 16px;
  }
  .tm-history-card p {
    font-size: 11.5px;
    line-height: 1.38;
    display: -webkit-box;
    -webkit-line-clamp: 3;
    -webkit-box-orient: vertical;
    overflow: hidden;
  }
  .tm-history-card small {
    font-size: 10.5px;
    letter-spacing: 0.04em;
  }
  .tm-history-card .tm-crimson-btn {
    padding: 5px 6px;
    font-size: 12.5px;
    letter-spacing: 0.06em;
  }
  .tm-lobby-card {
    padding: 10px 14px;
    gap: 8px;
  }
  .tm-lobby-form-grid {
    grid-template-columns: repeat(2, minmax(0, 1fr));
    gap: 6px;
  }
  .tm-field input,
  .tm-field select {
    padding: 5px 8px;
    font-size: 13px;
  }
}
@media (prefers-reduced-motion: reduce) {
  *, *::before, *::after {
    animation: none !important;
    transition: none !important;
  }
}
`;
