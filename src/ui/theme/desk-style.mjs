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
@keyframes tm02-retire-glow {
  0%, 100% { box-shadow: 0 0 8px rgba(214, 172, 92, 0.32), inset 0 1px 0 rgba(255, 240, 200, 0.3); }
  50% { box-shadow: 0 0 18px rgba(235, 186, 94, 0.72), inset 0 1px 0 rgba(255, 246, 218, 0.55); }
}
.tm02-retire-btn {
  margin-left: 4px;
  font-family: inherit;
  font-size: 12px;
  font-weight: 700;
  letter-spacing: 0.12em;
  padding: 4px 12px;
  background: linear-gradient(180deg, #355650 0%, #203734 100%);
  color: #F3EAD6;
  border: 1px solid #C8A55C;
  border-radius: 3px;
  box-shadow: inset 0 1px 0 rgba(255, 242, 206, 0.28), 0 3px 10px rgba(0, 0, 0, 0.45);
  cursor: pointer;
  white-space: nowrap;
  transition: transform 0.14s ease, filter 0.14s ease;
}
.tm02-retire-btn.weary {
  background: linear-gradient(180deg, #6B4D25 0%, #3F2C14 100%);
  border-color: #EBC878;
  color: #FFF4DC;
  animation: tm02-retire-glow 2.4s ease-in-out infinite;
}
.tm02-retire-btn:hover:enabled {
  transform: translateY(-1px);
  filter: brightness(1.14);
}
.tm02-retire-btn:active:enabled {
  transform: translateY(1px) scale(0.98);
}

/* ========== 02 乾清宫 · 御案批红（清爽横排奏折 + AI 自由手写朱批） ========== */
.tm02-book-frame {
  position: absolute;
  left: 50%;
  transform: translateX(-50%);
  width: min(1160px, calc(100% - 48px));
  top: 66px;
  bottom: 76px;
  z-index: 12;
  display: grid;
  grid-template-columns: minmax(0, 1.05fr) minmax(0, 1fr);
  gap: 16px;
}
.tm02-page {
  position: relative;
  height: 100%;
  min-height: 0;
  padding: 18px 20px;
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
  flex: 1;
  min-height: 0;
  font-size: 14.5px;
  line-height: 1.85;
  color: #211912;
  white-space: pre-line;
}
.tm02-note-stack {
  display: flex;
  flex-direction: column;
  gap: 8px;
  margin-top: auto;
}
.tm02-cabinet-card {
  padding: 10px 12px;
  background: rgba(255, 250, 238, 0.78);
  border: 1px solid rgba(138, 110, 68, 0.45);
  border-left: 3.5px solid #96723B;
  border-radius: 4px;
  font-size: 13px;
  line-height: 1.6;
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
.tm02-chip-row {
  display: flex;
  flex-wrap: wrap;
  gap: 6px;
}
.tm02-chip {
  font-family: inherit;
  font-size: 11.5px;
  padding: 3px 9px;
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
  font-size: 13px;
  font-weight: 700;
  color: #2A1D13;
}
.tm02-opt-card.active .tm02-opt-card-title {
  color: #8E1A13;
}
.tm02-opt-card-sub {
  font-size: 12px;
  color: #6B563E;
  line-height: 1.45;
}

`;
