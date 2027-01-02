import { createReplyTray, replyDestination, useReplyDesk } from './components/reply-tray.mjs';
import { actionPrice, isOvernight, availableEnergy, EXHAUSTED_HINT } from '../kernel/action-cost.mjs';
import { personalMemorial } from '../kernel/order-terms.mjs';
import { createReignBook } from './components/emperor-life-timeline.mjs';
import { orderConfirmation, createOrderReview } from './components/confirm-order.mjs';
import {
  V4_SCREENS,
  V4_SCREEN_AUDIO_MOOD,
  createPlayerIntent,
} from './contracts.mjs';
import { CHRONICLE_CSS } from './theme/chronicle-styles.mjs';
import { imperialVenueScore, imperialEventCue } from './audio/imperial-score.mjs';
import { createImperialAudioEngine } from './audio/imperial-audio.mjs';
import { createAtmosphereFx } from './components/atmosphere-fx.mjs';
import { createChroniclePrimitives } from './components/primitives.mjs';
import { createInkMapCanvas } from './components/ink-map-canvas.mjs';
import { createHistoricalCouncil } from './screens/historical-council.mjs';
import { createSetupLobbyScreen } from './screens/setup-lobby.mjs';
import { createWorkspaceScreens } from './screens/workspace-screens.mjs';
import { createSelectionCeremony } from './components/selection-ceremony.mjs';
import { createAiSettings } from './components/ai-settings.mjs';
import { createWalkthrough } from './components/walkthrough.mjs';
import { createPlayGuide } from './components/play-guide.mjs';
import { createStageBridge } from './stage-adapter.mjs';

/**
 * Layer 4a Root Presentation Factory (`createTianmingUi`) — Phase 6 Stage-Sprite & Tavern-Prose Edition
 * Mounts inside an isolated Shadow DOM (zero CSS leakage with DSH Tavern host or standalone browser).
 * Strictly decoupled: consumes `PerceivedView` (`props.data`) and emits `PlayerIntent` via `props.advance(intent)`.
 * Integrates:
 * - Song-Ming Web Audio Yayue & Foley Engine (`createImperialAudioEngine` — scene themes, event cues and foley)
 * - Jade Seal Stamp, DayPhase Atmospheric Veil & Stage-Sprite FX (`createAtmosphereFx`)
 * - Full-Screen 01 Ink Map / Kunyu World Map, 02..10 Inner Scrolls, 11 Emperor's Day, 12 AI Drama Theater
 * - Inherits DSH Tavern's native story context cleanly without duplicating host author-note UI
 */

const TIANMING_APP_ECHO_LABELS = Object.freeze({
  SELECT_SCENARIO: '御案已开，恭候圣裁。',
  RESOLVE_MEMORIAL_OPTION: '司礼监已遵旨朱批用印，发交六科奉行。',
  FREEFORM_EDICT: '黄绫圣旨已钤宝颁行。',
  CONVENE_COURT_DEBATE: '皇极门鸣鞭开议，三方重臣已呈奏争鸣。',
  SPEAK_IN_MORNING_COURT: '',
  DELEGATE_COURT_GOVERNANCE: '朝政托付圣旨已颁，百司各遵新制。',
  MORNING_COURT_ACTION: '当廷裁断已下发六部遵办。',
  RECRUIT_GARRISON_TROOPS: '兵部已按旨募兵扩军。',
  TRAIN_EQUIP_GARRISON: '军镇整军列装，战力大增！',
  LAUNCH_GARRISON_OFFENSIVE: '',
  AUDIENCE_SPEAK: '暖阁召对已录起居注。',
  END_MONTH: '新月颁朔毕功，国史馆已呈递本月邸报。',
  TRIGGER_RANDOM_ENCOUNTER: '微服听风归来，京师市井密闻已入御案。',
  SET_DAY_PHASE: '',
  CONSULT_FRONTIER: '',
  ADVANCE_SHICHEN: '时辰已转，侍臣奉呈新刻起居。',
  SLEEP_END_DAY: '龙床安寝，静待新周晨曦早朝。',
  START_AFTER_COURT_SCENE: '驾临别苑，兴致方浓。',
  SCENE_INTERACT: '',
  CONCLUDE_SCENE: '起驾回宫，今夕兴尽而归。',
  SPROUT_AI_REFORM: '御笔续枝已成，新梅国策萌芽于古干之上！',
  WORLD_REGION_ACTION: '使团已出发，可在舆图查阅行程。',
  SKIP_COURT_INDULGE: '罢朝游宴，天子自适其性。',
  HAREM_CHAMBER_INTIMATE: '红烛暖帐，起居已录内庭。',
  INTERVIEW_CANDIDATE: '',
  HOLD_IMPERIAL_EXAM: '金榜题名，新科状元已奉旨入朝。',
  HOLD_HAREM_SELECTION: '玉牒添芳，新晋妃嫔已迁入六宫。',
  COMPILE_TEMPLE_VERDICT: '国史馆已拟定庙号与春秋谥评。',
  UPDATE_AI_CONFIG: '对话偏好已保存。',
  RUN_WRITING_TRIAL: '新稿已备好，点选一篇揭晓。',
  EXECUTE_OPS: '圣裁政令已下达各该衙署遵办。',
});

function tianmingFormatDisplayError(raw) {
  const msg = String(raw || '').trim();
  if (!msg) return '';
  if (/failed to fetch|networkerror|fetch failed|load failed|abort/i.test(msg)) {
    return '与酒馆宿主连接中断或模型响应超时，请确认服务在线，或在「对话设置」里缩短篇幅后重试。';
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
    return imperialVenueScore(empView?.activeScene?.venueId);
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
  if (kind === 'SELECT_SCENARIO') return { sfx: 'bell', sealText: '临朝听政' };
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

  const audioEngine = createImperialAudioEngine({ deferStart: true });
  const playSfx = kind => {
    try {
      audioEngine?.playSfx?.(kind);
    } catch {
      // Safe silent degrade
    }
  };

  function playCue(name) {
    try {
      audioEngine.playCue(name);
    } catch {
      // A suspended audio device must never turn a committed action into a retry.
    }
  }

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
  const SelectionCeremony = createSelectionCeremony(React);
  const ReignBook = createReignBook(React, ImperialScrollModal);
  const OrderReview = createOrderReview(React, ImperialScrollModal);
  const AiSettings = createAiSettings(React, ImperialScrollModal);
  const HistoricalCouncil = createHistoricalCouncil(React);
  const ReplyTray = createReplyTray(React);
  const Walkthrough = createWalkthrough(React);
  const PlayGuide = createPlayGuide(React, ImperialScrollModal, audioEngine);
  const { AtmosphereFxStyles, JadeSealStampFx } = atmosphereFx;
  const DayPhaseTintOverlay = atmosphereFx?.DayPhaseTintOverlay || null;

  function ChronicleMainSurface(props) {
    const {
      gameId = 'local',
      data,
      busy: hostBusy = false,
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

    const inLinan = data?.meta?.scenarioId === 'song_1140';
    const palaceLabel = inLinan ? '回临安行在' : data?.meta?.scenarioId === 'ming_1542_jiajing' ? '回西苑' : '回紫禁城';
    const courtLabel = inLinan ? '径赴垂拱殿早朝' : data?.meta?.scenarioId === 'ming_1542_jiajing' ? '径赴无逸殿早朝' : '径赴奉天殿早朝';
    const courtOpen = data?.emperorView?.courtOpen !== false;
    const [activeScreen, setActiveScreen] = React.useState(() =>
      data?.emperorView?.activeScene ? V4_SCREENS.AI_THEATER :
      props.initialAudienceTarget ? V4_SCREENS.STAGE_AUDIENCE :
      data?.emperorView?.courtOpen !== false && (data?.courtView?.governanceMode || 'personal') === 'personal' && WORKSPACES[V4_SCREENS.COURT_DEBATE]
        ? V4_SCREENS.COURT_DEBATE
        : WORKSPACES[V4_SCREENS.AFTER_COURT]
          ? V4_SCREENS.AFTER_COURT
          : V4_SCREENS.INK_MAP
    );
    const [navFocus, setNavFocus] = React.useState(() => props.initialAudienceTarget
      ? { subjectKind: 'minister', subjectId: props.initialAudienceTarget } : null);
    const [memorialDrafts, setMemorialDrafts] = React.useState({});
    const inFlight = React.useRef(false);
    const lastFailedIntent = React.useRef(null);
    const [selection, setSelection] = React.useState(null);
    const [sessionKey, setSessionKey] = React.useState(0);
    const welcomedSession = React.useRef(null);
    const [tour, setTour] = React.useState(null);
    const [showCouncil, setShowCouncil] = React.useState(false);
    const inCouncil = showCouncil && data?.chapter;
    const [showSetupModal, setShowSetupModal] = React.useState(false);
    const [localError, setLocalError] = React.useState('');
    const [dismissedHostError, setDismissedHostError] = React.useState('');
    const [pendingKind, setPendingKind] = React.useState('');
    const desk = useReplyDesk(React, {
      gameId, revision: props.revision, busy: hostBusy, data, paused, error, reportError: setLocalError,
      submit: (intent, opts) => sendIntent(intent, opts, true),
    });
    const waiting = Boolean(pendingKind && desk.request.current);
    const busy = (hostBusy || Boolean(pendingKind)) && !desk.away;
    const [actionEcho, setActionEcho] = React.useState('');
    const [audioMuted, setAudioMuted] = React.useState(() => Boolean(audioEngine?.isMuted?.()));
    const [sealFx, setSealFx] = React.useState({ key: 0, text: '御览之宝' });

    const [tabletsOpen, setTabletsOpen] = React.useState(false);
    const [journalIndex, setJournalIndex] = React.useState(null);
    const [review, setReview] = React.useState(null);
    const [activeOutcomeModal, setActiveOutcomeModal] = React.useState(null);
    const [activeGazetteModal, setActiveGazetteModal] = React.useState(null);
    const [activeDreamModal, setActiveDreamModal] = React.useState(null);
    const [aiDispatchOpen, setAiDispatchOpen] = React.useState(false);
    const [hostAiCatalog, setHostAiCatalog] = React.useState(null);
    const [aiCatalogLoading, setAiCatalogLoading] = React.useState(false);
    const openAiDispatchDrawer = () => {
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
    // Follow scenes restored by host undo/redo.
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
      audioEngine.start();
      return () => {
        clearTimeout(toastTimerRef.current);
        audioEngine.stop();
      };
    }, []);

    function currentScore() {
      if (activeGazetteModal) return 'gazette';
      if (activeDreamModal) return 'dream';
      if (journalIndex !== null) return 'chronicle';
      if (selection) return selection === 'exam' ? 'exam' : 'selection';
      if (inCouncil) return 'council';
      if (showSetupModal || data?.meta?.turnPhase === 'setup') return 'map';
      if (activeScreen === V4_SCREENS.INK_MAP && navFocus?.mapMode === 'world') return 'envoy';
      if (activeScreen === V4_SCREENS.HAREM_JADE && tabletsOpen) return 'tablets';
      return tianmingAppResolveMood(activeScreen, data);
    }
    const mood = currentScore();
    React.useEffect(() => {
      audioEngine.setSceneMood(mood);
    }, [mood]);

    React.useEffect(() => {
      const currentScene = data?.emperorView?.activeScene || null;
      const currentId = currentScene?.id || null;
      const prevId = lastActiveSceneIdRef.current;

      if (currentId && currentId !== prevId) {
        lastActiveSceneIdRef.current = currentId;
        if (desk.request.current?.away || desk.unread) return;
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
        if (expectOutcomeRef.current && !desk.request.current?.away) {
          expectOutcomeRef.current = false;
          const entry = data.chronicleView?.journal?.at(-1);
          setActiveOutcomeModal({ ...outcome, changes: entry?.changes });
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
          expectDreamRef.current = false;
          setActiveDreamModal(null);
          setActiveGazetteModal(gazette);
        }
      }
    }, [props.revision, data?.meta?.turn, data?.latestGazette?.headline]);

    React.useEffect(() => {
      const dream = data?.emperorView?.sleepDream;
      if (!dream || dream.monthCompletedBySleep) return;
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
        const muted = audioEngine?.toggleMute?.();
        setAudioMuted(Boolean(muted));
        if (!muted) audioEngine?.playSfx?.('click');
      } catch {
        setAudioMuted(v => !v);
      }
    };

    React.useEffect(() => {
      if (activeScreen === V4_SCREENS.COURT_DEBATE && !courtOpen && !data?.emperorView?.activeScene) {
        setActiveScreen(V4_SCREENS.AFTER_COURT);
        setNavFocus(null);
      }
    }, [courtOpen, activeScreen, data?.emperorView?.activeScene]);

    const handleNavigate = (nextScreen, focus = null) => {
      if (desk.request.current) desk.leave();
      if (nextScreen === V4_SCREENS.COURT_DEBATE && !courtOpen) {
        flashEcho('本周已退朝，安寝至下周再议。');
        return;
      }
      const resolvedScreen =
        nextScreen === '11_after_court_palace'
          ? V4_SCREENS.AFTER_COURT
          : nextScreen === '12_ai_drama_theater'
            ? V4_SCREENS.AI_THEATER
            : nextScreen || V4_SCREENS.INK_MAP;
      const afterRetirement = tour === 'week' && activeScreen === V4_SCREENS.COURT_DEBATE && resolvedScreen === V4_SCREENS.AFTER_COURT;
      if (!afterRetirement && (resolvedScreen !== activeScreen || activeDreamModal || activeGazetteModal)) setTour(null);
      if (courtOpen && !focus?.returnGazette && resolvedScreen !== V4_SCREENS.COURT_DEBATE && resolvedScreen !== V4_SCREENS.AFTER_COURT &&
          (activeScreen === V4_SCREENS.COURT_DEBATE || navFocus?.returnCourt)) {
        focus = { returnCourt: navFocus?.returnCourt || { courtTab: 'throne' }, ...focus };
      }
      if (resolvedScreen === V4_SCREENS.STAGE_AUDIENCE && (focus?.returnDesk || focus?.courtQuote || focus?.question)) {
        setNavFocus(focus);
        setActiveScreen(resolvedScreen);
        return;
      }
      if (resolvedScreen === V4_SCREENS.STAGE_AUDIENCE && focus?.subjectKind !== 'consort' && !waiting && !desk.unread && typeof onEnterNativeStage === 'function') {
        onEnterNativeStage(focus);
        return;
      }
      setNavFocus(focus || null);
      setActiveScreen(resolvedScreen);
    };

    const returnCourt = courtOpen && navFocus?.returnCourt;
    const returnGazette = navFocus?.returnGazette === data?.meta?.turn && Boolean(data?.latestGazette);
    const handleReturnMap = () => {
      playSfx('scroll');
      if (navFocus?.returnWar) {
        handleNavigate(V4_SCREENS.FRONTIER_WAR, navFocus.returnWar);
        return;
      }
      if (navFocus?.returnHarem) {
        handleNavigate(V4_SCREENS.HAREM_JADE, { subjectId: navFocus.returnHarem });
        return;
      }
      if (navFocus?.returnDesk) {
        handleNavigate(V4_SCREENS.MEMORIAL_DESK, navFocus.returnDesk);
        return;
      }
      if (returnCourt) {
        handleNavigate(V4_SCREENS.COURT_DEBATE, returnCourt);
        return;
      }
      handleNavigate(V4_SCREENS.AFTER_COURT);
      if (returnGazette) setActiveGazetteModal(data.latestGazette);
    };

    const gazetteLinks = {
      fiscal: [V4_SCREENS.PLUM_REFORM, '查钱粮'],
      realm: [V4_SCREENS.INK_MAP, '看舆图'],
      military: [V4_SCREENS.FRONTIER_WAR, '查边防'],
      court: [V4_SCREENS.MEMORIAL_DESK, '阅奏折'],
      palace: [V4_SCREENS.HAREM_JADE, '阅玉牒'],
    };

    const readReply = () => {
      const route = desk.unread;
      if (!route) return;
      desk.markUnread(null);
      setSelection(route.selection || null);
      setShowCouncil(route.council);
      if (route.kind === 'HAREM_CHAMBER_INTIMATE' && !data.emperorView.activeScene) {
        setActiveOutcomeModal(data.latestDecreeOutcome);
      }
      const theater = ['START_AFTER_COURT_SCENE', 'SCENE_INTERACT', 'HAREM_CHAMBER_INTIMATE'].includes(route.kind);
      handleNavigate(theater && data.emperorView.activeScene ? V4_SCREENS.AI_THEATER : route.screen,
        { ...route.focus, replyRevision: route.revision });
    };

    const sendIntent = async (intent, opts = {}, alreadyConfirmed = false) => {
      if (desk.request.current?.away) {
        desk.queue(intent, opts, setReview);
        return false;
      }
      if (busy || inFlight.current) return false;
      const overnight = isOvernight(intent);
      if (overnight) intent = { ...intent, payload: { ...intent.payload, weekKey: data.emperorView.weeklyActions.key } };
      if (data?.emperorView?.activeScene && !overnight && ['HAREM_CHAMBER_INTIMATE', 'START_AFTER_COURT_SCENE', 'SKIP_COURT_INDULGE', 'END_MONTH', 'SLEEP_END_DAY'].includes(intent.kind)) {
        setLocalError('请先回到正在进行的对话，点「起驾回宫」收尾。');
        desk.markUnread(null);
        handleNavigate(V4_SCREENS.AI_THEATER);
        return false;
      }
      const price = actionPrice(intent, data?.emperorView);
      if (price.blocked || price.cost > availableEnergy(data?.emperorView)) {
        setLocalError(price.blocked || EXHAUSTED_HINT);
        return false;
      }
      inFlight.current = true;
      if (intent.kind === 'FREEFORM_EDICT') {
        const { text, memorialId } = intent.payload;
        try {
          const preview = await previewFn(text, memorialId);
          const note = memorialId ? '仅留批语 · 原折留中' : '仅留批语';
          const details = [preview.blocked ? '手书待澄清' : '核对手旨 · ' + preview.status, preview.summary,
            preview.blocked ? null : '确认用印', note];
          const approval = await new Promise(resolve => setReview({ details, resolve, energy: 1 }));
          if (!approval) {
            inFlight.current = false;
            return false;
          }
          const noteOnly = approval === 'note';
          intent = { ...intent, payload: { text, memorialId, noteOnly, planId: preview.planId } };
          if (noteOnly) opts = { ...opts, sealText: '留批存查' };
          alreadyConfirmed = true;
        } catch (error) {
          setLocalError(error.message);
          inFlight.current = false;
          return false;
        }
      }
      const details = price.renew
        ? ['继续会谈', '本场两次追问已用完。续谈可再问三次，用印另计。', '继续谈 · 1 点']
        : !alreadyConfirmed && orderConfirmation(intent, data);
      if (details) {
        const confirmed = await new Promise(resolve => setReview({ details, resolve, energy: price.cost }));
        if (!confirmed) {
          inFlight.current = false;
          return false;
        }
      }
      if (price.renew) intent = { ...intent, payload: { ...intent.payload, renew: true } };
      const route = replyDestination(intent, activeScreen, navFocus, selection);
      if (route) desk.begin({ ...route, gameId, revision: props.revision, turn: data.meta.turn, cost: price.cost });
      setPendingKind(intent.kind);
      const retryable = ['INTERVIEW_CANDIDATE', 'AUDIENCE_SPEAK', 'CONSULT_FRONTIER', 'CONSULT_CAMPAIGN'].includes(intent.kind) ||
        (intent.kind === 'SPEAK_IN_MORNING_COURT' && ['consult', 'council'].includes(intent.payload?.mode));
      lastFailedIntent.current = retryable ? intent : null;
      setLocalError('');
      setDismissedHostError('');
      const finalIntent = intent;

      const inferred = tianmingAppInferFeedback(finalIntent);
      const sfxKind = opts.sfx !== undefined ? opts.sfx : inferred.sfx;
      const sealLabel = opts.sealText !== undefined ? opts.sealText : inferred.sealText;

      const overnightMonth = overnight && data.emperorView.weekOfMonth === 4;
      if (overnightMonth || finalIntent?.kind === 'END_MONTH' || finalIntent?.kind === 'SLEEP_END_DAY') {
        expectGazetteRef.current = true;
      } else {
        expectGazetteRef.current = false;
      }
      expectOutcomeRef.current = false;
      expectDreamRef.current = false;
      const autoOpenHarem = data?.emperorView?.aiConfig?.autoOpenHaremTheater !== false;
      const isDirectHaremTheater =
        finalIntent?.kind === 'HAREM_CHAMBER_INTIMATE' &&
        !overnight && autoOpenHarem &&
        !['cold_palace', 'pardon', 'gift', 'promote'].includes(finalIntent?.payload?.action) &&
        finalIntent?.payload?.openTheater !== false;

      if (
        finalIntent?.kind === 'FREEFORM_EDICT' ||
        (finalIntent.kind === 'RESOLVE_MEMORIAL_OPTION' &&
          data?.courtView?.pendingMemorials?.some(m => m.id === finalIntent.payload?.memorialId && m.emergent)) ||
        finalIntent?.kind === 'DELEGATE_COURT_GOVERNANCE' ||
        finalIntent?.kind === 'MORNING_COURT_ACTION' ||
        finalIntent?.kind === 'LAUNCH_GARRISON_OFFENSIVE' ||
        finalIntent?.kind === 'TRIGGER_RANDOM_ENCOUNTER' ||
        finalIntent?.kind === 'WORLD_REGION_ACTION' ||
        (finalIntent?.kind === 'HAREM_CHAMBER_INTIMATE' && !overnightMonth && !isDirectHaremTheater) ||
        finalIntent?.kind === 'HOLD_IMPERIAL_EXAM' ||
        finalIntent?.kind === 'HOLD_HAREM_SELECTION'
      ) {
        expectOutcomeRef.current = true;
      }
      if (finalIntent?.kind === 'SLEEP_END_DAY') {
        expectDreamRef.current = true;
      }

      if (sfxKind) playSfx(sfxKind);

      try {
        const res = await advance({ ...finalIntent, checkpoint: true });
        const away = desk.finish(res !== false);
        if (res === false) {
          expectGazetteRef.current = expectOutcomeRef.current = expectDreamRef.current = false;
          return false;
        }
        lastFailedIntent.current = null;
        playCue(imperialEventCue(finalIntent, data));
        if (away) return false;
        if (tour && (['RESOLVE_MEMORIAL_OPTION', 'MORNING_COURT_ACTION', 'WORLD_REGION_ACTION', 'LAUNCH_GARRISON_OFFENSIVE'].includes(finalIntent.kind) ||
            (finalIntent.kind === 'EXECUTE_OPS' && ['war', 'court', 'audience', 'spy'].includes(tour)))) setTour('saved');
        if (finalIntent.kind === 'SELECT_SCENARIO' || finalIntent.kind === 'CONCLUDE_SCENE') setTour(null);
        if (sealLabel && !['END_MONTH', 'SLEEP_END_DAY'].includes(finalIntent.kind)) triggerSeal(sealLabel);
        if (finalIntent.kind === 'SELECT_SCENARIO') {
          setSessionKey(key => key + 1);
          setMemorialDrafts({});
          setNavFocus(null);
        }
        if (finalIntent.payload?.memorialId) {
          const id = finalIntent.payload.memorialId;
          setMemorialDrafts(prev => {
            const next = { ...prev };
            delete next[id];
            return next;
          });
        }
        if (!expectOutcomeRef.current && !expectGazetteRef.current) {
          const echoLabel = finalIntent.payload?.retire ? '已退朝，安寝至下周再议。' : TIANMING_APP_ECHO_LABELS[finalIntent?.kind];
          if (echoLabel) {
            flashEcho(echoLabel);
          }
        }
        return res;
      } catch (err) {
        desk.finish(false);
        expectGazetteRef.current = false;
        expectOutcomeRef.current = false;
        expectDreamRef.current = false;
        setLocalError(err?.message || String(err));
        return false;
      } finally {
        inFlight.current = false;
        setPendingKind('');
      }
    };

    const isSetupPhase = data?.meta?.turnPhase === 'setup' || showSetupModal;
    const isMapScreen = activeScreen === V4_SCREENS.INK_MAP;
    const ActiveWorkspaceComponent = WORKSPACES[activeScreen] || WORKSPACES[V4_SCREENS.INK_MAP];
    const activeHostError = error && String(error) !== dismissedHostError ? error : '';
    const displayError = tianmingFormatDisplayError(activeHostError || localError);
    async function previewFn(text, memorialId = null) {
      if (!previewFreeformHandler) throw new Error('六科预核暂不可用，请稍后再试');
      let timer;
      try {
        const preview = await Promise.race([
          previewFreeformHandler({ gameId, text, memorialId }),
          new Promise((_, reject) => {
            timer = setTimeout(() => reject(new Error('预核超时，手书已保留，请重试')), 8000);
          }),
        ]);
        if (!preview?.summary || (!preview.blocked && !preview.planId)) throw new Error('预核未返回有效清单，请重试');
        return preview;
      } finally {
        clearTimeout(timer);
      }
    }
    const currentDayPhase = data?.emperorView?.dayPhase || 'morning_court';

    const sharedScreenProps = {
      key: navFocus?.replyRevision,
      data,
      busy,
      onOpenSelection: setSelection,
      onOpenJournal: setJournalIndex,
      onIntent: sendIntent,
      dispatchIntent: sendIntent,
      onNavigate: handleNavigate,
      navigate: handleNavigate,
      navContext: navFocus,
      screenFocus: navFocus,
      onReturnMap: handleReturnMap,
      returnLabel: navFocus?.returnHarem ? '回后宫玉牒' : navFocus?.returnWar ? '回军图' : navFocus?.returnDesk ? '回阅原折' : returnCourt ? '回朝会' : returnGazette ? '回阅月报' : palaceLabel,
      memorialDrafts,
      setMemorialDrafts,
      onPreviewFreeform: previewFn,
      resolveAssetUrl: safeResolveAssetUrl,
      playSfx, playCue,
      onTabletsChange: setTabletsOpen,
      onMapMode: mapMode => setNavFocus(current => ({ ...current, mapMode })),
      triggerSealFx: triggerSeal,
      onTriggerSeal: triggerSeal,
      onEndMonth: () => sendIntent(createPlayerIntent('END_MONTH')),
      onOpenCouncil: () => setShowCouncil(true),
      onCloseCouncil: () => { setShowCouncil(false); setTour(null); },
      onOpenSetup: () => { setTour(null); setShowSetupModal(true); },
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
        : data.meta?.turnPhase === 'setup' ? null
        : h('div', { key: 'play_' + sessionKey, inert: activeGazetteModal || activeOutcomeModal || activeDreamModal || selection ? true : undefined, style: { display: showSetupModal ? 'none' : 'contents' } },
            inCouncil ? h(HistoricalCouncil, { ...sharedScreenProps, pendingKind, revision: props.revision, key: data.meta.scenarioId + data.chapter.serial })
              : isMapScreen ? h(InkEmpireMap, sharedScreenProps) : h(ActiveWorkspaceComponent, sharedScreenProps)),

      data && isSetupPhase && h(SetupLobbyScreen, {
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
                  setShowCouncil(false);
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
            }),

      // 5-Phase Imperial Day-Time Atmospheric Veil
      !isSetupPhase && data && !inCouncil && DayPhaseTintOverlay
        ? h(DayPhaseTintOverlay, { dayPhase: currentDayPhase, intensity: isMapScreen ? 0.65 : 0.45 })
        : null,

      !isSetupPhase && !inCouncil && data && !activeGazetteModal && !activeOutcomeModal && !activeDreamModal
        ? h(PlayGuide, {
            welcome: welcomedSession.current !== sessionKey && activeScreen === V4_SCREENS.COURT_DEBATE &&
              data.meta.turn === 1 && data.emperorView?.dayNumber <= 1 && !data.courtView?.morningCourtLog?.length &&
              data.emperorView.energy === data.emperorView.maxEnergy,
            onWelcomeClose: () => { welcomedSession.current = sessionKey; }, onTour: setTour,
            key: activeScreen, screen: activeScreen, data, onCouncil: sharedScreenProps.onOpenCouncil, busy, pendingKind, GameControls, revision: props.revision, onSetup: sharedScreenProps.onOpenSetup, onExit: isImmersed ? onToggleImmersed : null, onNavigate: handleNavigate, onOpenSelection: setSelection, onSettings: openAiDispatchDrawer,
            muted: audioMuted, onMute: handleToggleAudio, onOpenJournal: setJournalIndex,
          })
        : null,

      tour && !isSetupPhase && (!selection || tour === 'select' || tour === 'exam') && data && !displayError && h(Walkthrough, {
        lesson: tour, busy, exhausted: data.emperorView.energy === 0, report: Boolean(activeGazetteModal), dream: Boolean(activeDreamModal),
        onClose: () => setTour(null),
      }),

      selection && data?.shortlists && h(SelectionCeremony, {
        ...sharedScreenProps, selection, error: displayError, onClose: () => { setSelection(null); setTour(null); },
      }),

      !review && !isSetupPhase && h(ReplyTray, {
        desk, progress: props.progress, pending: waiting, onRead: readReply,
        onLeave: () => {
          expectOutcomeRef.current = false;
          setSelection(null);
          setShowCouncil(false);
          handleNavigate(V4_SCREENS.AFTER_COURT);
        },
      }),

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
            ),
            displayError && lastFailedIntent.current
              ? h(
                  'button',
                  {
                    type: 'button',
                    className: 'tm-ribbon-mini-btn accent',
                    disabled: busy,
                    onClick: async () => {
                      const retryIntent = lastFailedIntent.current;
                      setLocalError('');
                      if (retryIntent) await sendIntent(retryIntent);
                    },
                  },
                  '重试'
                )
              : null
          )
        : actionEcho && !activeOutcomeModal && !activeGazetteModal && !activeDreamModal
          ? h(
              'div',
              { className: 'tm-toast-float', role: 'status' },
              h('span', null, actionEcho)
            )
          : null,

      journalIndex !== null && h(ReignBook, {
        data, selection: journalIndex, select: setJournalIndex,
        onClose: () => { setJournalIndex(null); setTour(null); }, onNavigate: handleNavigate,
      }),

      review && h(OrderReview, { request: review, onFinish: approved => {
        setReview(null);
        review.resolve(approved);
      } }),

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
                    const target = data.courtView.pendingMemorials.find(m => m.title === activeOutcomeModal.followUpMemorialTitle);
                    handleNavigate(V4_SCREENS.MEMORIAL_DESK, { memorialId: target?.id });
                  },
                },
                '去御案看续折'
              )
            : navFocus?.returnWar && h('button', {
                type: 'button', className: 'tm-lacquer-btn',
                onClick: () => {
                  setActiveOutcomeModal(null);
                  handleReturnMap();
                },
              }, '收卷回军图'),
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
              activeOutcomeModal.effectsSummary && activeOutcomeModal.source !== 'assignment' && activeOutcomeModal.kind !== 'signed_edict'
                ? h('div', { className: 'tm-rescript-quote', style: { margin: 0 } }, activeOutcomeModal.effectsSummary)
                : null,
              activeOutcomeModal.changes?.length > 0
                ? h('div', { style: { color: '#174e40', fontWeight: 700 } }, '实记变动　' + activeOutcomeModal.changes.join(' · '))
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
                    '待你亲批　' + activeOutcomeModal.followUpMemorialTitle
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
          title: `《${data?.calendar?.dynastyName || '大明'}月报》· ${activeGazetteModal?.eraLabel || '月终新卷'}`,
          subtitle: activeGazetteModal?.headline || '天下月度风云总览',
          badgeText: activeGazetteModal?.mandateStatus || '国运新朔',
          sealText: data?.meta?.sealText || '受命于天',
          primaryLabel:
            (data?.courtView?.governanceMode || 'personal') === 'personal'
              ? courtLabel
              : palaceLabel,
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
                  palaceLabel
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
                  courtLabel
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
              data.courtView.pendingMemorials.filter(m => personalMemorial(m) || m.category === 'reign_return').map(m =>
                h('button', {
                  type: 'button', key: m.id, className: 'tm-gazette-pulse tm-gazette-petition',
                  onClick: () => {
                    setActiveGazetteModal(null);
                    handleNavigate(V4_SCREENS.MEMORIAL_DESK, { memorialId: m.id, returnGazette: data.meta.turn });
                  },
                },
                  h('strong', null, m.title),
                  h('span', null, m.category === 'reign_return' ? '核对前旨回折 ›' : m.category === 'assignment_return' ? '验看复命 ›' : '查看初任请示 ›'))),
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
              data?.emperorView?.sleepDream?.monthCompletedBySleep &&
              data.emperorView.sleepDream.dayNumber + 7 === data.emperorView.dayNumber
                ? h('details', { className: 'tm-gazette-pulse' },
                    h('summary', { style: { cursor: 'pointer' } }, '月末梦兆 · ' + data.emperorView.sleepDream.title),
                    data.emperorView.sleepDream.narrative)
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
                          sec.badge ? h('span', { className: 'tm-gazette-sec-badge' }, sec.badge) : null,
                          gazetteLinks[sec.id] ? h('button', {
                            type: 'button',
                            className: 'tm-gazette-link',
                            onClick: () => {
                              setActiveGazetteModal(null);
                              handleNavigate(gazetteLinks[sec.id][0], { returnGazette: data.meta.turn });
                            },
                          }, gazetteLinks[sec.id][1] + ' ›') : null
                        ),
                        h(
                          'ul',
                          null,
                          sec.id === 'court' && activeGazetteModal.caseReports?.map(({ ministerId, summary }) =>
                            h('li', { key: ministerId }, summary,
                              h('button', { type: 'button', className: 'tm-gazette-link',
                                onClick: () => {
                                  setActiveGazetteModal(null);
                                  handleNavigate(V4_SCREENS.JINYIWEI_WEB, { subjectId: ministerId, returnGazette: data.meta.turn });
                                } }, '查密档 ›'))),
                          sec.id === 'palace' && activeGazetteModal.familyReports?.map(({ consortId, summary }) =>
                            h('li', { key: consortId }, summary,
                              h('button', { type: 'button', className: 'tm-gazette-link',
                                onClick: () => {
                                  setActiveGazetteModal(null);
                                  handleNavigate(V4_SCREENS.STAGE_AUDIENCE, { subjectKind: 'consort', subjectId: consortId,
                                    question: '外家这件事，你最担心什么？私下同朕说句实话。', returnGazette: data.meta.turn });
                                } }, '问' + (data.haremView?.consorts?.[consortId]?.name || '本人') + ' ›'))),
                          sec.id === 'military' && activeGazetteModal.dispatches?.map(report => {
                            const { garrisonId, regionId } = report;
                            const destination = garrisonId ? V4_SCREENS.FRONTIER_WAR : V4_SCREENS.INK_MAP;
                            const target = garrisonId ? { garrisonId } : { mapMode: 'world', regionId };
                            return h('li', { key: garrisonId || regionId }, report.summary,
                              h('button', {
                                type: 'button', className: 'tm-gazette-link',
                                onClick: () => {
                                  setActiveGazetteModal(null);
                                  handleNavigate(destination, { ...target, openCouncil: true, returnGazette: data.meta.turn });
                                },
                              }, garrisonId ? '追问主将 ›' : '追问使臣 ›'));
                          }),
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
          title: activeDreamModal?.title || '夜半梦兆 · 晨曦将至',
          subtitle: activeDreamModal?.omen || '枕边微梦 · 伏笔回响',
          badgeText: activeDreamModal?.aiTag || '天命梦兆',
          sealText: '夙夜匪懈',
          primaryLabel:
            (data?.courtView?.governanceMode || 'personal') === 'personal'
              ? '晨起 · ' + courtLabel
              : '晨起' + palaceLabel,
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
                  palaceLabel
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

      aiDispatchOpen && h(AiSettings, {
        busy, data, sendIntent, gameId, hostPanels, openHostPanel, hostAiCatalog, aiCatalogLoading,
        onClose: () => setAiDispatchOpen(false), error: displayError,
      })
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
