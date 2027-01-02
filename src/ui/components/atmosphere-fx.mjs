/**
 * Layer 4a Song-Ming Tactile Micro-Interaction & Atmospheric FX Component Library
 * Zero external runtime dependencies — receives `{ React }` via dependency injection.
 * Compatible with Real React (DSH Tavern Shadow DOM), Micro-React (local dev-server), and headless Node tests
 * (strictly avoids React.useMemo / React.memo).
 *
 * Bundle safety (DSH build.mjs):
 * - Zero cross-layer imports.
 * - All top-level symbols use `ATMOSPHERE_FX_` prefix or live inside `createAtmosphereFx`.
 * - Inline `export const` / `export function` only.
 */

export const ATMOSPHERE_FX_CSS = `
/* === 1. Jade Seal Heavy Stamp & Cinnabar Splatter === */
@keyframes tm-fx-seal-slam {
  0% {
    opacity: 0;
    transform: translate(-50%, -50%) translateY(-28px) scale(2.15) rotate(-14deg);
  }
  12% {
    opacity: 0.94;
    transform: translate(-50%, -50%) translateY(3px) scale(0.93) rotate(-5deg);
  }
  19% {
    opacity: 0.9;
    transform: translate(-50%, -50%) translateY(0px) scale(1.02) rotate(-6deg);
  }
  26% {
    opacity: 0.88;
    transform: translate(-50%, -50%) translateY(0px) scale(1.0) rotate(-6deg);
  }
  46% {
    opacity: 0.86;
    transform: translate(-50%, -50%) translateY(0px) scale(1.0) rotate(-6deg);
  }
  100% {
    opacity: 0;
    transform: translate(-50%, -50%) translateY(-6px) scale(1.03) rotate(-6deg);
  }
}
@keyframes tm-fx-seal-ring {
  0% {
    opacity: 0;
    transform: translate(-50%, -50%) scale(0.7);
  }
  14% {
    opacity: 0.72;
    transform: translate(-50%, -50%) scale(0.96);
  }
  52% {
    opacity: 0;
    transform: translate(-50%, -50%) scale(1.55);
  }
  100% {
    opacity: 0;
    transform: translate(-50%, -50%) scale(1.65);
  }
}
@keyframes tm-fx-seal-splatter {
  0% {
    opacity: 0;
    transform: translate(0, 0) scale(0.4);
  }
  12% {
    opacity: 0.95;
    transform: translate(0, 0) scale(1.05);
  }
  42% {
    opacity: 0.75;
    transform: translate(var(--tm-sx, 24px), var(--tm-sy, -18px)) scale(0.9);
  }
  100% {
    opacity: 0;
    transform: translate(var(--tm-sx, 24px), var(--tm-sy, -18px)) scale(0.35);
  }
}

.tm-fx-seal-layer {
  position: fixed;
  inset: 0;
  pointer-events: none;
  z-index: 90;
  overflow: hidden;
}
.tm-fx-seal-stamp {
  position: absolute;
  left: 62%;
  top: 44%;
  pointer-events: none;
  transform-origin: center center;
  animation: tm-fx-seal-slam 1.18s cubic-bezier(0.22, 1, 0.36, 1) forwards;
  filter: drop-shadow(0 8px 18px rgba(102, 16, 12, 0.34));
}
.tm-fx-seal-ring {
  position: absolute;
  left: 62%;
  top: 44%;
  border-radius: 6px;
  border: 2px solid rgba(158, 34, 27, 0.52);
  pointer-events: none;
  animation: tm-fx-seal-ring 1.18s ease-out forwards;
}
.tm-fx-seal-dot {
  position: absolute;
  border-radius: 50%;
  background: radial-gradient(circle at 35% 35%, #C63329, #7D140E 78%);
  pointer-events: none;
  animation: tm-fx-seal-splatter 1.18s cubic-bezier(0.16, 1, 0.3, 1) forwards;
}
.tm-fx-seal-subtext {
  margin-top: 6px;
  text-align: center;
  font-family: var(--tm-ui-font, "Microsoft YaHei UI", "Noto Sans SC", sans-serif);
  font-size: 13px;
  font-weight: 700;
  letter-spacing: 0.18em;
  color: #8D1C16;
  text-shadow: 0 1px 6px rgba(246, 237, 222, 0.92);
}

/* === 2. Carved Rosewood Abacus Slider (V4 05 紫檀双铜杆算珠滑杆) === */
.tm-fx-abacus {
  display: flex;
  flex-direction: column;
  gap: 5px;
  padding: 6px 0;
  user-select: none;
}
.tm-fx-abacus-head {
  display: flex;
  align-items: baseline;
  justify-content: space-between;
  gap: 8px;
  font-family: var(--tm-ui-font, "Microsoft YaHei UI", "Noto Sans SC", sans-serif);
}
.tm-fx-abacus-title {
  font-size: 13.5px;
  font-weight: 700;
  letter-spacing: 0.1em;
  color: #211B15;
}
.tm-fx-abacus-readout {
  font-size: 12.5px;
  font-weight: 700;
  letter-spacing: 0.06em;
  color: #8C2119;
}
.tm-fx-abacus-frame {
  position: relative;
  display: flex;
  align-items: center;
  height: 36px;
  padding: 4px 10px;
  border-radius: 18px;
  background:
    linear-gradient(180deg, #543723 0%, #372214 45%, #23140B 100%);
  border: 1.5px solid #8E6E3B;
  box-shadow:
    inset 0 2px 5px rgba(0, 0, 0, 0.72),
    inset 0 -1px 2px rgba(224, 190, 122, 0.26),
    0 2px 6px rgba(26, 17, 10, 0.26);
  cursor: pointer;
  touch-action: none;
  outline: none;
}
.tm-fx-abacus-frame:focus-visible {
  box-shadow:
    inset 0 2px 5px rgba(0, 0, 0, 0.72),
    0 0 0 2px #B8954F,
    0 0 0 4px rgba(158, 34, 27, 0.45);
}
.tm-fx-abacus-frame.is-disabled {
  opacity: 0.52;
  cursor: default;
}
.tm-fx-abacus-trough {
  position: relative;
  flex: 1;
  height: 24px;
  border-radius: 12px;
  background: linear-gradient(180deg, #160E08 0%, #24170F 55%, #120B06 100%);
  box-shadow: inset 0 2px 6px rgba(0, 0, 0, 0.85);
  overflow: hidden;
}
.tm-fx-abacus-rod {
  position: absolute;
  left: 2px;
  right: 2px;
  height: 2.5px;
  background: linear-gradient(180deg, #DFBE79 0%, #9E7B3C 58%, #5D431A 100%);
  box-shadow: 0 1px 2px rgba(0, 0, 0, 0.7);
  pointer-events: none;
}
.tm-fx-abacus-rod.top { top: 6.5px; }
.tm-fx-abacus-rod.bot { bottom: 6.5px; }
.tm-fx-abacus-cap {
  width: 14px;
  height: 20px;
  flex: none;
  border-radius: 7px;
  border: 1px solid #9B783D;
  background: radial-gradient(circle at 38% 35%, #D8B46B, #7B5926 70%, #442E10 100%);
  box-shadow: inset 0 1px 2px rgba(255, 240, 200, 0.4), 0 1px 3px rgba(0, 0, 0, 0.5);
  display: grid;
  place-items: center;
  padding: 0;
  cursor: pointer;
}
.tm-fx-abacus-cap.left { margin-right: 6px; }
.tm-fx-abacus-cap.right { margin-left: 6px; }
.tm-fx-abacus-cap::after {
  content: "";
  width: 4px;
  height: 4px;
  border-radius: 50%;
  background: #2C1B0B;
}
.tm-fx-abacus-bead {
  position: absolute;
  top: 2px;
  width: 8.2%;
  min-width: 12px;
  height: 20px;
  transform: translateX(-50%);
  border-radius: 46% 46% 46% 46% / 36% 36% 36% 36%;
  transition: left 0.16s cubic-bezier(0.22, 1, 0.36, 1), transform 0.12s ease, box-shadow 0.16s ease;
  pointer-events: none;
}
.tm-fx-abacus-bead.engaged {
  background:
    radial-gradient(ellipse at 36% 28%, #F0CC88 0%, #B87236 44%, #6D3A16 84%, #3C1E0A 100%);
  border: 1px solid rgba(236, 198, 126, 0.62);
  box-shadow:
    inset 0 2px 3px rgba(255, 242, 208, 0.45),
    inset 0 -2px 3px rgba(36, 14, 4, 0.72),
    0 2px 4px rgba(0, 0, 0, 0.72);
}
.tm-fx-abacus-bead.resting {
  background:
    radial-gradient(ellipse at 36% 28%, #6D5848 0%, #382A21 48%, #1C140F 86%, #0D0907 100%);
  border: 1px solid rgba(140, 114, 86, 0.38);
  box-shadow:
    inset 0 1px 2px rgba(220, 196, 165, 0.2),
    inset 0 -2px 3px rgba(0, 0, 0, 0.8),
    0 2px 3px rgba(0, 0, 0, 0.65);
}
.tm-fx-abacus-bead.frontier {
  transform: translateX(-50%) scale(1.07);
  box-shadow:
    0 0 8px rgba(226, 182, 98, 0.55),
    inset 0 2px 3px rgba(255, 244, 212, 0.58),
    0 2px 5px rgba(0, 0, 0, 0.75);
}
.tm-fx-abacus-hint {
  font-size: 11px;
  line-height: 1.4;
  color: #6B5F4E;
}

/* === 3. Dry-Brush Ink Sweep Stat Bar (V4 03 泥金飞白 & 08 松烟飞白) === */
.tm-fx-brush-row {
  display: flex;
  align-items: center;
  gap: 10px;
  font-family: var(--tm-ui-font, "Microsoft YaHei UI", "Noto Sans SC", sans-serif);
}
.tm-fx-brush-label {
  min-width: 44px;
  font-size: 13px;
  font-weight: 700;
  letter-spacing: 0.14em;
  color: #2A231C;
  white-space: nowrap;
}
.tm-fx-brush-canvas {
  flex: 1;
  min-width: 80px;
  height: 18px;
  display: flex;
  align-items: center;
}
.tm-fx-brush-val {
  min-width: 36px;
  text-align: right;
  font-size: 14px;
  font-weight: 700;
  color: #231D17;
  font-variant-numeric: tabular-nums;
}
.tm-fx-brush-rumor {
  font-size: 11px;
  color: #7D6E5C;
  letter-spacing: 0.06em;
  margin-left: 2px;
}

/* === 4. Snowfall Overlay (V4 08 坤宁宫雪夜轻盈飘雪) === */
@keyframes tm-fx-snow-fall {
  0% {
    transform: translate3d(0, -8vh, 0);
  }
  50% {
    transform: translate3d(var(--tm-sway, 24px), 52vh, 0);
  }
  100% {
    transform: translate3d(calc(var(--tm-sway, 24px) * -0.5), 112vh, 0);
  }
}
.tm-fx-snow-layer {
  position: absolute;
  inset: 0;
  pointer-events: none;
  overflow: hidden;
  z-index: 4;
}
.tm-fx-snowflake {
  position: absolute;
  top: -12px;
  border-radius: 50%;
  background: radial-gradient(circle, rgba(255, 253, 248, 0.96) 0%, rgba(235, 242, 250, 0.65) 55%, rgba(235, 242, 250, 0) 100%);
  will-change: transform;
  animation-name: tm-fx-snow-fall;
  animation-timing-function: linear;
  animation-iteration-count: infinite;
}

/* === 5. Incense Smoke Overlay (V4 02 御案 & 07 暖阁袅袅青烟) === */
@keyframes tm-fx-incense-rise {
  0% {
    opacity: 0;
    transform: translate3d(0, 26px, 0) scaleX(0.75) scaleY(0.85);
  }
  18% {
    opacity: 0.56;
  }
  55% {
    opacity: 0.42;
    transform: translate3d(var(--tm-drift, 10px), -18px, 0) scaleX(1.12) scaleY(1.02);
  }
  100% {
    opacity: 0;
    transform: translate3d(calc(var(--tm-drift, 10px) * -0.7), -68px, 0) scaleX(1.38) scaleY(1.16);
  }
}
.tm-fx-incense-wrap {
  position: absolute;
  pointer-events: none;
  z-index: 6;
  overflow: visible;
}
.tm-fx-incense-wisp {
  transform-origin: 50% 90%;
  animation: tm-fx-incense-rise var(--tm-dur, 9.5s) ease-in-out infinite;
  animation-delay: var(--tm-delay, 0s);
}

/* === 6. Great Wall Beacon Fire Marker (V4 01 舆图 & 09 九边狼烟火苗) === */
@keyframes tm-fx-flame-flicker {
  0%, 100% {
    transform: scale(1, 1) skewX(-2deg);
  }
  28% {
    transform: scale(0.92, 1.14) skewX(3deg);
  }
  56% {
    transform: scale(1.06, 0.94) skewX(-4deg);
  }
  80% {
    transform: scale(0.96, 1.08) skewX(2deg);
  }
}
@keyframes tm-fx-smoke-plume {
  0% {
    opacity: 0;
    transform: translate(0, 2px) scale(0.6);
  }
  22% {
    opacity: 0.58;
  }
  100% {
    opacity: 0;
    transform: translate(11px, -22px) scale(1.55);
  }
}
@keyframes tm-fx-ember-pulse {
  0% {
    opacity: 0.72;
    transform: scale(0.82);
  }
  100% {
    opacity: 0;
    transform: scale(1.95);
  }
}
.tm-fx-beacon {
  pointer-events: none;
  display: inline-flex;
  align-items: center;
  justify-content: center;
}
.tm-fx-beacon-flame {
  transform-origin: 50% 82%;
  animation: tm-fx-flame-flicker 1.25s ease-in-out infinite;
}
.tm-fx-beacon-smoke-a {
  transform-origin: 50% 60%;
  animation: tm-fx-smoke-plume 2.6s ease-out infinite;
}
.tm-fx-beacon-smoke-b {
  transform-origin: 50% 60%;
  animation: tm-fx-smoke-plume 2.6s ease-out infinite;
  animation-delay: 1.3s;
}
.tm-fx-beacon-halo {
  transform-origin: 50% 72%;
  animation: tm-fx-ember-pulse 1.9s ease-out infinite;
}

/* === 7. Lantern Embers / Fireflies & Twilight Petals (退朝暮色灯火流萤/飘瓣) === */
@keyframes tm-fx-ember-drift {
  0% {
    transform: translate3d(0, 12vh, 0) scale(0.85);
    opacity: 0;
  }
  16% {
    opacity: var(--tm-op, 0.45);
  }
  52% {
    transform: translate3d(var(--tm-sway, 26px), -28vh, 0) scale(1.08);
    opacity: calc(var(--tm-op, 0.45) * 0.72);
  }
  78% {
    opacity: var(--tm-op, 0.45);
  }
  100% {
    transform: translate3d(calc(var(--tm-sway, 26px) * -0.65), -74vh, 0) scale(0.75);
    opacity: 0;
  }
}
@keyframes tm-fx-petal-glide {
  0% {
    transform: translate3d(0, -6vh, 0) rotate(0deg);
    opacity: 0;
  }
  15% {
    opacity: var(--tm-op, 0.36);
  }
  55% {
    transform: translate3d(var(--tm-sway, 34px), 46vh, 0) rotate(135deg);
    opacity: var(--tm-op, 0.36);
  }
  100% {
    transform: translate3d(calc(var(--tm-sway, 34px) * 1.45), 104vh, 0) rotate(265deg);
    opacity: 0;
  }
}
.tm-fx-embers-layer {
  position: absolute;
  inset: 0;
  pointer-events: none;
  overflow: hidden;
  z-index: 4;
}
.tm-fx-ember-mote {
  position: absolute;
  border-radius: 50%;
  background: radial-gradient(circle, rgba(255, 240, 186, 0.95) 0%, rgba(236, 174, 78, 0.65) 48%, rgba(218, 124, 42, 0) 100%);
  box-shadow: 0 0 8px rgba(242, 186, 86, 0.42);
  will-change: transform, opacity;
  animation-name: tm-fx-ember-drift;
  animation-timing-function: ease-in-out;
  animation-iteration-count: infinite;
}
.tm-fx-petal-mote {
  position: absolute;
  top: -10px;
  border-radius: 68% 32% 62% 38% / 56% 42% 58% 44%;
  background: linear-gradient(135deg, rgba(232, 162, 148, 0.85), rgba(188, 76, 68, 0.65));
  box-shadow: 0 1px 4px rgba(132, 36, 30, 0.25);
  will-change: transform, opacity;
  animation-name: tm-fx-petal-glide;
  animation-timing-function: linear;
  animation-iteration-count: infinite;
}

/* === 8. Day-Phase Imperial Atmospheric Tint Overlay (五刻十二时辰光影柔层) === */
.tm-fx-dayphase-tint {
  position: absolute;
  inset: 0;
  pointer-events: none;
  z-index: 3;
  transition: background 0.9s ease, opacity 0.8s ease;
}

/* === 9. Song-Ming Classical Huiwen Gold Frame Corners (古典回纹金角装饰) === */
.tm-fx-corners-wrap {
  position: absolute;
  inset: 0;
  pointer-events: none;
  z-index: 2;
}
.tm-fx-corner-svg {
  position: absolute;
  display: block;
  pointer-events: none;
  filter: drop-shadow(0 1px 2px rgba(0, 0, 0, 0.45));
}

/* === 10. Frameless Transparent Stage Sprite Choreography & Rim-Light Halos === */
@keyframes tm-sprite-breathe {
  0%, 100% {
    transform: translate3d(0, 0, 0) scaleY(1);
  }
  50% {
    transform: translate3d(0, -3px, 0) scaleY(1.008);
  }
}
@keyframes tm-sprite-speaking-halo {
  0%, 100% {
    opacity: 0.76;
    transform: translate(-50%, -50%) scale(1.02);
  }
  50% {
    opacity: 1;
    transform: translate(-50%, -52%) scale(1.1);
  }
}
@keyframes tm-sprite-enter {
  0% {
    opacity: 0;
    transform: translate3d(0, 18px, 0) scale(0.97);
  }
  65% {
    opacity: 0.96;
    transform: translate3d(0, -2px, 0) scale(1.003);
  }
  100% {
    opacity: 1;
    transform: translate3d(0, 0, 0) scale(1);
  }
}
@keyframes tm-sprite-halo-drift {
  0%, 100% {
    opacity: 0.68;
    transform: translate(-50%, -50%) scale(1);
  }
  50% {
    opacity: 0.92;
    transform: translate(-50%, -52%) scale(1.06);
  }
}

.tm-sprite-figure {
  position: relative;
  display: inline-flex;
  align-items: flex-end;
  justify-content: center;
  transform-origin: 50% 100%;
  pointer-events: none;
  user-select: none;
}
.tm-sprite-aura {
  position: absolute;
  left: 50%;
  top: 46%;
  width: 96%;
  height: 78%;
  border-radius: 50%;
  pointer-events: none;
  z-index: 0;
  transform: translate(-50%, -50%);
  animation: tm-sprite-halo-drift 6.4s ease-in-out infinite;
}
.tm-sprite-aura.moon {
  background: radial-gradient(ellipse at 50% 42%, rgba(188, 214, 240, 0.24) 0%, rgba(112, 148, 192, 0.1) 42%, transparent 72%);
}
.tm-sprite-aura.candle {
  background: radial-gradient(ellipse at 50% 46%, rgba(238, 148, 86, 0.28) 0%, rgba(186, 62, 46, 0.12) 44%, transparent 72%);
}
.tm-sprite-aura.court {
  background: radial-gradient(ellipse at 50% 44%, rgba(226, 192, 118, 0.2) 0%, rgba(142, 116, 68, 0.08) 44%, transparent 72%);
}
.tm-sprite-aura.ink {
  background: radial-gradient(ellipse at 50% 48%, rgba(64, 92, 96, 0.2) 0%, rgba(26, 34, 36, 0.1) 46%, transparent 74%);
}
.tm-sprite-breathe {
  animation: tm-sprite-breathe 5.2s ease-in-out infinite;
  transform-origin: 50% 100%;
  will-change: transform;
}
.tm-sprite-enter {
  animation: tm-sprite-enter 0.62s cubic-bezier(0.22, 1, 0.36, 1) both;
  transform-origin: 50% 100%;
  will-change: transform, opacity;
}
.tm-sprite-enter .tm-sprite-breathe {
  animation-delay: 0.62s;
}
.tm-sprite-figure.is-speaking .tm-sprite-aura {
  animation: tm-sprite-speaking-halo 2.6s ease-in-out infinite;
}
.tm-sprite-speaking {
  filter:
    drop-shadow(0 18px 34px rgba(0, 0, 0, 0.62))
    drop-shadow(0 0 20px rgba(236, 192, 108, 0.46))
    brightness(1.04) saturate(1.06);
}
@media (max-width: 900px), (hover: none) and (pointer: coarse) {
  .tm-sprite-speaking,
  .tm-sprite-rim-moon,
  .tm-sprite-rim-candle,
  .tm-sprite-rim-court,
  .tm-sprite-rim-ink {
    filter: drop-shadow(0 10px 18px rgba(0, 0, 0, 0.56));
  }
  .tm-sprite-dim {
    filter: brightness(0.76);
  }
  .tm-fx-ember-mote,
  .tm-fx-petal-mote,
  .tm-fx-corner-svg {
    box-shadow: none;
    filter: none;
  }
}
.tm-sprite-rim-moon {
  filter:
    drop-shadow(0 18px 34px rgba(0, 0, 0, 0.62))
    drop-shadow(-6px -2px 20px rgba(176, 208, 240, 0.32))
    drop-shadow(4px 4px 16px rgba(96, 130, 174, 0.2));
}
.tm-sprite-rim-candle {
  filter:
    drop-shadow(0 18px 34px rgba(0, 0, 0, 0.64))
    drop-shadow(6px -2px 22px rgba(242, 146, 82, 0.34))
    drop-shadow(-4px 6px 18px rgba(176, 46, 36, 0.26));
}
.tm-sprite-rim-court {
  filter:
    drop-shadow(0 18px 34px rgba(0, 0, 0, 0.6))
    drop-shadow(0 -2px 18px rgba(224, 186, 112, 0.22));
}
.tm-sprite-rim-ink {
  filter:
    drop-shadow(0 18px 36px rgba(0, 0, 0, 0.68))
    drop-shadow(0 0 14px rgba(58, 86, 89, 0.26));
}
.tm-sprite-dim {
  filter: drop-shadow(0 16px 28px rgba(0, 0, 0, 0.58)) brightness(0.76) saturate(0.86);
  opacity: 0.88;
}

@media (prefers-reduced-motion: reduce) {
  .tm-fx-seal-stamp,
  .tm-fx-seal-ring,
  .tm-fx-seal-dot,
  .tm-fx-snowflake,
  .tm-fx-incense-wisp,
  .tm-fx-beacon-flame,
  .tm-fx-beacon-smoke-a,
  .tm-fx-beacon-smoke-b,
  .tm-fx-beacon-halo,
  .tm-fx-ember-mote,
  .tm-fx-petal-mote,
  .tm-sprite-breathe,
  .tm-sprite-enter,
  .tm-sprite-speaking,
  .tm-sprite-aura {
    animation: none !important;
    transition: none !important;
  }
  .tm-fx-snowflake {
    opacity: 0.35 !important;
  }
  .tm-fx-incense-wisp {
    opacity: 0.3 !important;
  }
  .tm-fx-ember-mote {
    opacity: 0.24 !important;
  }
  .tm-fx-petal-mote {
    opacity: 0 !important;
  }
}
`;

// Pre-computed deterministic particle tables (zero Math.random() inside React render)
const ATMOSPHERE_FX_SNOWFLAKES = Object.freeze(
  Array.from({ length: 48 }, (_, i) => {
    const hashA = ((i * 73 + 19) * 37) % 1000;
    const hashB = ((i * 131 + 41) * 29) % 1000;
    const hashC = ((i * 59 + 83) * 43) % 1000;
    const plane = i < 20 ? 0 : i < 38 ? 1 : 2; // 0: far, 1: mid, 2: bokeh near
    const size = plane === 0 ? 2.2 + (hashA % 12) * 0.1 : plane === 1 ? 3.5 + (hashA % 16) * 0.1 : 5.4 + (hashA % 18) * 0.12;
    const duration = plane === 0 ? 14 + (hashB % 60) * 0.1 : plane === 1 ? 9.5 + (hashB % 45) * 0.1 : 6.4 + (hashB % 30) * 0.1;
    const sway = (i % 2 === 0 ? 1 : -1) * (plane === 0 ? 12 : plane === 1 ? 26 : 38);
    return Object.freeze({
      id: i,
      leftPct: Number(((hashA / 1000) * 98 + 1).toFixed(2)),
      delaySec: Number((-((hashC / 1000) * duration)).toFixed(2)),
      durationSec: Number(duration.toFixed(2)),
      sizePx: Number(size.toFixed(1)),
      opacity: plane === 0 ? 0.42 : plane === 1 ? 0.68 : 0.5,
      blurPx: plane === 2 ? 1.4 : 0,
      swayPx: sway,
    });
  })
);

const ATMOSPHERE_FX_SPLATTER_DOTS = Object.freeze([
  { dx: -68, dy: -56, size: 7, delay: 0 },
  { dx: 74, dy: -48, size: 6, delay: 0.01 },
  { dx: -76, dy: 42, size: 5, delay: 0.02 },
  { dx: 66, dy: 58, size: 8, delay: 0.01 },
  { dx: 12, dy: -74, size: 5, delay: 0.02 },
  { dx: -24, dy: 72, size: 6, delay: 0.015 },
  { dx: 82, dy: 4, size: 4.5, delay: 0.025 },
  { dx: -80, dy: -8, size: 5.5, delay: 0.015 },
]);

// Deterministic floating lantern fireflies & twilight blossom petals (zero Math.random in render)
const ATMOSPHERE_FX_EMBERS = Object.freeze(
  Array.from({ length: 28 }, (_, i) => {
    const hashA = ((i * 89 + 23) * 41) % 1000;
    const hashB = ((i * 149 + 31) * 37) % 1000;
    const hashC = ((i * 67 + 53) * 29) % 1000;
    const isPetal = i >= 20; // 20 warm fireflies/embers + 8 delicate twilight petals
    const size = isPetal ? 6.2 + (hashA % 22) * 0.1 : 3.2 + (hashA % 24) * 0.14;
    const duration = isPetal ? 11.5 + (hashB % 48) * 0.1 : 8.5 + (hashB % 65) * 0.1;
    const sway = (i % 2 === 0 ? 1 : -1) * (isPetal ? 32 + (hashC % 24) : 18 + (hashC % 24));
    return Object.freeze({
      id: i,
      isPetal,
      leftPct: Number(((hashA / 1000) * 94 + 3).toFixed(2)),
      topPct: isPetal ? -2 : Number((32 + (hashB / 1000) * 64).toFixed(2)),
      sizePx: Number(size.toFixed(1)),
      durationSec: Number(duration.toFixed(2)),
      delaySec: Number((-((hashC / 1000) * duration)).toFixed(2)),
      opacity: isPetal ? 0.34 : Number((0.28 + (hashC % 26) * 0.01).toFixed(2)),
      swayPx: sway,
    });
  })
);

const ATMOSPHERE_FX_DAY_PHASES = Object.freeze({
  dawn_wake: Object.freeze({
    // 卯辰 · 晨起漱盥：温润淡金曙光与青黛晨雾
    background:
      'radial-gradient(ellipse at 24% 14%, rgba(246, 206, 146, 0.16) 0%, rgba(224, 178, 128, 0.05) 42%, transparent 72%),' +
      'linear-gradient(180deg, rgba(164, 192, 198, 0.08) 0%, transparent 45%, rgba(20, 18, 16, 0.14) 100%)',
  }),
  morning_court: Object.freeze({
    // 巳时 · 早朝理政：清朗松烟天光，高对比明净
    background:
      'radial-gradient(ellipse at 50% 8%, rgba(196, 214, 212, 0.08) 0%, transparent 58%),' +
      'radial-gradient(ellipse at 50% 50%, transparent 62%, rgba(16, 14, 12, 0.14) 100%)',
  }),
  midday_rest: Object.freeze({
    // 午未 · 午膳经筵：日照雕窗清暖明琥珀光
    background:
      'radial-gradient(ellipse at 74% 16%, rgba(242, 206, 134, 0.13) 0%, rgba(224, 182, 108, 0.04) 45%, transparent 74%),' +
      'radial-gradient(ellipse at 50% 50%, transparent 64%, rgba(26, 20, 14, 0.12) 100%)',
  }),
  after_court: Object.freeze({
    // 申酉 · 退朝燕居：暖金暮色落霞斜照太液池
    background:
      'radial-gradient(ellipse at 72% 24%, rgba(238, 162, 74, 0.21) 0%, rgba(198, 112, 54, 0.08) 46%, transparent 76%),' +
      'linear-gradient(180deg, rgba(64, 34, 22, 0.12) 0%, rgba(28, 18, 12, 0.04) 48%, rgba(20, 13, 10, 0.24) 100%)',
  }),
  palace_night: Object.freeze({
    // 戌亥子 · 夜宴微服与安寝：深蓝宫闱夜色 + 暖黄烛火微光
    background:
      'radial-gradient(ellipse at 50% 66%, rgba(236, 168, 76, 0.12) 0%, rgba(176, 108, 44, 0.04) 38%, transparent 68%),' +
      'radial-gradient(ellipse at 50% 42%, rgba(18, 28, 54, 0.12) 0%, rgba(10, 18, 38, 0.36) 100%)',
  }),
});

const ATMOSPHERE_FX_DAY_PHASE_ALIASES = Object.freeze({
  dawn_wake: 'dawn_wake',
  dawn: 'dawn_wake',
  morning_court: 'morning_court',
  morning: 'morning_court',
  court: 'morning_court',
  midday_rest: 'midday_rest',
  midday: 'midday_rest',
  noon: 'midday_rest',
  after_court: 'after_court',
  dusk: 'after_court',
  twilight: 'after_court',
  evening: 'after_court',
  palace_night: 'palace_night',
  night: 'palace_night',
  midnight: 'palace_night',
});

const ATMOSPHERE_FX_BRUSH_PALETTES = Object.freeze({
  gold: Object.freeze({
    id: 'gold',
    start: '#7A581B',
    mid: '#C79F49',
    end: '#E0C37C',
    tip: '#C79F49',
    track: 'rgba(130, 102, 54, 0.18)',
  }),
  ink: Object.freeze({
    id: 'ink',
    start: '#12100E',
    mid: '#2C2721',
    end: '#4E463C',
    tip: '#3A342D',
    track: 'rgba(34, 28, 22, 0.15)',
  }),
  soot: Object.freeze({
    id: 'soot',
    start: '#12100E',
    mid: '#2C2721',
    end: '#4E463C',
    tip: '#3A342D',
    track: 'rgba(34, 28, 22, 0.15)',
  }),
  cinnabar: Object.freeze({
    id: 'cinnabar',
    start: '#6C140E',
    mid: '#A8261E',
    end: '#CE4438',
    tip: '#B42E24',
    track: 'rgba(158, 34, 27, 0.16)',
  }),
  crimson: Object.freeze({
    id: 'crimson',
    start: '#6C140E',
    mid: '#A8261E',
    end: '#CE4438',
    tip: '#B42E24',
    track: 'rgba(158, 34, 27, 0.16)',
  }),
  celadon: Object.freeze({
    id: 'celadon',
    start: '#1C3437',
    mid: '#3A5A5E',
    end: '#638A8F',
    tip: '#486C70',
    track: 'rgba(58, 86, 89, 0.17)',
  }),
  jade: Object.freeze({
    id: 'jade',
    start: '#1C3437',
    mid: '#3A5A5E',
    end: '#638A8F',
    tip: '#486C70',
    track: 'rgba(58, 86, 89, 0.17)',
  }),
});

export function createAtmosphereFx({ React } = {}) {
  if (!React || typeof React.createElement !== 'function') {
    throw new Error('createAtmosphereFx requires { React }');
  }

  const h = React.createElement;
  let uniqueSeq = 0;

  function isCompactFxDevice() {
    if (typeof window === 'undefined') return false;
    try {
      if (window.innerWidth > 0 && window.innerWidth <= 900) return true;
      if (window.matchMedia?.('(hover: none) and (pointer: coarse)')?.matches) return true;
    } catch {
      // Ignore
    }
    return false;
  }

  function AtmosphereFxStyles() {
    return h('style', { 'data-tm-atmosphere-fx': '1' }, ATMOSPHERE_FX_CSS);
  }

  /**
   * 1. Heavy Jade Imperial Seal Stamp FX (`<JadeSealStampFx activeKey text />`)
   * Slams translucent weathered cinnabar seal slightly right of center with ink splatter,
   * holds crisply, then fades gracefully after 600ms without blocking interaction.
   */
  function JadeSealStampFx({
    activeKey = null,
    text = '御览之宝',
    subtext = '',
    size = 148,
    left = '62%',
    top = '44%',
    onComplete = null,
  }) {
    const [visibleKey, setVisibleKey] = React.useState(null);
    const lastKeyRef = React.useRef(null);
    const timerRef = React.useRef(null);

    React.useEffect(() => {
      if (!activeKey) return undefined;
      if (lastKeyRef.current === activeKey) return undefined;
      lastKeyRef.current = activeKey;
      setVisibleKey(activeKey);

      if (timerRef.current) clearTimeout(timerRef.current);
      timerRef.current = setTimeout(() => {
        setVisibleKey(null);
        if (typeof onComplete === 'function') onComplete();
      }, 1220);

      return () => {
        if (timerRef.current) {
          clearTimeout(timerRef.current);
          timerRef.current = null;
        }
      };
    }, [activeKey]);

    if (!visibleKey) return null;

    const rawChars = Array.from(String(text || '御览之宝').replace(/\s+/g, '')).slice(0, 8);
    while (rawChars.length < 4) rawChars.push('宝');
    const cols = 2;
    const rows = rawChars.length > 4 ? Math.ceil(rawChars.length / 2) : 2;

    const glyphNodes = [];
    // Traditional Chinese seal reading order: right column top-to-bottom, then left column top-to-bottom
    for (let col = 0; col < cols; col++) {
      const gx = col === 0 ? 67 : 33;
      for (let row = 0; row < rows; row++) {
        const idx = col * rows + row;
        if (idx >= rawChars.length) continue;
        const gy = rows === 2 ? (row === 0 ? 41 : 78) : 26 + row * (70 / Math.max(1, rows - 1));
        glyphNodes.push(
          h(
            'text',
            {
              key: `g-${idx}`,
              x: gx,
              y: gy,
              textAnchor: 'middle',
              fill: '#F9EFE1',
              fontSize: rows > 2 ? '19' : '29',
              fontWeight: '700',
              style: { fontFamily: 'var(--tm-display, "KaiTi", "STKaiti", serif)' },
            },
            rawChars[idx]
          )
        );
      }
    }

    const filterId = `tm-fx-seal-tex-${String(visibleKey).replace(/[^a-zA-Z0-9_-]/g, '')}`;

    return h(
      'div',
      {
        key: `seal-wrap-${visibleKey}`,
        className: 'tm-fx-seal-layer',
        'aria-hidden': 'true',
      },
      h('div', {
        className: 'tm-fx-seal-ring',
        style: { left, top, width: `${size}px`, height: `${size}px` },
      }),
      ...ATMOSPHERE_FX_SPLATTER_DOTS.map((dot, idx) =>
        h('span', {
          key: `dot-${idx}`,
          className: 'tm-fx-seal-dot',
          style: {
            left,
            top,
            width: `${dot.size}px`,
            height: `${dot.size}px`,
            marginLeft: `${-dot.size / 2}px`,
            marginTop: `${-dot.size / 2}px`,
            '--tm-sx': `${dot.dx}px`,
            '--tm-sy': `${dot.dy}px`,
            animationDelay: `${dot.delay}s`,
          },
        })
      ),
      h(
        'div',
        {
          className: 'tm-fx-seal-stamp',
          style: { left, top },
        },
        h(
          'svg',
          {
            width: size,
            height: size,
            viewBox: '0 0 100 100',
            style: { display: 'block', opacity: 0.9 },
          },
          h(
            'defs',
            null,
            h(
              'filter',
              { id: filterId, x: '-12%', y: '-12%', width: '124%', height: '124%' },
              h('feTurbulence', { type: 'fractalNoise', baseFrequency: '0.16', numOctaves: '2', seed: '9', result: 'grain' }),
              h('feDisplacementMap', { in: 'SourceGraphic', in2: 'grain', scale: '2.4', xChannelSelector: 'R', yChannelSelector: 'G' })
            )
          ),
          h(
            'g',
            { filter: `url(#${filterId})` },
            h('rect', {
              x: 3,
              y: 3,
              width: 94,
              height: 94,
              rx: 5,
              fill: '#A2221B',
              stroke: '#70120D',
              strokeWidth: 3.2,
            }),
            h('rect', {
              x: 10,
              y: 10,
              width: 80,
              height: 80,
              rx: 2,
              fill: 'none',
              stroke: '#F9EFE1',
              strokeWidth: 2.2,
            }),
            h('line', {
              x1: 50,
              y1: 14,
              x2: 50,
              y2: 86,
              stroke: 'rgba(249, 239, 225, 0.32)',
              strokeWidth: 1,
            }),
            ...glyphNodes
          )
        ),
        subtext ? h('div', { className: 'tm-fx-seal-subtext' }, subtext) : null
      )
    );
  }

  /**
   * 2. Carved Rosewood 10-Bead Abacus Slider (`<CarvedAbacusSlider ... />`)
   * 1:1 tactile replica of V4 Concept Art 05: rosewood frame, gilded bronze end-caps,
   * twin brass rods, 10 sculpted amber/ebony beads with physical gap, click & drag support,
   * crisp `'abacus'` sound callback on every bead shift, zero extra confirm buttons.
   */
  function CarvedAbacusSlider({
    label = '',
    value = 50,
    hint = '',
    disabled = false,
    onCommit = null,
    onSlideSound = null,
    onChange = null,
    min = 0,
    max = 100,
    step = 10,
    unit = '',
    compact = false,
  }) {
    const safeMin = Number.isFinite(Number(min)) ? Number(min) : 0;
    const safeMax = Number.isFinite(Number(max)) && Number(max) > safeMin ? Number(max) : 100;
    const beadCount = 10;

    const clampValue = v => {
      const n = Number(v);
      if (!Number.isFinite(n)) return safeMin;
      return Math.max(safeMin, Math.min(safeMax, n));
    };

    const [draft, setDraft] = React.useState(() => clampValue(value));
    const [dragging, setDragging] = React.useState(false);
    const troughRef = React.useRef(null);
    const draftRef = React.useRef(clampValue(value));
    const lastSoundBeadRef = React.useRef(Math.round(((clampValue(value) - safeMin) / (safeMax - safeMin)) * beadCount));

    React.useEffect(() => {
      if (!dragging) {
        const synced = clampValue(value);
        setDraft(synced);
        draftRef.current = synced;
        lastSoundBeadRef.current = Math.round(((synced - safeMin) / (safeMax - safeMin)) * beadCount);
      }
    }, [value, dragging, safeMin, safeMax]);

    const ratio = (draft - safeMin) / Math.max(1, safeMax - safeMin);
    const activeBeads = Math.max(0, Math.min(beadCount, Math.round(ratio * beadCount)));

    function beadIndexToValue(count) {
      const clampedCount = Math.max(0, Math.min(beadCount, count));
      const raw = safeMin + (clampedCount / beadCount) * (safeMax - safeMin);
      if (step && step > 0) {
        return clampValue(Math.round(raw / step) * step);
      }
      return clampValue(Math.round(raw));
    }

    function applyBeadCount(nextCount, { commitNow = false } = {}) {
      if (disabled) return;
      const clampedCount = Math.max(0, Math.min(beadCount, nextCount));
      const nextVal = beadIndexToValue(clampedCount);
      const beadChanged = clampedCount !== lastSoundBeadRef.current;

      if (beadChanged) {
        lastSoundBeadRef.current = clampedCount;
        if (typeof onSlideSound === 'function') {
          onSlideSound(nextVal);
        }
      }

      if (nextVal !== draftRef.current) {
        draftRef.current = nextVal;
        setDraft(nextVal);
        if (typeof onChange === 'function') {
          onChange(nextVal);
        }
      }

      if (commitNow && typeof onCommit === 'function' && nextVal !== clampValue(value)) {
        onCommit(nextVal);
      }
    }

    function clientXToBeadCount(clientX, rect) {
      if (!rect || rect.width <= 0) return activeBeads;
      const rel = (clientX - rect.left) / rect.width;
      if (rel <= 0.04) return 0;
      if (rel >= 0.96) return beadCount;
      return Math.max(0, Math.min(beadCount, Math.round(rel * beadCount)));
    }

    function getBeadCenterPct(idx, count) {
      const beadSpacingPct = 7.8;
      const leftEdgePct = 6.2;
      const rightEdgePct = 93.8;
      return idx < count
        ? leftEdgePct + idx * beadSpacingPct
        : rightEdgePct - (beadCount - 1 - idx) * beadSpacingPct;
    }

    function clientXToClickBeadCount(clientX, rect, currentCount) {
      if (!rect || rect.width <= 0) return currentCount;
      const relPct = ((clientX - rect.left) / rect.width) * 100;
      // Check if click landed directly on one of the 10 physical beads
      let nearestIdx = -1;
      let nearestDist = 999;
      for (let i = 0; i < beadCount; i++) {
        const d = Math.abs(relPct - getBeadCenterPct(i, currentCount));
        if (d < nearestDist) {
          nearestDist = d;
          nearestIdx = i;
        }
      }
      if (nearestIdx >= 0 && nearestDist <= 4.6) {
        if (nearestIdx < currentCount) {
          // Clicking the frontier engaged bead flicks it back right; clicking earlier bead sets up to it
          return nearestIdx === currentCount - 1 ? nearestIdx : nearestIdx + 1;
        }
        // Clicking a resting bead on the right slides beads up through it to the left
        return nearestIdx + 1;
      }
      return clientXToBeadCount(clientX, rect);
    }

    function handleTroughPointerDown(evt) {
      if (disabled) return;
      if (typeof evt.preventDefault === 'function') evt.preventDefault();

      const targetRect =
        (troughRef.current && troughRef.current.getBoundingClientRect
          ? troughRef.current.getBoundingClientRect()
          : evt.currentTarget?.getBoundingClientRect?.()) || null;

      if (!targetRect) return;

      const downX = evt.clientX;
      const initialCount = clientXToClickBeadCount(downX, targetRect, activeBeads);
      let dragged = false;
      let finished = false;
      let latestCount = initialCount;

      setDragging(true);
      applyBeadCount(initialCount, { commitNow: false });

      if (typeof window === 'undefined') {
        setDragging(false);
        applyBeadCount(initialCount, { commitNow: true });
        return;
      }

      const handleMove = moveEvt => {
        if (finished) return;
        if (!dragged && Math.abs(moveEvt.clientX - downX) < 6) return;
        dragged = true;
        latestCount = clientXToBeadCount(moveEvt.clientX, targetRect);
        applyBeadCount(latestCount, { commitNow: false });
      };

      const handleUp = upEvt => {
        if (finished) return;
        finished = true;
        window.removeEventListener('pointermove', handleMove);
        window.removeEventListener('pointerup', handleUp);
        window.removeEventListener('pointercancel', handleUp);
        window.removeEventListener('mousemove', handleMove);
        window.removeEventListener('mouseup', handleUp);

        const finalCount = dragged ? clientXToBeadCount(upEvt.clientX, targetRect) : latestCount;
        const finalVal = beadIndexToValue(finalCount);
        applyBeadCount(finalCount, { commitNow: false });
        setDragging(false);
        if (typeof onCommit === 'function' && finalVal !== clampValue(value)) {
          onCommit(finalVal);
        }
      };

      window.addEventListener('pointermove', handleMove);
      window.addEventListener('pointerup', handleUp);
      window.addEventListener('pointercancel', handleUp);
      window.addEventListener('mousemove', handleMove);
      window.addEventListener('mouseup', handleUp);
    }

    function handleKeyDown(evt) {
      if (disabled) return;
      const key = evt.key;
      if (key === 'ArrowLeft' || key === 'ArrowDown') {
        evt.preventDefault?.();
        applyBeadCount(activeBeads - 1, { commitNow: true });
      } else if (key === 'ArrowRight' || key === 'ArrowUp') {
        evt.preventDefault?.();
        applyBeadCount(activeBeads + 1, { commitNow: true });
      } else if (key === 'Home') {
        evt.preventDefault?.();
        applyBeadCount(0, { commitNow: true });
      } else if (key === 'End') {
        evt.preventDefault?.();
        applyBeadCount(beadCount, { commitNow: true });
      }
    }

    // Authentic abacus bead spacing across 100% trough width:
    // Left cluster (0..activeBeads-1) packs neatly on the left; right cluster (activeBeads..9) packs on the right,
    // leaving a clear physical sliding gap of ~16% between engaged amber beads and resting ebony beads!
    const beads = [];
    for (let i = 0; i < beadCount; i++) {
      const engaged = i < activeBeads;
      const isFrontier = engaged && i === activeBeads - 1;
      const leftPos = getBeadCenterPct(i, activeBeads);

      beads.push(
        h('span', {
          key: `bead-${i}`,
          className: `tm-fx-abacus-bead ${engaged ? 'engaged' : 'resting'}${isFrontier ? ' frontier' : ''}`,
          style: { left: `${leftPos.toFixed(2)}%` },
          'aria-hidden': 'true',
        })
      );
    }

    return h(
      'div',
      {
        className: 'tm-fx-abacus',
        style: compact ? { padding: '3px 0', gap: '3px' } : undefined,
      },
      label
        ? h(
            'div',
            { className: 'tm-fx-abacus-head' },
            h('span', { className: 'tm-fx-abacus-title' }, label),
            h('span', { className: 'tm-fx-abacus-readout' }, `${draft}${unit || ''}`)
          )
        : null,
      h(
        'div',
        {
          className: `tm-fx-abacus-frame${disabled ? ' is-disabled' : ''}`,
          role: 'slider',
          tabIndex: disabled ? -1 : 0,
          'aria-label': label || '紫檀算珠拨杆',
          'aria-valuemin': safeMin,
          'aria-valuemax': safeMax,
          'aria-valuenow': draft,
          'aria-disabled': disabled ? 'true' : undefined,
          onKeyDown: handleKeyDown,
        },
        h('button', {
          type: 'button',
          className: 'tm-fx-abacus-cap left',
          disabled,
          tabIndex: -1,
          title: `拨减（当前 ${draft}）`,
          'aria-label': `减少 ${label || '算珠'}`,
          onClick: evt => {
            evt.stopPropagation?.();
            applyBeadCount(Math.max(0, activeBeads - 1), { commitNow: true });
          },
        }),
        h(
          'div',
          {
            ref: troughRef,
            className: 'tm-fx-abacus-trough',
            onPointerDown: handleTroughPointerDown,
          },
          h('span', { className: 'tm-fx-abacus-rod top', 'aria-hidden': 'true' }),
          h('span', { className: 'tm-fx-abacus-rod bot', 'aria-hidden': 'true' }),
          ...beads
        ),
        h('button', {
          type: 'button',
          className: 'tm-fx-abacus-cap right',
          disabled,
          tabIndex: -1,
          title: `拨增（当前 ${draft}）`,
          'aria-label': `增加 ${label || '算珠'}`,
          onClick: evt => {
            evt.stopPropagation?.();
            applyBeadCount(Math.min(beadCount, activeBeads + 1), { commitNow: true });
          },
        })
      ),
      hint ? h('div', { className: 'tm-fx-abacus-hint' }, typeof hint === 'function' ? hint(draft) : hint) : null
    );
  }

  /**
   * 3. Dry-Brush Ink Sweep Stat Bar (`<InkBrushStatBar label value max tone />`)
   * 1:1 replica of V4 Concept Art 03 (gold-leaf dry-brush) & 08 (pine-soot ink dry-brush)
   * with thick pressed start and frayed flying-white (`飞白`) calligraphy bristles at the end.
   */
  function InkBrushStatBar({
    label = '',
    value = 0,
    max = 100,
    tone = 'gold',
    suffix = '',
    rumor = false,
    showValue = true,
  }) {
    const safeMax = Number(max) > 0 ? Number(max) : 100;
    const numericVal = Number(value);
    const safeVal = Number.isFinite(numericVal) ? numericVal : 0;
    const pct = Math.max(0, Math.min(1, safeVal / safeMax));
    const palette = ATMOSPHERE_FX_BRUSH_PALETTES[String(tone || 'gold').toLowerCase()] || ATMOSPHERE_FX_BRUSH_PALETTES.gold;

    // SVG coordinate space: width 220, height 18
    const fillX = Math.max(6, Math.round(pct * 204));
    const tipEnd = Math.min(218, fillX + 12);
    const idRef = React.useRef(null);
    if (!idRef.current) idRef.current = `tm-fx-brush-${palette.id}-${++uniqueSeq}`;
    const gradId = idRef.current;

    // Sculpted brush stroke silhouette: heavy press on left, organic waist, frayed dry bristles on right
    const mainStrokePath =
      pct <= 0.01
        ? 'M 4 9 Q 8 6 12 9 Q 8 12 4 9 Z'
        : `M 4 5.2 C 14 3.5, 42 4.1, ${Math.max(18, fillX - 18)} 4.6 ` +
          `C ${Math.max(22, fillX - 6)} 4.9, ${fillX} 5.8, ${tipEnd} 7.4 ` +
          `C ${fillX + 4} 8.4, ${fillX - 2} 9.1, ${tipEnd - 3} 10.1 ` +
          `C ${fillX} 11.4, ${Math.max(20, fillX - 8)} 12.6, ${Math.max(16, fillX - 22)} 13.0 ` +
          `C 46 13.6, 15 14.3, 4 12.7 C 1.8 11.2, 1.8 6.8, 4 5.2 Z`;

    return h(
      'div',
      {
        className: 'tm-fx-brush-row',
        role: 'progressbar',
        'aria-label': label || '属性计量',
        'aria-valuenow': safeVal,
        'aria-valuemin': 0,
        'aria-valuemax': safeMax,
      },
      label ? h('span', { className: 'tm-fx-brush-label' }, label) : null,
      h(
        'div',
        { className: 'tm-fx-brush-canvas' },
        h(
          'svg',
          {
            width: '100%',
            height: 18,
            viewBox: '0 0 220 18',
            preserveAspectRatio: 'none',
            style: { display: 'block', overflow: 'visible' },
          },
          h(
            'defs',
            null,
            h(
              'linearGradient',
              { id: gradId, x1: '0%', y1: '0%', x2: '100%', y2: '0%' },
              h('stop', { offset: '0%', stopColor: palette.start, stopOpacity: '0.96' }),
              h('stop', { offset: '62%', stopColor: palette.mid, stopOpacity: '0.93' }),
              h('stop', { offset: '88%', stopColor: palette.end, stopOpacity: '0.76' }),
              h('stop', { offset: '100%', stopColor: palette.tip, stopOpacity: '0.28' })
            )
          ),
          // Faint dry-paper guide trace
          h('path', {
            d: 'M 4 7.5 Q 110 6.5 214 8.2 Q 110 11.2 4 10.5 Z',
            fill: palette.track,
          }),
          // Main hand-swept ink stroke
          h('path', {
            d: mainStrokePath,
            fill: `url(#${gradId})`,
          }),
          // Frayed dry-brush `飞白` flying-white tip bristles
          pct > 0.08
            ? h(
                'g',
                { stroke: palette.tip, strokeLinecap: 'round', fill: 'none' },
                h('path', {
                  d: `M ${Math.max(10, fillX - 18)} 6.1 Q ${fillX} 5.4 ${Math.min(219, tipEnd + 2)} 5.9`,
                  strokeWidth: 1.35,
                  strokeOpacity: 0.58,
                }),
                h('path', {
                  d: `M ${Math.max(10, fillX - 14)} 11.9 Q ${fillX + 1} 12.2 ${Math.min(218, tipEnd)} 11.5`,
                  strokeWidth: 1.15,
                  strokeOpacity: 0.48,
                }),
                // Internal dry-paper white grain streaks (`飞白裂丝`)
                h('path', {
                  d: `M ${Math.max(12, fillX - 36)} 8.6 L ${Math.max(16, fillX - 4)} 8.3`,
                  stroke: 'rgba(244, 236, 220, 0.48)',
                  strokeWidth: 0.9,
                }),
                h('path', {
                  d: `M ${Math.max(12, fillX - 24)} 10.4 L ${Math.max(16, fillX + 2)} 10.1`,
                  stroke: 'rgba(244, 236, 220, 0.36)',
                  strokeWidth: 0.75,
                })
              )
            : null
        )
      ),
      showValue
        ? h(
            'span',
            { className: 'tm-fx-brush-val' },
            `${safeVal}${suffix}`,
            rumor ? h('span', { className: 'tm-fx-brush-rumor' }, '风闻') : null
          )
        : null
    );
  }

  /**
   * 4. Kunning Palace Snowfall Overlay (`<SnowfallOverlay />`)
   * Tranquil 3-depth winter snow particles for Scene 08; strictly respects `prefers-reduced-motion`.
   */
  function SnowfallOverlay({ density = 40, intensity = 1, style = null } = {}) {
    const compact = isCompactFxDevice();
    const rawCount = Math.max(8, Math.min(ATMOSPHERE_FX_SNOWFLAKES.length, Math.round(Number(density) || 40)));
    const count = compact ? Math.min(18, Math.max(8, Math.round(rawCount * 0.45))) : rawCount;
    const alphaScale = Math.max(0.2, Math.min(1.2, Number(intensity) || 1));

    return h(
      'div',
      {
        className: 'tm-fx-snow-layer',
        style: style || undefined,
        'aria-hidden': 'true',
      },
      ...ATMOSPHERE_FX_SNOWFLAKES.slice(0, count).map(flake =>
        h('span', {
          key: `snow-${flake.id}`,
          className: 'tm-fx-snowflake',
          style: {
            left: `${flake.leftPct}%`,
            width: `${flake.sizePx}px`,
            height: `${flake.sizePx}px`,
            opacity: Number(Math.min(0.95, flake.opacity * alphaScale).toFixed(2)),
            filter: !compact && flake.blurPx > 0 ? `blur(${flake.blurPx}px)` : undefined,
            animationDuration: `${flake.durationSec}s`,
            animationDelay: `${flake.delaySec}s`,
            '--tm-sway': `${flake.swayPx}px`,
          },
        })
      )
    );
  }

  /**
   * 5. Bronze Censer Incense Smoke Overlay (`<IncenseSmokeOverlay />` / alias `<IncenseSmokeFx />`)
   * Delicate curling celadon-ivory incense ribbons for Scene 02 (御案) and Scene 07 (暖阁).
   */
  function IncenseSmokeOverlay({
    position = 'desk', // 'desk' | 'pavilion' | 'custom'
    x = null,
    y = null,
    intensity = 1,
    width = 130,
    height = 240,
    style = null,
  } = {}) {
    const posPresets = {
      desk: { left: '61.5%', top: '0%' },
      pavilion: { left: '38.5%', top: '23%' },
    };
    const preset = posPresets[position] || posPresets.desk;
    const resolvedLeft = x !== null && x !== undefined ? (typeof x === 'number' ? `${x}%` : x) : preset.left;
    const resolvedTop = y !== null && y !== undefined ? (typeof y === 'number' ? `${y}%` : y) : preset.top;
    const opacityScale = Math.max(0.2, Math.min(1.2, Number(intensity) || 1));
    const blurRef = React.useRef(null);
    if (!blurRef.current) blurRef.current = `tm-fx-smoke-blur-${++uniqueSeq}`;
    const blurId = blurRef.current;

    const wisps = [
      { d: 'M 64 218 C 52 178, 82 146, 58 106 C 42 74, 72 44, 56 12', width: 5.5, dur: '9.4s', delay: '0s', drift: '11px', op: 0.42 },
      { d: 'M 66 220 C 78 182, 48 142, 72 102 C 88 70, 52 38, 68 8', width: 4.2, dur: '11.8s', delay: '-3.6s', drift: '-12px', op: 0.34 },
      { d: 'M 62 216 C 48 186, 68 158, 52 122 C 38 88, 66 56, 48 22', width: 7.2, dur: '14.2s', delay: '-7.1s', drift: '14px', op: 0.25 },
      { d: 'M 65 218 C 72 192, 58 164, 66 132 C 74 96, 58 64, 74 28', width: 3.0, dur: '8.2s', delay: '-1.9s', drift: '-8px', op: 0.32 },
    ];

    return h(
      'div',
      {
        className: 'tm-fx-incense-wrap',
        style: {
          left: resolvedLeft,
          top: resolvedTop,
          width: `${width}px`,
          height: `${height}px`,
          opacity: opacityScale,
          ...(style || {}),
        },
        'aria-hidden': 'true',
      },
      h(
        'svg',
        {
          width: '100%',
          height: '100%',
          viewBox: '0 0 130 240',
          style: { display: 'block', overflow: 'visible' },
        },
        h(
          'defs',
          null,
          h(
            'filter',
            { id: blurId, x: '-30%', y: '-20%', width: '160%', height: '140%' },
            h('feGaussianBlur', { stdDeviation: '2.4' })
          )
        ),
        ...wisps.map((w, idx) =>
          h('path', {
            key: `wisp-${idx}`,
            className: 'tm-fx-incense-wisp',
            d: w.d,
            fill: 'none',
            stroke: `rgba(222, 224, 218, ${w.op})`,
            strokeWidth: w.width,
            strokeLinecap: 'round',
            filter: `url(#${blurId})`,
            style: {
              '--tm-dur': w.dur,
              '--tm-delay': w.delay,
              '--tm-drift': w.drift,
            },
          })
        )
      )
    );
  }

  /**
   * 6. Great Wall Beacon Fire & Wolf-Smoke Marker (`<BeaconFireMarker x y active />`)
   * Designed for Scene 01 (山河舆图) & Scene 09 (九边战卷).
   * Seamlessly supports HTML overlay positioning (x/y as % or px), inline placement (no x/y), or SVG `<g>` (`asSvg={true}`).
   */
  function BeaconFireMarker({
    x,
    y,
    active = true,
    label = '',
    severity = 'normal', // 'normal' | 'critical'
    size = 30,
    asSvg = false,
    onClick = null,
    style = null,
  } = {}) {
    const isCritical = severity === 'critical';
    const flameOuter = isCritical ? '#E03B1D' : '#D95322';
    const flameMid = '#F29732';
    const flameCore = '#FFF0B8';

    const svgInner = active
      ? [
          // Pulsing ember danger ring
          h('circle', {
            key: 'halo',
            className: 'tm-fx-beacon-halo',
            cx: 20,
            cy: 30,
            r: isCritical ? 11 : 9,
            fill: 'none',
            stroke: flameOuter,
            strokeWidth: isCritical ? 2.1 : 1.5,
          }),
          // Rising grey wolf-smoke plumes (`狼烟`)
          h('ellipse', {
            key: 'smk-a',
            className: 'tm-fx-beacon-smoke-a',
            cx: 21,
            cy: 16,
            rx: 5.2,
            ry: 3.8,
            fill: 'rgba(66, 62, 58, 0.52)',
          }),
          h('ellipse', {
            key: 'smk-b',
            className: 'tm-fx-beacon-smoke-b',
            cx: 19,
            cy: 18,
            rx: 4.2,
            ry: 3.1,
            fill: 'rgba(92, 86, 80, 0.44)',
          }),
          // Warm firelight glow base
          h('circle', {
            key: 'glow',
            cx: 20,
            cy: 30,
            r: 8.5,
            fill: 'rgba(242, 134, 42, 0.35)',
          }),
          // Flickering beacon flame tongues
          h(
            'g',
            { key: 'flame', className: 'tm-fx-beacon-flame' },
            h('path', {
              d: 'M 20 14 C 24 20, 26.5 24.5, 25 30.5 C 24 34, 16 34, 15 30.5 C 13.5 25, 16.5 21, 20 14 Z',
              fill: flameOuter,
            }),
            h('path', {
              d: 'M 20 19.5 C 22.8 23.5, 24 27, 23 30.6 C 22.2 33, 17.8 33, 17 30.6 C 16 27, 17.5 23.5, 20 19.5 Z',
              fill: flameMid,
            }),
            h('path', {
              d: 'M 20 24.2 C 21.4 26.6, 22 28.6, 21.3 30.8 C 20.8 32, 19.2 32, 18.7 30.8 C 18 28.6, 18.6 26.6, 20 24.2 Z',
              fill: flameCore,
            })
          ),
          // Stone brazier rim
          h('rect', {
            key: 'brazier',
            x: 14,
            y: 32,
            width: 12,
            height: 3.2,
            rx: 1.2,
            fill: '#342A22',
            stroke: '#8D7246',
            strokeWidth: 0.8,
          }),
        ]
      : [
          // Calm dormant watchtower brazier
          h('circle', {
            key: 'dormant-glow',
            cx: 20,
            cy: 30,
            r: 4.5,
            fill: 'rgba(184, 118, 52, 0.22)',
          }),
          h('circle', {
            key: 'dormant-coal',
            cx: 20,
            cy: 30.5,
            r: 2.2,
            fill: '#8E4A28',
          }),
          h('rect', {
            key: 'brazier',
            x: 15,
            y: 32,
            width: 10,
            height: 3,
            rx: 1,
            fill: '#3A3129',
          }),
        ];

    if (asSvg) {
      const numX = Number(x) || 0;
      const numY = Number(y) || 0;
      const scale = (Number(size) || 30) / 40;
      return h(
        'g',
        {
          transform: `translate(${numX}, ${numY}) scale(${scale.toFixed(3)}) translate(-20, -32)`,
          style: onClick ? { cursor: 'pointer' } : { pointerEvents: 'none' },
          onClick: onClick || undefined,
        },
        ...svgInner
      );
    }

    const hasCoords = x !== undefined && x !== null && y !== undefined && y !== null;
    const posStyle = hasCoords
      ? {
          position: 'absolute',
          left: typeof x === 'number' ? `${x}%` : x,
          top: typeof y === 'number' ? `${y}%` : y,
          transform: 'translate(-50%, -82%)',
        }
      : {
          position: 'relative',
        };

    return h(
      'span',
      {
        className: 'tm-fx-beacon',
        title: label || (active ? '边塞狼烟告警' : '边镇平静'),
        style: {
          ...posStyle,
          width: `${size}px`,
          height: `${size}px`,
          pointerEvents: onClick ? 'auto' : 'none',
          cursor: onClick ? 'pointer' : 'default',
          ...(style || {}),
        },
        onClick: onClick || undefined,
        'aria-label': label || undefined,
      },
      h(
        'svg',
        {
          width: size,
          height: size,
          viewBox: '0 0 40 40',
          style: { display: 'block', overflow: 'visible' },
        },
        ...svgInner
      )
    );
  }

  /**
   * 7. Lantern Embers & Twilight Petals Overlay (`<LanternEmbersOverlay />`)
   * Restrained floating golden fireflies / palace lantern embers and gentle blossom petals
   * for Screen 11 (退朝燕居) & Screen 12 (AI 剧场) — never competes with typography.
   */
  function LanternEmbersOverlay({
    mode = 'embers', // 'embers' | 'lanterns' | 'petals' | 'mixed'
    density = 22,
    intensity = 1,
    style = null,
  } = {}) {
    const compact = isCompactFxDevice();
    const normalizedMode = String(mode || 'embers').toLowerCase();
    const alphaScale = Math.max(0.2, Math.min(1.2, Number(intensity) || 1));
    const rawMax = Math.max(6, Math.min(ATMOSPHERE_FX_EMBERS.length, Math.round(Number(density) || 22)));
    const maxCount = compact ? Math.min(12, Math.max(6, Math.round(rawMax * 0.5))) : rawMax;

    const filtered = ATMOSPHERE_FX_EMBERS.filter(item => {
      if (normalizedMode === 'lanterns') return !item.isPetal;
      if (normalizedMode === 'petals') return item.isPetal || item.id < 8;
      return true;
    }).slice(0, maxCount);

    return h(
      'div',
      {
        className: 'tm-fx-embers-layer',
        style: style || undefined,
        'aria-hidden': 'true',
      },
      ...filtered.map(mote =>
        h('span', {
          key: `ember-${mote.id}`,
          className: mote.isPetal ? 'tm-fx-petal-mote' : 'tm-fx-ember-mote',
          style: {
            left: `${mote.leftPct}%`,
            top: `${mote.topPct}%`,
            width: `${mote.sizePx}px`,
            height: mote.isPetal ? `${(mote.sizePx * 0.68).toFixed(1)}px` : `${mote.sizePx}px`,
            '--tm-op': Number(Math.min(0.75, mote.opacity * alphaScale).toFixed(2)),
            '--tm-sway': `${mote.swayPx}px`,
            animationDuration: `${mote.durationSec}s`,
            animationDelay: `${mote.delaySec}s`,
          },
        })
      )
    );
  }

  /**
   * 8. Imperial Day-Phase Atmospheric Light Veil (`<DayPhaseTintOverlay dayPhase={...} />`)
   * Smoothly shifts scene ambience across the five 12-hour imperial phases:
   * `dawn_wake` -> `morning_court` -> `midday_rest` -> `after_court` -> `palace_night`.
   */
  function DayPhaseTintOverlay({
    dayPhase = 'morning_court',
    intensity = 1,
    style = null,
  } = {}) {
    const key = ATMOSPHERE_FX_DAY_PHASE_ALIASES[String(dayPhase || 'morning_court').trim().toLowerCase()] || 'morning_court';
    const preset = ATMOSPHERE_FX_DAY_PHASES[key] || ATMOSPHERE_FX_DAY_PHASES.morning_court;
    const opacity = Math.max(0, Math.min(1, Number(intensity) || 1));

    return h(
      'div',
      {
        className: 'tm-fx-dayphase-tint',
        'data-day-phase': key,
        'aria-hidden': 'true',
        style: {
          background: preset.background,
          opacity,
          ...(style || {}),
        },
      }
    );
  }

  /**
   * 9. Song-Ming Classical Huiwen Gold Frame Corners (`<SongMingFrameCorners />`)
   * Crisp ornamental SVG corner fretwork (`宋明回纹 / 如意云角`) for dark-lacquer glass panels,
   * silk scroll mounts, and imperial plaques. Drops seamlessly into any `position: relative` container.
   */
  function SongMingFrameCorners({
    color = '#C9A45C',
    size = 22,
    inset = 5,
    strokeWidth = 1.4,
    opacity = 0.85,
    variant = 'huiwen', // 'huiwen' | 'ruyi'
    style = null,
  } = {}) {
    const px = Math.max(12, Math.min(48, Number(size) || 22));
    const pad = typeof inset === 'number' ? `${inset}px` : inset || '5px';
    const sw = Number(strokeWidth) || 1.4;
    const isRuyi = String(variant || 'huiwen').toLowerCase() === 'ruyi';

    const corners = [
      { key: 'tl', pos: { top: pad, left: pad }, transform: undefined },
      { key: 'tr', pos: { top: pad, right: pad }, transform: 'scale(-1, 1)' },
      { key: 'bl', pos: { bottom: pad, left: pad }, transform: 'scale(1, -1)' },
      { key: 'br', pos: { bottom: pad, right: pad }, transform: 'scale(-1, -1)' },
    ];

    function renderCornerGlyph() {
      if (isRuyi) {
        return [
          // Flowing Ming cloud-scroll corner (`如意云角`)
          h('path', {
            key: 'outer',
            d: 'M 2 22 L 2 4 Q 2 2 4 2 L 22 2',
            fill: 'none',
            stroke: color,
            strokeWidth: sw,
            strokeLinecap: 'round',
          }),
          h('path', {
            key: 'cloud',
            d: 'M 5.5 16.5 C 5.5 11.5, 7 8, 10.5 7 C 13.2 6.2, 13.8 8.8, 11.5 9.8 C 9.4 10.7, 9.5 13, 7 13',
            fill: 'none',
            stroke: color,
            strokeWidth: sw * 0.85,
            strokeLinecap: 'round',
          }),
          h('circle', { key: 'dot', cx: 6.2, cy: 6.2, r: 1.25, fill: color }),
        ];
      }
      // Classic Song-Ming key-fret corner (`宋明回纹金角`)
      return [
        h('path', {
          key: 'outer',
          d: 'M 1.5 22 L 1.5 1.5 L 22 1.5',
          fill: 'none',
          stroke: color,
          strokeWidth: sw,
          strokeLinecap: 'square',
        }),
        h('path', {
          key: 'fret',
          d: 'M 5.5 17 L 5.5 5.5 L 17 5.5 L 17 10.2 L 10.2 10.2 L 10.2 13.2',
          fill: 'none',
          stroke: color,
          strokeWidth: sw * 0.86,
          strokeLinecap: 'square',
          strokeOpacity: 0.9,
        }),
        h('rect', {
          key: 'stud',
          x: 1.5,
          y: 1.5,
          width: 2.6,
          height: 2.6,
          fill: color,
          fillOpacity: 0.78,
        }),
      ];
    }

    return h(
      'div',
      {
        className: 'tm-fx-corners-wrap',
        style: { opacity, ...(style || {}) },
        'aria-hidden': 'true',
      },
      ...corners.map(c =>
        h(
          'svg',
          {
            key: c.key,
            className: 'tm-fx-corner-svg',
            width: px,
            height: px,
            viewBox: '0 0 24 24',
            style: {
              ...c.pos,
              transform: c.transform,
            },
          },
          ...renderCornerGlyph()
        )
      )
    );
  }

  /**
   * 10. Frameless Stage Sprite Aura & Rim-Light Wrapper (`<StageSpriteAura />`)
   * Wraps any transparent WebP character sprite (`sprite_*.webp`) with soft breathing motion,
   * silk veil entrance, speaking warm-gold focus glow, and cold-moon/red-candle environmental rim-light.
   */
  function StageSpriteAura({
    src = '',
    alt = '',
    mood = 'candle', // 'moon' | 'candle' | 'court' | 'ink'
    speaking = false,
    dim = false,
    enterKey = null,
    height = '82%',
    maxWidth = '42vw',
    imgStyle = null,
    style = null,
    children = null,
  } = {}) {
    const moodKey = ['moon', 'candle', 'court', 'ink'].includes(String(mood || '').toLowerCase())
      ? String(mood).toLowerCase()
      : 'candle';

    const imgClasses = [
      speaking ? 'tm-sprite-speaking' : dim ? 'tm-sprite-dim' : `tm-sprite-rim-${moodKey}`,
    ]
      .filter(Boolean)
      .join(' ');

    const body = src
      ? h('img', {
          src,
          alt,
          decoding: 'async',
          draggable: false,
          className: `tm-sprite-breathe ${imgClasses}`,
          style: {
            position: 'relative',
            zIndex: 1,
            display: 'block',
            height: '100%',
            width: 'auto',
            maxWidth: '100%',
            objectFit: 'contain',
            objectPosition: 'bottom center',
            transition: 'filter 0.35s ease, opacity 0.35s ease',
            ...(imgStyle || {}),
          },
        })
      : children;

    return h(
      'div',
      {
        key: enterKey !== null && enterKey !== undefined ? `sprite-${enterKey}` : undefined,
        className: `tm-sprite-figure tm-sprite-enter${speaking ? ' is-speaking' : ''}`,
        style: {
          height,
          maxWidth,
          ...(style || {}),
        },
      },
      h('div', {
        className: `tm-sprite-aura ${moodKey}`,
        'aria-hidden': 'true',
      }),
      body
    );
  }

  return Object.freeze({
    AtmosphereFxStyles,
    JadeSealStampFx,
    CarvedAbacusSlider,
    InkBrushStatBar,
    SnowfallOverlay,
    IncenseSmokeOverlay,
    IncenseSmokeFx: IncenseSmokeOverlay,
    BeaconFireMarker,
    LanternEmbersOverlay,
    DayPhaseTintOverlay,
    SongMingFrameCorners,
    StageSpriteAura,
  });
}
