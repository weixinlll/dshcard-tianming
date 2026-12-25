/**
 * Layer 4a Song-Ming Qianli-Jiangshan Ink-Wash Interactive Empire Map (`01_主界面_千里泼墨山河舆图`)
 * Features:
 * - Authentic Historical Ming Mainland & Island Ink Coastline Silhouette + Splashed-Ink Contour Shading
 * - Three Interactive Strategic Layers (`总览全图` / `财赋漕脉` / `九边烽燧`)
 * - Animated Gold-Leaf Grand Canal Supply Flow & Pulsing Cinnabar Beacon Smoke on Distressed Garrisons
 * - Direct Canal Dredging & Emergency Frontier Grain Dispatch from the Xuan-Silk Regional Drawer
 */

const MING_MAINLAND_INK_PATH =
  'M 420 215 Q 560 190 735 198 Q 905 188 1035 178 L 1145 135 Q 1235 125 1250 185 Q 1215 235 1140 242 ' +
  'Q 1085 240 1072 280 Q 1145 288 1170 322 Q 1125 358 1138 408 Q 1198 465 1215 538 Q 1212 622 1152 695 ' +
  'Q 1078 758 975 782 Q 890 805 842 785 Q 755 778 655 790 Q 545 770 485 695 Q 420 615 385 510 ' +
  'Q 355 405 375 305 Z';

const HAINAN_ISLAND_PATH = 'M 875 825 Q 912 815 924 838 Q 908 860 876 852 Z';
const TAIWAN_ISLAND_PATH = 'M 1232 670 Q 1254 665 1258 712 Q 1240 745 1224 720 Z';

export function createInkMapCanvas({ React, primitives }) {
  const h = React.createElement;
  const { InkStrokeBar, CinnabarSeal } = primitives;

  function MountainCluster({ x, y, scale = 1, label }) {
    return h(
      'g',
      { transform: `translate(${x}, ${y}) scale(${scale})`, opacity: 0.82 },
      h('path', {
        d: 'M -78 28 Q -42 -28 -10 12 Q 22 -46 56 10 Q 80 -16 102 28 Z',
        fill: 'url(#tm-celadon-mountain)',
        filter: 'url(#tm-ink-wash)',
      }),
      h('path', {
        d: 'M -50 31 Q -18 -20 16 20 Q 45 -12 74 31 Z',
        fill: 'rgba(26, 23, 19, 0.34)',
      }),
      label
        ? h(
            'text',
            {
              x: 10,
              y: 44,
              textAnchor: 'middle',
              fill: '#584E41',
              fontSize: '12',
              style: { letterSpacing: '0.22em' },
            },
            label
          )
        : null
    );
  }

  return function InkEmpireMap({ data, onJumpScreen, onDispatchSupply, onDredgeCanal, busy }) {
    const mapView = data.mapView;
    const regions = mapView.regions || [];
    const [selectedId, setSelectedId] = React.useState(regions[0]?.id || 'beizhili');
    const [mapLayer, setMapLayer] = React.useState('overview'); // 'overview' | 'fiscal' | 'military'
    const selected = regions.find(r => r.id === selectedId) || regions[0];

    const seasonTint = {
      春: 'rgba(58, 96, 84, 0.08)',
      夏: 'rgba(46, 88, 78, 0.11)',
      秋: 'rgba(168, 124, 56, 0.10)',
      冬: 'rgba(72, 92, 104, 0.12)',
    }[data.calendar.season] || 'transparent';

    const alertColors = {
      critical: '#9E221B',
      watch: '#9A631E',
      prosperous: '#285A4B',
      calm: '#2A251F',
    };

    return h(
      'div',
      { className: 'tm-map-stage' },
      h(
        'div',
        { className: 'tm-map-canvas-box' },
        // Top-right strategic layer switcher
        h(
          'div',
          { className: 'tm-map-layer-pills', role: 'group', 'aria-label': '舆图图层切换' },
          [
            ['overview', '山河总览'],
            ['fiscal', '财赋漕脉'],
            ['military', '九边烽燧'],
          ].map(([id, label]) =>
            h(
              'button',
              {
                key: id,
                type: 'button',
                className: 'tm-map-pill' + (mapLayer === id ? ' active' : ''),
                onClick: () => setMapLayer(id),
              },
              label
            )
          )
        ),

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
              h('stop', { offset: '0%', stopColor: '#22393C', stopOpacity: '0.9' }),
              h('stop', { offset: '55%', stopColor: '#3A5659', stopOpacity: '0.54' }),
              h('stop', { offset: '100%', stopColor: '#DFD3BC', stopOpacity: '0.0' })
            ),
            h(
              'linearGradient',
              { id: 'tm-land-wash', x1: '0', y1: '0', x2: '1', y2: '1' },
              h('stop', { offset: '0%', stopColor: '#EAE0CC', stopOpacity: '0.92' }),
              h('stop', { offset: '65%', stopColor: '#DED0B5', stopOpacity: '0.88' }),
              h('stop', { offset: '100%', stopColor: '#CFC0A1', stopOpacity: '0.86' })
            )
          ),

          // Seasonal poetic atmospheric wash
          h('rect', { x: 0, y: 0, width: 1600, height: 900, fill: seasonTint }),

          // Classical square cartographic grid (计里画方)
          Array.from({ length: 15 }, (_, i) =>
            h('line', {
              key: `vg_${i}`,
              x1: 100 + i * 100,
              y1: 45,
              x2: 100 + i * 100,
              y2: 855,
              stroke: 'rgba(66, 56, 43, 0.1)',
              strokeWidth: 1,
            })
          ),
          Array.from({ length: 8 }, (_, i) =>
            h('line', {
              key: `hg_${i}`,
              x1: 75,
              y1: 100 + i * 100,
              x2: 1525,
              y2: 100 + i * 100,
              stroke: 'rgba(66, 56, 43, 0.1)',
              strokeWidth: 1,
            })
          ),

          // Outer Ink Coastline Dispersion Shadow + Mainland Xuan Silhouette
          h('path', {
            d: MING_MAINLAND_INK_PATH,
            fill: 'rgba(42, 62, 65, 0.16)',
            stroke: 'rgba(34, 48, 50, 0.35)',
            strokeWidth: 10,
            filter: 'url(#tm-ink-wash)',
          }),
          h('path', {
            d: MING_MAINLAND_INK_PATH,
            fill: 'url(#tm-land-wash)',
            stroke: '#3A3127',
            strokeWidth: 2.2,
          }),
          h('path', { d: HAINAN_ISLAND_PATH, fill: 'url(#tm-land-wash)', stroke: '#3A3127', strokeWidth: 1.8 }),
          h('path', { d: TAIWAN_ISLAND_PATH, fill: 'url(#tm-land-wash)', stroke: '#3A3127', strokeWidth: 1.8 }),

          // Maritime Sea Ripples & Calligraphic Sea Labels
          h('path', {
            d: 'M 1270 360 Q 1320 350 1370 360 M 1300 480 Q 1355 468 1410 480 M 1265 610 Q 1320 598 1375 610',
            fill: 'none',
            stroke: 'rgba(58, 86, 89, 0.35)',
            strokeWidth: 2,
            strokeLinecap: 'round',
          }),
          h(
            'text',
            {
              x: 1415,
              y: 440,
              fill: 'rgba(40, 62, 65, 0.5)',
              fontSize: '26',
              style: { letterSpacing: '0.5em', writingMode: 'vertical-rl' },
            },
            '东海沧溟'
          ),
          h(
            'text',
            {
              x: 780,
              y: 138,
              fill: 'rgba(66, 54, 42, 0.55)',
              fontSize: '18',
              style: { letterSpacing: '0.55em' },
            },
            '塞北瀚海 · 九边烽燧外境'
          ),

          // Ink Mountain Ranges
          (mapView.mountainRanges || []).map(m =>
            h(MountainCluster, { key: m.id, x: m.x, y: m.y, scale: m.scale, label: m.name })
          ),

          // Rivers, Grand Canal & Great Wall
          (mapView.rivers || []).map(r => {
            const isCanal = r.kind === 'canal';
            const isWall = r.kind === 'wall';
            const highlightCanal = isCanal && (mapLayer === 'overview' || mapLayer === 'fiscal');
            const highlightWall = isWall && (mapLayer === 'overview' || mapLayer === 'military');
            return h(
              'g',
              { key: r.id },
              isCanal
                ? h('path', {
                    d: r.d,
                    fill: 'none',
                    stroke: 'rgba(184, 149, 79, 0.25)',
                    strokeWidth: highlightCanal ? 11 : 6,
                    strokeLinecap: 'round',
                  })
                : null,
              h('path', {
                className: isCanal ? 'tm-canal-animated' : undefined,
                d: r.d,
                fill: 'none',
                stroke: isCanal
                  ? '#B8954F'
                  : isWall
                    ? highlightWall
                      ? '#241E18'
                      : 'rgba(46,40,34,0.5)'
                    : 'rgba(58, 86, 89, 0.65)',
                strokeWidth: isCanal ? (highlightCanal ? 5 : 3.5) : isWall ? (highlightWall ? 6 : 4) : 5.5,
                strokeDasharray: isCanal ? '10 5' : isWall ? '14 4' : undefined,
                strokeLinecap: 'round',
              })
            );
          }),

          // Upper-Left Antique Woodblock Title Cartouche
          h(
            'g',
            { transform: 'translate(76, 78)' },
            h('rect', {
              x: 0,
              y: 0,
              width: 266,
              height: 126,
              fill: 'rgba(238, 229, 211, 0.9)',
              stroke: '#2A231B',
              strokeWidth: 2.2,
            }),
            h('rect', {
              x: 5,
              y: 5,
              width: 256,
              height: 116,
              fill: 'none',
              stroke: 'rgba(42, 35, 27, 0.45)',
              strokeWidth: 1,
            }),
            h(
              'text',
              { x: 18, y: 38, fill: '#1A1714', fontSize: '23', fontWeight: '700', style: { letterSpacing: '0.16em' } },
              `${data.calendar.dynastyName}山河一统舆图`
            ),
            h(
              'text',
              { x: 18, y: 66, fill: '#4E4438', fontSize: '13.5', style: { letterSpacing: '0.09em' } },
              `时令：${data.calendar.eraName}${data.calendar.eraYear}年${data.calendar.season} · 漕脉 ${Math.round(mapView.canalIntegrity * 100)}%`
            ),
            h(
              'text',
              { x: 18, y: 92, fill: '#9E221B', fontSize: '13', fontWeight: '700', style: { letterSpacing: '0.08em' } },
              `市舶海策：${data.diplomacyView.seaBanPolicy === 'licensed_trade' ? '月港开海颁引纳银' : '寸板不许下海'}`
            ),
            h(
              'text',
              { x: 18, y: 112, fill: '#6B5F50', fontSize: '11.5', style: { letterSpacing: '0.08em' } },
              `当前图卷：${mapLayer === 'fiscal' ? '天下赋税与京杭漕运层' : mapLayer === 'military' ? '九边卫所与长城烽燧层' : '九州方舆总览层'}`
            )
          ),

          // 15 Interactive Provinces & Frontier Garrisons
          regions.map(reg => {
            const isSelected = selected?.id === reg.id;
            const color = alertColors[reg.alertLevel] || '#2B2620';
            const isCapital = reg.kind === 'capital';
            const isFrontier = reg.kind === 'frontier';
            const dimmed =
              (mapLayer === 'military' && !isFrontier && !isCapital) ||
              (mapLayer === 'fiscal' && isFrontier);

            const subTag =
              mapLayer === 'fiscal'
                ? `赋×${reg.taxWeight.toFixed(1)}`
                : mapLayer === 'military' && reg.garrisonSummary
                  ? `${(reg.garrisonSummary.troops / 10000).toFixed(0)}万兵`
                  : null;

            return h(
              'g',
              {
                key: reg.id,
                className: 'tm-region-node',
                transform: `translate(${reg.x}, ${reg.y})`,
                opacity: dimmed ? 0.45 : 1,
                onClick: () => setSelectedId(reg.id),
              },
              reg.alertLevel === 'critical'
                ? h('circle', {
                    className: 'tm-beacon-wave',
                    r: 20,
                    fill: 'none',
                    stroke: '#9E221B',
                    strokeWidth: 2.5,
                  })
                : null,
              isSelected
                ? h('circle', {
                    r: 29,
                    fill: 'rgba(158, 34, 27, 0.15)',
                    stroke: '#9E221B',
                    strokeWidth: 2.2,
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
                      points: '0,-16 16,12 -16,12',
                      fill: color,
                      stroke: '#F5ECDC',
                      strokeWidth: 1.8,
                    })
                  : h('circle', {
                      className: 'tm-region-ring',
                      r: mapLayer === 'fiscal' ? Math.max(9, Math.round(8 * reg.taxWeight)) : 11,
                      fill: color,
                      stroke: '#F5ECDC',
                      strokeWidth: 1.8,
                    }),
              reg.alertLevel === 'critical'
                ? h(
                    'text',
                    { x: 0, y: -22, textAnchor: 'middle', fill: '#9E221B', fontSize: '13', fontWeight: '700' },
                    '【狼烟告急】'
                  )
                : null,
              h('rect', {
                x: -58,
                y: 17,
                width: 116,
                height: subTag ? 36 : 22,
                rx: 2,
                fill: isSelected ? '#9E221B' : 'rgba(26, 22, 18, 0.86)',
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
              ),
              subTag
                ? h(
                    'text',
                    {
                      x: 0,
                      y: 48,
                      textAnchor: 'middle',
                      fill: '#E5C687',
                      fontSize: '11',
                    },
                    subTag
                  )
                : null
            );
          })
        )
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
                h('div', { style: { fontSize: '11px', color: 'var(--tm-ink-muted)', letterSpacing: '0.14em' } }, '职方清吏司方舆考'),
                h('h3', { style: { margin: '4px 0 0', fontSize: '19px', letterSpacing: '0.12em' } }, selected.name)
              ),
              h(CinnabarSeal, { text: selected.kind === 'frontier' ? '九边重镇' : '方舆清册', size: 46 })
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
              h('div', null, `夏秋赋税权重：×${selected.taxWeight.toFixed(1)} ｜ 漕白粮权重：×${selected.grainWeight.toFixed(1)}`),
              h('div', null, `京杭漕脉畅通度：${Math.round(mapView.canalIntegrity * 100)}%`),
              selected.kind === 'canal_hub' || mapView.canalIntegrity < 0.9
                ? h(
                    'button',
                    {
                      type: 'button',
                      className: 'tm-btn tm-btn-gold',
                      style: { marginTop: '8px', width: '100%' },
                      disabled: busy || mapView.canalIntegrity >= 0.99,
                      onClick: () => onDredgeCanal?.(),
                    },
                    '工部河道 · 募夫挑浚京杭漕脉'
                  )
                : null,
              selected.garrisonSummary
                ? h(
                    React.Fragment,
                    null,
                    h('hr', { style: { border: 0, borderTop: '1px dashed #8B7B65', margin: '8px 0' } }),
                    h('strong', null, `驻防重镇：${selected.garrisonSummary.name}`),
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
                '移驾关联部院衙署处置 ▸'
              )
            )
          )
        : null
    );
  };
}
