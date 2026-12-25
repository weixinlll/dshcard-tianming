import {
  V4_SCREENS,
  createPlayerIntent,
  formatSilverWan,
  formatRumorSilver,
} from '../contracts.mjs';

/**
 * Layer 4a Ten Modular Song-Ming Ink-Chronicle Workspaces (`01` .. `10`) — V4 Polished Edition
 * Includes:
 * - Concertina vermilion-ruled memorials + Jinyiwei secret whisper bamboo slips (`02`)
 * - Hook blackmail & illicit estate confiscation (`03`, `06`)
 * - AI Golden Hall Three-Minister Live Court Debate (`04`)
 * - Vector Ink-Plum Blossom Reform Tree (`05`)
 * - Warm Pavilion Persona Memory & Actionable Secret Counsel (`07`)
 * - Heir Classics-Mat Tutoring & Royal Clan Stipend Reform (`08`)
 * - Grand Canal Dredging, Red-Barbarian Artillery & Frontier Truce (`09`)
 * - Gilt-Bronze Armillary Mandate Ring & Classical Veritable Records (`10`)
 */

const PLUM_NODE_COORDS = {
  single_whip: { x: 75, y: 120 },
  kaocheng: { x: 205, y: 62 },
  maritime_trade: { x: 215, y: 168 },
  land_survey: { x: 355, y: 58 },
  red_barbarian_cannon: { x: 365, y: 168 },
};

export function createWorkspaceScreens({ React, primitives, InkEmpireMap }) {
  const h = React.createElement;
  const { WoodblockFolio, InkStrokeBar, AbacusSlider, CinnabarSeal } = primitives;

  function formatIntegrity(val) {
    if (typeof val === 'number') return `${val}（厂卫实核）`;
    if (val && typeof val.low === 'number') return `风闻 ${val.low}~${val.high}`;
    return '未详';
  }

  // Vector Ink-Plum Blossom Branch SVG (`枯梅朱蕊变法图`)
  function PlumBlossomTreeSvg({ reforms, reformsMeta }) {
    return h(
      'svg',
      {
        viewBox: '0 0 440 220',
        style: {
          width: '100%',
          height: '175px',
          background: 'rgba(245, 238, 224, 0.55)',
          border: '1px solid rgba(74,63,50,0.35)',
          marginBottom: '10px',
        },
        role: 'img',
        'aria-label': '枯梅朱蕊变法国策谱',
      },
      // Gnarled pine-soot ink trunk & branches
      h('path', {
        d: 'M 18 155 Q 52 135 75 120 Q 138 82 205 62 Q 280 54 355 58',
        fill: 'none',
        stroke: '#231D17',
        strokeWidth: 6.5,
        strokeLinecap: 'round',
      }),
      h('path', {
        d: 'M 75 120 Q 145 152 215 168 Q 290 175 365 168',
        fill: 'none',
        stroke: '#2B241D',
        strokeWidth: 5,
        strokeLinecap: 'round',
      }),
      h('path', {
        d: 'M 205 62 Q 275 68 355 58',
        fill: 'none',
        stroke: '#3A3128',
        strokeWidth: 3,
      }),
      reformsMeta.map(rm => {
        const pt = PLUM_NODE_COORDS[rm.id] || { x: 100, y: 100 };
        const st = reforms?.[rm.id] || { unlocked: false, progress: 0 };
        const active = st.unlocked || st.progress > 0;
        const petalFill = st.unlocked ? '#9E221B' : st.progress > 0 ? '#B8954F' : '#8C7E6A';
        return h(
          'g',
          { key: rm.id, transform: `translate(${pt.x}, ${pt.y})` },
          // 5 Plum Petals
          [0, 72, 144, 216, 288].map(deg =>
            h('circle', {
              key: deg,
              cx: Math.round(Math.cos((deg * Math.PI) / 180) * (st.unlocked ? 10 : 7)),
              cy: Math.round(Math.sin((deg * Math.PI) / 180) * (st.unlocked ? 10 : 7)),
              r: st.unlocked ? 7.5 : 5.2,
              fill: petalFill,
              opacity: active ? 0.94 : 0.45,
            })
          ),
          h('circle', { cx: 0, cy: 0, r: 4, fill: st.unlocked ? '#F4DF9E' : '#2C251E' }),
          h(
            'text',
            {
              x: 0,
              y: 28,
              textAnchor: 'middle',
              fill: '#1A1714',
              fontSize: '12',
              fontWeight: st.unlocked ? '700' : '500',
            },
            rm.name
          )
        );
      })
    );
  }

  // Gilt-Bronze Armillary Sphere & Mandate Gauge SVG (`泥金浑天仪天命环`)
  function ArmillaryMandateSvg({ psiLow, psiHigh, prestige, dread }) {
    const psiMid = Math.round((psiLow + psiHigh) / 2);
    const ringColor = psiMid >= 75 ? '#9E221B' : psiMid >= 50 ? '#A86F24' : '#2D5B4E';
    return h(
      'svg',
      {
        viewBox: '0 0 280 170',
        style: { width: '100%', height: '156px' },
        role: 'img',
        'aria-label': '泥金浑天仪天命气数环',
      },
      h('circle', { cx: 140, cy: 85, r: 66, fill: 'none', stroke: '#8E7955', strokeWidth: 2, strokeDasharray: '4 3' }),
      h('ellipse', { cx: 140, cy: 85, rx: 64, ry: 26, fill: 'none', stroke: '#B8954F', strokeWidth: 2 }),
      h('ellipse', {
        cx: 140,
        cy: 85,
        rx: 28,
        ry: 64,
        fill: 'none',
        stroke: 'rgba(58,86,89,0.55)',
        strokeWidth: 1.8,
      }),
      h('circle', {
        cx: 140,
        cy: 85,
        r: 46,
        fill: 'rgba(245,237,221,0.86)',
        stroke: ringColor,
        strokeWidth: 5,
      }),
      h(
        'text',
        { x: 140, y: 78, textAnchor: 'middle', fill: ringColor, fontSize: '19', fontWeight: '700' },
        `PSI ${psiLow}~${psiHigh}`
      ),
      h(
        'text',
        { x: 140, y: 100, textAnchor: 'middle', fill: '#4A4238', fontSize: '11.5' },
        psiMid >= 75 ? '天命倾危·烽烟四起' : psiMid >= 50 ? '阴阳失调·暗流潜涌' : '四海清晏·海晏河清'
      ),
      h('text', { x: 24, y: 26, fill: '#4A4238', fontSize: '11.5' }, `圣望：${prestige}`),
      h('text', { x: 204, y: 26, fill: '#9E221B', fontSize: '11.5' }, `天威：${dread}`)
    );
  }

  // 01: 全屏千里泼墨山河舆图
  function MapWorkspace({ data, busy, onIntent, onNavigate }) {
    return h(
      WoodblockFolio,
      {
        title: '山河一统舆图 · 九州海岸方舆与粮道烽燧',
        runningNote: '右上可切换「山河总览 / 财赋漕脉 / 九边烽燧」三叠图卷，点选省镇直达衙署',
      },
      h(InkEmpireMap, {
        data,
        busy,
        onJumpScreen: screenId => onNavigate(screenId),
        onDredgeCanal: () =>
          onIntent(
            createPlayerIntent('EXECUTE_OPS', {
              ops: [{ type: 'DREDGE_GRAND_CANAL' }],
            })
          ),
        onDispatchSupply: garrisonId =>
          onIntent(
            createPlayerIntent('EXECUTE_OPS', {
              ops: [{ type: 'ALLOCATE_EMERGENCY_SUPPLY', garrisonId }],
            })
          ),
      })
    );
  }

  // 02: 御案批红与御笔拟旨 (Concertina Vermilion-Ruled Memorials + Jinyiwei Secret Whisper Slips)
  function MemorialDeskWorkspace({ data, busy, onIntent, onPreviewFreeform }) {
    const memorials = data.courtView.pendingMemorials || [];
    const [decreeText, setDecreeText] = React.useState('');
    const [previewInfo, setPreviewInfo] = React.useState(null);

    const runPreview = async () => {
      if (!decreeText.trim() || !onPreviewFreeform) return;
      const res = await onPreviewFreeform(decreeText);
      setPreviewInfo(res);
    };

    const submitFreeform = async () => {
      if (!decreeText.trim()) return;
      const ok = await onIntent(createPlayerIntent('FREEFORM_EDICT', { text: decreeText }));
      if (ok !== false) {
        setDecreeText('');
        setPreviewInfo(null);
      }
    };

    return h(
      WoodblockFolio,
      {
        title: '乾清宫御案 · 朱丝栏经折章奏、厂卫密签与御笔亲拟',
        runningNote: `待批紧要章奏 ${memorials.length} 通 · 每月末按天下实况动态递呈奇遇新疏`,
      },
      h(
        'div',
        { className: 'tm-workspace-grid' },
        h(
          'div',
          { className: 'tm-workspace-col' },
          memorials.length === 0
            ? h(
                'div',
                { className: 'tm-scroll-card' },
                h('h3', { className: 'tm-card-title' }, '本月御案章奏俱已朱批下发六科'),
                h(
                  'p',
                  { style: { fontSize: '13px', color: 'var(--tm-ink-sub)', marginTop: '8px', lineHeight: 1.75 } },
                  '陛下可于右侧黄绫草诏亲书特旨，或移驾「金銮颁诏」召三臣当廷辩难；毕事后点击顶栏「推进下月」，百司将按最新朝局呈递新岁急递与奇遇密折。'
                )
              )
            : memorials.map(mem =>
                h(
                  'article',
                  { key: mem.id, className: 'tm-memorial-folio' },
                  h(
                    'div',
                    { className: 'tm-card-head' },
                    h(
                      'div',
                      { style: { display: 'flex', alignItems: 'center', gap: '8px', flexWrap: 'wrap' } },
                      mem.urgency === 'urgent'
                        ? h('span', { className: 'tm-stance-seal' }, '八百里火牌')
                        : null,
                      h('h3', { className: 'tm-card-title' }, mem.title)
                    ),
                    h('span', { className: 'tm-card-meta' }, mem.authorName)
                  ),
                  h('p', { style: { fontSize: '14px', lineHeight: 1.8, margin: '6px 0' } }, mem.excerpt),
                  h('div', { className: 'tm-rescript-quote' }, mem.cabinetDraft),
                  mem.secretWhisper
                    ? h('div', { className: 'tm-whisper-slip' }, `【密折夹签】${mem.secretWhisper}`)
                    : mem.whisperLocked
                      ? h(
                          'div',
                          { className: 'tm-whisper-locked' },
                          '【密签未启】厂卫账册监察度逾 38% 或暗查该奏臣后，可揭破本章背后门户私心。'
                        )
                      : null,
                  h(
                    'div',
                    { style: { display: 'flex', flexDirection: 'column', gap: '7px', marginTop: '10px' } },
                    (mem.options || []).map(opt =>
                      h(
                        'button',
                        {
                          key: opt.id,
                          type: 'button',
                          className: 'tm-btn',
                          style: { textAlign: 'left' },
                          disabled: busy,
                          onClick: () =>
                            onIntent(
                              createPlayerIntent('RESOLVE_MEMORIAL_OPTION', {
                                memorialId: mem.id,
                                optionId: opt.id,
                              })
                            ),
                        },
                        `✒ ${opt.label}`
                      )
                    )
                  )
                )
              )
        ),

        // Right column: Freeform Imperial Brush Edict Workbench
        h(
          'aside',
          { className: 'tm-workspace-col' },
          h(
            'div',
            { className: 'tm-scroll-card' },
            h(
              'div',
              { className: 'tm-card-head' },
              h('h3', { className: 'tm-card-title' }, '黄绫圣旨 · 御笔朱砂亲拟'),
              h(CinnabarSeal, { text: data.meta.sealText || '钦文之玺', size: 42 })
            ),
            h(
              'p',
              { style: { fontSize: '12px', color: 'var(--tm-ink-sub)', lineHeight: 1.7, margin: '0 0 8px' } },
              '支持自然文言与白话直拟圣旨（如：「突击清查太仓账目」「挑浚京杭运河」「招抚流民归农」「裁抑宗禄」「开文华殿经筵」「与塞外议和休兵」「发内帑二十万两」）。'
            ),
            h('textarea', {
              className: 'tm-brush-textarea',
              value: decreeText,
              maxLength: 400,
              disabled: busy,
              placeholder: '钦此拟旨：着北镇抚司突击核对黄册，挑浚京杭运河，并开仓招抚流民归农…',
              onChange: e => setDecreeText(e.target.value),
            }),
            h(
              'div',
              { style: { display: 'flex', gap: '8px', marginTop: '10px', flexWrap: 'wrap' } },
              onPreviewFreeform
                ? h(
                    'button',
                    {
                      type: 'button',
                      className: 'tm-btn',
                      disabled: busy || !decreeText.trim(),
                      onClick: runPreview,
                    },
                    '六科可行性预核'
                  )
                : null,
              h(
                'button',
                {
                  type: 'button',
                  className: 'tm-btn tm-btn-cinnabar',
                  disabled: busy || !decreeText.trim(),
                  onClick: submitFreeform,
                },
                '钤盖御宝 · 颁降圣旨'
              )
            ),
            previewInfo
              ? h(
                  'div',
                  { className: 'tm-receipt-box' },
                  h('strong', null, '六科给事中预核回执：'),
                  (previewInfo.receipts || []).map((r, i) =>
                    h(
                      'div',
                      {
                        key: i,
                        style: {
                          marginTop: '4px',
                          color: r.status === 'rejected' ? 'var(--tm-cinnabar)' : 'var(--tm-ink)',
                        },
                      },
                      `• [${r.status === 'feasible' ? '准行' : '封驳'}] ${r.summary || r.reason}`
                    )
                  )
                )
              : null
          )
        )
      )
    );
  }

  // 03: 奉天殿·内阁六部水墨官制谱
  function CourtScrollWorkspace({ data, busy, onIntent }) {
    const offices = data.frameworkMeta?.offices || [];
    const ministers = Object.values(data.courtView.ministers || {});
    const [selectedMinisterId, setSelectedMinisterId] = React.useState(ministers[0]?.id || '');
    const [targetOffice, setTargetOffice] = React.useState(offices[0]?.id || 'grand_secretary');
    const selected = data.courtView.ministers?.[selectedMinisterId] || ministers[0];
    const hasActiveHook = selected && selected.hookStrength !== 'none' && !selected.hookConsumed;

    return h(
      WoodblockFolio,
      {
        title: '奉天殿 · 内阁六部与都察厂卫官制清册',
        runningNote: `内阁/司礼权衡刻度：${data.courtView.cabinetVsEunuchBalance} / 100 · 握有把柄可抄没充饷或留中收其死力`,
      },
      h(
        'div',
        { className: 'tm-workspace-grid' },
        h(
          'div',
          { className: 'tm-workspace-col' },
          h(
            'div',
            { className: 'tm-scroll-card' },
            h(
              'div',
              { className: 'tm-card-head' },
              h('h3', { className: 'tm-card-title' }, '九卿中枢现职班底'),
              h('span', { className: 'tm-card-meta' }, '一人一职 · 铨叙唯一守恒')
            ),
            offices.map(off => {
              const holderId = data.courtView.offices[off.id];
              const holder = holderId ? data.courtView.ministers[holderId] : null;
              return h(
                'div',
                {
                  key: off.id,
                  style: {
                    display: 'flex',
                    justifyContent: 'space-between',
                    alignItems: 'center',
                    padding: '7px 0',
                    borderBottom: '1px dashed rgba(74,63,50,0.28)',
                    fontSize: '13px',
                  },
                },
                h('strong', null, `【${off.title}】`),
                holder
                  ? h(
                      'button',
                      {
                        type: 'button',
                        className: 'tm-btn',
                        onClick: () => setSelectedMinisterId(holder.id),
                      },
                      `${holder.name}（${holder.factionName} · 政才 ${holder.governance}${holder.blackmailed ? ' · 畏威效死' : ''}）`
                    )
                  : h('span', { style: { color: 'var(--tm-cinnabar)' } }, '员缺待补')
              );
            })
          ),
          h(
            'div',
            { className: 'tm-scroll-card' },
            h(
              'div',
              { className: 'tm-card-head' },
              h('h3', { className: 'tm-card-title' }, '在朝群臣与闲住勋戚名录'),
              h('span', { className: 'tm-card-meta' }, `共 ${ministers.length} 员`)
            ),
            h(
              'div',
              { style: { display: 'flex', flexWrap: 'wrap', gap: '8px' } },
              ministers.map(m =>
                h(
                  'button',
                  {
                    key: m.id,
                    type: 'button',
                    className: 'tm-btn ' + (selected?.id === m.id ? 'tm-btn-cinnabar' : ''),
                    onClick: () => setSelectedMinisterId(m.id),
                  },
                  `${m.name} · ${m.officeTitle}`
                )
              )
            )
          )
        ),

        selected
          ? h(
              'aside',
              { className: 'tm-workspace-col' },
              h(
                'div',
                { className: 'tm-scroll-card' },
                h(
                  'div',
                  { className: 'tm-card-head' },
                  h('h3', { className: 'tm-card-title' }, `${selected.name} · 吏部考功履历`),
                  h('span', { className: 'tm-card-meta' }, selected.factionName)
                ),
                selected.blackmailed
                  ? h('div', { className: 'tm-whisper-slip' }, '【黑档握柄】该臣阴私留中御前，承办诏旨执行率额外 +16%。')
                  : null,
                selected.bio ? h('p', { style: { fontSize: '13px', lineHeight: 1.7 } }, selected.bio) : null,
                h(InkStrokeBar, { label: '治事政才', value: selected.governance }),
                h(InkStrokeBar, { label: '朝野清望', value: selected.prestige }),
                h(
                  'div',
                  { style: { fontSize: '13px', lineHeight: 1.85, marginTop: '8px' } },
                  h('div', null, `清廉操守：${formatIntegrity(selected.integrityPerceived)}`),
                  h(
                    'div',
                    null,
                    `君臣忠悃：${selected.loyaltyKnown !== null ? `${selected.loyaltyKnown}（厂卫实核）` : '深藏莫测（需锦衣卫暗查）'}`
                  ),
                  h(
                    'div',
                    null,
                    `北镇抚司把柄：${
                      selected.hookConsumed
                        ? '旧档已结案核销'
                        : selected.hookStrength === 'strong'
                          ? '贪墨铁证（可抄家得银28万两或留中敲打）'
                          : selected.hookStrength === 'weak'
                            ? '私受风闻（可抄没11万两或留中敲打）'
                            : '暂无把柄'
                    }`
                  )
                ),
                hasActiveHook
                  ? h(
                      'div',
                      { style: { display: 'flex', gap: '8px', flexWrap: 'wrap', marginTop: '10px' } },
                      h(
                        'button',
                        {
                          type: 'button',
                          className: 'tm-btn tm-btn-gold',
                          disabled: busy,
                          onClick: () =>
                            onIntent(
                              createPlayerIntent('EXECUTE_OPS', {
                                ops: [
                                  { type: 'CONFISCATE_ILLICIT_ESTATE', ministerId: selected.id },
                                  { type: 'CONSUME_MINISTER_HOOK', ministerId: selected.id },
                                ],
                              })
                            ),
                        },
                        '籍没私庄充饷'
                      ),
                      h(
                        'button',
                        {
                          type: 'button',
                          className: 'tm-btn tm-btn-cinnabar',
                          disabled: busy,
                          onClick: () =>
                            onIntent(
                              createPlayerIntent('EXECUTE_OPS', {
                                ops: [
                                  { type: 'BLACKMAIL_MINISTER', ministerId: selected.id },
                                  { type: 'CONSUME_MINISTER_HOOK', ministerId: selected.id },
                                ],
                              })
                            ),
                        },
                        '留中握柄敲打（忠悃暴涨）'
                      )
                    )
                  : null,
                h('hr', { style: { border: 0, borderTop: '1px solid rgba(74,63,50,0.3)', margin: '12px 0' } }),
                h(
                  'div',
                  { style: { display: 'flex', gap: '8px', alignItems: 'center', marginBottom: '10px' } },
                  h(
                    'select',
                    {
                      value: targetOffice,
                      onChange: e => setTargetOffice(e.target.value),
                      style: { flex: 1, padding: '6px', background: '#F3EBDC', border: '1px solid #594B3A', fontFamily: 'inherit' },
                    },
                    offices.map(o => h('option', { key: o.id, value: o.id }, o.title))
                  ),
                  h(
                    'button',
                    {
                      type: 'button',
                      className: 'tm-btn tm-btn-gold',
                      disabled: busy,
                      onClick: () =>
                        onIntent(
                          createPlayerIntent('EXECUTE_OPS', {
                            ops: [{ type: 'APPOINT_OFFICE', ministerId: selected.id, officeId: targetOffice }],
                          })
                        ),
                    },
                    '诏授此职'
                  )
                ),
                h(
                  'div',
                  { style: { display: 'flex', gap: '8px', flexWrap: 'wrap' } },
                  h(
                    'button',
                    {
                      type: 'button',
                      className: 'tm-btn',
                      disabled: busy,
                      onClick: () =>
                        onIntent(
                          createPlayerIntent('EXECUTE_OPS', {
                            ops: [{ type: 'PUNISH_MINISTER', ministerId: selected.id, severity: 'reprimanded' }],
                          })
                        ),
                    },
                    '严旨申饬'
                  ),
                  h(
                    'button',
                    {
                      type: 'button',
                      className: 'tm-btn',
                      disabled: busy,
                      onClick: () =>
                        onIntent(
                          createPlayerIntent('EXECUTE_OPS', {
                            ops: [{ type: 'PUNISH_MINISTER', ministerId: selected.id, severity: 'dismissed' }],
                          })
                        ),
                    },
                    '削籍革职'
                  ),
                  h(
                    'button',
                    {
                      type: 'button',
                      className: 'tm-btn tm-btn-cinnabar',
                      disabled: busy,
                      onClick: () =>
                        onIntent(
                          createPlayerIntent('EXECUTE_OPS', {
                            ops: [{ type: 'PUNISH_MINISTER', ministerId: selected.id, severity: 'imprisoned' }],
                          })
                        ),
                    },
                    '拿送诏狱（牵动同宗外戚）'
                  )
                )
              )
            )
          : null
      )
    );
  }

  // 04: 金銮廷议·三立轴AI群臣争鸣与黄绫颁诏台
  function CourtDebateWorkspace({ data, busy, onIntent }) {
    const factions = Object.values(data.courtView.factions || {});
    const queued = data.courtView.queuedEdicts || [];
    const activeDebate = data.courtView.activeDebate;
    const topics = data.debateTopics || [];
    const ministers = Object.values(data.courtView.ministers || {}).filter(m => m.officeId);

    const [debateInput, setDebateInput] = React.useState(topics[0]?.prompt || '太仓空虚而九边欠饷，当何以筹措定策？');
    const [edictTitle, setEdictTitle] = React.useState('严核天下钱粮考成诏');
    const [handlerId, setHandlerId] = React.useState(ministers[0]?.id || '');
    const [stance, setStance] = React.useState('endorse');

    return h(
      WoodblockFolio,
      {
        title: '皇极门金銮廷议 · 三臣立轴争鸣与黄绫颁诏台',
        runningNote: '钦定议题宣召三方重臣当廷辩难，立呈三道可执行圣裁方案（支持 AI 实时推演与离线古风合成）',
      },
      h(
        'div',
        { className: 'tm-workspace-grid' },
        h(
          'div',
          { className: 'tm-workspace-col' },
          // AI Three-Minister Court Debate Arena
          h(
            'div',
            { className: 'tm-scroll-card' },
            h(
              'div',
              { className: 'tm-card-head' },
              h('h3', { className: 'tm-card-title' }, '金銮廷议 · 群臣唇枪舌剑争鸣'),
              h('span', { className: 'tm-card-meta' }, '三方党派立场碰撞')
            ),
            h(
              'div',
              { style: { display: 'flex', gap: '6px', flexWrap: 'wrap', marginBottom: '8px' } },
              topics.map(tp =>
                h(
                  'button',
                  {
                    key: tp.id,
                    type: 'button',
                    className: 'tm-btn',
                    disabled: busy,
                    onClick: () => {
                      setDebateInput(tp.prompt);
                      onIntent(createPlayerIntent('CONVENE_COURT_DEBATE', { topic: tp.prompt }));
                    },
                  },
                  `📜 ${tp.title}`
                )
              )
            ),
            h(
              'div',
              { style: { display: 'flex', gap: '8px' } },
              h('input', {
                value: debateInput,
                disabled: busy,
                onChange: e => setDebateInput(e.target.value),
                placeholder: '钦定任意朝堂辩题…',
                style: { flex: 1, padding: '7px 10px', background: '#F3EBDC', border: '1px solid #594B3A', fontFamily: 'inherit' },
              }),
              h(
                'button',
                {
                  type: 'button',
                  className: 'tm-btn tm-btn-cinnabar',
                  disabled: busy || !debateInput.trim(),
                  onClick: () => onIntent(createPlayerIntent('CONVENE_COURT_DEBATE', { topic: debateInput })),
                },
                busy ? '百官争鸣中…' : '鸣鞭开议'
              )
            ),

            activeDebate
              ? h(
                  React.Fragment,
                  null,
                  h(
                    'div',
                    { className: 'tm-debate-scrolls' },
                    (activeDebate.speeches || []).map((sp, idx) =>
                      h(
                        'article',
                        { key: idx, className: 'tm-hanging-scroll' },
                        h('span', { className: 'tm-stance-seal' }, sp.stance || '廷议奏对'),
                        h('strong', { style: { fontSize: '14px' } }, `${sp.speaker} · ${sp.officeTitle || ''}`),
                        h('small', { style: { color: 'var(--tm-ink-muted)' } }, `${sp.factionName || ''} · ${sp.emotion || '激昂'}`),
                        h('p', { style: { fontSize: '13px', lineHeight: 1.72, margin: '4px 0 0' } }, `「${sp.text}」`)
                      )
                    )
                  ),
                  h(
                    'div',
                    { style: { display: 'flex', flexDirection: 'column', gap: '7px', marginTop: '8px' } },
                    (activeDebate.rulings || []).map(rl =>
                      h(
                        'button',
                        {
                          key: rl.id,
                          type: 'button',
                          className: 'tm-btn tm-btn-gold',
                          style: { textAlign: 'left' },
                          disabled: busy || !Array.isArray(rl.ops) || rl.ops.length === 0,
                          onClick: () =>
                            onIntent(
                              createPlayerIntent('EXECUTE_OPS', {
                                ops: rl.ops,
                              })
                            ),
                        },
                        `【钦定圣裁】${rl.label}`
                      )
                    )
                  )
                )
              : h(
                  'p',
                  { style: { fontSize: '13px', color: 'var(--tm-ink-muted)', marginTop: '10px' } },
                  '点选上方任一紧要议题或亲书辩题点击「鸣鞭开议」，内阁、部院与司礼重臣将即刻分立三轴展开辩难。'
                )
          )
        ),

        h(
          'aside',
          { className: 'tm-workspace-col' },
          h(
            'div',
            { className: 'tm-scroll-card' },
            h(
              'div',
              { className: 'tm-card-head' },
              h('h3', { className: 'tm-card-title' }, '朝堂诸党声势消长'),
              h('span', { className: 'tm-card-meta' }, '门户势力')
            ),
            factions.map(f =>
              h(
                'div',
                { key: f.id, style: { marginBottom: '7px' } },
                h(InkStrokeBar, { label: f.name, value: f.power })
              )
            )
          ),
          h(
            'div',
            { className: 'tm-scroll-card' },
            h(
              'div',
              { className: 'tm-card-head' },
              h('h3', { className: 'tm-card-title' }, '钦命堂官挂号督办诏书'),
              h('span', { className: 'tm-card-meta' }, `待奉行 ${queued.length} 道`)
            ),
            h(
              'div',
              { className: 'tm-field', style: { marginBottom: '8px' } },
              h('label', null, '诏令名目'),
              h('input', { value: edictTitle, onChange: e => setEdictTitle(e.target.value) })
            ),
            h(
              'div',
              { className: 'tm-field', style: { marginBottom: '8px' } },
              h('label', null, '承办九卿堂官'),
              h(
                'select',
                { value: handlerId, onChange: e => setHandlerId(e.target.value) },
                ministers.map(m => h('option', { key: m.id, value: m.id }, `${m.name}（${m.officeTitle} · 政才${m.governance}）`))
              )
            ),
            h(
              'div',
              { className: 'tm-field', style: { marginBottom: '10px' } },
              h('label', null, '内阁票拟态度'),
              h(
                'select',
                { value: stance, onChange: e => setStance(e.target.value) },
                h('option', { value: 'endorse' }, '内阁附议票拟（执行率 +10%）'),
                h('option', { value: 'neutral' }, '中旨径下（不经阁臣加权）'),
                h('option', { value: 'oppose' }, '力排阁臣封驳强发（执行率 -15%）')
              )
            ),
            h(
              'button',
              {
                type: 'button',
                className: 'tm-btn tm-btn-cinnabar',
                style: { width: '100%' },
                disabled: busy || !edictTitle.trim(),
                onClick: () =>
                  onIntent(
                    createPlayerIntent('EXECUTE_OPS', {
                      ops: [
                        {
                          type: 'QUEUE_EDICT',
                          title: edictTitle,
                          handlerId,
                          cabinetStance: stance,
                        },
                      ],
                    })
                  ),
              },
              '发交六科廊 · 挂号督办'
            ),
            queued.map(ed =>
              h(
                'div',
                { key: ed.id, className: 'tm-rescript-quote', style: { fontSize: '13px', marginTop: '8px' } },
                `《${ed.title}》 · ${ed.handlerName}奉行 · 预计成数 ${Math.round((ed.expectedExecRate || 0.75) * 100)}%`
              )
            )
          )
        )
      )
    );
  }

  // 05: 变法国策·枯梅朱蕊长卷与算珠户部双账
  function PlumReformWorkspace({ data, busy, onIntent }) {
    const fis = data.fiscalView;
    const reformsMeta = data.frameworkMeta?.reforms || [];

    const commitLever = (lever, value) =>
      onIntent(
        createPlayerIntent('EXECUTE_OPS', {
          ops: [{ type: 'ADJUST_FISCAL_LEVER', lever, value }],
        })
      );

    return h(
      WoodblockFolio,
      {
        title: '户部度支 · 明暗双账算盘与水墨枯梅变法长卷',
        runningNote: '贪腐未清则户部奏报多虚饰，重开考成与厂卫清查方可烛照太仓实银',
      },
      h(
        'div',
        { className: 'tm-workspace-grid' },
        h(
          'div',
          { className: 'tm-workspace-col' },
          h(
            'div',
            { className: 'tm-scroll-card' },
            h(
              'div',
              { className: 'tm-card-head' },
              h('h3', { className: 'tm-card-title' }, '太仓明暗双账与内帑拨付'),
              h('span', { className: 'tm-card-meta' }, `贪墨风闻：${fis.corruptionPerceived.low}~${fis.corruptionPerceived.high}`)
            ),
            h(
              'div',
              { style: { display: 'grid', gridTemplateColumns: 'repeat(2, minmax(0,1fr))', gap: '10px', fontSize: '13px', marginBottom: '12px' } },
              h('div', null, h('div', { style: { color: 'var(--tm-ink-muted)' } }, '户部堂官奏报太仓银'), h('strong', { style: { fontSize: '17px' } }, formatSilverWan(fis.treasuryReported))),
              h('div', null, h('div', { style: { color: 'var(--tm-ink-muted)' } }, '厂卫暗核真实太仓区间'), h('strong', { style: { fontSize: '17px', color: 'var(--tm-cinnabar)' } }, formatRumorSilver(fis.treasuryAuditedEstimate))),
              h('div', null, h('div', { style: { color: 'var(--tm-ink-muted)' } }, '司礼监掌管御用内帑'), h('strong', { style: { fontSize: '17px' } }, formatSilverWan(fis.innerTreasury))),
              h('div', null, h('div', { style: { color: 'var(--tm-ink-muted)' } }, '九边及京营积欠饷银'), h('strong', { style: { fontSize: '17px', color: fis.arrearsReported > 0 ? 'var(--tm-cinnabar)' : undefined } }, formatSilverWan(fis.arrearsReported)))
            ),
            h(
              'button',
              {
                type: 'button',
                className: 'tm-btn tm-btn-gold',
                disabled: busy || fis.innerTreasury < 100000,
                onClick: () =>
                  onIntent(
                    createPlayerIntent('EXECUTE_OPS', {
                      ops: [{ type: 'TRANSFER_INNER_TREASURY', amount: Math.min(200000, fis.innerTreasury) }],
                    })
                  ),
              },
              '发内帑银二十万两充入太仓（优先清偿欠饷）'
            )
          ),

          h(
            'div',
            { className: 'tm-scroll-card' },
            h(
              'div',
              { className: 'tm-card-head' },
              h('h3', { className: 'tm-card-title' }, '紫檀算珠 · 四大度支拨杆'),
              h('span', { className: 'tm-card-meta' }, '拨珠定额于每月末结算生效')
            ),
            h(AbacusSlider, {
              label: '夏秋田赋征科率',
              value: fis.levers.landTaxRate,
              hint: '高于 65 驱良民为流寇；低于 45 配合赈恤可令流民自动归农',
              disabled: busy,
              onCommit: v => commitLever('landTaxRate', v),
            }),
            h(AbacusSlider, {
              label: '九边军饷支放成数',
              value: fis.levers.frontierStipendRate,
              hint: '足额支饷可消弭边军哗变隐患',
              disabled: busy,
              onCommit: v => commitLever('frontierStipendRate', v),
            }),
            h(AbacusSlider, {
              label: '常平赈灾抚恤度支',
              value: fis.levers.reliefBudget,
              hint: '提高抚恤可化盗为民、平抑天下动荡 PSI',
              disabled: busy,
              onCommit: v => commitLever('reliefBudget', v),
            }),
            h(AbacusSlider, {
              label: '厂卫缇骑缉事经费',
              value: fis.levers.espionageBudget,
              hint: '提高账册暗核覆盖率，加速把柄搜证并解锁奏折密签',
              disabled: busy,
              onCommit: v => commitLever('espionageBudget', v),
            })
          )
        ),

        // Vector Plum-Blossom Reform Tree
        h(
          'aside',
          { className: 'tm-workspace-col' },
          h(
            'div',
            { className: 'tm-scroll-card' },
            h(
              'div',
              { className: 'tm-card-head' },
              h('h3', { className: 'tm-card-title' }, '寒梅吐蕊 · 祖制变法国策树'),
              h('span', { className: 'tm-card-meta' }, `开局耗银 ${formatSilverWan(fis.reformLaunchCost)}`)
            ),
            h(PlumBlossomTreeSvg, { reforms: fis.reforms, reformsMeta }),
            reformsMeta.map(rm => {
              const st = fis.reforms?.[rm.id] || { unlocked: false, progress: 0 };
              const prereqsMet = (rm.prereqs || []).every(p => fis.reforms?.[p]?.unlocked);
              return h(
                'div',
                {
                  key: rm.id,
                  style: {
                    padding: '9px 0',
                    borderBottom: '1px dashed rgba(74,63,50,0.3)',
                  },
                },
                h(
                  'div',
                  { style: { display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: '6px' } },
                  h('strong', null, `✿ 《${rm.name}》`),
                  st.unlocked
                    ? h('span', { style: { color: '#2E5E4E', fontWeight: 700, fontSize: '12px' } }, '【朱梅盛放 · 已成祖制】')
                    : st.progress > 0
                      ? h('span', { style: { color: 'var(--tm-cinnabar)', fontSize: '12px' } }, `推行中 ${st.progress}%`)
                      : h(
                          'button',
                          {
                            type: 'button',
                            className: 'tm-btn tm-btn-cinnabar',
                            disabled: busy || !prereqsMet,
                            onClick: () =>
                              onIntent(
                                createPlayerIntent('EXECUTE_OPS', {
                                  ops: [{ type: 'START_REFORM', reformId: rm.id }],
                                })
                              ),
                          },
                          prereqsMet ? '颁诏开局' : '前置未成'
                        )
                ),
                h(InkStrokeBar, {
                  label: '国策进度',
                  value: st.unlocked ? 100 : st.progress,
                  tone: st.unlocked ? 'cinnabar' : 'ink',
                  suffix: '%',
                })
              );
            })
          )
        )
      )
    );
  }

  // 06: 厂卫暗网·黑金拓片京师与竹简绝密档
  function JinyiweiWorkspace({ data, busy, onIntent }) {
    const esp = data.espionageView;
    const ministers = Object.values(data.courtView.ministers || {});

    return h(
      WoodblockFolio,
      {
        title: '锦衣卫北镇抚司 · 京师密网、突击核账与把柄操弄',
        runningNote: `在京缇骑暗桩：已派 ${esp.agentsActive} / 总计 ${esp.agentsTotal} · 账册暗核覆盖率 ${Math.round(esp.auditCoverage * 100)}%`,
        headerExtra: h(
          'button',
          {
            type: 'button',
            className: 'tm-btn tm-btn-gold',
            disabled: busy || esp.agentsActive >= esp.agentsTotal || esp.auditCoverage >= 0.95,
            onClick: () =>
              onIntent(
                createPlayerIntent('EXECUTE_OPS', {
                  ops: [{ type: 'TIGHTEN_AUDIT_SWEEP' }],
                })
              ),
          },
          '会同六科 · 突击清查太仓黄册 (+22% 透明)'
        ),
      },
      h(
        'div',
        { className: 'tm-workspace-grid' },
        h(
          'div',
          { className: 'tm-workspace-col' },
          h(
            'div',
            { className: 'tm-scroll-card dark-rubbing' },
            h(
              'div',
              { className: 'tm-card-head' },
              h('h3', { className: 'tm-card-title' }, '北镇抚司现行侦办暗档'),
              h('span', { className: 'tm-card-meta' }, '月终按厂卫经费推进侦缉进度')
            ),
            (esp.missions || []).length === 0
              ? h('p', { style: { fontSize: '13px', color: '#BBAE95' } }, '目下诏狱尚无在办新案。请自右侧点选重臣密遣缇骑，或突击清查太仓黄册以揭破奏折密签。')
              : esp.missions.map((ms, idx) => {
                  const target = data.courtView.ministers[ms.targetMinisterId];
                  return h(
                    'div',
                    { key: idx, style: { marginBottom: '10px' } },
                    h('div', { style: { fontSize: '13px', marginBottom: '4px' } }, `暗桩盯梢：${target?.name || ms.targetMinisterId}（${target?.officeTitle || ''}）`),
                    h(InkStrokeBar, { label: '搜证进度', value: ms.progress, tone: 'cinnabar', suffix: '%' })
                  );
                })
          ),
          h(
            'div',
            { className: 'tm-scroll-card' },
            h(
              'div',
              { className: 'tm-card-head' },
              h('h3', { className: 'tm-card-title' }, '北镇抚司黑档库 · 抄没与敲打'),
              h('span', { className: 'tm-card-meta' }, '铁证可抄没28万两或留中收其死力')
            ),
            Object.keys(esp.hooks || {}).length === 0
              ? h('p', { style: { fontSize: '13px', color: 'var(--tm-ink-muted)' } }, '尚未查获百官铁证把柄。')
              : Object.entries(esp.hooks).map(([mId, hk]) => {
                  const m = data.courtView.ministers[mId];
                  return h(
                    'div',
                    { key: mId, className: 'tm-rescript-quote', style: { display: 'flex', justifyContent: 'space-between', alignItems: 'center', flexWrap: 'wrap', gap: '8px' } },
                    h(
                      'span',
                      null,
                      `${m?.name || mId}：忠悃 ${m?.loyaltyKnown ?? '—'} · 【${hk.strength === 'strong' ? '贪墨铁证' : '私受风闻'}】${hk.consumed ? '（已结案）' : ''}`
                    ),
                    !hk.consumed
                      ? h(
                          'span',
                          { style: { display: 'flex', gap: '6px' } },
                          h(
                            'button',
                            {
                              type: 'button',
                              className: 'tm-btn tm-btn-gold',
                              disabled: busy,
                              onClick: () =>
                                onIntent(
                                  createPlayerIntent('EXECUTE_OPS', {
                                    ops: [
                                      { type: 'CONFISCATE_ILLICIT_ESTATE', ministerId: mId },
                                      { type: 'CONSUME_MINISTER_HOOK', ministerId: mId },
                                    ],
                                  })
                                ),
                            },
                            '抄没充饷'
                          ),
                          h(
                            'button',
                            {
                              type: 'button',
                              className: 'tm-btn tm-btn-cinnabar',
                              disabled: busy,
                              onClick: () =>
                                onIntent(
                                  createPlayerIntent('EXECUTE_OPS', {
                                    ops: [
                                      { type: 'BLACKMAIL_MINISTER', ministerId: mId },
                                      { type: 'CONSUME_MINISTER_HOOK', ministerId: mId },
                                    ],
                                  })
                                ),
                            },
                            '留中敲打'
                          )
                        )
                      : null
                  );
                })
          )
        ),

        h(
          'aside',
          { className: 'tm-workspace-col' },
          h(
            'div',
            { className: 'tm-scroll-card' },
            h(
              'div',
              { className: 'tm-card-head' },
              h('h3', { className: 'tm-card-title' }, '密遣缇骑 · 立案侦缉'),
              h('span', { className: 'tm-card-meta' }, `余闲暗桩 ${Math.max(0, esp.agentsTotal - esp.agentsActive)} 名`)
            ),
            ministers.map(m => {
              const hooked = Boolean(esp.hooks?.[m.id]?.investigated);
              const inFlight = (esp.missions || []).some(ms => ms.targetMinisterId === m.id);
              return h(
                'div',
                {
                  key: m.id,
                  style: {
                    display: 'flex',
                    justifyContent: 'space-between',
                    alignItems: 'center',
                    padding: '6px 0',
                    borderBottom: '1px dashed rgba(74,63,50,0.25)',
                    fontSize: '13px',
                  },
                },
                h('span', null, `${m.name}（${m.officeTitle}）`),
                h(
                  'button',
                  {
                    type: 'button',
                    className: 'tm-btn ' + (!hooked && !inFlight ? 'tm-btn-cinnabar' : ''),
                    disabled: busy || hooked || inFlight || esp.agentsActive >= esp.agentsTotal,
                    onClick: () =>
                      onIntent(
                        createPlayerIntent('EXECUTE_OPS', {
                          ops: [{ type: 'DISPATCH_JINYIWEI_INVESTIGATION', targetMinisterId: m.id }],
                        })
                      ),
                  },
                  hooked ? '已掌底牌' : inFlight ? '侦缉中' : '密遣暗查'
                )
              );
            })
          )
        )
      )
    );
  }

  // 07: 暖阁召对·飞白泼墨光影舞台 (Persona Memory + One-Click Secret Counsel Cards!)
  function StageAudienceWorkspace({ data, busy, onIntent }) {
    const ministers = Object.values(data.courtView.ministers || {});
    const consorts = Object.values(data.haremView.consorts || {});
    const [subjectKind, setSubjectKind] = React.useState('minister');
    const [subjectId, setSubjectId] = React.useState(ministers[0]?.id || '');
    const [promptText, setPromptText] = React.useState('');

    const pool = subjectKind === 'consort' ? consorts : ministers;
    const activeId = pool.some(p => p.id === subjectId) ? subjectId : pool[0]?.id || '';
    const lines = data.chronicleView.audienceLines || [];

    const sendSpeak = async () => {
      if (!promptText.trim() || !activeId) return;
      const ok = await onIntent(
        createPlayerIntent('AUDIENCE_SPEAK', {
          subjectKind,
          subjectId: activeId,
          text: promptText,
        })
      );
      if (ok !== false) setPromptText('');
    };

    return h(
      WoodblockFolio,
      {
        title: '文华殿暖阁 · 独对臣妃、外戚记忆与密献方略',
        runningNote: '大臣与后妃随前朝奖惩实时变换态度，并呈递可一键钤印采纳之密策',
      },
      h(
        'div',
        { className: 'tm-workspace-grid' },
        h(
          'div',
          { className: 'tm-workspace-col' },
          h(
            'div',
            { className: 'tm-scroll-card', style: { flex: 1, maxHeight: '375px', overflowY: 'auto' } },
            h(
              'div',
              { className: 'tm-card-head' },
              h('h3', { className: 'tm-card-title' }, '暖阁起居注 · 奏对语录'),
              h('span', { className: 'tm-card-meta' }, `共 ${lines.length} 节`)
            ),
            lines.map(ln =>
              h(
                'div',
                {
                  key: ln.id,
                  style: {
                    padding: '8px 10px',
                    marginBottom: '9px',
                    borderLeft: ln.speaker ? '3px solid var(--tm-cinnabar)' : '3px solid var(--tm-celadon)',
                    background: 'rgba(255,250,240,0.48)',
                    fontSize: '14px',
                    lineHeight: 1.75,
                  },
                },
                ln.speaker
                  ? h('strong', { style: { display: 'block', color: 'var(--tm-cinnabar)' } }, `${ln.speaker} ${ln.emotion ? `（${ln.emotion}）` : ''}`)
                  : null,
                h('div', null, ln.text),
                ln.suggestion && Array.isArray(ln.suggestion.ops)
                  ? h(
                      'button',
                      {
                        type: 'button',
                        className: 'tm-btn tm-btn-gold',
                        style: { marginTop: '7px', fontSize: '12px' },
                        disabled: busy,
                        onClick: () =>
                          onIntent(
                            createPlayerIntent('EXECUTE_OPS', {
                              ops: ln.suggestion.ops,
                            })
                          ),
                      },
                      `✒ ${ln.suggestion.label}`
                    )
                  : null
              )
            )
          ),
          h(
            'div',
            { className: 'tm-scroll-card' },
            h('textarea', {
              className: 'tm-brush-textarea',
              value: promptText,
              disabled: busy,
              placeholder: '天子垂询：今太仓支绌、边警频仍，卿有何密策上陈？',
              onChange: e => setPromptText(e.target.value),
            }),
            h(
              'div',
              { style: { display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginTop: '8px', gap: '8px', flexWrap: 'wrap' } },
              h(
                'div',
                { style: { display: 'flex', gap: '6px' } },
                ['今岁钱粮何以破局？', '九边防务可堪固守否？', '宫中与外家近日安否？'].map(q =>
                  h(
                    'button',
                    {
                      key: q,
                      type: 'button',
                      className: 'tm-btn',
                      style: { fontSize: '12px', padding: '4px 8px' },
                      onClick: () => setPromptText(q),
                    },
                    q
                  )
                )
              ),
              h(
                'button',
                {
                  type: 'button',
                  className: 'tm-btn tm-btn-cinnabar',
                  disabled: busy || !promptText.trim(),
                  onClick: sendSpeak,
                },
                busy ? '臣妃奏对中…' : '宣召垂询'
              )
            )
          )
        ),

        h(
          'aside',
          { className: 'tm-workspace-col' },
          h(
            'div',
            { className: 'tm-scroll-card' },
            h(
              'div',
              { className: 'tm-card-head' },
              h('h3', { className: 'tm-card-title' }, '绿头签 · 择定宣召臣妃'),
              h('span', { className: 'tm-card-meta' }, '局部视野隔离')
            ),
            h(
              'div',
              { style: { display: 'flex', gap: '8px', marginBottom: '10px' } },
              h(
                'button',
                {
                  type: 'button',
                  className: 'tm-btn ' + (subjectKind === 'minister' ? 'tm-btn-cinnabar' : ''),
                  onClick: () => {
                    setSubjectKind('minister');
                    setSubjectId(ministers[0]?.id || '');
                  },
                },
                '前朝臣工'
              ),
              h(
                'button',
                {
                  type: 'button',
                  className: 'tm-btn ' + (subjectKind === 'consort' ? 'tm-btn-cinnabar' : ''),
                  onClick: () => {
                    setSubjectKind('consort');
                    setSubjectId(consorts[0]?.id || '');
                  },
                },
                '内廷六宫'
              )
            ),
            h(
              'div',
              { style: { display: 'flex', flexDirection: 'column', gap: '6px' } },
              pool.map(item =>
                h(
                  'button',
                  {
                    key: item.id,
                    type: 'button',
                    className: 'tm-btn ' + (activeId === item.id ? 'tm-btn-gold' : ''),
                    style: { textAlign: 'left' },
                    onClick: () => setSubjectId(item.id),
                  },
                  `${item.name} · ${item.officeTitle || item.title || ''}`
                )
              )
            )
          )
        )
      )
    );
  }

  // 08: 坤宁宫雪夜·工笔后宫与玉牒长卷
  function HaremJadeWorkspace({ data, busy, onIntent }) {
    const harem = data.haremView;
    const consorts = Object.values(harem.consorts || {});
    const ministers = Object.values(data.courtView.ministers || {});

    return h(
      WoodblockFolio,
      {
        title: '坤宁宫 · 六宫位份、东宫经筵与宗藩裁禄博弈',
        runningNote: '前朝惩处或抄没同宗外戚实时牵动宫闱恩怨；裁抑宗藩冗禄可永减太仓岁出黑洞',
      },
      h(
        'div',
        { className: 'tm-workspace-grid' },
        h(
          'div',
          { className: 'tm-workspace-col' },
          consorts.map(c => {
            const kinMinisters = ministers.filter(m => m.clanId && m.clanId === c.clanId);
            return h(
              'article',
              { key: c.id, className: 'tm-scroll-card' },
              h(
                'div',
                { className: 'tm-card-head' },
                h('h3', { className: 'tm-card-title' }, `${c.name}（${c.title || c.rankId}）`),
                h(
                  'span',
                  { className: 'tm-card-meta' },
                  kinMinisters.length > 0
                    ? `前朝同宗外戚：${kinMinisters.map(k => `${k.name}${k.officeId ? '' : '[革闲]'}`).join('、')}`
                    : '寒门淑女 · 无前朝外戚'
                )
              ),
              c.bio ? h('p', { style: { fontSize: '13px', margin: '4px 0 8px' } }, c.bio) : null,
              h(InkStrokeBar, { label: '帝心圣眷', value: c.favor, tone: 'cinnabar' }),
              h(InkStrokeBar, { label: '凤体安康', value: c.health }),
              h(
                'div',
                { style: { marginTop: '10px' } },
                h(
                  'button',
                  {
                    type: 'button',
                    className: 'tm-btn tm-btn-cinnabar',
                    disabled: busy,
                    onClick: () =>
                      onIntent(
                        createPlayerIntent('EXECUTE_OPS', {
                          ops: [{ type: 'BESTOW_HAREM_FAVOR', consortId: c.id }],
                        })
                      ),
                  },
                  '摆驾临幸 · 赏赐金玉锦缎'
                )
              )
            );
          })
        ),

        h(
          'aside',
          { className: 'tm-workspace-col' },
          h(
            'div',
            { className: 'tm-scroll-card' },
            h(
              'div',
              { className: 'tm-card-head' },
              h('h3', { className: 'tm-card-title' }, '宗人府玉牒 · 东宫储贰与宗禄'),
              h('span', { className: 'tm-card-meta' }, '国本与岁耗')
            ),
            h(
              'div',
              { style: { fontSize: '14px', lineHeight: 2, marginBottom: '12px' } },
              h('div', null, `在册玉牒宗室人口：${(harem.clanPopulation || 0).toLocaleString()} 人`),
              h('div', { style: { color: 'var(--tm-cinnabar)', fontWeight: 700 } }, `岁支宗藩禄米折银：${formatSilverWan(harem.annualClanStipendLoad)} / 年`),
              h(
                'div',
                null,
                `东宫皇嗣：${
                  (harem.heirs || []).length
                    ? harem.heirs.map(hr => `${hr.name}（${hr.age}岁 · 圣学器识 ${hr.talent}）`).join('、')
                    : '尚待立储讲学'
                }`
              )
            ),
            h(
              'div',
              { style: { display: 'flex', flexDirection: 'column', gap: '8px' } },
              h(
                'button',
                {
                  type: 'button',
                  className: 'tm-btn tm-btn-gold',
                  disabled: busy,
                  onClick: () =>
                    onIntent(
                      createPlayerIntent('EXECUTE_OPS', {
                        ops: [{ type: 'TUTOR_IMPERIAL_HEIR' }],
                      })
                    ),
                },
                '开文华殿经筵 · 简宿儒辅导东宫皇嗣'
              ),
              h(
                'button',
                {
                  type: 'button',
                  className: 'tm-btn tm-btn-cinnabar',
                  disabled: busy || (harem.annualClanStipendLoad || 0) < 80000,
                  onClick: () =>
                    onIntent(
                      createPlayerIntent('EXECUTE_OPS', {
                        ops: [{ type: 'CURB_CLAN_STIPEND' }],
                      })
                    ),
                },
                '铁腕核减远支宗藩溢额岁禄 (-22% 宗禄)'
              )
            )
          )
        )
      )
    );
  }

  // 09: 九边烽火·狂草焦墨战卷与漕运金脉
  function FrontierWarWorkspace({ data, busy, onIntent }) {
    const mil = data.militaryView;
    const dip = data.diplomacyView;
    const garrisons = Object.values(mil.garrisons || {});
    const polities = Object.values(dip.polities || {});

    return h(
      WoodblockFolio,
      {
        title: '兵部职方 · 九边军镇、京杭漕运挑浚与四夷和战',
        runningNote: `京杭漕运完好度 ${Math.round((mil.canalIntegrity || 0.8) * 100)}% · 驿传在途军资 ${(mil.courierQueue || []).length} 批`,
        headerExtra: h(
          'button',
          {
            type: 'button',
            className: 'tm-btn tm-btn-gold',
            disabled: busy || (mil.canalIntegrity || 0) >= 0.99,
            onClick: () =>
              onIntent(
                createPlayerIntent('EXECUTE_OPS', {
                  ops: [{ type: 'DREDGE_GRAND_CANAL' }],
                })
              ),
          },
          '挑浚京杭漕运水道 (+12% 漕脉)'
        ),
      },
      h(
        'div',
        { className: 'tm-workspace-grid' },
        h(
          'div',
          { className: 'tm-workspace-col' },
          garrisons.map(g =>
            h(
              'article',
              { key: g.id, className: 'tm-scroll-card' },
              h(
                'div',
                { className: 'tm-card-head' },
                h(
                  'div',
                  { style: { display: 'flex', alignItems: 'center', gap: '8px' } },
                  h('h3', { className: 'tm-card-title' }, g.name),
                  g.equippedCannons
                    ? h('span', { className: 'tm-stance-seal' }, '红夷火炮列装')
                    : null
                ),
                h(
                  'span',
                  {
                    className: 'tm-card-meta',
                    style: { color: g.arrearsMonths >= 3 ? 'var(--tm-cinnabar)' : undefined, fontWeight: 700 },
                  },
                  `额兵 ${(g.troops / 10000).toFixed(1)} 万 · 欠饷 ${g.arrearsMonths} 月 · 存粮 ${g.supplyDays} 日`
                )
              ),
              h(InkStrokeBar, { label: '营伍士气', value: g.morale, tone: g.morale < 50 ? 'cinnabar' : 'ink' }),
              h(InkStrokeBar, { label: '总兵忠悃', value: g.generalLoyalty }),
              h(
                'div',
                { style: { marginTop: '10px', display: 'flex', gap: '8px', flexWrap: 'wrap' } },
                h(
                  'button',
                  {
                    type: 'button',
                    className: 'tm-btn tm-btn-cinnabar',
                    disabled: busy,
                    onClick: () =>
                      onIntent(
                        createPlayerIntent('EXECUTE_OPS', {
                          ops: [{ type: 'ALLOCATE_EMERGENCY_SUPPLY', garrisonId: g.id }],
                        })
                      ),
                  },
                  '八百里加急 · 拨漕粮二十五万石驰援'
                ),
                h(
                  'button',
                  {
                    type: 'button',
                    className: 'tm-btn',
                    disabled: busy,
                    onClick: () =>
                      onIntent(
                        createPlayerIntent('EXECUTE_OPS', {
                          ops: [{ type: 'BOOST_GARRISON_MORALE', garrisonId: g.id, bonus: 6 }],
                        })
                      ),
                  },
                  '传旨犒军温谕'
                )
              )
            )
          )
        ),

        h(
          'aside',
          { className: 'tm-workspace-col' },
          h(
            'div',
            { className: 'tm-scroll-card' },
            h(
              'div',
              { className: 'tm-card-head' },
              h('h3', { className: 'tm-card-title' }, '市舶海禁与塞外马市羁縻'),
              h('span', { className: 'tm-card-meta' }, dip.seaBanPolicy === 'licensed_trade' ? '月港开海纳银' : '严行海禁')
            ),
            h(
              'div',
              { style: { display: 'flex', gap: '8px', flexWrap: 'wrap', marginBottom: '10px' } },
              h(
                'button',
                {
                  type: 'button',
                  className: 'tm-btn ' + (dip.seaBanPolicy === 'licensed_trade' ? 'tm-btn-cinnabar' : ''),
                  disabled: busy,
                  onClick: () =>
                    onIntent(
                      createPlayerIntent('EXECUTE_OPS', {
                        ops: [{ type: 'SET_SEA_BAN_POLICY', policy: 'licensed_trade' }],
                      })
                    ),
                },
                '月港开海通商'
              ),
              h(
                'button',
                {
                  type: 'button',
                  className: 'tm-btn ' + (dip.seaBanPolicy === 'strict' ? 'tm-btn-cinnabar' : ''),
                  disabled: busy,
                  onClick: () =>
                    onIntent(
                      createPlayerIntent('EXECUTE_OPS', {
                        ops: [{ type: 'SET_SEA_BAN_POLICY', policy: 'strict' }],
                      })
                    ),
                },
                '重申严厉海禁'
              ),
              h(
                'button',
                {
                  type: 'button',
                  className: 'tm-btn tm-btn-gold',
                  disabled: busy,
                  onClick: () =>
                    onIntent(
                      createPlayerIntent('EXECUTE_OPS', {
                        ops: [{ type: 'SIGN_FRONTIER_TRUCE' }],
                      })
                    ),
                },
                '许开边关马市 · 羁縻休兵半年'
              )
            ),
            polities.map(p =>
              h(
                'div',
                { key: p.id, style: { marginBottom: '10px' } },
                h('div', { style: { fontSize: '13px', marginBottom: '4px' } }, `${p.name} ${p.truceMonths > 0 ? `（休兵盟约余 ${p.truceMonths} 月）` : ''}`),
                h(InkStrokeBar, { label: '边患敌意', value: p.hostility, tone: p.hostility >= 80 ? 'cinnabar' : 'ink' })
              )
            )
          )
        )
      )
    );
  }

  // 10: 大明实录·传世善本与泥金浑天仪轨
  function VeritableRecordWorkspace({ data, busy, onIntent }) {
    const strataMeta = data.frameworkMeta?.strata || [];
    const groups = data.strataView.groups || {};
    const clout = data.strataView.clout || {};
    const psi = data.strataView.psiEstimate;
    const entries = [...(data.chronicleView.entries || [])].reverse();

    return h(
      WoodblockFolio,
      {
        title: `${data.calendar.dynastyName}实录 · 泥金浑天仪轨、六民气数与太史公本纪`,
        runningNote: `结构人口压力指数 (PSI) 风闻区间：${psi.low} ~ ${psi.high}（逾 85 触发天下揭竿）`,
        headerExtra: h(
          'button',
          {
            type: 'button',
            className: 'tm-btn tm-btn-cinnabar',
            disabled: busy || (groups.vagrant?.population ?? 0) <= 50,
            onClick: () =>
              onIntent(
                createPlayerIntent('EXECUTE_OPS', {
                  ops: [{ type: 'RESETTLE_VAGRANTS' }],
                })
              ),
          },
          '开仓散粮 · 招抚四境流民编户归农'
        ),
      },
      h(
        'div',
        { className: 'tm-workspace-grid' },
        h(
          'div',
          { className: 'tm-workspace-col' },
          h(
            'div',
            { className: 'tm-scroll-card' },
            h(
              'div',
              { className: 'tm-card-head' },
              h('h3', { className: 'tm-card-title' }, '司天监泥金浑天仪 · 王朝周期律气数'),
              h('span', { className: 'tm-card-meta' }, 'Cliodynamics PSI')
            ),
            h(ArmillaryMandateSvg, {
              psiLow: psi.low,
              psiHigh: psi.high,
              prestige: data.emperor.prestige,
              dread: data.emperor.dread,
            })
          ),
          h(
            'div',
            { className: 'tm-scroll-card' },
            h(
              'div',
              { className: 'tm-card-head' },
              h('h3', { className: 'tm-card-title' }, '天下六民阶层生态与政治话语权 (Clout)'),
              h('span', { className: 'tm-card-meta' }, '流民愈众则揭竿愈急')
            ),
            strataMeta.map(sm => {
              const g = groups[sm.id] || { population: 0, wealth: 0, satisfaction: 50 };
              const share = clout[sm.id] !== undefined ? `${Math.round(clout[sm.id] * 100)}%` : '—';
              return h(
                'div',
                { key: sm.id, style: { padding: '7px 0', borderBottom: '1px dashed rgba(74,63,50,0.25)' } },
                h(
                  'div',
                  { style: { display: 'flex', justifyContent: 'space-between', fontSize: '13px', marginBottom: '4px' } },
                  h('strong', null, `${sm.name}（规模 ${g.population} · 资财 ${g.wealth}）`),
                  h('span', null, `话语权重：${share}`)
                ),
                h(InkStrokeBar, {
                  label: '民心顺服',
                  value: g.satisfaction,
                  tone: g.satisfaction < 35 ? 'cinnabar' : 'ink',
                })
              );
            })
          )
        ),

        h(
          'aside',
          { className: 'tm-workspace-col' },
          h(
            'div',
            { className: 'tm-scroll-card', style: { flex: 1 } },
            h(
              'div',
              { className: 'tm-card-head' },
              h('h3', { className: 'tm-card-title' }, '国史馆编年实录善本 · 春秋笔法'),
              h('span', { className: 'tm-card-meta' }, `已修 ${entries.length} 卷`)
            ),
            entries.map((ent, idx) =>
              h(
                'article',
                { key: idx, style: { padding: '10px 0', borderBottom: '1px dashed rgba(74,63,50,0.32)', fontSize: '13.5px', lineHeight: 1.8 } },
                h('strong', { style: { color: 'var(--tm-cinnabar)', fontSize: '14.5px' } }, `【${ent.eraLabel}】`),
                ent.literaryProse
                  ? h('p', { style: { margin: '5px 0' } }, ent.literaryProse)
                  : (ent.highlights || []).map((hl, j) =>
                      h('div', { key: j }, `• ${hl.payload?.summary || hl.payload?.title || hl.type}`)
                    ),
                ent.historianCommentary
                  ? h('div', { className: 'tm-rescript-quote', style: { fontSize: '13px' } }, ent.historianCommentary)
                  : null
              )
            )
          )
        )
      )
    );
  }

  return Object.freeze({
    [V4_SCREENS.INK_MAP]: MapWorkspace,
    [V4_SCREENS.MEMORIAL_DESK]: MemorialDeskWorkspace,
    [V4_SCREENS.COURT_SCROLL]: CourtScrollWorkspace,
    [V4_SCREENS.COURT_DEBATE]: CourtDebateWorkspace,
    [V4_SCREENS.PLUM_REFORM]: PlumReformWorkspace,
    [V4_SCREENS.JINYIWEI_WEB]: JinyiweiWorkspace,
    [V4_SCREENS.STAGE_AUDIENCE]: StageAudienceWorkspace,
    [V4_SCREENS.HAREM_JADE]: HaremJadeWorkspace,
    [V4_SCREENS.FRONTIER_WAR]: FrontierWarWorkspace,
    [V4_SCREENS.VERITABLE_RECORD]: VeritableRecordWorkspace,
  });
}
