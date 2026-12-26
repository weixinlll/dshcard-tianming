export function createEmperorLifeTimeline(React) {
  const h = React.createElement;

  const formatMonth = calendar => {
    const era = String(calendar?.eraName || '元年');
    const year = Number(calendar?.eraYear || 1);
    const month = Number(calendar?.month || 1);
    return `${era}${year}年 · ${month}月`;
  };

  const entryText = entry => String(
    entry?.summary || entry?.payload?.summary || entry?.title || entry?.literaryProse || entry?.text || ''
  ).replace(/\s+/g, ' ').trim().slice(0, 150);

  const eventTitle = entry => {
    const labels = {
      EMPEROR_ACCESSION: '登极',
      DECREE_OUTCOME_RECORDED: '诏令落地',
      NPC_MEMORY_UPDATED: '人物记忆',
      CONSORT_INDUCTED: '册封入宫',
      MINISTER_RECRUITED: '新臣入朝',
    };
    return entry?.title || labels[entry?.type] || labels[entry?.payload?.type] || '本纪';
  };

  return function EmperorLifeTimeline({ data }) {
    const calendar = data?.calendar || {};
    const emperor = data?.emperorView || {};
    const chronicle = data?.chronicleView || {};
    const rawEntries = Array.isArray(chronicle.entries) ? chronicle.entries : [];
    const entries = rawEntries.flatMap(record => {
      const highlights = Array.isArray(record?.highlights) && record.highlights.length
        ? record.highlights : [record];
      return highlights.map(item => ({
        ...item,
        eraLabel: item?.eraLabel || record?.eraLabel,
        year: item?.year || record?.year,
        month: item?.month || record?.month,
      }));
    }).slice(-12).reverse();
    const lines = Array.isArray(chronicle.audienceLines) ? chronicle.audienceLines.slice(-4).reverse() : [];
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
        h('div', { key: goal.id, className: 'tm-life-goal' },
          h('b', null, `${goal.done ? '✓ ' : ''}${goal.title}`),
          h('small', null, goal.progressText || goal.status || '待定'),
          h('i', { style: { '--progress': `${Math.max(0, Math.min(100, Number(goal.progress || 0)))}%` } })
        )
      )),
      h('div', { className: 'tm-life-stream' },
        entries.map((entry, index) => h('div', { key: entry.id || index, className: 'tm-life-event' },
          h('time', null, entry.eraLabel || (entry.month ? `${entry.year || ''}年${entry.month}月` : `第${Number(entry.turn || 0) + 1}月`)),
          h('article', null, h('strong', null, eventTitle(entry)), entryText(entry) || '史官尚未落笔。')
        )),
        lines.map((line, index) => h('div', { key: line.id || `line_${index}`, className: 'tm-life-event' },
          h('time', null, '奏对'), h('article', null,
            h('strong', null, line.speaker || '廷臣'),
            String(line.text || '').replace(/\s+/g, ' ').slice(0, 150))
        )),
        entries.length === 0 && lines.length === 0
          ? h('div', { className: 'tm-life-empty' }, '这卷史册还没有写下第一笔。去奉天殿问一句、批一折或召见一人，您的生平便从此开始。')
          : null
      )
    );
  };
}
