import { V4_SCREENS, createPlayerIntent } from '../contracts.mjs';
import { DESK_COURT_OCTAGON_NODES } from './desk-and-court-data.mjs';

export function createCourtScrollScreen({
  DESK_COURT_CSS,
  React,
  resolveAssetUrl,
  playSfx,
  resolvePortrait,
  renderReturnSeal,
  renderStatBar,
  h,
  assetUrl,
  sound,
  goBackMap,
 }) {
  return function CourtScrollScreen(props) {
    const { data, busy, onIntent, onNavigate } = props;
    const song = data.meta.scenarioId === 'song_1140';
    const bureau = song ? '皇城司' : '厂卫';
    const offices = data?.frameworkMeta?.offices || [];
    const officesMap = data?.courtView?.offices || {};
    const ministersMap = data?.courtView?.ministers || {};
    const allMinisters = Object.values(ministersMap);

    // Default to Revenue Minister (Bi Ziyan) to echo Concept Art 03, or first available
    const defaultMinId = officesMap.ministry_revenue || officesMap.grand_secretary || allMinisters[0]?.id || '';
    const [selectedId, setSelectedId] = React.useState(defaultMinId);
    const [activePopover, setActivePopover] = React.useState('none'); // 'none' | 'appoint' | 'punish'
    const [targetOffice, setTargetOffice] = React.useState(offices[0]?.id || 'grand_secretary');

    const selected = ministersMap[selectedId] || ministersMap[defaultMinId] || allMinisters[0] || null;
    const bgUrl = assetUrl('bg_03_court_palace.jpg', props.resolveAssetUrl);

    const coreOfficeIds = new Set(DESK_COURT_OCTAGON_NODES.map(n => n.officeId));
    const extraMinisters = allMinisters.filter(m => !m.officeId || !coreOfficeIds.has(m.officeId));

    const cabBalance = data?.courtView?.cabinetVsEunuchBalance ?? 50;
    const scaleTiltDeg = Math.max(-12, Math.min(12, ((50 - cabBalance) / 50) * 14));

    const hasActiveHook = Boolean(selected && selected.hookStrength !== 'none' && !selected.hookConsumed);
    const esp = data?.espionageView || { agentsActive: 0, agentsTotal: 8, missions: [] };
    const isSpyingSelected = Boolean(selected && (esp.missions || []).some(ms => ms.targetMinisterId === selected.id));

    const consorts = Object.values(data?.haremView?.consorts || {});
    const linkedConsort = selected?.clanId ? consorts.find(c => c.clanId === selected.clanId) : null;

    const integrityNum =
      typeof selected?.integrityPerceived === 'number'
        ? selected.integrityPerceived
        : selected?.integrityPerceived?.low !== undefined
          ? Math.round((selected.integrityPerceived.low + selected.integrityPerceived.high) / 2)
          : 60;
    const integrityDisplay =
      typeof selected?.integrityPerceived === 'number'
        ? String(selected.integrityPerceived)
        : selected?.integrityPerceived?.low !== undefined
          ? `风闻 ${selected.integrityPerceived.low}~${selected.integrityPerceived.high}`
          : '风闻';

    const loyaltyVal = selected?.loyaltyKnown !== null && selected?.loyaltyKnown !== undefined ? selected.loyaltyKnown : 55;
    const loyaltyDisplay =
      selected?.loyaltyKnown !== null && selected?.loyaltyKnown !== undefined ? String(selected.loyaltyKnown) : '风闻';

    const hookBannerText = !selected
      ? bureau + '暗档 · 未择员臣'
      : selected.blackmailed
        ? '黑档在握 · 畏威效死'
        : hasActiveHook
          ? selected.hookStrength === 'strong'
            ? bureau + '铁证 · 贪墨强把柄'
            : bureau + '密报 · 私受弱把柄'
          : isSpyingSelected
            ? '奉旨密查中…'
            : bureau + '暗档 · 暂无把柄';

    return h(
      'section',
      { className: 'tm03-root tm-scene-stage', 'aria-label': '百官名册' },
      h('style', null, DESK_COURT_CSS),
      h('div', {
        className: 'tm-v4-bg-plate',
        style: bgUrl ? { backgroundImage: `url("${bgUrl}")` } : undefined,
      }),

      // Top Dark Lacquer Header Strip
      h(
        'header',
        { className: 'tm03-header' },
        h('div', { className: 'tm03-title-scroll' }, song ? '垂拱殿 · 宰执与百官' : data.meta.scenarioId === 'ming_1542_jiajing' ? '无逸殿 · 内阁六部' : '奉天殿 · 内阁六部'),
        h(
          'div',
          { className: 'tm03-header-right' },
          h(
            'button',
            {
              type: 'button',
              className: 'tm03-exam-btn',
              disabled: busy,
              title: '御前阅卷、追问策论，或另荐人选',
              onClick: () => props.onOpenSelection('exam'),
            },
            '诏开恩科'
          ),
          renderReturnSeal({ label: props.returnLabel || '回紫禁城', variant: 'inline', onClick: () => goBackMap(props) })
        )
      ),

      // Main Split: 66% Octagonal Network | 34% Stitched Assessment Book
      h(
        'div',
        { className: 'tm03-body' },
        // Left 66%: Octagonal Hierarchy Network
        h(
          'div',
          { className: 'tm03-network-stage' },
          // SVG Golden Ring & Crimson Cross-Check Arcs (1:1 vs concept art 03)
          h(
            'svg',
            {
              viewBox: '0 0 1000 620',
              preserveAspectRatio: 'none',
              style: { position: 'absolute', inset: 0, width: '100%', height: '100%', pointerEvents: 'none', zIndex: 2 },
              'aria-hidden': 'true',
            },
            // Outer Antique-Gold Hierarchy Ring
            h('path', {
              d: 'M 270 124 Q 145 190 120 310 Q 155 470 340 520 Q 500 548 660 520 Q 845 470 880 310 Q 855 190 730 124',
              fill: 'none',
              stroke: 'rgba(184, 149, 79, 0.72)',
              strokeWidth: 4.5,
            }),
            // Inner Gold Balance Arcs
            h('path', {
              d: 'M 270 124 Q 315 245 340 348 L 340 520',
              fill: 'none',
              stroke: 'rgba(184, 149, 79, 0.45)',
              strokeWidth: 2.5,
            }),
            h('path', {
              d: 'M 730 124 Q 685 245 660 348 L 660 520',
              fill: 'none',
              stroke: 'rgba(184, 149, 79, 0.45)',
              strokeWidth: 2.5,
            }),
            // Crimson Faction Tension Brush Arcs (Cabinet <-> Eunuch & Ministries)
            h('path', {
              d: 'M 175 290 Q 430 220 740 278',
              fill: 'none',
              stroke: 'rgba(158, 34, 27, 0.68)',
              strokeWidth: 4.2,
              strokeLinecap: 'round',
            }),
            h('path', {
              d: 'M 280 246 Q 485 300 692 224',
              fill: 'none',
              stroke: 'rgba(158, 34, 27, 0.48)',
              strokeWidth: 3,
              strokeLinecap: 'round',
            }),
            h('path', {
              d: 'M 380 392 Q 500 448 625 512',
              fill: 'none',
              stroke: 'rgba(158, 34, 27, 0.62)',
              strokeWidth: 3.8,
              strokeLinecap: 'round',
            }),
            h('path', {
              d: 'M 620 392 Q 500 448 378 512',
              fill: 'none',
              stroke: 'rgba(158, 34, 27, 0.62)',
              strokeWidth: 3.8,
              strokeLinecap: 'round',
            })
          ),

          // Center Golden Balance Scales (内阁票拟 — 司礼批红)
          h(
            'div',
            { className: 'tm03-scale-center' },
            h(
              'svg',
              { width: 92, height: 68, viewBox: '0 0 100 74', role: 'img', 'aria-label': '内阁司礼制衡天平' },
              h('line', { x1: 50, y1: 10, x2: 50, y2: 64, stroke: '#9E7937', strokeWidth: 3.5 }),
              h('path', { d: 'M 34 65 L 66 65 L 58 58 L 42 58 Z', fill: '#A8823D' }),
              h(
                'g',
                { transform: `rotate(${scaleTiltDeg} 50 18)` },
                h('line', { x1: 16, y1: 18, x2: 84, y2: 18, stroke: '#B8954F', strokeWidth: 3 }),
                h('line', { x1: 20, y1: 18, x2: 14, y2: 40, stroke: '#9E7937', strokeWidth: 1.4 }),
                h('line', { x1: 20, y1: 18, x2: 26, y2: 40, stroke: '#9E7937', strokeWidth: 1.4 }),
                h('path', { d: 'M 10 40 Q 20 48 30 40 Z', fill: '#C5A054' }),
                h('line', { x1: 80, y1: 18, x2: 74, y2: 40, stroke: '#9E7937', strokeWidth: 1.4 }),
                h('line', { x1: 80, y1: 18, x2: 86, y2: 40, stroke: '#9E7937', strokeWidth: 1.4 }),
                h('path', { d: 'M 70 40 Q 80 48 90 40 Z', fill: '#C5A054' })
              ),
              h('circle', { cx: 50, cy: 14, r: 4, fill: '#D9B669' })
            ),
            h('div', { className: 'tm03-scale-label' }, song ? `宰执拟议 ${cabBalance} — 内侍传旨 ${100 - cabBalance}` : `内阁票拟 ${cabBalance} — 司礼批红 ${100 - cabBalance}`)
          ),

          // 8 Octagonal Official Nodes
          DESK_COURT_OCTAGON_NODES.map(node => {
            const holderId = officesMap[node.officeId];
            const holder = holderId ? ministersMap[holderId] : null;
            const isSelected = Boolean(holder && selected && holder.id === selected.id);
            const portraitUrl = holder ? assetUrl(resolvePortrait(holder), props.resolveAssetUrl) : '';
            const role = data.chapter ? holder?.officeTitle || offices.find(o => o.id === node.officeId)?.title || node.title : node.title;
            const labelTag = h('span', { className: 'tm03-oct-title-tag' }, role);
            const octEl = h(
              'div',
              { className: 'tm03-oct-frame' },
              h(
                'div',
                { className: 'tm03-oct-inner' },
                holder && portraitUrl
                  ? h('img', { src: portraitUrl, alt: `${role} ${holder.name}` })
                  : h(
                      'span',
                      { style: { fontSize: '12px', color: holder ? '#2B2219' : '#9E221B', fontWeight: 700, textAlign: 'center', padding: '4px' } },
                      holder ? holder.name : '员缺待补'
                    )
              )
            );
            return h(
              'button',
              {
                key: node.officeId,
                type: 'button',
                className: 'tm03-oct-node' + (isSelected ? ' active' : ''),
                style: { left: `${node.x}%`, top: `${node.y}%` },
                onClick: () => {
                  sound('click', props.playSfx);
                  setActivePopover('none');
                  if (holder) {
                    setSelectedId(holder.id);
                  } else {
                    setTargetOffice(node.officeId);
                    setActivePopover('appoint');
                  }
                },
              },
              node.side === 'left' ? labelTag : null,
              octEl,
              node.side === 'right' ? labelTag : null
            );
          }),

          // Subtle Extra Roster Strip (Jinyiwei Commander / Idle Nobles / Consort Kin)
          extraMinisters.length > 0
            ? h(
                'div',
                { className: 'tm03-extra-roster' },
                extraMinisters.map(m =>
                  h(
                    'button',
                    {
                      key: m.id,
                      type: 'button',
                      className: 'tm03-extra-pill' + (selected?.id === m.id ? ' active' : ''),
                      onClick: () => {
                        sound('click', props.playSfx);
                        setActivePopover('none');
                        setSelectedId(m.id);
                      },
                    },
                    `${m.officeTitle}·${m.name}`
                  )
                )
              )
            : null
        ),

        // Right 34%: Thread-Stitched Assessment Folio (吏部考功册)
        h(
          'aside',
          { className: 'tm03-book-col' },
          selected
            ? h(
                'div',
                { className: 'tm03-stitched-book tm-stitched-book' },
                h('div', { className: 'tm03-book-head' }, '吏部考功册'),

                h(
                  'div',
                  { className: 'tm03-dossier-hero' },
                  h('div', { className: 'tm03-hero-vname' }, `${selected.officeTitle}·${selected.name}`),
                  h(
                    'div',
                    { className: 'tm03-hero-portrait' },
                    assetUrl(resolvePortrait(selected), props.resolveAssetUrl)
                      ? h('img', {
                          src: assetUrl(resolvePortrait(selected), props.resolveAssetUrl),
                          alt: selected.name,
                        })
                      : h('div', { style: { height: '100%', display: 'grid', placeItems: 'center', fontWeight: 700 } }, selected.name)
                  ),
                  h('div', { className: 'tm03-faction-vstamp' }, selected.factionName)
                ),

                h(
                  'div',
                  { className: 'tm03-stats-stack' },
                  renderStatBar({ label: '治政', value: selected.governance, displayValue: String(selected.governance), tone: 'gold' }),
                  renderStatBar({ label: '忠诚', value: loyaltyVal, displayValue: loyaltyDisplay, tone: 'gold' }),
                  renderStatBar({ label: '清廉', value: integrityNum, displayValue: integrityDisplay, tone: 'gold' }),
                  renderStatBar({ label: '威望', value: selected.prestige, displayValue: String(selected.prestige), tone: 'gold' })
                ),

                h('div', { className: 'tm03-hook-stamp' }, hookBannerText),

                // Optional Compact Popover for Office Reassignment or Punishment
                activePopover === 'appoint'
                  ? h(
                      'div',
                      { className: 'tm03-inline-pop' },
                      h('strong', null, `择定调任官职（${selected.name}）：`),
                      h(
                        'div',
                        { style: { display: 'flex', gap: '6px' } },
                        h(
                          'select',
                          {
                            value: targetOffice,
                            onChange: e => setTargetOffice(e.target.value),
                            style: { flex: 1, padding: '5px', background: '#EFE5D1', border: '1px solid #6E5838', fontFamily: 'inherit' },
                          },
                          offices.map(o => h('option', { key: o.id, value: o.id }, o.title + ' · ' + (ministersMap[officesMap[o.id]]?.name || '空缺')))
                        ),
                        h(
                          'button',
                          {
                            type: 'button',
                            className: 'tm03-wood-btn',
                            style: { padding: '5px 10px', fontSize: '12px' },
                            disabled: busy || selected.officeId === targetOffice,
                            onClick: async () => {
                              const ok = await onIntent(
                                createPlayerIntent('EXECUTE_OPS', {
                                  ops: [{ type: 'APPOINT_OFFICE', ministerId: selected.id, officeId: targetOffice }],
                                }),
                                { sfx: 'seal', sealText: '诏授官职' }
                              );
                              if (ok !== false) setActivePopover('none');
                            },
                          },
                          '诏授'
                        )
                      )
                    )
                  : activePopover === 'punish'
                    ? h(
                        'div',
                        { className: 'tm03-inline-pop' },
                        h(
                          'strong',
                          { style: { color: '#9E221B' } },
                          linkedConsort
                            ? `慎裁：${selected.name}系「${linkedConsort.name}」外戚同宗`
                            : `择定惩处「${selected.name}」：`
                        ),
                        h(
                          'div',
                          { style: { display: 'flex', gap: '6px' } },
                          h(
                            'button',
                            {
                              type: 'button',
                              className: 'tm03-wood-btn',
                              style: { flex: 1, padding: '5px 6px', fontSize: '12px' },
                              disabled: busy,
                              onClick: async () => {
                                const ok = await onIntent(
                                  createPlayerIntent('EXECUTE_OPS', {
                                    ops: [{ type: 'PUNISH_MINISTER', ministerId: selected.id, severity: 'dismissed' }],
                                  }),
                                  { sfx: 'seal', sealText: '削籍革职' }
                                );
                                if (ok !== false) setActivePopover('none');
                              },
                            },
                            '削籍革职'
                          ),
                          h(
                            'button',
                            {
                              type: 'button',
                              className: 'tm03-wood-btn danger',
                              style: { flex: 1, padding: '5px 6px', fontSize: '12px' },
                              disabled: busy,
                              onClick: async () => {
                                const ok = await onIntent(
                                  createPlayerIntent('EXECUTE_OPS', {
                                    ops: [{ type: 'PUNISH_MINISTER', ministerId: selected.id, severity: 'imprisoned' }],
                                  }),
                                  { sfx: 'drum', sealText: '拿送诏狱' }
                                );
                                if (ok !== false) setActivePopover('none');
                              },
                            },
                            '拿送诏狱'
                          ),
                          h(
                            'button',
                            {
                              type: 'button',
                              className: 'tm03-wood-btn',
                              style: { padding: '5px 8px', fontSize: '12px' },
                              onClick: () => setActivePopover('none'),
                            },
                            '罢'
                          )
                        )
                      )
                    : null,

                // Carved Woodblock & Private Banquet AI Theater Command Bar
                h(
                  'div',
                  { className: 'tm03-btn-stack' },
                  h(
                    'div',
                    { className: 'tm03-btn-grid' },
                    h(
                      'button',
                      {
                        type: 'button',
                        className: 'tm03-wood-btn',
                        onClick: () => {
                          sound('scroll', props.playSfx);
                          onNavigate?.(V4_SCREENS.STAGE_AUDIENCE, {
                            subjectKind: 'minister',
                            subjectId: selected.id,
                          });
                        },
                      },
                      '暖阁召对'
                    ),
                    h(
                      'button',
                      {
                        type: 'button',
                        className: 'tm03-wood-btn banquet',
                        disabled: busy,
                        title: `邀 ${selected.name} 赴御前夜宴，私下问话`,
                        onClick: async () => {
                          if (data?.emperorView) {
                            const ok = await onIntent(
                              createPlayerIntent('START_AFTER_COURT_SCENE', {
                                venueId: 'private_banquet',
                                partnerKind: 'minister',
                                partnerId: selected.id,
                              }),
                              { sfx: 'goblet', sealText: '御前夜宴' }
                            );
                            if (ok !== false) {
                              onNavigate?.(V4_SCREENS.AI_THEATER || '12_ai_drama_theater', {
                                venueId: 'private_banquet',
                                subjectKind: 'minister',
                                subjectId: selected.id,
                              });
                            }
                          } else {
                            sound('scroll', props.playSfx);
                            onNavigate?.(V4_SCREENS.STAGE_AUDIENCE, {
                              subjectKind: 'minister',
                              subjectId: selected.id,
                            });
                          }
                        },
                      },
                      '夜宴私晤'
                    )
                  ),
                  h(
                    'div',
                    { className: 'tm03-btn-grid-3' },
                    h(
                      'button',
                      {
                        type: 'button',
                        className: 'tm03-wood-btn',
                        disabled: busy,
                        onClick: () => {
                          sound('click', props.playSfx);
                          setActivePopover(activePopover === 'appoint' ? 'none' : 'appoint');
                        },
                      },
                      '升迁调任'
                    ),
                    h(
                      'button',
                      {
                        type: 'button',
                        className: 'tm03-wood-btn',
                        disabled: busy || selected.hookConsumed || (!hasActiveHook && (isSpyingSelected || esp.agentsActive >= esp.agentsTotal)),
                        onClick: async () => {
                          if (hasActiveHook) {
                            await onIntent(
                              createPlayerIntent('EXECUTE_OPS', {
                                ops: [
                                  { type: 'BLACKMAIL_MINISTER', ministerId: selected.id },
                                  { type: 'CONSUME_MINISTER_HOOK', ministerId: selected.id },
                                ],
                              }),
                              { sfx: 'seal', sealText: '留柄施压' }
                            );
                          } else {
                            await onIntent(
                              createPlayerIntent('EXECUTE_OPS', {
                                ops: [{ type: 'DISPATCH_JINYIWEI_INVESTIGATION', targetMinisterId: selected.id }],
                              }),
                              { sfx: 'whisper' }
                            );
                          }
                        },
                      },
                      selected.hookConsumed ? '密案已结' : hasActiveHook ? '以柄施压' : isSpyingSelected ? '暗查在途' : '密遣暗查'
                    ),
                    h(
                      'button',
                      {
                        type: 'button',
                        className: 'tm03-wood-btn danger',
                        disabled: busy,
                        onClick: () => {
                          sound('click', props.playSfx);
                          setActivePopover(activePopover === 'punish' ? 'none' : 'punish');
                        },
                      },
                      '革职下狱'
                    )
                  )
                )
              )
            : null
        )
      )
    );
  };
}
