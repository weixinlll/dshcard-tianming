import {
  V4_SCREENS,
  V4_NARRATIVE_STYLES,
  createPlayerIntent,
  resolvePortraitFile,
  resolveSpriteFile,
} from '../contracts.mjs';
import { createPlumPolicyTree } from '../components/plum-policy-tree.mjs';
import { createDeskAndCourtScreens } from './desk-and-court.mjs';
import { createFiscalAndShadowScreens } from './fiscal-and-shadow.mjs';
import { createPalaceWarChronicleScreens } from './palace-war-chronicle.mjs';
import { createEmperorLifeScreens } from './emperor-life-theater.mjs';

/**
 * Layer 4a V4 Song-Ming Full-Screen Inner Scrolls Aggregator (`createWorkspaceScreens`)
 * Maps all 10 V4_SCREENS (01 Ink Map Hub + 02..10 Full-Screen Museum Scrolls).
 * Strictly decoupled from Layer 1/2/3/4b. All top-level symbols globally unique for build.mjs bundling.
 */

const WORKSPACE_V4_SHARED_CSS = `
.tm-v4-bg-plate {
  position: absolute;
  inset: 0;
  background-size: cover;
  background-position: center;
  background-repeat: no-repeat;
  pointer-events: none;
  z-index: 0;
}

/* Top-Right Antique Vermilion Return Seals (返回舆图 / 合卷归图) */
.tm-v4-ret-plaque {
  position: absolute;
  top: 16px;
  right: 24px;
  z-index: 35;
  font-family: var(--tm-serif, "Noto Serif SC", "Songti SC", serif);
  font-size: 14px;
  font-weight: 700;
  letter-spacing: 0.18em;
  padding: 7px 18px;
  color: #FFF4E4;
  background: linear-gradient(180deg, #98251C 0%, #6A140E 100%);
  border: 1.5px solid #DFBC72;
  box-shadow: inset 0 0 0 1px rgba(255, 240, 210, 0.25), 0 6px 18px rgba(0, 0, 0, 0.55);
  border-radius: 3px;
  cursor: pointer;
  transition: transform 0.14s ease, filter 0.14s ease;
}
.tm-v4-ret-plaque:hover {
  transform: translateY(-1px);
  filter: brightness(1.12);
}

.tm-v4-ret-inline {
  position: relative !important;
  top: auto !important;
  right: auto !important;
  flex: none;
  font-family: var(--tm-serif, "Noto Serif SC", "Songti SC", serif);
  font-size: 14px;
  font-weight: 700;
  letter-spacing: 0.18em;
  padding: 6px 18px;
  color: #FFF4E4;
  background: linear-gradient(180deg, #98251C 0%, #6A140E 100%);
  border: 1.5px solid #DFBC72;
  box-shadow: inset 0 0 0 1px rgba(255, 240, 210, 0.22), 0 4px 12px rgba(0, 0, 0, 0.42);
  border-radius: 4px;
  cursor: pointer;
  white-space: nowrap;
  transition: transform 0.14s ease, filter 0.14s ease;
}
.tm-v4-ret-inline:hover {
  transform: translateY(-1px);
  filter: brightness(1.12);
}

.tm-v4-ret-square {
  position: absolute;
  top: 18px;
  right: 22px;
  z-index: 35;
  width: 58px;
  height: 58px;
  padding: 4px;
  background: linear-gradient(155deg, #B2281F 0%, #7F1610 100%);
  color: #FCF2E3;
  border: 2px solid #DFBC72;
  box-shadow: inset 0 0 0 2px rgba(252, 242, 227, 0.42), 0 6px 18px rgba(0, 0, 0, 0.5);
  border-radius: 4px;
  font-family: var(--tm-kaiti, "STKaiti", "KaiTi", serif);
  font-size: 17px;
  font-weight: 700;
  line-height: 1.18;
  letter-spacing: 0.12em;
  display: grid;
  place-items: center;
  cursor: pointer;
  transition: transform 0.14s ease, filter 0.14s ease;
}
.tm-v4-ret-square:hover {
  transform: scale(1.06);
  filter: brightness(1.1);
}

/* Unified Stat Row pairing InkBrushStatBar with Classical Text/Rumor Readout */
.tm-v4-stat-row {
  display: flex;
  align-items: center;
  gap: 8px;
}
.tm-v4-stat-bar-slot {
  flex: 1;
  min-width: 0;
}
.tm-v4-stat-readout {
  min-width: 54px;
  text-align: right;
  font-size: 13px;
  font-weight: 700;
  color: #241D16;
  white-space: nowrap;
}
.tm-v4-stat-readout.rumor {
  font-size: 11.5px;
  color: #7D5E3A;
}
@media (max-width: 860px), (max-height: 540px) {
  .tm-v4-ret-plaque {
    top: 8px;
    right: 8px;
    padding: 4px 10px;
    font-size: 12px;
    letter-spacing: 0.08em;
  }
  .tm-v4-ret-inline {
    padding: 4px 10px;
    font-size: 12px;
    letter-spacing: 0.08em;
  }
  .tm-v4-ret-square {
    top: 8px;
    right: 8px;
    width: 42px;
    height: 42px;
    font-size: 13px;
    letter-spacing: 0.04em;
  }
}
`;

export function createWorkspaceScreens({
  React,
  primitives = {},
  atmosphereFx = null,
  InkEmpireMap,
  resolveAssetUrl = () => '',
  playSfx = () => {},
  triggerSealFx = () => {},
}) {
  const h = React.createElement;
  const BrushBar = atmosphereFx?.InkBrushStatBar || null;
  const FallbackBar = primitives?.InkStrokeBar || null;

  function resolvePortraitSafe(person) {
    if (typeof resolvePortraitFile === 'function') {
      return resolvePortraitFile(person);
    }
    if (!person) return 'portrait_elder_cabinet.jpg';
    if (person.rankId === 'empress') return 'portrait_empress_zhou.jpg';
    if (person.rankId) return 'portrait_consort_noble.jpg';
    if (person.officeId === 'ceremonial_eunuch' || person.factionId === 'eunuch') return 'portrait_eunuch_seal.jpg';
    if (person.officeId === 'ministry_war' || person.officeId === 'jinyiwei_commander') return 'portrait_war_general.jpg';
    if (person.officeId === 'ministry_revenue') return 'portrait_revenue_scholar.jpg';
    if (person.factionId === 'consort_kin') return 'portrait_merchant_salt.jpg';
    return 'portrait_elder_cabinet.jpg';
  }

  function renderReturnSeal({ label = '返回舆图', variant = 'plaque', onClick }) {
    if (variant === 'square') {
      const chars = Array.from(label === '回西苑' ? '返回西苑' : String(label || '返回舆图'));
      const line1 = chars.slice(0, 2).join('');
      const line2 = chars.slice(2, 4).join('');
      return h(
        'button',
        {
          type: 'button',
          className: 'tm-v4-ret-square tm-return-seal',
          onClick,
          title: label,
          'aria-label': label,
        },
        h('span', null, line1),
        h('span', null, line2)
      );
    }
    return h(
      'button',
      {
        type: 'button',
        className: (variant === 'inline' ? 'tm-v4-ret-inline' : 'tm-v4-ret-plaque') + ' tm-return-seal',
        onClick,
        'aria-label': label,
      },
      label
    );
  }

  function renderStatBar({ label, value = 50, max = 100, displayValue = null, tone = 'gold' }) {
    const textVal = displayValue !== null && displayValue !== undefined ? String(displayValue) : String(value);
    const isRumor = textVal.includes('风闻');

    if (BrushBar) {
      return h(
        'div',
        { className: 'tm-v4-stat-row' },
        h(
          'div',
          { className: 'tm-v4-stat-bar-slot' },
          h(BrushBar, {
            label,
            value: Number(value) || 0,
            max,
            tone,
            showValue: false,
          })
        ),
        h('span', { className: 'tm-v4-stat-readout' + (isRumor ? ' rumor' : '') }, textVal)
      );
    }

    if (FallbackBar) {
      return h(FallbackBar, {
        label,
        value: Number(value) || 0,
        max,
        tone: tone === 'cinnabar' ? 'cinnabar' : 'ink',
      });
    }

    return h(
      'div',
      { className: 'tm-v4-stat-row' },
      h('span', null, label),
      h('strong', null, textVal)
    );
  }

  const PlumPolicyTree =
    typeof createPlumPolicyTree === 'function'
      ? createPlumPolicyTree({ React, resolveAssetUrl })
      : null;

  function resolveSpriteSafe(person) {
    if (!person) return 'sprite_elder_cabinet.webp';
    if (typeof person === 'string') {
      if (person.endsWith('.webp') || person.endsWith('.png')) {
        if (person === 'sprite_consort_tian.webp') return 'sprite_consort_noble.webp';
        if (person === 'sprite_consort_yuan.webp') return 'sprite_consort_scholar.webp';
        return person;
      }
      if (person === 'emperor' || person === 'emperorYoung') return 'sprite_emperor_young.webp';
    }
    const obj = typeof person === 'object' ? person : { id: String(person) };
    const rawKey = String(obj.spriteKey || '');
    if (rawKey.endsWith('.webp') || rawKey.endsWith('.png')) {
      if (rawKey === 'sprite_consort_tian.webp') return 'sprite_consort_noble.webp';
      if (rawKey === 'sprite_consort_yuan.webp') return 'sprite_consort_scholar.webp';
      return rawKey;
    }
    const id = String(obj.id || '');
    const rankId = String(obj.rankId || '');
    const role = String(obj.role || obj.kind || '');
    const officeId = String(obj.officeId || '');
    const factionId = String(obj.factionId || '');
    const arch = String(obj.personaArchetype || '');
    const name = String(obj.name || '');

    if (role === 'emperor' || id === 'emperor' || id === 'emperor_self') return 'sprite_emperor_young.webp';

    // Strictly guard harem checks so ministers like m_wang_chengen ("chen") or m_yuan_chonghuan ("yuan"/"袁") never get consort sprites.
    const isHarem = Boolean(rankId) || role === 'consort' || id.startsWith('c_') || (arch && arch !== 'default');
    if (isHarem) {
      if (rankId === 'empress' || id.includes('empress') || name.includes('周皇后')) return 'sprite_empress_zhou.webp';
      if (arch === 'exotic_dancer' || id === 'c_consort_chen' || name.includes('陈良妃')) return 'sprite_consort_dancer.webp';
      if (rankId === 'imperial_noble_consort' || id.includes('tian') || name.includes('田贵妃')) return 'sprite_consort_noble.webp';
      if (id === 'c_consort_yuan' || arch === 'gentle_scholar' || name.includes('袁淑妃') || rankId === 'consort' || rankId === 'concubine') {
        return 'sprite_consort_scholar.webp';
      }
      return 'sprite_consort_noble.webp';
    }

    if (officeId === 'grand_secretary' || id === 'm_han_kuang') {
      return 'sprite_elder_cabinet.webp';
    }
    if (officeId === 'ceremonial_eunuch' || factionId === 'eunuch' || id === 'm_wang_chengen' || role === 'eunuch') {
      return 'sprite_eunuch_seal.webp';
    }
    if (
      officeId === 'ministry_war' ||
      officeId === 'jinyiwei_commander' ||
      factionId === 'military_nobles' ||
      id === 'm_yuan_chonghuan' ||
      id === 'm_luo_yangxing'
    ) {
      return 'sprite_war_general.webp';
    }
    if (officeId === 'ministry_revenue' || officeId === 'ministry_rites' || id === 'm_bi_ziyan' || id === 'm_xu_guangqi') {
      return 'sprite_revenue_scholar.webp';
    }
    if (
      officeId === 'ministry_works' ||
      officeId === 'ministry_justice' ||
      officeId === 'ministry_personnel' ||
      factionId === 'qingliu' ||
      factionId === 'consort_kin' ||
      id === 'm_liu_zongzhou' ||
      id === 'm_zhou_kui' ||
      id === 'm_wang_yongguang'
    ) {
      return 'sprite_censor_qingliu.webp';
    }
    return 'sprite_elder_cabinet.webp';
  }

  const narrativeStyleList = Array.isArray(V4_NARRATIVE_STYLES) && V4_NARRATIVE_STYLES.length > 0
    ? V4_NARRATIVE_STYLES
    : [
        { id: 'chronicle', label: '史传古雅', shortLabel: '史传' },
        { id: 'palace_romance', label: '旖旎深宫', shortLabel: '深宫' },
        { id: 'political_noir', label: '权谋冷峻', shortLabel: '权谋' },
        { id: 'tavern_longform', label: '酒馆长文', shortLabel: '长文' },
      ];

  const sharedDeps = {
    React,
    primitives,
    atmosphereFx,
    PlumPolicyTree,
    resolveAssetUrl,
    playSfx,
    triggerSealFx,
    resolvePortrait: resolvePortraitSafe,
    resolveSprite: resolveSpriteSafe,
    narrativeStyles: narrativeStyleList,
    renderReturnSeal,
    renderStatBar,
  };

  const deskAndCourt = createDeskAndCourtScreens(sharedDeps);
  const fiscalAndShadow = createFiscalAndShadowScreens(sharedDeps);
  const palaceWarChronicle = createPalaceWarChronicleScreens(sharedDeps);
  const emperorLife =
    typeof createEmperorLifeScreens === 'function'
      ? createEmperorLifeScreens({ React, primitives, atmosphereFx, resolveAssetUrl })
      : null;

  function adaptEmperorScreen(ScreenComp) {
    if (typeof ScreenComp !== 'function') return null;
    return function AdaptedEmperorScreen(props) {
      return h(ScreenComp, {
        ...props,
        dispatchIntent: props.dispatchIntent || props.onIntent,
        navigate: props.navigate || props.onNavigate,
        returnMap: props.onReturnMap,
      });
    };
  }

  const afterCourtKey = V4_SCREENS.AFTER_COURT || 'after_court';
  const aiTheaterKey = V4_SCREENS.AI_THEATER || 'ai_theater';

  // 01: Full-Screen Qianli Ink Mountain-River Map Hub Wrapper
  function MapWorkspace(props) {
    const { data, busy, onIntent, onNavigate } = props;
    if (typeof InkEmpireMap !== 'function') {
      return h('div', { className: 'tm-scene-stage' }, '山河舆图装裱中…');
    }
    return h(InkEmpireMap, {
      ...props,
      data,
      busy,
      onJumpScreen: (screenId, focus) => onNavigate?.(screenId, focus),
      onDredgeCanal: () =>
        onIntent?.(
          createPlayerIntent('EXECUTE_OPS', {
            ops: [{ type: 'DREDGE_GRAND_CANAL' }],
          })
        ),
      onDispatchSupply: garrisonId =>
        onIntent?.(
          createPlayerIntent('EXECUTE_OPS', {
            ops: [{ type: 'ALLOCATE_EMERGENCY_SUPPLY', garrisonId }],
          })
        ),
    });
  }

  function wrapWithSharedCss(ScreenComp) {
    return function WrappedInnerScroll(props) {
      return h(
        React.Fragment,
        null,
        h('style', { 'data-tm-inner-shared': '1' }, WORKSPACE_V4_SHARED_CSS),
        h(ScreenComp, props)
      );
    };
  }

  return Object.freeze({
    [V4_SCREENS.INK_MAP]: MapWorkspace,
    [V4_SCREENS.MEMORIAL_DESK]: wrapWithSharedCss(deskAndCourt[V4_SCREENS.MEMORIAL_DESK]),
    [V4_SCREENS.COURT_SCROLL]: wrapWithSharedCss(deskAndCourt[V4_SCREENS.COURT_SCROLL]),
    [V4_SCREENS.COURT_DEBATE]: wrapWithSharedCss(deskAndCourt[V4_SCREENS.COURT_DEBATE]),
    [V4_SCREENS.PLUM_REFORM]: wrapWithSharedCss(fiscalAndShadow[V4_SCREENS.PLUM_REFORM]),
    [V4_SCREENS.JINYIWEI_WEB]: wrapWithSharedCss(fiscalAndShadow[V4_SCREENS.JINYIWEI_WEB]),
    [V4_SCREENS.STAGE_AUDIENCE]: wrapWithSharedCss(palaceWarChronicle[V4_SCREENS.STAGE_AUDIENCE]),
    [V4_SCREENS.HAREM_JADE]: wrapWithSharedCss(palaceWarChronicle[V4_SCREENS.HAREM_JADE]),
    [V4_SCREENS.FRONTIER_WAR]: wrapWithSharedCss(palaceWarChronicle[V4_SCREENS.FRONTIER_WAR]),
    [V4_SCREENS.VERITABLE_RECORD]: wrapWithSharedCss(palaceWarChronicle[V4_SCREENS.VERITABLE_RECORD]),
    ...(emperorLife?.AfterCourtPalaceScreen
      ? { [afterCourtKey]: wrapWithSharedCss(adaptEmperorScreen(emperorLife.AfterCourtPalaceScreen)) }
      : {}),
    ...(emperorLife?.AiDramaTheaterScreen
      ? { [aiTheaterKey]: wrapWithSharedCss(adaptEmperorScreen(emperorLife.AiDramaTheaterScreen)) }
      : {}),
  });
}
