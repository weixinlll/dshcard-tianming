import { V4_SCREENS, resolvePortraitFile, resolveSpriteFile } from '../contracts.mjs';
import { EMPEROR_LIFE_FALLBACK_EMBERS, emperorLifeNormalizeAsset } from './emperor-life-theater-data.mjs';
import { RESIDENCE_SCREEN_STYLE } from '../theme/residence-style.mjs';
import { HUB_SCREEN_STYLE } from '../theme/hub-style.mjs';
import { THEATER_SCREEN_STYLE } from '../theme/theater-style.mjs';
import { createAfterCourtPalaceScreen } from './palace-hub.mjs';
import { createAiDramaTheaterScreen } from './ai-theater.mjs';

const EMPEROR_LIFE_THEATER_CSS = [RESIDENCE_SCREEN_STYLE, HUB_SCREEN_STYLE, THEATER_SCREEN_STYLE].join("\n");

export function createEmperorLifeScreens({
  React,
  primitives = {},
  atmosphereFx = null,
  resolveAssetUrl = () => '',
  playSfx = () => {},
  triggerSealFx = () => {},
  resolvePortrait = null,
}) {
  if (!React || typeof React.createElement !== 'function') {
    throw new Error('createEmperorLifeScreens requires { React }');
  }

  const h = React.createElement;
  const LanternFx = atmosphereFx?.LanternEmbersOverlay || null;
  const SnowFx = atmosphereFx?.SnowfallOverlay || null;
  const SmokeFx = atmosphereFx?.IncenseSmokeOverlay || atmosphereFx?.IncenseSmokeFx || null;
  const ExternalCorners = atmosphereFx?.SongMingFrameCorners || null;
  const StageAura = atmosphereFx?.StageSpriteAura || null;

  function resolveArt(keyOrFile, propResolver) {
    const fn = typeof propResolver === 'function' ? propResolver : resolveAssetUrl;
    const clean = emperorLifeNormalizeAsset(keyOrFile);
    if (!clean || typeof fn !== 'function') return '';
    try {
      return fn(clean) || '';
    } catch {
      return '';
    }
  }

  function resolveSpriteArt(personOrKey, propResolver) {
    const file =
      typeof resolveSpriteFile === 'function'
        ? resolveSpriteFile(personOrKey)
        : 'sprite_elder_cabinet.webp';
    return resolveArt(file, propResolver);
  }

  function resolvePersonPortrait(personOrKey, propResolver) {
    if (!personOrKey) return '';
    if (typeof personOrKey === 'string' && /\.(?:jpe?g|png|webp)$/i.test(personOrKey)) {
      return resolveArt(personOrKey, propResolver);
    }
    const resolver = typeof resolvePortrait === 'function' ? resolvePortrait : resolvePortraitFile;
    const file = typeof resolver === 'function' ? resolver(personOrKey) : 'portrait_elder_cabinet.jpg';
    return resolveArt(file, propResolver);
  }

  function fireSfx(kind, props) {
    const fn = typeof props?.playSfx === 'function' ? props.playSfx : playSfx;
    try {
      fn?.(kind);
    } catch {
      // Headless safe
    }
  }

  function fireSeal(text, props) {
    const fn = props?.triggerSealFx || props?.onTriggerSeal || triggerSealFx;
    try {
      fn?.(text);
    } catch {
      // Headless safe
    }
  }

  function emitIntent(intent, props) {
    const fn = props?.dispatchIntent || props?.onIntent;
    if (typeof fn === 'function') {
      return fn(intent);
    }
    return Promise.resolve(false);
  }

  function goToScreen(screenId, props, focus = null) {
    const fn = props?.navigate || props?.onNavigate;
    if (typeof fn === 'function') {
      fn(screenId, focus);
    }
  }

  function getAfterCourtScreenId() {
    return V4_SCREENS.AFTER_COURT || V4_SCREENS.AFTER_COURT_PALACE || 'after_court';
  }

  function getAiTheaterScreenId() {
    return V4_SCREENS.AI_THEATER || V4_SCREENS.AI_DRAMA_THEATER || 'ai_theater';
  }

  function getMapScreenId() {
    return V4_SCREENS.INK_MAP || '01_ink_mountain_river_map';
  }

  function renderFrameCorners() {
    if (typeof ExternalCorners === 'function') {
      return h(ExternalCorners, { color: '#D4AC60', size: 15, inset: 4, strokeWidth: 1.25, opacity: 0.72, variant: 'huiwen' });
    }
    const cornerSvg = pos =>
      h(
        'svg',
        {
          key: pos,
          className: `tm11-huiwen-c ${pos}`,
          viewBox: '0 0 20 20',
          fill: 'none',
          'aria-hidden': 'true',
        },
        h('path', {
          d: 'M1 19V1H19M5 15V5H15M9 11V9H11',
          stroke: '#D8B165',
          strokeWidth: '1.3',
          strokeLinecap: 'square',
        })
      );
    return h(
      'div',
      { className: 'tm11-huiwen-corners', 'aria-hidden': 'true' },
      cornerSvg('tl'),
      cornerSvg('tr'),
      cornerSvg('bl'),
      cornerSvg('br')
    );
  }

  function renderLanternEmbers(density = 14, mode = 'mixed') {
    if (typeof LanternFx === 'function') {
      return h(LanternFx, { mode, density, intensity: 0.8 });
    }
    return h(
      'div',
      { className: 'tm11-ember-layer', 'aria-hidden': 'true' },
      EMPEROR_LIFE_FALLBACK_EMBERS.slice(0, density).map(em =>
        h('span', {
          key: em.id,
          className: 'tm11-ember-dot',
          style: {
            left: `${em.leftPct}%`,
            top: `${em.topPct}%`,
            width: `${em.sizePx}px`,
            height: `${em.sizePx}px`,
            animationDuration: `${em.durSec}s`,
            animationDelay: `${em.delaySec}s`,
          },
        })
      )
    );
  }

  function FullBleedBackdrop({ primaryFile, fallbackFile = 'bg_11_after_court_palace.jpg', className, propResolver }) {
    const [useFallback, setUseFallback] = React.useState(false);
    React.useEffect(() => {
      setUseFallback(false);
    }, [primaryFile]);

    const chosenFile = useFallback && fallbackFile ? fallbackFile : primaryFile || fallbackFile;
    const src = resolveArt(chosenFile, propResolver);
    if (!src) return null;

    return h('img', {
      className,
      src,
      alt: '',
      decoding: 'async',
      'aria-hidden': 'true',
      onError: () => {
        if (!useFallback && fallbackFile && fallbackFile !== primaryFile) {
          setUseFallback(true);
        }
      },
    });
  }

  // =========================================================================
  // SCREEN 11: 「紫禁皇城 · 皇帝成长计划式主界面」(`AfterCourtPalaceScreen`)
  // =========================================================================

  const shared = {
    EMPEROR_LIFE_THEATER_CSS,
    React,
    resolveAssetUrl,
    h,
    resolveArt,
    resolveSpriteArt,
    resolvePersonPortrait,
    fireSfx,
    fireSeal,
    emitIntent,
    goToScreen,
    getAiTheaterScreenId,
    getMapScreenId,
    renderFrameCorners,
    renderLanternEmbers,
    FullBleedBackdrop,
    SnowFx,
    SmokeFx,
    StageAura,
    getAfterCourtScreenId,
  };
  const AfterCourtPalaceScreen = createAfterCourtPalaceScreen(shared);
  const AiDramaTheaterScreen = createAiDramaTheaterScreen(shared);

  return Object.freeze({
    AfterCourtPalaceScreen,
    AiDramaTheaterScreen,
  });
}
