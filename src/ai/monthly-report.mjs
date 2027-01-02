import { eraTemplate } from '../data/scenarios/reign-language.mjs';
import { collectShare } from '../kernel/reign-finance.mjs';
import { getReformStatus, normalizeCanonicalId, resolveReformNode } from '../kernel/reform-catalog.mjs';
import { SeededRng } from '../kernel/rng.mjs';

/**
 * Deterministic Monthly Macro Realm Pulse Simulation (`simulateMonthlyRealmPulse`)
 * Runs on every `END_MONTH` so each passing month genuinely simulates agricultural, commercial,
 * frontier, scholarly, diplomatic, and court developments across the empire.
 */
export function simulateMonthlyRealmPulse(beforePerceivedView, settledPerceivedView, turnEvents = []) {
  const cal = beforePerceivedView?.calendar || settledPerceivedView?.calendar || {};
  const month = Number(cal.month || 1);
  const season = String(cal.season || '春');
  const seed = settledPerceivedView?.meta?.seed ?? 20261225;
  const turn = settledPerceivedView?.meta?.turn ?? 1;
  const rng = new SeededRng(seed).fork(`monthly-pulse:t${turn}:m${month}`);
  const dynasty = cal.dynastyName || '大明';
  const seaOpen = settledPerceivedView?.diplomacyView?.seaBanPolicy === 'licensed_trade';
  const garrisons = Object.values(settledPerceivedView?.militaryView?.garrisons || {});
  const worstG = garrisons.sort((a, b) => (a.morale ?? 50) - (b.morale ?? 50))[0] || null;

  const scenario = settledPerceivedView.meta?.scenarioId;
  const lateMing = scenario === 'ming_1627_chongzhen';
  const song = scenario === 'song_1140';
  const coastal = scenario === 'ming_1542_jiajing';
  const finance = beforePerceivedView?.fiscalView?.budgetInputs?.collection;
  const silk = collectShare(55000, finance?.silkPercent);
  const market = collectShare(35000, finance?.silkPercent);
  const port = collectShare(seaOpen ? 75000 : 50000, finance?.seaPercent);
  const academyDispute = lateMing && (settledPerceivedView.fiscalView.arrearsReported > 0 ||
    settledPerceivedView.fiscalView.levers.landTaxRate > finance?.landLimit);
  const silkTitle = {
    song_1140: '临安丝行出货，转运司核收住税',
    ming_1542_jiajing: '织造局先抵旧契，再解丝课',
    ming_1582: '苏松丝行交货，户部核对商税底册',
    ming_1627_chongzhen: silk ? '江南丝价看涨，查册追回少量漏税' : '苏杭丝市兴旺，钞关仍按旧额解银',
  }[scenario] || '苏杭机户交丝，商船陆续过关';
  const pool = [
    {
      id: 'pulse_jiangnan_silk',
      category: '江南商贸',
      seasons: ['春', '夏', '秋', '冬'],
      title: silkTitle,
      summary: (finance?.problem || '苏杭商船北上，关吏照册抽分。') +
        (silk ? '本次另解库银' + silk + '两。' : '这回多卖的丝，赚头留在商人手里，户部没有增收。'),
      effectText: (silk ? '库银 +' + silk + ' 两' : '库银无增收') + ' · 商户满意 +4',
      ops: [
        ...(silk ? [{ type: 'APPLY_FISCAL_OUTCOME', treasuryDelta: silk, reason: '丝行商税实解' }] : []),
        { type: 'APPLY_STRATA_SHOCK', groupId: 'merchant', satisfactionDelta: 4 },
      ],
    },
    {
      id: 'pulse_huguang_harvest',
      category: '农桑丰稔',
      seasons: ['夏', '秋'],
      title: '湖广早稻丰收，漕运粮船连樯北抵',
      summary: `「湖广熟，天下足。」本月两湖风调雨顺、早稻归仓，京师与运河沿线米价小幅回落，自耕农与流民稍得喘息。`,
      effectText: '粮仓存粮 +18万石 · 自耕农 +4 · 流民 +3',
      ops: [
        { type: 'APPLY_FISCAL_OUTCOME', granaryDelta: 180000, reason: '湖广丰收增调漕粮入仓' },
        { type: 'APPLY_STRATA_SHOCK', groupId: 'yeoman', satisfactionDelta: 4 },
        { type: 'APPLY_STRATA_SHOCK', groupId: 'vagrant', satisfactionDelta: 3 },
      ],
    },
    {
      id: 'pulse_shaanxi_drought',
      category: '地方灾祥',
      seasons: ['春', '夏', '冬'],
      title: '关中陕北旱寒交加，州县急请平粜赈粮',
      summary: `本月延安、凤翔一带雨雪稀少，冬麦返青艰难，乡间粮价暗涨，地方府县紧急开仓平粜以防饥民南流。`,
      effectText: '粮仓存粮 -10万石 · 流民民意 -4 · 圣望 +1',
      ops: [
        { type: 'APPLY_FISCAL_OUTCOME', granaryDelta: -100000, reason: '陕北关中开仓平粜赈荒' },
        { type: 'APPLY_STRATA_SHOCK', groupId: 'vagrant', satisfactionDelta: -4 },
        { type: 'APPLY_EMPEROR_DELTA', prestigeDelta: 1, reason: '州县及时平粜安民' },
      ],
    },
    {
      id: 'pulse_frontier_horse_market',
      category: '边关互市',
      seasons: ['春', '秋', '冬'],
      title: song ? '沿淮集市复开，军户领到冬衣' : '边地粮行运货，军屯领到衣料',
      summary: market ? '商人把衣料送到军屯，扣除运费后，关吏将余银解入官库。'
        : '军屯收到了衣料。粮行拿着运单来抵税，这趟买卖没有余银解京。',
      effectText: (market ? '库银 +' + market + ' 两' : '运费抵尽，库银无增收') + ' · 军心 +4 · 军户 +3',
      ops: [
        ...(market ? [{ type: 'APPLY_FISCAL_OUTCOME', treasuryDelta: market, reason: '边地商税实解' }] : []),
        { type: 'BOOST_GARRISON_MORALE', scope: 'all', bonus: 4 },
        { type: 'APPLY_STRATA_SHOCK', groupId: 'military_household', satisfactionDelta: 3 },
      ],
    },
    {
      id: 'pulse_yellow_river_dike',
      category: '河工水利',
      seasons: ['夏', '秋'],
      title: '黄河徐淮段汛涨渗水，工部连夜抢筑埽坝',
      summary: `本月伏秋大汛将至，总河衙门急调银料抢筑徐淮堤防，虽耗去一笔河工款项，却保住了运河漕道免遭决口之患。`,
      effectText: '太仓库银 -4.5万两 · 自耕农 +3 · 帝王圣望 +2',
      ops: [
        { type: 'APPLY_FISCAL_OUTCOME', treasuryDelta: -45000, reason: '工部拨银抢修徐淮黄河堤防' },
        { type: 'APPLY_STRATA_SHOCK', groupId: 'yeoman', satisfactionDelta: 3 },
        { type: 'APPLY_EMPEROR_DELTA', prestigeDelta: 2, reason: '河防稳固漕道无虞' },
      ],
    },
    {
      id: 'pulse_maritime_silver',
      category: seaOpen ? '海外商舶' : '海禁缉私',
      seasons: ['春', '夏', '秋', '冬'],
      title: seaOpen ? '商舶抵港，市舶司按册抽分' : '海防查获私货，扣除缉私用度',
      summary: seaOpen
        ? '商船载丝瓷出港，返航报货。市舶司验过引票，按本地征解成数另收商税。'
        : '水寨截获私船，货物变价后先付巡船工食，余款解送内廷。',
      effectText: seaOpen ? '库银 +' + port + ' 两 · 商户 +4' : '内帑 +' + port + ' 两 · 贪腐 −1',
      ops: seaOpen
        ? [
            { type: 'APPLY_FISCAL_OUTCOME', treasuryDelta: port, reason: '市舶司抽分实解' },
            { type: 'APPLY_STRATA_SHOCK', groupId: 'merchant', satisfactionDelta: 4 },
          ]
        : [{ type: 'APPLY_FISCAL_OUTCOME', innerTreasuryDelta: port, corruptionDelta: -1, reason: '缉私余银入内帑' }],
    },
    academyDispute ? {
      id: 'pulse_academy_remonstrance', category: '士林清议', seasons: ['春', '秋', '冬'],
      title: '书院联名问辽饷，灾户何以再加派',
      summary: '江南生员将各县完粮串票抄在一处，追问既收过税，边兵为何还在等饷。东林言官请核各省解册。',
      effectText: '东林权势 +3 · 士绅满意 −3',
      ops: [
        { type: 'SHIFT_COURT_FACTION', factionId: 'qingliu', powerDelta: 3 },
        { type: 'APPLY_STRATA_SHOCK', groupId: 'gentry', satisfactionDelta: -3 },
      ],
    } :
    {
      id: 'pulse_academy_shuyuan',
      category: '文教士林',
      seasons: ['春', '秋', '冬'],
      title: '各地书院传颂新朝政声，士林清议渐趋平和',
      summary: `本月南北两直隶与江南书院士子聚议时政，刊刻经世实学文集，朝野对${dynasty}中兴气象多有赞许。`,
      effectText: '士绅民意 +4 · 帝王圣望 +2 · 圣学文采 +1',
      ops: [
        { type: 'APPLY_STRATA_SHOCK', groupId: 'gentry', satisfactionDelta: 4 },
        { type: 'APPLY_EMPEROR_DELTA', prestigeDelta: 2, talentKey: 'learning', talentDelta: 1, reason: '书院清议赞颂新政气象' },
      ],
    },
    {
      id: 'pulse_winter_snow_relief',
      category: '京畿民生',
      seasons: ['冬', '春'],
      title: '京师设粥厂济寒，顺天府市井安靖',
      summary: `本月京畿寒气逼人，五城兵马司依例增设暖棚粥厂，耗用官仓米粮却稳住了京城民心，街头盗警大减。`,
      effectText: '粮仓存粮 -6万石 · 流民 +5 · 圣望 +2',
      ops: [
        { type: 'APPLY_FISCAL_OUTCOME', granaryDelta: -60000, reason: '京师五城设粥厂赈济寒民' },
        { type: 'APPLY_STRATA_SHOCK', groupId: 'vagrant', satisfactionDelta: 5 },
        { type: 'APPLY_EMPEROR_DELTA', prestigeDelta: 2, reason: '京畿设粥济寒民心感戴' },
      ],
    },
    {
      id: 'pulse_frontier_skirmish',
      category: '边塞风云',
      seasons: ['春', '秋', '冬'],
      title: coastal ? '水寨灯火误报，军士连夜出哨' : '屯堡夜警，守军增派巡哨',
      summary: (worstG?.name || '前军') + '连夜增派巡哨，朝廷补发赏钱与器械。',
      effectText: '太仓库银 -3.0万两 · 三军军心 +3 · 军户 +2',
      ops: [
        { type: 'APPLY_FISCAL_OUTCOME', treasuryDelta: -30000, reason: '补发边镇迎击游骑赏银药弹' },
        { type: 'BOOST_GARRISON_MORALE', scope: 'all', bonus: 3 },
        { type: 'APPLY_STRATA_SHOCK', groupId: 'military_household', satisfactionDelta: 2 },
      ],
    },
    lateMing ? {
      id: 'pulse_clan_arrears', category: '宗藩禄米', seasons: ['春', '夏', '秋', '冬'],
      title: '宗藩催领旧禄，勋戚不肯先输家财',
      summary: '亲藩说本府也在等禄米，勋戚只肯交一纸认捐文书。内廷以未见实银为由，暂不入账。',
      effectText: '内帑无进项 · 宗室满意 −3 · 勋戚权势 +2',
      ops: [
        { type: 'APPLY_STRATA_SHOCK', groupId: 'royal_clan', satisfactionDelta: -3 },
        { type: 'SHIFT_COURT_FACTION', factionId: 'consort_kin', powerDelta: 2 },
      ],
    } : {
      id: 'pulse_clan_donation',
      category: '宗室动向',
      seasons: ['春', '夏', '秋', '冬'],
      title: '亲藩宗室感怀国艰，自愿输银助饷',
      summary: `本月数位远支亲王与京中勋戚见圣上勤政节俭，联名具表捐献庄田租银助充国用，宗室观感亦随之一稳。`,
      effectText: '内帑私银 +4.0万两 · 宗室民意 +3 · 圣望 +1',
      ops: [
        { type: 'APPLY_FISCAL_OUTCOME', innerTreasuryDelta: 40000, reason: '宗室勋戚助饷献银' },
        { type: 'APPLY_STRATA_SHOCK', groupId: 'royal_clan', satisfactionDelta: 3 },
        { type: 'APPLY_EMPEROR_DELTA', prestigeDelta: 1, reason: '宗室感德助饷' },
      ],
    },
  ];

  const seasonal = pool.filter(item => item.seasons.includes(season));
  const picked = rng.pick(seasonal.length > 0 ? seasonal : pool);
  return {
    id: picked.id,
    category: picked.category,
    title: eraTemplate(settledPerceivedView.meta?.scenarioId, picked.title),
    summary: eraTemplate(settledPerceivedView.meta?.scenarioId, picked.summary),
    effectText: picked.effectText,
    ops: eraTemplate(settledPerceivedView.meta?.scenarioId, picked.ops),
  };
}

function popularMorale(view) {
  const est = view.strataView?.psiEstimate || { low: 45, high: 55 };
  return Math.max(0, Math.min(100, 100 - Math.round((est.low + est.high) / 2)));
}

function armyMorale(view) {
  const towns = Object.values(view.militaryView?.garrisons || {});
  if (!towns.length) return 55;
  return Math.round(towns.reduce((sum, town) => sum + (town.morale ?? 55), 0) / towns.length);
}

// The baseline includes only what was visible before the first action of the month.
export function monthlyOpening(view) {
  const { fiscalView, strataView, courtView } = view;
  return {
    reported: fiscalView.treasuryReported, granary: fiscalView.granaryReported,
    inner: fiscalView.innerTreasury, arrears: fiscalView.arrearsReported,
    morale: popularMorale(view), army: armyMorale(view), health: view.emperorView.health,
    support: Object.fromEntries(Object.entries(strataView.groups).map(([id, group]) => [id, group.satisfaction])),
    influence: Object.fromEntries(Object.entries(courtView.factions).map(([id, faction]) => [id, faction.power])),
  };
}

/**
 * Builds the Comprehensive Month-End《大明月度大朝结报》Gazette Summary (100% Chinese, zero English jargon)
 */
export function buildMonthlyGazette(
  settledPerceivedView,
  turnEvents = [],
  { beforePerceivedView = null, openingSnapshot = null, emergentMemorial = null, realmPulse = null, source = 'offline_deck' } = {}
) {
  const cal = settledPerceivedView.calendar || {};
  const lastEntry = settledPerceivedView.chronicleView?.entries?.at(-1);
  const eraLabel = lastEntry?.eraLabel || `${cal.eraName}${cal.eraYear}年${cal.month}月`;

  const opening = openingSnapshot || (beforePerceivedView && monthlyOpening(beforePerceivedView));
  const realmMorale = popularMorale(settledPerceivedView);
  const moraleDiff = realmMorale - (opening?.morale ?? realmMorale);

  const treasuryNow = settledPerceivedView.fiscalView?.treasuryReported ?? 0;
  const treasuryPrev = opening?.reported ?? treasuryNow;
  const treasuryDiff = treasuryNow - treasuryPrev;

  const granaryNow = settledPerceivedView.fiscalView?.granaryReported ?? 0;
  const granaryPrev = opening?.granary ?? granaryNow;
  const granaryDiff = granaryNow - granaryPrev;

  const innerNow = settledPerceivedView.fiscalView?.innerTreasury ?? 0;
  const innerPrev = opening?.inner ?? innerNow;
  const innerDiff = innerNow - innerPrev;

  const arrears = settledPerceivedView.fiscalView?.arrearsReported ?? 0;
  const debtChange = arrears - (opening?.arrears ?? arrears);
  const song = settledPerceivedView.meta?.scenarioId === 'song_1140';

  const armyAvg = armyMorale(settledPerceivedView);
  const armyDiff = armyAvg - (opening?.army ?? armyAvg);

  const empNow = settledPerceivedView.emperorView || {};
  const healthNow = empNow.health ?? 85;
  const healthDiff = healthNow - (opening?.health ?? healthNow);
  const energyNow = empNow.energy ?? 6;
  const maxEnergyNow = empNow.maxEnergy ?? 6;

  const pendingNow = settledPerceivedView.courtView?.pendingMemorials?.length ?? 0;
  const previousIds = new Set(beforePerceivedView?.courtView?.pendingMemorials?.map(m => m.id));
  const newMemorialCount = (settledPerceivedView.courtView?.pendingMemorials || []).filter(m => !previousIds.has(m.id)).length;

  const fmtSigned = (n, unit = '', decimals = 0) => {
    const val = decimals > 0 ? Number(n).toFixed(decimals) : Math.round(n);
    if (Number(val) > 0) return `+${val}${unit}`;
    if (Number(val) < 0) return `${val}${unit}`;
    return `持平`;
  };

  const kpis = [
    {
      label: song ? '户部报银' : '太仓报银',
      value: `${(treasuryNow / 10000).toFixed(1)}万两`,
      delta: fmtSigned(treasuryDiff / 10000, '万两', 1),
      tone: treasuryDiff > 0 ? 'good' : treasuryDiff < -50000 ? 'bad' : treasuryDiff < 0 ? 'warn' : 'neutral',
    },
    {
      label: song ? '内藏库' : '皇帝内帑',
      value: (innerNow / 10000).toFixed(1) + '万两',
      delta: fmtSigned(innerDiff / 10000, '万两', 2),
      tone: innerDiff < 0 ? 'warn' : innerDiff > 0 ? 'good' : 'neutral',
    },
    {
      label: '积欠军饷',
      value: (arrears / 10000).toFixed(1) + '万两',
      delta: fmtSigned(debtChange / 10000, '万两', 1),
      tone: debtChange < 0 ? 'good' : debtChange > 0 ? 'bad' : arrears ? 'warn' : 'neutral',
    },
    {
      label: '官仓存粮',
      value: `${Math.round(granaryNow / 10000)}万石`,
      delta: fmtSigned(granaryDiff / 10000, '万石', 0),
      tone: granaryDiff > 0 ? 'good' : granaryDiff < -100000 ? 'bad' : granaryDiff < 0 ? 'warn' : 'neutral',
    },
    {
      label: '四海民心',
      value: `${realmMorale}`,
      delta: fmtSigned(moraleDiff, ''),
      tone: moraleDiff > 0 ? 'good' : moraleDiff < 0 ? 'bad' : realmMorale < 45 ? 'warn' : 'neutral',
    },
    {
      label: '三军军心',
      value: `${armyAvg}`,
      delta: fmtSigned(armyDiff, ''),
      tone: armyDiff > 0 ? 'good' : armyDiff < 0 ? 'bad' : armyAvg < 45 ? 'warn' : 'neutral',
    },
    {
      label: '龙体安康',
      value: `${healthNow}`,
      delta: `精力 ${energyNow}/${maxEnergyNow}`,
      tone: healthDiff < -4 || healthNow < 55 ? 'bad' : healthDiff > 0 ? 'good' : 'neutral',
    },
    {
      label: '御案章奏',
      value: `${pendingNow} 折`,
      delta: newMemorialCount > 0 ? `新呈 +${newMemorialCount} 折` : '待圣裁',
      tone: pendingNow >= 5 ? 'warn' : 'neutral',
    },
  ];

  // 1. Fiscal & Policy Tech Tree Section
  const fiscalItems = [];
  const revEvt = turnEvents.find(e => e.type === 'MONTHLY_REVENUE_COLLECTED');
  const expEvt = turnEvents.find(e => e.type === 'MONTHLY_EXPENDITURE_SETTLED');
  if (revEvt || expEvt) {
    const netIn = ((revEvt?.payload?.netSilver || 0) / 10000).toFixed(1);
    const totalOut = ((expEvt?.payload?.totalBill || 0) / 10000).toFixed(1);
    const unpaid = expEvt?.payload?.unpaid || 0;
    const { repaid = 0, withheld = 0, spyBill = 0 } = expEvt?.payload || {};
    const result = unpaid ? '新增欠饷 ' + unpaid + ' 两' : repaid ? '其中偿还旧饷 ' + repaid + ' 两' : '本月军饷足额';
    fiscalItems.push('本月实收 ' + netIn + ' 万两，实支 ' + totalOut + ' 万两，' + result + '。');
    const tax = revEvt?.payload;
    if (tax?.landDue != null) {
      const sea = tax.maritimeDue ? '。海贸应解 ' + tax.maritimeDue + '，实解 ' + tax.maritimeBonus + ' 两' : '';
      fiscalItems.push('田赋应征 ' + tax.landDue + '，征到 ' + (tax.landDue - tax.landUncollected) + '，扣损后实收 ' + tax.landPaid + ' 两' + sea + '。');
    }
    if (withheld) fiscalItems.push('军饷定额少拨 ' + withheld + ' 两，各镇积欠加深，军心 −4。');
    else if (spyBill) fiscalItems.push('密查列支 ' + spyBill + ' 两，累计欠饷 ' + arrears + ' 两。');
  } else {
    fiscalItems.push(`太仓库银 ${(treasuryNow / 10000).toFixed(1)}万两 · 累计欠饷 ${(arrears / 10000).toFixed(1)}万两`);
  }
  const terms = beforePerceivedView?.fiscalView?.budgetInputs?.collection;
  if (terms) fiscalItems.push(terms.title + ' · ' + terms.problem);
  // Arrival confirms the outcome. Silver is collected in the next fiscal settlement.
  const dispatches = [];
  for (const { type, payload } of turnEvents) {
    if (!payload?.summary) continue;
    if (type === 'REIGN_MONTHLY_REPORT' || type === 'IMPERIAL_ORDER_SEALED') {
      fiscalItems.unshift(payload.summary);
    }
    if (type === 'WORLD_TRADE_PROFIT' && payload.regionId === 'ming_empire') {
      fiscalItems.push(payload.summary);
    } else if (type === 'WORLD_TRADE_PROFIT' && payload.expeditionId) {
      dispatches.push({ regionId: payload.regionId, summary: payload.summary });
    }
    if (type === 'FRONTIER_DISPATCH_REPORTED' && payload.needsReview) {
      dispatches.push({ garrisonId: payload.garrisonId, summary: payload.garrisonName + ' · ' + payload.summary });
    }
  }
  const reformUpdates = turnEvents.filter(e => e.type === 'REFORM_COMPLETED')
    .map(event => '《' + (event.payload?.reformName || '新政') + '》已施行');
  const fiscal = settledPerceivedView.fiscalView;
  const proposals = new Set(Object.keys(fiscal?.reforms || {}).map(normalizeCanonicalId));
  for (const id of proposals) {
    const status = getReformStatus(fiscal.reforms, id);
    if (status.unlocked || !status.progress) continue;
    const law = resolveReformNode({ fiscal, meta: settledPerceivedView.meta }, id);
    if (law) reformUpdates.push('《' + law.name + '》已推行 ' + status.progress + '%');
  }
  // Each section saves five entries. Keep the income line and the laws the player just enacted.
  if (reformUpdates.length) fiscalItems.splice(1, 0, reformUpdates.join('，') + '。');

  // 2. Realm & Six Strata Section
  const realmItems = [];
  const farms = turnEvents.find(event => event.type === 'FARM_HOUSEHOLDS_CHANGED')?.payload;
  if (farms) {
    realmItems.push(farms.migration > 0 ? '田赋 ' + farms.tax + '、赈灾 ' + farms.relief + '，' + farms.migration + ' 户流民归农。'
      : '田赋 ' + farms.tax + '，' + -farms.migration + ' 户弃田流亡。');
  }
  const STRATA_LABELS = {
    gentry: '乡绅士林',
    yeoman: '自耕农',
    merchant: '商贾市舶',
    military_household: '军户将士',
    vagrant: '流民饥众',
    royal_clan: '宗室亲藩',
  };
  const groupsNow = settledPerceivedView.strataView?.groups || {};
  const strataShifts = Object.entries(groupsNow)
    .map(([id, g]) => ({
      name: g?.name || STRATA_LABELS[id] || id,
      val: Math.round(g?.satisfaction ?? 50),
      diff: Math.round((g?.satisfaction ?? 50) - (opening?.support?.[id] ?? g?.satisfaction ?? 50)),
    }))
    .sort((a, b) => Math.abs(b.diff) - Math.abs(a.diff));
  const movedStrata = strataShifts.filter(s => s.diff !== 0).slice(0, 3);
  if (movedStrata.length > 0) {
    realmItems.push(
      `六阶民意消长：${movedStrata.map(s => `${s.name} ${s.val}（${fmtSigned(s.diff)}）`).join(' · ')}`
    );
  } else {
    const lowest = [...strataShifts].sort((a, b) => a.val - b.val)[0];
    if (lowest) {
      realmItems.push(`天下六阶尚称平稳，唯「${lowest.name}」满意度偏低（${lowest.val}），宜多加体恤`);
    }
  }
  if (turnEvents.some(e => e.type === 'DYNASTIC_STRESS_CRITICAL')) {
    realmItems.push('【社稷警讯】民间怨气逼近临界线，流民聚啸风险剧增，亟须轻徭赈恤！');
  }

  // 3. Military & Foreign Diplomacy Section
  const militaryItems = [];
  for (const evt of turnEvents) {
    const p = evt.payload || {};
    if (evt.type === 'GARRISON_MUTINY_ERUPTED') {
      militaryItems.push(`【边镇哗变】${p.garrisonName || '边关守军'}久欠月饷爆发军变，三军震动！`);
    } else if (evt.type === 'FRONTIER_RAID_SIGNALED') {
      militaryItems.push(`【边塞烽火】${p.polityName || '关外敌骑'}游骑叩关犯边，诸镇戒备！`);
    } else if (evt.type === 'TRIBUTE_ENVOY_ARRIVED') {
      militaryItems.push(`【万国来朝】${p.polityName || '远邦使节'}遣使献表朝贡，礼部已妥善款待！`);
    }
  }
  const garrisons = Object.values(settledPerceivedView.militaryView?.garrisons || {});
  if (garrisons.length > 0) {
    const worstG = [...garrisons].sort((a, b) => (a.supplyDays ?? 60) - (b.supplyDays ?? 60) || (a.morale ?? 50) - (b.morale ?? 50))[0];
    militaryItems.push(
      `战区最急：${worstG.name} 存粮 ${worstG.supplyDays} 日、军心 ${worstG.morale}、敌压 ${worstG.enemyPressure ?? 0}`
    );
  }
  const worldRegions = Object.values(settledPerceivedView.diplomacyView?.worldRegions || {});
  const exploredCount = worldRegions.filter(r => r.discovered || r.stance === 'vassal' || r.stance === 'allied').length;
  const vassalCount = worldRegions.filter(r => r.stance === 'vassal' || r.stance === 'tributary').length;
  if (worldRegions.length > 0) {
    militaryItems.push(`坤舆邦交：已探明海外地域 ${exploredCount}/${worldRegions.length} 处 · 藩属/朝贡邦国 ${vassalCount} 处`);
  }

  // 4. Court Bureaucracy & Jinyiwei Shadow Web Section
  const courtItems = [];
  const caseReports = [];
  const familyReports = [];
  for (const evt of turnEvents) {
    const p = evt.payload || {};
    if (evt.type === 'MINISTER_INTRIGUE_ERUPTED') {
      courtItems.push(`【朝堂暗流】${p.ministerName || '重臣'}暗结${p.factionName || '党羽'}串联攻讦，党争升温！`);
    } else if (evt.type === 'HOOK_ACQUIRED') {
      caseReports.push({ ministerId: p.targetMinisterId, summary: (p.targetMinisterName || '官员') +
        (p.strength === 'strong' ? '私庄账册已查实' : '收受馈赠的凭据已到') });
    } else if (evt.type === 'EDICT_EXECUTED') {
      const rate = Math.round(p.execRate * 100);
      courtItems.push('【政令落实】' + p.handlerName + '经办「' + p.title + '」，办成 ' + rate + '%，余 ' + (100 - rate) + '% 待核。');
    } else if (evt.type === 'DELEGATE_GOVERNANCE_REPORT') {
      const details = p.decisions?.map(item => item.title + ' ' + item.label +
        (item.grain ? '，京仓拨出 ' + Math.abs(item.grain) + ' 石' : '')).join('。');
      courtItems.push('【' + p.roleLabel + '代政】' + p.delegateName + '代批 ' + p.resolvedCount + ' 份。' +
        (details || p.resolvedTitles?.join('、') || ''));
    }
  }
  const factions = Object.values(settledPerceivedView.courtView?.factions || {});
  if (factions.length > 0) {
    const sortedF = [...factions].sort((a, b) => (b.power ?? 0) - (a.power ?? 0));
    const changed = sortedF.filter(f => opening?.influence?.[f.id] != null && opening.influence[f.id] !== f.power);
    courtItems.push(changed.length
      ? '本月权势变动 · ' + changed.map(f => f.name + ' ' + opening.influence[f.id] + '→' + f.power).join('、')
      : '朝中权势 · ' + sortedF.slice(0, 2).map(f => f.name + ' ' + f.power).join('、'));
  }
  const activeThreads = (empNow.foreshadowThreads || []).filter(t => !t.resolved);
  if (activeThreads.length > 0) {
    courtItems.push(`暗线伏笔发酵中（${activeThreads.length} 条）：「${activeThreads[0].title}」`);
  }
  if (newMemorialCount > 0 || pendingNow > 0) {
    courtItems.push(`本月六部与地方新呈奏折已置御案，现共 ${pendingNow} 折待陛下批红`);
  }

  // 5. Harem & Emperor's Daily Life Section
  const palaceItems = [];
  for (const evt of turnEvents) {
    const p = evt.payload || {};
    if (evt.type === 'HEIR_BORN') {
      palaceItems.push(`【天家大喜】后宫喜诞皇嗣${p.heirName ? `「${p.heirName}」` : ''}，六宫同庆！`);
    } else if (evt.type === 'HAREM_RIVALRY_EVENT') {
      palaceItems.push(`【六宫风波】${p.summary || '后宫妃嫔争宠生隙，内廷传言微起'}`);
    } else if (evt.type === 'HAREM_CLAN_RESENTMENT' || evt.type === 'HAREM_CLAN_NEWS') {
      if (p.summary) familyReports.push({ consortId: p.consortId, summary: p.summary });
    }
  }
  const consorts = Object.values(settledPerceivedView.haremView?.consorts || {});
  const pregnantList = consorts.filter(c => (c.pregnancyMonths || 0) > 0);
  if (pregnantList.length > 0) {
    palaceItems.push(
      `六宫孕喜：${pregnantList.map(c => `${c.name}（已怀胎 ${c.pregnancyMonths} 月）`).join('、')}`
    );
  }
  const heirs = settledPerceivedView.haremView?.heirs || [];
  palaceItems.push(
    `六宫现存妃嫔 ${consorts.length} 位、皇嗣 ${heirs.length} 位；圣躬龙体 ${healthNow}、劳心 ${empNow.stress ?? 10}，新月精力已复满至 ${energyNow}/${maxEnergyNow}`
  );

  const sections = [
    {
      id: 'fiscal',
      icon: '💰',
      title: '户部钱粮与新政',
      badge: treasuryDiff >= 0 ? '收支稳健' : '国库吃紧',
      items: fiscalItems.slice(0, 5),
    },
    {
      id: 'realm',
      icon: '🌾',
      title: '天下百姓与灾祥',
      badge: `民心 ${realmMorale}`,
      items: realmItems.slice(0, 4),
    },
    {
      id: 'military',
      icon: '⚔️',
      title: '兵部战事与邦交',
      badge: `军心 ${armyAvg}`,
      items: militaryItems.slice(0, 4),
    },
    {
      id: 'court',
      icon: '🏛️',
      title: eraTemplate(settledPerceivedView.meta?.scenarioId, '朝堂人事与厂卫'),
      badge: `待批 ${pendingNow} 折`,
      items: courtItems.slice(0, 4),
    },
    {
      id: 'palace',
      icon: '🏮',
      title: '后宫玉牒与起居',
      badge: `龙体 ${healthNow}`,
      items: palaceItems.slice(0, 4),
    },
  ];

  // Legacy flat bullets preserved cleanly for backward compatibility & tests
  const bullets = [
    fiscalItems[0],
    realmItems[0],
    militaryItems[0],
    courtItems[0],
    palaceItems[0],
  ].filter(Boolean);

  let mandateStatus = '危局待挽';
  if (realmMorale >= 65 && arrears === 0) mandateStatus = '中兴气象';
  else if (realmMorale >= 52 && arrears <= 250000) mandateStatus = '局势渐稳';
  else if (realmMorale <= 30 || turnEvents.some(e => e.type === 'GARRISON_MUTINY_ERUPTED')) mandateStatus = '危机四伏';

  const hasMutiny = turnEvents.some(e => e.type === 'GARRISON_MUTINY_ERUPTED');
  const hasReformDone = turnEvents.some(e => e.type === 'REFORM_COMPLETED');
  const hasHeirBorn = turnEvents.some(e => e.type === 'HEIR_BORN');
  const hasIntrigue = turnEvents.some(e => e.type === 'MINISTER_INTRIGUE_ERUPTED');

  let headline;
  if (hasMutiny) headline = '边镇发生哗变，先查战报和各镇欠饷。';
  else if (hasHeirBorn) headline = '宫中添了皇嗣，可到后宫查看玉牒。';
  else if (hasReformDone) headline = '新政本月施行，户部已列明进展。';
  else if (hasIntrigue) headline = '朝臣私下串联，请查朝中各派动向。';
  else if (revEvt?.payload?.landUncollected > 0) {
    headline = '田赋有 ' + revEvt.payload.landUncollected + ' 两收不上来。' + (terms?.remedy || '请户部复核田册。');
  } else if (debtChange < 0) {
    headline = '本月少欠军饷 ' + (-debtChange) + ' 两，' + (arrears ? '尚欠 ' + arrears + ' 两。' : '旧饷已经还清。');
  } else if (debtChange > 0) headline = '本月又欠军饷 ' + debtChange + ' 两，开支和欠数可在户部核对。';
  else if (terms) headline = terms.remedy;
  else headline = arrears ? '还欠各镇军饷 ' + arrears + ' 两，先核下月支用。' : '各镇军饷已结清。';

  const twistSummary = emergentMemorial
    ? `【本月突发急奏】${emergentMemorial.title} 已置顶呈上御案，请陛下速往批红！`
    : '本月宫府运转如常，请审阅御案新折并筹划下月方略。';

  return {
    eraLabel,
    headline,
    twistSummary,
    bullets,
    kpis,
    realmPulse: realmPulse
      ? {
          category: realmPulse.category,
          title: realmPulse.title,
          summary: realmPulse.summary,
          effectText: realmPulse.effectText,
        }
      : null,
    sections,
    dispatches, caseReports, familyReports,
    mandateStatus,
    emergentTitle: emergentMemorial?.title || null,
    source,
  };
}
