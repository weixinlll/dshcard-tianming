import { V4_SCREENS, createPlayerIntent } from '../contracts.mjs';

export function createMemorialDeskScreen({
  DESK_COURT_CSS,
  React,
  resolveAssetUrl,
  playSfx,
  renderReturnSeal,
  h,
  CinnabarSeal,
  SmokeFx,
  assetUrl,
  sound,
  goBackMap,
  useMemorialDraft,
  retireToPalace,
 }) {
  return function MemorialDeskScreen(props) {
    const { data, busy, onIntent, onNavigate } = props;
    const memorials = data?.courtView?.pendingMemorials || [];
    const [rawMemIdx, setMemIdx] = React.useState(() =>
      Math.max(0, memorials.findIndex(m => m.id === props.navContext?.memorialId))
    );

    const safeMemIdx = memorials.length > 0 ? Math.min(Math.max(0, Number(rawMemIdx) || 0), memorials.length - 1) : 0;
    const currentMem = memorials[safeMemIdx] || null;
    const [decreeText, setDecreeText] = useMemorialDraft(props, currentMem);
    const options = currentMem?.options || [];
    const [rawOptIdx, setOptIdx] = React.useState(() =>
      Math.max(0, options.findIndex(opt => opt.id === props.navContext?.optionId))
    );
    const safeOptIdx = options.length > 0 ? Math.min(Math.max(0, Number(rawOptIdx) || 0), options.length - 1) : 0;
    const activeOpt = options[safeOptIdx] || null;

    // Compute classical Edict Execution Efficiency (%) purely from PerceivedView
    const cabBal = data?.courtView?.cabinetVsEunuchBalance ?? 50;
    const auditPct = Math.round((data?.espionageView?.auditCoverage ?? 0.25) * 100);
    const kaochengOn = Boolean(data?.fiscalView?.reforms?.kaocheng?.unlocked);
    const dread = data?.emperor?.dread ?? 38;
    const corrPer = data?.fiscalView?.corruptionPerceived;
    const corrMid =
      typeof corrPer === 'number'
        ? corrPer
        : corrPer && typeof corrPer.low === 'number'
          ? Math.round((corrPer.low + corrPer.high) / 2)
          : 58;
    const execRatePct = Math.max(
      34,
      Math.min(
        98,
        Math.round(
          64 +
            (dread - 38) * 0.24 +
            (auditPct - 25) * 0.22 +
            (kaochengOn ? 11 : 0) -
            (corrMid - 55) * 0.24 +
            (8 - Math.abs(cabBal - 50) * 0.18)
        )
      )
    );

    const bgUrl = assetUrl('bg_02_imperial_desk.jpg', props.resolveAssetUrl);
    const esp = data?.espionageView || { agentsActive: 0, agentsTotal: 8, auditCoverage: 0.25, hooks: {}, missions: [] };
    const authorId = currentMem?.authorId || null;
    const firstAssignment = currentMem?.category === 'first_assignment';
    const subjectId = firstAssignment ? currentMem.id.replace(/^first_/, '') : authorId;
    const subject = data.courtView?.ministers?.[subjectId] || data.haremView?.consorts?.[subjectId];
    const authorHooked = Boolean(authorId && esp.hooks?.[authorId]?.investigated);
    const authorInFlight = Boolean(authorId && (esp.missions || []).some(m => m.targetMinisterId === authorId));

    const [preview, setPreview] = React.useState(null);
    const decreePreview = preview?.id === currentMem?.id && preview?.text === decreeText ? preview?.note : '';
    const setDecreePreview = note => setPreview({ id: currentMem?.id, text: decreeText, note });

    const optionPanel = options.length > 0
      ? h(
          'div',
          { style: { display: 'flex', flexDirection: 'column', gap: '8px' } },
          h(
            'div',
            { style: { display: 'flex', justifyContent: 'space-between', alignItems: 'center' } },
            h('strong', { style: { fontSize: '13px', color: '#4B3A26' } }, firstAssignment ? '初任请示 · 择一批复' : '采纳内阁方案'),
            h(
              'button',
              {
                type: 'button',
                className: 'tm02-lacquer-btn',
                style: { padding: '5px 12px', fontSize: '12.5px', letterSpacing: '0.06em' },
                disabled: busy || !activeOpt,
                onClick: async () => {
                  if (!currentMem || !activeOpt) return;
                  const ok = await onIntent(
                    createPlayerIntent('RESOLVE_MEMORIAL_OPTION', {
                      memorialId: currentMem.id,
                      optionId: activeOpt.id,
                    }),
                    { sfx: 'seal', sealText: firstAssignment ? activeOpt.label.split(' · ')[0] : '御笔朱批' }
                  );
                  if (ok !== false) {
                    setDecreeText('');
                    setOptIdx(0);
                    setMemIdx(0);
                  }
                },
              },
              firstAssignment ? '批红 · ' + activeOpt.label.split(' · ')[0] : '采纳所选方案批红'
            )
          ),
          h(
            'div',
            { className: 'tm02-opt-list' },
            options.map((opt, idx) =>
              h(
                'button',
                {
                  key: opt.id,
                  'aria-pressed': idx === safeOptIdx,
                  disabled: busy,
                  type: 'button',
                  className: 'tm02-opt-card' + (idx === safeOptIdx ? ' active' : ''),
                  onClick: () => {
                    sound('brush', props.playSfx);
                    setOptIdx(idx);
                  },
                },
                h('div', { className: 'tm02-opt-card-title' }, `${['方案一', '方案二', '方案三'][idx] || `方案${idx + 1}`}：${String(opt.label || '').replace(/^朱批[:：]\s*/, '')}`),
                opt.rescriptText
                  ? h('div', { className: 'tm02-opt-card-sub' }, `拟旨：「${opt.rescriptText}」`)
                  : null
              )
            )
          )
        )
      : null;

    const handleHandwriteSubmit = async () => {
      if (busy || !decreeText.trim()) return;
      const ok = await onIntent(
        createPlayerIntent('FREEFORM_EDICT', {
          text: decreeText.trim(),
          memorialId: currentMem?.id || null,
        }),
        { sfx: 'seal', sealText: currentMem ? '御笔亲批' : '钦此颁旨' }
      );
      if (ok !== false) {
        setDecreeText('');
        setDecreePreview('');
        setOptIdx(0);
        setMemIdx(0);
      }
    };

    const handleDefer = () => {
      sound('scroll', props.playSfx);
      if (memorials.length > 1) {
        setMemIdx((safeMemIdx + 1) % memorials.length);
        setOptIdx(0);
      }
    };

    const handleSpyAuthor = async () => {
      if (busy) return;
      if (authorId && !authorHooked && !authorInFlight && esp.agentsActive < esp.agentsTotal) {
        await onIntent(
          createPlayerIntent('EXECUTE_OPS', {
            ops: [{ type: 'DISPATCH_JINYIWEI_INVESTIGATION', targetMinisterId: authorId }],
          }),
          { sfx: 'whisper' }
        );
        return;
      }
      if (esp.agentsActive < esp.agentsTotal && (esp.auditCoverage ?? 0) < 0.95) {
        await onIntent(
          createPlayerIntent('EXECUTE_OPS', {
            ops: [{ type: 'TIGHTEN_AUDIT_SWEEP' }],
          }),
          { sfx: 'whisper' }
        );
        return;
      }
      sound('whisper', props.playSfx);
      onNavigate?.(V4_SCREENS.JINYIWEI_WEB);
    };

    const spyButtonLabel =
      authorId && !authorHooked && !authorInFlight && esp.agentsActive < esp.agentsTotal
        ? '厂卫密查'
        : esp.agentsActive < esp.agentsTotal && (esp.auditCoverage ?? 0) < 0.95
          ? '厂卫核账'
          : '入北镇抚司';

    const rightBrushText = decreeText.trim()
      ? decreeText.trim()
      : activeOpt
        ? activeOpt.rescriptText || activeOpt.label
        : '本月章奏俱已批红归档，可于御案下栏亲拟圣旨。';

    const cleanedCabinetDraft = String(currentMem?.cabinetDraft || '')
      .replace(/^内阁票拟[:：]\s*/, '')
      .trim();

    return h(
      'section',
      { className: 'tm02-root tm-scene-stage', 'aria-label': '乾清宫御案批红' },
      h('style', null, DESK_COURT_CSS),
      h('div', {
        className: 'tm-v4-bg-plate',
        style: bgUrl ? { backgroundImage: `url("${bgUrl}")` } : undefined,
      }),
      SmokeFx
        ? h(SmokeFx, { position: 'desk', x: '65.5%', y: '0%', width: 120, height: 195 })
        : null,

      // Top-left subtle memorial counter, page-flip arrows & After-Court retreat trigger
      h(
        'div',
        { className: 'tm02-topbar-meta' },
        h(
          'button',
          {
            type: 'button',
            className: 'tm02-nav-arrow',
            disabled: memorials.length <= 1,
            onClick: () => {
              sound('scroll', props.playSfx);
              setMemIdx((safeMemIdx - 1 + memorials.length) % memorials.length);
              setOptIdx(0);
            },
          },
          '‹ 上折'
        ),
        h(
          'span',
          null,
          memorials.length > 0 ? `御案章奏 · 第 ${safeMemIdx + 1}/${memorials.length} 折` : '御案章奏 · 已尽批阅'
        ),
        currentMem?.urgency === 'urgent' ? h('span', { className: 'tm02-urgent-dot' }, '八百里火牌') : null,
        h(
          'button',
          {
            type: 'button',
            className: 'tm02-nav-arrow',
            disabled: memorials.length <= 1,
            onClick: () => {
              sound('scroll', props.playSfx);
              setMemIdx((safeMemIdx + 1) % memorials.length);
              setOptIdx(0);
            },
          },
          '下折 ›'
        ),
        (() => {
          const stress = data?.emperorView?.stress ?? data?.emperor?.stress ?? 24;
          const isWeary = stress >= 55;
          return h(
            'button',
            {
              type: 'button',
              className: 'tm02-retire-btn' + (isWeary ? ' weary' : ''),
              disabled: busy,
              title: '暂离御案退朝散心，移驾御花园或开启退朝燕居戏幕',
              onClick: () => retireToPalace(props),
            },
            isWeary ? `劳心 ${stress} · 倦极退朝` : '倦极退朝 · 往御花园'
          );
        })()
      ),

      // Top-right return seal
      renderReturnSeal({ label: props.returnLabel || '回紫禁城', variant: 'plaque', onClick: () => goBackMap(props) }),

      // Center Crisp Horizontal Xuan-Paper Folio (Zero vertical text, zero messy lines, AI Hand-Written Rescript first!)
      h(
        'div',
        { className: 'tm02-book-frame' },
        // Left Page: Readable Horizontal Memorial + Cabinet Draft + Secret Whisper
        h(
          'div',
          { className: 'tm02-page' },
          currentMem
            ? h(
                React.Fragment,
                null,
                h(
                  'div',
                  { className: 'tm02-mem-head' },
                  h(
                    'div',
                    { className: 'tm02-mem-title-row' },
                    currentMem.urgency === 'urgent'
                      ? h('span', { className: 'tm02-urgent-dot' }, '八百里火牌')
                      : currentMem.urgency === 'high'
                        ? h('span', { className: 'tm02-urgent-dot', style: { background: '#945B1B' } }, '加急本章')
                        : null,
                    h('h2', { className: 'tm02-mem-title' }, currentMem.title || '臣工奏折')
                  ),
                  h(
                    'div',
                    { style: { display: 'flex', justifyContent: 'space-between', alignItems: 'center', gap: '8px', flexWrap: 'wrap' } },
                    h('span', { className: 'tm02-mem-author' }, `奏臣：${currentMem.authorName || '廷臣'} 谨奏`),
                    subject
                      ? h(
                          'button',
                          {
                            type: 'button',
                            className: 'tm02-chip',
                            disabled: busy,
                            onClick: () => {
                              sound('scroll', props.playSfx);
                              onNavigate?.(V4_SCREENS.STAGE_AUDIENCE, {
                                subjectKind: authorId ? 'minister' : 'consort',
                                subjectId,
                                question: firstAssignment ? '这份' + currentMem.title + '，你准备如何验明成效？' : '',
                                returnDesk: { ...props.navContext, memorialId: currentMem.id, optionId: activeOpt?.id },
                              });
                            },
                          },
                          firstAssignment ? '问' + subject.name + '本人' : '召此臣暖阁对谈'
                        )
                      : null
                  )
                ),
                h('div', { className: 'tm02-mem-body' }, currentMem.excerpt || '（奏折正文空白）'),
                h(
                  'div',
                  { className: 'tm02-note-stack' },
                  h(
                    'div',
                    { className: 'tm02-cabinet-card' },
                    h('strong', { style: { color: '#7A251B' } }, '内阁票拟建议：'),
                    h('span', null, cleanedCabinetDraft || '拟准该部议处，伏候圣裁。')
                  ),
                  currentMem.secretWhisper
                    ? h(
                        'div',
                        { className: 'tm02-whisper-card' },
                        h(
                          'div',
                          null,
                          h('strong', { style: { color: '#E8C574' } }, '厂卫暗签密报：'),
                          h('span', null, currentMem.secretWhisper)
                        )
                      )
                    : currentMem.whisperLocked
                      ? h(
                          'div',
                          { className: 'tm02-whisper-card' },
                          h('span', null, '厂卫尚未查明奏臣私心与幕后派系关联。'),
                          h(
                            'button',
                            {
                              type: 'button',
                              className: 'tm02-nav-arrow',
                              disabled: busy,
                              onClick: handleSpyAuthor,
                            },
                            spyButtonLabel
                          )
                        )
                      : null
                )
              )
            : h(
                'div',
                { style: { display: 'flex', flexDirection: 'column', gap: '10px', padding: '12px 4px', color: '#4B3A28' } },
                h('h2', { className: 'tm02-mem-title' }, '本月御案章奏已全部批红归档'),
                h(
                  'p',
                  { style: { margin: 0, fontSize: '14.5px', lineHeight: 1.8 } },
                  '案头暂无待批奏折。您仍可直接在右侧「御笔自由手写圣旨」区下达任何天子敕令（如：微服查税、离间外邦、减免赋役、提拔重臣等），AI 将结合当下国势即时推演后果，也可回紫禁城推进至下月！'
                )
              )
        ),

        // Keep the quoted amounts next to the decision on a first assignment.
        h(
          'div',
          { className: 'tm02-page', key: currentMem?.id || 'edict' },
          firstAssignment && optionPanel,
          h(
            'div',
            { className: 'tm02-ai-box' },
            h(
              'div',
              { className: 'tm02-ai-head' },
              h(
                'strong',
                { style: { fontSize: '15px', color: '#8A1A13' } },
                currentMem ? '另拟朱批' : '亲拟圣旨'
              ),
              CinnabarSeal ? h(CinnabarSeal, { text: '御览之宝', size: 38 }) : null
            ),
            h('textarea', {
              className: 'tm02-ai-textarea',
              value: decreeText,
              maxLength: 320,
              disabled: busy,
              placeholder: firstAssignment
                ? '另写批示可在此落笔。按折中金额拨银，请选上方方案批红。'
                : currentMem ? '写下要办的事、银两和期限，可先点六科预核。'
                : '在此自由手写任何圣旨，如：发内帑赈济陕北灾民、微服出宫察访盐商、遣使通商南洋…',
              'aria-label': '御笔手写朱批或圣旨',
              onChange: e => {
                setDecreeText(e.target.value);
                setDecreePreview('');
              },
            }),
            !firstAssignment && h(
              'div',
              { className: 'tm02-chip-row' },
              [
                '准奏，但减半拨银并严核账目',
                '驳回此议！先恤民力再谈加派',
                '着锦衣卫暗中彻查背后隐情',
                '发内帑补贴太仓，星夜驰援边关',
              ].map((tip, idx) =>
                h(
                  'button',
                  {
                    key: idx,
                    type: 'button',
                    className: 'tm02-chip',
                    disabled: busy,
                    onClick: () => {
                      sound('brush', props.playSfx);
                      setDecreeText(tip);
                    },
                  },
                  tip
                )
              )
            ),
            decreePreview
              ? h('div', { style: { fontSize: '12px', color: '#5A4326', background: 'rgba(184,149,79,0.16)', padding: '6px 9px', borderRadius: '4px' } }, `六科预核：${decreePreview}`)
              : null,
            h(
              'div',
              { style: { display: 'flex', justifyContent: 'space-between', alignItems: 'center', gap: '8px', flexWrap: 'wrap' } },
              h(
                'div',
                { style: { display: 'flex', gap: '6px' } },
                typeof props.onPreviewFreeform === 'function'
                  ? h(
                      'button',
                      {
                        type: 'button',
                        className: 'tm02-nav-arrow',
                        disabled: busy || !decreeText.trim(),
                        onClick: async () => {
                          const prev = await props.onPreviewFreeform(decreeText.trim());
                          const note = (prev?.receipts || []).map(r => r.summary || r.reason).filter(Boolean).join('；');
                          setDecreePreview(note || '六科核准：AI 将依圣意动态裁决并触发朝局连锁反响');
                        },
                      },
                      '六科预核'
                    )
                  : null,
                decreeText.trim()
                  ? h(
                      'button',
                      {
                        type: 'button',
                        className: 'tm02-nav-arrow',
                        disabled: busy,
                        onClick: () => {
                          setDecreeText('');
                          setDecreePreview('');
                        },
                      },
                      '清空'
                    )
                  : null
              ),
              h(
                'button',
                {
                  type: 'button',
                  className: 'tm02-lacquer-btn crimson',
                  style: { padding: '7px 16px', fontSize: '13.5px', letterSpacing: '0.08em' },
                  disabled: busy || !decreeText.trim(),
                  onClick: handleHandwriteSubmit,
                },
                busy ? 'AI 推演中…' : currentMem ? '🔴 钤印颁行 · AI 推演手写朱批' : '🔴 钤印颁行 · AI 颁布圣旨'
              )
            )
          ),

          !firstAssignment && optionPanel
        )
      ),

      // Bottom Compact Bar (Execution Efficiency + Quick Navigation)
      h(
        'div',
        { className: 'tm02-bottom-bar' },
        h(
          'div',
          { className: 'tm02-left-controls' },
          h(
            'div',
            { className: 'tm02-exec-header' },
            h('span', null, `圣旨执行度 ${execRatePct}%`),
            h(
              'div',
              { className: 'tm02-exec-pillars' },
              h('span', null, `内阁平衡 ${cabBal}`),
              h('span', null, `考成法 ${kaochengOn ? '已行' : '未启'}`),
              h('span', null, `厂卫核账 ${auditPct}%`)
            )
          ),
          h(
            'div',
            { className: 'tm02-exec-track', role: 'progressbar', 'aria-valuenow': execRatePct, 'aria-valuemin': 0, 'aria-valuemax': 100 },
            h('div', { className: 'tm02-exec-fill', style: { width: `${execRatePct}%` } })
          )
        ),

        h(
          'div',
          { className: 'tm02-action-trio' },
          h(
            'button',
            {
              type: 'button',
              className: 'tm02-lacquer-btn',
              disabled: busy,
              onClick: () => {
                sound('scroll', props.playSfx);
                onNavigate?.(props.data?.emperorView?.courtOpen === false ? V4_SCREENS.AFTER_COURT : V4_SCREENS.COURT_DEBATE);
              },
            },
            props.data?.emperorView?.courtOpen === false ? '回宫安排行程' : '移驾早朝大厅'
          ),
          h(
            'button',
            {
              type: 'button',
              className: 'tm02-lacquer-btn',
              disabled: busy || memorials.length <= 1,
              onClick: handleDefer,
            },
            '暂搁看下折'
          ),
          h(
            'button',
            {
              type: 'button',
              className: 'tm02-lacquer-btn',
              disabled: busy,
              onClick: handleSpyAuthor,
            },
            spyButtonLabel
          )
        )
      )
    );
  };
}
