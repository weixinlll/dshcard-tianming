import {
  V4_SCREENS,
  createPlayerIntent,
  formatSilverWan,
  formatEraYearLabel,
  formatLunarMonth,
} from '../contracts.mjs';
import { WMP_createProjection, WMP_getProceduralMapCanvas, WMP_projectNode } from '../map-engine/parchment-renderer.mjs';

/**
 * Layer 4a V4 Museum-Grade Inner Scrolls — Part 3:
 * - 07 暖阁召对 (bg_07_warm_pavilion.jpg · Sunlit Warm Pavilion + Ink-Brush Stage Box)
 * - 08 坤宁宫雪夜 (bg_08_kunning_snow.jpg · Snowfall + Consort Portrait + Celadon Jade Scroll)
 * - 09 九边烽火 (bg_09_frontier_war_scroll.jpg · Charred-Wood Commander Plaque + Chess Map + 4 Command Plaques)
 * - 10 大明实录 (bg_10_chronicle_desk.jpg · Vertical-rl Woodblock Book + Gilt Armillary Sphere + 6-Peak Strata Mountains)
 *
 * Strictly decoupled from Layer 1/2/3/4b. All top-level identifiers globally unique for build.mjs bundling.
 */

const HAREM_V4_RANK_TABS = Object.freeze([
  { rankId: 'empress', label: '皇后' },
  { rankId: 'imperial_noble_consort', label: '皇贵妃' },
  { rankId: 'consort', label: '四妃' },
  { rankId: 'concubine', label: '九嫔' },
]);

const WAR_V4_FRONTIER_PROJ = WMP_createProjection('frontier', 100, 100);
const WAR_V4_GARRISON_PINS = Object.freeze({
  shaanxi_three_borders: {
    x: WAR_V4_FRONTIER_PROJ.project(110.2, 36.8)[0],
    y: WAR_V4_FRONTIER_PROJ.project(110.2, 36.8)[1],
    short: '陕西三边',
    commanderTitle: '三边总制',
  },
  xuanda: {
    x: WMP_projectNode('xuanda', WAR_V4_FRONTIER_PROJ, 42, 38)[0],
    y: WMP_projectNode('xuanda', WAR_V4_FRONTIER_PROJ, 42, 38)[1],
    short: '宣大重镇',
    commanderTitle: '宣大总督',
  },
  liaodong: {
    x: WMP_projectNode('liaodong', WAR_V4_FRONTIER_PROJ, 71, 35)[0],
    y: WMP_projectNode('liaodong', WAR_V4_FRONTIER_PROJ, 71, 35)[1],
    short: '辽东宁锦',
    commanderTitle: '辽东督师',
  },
});

const CHRONICLE_V4_STRATA_PEAKS = Object.freeze([
  { id: 'gentry', label: '士绅', baseX: 26 },
  { id: 'yeoman', label: '自耕农', baseX: 66 },
  { id: 'merchant', label: '盐海商', baseX: 108 },
  { id: 'military_household', label: '军户', baseX: 152 },
  { id: 'vagrant', label: '流民', baseX: 194 },
  { id: 'royal_clan', label: '宗室', baseX: 234 },
]);

const WAR_V4_EQUIPMENT_TIERS = Object.freeze({
  1: '冷兵常规营',
  2: '鸟铳神机营',
  3: '红夷火炮营',
  4: '天威精锐营',
});

function WAR_V4_computeGarrisonCombat(g) {
  if (!g) {
    return {
      equipLvl: 1,
      equipName: '冷兵常规营',
      training: 55,
      enemyPressure: 58,
      ourPower: 100,
      enemyPower: 128,
      winChance: 32,
      winTone: 'crimson',
      advice: '请先选择一处军镇查看战力',
    };
  }
  const equipLvl =
    typeof g.equipmentLevel === 'number' && Number.isFinite(g.equipmentLevel)
      ? Math.max(1, Math.min(4, Math.round(g.equipmentLevel)))
      : g.equippedCannons
        ? 3
        : 1;
  const equipName = WAR_V4_EQUIPMENT_TIERS[equipLvl] || '冷兵常规营';
  const training =
    typeof g.training === 'number' && Number.isFinite(g.training)
      ? Math.max(0, Math.min(100, Math.round(g.training)))
      : 55;
  const enemyPressure =
    typeof g.enemyPressure === 'number' && Number.isFinite(g.enemyPressure)
      ? Math.max(0, Math.min(100, Math.round(g.enemyPressure)))
      : g.id === 'liaodong'
        ? 76
        : g.id === 'xuanda'
          ? 62
          : 58;
  const troops = Number(g.troops) || 0;
  const morale = Number(g.morale) || 0;
  const loyalty = g.generalLoyalty ?? 70;
  const ourPower = Math.round(
    (troops / 1000) * 0.45 +
      training * 0.55 +
      equipLvl * 16 +
      morale * 0.45 +
      loyalty * 0.15
  );
  const enemyPower = Math.round(enemyPressure * 1.65 + 32);
  const winChance = Math.max(12, Math.min(92, Math.round(50 + (ourPower - enemyPower) * 0.65)));
  const winTone = winChance >= 65 ? 'emerald' : winChance >= 45 ? 'amber' : 'crimson';
  let advice = '敌势尚强，建议先招兵/练兵换装再战';
  if ((Number(g.supplyDays) || 0) < 10) {
    advice = '存粮不足10日，请先【紧急运粮】再议出兵';
  } else if (troops < 15000) {
    advice = '兵力不足1.5万，请先【招兵扩军】补充战力';
  } else if (morale < 20) {
    advice = '三军士气低迷，请先【犒赏三军】或【练兵列装】';
  } else if (winChance >= 65) {
    advice = '兵强马壮，宜挥师出击！';
  } else if (winChance >= 45) {
    advice = '势均力敌，可挥师一战或先练兵换装增胜算';
  }
  return {
    equipLvl,
    equipName,
    training,
    enemyPressure,
    ourPower,
    enemyPower,
    winChance,
    winTone,
    advice,
  };
}

function WAR_V4_extractOverseasRegions(dip) {
  const worldNodesMap = dip?.worldNodes && typeof dip.worldNodes === 'object' ? dip.worldNodes : {};
  let rawSource = [];
  if (Array.isArray(dip?.worldRegions) && dip.worldRegions.length > 0) {
    rawSource = dip.worldRegions;
  } else if (Array.isArray(dip?.kunyuWorldMap?.nodes) && dip.kunyuWorldMap.nodes.length > 0) {
    rawSource = dip.kunyuWorldMap.nodes;
  } else if (Object.keys(worldNodesMap).length > 0) {
    rawSource = Object.entries(worldNodesMap).map(([id, val]) => ({
      id,
      name: val?.name || id,
      layer: 'world',
      ...val,
    }));
  }

  const list = rawSource
    .filter(n => n && n.layer !== 'china' && n.sovereignty !== 'ming_core')
    .map(n => {
      const dyn = worldNodesMap[n.id] || {};
      return {
        id: n.id,
        name: n.name || n.shortTitle || n.id,
        shortTitle: n.shortTitle || n.name || n.id,
        polity: n.polity || dyn.polity || '海外邦国',
        distanceMonths: Number(n.distanceMonths || dyn.distanceMonths || 2),
        fogLevel: n.fogLevel || dyn.fogLevel || 'fogged',
        warState: n.warState || dyn.warState || 'peace',
        sovereignty: n.sovereignty || dyn.sovereignty || 'independent',
        defenseStrength: Number.isFinite(n.defenseStrength)
          ? n.defenseStrength
          : Number.isFinite(dyn.defenseStrength)
            ? dyn.defenseStrength
            : 48,
        campaignProgress: Number.isFinite(n.campaignProgress)
          ? n.campaignProgress
          : Number.isFinite(dyn.campaignProgress)
            ? dyn.campaignProgress
            : 0,
        attitude: Number.isFinite(n.attitude)
          ? n.attitude
          : Number.isFinite(dyn.attitude)
            ? dyn.attitude
            : Number(n.defaultAttitude ?? 0),
        tributeSilver: Number(n.tributeSilver ?? dyn.tributeSilver ?? 0),
      };
    });

  const rankOf = r => {
    if (r.warState === 'at_war') return 0;
    if (r.fogLevel === 'known' && r.sovereignty !== 'ming_vassal' && r.sovereignty !== 'ming_protectorate') return 1;
    if (r.fogLevel === 'rumored') return 2;
    if (r.fogLevel === 'known') return 3;
    return 4;
  };
  return list.sort((a, b) => rankOf(a) - rankOf(b) || a.distanceMonths - b.distanceMonths);
}

function CHRONICLE_V4_sanitizeProse(text) {
  return String(text || '')
    .replace(/。{2,}/g, '。')
    .replace(/；。/g, '。')
    .replace(/，。/g, '。')
    .trim();
}

const CHRONICLE_V4_EVENT_LABELS = Object.freeze({
  MONTHLY_REVENUE_COLLECTED: '户部核收天下岁赋钱粮',
  MONTHLY_EXPENDITURE_SETTLED: '度支核销军饷宗禄正供',
  REFORM_STARTED: '钦定颁诏推行祖制变法',
  REFORM_COMPLETED: '新政毕功，载入大明会典',
  GARRISON_MUTINY_ERUPTED: '边镇积欠军饷，营伍哗变告警',
  GARRISON_TROOPS_RECRUITED: '边镇召募新兵扩充战力',
  GARRISON_TRAINED_EQUIPPED: '九边操演战阵换装火器',
  GARRISON_OFFENSIVE_RESOLVED: '王师主动出击进剿敌寇',
  ESTATE_CONFISCATED: '锦衣卫籍没贪墨私庄充饷',
  MINISTER_PUNISHED: '圣断申饬惩处朝臣',
  MINISTER_APPOINTED: '吏部铨叙诏授堂官新职',
  MEMORIAL_RESCRIPTED: '乾清宫御案朱批章奏',
  EDICT_QUEUED: '用宝颁降黄绫圣旨',
  EDICT_EXECUTED: '六科挂号督办诏令落地',
  GRAND_CANAL_DREDGED: '发夫挑浚京杭漕运水道',
  VAGRANTS_RESETTLED: '开仓招抚四境流民归农',
  FRONTIER_TRUCE_SIGNED: '许开马市羁縻塞外休兵',
  SEA_BAN_POLICY_CHANGED: '更定海禁市舶通商方略',
  CLAN_STIPEND_CURBED: '铁腕核减远支宗藩冗禄',
  IMPERIAL_HEIR_TUTORED: '开文华殿经筵教习皇嗣',
  DYNASTIC_STRESS_CRITICAL: '四海民力困顿，天命气数告警',
});

const PALACE_WAR_CSS = `
/* ========== 07 暖阁召对 ========== */
.tm07-root {
  position: relative;
  width: 100%;
  height: 100%;
  min-height: 0;
  overflow: hidden;
  background: #1B1510;
  color: #F4E9D5;
  font-family: var(--tm-ui-font, "Microsoft YaHei UI", "Noto Sans SC", "PingFang SC", sans-serif);
}
.tm07-top-left {
  position: absolute;
  top: 18px;
  left: 24px;
  z-index: 28;
  display: flex;
  align-items: center;
  gap: 10px;
}
.tm07-plaque {
  padding: 7px 18px;
  background: rgba(20, 16, 12, 0.86);
  border: 1.5px solid #B8954F;
  box-shadow: inset 0 0 0 1px rgba(240, 212, 152, 0.2), 0 6px 18px rgba(0, 0, 0, 0.52);
  color: #EFE0BE;
  font-size: 16px;
  font-weight: 700;
  letter-spacing: 0.16em;
}
.tm07-bamboo-toggle {
  font-family: inherit;
  font-size: 12.5px;
  font-weight: 700;
  letter-spacing: 0.12em;
  padding: 7px 13px;
  background: linear-gradient(180deg, #2D4D47 0%, #1C3430 100%);
  color: #EDF6F2;
  border: 1px solid #96B59E;
  cursor: pointer;
  box-shadow: 0 4px 12px rgba(0, 0, 0, 0.45);
}
.tm07-bamboo-drawer {
  position: absolute;
  top: 64px;
  left: 24px;
  z-index: 36;
  width: 280px;
  max-height: 60vh;
  overflow-y: auto;
  background: rgba(22, 18, 14, 0.96);
  border: 1.5px solid #B8954F;
  box-shadow: 0 14px 36px rgba(0, 0, 0, 0.72);
  padding: 12px;
  display: flex;
  flex-direction: column;
  gap: 8px;
}
.tm07-drawer-tabs {
  display: grid;
  grid-template-columns: 1fr 1fr;
  gap: 6px;
}
.tm07-drawer-tab {
  font-family: inherit;
  font-size: 12px;
  padding: 5px;
  background: rgba(45, 38, 30, 0.9);
  color: #DDD0B8;
  border: 1px solid #6E5838;
  cursor: pointer;
}
.tm07-drawer-tab.active {
  background: #9E221B;
  color: #FFF5E6;
  border-color: #E7C278;
}
.tm07-slip-item {
  text-align: left;
  font-family: inherit;
  font-size: 13px;
  padding: 6px 10px;
  background: rgba(235, 224, 200, 0.1);
  color: #EFE3CC;
  border: 1px solid rgba(184, 149, 79, 0.32);
  border-left: 4px solid #3C7263;
  cursor: pointer;
}
.tm07-slip-item.active,
.tm07-slip-item:hover {
  background: rgba(158, 34, 27, 0.45);
  border-left-color: #E7C278;
}

/* Frameless Transparent Stage Sprite (07 Warm Pavilion) */
.tm07-actor-stage {
  position: absolute;
  left: 6%;
  bottom: 158px;
  height: 76%;
  width: min(38vw, 460px);
  z-index: 12;
  pointer-events: none;
  display: flex;
  align-items: flex-end;
  justify-content: center;
}

/* History Popover */
.tm07-history-pop {
  position: absolute;
  left: 5%;
  right: 5%;
  bottom: 204px;
  max-height: 44vh;
  overflow-y: auto;
  z-index: 34;
  background: rgba(20, 16, 12, 0.94);
  border: 1.5px solid #B8954F;
  padding: 14px 18px;
  box-shadow: 0 16px 40px rgba(0, 0, 0, 0.78);
}

/* Bottom Translucent Black-Gold Xuan Stage Box (1:1 vs Concept Art 07) */
.tm07-dialogue-box {
  position: absolute;
  left: 4.5%;
  right: 4.5%;
  bottom: 16px;
  min-height: 158px;
  max-height: 196px;
  z-index: 26;
  background: rgba(16, 13, 10, 0.9);
  border: 1.5px solid rgba(184, 149, 79, 0.75);
  box-shadow: inset 0 0 0 3px rgba(16, 13, 10, 0.9), inset 0 0 0 4px rgba(184, 149, 79, 0.28), 0 14px 34px rgba(0, 0, 0, 0.72);
  padding: 14px 18px;
  display: grid;
  grid-template-columns: auto minmax(0, 1fr);
  gap: 16px;
  align-items: stretch;
}
.tm07-vrole-tag {
  writing-mode: vertical-rl;
  text-orientation: upright;
  padding: 10px 8px;
  background: linear-gradient(180deg, #98221A 0%, #68130E 100%);
  border: 1.5px solid #DFB96E;
  color: #FFF4E4;
  font-size: 16px;
  font-weight: 700;
  letter-spacing: 0.22em;
  display: flex;
  align-items: center;
  justify-content: center;
}
.tm07-speech-col {
  display: flex;
  flex-direction: column;
  justify-content: space-between;
  gap: 8px;
  min-width: 0;
}
.tm07-speech-meta {
  display: flex;
  align-items: center;
  justify-content: space-between;
  font-size: 12.5px;
  color: #D8BE86;
  letter-spacing: 0.1em;
}
.tm07-speech-line {
  font-size: clamp(16px, 1.5vw, 20px);
  line-height: 1.62;
  color: #FAF2E3;
  letter-spacing: 0.06em;
  overflow-y: auto;
  max-height: 82px;
}
.tm07-ask-row {
  display: flex;
  gap: 8px;
  align-items: center;
}
.tm07-ask-input {
  flex: 1;
  background: rgba(244, 234, 214, 0.14);
  border: 1px solid rgba(198, 162, 92, 0.65);
  color: #FAF1DF;
  font-family: var(--tm-ui-font, "Microsoft YaHei UI", "Noto Sans SC", "PingFang SC", sans-serif);
  font-size: 14px;
  padding: 5px 10px;
  outline: none;
}
.tm07-ask-input::placeholder {
  color: #D2C3A7;
}
.tm07-ask-btn {
  font-family: inherit;
  font-size: 12.5px;
  font-weight: 700;
  letter-spacing: 0.14em;
  padding: 5px 14px;
  background: #9E221B;
  color: #FFF4E4;
  border: 1px solid #E2BE72;
  cursor: pointer;
}
.tm07-ask-btn:disabled {
  opacity: 0.42;
  cursor: default;
}

/* 3 Ink-Brush Sweep Option Strips (Right side of Warm Pavilion Box) */
.tm07-brush-choices {
  display: flex;
  flex-direction: column;
  justify-content: center;
  gap: 8px;
}
.tm07-brush-strip {
  font-family: inherit;
  font-size: 13.5px;
  font-weight: 700;
  letter-spacing: 0.1em;
  text-align: left;
  padding: 8px 16px 8px 14px;
  color: #F4E6C8;
  background: linear-gradient(90deg, rgba(14, 12, 10, 0.96) 0%, rgba(36, 30, 24, 0.92) 78%, rgba(36, 30, 24, 0.25) 100%);
  border: 0;
  border-left: 3px solid #B8954F;
  clip-path: polygon(0 0, 96% 4%, 100% 50%, 94% 96%, 0 100%);
  cursor: pointer;
  white-space: nowrap;
  overflow: hidden;
  text-overflow: ellipsis;
  transition: transform 0.14s ease, border-color 0.14s ease;
}
.tm07-brush-strip:hover:enabled {
  transform: translateX(4px);
  border-left-color: #E7BC66;
  color: #FFF8EA;
}
.tm07-brush-strip.counsel {
  border-left-color: #E5B95B;
  background: linear-gradient(90deg, rgba(132, 27, 20, 0.95) 0%, rgba(86, 20, 15, 0.88) 78%, rgba(86, 20, 15, 0.25) 100%);
}
.tm07-brush-strip:disabled {
  opacity: 0.45;
  cursor: default;
}

/* ========== 08 坤宁宫雪夜·工笔后宫与玉牒长卷 ========== */
.tm08-root {
  position: relative;
  width: 100%;
  height: 100%;
  min-height: 0;
  overflow: hidden;
  background: linear-gradient(180deg, #16212C 0%, #243342 100%);
  font-family: var(--tm-ui-font, "Microsoft YaHei UI", "Noto Sans SC", "PingFang SC", sans-serif);
}
/* Frameless Full-Height Stage Consort Sprite (08 Kunning Palace Snow Night) */
.tm08-consort-figure {
  position: absolute;
  left: 5.5%;
  bottom: 0;
  height: 88%;
  width: min(44vw, 520px);
  z-index: 12;
  pointer-events: none;
  display: flex;
  align-items: flex-end;
  justify-content: center;
}
.tm08-consort-badges {
  position: absolute;
  left: 24px;
  top: 22px;
  z-index: 24;
  display: flex;
  align-items: center;
  gap: 8px;
  flex-wrap: wrap;
}
.tm08-heart-whisper {
  font-family: var(--tm-kaiti, "STKaiti", "KaiTi", serif);
  font-size: 12px;
  line-height: 1.48;
  font-style: italic;
  color: #8E1F17;
  background: linear-gradient(90deg, rgba(255, 246, 236, 0.92), rgba(246, 232, 206, 0.72));
  border-left: 3px solid #A8281E;
  border-radius: 0 4px 4px 0;
  padding: 5px 10px;
  display: -webkit-box;
  -webkit-line-clamp: 2;
  -webkit-box-orient: vertical;
  overflow: hidden;
}
.tm08-heart-whisper.locked {
  font-style: normal;
  color: #6B563F;
  background: rgba(232, 220, 194, 0.52);
  border-left-color: #B49A6A;
}
.tm08-echo-slip {
  font-size: 11.5px;
  line-height: 1.45;
  color: #413122;
  background: rgba(250, 243, 226, 0.88);
  border: 1px solid rgba(182, 148, 86, 0.55);
  border-radius: 4px;
  padding: 5px 9px;
  display: -webkit-box;
  -webkit-line-clamp: 2;
  -webkit-box-orient: vertical;
  overflow: hidden;
}
.tm08-echo-slip.alert {
  border-color: rgba(176, 48, 36, 0.72);
  background: linear-gradient(90deg, rgba(255, 241, 235, 0.92), rgba(250, 241, 222, 0.88));
}
.tm08-echo-slip strong {
  color: #9A2219;
  font-weight: 700;
  margin-right: 4px;
}
.tm08-tavern-hint {
  font-size: 11px;
  line-height: 1.45;
  color: #6B5741;
  text-align: center;
  padding: 2px 6px 0;
  opacity: 0.88;
  letter-spacing: 0.03em;
}
.tm08-status-chip {
  font-size: 11px;
  font-weight: 700;
  padding: 2px 8px;
  border-radius: 10px;
  letter-spacing: 0.06em;
  white-space: nowrap;
}
.tm08-status-chip.pregnant {
  background: linear-gradient(180deg, #B92D22, #861B13);
  color: #FFF4DC;
  border: 1px solid #F2D186;
}
.tm08-status-chip.cold {
  background: rgba(54, 72, 92, 0.9);
  color: #DCE9F5;
  border: 1px solid #96B5CF;
}
.tm08-action-grid-sub {
  display: grid;
  grid-template-columns: repeat(4, minmax(0, 1fr));
  gap: 6px;
}
.tm08-sub-btn {
  font-family: inherit;
  font-size: 12px;
  font-weight: 700;
  letter-spacing: 0.06em;
  padding: 6px 4px;
  background: linear-gradient(180deg, #4B6B62 0%, #2C453E 100%);
  color: #F6EFE0;
  border: 1px solid #C6A258;
  border-radius: 3px;
  cursor: pointer;
  white-space: nowrap;
}
.tm08-sub-btn:hover:enabled {
  filter: brightness(1.12);
}
.tm08-sub-btn:disabled {
  opacity: 0.42;
  cursor: default;
}
.tm08-drawer-toggle {
  font-family: inherit;
  font-size: 11.5px;
  font-weight: 700;
  letter-spacing: 0.08em;
  padding: 4px 10px;
  width: 100%;
  background: rgba(112, 86, 52, 0.14);
  color: #4A3826;
  border: 1px dashed #8E7247;
  border-radius: 3px;
  cursor: pointer;
}
.tm08-detail-drawer {
  display: flex;
  flex-direction: column;
  gap: 7px;
  padding: 8px 10px;
  background: rgba(248, 241, 226, 0.72);
  border: 1px solid rgba(142, 114, 71, 0.45);
  border-radius: 3px;
  font-size: 12px;
  color: #2E2318;
}
.tm08-consort-roster {
  display: flex;
  gap: 5px;
  flex-wrap: wrap;
}
.tm08-roster-dot {
  font-family: inherit;
  font-size: 11px;
  font-weight: 700;
  padding: 2px 8px;
  background: rgba(34, 48, 56, 0.85);
  color: #E6D8BC;
  border: 1px solid rgba(196, 160, 88, 0.52);
  border-radius: 12px;
  cursor: pointer;
}
.tm08-roster-dot.active {
  background: #9E221B;
  color: #FFF4E2;
  border-color: #F4D58D;
}
.tm08-mem-line {
  font-size: 11.5px;
  line-height: 1.45;
  color: #4A3726;
  padding-left: 6px;
  border-left: 2px solid #9E221B;
}

/* Celadon-Brocade Double-Roller Hanging Scroll (玉牒 · 后宫与外戚录 — Silk damask + carved jade rollers) */
.tm08-jade-scroll-wrap {
  position: absolute;
  right: 8.5%;
  top: 6.5%;
  bottom: 5.5%;
  width: min(41.5%, 540px);
  z-index: 18;
  display: flex;
  flex-direction: column;
}
.tm08-scroll-roller {
  height: 22px;
  flex: none;
  background: linear-gradient(180deg, #74988C 0%, #44665D 48%, #253B36 100%);
  border: 1.5px solid #C8A55C;
  border-radius: 11px;
  box-shadow: inset 0 1px 0 rgba(235, 248, 240, 0.32), 0 6px 16px rgba(0, 0, 0, 0.56);
  position: relative;
}
.tm08-scroll-roller::before,
.tm08-scroll-roller::after {
  content: "";
  position: absolute;
  top: 2px;
  bottom: 2px;
  width: 12px;
  border-radius: 6px;
  background: linear-gradient(180deg, #E6C77A, #947130);
}
.tm08-scroll-roller::before { left: 4px; }
.tm08-scroll-roller::after { right: 4px; }
.tm08-scroll-body {
  position: relative;
  flex: 1;
  min-height: 0;
  margin: 0 14px;
  background:
    repeating-linear-gradient(45deg, rgba(184, 149, 79, 0.055) 0 1px, transparent 1px 9px),
    repeating-linear-gradient(-45deg, rgba(184, 149, 79, 0.045) 0 1px, transparent 1px 9px),
    linear-gradient(180deg, #273E49 0%, #1C2F39 100%);
  border-left: 2px solid #C6A258;
  border-right: 2px solid #C6A258;
  padding: 12px 14px 12px 46px;
  display: flex;
  flex-direction: column;
  gap: 10px;
  box-shadow: 0 20px 44px rgba(0, 0, 0, 0.62), inset 0 0 28px rgba(10, 18, 24, 0.45);
}
.tm08-scroll-banner {
  align-self: center;
  padding: 5px 24px;
  background: linear-gradient(90deg, #CBB380 0%, #EFE2C4 22%, #EFE2C4 78%, #CBB380 100%);
  border: 1.5px solid #8E6E36;
  border-radius: 14px;
  color: #1D1712;
  font-size: clamp(16px, 1.5vw, 20px);
  font-weight: 700;
  letter-spacing: 0.18em;
}
.tm08-rank-rail {
  position: absolute;
  left: 6px;
  top: 62px;
  bottom: 24px;
  display: flex;
  flex-direction: column;
  justify-content: space-around;
  gap: 6px;
  z-index: 4;
}
.tm08-rank-tab {
  writing-mode: vertical-rl;
  text-orientation: upright;
  font-family: inherit;
  font-size: 13px;
  font-weight: 700;
  letter-spacing: 0.16em;
  padding: 10px 6px;
  background: linear-gradient(180deg, #324A53 0%, #1E3139 100%);
  color: #DFD0AE;
  border: 1.5px solid #C8A55C;
  border-radius: 12px;
  text-shadow: 0 1px 3px rgba(0, 0, 0, 0.7);
  cursor: pointer;
}
.tm08-rank-tab.active {
  background: linear-gradient(180deg, #F4E4BE 0%, #D4B26C 100%);
  color: #261A0E;
  border-color: #FFF2CC;
  text-shadow: none;
  box-shadow: 0 0 12px rgba(235, 198, 114, 0.65);
}
.tm08-rank-tab:disabled {
  opacity: 0.68;
  color: #D2C3A1;
  border-color: rgba(200, 165, 92, 0.62);
  cursor: default;
}

.tm08-xuan-inner {
  flex: 1;
  min-height: 0;
  background:
    repeating-linear-gradient(0deg, rgba(112, 88, 58, 0.04) 0 1px, transparent 1px 5px),
    repeating-linear-gradient(118deg, rgba(132, 104, 68, 0.03) 0 1px, transparent 1px 10px),
    radial-gradient(circle at 22% 18%, rgba(255, 250, 236, 0.55), transparent 56%),
    radial-gradient(circle at 84% 86%, rgba(138, 105, 62, 0.24), transparent 58%),
    linear-gradient(180deg, #EFE5D0 0%, #DFCEAF 100%);
  border: 1.5px solid #967B4C;
  box-shadow: inset 0 0 32px rgba(84, 58, 30, 0.24), inset 0 0 0 3px rgba(248, 240, 222, 0.65);
  padding: 14px 16px;
  color: #1F1914;
  display: flex;
  flex-direction: column;
  justify-content: space-between;
  gap: 8px;
  overflow-y: auto;
  scrollbar-width: none;
  -ms-overflow-style: none;
}
.tm08-xuan-inner::-webkit-scrollbar,
.tm07-speech-line::-webkit-scrollbar,
.tm07-history-pop::-webkit-scrollbar,
.tm07-bamboo-drawer::-webkit-scrollbar,
.tm10-vchronicle::-webkit-scrollbar {
  display: none;
}
.tm08-consort-title {
  font-size: clamp(18px, 1.75vw, 24px);
  font-weight: 700;
  letter-spacing: 0.14em;
  color: #1D1712;
  display: flex;
  align-items: center;
  gap: 10px;
}
.tm08-select-consort-btn {
  font-family: inherit;
  font-size: 11px;
  font-weight: 700;
  letter-spacing: 0.1em;
  padding: 3px 9px;
  color: #FFF4E2;
  background: linear-gradient(180deg, #B53328 0%, #7F1A13 100%);
  border: 1px solid #DFB96E;
  border-radius: 3px;
  box-shadow: inset 0 1px 0 rgba(255, 238, 200, 0.35), 0 2px 6px rgba(0, 0, 0, 0.25);
  cursor: pointer;
  white-space: nowrap;
  margin-left: auto;
  transition: transform 0.12s ease, filter 0.12s ease;
}
.tm08-select-consort-btn:hover:enabled {
  transform: translateY(-1px);
  filter: brightness(1.1);
}
.tm08-select-consort-btn:disabled {
  opacity: 0.45;
  cursor: default;
}
.tm08-kin-box {
  padding: 8px 10px;
  border: 2px solid #9E221B;
  box-shadow: inset 0 0 0 2px #EFE5D1, inset 0 0 0 3px rgba(158, 34, 27, 0.45);
  background: rgba(158, 34, 27, 0.05);
  font-size: 13px;
  line-height: 1.5;
  color: #361C16;
}
.tm08-heir-row {
  display: flex;
  align-items: center;
  justify-content: space-between;
  gap: 10px;
  flex-wrap: wrap;
}
.tm08-heir-medallions {
  display: flex;
  align-items: center;
  gap: 8px;
}
.tm08-heir-roundel {
  font-family: inherit;
  padding: 5px 10px;
  border-radius: 20px;
  background: radial-gradient(circle at 35% 30%, #F7EFE0, #D9C9AA);
  border: 1.5px solid #594A38;
  color: #1F1813;
  font-size: 12px;
  font-weight: 700;
  cursor: pointer;
}
.tm08-heir-roundel:hover:enabled {
  border-color: #9E221B;
  color: #9E221B;
}
.tm08-clan-strip {
  display: flex;
  align-items: center;
  justify-content: space-between;
  font-size: 12px;
  color: #544637;
  padding-top: 4px;
  border-top: 1px dashed rgba(94, 74, 52, 0.35);
}
.tm08-curb-seal {
  font-family: inherit;
  font-size: 11.5px;
  font-weight: 700;
  padding: 2px 9px;
  background: #9E221B;
  color: #FFF4E4;
  border: 1px solid #69140E;
  cursor: pointer;
}
.tm08-curb-seal:disabled {
  opacity: 0.4;
  cursor: default;
}
.tm08-btn-trio {
  display: grid;
  grid-template-columns: repeat(3, minmax(0, 1fr));
  gap: 9px;
}
.tm08-vintage-btn {
  font-family: inherit;
  font-size: 13.5px;
  font-weight: 700;
  letter-spacing: 0.12em;
  padding: 9px 6px;
  background: linear-gradient(180deg, #52736A 0%, #334F48 56%, #243A34 100%);
  color: #F6EFE0;
  border: 1.5px solid #C8A55C;
  box-shadow: inset 0 1px 0 rgba(255, 246, 222, 0.28), inset 0 -2px 4px rgba(10, 22, 18, 0.45), 0 3px 8px rgba(0, 0, 0, 0.26);
  border-radius: 4px;
  cursor: pointer;
  transition: transform 0.12s ease, filter 0.12s ease;
}
.tm08-vintage-btn.crimson {
  background: linear-gradient(180deg, #B32E24 0%, #841C14 58%, #63120C 100%);
}
.tm08-vintage-btn:hover:enabled {
  transform: translateY(-1px);
  filter: brightness(1.1);
}
.tm08-vintage-btn:active:enabled {
  transform: translateY(1px) scale(0.985);
}
.tm08-vintage-btn:disabled {
  opacity: 0.42;
  cursor: default;
}

/* ========== 09 兵部战事·可缩放天下军情沙盘 ========== */
.tm09-root {
  position: relative;
  width: 100%;
  height: 100%;
  min-height: 0;
  overflow: hidden;
  touch-action: none;
  cursor: grab;
  background: #171513;
  font-family: var(--tm-ui-font, "Microsoft YaHei UI", "Noto Sans SC", "PingFang SC", sans-serif);
}
.tm09-root.panning {
  cursor: grabbing;
}
.tm09-viewport {
  position: absolute;
  inset: 0;
  overflow: hidden;
  z-index: 1;
}
.tm09-panzoom-layer {
  position: absolute;
  inset: 0;
  transform-origin: center center;
  will-change: transform;
}
.tm09-panzoom-layer.smooth {
  transition: transform 240ms cubic-bezier(0.22, 0.85, 0.3, 1);
}
.tm09-header-plaque {
  position: absolute;
  left: 116px;
  top: 12px;
  z-index: 24;
  padding: 7px 14px;
  background: rgba(20, 16, 12, 0.88);
  backdrop-filter: blur(6px);
  border: 1.3px solid rgba(204, 168, 92, 0.82);
  border-radius: 5px;
  box-shadow: inset 0 0 0 1px rgba(240, 212, 152, 0.16), 0 6px 16px rgba(0, 0, 0, 0.44);
  color: #F4E7C9;
  transition: opacity 0.18s ease, background 0.18s ease;
}
.tm09-header-plaque:hover {
  background: rgba(20, 16, 12, 0.96);
}
.tm09-header-title {
  font-size: clamp(14.5px, 1.35vw, 17.5px);
  font-weight: 700;
  letter-spacing: 0.08em;
}
.tm09-header-sub {
  margin-top: 2px;
  font-size: 12px;
  color: #E2CA96;
  letter-spacing: 0.04em;
}

/* Top Clickable Theater Quick-Switch Bar (战区快速切换条) */
.tm09-zone-bar {
  position: absolute;
  left: 38px;
  top: 72px;
  z-index: 24;
  display: flex;
  align-items: center;
  gap: 6px;
  flex-wrap: wrap;
  padding: 4px 8px;
  background: rgba(20, 16, 12, 0.84);
  backdrop-filter: blur(6px);
  border: 1px solid rgba(196, 160, 88, 0.56);
  border-radius: 5px;
  box-shadow: 0 4px 14px rgba(0, 0, 0, 0.36);
}
.tm09-zone-prefix {
  font-size: 11.5px;
  font-weight: 700;
  color: #D6BC88;
  letter-spacing: 0.04em;
  margin-right: 2px;
}
.tm09-zone-pill {
  position: relative;
  display: inline-flex;
  align-items: center;
  gap: 5px;
  font-family: inherit;
  font-size: 12px;
  font-weight: 700;
  letter-spacing: 0.04em;
  padding: 4px 10px;
  background: rgba(44, 36, 28, 0.88);
  color: #EBDAC0;
  border: 1px solid rgba(186, 152, 86, 0.45);
  border-radius: 4px;
  cursor: pointer;
  transition: background 0.15s ease, border-color 0.15s ease, transform 0.12s ease;
}
.tm09-zone-pill:hover {
  background: rgba(68, 54, 40, 0.94);
  border-color: #ECC97A;
  color: #FFF8E8;
  transform: translateY(-1px);
}
.tm09-zone-pill.active {
  background: linear-gradient(180deg, #B32B21 0%, #801912 100%);
  border-color: #F2D082;
  color: #FFF6E6;
  box-shadow: 0 2px 10px rgba(158, 34, 27, 0.48);
}
.tm09-zone-dot {
  width: 7px;
  height: 7px;
  border-radius: 50%;
  background: #FF4838;
  box-shadow: 0 0 8px #FF5848;
  flex: none;
}

/* Expanded Left Theater Military Intelligence Card (战区军情与战力总览卡) */
.tm09-intel-card {
  position: absolute;
  left: 38px;
  top: 112px;
  width: clamp(246px, 21.8vw, 282px);
  max-height: calc(100% - 216px);
  overflow-y: auto;
  scrollbar-width: none;
  -ms-overflow-style: none;
  z-index: 23;
  padding: 10px 11px;
  background: linear-gradient(180deg, rgba(28, 22, 16, 0.92) 0%, rgba(17, 13, 10, 0.95) 100%);
  backdrop-filter: blur(8px);
  border: 1.3px solid rgba(196, 160, 88, 0.74);
  border-radius: 7px;
  box-shadow: 0 12px 28px rgba(0, 0, 0, 0.54), inset 0 0 0 1px rgba(240, 212, 152, 0.14);
  color: #F4E7CC;
  display: flex;
  flex-direction: column;
  gap: 8px;
}
.tm09-intel-card::-webkit-scrollbar,
.tm09-overseas-list::-webkit-scrollbar {
  display: none;
}
.tm09-intel-head {
  display: flex;
  align-items: center;
  gap: 9px;
  padding-bottom: 7px;
  border-bottom: 1px solid rgba(196, 160, 88, 0.28);
}
.tm09-intel-portrait {
  width: 46px;
  height: 54px;
  flex: none;
  border: 1.2px solid #B59150;
  border-radius: 4px;
  overflow: hidden;
  background: #2C2119;
}
.tm09-intel-portrait img {
  width: 100%;
  height: 100%;
  object-fit: cover;
  object-position: center top;
  filter: sepia(0.2) contrast(1.05);
}
.tm09-intel-who {
  min-width: 0;
  flex: 1;
  display: flex;
  flex-direction: column;
  gap: 3px;
}
.tm09-intel-role {
  font-size: 13px;
  font-weight: 700;
  color: #F4DCA4;
  letter-spacing: 0.05em;
  white-space: nowrap;
  overflow: hidden;
  text-overflow: ellipsis;
}
.tm09-intel-cmd-meta {
  display: flex;
  flex-wrap: wrap;
  gap: 6px;
  font-size: 11px;
  color: #D8C7A6;
}
.tm09-intel-badge {
  display: inline-flex;
  align-items: center;
  width: fit-content;
  font-size: 10.5px;
  font-weight: 700;
  padding: 1px 6px;
  border-radius: 3px;
  background: rgba(58, 122, 92, 0.28);
  border: 1px solid rgba(98, 186, 142, 0.45);
  color: #9EE6BE;
}
.tm09-intel-badge.warn {
  background: rgba(168, 36, 26, 0.34);
  border-color: rgba(240, 110, 96, 0.65);
  color: #FFC6BF;
}
.tm09-kpi-pair {
  display: grid;
  grid-template-columns: 1fr 1fr;
  gap: 6px;
}
.tm09-kpi-box {
  padding: 5px 8px;
  background: rgba(244, 232, 206, 0.07);
  border: 1px solid rgba(196, 160, 88, 0.28);
  border-radius: 5px;
  display: flex;
  flex-direction: column;
  gap: 1px;
}
.tm09-kpi-label {
  font-size: 10.5px;
  color: #CBB994;
}
.tm09-kpi-val {
  font-size: 14px;
  font-weight: 700;
  color: #FFF4DC;
  letter-spacing: 0.03em;
}
.tm09-kpi-val.danger {
  color: #FF8C7E;
}
.tm09-kpi-val.warn {
  color: #F4CB6A;
}
.tm09-equip-row {
  padding: 6px 8px;
  background: rgba(196, 160, 88, 0.11);
  border: 1px solid rgba(206, 170, 98, 0.42);
  border-radius: 5px;
  display: flex;
  align-items: center;
  justify-content: space-between;
  gap: 6px;
}
.tm09-equip-left {
  display: flex;
  flex-direction: column;
  gap: 1px;
  min-width: 0;
}
.tm09-equip-name {
  font-size: 12.5px;
  font-weight: 700;
  color: #F6DF9E;
  white-space: nowrap;
}
.tm09-equip-pips {
  display: inline-flex;
  gap: 3px;
  flex: none;
}
.tm09-equip-pip {
  width: 9px;
  height: 9px;
  border-radius: 2px;
  background: rgba(255, 240, 204, 0.14);
  border: 1px solid rgba(196, 160, 88, 0.45);
}
.tm09-equip-pip.on {
  background: linear-gradient(180deg, #F4CE74 0%, #B8862D 100%);
  border-color: #FFF0BE;
  box-shadow: 0 0 6px rgba(242, 202, 108, 0.55);
}
.tm09-bars-col {
  display: flex;
  flex-direction: column;
  gap: 6px;
}
.tm09-bar-item {
  display: flex;
  flex-direction: column;
  gap: 3px;
}
.tm09-bar-head {
  display: flex;
  justify-content: space-between;
  align-items: center;
  font-size: 11px;
  color: #E2D1AE;
}
.tm09-bar-head strong {
  font-size: 11.5px;
  color: #FFF3D8;
}
.tm09-bar-track {
  height: 6px;
  border-radius: 99px;
  background: rgba(255, 244, 220, 0.13);
  overflow: hidden;
}
.tm09-bar-fill {
  height: 100%;
  border-radius: 99px;
  transition: width 220ms ease;
}
.tm09-bar-fill.gold {
  background: linear-gradient(90deg, #B5822A, #F0CB72);
}
.tm09-bar-fill.jade {
  background: linear-gradient(90deg, #27785E, #56C998);
}
.tm09-bar-fill.crimson {
  background: linear-gradient(90deg, #9E241A, #EC5E50);
}
.tm09-forecast-box {
  padding: 7px 9px;
  border-radius: 6px;
  background: rgba(12, 10, 8, 0.66);
  border: 1px solid rgba(196, 160, 88, 0.45);
  display: flex;
  flex-direction: column;
  gap: 3px;
}
.tm09-forecast-box.emerald {
  border-color: rgba(74, 206, 140, 0.62);
  background: rgba(18, 48, 36, 0.58);
}
.tm09-forecast-box.amber {
  border-color: rgba(238, 192, 88, 0.6);
  background: rgba(52, 38, 14, 0.56);
}
.tm09-forecast-box.crimson {
  border-color: rgba(232, 88, 76, 0.62);
  background: rgba(58, 18, 14, 0.58);
}
.tm09-forecast-top {
  display: flex;
  align-items: baseline;
  justify-content: space-between;
  gap: 6px;
}
.tm09-forecast-title {
  font-size: 11.5px;
  font-weight: 700;
  color: #EFE0BE;
}
.tm09-forecast-pct {
  font-size: 17px;
  font-weight: 800;
  letter-spacing: 0.02em;
}
.tm09-forecast-pct.emerald { color: #56E09B; }
.tm09-forecast-pct.amber { color: #F7CB63; }
.tm09-forecast-pct.crimson { color: #FF7B6E; }
.tm09-forecast-power {
  font-size: 10.5px;
  color: #C9B796;
}
.tm09-forecast-advice {
  font-size: 11.5px;
  line-height: 1.4;
  color: #FAF0D8;
  font-weight: 600;
}

/* Interactive Garrison Chess Pieces on the War Scroll */
.tm09-garrison-pin {
  position: absolute;
  transform: translate(-50%, -50%);
  z-index: 20;
  background: none;
  border: 0;
  padding: 0;
  cursor: pointer;
  display: flex;
  flex-direction: column;
  align-items: center;
  gap: 3px;
  font-family: inherit;
  transition: filter 0.16s ease;
}
.tm09-garrison-pin:hover {
  filter: brightness(1.08);
  z-index: 24;
}
.tm09-chess-piece {
  width: 34px;
  height: 44px;
  filter: drop-shadow(0 6px 8px rgba(0, 0, 0, 0.58));
}
.tm09-pin-label {
  padding: 1px 6px;
  background: rgba(246, 238, 218, 0.72);
  border: 1px solid rgba(112, 86, 52, 0.35);
  border-radius: 3px;
  color: #211810;
  font-size: 12.5px;
  font-weight: 700;
  letter-spacing: 0.06em;
  white-space: nowrap;
  text-shadow: 0 1px 1px rgba(255, 250, 238, 0.9);
}
.tm09-garrison-pin.selected .tm09-pin-label {
  background: rgba(148, 32, 24, 0.94);
  color: #FFF4E2;
  border: 1px solid #EBC472;
  border-radius: 3px;
  text-shadow: none;
  box-shadow: 0 2px 10px rgba(132, 28, 20, 0.5);
}

/* Northern Frontier Foreign Polities Strip & Canal Label (Flush Top Margin — Clear Map!) */
.tm09-polity-strip {
  position: absolute;
  top: 16px;
  right: 112px;
  z-index: 24;
  display: flex;
  gap: 6px;
  flex-wrap: wrap;
  opacity: 0.92;
  transition: opacity 0.18s ease;
}
.tm09-polity-strip:hover {
  opacity: 1;
}
.tm09-polity-tag {
  font-family: inherit;
  padding: 5px 10px;
  background: rgba(20, 16, 12, 0.86);
  backdrop-filter: blur(5px);
  border: 1px solid rgba(196, 160, 88, 0.62);
  color: #EFE0BE;
  font-size: 12px;
  font-weight: 600;
  letter-spacing: 0.04em;
  border-radius: 4px;
}
.tm09-polity-tag.hostile {
  border-color: rgba(214, 62, 46, 0.9);
  color: #FFCEC7;
}
.tm09-canal-badge {
  position: absolute;
  left: 52.8%;
  top: 72%;
  transform: translate(-50%, -50%);
  z-index: 18;
  writing-mode: vertical-rl;
  text-orientation: upright;
  padding: 5px 4px;
  background: rgba(246, 238, 218, 0.80);
  backdrop-filter: blur(2px);
  border: 1px solid rgba(154, 118, 58, 0.55);
  box-shadow: 0 2px 8px rgba(32, 22, 10, 0.16);
  color: #3D2B14;
  font-size: 11.5px;
  font-weight: 700;
  letter-spacing: 0.1em;
  pointer-events: none;
}

/* Floating Crisp Zoom Control Bar (Bottom-Right Above Command Bar — Zero Collision with Left Intel Card!) */
.tm09-zoom-bar {
  position: absolute;
  right: 38px;
  bottom: 98px;
  z-index: 25;
  display: flex;
  align-items: center;
  gap: 8px;
  flex-wrap: wrap;
}
.tm09-zoom-ctrl {
  display: inline-flex;
  align-items: center;
  height: 30px;
  background: rgba(18, 15, 12, 0.88);
  backdrop-filter: blur(6px);
  border: 1px solid rgba(206, 170, 98, 0.62);
  border-radius: 5px;
  overflow: hidden;
  box-shadow: 0 4px 14px rgba(0, 0, 0, 0.42);
}
.tm09-zoom-btn {
  min-width: 28px;
  height: 28px;
  border: none;
  background: transparent;
  color: #F3E2BA;
  font-family: inherit;
  font-size: 14px;
  font-weight: 700;
  cursor: pointer;
  transition: background 0.14s ease, color 0.14s ease;
}
.tm09-zoom-btn:hover {
  background: rgba(206, 170, 98, 0.24);
  color: #FFF8E8;
}
.tm09-zoom-btn.reset {
  width: auto;
  padding: 0 9px;
  font-size: 11.5px;
  border-left: 1px solid rgba(196, 162, 92, 0.28);
}
.tm09-zoom-readout {
  min-width: 46px;
  text-align: center;
  font-size: 11.5px;
  font-weight: 700;
  color: #EFE0BE;
  padding: 0 4px;
  border-left: 1px solid rgba(196, 162, 92, 0.22);
  border-right: 1px solid rgba(196, 162, 92, 0.22);
  user-select: none;
}
.tm09-zoom-hint {
  padding: 5px 10px;
  background: rgba(20, 16, 12, 0.78);
  backdrop-filter: blur(5px);
  border: 1px solid rgba(196, 160, 88, 0.42);
  border-radius: 5px;
  color: #E2CCA0;
  font-size: 11.5px;
  letter-spacing: 0.03em;
  pointer-events: none;
}

/* Bottom 3-Group Military Command Bar (强军扩兵 · 粮草后勤 · 战和决断) */
.tm09-command-bar {
  position: absolute;
  left: 34px;
  right: 34px;
  bottom: 12px;
  margin: 0 auto;
  max-width: 1240px;
  z-index: 26;
  display: flex;
  align-items: stretch;
  justify-content: center;
  gap: 8px;
  padding: 6px 8px;
  background: rgba(17, 13, 10, 0.92);
  backdrop-filter: blur(10px);
  border: 1.4px solid rgba(206, 170, 98, 0.72);
  border-radius: 9px;
  box-shadow: 0 12px 30px rgba(0, 0, 0, 0.62), inset 0 1px 0 rgba(255, 240, 206, 0.14);
}
.tm09-cmd-group {
  display: flex;
  flex-direction: column;
  gap: 4px;
  min-width: 0;
  padding: 0 4px;
}
.tm09-cmd-group.g-build { flex: 2.1 1 0; }
.tm09-cmd-group.g-supply { flex: 2.7 1 0; border-left: 1px solid rgba(196, 160, 88, 0.28); padding-left: 8px; }
.tm09-cmd-group.g-war { flex: 3.1 1 0; border-left: 1px solid rgba(196, 160, 88, 0.28); padding-left: 8px; }
.tm09-cmd-group-label {
  font-size: 10px;
  font-weight: 700;
  letter-spacing: 0.12em;
  color: #D7BA7F;
  padding-left: 2px;
  line-height: 1.1;
}
.tm09-cmd-group-btns {
  display: flex;
  align-items: stretch;
  gap: 6px;
  flex: 1;
}
.tm09-cmd-btn {
  font-family: inherit;
  flex: 1 1 0;
  min-width: 0;
  display: flex;
  flex-direction: column;
  align-items: flex-start;
  justify-content: center;
  gap: 2px;
  padding: 6px 8px;
  background: linear-gradient(180deg, rgba(50, 41, 32, 0.95) 0%, rgba(25, 20, 15, 0.98) 100%);
  color: #F4E6C8;
  border: 1.2px solid rgba(196, 160, 88, 0.62);
  border-radius: 5px;
  box-shadow: inset 0 1px 0 rgba(255, 240, 204, 0.14), 0 3px 8px rgba(0, 0, 0, 0.36);
  cursor: pointer;
  text-align: left;
  transition: transform 0.14s ease, filter 0.14s ease, border-color 0.14s ease;
}
.tm09-cmd-btn:hover:enabled {
  transform: translateY(-2px);
  filter: brightness(1.12);
  border-color: #F2D186;
}
.tm09-cmd-btn:active:enabled {
  transform: translateY(0) scale(0.985);
}
.tm09-cmd-btn.build {
  background: linear-gradient(180deg, rgba(66, 52, 30, 0.95) 0%, rgba(38, 29, 17, 0.98) 100%);
  border-color: rgba(218, 180, 96, 0.72);
}
.tm09-cmd-btn.hero {
  background: linear-gradient(180deg, #C02F23 0%, #83170F 100%);
  border-color: #F6D482;
  color: #FFF8EA;
  box-shadow: 0 0 14px rgba(198, 46, 34, 0.45), inset 0 1px 0 rgba(255, 232, 186, 0.32);
}
.tm09-cmd-btn.world {
  background: linear-gradient(180deg, #2E5D57 0%, #1B3D3A 100%);
  border-color: #A4CEBC;
  color: #EFF9F4;
}
.tm09-cmd-btn.world.open {
  border-color: #F2D488;
  box-shadow: 0 0 10px rgba(128, 204, 176, 0.42);
}
.tm09-cmd-btn:disabled {
  opacity: 0.42;
  cursor: default;
}
.tm09-cmd-title {
  font-size: 12.5px;
  font-weight: 700;
  letter-spacing: 0.03em;
  line-height: 1.25;
  white-space: nowrap;
}
.tm09-cmd-sub {
  font-size: 10.5px;
  color: rgba(242, 228, 198, 0.88);
  letter-spacing: 0.01em;
  line-height: 1.25;
  white-space: nowrap;
  overflow: hidden;
  text-overflow: ellipsis;
  max-width: 100%;
}

/* Inline Overseas Expedition Slide-Over Drawer (海外万国战局与远征) */
.tm09-overseas-drawer {
  position: absolute;
  top: 58px;
  right: 36px;
  bottom: 98px;
  width: min(392px, calc(100% - 76px));
  z-index: 36;
  background: linear-gradient(180deg, rgba(24, 20, 15, 0.96) 0%, rgba(15, 12, 9, 0.98) 100%);
  backdrop-filter: blur(10px);
  border: 1.5px solid rgba(206, 170, 98, 0.78);
  border-radius: 8px;
  box-shadow: 0 18px 44px rgba(0, 0, 0, 0.72), inset 0 0 0 1px rgba(244, 218, 162, 0.14);
  color: #F4E8CE;
  display: flex;
  flex-direction: column;
  overflow: hidden;
}
.tm09-overseas-head {
  padding: 11px 13px 9px;
  border-bottom: 1px solid rgba(196, 160, 88, 0.34);
  display: flex;
  flex-direction: column;
  gap: 7px;
}
.tm09-overseas-title-row {
  display: flex;
  align-items: center;
  justify-content: space-between;
  gap: 8px;
}
.tm09-overseas-title {
  font-size: 14.5px;
  font-weight: 700;
  color: #F5DCA2;
  letter-spacing: 0.08em;
}
.tm09-overseas-close {
  font-family: inherit;
  width: 24px;
  height: 24px;
  border-radius: 4px;
  border: 1px solid rgba(196, 160, 88, 0.5);
  background: rgba(54, 42, 30, 0.8);
  color: #F2E2BF;
  font-size: 14px;
  cursor: pointer;
}
.tm09-overseas-toolbar {
  display: flex;
  align-items: center;
  justify-content: space-between;
  gap: 6px;
  flex-wrap: wrap;
}
.tm09-overseas-filters {
  display: flex;
  gap: 4px;
}
.tm09-overseas-tab {
  font-family: inherit;
  font-size: 11px;
  font-weight: 700;
  padding: 3px 8px;
  border-radius: 4px;
  border: 1px solid rgba(196, 160, 88, 0.4);
  background: rgba(46, 38, 28, 0.7);
  color: #DCCAA6;
  cursor: pointer;
}
.tm09-overseas-tab.active {
  background: #9E221B;
  border-color: #F0CB7B;
  color: #FFF6E6;
}
.tm09-overseas-maplink {
  font-family: inherit;
  font-size: 11px;
  font-weight: 700;
  padding: 3px 9px;
  border-radius: 4px;
  border: 1px solid #96C4B0;
  background: linear-gradient(180deg, #2D5C54, #1C3C38);
  color: #ECF8F3;
  cursor: pointer;
}
.tm09-overseas-list {
  flex: 1;
  min-height: 0;
  overflow-y: auto;
  scrollbar-width: none;
  padding: 9px 11px;
  display: flex;
  flex-direction: column;
  gap: 8px;
}
.tm09-region-card {
  padding: 8px 10px;
  border-radius: 6px;
  background: rgba(246, 236, 212, 0.06);
  border: 1px solid rgba(196, 160, 88, 0.3);
  display: flex;
  flex-direction: column;
  gap: 6px;
}
.tm09-region-card.at-war {
  border-color: rgba(224, 78, 64, 0.72);
  background: rgba(140, 26, 18, 0.18);
}
.tm09-region-top {
  display: flex;
  align-items: center;
  justify-content: space-between;
  gap: 6px;
}
.tm09-region-name {
  font-size: 13px;
  font-weight: 700;
  color: #FFF4DC;
}
.tm09-region-status {
  font-size: 10.5px;
  font-weight: 700;
  padding: 2px 6px;
  border-radius: 3px;
  white-space: nowrap;
  background: rgba(96, 82, 62, 0.45);
  color: #E8D9B8;
  border: 1px solid rgba(196, 160, 88, 0.42);
}
.tm09-region-status.war {
  background: rgba(168, 30, 22, 0.72);
  color: #FFE4DF;
  border-color: #F49688;
}
.tm09-region-status.vassal {
  background: rgba(42, 108, 86, 0.56);
  color: #D4F7E6;
  border-color: #7ED2AC;
}
.tm09-region-meta {
  font-size: 11px;
  color: #CBB996;
  display: flex;
  flex-wrap: wrap;
  gap: 8px;
}
.tm09-region-actions {
  display: flex;
  gap: 5px;
}
.tm09-region-btn {
  font-family: inherit;
  flex: 1;
  font-size: 11px;
  font-weight: 700;
  padding: 4px 6px;
  border-radius: 4px;
  border: 1px solid rgba(196, 160, 88, 0.55);
  background: rgba(46, 38, 28, 0.9);
  color: #F2E4C4;
  cursor: pointer;
  white-space: nowrap;
}
.tm09-region-btn:hover:enabled {
  filter: brightness(1.14);
  border-color: #F4D284;
}
.tm09-region-btn.invade {
  background: linear-gradient(180deg, #A9281E, #77160F);
  border-color: #F2B58A;
  color: #FFF5E8;
}
.tm09-region-btn.vassal {
  background: linear-gradient(180deg, #8B6926, #5E4516);
  border-color: #F2D387;
  color: #FFF8E6;
}
.tm09-region-btn.explore {
  background: linear-gradient(180deg, #2D5A54, #1B3B37);
  border-color: #9CC7B4;
  color: #ECF8F3;
}
.tm09-region-btn:disabled {
  opacity: 0.42;
  cursor: default;
}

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
    top: 64px;
    bottom: 5%;
  }
  .tm09-command-bar {
    flex-wrap: wrap;
    left: 28px;
    right: 28px;
  }
  .tm09-cmd-group.g-supply,
  .tm09-cmd-group.g-war {
    border-left: none;
    padding-left: 4px;
  }
  .tm07-dialogue-box {
    grid-template-columns: auto 1fr;
  }
  .tm07-brush-choices {
    grid-column: 1 / -1;
    flex-direction: row;
    flex-wrap: wrap;
  }
}
`;

export function createPalaceWarChronicleScreens({
  React,
  atmosphereFx = null,
  resolveAssetUrl = () => '',
  playSfx = () => {},
  triggerSealFx = () => {},
  resolvePortrait = () => 'portrait_elder_cabinet.jpg',
  resolveSprite = () => 'sprite_elder_cabinet.webp',
  renderReturnSeal,
  renderStatBar,
}) {
  const h = React.createElement;
  const SmokeFx = atmosphereFx?.IncenseSmokeOverlay || atmosphereFx?.IncenseSmokeFx || null;
  const SnowFx = atmosphereFx?.SnowfallOverlay || null;
  const BeaconFx = atmosphereFx?.BeaconFireMarker || null;
  const SpriteAura = atmosphereFx?.StageSpriteAura || null;

  function assetUrl(file, propResolver) {
    const fn = typeof propResolver === 'function' ? propResolver : resolveAssetUrl;
    return typeof fn === 'function' ? fn(file) || '' : '';
  }

  function sound(kind, propPlay) {
    const fn = typeof propPlay === 'function' ? propPlay : playSfx;
    if (typeof fn === 'function') fn(kind);
  }

  function sealFx(text, props) {
    const fn = props?.triggerSealFx || props?.onTriggerSeal || triggerSealFx;
    if (typeof fn === 'function') fn(text);
  }

  function goBackMap(props) {
    if (typeof props?.onReturnMap === 'function') {
      props.onReturnMap();
      return;
    }
    sound('scroll', props?.playSfx);
    props?.onNavigate?.(V4_SCREENS.AFTER_COURT || V4_SCREENS.INK_MAP);
  }

  function formatYearCn(y) {
    if (typeof formatEraYearLabel === 'function') return formatEraYearLabel(y);
    const n = Number(y) || 1;
    if (n === 1) return '元年';
    const cn = ['零', '一', '二', '三', '四', '五', '六', '七', '八', '九'];
    if (n < 10) return `${cn[n]}年`;
    return `${n}年`;
  }

  function formatClassicalReignDate(rawLabel, cal) {
    const src = String(rawLabel || '').trim();
    const matched = src.match(/^([^\d]+?)(\d+)年(\d+)月/);
    if (matched) {
      const era = matched[1];
      const yr = formatYearCn(Number(matched[2]));
      const mo = typeof formatLunarMonth === 'function' ? formatLunarMonth(Number(matched[3])) : `${matched[3]}月`;
      return `${era}${yr}·${mo}`;
    }
    if (src && !/\d/.test(src)) return src;
    const era = cal?.eraName || '崇祯';
    const yr = formatYearCn(cal?.eraYear || 1);
    const mo = typeof formatLunarMonth === 'function' ? formatLunarMonth(cal?.month || 11) : '仲冬';
    return `${era}${yr}·${mo}`;
  }

  function toChineseHighlight(hl) {
    if (hl?.payload?.summary) return hl.payload.summary;
    if (hl?.type === 'GARRISON_OFFENSIVE_RESOLVED' && hl?.payload?.garrisonName) {
      return `${hl.payload.garrisonName}主动出击敌寇，战果「${hl.payload.tier || '交锋'}」`;
    }
    if (hl?.type === 'GARRISON_TROOPS_RECRUITED' && hl?.payload?.garrisonName) {
      return `${hl.payload.garrisonName}招兵扩军 ${((hl.payload.troopsGain || 0) / 10000).toFixed(1)} 万`;
    }
    if (hl?.type === 'GARRISON_TRAINED_EQUIPPED' && hl?.payload?.garrisonName) {
      return `${hl.payload.garrisonName}整军练兵并换装新械`;
    }
    if (hl?.payload?.title) return `颁议《${hl.payload.title}》`;
    if (hl?.payload?.reformName) return `变法国策《${hl.payload.reformName}》`;
    if (hl?.payload?.ministerName && hl?.type === 'MINISTER_APPOINTED') {
      return `诏授${hl.payload.ministerName}任${hl.payload.officeTitle || '要职'}`;
    }
    return CHRONICLE_V4_EVENT_LABELS[hl?.type] || '朝堂百司按例循行庶政';
  }

  // =========================================================================
  // 07 暖阁召对·飞白泼墨光影舞台
  // =========================================================================
  function StageAudienceScreen(props) {
    const { data, busy, onIntent } = props;
    const focus = props.navContext || props.screenFocus || null;
    const ministers = Object.values(data?.courtView?.ministers || {});
    const consorts = Object.values(data?.haremView?.consorts || {});

    const initKind = focus?.subjectKind === 'consort' ? 'consort' : 'minister';
    const initId =
      focus?.subjectId || (initKind === 'consort' ? consorts[0]?.id : ministers[0]?.id) || '';

    const [subjectKind, setSubjectKind] = React.useState(initKind);
    const [subjectId, setSubjectId] = React.useState(initId);
    const [drawerOpen, setDrawerOpen] = React.useState(false);
    const [historyOpen, setHistoryOpen] = React.useState(false);
    const [askText, setAskText] = React.useState('');

    // Sync if navigated from 03 Court or 08 Harem with a specific focus target
    React.useEffect(() => {
      if (focus?.subjectId) {
        setSubjectKind(focus.subjectKind === 'consort' ? 'consort' : 'minister');
        setSubjectId(focus.subjectId);
      }
    }, [focus?.subjectKind, focus?.subjectId]);

    const pool = subjectKind === 'consort' ? consorts : ministers;
    const activeSubject = pool.find(p => p.id === subjectId) || pool[0] || null;
    const bgUrl = assetUrl('bg_07_warm_pavilion.jpg', props.resolveAssetUrl);
    const actorSpriteUrl = activeSubject ? assetUrl(resolveSprite(activeSubject), props.resolveAssetUrl) : '';

    const lines = data?.chronicleView?.audienceLines || [];
    const subjectLines = activeSubject
      ? lines.filter(l => l.speaker && l.speaker.includes(activeSubject.name))
      : [];
    const latestLine = subjectLines.at(-1) || lines.at(-1) || null;
    const latestCounsel = latestLine?.suggestion && Array.isArray(latestLine.suggestion.ops) ? latestLine.suggestion : null;

    const cal = data?.calendar || { eraName: '崇祯', eraYear: 1, season: '冬' };
    const roleLabel = activeSubject?.officeTitle || activeSubject?.title || '廷臣';
    const hasHook =
      subjectKind === 'minister' &&
      activeSubject &&
      activeSubject.hookStrength !== 'none' &&
      !activeSubject.hookConsumed;

    const openingLine = activeSubject
      ? subjectKind === 'consort'
        ? `臣妾${activeSubject.name}恭请圣安。夜深寒重，陛下日理万机，还望珍重龙体。`
        : `臣${activeSubject.name}叩见陛下。今太仓度支吃紧、九边烽燧频仍，不知圣意欲先定何策？`
      : '文华殿暖阁香烟袅袅，请陛下宣召臣妃独对议政。';

    const askQuestion = async q => {
      const clean = String(q || '').trim();
      if (!clean || !activeSubject || busy) return;
      const ok = await onIntent(
        createPlayerIntent('AUDIENCE_SPEAK', {
          subjectKind,
          subjectId: activeSubject.id,
          text: clean,
        }),
        { sfx: 'brush' }
      );
      if (ok !== false) setAskText('');
    };

    return h(
      'section',
      { className: 'tm07-root tm-scene-stage', 'aria-label': '文华殿暖阁召对' },
      h('style', null, PALACE_WAR_CSS),
      h('div', {
        className: 'tm-v4-bg-plate',
        style: bgUrl ? { backgroundImage: `url("${bgUrl}")` } : undefined,
      }),
      SmokeFx
        ? h(SmokeFx, { position: 'pavilion', x: '47%', y: '26%', width: 130, height: 240 })
        : null,

      // Top-Left Minimal Plaque + Green-Headed Bamboo Tag Toggle
      h(
        'div',
        { className: 'tm07-top-left' },
        h('div', { className: 'tm07-plaque' }, `文华殿暖阁 · ${cal.eraName}${formatYearCn(cal.eraYear)}${cal.season || ''}`),
        h(
          'button',
          {
            type: 'button',
            className: 'tm07-bamboo-toggle',
            onClick: () => {
              sound('click', props.playSfx);
              setDrawerOpen(!drawerOpen);
            },
          },
          drawerOpen ? '收起绿头签' : '换召臣妃'
        )
      ),

      // Top-Right Carved Return Seal
      renderReturnSeal({ label: '回紫禁城', variant: 'square', onClick: () => goBackMap(props) }),

      // Optional Floating Green-Headed Bamboo Slips Drawer (hidden by default!)
      drawerOpen
        ? h(
            'div',
            { className: 'tm07-bamboo-drawer' },
            h(
              'div',
              { className: 'tm07-drawer-tabs' },
              h(
                'button',
                {
                  type: 'button',
                  className: 'tm07-drawer-tab' + (subjectKind === 'minister' ? ' active' : ''),
                  onClick: () => {
                    sound('click', props.playSfx);
                    setSubjectKind('minister');
                    if (ministers[0]) setSubjectId(ministers[0].id);
                  },
                },
                '前朝臣工'
              ),
              h(
                'button',
                {
                  type: 'button',
                  className: 'tm07-drawer-tab' + (subjectKind === 'consort' ? ' active' : ''),
                  onClick: () => {
                    sound('click', props.playSfx);
                    setSubjectKind('consort');
                    if (consorts[0]) setSubjectId(consorts[0].id);
                  },
                },
                '内廷六宫'
              )
            ),
            pool.map(item =>
              h(
                'button',
                {
                  key: item.id,
                  type: 'button',
                  className: 'tm07-slip-item' + (activeSubject?.id === item.id ? ' active' : ''),
                  onClick: () => {
                    sound('scroll', props.playSfx);
                    setSubjectId(item.id);
                    setDrawerOpen(false);
                  },
                },
                `${item.name} · ${item.officeTitle || item.title || ''}`
              )
            )
          )
        : null,

      // Left Stage: Frameless Transparent Stage Sprite (zero frame/box!)
      activeSubject
        ? h(
            'div',
            { className: 'tm07-actor-stage' },
            SpriteAura
              ? h(SpriteAura, {
                  src: actorSpriteUrl,
                  alt: activeSubject.name,
                  mood: 'candle',
                  speaking: true,
                  enterKey: activeSubject.id,
                  height: '100%',
                  maxWidth: '100%',
                })
              : actorSpriteUrl
                ? h('img', {
                    src: actorSpriteUrl,
                    alt: activeSubject.name,
                    className: 'tm-stage-sprite-img tm-sprite-speaking',
                  })
                : h('div', { style: { fontSize: '24px', color: '#F4E9D5' } }, activeSubject.name)
          )
        : null,

      // Optional History Scroll Popover
      historyOpen
        ? h(
            'div',
            { className: 'tm07-history-pop' },
            h(
              'div',
              { style: { display: 'flex', justifyContent: 'space-between', marginBottom: '10px', color: '#E2C37E' } },
              h('strong', null, `暖阁起居注前文（共 ${lines.length} 节）`),
              h(
                'button',
                {
                  type: 'button',
                  className: 'tm07-drawer-tab',
                  onClick: () => setHistoryOpen(false),
                },
                '合卷'
              )
            ),
            lines.length === 0
              ? h('div', { style: { fontSize: '13px', color: '#BBAE95' } }, '今日尚无起居注奏对录。')
              : lines.map(ln =>
                  h(
                    'div',
                    {
                      key: ln.id,
                      style: {
                        padding: '6px 10px',
                        marginBottom: '6px',
                        borderLeft: '2px solid #B8954F',
                        fontSize: '13.5px',
                        lineHeight: 1.65,
                      },
                    },
                    ln.speaker ? h('strong', { style: { color: '#E8B86A' } }, `${ln.speaker}：`) : null,
                    h('span', null, ln.text)
                  )
                )
          )
        : null,

      // Bottom Translucent Black-Gold Xuan Dialogue Stage Box (1:1 vs Concept Art 07)
      h(
        'div',
        { className: 'tm07-dialogue-box' },
        h('div', { className: 'tm07-vrole-tag' }, roleLabel),

        h(
          'div',
          { className: 'tm07-speech-col' },
          h(
            'div',
            { className: 'tm07-speech-meta' },
            h(
              'span',
              null,
              activeSubject
                ? `${activeSubject.name}${latestLine?.emotion ? ` · ${latestLine.emotion}` : ''}`
                : '文华殿暖阁'
            ),
            h(
              'div',
              { style: { display: 'flex', alignItems: 'center', gap: '6px' } },
              latestCounsel
                ? h(
                    'button',
                    {
                      type: 'button',
                      className: 'tm07-drawer-tab active',
                      style: { padding: '2px 9px' },
                      disabled: busy,
                      title: latestCounsel.label,
                      onClick: () => {
                        onIntent(createPlayerIntent('EXECUTE_OPS', { ops: latestCounsel.ops }), {
                          sfx: 'seal',
                          sealText: '准其密策',
                        });
                      },
                    },
                    `准其密策：${latestCounsel.label}`
                  )
                : null,
              hasHook
                ? h(
                    'button',
                    {
                      type: 'button',
                      className: 'tm07-drawer-tab active',
                      style: { padding: '2px 9px' },
                      disabled: busy,
                      onClick: () => {
                        onIntent(
                          createPlayerIntent('EXECUTE_OPS', {
                            ops: [
                              { type: 'BLACKMAIL_MINISTER', ministerId: activeSubject.id },
                              { type: 'CONSUME_MINISTER_HOOK', ministerId: activeSubject.id },
                            ],
                          }),
                          { sfx: 'seal', sealText: '亮档施压' }
                        );
                      },
                    },
                    '亮出厂卫密揭'
                  )
                : null,
              typeof props.onOpenAiDispatch === 'function'
                ? h(
                    'button',
                    {
                      type: 'button',
                      className: 'tm07-drawer-tab',
                      style: { padding: '2px 9px' },
                      onClick: () => props.onOpenAiDispatch(),
                    },
                    'AI设置'
                  )
                : null,
              h(
                'button',
                {
                  type: 'button',
                  className: 'tm07-drawer-tab',
                  style: { padding: '2px 9px' },
                  onClick: () => {
                    sound('scroll', props.playSfx);
                    setHistoryOpen(!historyOpen);
                  },
                },
                historyOpen ? '收起前文' : `前文 (${lines.length})`
              )
            )
          ),
          h('div', { className: 'tm07-speech-line' }, latestLine ? latestLine.text : openingLine),
          h(
            'div',
            { className: 'tm07-ask-row' },
            h('input', {
              type: 'text',
              className: 'tm07-ask-input',
              value: askText,
              disabled: busy || !activeSubject,
              placeholder: `直接向${activeSubject?.name || '臣妃'}发问或对话，回车即演…`,
              'aria-label': '暖阁天子垂询',
              onChange: e => setAskText(e.target.value),
              onKeyDown: e => {
                if (e.key === 'Enter') askQuestion(askText);
              },
            }),
            h(
              'button',
              {
                type: 'button',
                className: 'tm07-ask-btn',
                disabled: busy || !askText.trim() || !activeSubject,
                onClick: () => askQuestion(askText),
              },
              busy ? '奏对中…' : '宣谕'
            )
          )
        )
      )
    );
  }

  // =========================================================================
  // 08 坤宁宫雪夜·无框舞台立绘与深度后宫玉牒
  // =========================================================================
  function HaremJadeScreen(props) {
    const { data, busy, onIntent, onNavigate } = props;
    const harem = data?.haremView || {
      consorts: {},
      heirs: [],
      clanPopulation: 0,
      annualClanStipendLoad: 0,
      recentChamberEvents: [],
    };
    const consorts = Object.values(harem.consorts || {});
    const ministers = Object.values(data?.courtView?.ministers || {});

    const [selectedConsortId, setSelectedConsortId] = React.useState(consorts[0]?.id || '');
    const [detailsOpen, setDetailsOpen] = React.useState(false);
    const [recruitOpen, setRecruitOpen] = React.useState(false);
    const [recruitPrompt, setRecruitPrompt] = React.useState('');
    const selected = consorts.find(c => c.id === selectedConsortId) || consorts[0] || null;
    const bgUrl = assetUrl('bg_08_kunning_snow.jpg', props.resolveAssetUrl);
    const consortSpriteUrl = selected ? assetUrl(resolveSprite(selected), props.resolveAssetUrl) : '';

    const kinMinisters = selected?.clanId ? ministers.filter(m => m.clanId === selected.clanId) : [];
    const kinSummary =
      kinMinisters.length > 0
        ? kinMinisters
            .map(k => `${k.name}（${k.officeId ? k.officeTitle : '闲住/革职'} · 威望 ${k.prestige}）`)
            .join('、')
        : selected?.clanName
          ? `门第：${selected.clanName}（暂无前朝显宦）`
          : '清门出身 · 无前朝外戚干政';

    const heirs = harem.heirs || [];
    const chamberMemories = Array.isArray(selected?.bedchamberMemories) ? selected.bedchamberMemories : [];
    const recentEvents = Array.isArray(harem.recentChamberEvents) ? harem.recentChamberEvents : [];

    const curIntimacy = Number(selected?.intimacy ?? 50);
    const curFavor = Number(selected?.favor ?? 0);
    const curJealousy = Number(selected?.jealousy ?? 0);
    const curPreg = Number(selected?.pregnancyMonths ?? 0);
    const whisperUnlocked = Boolean(selected && (curIntimacy >= 50 || curFavor >= 75));
    const computeInnerWhisper = c => {
      if (!c) return '';
      const cid = String(c.id || '');
      const arch = String(c.personaArchetype || '');
      if ((c.pregnancyMonths || 0) > 0) {
        return '腹中骨肉一日日稳了……只要陛下肯常来看臣妾，外头那些风言风语，皆不足挂齿。';
      }
      if (c.confined) {
        return '窗外雪冷，殿里炭火早灰了……陛下当真忍心，连一句软话都不肯赐吗？';
      }
      if ((c.jealousy || 0) >= 60) {
        if (cid.includes('empress') || arch === 'dignified_empress') return '后宫雨露本该均沾，偏陛下今夜才想起坤宁宫……旁人若恃宠越矩，臣妾可未必纵容。';
        if (arch === 'exotic_dancer' || cid.includes('chen')) return '宫里姐姐们一个个端得那样庄重，可陛下看着奴家跳舞时，眸光明明滚烫得很呐……';
        if (arch === 'gentle_scholar' || cid.includes('yuan')) return '臣妾不善争锋，只怕哪日连在廊下吹笛给陛下听的工夫，也叫旁人占了去。';
        return '她凭什么事事压我一头？陛下今晚既然来了，可别再提那边的名字……';
      }
      if (cid.includes('empress') || arch === 'dignified_empress') {
        return '前朝风波难测，臣妾只愿夜深炭暖时，替陛下把皱着的眉头轻轻抚平。';
      }
      if (arch === 'exotic_dancer' || cid.includes('chen')) {
        return '这深宫的灯烛亮得出奇，可奴家最喜欢的，还是红纱帐落下时陛下压低的呼吸声。';
      }
      if (arch === 'gentle_scholar' || cid.includes('yuan')) {
        return '陛下若烦闷，不妨来听半卷新诗、一曲清笛……臣妾不要凤印，只要这一盏共饮的灯。';
      }
      return '金步摇虽重，比不得陛下回眸一笑；只要圣心系在此处，满殿寒霜也作春风。';
    };
    const extractChamberText = entry => {
      if (!entry) return '';
      if (typeof entry === 'string') return entry;
      if (typeof entry === 'object') {
        const body = entry.summary || entry.note || entry.text || entry.label || entry.title || '';
        const lbl = entry.actionLabel && entry.note && !entry.summary ? `${entry.actionLabel}：` : '';
        return body ? `${lbl}${body}` : '';
      }
      return '';
    };
    const latestMemText = chamberMemories.length > 0 ? extractChamberText(chamberMemories.at(-1)) : '';
    const latestEvtText = recentEvents.length > 0 ? extractChamberText(recentEvents.at(-1)) : '';
    const latestEcho = latestMemText
      ? { tag: '御前闺记', text: latestMemText }
      : latestEvtText
        ? { tag: '宫闱回响', text: latestEvtText }
        : null;

    const runChamberAction = (action, sfxKind, sealLabel) => {
      if (!selected || busy) return;
      onIntent(
        createPlayerIntent('HAREM_CHAMBER_INTIMATE', {
          consortId: selected.id,
          action,
        }),
        { sfx: sfxKind, sealText: sealLabel }
      );
    };

    return h(
      'section',
      { className: 'tm08-root tm-scene-stage', 'aria-label': '坤宁宫雪夜与后宫玉牒' },
      h('style', null, PALACE_WAR_CSS),
      h('div', {
        className: 'tm-v4-bg-plate',
        style: bgUrl ? { backgroundImage: `url("${bgUrl}")` } : undefined,
      }),
      SnowFx ? h(SnowFx, { density: 42, intensity: 0.95 }) : null,

      // Top-left Consort Quick Switcher Pills
      h(
        'div',
        { className: 'tm08-consort-badges' },
        consorts.map(c =>
          h(
            'button',
            {
              key: c.id,
              type: 'button',
              className: 'tm08-roster-dot' + (selected?.id === c.id ? ' active' : ''),
              onClick: () => {
                sound('scroll', props.playSfx);
                setSelectedConsortId(c.id);
              },
            },
            `${c.name}${(c.pregnancyMonths || 0) > 0 ? '·喜' : c.confined ? '·冷' : ''}`
          )
        )
      ),

      // Top-Right Carved Return Seal
      renderReturnSeal({ label: '回紫禁城', variant: 'square', onClick: () => goBackMap(props) }),

      // Left Half: Frameless Full-Height Transparent Stage Sprite standing in the snow courtyard!
      selected
        ? h(
            'div',
            { className: 'tm08-consort-figure' },
            SpriteAura
              ? h(SpriteAura, {
                  src: consortSpriteUrl,
                  alt: selected.name,
                  mood: 'moon',
                  speaking: true,
                  enterKey: selected.id,
                  height: '100%',
                  maxWidth: '100%',
                })
              : consortSpriteUrl
                ? h('img', {
                    src: consortSpriteUrl,
                    alt: selected.name,
                    className: 'tm-stage-sprite-img tm-sprite-speaking',
                  })
                : h('div', { style: { color: '#F5EBD8', fontSize: '24px' } }, selected.name)
          )
        : null,

      // Right Half: Celadon-Brocade Double-Roller Hanging Scroll (玉牒 · 六宫与宠幸仪注)
      h(
        'aside',
        { className: 'tm08-jade-scroll-wrap' },
        h('div', { className: 'tm08-scroll-roller', 'aria-hidden': 'true' }),
        h(
          'div',
          { className: 'tm08-scroll-body' },
          h('div', { className: 'tm08-scroll-banner' }, '玉牒 · 后宫与宠幸'),

          // Left-edge 4 vertical golden rank tabs (supports switching across multiple consorts of same rank)
          h(
            'div',
            { className: 'tm08-rank-rail' },
            HAREM_V4_RANK_TABS.map(tab => {
              const matchedList = consorts.filter(c => c.rankId === tab.rankId);
              const matched = matchedList[0] || null;
              const isActive = Boolean(selected && matchedList.some(c => c.id === selected.id));
              return h(
                'button',
                {
                  key: tab.rankId,
                  type: 'button',
                  className: 'tm08-rank-tab' + (isActive ? ' active' : ''),
                  disabled: !matched,
                  onClick: () => {
                    if (!matchedList.length) return;
                    sound('scroll', props.playSfx);
                    const curIdx = matchedList.findIndex(c => c.id === selected?.id);
                    const next = matchedList[(curIdx + 1) % matchedList.length];
                    setSelectedConsortId(next.id);
                  },
                },
                tab.label
              );
            })
          ),

          // Inner Aged Xuan Jade Scroll Content (clean primary surface + collapsible details drawer)
          selected
            ? h(
                'div',
                { className: 'tm08-xuan-inner' },
                h(
                  'div',
                  { className: 'tm08-consort-title', style: { flexWrap: 'wrap', gap: '7px' } },
                  h('span', null, `${selected.name} · ${selected.title || selected.rankTitle || '六宫嫔御'}`),
                  (selected.pregnancyMonths || 0) > 0
                    ? h('span', { className: 'tm08-status-chip pregnant' }, `喜脉 · 第${selected.pregnancyMonths}月`)
                    : null,
                  selected.confined
                    ? h('span', { className: 'tm08-status-chip cold' }, '冷宫禁足')
                    : null,
                  h(
                    'button',
                    {
                      type: 'button',
                      className: 'tm08-select-consort-btn',
                      disabled: busy,
                      title: '钦选良家秀女或自定人设由 AI 自由生成新妃入宫',
                      onClick: () => setRecruitOpen(v => !v),
                    },
                    recruitOpen ? '收起选秀' : '钦选秀女'
                  )
                ),

                recruitOpen
                  ? h(
                      'form',
                      {
                        style: {
                          display: 'flex',
                          gap: '6px',
                          alignItems: 'center',
                          padding: '6px 8px',
                          background: 'rgba(158, 34, 27, 0.06)',
                          border: '1px solid rgba(158, 34, 27, 0.28)',
                          borderRadius: '3px',
                        },
                        onSubmit: async e => {
                          e.preventDefault();
                          if (busy) return;
                          await onIntent(
                            createPlayerIntent('HOLD_HAREM_SELECTION', {
                              preference: 'any',
                              customPrompt: recruitPrompt.trim(),
                            }),
                            { sfx: 'lantern', sealText: '钦选秀女' }
                          );
                          setRecruitPrompt('');
                          setRecruitOpen(false);
                        },
                      },
                      h('input', {
                        type: 'text',
                        value: recruitPrompt,
                        disabled: busy,
                        placeholder: '可选：写下心仪佳人姓名或性情（留空由 AI 自由生成）',
                        style: {
                          flex: 1,
                          minWidth: 0,
                          padding: '5px 8px',
                          fontSize: '12px',
                          fontFamily: 'inherit',
                          background: '#FFFDF8',
                          border: '1px solid rgba(138,108,62,0.45)',
                          borderRadius: '2px',
                        },
                        onChange: e => setRecruitPrompt(e.target.value),
                      }),
                      h(
                        'button',
                        { type: 'submit', className: 'tm08-select-consort-btn', disabled: busy },
                        '册封入宫'
                      )
                    )
                  : null,

                h(
                  'div',
                  { style: { display: 'flex', flexDirection: 'column', gap: '5px' } },
                  renderStatBar({ label: '恩宠', value: selected.favor, displayValue: String(selected.favor), tone: 'ink' }),
                  renderStatBar({ label: '情愫', value: selected.intimacy ?? 50, displayValue: String(selected.intimacy ?? 50), tone: 'cinnabar' }),
                  renderStatBar({ label: '醋意', value: selected.jealousy ?? 20, displayValue: String(selected.jealousy ?? 20), tone: (selected.jealousy ?? 20) >= 60 ? 'cinnabar' : 'gold' }),
                  renderStatBar({ label: '凤体', value: selected.health, displayValue: String(selected.health), tone: 'celadon' })
                ),

                // Primary Bedchamber CTA + 4 Clean Chamber Actions
                h(
                  'div',
                  { style: { display: 'flex', flexDirection: 'column', gap: '7px' } },
                  h(
                    'button',
                    {
                      type: 'button',
                      className: 'tm08-vintage-btn crimson',
                      style: { width: '100%', padding: '10px 12px', fontSize: '15px', letterSpacing: '0.2em' },
                      disabled: busy,
                      onClick: () => runChamberAction('bedchamber', 'lantern', '红帐侍寝'),
                    },
                    selected.confined ? '诏赦出冷宫 · 红帐侍寝' : '红帐侍寝'
                  ),
                  h(
                    'div',
                    { className: 'tm08-action-grid-sub' },
                    h(
                      'button',
                      { type: 'button', className: 'tm08-sub-btn', disabled: busy, onClick: () => runChamberAction('bathe', 'goblet', '赐浴更衣') },
                      '赐浴更衣'
                    ),
                    h(
                      'button',
                      { type: 'button', className: 'tm08-sub-btn', disabled: busy, onClick: () => runChamberAction('wine', 'goblet', '合卺微醺') },
                      '合卺微醺'
                    ),
                    h(
                      'button',
                      { type: 'button', className: 'tm08-sub-btn', disabled: busy, onClick: () => runChamberAction('pillow_talk', 'lantern', '枕边密语') },
                      '枕边密语'
                    ),
                    h(
                      'button',
                      {
                        type: 'button',
                        className: 'tm08-sub-btn',
                        style: { background: 'linear-gradient(180deg, #9A2A22 0%, #6D1711 100%)' },
                        disabled: busy,
                        title: `直启与${selected.name}的椒房夜话多轮 AI 长剧`,
                        onClick: async () => {
                          if (data?.emperorView) {
                            const ok = await onIntent(
                              createPlayerIntent('START_AFTER_COURT_SCENE', {
                                venueId: 'harem_night',
                                partnerKind: 'consort',
                                partnerId: selected.id,
                              }),
                              { sfx: 'lantern', sealText: '翻牌长剧' }
                            );
                            if (ok !== false) {
                              onNavigate?.(V4_SCREENS.AI_THEATER || 'ai_theater', {
                                venueId: 'harem_night',
                                subjectKind: 'consort',
                                subjectId: selected.id,
                              });
                            }
                          }
                        },
                      },
                      '翻牌长剧'
                    )
                  )
                ),

                // Phase 6.5: Unlocked Inner Whisper & Live Chamber Echo directly on main scroll
                whisperUnlocked
                  ? h('div', { className: 'tm08-heart-whisper' }, `心声：「${computeInnerWhisper(selected)}」`)
                  : h('div', { className: 'tm08-heart-whisper locked' }, `🔒 情愫达 50 窥探心声（当前 ${Math.round(curIntimacy)}）`),
                latestEcho && latestEcho.text
                  ? h(
                      'div',
                      { className: 'tm08-echo-slip' + (curJealousy >= 60 || curPreg > 0 ? ' alert' : '') },
                      h('strong', null, `${latestEcho.tag} ·`),
                      String(latestEcho.text)
                    )
                  : null,

                // Collapsible Details Drawer: Rites, Clan Links, Heirs, Chamber Memories & Rivalry Log
                h(
                  'button',
                  {
                    type: 'button',
                    className: 'tm08-drawer-toggle',
                    onClick: () => {
                      sound('click', props.playSfx);
                      setDetailsOpen(!detailsOpen);
                    },
                  },
                  detailsOpen ? '收起礼制与玉牒详情 ▴' : '更多礼制与玉牒详情 ▾'
                ),

                detailsOpen
                  ? h(
                      'div',
                      { className: 'tm08-detail-drawer' },
                      h(
                        'div',
                        { style: { display: 'flex', gap: '6px', flexWrap: 'wrap' } },
                        h('button', { type: 'button', className: 'tm08-curb-seal', disabled: busy, onClick: () => runChamberAction('gift', 'bell', '赏赐珠翠') }, '赏赐珠翠'),
                        h('button', { type: 'button', className: 'tm08-curb-seal', style: { background: '#9C7328' }, disabled: busy, onClick: () => runChamberAction('promote', 'seal', '晋封位分') }, '晋封位分'),
                        h('button', { type: 'button', className: 'tm08-curb-seal', style: { background: '#3F5266' }, disabled: busy, onClick: () => runChamberAction('cold_palace', 'drum', '禁足冷宫') }, '禁足冷宫'),
                        h(
                          'button',
                          {
                            type: 'button',
                            className: 'tm08-curb-seal',
                            style: { background: '#2E564C' },
                            disabled: busy,
                            onClick: () => onIntent(createPlayerIntent('EXECUTE_OPS', { ops: [{ type: 'TUTOR_IMPERIAL_HEIR' }] }), { sfx: 'brush' }),
                          },
                          '经筵育储'
                        ),
                        h(
                          'button',
                          {
                            type: 'button',
                            className: 'tm08-curb-seal',
                            disabled: busy || (harem.annualClanStipendLoad || 0) < 80000,
                            onClick: () => onIntent(createPlayerIntent('EXECUTE_OPS', { ops: [{ type: 'CURB_CLAN_STIPEND' }] }), { sfx: 'seal', sealText: '裁抑宗禄' }),
                          },
                          '裁抑宗禄'
                        )
                      ),
                      h('div', null, h('strong', { style: { color: '#9E221B' } }, '外戚关联：'), kinSummary),
                      h(
                        'div',
                        null,
                        h('strong', null, '皇嗣与宗禄：'),
                        `${heirs.length ? heirs.map(hr => `${hr.name}(器识${hr.talent})`).join('、') : '尚待诞育'} · 宗禄 ${formatSilverWan(harem.annualClanStipendLoad)}`
                      ),
                      latestMemText
                        ? h('div', { className: 'tm08-mem-line' }, `近夜闺记：${latestMemText}`)
                        : null,
                      latestEvtText
                        ? h('div', { style: { fontSize: '11px', color: '#7D281E' } }, `宫闱风波：${latestEvtText}`)
                        : null
                    )
                  : null,

                h(
                  'div',
                  { className: 'tm08-tavern-hint', style: { display: 'flex', justifyContent: 'space-between', alignItems: 'center', gap: '6px' } },
                  h('span', null, '※ 侍寝/赐浴/微醺/密语直入红帐长文剧场，支持续写重写'),
                  typeof props.onOpenAiDispatch === 'function'
                    ? h(
                        'button',
                        {
                          type: 'button',
                          style: {
                            background: 'none',
                            border: '1px solid rgba(158, 34, 27, 0.35)',
                            color: '#8E2019',
                            borderRadius: '2px',
                            padding: '1px 6px',
                            fontSize: '10.5px',
                            fontFamily: 'inherit',
                            cursor: 'pointer',
                            flexShrink: 0,
                          },
                          onClick: () => props.onOpenAiDispatch(),
                        },
                        'AI设置'
                      )
                    : null
                )
              )
            : null
        ),
        h('div', { className: 'tm08-scroll-roller', 'aria-hidden': 'true' })
      )
    );
  }

  // =========================================================================
  // 09 兵部战事 · 可缩放天下军情沙盘
  // =========================================================================
  function FrontierWarScreen(props) {
    const { data, busy, onIntent } = props;
    const focus = props.navContext || props.screenFocus || null;
    const mil = data?.militaryView || { canalIntegrity: 0.8, garrisons: {}, courierQueue: [] };
    const dip = data?.diplomacyView || { seaBanPolicy: 'strict', polities: {} };
    const garrisons = Object.values(mil.garrisons || {});
    const polities = Object.values(dip.polities || {});

    const [selectedGarrisonId, setSelectedGarrisonId] = React.useState(
      focus?.garrisonId || garrisons[0]?.id || 'liaodong'
    );
    const [overseasDrawerOpen, setOverseasDrawerOpen] = React.useState(false);
    const [overseasFilter, setOverseasFilter] = React.useState('all');

    // Smooth Pan & Zoom state + refs for the War Map
    const warViewportRef = React.useRef(null);
    const warZoomRef = React.useRef(1);
    const warPanRef = React.useRef({ x: 0, y: 0 });
    const warDragRef = React.useRef({
      active: false,
      pointerId: null,
      startX: 0,
      startY: 0,
      originX: 0,
      originY: 0,
      moved: 0,
    });
    const [warZoom, setWarZoom] = React.useState(1);
    const [warPan, setWarPan] = React.useState({ x: 0, y: 0 });
    const [isPanning, setIsPanning] = React.useState(false);
    const [smoothZoom, setSmoothZoom] = React.useState(false);

    warZoomRef.current = warZoom;
    warPanRef.current = warPan;

    React.useEffect(() => {
      if (focus?.garrisonId && mil.garrisons?.[focus.garrisonId]) {
        setSelectedGarrisonId(focus.garrisonId);
      }
    }, [focus?.garrisonId]);

    const computeWarBounds = z => {
      const rect = warViewportRef.current?.getBoundingClientRect?.();
      const w = rect?.width || 1280;
      const hPx = rect?.height || 720;
      const excess = Math.max(0, z - 1);
      const slackX = z <= 1.02 ? 64 : 48;
      const slackY = z <= 1.02 ? 40 : 34;
      return {
        maxX: (w * excess) / 2 + slackX,
        maxY: (hPx * excess) / 2 + slackY,
      };
    };

    const applyWarZoomAt = (nextZoomRaw, clientX, clientY, smooth = false) => {
      const prevZoom = warZoomRef.current;
      const nextZoom = Math.max(0.85, Math.min(3.5, Number(nextZoomRaw.toFixed(3))));
      const rect = warViewportRef.current?.getBoundingClientRect?.();
      const cx = rect ? rect.left + rect.width / 2 : 0;
      const cy = rect ? rect.top + rect.height / 2 : 0;
      const px = typeof clientX === 'number' ? clientX - cx : 0;
      const py = typeof clientY === 'number' ? clientY - cy : 0;
      const ratio = nextZoom / prevZoom;
      const rawX = px - (px - warPanRef.current.x) * ratio;
      const rawY = py - (py - warPanRef.current.y) * ratio;
      const bounds = computeWarBounds(nextZoom);
      const nextPan = {
        x: Math.max(-bounds.maxX, Math.min(bounds.maxX, rawX)),
        y: Math.max(-bounds.maxY, Math.min(bounds.maxY, rawY)),
      };
      warZoomRef.current = nextZoom;
      warPanRef.current = nextPan;
      setSmoothZoom(smooth);
      setWarZoom(nextZoom);
      setWarPan(nextPan);
    };

    const resetWarView = () => {
      sound('click', props.playSfx);
      warZoomRef.current = 1;
      warPanRef.current = { x: 0, y: 0 };
      setSmoothZoom(true);
      setWarZoom(1);
      setWarPan({ x: 0, y: 0 });
    };

    const focusGarrisonCamera = garrisonId => {
      setSelectedGarrisonId(garrisonId);
      const pin = WAR_V4_GARRISON_PINS[garrisonId];
      if (!pin) return;
      const rect = warViewportRef.current?.getBoundingClientRect?.();
      const w = rect?.width || 1280;
      const hPx = rect?.height || 720;
      const targetZoom = Math.max(warZoomRef.current, 1.35);
      const dx = (pin.x / 100 - 0.5) * w;
      const dy = (pin.y / 100 - 0.5) * hPx;
      const bounds = computeWarBounds(targetZoom);
      const nextPan = {
        x: Math.max(-bounds.maxX, Math.min(bounds.maxX, -dx * targetZoom)),
        y: Math.max(-bounds.maxY, Math.min(bounds.maxY, -dy * targetZoom)),
      };
      warZoomRef.current = targetZoom;
      warPanRef.current = nextPan;
      setSmoothZoom(true);
      setWarZoom(targetZoom);
      setWarPan(nextPan);
    };

    // Non-passive wheel listener anchored around cursor on warViewportRef (zero passive-listener errors!)
    React.useEffect(() => {
      const el = warViewportRef.current;
      if (!el || typeof el.addEventListener !== 'function') return undefined;
      const onWheel = e => {
        if (e.target?.closest?.('[data-war-no-drag="true"]')) return;
        if (e.cancelable) e.preventDefault();
        const factor = e.deltaY < 0 ? 1.14 : 0.88;
        applyWarZoomAt(warZoomRef.current * factor, e.clientX, e.clientY, false);
      };
      el.addEventListener('wheel', onWheel, { passive: false });
      return () => el.removeEventListener('wheel', onWheel);
    }, []);

    const handleWarPointerDown = e => {
      if (e.button !== undefined && e.button !== 0) return;
      if (e.target?.closest?.('[data-war-no-drag="true"]')) return;
      warDragRef.current = {
        active: true,
        pointerId: e.pointerId ?? 1,
        startX: e.clientX ?? 0,
        startY: e.clientY ?? 0,
        originX: warPanRef.current.x,
        originY: warPanRef.current.y,
        moved: 0,
      };
      setSmoothZoom(false);
    };

    const handleWarPointerMove = e => {
      const d = warDragRef.current;
      if (!d.active) return;
      const dx = (e.clientX ?? 0) - d.startX;
      const dy = (e.clientY ?? 0) - d.startY;
      const dist = Math.hypot(dx, dy);
      if (dist > d.moved) d.moved = dist;
      if (dist >= 6 && !isPanning) setIsPanning(true);
      const bounds = computeWarBounds(warZoomRef.current);
      const nextPan = {
        x: Math.max(-bounds.maxX, Math.min(bounds.maxX, d.originX + dx)),
        y: Math.max(-bounds.maxY, Math.min(bounds.maxY, d.originY + dy)),
      };
      warPanRef.current = nextPan;
      setWarPan(nextPan);
    };

    const finishWarDrag = () => {
      if (!warDragRef.current.active) return;
      warDragRef.current.active = false;
      warDragRef.current.pointerId = null;
      setIsPanning(false);
    };

    const handleWarDoubleClick = e => {
      if (e.target?.closest?.('[data-war-no-drag="true"]')) return;
      if (warZoomRef.current > 1.18) {
        resetWarView();
      } else {
        sound('scroll', props.playSfx);
        applyWarZoomAt(1.7, e.clientX, e.clientY, true);
      }
    };

    const selected = mil.garrisons?.[selectedGarrisonId] || garrisons[0] || null;
    const generalPortraitUrl = assetUrl('portrait_war_general.jpg', props.resolveAssetUrl);
    const frontierCanvasRef = React.useRef(null);

    React.useEffect(() => {
      const el = frontierCanvasRef.current;
      if (!el || typeof document === 'undefined') return;
      const atlas = WMP_getProceduralMapCanvas('frontier', 1600, 900);
      if (el.width !== 1600 || el.height !== 900) {
        el.width = 1600;
        el.height = 900;
      }
      const ctx = el.getContext('2d');
      if (ctx && atlas?.canvas) {
        ctx.clearRect(0, 0, 1600, 900);
        ctx.drawImage(atlas.canvas, 0, 0, 1600, 900);
      }
    }, []);

    const warMinisterId = data?.courtView?.offices?.ministry_war;
    const warMinister = warMinisterId ? data?.courtView?.ministers?.[warMinisterId] : null;
    const commanderGov = warMinister?.governance ?? 82;
    const canalPct = Math.round((mil.canalIntegrity || 0.8) * 100);
    const seaOpen = dip.seaBanPolicy === 'licensed_trade';
    const combatStats = WAR_V4_computeGarrisonCombat(selected);
    const overseasRegions = WAR_V4_extractOverseasRegions(dip);
    const filteredOverseas = overseasRegions.filter(r => {
      if (overseasFilter === 'war') {
        return r.warState === 'at_war' || (r.fogLevel === 'known' && r.sovereignty !== 'ming_vassal' && r.sovereignty !== 'ming_protectorate');
      }
      if (overseasFilter === 'fog') {
        return r.fogLevel !== 'known';
      }
      if (overseasFilter === 'vassal') {
        return r.sovereignty === 'ming_vassal' || r.sovereignty === 'ming_protectorate';
      }
      return true;
    });
    const canLaunchOffensive = Boolean(
      selected &&
        selected.troops >= 15000 &&
        selected.supplyDays >= 10 &&
        selected.morale >= 20
    );
    const offensiveDisabledReason = !selected
      ? '请先择定一处军镇'
      : selected.troops < 15000
        ? '兵力不足1.5万，请先招兵扩军'
        : selected.supplyDays < 10
          ? '存粮不足10日，请先紧急运粮'
          : selected.morale < 20
            ? '士气不足20，请先犒赏或练兵'
            : `预估胜率 ${combatStats.winChance}%（我军战力 ${combatStats.ourPower} vs 敌军战力 ${combatStats.enemyPower}）`;

    const dispatchOverseasAction = (reg, missionKind) => {
      if (!reg || busy) return;
      const sealMap = {
        explore: '遣舰探索',
        invade: '跨海出征',
        vassalize: '招抚册封',
        annex: '设都护府',
      };
      onIntent(
        createPlayerIntent('WORLD_REGION_ACTION', {
          regionId: reg.id,
          regionName: reg.name,
          missionKind,
        }),
        {
          sfx: missionKind === 'invade' || missionKind === 'annex' ? 'drum' : missionKind === 'vassalize' ? 'seal' : 'scroll',
          sealText: sealMap[missionKind] || '海外出征',
        }
      );
    };

    function WoodChessSvg({ active }) {
      return h(
        'svg',
        { className: 'tm09-chess-piece', viewBox: '0 0 38 50', 'aria-hidden': 'true' },
        h(
          'defs',
          null,
          h(
            'radialGradient',
            { id: active ? 'tm09-cp-head-a' : 'tm09-cp-head-n', cx: '34%', cy: '30%', r: '68%' },
            h('stop', { offset: '0%', stopColor: active ? '#CE3B2E' : '#6A513A' }),
            h('stop', { offset: '62%', stopColor: active ? '#8E1D15' : '#3E2D1F' }),
            h('stop', { offset: '100%', stopColor: active ? '#560E09' : '#231810' })
          )
        ),
        h('ellipse', { cx: 19, cy: 44.5, rx: 13.5, ry: 4.4, fill: active ? '#7A1811' : '#261C13', stroke: active ? '#F2CE7E' : '#96784B', strokeWidth: 1.4 }),
        h('path', {
          d: 'M 10.5 42.5 L 13.5 23 L 24.5 23 L 27.5 42.5 Z',
          fill: active ? '#661510' : '#37291C',
          stroke: active ? '#E8C272' : '#927449',
          strokeWidth: 1.3,
        }),
        h('ellipse', { cx: 19, cy: 23, rx: 6.4, ry: 2.1, fill: active ? '#D7AE5A' : '#8A6F46', opacity: 0.82 }),
        h('circle', {
          cx: 19,
          cy: 13.5,
          r: 9.2,
          fill: `url(#${active ? 'tm09-cp-head-a' : 'tm09-cp-head-n'})`,
          stroke: active ? '#F5D993' : '#AE8E5B',
          strokeWidth: 1.5,
        }),
        h(
          'text',
          {
            x: 19,
            y: 14.3,
            textAnchor: 'middle',
            dominantBaseline: 'central',
            fontSize: 9.5,
            fontWeight: 700,
            fill: active ? '#FCECC2' : '#E2CCA0',
            fontFamily: 'var(--tm-ui-font, "Microsoft YaHei UI", "Noto Sans SC", "PingFang SC", sans-serif)',
          },
          active ? '帅' : '镇'
        )
      );
    }

    function renderScrollRoller(side) {
      const isLeft = side === 'left';
      return h(
        'div',
        {
          'aria-hidden': 'true',
          style: {
            position: 'absolute',
            [side]: 0,
            top: 0,
            bottom: 0,
            width: '26px',
            display: 'flex',
            flexDirection: isLeft ? 'row' : 'row-reverse',
            zIndex: 14,
            pointerEvents: 'none',
          },
        },
        h(
          'div',
          {
            style: {
              position: 'relative',
              width: '18px',
              height: '100%',
              background: isLeft
                ? 'linear-gradient(90deg, #160E08 0%, #523924 44%, #312012 78%, #100A06 100%)'
                : 'linear-gradient(90deg, #100A06 0%, #312012 22%, #523924 56%, #160E08 100%)',
              boxShadow: isLeft ? '4px 0 18px rgba(0,0,0,0.48)' : '-4px 0 18px rgba(0,0,0,0.48)',
            },
          },
          h('div', {
            style: {
              position: 'absolute',
              top: '10px',
              left: '2px',
              right: '2px',
              height: '22px',
              borderRadius: '4px',
              background: 'linear-gradient(90deg, #4B6A5E, #9AC0B2 48%, #3B554C)',
              border: '1px solid #D9B66B',
              boxShadow: '0 2px 6px rgba(0,0,0,0.45)',
            },
          }),
          h('div', {
            style: {
              position: 'absolute',
              bottom: '10px',
              left: '2px',
              right: '2px',
              height: '22px',
              borderRadius: '4px',
              background: 'linear-gradient(90deg, #4B6A5E, #9AC0B2 48%, #3B554C)',
              border: '1px solid #D9B66B',
              boxShadow: '0 2px 6px rgba(0,0,0,0.45)',
            },
          })
        ),
        h('div', {
          style: {
            width: '8px',
            height: '100%',
            background:
              'repeating-linear-gradient(45deg, rgba(188, 152, 82, 0.16) 0 2px, transparent 2px 7px), linear-gradient(180deg, rgba(58, 78, 72, 0.88), rgba(40, 56, 52, 0.92))',
            borderLeft: isLeft ? '1px solid #C8A458' : 'none',
            borderRight: isLeft ? '1px solid rgba(200, 164, 88, 0.65)' : '1px solid #C8A458',
          },
        })
      );
    }

    const pinInvScale = 1 / Math.pow(Math.max(1, warZoom), 0.55);

    return h(
      'section',
      {
        ref: warViewportRef,
        className: 'tm09-root tm-scene-stage' + (isPanning ? ' panning' : ''),
        'aria-label': '兵部战事 · 天下军情沙盘',
        onPointerDown: handleWarPointerDown,
        onPointerMove: handleWarPointerMove,
        onPointerUp: finishWarDrag,
        onPointerCancel: finishWarDrag,
        onPointerLeave: finishWarDrag,
        onDoubleClick: handleWarDoubleClick,
      },
      h('style', null, PALACE_WAR_CSS),

      // Full-bleed Smooth Pan & Zoom Transformed Layer (canvas + auras + arrows + canal badge + chess pieces in 100% pixel-perfect sync!)
      h(
        'div',
        { className: 'tm09-viewport' },
        h(
          'div',
          {
            className: 'tm09-panzoom-layer' + (smoothZoom ? ' smooth' : ''),
            style: {
              transform: `translate3d(${warPan.x.toFixed(1)}px, ${warPan.y.toFixed(1)}px, 0) scale(${warZoom})`,
              transformOrigin: 'center center',
            },
          },
          h('canvas', {
            ref: frontierCanvasRef,
            width: 1600,
            height: 900,
            className: 'tm-v4-bg-plate',
            'data-wms-pure-code': 'true',
            'data-wms-map-mode': 'frontier',
            style: { width: '100%', height: '100%', display: 'block', pointerEvents: 'none' },
            'aria-hidden': 'true',
          }),

          // Grand Canal Label right along the golden dotted supply line
          h('div', { className: 'tm09-canal-badge' }, `漕运粮道 ${canalPct}%`),

          // Live Dynamic Garrison Supply Aura + Animated Grand Canal Grain Fleet (100% pure code SVG!)
          h(
            'svg',
            {
              viewBox: '0 0 100 100',
              preserveAspectRatio: 'none',
              style: { position: 'absolute', inset: 0, width: '100%', height: '100%', pointerEvents: 'none', zIndex: 7 },
              'aria-hidden': 'true',
            },
            h(
              'defs',
              null,
              h('radialGradient', { id: 'tm09-aura-red' }, h('stop', { offset: '0%', stopColor: '#A8261C', stopOpacity: '0.38' }), h('stop', { offset: '55%', stopColor: '#A8261C', stopOpacity: '0.14' }), h('stop', { offset: '100%', stopColor: '#A8261C', stopOpacity: '0' })),
              h('radialGradient', { id: 'tm09-aura-amber' }, h('stop', { offset: '0%', stopColor: '#C49430', stopOpacity: '0.34' }), h('stop', { offset: '55%', stopColor: '#C49430', stopOpacity: '0.12' }), h('stop', { offset: '100%', stopColor: '#C49430', stopOpacity: '0' })),
              h('radialGradient', { id: 'tm09-aura-jade' }, h('stop', { offset: '0%', stopColor: '#2A7260', stopOpacity: '0.30' }), h('stop', { offset: '55%', stopColor: '#2A7260', stopOpacity: '0.11' }), h('stop', { offset: '100%', stopColor: '#2A7260', stopOpacity: '0' }))
            ),
            garrisons.map(g => {
              const pin = WAR_V4_GARRISON_PINS[g.id];
              if (!pin) return null;
              const critical = g.arrearsMonths >= 3 || g.morale < 50;
              const low = !critical && g.supplyDays < 35;
              const col = critical ? 'url(#tm09-aura-red)' : low ? 'url(#tm09-aura-amber)' : 'url(#tm09-aura-jade)';
              return h(
                'g',
                { key: `aura-${g.id}` },
                h('circle', { cx: pin.x, cy: pin.y, r: critical ? 11.5 : 9.2, fill: col }),
                critical
                  ? h(
                      'circle',
                      { cx: pin.x, cy: pin.y, r: 2.2, fill: 'none', stroke: 'rgba(176, 38, 28, 0.72)', strokeWidth: 0.35 },
                      h('animate', { attributeName: 'r', values: '2.2;7.8', dur: '2.8s', repeatCount: 'indefinite' }),
                      h('animate', { attributeName: 'opacity', values: '0.8;0', dur: '2.8s', repeatCount: 'indefinite' })
                    )
                  : null
              );
            }),
            (() => {
              const c0 = WAR_V4_FRONTIER_PROJ.project(116.4, 34.8);
              const c1 = WAR_V4_FRONTIER_PROJ.project(116.6, 37.5);
              const c2 = WAR_V4_FRONTIER_PROJ.project(117.2, 39.1);
              const c3 = WAR_V4_FRONTIER_PROJ.project(116.4, 39.92);
              const canalPath = `M ${c0[0].toFixed(2)} ${c0[1].toFixed(2)} L ${c1[0].toFixed(2)} ${c1[1].toFixed(2)} L ${c2[0].toFixed(2)} ${c2[1].toFixed(2)} L ${c3[0].toFixed(2)} ${c3[1].toFixed(2)}`;
              return h(
                'g',
                null,
                h('path', { d: 'M -1.1 0.3 L 1.2 0 L -1.1 -0.7 Z', fill: '#F4CE72', stroke: '#6E4612', strokeWidth: 0.16 }),
                h('animateMotion', { dur: '9s', repeatCount: 'indefinite', rotate: 'auto', path: canalPath })
              );
            })()
          ),

          // Dynamic Live War-Front Arrows (drawn strictly when real hostility/active conflict exists)
          (() => {
            const hostilePolities = polities.filter(p => Number(p.hostility || 0) >= 80 && !Number(p.truceMonths || 0));
            const activeGarrison = garrisons.find(g => g.id === 'liaodong');
            const showLiaodongIncursion =
              hostilePolities.some(p => String(p.id).includes('jin') || String(p.name).includes('后金') || Number(p.hostility) >= 88) &&
              activeGarrison &&
              activeGarrison.morale < 65;
            if (!showLiaodongIncursion) return null;
            const pFrom = WAR_V4_FRONTIER_PROJ.project(125.6, 42.9);
            const pCtrl = WAR_V4_FRONTIER_PROJ.project(123.6, 43.3);
            const pTo = WAR_V4_FRONTIER_PROJ.project(121.8, 41.5);
            return h(
              'svg',
              {
                viewBox: '0 0 100 100',
                preserveAspectRatio: 'none',
                style: { position: 'absolute', inset: 0, width: '100%', height: '100%', pointerEvents: 'none', zIndex: 8 },
                'aria-hidden': 'true',
              },
              h('path', {
                d: `M ${pFrom[0]} ${pFrom[1]} Q ${pCtrl[0]} ${pCtrl[1]} ${pTo[0]} ${pTo[1]}`,
                fill: 'none',
                stroke: 'rgba(138, 30, 22, 0.34)',
                strokeWidth: 0.56,
                strokeDasharray: '1.8 1.2',
              }),
              h('circle', { cx: pTo[0], cy: pTo[1], r: 0.78, fill: 'rgba(154, 34, 24, 0.48)' })
            );
          })(),

          // Clickable Garrison Chess Pieces + Live Beacon Fire Markers inside Transformed Layer
          garrisons.map(g => {
            const pin = WAR_V4_GARRISON_PINS[g.id] || { x: 55, y: 45, short: g.name };
            const isSel = selected && selected.id === g.id;
            const isAlert = g.arrearsMonths >= 3 || g.supplyDays < 25 || g.morale < 50;
            return h(
              React.Fragment,
              { key: g.id },
              BeaconFx && isAlert
                ? h(BeaconFx, {
                    x: pin.x + 3.2,
                    y: pin.y - 4.5,
                    active: true,
                    severity: g.arrearsMonths >= 3 ? 'critical' : 'normal',
                    size: 30,
                  })
                : null,
              h(
                'button',
                {
                  type: 'button',
                  className: 'tm09-garrison-pin' + (isSel ? ' selected' : ''),
                  style: {
                    left: `${pin.x}%`,
                    top: `${pin.y}%`,
                    transform: `translate(-50%, -50%) scale(${pinInvScale.toFixed(3)})`,
                  },
                  onClick: e => {
                    e.stopPropagation();
                    if (warDragRef.current.moved >= 6) return;
                    sound('click', props.playSfx);
                    setSelectedGarrisonId(g.id);
                  },
                },
                h(WoodChessSvg, { active: isSel }),
                h('span', { className: 'tm09-pin-label' }, pin.short)
              )
            );
          })
        )
      ),

      // Pure-CSS antique rosewood + celadon-jade end-knob scroll rollers with silk brocade edging
      renderScrollRoller('left'),
      renderScrollRoller('right'),

      // Top-Left Antique-Gold Plaque (inside scroll)
      selected
        ? h(
            'div',
            { className: 'tm09-header-plaque', 'data-war-no-drag': 'true' },
            h('div', { className: 'tm09-header-title' }, '兵部战事 · 天下军情沙盘'),
            h(
              'div',
              { className: 'tm09-header-sub' },
              `战事 · ${selected.name}${selected.equippedCannons ? '（红夷火炮列装）' : ''} ｜ 欠饷 ${selected.arrearsMonths} 月 ｜ 存粮 ${selected.supplyDays} 日 ｜ 守军 ${(selected.troops / 10000).toFixed(1)} 万${
                (mil.courierQueue || []).length > 0 ? ` ｜ 在途军粮 ${mil.courierQueue.length} 批` : ''
              }`
            )
          )
        : null,

      // Top Clickable Theater Quick-Switch Bar (战区快速切换条)
      garrisons.length > 0
        ? h(
            'div',
            { className: 'tm09-zone-bar', role: 'tablist', 'aria-label': '战区快速切换', 'data-war-no-drag': 'true' },
            h('span', { className: 'tm09-zone-prefix' }, '战区'),
            garrisons.map(g => {
              const pin = WAR_V4_GARRISON_PINS[g.id];
              const isSel = selected && selected.id === g.id;
              const isCritical = g.arrearsMonths >= 3 || g.supplyDays < 25 || g.morale < 50;
              return h(
                'button',
                {
                  key: g.id,
                  type: 'button',
                  role: 'tab',
                  'aria-selected': isSel,
                  className: 'tm09-zone-pill' + (isSel ? ' active' : ''),
                  title: `定位并查看${pin?.short || g.name}战区（欠饷${g.arrearsMonths}月 · 军心${g.morale}）`,
                  onClick: () => {
                    sound('click', props.playSfx);
                    focusGarrisonCamera(g.id);
                  },
                },
                isCritical ? h('span', { className: 'tm09-zone-dot', 'aria-hidden': 'true' }) : null,
                h('span', null, pin?.short || g.name)
              );
            })
          )
        : null,

      // Top-Right Carved Return Seal (`回紫禁城`)
      h(
        'div',
        { 'data-war-no-drag': 'true' },
        renderReturnSeal({ label: '回紫禁城', variant: 'inline', onClick: () => goBackMap(props) })
      ),

      // Northern Frontier Foreign Polities Tags + Sea Policy Toggle
      h(
        'div',
        { className: 'tm09-polity-strip', 'data-war-no-drag': 'true' },
        polities.slice(0, 2).map(p =>
          h(
            'span',
            { key: p.id, className: 'tm09-polity-tag' + (p.hostility >= 80 && !p.truceMonths ? ' hostile' : '') },
            `${p.name} · ${p.truceMonths > 0 ? `休兵余 ${p.truceMonths} 月` : `敌意 ${p.hostility}`}`
          )
        ),
        h(
          'button',
          {
            type: 'button',
            className: 'tm09-polity-tag',
            style: { cursor: 'pointer' },
            disabled: busy,
            onClick: () => {
              onIntent(
                createPlayerIntent('EXECUTE_OPS', {
                  ops: [{ type: 'SET_SEA_BAN_POLICY', policy: seaOpen ? 'strict' : 'licensed_trade' }],
                }),
                { sfx: 'scroll' }
              );
            },
          },
          seaOpen ? '月港开海纳银（点改严禁）' : '海禁严守（点准开海）'
        )
      ),

      // Expanded Left Theater Military Intelligence Card (战区军情与主动出击胜率预估)
      selected
        ? h(
            'aside',
            { className: 'tm09-intel-card', 'data-war-no-drag': 'true', 'aria-label': `${selected.name}战区军情总览` },
            h(
              'div',
              { className: 'tm09-intel-head' },
              h(
                'div',
                { className: 'tm09-intel-portrait' },
                generalPortraitUrl
                  ? h('img', { src: generalPortraitUrl, alt: WAR_V4_GARRISON_PINS[selected.id]?.commanderTitle || '边镇总兵' })
                  : null
              ),
              h(
                'div',
                { className: 'tm09-intel-who' },
                h(
                  'div',
                  { className: 'tm09-intel-role' },
                  `${WAR_V4_GARRISON_PINS[selected.id]?.commanderTitle || '边镇总兵'}${selected.id === 'liaodong' && warMinister?.name ? ` · ${warMinister.name}` : ''}`
                ),
                h(
                  'div',
                  { className: 'tm09-intel-cmd-meta' },
                  h('span', null, `统率 ${commanderGov}`),
                  h('span', null, `忠诚 ${selected.generalLoyalty}`)
                ),
                h(
                  'span',
                  { className: 'tm09-intel-badge' + (selected.arrearsMonths > 0 ? ' warn' : '') },
                  selected.arrearsMonths > 0 ? `欠饷 ${selected.arrearsMonths} 月 · 谨防哗变` : '军饷齐备 · 军心稳固'
                )
              )
            ),

            h(
              'div',
              { className: 'tm09-kpi-pair' },
              h(
                'div',
                { className: 'tm09-kpi-box' },
                h('span', { className: 'tm09-kpi-label' }, '驻军兵力'),
                h('span', { className: 'tm09-kpi-val' }, `${(selected.troops / 10000).toFixed(1)} 万`)
              ),
              h(
                'div',
                { className: 'tm09-kpi-box' },
                h('span', { className: 'tm09-kpi-label' }, '存粮天数'),
                h(
                  'span',
                  {
                    className:
                      'tm09-kpi-val' +
                      (selected.supplyDays < 15 ? ' danger' : selected.supplyDays < 30 ? ' warn' : ''),
                  },
                  `${selected.supplyDays} 日`
                )
              )
            ),

            h(
              'div',
              { className: 'tm09-equip-row' },
              h(
                'div',
                { className: 'tm09-equip-left' },
                h('span', { className: 'tm09-kpi-label' }, '武器装备'),
                h('span', { className: 'tm09-equip-name' }, `Lv.${combatStats.equipLvl} ${combatStats.equipName}`)
              ),
              h(
                'div',
                { className: 'tm09-equip-pips', title: '最高可升至 Lv.4 天威精锐营' },
                [1, 2, 3, 4].map(lvl =>
                  h('span', {
                    key: lvl,
                    className: 'tm09-equip-pip' + (lvl <= combatStats.equipLvl ? ' on' : ''),
                  })
                )
              )
            ),

            h(
              'div',
              { className: 'tm09-bars-col' },
              h(
                'div',
                { className: 'tm09-bar-item' },
                h('div', { className: 'tm09-bar-head' }, h('span', null, '军伍训练'), h('strong', null, `${combatStats.training} / 100`)),
                h('div', { className: 'tm09-bar-track' }, h('div', { className: 'tm09-bar-fill gold', style: { width: `${combatStats.training}%` } }))
              ),
              h(
                'div',
                { className: 'tm09-bar-item' },
                h('div', { className: 'tm09-bar-head' }, h('span', null, '三军士气'), h('strong', null, `${selected.morale} / 100`)),
                h(
                  'div',
                  { className: 'tm09-bar-track' },
                  h('div', {
                    className:
                      'tm09-bar-fill ' + (selected.morale >= 60 ? 'jade' : selected.morale >= 40 ? 'gold' : 'crimson'),
                    style: { width: `${Math.max(0, Math.min(100, selected.morale))}%` },
                  })
                )
              ),
              h(
                'div',
                { className: 'tm09-bar-item' },
                h('div', { className: 'tm09-bar-head' }, h('span', null, '敌军威胁'), h('strong', { style: { color: '#FF988D' } }, `敌压 ${combatStats.enemyPressure}`)),
                h('div', { className: 'tm09-bar-track' }, h('div', { className: 'tm09-bar-fill crimson', style: { width: `${combatStats.enemyPressure}%` } }))
              )
            ),

            h(
              'div',
              { className: `tm09-forecast-box ${combatStats.winTone}` },
              h(
                'div',
                { className: 'tm09-forecast-top' },
                h('span', { className: 'tm09-forecast-title' }, '⚔ 预估主动出击胜率'),
                h('span', { className: `tm09-forecast-pct ${combatStats.winTone}` }, `${combatStats.winChance}%`)
              ),
              h('div', { className: 'tm09-forecast-power' }, `我军战力 ${combatStats.ourPower} vs 敌军战力 ${combatStats.enemyPower}`),
              h('div', { className: 'tm09-forecast-advice' }, combatStats.advice)
            )
          )
        : null,

      // Inline Overseas Expedition Slide-Over Drawer (海外万国战局与远征)
      overseasDrawerOpen
        ? h(
            'aside',
            { className: 'tm09-overseas-drawer', 'data-war-no-drag': 'true', 'aria-label': '海外万国战局与远征' },
            h(
              'div',
              { className: 'tm09-overseas-head' },
              h(
                'div',
                { className: 'tm09-overseas-title-row' },
                h('span', { className: 'tm09-overseas-title' }, '⛵ 海外万国战局与远征'),
                h(
                  'button',
                  {
                    type: 'button',
                    className: 'tm09-overseas-close',
                    title: '收起海外战局抽屉',
                    onClick: () => setOverseasDrawerOpen(false),
                  },
                  '×'
                )
              ),
              h(
                'div',
                { className: 'tm09-overseas-toolbar' },
                h(
                  'div',
                  { className: 'tm09-overseas-filters' },
                  [
                    { id: 'all', label: `全部(${overseasRegions.length})` },
                    { id: 'war', label: '可征伐' },
                    { id: 'fog', label: '待探索' },
                    { id: 'vassal', label: '藩属' },
                  ].map(tab =>
                    h(
                      'button',
                      {
                        key: tab.id,
                        type: 'button',
                        className: 'tm09-overseas-tab' + (overseasFilter === tab.id ? ' active' : ''),
                        onClick: () => setOverseasFilter(tab.id),
                      },
                      tab.label
                    )
                  )
                ),
                h(
                  'button',
                  {
                    type: 'button',
                    className: 'tm09-overseas-maplink',
                    onClick: () => {
                      sound('scroll', props.playSfx);
                      props.onNavigate?.(V4_SCREENS.INK_MAP, { mapMode: 'world' });
                    },
                  },
                  '🗺 世界全图 ▸'
                )
              )
            ),
            h(
              'div',
              { className: 'tm09-overseas-list' },
              filteredOverseas.length === 0
                ? h(
                    'div',
                    { style: { padding: '20px 10px', textAlign: 'center', fontSize: '12px', color: '#CBB994' } },
                    '当前筛选下暂无海外邦国，可切换分类或展开坤舆世界全图。'
                  )
                : filteredOverseas.map(reg => {
                    const isFog = reg.fogLevel === 'fogged';
                    const isRumored = reg.fogLevel === 'rumored';
                    const isWar = reg.warState === 'at_war';
                    const isProt = reg.sovereignty === 'ming_protectorate';
                    const isVassal = reg.sovereignty === 'ming_vassal';
                    const statusText = isWar
                      ? `⚔ 交战中 · ${reg.campaignProgress}%`
                      : isProt
                        ? '👑 大明都护府'
                        : isVassal
                          ? '🏮 大明藩属'
                          : isFog
                            ? '☁ 迷雾未知'
                            : isRumored
                              ? '🌫 风闻未勘'
                              : `⚓ 已探明 · 守备${reg.defenseStrength}`;
                    const statusCls = isWar ? ' war' : isProt || isVassal ? ' vassal' : '';
                    const vassalMission = isVassal || reg.campaignProgress >= 75 ? 'annex' : 'vassalize';
                    return h(
                      'div',
                      { key: reg.id, className: 'tm09-region-card' + (isWar ? ' at-war' : '') },
                      h(
                        'div',
                        { className: 'tm09-region-top' },
                        h('span', { className: 'tm09-region-name' }, `${reg.name} · ${reg.polity}`),
                        h('span', { className: 'tm09-region-status' + statusCls }, statusText)
                      ),
                      h(
                        'div',
                        { className: 'tm09-region-meta' },
                        h('span', null, `航程 ${reg.distanceMonths} 月`),
                        h('span', null, isFog ? '虚实未知' : `态度 ${reg.attitude >= 0 ? '+' : ''}${reg.attitude}`),
                        reg.tributeSilver > 0
                          ? h('span', { style: { color: '#F2CE7E' } }, `年贡 ${(reg.tributeSilver / 10000).toFixed(1)}万两`)
                          : null
                      ),
                      h(
                        'div',
                        { className: 'tm09-region-actions' },
                        h(
                          'button',
                          {
                            type: 'button',
                            className: 'tm09-region-btn explore',
                            disabled: busy,
                            onClick: () => dispatchOverseasAction(reg, 'explore'),
                          },
                          '🧭 遣舰队探索'
                        ),
                        !isProt
                          ? h(
                              'button',
                              {
                                type: 'button',
                                className: 'tm09-region-btn invade',
                                disabled: busy,
                                onClick: () => dispatchOverseasAction(reg, 'invade'),
                              },
                              isWar ? '⚔ 大军推进' : '⛵ 跨海出征'
                            )
                          : null,
                        !isProt
                          ? h(
                              'button',
                              {
                                type: 'button',
                                className: 'tm09-region-btn vassal',
                                disabled: busy,
                                onClick: () => dispatchOverseasAction(reg, vassalMission),
                              },
                              vassalMission === 'annex' ? '👑 设都护府' : '📜 招抚册封'
                            )
                          : null
                      )
                    );
                  })
            )
          )
        : null,

      // Floating Crisp Zoom Control Bar (Bottom-Right Above Command Bar)
      h(
        'div',
        { className: 'tm09-zoom-bar', 'data-war-no-drag': 'true' },
        h(
          'div',
          { className: 'tm09-zoom-ctrl', role: 'group', 'aria-label': '战事沙盘缩放控制' },
          h(
            'button',
            {
              type: 'button',
              className: 'tm09-zoom-btn',
              title: '缩小战区沙盘',
              onClick: () => {
                sound('click', props.playSfx);
                applyWarZoomAt(warZoomRef.current / 1.2, undefined, undefined, true);
              },
            },
            '−'
          ),
          h('span', { className: 'tm09-zoom-readout', 'aria-label': '当前缩放比例' }, `${Math.round(warZoom * 100)}%`),
          h(
            'button',
            {
              type: 'button',
              className: 'tm09-zoom-btn',
              title: '放大战区沙盘',
              onClick: () => {
                sound('click', props.playSfx);
                applyWarZoomAt(warZoomRef.current * 1.2, undefined, undefined, true);
              },
            },
            '+'
          ),
          h(
            'button',
            {
              type: 'button',
              className: 'tm09-zoom-btn reset',
              title: '重置战区沙盘视角',
              onClick: resetWarView,
            },
            '复位'
          )
        ),
        h('span', { className: 'tm09-zoom-hint' }, '滚轮缩放 · 拖动查看战区')
      ),

      // Bottom 3-Group Crystal-Clear Military Command Bar (强军扩兵 · 粮草后勤 · 战和决断)
      h(
        'div',
        { className: 'tm09-command-bar', 'data-war-no-drag': 'true' },
        // Group 1 — 强军扩兵
        h(
          'div',
          { className: 'tm09-cmd-group g-build' },
          h('div', { className: 'tm09-cmd-group-label' }, '强军扩兵'),
          h(
            'div',
            { className: 'tm09-cmd-group-btns' },
            h(
              'button',
              {
                type: 'button',
                className: 'tm09-cmd-btn build',
                disabled: busy || !selected || selected.troops >= 300000,
                title: '花6万两·5万石，为当前军镇召募精兵 +1.5 万',
                onClick: () => {
                  onIntent(
                    createPlayerIntent('RECRUIT_GARRISON_TROOPS', { garrisonId: selected.id }),
                    { sfx: 'drum', sealText: '招兵扩军' }
                  );
                },
              },
              h('span', { className: 'tm09-cmd-title' }, '🪖 招兵扩军'),
              h('span', { className: 'tm09-cmd-sub' }, '花6万两·5万石 · 增兵+1.5万')
            ),
            h(
              'button',
              {
                type: 'button',
                className: 'tm09-cmd-btn build',
                disabled: busy || !selected,
                title: '花8万两，升级火器营伍并提升训练+12、军心+7',
                onClick: () => {
                  onIntent(
                    createPlayerIntent('TRAIN_EQUIP_GARRISON', { garrisonId: selected.id }),
                    { sfx: 'drum', sealText: '练兵列装' }
                  );
                },
              },
              h('span', { className: 'tm09-cmd-title' }, '🔥 练兵列装'),
              h('span', { className: 'tm09-cmd-sub' }, '花8万两 · 升火器+练兵12')
            )
          )
        ),

        // Group 2 — 粮草后勤
        h(
          'div',
          { className: 'tm09-cmd-group g-supply' },
          h('div', { className: 'tm09-cmd-group-label' }, '粮草后勤'),
          h(
            'div',
            { className: 'tm09-cmd-group-btns' },
            h(
              'button',
              {
                type: 'button',
                className: 'tm09-cmd-btn',
                disabled: busy || !selected,
                title: '八百里加急拨漕粮二十五万石驰援当前军镇',
                onClick: () => {
                  onIntent(
                    createPlayerIntent('EXECUTE_OPS', {
                      ops: [{ type: 'ALLOCATE_EMERGENCY_SUPPLY', garrisonId: selected.id }],
                    }),
                    { sfx: 'drum', sealText: '紧急运粮' }
                  );
                },
              },
              h('span', { className: 'tm09-cmd-title' }, '🌾 紧急运粮'),
              h('span', { className: 'tm09-cmd-sub' }, '拨25万石 · 增粮解困')
            ),
            h(
              'button',
              {
                type: 'button',
                className: 'tm09-cmd-btn',
                disabled: busy || !selected,
                title: '花4万两传旨犒赏当前军镇将士，提振军心+8',
                onClick: () => {
                  onIntent(
                    createPlayerIntent('EXECUTE_OPS', {
                      ops: [{ type: 'BOOST_GARRISON_MORALE', garrisonId: selected.id, bonus: 8 }],
                    }),
                    { sfx: 'drum', sealText: '犒赏三军' }
                  );
                },
              },
              h('span', { className: 'tm09-cmd-title' }, '🥁 犒赏三军'),
              h('span', { className: 'tm09-cmd-sub' }, '花4万两 · 军心+8')
            ),
            h(
              'button',
              {
                type: 'button',
                className: 'tm09-cmd-btn',
                disabled: busy || (mil.canalIntegrity || 0) >= 0.99,
                title: '发夫挑浚京杭漕运水道 (+12% 漕运完好率)',
                onClick: () => {
                  onIntent(
                    createPlayerIntent('EXECUTE_OPS', {
                      ops: [{ type: 'DREDGE_GRAND_CANAL' }],
                    }),
                    { sfx: 'scroll', sealText: '疏通漕运' }
                  );
                },
              },
              h('span', { className: 'tm09-cmd-title' }, '⚓ 疏通漕运'),
              h('span', { className: 'tm09-cmd-sub' }, '运河+12%')
            )
          )
        ),

        // Group 3 — 战和决断
        h(
          'div',
          { className: 'tm09-cmd-group g-war' },
          h('div', { className: 'tm09-cmd-group-label' }, '战和决断'),
          h(
            'div',
            { className: 'tm09-cmd-group-btns' },
            h(
              'button',
              {
                type: 'button',
                className: 'tm09-cmd-btn hero',
                disabled: busy || !canLaunchOffensive,
                title: offensiveDisabledReason,
                onClick: () => {
                  onIntent(
                    createPlayerIntent('LAUNCH_GARRISON_OFFENSIVE', { garrisonId: selected.id }),
                    { sfx: 'drum', sealText: '挥师进攻' }
                  );
                },
              },
              h('span', { className: 'tm09-cmd-title' }, '⚔ 挥师进攻'),
              h('span', { className: 'tm09-cmd-sub' }, `胜率 ${combatStats.winChance}% · 讨伐敌寇`)
            ),
            h(
              'button',
              {
                type: 'button',
                className: 'tm09-cmd-btn',
                disabled: busy,
                title: '遣使许开边关马市羁縻休兵半年',
                onClick: () => {
                  onIntent(
                    createPlayerIntent('EXECUTE_OPS', {
                      ops: [{ type: 'SIGN_FRONTIER_TRUCE' }],
                    }),
                    { sfx: 'bell', sealText: '遣使议和' }
                  );
                },
              },
              h('span', { className: 'tm09-cmd-title' }, '🕊 遣使议和'),
              h('span', { className: 'tm09-cmd-sub' }, '边市休兵半年')
            ),
            h(
              'button',
              {
                type: 'button',
                className: 'tm09-cmd-btn world' + (overseasDrawerOpen ? ' open' : ''),
                disabled: busy,
                title: '展开海外万国战局抽屉，遣舰探索、跨海出征或招抚册封',
                onClick: () => {
                  sound('scroll', props.playSfx);
                  setOverseasDrawerOpen(v => !v);
                },
              },
              h('span', { className: 'tm09-cmd-title' }, '⛵ 海外出征'),
              h('span', { className: 'tm09-cmd-sub' }, overseasDrawerOpen ? '收起万国抽屉' : `万国战局 (${overseasRegions.length}域)`)
            )
          )
        )
      )
    );
  }

  // =========================================================================
  // 10 大明实录·传世善本与泥金浑天仪轨
  // =========================================================================
  function VeritableRecordScreen(props) {
    const { data, busy, onIntent } = props;
    const entries = [...(data?.chronicleView?.entries || [])].reverse();
    const [rawPageIdx, setPageIdx] = React.useState(0);
    const safePageIdx = entries.length > 0 ? Math.min(Math.max(0, Number(rawPageIdx) || 0), entries.length - 1) : 0;
    const currentEntry = entries[safePageIdx] || null;

    const cal = data?.calendar || { dynastyName: '大明', eraName: '崇祯', eraYear: 1, month: 11 };
    const factions = data?.courtView?.factions || {};
    const groups = data?.strataView?.groups || {};
    const clout = data?.strataView?.clout || {};
    const psi = data?.strataView?.psiEstimate || { low: 45, high: 55 };
    const psiMid = Math.round(((psi.low ?? 50) + (psi.high ?? 50)) / 2);
    const moraleScore = Math.max(0, Math.min(100, 100 - psiMid));
    const mandateLabel = moraleScore >= 60 ? '海晏河清' : moraleScore >= 38 ? '阴阳微调' : '烽烟倾危';

    const bgUrl = assetUrl('bg_10_chronicle_desk.jpg', props.resolveAssetUrl);

    const qingliuPow = factions.qingliu?.power ?? 50;
    const eunuchPow = factions.eunuch?.power ?? 30;
    const milPow = factions.military_nobles?.power ?? 36;
    const kinPow = factions.consort_kin?.power ?? 28;
    const ringTilt = Math.max(-18, Math.min(18, (qingliuPow - eunuchPow) * 0.35));

    const rawProseText = currentEntry?.literaryProse
      ? currentEntry.literaryProse
      : currentEntry?.highlights?.length
        ? currentEntry.highlights.map(toChineseHighlight).join('；') + '。'
        : `${cal.eraName}${formatYearCn(cal.eraYear)}，上御奉天殿受朝贺，诏天下劝农桑、轻徭役、靖边疆，内阁拟旨，司礼批红。`;
    const proseText = CHRONICLE_V4_sanitizeProse(rawProseText);

    const rawHistorianText =
      currentEntry?.historianCommentary ||
      (moraleScore >= 55
        ? '夫国立制，以文御武，以礼维藩。今圣主日省起居，鉴天命仪轨以衡朝堂，四海犹可致治也。'
        : '然势久必变，党争隐伏，民力渐竭于赋役。非重开考成、轻徭赈恤，何以固社稷之本乎？');
    const historianText = CHRONICLE_V4_sanitizeProse(rawHistorianText);

    const vagrantsCount = groups.vagrant?.population ?? 0;
    const latestVerdict = data?.latestVerdict || data?.chronicleView?.latestVerdict || null;
    const [verdictHidden, setVerdictHidden] = React.useState(false);

    React.useEffect(() => {
      if (latestVerdict?.fullTitle) setVerdictHidden(false);
    }, [latestVerdict?.fullTitle, latestVerdict?.computedAtTurn]);

    return h(
      'section',
      { className: 'tm10-root tm-scene-stage', 'aria-label': `${cal.dynastyName}实录善本与天命仪轨` },
      h('style', null, PALACE_WAR_CSS),
      h('div', {
        className: 'tm-v4-bg-plate',
        style: bgUrl ? { backgroundImage: `url("${bgUrl}")` } : undefined,
      }),

      // Pinned Floating Top-Right Bar (史官拟谥 + 合卷回宫 ALWAYS 100% visible & unclipped!)
      h(
        'div',
        { className: 'tm10-top-actions' },
        h(
          'button',
          {
            type: 'button',
            className: 'tm10-verdict-btn',
            disabled: busy,
            title: '依在位实绩请国史馆拟定庙号、谥号与《史臣曰》先评',
            onClick: () => {
              setVerdictHidden(false);
              onIntent(createPlayerIntent('COMPILE_TEMPLE_VERDICT', {}), {
                sfx: 'seal',
                sealText: '史官拟谥',
              });
            },
          },
          '史官拟谥'
        ),
        h(
          'button',
          {
            type: 'button',
            className: 'tm10-close-book-btn',
            onClick: () => goBackMap(props),
          },
          '合卷回宫'
        )
      ),

      // Open Rare Ming Book Spread — Completely Unlined Warm Opaque Xuan-Paper Sheets
      h(
        'div',
        { className: 'tm10-book-spread' },
        // Left Page: Crisp Horizontal Unlined Classical Folio
        h(
          'div',
          { className: 'tm10-left-page' },
          h(
            'div',
            { className: 'tm10-vchronicle' },
            h(
              'div',
              { className: 'tm10-vhead-row' },
              h('div', { className: 'tm10-vsection-head' }, `本纪 · ${formatClassicalReignDate(currentEntry?.eraLabel, cal)}`),
              h('span', { className: 'tm10-monthly-chip' }, '一月一记 · 按月翻阅')
            ),
            h('p', { className: 'tm10-vprose' }, proseText),
            h(
              'div',
              { className: 'tm10-vhistorian' },
              h('span', { className: 'tm10-vhistorian-label' }, '【史臣曰】'),
              h('span', null, historianText)
            )
          ),
          h('div', { className: 'tm10-spine-title' }, `${cal.dynastyName}本纪`),
          h(
            'div',
            { className: 'tm10-collector-seals' },
            h('span', { className: 'tm10-mini-red-seal' }, '御书之宝'),
            h('span', { className: 'tm10-mini-red-seal' }, '史馆珍藏')
          ),
          h(
            'div',
            { className: 'tm10-folio-pager' },
            h(
              'button',
              {
                type: 'button',
                className: 'tm10-page-btn',
                disabled: entries.length <= 1 || safePageIdx >= entries.length - 1,
                onClick: () => {
                  sound('scroll', props.playSfx);
                  setPageIdx(Math.min(entries.length - 1, safePageIdx + 1));
                },
              },
              '‹ 前卷'
            ),
            h(
              'span',
              { style: { fontSize: '10.5px', color: '#4B3E2E' } },
              `${Math.min(entries.length || 1, safePageIdx + 1)}/${Math.max(1, entries.length)}`
            ),
            h(
              'button',
              {
                type: 'button',
                className: 'tm10-page-btn',
                disabled: entries.length <= 1 || safePageIdx <= 0,
                onClick: () => {
                  sound('scroll', props.playSfx);
                  setPageIdx(Math.max(0, safePageIdx - 1));
                },
              },
              '后卷 ›'
            )
          )
        ),

        // Right Page: Upper Gilt-Bronze Armillary Sphere + Lower Six-Strata Ink Mountains
        h(
          'div',
          { className: 'tm10-right-page' },
          latestVerdict && !verdictHidden
            ? h(
                'div',
                { className: 'tm10-verdict-slip', role: 'status' },
                h(
                  'div',
                  { className: 'tm10-verdict-head' },
                  h('span', null, `庙号定谥 · ${latestVerdict.fullTitle || latestVerdict.templeTitle || ''}`),
                  h(
                    'button',
                    {
                      type: 'button',
                      className: 'tm10-page-btn',
                      onClick: () => setVerdictHidden(true),
                    },
                    '收'
                  )
                ),
                Array.isArray(latestVerdict.meritTags) && latestVerdict.meritTags.length > 0
                  ? h(
                      'div',
                      { className: 'tm10-verdict-tags' },
                      latestVerdict.meritTags.slice(0, 5).map((tag, idx) =>
                        h('span', { key: idx, className: 'tm10-verdict-tag' }, tag)
                      )
                    )
                  : null,
                latestVerdict.historianVerdict
                  ? h('div', { className: 'tm10-verdict-note' }, latestVerdict.historianVerdict)
                  : null
              )
            : null,
          // Upper Half: 天命仪轨 · 朝堂四维制衡 (Gilt-Bronze Armillary Sphere SVG)
          h(
            'div',
            { className: 'tm10-right-half' },
            h('div', { className: 'tm10-diagram-title' }, '天命仪轨 · 朝堂四维制衡'),
            h(
              'svg',
              {
                viewBox: '0 0 260 176',
                style: {
                  width: '100%',
                  height: '86%',
                  display: 'block',
                  fontFamily: 'var(--tm-ui-font, "Microsoft YaHei UI", "Noto Sans SC", "PingFang SC", sans-serif)',
                },
                role: 'img',
                'aria-label': '天命仪轨泥金浑天仪',
              },
              // Outer Graduated Horizon Ring (sized neatly so all 4 cardinal labels breathe inside page margins)
              h('circle', { cx: 130, cy: 88, r: 58, fill: 'rgba(210, 186, 134, 0.14)', stroke: '#6E5629', strokeWidth: 2 }),
              h('circle', { cx: 130, cy: 88, r: 52, fill: 'none', stroke: '#9E7B3B', strokeWidth: 1.2, strokeDasharray: '2.5 3.5' }),
              // Tilted Ecliptic & Equatorial Gilt-Bronze Rings
              h(
                'g',
                { transform: `rotate(${ringTilt} 130 88)` },
                h('ellipse', { cx: 130, cy: 88, rx: 50, ry: 19, fill: 'none', stroke: '#8E6A2A', strokeWidth: 2.1 }),
                h('ellipse', { cx: 130, cy: 88, rx: 21, ry: 50, fill: 'none', stroke: '#B8954F', strokeWidth: 1.9 }),
                h('ellipse', { cx: 130, cy: 88, rx: 40, ry: 40, fill: 'none', stroke: '#6F5528', strokeWidth: 1.3 }),
                h('line', { x1: 80, y1: 88, x2: 180, y2: 88, stroke: 'rgba(110, 86, 41, 0.55)', strokeWidth: 1 }),
                h('line', { x1: 130, y1: 38, x2: 130, y2: 138, stroke: 'rgba(110, 86, 41, 0.55)', strokeWidth: 1 })
              ),
              // Central Mandate Core
              h('circle', {
                cx: 130,
                cy: 88,
                r: 25,
                fill: 'rgba(244, 235, 215, 0.96)',
                stroke: moraleScore < 38 ? '#9E221B' : '#9E7B3B',
                strokeWidth: 2,
              }),
              h(
                'text',
                { x: 130, y: 84, textAnchor: 'middle', fill: moraleScore < 38 ? '#9E221B' : '#261C12', fontSize: '11', fontWeight: '700' },
                mandateLabel
              ),
              h(
                'text',
                { x: 130, y: 100, textAnchor: 'middle', fill: '#4E3E2B', fontSize: '10', fontWeight: '600' },
                `民心 ${moraleScore}`
              ),
              // 4 Cardinal Court Faction Readouts tucked comfortably inward from spine & outer border
              h('text', { x: 38, y: 38, textAnchor: 'middle', fill: '#241C14', fontSize: '11.5', fontWeight: '700' }, '内阁清流'),
              h('text', { x: 38, y: 54, textAnchor: 'middle', fill: '#6D542A', fontSize: '11', fontWeight: '700' }, String(qingliuPow)),
              h('text', { x: 222, y: 38, textAnchor: 'middle', fill: '#241C14', fontSize: '11.5', fontWeight: '700' }, '司礼内廷'),
              h('text', { x: 222, y: 54, textAnchor: 'middle', fill: '#6D542A', fontSize: '11', fontWeight: '700' }, String(eunuchPow)),
              h('text', { x: 38, y: 132, textAnchor: 'middle', fill: '#241C14', fontSize: '11.5', fontWeight: '700' }, '边镇勋贵'),
              h('text', { x: 38, y: 148, textAnchor: 'middle', fill: '#6D542A', fontSize: '11', fontWeight: '700' }, String(milPow)),
              h('text', { x: 222, y: 132, textAnchor: 'middle', fill: '#241C14', fontSize: '11.5', fontWeight: '700' }, '外戚宗室'),
              h('text', { x: 222, y: 148, textAnchor: 'middle', fill: '#6D542A', fontSize: '11', fontWeight: '700' }, String(kinPow))
            )
          ),

          // Lower Half: 天下六民 · 山河势 (Single-row flex header preventing any button/title overlap!)
          h(
            'div',
            { className: 'tm10-right-half', style: { paddingTop: '4px' } },
            h(
              'div',
              { className: 'tm10-lower-head' },
              h('div', { className: 'tm10-diagram-title', style: { textAlign: 'left' } }, '天下六民 · 山河势'),
              h(
                'button',
                {
                  type: 'button',
                  className: 'tm10-resettle-seal',
                  disabled: busy || vagrantsCount <= 50,
                  title: '开仓散粮招抚四境流民编户归农',
                  onClick: () => {
                    onIntent(createPlayerIntent('EXECUTE_OPS', { ops: [{ type: 'RESETTLE_VAGRANTS' }] }), {
                      sfx: 'seal',
                      sealText: '招抚流民',
                    });
                  },
                },
                '开仓招抚流民'
              )
            ),
            h(
              'svg',
              {
                viewBox: '0 0 260 128',
                style: {
                  width: '100%',
                  height: '84%',
                  display: 'block',
                  fontFamily: 'var(--tm-ui-font, "Microsoft YaHei UI", "Noto Sans SC", "PingFang SC", sans-serif)',
                },
                role: 'img',
                'aria-label': '天下六民水墨山峦周期势',
              },
              h(
                'defs',
                null,
                h(
                  'linearGradient',
                  { id: 'tm10-mtn-ink', x1: '0', y1: '0', x2: '0', y2: '1' },
                  h('stop', { offset: '0%', stopColor: '#1E2A2B', stopOpacity: '0.92' }),
                  h('stop', { offset: '70%', stopColor: '#4B5E5B', stopOpacity: '0.68' }),
                  h('stop', { offset: '100%', stopColor: '#D9C9AE', stopOpacity: '0.15' })
                ),
                h(
                  'linearGradient',
                  { id: 'tm10-mtn-cinnabar', x1: '0', y1: '0', x2: '0', y2: '1' },
                  h('stop', { offset: '0%', stopColor: '#9E291F', stopOpacity: '0.88' }),
                  h('stop', { offset: '65%', stopColor: '#C4684B', stopOpacity: '0.52' }),
                  h('stop', { offset: '100%', stopColor: '#E5D6BA', stopOpacity: '0.12' })
                )
              ),
              // Subtle ink mist horizon line
              h('line', { x1: 6, y1: 102, x2: 254, y2: 102, stroke: 'rgba(60, 48, 36, 0.45)', strokeWidth: 1 }),
              // 6 Dynamic Ink-Wash Peaks scaled by stratum clout & satisfaction
              CHRONICLE_V4_STRATA_PEAKS.map(pk => {
                const g = groups[pk.id] || { population: 200, satisfaction: 50 };
                const share = clout[pk.id] ?? 0.16;
                const heightPx = Math.max(24, Math.min(82, Math.round(28 + share * 95 + (pk.id === 'vagrant' ? Math.min(40, g.population / 35) : (g.satisfaction || 50) * 0.28))));
                const tipY = 102 - heightPx;
                const stressed = (g.satisfaction ?? 50) < 38 || (pk.id === 'vagrant' && g.population > 800);
                const d = `M ${pk.baseX - 30} 102 Q ${pk.baseX - 14} ${tipY + 14} ${pk.baseX} ${tipY} Q ${pk.baseX + 14} ${tipY + 14} ${pk.baseX + 30} 102 Z`;
                return h(
                  'g',
                  { key: pk.id },
                  h('path', {
                    d,
                    fill: stressed ? 'url(#tm10-mtn-cinnabar)' : 'url(#tm10-mtn-ink)',
                    stroke: stressed ? '#7C1A13' : '#26302E',
                    strokeWidth: 1,
                  }),
                  h(
                    'text',
                    {
                      x: pk.baseX,
                      y: 118,
                      textAnchor: 'middle',
                      fill: stressed ? '#8E1D15' : '#221A12',
                      fontSize: '11',
                      fontWeight: '700',
                    },
                    pk.label
                  ),
                  h(
                    'text',
                    {
                      x: pk.baseX,
                      y: Math.max(12, tipY - 4),
                      textAnchor: 'middle',
                      fill: stressed ? '#9E221B' : '#3E362C',
                      fontSize: '10',
                      fontWeight: '700',
                    },
                    `${g.satisfaction ?? 50}`
                  )
                );
              })
            )
          )
        )
      )
    );
  }

  return Object.freeze({
    [V4_SCREENS.STAGE_AUDIENCE]: StageAudienceScreen,
    [V4_SCREENS.HAREM_JADE]: HaremJadeScreen,
    [V4_SCREENS.FRONTIER_WAR]: FrontierWarScreen,
    [V4_SCREENS.VERITABLE_RECORD]: VeritableRecordScreen,
  });
}
