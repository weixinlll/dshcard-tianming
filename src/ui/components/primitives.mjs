import { V4_NAV_ITEMS, formatSilverWan, formatGrainWan, formatRumorSilver } from '../contracts.mjs';

/**
 * Layer 4a Reusable Song-Ming Woodblock, Seal, Abacus & Ink-Stroke Atomic Primitives
 * Zero external runtime dependencies — receives `React` via dependency injection.
 */

export function createChroniclePrimitives({ React }) {
  const h = React.createElement;

  function ChronicleSvgDefs() {
    return h(
      'svg',
      { width: 0, height: 0, style: { position: 'absolute', pointerEvents: 'none' }, 'aria-hidden': 'true' },
      h(
        'defs',
        null,
        h(
          'filter',
          { id: 'tm-seal-erosion', x: '-10%', y: '-10%', width: '120%', height: '120%' },
          h('feTurbulence', { type: 'fractalNoise', baseFrequency: '0.18', numOctaves: '2', seed: '7', result: 'noise' }),
          h('feDisplacementMap', { in: 'SourceGraphic', in2: 'noise', scale: '2.2', xChannelSelector: 'R', yChannelSelector: 'G' })
        ),
        h(
          'filter',
          { id: 'tm-ink-wash', x: '-15%', y: '-15%', width: '130%', height: '130%' },
          h('feTurbulence', { type: 'fractalNoise', baseFrequency: '0.035', numOctaves: '3', seed: '11', result: 'wash' }),
          h('feDisplacementMap', { in: 'SourceGraphic', in2: 'wash', scale: '7', xChannelSelector: 'R', yChannelSelector: 'B' })
        )
      )
    );
  }

  /**
   * Carved Vermilion Imperial Jade Seal (`传国御宝 / 朱砂篆印`)
   */
  function CinnabarSeal({ text = '受命于天既寿永昌', size = 88 }) {
    const chars = Array.from(String(text || '钦文之宝').replace(/\s+/g, '')).slice(0, 8);
    while (chars.length < 4) chars.push('宝');
    const isEight = chars.length > 4;
    const cols = isEight ? 2 : 2;
    const rows = isEight ? Math.ceil(chars.length / 2) : 2;

    const cells = [];
    // Traditional Chinese seal reading order: right-to-left columns, top-to-bottom
    for (let col = 0; col < cols; col++) {
      const x = col === 0 ? 66 : 34;
      for (let row = 0; row < rows; row++) {
        const idx = col * rows + row;
        if (idx >= chars.length) continue;
        const y = rows === 2 ? (row === 0 ? 39 : 77) : 24 + row * (74 / Math.max(1, rows - 1));
        cells.push(
          h(
            'text',
            {
              key: idx,
              x,
              y,
              textAnchor: 'middle',
              fill: '#F7EFE0',
              fontSize: rows > 2 ? '19' : '27',
              fontWeight: '700',
              style: { fontFamily: '"STKaiti", "KaiTi", serif', letterSpacing: '0' },
            },
            chars[idx]
          )
        );
      }
    }

    return h(
      'svg',
      {
        width: size,
        height: size,
        viewBox: '0 0 100 100',
        role: 'img',
        'aria-label': `御宝印信：${text}`,
        style: { flex: 'none', filter: 'url(#tm-seal-erosion)' },
      },
      h('rect', {
        x: 4,
        y: 4,
        width: 92,
        height: 92,
        rx: 4,
        fill: '#9E221B',
        stroke: '#7A1610',
        strokeWidth: 3,
      }),
      h('rect', {
        x: 10,
        y: 10,
        width: 80,
        height: 80,
        rx: 2,
        fill: 'none',
        stroke: '#F7EFE0',
        strokeWidth: 2.2,
      }),
      ...cells
    );
  }

  /**
   * Woodblock Double-Border Folio Container (`宋明善本双栏鱼尾版面`)
   */
  function WoodblockFolio({ title, runningNote, headerExtra, children }) {
    return h(
      'section',
      { className: 'tm-folio' },
      h(
        'header',
        { className: 'tm-folio-header' },
        h(
          'div',
          { className: 'tm-fishtail-title' },
          h('span', { className: 'tm-fishtail-mark', 'aria-hidden': 'true' }),
          h('h2', { className: 'tm-folio-h2' }, title)
        ),
        h(
          'div',
          { style: { display: 'flex', alignItems: 'center', gap: '12px', flexWrap: 'wrap' } },
          runningNote ? h('span', { className: 'tm-folio-running' }, runningNote) : null,
          headerExtra || null
        )
      ),
      children
    );
  }

  /**
   * Dry-Brush Ink Sweep Bar (`飞白墨迹计量条`)
   */
  function InkStrokeBar({ label, value, max = 100, tone = 'ink', suffix = '' }) {
    const pct = Math.max(0, Math.min(100, Math.round((Number(value || 0) / max) * 100)));
    return h(
      'div',
      { className: 'tm-inkbar-wrap' },
      label ? h('span', { style: { minWidth: '76px', color: 'var(--tm-ink-sub)' } }, label) : null,
      h(
        'div',
        { className: 'tm-inkbar-bg', role: 'progressbar', 'aria-valuenow': value, 'aria-valuemin': 0, 'aria-valuemax': max },
        h('div', { className: 'tm-inkbar-fill' + (tone === 'cinnabar' ? ' cinnabar' : ''), style: { width: `${pct}%` } })
      ),
      h('strong', { style: { minWidth: '48px', textAlign: 'right' } }, `${value}${suffix}`)
    );
  }

  /**
   * Rosewood Abacus Slider (`紫檀算珠拨杆`)
   */
  function AbacusSlider({ label, value, hint, disabled, onCommit }) {
    const [draft, setDraft] = React.useState(value);
    React.useEffect(() => {
      setDraft(value);
    }, [value]);

    return h(
      'div',
      { className: 'tm-abacus-row' },
      h(
        'div',
        { className: 'tm-abacus-label' },
        h('strong', null, label),
        h('span', { style: { color: 'var(--tm-cinnabar)', fontWeight: 700 } }, `算珠刻度：${draft} / 100`)
      ),
      h(
        'div',
        { className: 'tm-abacus-track' },
        h('input', {
          type: 'range',
          className: 'tm-abacus-input',
          min: 0,
          max: 100,
          step: 5,
          value: draft,
          disabled,
          'aria-label': label,
          onChange: e => setDraft(Number(e.target.value)),
        }),
        draft !== value
          ? h(
              'button',
              {
                type: 'button',
                className: 'tm-btn tm-btn-cinnabar',
                disabled,
                onClick: () => onCommit(draft),
              },
              '拨珠定额'
            )
          : null
      ),
      hint ? h('small', { style: { color: 'var(--tm-ink-muted)', fontSize: '11px' } }, hint) : null
    );
  }

  /**
   * Imperial Lacquer Top Bar (`天命纪年与明暗钱粮总纲`)
   */
  function ImperialTopBar({ data, busy, onEndMonth, onOpenSetup, GameControls }) {
    const cal = data.calendar;
    const emp = data.emperor;
    const fis = data.fiscalView;
    const psi = data.strataView.psiEstimate;

    return h(
      'header',
      { className: 'tm-topbar' },
      h(
        'div',
        { className: 'tm-era-plaque' },
        h(CinnabarSeal, { text: data.meta.sealText || '受命于天', size: 44 }),
        h(
          'div',
          null,
          h('div', { className: 'tm-era-title' }, `${cal.dynastyName} · ${cal.eraName}${cal.eraYear}年${cal.month}月`),
          h(
            'div',
            { className: 'tm-era-sub' },
            `公元 ${cal.year} 年（${cal.season}） · 天子 ${emp.name} · 圣望 ${emp.prestige} / 天威 ${emp.dread}`
          )
        )
      ),
      h(
        'div',
        { className: 'tm-metrics-strip' },
        h(
          'div',
          { className: 'tm-metric', title: '户部堂官奏报账面银额（贪腐重时含粉饰虚数）' },
          h('span', { className: 'tm-metric-label' }, '户部奏报太仓'),
          h('span', { className: 'tm-metric-val' }, formatSilverWan(fis.treasuryReported))
        ),
        h(
          'div',
          { className: 'tm-metric', title: '锦衣卫与六科暗核实银区间（监察度过半后揭露真值）' },
          h('span', { className: 'tm-metric-label' }, '厂卫暗核太仓'),
          h('span', { className: 'tm-metric-val gold' }, formatRumorSilver(fis.treasuryAuditedEstimate))
        ),
        h(
          'div',
          { className: 'tm-metric' },
          h('span', { className: 'tm-metric-label' }, '御用内帑私库'),
          h('span', { className: 'tm-metric-val gold' }, formatSilverWan(fis.innerTreasury))
        ),
        h(
          'div',
          { className: 'tm-metric' },
          h('span', { className: 'tm-metric-label' }, '京通奏报漕粮'),
          h('span', { className: 'tm-metric-val' }, formatGrainWan(fis.granaryReported))
        ),
        h(
          'div',
          { className: 'tm-metric', title: '王朝周期律压力指数（PSI 风闻区间，愈高愈近民变临界）' },
          h('span', { className: 'tm-metric-label' }, '天下动荡风闻 (PSI)'),
          h('span', { className: 'tm-metric-val cinnabar' }, `${psi.low} ~ ${psi.high}`)
        )
      ),
      h(
        'div',
        { className: 'tm-top-actions' },
        typeof GameControls === 'function' ? h(GameControls) : null,
        h(
          'button',
          { type: 'button', className: 'tm-btn', disabled: busy, onClick: onOpenSetup, title: '重开或定制新王朝' },
          '开国宝典'
        ),
        h(
          'button',
          {
            type: 'button',
            className: 'tm-btn tm-btn-cinnabar',
            disabled: busy,
            onClick: onEndMonth,
          },
          busy ? '推演结算中…' : '推进下月 · 十二步结算'
        )
      )
    );
  }

  /**
   * Ten-Workspace Classical Tab Bar
   */
  function NavigationTabs({ activeScreen, onSelect, data }) {
    const counts = {
      memorials: data.courtView.pendingMemorials?.length || 0,
      edicts: data.courtView.queuedEdicts?.length || 0,
    };

    return h(
      'nav',
      { className: 'tm-nav', role: 'tablist', 'aria-label': '朝政十卷导航' },
      V4_NAV_ITEMS.map(item => {
        const badgeCount = item.badgeKey ? counts[item.badgeKey] : 0;
        return h(
          'button',
          {
            key: item.id,
            type: 'button',
            role: 'tab',
            className: 'tm-nav-tab',
            'aria-selected': activeScreen === item.id ? 'true' : 'false',
            onClick: () => onSelect(item.id),
          },
          h('span', null, item.title),
          badgeCount > 0 ? h('span', { className: 'tm-badge' }, String(badgeCount)) : null
        );
      })
    );
  }

  return Object.freeze({
    ChronicleSvgDefs,
    CinnabarSeal,
    WoodblockFolio,
    InkStrokeBar,
    AbacusSlider,
    ImperialTopBar,
    NavigationTabs,
  });
}
