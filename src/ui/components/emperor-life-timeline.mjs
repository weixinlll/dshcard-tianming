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
  const events = [];
  const addFact = (fact, eraLabel, turn) => {
    const { id, type, payload: p = {} } = fact;
    if (id && seen.has(id)) return;
    if (id) seen.add(id);
    const firstPost = p.memorialId?.startsWith('first_') ? p.memorialId.slice(6) : null;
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
  for (const line of chronicle.audienceLines || []) {
    if (line.turn == null || !line.text || !line.speaker || line.dialogueRole === 'question') continue;
    const subjectId = byCandidate.get(line.subjectId) || line.subjectId;
    events.push({
      ...line, subjectId, order: (line.factIndex ?? 0) - 0.5,
      title: line.speaker + (line.subjectId?.startsWith('trial_') ? ' · 面询' : ''),
    });
  }
  return events.sort((a, b) => a.turn - b.turn || a.order - b.order).slice(-20).reverse().map(event => {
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
      question: task ? task.title + '这件差事，眼下你准备怎么办？' : '上回一别，近来可有话要同朕说？',
    } };
  });
}

export function createEmperorLifeTimeline(React) {
  const h = React.createElement;

  const formatMonth = calendar => {
    const era = String(calendar?.eraName || '元年');
    const year = Number(calendar?.eraYear || 1);
    const month = Number(calendar?.month || 1);
    return `${era}${year}年 · ${month}月`;
  };

  return function EmperorLifeTimeline({ data, onNavigate }) {
    const calendar = data.calendar;
    const emperor = data.emperorView;
    const entries = lifeEvents(data);
    const goals = Array.isArray(data?.dynastyGoals) ? data.dynastyGoals : [];
    const remembered = emperor.rememberedNpcList?.length || Object.keys(emperor.npcMemories || {}).length || 0;
    const milestones = [
      { label: '今朝', text: emperor.dailyBrief?.moodHint || '钟鼓已鸣，今日由您定下第一道旨意。', tone: 'gold' },
      { label: '本月', text: `第${Number(emperor.weekOfMonth || 1)}周 · ${data?.courtView?.pendingMemorials?.length || 0}折候批`, tone: 'jade' },
      { label: '一生', text: `${remembered}位人物留下了关于您的记忆`, tone: 'cinnabar' },
    ];

    return h('section', { className: 'tm-life-timeline', 'aria-label': '皇帝生平纪年' },
      h('style', null, `
        .tm-life-timeline { display:grid; gap:10px; color:#ead8b5; font-size:12.5px; }
        .tm-life-head { display:flex; justify-content:space-between; gap:8px; align-items:flex-end; border-bottom:1px solid #9b7549; padding-bottom:8px; }
        .tm-life-head h3 { margin:0; color:#f4ce83; font:700 19px var(--tm-kaiti); }
        .tm-life-head small { color:#c8b18d; }
        .tm-life-milestones { display:grid; grid-template-columns:repeat(3,minmax(0,1fr)); gap:6px; }
        .tm-life-milestone { padding:7px 8px; border-left:2px solid #b8954f; background:rgba(35,24,17,.55); }
        .tm-life-milestone[data-tone="jade"] { border-left-color:#79ad9c; }
        .tm-life-milestone[data-tone="cinnabar"] { border-left-color:#c85a4b; }
        .tm-life-milestone b { display:block; color:#f3d18b; margin-bottom:2px; }
        .tm-life-milestone span { color:#e7d9c5; line-height:1.5; }
        .tm-life-goals { display:flex; flex-wrap:wrap; gap:6px; }
        .tm-life-goal { flex:1 1 145px; padding:7px 8px; border:1px solid rgba(184,149,79,.45); background:rgba(32,25,19,.52); }
        .tm-life-goal, .tm-life-event button { font:inherit; cursor:pointer; text-align:left; color:#eed298; }
        .tm-life-event button { display:block; padding:3px 0; background:transparent; border:0; text-decoration:underline; }
        .tm-life-goal:hover, .tm-life-event button:hover { color:#fff; border-color:#f1d08d; }
        .tm-life-goal b { color:#f1d08d; }
        .tm-life-goal small { display:block; color:#c6b49c; margin-top:2px; }
        .tm-life-goal i { display:block; height:3px; background:#4b3d31; margin-top:5px; }
        .tm-life-goal i::after { content:""; display:block; height:100%; width:var(--progress); background:#c9a45b; }
        .tm-life-stream { display:grid; gap:7px; max-height:250px; overflow:auto; padding-right:3px; }
        .tm-life-event { display:grid; grid-template-columns:62px 1fr; gap:8px; align-items:start; }
        .tm-life-event time { color:#caa768; font-size:11px; text-align:right; padding-top:2px; }
        .tm-life-event article { border-left:1px solid #806344; padding:0 0 7px 10px; color:#e6dac8; line-height:1.55; }
        .tm-life-event article strong { color:#f0d598; display:block; margin-bottom:1px; }
        .tm-life-empty { color:#c6b49c; padding:10px 0; line-height:1.6; }
        @media(max-width:700px){.tm-life-milestones{grid-template-columns:1fr}.tm-life-event{grid-template-columns:48px 1fr}}
      `),
      h('div', { className: 'tm-life-head' },
        h('div', null, h('h3', null, '皇帝一生 · 起居纪年'), h('small', null, `${formatMonth(calendar)} · ${String(calendar.season || '时序')}`)),
        h('small', null, '每一次裁决都会留下后果')
      ),
      h('div', { className: 'tm-life-milestones' }, milestones.map(item =>
        h('div', { key: item.label, className: 'tm-life-milestone', 'data-tone': item.tone },
          h('b', null, item.label), h('span', null, item.text))
      )),
      h('div', { className: 'tm-life-goals' }, goals.map(goal =>
        h('button', { key: goal.id, type: 'button', className: 'tm-life-goal', onClick: () => onNavigate?.(goal.targetScreen) },
          h('b', null, `${goal.done ? '✓ ' : ''}${goal.title}`),
          h('small', null, goal.progressText || goal.status || '待定'),
          h('i', { style: { '--progress': `${Math.max(0, Math.min(100, Number(goal.progress || 0)))}%` } })
        )
      )),
      h('div', { className: 'tm-life-stream' },
        entries.map((entry, index) => h('div', { key: entry.id || index, className: 'tm-life-event' },
          h('time', null, entry.eraLabel),
          h('article', null, h('strong', null, entry.title), entry.text.slice(0, 150),
            entry.focus && h('button', { type: 'button',
              onClick: () => onNavigate?.(entry.screen || V4_SCREENS.STAGE_AUDIENCE, entry.focus),
            }, '召见' + entry.name + ' ›'))
        )),
        entries.length === 0
          ? h('div', { className: 'tm-life-empty' }, '这卷史册还没有写下第一笔。去奉天殿问一句、批一折或召见一人，您的生平便从此开始。')
          : null
      )
    );
  };
}
