import { V4_SCREENS, createPlayerIntent } from './contracts.mjs';
import { CHRONICLE_CSS } from './theme/chronicle-styles.mjs';
import { createChroniclePrimitives } from './components/primitives.mjs';
import { createInkMapCanvas } from './components/ink-map-canvas.mjs';
import { createSetupLobbyScreen } from './screens/setup-lobby.mjs';
import { createWorkspaceScreens } from './screens/workspace-screens.mjs';
import { createStageBridge } from './stage-adapter.mjs';

/**
 * Layer 4a Root Presentation Factory (`createTianmingUi`)
 * Mounts inside an isolated Shadow DOM (zero CSS leakage with DSH Tavern host or standalone browser).
 * Strictly decoupled: consumes `PerceivedView` (`props.data`) and emits `PlayerIntent` via `props.advance(intent)`.
 */

const ACTION_ECHO_LABELS = {
  SELECT_SCENARIO: '宝玺既钤，新朝正朔已颁行天下！',
  RESOLVE_MEMORIAL_OPTION: '司礼监已遵旨朱批用印，发交六科给事中挂号奉行。',
  FREEFORM_EDICT: '黄绫圣旨已钤宝下发，朝野百司凛遵奉行。',
  CONVENE_COURT_DEBATE: '皇极门鸣鞭开议，三方重臣已呈奏争鸣与圣裁票拟。',
  AUDIENCE_SPEAK: '暖阁召对已录起居注。',
  END_MONTH: '十二步月终结算毕功，国史馆已修撰新卷并呈递新岁章奏。',
  EXECUTE_OPS: '圣裁政令已下达各该衙署即刻遵办。',
};

export function createTianmingUi({ React, createPortal = null, previewFreeformHandler = null }) {
  const h = React.createElement;
  const primitives = createChroniclePrimitives({ React });
  const InkEmpireMap = createInkMapCanvas({ React, primitives });
  const SetupLobbyScreen = createSetupLobbyScreen({ React, primitives });
  const WORKSPACES = createWorkspaceScreens({ React, primitives, InkEmpireMap });

  const { ChronicleSvgDefs, ImperialTopBar, NavigationTabs, CinnabarSeal } = primitives;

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

    const [activeScreen, setActiveScreen] = React.useState(V4_SCREENS.INK_MAP);
    const [showSetupModal, setShowSetupModal] = React.useState(false);
    const [localError, setLocalError] = React.useState('');
    const [actionEcho, setActionEcho] = React.useState('');

    const sendIntent = async intent => {
      setLocalError('');
      try {
        const res = await advance(intent);
        if (res !== false) {
          setActionEcho(ACTION_ECHO_LABELS[intent?.kind] || '钦此下发施行。');
        }
        return res;
      } catch (err) {
        setLocalError(err?.message || String(err));
        return false;
      }
    };

    const isSetupPhase = data?.meta?.turnPhase === 'setup' || showSetupModal;
    const ActiveWorkspaceComponent = WORKSPACES[activeScreen] || WORKSPACES[V4_SCREENS.INK_MAP];
    const displayError = error || localError;

    return h(
      'main',
      {
        className: 'tm-shell' + (page ? ' tm-fullscreen' : ''),
        'aria-label': '天命·山河 皇帝模拟全屏史书界面',
      },
      h('style', null, CHRONICLE_CSS),
      h(ChronicleSvgDefs),

      !data
        ? h('div', { className: 'tm-scroll-card' }, '司礼监正展卷奉呈天下舆图…')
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
          : h(
              React.Fragment,
              null,
              h(ImperialTopBar, {
                data,
                busy,
                GameControls,
                onOpenSetup: () => setShowSetupModal(true),
                onEndMonth: () => sendIntent(createPlayerIntent('END_MONTH')),
              }),

              displayError || paused
                ? h(
                    'div',
                    { className: 'tm-banner', role: 'alert' },
                    h('span', null, displayError ? `六科封驳 / 运行提示：${displayError}` : '朝局推演已暂停'),
                    h(
                      'button',
                      {
                        type: 'button',
                        className: 'tm-btn',
                        onClick: () => {
                          setLocalError('');
                          resume?.();
                        },
                      },
                      '知悉并恢复'
                    )
                  )
                : actionEcho
                  ? h(
                      'div',
                      { className: 'tm-toast-ribbon', role: 'status' },
                      h('span', null, `【司礼监回执】${actionEcho}`),
                      h(
                        'button',
                        {
                          type: 'button',
                          className: 'tm-btn',
                          style: { padding: '2px 8px', fontSize: '11px' },
                          onClick: () => setActionEcho(''),
                        },
                        '收卷'
                      )
                    )
                  : null,

              h(NavigationTabs, {
                activeScreen,
                data,
                onSelect: nextScreen => {
                  if (nextScreen === V4_SCREENS.STAGE_AUDIENCE && typeof onEnterNativeStage === 'function') {
                    onEnterNativeStage();
                    return;
                  }
                  setActiveScreen(nextScreen);
                },
              }),

              h(ActiveWorkspaceComponent, {
                data,
                busy,
                onIntent: sendIntent,
                onNavigate: nextScreen => setActiveScreen(nextScreen),
                onPreviewFreeform: previewFreeformHandler
                  ? text => previewFreeformHandler({ gameId, text })
                  : null,
              })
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
  });
}
