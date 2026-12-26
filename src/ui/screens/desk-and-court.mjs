import { V4_SCREENS, createPlayerIntent } from '../contracts.mjs';
import { DESK_SCREEN_STYLE } from '../theme/desk-style.mjs';
import { THRONE_SCREEN_STYLE } from '../theme/throne-style.mjs';
import { OFFICES_SCREEN_STYLE } from '../theme/offices-style.mjs';
import { DEBATE_SCREEN_STYLE } from '../theme/debate-style.mjs';
import { createMemorialDeskScreen } from './memorial-desk.mjs';
import { createCourtScrollScreen } from './court-scroll.mjs';
import { createCourtDebateScreen } from './morning-court.mjs';

const DESK_COURT_CSS = [DESK_SCREEN_STYLE, THRONE_SCREEN_STYLE, OFFICES_SCREEN_STYLE, DEBATE_SCREEN_STYLE].join("\n");

export function createDeskAndCourtScreens({
  React,
  primitives = {},
  atmosphereFx = null,
  resolveAssetUrl = () => '',
  playSfx = () => {},
  triggerSealFx = () => {},
  resolvePortrait = () => 'portrait_elder_cabinet.jpg',
  resolveSprite = () => 'sprite_elder_cabinet.webp',
  renderReturnSeal,
  renderStatBar,
}) {
  const h = React.createElement;
  const { CinnabarSeal } = primitives;
  const SmokeFx = atmosphereFx?.IncenseSmokeOverlay || atmosphereFx?.IncenseSmokeFx || null;
  const SpriteAura = atmosphereFx?.StageSpriteAura || null;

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

  function trimOptionLabel(label) {
    return String(label || '准奏')
      .replace(/^朱批[:：]\s*/, '')
      .slice(0, 14);
  }

  // =========================================================================
  // 02 御案批红 (Black Lacquer Imperial Desk + Vertical-rl Concertina Memorial)
  // =========================================================================
  function useMemorialDraft(props, memorial) {
    const key = memorial?.id || 'freeform';
    const [localDrafts, setLocalDrafts] = React.useState({});
    const drafts = props.memorialDrafts || localDrafts;
    const update = props.setMemorialDrafts || setLocalDrafts;
    return [drafts[key] || '', text => update(prev => ({ ...prev, [key]: text }))];
  }

  async function retireToPalace(props) {
    if (props.busy) return;
    const phase = props.data?.emperorView?.dayPhase;
    if (['dawn_wake', 'morning_court', 'midday_rest'].includes(phase)) {
      const ok = await props.onIntent(createPlayerIntent('SET_DAY_PHASE', { phase: 'after_court', retire: true }), { sfx: 'scroll' });
      if (ok === false) return;
    }
    props.onNavigate(V4_SCREENS.AFTER_COURT);
  }

  const shared = {
    DESK_COURT_CSS,
    React,
    resolveAssetUrl,
    playSfx,
    renderReturnSeal,
    h,
    CinnabarSeal,
    SmokeFx,
    assetUrl,
    sound,
    goBackMap,
    useMemorialDraft,
    retireToPalace,
    resolvePortrait,
    renderStatBar,
    resolveSprite,
    SpriteAura,
  };
  const MemorialDeskScreen = createMemorialDeskScreen(shared);
  const CourtScrollScreen = createCourtScrollScreen(shared);
  const CourtDebateScreen = createCourtDebateScreen(shared);

  return Object.freeze({
    [V4_SCREENS.MEMORIAL_DESK]: MemorialDeskScreen,
    [V4_SCREENS.COURT_SCROLL]: CourtScrollScreen,
    [V4_SCREENS.COURT_DEBATE]: CourtDebateScreen,
  });
}
