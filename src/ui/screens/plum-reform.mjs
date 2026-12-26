import { createPlayerIntent, formatSilverWan, formatRumorSilver } from '../contracts.mjs';
import { FISCAL_REFORM_NAME_MAP, PLUM_V4_COORDS } from './fiscal-and-shadow-data.mjs';

export function createPlumReformScreen({
  FISCAL_SHADOW_CSS,
  React,
  PlumPolicyTree,
  resolveAssetUrl,
  playSfx,
  triggerSealFx,
  renderReturnSeal,
  h,
  CarvedAbacus,
  FallbackAbacus,
  assetUrl,
  sound,
  goBackMap,
  PlumBlossomSvg,
 }) {
  return function PlumReformScreen(props) {
    const { data, busy, onIntent } = props;
    const fis = data?.fiscalView || {
      treasuryReported: 0,
      treasuryAuditedEstimate: 0,
      innerTreasury: 0,
      arrearsReported: 0,
      levers: { landTaxRate: 50, frontierStipendRate: 60, reliefBudget: 20, espionageBudget: 35 },
      reforms: {},
      reformLaunchCost: 150000,
    };
    const reformsMeta = data?.frameworkMeta?.reforms || [];

    // Default select first un-unlocked reform (e.g. 考成法) so CTA button is immediately actionable!
    const defaultReformId =
      reformsMeta.find(r => !fis.reforms?.[r.id]?.unlocked)?.id || reformsMeta[0]?.id || 'kaocheng';
    const [selectedReformId, setSelectedReformId] = React.useState(defaultReformId);
    const [selectedNodeObj, setSelectedNodeObj] = React.useState(null);

    const staticTreeNodes = fis.policyTechTree?.nodes || [];
    const customTreeNodes = Array.isArray(fis.customReformNodes) ? fis.customReformNodes : [];
    const combinedNodes = [...staticTreeNodes, ...customTreeNodes];
    const matchedTreeNode =
      selectedNodeObj && (selectedNodeObj.id === selectedReformId || selectedNodeObj.legacyAlias === selectedReformId)
        ? selectedNodeObj
        : combinedNodes.find(n => n.id === selectedReformId || n.legacyAlias === selectedReformId) || null;

    const legacyMatch = reformsMeta.find(r => r.id === selectedReformId || r.id === matchedTreeNode?.legacyAlias) || null;
    const activeReform = matchedTreeNode || legacyMatch || reformsMeta[0] || { id: 'kaocheng_law', name: '考成法', parentIds: [], prereqs: [] };
    const readReformSt = id => {
      if (!id) return { unlocked: false, progress: 0 };
      const aliasMap = { kaocheng_law: 'kaocheng', maritime_opening: 'maritime_trade', hongyi_cannon: 'red_barbarian_cannon' };
      const a = fis.reforms?.[id];
      const b = aliasMap[id] ? fis.reforms?.[aliasMap[id]] : null;
      return {
        unlocked: Boolean(a?.unlocked || b?.unlocked),
        progress: Math.max(Number(a?.progress) || 0, Number(b?.progress) || 0),
      };
    };
    const activeState = readReformSt(activeReform.id);
    const reqParents = Array.isArray(activeReform.parentIds) ? activeReform.parentIds : activeReform.prereqs || [];
    const prereqsMet = reqParents.every(p => readReformSt(p).unlocked);
    const excludedById = (activeReform.exclusiveWith || []).find(exId => {
      const ex = readReformSt(exId);
      return ex.unlocked || ex.progress > 0;
    });
    const resolvePolicyName = idOrName => {
      const key = String(idOrName || '').trim();
      if (!key) return '前置国策';
      return (
        combinedNodes.find(n => n.id === key || n.legacyAlias === key)?.name ||
        reformsMeta.find(rm => rm.id === key)?.name ||
        FISCAL_REFORM_NAME_MAP[key] ||
        key
      );
    };
    const missingPrereqNames =
      Array.isArray(activeReform.missingParentNames) && activeReform.missingParentNames.length > 0
        ? activeReform.missingParentNames.map(resolvePolicyName)
        : reqParents
            .filter(p => !readReformSt(p).unlocked)
            .map(resolvePolicyName);

    const bgUrl = assetUrl('bg_05_plum_scroll.jpg', props.resolveAssetUrl);

    const corrPer = fis.corruptionPerceived;
    const corrMid =
      typeof corrPer === 'number'
        ? corrPer
        : corrPer && typeof corrPer.low === 'number'
          ? Math.round((corrPer.low + corrPer.high) / 2)
          : 50;

    const commitLever = (lever, val) => {
      onIntent(
        createPlayerIntent('EXECUTE_OPS', {
          ops: [{ type: 'ADJUST_FISCAL_LEVER', lever, value: val }],
        }),
        { sfx: 'abacus' }
      );
    };

    const renderAbacusRow = ({ label, lever, value, hint }) => {
      if (CarvedAbacus) {
        return h(
          'div',
          { key: lever, title: hint },
          h(CarvedAbacus, {
            label,
            value,
            hint: '',
            disabled: busy,
            compact: true,
            onSlideSound: () => sound('abacus', props.playSfx),
            onCommit: v => commitLever(lever, v),
          })
        );
      }
      if (FallbackAbacus) {
        return h(FallbackAbacus, {
          key: lever,
          label,
          value,
          hint: '',
          disabled: busy,
          onCommit: v => commitLever(lever, v),
        });
      }
      return null;
    };

    const launchBtnLabel = activeState.unlocked
      ? `《${activeReform.name}》已成祖制`
      : activeState.progress > 0
        ? `《${activeReform.name}》推行中 · ${activeState.progress}%`
        : excludedById
          ? `与已行互斥路线冲突`
          : !prereqsMet
            ? `需先完成《${missingPrereqNames.slice(0, 2).join('、')}》`
            : `颁行新法 · 开启《${activeReform.name}》`;

    const canLaunchReform = !busy && !activeState.unlocked && activeState.progress === 0 && !excludedById && prereqsMet;

    return h(
      'section',
      { className: 'tm05-root tm-scene-stage', 'aria-label': '变法国策与户部度支' },
      h('style', null, FISCAL_SHADOW_CSS),
      h('div', {
        className: 'tm-v4-bg-plate',
        style: bgUrl ? { backgroundImage: `url("${bgUrl}")` } : undefined,
      }),

      // Top-left calligraphy title
      h(
        'div',
        { className: 'tm05-title-stamp' },
        h('h1', { className: 'tm05-title-h1' }, '变法国策与户部度支'),
        h('span', { className: 'tm05-title-seal' }, '度支考成')
      ),

      // Top-right carved square red seal 回紫禁城
      renderReturnSeal({ label: props.returnLabel || '回紫禁城', variant: 'square', onClick: () => goBackMap(props) }),

      // Left 59%: Living 29+ Node Song-Ming Ink Plum Policy Tech Tree (with legacy fallback)
      PlumPolicyTree
        ? h(
            'div',
            { className: 'tm05-tree-stage' },
            h(PlumPolicyTree, {
              data,
              reforms: fis.reforms,
              customReformNodes: fis.customReformNodes,
              policyTechTree: fis.policyTechTree,
              busy,
              selectedReformId,
              resolveAssetUrl: props.resolveAssetUrl || resolveAssetUrl,
              playSfx: props.playSfx || playSfx,
              triggerSealFx: props.triggerSealFx || props.onTriggerSeal || triggerSealFx,
              onSelectReform: node => {
                if (node?.id) {
                  setSelectedReformId(node.id);
                  setSelectedNodeObj(node);
                }
              },
              onLaunchReform: reformId => {
                onIntent(
                  createPlayerIntent('EXECUTE_OPS', {
                    ops: [{ type: 'START_REFORM', reformId }],
                  }),
                  { sfx: 'bloom', sealText: '颁行新法' }
                );
              },
              onSproutAiReform: payload => {
                onIntent(createPlayerIntent('SPROUT_AI_REFORM', payload), {
                  sfx: 'bloom',
                  sealText: '御笔续枝',
                });
              },
              onIntent,
            })
          )
        : h(
            React.Fragment,
            null,
            reformsMeta.map(rm => {
              const pt = PLUM_V4_COORDS[rm.id] || { x: 30, y: 40 };
              const st = fis.reforms?.[rm.id] || { unlocked: false, progress: 0 };
              const isSelected = rm.id === activeReform.id;
              const statusClass = st.unlocked ? 'unlocked' : st.progress > 0 ? 'active-progress' : 'locked';
              return h(
                'button',
                {
                  key: rm.id,
                  type: 'button',
                  className: `tm05-plum-node ${statusClass}${isSelected ? ' selected' : ''}`,
                  style: { left: `${pt.x}%`, top: `${pt.y}%` },
                  onClick: () => {
                    sound('bloom', props.playSfx);
                    setSelectedReformId(rm.id);
                  },
                },
                h(
                  'div',
                  { className: 'tm05-plum-medallion' },
                  h(PlumBlossomSvg, { unlocked: st.unlocked, inProgress: st.progress > 0 })
                ),
                h('span', { className: 'tm05-plum-label' }, rm.name),
                st.unlocked
                  ? h('span', { className: 'tm05-plum-sub' }, '朱梅盛放')
                  : st.progress > 0
                    ? h('span', { className: 'tm05-plum-sub' }, `推行 ${st.progress}%`)
                    : null
              );
            }),
            h(
              'div',
              { className: 'tm05-reform-note' },
              h('strong', { style: { color: '#8F1E17' } }, `《${activeReform.name}》`),
              h(
                'span',
                null,
                `：${PLUM_V4_COORDS[activeReform.id]?.desc || '兴利除弊，重振纲纪'} · 开局耗太仓银 ${formatSilverWan(fis.reformPrices?.[activeReform.id] ?? fis.reformLaunchCost)}`
              )
            )
          ),

      // Right 40%: Open Thread-Stitched Dual-Ledger Book (户部度支 · 明暗双账)
      h(
        'aside',
        { className: 'tm05-ledger-wrap' },
        h(
          'div',
          { className: 'tm05-ledger-book tm-stitched-book' },
          h('div', { className: 'tm05-ledger-title' }, '户部度支 · 明暗双账'),

          // Dual Ledger Comparison
          h(
            'div',
            { className: 'tm05-dual-box' },
            h(
              'div',
              { className: 'tm05-dual-row' },
              h('span', { style: { color: '#3F3428' } }, '户部奏报：'),
              h('strong', { style: { fontSize: '18px', color: '#1B1611' } }, formatSilverWan(fis.treasuryReported))
            ),
            h(
              'div',
              { className: 'tm05-dual-row' },
              h('span', { style: { color: '#3F3428' } }, '厂卫实核：'),
              h(
                'span',
                { className: 'tm05-audited-num' },
                `${formatRumorSilver(fis.treasuryAuditedEstimate)}${corrMid >= 50 ? '（截留偏重）' : ''}`,
                h(
                  'svg',
                  {
                    viewBox: '0 0 180 10',
                    preserveAspectRatio: 'none',
                    style: { position: 'absolute', left: 0, right: 0, bottom: 0, width: '100%', height: '6px' },
                    'aria-hidden': 'true',
                  },
                  h('path', {
                    d: 'M 2 6 Q 62 2 128 5 T 178 4',
                    fill: 'none',
                    stroke: '#B2281F',
                    strokeWidth: 3.2,
                    strokeLinecap: 'round',
                  })
                )
              )
            ),
            h(
              'div',
              { className: 'tm05-inner-strip' },
              h(
                'span',
                null,
                `内帑私库 ${formatSilverWan(fis.innerTreasury)} ｜ 积欠 ${formatSilverWan(fis.arrearsReported)}`
              ),
              h(
                'button',
                {
                  type: 'button',
                  className: 'tm05-inner-seal-btn',
                  disabled: busy || (fis.innerTreasury || 0) < 100000,
                  onClick: () => {
                    onIntent(
                      createPlayerIntent('EXECUTE_OPS', {
                        ops: [{ type: 'TRANSFER_INNER_TREASURY', amount: Math.min(200000, fis.innerTreasury) }],
                      }),
                      { sfx: 'abacus' }
                    );
                  },
                },
                '拨内帑'
              )
            )
          ),

          // 4 Tactile Carved Rosewood Abacus Sliders
          h(
            'div',
            { className: 'tm05-abacus-stack' },
            renderAbacusRow({
              label: '田赋税率',
              lever: 'landTaxRate',
              value: fis.levers.landTaxRate,
              hint: '逾六十五则民流，低于四十五配赈可归农',
            }),
            renderAbacusRow({
              label: '战事军饷',
              lever: 'frontierStipendRate',
              value: fis.levers.frontierStipendRate,
              hint: '足额支放消弭哗变之虞',
            }),
            renderAbacusRow({
              label: '赈灾拨款',
              lever: 'reliefBudget',
              value: fis.levers.reliefBudget,
              hint: '平抑民怨、化盗为民',
            }),
            renderAbacusRow({
              label: '厂卫密费',
              lever: 'espionageBudget',
              value: fis.levers.espionageBudget,
              hint: '增明暗双账核查与奏折密签洞察',
            })
          ),

          // Single Carved Vermilion Reform Launch Button
          h(
            'button',
            {
              type: 'button',
              className: 'tm05-launch-btn',
              disabled: !canLaunchReform,
              onClick: () => {
                onIntent(
                  createPlayerIntent('EXECUTE_OPS', {
                    ops: [{ type: 'START_REFORM', reformId: activeReform.id }],
                  }),
                  { sfx: 'bloom', sealText: '颁行新法' }
                );
              },
            },
            launchBtnLabel
          )
        )
      )
    );
  };
}
