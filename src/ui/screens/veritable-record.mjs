import { createPlayerIntent } from '../contracts.mjs';
import { CHRONICLE_V4_STRATA_PEAKS, CHRONICLE_V4_sanitizeProse } from './palace-war-chronicle-data.mjs';

export function createVeritableRecordScreen({
  PALACE_WAR_CSS,
  React,
  resolveAssetUrl,
  playSfx,
  h,
  assetUrl,
  sound,
  goBackMap,
  formatYearCn,
  formatClassicalReignDate,
  toChineseHighlight,
 }) {
  return function VeritableRecordScreen(props) {
    const { data, busy, onIntent } = props;
    const entries = [...(data?.chronicleView?.entries || [])].reverse();
    const [rawPageIdx, setPageIdx] = React.useState(0);
    const safePageIdx = entries.length > 0 ? Math.min(Math.max(0, Number(rawPageIdx) || 0), entries.length - 1) : 0;
    const currentEntry = entries[safePageIdx] || null;

    const cal = data?.calendar || { dynastyName: '大明', eraName: '崇祯', eraYear: 1, month: 11 };
    const factions = data?.courtView?.factions || {};
    const groups = data?.strataView?.groups || {};
    const clout = data?.strataView?.clout || {};
    const psi = data?.strataView?.psiEstimate || { low: 45, high: 55 };
    const psiMid = Math.round(((psi.low ?? 50) + (psi.high ?? 50)) / 2);
    const moraleScore = Math.max(0, Math.min(100, 100 - psiMid));
    const mandateLabel = moraleScore >= 60 ? '海晏河清' : moraleScore >= 38 ? '阴阳微调' : '烽烟倾危';

    const bgUrl = assetUrl('bg_10_chronicle_desk.jpg', props.resolveAssetUrl);

    const qingliuPow = factions.qingliu?.power ?? 50;
    const eunuchPow = factions.eunuch?.power ?? 30;
    const milPow = factions.military_nobles?.power ?? 36;
    const kinPow = factions.consort_kin?.power ?? 28;
    const ringTilt = Math.max(-18, Math.min(18, (qingliuPow - eunuchPow) * 0.35));

    const rawProseText = currentEntry?.literaryProse
      ? currentEntry.literaryProse
      : currentEntry?.highlights?.length
        ? currentEntry.highlights.map(toChineseHighlight).join('；') + '。'
        : `${cal.eraName}${formatYearCn(cal.eraYear)}，上御奉天殿受朝贺，诏天下劝农桑、轻徭役、靖边疆，内阁拟旨，司礼批红。`;
    const proseText = CHRONICLE_V4_sanitizeProse(rawProseText);

    const rawHistorianText =
      currentEntry?.historianCommentary ||
      (moraleScore >= 55
        ? '夫国立制，以文御武，以礼维藩。今圣主日省起居，鉴天命仪轨以衡朝堂，四海犹可致治也。'
        : '然势久必变，党争隐伏，民力渐竭于赋役。非重开考成、轻徭赈恤，何以固社稷之本乎？');
    const historianText = CHRONICLE_V4_sanitizeProse(rawHistorianText);

    const vagrantsCount = groups.vagrant?.population ?? 0;
    const latestVerdict = data?.latestVerdict || data?.chronicleView?.latestVerdict || null;
    const [verdictHidden, setVerdictHidden] = React.useState(false);

    React.useEffect(() => {
      if (latestVerdict?.fullTitle) setVerdictHidden(false);
    }, [latestVerdict?.fullTitle, latestVerdict?.computedAtTurn]);

    return h(
      'section',
      { className: 'tm10-root tm-scene-stage', 'aria-label': `${cal.dynastyName}实录善本与天命仪轨` },
      h('style', null, PALACE_WAR_CSS),
      h('div', {
        className: 'tm-v4-bg-plate',
        style: bgUrl ? { backgroundImage: `url("${bgUrl}")` } : undefined,
      }),

      // Pinned Floating Top-Right Bar (史官拟谥 + 合卷回宫 ALWAYS 100% visible & unclipped!)
      h(
        'div',
        { className: 'tm10-top-actions' },
        h('button', { type: 'button', className: 'tm10-verdict-btn', onClick: () => props.onOpenJournal(0) }, '生平纪年'),
        h(
          'button',
          {
            type: 'button',
            className: 'tm10-verdict-btn',
            disabled: busy,
            title: '依在位实绩请国史馆拟定庙号、谥号与《史臣曰》先评',
            onClick: () => {
              setVerdictHidden(false);
              onIntent(createPlayerIntent('COMPILE_TEMPLE_VERDICT', {}), {
                sfx: 'seal',
                sealText: '史官拟谥',
              });
            },
          },
          '史官拟谥'
        ),
        h(
          'button',
          {
            type: 'button',
            className: 'tm10-close-book-btn',
            onClick: () => goBackMap(props),
          },
          '合卷回宫'
        )
      ),

      // Open Rare Ming Book Spread — Completely Unlined Warm Opaque Xuan-Paper Sheets
      h(
        'div',
        { className: 'tm10-book-spread' },
        // Left Page: Crisp Horizontal Unlined Classical Folio
        h(
          'div',
          { className: 'tm10-left-page' },
          h(
            'div',
            { className: 'tm10-vchronicle' },
            h(
              'div',
              { className: 'tm10-vhead-row' },
              h('div', { className: 'tm10-vsection-head' }, `本纪 · ${formatClassicalReignDate(currentEntry?.eraLabel, cal)}`),
              h('span', { className: 'tm10-monthly-chip' }, '一月一记 · 按月翻阅')
            ),
            h('p', { className: 'tm10-vprose' }, proseText),
            h(
              'div',
              { className: 'tm10-vhistorian' },
              h('span', { className: 'tm10-vhistorian-label' }, '【史臣曰】'),
              h('span', null, historianText)
            )
          ),
          h('div', { className: 'tm10-spine-title' }, `${cal.dynastyName}本纪`),
          h(
            'div',
            { className: 'tm10-collector-seals' },
            h('span', { className: 'tm10-mini-red-seal' }, '御书之宝'),
            h('span', { className: 'tm10-mini-red-seal' }, '史馆珍藏')
          ),
          h(
            'div',
            { className: 'tm10-folio-pager' },
            h(
              'button',
              {
                type: 'button',
                className: 'tm10-page-btn',
                disabled: entries.length <= 1 || safePageIdx >= entries.length - 1,
                onClick: () => {
                  sound('scroll', props.playSfx);
                  setPageIdx(Math.min(entries.length - 1, safePageIdx + 1));
                },
              },
              '‹ 前卷'
            ),
            h(
              'span',
              { style: { fontSize: '10.5px', color: '#4B3E2E' } },
              `${Math.min(entries.length || 1, safePageIdx + 1)}/${Math.max(1, entries.length)}`
            ),
            h(
              'button',
              {
                type: 'button',
                className: 'tm10-page-btn',
                disabled: entries.length <= 1 || safePageIdx <= 0,
                onClick: () => {
                  sound('scroll', props.playSfx);
                  setPageIdx(Math.max(0, safePageIdx - 1));
                },
              },
              '后卷 ›'
            )
          )
        ),

        // Right Page: Upper Gilt-Bronze Armillary Sphere + Lower Six-Strata Ink Mountains
        h(
          'div',
          { className: 'tm10-right-page' },
          latestVerdict && !verdictHidden
            ? h(
                'div',
                { className: 'tm10-verdict-slip', role: 'status' },
                h(
                  'div',
                  { className: 'tm10-verdict-head' },
                  h('span', null, `庙号定谥 · ${latestVerdict.fullTitle || latestVerdict.templeTitle || ''}`),
                  h(
                    'button',
                    {
                      type: 'button',
                      className: 'tm10-page-btn',
                      onClick: () => setVerdictHidden(true),
                    },
                    '收'
                  )
                ),
                Array.isArray(latestVerdict.meritTags) && latestVerdict.meritTags.length > 0
                  ? h(
                      'div',
                      { className: 'tm10-verdict-tags' },
                      latestVerdict.meritTags.slice(0, 5).map((tag, idx) =>
                        h('span', { key: idx, className: 'tm10-verdict-tag' }, tag)
                      )
                    )
                  : null,
                latestVerdict.historianVerdict
                  ? h('div', { className: 'tm10-verdict-note' }, latestVerdict.historianVerdict)
                  : null
              )
            : null,
          // Upper Half: 天命仪轨 · 朝堂四维制衡 (Gilt-Bronze Armillary Sphere SVG)
          h(
            'div',
            { className: 'tm10-right-half' },
            h('div', { className: 'tm10-diagram-title' }, '天命仪轨 · 朝堂四维制衡'),
            h(
              'svg',
              {
                viewBox: '0 0 260 176',
                style: {
                  width: '100%',
                  height: '86%',
                  display: 'block',
                  fontFamily: 'var(--tm-ui-font, "Microsoft YaHei UI", "Noto Sans SC", "PingFang SC", sans-serif)',
                },
                role: 'img',
                'aria-label': '天命仪轨泥金浑天仪',
              },
              // Outer Graduated Horizon Ring (sized neatly so all 4 cardinal labels breathe inside page margins)
              h('circle', { cx: 130, cy: 88, r: 58, fill: 'rgba(210, 186, 134, 0.14)', stroke: '#6E5629', strokeWidth: 2 }),
              h('circle', { cx: 130, cy: 88, r: 52, fill: 'none', stroke: '#9E7B3B', strokeWidth: 1.2, strokeDasharray: '2.5 3.5' }),
              // Tilted Ecliptic & Equatorial Gilt-Bronze Rings
              h(
                'g',
                { transform: `rotate(${ringTilt} 130 88)` },
                h('ellipse', { cx: 130, cy: 88, rx: 50, ry: 19, fill: 'none', stroke: '#8E6A2A', strokeWidth: 2.1 }),
                h('ellipse', { cx: 130, cy: 88, rx: 21, ry: 50, fill: 'none', stroke: '#B8954F', strokeWidth: 1.9 }),
                h('ellipse', { cx: 130, cy: 88, rx: 40, ry: 40, fill: 'none', stroke: '#6F5528', strokeWidth: 1.3 }),
                h('line', { x1: 80, y1: 88, x2: 180, y2: 88, stroke: 'rgba(110, 86, 41, 0.55)', strokeWidth: 1 }),
                h('line', { x1: 130, y1: 38, x2: 130, y2: 138, stroke: 'rgba(110, 86, 41, 0.55)', strokeWidth: 1 })
              ),
              // Central Mandate Core
              h('circle', {
                cx: 130,
                cy: 88,
                r: 25,
                fill: 'rgba(244, 235, 215, 0.96)',
                stroke: moraleScore < 38 ? '#9E221B' : '#9E7B3B',
                strokeWidth: 2,
              }),
              h(
                'text',
                { x: 130, y: 84, textAnchor: 'middle', fill: moraleScore < 38 ? '#9E221B' : '#261C12', fontSize: '11', fontWeight: '700' },
                mandateLabel
              ),
              h(
                'text',
                { x: 130, y: 100, textAnchor: 'middle', fill: '#4E3E2B', fontSize: '10', fontWeight: '600' },
                `民心 ${moraleScore}`
              ),
              // 4 Cardinal Court Faction Readouts tucked comfortably inward from spine & outer border
              h('text', { x: 38, y: 38, textAnchor: 'middle', fill: '#241C14', fontSize: '11.5', fontWeight: '700' }, '内阁清流'),
              h('text', { x: 38, y: 54, textAnchor: 'middle', fill: '#6D542A', fontSize: '11', fontWeight: '700' }, String(qingliuPow)),
              h('text', { x: 222, y: 38, textAnchor: 'middle', fill: '#241C14', fontSize: '11.5', fontWeight: '700' }, '司礼内廷'),
              h('text', { x: 222, y: 54, textAnchor: 'middle', fill: '#6D542A', fontSize: '11', fontWeight: '700' }, String(eunuchPow)),
              h('text', { x: 38, y: 132, textAnchor: 'middle', fill: '#241C14', fontSize: '11.5', fontWeight: '700' }, '边镇勋贵'),
              h('text', { x: 38, y: 148, textAnchor: 'middle', fill: '#6D542A', fontSize: '11', fontWeight: '700' }, String(milPow)),
              h('text', { x: 222, y: 132, textAnchor: 'middle', fill: '#241C14', fontSize: '11.5', fontWeight: '700' }, '外戚宗室'),
              h('text', { x: 222, y: 148, textAnchor: 'middle', fill: '#6D542A', fontSize: '11', fontWeight: '700' }, String(kinPow))
            )
          ),

          // Lower Half: 天下六民 · 山河势 (Single-row flex header preventing any button/title overlap!)
          h(
            'div',
            { className: 'tm10-right-half', style: { paddingTop: '4px' } },
            h(
              'div',
              { className: 'tm10-lower-head' },
              h('div', { className: 'tm10-diagram-title', style: { textAlign: 'left' } }, '天下六民 · 山河势'),
              h(
                'button',
                {
                  type: 'button',
                  className: 'tm10-resettle-seal',
                  disabled: busy || vagrantsCount <= 50,
                  title: '开仓散粮招抚四境流民编户归农',
                  onClick: () => {
                    onIntent(createPlayerIntent('EXECUTE_OPS', { ops: [{ type: 'RESETTLE_VAGRANTS' }] }), {
                      sfx: 'seal',
                      sealText: '招抚流民',
                    });
                  },
                },
                '开仓招抚流民'
              )
            ),
            h(
              'svg',
              {
                viewBox: '0 0 260 128',
                style: {
                  width: '100%',
                  height: '84%',
                  display: 'block',
                  fontFamily: 'var(--tm-ui-font, "Microsoft YaHei UI", "Noto Sans SC", "PingFang SC", sans-serif)',
                },
                role: 'img',
                'aria-label': '天下六民水墨山峦周期势',
              },
              h(
                'defs',
                null,
                h(
                  'linearGradient',
                  { id: 'tm10-mtn-ink', x1: '0', y1: '0', x2: '0', y2: '1' },
                  h('stop', { offset: '0%', stopColor: '#1E2A2B', stopOpacity: '0.92' }),
                  h('stop', { offset: '70%', stopColor: '#4B5E5B', stopOpacity: '0.68' }),
                  h('stop', { offset: '100%', stopColor: '#D9C9AE', stopOpacity: '0.15' })
                ),
                h(
                  'linearGradient',
                  { id: 'tm10-mtn-cinnabar', x1: '0', y1: '0', x2: '0', y2: '1' },
                  h('stop', { offset: '0%', stopColor: '#9E291F', stopOpacity: '0.88' }),
                  h('stop', { offset: '65%', stopColor: '#C4684B', stopOpacity: '0.52' }),
                  h('stop', { offset: '100%', stopColor: '#E5D6BA', stopOpacity: '0.12' })
                )
              ),
              // Subtle ink mist horizon line
              h('line', { x1: 6, y1: 102, x2: 254, y2: 102, stroke: 'rgba(60, 48, 36, 0.45)', strokeWidth: 1 }),
              // 6 Dynamic Ink-Wash Peaks scaled by stratum clout & satisfaction
              CHRONICLE_V4_STRATA_PEAKS.map(pk => {
                const g = groups[pk.id] || { population: 200, satisfaction: 50 };
                const share = clout[pk.id] ?? 0.16;
                const heightPx = Math.max(24, Math.min(82, Math.round(28 + share * 95 + (pk.id === 'vagrant' ? Math.min(40, g.population / 35) : (g.satisfaction || 50) * 0.28))));
                const tipY = 102 - heightPx;
                const stressed = (g.satisfaction ?? 50) < 38 || (pk.id === 'vagrant' && g.population > 800);
                const d = `M ${pk.baseX - 30} 102 Q ${pk.baseX - 14} ${tipY + 14} ${pk.baseX} ${tipY} Q ${pk.baseX + 14} ${tipY + 14} ${pk.baseX + 30} 102 Z`;
                return h(
                  'g',
                  { key: pk.id },
                  h('path', {
                    d,
                    fill: stressed ? 'url(#tm10-mtn-cinnabar)' : 'url(#tm10-mtn-ink)',
                    stroke: stressed ? '#7C1A13' : '#26302E',
                    strokeWidth: 1,
                  }),
                  h(
                    'text',
                    {
                      x: pk.baseX,
                      y: 118,
                      textAnchor: 'middle',
                      fill: stressed ? '#8E1D15' : '#221A12',
                      fontSize: '11',
                      fontWeight: '700',
                    },
                    pk.label
                  ),
                  h(
                    'text',
                    {
                      x: pk.baseX,
                      y: Math.max(12, tipY - 4),
                      textAnchor: 'middle',
                      fill: stressed ? '#9E221B' : '#3E362C',
                      fontSize: '10',
                      fontWeight: '700',
                    },
                    `${g.satisfaction ?? 50}`
                  )
                );
              })
            )
          )
        )
      )
    );
  };
}
