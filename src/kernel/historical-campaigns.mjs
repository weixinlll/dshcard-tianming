import { SHAOXING } from '../data/scenarios/shaoxing.mjs';
import { WANLI } from '../data/scenarios/wanli.mjs';

const chapters = new Map([SHAOXING, WANLI].map(book => [book.id, book]));

export function startCampaign(id, seed) {
  const book = chapters.get(id);
  if (!book) throw new Error('未找到所选御前篇');
  return {
    meta: { schemaVersion: 1, mode: 'historical', scenarioId: id, seed, turn: 1, turnPhase: 'court' },
    calendar: { dynastyName: book.dynastyName, eraName: book.eraName, eraYear: book.eraYear,
      year: book.year, month: book.sessions[0].month },
    emperor: { name: book.ruler, aiConfig: { presetMode: 'follow_game', writingMode: 'auto' } },
    chronicle: { turnFacts: [] },
    campaign: { stats: { ...book.initial }, decisions: [], exchanges: [] },
  };
}

function verdict(book, stats, chosen) {
  if (book === SHAOXING) {
    if (stats.hearts < 40) return ['有城无民', '军报写着城池尚在，渡口却等不到肯领路的人。下一次北进，要先把百姓请回来。'];
    if (chosen.has('north')) return ['中原有望', '汴京仍在金人手里。可这一回，前军身后有粮道，城里也有肯给你开门的人。'];
    if (chosen.has('peace') && stats.hearts >= 65) return ['淮上开市', '边市重开，米船北上。临安争来的这段安稳，以暂缓恢复故土为代价。'];
    if (stats.force < 45) return ['退保江南', '北岸烽信渐疏，朝廷须将兵力收回江防。'];
    return ['长淮有守', '诸军分守淮河，渡头能见粮船。朝廷还有再议战和的余地。'];
  }
  if (stats.defense < 40) return ['蓟门空饷', '太仓结册时，蓟门已送来第三封缺额奏报。修补军镇，远比更换一纸任命艰难。'];
  if (stats.hearts < 40) return ['册盈户空', '账册上的田亩多了，县里却报来逃户的数字。朝廷催得越紧，银越难收。'];
  if (chosen.has('law') && stats.defense >= 60) return ['新政有继', '先生不在了，复核田额的规矩和蓟镇的军饷仍在。往后六部要向你交账。'];
  if (stats.reform < 45) return ['人去法弛', '旧簿封箱，积案陆续回到案头。新君亲政，须从头立规矩。'];
  return ['亲裁万机', '账册、河道、边镇都有人管。你留下了几条旧法，也让六部第一次照着你的办法办事。'];
}

// A single forecast drives the visible quote, the sealed order and the record.
function forecast(book, state, option, chosen) {
  const { stats, exchanges } = state.campaign;
  const delta = { ...option.delta };
  const notes = [];
  const turn = state.meta.turn;
  let blocked = '';
  if (book === SHAOXING && turn < book.sessions.length) {
    const upkeep = chosen.has('summon') || option.id === 'summon' ? 2 : 4;
    delta.grain = (delta.grain || 0) - upkeep;
    notes.push('含军中例耗 ' + upkeep + ' 日');
    if (stats.grain + delta.grain <= 0) {
      delta.grain = -stats.grain;
      delta.force = (delta.force || 0) - 15;
      notes.push('粮尽，军势额外减 15');
    }
  }
  if (book === WANLI) {
    if (chosen.has('flood') && ['joint', 'levee'].includes(option.id)) {
      delta.funds += 8;
      notes.push('已据河图省工银 8 万两');
    }
    if (delta.funds > 0 && stats.hearts + (delta.hearts || 0) < 40) {
      delta.funds = Math.floor(delta.funds / 2);
      notes.push('民力低于 40，银仅收半数');
    }
  }
  const next = { ...stats };
  const terms = [];
  for (const [key, change] of Object.entries(delta)) {
    const value = stats[key] + change;
    if (key === 'funds' && value < 0) blocked = '还差 ' + -value + ' 万两';
    next[key] = key === 'funds' ? value : Math.min(100, Math.max(0, value));
    if (next[key] !== stats[key]) terms.push(book.measures[key] + ' ' + stats[key] + '→' + next[key] + (book.units[key] || ''));
  }
  for (const [key, threshold] of Object.entries(option.min || {})) {
    if (stats[key] < threshold) blocked = '需' + book.measures[key] + '达到 ' + threshold + (book.units[key] || '');
  }
  if (option.excludes?.some(id => chosen.has(id))) blocked = '此前已班师或停战';
  const askPerson = !blocked && option.by && !exchanges.some(row => row.turn === turn && row.person === option.by)
    ? option.by : '';
  if (askPerson) blocked = '先问' + book.people[askPerson].name;
  return { id: option.id, label: option.label, askPerson, blocked, next,
    effect: terms.join(' · '), note: notes.join('，') };
}

export function campaignView(state) {
  const book = chapters.get(state.meta.scenarioId);
  const { stats, decisions, exchanges } = state.campaign;
  const chosen = new Set(decisions.map(row => row.id));
  const session = book.sessions[decisions.length];
  const actors = Object.entries(session?.voices || {}).map(([id, line]) => ({
    id, name: book.people[id].name, title: book.people[id].title, line,
  }));
  const choices = (session?.choices || []).filter(item => !item.requires || chosen.has(item.requires))
    .map(item => forecast(book, state, item, chosen));
  const variant = Object.entries(session?.variants || {}).find(([id]) => chosen.has(id));
  const brief = [variant?.[1], session?.brief].filter(Boolean).join('');
  const chapter = {
    title: book.title, seat: book.seat, goal: book.goal, portrait: book.portrait, total: book.sessions.length,
    date: session?.date || decisions.at(-1).date, topic: session?.title || '御录合卷',
    brief, actors, choices,
    stats: Object.entries(stats).map(([key, value]) => ({ name: book.measures[key], value, unit: book.units[key] || '' })),
    decisions, exchanges, ending: session ? null : verdict(book, stats, chosen),
  };
  return structuredClone({
    meta: state.meta, calendar: state.calendar, emperorView: state.emperor, chapter,
    stageView: { lines: [], castNames: actors.map(person => person.name) },
  });
}

export function consultBrief(state, person) {
  const book = chapters.get(state.meta.scenarioId);
  const { chapter } = campaignView(state);
  const actor = chapter.actors.find(item => item.id === person);
  if (!actor) throw new Error('此人当前不在议事之列，请查阅御录');
  return { ...actor, voice: book.people[person].voice, chapter };
}

export function sealCampaignOrder(state, payload) {
  const book = chapters.get(state.meta.scenarioId);
  const session = book.sessions[state.campaign.decisions.length];
  const view = campaignView(state).chapter;
  const selected = view.choices.find(item => item.id === payload.choice);
  if (!selected) throw new Error('此议已经裁决，或当前无法办理');
  if (selected.blocked) throw new Error(selected.blocked);
  const next = structuredClone(state);
  const result = session.choices.find(item => item.id === selected.id).result;
  const record = {
    turn: state.meta.turn, date: session.date, title: session.title, id: selected.id, label: selected.label,
    effect: selected.effect, note: selected.note, result, rescript: String(payload.rescript || '').trim().slice(0, 160),
  };
  next.campaign.stats = selected.next;
  next.campaign.decisions.push(record);
  next.meta.turn++;
  next.calendar.month = book.sessions[next.campaign.decisions.length]?.month || session.month;
  if (next.campaign.decisions.length === book.sessions.length) next.meta.turnPhase = 'epilogue';
  return { state: next, events: [{ type: 'IMPERIAL_ORDER_SEALED', payload: record }], receipts: [], turnEnd: true };
}
