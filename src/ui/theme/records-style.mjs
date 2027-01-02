export const RECORDS_SCREEN_STYLE = `
/* ========== 10 大明实录·无格素宣本纪与泥金浑天仪轨 ========== */
.tm10-root {
  position: relative;
  width: 100%;
  height: 100%;
  min-height: 0;
  overflow: hidden;
  background: radial-gradient(ellipse at 50% 45%, #231D17 0%, #100D0B 100%);
  color: #1D1712;
  font-family: var(--tm-ui-font, "Microsoft YaHei UI", "Noto Sans SC", "PingFang SC", sans-serif);
}

/* Floating Top-Right Action Bar (ALWAYS 100% visible, NEVER clipped on any viewport!) */
.tm10-top-actions {
  position: absolute;
  top: 14px;
  right: 16px;
  z-index: 40;
  display: flex;
  align-items: center;
  gap: 10px;
}

/* Open Rare Ming Book Spread — Opaque Unlined Warm Xuan Paper completely hiding bg vertical lines */
.tm10-book-spread {
  position: absolute;
  left: 16%;
  right: 16%;
  top: 12%;
  bottom: 10%;
  z-index: 16;
  display: grid;
  grid-template-columns: 1fr 1fr;
  gap: 0;
  padding: 7px;
  border-radius: 5px;
  background: linear-gradient(90deg, #523B26 0%, #362517 50%, #523B26 100%);
  box-shadow: 0 22px 52px rgba(0, 0, 0, 0.7), 0 0 0 1px rgba(204, 168, 96, 0.36);
}

/* Left Page: Completely UNLINED Warm Opaque Xuan-Paper Sheet (ZERO vertical lines, ZERO grid lines!) */
.tm10-left-page {
  position: relative;
  height: 100%;
  min-height: 0;
  padding: 24px 24px 48px 34px;
  box-sizing: border-box;
  display: flex;
  flex-direction: column;
  overflow: hidden;
  background: linear-gradient(180deg, #F3E9D4 0%, #EADBC0 100%);
  border-radius: 3px 0 0 3px;
  border-right: 1px solid rgba(118, 88, 52, 0.34);
  box-shadow: inset -18px 0 24px -14px rgba(78, 52, 24, 0.28), inset 0 0 0 1px rgba(178, 148, 98, 0.3);
}
.tm10-vchronicle {
  writing-mode: horizontal-tb;
  flex: 1;
  min-height: 0;
  width: 100%;
  overflow-y: auto;
  overflow-x: hidden;
  scrollbar-width: none;
  -ms-overflow-style: none;
  font-family: var(--tm-ui-font, "Microsoft YaHei UI", "Noto Sans SC", "PingFang SC", sans-serif);
  font-size: 13.5px;
  line-height: 1.85;
  letter-spacing: 0.04em;
  color: #1D1712;
  padding: 2px 4px 8px 0;
  display: flex;
  flex-direction: column;
  gap: 11px;
}
.tm10-vhead-row {
  display: flex;
  align-items: center;
  justify-content: space-between;
  gap: 8px;
  flex-wrap: wrap;
  padding-bottom: 6px;
  border-bottom: 1.5px solid rgba(158, 34, 27, 0.34);
}
.tm10-vsection-head {
  font-weight: 700;
  font-size: 15.5px;
  color: #8E1E16;
  letter-spacing: 0.08em;
}
.tm10-monthly-chip {
  font-size: 11px;
  font-weight: 700;
  letter-spacing: 0.06em;
  padding: 2px 8px;
  border-radius: 10px;
  background: rgba(158, 34, 27, 0.09);
  border: 1px solid rgba(158, 34, 27, 0.32);
  color: #8E1E16;
  white-space: nowrap;
}
.tm10-vprose {
  margin: 0;
  text-indent: 2em;
  color: #1F1913;
}
.tm10-vhistorian {
  margin: 2px 0 0;
  padding: 8px 11px;
  background: rgba(158, 34, 27, 0.06);
  border-left: 3px solid #9E221B;
  border-radius: 0 3px 3px 0;
  color: #3D2419;
  font-size: 13px;
  line-height: 1.78;
}
.tm10-vhistorian-label {
  font-weight: 700;
  color: #962018;
  margin-right: 4px;
}
.tm10-spine-title {
  position: absolute;
  left: 9px;
  top: 50%;
  transform: translateY(-50%);
  writing-mode: vertical-rl;
  text-orientation: upright;
  font-size: 11.5px;
  font-weight: 700;
  letter-spacing: 0.18em;
  color: #544535;
  pointer-events: none;
}
.tm10-collector-seals {
  position: absolute;
  left: 14px;
  bottom: 12px;
  display: flex;
  gap: 4px;
  pointer-events: none;
}
.tm10-mini-red-seal {
  width: 24px;
  height: 24px;
  border: 1.5px solid #A2221B;
  color: #A2221B;
  font-size: 9.5px;
  font-weight: 700;
  line-height: 1.05;
  display: grid;
  place-items: center;
  text-align: center;
}
.tm10-folio-pager {
  position: absolute;
  right: 16px;
  bottom: 12px;
  display: flex;
  align-items: center;
  gap: 6px;
  z-index: 6;
}
.tm10-page-btn {
  font-family: inherit;
  font-size: 11.5px;
  font-weight: 600;
  padding: 2px 8px;
  background: rgba(242, 232, 212, 0.96);
  border: 1px solid #6E593F;
  border-radius: 2px;
  color: #2A2118;
  cursor: pointer;
}
.tm10-page-btn:disabled {
  opacity: 0.36;
  cursor: default;
}

/* Right Page: Completely UNLINED Warm Opaque Xuan-Paper Sheet + Upper Armillary Sphere + Lower Mountains */
.tm10-right-page {
  position: relative;
  height: 100%;
  min-height: 0;
  padding: 18px 18px 16px 18px;
  box-sizing: border-box;
  display: grid;
  grid-template-rows: 52% 48%;
  overflow: hidden;
  background: linear-gradient(180deg, #F3E9D4 0%, #EADBC0 100%);
  border-radius: 0 3px 3px 0;
  border-left: 1px solid rgba(118, 88, 52, 0.24);
  box-shadow: inset 18px 0 24px -14px rgba(78, 52, 24, 0.28), inset 0 0 0 1px rgba(178, 148, 98, 0.3);
}
.tm10-right-half {
  position: relative;
  display: flex;
  flex-direction: column;
  align-items: center;
  justify-content: space-between;
  min-height: 0;
  padding: 2px 0;
}
.tm10-lower-head {
  width: 100%;
  display: flex;
  align-items: center;
  justify-content: space-between;
  gap: 6px;
  padding: 0 4px;
}
.tm10-diagram-title {
  font-size: clamp(12.5px, 1.08vw, 15px);
  font-weight: 700;
  letter-spacing: 0.14em;
  color: #1D1712;
  text-align: center;
  white-space: nowrap;
}
.tm10-resettle-seal {
  flex: none;
  font-family: inherit;
  font-size: 10.5px;
  font-weight: 700;
  letter-spacing: 0.08em;
  padding: 2px 8px;
  background: #9E221B;
  color: #FFF4E4;
  border: 1px solid #69140E;
  cursor: pointer;
  white-space: nowrap;
}
.tm10-resettle-seal:disabled {
  opacity: 0.4;
  cursor: default;
}

/* Floating Top-Right Chronicle Action Plaques (inside .tm10-top-actions) */
.tm10-close-book-btn {
  font-family: inherit;
  font-size: 13.5px;
  font-weight: 700;
  letter-spacing: 0.14em;
  padding: 7px 15px;
  background: linear-gradient(180deg, #EFE4CE 0%, #D9C8A6 100%);
  color: #261A12;
  border: 1.8px solid #9E221B;
  border-radius: 4px;
  box-shadow: inset 0 0 0 1.5px #EFE4CE, 0 6px 16px rgba(0, 0, 0, 0.56);
  cursor: pointer;
  white-space: nowrap;
  transition: transform 0.15s ease, background 0.15s ease;
}
.tm10-close-book-btn:hover {
  transform: translateY(-1px);
  background: #9E221B;
  color: #FFF5E6;
}
.tm10-verdict-btn {
  font-family: inherit;
  font-size: 13.5px;
  font-weight: 700;
  letter-spacing: 0.14em;
  padding: 7px 15px;
  background: linear-gradient(180deg, #F0D99B 0%, #CBA455 60%, #A98135 100%);
  color: #24170B;
  border: 1.5px solid #F7E8BD;
  box-shadow: inset 0 1px 0 rgba(255, 250, 230, 0.65), 0 6px 16px rgba(0, 0, 0, 0.56);
  border-radius: 4px;
  cursor: pointer;
  white-space: nowrap;
  transition: transform 0.14s ease, filter 0.14s ease;
}
.tm10-verdict-btn:hover:enabled {
  transform: translateY(-1px);
  filter: brightness(1.08);
}
.tm10-verdict-btn:disabled {
  opacity: 0.45;
  cursor: default;
}
.tm10-verdict-slip {
  position: absolute;
  left: 16px;
  right: 16px;
  top: 12px;
  z-index: 12;
  padding: 8px 10px;
  background: linear-gradient(180deg, #FBF5E7 0%, #EFE2C6 100%);
  border: 1.5px solid #9E221B;
  box-shadow: inset 0 0 0 2px rgba(249, 241, 224, 0.8), inset 0 0 0 3px rgba(158, 34, 27, 0.42), 0 6px 18px rgba(32, 18, 10, 0.25);
  color: #241812;
  display: flex;
  flex-direction: column;
  gap: 4px;
}
.tm10-verdict-head {
  display: flex;
  align-items: center;
  justify-content: space-between;
  gap: 6px;
  font-size: 11.5px;
  font-weight: 700;
  color: #8F1E17;
  letter-spacing: 0.05em;
}
.tm10-verdict-head span {
  white-space: nowrap;
  overflow: hidden;
  text-overflow: ellipsis;
}
.tm10-verdict-tags {
  display: flex;
  flex-wrap: wrap;
  gap: 4px;
}
.tm10-verdict-tag {
  font-size: 10px;
  font-weight: 700;
  padding: 1px 5px;
  background: rgba(158, 34, 27, 0.1);
  border: 1px solid rgba(158, 34, 27, 0.35);
  color: #7D1B14;
}
.tm10-verdict-note {
  font-size: 11px;
  line-height: 1.48;
  color: #3A2C1E;
}

@media (max-width: 1080px) {
  .tm10-book-spread {
    left: 4%;
    right: 4%;
    top: 58px;
    bottom: 5%;
  }
}

@media (max-width: 820px) {
  .tm10-top-actions {
    top: 8px;
    right: 8px;
    gap: 6px;
  }
  .tm10-close-book-btn,
  .tm10-verdict-btn {
    padding: 4px 10px;
    font-size: 12px;
    letter-spacing: 0.06em;
  }
  .tm10-book-spread {
    left: 8px;
    right: 8px;
    top: 48px;
    bottom: max(8px, env(safe-area-inset-bottom, 8px));
    grid-template-columns: 1fr;
    overflow-y: auto;
    -webkit-overflow-scrolling: touch;
    gap: 8px;
    padding: 6px;
  }
  .tm10-left-page {
    height: auto;
    overflow: visible;
    padding: 14px 14px 44px;
    border-right: none;
    border-radius: 3px;
  }
  .tm10-vchronicle {
    overflow: visible;
  }
  .tm10-spine-title {
    display: none;
  }
  .tm10-right-page {
    height: auto;
    overflow: visible;
    grid-template-rows: auto auto;
    gap: 14px;
    padding: 14px 12px;
    border-left: none;
    border-radius: 3px;
  }
  .tm10-right-half {
    min-height: 190px;
  }
  .tm10-verdict-slip {
    position: relative;
    left: auto;
    right: auto;
    top: auto;
    margin-bottom: 8px;
  }
}

@media (max-height: 540px) {
  .tm10-top-actions {
    top: 5px;
    right: 8px;
    gap: 6px;
  }
  .tm10-close-book-btn,
  .tm10-verdict-btn {
    padding: 3px 9px;
    font-size: 11.5px;
    letter-spacing: 0.06em;
  }
  .tm10-book-spread {
    left: 8px;
    right: 8px;
    top: 40px;
    bottom: 6px;
    grid-template-columns: 1fr 1fr;
    overflow: hidden;
    gap: 0;
    padding: 5px;
  }
  .tm10-left-page {
    height: 100%;
    overflow: hidden;
    padding: 10px 12px 34px 14px;
    border-right: 1px solid rgba(118, 88, 52, 0.34);
    border-radius: 3px 0 0 3px;
  }
  .tm10-vchronicle {
    overflow-y: auto;
    -webkit-overflow-scrolling: touch;
    font-size: 12.5px;
    line-height: 1.58;
    gap: 7px;
  }
  .tm10-spine-title,
  .tm10-collector-seals {
    display: none;
  }
  .tm10-folio-pager {
    right: 10px;
    bottom: 6px;
  }
  .tm10-right-page {
    height: 100%;
    overflow-y: auto;
    -webkit-overflow-scrolling: touch;
    grid-template-rows: minmax(150px, 52%) minmax(140px, 48%);
    gap: 6px;
    padding: 8px 10px;
    border-left: 1px solid rgba(118, 88, 52, 0.24);
    border-radius: 0 3px 3px 0;
  }
  .tm10-right-half {
    min-height: 0;
  }
  .tm10-diagram-title {
    font-size: 12px;
  }
}
`;
