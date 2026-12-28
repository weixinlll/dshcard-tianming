import { SHAOXING } from '../data/scenarios/shaoxing.mjs';
import { WANLI } from '../data/scenarios/wanli.mjs';
import { JIAJING } from '../data/scenarios/jiajing.mjs';

import { courtPortrait } from './portraits.mjs';
import { weeklyLedger, markWeeklyAction } from './weekly-actions.mjs';
import { REIGN_BOOKS, applyReignStats, reignStats } from './reign-world.mjs';
import { activeReignPolicy, enactReignOrder, orderConsequence, reignIssue } from './reign-calendar.mjs';

function verdict(book, stats, chosen) {
  if (book === SHAOXING) {
    if (stats.hearts < 40) return ['有城无民', '军报写着城池尚在，渡口却等不到肯领路的人。下一次北进，要先把百姓请回来。'];
    if (chosen.has('north')) return ['中原有望', '汴京仍在金人手里。可这一回，前军身后有粮道，城里也有肯给你开门的人。'];
    if (chosen.has('peace') && stats.hearts >= 65) return ['淮上开市', '边市重开，米船北上。临安争来的这段安稳，以暂缓恢复故土为代价。'];
    if (stats.force < 45) return ['退保江南', '北岸烽信渐疏，朝廷须将兵力收回江防。'];
    return ['长淮有守', '诸军分守淮河，渡头能见粮船。朝廷还有再议战和的余地。'];
  }
  if (book === JIAJING) {
    if (stats.hearts < 35) return ['海户离散', '海禁与征银叠在一起，沿岸百姓开始把生计寄托在私船上。下一年要先修复信任。'];
    if (stats.defense < 40) return ['海口失守', '军报仍称水寨在手，潮汛却已经替倭船打开了缺口。东南军政必须重整。'];
    if (chosen.has('cabinet_limit') && stats.reform >= 60) return ['西苑有制', '斋醮、内阁和海防都留下了可核的账。你仍亲裁，却没有让一人独吞朝局。'];
    if (chosen.has('coastal_mandate') && stats.defense >= 65) return ['东南靖海', '军政专权换来一支能在潮汛中行动的水军，也让地方将领拥有了更重的分量。'];
    return ['海防相持', '河工、海防和内廷各得一半。沿海暂安，明年仍要在钱粮与权柄之间继续取舍。'];
  }
  if (stats.defense < 40) return ['蓟门空饷', '太仓结册时，蓟门已送来第三封缺额奏报。修补军镇，远比更换一纸任命艰难。'];
  if (stats.hearts < 40) return ['册盈户空', '账册上的田亩多了，县里却报来逃户的数字。朝廷催得越紧，银越难收。'];
  if (chosen.has('law') && stats.defense >= 60) return ['新政有继', '先生不在了，复核田额的规矩和蓟镇的军饷仍在。往后六部要向你交账。'];
  if (stats.reform < 45) return ['人去法弛', '旧簿封箱，积案陆续回到案头。新君亲政，须从头立规矩。'];
  return ['亲裁万机', '账册、河道、边镇都有人管。你留下了几条旧法，也让六部第一次照着你的办法办事。'];
}

// Whose influence the decree strengthens is part of the quote, not inferred from its prose.
const supporters = {
  advance: 'military_nobles', north: 'military_nobles', hold: 'military_nobles',
  consolidate: 'imperial_loyalist', summon: 'imperial_loyalist', peace: 'imperial_loyalist',
  retain: 'imperial_loyalist', law: 'imperial_loyalist', abolish: 'jin_merchants', delegate: 'eunuch',
  front: 'military_nobles', purge: 'qingliu', audit: 'qingliu',
  yan_power: 'consort_kin', sea_first: 'consort_kin', xia_power: 'qingliu', relief: 'qingliu',
  ritual: 'imperial_loyalist', stop_ritual: 'qingliu', coastal_mandate: 'military_nobles',
};

// A single forecast drives the visible quote, the sealed order and the record.
function forecast(book, state, option, chosen) {
  const stats = reignStats(state);
  const { exchanges } = state.campaign;
  const delta = { ...option.delta };
  const notes = [];
  const turn = reignIssue(state).serial;
  let blocked = '';
  if (['licensed_sea', 'strict_sea'].includes(option.id) && weeklyLedger(state).ids.includes('sea:policy')) {
    blocked = '本周已办理海务，下周再议';
  }
  if (book === SHAOXING && turn <= book.sessions.length) {
    if (delta.grain < 0 && stats.grain + delta.grain <= 0) {
      delta.grain = -stats.grain;
      delta.force = (delta.force || 0) - 15;
      notes.push('粮尽，军势额外减 15');
    }
  }
  if (book === WANLI) {
    if (chosen.has('flood') && ['joint', 'levee', 'dikes'].includes(option.id)) {
      delta.funds += 8;
      notes.push('已据河图省工银 8 万两');
    }
    if (delta.funds > 0 && stats.hearts + (delta.hearts || 0) < 40) {
      delta.funds = Math.floor(delta.funds / 2);
      notes.push('民力低于 40，银仅收半数');
    }
  }
  const innerCost = (option.innerCost || 0) * 10000;
  if (innerCost > state.fiscal.innerTreasury) blocked = '内帑不足，余 ' + state.fiscal.innerTreasury + ' 两';
  if (book === JIAJING) {
    if (option.id === 'sea_first' && state.diplomacy.seaBanPolicy === 'licensed_trade') {
      delta.funds += 3;
      notes.push('持照通商，丝商多垫 3 万两');
    }
    if (option.id === 'sea_first' && chosen.has('yan_power')) {
      delta.hearts -= 4;
      notes.push('严家代办，逼签加重，民力再减 4');
    }
    if (option.id === 'canal' && chosen.has('xia_power')) {
      delta.funds += 3;
      notes.push('军粮会签，省转运银 3 万两');
    }
    if (option.id === 'relief' && chosen.has('personal')) {
      delta.funds += 4;
      notes.push('已有御前底册，省誊册银 4 万两');
    }
    if (option.id === 'raid' && state.diplomacy.polities.later_jin.truceMonths) blocked = '休兵期内不能出击';
  }
  if (option.id === 'spring_seed' && chosen.has('relay')) {
    delta.grain += 4;
    notes.push('顺昌船队接运，少耗 4 日粮');
  }
  if (turn > book.sessions.length && stats.grain + delta.grain < 0) blocked = '军粮不足，先往兵部补粮';
  if (['bridgehead', 'north'].includes(option.id) && state.diplomacy.polities.later_jin.truceMonths) {
    blocked = '休兵期内不能越境';
  }
  const consequence = orderConsequence(option.id);
  if (consequence) notes.push(consequence);
  const next = { ...stats };
  const terms = innerCost ? ['内帑 −' + option.innerCost + ' 万两'] : [];
  const supporter = state.court.factions[supporters[option.id]];
  const influence = supporter && { id: supporter.id, power: Math.min(100, supporter.power + (option.id === 'yan_power' ? 14 : 6)) };
  if (influence && influence.power !== supporter.power) notes.push(supporter.name + '权势 ' + supporter.power + '→' + influence.power);
  for (const [key, change] of Object.entries(delta)) {
    const value = stats[key] + change;
    if (key === 'funds' && value < 0) blocked = '实库不足，请先核账或补银';
    next[key] = key === 'funds' || key === 'grain' ? Math.max(0, value) : Math.min(100, Math.max(0, value));
    if (key === 'funds') {
      terms.push('国库 ' + (change >= 0 ? '+' : '') + change + ' 万两');
    } else if (next[key] !== stats[key]) terms.push(book.measures[key] + ' ' + stats[key] + '→' + next[key] + (book.units[key] || ''));
  }
  for (const [key, threshold] of Object.entries(option.min || {})) {
    if (stats[key] < threshold) blocked = '需' + book.measures[key] + '达到 ' + threshold + (book.units[key] || '');
  }
  if (option.excludes?.some(id => chosen.has(id))) blocked = '此前已班师或停战';
  const askPerson = !blocked && option.by && !exchanges.some(row => row.turn === turn && row.person === option.by)
    ? option.by : '';
  if (askPerson) blocked = '先问' + book.people[askPerson].name;
  return { id: option.id, label: option.label, askPerson, blocked, next, innerCost, influence: influence ?? null,
    effect: terms.join(' · '), note: notes.join('，') };
}

export function campaignView(state, reportedSilver = 0) {
  const book = REIGN_BOOKS[state.meta.scenarioId];
  const { decisions, exchanges, lastReport, appraisal } = state.campaign;
  const stats = reignStats(state);
  const chosen = new Set(decisions.map(row => row.id));
  const issue = reignIssue(state);
  const session = issue.due ? issue.session : null;
  const actors = Object.entries(session?.voices || {}).filter(([key]) => {
    const official = state.court.ministers[book.id + '.' + key];
    return key === 'litaihou' || key === 'wushi' || (official && !official.imprisoned && !official.disgraced);
  }).map(([id, line]) => ({
    id, name: book.people[id].name, title: book.people[id].title, line,
    spriteKey: courtPortrait(book.id + '.' + id, state.court.ministers[book.id + '.' + id]?.spriteKey) || 'sprite_' + id + '.webp',
  }));
  const choices = (session?.choices || []).filter(item => !item.requires || chosen.has(item.requires))
    .filter(item => !item.by || actors.some(actor => actor.id === item.by))
    .map(item => forecast(book, state, item, chosen));
  const variant = Object.entries(session?.variants || {}).find(([id]) => chosen.has(id));
  const brief = [variant?.[1], session?.brief].filter(Boolean).join('');
  const goal = book === SHAOXING
    ? '军粮、军势取京西军的余粮与军心。民望看自耕农，库银从国库支取。'
    : book === JIAJING
      ? '海防看浙江军心，民力看自耕农。内帑是皇家私库，太仓是国库。'
      : '边备看蓟镇军心，民力看自耕农。考成与清丈逐月巩固新法，民力低于 40 征银减半。';
  const visibleStats = Object.entries(stats).map(([key, value]) => key === 'funds'
    ? { name: '报银', value: Math.round(reportedSilver / 1000) / 10, unit: '万两' }
    : { name: book.measures[key], value, unit: book.units[key] || '' });
  if (book === JIAJING) visibleStats.push({ name: '内帑', value: state.fiscal.innerTreasury / 10000, unit: '万两' });
  return structuredClone({
    title: book.title, seat: book.seat, goal, portrait: book.portrait, due: issue.due,
    serial: issue.serial, closes: issue.closes, date: issue.date, topic: session?.title || issue.hint,
    brief, actors, choices, appraisal: appraisal ?? null, lastReport: lastReport ?? null,
    policy: activeReignPolicy(state)?.description ?? null,
    stats: visibleStats,
    decisions, exchanges,
  });
}

export function consultBrief(state, person) {
  const book = REIGN_BOOKS[state.meta.scenarioId];
  const chapter = campaignView(state);
  const actor = chapter.actors.find(item => item.id === person);
  if (!actor) throw new Error('此人当前不在议事之列，请查阅御录');
  return { ...actor, voice: book.people[person].voice, chapter };
}

export function sealCampaignOrder(state, payload) {
  const book = REIGN_BOOKS[state.meta.scenarioId];
  const issue = reignIssue(state);
  const view = campaignView(state);
  const selected = view.choices.find(item => item.id === payload.choice);
  if (!selected || payload.turn !== issue.serial) throw new Error('此议已经结束，或当前无法办理');
  if (selected.blocked) throw new Error(selected.blocked);
  let next = structuredClone(state);
  const result = issue.session.choices.find(item => item.id === selected.id).result;
  const record = {
    turn: issue.serial, date: issue.date, title: issue.session.title, id: selected.id, label: selected.label,
    effect: selected.effect, note: selected.note, result, rescript: String(payload.rescript || '').trim().slice(0, 160),
  };
  applyReignStats(next, selected.next);
  next.fiscal.innerTreasury -= selected.innerCost;
  if (selected.influence) next.court.factions[selected.influence.id].power = selected.influence.power;
  enactReignOrder(next, selected.id);
  if (['licensed_sea', 'strict_sea'].includes(selected.id)) next = markWeeklyAction(next, 'sea:policy');
  const campaign = next.campaign;
  campaign.decisions.push(record);
  if (campaign.index < book.sessions.length) {
    campaign.index++;
    if (campaign.index === book.sessions.length) {
      campaign.appraisal = verdict(book, selected.next, new Set(campaign.decisions.map(row => row.id)));
    }
  }
  const event = { id: 'edict_' + issue.serial, turn: state.meta.turn, type: 'IMPERIAL_ORDER_SEALED',
    payload: { ...record, summary: record.label + ' · ' + result } };
  next.chronicle.turnFacts.push(event);
  return { state: next, events: [event], receipts: [], turnEnd: false };
}
