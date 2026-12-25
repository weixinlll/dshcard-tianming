import {
  V4_SCREENS,
  V4_ART_ASSETS,
  createPlayerIntent,
  formatDayPhase,
  formatSilverWan,
  formatGrainWan,
  formatRumorSilver,
  formatLunarMonth,
  formatEraYearLabel,
  computePopularMorale,
  computeArmyMorale,
} from '../contracts.mjs';
import { createWorldMapStage } from './world-map-stage.mjs';
import { WMP_createProjection, WMP_projectNode } from '../map-engine/parchment-renderer.mjs';

/**
 * Layer 4a `01_主界面_千里泼墨山河舆图` — Museum-Grade 1:1 Concept-Art Replica + Kunyu Global Ink World Map
 * Seamless pan/zoom switching between:
 * - `china` (`九州山河`): Full-bleed `bg_01_ink_map.jpg` with 7 curated landmark cinnabar seals & beacon fires
 * - `world` (`坤舆四海`): Full-bleed `bg_18_kunyu_world_map.jpg` with 20 world/Ming nodes, maritime silver/silk routes,
 *   expedition markers, and AI diplomatic freeform letter-slips (`WORLD_REGION_ACTION`).
 * Keeps all fixed imperial HUD chrome completely unobstructed:
 * - Upper-left: Circular cinnabar dynasty medallion + young-emperor cameo + single pine-soot ink status ribbon
 * - Upper-right: 6 hanging celadon-jade tassel wooden plaques (`布政 / 钱粮 / 九边 / 厂卫 / 后宫 / 廷议`)
 * - Lower-left: 2 rolled celadon-jade handscrolls (`条陈奏疏` & `本纪史册`)
 * - Bottom-center: Single dark-ink urgent news banner + `微服听风` AI random encounter seal
 * - Lower-right: Splashed-ink seal triad (`退朝燕居 / 皇帝一日` + bronze `下月` + cinnabar `御笔拟旨`)
 */

const INK_MAP_RIGHT_PLAQUES = Object.freeze([
  { id: V4_SCREENS.COURT_SCROLL, label: '布政', hint: '奉天殿 · 内阁六部官制谱' },
  { id: V4_SCREENS.PLUM_REFORM, label: '钱粮', hint: '王冕渗墨国策树与户部算珠双账' },
  { id: V4_SCREENS.FRONTIER_WAR, label: '九边', hint: '九边烽火战卷与漕运金脉', alertKey: 'frontier' },
  { id: V4_SCREENS.JINYIWEI_WEB, label: '厂卫', hint: '锦衣卫北镇抚司 · 京师密网' },
  { id: V4_SCREENS.HAREM_JADE, label: '后宫', hint: '坤宁宫雪夜 · 玉牒与外戚' },
  { id: V4_SCREENS.COURT_DEBATE, label: '廷议', hint: '金銮廷议 · 三立轴争鸣与邦交' },
]);

const INK_MAP_CHINA_NODE_ALIAS = Object.freeze({
  beizhili: 'beijing',
  shaanxi_frontier: 'shaanxi',
  gansu: 'gansu',
  shanxi: 'shanxi',
  shandong: 'shandong',
  henan: 'henan',
  nanzhili: 'nanjing',
  zhejiang: 'jiangnan',
  hugwang: 'hugwang',
  jiangxi: 'jiangxi',
  sichuan: 'sichuan',
  fujian: 'yuegang',
  guangdong: 'guangzhou',
  yunnan_guizhou: 'yunnan',
  liaodong: 'liaodong',
  xuanda: 'xuanda',
});

const INK_MAP_CHINA_PROJ = WMP_createProjection('china', 100, 100);

const INK_MAP_LANDMARKS = Object.freeze([
  {
    regionId: 'liaodong',
    shortName: '辽东',
    sealChars: '辽东都司',
    x: WMP_projectNode('liaodong', INK_MAP_CHINA_PROJ, 78.2, 12.2)[0],
    y: WMP_projectNode('liaodong', INK_MAP_CHINA_PROJ, 78.2, 12.2)[1],
    isCapital: false,
    tier: 'major',
    defaultScreen: V4_SCREENS.FRONTIER_WAR,
    screenLabel: '检阅辽东战卷',
  },
  {
    regionId: 'beizhili',
    shortName: '京师',
    sealChars: '顺天京师',
    x: WMP_projectNode('beijing', INK_MAP_CHINA_PROJ, 64.5, 24.8)[0],
    y: WMP_projectNode('beijing', INK_MAP_CHINA_PROJ, 64.5, 24.8)[1],
    isCapital: true,
    tier: 'major',
    defaultScreen: V4_SCREENS.COURT_SCROLL,
    screenLabel: '巡视内阁六部',
    secondaryScreen: V4_SCREENS.STAGE_AUDIENCE,
    secondaryLabel: '暖阁召对',
  },
  {
    regionId: 'xuanda',
    shortName: '宣大',
    sealChars: '宣大重镇',
    x: WMP_projectNode('xuanda', INK_MAP_CHINA_PROJ, 54.0, 18.8)[0],
    y: WMP_projectNode('xuanda', INK_MAP_CHINA_PROJ, 54.0, 18.8)[1],
    isCapital: false,
    tier: 'major',
    defaultScreen: V4_SCREENS.FRONTIER_WAR,
    screenLabel: '巡视宣大防务',
  },
  {
    regionId: 'gansu',
    shortName: '嘉峪',
    sealChars: '河西嘉峪',
    x: WMP_projectNode('gansu', INK_MAP_CHINA_PROJ, 39.4, 32.2)[0],
    y: WMP_projectNode('gansu', INK_MAP_CHINA_PROJ, 39.4, 32.2)[1],
    isCapital: false,
    tier: 'minor',
    defaultScreen: V4_SCREENS.FRONTIER_WAR,
    screenLabel: '检阅河西边防',
  },
  {
    regionId: 'shanxi',
    shortName: '太原',
    sealChars: '山西太原',
    x: WMP_projectNode('shanxi', INK_MAP_CHINA_PROJ, 56.7, 37.1)[0],
    y: WMP_projectNode('shanxi', INK_MAP_CHINA_PROJ, 56.7, 37.1)[1],
    isCapital: false,
    tier: 'minor',
    defaultScreen: V4_SCREENS.PLUM_REFORM,
    screenLabel: '核查晋商盐茶',
  },
  {
    regionId: 'shandong',
    shortName: '登莱',
    sealChars: '山东登莱',
    x: WMP_projectNode('shandong', INK_MAP_CHINA_PROJ, 65.2, 38.8)[0],
    y: WMP_projectNode('shandong', INK_MAP_CHINA_PROJ, 65.2, 38.8)[1],
    isCapital: false,
    tier: 'minor',
    defaultScreen: V4_SCREENS.FRONTIER_WAR,
    screenLabel: '巡视登莱水师',
  },
  {
    regionId: 'shaanxi_frontier',
    shortName: '陕西',
    sealChars: '陕西三边',
    x: WMP_projectNode('shaanxi', INK_MAP_CHINA_PROJ, 43.2, 46.2)[0],
    y: WMP_projectNode('shaanxi', INK_MAP_CHINA_PROJ, 43.2, 46.2)[1],
    isCapital: false,
    tier: 'major',
    defaultScreen: V4_SCREENS.FRONTIER_WAR,
    screenLabel: '督办陕西三边',
  },
  {
    regionId: 'henan',
    shortName: '开封',
    sealChars: '河南开封',
    x: WMP_projectNode('henan', INK_MAP_CHINA_PROJ, 58.9, 44.4)[0],
    y: WMP_projectNode('henan', INK_MAP_CHINA_PROJ, 58.9, 44.4)[1],
    isCapital: false,
    tier: 'minor',
    defaultScreen: V4_SCREENS.VERITABLE_RECORD,
    screenLabel: '察看中原民情',
  },
  {
    regionId: 'nanzhili',
    shortName: '南京',
    sealChars: '南京应天',
    x: WMP_projectNode('nanjing', INK_MAP_CHINA_PROJ, 68.4, 65.2)[0],
    y: WMP_projectNode('nanjing', INK_MAP_CHINA_PROJ, 68.4, 65.2)[1],
    isCapital: true,
    tier: 'major',
    defaultScreen: V4_SCREENS.PLUM_REFORM,
    screenLabel: '核查度支漕赋',
  },
  {
    regionId: 'zhejiang',
    shortName: '江南',
    sealChars: '江南苏杭',
    x: WMP_projectNode('jiangnan', INK_MAP_CHINA_PROJ, 74.8, 74.5)[0],
    y: WMP_projectNode('jiangnan', INK_MAP_CHINA_PROJ, 74.8, 74.5)[1],
    isCapital: false,
    tier: 'major',
    defaultScreen: V4_SCREENS.PLUM_REFORM,
    screenLabel: '江南钱粮变法',
  },
  {
    regionId: 'hugwang',
    shortName: '武昌',
    sealChars: '湖广武昌',
    x: WMP_projectNode('hugwang', INK_MAP_CHINA_PROJ, 58.9, 54.6)[0],
    y: WMP_projectNode('hugwang', INK_MAP_CHINA_PROJ, 58.9, 54.6)[1],
    isCapital: false,
    tier: 'minor',
    defaultScreen: V4_SCREENS.VERITABLE_RECORD,
    screenLabel: '巡视湖广粮仓',
  },
  {
    regionId: 'jiangxi',
    shortName: '南昌',
    sealChars: '江西景德',
    x: WMP_projectNode('jiangxi', INK_MAP_CHINA_PROJ, 60.8, 59.3)[0],
    y: WMP_projectNode('jiangxi', INK_MAP_CHINA_PROJ, 60.8, 59.3)[1],
    isCapital: false,
    tier: 'minor',
    defaultScreen: V4_SCREENS.PLUM_REFORM,
    screenLabel: '稽核官窑瓷赋',
  },
  {
    regionId: 'sichuan',
    shortName: '成都',
    sealChars: '四川成都',
    x: WMP_projectNode('sichuan', INK_MAP_CHINA_PROJ, 46.5, 54.6)[0],
    y: WMP_projectNode('sichuan', INK_MAP_CHINA_PROJ, 46.5, 54.6)[1],
    isCapital: false,
    tier: 'minor',
    defaultScreen: V4_SCREENS.VERITABLE_RECORD,
    screenLabel: '阅览巴蜀军民',
  },
  {
    regionId: 'fujian',
    shortName: '月港',
    sealChars: '福建月港',
    x: WMP_projectNode('yuegang', INK_MAP_CHINA_PROJ, 74.2, 85.2)[0],
    y: WMP_projectNode('yuegang', INK_MAP_CHINA_PROJ, 74.2, 85.2)[1],
    isCapital: false,
    tier: 'major',
    defaultScreen: V4_SCREENS.COURT_DEBATE,
    screenLabel: '议海禁与市舶',
  },
  {
    regionId: 'guangdong',
    shortName: '广州',
    sealChars: '广东市舶',
    x: WMP_projectNode('guangzhou', INK_MAP_CHINA_PROJ, 57.7, 72.9)[0],
    y: WMP_projectNode('guangzhou', INK_MAP_CHINA_PROJ, 57.7, 72.9)[1],
    isCapital: false,
    tier: 'minor',
    defaultScreen: V4_SCREENS.COURT_DEBATE,
    screenLabel: '察看岭南蕃舶',
  },
  {
    regionId: 'yunnan_guizhou',
    shortName: '昆明',
    sealChars: '云贵土司',
    x: WMP_projectNode('yunnan', INK_MAP_CHINA_PROJ, 44.8, 68.3)[0],
    y: WMP_projectNode('yunnan', INK_MAP_CHINA_PROJ, 44.8, 68.3)[1],
    isCapital: false,
    tier: 'minor',
    defaultScreen: V4_SCREENS.FRONTIER_WAR,
    screenLabel: '抚谕西南土司',
  },
]);

const INK_MAP_QUICK_INSPIRATIONS = Object.freeze([
  '发内帑二十万两驰援辽东',
  '着北镇抚司突击清查太仓账目',
  '挑浚京杭运河并开仓招抚流民',
]);

export function createInkMapCanvas({ React, primitives, atmosphereFx = null, resolveAssetUrl = null, playSfx = null }) {
  const h = React.createElement;
  const { InkStrokeBar, HuiwenCorners } = primitives;
  const WorldMapStage =
    typeof createWorldMapStage === 'function'
      ? createWorldMapStage({ React, resolveAssetUrl })
      : null;

  function buildFallbackUrgentBriefing(data) {
    if (typeof data?.urgentBriefing === 'string' && data.urgentBriefing.trim()) {
      return {
        text: data.urgentBriefing.trim(),
        targetScreen: (data.courtView?.pendingMemorials?.length || 0) > 0 ? V4_SCREENS.MEMORIAL_DESK : V4_SCREENS.FRONTIER_WAR,
      };
    }
    const parts = [];
    let targetScreen = V4_SCREENS.MEMORIAL_DESK;
    const garrisons = Object.values(data?.militaryView?.garrisons || {});
    const urgentGarrison = garrisons.find(g => g.arrearsMonths >= 3 || g.supplyDays < 25);
    if (urgentGarrison) {
      parts.push(`${urgentGarrison.name.replace('镇', '')}欠饷${urgentGarrison.arrearsMonths}月`);
      targetScreen = V4_SCREENS.FRONTIER_WAR;
    }
    const morale = computePopularMorale(data?.strataView?.psiEstimate);
    if (morale < 52) {
      parts.push('陕北流民初起');
    }
    const pendingCount = data?.courtView?.pendingMemorials?.length || 0;
    if (pendingCount > 0) {
      parts.push(`案头尚有 ${pendingCount} 道急奏待批`);
      targetScreen = V4_SCREENS.MEMORIAL_DESK;
    }
    if (parts.length === 0) {
      parts.push('四境尚安，可阅实录或展坤舆四海以通万国');
      targetScreen = V4_SCREENS.AFTER_COURT;
    }
    return { text: `急报：${parts.join(' · ')}`, targetScreen };
  }

  function FallbackInkMapBackdrop() {
    return h(
      'svg',
      {
        className: 'tm-map-fallback-svg',
        viewBox: '0 0 1600 900',
        preserveAspectRatio: 'xMidYMid slice',
        'aria-hidden': 'true',
      },
      h(
        'defs',
        null,
        h(
          'radialGradient',
          { id: 'tm-fb-celadon', cx: '54%', cy: '52%', r: '48%' },
          h('stop', { offset: '0%', stopColor: '#88ABA3', stopOpacity: '0.68' }),
          h('stop', { offset: '55%', stopColor: '#B8C1AF', stopOpacity: '0.45' }),
          h('stop', { offset: '100%', stopColor: '#DFD3BC', stopOpacity: '0.0' })
        )
      ),
      h('rect', { x: 0, y: 0, width: 1600, height: 900, fill: '#DDD1B8' }),
      h('ellipse', { cx: 820, cy: 520, rx: 480, ry: 310, fill: 'url(#tm-fb-celadon)' }),
      h('path', {
        d: 'M 460 270 Q 670 215 885 210 T 1185 185',
        fill: 'none',
        stroke: '#3A3127',
        strokeWidth: 4,
        strokeDasharray: '12 5',
        opacity: 0.65,
      }),
      h('path', {
        d: 'M 330 430 Q 600 340 840 410 T 1120 350',
        fill: 'none',
        stroke: '#C5A461',
        strokeWidth: 3.5,
        opacity: 0.72,
      }),
      h('path', {
        d: 'M 360 610 Q 660 590 920 565 T 1150 560',
        fill: 'none',
        stroke: '#C5A461',
        strokeWidth: 4,
        opacity: 0.72,
      })
    );
  }

  function DefaultBeaconFlame() {
    return h(
      'svg',
      { width: 22, height: 22, viewBox: '0 0 24 24', 'aria-hidden': 'true' },
      h('circle', { cx: 12, cy: 13, r: 7, fill: 'rgba(225, 72, 34, 0.35)' }),
      h('path', {
        d: 'M12 3 C14 7 17 9 16 14 C15.4 17 13.8 18.5 12 18.5 C10.2 18.5 8.6 17 8 14 C7.3 10.5 10.5 7.5 12 3 Z',
        fill: '#E84A24',
      }),
      h('path', {
        d: 'M12 9 C13 11.2 14.3 12.2 13.8 14.8 C13.4 16.2 12.7 16.8 12 16.8 C11.3 16.8 10.6 16.2 10.2 14.8 C9.8 12.8 11.2 11.2 12 9 Z',
        fill: '#FFD97A',
      })
    );
  }

  return function InkEmpireMap(props) {
    const {
      data,
      busy = false,
      onIntent,
      dispatchIntent,
      onNavigate,
      navigate: propNavigate,
      onJumpScreen,
      onDispatchSupply,
      onDredgeCanal,
      onEndMonth,
      onOpenSetup,
      onTriggerEncounter,
      onPreviewFreeform,
      audioMuted = false,
      onToggleAudio,
      onOpenAiDispatch,
      GameControls,
      resolveAssetUrl: propResolveAssetUrl,
      playSfx: propPlaySfx,
    } = props;

    const emitIntent = onIntent || dispatchIntent || null;
    const navigate = onNavigate || propNavigate || onJumpScreen || (() => {});
    const sfx = propPlaySfx || playSfx || (() => {});
    const assetFn = propResolveAssetUrl || resolveAssetUrl || (() => '');
    const mapBgUrl = assetFn(V4_ART_ASSETS.backgrounds.map);
    const worldBgUrl = assetFn(V4_ART_ASSETS.backgrounds.kunyuWorldMap);
    const emperorAvatarUrl = assetFn(V4_ART_ASSETS.portraits.emperorYoung);

    const [bgFailed, setBgFailed] = React.useState(false);
    const [avatarFailed, setAvatarFailed] = React.useState(false);
    const [mapMode, setMapMode] = React.useState('china'); // 'china' | 'world'
    const [activeWorldRegionId, setActiveWorldRegionId] = React.useState(null);
    const [selectedLandmarkId, setSelectedLandmarkId] = React.useState(null);
    const [showRibbonSlip, setShowRibbonSlip] = React.useState(false);
    const [showQuickEdict, setShowQuickEdict] = React.useState(false);
    const [quickEdictText, setQuickEdictText] = React.useState('');
    const [quickPreview, setQuickPreview] = React.useState(null);
    const lastHoverSoundRef = React.useRef(0);

    React.useEffect(() => {
      setBgFailed(false);
    }, [mapBgUrl]);

    React.useEffect(() => {
      setAvatarFailed(false);
    }, [emperorAvatarUrl]);

    const playHoverTick = () => {
      const now = Date.now();
      if (now - lastHoverSoundRef.current > 180) {
        lastHoverSoundRef.current = now;
        sfx('click');
      }
    };

    const cal = data.calendar || {};
    const empView = data.emperorView || null;
    const emp = empView || data.emperor || {};
    const fis = data.fiscalView || {};
    const diplo = data.diplomacyView || {};
    const regions = data.mapView?.regions || [];
    const regionById = Object.fromEntries(regions.map(r => [r.id, r]));

    const pendingCount = data.courtView?.pendingMemorials?.length || 0;
    const popularMorale = computePopularMorale(data.strataView?.psiEstimate);
    const armyMorale = computeArmyMorale(data.militaryView);
    const imperialAura = Math.round((Number(emp.prestige || 50) + Number(emp.dread || 50)) / 2);
    const eraText = `${cal.eraName || '崇祯'}${formatEraYearLabel(cal.eraYear)}·${formatLunarMonth(cal.month)}`;
    const dynastyChars = Array.from(String(cal.dynastyName || '大明')).slice(0, 2);

    const dayPhaseId = empView?.dayPhase || emp.dayPhase || 'morning_court';
    const dayPhaseMeta = formatDayPhase(dayPhaseId);
    const dayPhaseShort = empView?.dayPhaseShortLabel || dayPhaseMeta.shortLabel;
    const energyVal = Number.isFinite(emp.energy) ? emp.energy : 6;
    const maxEnergyVal = Number.isFinite(emp.maxEnergy) ? emp.maxEnergy : 6;
    const healthVal = Number.isFinite(emp.health) ? emp.health : 84;
    const stressVal = Number.isFinite(emp.stress) ? emp.stress : 24;
    const personaTitle = empView?.personaTitle || emp.personaTitle || '勤政新君';
    const activeScene = empView?.activeScene || emp.activeScene || null;
    const unresolvedForeshadowCount = Array.isArray(empView?.foreshadowThreads)
      ? empView.foreshadowThreads.filter(t => !t.resolved).length
      : 0;
    const reputationTraits = Array.isArray(empView?.reputationTraits) ? empView.reputationTraits : [];

    const hasFrontierCrisis = Object.values(data.militaryView?.garrisons || {}).some(
      g => g.arrearsMonths >= 3 || g.supplyDays < 25
    );
    const briefing = buildFallbackUrgentBriefing(data);
    const goals =
      Array.isArray(data.dynastyGoals) && data.dynastyGoals.length > 0
        ? data.dynastyGoals
        : [
            {
              title: '清偿九边积欠',
              progressText: hasFrontierCrisis ? '边饷告急' : '边防渐稳',
              done: !hasFrontierCrisis,
              targetScreen: V4_SCREENS.FRONTIER_WAR,
            },
            {
              title: '安抚四海民心',
              progressText: `当前民心 ${popularMorale}`,
              done: popularMorale >= 65,
              targetScreen: V4_SCREENS.VERITABLE_RECORD,
            },
            {
              title: '革除积弊重开新法',
              progressText: `${Object.values(fis.reforms || {}).filter(r => r.unlocked).length}/5 项已成`,
              done: Object.values(fis.reforms || {}).filter(r => r.unlocked).length >= 3,
              targetScreen: V4_SCREENS.PLUM_REFORM,
            },
          ];
    const encounterRemaining =
      typeof data.encounterQuota?.remaining === 'number' ? data.encounterQuota.remaining : null;

    const selectedLandmark = INK_MAP_LANDMARKS.find(lm => lm.regionId === selectedLandmarkId) || null;
    const selectedRegion = selectedLandmark ? regionById[selectedLandmark.regionId] || null : null;

    const BeaconMarker = atmosphereFx?.BeaconFireMarker || null;

    const handleEnterEmperorDay = () => {
      setShowRibbonSlip(false);
      setSelectedLandmarkId(null);
      setShowQuickEdict(false);
      if (activeScene) {
        sfx('lantern');
        navigate(V4_SCREENS.AI_THEATER);
        return;
      }
      sfx('lantern');
      if (dayPhaseId === 'morning_court' && typeof emitIntent === 'function') {
        emitIntent(createPlayerIntent('SET_DAY_PHASE', { phase: 'after_court' }), {
          sfx: '',
          sealText: '',
        });
      }
      navigate(V4_SCREENS.AFTER_COURT);
    };

    const handleSupplyDispatch = garrisonId => {
      sfx('drum');
      if (typeof onDispatchSupply === 'function') {
        onDispatchSupply(garrisonId);
      } else if (typeof emitIntent === 'function') {
        emitIntent(
          createPlayerIntent('EXECUTE_OPS', {
            ops: [{ type: 'ALLOCATE_EMERGENCY_SUPPLY', garrisonId }],
          }),
          { sfx: 'drum', sealText: '急拨军粮' }
        );
      }
      setSelectedLandmarkId(null);
    };

    const handleDredgeCanal = () => {
      sfx('seal');
      if (typeof onDredgeCanal === 'function') {
        onDredgeCanal();
      } else if (typeof emitIntent === 'function') {
        emitIntent(
          createPlayerIntent('EXECUTE_OPS', {
            ops: [{ type: 'DREDGE_GRAND_CANAL' }],
          }),
          { sfx: 'seal', sealText: '浚通漕脉' }
        );
      }
      setSelectedLandmarkId(null);
    };

    const handleQuickEdictSubmit = async () => {
      const trimmed = quickEdictText.trim();
      if (!trimmed || !emitIntent) return;
      const ok = await emitIntent(createPlayerIntent('FREEFORM_EDICT', { text: trimmed }), {
        sfx: 'seal',
        sealText: '御笔颁旨',
      });
      if (ok !== false) {
        setQuickEdictText('');
        setQuickPreview(null);
        setShowQuickEdict(false);
      }
    };

    const handleWorldAction = payload => {
      if (!emitIntent) return;
      const actionType = payload?.missionKind || 'explore';
      const intentPayload = {
        regionId: payload?.regionId,
        regionName: payload?.regionName,
        missionKind: actionType,
        prompt: payload?.prompt || '',
      };
      const sealMap = {
        trade: '颁引通商',
        invade: '兴师远征',
        vassalize: '金印册封',
        annex: '置都护府',
        subvert: '密使离间',
        pressure: '耀武宣威',
        ally: '远洋结盟',
      };
      emitIntent(createPlayerIntent('WORLD_REGION_ACTION', intentPayload), {
        sfx: ['pressure', 'invade', 'annex'].includes(actionType) ? 'drum' : actionType === 'vassalize' ? 'seal' : 'scroll',
        sealText: sealMap[actionType] || '远交国书',
      });
    };

    const handleWorldFreeform = intentOrPayload => {
      if (!emitIntent) return;
      if (intentOrPayload?.kind === 'WORLD_REGION_ACTION') {
        emitIntent(intentOrPayload, { sfx: 'scroll', sealText: '远交国书' });
        return;
      }
      emitIntent(
        createPlayerIntent('WORLD_REGION_ACTION', {
          regionId: intentOrPayload?.regionId,
          regionName: intentOrPayload?.regionName,
          prompt: intentOrPayload?.prompt || intentOrPayload?.text || '',
        }),
        { sfx: 'scroll', sealText: '远交国书' }
      );
    };

    const popoverStyle = selectedLandmark
      ? {
          left: selectedLandmark.x > 62 ? `calc(${selectedLandmark.x}% - 292px)` : `calc(${selectedLandmark.x}% + 34px)`,
          top: selectedLandmark.y > 68 ? `calc(${selectedLandmark.y}% - 178px)` : `calc(${selectedLandmark.y}% - 34px)`,
        }
      : null;

    // Curated China landmark seals (move & zoom seamlessly inside WorldMapStage panzoom layer!)
    const chinaPinLayer = h(
      'div',
      { className: 'tm-map-pin-layer' },
      INK_MAP_LANDMARKS.map(lm => {
        const reg = regionById[lm.regionId];
        const isSelected = selectedLandmarkId === lm.regionId;
        const isCritical = reg?.alertLevel === 'critical';
        return h(
          'button',
          {
            key: lm.regionId,
            type: 'button',
            className:
              'tm-map-pin' +
              (lm.isCapital ? ' capital' : '') +
              (lm.tier === 'minor' ? ' minor' : '') +
              (isSelected ? ' selected' : ''),
            'data-wms-no-drag': 'true',
            style: { left: `${lm.x}%`, top: `${lm.y}%` },
            title: reg ? `${reg.name}：${reg.statusNote}` : lm.shortName,
            onClick: e => {
              e.stopPropagation();
              sfx('click');
              setShowQuickEdict(false);
              setSelectedLandmarkId(prev => (prev === lm.regionId ? null : lm.regionId));
            },
          },
          h(
            'span',
            { className: 'tm-pin-stamp' },
            lm.sealChars,
            isCritical
              ? h(
                  'span',
                  { className: 'tm-pin-beacon-badge' },
                  BeaconMarker
                    ? h(BeaconMarker, { active: true, severity: 'critical', size: 24 })
                    : h(DefaultBeaconFlame)
                )
              : null
          ),
          h('span', { className: 'tm-pin-label' }, lm.shortName)
        );
      }),

      // Featherweight Xuan-paper regional note popover
      selectedLandmark && selectedRegion
        ? h(
            'aside',
            {
              className: 'tm-floating-popover tm-map-pin-popover',
              'data-wms-no-drag': 'true',
              style: popoverStyle,
              'aria-label': `${selectedRegion.name}方舆小笺`,
              onClick: e => e.stopPropagation(),
            },
            h(
              'div',
              { style: { display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: '6px' } },
              h('strong', { style: { fontSize: '15.5px', letterSpacing: '0.1em' } }, selectedRegion.name),
              h(
                'button',
                {
                  type: 'button',
                  className: 'tm-btn',
                  style: { padding: '1px 7px', fontSize: '12px' },
                  onClick: () => setSelectedLandmarkId(null),
                },
                '×'
              )
            ),
            h(
              'div',
              {
                style: {
                  fontSize: '12.5px',
                  lineHeight: 1.6,
                  color: selectedRegion.alertLevel === 'critical' ? 'var(--tm-cinnabar)' : 'var(--tm-ink-sub)',
                  marginBottom: '8px',
                },
              },
              selectedRegion.statusNote
            ),
            h(InkStrokeBar, {
              label: '地方安靖',
              value: selectedRegion.stabilityScore ?? 60,
              tone: selectedRegion.alertLevel === 'critical' ? 'cinnabar' : 'ink',
            }),
            selectedRegion.garrisonSummary
              ? h(
                  'div',
                  { style: { fontSize: '12px', color: 'var(--tm-ink-sub)', marginTop: '6px' } },
                  `额兵 ${(selectedRegion.garrisonSummary.troops / 10000).toFixed(1)} 万 · 士气 ${selectedRegion.garrisonSummary.morale} · 存粮 ${selectedRegion.garrisonSummary.supplyDays} 日`
                )
              : null,
            h(
              'div',
              { style: { display: 'flex', gap: '7px', marginTop: '10px', flexWrap: 'wrap' } },
              selectedRegion.garrisonSummary
                ? h(
                    'button',
                    {
                      type: 'button',
                      className: 'tm-crimson-btn',
                      style: { flex: 1, padding: '6px 10px', fontSize: '12.5px' },
                      disabled: busy,
                      onClick: () => handleSupplyDispatch(selectedRegion.garrisonSummary.id),
                    },
                    '调粮驰援'
                  )
                : selectedLandmark.regionId === 'nanzhili' && (data.mapView?.canalIntegrity ?? 1) < 0.98
                  ? h(
                      'button',
                      {
                        type: 'button',
                        className: 'tm-jade-btn',
                        style: { flex: 1, padding: '6px 10px', fontSize: '12.5px' },
                        disabled: busy,
                        onClick: handleDredgeCanal,
                      },
                      '挑浚漕河'
                    )
                  : null,
              selectedLandmark.secondaryScreen
                ? h(
                    'button',
                    {
                      type: 'button',
                      className: 'tm-crimson-btn',
                      style: { flex: 1, padding: '6px 10px', fontSize: '12.5px' },
                      onClick: () => {
                        sfx('scroll');
                        setSelectedLandmarkId(null);
                        navigate(selectedLandmark.secondaryScreen);
                      },
                    },
                    selectedLandmark.secondaryLabel
                  )
                : null,
              h(
                'button',
                {
                  type: 'button',
                  className: 'tm-woodblock-btn',
                  style: { flex: 1, padding: '6px 10px', fontSize: '12.5px' },
                  onClick: () => {
                    sfx('scroll');
                    setSelectedLandmarkId(null);
                    navigate(
                      selectedLandmark.defaultScreen,
                      selectedRegion.garrisonSummary ? { garrisonId: selectedRegion.garrisonSummary.id } : null
                    );
                  },
                },
                selectedLandmark.screenLabel
              )
            )
          )
        : null
    );

    return h(
      'div',
      {
        className: 'tm-scene-stage tm-map-hub',
        role: 'region',
        'aria-label': `${cal.dynastyName || '大明'}千里泼墨山河舆图`,
        onClick: e => {
          if (e.target === e.currentTarget) {
            setSelectedLandmarkId(null);
            setShowRibbonSlip(false);
            setShowQuickEdict(false);
          }
        },
      },
      // Interactive Pan/Zoom Stage wrapping `九州山河` & `坤舆四海`
      WorldMapStage
        ? h(WorldMapStage, {
            mode: mapMode,
            onModeChange: next => {
              setMapMode(next);
              setSelectedLandmarkId(null);
              setShowQuickEdict(false);
              if (next === 'china') setActiveWorldRegionId(null);
            },
            chinaBackdropUrl: '',
            worldBackdropUrl: '',
            regions: diplo.kunyuWorldMap || diplo.worldRegions || null,
            routes: diplo.kunyuWorldMap?.routes || diplo.worldRoutes || null,
            worldNodesState: diplo.worldNodes || null,
            expeditions: diplo.expeditions || [],
            activeRegionId: activeWorldRegionId,
            onSelectRegion: regionId => {
              setActiveWorldRegionId(regionId || null);
              setShowQuickEdict(false);
            },
            onWorldAction: handleWorldAction,
            onDispatchFreeform: handleWorldFreeform,
            playSfx: sfx,
            chinaNodes: null,
            chinaOverlayRegions: regions,
            children: chinaPinLayer,
          })
        : [
            mapBgUrl && !bgFailed
              ? h('img', {
                  key: 'fb-img',
                  className: 'tm-scene-bg',
                  src: mapBgUrl,
                  alt: '',
                  onError: () => setBgFailed(true),
                })
              : h(FallbackInkMapBackdrop, { key: 'fb-svg' }),
            chinaPinLayer,
          ],

      // 1. UPPER-LEFT: Circular Dynasty Seal + Young Emperor Medallion + Single Pine-Soot Status Ribbon
      h(
        'div',
        { className: 'tm-map-top-ribbon-wrap', 'data-wms-no-drag': 'true' },
        h(
          'button',
          {
            type: 'button',
            className: 'tm-dynasty-medallion',
            title: '点击展阅「开国宝典 · 换朝或新开江山」',
            onClick: () => {
              sfx('scroll');
              onOpenSetup?.();
            },
          },
          dynastyChars.map((ch, idx) => h('span', { key: idx }, ch))
        ),
        h(
          'div',
          {
            className: 'tm-ink-ribbon-bar',
            onMouseEnter: () => setShowRibbonSlip(true),
            onMouseLeave: () => setShowRibbonSlip(false),
          },
          h(
            'button',
            {
              type: 'button',
              className: 'tm-emperor-avatar-pill',
              title: `${emp.name || '天子'} · ${personaTitle}（点击入「皇帝一日 · 退朝燕居」）`,
              onClick: e => {
                e.stopPropagation();
                handleEnterEmperorDay();
              },
            },
            emperorAvatarUrl && !avatarFailed
              ? h('img', {
                  src: emperorAvatarUrl,
                  alt: emp.name || '天子御容',
                  onError: () => setAvatarFailed(true),
                })
              : h('span', { style: { color: '#EFD59B', fontSize: '12px', fontWeight: 700 } }, '帝')
          ),
          h(
            'div',
            {
              className: 'tm-ribbon-stats',
              title: '悬停或点击察看天子圣躬、明暗双账与治国天命目标',
              onClick: () => setShowRibbonSlip(v => !v),
            },
            h('span', null, formatSilverWan(fis.treasuryReported)),
            h('span', { className: 'tm-ribbon-dot' }, '·'),
            h('span', null, formatGrainWan(fis.granaryReported)),
            h('span', { className: 'tm-ribbon-dot' }, '·'),
            h('span', { className: popularMorale < 42 ? 'tm-ribbon-warn' : undefined }, `民心 ${popularMorale}`),
            h('span', { className: 'tm-ribbon-dot' }, '·'),
            h('span', { className: armyMorale < 48 ? 'tm-ribbon-warn' : undefined }, `军心 ${armyMorale}`),
            h('span', { className: 'tm-ribbon-dot' }, '·'),
            h('span', null, `皇威 ${imperialAura}`),
            h('span', { className: 'tm-ribbon-dot' }, '·'),
            h('span', { className: energyVal <= 1 ? 'tm-ribbon-warn' : undefined }, `精力 ${energyVal}/${maxEnergyVal}`),
            h('span', { className: 'tm-ribbon-dot' }, '·'),
            h('span', { className: 'tm-ribbon-era' }, eraText),
            h('span', { className: 'tm-dayphase-chip' }, dayPhaseShort),
            h(
              'span',
              {
                className: 'tm-ribbon-expand-hint' + (showRibbonSlip ? ' open' : ''),
                'aria-hidden': 'true',
              },
              showRibbonSlip ? '国势 ▴' : '国势 ▾'
            )
          ),
          h(
            'div',
            { className: 'tm-ribbon-controls' },
            typeof onOpenAiDispatch === 'function'
              ? h(
                  'button',
                  {
                    type: 'button',
                    className: 'tm-ribbon-mini-btn',
                    title: '灵枢 · AI 文风、速度、双模型分轨与酒馆预设调度',
                    onClick: () => onOpenAiDispatch(),
                  },
                  '灵枢'
                )
              : null,
            typeof onToggleAudio === 'function'
              ? h(
                  'button',
                  {
                    type: 'button',
                    className: 'tm-ribbon-mini-btn',
                    title: audioMuted ? '开启宋明古琴雅乐与音效' : '静音',
                    onClick: () => onToggleAudio(),
                  },
                  audioMuted ? '静音' : '♫ 雅乐'
                )
              : null,
            typeof GameControls === 'function' ? h(GameControls) : null
          )
        ),
        showRibbonSlip
          ? h(
              'div',
              {
                className: 'tm-lacquer-glass tm-ribbon-slip',
                onMouseEnter: () => setShowRibbonSlip(true),
                onMouseLeave: () => setShowRibbonSlip(false),
              },
              h(HuiwenCorners, { color: '#C9A45C', size: 15, inset: 5, opacity: 0.65 }),
              h(
                'div',
                { className: 'tm-ribbon-slip-head' },
                h('span', null, `${cal.dynastyName || '大明'}御览笺 · ${emp.name || '天子'}（${personaTitle}）`),
                h('span', { style: { fontSize: '11px', color: '#E3C382' } }, dayPhaseMeta.fullLabel)
              ),
              h(
                'div',
                { style: { display: 'flex', justifyContent: 'space-between', gap: '8px', flexWrap: 'wrap', marginBottom: '4px' } },
                h('span', null, `龙体安康 ${healthVal} ｜ 劳心 ${stressVal}`),
                h('span', null, `圣望 ${emp.prestige ?? 55} ｜ 天威 ${emp.dread ?? 38}`)
              ),
              reputationTraits.length > 0
                ? h(
                    'div',
                    { style: { display: 'flex', gap: '5px', flexWrap: 'wrap', margin: '4px 0 6px' } },
                    reputationTraits.slice(0, 4).map((tr, i) =>
                      h('span', { key: i, className: 'tm-ai-badge', style: { padding: '1px 7px', fontSize: '11px' } }, tr)
                    )
                  )
                : null,
              h(
                'div',
                { style: { borderTop: '1px dashed rgba(196, 160, 90, 0.28)', paddingTop: '6px', marginTop: '4px' } },
                h('div', null, `户部奏报太仓：${formatSilverWan(fis.treasuryReported)}`),
                h('div', { style: { color: '#E8C884' } }, `厂卫暗核实银：${formatRumorSilver(fis.treasuryAuditedEstimate)}`),
                h('div', null, `御用内帑私库：${formatSilverWan(fis.innerTreasury)}`)
              ),
              h(
                'div',
                {
                  style: {
                    marginTop: '7px',
                    paddingTop: '7px',
                    borderTop: '1px solid rgba(196, 160, 90, 0.3)',
                  },
                },
                h(
                  'div',
                  {
                    style: {
                      display: 'flex',
                      justifyContent: 'space-between',
                      alignItems: 'center',
                      fontSize: '11.5px',
                      color: '#D6B778',
                      letterSpacing: '0.14em',
                      marginBottom: '4px',
                    },
                  },
                  h('span', null, '本朝天命治国方略'),
                  unresolvedForeshadowCount > 0
                    ? h('span', { style: { color: '#F3C77C' } }, `暗线伏笔 ${unresolvedForeshadowCount} 桩`)
                    : null
                ),
                goals.slice(0, 3).map((g, i) =>
                  h(
                    'div',
                    {
                      key: g.id || i,
                      className: 'tm-goal-row',
                      style: g.targetScreen ? { cursor: 'pointer' } : undefined,
                      title: g.statusNote || g.title || '',
                      onClick: g.targetScreen
                        ? () => {
                            sfx('scroll');
                            setShowRibbonSlip(false);
                            navigate(g.targetScreen);
                          }
                        : undefined,
                    },
                    h('span', null, `${g.done ? '✦' : '◇'} ${g.title || g.label || ''}`),
                    h(
                      'span',
                      { style: { color: g.done ? '#8CC4A8' : '#E3C382', fontSize: '11.5px' } },
                      g.progressText || g.status || ''
                    )
                  )
                )
              )
            )
          : null
      ),

      // 2. UPPER-RIGHT: Six Hanging Celadon-Jade Tassel Wooden Plaques (1:1 Concept Art 01)
      h(
        'nav',
        { className: 'tm-jade-plaque-rack', 'aria-label': '朝政六司挂签', 'data-wms-no-drag': 'true' },
        INK_MAP_RIGHT_PLAQUES.map(item =>
          h(
            'button',
            {
              key: item.id,
              type: 'button',
              className: 'tm-jade-plaque',
              title: item.hint,
              onMouseEnter: playHoverTick,
              onClick: () => {
                sfx('scroll');
                navigate(item.id);
              },
            },
            h('span', { className: 'tm-jade-cord', 'aria-hidden': 'true' }),
            h(
              'span',
              { className: 'tm-jade-tablet' },
              item.label,
              item.alertKey === 'frontier' && hasFrontierCrisis
                ? h('span', { className: 'tm-jade-alert-dot', 'aria-hidden': 'true' })
                : null
            ),
            h('span', { className: 'tm-jade-bead', 'aria-hidden': 'true' }),
            h('span', { className: 'tm-jade-pendant', 'aria-hidden': 'true' })
          )
        )
      ),

      // 3. LOWER-LEFT: Two Rolled Celadon-Jade Handscrolls (`条陈奏疏` & `本纪史册`)
      h(
        'div',
        { className: 'tm-map-scroll-pair', role: 'group', 'aria-label': '奏疏与史册画卷', 'data-wms-no-drag': 'true' },
        h(
          'button',
          {
            type: 'button',
            className: 'tm-handscroll-btn' + (pendingCount > 0 ? ' has-urgent' : ''),
            title: pendingCount > 0 ? `御案尚有 ${pendingCount} 道奏折待朱批` : '入乾清宫御案批红',
            onMouseEnter: playHoverTick,
            onClick: () => {
              sfx('scroll');
              navigate(V4_SCREENS.MEMORIAL_DESK);
            },
          },
          pendingCount > 0 ? h('span', { className: 'tm-scroll-count-seal' }, String(pendingCount)) : null,
          h('span', { className: 'tm-handscroll-knob', 'aria-hidden': 'true' }),
          h('span', { className: 'tm-handscroll-roller', 'aria-hidden': 'true' }),
          h('span', { className: 'tm-handscroll-body' }, '条陈奏疏'),
          h('span', { className: 'tm-handscroll-roller', 'aria-hidden': 'true' }),
          h('span', { className: 'tm-handscroll-knob', 'aria-hidden': 'true' })
        ),
        h(
          'button',
          {
            type: 'button',
            className: 'tm-handscroll-btn',
            title: '展阅《大明实录》本纪善本与天命仪轨',
            onMouseEnter: playHoverTick,
            onClick: () => {
              sfx('scroll');
              navigate(V4_SCREENS.VERITABLE_RECORD);
            },
          },
          h('span', { className: 'tm-handscroll-knob', 'aria-hidden': 'true' }),
          h('span', { className: 'tm-handscroll-roller', 'aria-hidden': 'true' }),
          h('span', { className: 'tm-handscroll-body' }, '本纪史册'),
          h('span', { className: 'tm-handscroll-roller', 'aria-hidden': 'true' }),
          h('span', { className: 'tm-handscroll-knob', 'aria-hidden': 'true' })
        )
      ),

      // 4. BOTTOM-CENTER: Minimalist Pine-Soot Urgent Briefing Banner + `微服听风` Random Encounter Seal
      h(
        'div',
        { className: 'tm-map-urgent-wrap', 'data-wms-no-drag': 'true' },
        h(
          'button',
          {
            type: 'button',
            className: 'tm-urgent-ink-banner',
            title: '点击直达紧要衙署处置',
            onClick: () => {
              sfx('scroll');
              navigate(briefing.targetScreen);
            },
          },
          briefing.text
        ),
        typeof onTriggerEncounter === 'function'
          ? h(
              'button',
              {
                type: 'button',
                className: 'tm-encounter-seal-btn',
                disabled: busy || encounterRemaining === 0,
                title:
                  encounterRemaining === 0
                    ? '本月微服听风次数已尽，下月颁朔后可再出宫访察'
                    : '微服私访京师市井，触发天命奇遇与朝野暗流',
                onClick: () => {
                  sfx('whisper');
                  onTriggerEncounter();
                },
              },
              encounterRemaining !== null ? `微服听风 · 余${encounterRemaining}` : '微服听风'
            )
          : null
      ),

      // 5. LOWER-RIGHT: Splashed-Ink Seal Triad (`退朝燕居 / 皇帝一日` + `下月` + `御笔拟旨`)
      h(
        'div',
        { className: 'tm-map-bottom-seals', 'data-wms-no-drag': 'true' },
        h('div', { className: 'tm-map-ink-splash-base', 'aria-hidden': 'true' }),
        h(
          'button',
          {
            type: 'button',
            className: 'tm-emperor-life-seal' + (activeScene ? ' has-scene' : ''),
            disabled: busy,
            title: activeScene
              ? `续演未竟剧场：《${activeScene.title || activeScene.venueTitle || '紫禁对戏'}》`
              : `进入「皇帝一日 · ${dayPhaseMeta.fullLabel}」（自由无拘：退朝、罢朝后宫与 AI 多轮对戏）`,
            onMouseEnter: playHoverTick,
            onClick: handleEnterEmperorDay,
          },
          h('span', null, activeScene ? '续演' : '返回'),
          h('span', { className: 'tm-emperor-life-sub' }, activeScene ? '戏幕' : '皇宫')
        ),
        h(
          'button',
          {
            type: 'button',
            className: 'tm-next-month-seal',
            disabled: busy,
            title: '推进至下月，结算天下钱粮、九边战局与突发奇遇邸报',
            onMouseEnter: playHoverTick,
            onClick: () => {
              sfx('bell');
              if (typeof onEndMonth === 'function') {
                onEndMonth();
              } else if (typeof emitIntent === 'function') {
                emitIntent(createPlayerIntent('END_MONTH'), { sfx: 'bell', sealText: '颁朔新月' });
              }
            },
          },
          h('span', null, busy ? '推演' : cal.month === 12 ? '岁末' : '下月'),
          h('span', { className: 'tm-next-month-sub' }, busy ? '结算中' : cal.month === 12 ? '总核' : '颁朔')
        ),
        h(
          'button',
          {
            type: 'button',
            className: 'tm-imperial-square-seal',
            disabled: busy,
            title: '御笔自由拟旨或径入乾清宫御案批红',
            onMouseEnter: playHoverTick,
            onClick: e => {
              e.stopPropagation();
              sfx('brush');
              setSelectedLandmarkId(null);
              setShowQuickEdict(v => !v);
            },
          },
          h('span', null, '御笔'),
          h('span', null, '拟旨')
        )
      ),

      // Optional Floating Quick Freeform Edict Slip above `御笔拟旨`
      showQuickEdict
        ? h(
            'section',
            {
              className: 'tm-floating-popover tm-quick-edict-popover',
              'data-wms-no-drag': 'true',
              'aria-label': '御笔快拟圣旨',
              onClick: e => e.stopPropagation(),
            },
            h(
              'div',
              { style: { display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: '7px' } },
              h('strong', { style: { fontSize: '15px', letterSpacing: '0.12em' } }, '御笔亲拟圣旨 · 任意降诏'),
              h(
                'button',
                {
                  type: 'button',
                  className: 'tm-woodblock-btn',
                  style: { padding: '2px 8px', fontSize: '11.5px' },
                  onClick: () => {
                    sfx('scroll');
                    setShowQuickEdict(false);
                    navigate(V4_SCREENS.MEMORIAL_DESK);
                  },
                },
                '入御案批红 ▸'
              )
            ),
            h('textarea', {
              className: 'tm-brush-textarea',
              value: quickEdictText,
              maxLength: 300,
              disabled: busy,
              placeholder: '随心降旨，如：微服出宫察访京师米价、或派细作离间关外诸部…',
              onChange: e => setQuickEdictText(e.target.value),
            }),
            h(
              'div',
              { style: { display: 'flex', gap: '5px', flexWrap: 'wrap', marginTop: '6px' } },
              INK_MAP_QUICK_INSPIRATIONS.map((tip, idx) =>
                h(
                  'button',
                  {
                    key: idx,
                    type: 'button',
                    className: 'tm-btn',
                    style: { padding: '3px 7px', fontSize: '11px' },
                    onClick: () => setQuickEdictText(tip),
                  },
                  tip
                )
              )
            ),
            h(
              'div',
              { style: { display: 'flex', justifyContent: 'flex-end', gap: '8px', marginTop: '9px' } },
              typeof onPreviewFreeform === 'function'
                ? h(
                    'button',
                    {
                      type: 'button',
                      className: 'tm-woodblock-btn',
                      style: { padding: '6px 10px', fontSize: '12px' },
                      disabled: busy || !quickEdictText.trim(),
                      onClick: async () => {
                        const res = await onPreviewFreeform(quickEdictText);
                        setQuickPreview(res);
                      },
                    },
                    '六科预核'
                  )
                : null,
              h(
                'button',
                {
                  type: 'button',
                  className: 'tm-crimson-btn',
                  style: { padding: '6px 14px', fontSize: '13px' },
                  disabled: busy || !quickEdictText.trim(),
                  onClick: handleQuickEdictSubmit,
                },
                '用宝颁旨'
              )
            ),
            quickPreview?.receipts?.length
              ? h(
                  'div',
                  { className: 'tm-receipt-box' },
                  quickPreview.receipts.map((r, i) =>
                    h('div', { key: i }, `• ${r.summary || r.reason || '准行'}`)
                  )
                )
              : null
          )
        : null
    );
  };
}
