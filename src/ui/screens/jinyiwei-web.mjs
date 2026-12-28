import { investigationProgress } from '../../kernel/monthly-budget.mjs';
import { orderTerms } from '../../kernel/order-terms.mjs';
import { createPlayerIntent } from '../contracts.mjs';
import { SHADOW_WEB_SLOTS } from './fiscal-and-shadow-data.mjs';

export function createJinyiweiWebScreen({
  FISCAL_SHADOW_CSS,
  React,
  resolveAssetUrl,
  playSfx,
  resolvePortrait,
  renderReturnSeal,
  h,
  assetUrl,
  sound,
  goBackMap,
 }) {
  return function JinyiweiWebScreen(props) {
    const { data, busy, onIntent } = props;
    const song = data.meta.scenarioId === 'song_1140';
    const bureau = song ? '皇城司' : '锦衣卫北镇抚司';
    const agent = song ? '亲事官' : '缇骑';
    const seat = song ? '临安行在' : data.meta.scenarioId === 'ming_1542_jiajing' ? '西苑' : '紫禁城';
    const esp = data?.espionageView || {
      agentsTotal: 8,
      agentsActive: 0,
      auditCoverage: 0.25,
      missions: [],
      hooks: {},
    };
    const ministersMap = data?.courtView?.ministers || {};
    const allMinisters = Object.values(ministersMap);
    const officesMap = data?.courtView?.offices || {};

    // Prioritize 5 signature targets matching Concept Art 06 (Revenue, Eunuch, War, Qingliu/Works, Consort-Kin Zhou Kui)
    const preferredIds = [
      officesMap.ministry_revenue,
      officesMap.ceremonial_eunuch,
      officesMap.ministry_war,
      officesMap.ministry_works || officesMap.grand_secretary,
      allMinisters.find(m => m.factionId === 'consort_kin' && !m.officeId)?.id || officesMap.ministry_personnel,
    ].filter(Boolean);

    const orderedPool = [];
    const seen = new Set();
    for (const id of preferredIds) {
      if (ministersMap[id] && !seen.has(id)) {
        seen.add(id);
        orderedPool.push(ministersMap[id]);
      }
    }
    for (const m of allMinisters) {
      if (!seen.has(m.id)) {
        seen.add(m.id);
        orderedPool.push(m);
      }
    }

    const urgent = orderedPool.find(m => esp.hooks[m.id]?.investigated && !esp.hooks[m.id].consumed);
    const target = ministersMap[props.navContext?.subjectId] || urgent || orderedPool[0];
    const [selectedTargetId, setSelectedTargetId] = React.useState(target?.id);
    const selectedIndex = Math.max(0, orderedPool.findIndex(m => m.id === selectedTargetId));
    const pageSize = 5;
    const page = Math.floor(selectedIndex / pageSize);
    const pageCount = Math.ceil(orderedPool.length / pageSize);
    const visibleTargets = orderedPool.slice(page * pageSize, (page + 1) * pageSize);

    const selected = ministersMap[selectedTargetId] || visibleTargets[0] || allMinisters[0] || null;

    const bgUrl = assetUrl('bg_06_beijing_rubbing.jpg', props.resolveAssetUrl);

    const selectedHook = selected ? esp.hooks?.[selected.id] || null : null;
    const selectedMission = selected ? (esp.missions || []).find(ms => ms.targetMinisterId === selected.id) || null : null;
    const hasUsableHook = Boolean(selectedHook?.investigated && !selectedHook?.consumed);
    const idleAgents = Math.max(0, (esp.agentsTotal || 0) - (esp.agentsActive || 0));

    const proofBadgeText = !selected
      ? '待择密查'
      : hasUsableHook
        ? selectedHook.strength === 'strong'
          ? '铁证如山 · 强把柄'
          : '风闻有据 · 弱把柄'
        : selectedHook?.consumed
          ? '黑档已核销结案'
          : selectedMission
            ? `${agent}暗盯中 · ${selectedMission.progress}%`
            : '风闻待核';

    const integrityText =
      typeof selected?.integrityPerceived === 'number'
        ? `${selected.integrityPerceived}（实核）`
        : selected?.integrityPerceived?.low !== undefined
          ? `风闻 ${selected.integrityPerceived.low}~${selected.integrityPerceived.high}`
          : '未详';

    const gain = investigationProgress(data.fiscalView.levers.espionageBudget, data.fiscalView.budgetInputs.investigationGain);
    const months = Math.ceil((100 - (selectedMission?.progress || 0)) / gain);
    const seizure = { type: 'CONFISCATE_ILLICIT_ESTATE', ministerId: selected?.id };
    const kin = selected?.clanId && Object.values(data.haremView.consorts).find(c => c.clanId === selected.clanId);
    const dossierNarrative = hasUsableHook
      ? '若抄没，' + orderTerms(data, [seizure]).effect + '。' + (kin ? '此案也会牵动' + kin.name + '。' : '') +
        '若留中示警，可让此人更尽力办差。证据只能用一次。'
      : selectedHook?.consumed ? '此案已结，原档封存。' + (selected?.blackmailed ? '此人畏威，奉旨办事更尽力。' : '')
      : (selectedMission ? '已派' + agent + '。' : '暗查占用一名' + agent + '。') +
        '照当前密费，每月查 ' + gain + '%，约 ' + months + ' 个月后呈报。';

    return h(
      'section',
      { className: 'tm06-root tm-scene-stage', 'aria-label': bureau + '密网' },
      h('style', null, FISCAL_SHADOW_CSS),
      h('div', {
        className: 'tm-v4-bg-plate',
        style: bgUrl ? { backgroundImage: `url("${bgUrl}")` } : undefined,
      }),

      // Top Obsidian Bar
      h(
        'header',
        { className: 'tm06-header' },
        h(
          'div',
          { className: 'tm06-title-group' },
          h('span', { className: 'tm06-title' }, bureau + ' · 察事密网')
        ),
        h(
          'div',
          { className: 'tm06-header-right' },
          h(
            'div',
            { className: 'tm06-agent-badge' },
            `${song ? '行在' : '在京'}暗桩 ${esp.agentsActive}/${esp.agentsTotal} ｜ 账册暗核 ${Math.round((esp.auditCoverage || 0) * 100)}%`
          ),
          h(
            'button',
            {
              type: 'button',
              className: 'tm06-audit-btn',
              disabled: busy || !!data.courtView.plans.audit.blocked,
              title: data.courtView.plans.audit.effect,
              onClick: () => {
                onIntent(
                  createPlayerIntent('EXECUTE_OPS', {
                    ops: [{ type: 'TIGHTEN_AUDIT_SWEEP' }],
                  }),
                  { sfx: 'whisper' }
                );
              },
            },
            data.courtView.plans.audit.blocked || '查账 +' + data.emperorView.benefits.auditPoints + ' 个百分点'
          ),
          renderReturnSeal({ label: props.returnLabel || '回紫禁城', variant: 'inline', onClick: () => goBackMap(props) })
        )
      ),

      // Main 62% Forbidden City Red-Silk Web | 38% Bamboo-Slip Top-Secret Dossier
      h(
        'div',
        { className: 'tm06-body' },
        h(
          'div',
          { className: 'tm06-web-stage' },
          // SVG Scarlet Silk Threads radiating from Forbidden City Hub (54.5%, 51%)
          h(
            'svg',
            {
              viewBox: '0 0 100 100',
              preserveAspectRatio: 'none',
              style: { position: 'absolute', inset: 0, width: '100%', height: '100%', pointerEvents: 'none', zIndex: 6 },
              'aria-hidden': 'true',
            },
            visibleTargets.map((m, idx) => {
              const slot = SHADOW_WEB_SLOTS[idx];
              if (!slot) return null;
              const isSel = selected && selected.id === m.id;
              const hk = esp.hooks?.[m.id];
              const activeRed = Boolean((hk?.investigated && !hk?.consumed) || isSel);
              return h('line', {
                key: m.id,
                x1: 54.5,
                y1: 51,
                x2: slot.x,
                y2: slot.y,
                stroke: activeRed ? '#D93125' : '#9E221B',
                strokeWidth: activeRed ? 0.55 : 0.35,
                strokeDasharray: hk?.investigated ? undefined : '1.4 0.8',
                opacity: activeRed ? 0.96 : 0.72,
              });
            })
          ),

          // Forbidden City Center Hub
          h('div', { className: 'tm06-hub-plaque' }, seat),

          // Thread Status Tags + 5 Target Portraits
          visibleTargets.map((m, idx) => {
            const slot = SHADOW_WEB_SLOTS[idx];
            if (!slot) return null;
            const hk = esp.hooks?.[m.id];
            const ms = (esp.missions || []).find(x => x.targetMinisterId === m.id);
            const hooked = Boolean(hk?.investigated && !hk?.consumed);
            const tagText = hooked
              ? '已掌握把柄'
              : m.blackmailed
                ? '已留柄挟制'
                : ms
                  ? `监听中 ${ms.progress}%`
                  : '未立暗档';
            const isSel = selected && selected.id === m.id;
            const pUrl = assetUrl(resolvePortrait(m), props.resolveAssetUrl);

            return h(
              React.Fragment,
              { key: m.id },
              h(
                'div',
                {
                  className: 'tm06-thread-tag' + (hooked ? ' hooked' : ''),
                  style: {
                    left: `${slot.tagX}%`,
                    top: `${slot.tagY}%`,
                    transform: `translate(-50%, -50%) rotate(${slot.angle}deg)`,
                  },
                },
                tagText
              ),
              h(
                'button',
                {
                  type: 'button',
                  className: 'tm06-target-node' + (isSel ? ' selected' : ''),
                  style: { left: `${slot.x}%`, top: `${slot.y}%` },
                  onClick: () => {
                    sound('whisper', props.playSfx);
                    setSelectedTargetId(m.id);
                  },
                },
                h(
                  'div',
                  { className: 'tm06-portrait-ring' },
                  pUrl
                    ? h('img', { src: pUrl, alt: m.name })
                    : h('div', { style: { width: '100%', height: '100%', display: 'grid', placeItems: 'center', background: '#262019' } }, m.name)
                ),
                h('span', { className: 'tm06-node-tag' }, `${m.officeTitle}·${m.name}`)
              )
            );
          }),

          pageCount > 1
            ? h(
                'div',
                { className: 'tm06-swap-bar' },
                h(
                  'button',
                  {
                    type: 'button',
                    className: 'tm06-swap-btn',
                    onClick: () => {
                      sound('scroll', props.playSfx);
                      setSelectedTargetId(orderedPool[((page + 1) % pageCount) * pageSize].id);
                    },
                  },
                  '换察京官 · ' + (page + 1) + '/' + pageCount + ' ›'
                )
              )
            : null
        ),

        // Right 38%: Bamboo-Slip & Wax-Seal Top-Secret Dossier
        h(
          'aside',
          { className: 'tm06-dossier-col' },
          selected
            ? h(
                'div',
                { className: 'tm06-dossier-wrap tm-bamboo-dossier' },
                h('div', { className: 'tm06-bamboo-spine', 'aria-hidden': 'true' }),
                h(
                  'div',
                  { className: 'tm06-dossier-sheet' },
                  // Decorative Crimson Wax Seal on right edge
                  h(
                    'svg',
                    { className: 'tm06-wax-seal', viewBox: '0 0 60 60', 'aria-hidden': 'true' },
                    h('circle', { cx: 30, cy: 30, r: 24, fill: '#9A1F18', stroke: '#63100B', strokeWidth: 2.5 }),
                    h('circle', { cx: 30, cy: 30, r: 17, fill: 'none', stroke: '#D46055', strokeWidth: 1.5 }),
                    h(
                      'text',
                      { x: 30, y: 35, textAnchor: 'middle', fill: '#F7DFC9', fontSize: '14', fontWeight: '700' },
                      '密'
                    )
                  ),

                  h('div', { className: 'tm06-dossier-band' }, bureau + '绝密档'),

                  h(
                    'div',
                    { style: { display: 'flex', flexDirection: 'column', gap: '8px' } },
                    h('div', { className: 'tm06-case-head' }, `${selected.officeTitle} · ${selected.name}`),
                    h('div', { className: 'tm06-proof-stamp' + (hasUsableHook ? '' : ' muted') }, proofBadgeText),
                    h(
                      'div',
                      { style: { fontSize: '12.5px', color: '#4E4132', display: 'flex', gap: '12px', flexWrap: 'wrap' } },
                      h('span', null, `派系：${selected.factionName}`),
                      h('span', null, `清廉：${integrityText}`),
                      h('span', null, `忠悃：${selected.loyaltyKnown !== null ? selected.loyaltyKnown : '风闻莫测'}`)
                    ),
                    h('div', { className: 'tm06-case-body' }, dossierNarrative)
                  ),

                  // 3 Black-Gold Lacquer Buttons (1:1 vs Concept Art 06)
                  h(
                    'div',
                    { className: 'tm06-action-stack' },
                    hasUsableHook && h(
                      'button',
                      {
                        type: 'button',
                        className: 'tm06-dark-btn crimson',
                        disabled: busy || !hasUsableHook,
                        onClick: () => {
                          onIntent(
                            createPlayerIntent('EXECUTE_OPS', {
                              ops: [
                                { type: 'BLACKMAIL_MINISTER', ministerId: selected.id },
                                { type: 'CONSUME_MINISTER_HOOK', ministerId: selected.id },
                              ],
                            }),
                            { sfx: 'seal', sealText: '留柄要挟' }
                          );
                        },
                      },
                      '留中示警 · 收为己用'
                    ),
                    hasUsableHook && h(
                      'button',
                      {
                        type: 'button',
                        className: 'tm06-dark-btn',
                        disabled: busy || !hasUsableHook,
                        onClick: () => {
                          onIntent(
                            createPlayerIntent('EXECUTE_OPS', {
                              ops: [
                                { type: 'CONFISCATE_ILLICIT_ESTATE', ministerId: selected.id },
                                { type: 'CONSUME_MINISTER_HOOK', ministerId: selected.id },
                              ],
                            }),
                            { sfx: 'seal', sealText: '诏狱抄家' }
                          );
                        },
                      },
                      '抄没私庄 · 先偿积欠'
                    ),
                    hasUsableHook
                      ? !selected.disgraced && h(
                          'button',
                          {
                            type: 'button',
                            className: 'tm06-dark-btn',
                            disabled: busy,
                            onClick: () => {
                              onIntent(
                                createPlayerIntent('EXECUTE_OPS', {
                                  ops: [
                                    { type: 'PUNISH_MINISTER', ministerId: selected.id, severity: 'dismissed' },
                                    { type: 'CONSUME_MINISTER_HOOK', ministerId: selected.id },
                                  ],
                                }),
                                { sfx: 'drum', sealText: '革职拿问' }
                              );
                            },
                          },
                          '公开问责 · 革职'
                        )
                      : h(
                          'button',
                          {
                            type: 'button',
                            className: 'tm06-dark-btn',
                            'data-teach': 'investigate', disabled: busy || Boolean(selectedMission) || idleAgents <= 0 || Boolean(selectedHook?.investigated),
                            onClick: () => {
                              onIntent(
                                createPlayerIntent('EXECUTE_OPS', {
                                  ops: [{ type: 'DISPATCH_JINYIWEI_INVESTIGATION', targetMinisterId: selected.id }],
                                }),
                                { sfx: 'whisper' }
                              );
                            },
                          },
                          selectedMission
                            ? `${agent}暗查中 (${selectedMission.progress}%)`
                            : selectedHook?.investigated
                              ? '黑档已录库'
                              : '密遣' + agent + ' · 立案暗查'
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
