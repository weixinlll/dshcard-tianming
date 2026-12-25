/**
 * Layer 4a Song-Ming Qianli-Jiangshan Ink-Wash Interactive Empire Map (`01_主界面_千里泼墨山河舆图`)
 * Renders layered pine-soot & azurite-celadon mountain washes, Yellow/Yangtze rivers,
 * gold-leaf Grand Canal supply artery, Great Wall battlements, and 15 interactive regional seals.
 */

export function createInkMapCanvas({ React, primitives }) {
  const h = React.createElement;
  const { InkStrokeBar, CinnabarSeal } = primitives;

  function MountainCluster({ x, y, scale = 1, label }) {
    const s = scale;
    return h(
      'g',
      { transform: `translate(${x}, ${y}) scale(${s})`, opacity: 0.78 },
      h('path', {
        d: 'M -75 28 Q -42 -26 -10 12 Q 20 -42 54 10 Q 78 -14 98 28 Z',
        fill: 'url(#tm-celadon-mountain)',
        filter: 'url(#tm-ink-wash)',
      }),
      h('path', {
        d: 'M -52 32 Q -18 -18 16 20 Q 45 -10 72 32 Z',
        fill: 'rgba(28, 25, 21, 0.34)',
      }),
      label
        ? h(
            'text',
            {
              x: 10,
              y: 44,
              textAnchor: 'middle',
              fill: '#5D5346',
              fontSize: '12',
              style: { letterSpacing: '0.22em' },
            },
            label
          )
        : null
    );
  }

  return function InkEmpireMap({ data, onJumpScreen, onDispatchSupply, busy }) {
    const mapView = data.mapView;
    const regions = mapView.regions || [];
    const [selectedId, setSelectedId] = React.useState(regions[0]?.id || 'beizhili');
    const selected = regions.find(r => r.id === selectedId) || regions[0];

    const alertColors = {
      critical: '#9E221B',
      watch: '#9E6B24',
      prosperous: '#2F5C4F',
      calm: '#2B2620',
    };

    return h(
      'div',
      { className: 'tm-map-stage' },
      h(
        'svg',
        {
          className: 'tm-map-svg',
          viewBox: (mapView.viewBox || [0, 0, 1600, 900]).join(' '),
          role: 'img',
          'aria-label': `${data.calendar.dynastyName}千里泼墨山河舆图`,
        },
        h(
          'defs',
          null,
          h(
            'linearGradient',
            { id: 'tm-celadon-mountain', x1: '0', y1: '0', x2: '0', y2: '1' },
            h('stop', { offset: '0%', stopColor: '#253D40', stopOpacity: '0.88' }),
            h('stop', { offset: '55%', stopColor: '#3A5659', stopOpacity: '0.52' }),
            h('stop', { offset: '100%', stopColor: '#DFD3BC', stopOpacity: '0.0' })
          )
        ),

        // Subtle classical latitude/longitude grid lines (计里画方古舆图方格)
        Array.from({ length: 15 }, (_, i) =>
          h('line', {
            key: `vg_${i}`,
            x1: 100 + i * 100,
            y1: 50,
            x2: 100 + i * 100,
            y2: 850,
            stroke: 'rgba(66, 56, 43, 0.11)',
            strokeWidth: 1,
          })
        ),
        Array.from({ length: 8 }, (_, i) =>
          h('line', {
            key: `hg_${i}`,
            x1: 80,
            y1: 100 + i * 100,
            x2: 1520,
            y2: 100 + i * 100,
            stroke: 'rgba(66, 56, 43, 0.11)',
            strokeWidth: 1,
          })
        ),

        // Eastern Maritime Sea Waves Wash
        h('path', {
          d: 'M 1180 120 Q 1260 280 1190 360 Q 1290 480 1230 640 Q 1160 760 1030 850 L 1560 850 L 1560 120 Z',
          fill: 'rgba(58, 86, 89, 0.14)',
        }),
        h(
          'text',
          {
            x: 1380,
            y: 470,
            fill: 'rgba(42, 66, 69, 0.48)',
            fontSize: '26',
            style: { letterSpacing: '0.5em', writingMode: 'vertical-rl' },
          },
          '东海沧溟'
        ),

        // Ink Mountain Ranges
        (mapView.mountainRanges || []).map(m =>
          h(MountainCluster, { key: m.id, x: m.x, y: m.y, scale: m.scale, label: m.name })
        ),

        // Rivers, Grand Canal & Great Wall
        (mapView.rivers || []).map(r => {
          const isCanal = r.kind === 'canal';
          const isWall = r.kind === 'wall';
          return h(
            'g',
            { key: r.id },
            h('path', {
              d: r.d,
              fill: 'none',
              stroke: isCanal ? '#B8954F' : isWall ? '#2E2822' : 'rgba(58, 86, 89, 0.62)',
              strokeWidth: isCanal ? 4.5 : isWall ? 5 : 6,
              strokeDasharray: isCanal ? '10 5' : isWall ? '14 4' : undefined,
              strokeLinecap: 'round',
            })
          );
        }),

        // Title Calligraphic Cartouche on Upper-Left Scroll Corner
        h(
          'g',
          { transform: 'translate(95, 95)' },
          h('rect', {
            x: 0,
            y: 0,
            width: 250,
            height: 118,
            fill: 'rgba(235, 225, 206, 0.85)',
            stroke: '#2E271F',
            strokeWidth: 2,
          }),
          h(
            'text',
            { x: 18, y: 38, fill: '#1A1714', fontSize: '24', fontWeight: '700', style: { letterSpacing: '0.18em' } },
            `${data.calendar.dynastyName}山河一统舆图`
          ),
          h(
            'text',
            { x: 18, y: 68, fill: '#574D40', fontSize: '14', style: { letterSpacing: '0.1em' } },
            `计里画方 · 漕运完好率 ${Math.round(mapView.canalIntegrity * 100)}%`
          ),
          h(
            'text',
            { x: 18, y: 95, fill: '#9E221B', fontSize: '13', style: { letterSpacing: '0.08em' } },
            `海策：${data.diplomacyView.seaBanPolicy === 'licensed_trade' ? '月港开海颁引' : '寸板不许下海'}`
          )
        ),

        // 15 Interactive Provinces & Frontier Garrisons
        regions.map(reg => {
          const isSelected = selected?.id === reg.id;
          const color = alertColors[reg.alertLevel] || '#2B2620';
          const isCapital = reg.kind === 'capital';
          const isFrontier = reg.kind === 'frontier';

          return h(
            'g',
            {
              key: reg.id,
              className: 'tm-region-node',
              transform: `translate(${reg.x}, ${reg.y})`,
              onClick: () => setSelectedId(reg.id),
            },
            isSelected
              ? h('circle', {
                  r: 28,
                  fill: 'rgba(158, 34, 27, 0.14)',
                  stroke: '#9E221B',
                  strokeWidth: 2,
                  strokeDasharray: '5 3',
                })
              : null,
            isCapital
              ? h('rect', {
                  className: 'tm-region-ring',
                  x: -14,
                  y: -14,
                  width: 28,
                  height: 28,
                  fill: '#9E221B',
                  stroke: '#F5ECDC',
                  strokeWidth: 2,
                })
              : isFrontier
                ? h('polygon', {
                    className: 'tm-region-ring',
                    points: '0,-15 15,12 -15,12',
                    fill: color,
                    stroke: '#F5ECDC',
                    strokeWidth: 1.8,
                  })
                : h('circle', {
                    className: 'tm-region-ring',
                    r: 11,
                    fill: color,
                    stroke: '#F5ECDC',
                    strokeWidth: 1.8,
                  }),
            reg.alertLevel === 'critical'
              ? h(
                  'text',
                  { x: 0, y: -22, textAnchor: 'middle', fill: '#9E221B', fontSize: '13', fontWeight: '700' },
                  '【烽警】'
                )
              : null,
            h('rect', {
              x: -54,
              y: 17,
              width: 108,
              height: 22,
              rx: 2,
              fill: isSelected ? '#9E221B' : 'rgba(28, 24, 20, 0.84)',
            }),
            h(
              'text',
              {
                x: 0,
                y: 33,
                textAnchor: 'middle',
                fill: '#F5ECDC',
                fontSize: '13',
                fontWeight: isSelected ? '700' : '500',
                style: { letterSpacing: '0.06em' },
              },
              reg.name
            )
          );
        })
      ),

      // Right-hand Xuan-Silk Regional Dossier Drawer
      selected
        ? h(
            'aside',
            { className: 'tm-map-drawer', 'aria-label': '方舆州镇详考' },
            h(
              'div',
              { style: { display: 'flex', justifyContent: 'space-between', alignItems: 'center' } },
              h(
                'div',
                null,
                h('div', { style: { fontSize: '11px', color: 'var(--tm-ink-muted)', letterSpacing: '0.14em' } }, '方舆职方清册'),
                h('h3', { style: { margin: '4px 0 0', fontSize: '19px', letterSpacing: '0.12em' } }, selected.name)
              ),
              h(CinnabarSeal, { text: selected.kind === 'frontier' ? '九边重镇' : '职方清吏', size: 46 })
            ),
            h('p', { className: 'tm-rescript-quote', style: { margin: '4px 0' } }, selected.statusNote),
            h(InkStrokeBar, {
              label: '地方安靖度',
              value: selected.stabilityScore,
              tone: selected.alertLevel === 'critical' ? 'cinnabar' : 'ink',
            }),
            h(
              'div',
              { className: 'tm-scroll-card', style: { fontSize: '13px', lineHeight: 1.8 } },
              h('div', null, `赋税权重：×${selected.taxWeight.toFixed(1)} · 漕粮权重：×${selected.grainWeight.toFixed(1)}`),
              selected.garrisonSummary
                ? h(
                    React.Fragment,
                    null,
                    h('hr', { style: { border: 0, borderTop: '1px dashed #8B7B65', margin: '8px 0' } }),
                    h('strong', null, `驻防军镇：${selected.garrisonSummary.name}`),
                    h('div', null, `见在额兵：${(selected.garrisonSummary.troops / 10000).toFixed(1)} 万人`),
                    h('div', null, `营伍士气：${selected.garrisonSummary.morale} / 100`),
                    h(
                      'div',
                      { style: { color: selected.garrisonSummary.arrearsMonths >= 3 ? 'var(--tm-cinnabar)' : undefined } },
                      `积欠月饷：${selected.garrisonSummary.arrearsMonths} 个月 · 存粮 ${selected.garrisonSummary.supplyDays} 日`
                    ),
                    h(
                      'button',
                      {
                        type: 'button',
                        className: 'tm-btn tm-btn-cinnabar',
                        style: { marginTop: '8px', width: '100%' },
                        disabled: busy,
                        onClick: () => onDispatchSupply(selected.garrisonSummary.id),
                      },
                      '八百里加急 · 拨粮二十五万石驰援'
                    )
                  )
                : null
            ),
            h(
              'div',
              { style: { marginTop: 'auto', display: 'flex', flexDirection: 'column', gap: '8px' } },
              h(
                'button',
                {
                  type: 'button',
                  className: 'tm-btn',
                  onClick: () => onJumpScreen(selected.linkedWorkspace),
                },
                '前往关联衙署处置 ▸'
              )
            )
          )
        : null
    );
  };
}
