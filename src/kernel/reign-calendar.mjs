import { REIGN_PROFILES } from '../data/scenarios/reign-profiles.mjs';
import { SEASONAL_COUNCILS } from '../data/scenarios/seasonal-councils.mjs';
import { REIGN_BOOKS, adjustReform, changeWorks, retireOfficial } from './reign-world.mjs';
import { clamp100 } from './invariants.mjs';

const standingOrders = {
  spring_seed: '每月招还流民 12 户', appeal: '每月招还流民 12 户', returning: '每月招还流民 12 户',
  spring_supply: '前军每月补粮 6 日', autumn_farm: '前军每月补粮 6 日',
  patrol: '各路每月敌压 −4', forts: '各路每月敌压 −4',
  customs: '每月入库 3 万两，前军敌压 +3', market: '每月入库 2 万两，金宋休兵三个月',
  bridgehead: '前军每月耗粮 3 日换操练 +5，粮不足停练',
  levy: '每月入库 3 万两，民力 −3', dikes: '漕运每月修复 6%', corvee: '漕运每月修复 2%',
  drill: '蓟镇每月操练 +5', roll: '每月贪腐 −2', review: '每月贪腐 −2',
  coastal_muster: '浙江每月操练 +5', licensed_sea: '浙江每月敌压 +2',
  strict_sea: '浙江每月敌压 −3，民力 −2', canal: '漕运每月修复 5%',
  raid: '每月支太仓 2 万两，浙江敌压 −5，银不足停巡', amnesty: '每月安置归籍海户 8 户',
  measured_ritual: '斋醮定额，朝局每月 +1', stop_ritual: '内帑赈海每月民力 +3',
};

const immediateOrders = {
  peace: '宋金休兵 3 个月', levee: '漕运修复 20%', joint: '漕运修复 12%',
  retain: '考成法生效', abolish: '废止考成法', law: '清丈田亩生效',
  audit: '冯保交印，收回内廷委政', purge: '冯保与戚继光离任，蓟镇由副将暂领',
};

export function orderConsequence(id) {
  const persistent = id === 'licensed_sea' ? '持照通商，海贸税按月入库。' : id === 'strict_sea' ? '海禁生效，停收海贸税。' : '';
  return standingOrders[id] ? persistent + '至季末，' + standingOrders[id] : immediateOrders[id] || '';
}

export function activeReignPolicy(state) {
  const policy = state.campaign.policy;
  if (policy?.id === 'licensed_sea' && state.diplomacy.seaBanPolicy !== 'licensed_trade') return null;
  if (policy?.id === 'strict_sea' && state.diplomacy.seaBanPolicy !== 'strict') return null;
  return policy;
}

export function reignIssue(state) {
  const id = state.meta.scenarioId;
  const book = REIGN_BOOKS[id];
  const { month, year, eraYear } = state.calendar;
  const { index, decisions } = state.campaign;
  const session = book.sessions[index];
  if (session) {
    const week = REIGN_PROFILES[id].watches[index];
    const due = month === session.month && year === book.year && (state.emperor.weekOfMonth || 1) >= week;
    return { session, serial: index + 1, due, date: session.date, closes: session.month,
      hint: session.month + ' 月第 ' + week + ' 周 · ' + session.title };
  }
  const quarter = Math.floor((month - 1) / 3);
  const serial = 7 + (year - book.year) * 4 + quarter;
  const recurring = SEASONAL_COUNCILS[id][quarter];
  const due = (year > book.year || (id === 'song_1140' && month >= 10)) && decisions.at(-1)?.turn !== serial;
  const closes = quarter * 3 + 3;
  const nextMonth = closes % 12 + 1;
  const next = SEASONAL_COUNCILS[id][(quarter + 1) % 4];
  return { session: recurring, serial, due, closes, date: book.eraName + eraYear + '年' + month + '月',
    hint: !due && id === 'song_1140' && month < 10 && year === book.year
      ? '10 月 · ' + SEASONAL_COUNCILS[id][3].title : nextMonth + ' 月 · ' + next.title };
}

export function enactReignOrder(state, id) {
  const { fiscal, diplomacy, campaign } = state;
  if (id === 'strict_sea') diplomacy.seaBanPolicy = 'strict';
  if (id === 'licensed_sea') diplomacy.seaBanPolicy = 'licensed_trade';
  if (standingOrders[id]) campaign.policy = { id, description: standingOrders[id] };
  if (id === 'peace' || id === 'market') {
    const jin = diplomacy.polities.later_jin;
    jin.truceMonths = Math.max(3, jin.truceMonths);
  }
  if (id === 'levee' || id === 'joint') changeWorks(state, id === 'levee' ? 20 : 12);
  if (id === 'retain' || id === 'abolish') {
    fiscal.reforms.kaocheng = { unlocked: id === 'retain', progress: id === 'retain' ? 100 : 0 };
    fiscal.reforms.kaocheng_law = { ...fiscal.reforms.kaocheng };
  }
  if (id === 'law') fiscal.reforms.land_survey = { unlocked: true, progress: 100 };
  if (id === 'audit' || id === 'purge') retireOfficial(state, 'fengbao', 'zhangcheng');
  if (id === 'purge') {
    retireOfficial(state, 'qijiguang');
    const main = state.military.garrisons.liaodong;
    main.sector = { ...main.sector, personaId: 'ming_1582.deputy', name: '蓟镇副将', title: '署理蓟镇',
      voice: '新接车营，对将士去留格外在意。', sprite: 'sprite_war_general.webp' };
  }
}

function settlePolicy(state, id) {
  const { garrisons } = state.military;
  const front = garrisons.liaodong;
  const { yeoman, vagrant } = state.strata.groups;
  const { fiscal } = state;
  if (['spring_seed', 'appeal', 'returning', 'amnesty'].includes(id)) {
    const moved = Math.min(id === 'amnesty' ? 8 : 12, vagrant.population);
    yeoman.population += moved;
    vagrant.population -= moved;
    return (id === 'amnesty' ? '海户归籍 ' : '流民归田 ') + moved + ' 户';
  }
  if (id === 'spring_supply' || id === 'autumn_farm') front.supplyDays += 6;
  if (id === 'patrol' || id === 'forts') {
    for (const g of Object.values(garrisons)) g.enemyPressure = clamp100(g.enemyPressure - 4);
  }
  if (id === 'customs') {
    fiscal.treasuryTrue += 30000;
    front.enemyPressure = clamp100(front.enemyPressure + 3);
  }
  if (id === 'market') fiscal.treasuryTrue += 20000;
  if (id === 'bridgehead') {
    if (front.supplyDays < 3) return '军粮不足三日，停练';
    front.supplyDays -= 3;
  }
  if (id === 'bridgehead' || id === 'drill') front.training = clamp100(front.training + 5);
  if (id === 'levy') {
    fiscal.treasuryTrue += 30000;
    yeoman.satisfaction = clamp100(yeoman.satisfaction - 3);
  }
  if (id === 'dikes' || id === 'corvee') changeWorks(state, id === 'dikes' ? 6 : 2);
  if (id === 'roll' || id === 'review') fiscal.corruptionIndex = clamp100(fiscal.corruptionIndex - 2);
  if (id === 'coastal_muster') {
    const before = front.training;
    front.training = clamp100(before + 5);
    return '浙江操练 ' + before + '→' + front.training;
  }
  if (id === 'licensed_sea') front.enemyPressure = clamp100(front.enemyPressure + 2);
  if (id === 'strict_sea') {
    front.enemyPressure = clamp100(front.enemyPressure - 3);
    yeoman.satisfaction = clamp100(yeoman.satisfaction - 2);
  }
  if (id === 'canal') {
    const before = Math.round(state.military.canalIntegrity * 100);
    changeWorks(state, 5);
    return '漕运修复 ' + before + '%→' + Math.round(state.military.canalIntegrity * 100) + '%';
  }
  if (id === 'raid') {
    if (fiscal.treasuryTrue < 20000) return '太仓不足二万两，本月停巡';
    if (state.diplomacy.polities.later_jin.truceMonths) return '海上已休兵，本月停巡';
    fiscal.treasuryTrue -= 20000;
    front.enemyPressure = clamp100(front.enemyPressure - 5);
    return '巡海实支太仓 2 万两，浙江敌压 −5';
  }
  if (id === 'measured_ritual') state.campaign.reform = clamp100(state.campaign.reform + 1);
  if (id === 'stop_ritual') yeoman.satisfaction = clamp100(yeoman.satisfaction + 3);
  return standingOrders[id];
}

// Called on the pipeline's private copy. The chronicle and gazette get the same facts.
export function closeReignMonth(state) {
  const { campaign, calendar } = state;
  const issue = reignIssue(state);
  const reports = [];
  if (campaign.policy && !activeReignPolicy(state)) {
    reports.push('海禁已另颁新令，原巡查办法停行');
    campaign.policy = null;
  }
  if (campaign.policy) {
    const report = settlePolicy(state, campaign.policy.id);
    reports.push(report);
    const order = campaign.decisions.findLast(row => row.id === campaign.policy.id);
    if (order) order.lastSettlement = calendar.month + '月，' + report;
  }
  if (calendar.month % 3 === 0) campaign.policy = null;
  if (state.meta.scenarioId === 'ming_1582') {
    adjustReform(state);
    if (calendar.year === 1582 && calendar.month === 5) {
      retireOfficial(state, 'zhangjuzheng', 'zhangsiwei');
      reports.push('六月，张居正病逝。旧奏存于御录，考成簿呈候亲裁。');
    }
  }
  if (state.meta.scenarioId === 'ming_1542_jiajing' && state.fiscal.corruptionIndex >= 60) {
    campaign.reform = clamp100(campaign.reform - 2);
    reports.push('贪腐达六成，朝局 −2');
  }
  while (campaign.index < REIGN_BOOKS[state.meta.scenarioId].sessions.length) {
    const current = reignIssue(state);
    if (current.closes > calendar.month) break;
    campaign.decisions.push({ turn: current.serial, date: current.date, title: current.session.title,
      id: 'deferred', label: '留中未发', result: '已过时令，未颁新旨，地方循旧例办理。' });
    campaign.index++;
    reports.push(current.session.title + ' · 留中未发');
  }
  if (issue.serial > 6 && issue.due && issue.closes === calendar.month) {
    reports.push(issue.session.title + ' · 留中未发');
    campaign.decisions.push({ turn: issue.serial, date: issue.date, title: issue.session.title,
      id: 'deferred', label: '留中未发', result: '当季未颁新令。' });
  }
  campaign.lastReport = reports.join(' · ');
  return reports.map((summary, i) => ({ id: 'reign_' + state.meta.turn + '_' + i, turn: state.meta.turn,
    type: 'REIGN_MONTHLY_REPORT', payload: { summary } }));
}
