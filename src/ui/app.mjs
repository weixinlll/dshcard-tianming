import {
  V4_SCREENS,
  V4_SCREEN_AUDIO_MOOD,
  V4_NARRATIVE_STYLES,
  V4_PROSE_LENGTHS,
  createPlayerIntent,
} from './contracts.mjs';
import { CHRONICLE_CSS } from './theme/chronicle-styles.mjs';
import { createImperialAudioEngine } from './audio/imperial-audio.mjs';
import { createAtmosphereFx } from './components/atmosphere-fx.mjs';
import { createChroniclePrimitives } from './components/primitives.mjs';
import { createInkMapCanvas } from './components/ink-map-canvas.mjs';
import { createSetupLobbyScreen } from './screens/setup-lobby.mjs';
import { createWorkspaceScreens } from './screens/workspace-screens.mjs';
import { createStageBridge } from './stage-adapter.mjs';

/**
 * Layer 4a Root Presentation Factory (`createTianmingUi`) — Phase 6 Stage-Sprite & Tavern-Prose Edition
 * Mounts inside an isolated Shadow DOM (zero CSS leakage with DSH Tavern host or standalone browser).
 * Strictly decoupled: consumes `PerceivedView` (`props.data`) and emits `PlayerIntent` via `props.advance(intent)`.
 * Integrates:
 * - Song-Ming Web Audio Yayue & Foley Engine (`createImperialAudioEngine` — 7 moods, 11 SFX)
 * - Jade Seal Stamp, DayPhase Atmospheric Veil & Stage-Sprite FX (`createAtmosphereFx`)
 * - Full-Screen 01 Ink Map / Kunyu World Map, 02..10 Inner Scrolls, 11 Emperor's Day, 12 AI Drama Theater
 * - Inherits DSH Tavern's native story context cleanly without duplicating host author-note UI
 */

const TIANMING_APP_ECHO_LABELS = Object.freeze({
  SELECT_SCENARIO: '宝玺既钤，新朝正朔已颁行天下。',
  RESOLVE_MEMORIAL_OPTION: '司礼监已遵旨朱批用印，发交六科奉行。',
  FREEFORM_EDICT: '黄绫圣旨已钤宝颁行。',
  CONVENE_COURT_DEBATE: '皇极门鸣鞭开议，三方重臣已呈奏争鸣。',
  SPEAK_IN_MORNING_COURT: '',
  DELEGATE_COURT_GOVERNANCE: '朝政托付圣旨已颁，百司各遵新制。',
  MORNING_COURT_ACTION: '奉天殿当廷裁断已下发六部遵办。',
  RECRUIT_GARRISON_TROOPS: '兵部已按旨募兵扩军。',
  TRAIN_EQUIP_GARRISON: '军镇整军列装，战力大增！',
  LAUNCH_GARRISON_OFFENSIVE: '',
  AUDIENCE_SPEAK: '暖阁召对已录起居注。',
  END_MONTH: '新月颁朔毕功，国史馆已呈递本月邸报。',
  TRIGGER_RANDOM_ENCOUNTER: '微服听风归来，京师市井密闻已入御案。',
  SET_DAY_PHASE: '宫漏移辰，仪仗已转。',
  ADVANCE_SHICHEN: '时辰已转，侍臣奉呈新刻起居。',
  SLEEP_END_DAY: '龙床安寝，静待新周晨曦早朝。',
  START_AFTER_COURT_SCENE: '驾临别苑，兴致方浓。',
  SCENE_INTERACT: '',
  CONCLUDE_SCENE: '起驾回宫，今夕兴尽而归。',
  SPROUT_AI_REFORM: '御笔续枝已成，新梅国策萌芽于古干之上！',
  WORLD_REGION_ACTION: '鸿书远渡重洋，坤舆四海已有回响。',
  SKIP_COURT_INDULGE: '罢朝游宴，天子自适其性。',
  HAREM_CHAMBER_INTIMATE: '红烛暖帐，起居已录内庭。',
  HOLD_IMPERIAL_EXAM: '金榜题名，新科状元已奉旨入朝。',
  HOLD_HAREM_SELECTION: '玉牒添芳，新晋妃嫔已迁入六宫。',
  COMPILE_TEMPLE_VERDICT: '国史馆已拟定庙号与春秋谥评。',
  UPDATE_AI_CONFIG: '灵枢双轨模型与长文写作预设已生效。',
  EXECUTE_OPS: '圣裁政令已下达各该衙署遵办。',
});

function tianmingFormatDisplayError(raw) {
  const msg = String(raw || '').trim();
  if (!msg) return '';
  if (/failed to fetch|networkerror|fetch failed|load failed|abort/i.test(msg)) {
    return '与酒馆宿主连接中断或模型响应超时，请确认服务在线，或点「灵枢」切换精炼篇幅/快速模型后重试。';
  }
  return msg;
}

function tianmingAppNormalizeArtRel(rel) {
  return String(rel || '').replace(/^\/?(?:assets\/)?(?:art\/)+/i, '');
}

function tianmingAppDetectWinTitlebar() {
  return typeof document !== 'undefined' && Boolean(document.querySelector?.('[data-windows-titlebar]'));
}

function tianmingAppIsFullscreenNow() {
  return typeof document !== 'undefined' && Boolean(document.fullscreenElement || document.webkitFullscreenElement);
}

function tianmingAppHostStyle(isImmersed, isOsFullscreen) {
  if (isOsFullscreen) {
    return {
      position: 'fixed',
      inset: 0,
      width: '100vw',
      height: '100vh',
      zIndex: 10050,
      background: '#0D0B09',
      overflow: 'hidden',
    };
  }
  if (isImmersed) {
    const hasWinTitlebar = tianmingAppDetectWinTitlebar();
    return {
      position: 'fixed',
      left: 0,
      right: 0,
      bottom: 0,
      top: hasWinTitlebar ? 'var(--dsh-windows-titlebar-height, 40px)' : 0,
      width: '100vw',
      height: hasWinTitlebar ? 'calc(100vh - var(--dsh-windows-titlebar-height, 40px))' : '100vh',
      zIndex: 10050,
      background: '#0D0B09',
      overflow: 'hidden',
    };
  }
  return {
    position: 'relative',
    width: '100%',
    height: '100%',
    flex: '1 1 auto',
    minHeight: 0,
    background: '#0D0B09',
    overflow: 'hidden',
  };
}

function tianmingAppToggleOsFullscreen(hostEl) {
  try {
    if (typeof document === 'undefined') return;
    if (document.fullscreenElement || document.webkitFullscreenElement) {
      const exitFn = document.exitFullscreen || document.webkitExitFullscreen;
      if (typeof exitFn === 'function') {
        const exitPromise = exitFn.call(document);
        if (exitPromise && typeof exitPromise.catch === 'function') {
          exitPromise.catch(() => {});
        }
      }
      return;
    }
    const candidates = [hostEl, document.documentElement];
    for (const target of candidates) {
      const req = target?.requestFullscreen || target?.webkitRequestFullscreen;
      if (typeof req === 'function') {
        const reqPromise = req.call(target);
        if (reqPromise && typeof reqPromise.catch === 'function') {
          reqPromise.catch(() => {});
        }
        return;
      }
    }
  } catch {
    // Gracefully ignore fullscreen denial in restricted hosts
  }
}

function tianmingAppResolveMood(activeScreen, data) {
  const empView = data?.emperorView || null;
  if (activeScreen === V4_SCREENS.AI_THEATER) {
    const venue = String(empView?.activeScene?.venueId || '');
    if (venue === 'imperial_garden' || venue === 'study_arts') return 'garden';
    if (venue === 'harem_night') return 'palace';
    if (venue === 'leopard_house') return 'war';
    return 'night_street';
  }
  if (activeScreen === V4_SCREENS.AFTER_COURT) {
    const phase = String(empView?.dayPhase || 'after_court');
    if (phase === 'palace_night') return 'night_street';
    return 'garden';
  }
  return V4_SCREEN_AUDIO_MOOD[activeScreen] || 'map';
}

function tianmingAppInferFeedback(intent) {
  const kind = intent?.kind;
  if (kind === 'RESOLVE_MEMORIAL_OPTION') return { sfx: 'seal', sealText: '御览准奏' };
  if (kind === 'FREEFORM_EDICT') return { sfx: 'seal', sealText: '钦此颁旨' };
  if (kind === 'CONVENE_COURT_DEBATE') return { sfx: 'bell', sealText: '' };
  if (kind === 'SPEAK_IN_MORNING_COURT') return { sfx: 'bell', sealText: '' };
  if (kind === 'DELEGATE_COURT_GOVERNANCE') return { sfx: 'seal', sealText: '敕旨委政' };
  if (kind === 'MORNING_COURT_ACTION') return { sfx: 'seal', sealText: '奉天圣裁' };
  if (kind === 'RECRUIT_GARRISON_TROOPS') return { sfx: 'drum', sealText: '奉旨募兵' };
  if (kind === 'TRAIN_EQUIP_GARRISON') return { sfx: 'drum', sealText: '整军列装' };
  if (kind === 'LAUNCH_GARRISON_OFFENSIVE') return { sfx: 'drum', sealText: '出师克敌' };
  if (kind === 'END_MONTH') return { sfx: 'bell', sealText: '颁朔新月' };
  if (kind === 'SELECT_SCENARIO') return { sfx: 'bell', sealText: '奉天登极' };
  if (kind === 'TRIGGER_RANDOM_ENCOUNTER') return { sfx: 'whisper', sealText: '' };
  if (kind === 'AUDIENCE_SPEAK') return { sfx: 'scroll', sealText: '' };
  if (kind === 'SET_DAY_PHASE' || kind === 'ADVANCE_SHICHEN') return { sfx: 'lantern', sealText: '' };
  if (kind === 'SLEEP_END_DAY') return { sfx: 'bell', sealText: '安寝入梦' };
  if (kind === 'START_AFTER_COURT_SCENE') return { sfx: 'lantern', sealText: '' };
  if (kind === 'SCENE_INTERACT') {
    return { sfx: intent?.payload?.revealInsight ? 'whisper' : 'goblet', sealText: '' };
  }
  if (kind === 'CONCLUDE_SCENE') return { sfx: 'scroll', sealText: '' };
  if (kind === 'SPROUT_AI_REFORM') return { sfx: 'bloom', sealText: '御笔续枝' };
  if (kind === 'WORLD_REGION_ACTION') return { sfx: 'scroll', sealText: '远交国书' };
  if (kind === 'SKIP_COURT_INDULGE') return { sfx: 'goblet', sealText: '暂罢早朝' };
  if (kind === 'HOLD_IMPERIAL_EXAM') return { sfx: 'bell', sealText: '钦点状元' };
  if (kind === 'HOLD_HAREM_SELECTION') return { sfx: 'lantern', sealText: '钦选秀女' };
  if (kind === 'COMPILE_TEMPLE_VERDICT') return { sfx: 'seal', sealText: '史官拟谥' };
  if (kind === 'HAREM_CHAMBER_INTIMATE') {
    const act = intent?.payload?.action || '';
    if (act === 'wine') return { sfx: 'goblet', sealText: '合卺微醺' };
    if (act === 'promote') return { sfx: 'seal', sealText: '晋封册宝' };
    if (act === 'gift') return { sfx: 'bloom', sealText: '赏赐珠翠' };
    if (act === 'cold_palace') return { sfx: 'whisper', sealText: '禁足冷宫' };
    if (act === 'pillow_talk') return { sfx: 'whisper', sealText: '' };
    return { sfx: 'lantern', sealText: act === 'bedchamber' ? '翻牌侍寝' : '' };
  }
  if (kind === 'EXECUTE_OPS') {
    const firstOp = intent?.payload?.ops?.[0]?.type || '';
    if (firstOp === 'ADJUST_FISCAL_LEVER') return { sfx: 'abacus', sealText: '' };
    if (firstOp === 'ALLOCATE_EMERGENCY_SUPPLY' || firstOp === 'SIGN_FRONTIER_TRUCE') {
      return { sfx: 'drum', sealText: '军令如山' };
    }
    if (
      firstOp === 'DISPATCH_JINYIWEI_INVESTIGATION' ||
      firstOp === 'TIGHTEN_AUDIT_SWEEP' ||
      firstOp === 'BLACKMAIL_MINISTER'
    ) {
      return { sfx: 'whisper', sealText: '' };
    }
    if (firstOp === 'START_REFORM' || firstOp === 'SPROUT_CUSTOM_REFORM') {
      return { sfx: 'bloom', sealText: '颁行新法' };
    }
    if (firstOp === 'ISSUE_EDICT' || firstOp === 'APPOINT_OFFICE') {
      return { sfx: 'seal', sealText: '钦定施行' };
    }
    return { sfx: 'click', sealText: '' };
  }
  return { sfx: 'click', sealText: '' };
}

export function createTianmingUi({
  React,
  createPortal = null,
  previewFreeformHandler = null,
  loadHostAiCatalog = null,
  resolveAssetUrl = null,
}) {
  const h = React.createElement;

  const safeResolveAssetUrl =
    typeof resolveAssetUrl === 'function'
      ? rel => {
          const clean = tianmingAppNormalizeArtRel(rel);
          return clean ? resolveAssetUrl(clean) : '';
        }
      : typeof window !== 'undefined'
        ? rel => {
            const clean = tianmingAppNormalizeArtRel(rel);
            return clean ? `/assets/art/${clean}` : '';
          }
        : () => '';

  const audioEngine = createImperialAudioEngine();
  const playSfx = kind => {
    try {
      audioEngine?.playSfx?.(kind);
    } catch {
      // Safe silent degrade
    }
  };

  const atmosphereFx = createAtmosphereFx({ React });
  const primitives = createChroniclePrimitives({ React });
  const InkEmpireMap = createInkMapCanvas({
    React,
    primitives,
    atmosphereFx,
    resolveAssetUrl: safeResolveAssetUrl,
    playSfx,
  });
  const SetupLobbyScreen = createSetupLobbyScreen({
    React,
    primitives,
    atmosphereFx,
    resolveAssetUrl: safeResolveAssetUrl,
    playSfx,
  });
  const WORKSPACES = createWorkspaceScreens({
    React,
    primitives,
    atmosphereFx,
    InkEmpireMap,
    resolveAssetUrl: safeResolveAssetUrl,
    playSfx,
  });

  const { ChronicleSvgDefs, CinnabarSeal, ImperialScrollModal } = primitives;
  const { AtmosphereFxStyles, JadeSealStampFx } = atmosphereFx;
  const DayPhaseTintOverlay = atmosphereFx?.DayPhaseTintOverlay || null;

  function ChronicleMainSurface(props) {
    const {
      gameId = 'local',
      data,
      busy = false,
      paused = false,
      error = null,
      resume,
      advance,
      page = true,
      GameControls,
      hostPanels = null,
      openHostPanel = null,
      onEnterNativeStage,
      isImmersed = false,
      onToggleImmersed = null,
      isOsFullscreen = false,
      onToggleOsFullscreen = null,
    } = props;

    const [activeScreen, setActiveScreen] = React.useState(() =>
      (data?.courtView?.governanceMode || 'personal') === 'personal' && WORKSPACES[V4_SCREENS.COURT_DEBATE]
        ? V4_SCREENS.COURT_DEBATE
        : WORKSPACES[V4_SCREENS.AFTER_COURT]
          ? V4_SCREENS.AFTER_COURT
          : V4_SCREENS.INK_MAP
    );
    const [navFocus, setNavFocus] = React.useState(null);
    const [showSetupModal, setShowSetupModal] = React.useState(false);
    const [localError, setLocalError] = React.useState('');
    const [dismissedHostError, setDismissedHostError] = React.useState('');
    const [actionEcho, setActionEcho] = React.useState('');
    const [audioMuted, setAudioMuted] = React.useState(() => Boolean(audioEngine?.isMuted?.()));
    const [sealFx, setSealFx] = React.useState({ key: 0, text: '御览之宝' });

    const [activeOutcomeModal, setActiveOutcomeModal] = React.useState(null);
    const [activeGazetteModal, setActiveGazetteModal] = React.useState(null);
    const [activeDreamModal, setActiveDreamModal] = React.useState(null);
    const [aiDispatchOpen, setAiDispatchOpen] = React.useState(false);
    const [aiDispatchTab, setAiDispatchTab] = React.useState('style');
    const [hostAiCatalog, setHostAiCatalog] = React.useState(null);
    const [aiCatalogLoading, setAiCatalogLoading] = React.useState(false);
    const [aiDraft, setAiDraft] = React.useState({
      narrativeStyle: 'palace_romance',
      proseLength: 'standard',
      writerProvider: '',
      writerModel: '',
      logicProvider: '',
      logicModel: '',
      presetMode: 'follow_game',
      presetId: '',
      writerPreset: '',
      customAuthorNote: '',
      autoOpenHaremTheater: true,
    });

    const openAiDispatchDrawer = () => {
      const cfg = data?.emperorView?.aiConfig || {};
      setAiDraft({
        narrativeStyle: cfg.narrativeStyle || 'palace_romance',
        proseLength: cfg.proseLength || 'standard',
        writerProvider: cfg.writerSelection?.provider || '',
        writerModel: cfg.writerSelection?.model || '',
        logicProvider: cfg.logicSelection?.provider || '',
        logicModel: cfg.logicSelection?.model || '',
        presetMode: cfg.presetMode || 'follow_game',
        presetId: cfg.presetId || '',
        writerPreset: cfg.writerPreset || '',
        customAuthorNote: cfg.customAuthorNote || '',
        autoOpenHaremTheater: cfg.autoOpenHaremTheater !== false,
      });
      playSfx('scroll');
      setAiDispatchOpen(true);
      if (typeof loadHostAiCatalog === 'function') {
        setAiCatalogLoading(true);
        Promise.resolve(loadHostAiCatalog({ gameId }))
          .then(res => {
            if (res && typeof res === 'object') setHostAiCatalog(res);
          })
          .catch(() => {})
          .finally(() => setAiCatalogLoading(false));
      }
    };

    const lastOutcomeIdRef = React.useRef(data?.latestDecreeOutcome?.id || null);
    const lastGazetteKeyRef = React.useRef(
      data?.latestGazette ? `${data.meta?.turn || 0}:${data.latestGazette.headline || ''}` : null
    );
    const lastDreamKeyRef = React.useRef(
      data?.emperorView?.sleepDream
        ? `${data.emperorView.dayNumber || 0}:${data.emperorView.sleepDream.title || ''}`
        : null
    );
    const lastActiveSceneIdRef = React.useRef(data?.emperorView?.activeScene?.id || null);

    const expectGazetteRef = React.useRef(false);
    const expectOutcomeRef = React.useRef(false);
    const expectDreamRef = React.useRef(false);
    const toastTimerRef = React.useRef(null);

    const triggerSeal = text => {
      setSealFx(prev => ({ key: prev.key + 1, text: text || '御览之宝' }));
    };

    const flashEcho = msg => {
      setActionEcho(msg);
      if (toastTimerRef.current) clearTimeout(toastTimerRef.current);
      if (msg) {
        toastTimerRef.current = setTimeout(() => {
          setActionEcho('');
        }, 2500);
      }
    };

    React.useEffect(() => {
      const mood = tianmingAppResolveMood(activeScreen, data);
      try {
        audioEngine?.setSceneMood?.(mood);
      } catch {
        // Silent fallback in headless environments
      }
    }, [activeScreen, data?.emperorView?.dayPhase, data?.emperorView?.activeScene?.venueId]);

    React.useEffect(() => {
      const currentScene = data?.emperorView?.activeScene || null;
      const currentId = currentScene?.id || null;
      const prevId = lastActiveSceneIdRef.current;

      if (currentId && currentId !== prevId) {
        lastActiveSceneIdRef.current = currentId;
        if (WORKSPACES[V4_SCREENS.AI_THEATER]) {
          setActiveScreen(V4_SCREENS.AI_THEATER);
        }
      } else if (!currentId && prevId) {
        lastActiveSceneIdRef.current = null;
        if (activeScreen === V4_SCREENS.AI_THEATER) {
          setActiveScreen(WORKSPACES[V4_SCREENS.AFTER_COURT] ? V4_SCREENS.AFTER_COURT : V4_SCREENS.INK_MAP);
        }
      }
    }, [props.revision, data?.emperorView?.activeScene?.id, activeScreen]);

    React.useEffect(() => {
      const outcome = data?.latestDecreeOutcome;
      if (!outcome) return;
      const oid = outcome.id || `${data.meta?.turn || 0}:${outcome.headline || ''}:${outcome.narrative || ''}`;
      if (oid && oid !== lastOutcomeIdRef.current) {
        lastOutcomeIdRef.current = oid;
        if (expectOutcomeRef.current) {
          expectOutcomeRef.current = false;
          setActiveOutcomeModal(outcome);
        }
      }
    }, [props.revision, data?.latestDecreeOutcome?.id, data?.latestDecreeOutcome?.headline]);

    React.useEffect(() => {
      const gazette = data?.latestGazette;
      if (!gazette) return;
      const gKey = `${data.meta?.turn || 0}:${gazette.headline || ''}`;
      if (gKey !== lastGazetteKeyRef.current) {
        lastGazetteKeyRef.current = gKey;
        if (expectGazetteRef.current) {
          expectGazetteRef.current = false;
          setActiveDreamModal(null);
          setActiveGazetteModal(gazette);
        }
      }
    }, [props.revision, data?.meta?.turn, data?.latestGazette?.headline]);

    React.useEffect(() => {
      const dream = data?.emperorView?.sleepDream;
      if (!dream) return;
      const dKey = `${data?.emperorView?.dayNumber || 0}:${dream.title || ''}:${dream.omen || ''}`;
      if (dKey !== lastDreamKeyRef.current) {
        lastDreamKeyRef.current = dKey;
        if (expectDreamRef.current) {
          expectDreamRef.current = false;
          setActiveDreamModal(dream);
        }
      }
    }, [props.revision, data?.emperorView?.dayNumber, data?.emperorView?.sleepDream?.title]);

    const handleToggleAudio = () => {
      try {
        audioEngine?.unlock?.();
        const muted = audioEngine?.toggleMute?.();
        setAudioMuted(Boolean(muted));
        if (!muted) audioEngine?.playSfx?.('click');
      } catch {
        setAudioMuted(v => !v);
      }
    };

    const handleNavigate = (nextScreen, focus = null) => {
      const resolvedScreen =
        nextScreen === '11_after_court_palace'
          ? V4_SCREENS.AFTER_COURT
          : nextScreen === '12_ai_drama_theater'
            ? V4_SCREENS.AI_THEATER
            : nextScreen || V4_SCREENS.INK_MAP;
      if (resolvedScreen === V4_SCREENS.STAGE_AUDIENCE && typeof onEnterNativeStage === 'function') {
        onEnterNativeStage(focus);
        return;
      }
      setNavFocus(focus || null);
      setActiveScreen(resolvedScreen);
    };

    const handleReturnMap = () => {
      playSfx('scroll');
      setNavFocus(null);
      setActiveScreen(WORKSPACES[V4_SCREENS.AFTER_COURT] ? V4_SCREENS.AFTER_COURT : V4_SCREENS.INK_MAP);
    };

    const sendIntent = async (intent, opts = {}) => {
      setLocalError('');
      if (error) setDismissedHostError(String(error));
      const finalIntent = intent;

      const inferred = tianmingAppInferFeedback(finalIntent);
      const sfxKind = opts.sfx !== undefined ? opts.sfx : inferred.sfx;
      const sealLabel = opts.sealText !== undefined ? opts.sealText : inferred.sealText;

      if (finalIntent?.kind === 'END_MONTH' || finalIntent?.kind === 'SLEEP_END_DAY') {
        expectGazetteRef.current = true;
      } else {
        expectGazetteRef.current = false;
      }
      const autoOpenHarem = data?.emperorView?.aiConfig?.autoOpenHaremTheater !== false;
      const isDirectHaremTheater =
        finalIntent?.kind === 'HAREM_CHAMBER_INTIMATE' &&
        autoOpenHarem &&
        finalIntent?.payload?.action !== 'cold_palace' &&
        finalIntent?.payload?.openTheater !== false;

      if (
        finalIntent?.kind === 'FREEFORM_EDICT' ||
        finalIntent?.kind === 'DELEGATE_COURT_GOVERNANCE' ||
        finalIntent?.kind === 'MORNING_COURT_ACTION' ||
        finalIntent?.kind === 'LAUNCH_GARRISON_OFFENSIVE' ||
        finalIntent?.kind === 'TRIGGER_RANDOM_ENCOUNTER' ||
        finalIntent?.kind === 'WORLD_REGION_ACTION' ||
        (finalIntent?.kind === 'HAREM_CHAMBER_INTIMATE' && !isDirectHaremTheater) ||
        finalIntent?.kind === 'HOLD_IMPERIAL_EXAM' ||
        finalIntent?.kind === 'HOLD_HAREM_SELECTION'
      ) {
        expectOutcomeRef.current = true;
      }
      if (finalIntent?.kind === 'SLEEP_END_DAY') {
        expectDreamRef.current = true;
      }

      if (sfxKind) playSfx(sfxKind);
      if (sealLabel) triggerSeal(sealLabel);

      try {
        const res = await advance(finalIntent);
        if (res !== false) {
          if (finalIntent?.kind === 'SLEEP_END_DAY') {
            const govModeNow = data?.courtView?.governanceMode || 'personal';
            if (govModeNow === 'personal' && WORKSPACES[V4_SCREENS.COURT_DEBATE]) {
              setActiveScreen(V4_SCREENS.COURT_DEBATE);
            } else if (WORKSPACES[V4_SCREENS.AFTER_COURT]) {
              setActiveScreen(V4_SCREENS.AFTER_COURT);
            }
          }
          const echoLabel = TIANMING_APP_ECHO_LABELS[finalIntent?.kind];
          if (echoLabel === undefined) {
            flashEcho('钦此下发施行。');
          } else if (echoLabel) {
            flashEcho(echoLabel);
          }
        }
        return res;
      } catch (err) {
        expectGazetteRef.current = false;
        expectOutcomeRef.current = false;
        expectDreamRef.current = false;
        setLocalError(err?.message || String(err));
        return false;
      }
    };

    const isSetupPhase = data?.meta?.turnPhase === 'setup' || showSetupModal;
    const isMapScreen = activeScreen === V4_SCREENS.INK_MAP;
    const ActiveWorkspaceComponent = WORKSPACES[activeScreen] || WORKSPACES[V4_SCREENS.INK_MAP];
    const activeHostError = error && String(error) !== dismissedHostError ? error : '';
    const displayError = tianmingFormatDisplayError(activeHostError || localError);
    const previewFn = previewFreeformHandler ? text => previewFreeformHandler({ gameId, text }) : null;
    const currentDayPhase = data?.emperorView?.dayPhase || 'morning_court';

    const sharedScreenProps = {
      data,
      busy,
      onIntent: sendIntent,
      dispatchIntent: sendIntent,
      onNavigate: handleNavigate,
      navigate: handleNavigate,
      navContext: navFocus,
      screenFocus: navFocus,
      onReturnMap: handleReturnMap,
      onPreviewFreeform: previewFn,
      resolveAssetUrl: safeResolveAssetUrl,
      playSfx,
      triggerSealFx: triggerSeal,
      onTriggerSeal: triggerSeal,
      onEndMonth: () => sendIntent(createPlayerIntent('END_MONTH')),
      onOpenSetup: () => setShowSetupModal(true),
      onOpenAiDispatch: openAiDispatchDrawer,
      onTriggerEncounter: () => sendIntent(createPlayerIntent('TRIGGER_RANDOM_ENCOUNTER', {})),
      audioMuted,
      onToggleAudio: handleToggleAudio,
      GameControls,
      isImmersed,
      onToggleImmersed,
      isOsFullscreen,
      onToggleOsFullscreen,
    };

    return h(
      'main',
      {
        className: 'tm-shell' + (page ? ' tm-fullscreen' : ''),
        'aria-label': '天命·山河 宋明水墨皇帝模拟全屏画卷',
      },
      h('style', null, CHRONICLE_CSS),
      h(AtmosphereFxStyles),
      h(ChronicleSvgDefs),

      !data
        ? h(
            'div',
            {
              className: 'tm-scene-stage tm-tone-dark',
              style: { display: 'grid', placeItems: 'center', color: '#EFE4CE', letterSpacing: '0.18em' },
            },
            '司礼监正展卷奉呈千里山河舆图…'
          )
        : isSetupPhase
          ? h(SetupLobbyScreen, {
              busy,
              canCancel: data.meta?.turnPhase !== 'setup' && showSetupModal,
              onCancel: () => setShowSetupModal(false),
              isImmersed,
              onToggleImmersed,
              isOsFullscreen,
              onToggleOsFullscreen,
              onInaugurate: async intent => {
                const ok = await sendIntent(intent);
                if (ok !== false) {
                  setShowSetupModal(false);
                  setActiveScreen(
                    WORKSPACES[V4_SCREENS.COURT_DEBATE]
                      ? V4_SCREENS.COURT_DEBATE
                      : WORKSPACES[V4_SCREENS.AFTER_COURT]
                        ? V4_SCREENS.AFTER_COURT
                        : V4_SCREENS.INK_MAP
                  );
                }
              },
            })
          : isMapScreen
            ? h(InkEmpireMap, sharedScreenProps)
            : h(ActiveWorkspaceComponent, sharedScreenProps),

      // 5-Phase Imperial Day-Time Atmospheric Veil
      !isSetupPhase && data && DayPhaseTintOverlay
        ? h(DayPhaseTintOverlay, { dayPhase: currentDayPhase, intensity: isMapScreen ? 0.65 : 0.45 })
        : null,

      // Heavy Jade Seal Stamp FX Overlay
      h(JadeSealStampFx, { activeKey: sealFx.key, text: sealFx.text }),

      // Non-blocking floating Error / Status Echo pill (bottom-left whisper pill)
      displayError || paused
        ? h(
            'div',
            { className: 'tm-toast-float error', role: 'alert' },
            h('span', null, displayError ? `六科封驳：${displayError}` : '朝局推演已暂停'),
            h(
              'button',
              {
                type: 'button',
                className: 'tm-ribbon-mini-btn',
                onClick: () => {
                  setLocalError('');
                  if (error) setDismissedHostError(String(error));
                  resume?.();
                },
              },
              '知悉'
            )
          )
        : actionEcho && !activeOutcomeModal && !activeGazetteModal && !activeDreamModal
          ? h(
              'div',
              { className: 'tm-toast-float', role: 'status' },
              h('span', null, actionEcho)
            )
          : null,

      // Emergent AI Decree / Encounter / Chamber Outcome Scroll Modal
      h(
        ImperialScrollModal,
        {
          open: Boolean(activeOutcomeModal),
          title: activeOutcomeModal?.headline || '御旨回响 · 天命推演',
          subtitle: activeOutcomeModal?.decreeText ? `御旨：「${activeOutcomeModal.decreeText}」` : '天命因果 · 朝野震动',
          badgeText: activeOutcomeModal?.outcomeTier || '天命检定',
          sealText: '天命所归',
          primaryLabel: '阅毕收卷',
          extraAction: activeOutcomeModal?.followUpMemorialTitle
            ? h(
                'button',
                {
                  type: 'button',
                  className: 'tm-lacquer-btn',
                  onClick: () => {
                    playSfx('scroll');
                    setActiveOutcomeModal(null);
                    handleNavigate(V4_SCREENS.MEMORIAL_DESK);
                  },
                },
                '径赴御案阅续折'
              )
            : null,
          onClose: () => {
            playSfx('scroll');
            setActiveOutcomeModal(null);
          },
        },
        activeOutcomeModal
          ? h(
              'div',
              { style: { display: 'flex', flexDirection: 'column', gap: '10px', fontSize: '14px', lineHeight: 1.8 } },
              activeOutcomeModal.narrative ? h('p', { style: { margin: 0, whiteSpace: 'pre-line' } }, activeOutcomeModal.narrative) : null,
              activeOutcomeModal.effectsSummary
                ? h('div', { className: 'tm-rescript-quote', style: { margin: 0 } }, activeOutcomeModal.effectsSummary)
                : null,
              activeOutcomeModal.courtReaction
                ? h(
                    'div',
                    { className: 'tm-whisper-slip', style: { margin: 0 } },
                    typeof activeOutcomeModal.courtReaction === 'string'
                      ? activeOutcomeModal.courtReaction
                      : activeOutcomeModal.courtReaction?.line
                        ? `${activeOutcomeModal.courtReaction.speaker || '朝臣'}：「${activeOutcomeModal.courtReaction.line}」`
                        : ''
                  )
                : null,
              activeOutcomeModal.followUpMemorialTitle
                ? h(
                    'div',
                    { style: { fontSize: '12.5px', color: 'var(--tm-cinnabar)', fontWeight: 700 } },
                    `【连锁急递】新折已呈御案：${activeOutcomeModal.followUpMemorialTitle}`
                  )
                : null
            )
          : null
      ),

      // Comprehensive Monthly Imperial Settlement Report Modal (《月度大朝结报》)
      h(
        ImperialScrollModal,
        {
          open: Boolean(activeGazetteModal),
          wide: true,
          title: `《${data?.calendar?.dynastyName || '大明'}月度大朝结报》· ${activeGazetteModal?.eraLabel || '月终新卷'}`,
          subtitle: activeGazetteModal?.headline || '天下月度风云总览',
          badgeText: activeGazetteModal?.mandateStatus || '国运新朔',
          sealText: data?.meta?.sealText || '受命于天',
          primaryLabel:
            (data?.courtView?.governanceMode || 'personal') === 'personal'
              ? '径赴奉天殿早朝'
              : '回紫禁城',
          extraAction:
            (data?.courtView?.governanceMode || 'personal') === 'personal'
              ? h(
                  'button',
                  {
                    type: 'button',
                    className: 'tm-lacquer-btn',
                    onClick: () => {
                      playSfx('scroll');
                      setActiveGazetteModal(null);
                      handleNavigate(V4_SCREENS.AFTER_COURT);
                    },
                  },
                  '回紫禁城'
                )
              : h(
                  'button',
                  {
                    type: 'button',
                    className: 'tm-lacquer-btn',
                    onClick: () => {
                      playSfx('bell');
                      setActiveGazetteModal(null);
                      handleNavigate(V4_SCREENS.COURT_DEBATE);
                    },
                  },
                  '径赴奉天殿早朝'
                ),
          onClose: () => {
            const isPersonalGov = (data?.courtView?.governanceMode || 'personal') === 'personal';
            playSfx(isPersonalGov ? 'bell' : 'scroll');
            setActiveGazetteModal(null);
            handleNavigate(
              isPersonalGov && WORKSPACES[V4_SCREENS.COURT_DEBATE]
                ? V4_SCREENS.COURT_DEBATE
                : V4_SCREENS.AFTER_COURT
            );
          },
        },
        activeGazetteModal
          ? h(
              'div',
              { style: { display: 'flex', flexDirection: 'column', gap: '12px', fontSize: '13.5px', lineHeight: 1.65 } },
              Array.isArray(activeGazetteModal.kpis) && activeGazetteModal.kpis.length > 0
                ? h(
                    'div',
                    { className: 'tm-gazette-kpis' },
                    activeGazetteModal.kpis.map((kpi, idx) =>
                      h(
                        'div',
                        { key: idx, className: 'tm-gazette-kpi' },
                        h('span', { className: 'tm-gazette-kpi-label' }, kpi.label),
                        h('span', { className: 'tm-gazette-kpi-val' }, kpi.value),
                        h('span', { className: 'tm-gazette-kpi-delta ' + (kpi.tone || 'neutral') }, kpi.delta)
                      )
                    )
                  )
                : null,
              activeGazetteModal.realmPulse
                ? h(
                    'div',
                    { className: 'tm-gazette-pulse' },
                    h(
                      'div',
                      { style: { display: 'flex', justifyContent: 'space-between', alignItems: 'center', gap: '8px', flexWrap: 'wrap' } },
                      h(
                        'strong',
                        { style: { fontSize: '13.5px', color: '#7E1A14' } },
                        `【本月天下风物 · ${activeGazetteModal.realmPulse.category}】${activeGazetteModal.realmPulse.title}`
                      ),
                      h(
                        'span',
                        { style: { fontSize: '12px', fontWeight: 700, color: '#6E4518' } },
                        activeGazetteModal.realmPulse.effectText
                      )
                    ),
                    h('div', { style: { fontSize: '12.5px', color: '#33261A' } }, activeGazetteModal.realmPulse.summary)
                  )
                : null,
              Array.isArray(activeGazetteModal.sections) && activeGazetteModal.sections.length > 0
                ? h(
                    'div',
                    { className: 'tm-gazette-grid' },
                    activeGazetteModal.sections.map((sec, sIdx) =>
                      h(
                        'div',
                        {
                          key: sec.id || sIdx,
                          className: 'tm-gazette-sec',
                          style: sIdx === activeGazetteModal.sections.length - 1 && activeGazetteModal.sections.length % 2 === 1
                            ? { gridColumn: '1 / -1' }
                            : null,
                        },
                        h(
                          'div',
                          { className: 'tm-gazette-sec-head' },
                          h('span', null, `${sec.icon || '•'} ${sec.title}`),
                          sec.badge ? h('span', { className: 'tm-gazette-sec-badge' }, sec.badge) : null
                        ),
                        h(
                          'ul',
                          null,
                          (sec.items || []).map((item, i) => h('li', { key: i }, item))
                        )
                      )
                    )
                  )
                : Array.isArray(activeGazetteModal.bullets) && activeGazetteModal.bullets.length > 0
                  ? h(
                      'ul',
                      { style: { margin: 0, paddingLeft: '20px', display: 'flex', flexDirection: 'column', gap: '6px' } },
                      activeGazetteModal.bullets.map((b, i) => h('li', { key: i }, b))
                    )
                  : null,
              activeGazetteModal.twistSummary
                ? h(
                    'div',
                    { className: 'tm-whisper-slip', style: { margin: '2px 0 0' } },
                    activeGazetteModal.twistSummary
                  )
                : null
            )
          : null
      ),

      // AI Imperial Night Dream & Foreshadow Echo Scroll Modal
      h(
        ImperialScrollModal,
        {
          open: Boolean(activeDreamModal),
          title: activeDreamModal?.title || '乾清夜半梦兆 · 晨曦将至',
          subtitle: activeDreamModal?.omen || '枕边微梦 · 伏笔回响',
          badgeText: activeDreamModal?.aiTag || '天命梦兆',
          sealText: '夙夜匪懈',
          primaryLabel:
            (data?.courtView?.governanceMode || 'personal') === 'personal'
              ? '晨起 · 径赴奉天殿早朝'
              : '晨起回紫禁城',
          extraAction:
            (data?.courtView?.governanceMode || 'personal') === 'personal'
              ? h(
                  'button',
                  {
                    type: 'button',
                    className: 'tm-lacquer-btn',
                    onClick: () => {
                      playSfx('lantern');
                      setActiveDreamModal(null);
                      handleNavigate(V4_SCREENS.AFTER_COURT);
                    },
                  },
                  '回紫禁城'
                )
              : null,
          onClose: () => {
            const isPersonalGov = (data?.courtView?.governanceMode || 'personal') === 'personal';
            playSfx(isPersonalGov ? 'bell' : 'lantern');
            setActiveDreamModal(null);
            handleNavigate(
              isPersonalGov && WORKSPACES[V4_SCREENS.COURT_DEBATE]
                ? V4_SCREENS.COURT_DEBATE
                : V4_SCREENS.AFTER_COURT
            );
          },
        },
        activeDreamModal
          ? h(
              'div',
              { style: { display: 'flex', flexDirection: 'column', gap: '10px', fontSize: '14px', lineHeight: 1.8 } },
              activeDreamModal.narrative ? h('p', { style: { margin: 0 } }, activeDreamModal.narrative) : null,
              Array.isArray(activeDreamModal.echoes) && activeDreamModal.echoes.length > 0
                ? h(
                    'div',
                    { className: 'tm-whisper-slip', style: { margin: 0 } },
                    activeDreamModal.echoes.map((e, i) => h('div', { key: i }, `• ${e}`))
                  )
                : null
            )
          : null
      ),

      // 「灵枢 · AI 调度」Clean Two-Tab Dispatch Drawer (Style/Length + Dual-Model/Preset/Persona Subagents)
      h(
        ImperialScrollModal,
        {
          open: aiDispatchOpen,
          title: 'AI 调度设置 · 文风与酒馆模型预设',
          subtitle: '文风篇幅、写作/逻辑双模型分轨、酒馆预设直连与常驻角色记忆',
          badgeText:
            aiDraft.writerProvider && aiDraft.writerModel
              ? '双轨分模型'
              : data?.emperorView?.activeScene?.source === 'llm'
                ? '在线模型'
                : '默认沿用酒馆',
          sealText: '灵枢通微',
          primaryLabel: '取消',
          extraAction: h(
            'button',
            {
              type: 'button',
              className: 'tm-lacquer-btn',
              disabled: busy,
              style: { background: 'linear-gradient(180deg, #A3271E 0%, #6E140E 100%)', borderColor: '#E5C175', color: '#FFF4E0' },
              onClick: async () => {
                const ok = await sendIntent(
                  createPlayerIntent('UPDATE_AI_CONFIG', {
                    config: {
                      narrativeStyle: aiDraft.narrativeStyle,
                      proseLength: aiDraft.proseLength,
                      writerSelection: {
                        provider: aiDraft.writerProvider.trim(),
                        model: aiDraft.writerModel.trim(),
                        reasoningEffort: '',
                      },
                      logicSelection: {
                        provider: aiDraft.logicProvider.trim(),
                        model: aiDraft.logicModel.trim(),
                        reasoningEffort: '',
                      },
                      presetMode: aiDraft.presetMode || 'follow_game',
                      presetId: aiDraft.presetMode === 'preset' ? aiDraft.presetId : '',
                      writerPreset: aiDraft.writerPreset,
                      customAuthorNote: aiDraft.customAuthorNote,
                      autoOpenHaremTheater: aiDraft.autoOpenHaremTheater,
                    },
                  }),
                  { sfx: 'seal', sealText: '灵枢生效' }
                );
                if (ok !== false) setAiDispatchOpen(false);
              },
            },
            '保存并生效'
          ),
          onClose: () => setAiDispatchOpen(false),
        },
        h(
          'div',
          { style: { display: 'flex', flexDirection: 'column', gap: '12px', fontSize: '13px', color: '#2B2118' } },
          h(
            'div',
            { style: { display: 'flex', gap: '8px', borderBottom: '1px solid rgba(138, 108, 62, 0.3)', paddingBottom: '8px' } },
            h(
              'button',
              {
                type: 'button',
                className: 'tm-lacquer-btn',
                style: aiDispatchTab === 'style'
                  ? { background: '#7E1D17', color: '#FFF4DF', borderColor: '#D6AE60', padding: '5px 14px', fontSize: '12.5px' }
                  : { background: 'rgba(60, 44, 28, 0.1)', color: '#4B3A29', borderColor: 'rgba(138, 108, 62, 0.35)', padding: '5px 14px', fontSize: '12.5px' },
                onClick: () => setAiDispatchTab('style'),
              },
              '文风与速度'
            ),
            h(
              'button',
              {
                type: 'button',
                className: 'tm-lacquer-btn',
                style: aiDispatchTab === 'models'
                  ? { background: '#7E1D17', color: '#FFF4DF', borderColor: '#D6AE60', padding: '5px 14px', fontSize: '12.5px' }
                  : { background: 'rgba(60, 44, 28, 0.1)', color: '#4B3A29', borderColor: 'rgba(138, 108, 62, 0.35)', padding: '5px 14px', fontSize: '12.5px' },
                onClick: () => setAiDispatchTab('models'),
              },
              `双模型 · 预设与角色记忆 (${(data?.emperorView?.rememberedNpcList || []).length})`
            )
          ),
          aiDispatchTab === 'style'
            ? h(
                'div',
                { style: { display: 'flex', flexDirection: 'column', gap: '11px' } },
                h(
                  'div',
                  { style: { display: 'flex', flexDirection: 'column', gap: '5px' } },
                  h('strong', { style: { fontSize: '12.5px', color: '#5A3F24' } }, '演绎文风（纯正文直写 · 无 JSON 束缚）'),
                  h(
                    'div',
                    { style: { display: 'flex', flexWrap: 'wrap', gap: '6px' } },
                    V4_NARRATIVE_STYLES.map(st =>
                      h(
                        'button',
                        {
                          key: st.id,
                          type: 'button',
                          title: st.hint,
                          style: {
                            fontFamily: 'inherit',
                            fontSize: '12.5px',
                            padding: '5px 11px',
                            borderRadius: '3px',
                            cursor: 'pointer',
                            border: aiDraft.narrativeStyle === st.id ? '1.5px solid #9E221B' : '1px solid rgba(138,108,62,0.42)',
                            background: aiDraft.narrativeStyle === st.id ? '#9E221B' : 'rgba(255,250,238,0.75)',
                            color: aiDraft.narrativeStyle === st.id ? '#FFF5E4' : '#3A2B1D',
                            fontWeight: aiDraft.narrativeStyle === st.id ? 700 : 500,
                          },
                          onClick: () => setAiDraft(d => ({ ...d, narrativeStyle: st.id })),
                        },
                        st.label
                      )
                    )
                  ),
                  h(
                    'div',
                    { style: { fontSize: '11.5px', color: '#6A5844' } },
                    (V4_NARRATIVE_STYLES.find(s => s.id === aiDraft.narrativeStyle) || V4_NARRATIVE_STYLES[0]).hint
                  )
                ),
                h(
                  'div',
                  { style: { display: 'flex', flexDirection: 'column', gap: '5px' } },
                  h('strong', { style: { fontSize: '12.5px', color: '#5A3F24' } }, '篇幅与响应速度'),
                  h(
                    'div',
                    { style: { display: 'flex', flexWrap: 'wrap', gap: '6px' } },
                    V4_PROSE_LENGTHS.map(len =>
                      h(
                        'button',
                        {
                          key: len.id,
                          type: 'button',
                          title: len.hint,
                          style: {
                            fontFamily: 'inherit',
                            fontSize: '12.5px',
                            padding: '5px 11px',
                            borderRadius: '3px',
                            cursor: 'pointer',
                            border: aiDraft.proseLength === len.id ? '1.5px solid #2C5E54' : '1px solid rgba(138,108,62,0.42)',
                            background: aiDraft.proseLength === len.id ? '#244D46' : 'rgba(255,250,238,0.75)',
                            color: aiDraft.proseLength === len.id ? '#EEF9F4' : '#3A2B1D',
                            fontWeight: aiDraft.proseLength === len.id ? 700 : 500,
                          },
                          onClick: () => setAiDraft(d => ({ ...d, proseLength: len.id })),
                        },
                        len.label
                      )
                    )
                  )
                ),
                h(
                  'label',
                  { style: { display: 'flex', alignItems: 'center', gap: '7px', fontSize: '12.5px', cursor: 'pointer', color: '#3E2D1E' } },
                  h('input', {
                    type: 'checkbox',
                    checked: Boolean(aiDraft.autoOpenHaremTheater),
                    onChange: e => setAiDraft(d => ({ ...d, autoOpenHaremTheater: e.target.checked })),
                  }),
                  '后宫侍寝 / 赐浴 / 微醺 / 密语自动直入卡内红帐长文剧场（无需切回酒馆）'
                ),
                h(
                  'div',
                  { style: { display: 'flex', flexDirection: 'column', gap: '4px' } },
                  h('strong', { style: { fontSize: '12px', color: '#5A3F24' } }, '作者注记 / 场景偏重（可选）'),
                  h('textarea', {
                    rows: 2,
                    value: aiDraft.customAuthorNote,
                    placeholder: '例如：偏重明代服饰礼仪、更细腻的心理独白、慢节奏感情拉扯…',
                    style: {
                      width: '100%',
                      boxSizing: 'border-box',
                      padding: '7px 9px',
                      fontFamily: 'inherit',
                      fontSize: '12.5px',
                      border: '1px solid rgba(138,108,62,0.48)',
                      borderRadius: '3px',
                      background: 'rgba(255,252,244,0.85)',
                      color: '#2A2016',
                      resize: 'vertical',
                    },
                    onChange: e => setAiDraft(d => ({ ...d, customAuthorNote: e.target.value })),
                  })
                )
              )
            : (() => {
                const catalogGroups = Array.isArray(hostAiCatalog?.modelCatalog) ? hostAiCatalog.modelCatalog : [];
                const hostPresets = Array.isArray(hostAiCatalog?.presets) ? hostAiCatalog.presets : [];
                const boundPreset = hostAiCatalog?.gameBoundPreset || null;
                const defaultModelLabel = hostAiCatalog?.defaultModel?.model
                  ? `${hostAiCatalog.defaultModel.provider ? `${hostAiCatalog.defaultModel.provider} / ` : ''}${hostAiCatalog.defaultModel.model}`
                  : 'DSH 酒馆当前默认模型';
                const encodeSel = (p, m) => (p && m ? `${p}::${m}` : '');
                const decodeSel = val => {
                  const idx = String(val || '').indexOf('::');
                  if (idx <= 0) return { provider: '', model: '' };
                  return { provider: val.slice(0, idx), model: val.slice(idx + 2) };
                };
                const subagentPanel = Array.isArray(hostPanels)
                  ? hostPanels.find(p => p && p.id === 'dsh-tavern:game-subagents') || hostPanels[0]
                  : null;

                const renderModelSelect = (title, accentColor, bgColor, borderColor, curP, curM, emptyLabel, onPick) =>
                  h(
                    'div',
                    { style: { display: 'flex', flexDirection: 'column', gap: '5px', padding: '9px', background: bgColor, border: `1px solid ${borderColor}`, borderRadius: '3px' } },
                    h('strong', { style: { fontSize: '12px', color: accentColor } }, title),
                    catalogGroups.length > 0
                      ? h(
                          'select',
                          {
                            value: encodeSel(curP, curM),
                            style: { padding: '6px 8px', fontSize: '12px', fontFamily: 'inherit', border: '1px solid rgba(138,108,62,0.48)', borderRadius: '2px', background: '#FFFDF8', color: '#241B13' },
                            onChange: e => onPick(decodeSel(e.target.value)),
                          },
                          h('option', { value: '' }, emptyLabel),
                          catalogGroups.map(group =>
                            h(
                              'optgroup',
                              { key: group.provider, label: group.providerName || group.provider },
                              group.models.map(m =>
                                h(
                                  'option',
                                  { key: `${group.provider}::${m.id}`, value: `${group.provider}::${m.id}` },
                                  m.name || m.id
                                )
                              )
                            )
                          )
                        )
                      : h(
                          'div',
                          { style: { fontSize: '11.5px', color: '#6E5C48', lineHeight: 1.5 } },
                          aiCatalogLoading
                            ? '正在读取 DSH 酒馆已配置模型…'
                            : `当前自动沿用：${defaultModelLabel}（在 DSH 酒馆内运行将直接列出您已配好的模型下拉框）`
                        )
                  );

                return h(
                  'div',
                  { style: { display: 'flex', flexDirection: 'column', gap: '10px' } },
                  h(
                    'div',
                    { style: { fontSize: '11.5px', color: '#665340', lineHeight: 1.5 } },
                    hostAiCatalog?.connected
                      ? `已直连 DSH 酒馆原生模型与预设库（默认：${defaultModelLabel}）。留空即沿用宿主默认；选定后自动按文戏/政令双轨路由。`
                      : '已接入 DSH 酒馆原生模型与预设库接口；导入 DSH Tavern 后自动直连您已配好的 API 与预设，无需重复配置。'
                  ),
                  h(
                    'div',
                    { style: { display: 'grid', gridTemplateColumns: '1fr 1fr', gap: '8px' } },
                    renderModelSelect(
                      '写作主力模型（后宫 · 剧场 · 召对）',
                      '#8A1F18',
                      'rgba(158,34,27,0.06)',
                      'rgba(158,34,27,0.22)',
                      aiDraft.writerProvider,
                      aiDraft.writerModel,
                      `沿用酒馆默认（${defaultModelLabel}）`,
                      ({ provider, model }) => setAiDraft(d => ({ ...d, writerProvider: provider, writerModel: model }))
                    ),
                    renderModelSelect(
                      '政令逻辑快模型（廷议 · 拟旨 · 状态抽取）',
                      '#214A43',
                      'rgba(36,77,70,0.06)',
                      'rgba(36,77,70,0.24)',
                      aiDraft.logicProvider,
                      aiDraft.logicModel,
                      '沿用酒馆默认（零等待本地抽取）',
                      ({ provider, model }) => setAiDraft(d => ({ ...d, logicProvider: provider, logicModel: model }))
                    )
                  ),
                  h(
                    'div',
                    { style: { display: 'flex', flexDirection: 'column', gap: '5px' } },
                    h('strong', { style: { fontSize: '12px', color: '#5A3F24' } }, 'DSH 酒馆原生预设库直连'),
                    h(
                      'select',
                      {
                        value: aiDraft.presetMode === 'preset' && aiDraft.presetId ? `preset:${aiDraft.presetId}` : aiDraft.presetMode || 'follow_game',
                        style: { padding: '6px 8px', fontSize: '12.5px', fontFamily: 'inherit', border: '1px solid rgba(138,108,62,0.48)', borderRadius: '3px', background: '#FFFDF8', color: '#241B13' },
                        onChange: e => {
                          const v = e.target.value;
                          if (v === 'follow_game' || v === 'none') {
                            setAiDraft(d => ({ ...d, presetMode: v, presetId: '' }));
                          } else if (v.startsWith('preset:')) {
                            setAiDraft(d => ({ ...d, presetMode: 'preset', presetId: v.slice(7) }));
                          }
                        },
                      },
                      h(
                        'option',
                        { value: 'follow_game' },
                        boundPreset
                          ? `自动同步本局酒馆绑定预设（当前：${boundPreset.name}）`
                          : '自动同步本局酒馆绑定预设（推荐 · 免重复配置）'
                      ),
                      h('option', { value: 'none' }, '仅使用本卡内置文风（不套用外部预设）'),
                      hostPresets.map(p => h('option', { key: p.id, value: `preset:${p.id}` }, `酒馆预设：${p.name}`))
                    )
                  ),
                  h(
                    'div',
                    { style: { display: 'flex', flexDirection: 'column', gap: '4px' } },
                    h('strong', { style: { fontSize: '12px', color: '#5A3F24' } }, '补充笔锋提示（可选 · 叠加在酒馆预设之上）'),
                    h('textarea', {
                      rows: 2,
                      value: aiDraft.writerPreset,
                      placeholder: '如无需额外补充可留空，直接沿用上方酒馆原生预设…',
                      style: {
                        width: '100%',
                        boxSizing: 'border-box',
                        padding: '7px 9px',
                        fontFamily: 'inherit',
                        fontSize: '12px',
                        border: '1px solid rgba(138,108,62,0.48)',
                        borderRadius: '3px',
                        background: 'rgba(255,252,244,0.85)',
                        color: '#2A2016',
                        resize: 'vertical',
                      },
                      onChange: e => setAiDraft(d => ({ ...d, writerPreset: e.target.value })),
                    })
                  ),
                  h(
                    'div',
                    { style: { display: 'flex', flexDirection: 'column', gap: '4px' } },
                    h(
                      'div',
                      { style: { display: 'flex', justifyContent: 'space-between', alignItems: 'center', gap: '8px' } },
                      h('strong', { style: { fontSize: '12px', color: '#5A3F24' } }, '常驻角色子代理名册（跨暖阁 / 后宫 / 宫苑共享连续记忆）'),
                      subagentPanel && typeof openHostPanel === 'function'
                        ? h(
                            'button',
                            {
                              type: 'button',
                              style: { fontSize: '11px', padding: '2px 8px', background: 'rgba(158,34,27,0.1)', border: '1px solid rgba(158,34,27,0.35)', borderRadius: '2px', color: '#8A1F18', cursor: 'pointer', fontFamily: 'inherit' },
                              onClick: e => openHostPanel(subagentPanel.id, { gameId, trigger: e.currentTarget }),
                            },
                            `查看${subagentPanel.title || '酒馆子代理'}`
                          )
                        : null
                    ),
                    (data?.emperorView?.rememberedNpcList || []).length === 0
                      ? h('div', { style: { fontSize: '11.5px', color: '#7A6854' } }, '尚未与臣妃开启对戏；首次召对、侍寝或赴宫苑即自动建立专属子代理。')
                      : h(
                          'div',
                          { style: { display: 'flex', flexDirection: 'column', gap: '4px', maxHeight: '104px', overflowY: 'auto' } },
                          (data?.emperorView?.rememberedNpcList || []).slice(0, 6).map(npc =>
                            h(
                              'div',
                              {
                                key: npc.id,
                                style: {
                                  display: 'flex',
                                  justifyContent: 'space-between',
                                  alignItems: 'center',
                                  gap: '8px',
                                  padding: '4px 8px',
                                  background: 'rgba(255,250,240,0.72)',
                                  border: '1px solid rgba(138,108,62,0.26)',
                                  borderRadius: '2px',
                                  fontSize: '11.5px',
                                },
                              },
                              h('span', null, h('strong', null, npc.name), ` · ${npc.impression || '已建记忆'}`),
                              h(
                                'span',
                                { style: { color: '#6D5B47', whiteSpace: 'nowrap' } },
                                `记忆 ${(npc.rememberedQuotes || []).length} 条 · 眷 ${npc.trust}`
                              )
                            )
                          )
                        )
                  )
                );
              })()
        )
      )
    );
  }

  function ShadowPageView(props) {
    const hostRef = React.useRef(null);
    const [shadowRoot, setShadowRoot] = React.useState(null);
    const [isImmersed, setIsImmersed] = React.useState(() => props.page !== false);
    const [isOsFullscreen, setIsOsFullscreen] = React.useState(() => tianmingAppIsFullscreenNow());

    React.useLayoutEffect(() => {
      if (hostRef.current && typeof createPortal === 'function') {
        setShadowRoot(hostRef.current.shadowRoot || hostRef.current.attachShadow({ mode: 'open' }));
      }
    }, []);

    React.useEffect(() => {
      if (typeof document === 'undefined') return undefined;
      const onFsChange = () => setIsOsFullscreen(tianmingAppIsFullscreenNow());
      document.addEventListener('fullscreenchange', onFsChange);
      document.addEventListener('webkitfullscreenchange', onFsChange);
      return () => {
        document.removeEventListener('fullscreenchange', onFsChange);
        document.removeEventListener('webkitfullscreenchange', onFsChange);
      };
    }, []);

    const onToggleOsFullscreen = () => {
      tianmingAppToggleOsFullscreen(hostRef.current);
    };

    const onToggleImmersed = () => {
      setIsImmersed(prev => {
        const next = !prev;
        if (!next && tianmingAppIsFullscreenNow()) {
          try {
            const exitFn = document.exitFullscreen || document.webkitExitFullscreen;
            if (typeof exitFn === 'function') {
              const exitPromise = exitFn.call(document);
              if (exitPromise && typeof exitPromise.catch === 'function') {
                exitPromise.catch(() => {});
              }
            }
          } catch {
            // Safe ignore
          }
        }
        return next;
      });
    };

    const hostStyle = tianmingAppHostStyle(isImmersed, isOsFullscreen);
    const surfaceProps = {
      ...props,
      isImmersed,
      onToggleImmersed,
      isOsFullscreen,
      onToggleOsFullscreen,
    };

    if (typeof createPortal !== 'function') {
      return h(
        'div',
        { ref: hostRef, 'data-tianming-shadow-host': '', style: hostStyle },
        h(ChronicleMainSurface, surfaceProps)
      );
    }

    return h(
      'div',
      { ref: hostRef, 'data-tianming-shadow-host': '', style: hostStyle },
      shadowRoot ? createPortal(h(ChronicleMainSurface, surfaceProps), shadowRoot) : null
    );
  }

  function LobbyView({ start, busy, page = true }) {
    const lobbyHostRef = React.useRef(null);
    const [isImmersed, setIsImmersed] = React.useState(() => page !== false);
    const [isOsFullscreen, setIsOsFullscreen] = React.useState(() => tianmingAppIsFullscreenNow());

    React.useEffect(() => {
      if (typeof document === 'undefined') return undefined;
      const onFsChange = () => setIsOsFullscreen(tianmingAppIsFullscreenNow());
      document.addEventListener('fullscreenchange', onFsChange);
      document.addEventListener('webkitfullscreenchange', onFsChange);
      return () => {
        document.removeEventListener('fullscreenchange', onFsChange);
        document.removeEventListener('webkitfullscreenchange', onFsChange);
      };
    }, []);

    const onToggleOsFullscreen = () => {
      tianmingAppToggleOsFullscreen(lobbyHostRef.current);
    };

    const onToggleImmersed = () => {
      setIsImmersed(prev => {
        const next = !prev;
        if (!next && tianmingAppIsFullscreenNow()) {
          try {
            const exitFn = document.exitFullscreen || document.webkitExitFullscreen;
            if (typeof exitFn === 'function') {
              const exitPromise = exitFn.call(document);
              if (exitPromise && typeof exitPromise.catch === 'function') {
                exitPromise.catch(() => {});
              }
            }
          } catch {
            // Safe ignore
          }
        }
        return next;
      });
    };

    return h(
      'div',
      { ref: lobbyHostRef, 'data-tianming-lobby-host': '', style: tianmingAppHostStyle(isImmersed, isOsFullscreen) },
      h(
        'div',
        { className: 'tm-shell tm-fullscreen' },
        h('style', null, CHRONICLE_CSS),
        h(AtmosphereFxStyles),
        h(ChronicleSvgDefs),
        h(SetupLobbyScreen, {
          busy,
          canCancel: false,
          isImmersed,
          onToggleImmersed,
          isOsFullscreen,
          onToggleOsFullscreen,
          onInaugurate: intent => start(intent.payload),
        })
      )
    );
  }

  const stage = createStageBridge({
    React,
    renderFullChronicle: props => h(ShadowPageView, props),
  });

  return Object.freeze({
    PageView: ShadowPageView,
    ChronicleMainSurface,
    LobbyView,
    stage,
    CinnabarSeal,
    audioEngine,
  });
}
