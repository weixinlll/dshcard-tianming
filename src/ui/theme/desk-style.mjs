export const DESK_SCREEN_STYLE = `
/* ========== 02 御案批红 ========== */
.tm02-root {
  position: relative;
  width: 100%;
  height: 100%;
  min-height: 0;
  overflow: hidden;
  background: radial-gradient(ellipse at 50% 45%, #241F1A 0%, #100E0C 100%);
  color: #1A1714;
  font-family: var(--tm-ui-font, "Microsoft YaHei UI", "Noto Sans SC", sans-serif);
}
.tm02-topbar-meta {
  position: absolute;
  top: 16px;
  left: 24px;
  z-index: 24;
  display: flex;
  align-items: center;
  gap: 8px;
  padding: 6px 14px;
  background: rgba(18, 15, 12, 0.82);
  border: 1px solid rgba(184, 149, 79, 0.55);
  box-shadow: 0 6px 18px rgba(0, 0, 0, 0.45);
  color: #EAE0CC;
  font-size: 13px;
  letter-spacing: 0.12em;
}
.tm02-nav-arrow {
  background: rgba(45, 37, 29, 0.9);
  color: #E2C584;
  border: 1px solid rgba(184, 149, 79, 0.55);
  padding: 2px 9px;
  font-family: inherit;
  font-size: 12px;
  cursor: pointer;
}
.tm02-nav-arrow:hover:enabled {
  background: #9E221B;
  color: #FFF5E6;
  border-color: #E2C584;
}
.tm02-nav-arrow:disabled {
  opacity: 0.35;
  cursor: default;
}
.tm02-urgent-dot {
  display: inline-block;
  padding: 1px 7px;
  background: #9E221B;
  color: #FBF1E3;
  font-size: 11px;
  letter-spacing: 0.1em;
  border: 1px solid rgba(235, 198, 130, 0.5);
}
.tm02-book-frame {
  position: absolute;
  left: 50%;
  transform: translateX(-50%);
  width: min(1160px, calc(100% - 48px));
  top: 66px;
  bottom: 36px;
  max-height: 680px;
  margin: auto 0;
  z-index: 12;
  display: grid;
  grid-template-columns: minmax(0, 1.05fr) minmax(0, 1fr);
  gap: 16px;
}
.tm02-page {
  position: relative;
  box-sizing: border-box;
  min-width: 0;
  min-height: 0;
  padding: clamp(16px, 2vw, 28px);
  overflow-y: auto;
  display: flex;
  flex-direction: column;
  gap: 12px;
  background:
    radial-gradient(ellipse at 30% 18%, rgba(255, 252, 244, 0.85) 0%, rgba(240, 229, 206, 0.96) 65%, rgba(224, 208, 178, 0.98) 100%);
  border: 2px solid #4A3927;
  border-top: 6px solid #2A2017;
  border-bottom: 6px solid #2A2017;
  border-radius: 6px;
  box-shadow: 0 18px 42px rgba(0, 0, 0, 0.62), inset 0 0 26px rgba(114, 84, 46, 0.16);
  color: #1F1812;
}
.tm02-mem-head {
  display: flex;
  flex-direction: column;
  gap: 6px;
  border-bottom: 1.5px solid rgba(118, 92, 58, 0.34);
  padding-bottom: 10px;
}
.tm02-mem-title-row {
  display: flex;
  align-items: center;
  gap: 8px;
  flex-wrap: wrap;
}
.tm02-mem-title {
  margin: 0;
  font-size: 17.5px;
  font-weight: 700;
  color: #6B1A14;
  line-height: 1.35;
}
.tm02-mem-author {
  font-size: 13px;
  font-weight: 600;
  color: #5A4630;
}
.tm02-mem-body {
  font: 17px/1.9 var(--tm-kaiti, serif);
  text-indent: 2em;
  padding: 3px 2px;
  line-height: 1.85;
  color: #211912;
  white-space: pre-line;
}

.tm02-cabinet-card {
  padding: 10px 12px;
  background: rgba(255, 250, 238, 0.78);
  border: 1px solid rgba(138, 110, 68, 0.45);
  border-left: 3.5px solid #96723B;
  border-radius: 4px;
  font-size: 14.5px;
  line-height: 1.75;
  color: #2C2218;
}
.tm02-whisper-card {
  padding: 10px 12px;
  background: linear-gradient(135deg, #211B15 0%, #16120E 100%);
  border: 1px solid #C6A055;
  border-radius: 4px;
  font-size: 12.5px;
  line-height: 1.6;
  color: #EFE0BC;
  display: flex;
  align-items: center;
  justify-content: space-between;
  gap: 10px;
}
.tm02-ai-box {
  display: flex;
  flex-direction: column;
  gap: 8px;
  padding: 12px 14px;
  background: rgba(255, 250, 240, 0.85);
  border: 1.5px solid rgba(158, 34, 27, 0.45);
  border-radius: 6px;
}
.tm02-ai-head {
  display: flex;
  align-items: center;
  justify-content: space-between;
  gap: 8px;
  flex-wrap: wrap;
}
.tm02-ai-textarea {
  width: 100%;
  min-height: 106px;
  resize: vertical;
  padding: 10px 12px;
  background: #FFFBF2;
  border: 1px solid rgba(148, 96, 54, 0.48);
  border-radius: 4px;
  font-family: var(--tm-ui-font, "Microsoft YaHei UI", "Noto Sans SC", sans-serif);
  font-size: 14.5px;
  line-height: 1.72;
  color: #8C1A13;
  font-weight: 600;
  outline: none;
  box-sizing: border-box;
}
.tm02-ai-textarea:focus {
  border-color: #A6221A;
  box-shadow: 0 0 0 2px rgba(166, 34, 26, 0.16);
}
.tm02-ai-textarea::placeholder {
  color: #8B7358;
  font-weight: 400;
}

.tm02-chip {
  font-family: inherit;
  font-size: 14px;
  padding: 5px 12px;
  border-radius: 12px;
  background: rgba(158, 34, 27, 0.08);
  border: 1px solid rgba(158, 34, 27, 0.32);
  color: #7D1B14;
  cursor: pointer;
}
.tm02-chip:hover {
  background: #9E221B;
  color: #FFF5E6;
}
.tm02-opt-list {
  display: flex;
  flex-direction: column;
  gap: 7px;
}
.tm02-opt-card {
  text-align: left;
  font-family: inherit;
  padding: 9px 12px;
  background: rgba(255, 250, 238, 0.78);
  border: 1px solid rgba(114, 88, 56, 0.42);
  border-radius: 5px;
  cursor: pointer;
  display: flex;
  flex-direction: column;
  gap: 3px;
  color: #261C14;
  transition: border-color 0.14s ease, background 0.14s ease;
}
.tm02-opt-card:hover {
  border-color: #9E221B;
  background: #FFF9EC;
}
.tm02-opt-card.active {
  background: rgba(158, 34, 27, 0.11);
  border: 1.5px solid #9E221B;
}
.tm02-opt-card-title {
  font-size: 15px;
  font-weight: 700;
  color: #2A1D13;
}
.tm02-opt-card.active .tm02-opt-card-title {
  color: #8E1A13;
}
.tm02-opt-card-sub {
  font-size: 13.5px;
  color: #614629;
  line-height: 1.45;
}

.tm02-page > * { flex-shrink: 0; }
.tm02-topbar-meta select {
  background: #241c16;
  border: 0;
  max-width: min(48vw, 420px);
  font: inherit;
  color: #ffe8b2;
  cursor: pointer;
}
.tm02-nav-arrow { white-space: nowrap; padding: 5px 10px; }
.tm02-mem-title, .tm02-ledger strong { font-family: var(--tm-kaiti, serif); }
.tm02-mem-title { font-size: 21px; }
.tm02-cabinet-card strong, .tm02-opt-card strong { color: #86271c; }
.tm02-ledger {
  margin-top: auto;
  border-block: 1px solid #966e3d66;
  padding: 12px 0;
  color: #583c24;
  display: flex;
  align-items: center;
  gap: 6px 14px;
  flex-wrap: wrap;
  font-size: 13.5px;
}
.tm02-ledger strong { font-size: 16px; color: #722016; }
.tm02-last { font-size: 14px; color: #28524d; line-height: 1.6; }
.tm02-rescript {
  border-block: 1px solid #ab776466;
  padding: 10px 6px;
  color: #86271c;
  font: 17px/1.65 var(--tm-kaiti, serif);
}
.tm02-rescript .tm02-ai-head { margin-top: 10px; }
.tm02-rescript small { font: 14px/1.6 var(--tm-ui-font, sans-serif); color: #6e4d2e; }
.tm02-write-toggle {
  background: transparent;
  color: #722016;
  padding: 6px;
  border: none;
  border-bottom: 1px solid #94613370;
  cursor: pointer;
  font: inherit;
}
.tm02-hand .tm02-ai-box { margin-top: 10px; }
@media (max-width: 780px) {
  .tm02-topbar-meta {
    top: 8px;
    left: 8px;
    right: 102px;
    padding: 4px 7px;
    gap: 5px;
    font-size: 12px;
    letter-spacing: 0.04em;
    overflow-x: auto;
  }
  .tm02-topbar-meta select {
    max-width: 100%;
    min-width: 0;
    flex: 1;
    font-size: 13px;
  }
  .tm02-nav-arrow {
    padding: 3px 7px;
    font-size: 11.5px;
  }
  .tm02-book-frame {
    display: flex;
    flex-direction: column;
    gap: 10px;
    overflow-y: auto;
    -webkit-overflow-scrolling: touch;
    width: calc(100% - 16px);
    top: 48px;
    bottom: max(8px, env(safe-area-inset-bottom, 8px));
    max-height: none;
    margin: 0;
  }
  .tm02-page {
    padding: 13px;
    overflow-y: visible;
    flex: none;
    gap: 9px;
  }
  .tm02-mem-title { font-size: 17px; }
  .tm02-mem-body { font-size: 15px; line-height: 1.72; text-indent: 1.5em; }
  .tm02-ai-textarea { min-height: 76px; font-size: 15px; }
}
@media (max-height: 540px) {
  .tm02-topbar-meta {
    top: 6px;
    left: 8px;
    right: auto;
    max-width: calc(100% - 116px);
    padding: 3px 8px;
    gap: 6px;
    font-size: 12px;
    letter-spacing: 0.05em;
  }
  .tm02-topbar-meta select {
    max-width: 34vw;
    font-size: 12px;
  }
  .tm02-nav-arrow {
    padding: 2px 7px;
    font-size: 11.5px;
  }
  .tm02-book-frame {
    display: grid;
    grid-template-columns: minmax(0, 1.05fr) minmax(0, 1fr);
    gap: 10px;
    width: calc(100% - 16px);
    top: 42px;
    bottom: 6px;
    max-height: none;
    margin: 0;
    overflow: hidden;
  }
  .tm02-page {
    padding: 10px 12px;
    gap: 7px;
    overflow-y: auto;
    -webkit-overflow-scrolling: touch;
    flex: initial;
    border-top-width: 4px;
    border-bottom-width: 4px;
  }
  .tm02-mem-head { padding-bottom: 5px; gap: 3px; }
  .tm02-mem-title { font-size: 16px; }
  .tm02-mem-author { font-size: 11.5px; }
  .tm02-mem-body { font-size: 13.5px; line-height: 1.62; text-indent: 1.5em; }
  .tm02-cabinet-card,
  .tm02-whisper-card { padding: 6px 9px; font-size: 12.5px; line-height: 1.5; }
  .tm02-opt-card { padding: 6px 9px; gap: 2px; }
  .tm02-opt-card-title { font-size: 13px; }
  .tm02-opt-card-sub { font-size: 11.5px; }
  .tm02-ai-box { padding: 8px 10px; gap: 5px; }
  .tm02-ai-textarea { min-height: 52px; padding: 6px 9px; font-size: 13px; line-height: 1.5; }
  .tm02-chip { font-size: 12px; padding: 3px 9px; }
  .tm02-ledger { padding: 6px 0; font-size: 12px; }
  .tm02-rescript { padding: 6px 4px; font-size: 14px; }
}
`;
