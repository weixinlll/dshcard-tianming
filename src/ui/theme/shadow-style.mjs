export const SHADOW_SCREEN_STYLE = `
/* ========== 06 锦衣卫北镇抚司·京师密网 ========== */
.tm06-root {
  position: relative;
  width: 100%;
  height: 100%;
  min-height: 0;
  overflow: hidden;
  display: flex;
  flex-direction: column;
  background: #100F0D;
  color: #E7DAC4;
  font-family: var(--tm-ui-font, "Microsoft YaHei UI", "Noto Sans SC", sans-serif);
}
.tm06-header {
  position: relative;
  z-index: 25;
  height: 58px;
  flex: none;
  display: flex;
  align-items: center;
  justify-content: space-between;
  padding: 0 24px;
  background: linear-gradient(180deg, rgba(16, 15, 13, 0.96) 0%, rgba(24, 21, 18, 0.9) 100%);
  border-bottom: 1.5px solid rgba(184, 149, 79, 0.52);
}
.tm06-title-group {
  display: flex;
  align-items: center;
  gap: 10px;
}
.tm06-title {
  font-family: var(--tm-display, "KaiTi", "STKaiti", serif);
  font-size: clamp(20px, 1.9vw, 25px);
  font-weight: 700;
  letter-spacing: 0.14em;
  color: #DFC383;
}
.tm06-header-right {
  display: flex;
  align-items: center;
  gap: 12px;
}
.tm06-agent-badge {
  padding: 5px 14px;
  background: rgba(24, 20, 15, 0.92);
  border: 1.5px solid #B8954F;
  border-radius: 16px;
  color: #EBD29B;
  font-size: 13px;
  font-weight: 700;
  letter-spacing: 0.1em;
}
.tm06-audit-btn {
  font-family: inherit;
  font-size: 13px;
  font-weight: 700;
  letter-spacing: 0.14em;
  padding: 6px 16px;
  background: linear-gradient(180deg, #B32B21 0%, #7C1811 100%);
  color: #FFF6E8;
  border: 1.5px solid #ECC97B;
  box-shadow: inset 0 0 0 1px rgba(255, 240, 206, 0.3), 0 3px 12px rgba(178, 43, 33, 0.48);
  border-radius: 4px;
  cursor: pointer;
  transition: transform 0.14s ease, filter 0.14s ease;
}
.tm06-audit-btn:hover:enabled {
  transform: translateY(-1px);
  filter: brightness(1.12);
}
.tm06-audit-btn:disabled {
  opacity: 0.42;
  cursor: default;
}

.tm06-body {
  position: relative;
  z-index: 10;
  flex: 1;
  min-height: 0;
  display: grid;
  grid-template-columns: 62% 38%;
}
.tm06-web-stage {
  position: relative;
  width: 100%;
  height: 100%;
  min-height: 0;
  overflow: hidden;
}
.tm06-hub-plaque {
  position: absolute;
  left: 54.5%;
  top: 51%;
  transform: translate(-50%, -50%);
  z-index: 10;
  padding: 5px 14px;
  background: rgba(18, 15, 12, 0.9);
  border: 1.5px solid #C8A458;
  color: #F0DAAB;
  font-size: 14px;
  font-weight: 700;
  letter-spacing: 0.2em;
  box-shadow: 0 0 22px rgba(200, 40, 30, 0.48);
  pointer-events: none;
}
.tm06-thread-tag {
  position: absolute;
  transform: translate(-50%, -50%);
  z-index: 12;
  padding: 2px 8px;
  background: rgba(20, 14, 12, 0.92);
  border: 1px solid #B82921;
  color: #F4C3B8;
  font-size: 11px;
  font-weight: 700;
  letter-spacing: 0.08em;
  white-space: nowrap;
  pointer-events: none;
  box-shadow: 0 2px 8px rgba(0, 0, 0, 0.72);
}
.tm06-thread-tag.hooked {
  background: #8F1B14;
  color: #FFF3E5;
  border-color: #E7BC6D;
}
.tm06-target-node {
  position: absolute;
  transform: translate(-50%, -50%);
  z-index: 15;
  background: none;
  border: 0;
  padding: 0;
  cursor: pointer;
  display: flex;
  flex-direction: column;
  align-items: center;
  gap: 5px;
  font-family: inherit;
  transition: transform 0.16s ease;
}
.tm06-target-node:hover {
  transform: translate(-50%, -50%) scale(1.06);
}
.tm06-portrait-ring {
  position: relative;
  width: clamp(82px, 7.6vw, 110px);
  height: clamp(82px, 7.6vw, 110px);
  border-radius: 50%;
  padding: 3px;
  background: linear-gradient(145deg, #A2834A, #3A2C1B);
  box-shadow: 0 8px 24px rgba(0, 0, 0, 0.82);
  overflow: hidden;
  transition: box-shadow 0.18s ease, background 0.18s ease;
}
.tm06-portrait-ring::after {
  content: "";
  position: absolute;
  inset: 3px;
  border-radius: 50%;
  pointer-events: none;
  box-shadow: inset 0 0 22px 8px rgba(14, 11, 8, 0.68);
}
.tm06-target-node.selected .tm06-portrait-ring {
  background: linear-gradient(145deg, #F0C76B, #C82C20, #F0C76B);
  box-shadow: 0 0 26px rgba(235, 190, 92, 0.78), 0 8px 24px rgba(0, 0, 0, 0.88);
}
.tm06-portrait-ring img {
  width: 100%;
  height: 100%;
  border-radius: 50%;
  object-fit: cover;
  object-position: center top;
  filter: brightness(0.84) sepia(0.24) contrast(1.1);
  display: block;
}
.tm06-node-tag {
  padding: 3px 11px;
  background: rgba(18, 15, 12, 0.92);
  border: 1px solid #967740;
  color: #EFE0C2;
  font-size: 12.5px;
  font-weight: 700;
  letter-spacing: 0.1em;
  white-space: nowrap;
}
.tm06-target-node.selected .tm06-node-tag {
  background: #8E1E17;
  border-color: #E7C374;
  color: #FFF7E9;
}
.tm06-swap-bar {
  position: absolute;
  left: 54.5%;
  bottom: 12px;
  transform: translateX(-50%);
  z-index: 16;
  display: flex;
  gap: 6px;
}
.tm06-swap-btn {
  font-family: inherit;
  font-size: 11.5px;
  padding: 3px 10px;
  background: rgba(18, 15, 12, 0.86);
  border: 1px solid rgba(184, 149, 79, 0.55);
  color: #DFC896;
  cursor: pointer;
}

/* Right 38% Bamboo-Slip & Wax-Seal Top-Secret Dossier (北镇抚司绝密档) */
.tm06-dossier-col {
  position: relative;
  height: 100%;
  padding: 16px 26px 20px 8px;
  display: flex;
  min-height: 0;
}
.tm06-dossier-wrap {
  position: relative;
  flex: 1;
  min-height: 0;
  display: flex;
  filter: drop-shadow(-8px 14px 28px rgba(0, 0, 0, 0.72));
}
.tm06-bamboo-spine {
  width: 34px;
  flex: none;
  background:
    repeating-linear-gradient(
      90deg,
      #8E754E 0 7px,
      #59452A 7px 8.5px,
      #A2875C 8.5px 15px,
      #4A3720 15px 16.5px
    );
  border: 1px solid #3B2B18;
  border-radius: 4px 0 0 4px;
  position: relative;
}
.tm06-bamboo-spine::before,
.tm06-bamboo-spine::after {
  content: "";
  position: absolute;
  left: 0;
  right: 0;
  height: 5px;
  background: #2C2115;
  box-shadow: 0 1px 0 rgba(235, 204, 145, 0.35);
}
.tm06-bamboo-spine::before { top: 22%; }
.tm06-bamboo-spine::after { bottom: 22%; }

.tm06-dossier-sheet {
  position: relative;
  flex: 1;
  min-height: 0;
  background:
    repeating-linear-gradient(0deg, rgba(96, 74, 46, 0.048) 0 1px, transparent 1px 5px),
    repeating-linear-gradient(115deg, rgba(114, 86, 52, 0.036) 0 1px, transparent 1px 10px),
    radial-gradient(circle at 24% 20%, rgba(255, 248, 230, 0.52), transparent 56%),
    radial-gradient(circle at 86% 85%, rgba(110, 78, 42, 0.28), transparent 58%),
    linear-gradient(180deg, #E6D6B8 0%, #D1BC97 100%);
  border: 1.5px solid #594630;
  border-left: 0;
  box-shadow: inset 0 0 36px rgba(68, 44, 20, 0.3), inset 0 0 0 3px rgba(244, 232, 206, 0.42);
  padding: 16px 22px 16px;
  color: #1F1813;
  display: flex;
  flex-direction: column;
  justify-content: space-between;
  gap: 9px;
  overflow-y: auto;
  overflow-x: hidden;
  scrollbar-width: none;
  -ms-overflow-style: none;
}
.tm06-dossier-band {
  text-align: center;
  padding: 6px 10px;
  background: linear-gradient(90deg, rgba(126, 26, 20, 0.12), rgba(126, 26, 20, 0.25), rgba(126, 26, 20, 0.12));
  border-top: 2px solid #7E1A14;
  border-bottom: 2px solid #7E1A14;
  font-size: 18px;
  font-weight: 700;
  letter-spacing: 0.22em;
  color: #2B1712;
}
.tm06-case-head {
  font-size: clamp(17px, 1.6vw, 22px);
  font-weight: 700;
  letter-spacing: 0.1em;
  color: #1E1610;
}
.tm06-proof-stamp {
  align-self: flex-end;
  padding: 4px 12px;
  border: 2px solid #9E221B;
  color: #9E221B;
  font-size: 13.5px;
  font-weight: 700;
  letter-spacing: 0.14em;
  transform: rotate(-4.5deg);
  background: rgba(255, 246, 236, 0.6);
}
.tm06-proof-stamp.muted {
  border-color: #5D4E3D;
  color: #5D4E3D;
}
.tm06-case-body {
  font-size: 15px;
  line-height: 1.8;
  color: #261E16;
  padding: 8px 4px;
  border-top: 1px dashed rgba(94, 72, 48, 0.38);
  border-bottom: 1px dashed rgba(94, 72, 48, 0.38);
}
.tm06-wax-seal {
  position: absolute;
  right: 6px;
  top: 50%;
  width: 44px;
  height: 44px;
  pointer-events: none;
  z-index: 20;
  opacity: 0.92;
}
.tm06-action-stack {
  display: flex;
  flex-direction: column;
  gap: 9px;
}
.tm06-dark-btn {
  font-family: inherit;
  font-size: 14.5px;
  font-weight: 700;
  letter-spacing: 0.14em;
  padding: 10px 14px;
  color: #F4E6CA;
  background: linear-gradient(180deg, #352B22 0%, #1C1611 55%, #120E0A 100%);
  border: 1.5px solid #B8954F;
  box-shadow:
    inset 0 1px 0 rgba(255, 236, 194, 0.28),
    inset 0 -2px 4px rgba(0, 0, 0, 0.7),
    0 4px 12px rgba(0, 0, 0, 0.42);
  border-radius: 3px;
  cursor: pointer;
  transition: transform 0.14s ease, filter 0.14s ease;
}
.tm06-dark-btn:hover:enabled {
  transform: translateY(-1px);
  filter: brightness(1.14);
}
.tm06-dark-btn:active:enabled {
  transform: translateY(1px) scale(0.985);
}
.tm06-dark-btn.crimson {
  background: linear-gradient(180deg, #9C251C 0%, #6D150F 58%, #520E09 100%);
  border-color: #E7C374;
}
.tm06-dark-btn:disabled {
  opacity: 0.4;
  cursor: default;
}

@media (max-width: 960px) {
  .tm06-header {
    height: auto;
    min-height: 44px;
    padding: 6px 10px;
    flex-wrap: wrap;
    gap: 6px;
  }
  .tm06-title {
    font-size: 16px;
    letter-spacing: 0.08em;
  }
  .tm06-header-right {
    gap: 6px;
    flex-wrap: wrap;
  }
  .tm06-agent-badge {
    padding: 3px 9px;
    font-size: 11.5px;
  }
  .tm06-audit-btn {
    padding: 4px 10px;
    font-size: 12px;
    letter-spacing: 0.06em;
  }
  .tm06-body {
    display: flex;
    flex-direction: column;
    overflow-y: auto;
    -webkit-overflow-scrolling: touch;
  }
  .tm06-web-stage {
    height: 270px;
    min-height: 260px;
    flex: none;
    overflow: hidden;
  }
  .tm06-hub-plaque {
    padding: 3px 9px;
    font-size: 12px;
  }
  .tm06-portrait-ring {
    width: 50px;
    height: 50px;
  }
  .tm06-node-tag {
    font-size: 11px;
    padding: 2px 7px;
  }
  .tm06-thread-tag {
    font-size: 10px;
    padding: 1px 5px;
  }
  .tm06-swap-bar {
    bottom: 4px;
  }
  .tm06-dossier-col {
    height: auto;
    flex: none;
    padding: 8px 10px calc(12px + env(safe-area-inset-bottom, 0px));
  }
  .tm06-bamboo-spine {
    width: 18px;
  }
  .tm06-dossier-sheet {
    overflow-y: visible;
    padding: 12px 13px;
    gap: 7px;
  }
  .tm06-dossier-band {
    font-size: 15px;
    padding: 4px 8px;
  }
  .tm06-case-head {
    font-size: 16px;
  }
  .tm06-case-body {
    font-size: 13.5px;
    line-height: 1.6;
  }
  .tm06-wax-seal {
    width: 30px;
    height: 30px;
  }
  .tm06-dark-btn {
    padding: 8px 12px;
    font-size: 13px;
  }
}

@media (max-height: 540px) {
  .tm06-header {
    height: 38px;
    min-height: 38px;
    padding: 0 10px;
    flex-wrap: nowrap;
    gap: 8px;
  }
  .tm06-title {
    font-size: 15px;
    letter-spacing: 0.08em;
  }
  .tm06-agent-badge {
    padding: 2px 8px;
    font-size: 11px;
  }
  .tm06-audit-btn {
    padding: 3px 9px;
    font-size: 11.5px;
  }
  .tm06-body {
    display: grid;
    grid-template-columns: 56% 44%;
    overflow: hidden;
  }
  .tm06-web-stage {
    height: 100%;
    min-height: 0;
    flex: initial;
    overflow: hidden;
  }
  .tm06-portrait-ring {
    width: 52px;
    height: 52px;
  }
  .tm06-node-tag {
    font-size: 11px;
    padding: 2px 7px;
  }
  .tm06-hub-plaque {
    font-size: 12px;
    padding: 3px 9px;
  }
  .tm06-dossier-col {
    height: 100%;
    flex: initial;
    padding: 6px 8px 6px 4px;
  }
  .tm06-bamboo-spine {
    width: 16px;
  }
  .tm06-dossier-sheet {
    overflow-y: auto;
    -webkit-overflow-scrolling: touch;
    padding: 8px 12px;
    gap: 5px;
  }
  .tm06-dossier-band {
    font-size: 14px;
    padding: 3px 6px;
    letter-spacing: 0.14em;
  }
  .tm06-case-head {
    font-size: 14.5px;
  }
  .tm06-case-body {
    font-size: 12.5px;
    line-height: 1.5;
    padding: 5px 2px;
  }
  .tm06-proof-stamp {
    font-size: 11.5px;
    padding: 2px 8px;
  }
  .tm06-wax-seal {
    display: none;
  }
  .tm06-action-stack {
    gap: 5px;
  }
  .tm06-dark-btn {
    padding: 6px 10px;
    font-size: 12px;
    letter-spacing: 0.08em;
  }
}
`;
