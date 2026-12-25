import {
  V4_SCREENS,
  createPlayerIntent,
  formatSilverWan,
  formatGrainWan,
  formatRumorSilver,
} from '../contracts.mjs';

/**
 * Layer 4a Ten Modular Song-Ming Ink-Chronicle Workspaces (`01` .. `10`)
 * Consumes ONLY `PerceivedView` (`data`) and dispatches pure `PlayerIntent`s.
 */

export function createWorkspaceScreens({ React, primitives, InkEmpireMap }) {
  const h = React.createElement;
  const { WoodblockFolio, InkStrokeBar, AbacusSlider, CinnabarSeal } = primitives;

  function formatIntegrity(val) {
    if (typeof val === 'number') return `${val}（已核实）`;
    if (val && typeof val.low === 'number') return `风闻 ${val.low}~${val.high}`;
    return '未详';
  }

  // 01: 全屏千里泼墨山河舆图
  function MapWorkspace({ data, busy, onIntent, onNavigate }) {
    return h(
      WoodblockFolio,
      {
        title: '山河一统舆图 · 九州方舆与粮道烽燧',
        runningNote: '点选省镇印信可察看钱粮兵备并直达对应衙署',
      },
      h(InkEmpireMap, {
        data,
        busy,
        onJumpScreen: screenId => onNavigate(screenId),
        onDispatchSupply: garrisonId =>
          onIntent(
            createPlayerIntent('EXECUTE_OPS', {
              ops: [{ type: 'ALLOCATE_EMERGENCY_SUPPLY', garrisonId }],
            })
          ),
      })
    );
  }

  // 02: 御案批红与御笔拟旨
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
        title: '乾清宫御案 · 司礼批红与御笔亲拟诏旨',
        runningNote: `待批紧要本章 ${memorials.length} 通 · 批红即刻生效，不强制推进月份`,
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
                h('h3', { className: 'tm-card-title' }, '本月紧要章奏俱已批红发科'),
                h(
                  'p',
                  { style: { fontSize: '13px', color: 'var(--tm-ink-sub)', marginTop: '8px' } },
                  '陛下可于右侧御笔亲拟特旨，或前往六部、度支、厂卫调兵遣将，毕事后点击右上「推进下月」。'
                )
              )
            : memorials.map(mem =>
                h(
                  'article',
                  { key: mem.id, className: 'tm-scroll-card' },
                  h(
                    'div',
                    { className: 'tm-card-head' },
                    h('h3', { className: 'tm-card-title' }, mem.title),
                    h('span', { className: 'tm-card-meta' }, mem.authorName)
                  ),
                  h('p', { style: { fontSize: '14px', lineHeight: 1.75, margin: '6px 0' } }, mem.excerpt),
                  h('div', { className: 'tm-rescript-quote' }, mem.cabinetDraft),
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
              '可直书圣谕（如：「发内帑银二十万两济边」「密遣锦衣卫暗查周奎」「重开考成法」「轻徭薄赋减税」「开海通商」），由司礼监双引擎解析并经六科可行性核验后用宝下发。'
            ),
            h('textarea', {
              className: 'tm-brush-textarea',
              value: decreeText,
              maxLength: 400,
              disabled: busy,
              placeholder: '钦此拟旨：着锦衣卫北镇抚司暗查周奎隐田，并发内帑二十万两解往辽东…',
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
                  h('strong', null, '六科封驳与票拟预核回执：'),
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
                      `• [${r.status === 'feasible' ? '可行' : '封驳'}] ${r.summary || r.reason}`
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

    return h(
      WoodblockFolio,
      {
        title: '奉天殿 · 内阁六部与都察厂卫官制清册',
        runningNote: `内阁/司礼权衡刻度：${data.courtView.cabinetVsEunuchBalance} / 100`,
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
                      `${holder.name}（${holder.factionName} · 政才 ${holder.governance}）`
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
                  h('div', null, `北镇抚司把柄：${selected.hookStrength === 'strong' ? '铁证重把柄（减免90%党争反弹）' : selected.hookStrength === 'weak' ? '风闻薄把柄（减免45%反弹）' : '暂无把柄'}`)
                ),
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
                    '拿送诏狱（联动外戚/后宫）'
                  )
                )
              )
            )
          : null
      )
    );
  }

  // 04: 金銮廷议与用宝颁诏工作台
  function CourtDebateWorkspace({ data, busy, onIntent }) {
    const factions = Object.values(data.courtView.factions || {});
    const queued = data.courtView.queuedEdicts || [];
    const ministers = Object.values(data.courtView.ministers || {}).filter(m => m.officeId);
    const [edictTitle, setEdictTitle] = React.useState('严核天下钱粮考成诏');
    const [handlerId, setHandlerId] = React.useState(ministers[0]?.id || '');
    const [stance, setStance] = React.useState('endorse');

    return h(
      WoodblockFolio,
      {
        title: '皇极门廷议 · 朝局党势与政令执行率',
        runningNote: '凡诏旨必经承办堂官执行，政才、忠悃、天威与《考成法》共决政令落地成色',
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
              h('h3', { className: 'tm-card-title' }, '朝堂诸党声势消长'),
              h('span', { className: 'tm-card-meta' }, '党势愈盛，惩治重臣时朝局反弹愈烈')
            ),
            factions.map(f =>
              h(
                'div',
                { key: f.id, style: { marginBottom: '8px' } },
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
              h('h3', { className: 'tm-card-title' }, '本月待奉行诏书清册'),
              h('span', { className: 'tm-card-meta' }, `待月终结算 ${queued.length} 道`)
            ),
            queued.length === 0
              ? h('p', { style: { fontSize: '13px', color: 'var(--tm-ink-muted)' } }, '本月尚无待下发六科之专项诏书。')
              : queued.map(ed =>
                  h(
                    'div',
                    { key: ed.id, className: 'tm-rescript-quote' },
                    `《${ed.title}》 · 承办：${ed.handlerName} · 预计执行率 ${Math.round((ed.expectedExecRate || 0.75) * 100)}%`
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
              h('h3', { className: 'tm-card-title' }, '廷议定策 · 钦命堂官奉诏'),
              h('span', { className: 'tm-card-meta' }, '委托代理模型')
            ),
            h(
              'div',
              { className: 'tm-field', style: { marginBottom: '10px' } },
              h('label', null, '诏令名目'),
              h('input', { value: edictTitle, onChange: e => setEdictTitle(e.target.value) })
            ),
            h(
              'div',
              { className: 'tm-field', style: { marginBottom: '10px' } },
              h('label', null, '指定承办九卿堂官'),
              h(
                'select',
                { value: handlerId, onChange: e => setHandlerId(e.target.value) },
                ministers.map(m => h('option', { key: m.id, value: m.id }, `${m.name}（${m.officeTitle} · 政才${m.governance}）`))
              )
            ),
            h(
              'div',
              { className: 'tm-field', style: { marginBottom: '12px' } },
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
        title: '户部度支 · 明暗双账算盘与红梅变法长卷',
        runningNote: '贪腐未清则户部奏报多虚饰，重开考成与厂卫暗核方可烛照实银',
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
              hint: '高于 65 将致自耕农破产流亡为流民，推高天下动荡 PSI',
              disabled: busy,
              onCommit: v => commitLever('landTaxRate', v),
            }),
            h(AbacusSlider, {
              label: '九边军饷支放成数',
              value: fis.levers.frontierStipendRate,
              hint: '提升军饷足额率可稳固边军士气，然太仓岁出随之上扬',
              disabled: busy,
              onCommit: v => commitLever('frontierStipendRate', v),
            }),
            h(AbacusSlider, {
              label: '常平赈灾抚恤度支',
              value: fis.levers.reliefBudget,
              hint: '荒年开仓平粜，安抚流民与军户怨望',
              disabled: busy,
              onCommit: v => commitLever('reliefBudget', v),
            }),
            h(AbacusSlider, {
              label: '厂卫缇骑缉事经费',
              value: fis.levers.espionageBudget,
              hint: '提高锦衣卫暗核覆盖率以收窄账册迷雾，加速把柄侦办',
              disabled: busy,
              onCommit: v => commitLever('espionageBudget', v),
            })
          )
        ),

        // Plum-Blossom Reform Tree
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
            reformsMeta.map(rm => {
              const st = fis.reforms?.[rm.id] || { unlocked: false, progress: 0 };
              const prereqsMet = (rm.prereqs || []).every(p => fis.reforms?.[p]?.unlocked);
              return h(
                'div',
                {
                  key: rm.id,
                  style: {
                    padding: '10px 0',
                    borderBottom: '1px dashed rgba(74,63,50,0.3)',
                  },
                },
                h(
                  'div',
                  { style: { display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: '6px' } },
                  h('strong', null, `✿ 《${rm.name}》`),
                  st.unlocked
                    ? h('span', { style: { color: '#2E5E4E', fontWeight: 700, fontSize: '12px' } }, '【红梅盛放 · 已成定制】')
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
        title: '锦衣卫北镇抚司 · 京师密网与百官阴私黑档',
        runningNote: `在京缇骑暗桩：已派 ${esp.agentsActive} / 总计 ${esp.agentsTotal} · 账册暗核覆盖率 ${Math.round(esp.auditCoverage * 100)}%`,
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
              ? h('p', { style: { fontSize: '13px', color: '#BBAE95' } }, '目下诏狱清闲，尚未立新侦办专档。请自右侧点选重臣密遣缇骑。')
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
              h('h3', { className: 'tm-card-title' }, '已握把柄黑册'),
              h('span', { className: 'tm-card-meta' }, '执把柄拿问重臣可大幅压制清流与外戚反弹')
            ),
            Object.keys(esp.hooks || {}).length === 0
              ? h('p', { style: { fontSize: '13px', color: 'var(--tm-ink-muted)' } }, '尚未查获百官铁证把柄。')
              : Object.entries(esp.hooks).map(([mId, hk]) => {
                  const m = data.courtView.ministers[mId];
                  return h(
                    'div',
                    { key: mId, className: 'tm-rescript-quote' },
                    `${m?.name || mId}：已核实忠悃 ${m?.loyaltyKnown ?? '—'} · 把柄成色【${hk.strength === 'strong' ? '贪墨铁证' : '私相授受风闻'}】`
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

  // 07: 暖阁召对·飞白泼墨光影舞台 (Seamlessly pairs with DSH Stage Lease!)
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
        title: '文华殿暖阁 · 屏退左右独对臣工与宫闱夜话',
        runningNote: '开启 DSH 舞台模式时本卷自动无缝借用原生舞台立绘、打字机与配音；网页模式下于此宣纸实录直呈',
      },
      h(
        'div',
        { className: 'tm-workspace-grid' },
        h(
          'div',
          { className: 'tm-workspace-col' },
          h(
            'div',
            { className: 'tm-scroll-card', style: { flex: 1, maxHeight: '360px', overflowY: 'auto' } },
            h(
              'div',
              { className: 'tm-card-head' },
              h('h3', { className: 'tm-card-title' }, '暖阁起居注 · 奏对语录'),
              h('span', { className: 'tm-card-meta' }, `共 ${lines.length} 节（随回退节点同步）`)
            ),
            lines.map(ln =>
              h(
                'div',
                {
                  key: ln.id,
                  style: {
                    padding: '8px 10px',
                    marginBottom: '8px',
                    borderLeft: ln.speaker ? '3px solid var(--tm-cinnabar)' : '3px solid var(--tm-celadon)',
                    background: 'rgba(255,250,240,0.45)',
                    fontSize: '14px',
                    lineHeight: 1.75,
                  },
                },
                ln.speaker ? h('strong', { style: { display: 'block', color: 'var(--tm-cinnabar)' } }, `${ln.speaker} ${ln.emotion ? `（${ln.emotion}）` : ''}`) : null,
                h('span', null, ln.text)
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
              placeholder: '天子垂询：今辽饷匮乏、流民渐起，卿有何破局良策？',
              onChange: e => setPromptText(e.target.value),
            }),
            h(
              'div',
              { style: { display: 'flex', justifyContent: 'flex-end', marginTop: '8px' } },
              h(
                'button',
                {
                  type: 'button',
                  className: 'tm-btn tm-btn-cinnabar',
                  disabled: busy || !promptText.trim(),
                  onClick: sendSpeak,
                },
                busy ? '臣工奏对中…' : '宣召垂询'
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
        title: '坤宁宫 · 六宫位份、前朝外戚联动与宗藩玉牒',
        runningNote: '前朝惩处或拔擢同宗外戚，皆由事件总线实时牵动宫闱恩怨；宗室繁衍亦逐岁加重太仓宗禄',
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
                    ? `前朝同宗外戚：${kinMinisters.map(k => k.name).join('、')}`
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
              h('h3', { className: 'tm-card-title' }, '宗人府玉牒 · 天潢宗禄重负'),
              h('span', { className: 'tm-card-meta' }, '岁末腊月宗室繁衍结算')
            ),
            h('div', { style: { fontSize: '14px', lineHeight: 2 } },
              h('div', null, `在册玉牒宗室人口：${(harem.clanPopulation || 0).toLocaleString()} 人`),
              h('div', { style: { color: 'var(--tm-cinnabar)', fontWeight: 700 } }, `岁支宗藩禄米折银：${formatSilverWan(harem.annualClanStipendLoad)} / 年`),
              h('div', null, `东宫皇嗣：${(harem.heirs || []).length ? harem.heirs.map(hr => `${hr.name}（${hr.age}岁）`).join('、') : '尚待绵延皇嗣'}`)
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
        title: '兵部职方 · 九边军镇粮饷、驿传军情与四夷海禁',
        runningNote: `京杭漕运完好度 ${Math.round((mil.canalIntegrity || 0.8) * 100)}% · 驿传在途军资 ${(mil.courierQueue || []).length} 批`,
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
                h('h3', { className: 'tm-card-title' }, g.name),
                h(
                  'span',
                  {
                    className: 'tm-card-meta',
                    style: { color: g.arrearsMonths >= 3 ? 'var(--tm-cinnabar)' : undefined, fontWeight: 700 },
                  },
                  `额兵 ${(g.troops / 10000).toFixed(1)} 万 · 积欠月饷 ${g.arrearsMonths} 月 · 存粮 ${g.supplyDays} 日`
                )
              ),
              h(InkStrokeBar, { label: '营伍士气', value: g.morale, tone: g.morale < 50 ? 'cinnabar' : 'ink' }),
              h(InkStrokeBar, { label: '总兵忠悃', value: g.generalLoyalty }),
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
                          ops: [{ type: 'ALLOCATE_EMERGENCY_SUPPLY', garrisonId: g.id }],
                        })
                      ),
                  },
                  '八百里加急 · 拨太仓漕粮二十五万石驰援'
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
              h('h3', { className: 'tm-card-title' }, '市舶海禁与四夷邦交'),
              h('span', { className: 'tm-card-meta' }, dip.seaBanPolicy === 'licensed_trade' ? '月港开海纳银' : '严行海禁')
            ),
            h(
              'div',
              { style: { display: 'flex', gap: '8px', marginBottom: '12px' } },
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
                '准奏月港开海通商'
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
                '重申寸板不许下海'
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
  function VeritableRecordWorkspace({ data }) {
    const strataMeta = data.frameworkMeta?.strata || [];
    const groups = data.strataView.groups || {};
    const clout = data.strataView.clout || {};
    const psi = data.strataView.psiEstimate;
    const entries = [...(data.chronicleView.entries || [])].reverse();
    const facts = data.chronicleView.visibleFacts || [];

    return h(
      WoodblockFolio,
      {
        title: `${data.calendar.dynastyName}实录 · 天下六民气数与周期律天命仪轨`,
        runningNote: `结构人口压力指数 (PSI) 风闻区间：${psi.low} ~ ${psi.high}（逾 85 触发天下揭竿）`,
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
              h('h3', { className: 'tm-card-title' }, '天下六民阶层生态与政治话语权 (Clout)'),
              h('span', { className: 'tm-card-meta' }, 'Turchin 历史动力学模型')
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
          facts.length > 0
            ? h(
                'div',
                { className: 'tm-scroll-card' },
                h(
                  'div',
                  { className: 'tm-card-head' },
                  h('h3', { className: 'tm-card-title' }, '当月起居注 · 新发政令事目'),
                  h('span', { className: 'tm-card-meta' }, `${facts.length} 条`)
                ),
                facts.map(f =>
                  h('div', { key: f.id, className: 'tm-rescript-quote', style: { fontSize: '13px' } }, `[${f.type}] ${JSON.stringify(f.payload)}`)
                )
              )
            : null,
          h(
            'div',
            { className: 'tm-scroll-card', style: { flex: 1 } },
            h(
              'div',
              { className: 'tm-card-head' },
              h('h3', { className: 'tm-card-title' }, '国史馆编年实录长卷'),
              h('span', { className: 'tm-card-meta' }, `已载 ${entries.length} 卷`)
            ),
            entries.map((ent, idx) =>
              h(
                'div',
                { key: idx, style: { padding: '8px 0', borderBottom: '1px dashed rgba(74,63,50,0.28)', fontSize: '13px' } },
                h('strong', { style: { color: 'var(--tm-cinnabar)' } }, `【${ent.eraLabel}】`),
                h('span', { style: { marginLeft: '8px', color: 'var(--tm-ink-sub)' } }, `载入军国大事 ${ent.factCount} 件`),
                (ent.highlights || []).map((hl, j) =>
                  h(
                    'div',
                    { key: j, style: { marginTop: '3px', color: 'var(--tm-ink)' } },
                    `• ${hl.payload?.summary || hl.payload?.title || hl.type}`
                  )
                )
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
