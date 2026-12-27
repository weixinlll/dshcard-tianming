export const HAREM_V4_RANK_TABS = Object.freeze([
  { rankId: 'empress', label: '皇后' },
  { rankId: 'imperial_noble_consort', label: '皇贵妃' },
  { rankId: 'consort', label: '四妃' },
  { rankId: 'concubine', label: '九嫔' },
]);

// The military board uses the same coordinates for a post, its route and its camera target.
const REIGN_POSTS = {
  frontier: {
    甘肃: [33, 30], 宁夏: [42, 41], 固原: [39, 69], 延绥: [51, 58],
    大同: [56, 29], 宣府: [66, 35], 山西: [62, 62],
    山海关: [75, 62], 宁远: [80, 39], 锦州: [89, 24],
  },
  song_1140: {
    郾城: [40, 37], 颍昌: [48, 22], 襄阳: [35, 65],
    楚州: [81, 28], 扬州: [86, 52], 镇江: [79, 70],
    顺昌: [55, 48], 庐州: [61, 70], 濠州: [68, 36],
  },
  ming_1582: {
    蓟州: [57, 65], 山海关: [69, 62], 喜峰口: [61, 32],
    宣府: [48, 27], 大同: [36, 39], 山西: [42, 65],
    辽阳: [84, 51], 广宁: [73, 29], 开原: [86, 23],
  },
  ming_1542_jiajing: {
    台州: [70, 55], 宁波: [77, 42], 舟山: [88, 39],
    福州: [60, 59], 泉州: [52, 66], 漳州: [43, 70],
    蓟州: [55, 24], 山海关: [68, 19], 宣府: [43, 20],
  },
};

// The parchment is only the paper. These restrained ink layers give each theatre
// a readable geography without turning the war board into a decorative wallpaper.
const WAR_TERRAIN = Object.freeze({
  frontier: {
    water: [
      { d: 'M 0 77 C 15 72 24 74 35 70 S 58 67 72 69 S 90 65 100 60', label: '黄河套水' },
      { d: 'M 8 96 C 20 88 25 80 39 73', label: '渭水' },
    ],
    ranges: [
      { d: 'M 4 12 L 12 7 L 19 14 L 27 5 L 34 13 L 44 7 L 52 15', label: '阴山' },
      { d: 'M 12 49 L 20 42 L 27 48 L 35 39 L 43 47 L 51 40', label: '陇山' },
    ],
    walls: ['M 4 25 L 22 21 L 39 24 L 57 18 L 75 20 L 96 14'],
    labels: [['河套', 14, 66], ['关中', 25, 86], ['蓟辽边墙', 69, 11]],
  },
  ming_1582: {
    water: [
      { d: 'M 78 0 C 76 16 79 29 73 42 S 76 65 68 100', label: '辽河' },
      { d: 'M 15 78 C 28 70 36 75 47 68 S 60 65 70 61', label: '汾水' },
    ],
    ranges: [
      { d: 'M 5 19 L 15 9 L 24 18 L 34 7 L 44 17 L 54 9 L 66 19', label: '燕山' },
      { d: 'M 16 48 L 24 40 L 31 47 L 39 37 L 48 45 L 57 38', label: '太行山' },
    ],
    walls: ['M 7 26 L 22 21 L 38 24 L 54 18 L 72 20 L 96 13'],
    labels: [['辽河', 82, 47], ['太行山', 25, 55], ['山海关外', 82, 14]],
  },
  song_1140: {
    water: [
      { d: 'M 4 29 C 20 25 29 31 42 27 S 65 27 97 34', label: '淮河' },
      { d: 'M 4 70 C 19 62 30 68 43 63 S 67 65 96 73', label: '长江' },
      { d: 'M 25 28 C 31 40 29 53 35 67', label: '运河' },
      { d: 'M 59 25 C 52 39 57 55 62 70', label: '运河东线' },
    ],
    ranges: [
      { d: 'M 5 9 L 15 4 L 24 11 L 34 5 L 44 12', label: '淮北丘陵' },
    ],
    walls: [],
    labels: [['两淮水网', 45, 46], ['江北渡口', 13, 84], ['临安粮道', 78, 86]],
  },
  ming_1542_jiajing: {
    water: [
      { d: 'M 52 0 C 47 16 53 25 48 37 S 53 54 43 72 S 30 91 18 100', label: '东海潮线' },
      { d: 'M 59 59 C 70 54 78 57 90 51 S 98 45 100 42', label: '闽浙外洋' },
      { d: 'M 39 74 C 48 68 57 70 66 65', label: '闽江航道' },
    ],
    ranges: [
      { d: 'M 5 12 L 13 5 L 20 13 L 28 7 L 36 16 L 44 10', label: '蓟镇燕山' },
      { d: 'M 8 46 L 17 38 L 25 47 L 33 41 L 42 50', label: '武夷山' },
    ],
    walls: ['M 5 24 L 20 20 L 36 23 L 50 17'],
    islands: ['M 82 30 C 84 27 88 28 89 31 C 87 34 83 34 82 30 Z', 'M 76 40 C 78 37 82 38 83 41 C 81 44 77 44 76 40 Z'],
    labels: [['东海潮线', 66, 78], ['舟山群岛', 78, 27], ['闽浙水寨', 28, 81], ['蓟镇边墙', 25, 12]],
  },
});

export function warTerrain(mode) {
  return WAR_TERRAIN[mode] || WAR_TERRAIN.frontier;
}

export function warLayout(scenario, garrisons) {
  const mode = REIGN_POSTS[scenario] ? scenario : 'frontier';
  const pins = {};
  const towns = garrisons.flatMap(g => {
    const posts = g.front.posts.map(post => {
      const [left, top] = REIGN_POSTS[mode][post];
      return { id: g.id, post, left, top };
    });
    const anchor = posts.find(t => t.post === g.orders?.post) || posts[0];
    pins[g.id] = { x: anchor.left, y: anchor.top, short: g.name, commanderTitle: g.front.title };
    return posts;
  });
  return { towns, pins, mode };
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
