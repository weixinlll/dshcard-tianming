import { V4_SCREENS } from '../contracts.mjs';
import { REFORMS_SCREEN_STYLE } from '../theme/reforms-style.mjs';
import { SHADOW_SCREEN_STYLE } from '../theme/shadow-style.mjs';
import { createPlumReformScreen } from './plum-reform.mjs';
import { createJinyiweiWebScreen } from './jinyiwei-web.mjs';

const FISCAL_SHADOW_CSS = [REFORMS_SCREEN_STYLE, SHADOW_SCREEN_STYLE].join("\n");

export function createFiscalAndShadowScreens({
  React,
  primitives = {},
  atmosphereFx = null,
  PlumPolicyTree = null,
  resolveAssetUrl = () => '',
  playSfx = () => {},
  triggerSealFx = () => {},
  resolvePortrait = () => 'portrait_revenue_scholar.jpg',
  renderReturnSeal,
}) {
  const h = React.createElement;
  const CarvedAbacus = atmosphereFx?.CarvedAbacusSlider || null;
  const FallbackAbacus = primitives?.AbacusSlider || null;

  function assetUrl(file, propResolver) {
    const fn = typeof propResolver === 'function' ? propResolver : resolveAssetUrl;
    return typeof fn === 'function' ? fn(file) || '' : '';
  }

  function sound(kind, propPlay) {
    const fn = typeof propPlay === 'function' ? propPlay : playSfx;
    if (typeof fn === 'function') fn(kind);
  }

  function sealFx(text, props) {
    const fn = props?.triggerSealFx || props?.onTriggerSeal || triggerSealFx;
    if (typeof fn === 'function') fn(text);
  }

  function goBackMap(props) {
    if (typeof props?.onReturnMap === 'function') {
      props.onReturnMap();
      return;
    }
    sound('scroll', props?.playSfx);
    props?.onNavigate?.(V4_SCREENS.INK_MAP);
  }

  // Bespoke 5-petal Plum Blossom SVG Medallion
  function PlumBlossomSvg({ unlocked, inProgress }) {
    const petalFill = unlocked ? '#B92921' : inProgress ? '#D48A34' : '#DDD6C9';
    const petalStroke = unlocked ? '#6B130E' : inProgress ? '#8C4E12' : '#6A6257';
    const centerFill = unlocked ? '#F5DC93' : inProgress ? '#FFF0BA' : '#8A7E6E';
    const petals = [0, 72, 144, 216, 288];

    return h(
      'svg',
      { width: 58, height: 58, viewBox: '0 0 64 64', 'aria-hidden': 'true' },
      petals.map(deg => {
        const rad = ((deg - 90) * Math.PI) / 180;
        const cx = 32 + Math.cos(rad) * (unlocked ? 14.5 : inProgress ? 12.5 : 10);
        const cy = 32 + Math.sin(rad) * (unlocked ? 14.5 : inProgress ? 12.5 : 10);
        return h('circle', {
          key: deg,
          cx: Number(cx.toFixed(1)),
          cy: Number(cy.toFixed(1)),
          r: unlocked ? 11.2 : inProgress ? 9.6 : 8.2,
          fill: petalFill,
          stroke: petalStroke,
          strokeWidth: 1.4,
          opacity: unlocked ? 0.96 : inProgress ? 0.92 : 0.75,
        });
      }),
      h('circle', { cx: 32, cy: 32, r: unlocked ? 6.4 : 5.2, fill: centerFill, stroke: petalStroke, strokeWidth: 1 }),
      unlocked
        ? petals.map(deg => {
            const rad = ((deg - 54) * Math.PI) / 180;
            return h('circle', {
              key: `st-${deg}`,
              cx: Number((32 + Math.cos(rad) * 8.5).toFixed(1)),
              cy: Number((32 + Math.sin(rad) * 8.5).toFixed(1)),
              r: 1.6,
              fill: '#FFF3C4',
            });
          })
        : null
    );
  }

  // =========================================================================
  // 05 变法国策与户部度支 (Ink Plum Blossom Tree + Dual-Ledger Rosewood Abacus)
  // =========================================================================

  const shared = {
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
    resolvePortrait,
  };
  const PlumReformScreen = createPlumReformScreen(shared);
  const JinyiweiWebScreen = createJinyiweiWebScreen(shared);

  return Object.freeze({
    [V4_SCREENS.PLUM_REFORM]: PlumReformScreen,
    [V4_SCREENS.JINYIWEI_WEB]: JinyiweiWebScreen,
  });
}
