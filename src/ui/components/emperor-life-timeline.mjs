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

// Older saves recorded most direct orders under the same generic heading.
function journalHeading(entry, data) {
  if (entry.title !== '施行政令') return entry.title || '起居';
  const garrison = data.militaryView?.garrisons?.[entry.focus?.garrisonId];
  if (garrison && entry.changes?.some(line => /^京仓\s*-/.test(line)) && /启程|在途/.test(entry.status)) {
    return '运粮赴' + garrison.name;
  }
  return entry.decision || entry.text || entry.changes?.[0] || '旧令';
}

export function reignWeeks(data) {
  const events = lifeEvents(data);
  const weeks = new Map();
  for (const entry of events) {
    const week = entry.week || (entry.title === '登极' ? 1 : null);
    const key = entry.turn + '/' + (week || 'month');
    if (!weeks.has(key)) {
      weeks.set(key, {
        key, turn: entry.turn, week, label: entry.eraLabel || '往事',
        period: week ? '第' + week + '周' : '月记', groups: [], count: 0,
      });
    }
    const page = weeks.get(key);
    const title = journalHeading(entry, data);
    const match = page.groups.find(group => group.title === title && group.subjectId === entry.subjectId);
    if (match) match.entries.push(entry);
    else page.groups.push({ title, subjectId: entry.subjectId, entries: [entry] });
    page.count++;
  }
  const current = data.emperorView?.weekOfMonth || 1;
  const key = data.meta.turn + '/' + current;
  if (!weeks.has(key)) {
    const { eraName, eraYear, month } = data.calendar;
    weeks.set(key, {
      key, turn: data.meta.turn, week: current, label: eraName + eraYear + '年' + month + '月',
      period: '第' + current + '周', groups: [], count: 0,
    });
  }
  return [...weeks.values()].sort((a, b) => b.turn - a.turn || (b.week || 0) - (a.week || 0));
}

export function createEmperorLifeTimeline(React) {
  const h = React.createElement;
  return function EmperorLifeTimeline({ data, onOpenJournal }) {
    const weeks = reignWeeks(data);
    return h('section', { className: 'tm-life-stream', 'aria-label': '皇帝生平纪年' },
      h('style', null, `
        .tm-life-stream{display:grid;gap:8px;color:#ffedcb;font-size:14px}
        .tm-life-event{display:grid;gap:4px;padding:12px;text-align:left;line-height:1.55;background:#211813da;color:inherit;border:1px solid #9f8054;border-radius:5px;cursor:pointer}
        .tm-life-event:hover{background:#4b3020}
        .tm-life-event strong{color:#ffda93}
      `),
      weeks.slice(0, 8).map((week, index) =>
        h('button', { type: 'button', className: 'tm-life-event', key: week.key, onClick: () => onOpenJournal(index) },
          h('strong', null, week.label + ' · ' + week.period + '　' + week.count + ' 事'),
          week.groups.slice(0, 3).map(group => group.title).join('、'))));
  };
}

function repeatedChanges(changes, count) {
  if (count === 1) return changes.join('　·　');
  return changes.map(change => change.replace(/ ([+-])(\d+)(?= |$)/, (_, sign, value) =>
    ' ' + sign + (Number(value) * count).toLocaleString('zh-CN'))).join('　·　');
}

export function createReignBook(React, Modal) {
  const h = React.createElement;
  function detail(item, title, count) {
    const seen = new Set([title, item.status, item.changes?.join(' · ')]);
    const paragraph = (label, raw) => {
      const text = String(raw || '').trim();
      if (!text || seen.has(text)) return null;
      seen.add(text);
      return h('p', { key: label + text }, label && h('b', null, label + '　'), text);
    };
    const question = paragraph('御前原话', item.question);
    const replies = item.replies?.map(reply => paragraph(reply.speaker, reply.text));
    const narrative = paragraph('', item.narrative);
    const decision = paragraph('批复', item.decision?.split(' · ')
      .filter(line => !seen.has(line) && !item.changes?.includes(line)).join(' · '));
    return h('section', { key: item.id || item.order },
      item.status && h('b', null, item.status),
      paragraph(count > 1 ? '每笔' : '', item.text), question, replies, narrative, decision,
      item.changes?.length > 0 && h('p', { className: 'tm-change' }, count > 1 && '合计　', repeatedChanges(item.changes, count)),
      count > 1 && h('details', null, h('summary', null, '逐笔查账'),
        Array.from({ length: count }, (_, i) => h('p', { key: i },
          '第 ' + (i + 1) + ' 笔　' + (item.changes?.join(' · ') || item.status || item.title)))));
  }
  return function ReignBook({ data, initialIndex, onClose, onNavigate }) {
    const weeks = React.useMemo(() => reignWeeks(data), [data]);
    const [selection, select] = React.useState(weeks[initialIndex]?.key);
    const page = weeks.find(week => week.key === selection) || weeks[0];
    const visit = item => {
      onClose();
      onNavigate(item.screen || V4_SCREENS.STAGE_AUDIENCE, item.focus);
    };
    return h(Modal, {
      open: true, wide: true, title: '生平纪年', subtitle: '按周查阅 · 展开一事可看原话、用度与回报',
      sealText: '起居注', primaryLabel: '合卷返回', onClose,
    }, h('style', null, `
      .tm-reign-book{display:grid;grid-template-columns:minmax(150px,25%) 1fr;height:min(55vh,550px);gap:16px;color:#332417}
      .tm-reign-book nav,.tm-reign-book article{overflow:auto;min-width:0;scrollbar-width:thin;overscroll-behavior:contain}
      .tm-reign-book button{font:inherit;cursor:pointer;color:#762a20;border:1px solid #aa8350;background:#fcf2d8;padding:5px 10px}
      .tm-reign-book nav button{display:block;width:100%;padding:12px 9px;color:inherit;border:0;border-bottom:1px solid #b0946b;background:transparent;text-align:left;font-size:15px}
      .tm-reign-book nav small{display:block;margin-bottom:5px}
      .tm-reign-book nav button:hover,.tm-reign-book summary:hover{background:#b6905626}
      .tm-reign-book nav button.active{background:#722921;color:#fff2cd}
      .tm-reign-book article{background:#fffcf055;border:1px solid #b89f73;padding:0 14px 14px;line-height:1.65;font-size:15px;overflow-wrap:anywhere}
      .tm-reign-book article h3{margin:0;padding:9px 0;color:#723d24;font-size:18px;position:sticky;top:0;background:#f5ebd6;border-bottom:1px solid #ba986c}
      .tm-reign-book details{border-bottom:1px solid #ceb48e}
      .tm-reign-book summary{padding:11px 3px;cursor:pointer;color:#372215;font-size:16px;font-weight:700}
      .tm-reign-book details[open]>summary small.preview{display:none}
      .tm-reign-book details>button{margin:0 0 12px}
      .tm-reign-book summary small{font-size:13px;color:#7d3827;font-weight:500;margin-left:10px}
      .tm-reign-book section{padding:1px 3px 10px}
      .tm-reign-book section+section{border-top:1px dashed #be9a67}
      .tm-reign-book p{margin:6px 0;white-space:pre-line}
      .tm-reign-book b{color:#752d21}
      .tm-reign-book .tm-change{background:#174d4015;border-left:3px solid #256452;color:#173f35;padding:5px 10px;font-weight:600}
      @media(max-width:660px){.tm-reign-book{grid-template-columns:1fr;grid-template-rows:auto 1fr;gap:8px}.tm-reign-book nav{display:flex}.tm-reign-book nav button{flex:0 0 125px;padding:6px}}
    `), page ? h('div', { className: 'tm-reign-book' },
      h('nav', { 'aria-label': '纪年周次' }, weeks.map(week => h('button', {
        type: 'button', key: week.key, className: week === page ? 'active' : '', onClick: () => select(week.key),
      }, h('small', null, week.label), week.period + '　' + week.count + ' 事',
        h('small', null, week.groups.slice(0, 2).map(g => g.title).join('、').slice(0, 20))))),
      h('article', { key: page.key },
        h('h3', null, page.label + ' · ' + page.period),
        !page.count && h('p', null, '本周刚开始。问策、批折或下令后，原话和用度会记在这里。'),
        page.groups.map(({ title, entries }, index) => {
          const latest = entries[0];
          const lead = latest.question || latest.text || latest.status;
          const note = entries.length > 1 ? '共 ' + entries.length + ' 次' :
            lead && lead !== title ? lead.slice(0, 24) : latest.status;
          const unique = new Map();
          for (const item of entries) {
            const key = JSON.stringify([item.text, item.question, item.replies, item.changes, item.decision, item.narrative, item.status]);
            if (!unique.has(key)) unique.set(key, { item, count: 0 });
            unique.get(key).count++;
          }
          return h('details', { key: latest.id || index, open: index === 0 },
            h('summary', null, title, note && h('small', { className: entries.length > 1 ? '' : 'preview' }, note)),
            [...unique.values()].map(({ item, count }) => detail(item, title, count)),
            latest.focus && h('button', { type: 'button', onClick: () => visit(latest) }, '召见' + latest.name + ' ›'));
        })))
      : h('p', null, '尚无纪事。问策、批折或下令后可在这里回看。'));
  };
}
