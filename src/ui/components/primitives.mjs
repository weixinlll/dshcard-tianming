import { V4_NAV_ITEMS, formatSilverWan, formatGrainWan, formatRumorSilver } from '../contracts.mjs';

/**
 * Layer 4a Reusable Song-Ming Woodblock, Seal, Plaque, Silk Portrait Mount & Scroll Modal Primitives
 * Zero external runtime dependencies — receives `React` via dependency injection.
 */

export function createChroniclePrimitives({ React }) {
  const h = React.createElement;
  const isCompactTouch = () => {
    try {
      if (typeof window === 'undefined') return false;
      if (window.innerWidth > 0 && window.innerWidth <= 900) return true;
      return Boolean(window.matchMedia?.('(hover: none) and (pointer: coarse)')?.matches);
    } catch {
      return false;
    }
  };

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
   * Song-Ming Antique Gold Key-Fret Corner Ornaments (`宋明回纹金角`)
   * Drops cleanly inside any `position: relative` panel, scroll, or lacquer glass surface.
   */
  function HuiwenCorners({ color = '#C9A45C', size = 20, inset = 6, opacity = 0.78 } = {}) {
    const px = Math.max(12, Math.min(40, Number(size) || 20));
    const pad = typeof inset === 'number' ? `${inset}px` : inset || '6px';
    const corners = [
      { key: 'tl', style: { top: pad, left: pad } },
      { key: 'tr', style: { top: pad, right: pad, transform: 'scale(-1, 1)' } },
      { key: 'bl', style: { bottom: pad, left: pad, transform: 'scale(1, -1)' } },
      { key: 'br', style: { bottom: pad, right: pad, transform: 'scale(-1, -1)' } },
    ];
    return h(
      'div',
      { className: 'tm-huiwen-corners', style: { opacity }, 'aria-hidden': 'true' },
      corners.map(c =>
        h(
          'svg',
          {
            key: c.key,
            className: 'tm-huiwen-corner-svg',
            width: px,
            height: px,
            viewBox: '0 0 24 24',
            style: c.style,
          },
          h('path', {
            d: 'M 1.5 22 L 1.5 1.5 L 22 1.5',
            fill: 'none',
            stroke: color,
            strokeWidth: 1.4,
            strokeLinecap: 'square',
          }),
          h('path', {
            d: 'M 5.5 16.5 L 5.5 5.5 L 16.5 5.5 L 16.5 10 L 10 10 L 10 13',
            fill: 'none',
            stroke: color,
            strokeWidth: 1.15,
            strokeOpacity: 0.85,
          })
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
    const cols = 2;
    const rows = isEight ? Math.ceil(chars.length / 2) : 2;
    const rowBaselines =
      rows === 2
        ? [41, 77]
        : rows === 3
          ? [31, 57, 83]
          : [27.5, 46, 64.5, 83];
    const glyphFontSize = rows === 2 ? '27' : rows === 3 ? '19.5' : '16.5';

    const cells = [];
    for (let col = 0; col < cols; col++) {
      const x = col === 0 ? 66 : 34;
      for (let row = 0; row < rows; row++) {
        const idx = col * rows + row;
        if (idx >= chars.length) continue;
        const y = rowBaselines[row] ?? (27.5 + row * 18.5);
        cells.push(
          h(
            'text',
            {
              key: idx,
              x,
              y,
              textAnchor: 'middle',
              fill: '#F7EFE0',
              fontSize: glyphFontSize,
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
        style: { flex: 'none', filter: isCompactTouch() ? undefined : 'url(#tm-seal-erosion)' },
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
   * V4 Upper-Right Carved Cinnabar Return-To-Palace Seal (`回紫禁城`)
   */
  function ReturnToMapSeal({ label = '回紫禁城', square = false, onClick, playSfx }) {
    return h(
      'button',
      {
        type: 'button',
        className: 'tm-return-seal' + (square ? ' square-seal' : ''),
        onClick: () => {
          playSfx?.('scroll');
          onClick?.();
        },
      },
      label
    );
  }

  /**
   * V4 Upper-Left Gilded Lacquer / Xuan Cloud Title Plaque
   */
  function ScenePlaque({ title, subtitle = '', tone = 'dark' }) {
    return h(
      'header',
      { className: `tm-scene-plaque ${tone === 'light' ? 'light' : 'dark'}` },
      h('h2', { className: 'tm-scene-plaque-title' }, title),
      subtitle ? h('div', { className: 'tm-scene-plaque-sub' }, subtitle) : null
    );
  }

  /**
   * V4.5 Silk Portrait Mount (`宋明绢本镶金柔晕立绘框`)
   * Eliminates harsh pale-paper "sticker" edges when compositing portraits onto dark candlelight scenes
   * via gentle warm-candle grading, inner radial halo blending, and antique-gold corner fretwork.
   */
  function SilkPortraitMount({
    src = '',
    alt = '',
    width = 220,
    height = 290,
    variant = 'framed', // 'framed' | 'scroll' | 'arch' | 'medallion'
    warmCandle = true,
    active = false,
    showCorners = true,
    fallbackLabel = '御',
    caption = '',
    badge = '',
    style = null,
    onClick = null,
  } = {}) {
    const [failed, setFailed] = React.useState(false);
    React.useEffect(() => {
      setFailed(false);
    }, [src]);

    const cls =
      'tm-silk-portrait-mount' +
      (variant ? ` variant-${variant}` : '') +
      (warmCandle ? ' warm-candle' : '') +
      (active ? ' active' : '');

    const boxStyle = {
      width: typeof width === 'number' ? `${width}px` : width,
      height: typeof height === 'number' ? `${height}px` : height,
      cursor: onClick ? 'pointer' : undefined,
      ...(style || {}),
    };

    const portraitBody =
      src && !failed
        ? h('img', {
            className: 'tm-silk-portrait-img',
            src,
            alt,
            decoding: 'async',
            onError: () => setFailed(true),
          })
        : h(
            'div',
            {
              style: {
                width: '100%',
                height: '100%',
                display: 'grid',
                placeItems: 'center',
                background: 'radial-gradient(circle at 50% 35%, #3D3124, #17120D)',
                color: '#E5CA8D',
                fontWeight: 700,
                fontSize: '32px',
              },
            },
            String(fallbackLabel || alt || '御').slice(0, 1)
          );

    return h(
      'div',
      {
        className: cls,
        style: boxStyle,
        onClick: onClick || undefined,
      },
      portraitBody,
      h('div', { className: 'tm-silk-portrait-vignette', 'aria-hidden': 'true' }),
      showCorners && variant !== 'medallion' && variant !== 'arch'
        ? h(HuiwenCorners, { color: '#D6B269', size: 16, inset: 4, opacity: 0.72 })
        : null,
      badge ? h('span', { className: 'tm-cinnabar-tag tm-silk-portrait-badge' }, badge) : null,
      caption ? h('div', { className: 'tm-silk-portrait-caption' }, caption) : null
    );
  }

  /**
   * V4 Portrait Frame with Graceful Ink-Silhouette Fallback (`八角官制框 / 挂轴立绘`)
   */
  function PortraitFrame({ src = '', alt = '', shape = 'octagon', active = false, fallbackLabel = '臣', size = 78, onClick }) {
    const [failed, setFailed] = React.useState(false);
    React.useEffect(() => {
      setFailed(false);
    }, [src]);

    const innerContent =
      src && !failed
        ? h('img', {
            className: 'tm-portrait-img',
            src,
            alt,
            decoding: 'async',
            onError: () => setFailed(true),
          })
        : h(
            'div',
            {
              style: {
                width: '100%',
                height: '100%',
                display: 'grid',
                placeItems: 'center',
                background: 'radial-gradient(circle at 50% 35%, #EBE1CC, #C4B497)',
                color: '#2B231B',
                fontWeight: 700,
                fontSize: Math.max(16, Math.round(size * 0.28)) + 'px',
              },
            },
            String(fallbackLabel || alt || '臣').slice(0, 1)
          );

    if (shape === 'octagon') {
      return h(
        'div',
        {
          className: 'tm-octagon-portrait' + (active ? ' active' : ''),
          style: { width: `${size}px`, height: `${size}px` },
          onClick,
        },
        h('div', { className: 'tm-octagon-portrait-inner' }, innerContent)
      );
    }

    return h(SilkPortraitMount, {
      src,
      alt,
      width: size,
      height: Math.round(size * 1.28),
      variant: 'framed',
      warmCandle: false,
      active,
      fallbackLabel,
      onClick,
    });
  }

  /**
   * V4.5 Imperial Xuan-Silk Overlay Scroll Modal (`《大明邸报》 / 御旨回响 / AI 梦兆`)
   */
  function ImperialScrollModal({ open, title, subtitle, sealText = '御览之宝', badgeText = '', wide = false, children, confirmAction, primaryLabel = '阅毕收卷', extraAction = null, onClose }) {
    if (!open) return null;
    return h(
      'div',
      {
        className: 'tm-modal-backdrop',
        role: 'dialog',
        'aria-modal': 'true',
        'aria-label': title,
        onClick: e => {
          if (e.target === e.currentTarget) onClose?.();
        },
      },
      h(
        'div',
        { className: 'tm-modal-scroll' + (wide ? ' wide' : '') },
        h(HuiwenCorners, { color: '#9E7D3F', size: 20, inset: 8, opacity: 0.65 }),
        h(
          'div',
          { className: 'tm-modal-header' },
          h(
            'div',
            null,
            badgeText ? h('span', { className: 'tm-cinnabar-tag', style: { marginBottom: '6px' } }, badgeText) : null,
            h('h3', { className: 'tm-modal-title' }, title),
            subtitle ? h('div', { className: 'tm-modal-sub' }, subtitle) : null
          ),
          h(CinnabarSeal, { text: sealText, size: 58 })
        ),
        children,
        h(
          'div',
          { style: { display: 'flex', justifyContent: 'flex-end', gap: '10px', marginTop: '18px', flexWrap: 'wrap' } },
          extraAction || null,
          h(
            'button',
            {
              type: 'button',
              className: confirmAction === 'review' ? 'tm-lacquer-btn' : 'tm-crimson-btn',
              onClick: onClose,
            },
            primaryLabel
          )
        )
      )
    );
  }

  /**
   * Woodblock Double-Border Folio Container (Retained for backward compatibility)
   */
  function WoodblockFolio({ title, runningNote, headerExtra, children }) {
    return h(
      'section',
      { className: 'tm-stitched-book', style: { flex: 1, display: 'flex', flexDirection: 'column', overflow: 'hidden' } },
      h(
        'header',
        { className: 'tm-card-head', style: { borderBottomWidth: '2px', paddingBottom: '10px', marginBottom: '12px' } },
        h('h2', { style: { margin: 0, fontSize: '19px', letterSpacing: '0.16em' } }, title),
        h(
          'div',
          { style: { display: 'flex', alignItems: 'center', gap: '10px', flexWrap: 'wrap' } },
          runningNote ? h('span', { className: 'tm-card-meta' }, runningNote) : null,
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
      label ? h('span', { style: { minWidth: '72px', color: 'var(--tm-ink-sub)' } }, label) : null,
      h(
        'div',
        { className: 'tm-inkbar-bg', role: 'progressbar', 'aria-valuenow': value, 'aria-valuemin': 0, 'aria-valuemax': max },
        h('div', { className: 'tm-inkbar-fill' + (tone === 'cinnabar' ? ' cinnabar' : ''), style: { width: `${pct}%` } })
      ),
      h('strong', { style: { minWidth: '44px', textAlign: 'right' } }, `${value}${suffix}`)
    );
  }

  /**
   * Rosewood Abacus Slider fallback (Retained for backward compatibility)
   */
  function AbacusSlider({ label, value, hint, disabled, onCommit }) {
    const [draft, setDraft] = React.useState(value);
    React.useEffect(() => {
      setDraft(value);
    }, [value]);

    return h(
      'div',
      { style: { padding: '8px 0', borderBottom: '1px dashed rgba(74,63,50,0.28)' } },
      h(
        'div',
        { style: { display: 'flex', justifyContent: 'space-between', fontSize: '13px', marginBottom: '4px' } },
        h('strong', null, label),
        h('span', { style: { color: 'var(--tm-cinnabar)', fontWeight: 700 } }, `${draft} / 100`)
      ),
      h(
        'div',
        { style: { display: 'flex', alignItems: 'center', gap: '8px' } },
        h('input', {
          type: 'range',
          min: 0,
          max: 100,
          step: 5,
          value: draft,
          disabled,
          'aria-label': label,
          style: { flex: 1 },
          onChange: e => setDraft(Number(e.target.value)),
        }),
        draft !== value
          ? h(
              'button',
              {
                type: 'button',
                className: 'tm-crimson-btn',
                style: { padding: '4px 10px', fontSize: '12px' },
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
   * Legacy stubs kept only so external/test imports never break
   */
  function ImperialTopBar({ data }) {
    if (!data) return null;
    return h(
      'header',
      { style: { display: 'none' } },
      `${data.calendar?.dynastyName || ''} ${formatSilverWan(data.fiscalView?.treasuryReported)} ${formatGrainWan(data.fiscalView?.granaryReported)} ${formatRumorSilver(data.fiscalView?.treasuryAuditedEstimate)}`
    );
  }

  function NavigationTabs({ activeScreen, onSelect }) {
    return h(
      'nav',
      { style: { display: 'none' } },
      V4_NAV_ITEMS.map(item =>
        h(
          'button',
          { key: item.id, type: 'button', 'aria-selected': activeScreen === item.id ? 'true' : 'false', onClick: () => onSelect?.(item.id) },
          item.title
        )
      )
    );
  }

  return Object.freeze({
    ChronicleSvgDefs,
    HuiwenCorners,
    CinnabarSeal,
    ReturnToMapSeal,
    ScenePlaque,
    SilkPortraitMount,
    PortraitFrame,
    ImperialScrollModal,
    WoodblockFolio,
    InkStrokeBar,
    AbacusSlider,
    ImperialTopBar,
    NavigationTabs,
  });
}
