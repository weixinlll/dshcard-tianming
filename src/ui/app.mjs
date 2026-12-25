import {
  V4_SCREENS,
  V4_SCREEN_AUDIO_MOOD,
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
  AUDIENCE_SPEAK: '暖阁召对已录起居注。',
  END_MONTH: '新月颁朔毕功，国史馆已呈递本月邸报。',
  TRIGGER_RANDOM_ENCOUNTER: '微服听风归来，京师市井密闻已入御案。',
  SET_DAY_PHASE: '宫漏移辰，仪仗已转。',
  ADVANCE_SHICHEN: '时辰已转，侍臣奉呈新刻起居。',
  SLEEP_END_DAY: '龙床安寝，静待晨曦新日。',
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
  EXECUTE_OPS: '圣裁政令已下达各该衙署遵办。',
});

function tianmingAppNormalizeArtRel(rel) {
  return String(rel || '').replace(/^\/?(?:assets\/)?(?:art\/)+/i, '');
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
      onEnterNativeStage,
    } = props;

    const [activeScreen, setActiveScreen] = React.useState(
      WORKSPACES[V4_SCREENS.AFTER_COURT] ? V4_SCREENS.AFTER_COURT : V4_SCREENS.INK_MAP
    );
    const [navFocus, setNavFocus] = React.useState(null);
    const [showSetupModal, setShowSetupModal] = React.useState(false);
    const [localError, setLocalError] = React.useState('');
    const [actionEcho, setActionEcho] = React.useState('');
    const [audioMuted, setAudioMuted] = React.useState(() => Boolean(audioEngine?.isMuted?.()));
    const [sealFx, setSealFx] = React.useState({ key: 0, text: '御览之宝' });

    const [activeOutcomeModal, setActiveOutcomeModal] = React.useState(null);
    const [activeGazetteModal, setActiveGazetteModal] = React.useState(null);
    const [activeDreamModal, setActiveDreamModal] = React.useState(null);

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
      const finalIntent = intent;

      const inferred = tianmingAppInferFeedback(finalIntent);
      const sfxKind = opts.sfx !== undefined ? opts.sfx : inferred.sfx;
      const sealLabel = opts.sealText !== undefined ? opts.sealText : inferred.sealText;

      if (finalIntent?.kind === 'END_MONTH') {
        expectGazetteRef.current = true;
      }
      if (
        finalIntent?.kind === 'FREEFORM_EDICT' ||
        finalIntent?.kind === 'TRIGGER_RANDOM_ENCOUNTER' ||
        finalIntent?.kind === 'WORLD_REGION_ACTION' ||
        finalIntent?.kind === 'HAREM_CHAMBER_INTIMATE' ||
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
    const displayError = error || localError;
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
              onInaugurate: async intent => {
                const ok = await sendIntent(intent);
                if (ok !== false) {
                  setShowSetupModal(false);
                  setActiveScreen(V4_SCREENS.INK_MAP);
                }
              },
            })
          : isMapScreen
            ? h(InkEmpireMap, {
                ...sharedScreenProps,
                onTriggerEncounter: () => sendIntent(createPlayerIntent('TRIGGER_RANDOM_ENCOUNTER', {})),
                audioMuted,
                onToggleAudio: handleToggleAudio,
                GameControls,
              })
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
                ? h('div', { className: 'tm-whisper-slip', style: { margin: 0 } }, activeOutcomeModal.courtReaction)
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

      // Monthly Imperial Gazette Modal
      h(
        ImperialScrollModal,
        {
          open: Boolean(activeGazetteModal),
          title: `《${data?.calendar?.dynastyName || '大明'}邸报》· ${activeGazetteModal?.eraLabel || '月终新卷'}`,
          subtitle: activeGazetteModal?.headline || '天下月度风云录',
          badgeText: activeGazetteModal?.mandateStatus || '国运新朔',
          sealText: data?.meta?.sealText || '受命于天',
          primaryLabel: '阅毕临朝',
          extraAction:
            (data?.courtView?.pendingMemorials?.length || 0) > 0
              ? h(
                  'button',
                  {
                    type: 'button',
                    className: 'tm-lacquer-btn',
                    onClick: () => {
                      playSfx('scroll');
                      setActiveGazetteModal(null);
                      handleNavigate(V4_SCREENS.MEMORIAL_DESK);
                    },
                  },
                  `径赴御案批阅急奏（${data.courtView.pendingMemorials.length}）`
                )
              : null,
          onClose: () => {
            playSfx('scroll');
            setActiveGazetteModal(null);
          },
        },
        activeGazetteModal
          ? h(
              'div',
              { style: { display: 'flex', flexDirection: 'column', gap: '10px', fontSize: '14px', lineHeight: 1.75 } },
              Array.isArray(activeGazetteModal.bullets) && activeGazetteModal.bullets.length > 0
                ? h(
                    'ul',
                    { style: { margin: 0, paddingLeft: '20px', display: 'flex', flexDirection: 'column', gap: '6px' } },
                    activeGazetteModal.bullets.slice(0, 4).map((b, i) => h('li', { key: i }, b))
                  )
                : null,
              activeGazetteModal.twistSummary
                ? h(
                    'div',
                    { className: 'tm-whisper-slip', style: { margin: '4px 0 0' } },
                    `【本月奇遇密报】${activeGazetteModal.twistSummary}`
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
          primaryLabel: '晨起理妆',
          onClose: () => {
            playSfx('lantern');
            setActiveDreamModal(null);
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
      )
    );
  }

  function ShadowPageView(props) {
    const hostRef = React.useRef(null);
    const [shadowRoot, setShadowRoot] = React.useState(null);

    React.useLayoutEffect(() => {
      if (hostRef.current && typeof createPortal === 'function') {
        setShadowRoot(hostRef.current.shadowRoot || hostRef.current.attachShadow({ mode: 'open' }));
      }
    }, []);

    if (typeof createPortal !== 'function') {
      return h(ChronicleMainSurface, props);
    }

    return h(
      'div',
      { ref: hostRef, 'data-tianming-shadow-host': '' },
      shadowRoot ? createPortal(h(ChronicleMainSurface, props), shadowRoot) : null
    );
  }

  function LobbyView({ start, busy }) {
    return h(
      'div',
      { className: 'tm-shell tm-fullscreen' },
      h('style', null, CHRONICLE_CSS),
      h(AtmosphereFxStyles),
      h(ChronicleSvgDefs),
      h(SetupLobbyScreen, {
        busy,
        canCancel: false,
        onInaugurate: intent => start(intent.payload),
      })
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
