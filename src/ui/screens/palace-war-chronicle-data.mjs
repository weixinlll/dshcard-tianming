import { WMP_createProjection, WMP_projectNode } from '../map-engine/parchment-renderer.mjs';

export const HAREM_V4_RANK_TABS = Object.freeze([
  { rankId: 'empress', label: '皇后' },
  { rankId: 'imperial_noble_consort', label: '皇贵妃' },
  { rankId: 'consort', label: '四妃' },
  { rankId: 'concubine', label: '九嫔' },
]);

export const WAR_V4_FRONTIER_PROJ = WMP_createProjection('frontier', 100, 100);

// Historical towns and their command posts. Label offsets keep nearby northern forts legible.
export const WAR_TOWNS = [
  ['甘肃', 'shaanxi_three_borders', '甘肃', 100.45, 38.93, 36, 29],
  ['宁夏', 'shaanxi_three_borders', '宁夏', 106.28, 38.47, 46, 38],
  ['固原', 'shaanxi_three_borders', '固原', 106.29, 36.01, 48, 75],
  ['延绥', 'shaanxi_three_borders', '延绥', 109.74, 38.29, 56, 63],
  ['山西', 'xuanda', '山西', 112.73, 39.07, 64, 57],
  ['大同', 'xuanda', '大同', 113.3, 40.08, 61, 25],
  ['宣府', 'xuanda', '宣府', 115.04, 40.61, 70, 31],
  ['蓟州', 'liaodong', '山海关', 117.4, 40.05, 76, 57],
  ['辽东', 'liaodong', '宁远', 120.72, 40.62, 81, 26],
].map(([name, id, post, lon, lat, left, top]) => {
  const [x, y] = WAR_V4_FRONTIER_PROJ.project(lon, lat);
  return { name, id, post, x, y, left, top };
});

export const WAR_V4_GARRISON_PINS = Object.freeze({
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

const REIGN_POSTS = {
  song_1140: {
    郾城: [113.99, 33.59, 43, 32], 颍昌: [113.85, 34.03, 53, 22], 襄阳: [112.14, 32.04, 39, 68],
    楚州: [119.14, 33.5, 79, 30], 扬州: [119.42, 32.39, 83, 55], 镇江: [119.45, 32.2, 76, 72],
    顺昌: [115.82, 32.9, 54, 52], 庐州: [117.28, 31.86, 60, 73], 濠州: [117.55, 32.88, 68, 41],
  },
  ming_1582: {
    蓟州: [117.4, 40.05, 57, 68], 山海关: [119.75, 40, 68, 67], 喜峰口: [118.3, 40.4, 60, 35],
    宣府: [115.04, 40.61, 50, 29], 大同: [113.3, 40.08, 40, 40], 山西: [112.73, 39.07, 42, 67],
    辽阳: [123.17, 41.27, 83, 51], 广宁: [121.8, 41.6, 71, 29], 开原: [124, 42.55, 83, 22],
  },
};

export function warLayout(scenario, garrisons) {
  const coordinates = REIGN_POSTS[scenario];
  if (!coordinates) return { towns: WAR_TOWNS, pins: WAR_V4_GARRISON_PINS, mode: 'frontier', projection: WAR_V4_FRONTIER_PROJ };
  const projection = WMP_createProjection(scenario, 100, 100);
  const pins = {};
  const towns = garrisons.flatMap(g => g.front.posts.map((post, index) => {
    const [, , left, top] = coordinates[post] || [0, 0, 50, 50];
    // The military board is a free command diagram. Screen coordinates are the source of truth.
    const x = left;
    const y = top;
    if (index === 0) pins[g.id] = { x, y, short: g.name, commanderTitle: g.front.title };
    return { name: post, id: g.id, post, x, y, left, top };
  }));
  return { towns, pins, mode: scenario, projection };
}

export const CHRONICLE_V4_STRATA_PEAKS = Object.freeze([
  { id: 'gentry', label: '士绅', baseX: 26 },
  { id: 'yeoman', label: '自耕农', baseX: 66 },
  { id: 'merchant', label: '盐海商', baseX: 108 },
  { id: 'military_household', label: '军户', baseX: 152 },
  { id: 'vagrant', label: '流民', baseX: 194 },
  { id: 'royal_clan', label: '宗室', baseX: 234 },
]);

export const WAR_V4_EQUIPMENT_TIERS = Object.freeze({
  1: '冷兵常规营',
  2: '鸟铳神机营',
  3: '红夷火炮营',
  4: '天威精锐营',
});

export function WAR_V4_computeGarrisonCombat(g) {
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
  const equipName = g.front?.equipment?.[equipLvl] || WAR_V4_EQUIPMENT_TIERS[equipLvl] || '冷兵常规营';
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
      loyalty * 0.15 + (g.scoutBonus || 0)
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

export function WAR_V4_extractOverseasRegions(dip) {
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

export function CHRONICLE_V4_sanitizeProse(text) {
  return String(text || '')
    .replace(/。{2,}/g, '。')
    .replace(/；。/g, '。')
    .replace(/，。/g, '。')
    .trim();
}

export const CHRONICLE_V4_EVENT_LABELS = Object.freeze({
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
