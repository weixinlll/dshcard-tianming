import { emperorSprite, V4_SCREENS, formatSilverWan } from '../contracts.mjs';
import { EMPEROR_LIFE_TALENT_META } from './emperor-life-theater-data.mjs';
import { councilDestination, createEmperorLifeTimeline } from '../components/emperor-life-timeline.mjs';

export function createEmperorPanel({ React, h, resolveSpriteArt, resolveArt, fireSfx, goToScreen, renderFrameCorners }) {
  const EmperorLifeTimeline = createEmperorLifeTimeline(React);
  return function EmperorPanel({ props, ev, leftTab: controlledLeftTab, setLeftTab: controlledSetLeftTab, todoItems, treasuryReported, consorts, encounterRemaining,
    setDreamModalOpen, handleTriggerEncounter, handleStartVenue }) {
    const { data, busy } = props;
    const [innerLeftTab, setInnerLeftTab] = React.useState('todo');
    const leftTab = controlledLeftTab ?? innerLeftTab;
    const setLeftTab = controlledSetLeftTab || setInnerLeftTab;
    const benefits = data.emperorView.benefits;
    const talentNotes = {
      statecraft: '查账覆盖 +' + benefits.auditPoints + ' 个百分点。议政、谈邦交可修习。',
      learning: '新科进士治政 +' + benefits.scholarBonus + '。可赴文华书房研习。',
      martial: '每次练兵训练 +' + (12 + benefits.drillBonus) + '。出击、骑射可精进。',
      mysticism: '安寝减劳心 ' + benefits.restRelief + '。可赴丹房观星。',
    };
    const weekActions = (data.chronicleView?.journal || []).filter(item =>
      item.turn === data.meta.turn && item.week === ev.weekOfMonth);

    const activeThreads = ev.foreshadowThreads.filter(t => !t.resolved);
    const memoryEntries =
      Array.isArray(ev.rememberedNpcList) && ev.rememberedNpcList.length > 0
        ? ev.rememberedNpcList.map(mem => ({
            personId: mem.id || mem.personId || mem.name,
            name: mem.name || '故人',
            role: mem.title || mem.role || '朝野故交',
            kind: mem.kind || 'minister',
            impression: mem.impression || '心存敬畏',
            trust: mem.trust,
            fear: mem.fear,
            quote: Array.isArray(mem.rememberedQuotes)
              ? mem.rememberedQuotes[mem.rememberedQuotes.length - 1]
              : mem.latestQuote || '',
            lastTopic: mem.lastTopic || '',
          }))
        : Object.entries(ev.npcMemories || {}).map(([personId, mem]) => {
            const mObj = data?.courtView?.ministers?.[personId];
            const cObj = data?.haremView?.consorts?.[personId];
            return {
              personId,
              name: mem?.name || mObj?.name || cObj?.name || '故人',
              role: mObj?.officeTitle || cObj?.title || mem?.title || mem?.role || '朝野故交',
              kind: cObj ? 'consort' : mObj ? 'minister' : 'folk',
              impression: mem?.impression || '心存敬畏',
              trust: mem?.trust,
              fear: mem?.fear,
              quote: Array.isArray(mem?.rememberedQuotes)
                ? mem.rememberedQuotes[mem.rememberedQuotes.length - 1]
                : '',
              lastTopic: mem?.lastTopic || '',
            };
          });

    const emperorSpriteUrl = resolveSpriteArt(emperorSprite(data), props.resolveAssetUrl);
    const emperorPortraitUrl = emperorSpriteUrl || resolveArt('portrait_emperor_young.jpg', props.resolveAssetUrl);
    return h(
      'aside',
      { className: 'tm11-lacquer-glass tm11-emperor-panel', 'aria-label': '天子圣躬与今日要务' },
      renderFrameCorners(),

      // Compact Emperor Card
      h(
        'div',
        { className: 'tm11-emperor-head' },
        h(
          'div',
          { className: 'tm11-emperor-medallion', title: `天子御容：${ev.name}` },
          emperorPortraitUrl
            ? h('img', { src: emperorPortraitUrl, alt: ev.name, decoding: 'async' })
            : h(
                'div',
                {
                  style: {
                    width: '100%',
                    height: '100%',
                    display: 'grid',
                    placeItems: 'center',
                    color: '#E7CB8F',
                    fontSize: '22px',
                    fontFamily: 'var(--tm-display, "KaiTi", serif)',
                  },
                },
                '朕'
              )
        ),
        h(
          'div',
          { className: 'tm11-emperor-meta' },
          h(
            'div',
            { className: 'tm11-emperor-name-row' },
            h('span', { className: 'tm11-emperor-name' }, ev.name),
            h('span', { className: 'tm11-emperor-age' }, ev.ageLabel)
          ),
          h(
            'div',
            { className: 'tm11-badge-row' },
            h('span', { className: 'tm11-persona-seal' }, ev.personaTitle),
            h('span', { className: 'tm11-mood-jade' }, ev.mood),
            ev.absentCourtStreak > 0
              ? h('span', { className: 'tm11-streak-chip' }, `罢朝${ev.absentCourtStreak}日`)
              : null
          )
        )
      ),

      // 3 Crisp Stat Bars (今日精力 / 龙体安康 / 劳心倦怠)
      h(
        'div',
        { className: 'tm11-vitals-box' },
        h(
          'div',
          { className: 'tm11-vital-row' },
          h('span', { className: 'tm11-vital-label' }, '今日精力'),
          h(
            'div',
            { className: 'tm11-energy-beads', 'aria-label': `今日精力 ${ev.energy} / ${ev.maxEnergy}` },
            Array.from({ length: ev.maxEnergy }, (_, idx) =>
              h('span', {
                key: idx,
                className: 'tm11-energy-bead' + (idx < ev.energy ? ' lit' : ''),
              })
            )
          ),
          h('span', { className: 'tm11-vital-val' }, `${ev.energy}/${ev.maxEnergy}`)
        ),
        h(
          'div',
          { className: 'tm11-vital-row' },
          h('span', { className: 'tm11-vital-label' }, '龙体安康'),
          h(
            'div',
            { className: 'tm11-vital-track' },
            h('div', {
              className: 'tm11-vital-fill ' + (ev.health < 45 ? 'cinnabar' : 'jade'),
              style: { width: `${ev.health}%` },
            })
          ),
          h('span', { className: 'tm11-vital-val' }, ev.health)
        ),
        h(
          'div',
          { className: 'tm11-vital-row' },
          h('span', { className: 'tm11-vital-label' }, '劳心倦怠'),
          h(
            'div',
            { className: 'tm11-vital-track' },
            h('div', {
              className: 'tm11-vital-fill ' + (ev.stress >= 65 ? 'cinnabar' : 'amber'),
              style: { width: `${ev.stress}%` },
            })
          ),
          h('span', { className: 'tm11-vital-val' }, ev.stress)
        )
      ),

      // Compact 3-Tab Panel (今日要务 | 帝王属性 | 故人记忆)
      h(
        'div',
        { className: 'tm11-left-tabs-box' },
        h(
          'div',
          { className: 'tm11-left-tabs', role: 'tablist' },
          h(
            'button',
            {
              type: 'button',
              role: 'tab',
              'aria-selected': leftTab === 'todo' ? 'true' : 'false',
              className: 'tm11-left-tab' + (leftTab === 'todo' ? ' active' : ''),
              onClick: () => setLeftTab('todo'),
            },
            '今日要务'
          ),
          h(
            'button',
            {
              type: 'button',
              role: 'tab',
              'aria-selected': leftTab === 'talents' ? 'true' : 'false',
              className: 'tm11-left-tab' + (leftTab === 'talents' ? ' active' : ''),
              onClick: () => setLeftTab('talents'),
            },
            '帝王属性'
          ),
          h(
            'button',
            {
              type: 'button',
              role: 'tab',
              'aria-selected': leftTab === 'memory' ? 'true' : 'false',
              className: 'tm11-left-tab' + (leftTab === 'memory' ? ' active' : ''),
              onClick: () => setLeftTab('memory'),
            },
            `故人记忆${activeThreads.length + memoryEntries.length > 0 ? `(${activeThreads.length + memoryEntries.length})` : ''}`
          ),
          h(
            'button',
            {
              type: 'button',
              role: 'tab',
              'aria-selected': leftTab === 'life' ? 'true' : 'false',
              className: 'tm11-left-tab' + (leftTab === 'life' ? ' active' : ''),
              onClick: () => { setLeftTab('life'); props.onOpenJournal(0); },
            },
            '生平纪年'
          )
        ),

        h(
          'div',
          { className: 'tm11-left-pane' },
          leftTab === 'todo'
            ? h(
                React.Fragment,
                null,
                // 司礼监禀报
                h(
                  'div',
                  { className: 'tm11-whisper-box' },
                  h('div', { className: 'tm11-whisper-head' }, data.meta.scenarioId === 'song_1140' ? '内侍省禀报' : '司礼监禀报'),
                  h(
                    'div',
                    null,
                    ev.dailyBrief?.servantWhisper ||
                      ev.dailyBrief?.breakfastNote ||
                      '皇爷，右侧可直入九殿理政，亦可切换后宫内廷或出宫巡游微服，万事随您心意。'
                  )
                ),

                // Clickable Direct Todo Cards
                h(
                  'div',
                  { className: 'tm11-todo-list' },
                  todoItems.map(item =>
                    h(
                      'button',
                      {
                        key: item.id,
                        type: 'button',
                        className:
                          'tm11-todo-card' +
                          (item.tone === 'urgent' ? ' urgent' : item.tone === 'joy' ? ' joy' : ''),
                        disabled: busy,
                        onClick: item.onClick,
                      },
                      h('span', null, item.text),
                      h('span', { className: 'tm11-todo-arrow', 'aria-hidden': 'true' }, '›')
                    )
                  )
                ),

                // Compact Quick Status Summary Grid (2x2)
                h(
                  'div',
                  { className: 'tm11-summary-grid' },
                  h(
                    'button',
                    {
                      type: 'button',
                      className: 'tm11-summary-tile',
                      onClick: () => {
                        fireSfx('abacus', props);
                        goToScreen(V4_SCREENS.PLUM_REFORM || '05_plum_tree_fiscal_abacus', props);
                      },
                    },
                    h('span', { className: 'tm11-summary-k' }, '户部国库'),
                    h(
                      'span',
                      {
                        className:
                          'tm11-summary-v' +
                          (Number.isFinite(treasuryReported) && treasuryReported < 600000 ? ' alert' : ''),
                      },
                      formatSilverWan(treasuryReported)
                    )
                  ),
                  h(
                    'button',
                    {
                      type: 'button',
                      className: 'tm11-summary-tile',
                      onClick: () => {
                        fireSfx('lantern', props);
                        goToScreen(V4_SCREENS.HAREM_JADE || '08_kunning_harem_jade_scroll', props);
                      },
                    },
                    h('span', { className: 'tm11-summary-k' }, '六宫人数'),
                    h('span', { className: 'tm11-summary-v' }, `${consorts.length} 位佳丽`)
                  ),
                  h(
                    'button',
                    {
                      type: 'button',
                      className: 'tm11-summary-tile',
                      onClick: () => props.onOpenJournal(0),
                    },
                    h('span', { className: 'tm11-summary-k' }, '本周行程'),
                    h('span', { className: 'tm11-summary-v' }, '已办 ' + weekActions.length + ' 事 ›')
                  ),
                  h(
                    'button',
                    {
                      type: 'button',
                      className: 'tm11-summary-tile',
                      disabled: busy,
                      onClick: handleTriggerEncounter,
                    },
                    h('span', { className: 'tm11-summary-k' }, '微服奇遇'),
                    h(
                      'span',
                      { className: 'tm11-summary-v' },
                      encounterRemaining !== null ? `本月余 ${encounterRemaining} 次` : '出宫探访'
                    )
                  )
                ),

                // Revisit Last Night's Dream Omen if present
                ev.sleepDream
                  ? h(
                      'button',
                      {
                        type: 'button',
                        className: 'tm11-todo-card',
                        onClick: () => setDreamModalOpen(true),
                      },
                      h('span', null, `☾ 重览昨夜梦兆：${ev.sleepDream.title || '紫禁玄梦'}`),
                      h('span', { className: 'tm11-todo-arrow', 'aria-hidden': 'true' }, '›')
                    )
                  : null,

                // Compact Today's Log
                ev.dailyLog.length > 0
                  ? h(
                      'div',
                      { className: 'tm11-log-box' },
                      ev.dailyLog.slice(-2).map((line, idx) =>
                        h(
                          'div',
                          { key: idx },
                          `· ${typeof line === 'string' ? line : line?.text || line?.summary || ''}`
                        )
                      )
                    )
                  : null
              )
            : leftTab === 'talents'
              ? h(
                  React.Fragment,
                  null,
                  h(
                    'div',
                    { className: 'tm11-vitals-box', style: { background: 'rgba(28, 22, 16, 0.72)' } },
                    h(
                      'div',
                      { className: 'tm11-vital-row' },
                      h('span', { className: 'tm11-vital-label' }, '天子威望'),
                      h(
                        'div',
                        { className: 'tm11-vital-track' },
                        h('div', { className: 'tm11-vital-fill gold', style: { width: `${ev.prestige}%` } })
                      ),
                      h('span', { className: 'tm11-vital-val' }, ev.prestige)
                    ),
                    h(
                      'div',
                      { className: 'tm11-vital-row' },
                      h('span', { className: 'tm11-vital-label' }, '天威慑众'),
                      h(
                        'div',
                        { className: 'tm11-vital-track' },
                        h('div', { className: 'tm11-vital-fill cinnabar', style: { width: `${ev.dread}%` } })
                      ),
                      h('span', { className: 'tm11-vital-val' }, ev.dread)
                    ),
                    h('small', { className: 'tm11-benefit-note' },
                      '威望达 66 且众人信任均值达 58，可得「爱民如子」。天威越高，臣子执行诏令越坚决。')
                  ),
                  h(
                    'div',
                    { className: 'tm11-talents-list', 'aria-label': '帝王四项修为' },
                    EMPEROR_LIFE_TALENT_META.map(tm => {
                      const val = Math.max(0, Math.min(100, Number(ev.talents[tm.key] ?? 40)));
                      return h(
                        'div',
                        { key: tm.key, className: 'tm11-talent-card' },
                        h('span', { className: 'tm11-talent-seal' }, tm.seal),
                        h(
                          'div',
                          { className: 'tm11-talent-info' },
                          h(
                            'div',
                            { className: 'tm11-talent-head' },
                            h('span', null, tm.label),
                            h('strong', { style: { color: tm.tone } }, val)
                          ),
                          h(
                            'div',
                            { className: 'tm11-talent-bar' },
                            h('div', {
                              className: 'tm11-talent-bar-fill',
                              style: { width: `${val}%`, background: tm.tone },
                            })
                          ),
                          h('small', { className: 'tm11-benefit-note' }, talentNotes[tm.key],
                            val < 100 ? ' ' + (Math.floor(val / 20) + 1) * 20 + ' 点再提升。' : ' 已满。')
                        )
                      );
                    })
                  ),
                  h('small', { className: 'tm11-benefit-note' },
                    '安寝回满精力、龙体 +5。月末劳心达 70 损龙体 2，达 85 损 3。龙体低于 75 或劳心达 50，下月精力会减少。'),
                  ev.reputationTraits.length > 0
                    ? h(
                        'div',
                        { className: 'tm11-trait-row' },
                        ev.reputationTraits.map((tr, i) =>
                          h('span', { key: i, className: 'tm11-trait-chip', title: tr.hint }, tr.label)
                        )
                      )
                    : null,
                  h('div', { style: { fontSize: '12px', color: '#CBB99B', lineHeight: 1.5 } }, ev.personaTagline)
                )
              : leftTab === 'memory'
                ? h(
                  React.Fragment,
                  null,
                  activeThreads.slice(0, 4).map((th, idx) =>
                    h(
                      'div',
                      { key: th.id || idx, className: 'tm11-thread-item' },
                      h(
                        'div',
                        { className: 'tm11-thread-title' },
                        h('span', null, `✦ ${th.title || '宫廷暗线'}`),
                        h('span', { style: { fontSize: '11.5px', color: '#FFA890' } }, th.dueInDays ? `${th.dueInDays}日内` : '暗涌')
                      ),
                      h('div', { style: { color: '#EAD8CE', fontSize: '12px', marginTop: '2px' } }, th.seedSummary || '似有隐情待发…')
                    )
                  ),
                  memoryEntries.slice(0, 6).map(mem =>
                    h(
                      'div',
                      { key: mem.personId, className: 'tm11-memory-item' },
                      h(
                        'div',
                        { style: { display: 'flex', justifyContent: 'space-between', alignItems: 'center', gap: '6px' } },
                        h('strong', { style: { color: '#FFF6E8' } }, mem.name),
                        h(
                          'div',
                          { style: { display: 'flex', alignItems: 'center', gap: '5px' } },
                          h('span', { style: { color: '#F5D488', fontSize: '11.5px', fontWeight: 600 } }, mem.impression),
                          h(
                            'button',
                            {
                              type: 'button',
                              className: 'tm11-mini-chat-btn',
                              disabled: busy,
                              onClick: () => {
                                const target = councilDestination(mem.personId);
                                if (target) {
                                  props.onNavigate(target.screen, target.focus);
                                  return;
                                }
                                const venueByPerson = {
                                  imperial_physician: 'imperial_clinic', astrologer_chief: 'royal_temple',
                                  foreign_envoy: 'foreign_embassy', folk_merchant: 'capital_market',
                                };
                                const targetVenueId = venueByPerson[mem.personId] ||
                                  (mem.kind === 'consort' ? 'harem_night' :
                                    ['folk', 'citizen'].includes(mem.kind) ? 'incognito_beijing' : 'private_banquet');
                                const targetVenue = ev.venues.find(v => v.id === targetVenueId) || ev.venues[0];
                                handleStartVenue(targetVenue, {
                                  kind: mem.kind || 'minister',
                                  id: mem.personId,
                                  name: mem.name,
                                });
                              },
                            },
                            councilDestination(mem.personId) ? '再问' : '密召'
                          )
                        )
                      ),
                      mem.quote
                        ? h('div', { style: { color: '#D3ECE2', fontSize: '12px' } }, `「${mem.quote}」`)
                        : null
                    )
                  ),
                  activeThreads.length === 0 && memoryEntries.length === 0
                    ? h(
                        'div',
                        { style: { color: '#CBB99B', fontSize: '12.5px', lineHeight: 1.6, padding: '6px 2px' } },
                        '您与大臣、后妃及民间奇人的每次对话，都会在这里沉淀为长期记忆与宫廷伏笔。点击上方「密召聊天」即可随时唤人畅谈。'
                      )
                    : null
                )
                : h(EmperorLifeTimeline, { data, onOpenJournal: props.onOpenJournal })
        )
      )
    );
  };
}
