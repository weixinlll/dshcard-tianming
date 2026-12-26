import { V4_SCREENS } from '../contracts.mjs';

export function councilDestination(personId) {
  if (personId?.startsWith('front.')) {
    return { screen: V4_SCREENS.FRONTIER_WAR, focus: { garrisonId: personId.slice(6), openCouncil: true } };
  }
  if (personId?.startsWith('envoy.')) {
    return { screen: V4_SCREENS.INK_MAP, focus: { regionId: personId.slice(6), mapMode: 'world', openCouncil: true } };
  }
  return null;
}

function lifeEvents(data) {
  const chronicle = data.chronicleView || {};
  const ministers = data.courtView?.ministers || {};
  const consorts = data.haremView?.consorts || {};
  const seen = new Set();
  const people = data.emperorView?.npcMemories || {};
  const byCandidate = new Map();
  for (const roster of [ministers, consorts]) {
    for (const person of Object.values(roster)) {
      byCandidate.set(person.id, person.id);
      if (person.personaId) byCandidate.set(person.personaId, person.id);
    }
  }
  const journal = chronicle.journal || [];
  const coveredLines = new Set(journal.flatMap(item => item.lineIds));
  const events = journal.map((item, index) => ({ ...item, order: 10000 + index, subjectId: byCandidate.get(item.subjectId) || item.subjectId }));
  const addFact = (fact, eraLabel, turn) => {
    const { id, type, payload: p = {} } = fact;
    if (id && seen.has(id)) return;
    if (id) seen.add(id);
    const firstPost = /^(first|return)_/.test(p.memorialId) ? p.memorialId.replace(/^(first|return)_/, '') : null;
    const subjectId = p.garrisonId ? 'front.' + p.garrisonId : p.expeditionId ? 'envoy.' + p.regionId
      : p.ministerId || p.consortId || firstPost;
    const labels = {
      EMPEROR_ACCESSION: ['登极', p.summary],
      EXAM_MINISTER_RECRUITED: ['金榜题名', (p.ministerName || '新臣') + '入朝，授' + (p.officeTitle || '新职')],
      CONSORT_INDUCTED: ['册封入宫', '册' + (p.consortName || '秀女') + '为' + (p.rankTitle || '才人')],
      MINISTER_APPOINTED: ['授官', p.summary || (p.ministerName || '新臣') + '出任' + (p.officeTitle || '新职')],
      MEMORIAL_RESCRIPTED: ['御笔朱批', [p.title, p.rescriptText].filter(Boolean).join(' · ')],
      EDICT_QUEUED: ['颁旨', p.title],
      FRONTIER_DISPATCH_REPORTED: ['九边军报', p.needsReview && p.summary],
      WORLD_TRADE_PROFIT: ['使团回报', p.expeditionId && p.summary],
      GARRISON_OFFENSIVE_RESOLVED: ['边报', p.summary || [p.garrisonName, p.tier].filter(Boolean).join(' · ')],
      TEMPLE_VERDICT_COMPILED: ['定谥', p.fullTitle || p.summary],
    };
    if (!labels[type]) return;
    if (journal.some(item => item.turn === turn) && !['FRONTIER_DISPATCH_REPORTED', 'WORLD_TRADE_PROFIT', 'EMPEROR_ACCESSION'].includes(type)) return;
    const [title, text] = labels[type];
    const order = Number(id?.match(/_(\d+)$/)?.[1] || 0);
    if (text) events.push({ id, eraLabel, title, text, subjectId, turn, order });
  };
  for (const record of (chronicle.entries || []).slice(-12)) {
    const turn = data.meta.turn - (data.calendar.year - record.year) * 12 - data.calendar.month + record.month;
    for (const fact of record.highlights || []) addFact(fact, record.eraLabel, turn);
    if (record.literaryProse) events.push({
      eraLabel: record.eraLabel, turn, order: -1, title: '本纪', text: record.literaryProse,
    });
  }
  const today = data.calendar.eraName + data.calendar.eraYear + '年' + data.calendar.month + '月';
  for (const fact of chronicle.visibleFacts || []) addFact(fact, today, data.meta.turn);
  let lastQuestion;
  for (const line of chronicle.audienceLines || []) {
    if (coveredLines.has(line.id)) continue;
    if (line.dialogueRole === 'question') lastQuestion = line;
    if (line.turn == null || !line.text || !line.speaker || line.dialogueRole === 'question') continue;
    const subjectId = byCandidate.get(line.subjectId) || line.subjectId;
    events.push({
      ...line, subjectId, question: lastQuestion?.subjectId === line.subjectId ? lastQuestion?.text : null,
      order: (line.factIndex ?? 0) - 0.5,
      title: line.speaker + (line.subjectId?.startsWith('trial_') ? ' · 面询' : ''),
    });
  }
  return events.sort((a, b) => a.turn - b.turn || a.order - b.order).slice(-120).reverse().map(event => {
    const id = event.subjectId;
    const destination = councilDestination(id);
    if (destination) {
      const name = people[id]?.name || data.militaryView?.garrisons?.[destination.focus.garrisonId]?.front?.name || event.speaker || '使臣';
      return { ...event, ...destination, name };
    }
    const person = ministers[id] || consorts[id];
    if (!person) return event;
    const task = people[id]?.assignment;
    return { ...event, name: person.name, focus: {
      subjectId: id, subjectKind: ministers[id] ? 'minister' : 'consort',
      question: task && /^(first|return)_/.test(event.memorialId)
        ? task.title + '一事，上回朕如何批的？如今办得如何？'
        : event.status && (event.question || event.decision)
        ? '上回「' + (event.question || event.decision).slice(0, 96) + '」，' + (event.status.startsWith('已听取') ? '如今可有新主意？' : '如今办得如何？')
        : task ? task.title + '这件差事，眼下你准备怎么办？' : '上回一别，近来可有话要同朕说？',
    } };
  });
}

export function createEmperorLifeTimeline(React) {
  const h = React.createElement;
  return function EmperorLifeTimeline({ data, onOpenJournal }) {
    const entries = lifeEvents(data);
    return h('section', { className: 'tm-life-stream', 'aria-label': '皇帝生平纪年' },
      h('style', null, `
        .tm-life-stream {display:grid;gap:9px;color:#ffedcb;font-size:15px;}
        .tm-life-event {display:grid;gap:4px;padding:12px;text-align:left;line-height:1.55;background:#211813da;color:inherit;border:1px solid #9f8054;border-radius:5px;cursor:pointer;}
        .tm-life-event:hover {background:#4b3020;}
        .tm-life-event strong {color:#ffda93;}
        .tm-life-event time {font-size:13px;color:#e0c298;}
      `),
      h('button', { type: 'button', className: 'tm-lacquer-btn', onClick: () => onOpenJournal(0) }, '展开纪年 · 查看原委'),
      entries.slice(0, 8).map((entry, index) =>
        h('button', { type: 'button', className: 'tm-life-event', key: entry.id || index, onClick: () => onOpenJournal(index) },
          h('time', null, entry.eraLabel + (entry.week ? ' · 第' + entry.week + '周' : '')),
          h('strong', null, entry.title + ' ›'), entry.title !== entry.text && entry.text.slice(0, 36))));
  };
}

export function createReignBook(React, Modal) {
  const h = React.createElement;
  return function ReignBook({ data, initialIndex, onClose, onNavigate }) {
    const entries = lifeEvents(data);
    const [index, setIndex] = React.useState(initialIndex);
    const current = entries[index] || entries[0];
    const visit = () => {
      onClose();
      onNavigate(current.screen || V4_SCREENS.STAGE_AUDIENCE, current.focus);
    };
    const section = (title, text) => text ? h('p', null, h('b', null, title), text) : null;
    return h(Modal, {
      open: true, wide: true, title: '生平纪年', subtitle: '按时间倒序 · 选一条查看原话与结果',
      sealText: '起居注', primaryLabel: '合卷返回', onClose,
      extraAction: current?.focus && h('button', { type: 'button', className: 'tm-lacquer-btn', onClick: visit }, '召见' + current.name + ' ›'),
    }, h('style', null, `
      .tm-reign-book {display:grid;grid-template-columns:30% 1fr;height:min(54vh,510px);gap:18px;color:#332417;}
      .tm-reign-book nav, .tm-reign-book article {overflow:auto;min-width:0;scrollbar-width:thin;}
      .tm-reign-book nav button {display:block;width:100%;padding:12px 9px;color:inherit;border:0;border-bottom:1px solid #b0946b;background:transparent;text-align:left;cursor:pointer;font-size:15px;}
      .tm-reign-book nav small {display:block;margin-bottom:4px;}
      .tm-reign-book nav button:hover {background:#b6905626;}
      .tm-reign-book nav button.active, .tm-reign-book nav button.active:hover {background:#722921;color:#fff2cd;}
      .tm-reign-book article {background:#fffcf055;border:1px solid #b89f73;padding:15px 20px;line-height:1.76;font-size:16px;overflow-wrap:anywhere;white-space:pre-line;}
      .tm-reign-book article b {display:block;color:#752d21;}
      .tm-reign-book article h3 {margin:0 0 8px;font-size:21px;}
      .tm-reign-book article p {margin:10px 0;}
      .tm-reign-book .tm-change {background:#174d4021;border-left:3px solid #256452;color:#173f35;padding:9px 12px;font-weight:600;}
      @media(max-width:660px){.tm-reign-book{grid-template-columns:1fr;grid-template-rows:105px 1fr;gap:8px;}.tm-reign-book article{padding:10px;}}
    `), current ? h('div', { className: 'tm-reign-book' },
      h('nav', { 'aria-label': '纪年目录' }, entries.map((item, i) => h('button', {
        type: 'button', key: item.id || i, className: i === index ? 'active' : '', onClick: () => setIndex(i),
      }, h('small', null, item.eraLabel + (item.week ? ' · 第' + item.week + '周' : '')), item.title,
        item.question && h('small', null, item.question.slice(0, 15))))),
      h('article', { key: current.id || index },
        h('h3', null, current.title),
        current.status && h('b', null, current.status),
        current.changes?.length > 0 && h('p', { className: 'tm-change' }, '实记变动　' + current.changes.join(' · ')),
        current.text !== current.question && current.text !== current.title && h('p', null, current.text),
        section('御前原话', current.question),
        current.replies?.map(reply => section(reply.speaker, reply.text)),
        section('当时情形', current.narrative),
        section('批复与去向', current.decision)))
      : h('p', null, '尚无纪事。问策、批折或下令后可在这里回看。'));
  };
}
