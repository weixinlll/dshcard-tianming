import { WMP_createProjection } from '../map-engine/parchment-renderer.mjs';

export const HAREM_V4_RANK_TABS = Object.freeze([
  { rankId: 'empress', label: '皇后' },
  { rankId: 'imperial_noble_consort', label: '皇贵妃' },
  { rankId: 'consort', label: '四妃' },
  { rankId: 'concubine', label: '九嫔' },
]);

// Place names are succession-safe keys. The anchor is the historical seat (longitude, latitude).
// Nearby seats get separate labels, with a leader line to the actual point on the map.
const WAR_POSTS = {
  甘肃: [100.45, 38.93], 宁夏: [106.23, 38.49], 固原: [106.28, 36.01], 延绥: [109.74, 38.28],
  大同: [113.30, 40.08], 宣府: [115.06, 40.61], 山西: [112.57, 37.87],
  山海关: [119.75, 40], 宁远: [120.72, 40.62], 锦州: [121.13, 41.1],
  郾城: [114, 33.59], 颍昌: [113.85, 34.04], 襄阳: [112.14, 32.04],
  楚州: [119.14, 33.51], 扬州: [119.42, 32.39], 镇江: [119.45, 32.2],
  顺昌: [115.82, 32.90], 庐州: [117.28, 31.86], 濠州: [117.56, 32.88],
  蓟州: [117.41, 40.05], 喜峰口: [118.3, 40.4],
  辽阳: [123.17, 41.27], 广宁: [121.8, 41.6], 开原: [124.04, 42.54],
  台州: [121.12, 28.85], 宁波: [121.55, 29.87], 舟山: [122.11, 30.02],
  福州: [119.30, 26.08], 泉州: [118.59, 24.91], 漳州: [117.65, 24.51],
};

const WAR_LABEL_OFFSETS = {
  frontier: { 大同: [-1.4, -2], 宣府: [0, -5], 山海关: [-3, 6], 宁远: [3.6, 1], 锦州: [0, -7], 固原: [0, -3] },
  song_1140: { 郾城: [-2, 4], 颍昌: [1, -4], 扬州: [-3.7, -1], 镇江: [3.5, 5], 庐州: [0, 3] },
  ming_1582: { 山西: [4, -5], 蓟州: [-2.2, 4.5], 喜峰口: [0, -5], 山海关: [1, 4], 开原: [0, 3] },
  ming_1542_jiajing: {
    台州: [4, 4], 宁波: [-4, 0], 舟山: [5, -4], 福州: [5, 1], 泉州: [1.5, 5], 漳州: [-4, 0],
  },
};

export function warLayout(scenario, garrisons) {
  const mode = Object.hasOwn(WAR_LABEL_OFFSETS, scenario) ? scenario : 'frontier';
  const projection = WMP_createProjection(mode, 100, 100);
  const pins = {};
  const towns = garrisons.flatMap(g => {
    const posts = g.front.posts.map(post => {
      const [x, y] = projection.project(...WAR_POSTS[post]);
      const [dx, dy] = WAR_LABEL_OFFSETS[mode][post] || [0, 0];
      return { id: g.id, post, x, y, left: x + dx, top: y + dy };
    });
    const anchor = posts.find(t => t.post === g.orders?.post) || posts[0];
    pins[g.id] = { x: anchor.left, y: anchor.top, short: g.name, commanderTitle: g.front.title };
    return posts;
  });
  return { towns, pins, mode };
}

// Use the projected monthly outcomes for both the summary and the actual order.
export function warBrief(town, turn) {
  const { front, orders, lastBattle } = town;
  if (front.disposition) {
    const order = front.plans.find(plan => plan.post === orders.post && plan.kind === orders.kind);
    return { status: '已下令', title: orders.post + ' · 已令' + orders.label, detail: order?.cost + '。下月可改令。', done: true };
  }
  if (lastBattle?.turn === turn) {
    return { status: '已出击', title: '本月已出击 · ' + lastBattle.tier, detail: '折兵 ' + lastBattle.casualties + ' 人。可补给、练兵，下月再调兵。', done: true };
  }
  const danger = !front.truce && town.enemyPressure >= 75;
  const scarce = town.supplyDays < 20;
  const kind = front.suggestedOrder;
  const plan = front.plans.find(item => item.preferred && item.kind === kind);
  let detail;
  if (kind === 'guard') {
    const loss = front.plans.find(item => item.kind === 'farm').loss;
    detail = '敌压 ' + town.enemyPressure + '，已达来袭门槛 75。' + (loss ? '若按兵不动，预计折兵 ' + loss + ' 人。' : '') + '守城可免袭。';
  } else if (kind === 'farm') detail = town.supplyDays < 8 ? '军粮不足八日，守城与探哨受限。屯田能补粮，但会提高敌压。' :
    front.truce ? '休兵还余 ' + front.truce + ' 个月。趁此屯粮，备战时多一份余地。' : '存粮不足二十日。屯田能补粮，但会提高敌压。';
  else if (front.scoutWindow) detail = '胜率 ' + front.combat.winChance + '%，耗粮十日。' +
    (front.combat.winChance < 50 ? '可先在「整军备战」练兵，再看胜算。' : '本月出击可用上哨报。也能召将改选驻防。');
  else detail = '本月敌压低于 75，可先探清敌情。下月出击时战力提高，过期失效。';
  return {
    status: danger ? '告急' : front.truce ? '休兵' : scarce ? '缺粮' : '待令',
    title: front.scoutWindow ? '哨报已到 · 本月有效' : '可先' + plan.label + ' · ' + plan.post, detail, plan, danger,
  };
}

export function warPriority(garrisons, turn) {
  return garrisons.find(g => !g.front.disposition && g.lastBattle?.turn !== turn &&
    !g.front.truce && g.enemyPressure >= 75) || garrisons.find(g => !g.front.disposition &&
      g.lastBattle?.turn !== turn && g.supplyDays < 20) || garrisons[0];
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
  const { equipLvl, training, enemyPressure, ourPower, enemyPower, winChance } = g.front.combat;
  const { troops, morale } = g;
  const equipName = g.front.equipment?.[equipLvl] || WAR_V4_EQUIPMENT_TIERS[equipLvl];
  const winTone = winChance >= 65 ? 'emerald' : winChance >= 45 ? 'amber' : 'crimson';
  let advice = '敌势尚强，建议先招兵/练兵换装再战';
  if ((Number(g.supplyDays) || 0) < 10) {
    advice = '存粮不足10日，请先【紧急运粮】再议出兵';
  } else if (troops < 15000) {
    advice = '兵力不足1.5万，请先【招兵扩军】补充战力';
  } else if (morale < 20) {
    advice = '三军士气低迷，请先【犒赏本镇】或【练兵列装】';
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
