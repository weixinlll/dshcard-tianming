import { palaceNightView } from './palace-nights.mjs';
import { eraTemplate, reignAtlas, reignRegions, reignTopics } from '../data/scenarios/reign-language.mjs';
import { resumeReign } from './state-factory.mjs';
import { campaignView } from './historical-campaigns.mjs';
import { budgetInputs } from './monthly-budget.mjs';
import { getReformStatus, normalizeCanonicalId, POLICY_TECH_TREE, reformPrices, resolveReformNode } from './reform-catalog.mjs';
import { imperialBenefits } from './imperial-benefits.mjs';
import { courtPlans } from './court-plans.mjs';
import { weeklyLedger } from './weekly-actions.mjs';
import { courtIsOpen } from './court-session.mjs';
import { courtPortrait, envoyPortrait, palacePortraits } from './portraits.mjs';
import { MISSION_META, computeExpeditionProfit } from '../data/mission-terms.mjs';
import { combatForecast, frontStatus, previewPositions } from './frontier.mjs';
import {
  MING_FRAMEWORK,
  MING_MACRO_MAP,
  MEMORIAL_CATALOG,
  AFTER_COURT_SCENES,
  KUNYU_WORLD_MAP,
} from '../data/index.mjs';
import { selectionRoster } from './selection.mjs';
import { SeededRng } from './rng.mjs';
import { clamp01, clamp100 } from './invariants.mjs';
import { VISIBILITY_LEVELS } from './contracts.mjs';

/**
 * Layer 1 Information Fog & Rumor-Interval Projector
 * Pure deterministic function: TruthState -> PerceivedView (Read-only DTO for UI & Public Prompts).
 * Secrets stay inside TruthState; UI NEVER receives raw hidden values unless audited by Jinyiwei.
 */

const VP_OFFICE_TITLE_MAP = Object.freeze(
  Object.fromEntries(MING_FRAMEWORK.offices.map(o => [o.id, o.title]))
);
const VP_FACTION_NAME_MAP = Object.freeze(
  Object.fromEntries(MING_FRAMEWORK.factions.map(f => [f.id, f.name]))
);
const VP_TRAIT_RULES_MAP = Object.freeze(
  Object.fromEntries((AFTER_COURT_SCENES.reputationTraitRules || []).map(r => [r.label, r.hint]))
);
const VP_VENUES_BY_ID = Object.freeze(
  Object.fromEntries((AFTER_COURT_SCENES.venues || []).map(v => [v.id, v]))
);
const VP_DEFAULT_GEO = Object.freeze({
  joseon: ['ming', 'ming_vassal', 48],
  ryukyu: ['ming', 'ming_vassal', 26],
  annam: ['ming', 'ming_vassal', 44],
  taiwan: ['holland', 'rival_colony', 34],
  siam: ['mughal', 'independent', 46],
  japan: ['tokugawa', 'independent', 78],
  luzon: ['spain', 'rival_colony', 52],
  malacca: ['holland', 'rival_colony', 48],
  java: ['holland', 'rival_colony', 62],
  australia: ['holland', 'independent', 24],
  india: ['mughal', 'independent', 74],
  samarkand: ['safavid', 'independent', 50],
  persia: ['safavid', 'independent', 72],
  mecca: ['ottoman', 'independent', 54],
  cairo: ['ottoman', 'independent', 64],
  malindi: ['ottoman', 'independent', 36],
  cape_good_hope: ['holland', 'rival_colony', 42],
  moscow: ['europe_north', 'independent', 70],
  ottoman: ['ottoman', 'independent', 86],
  holland: ['holland', 'independent', 80],
  england: ['europe_north', 'independent', 78],
  papal_rome: ['europe_north', 'independent', 58],
  europe_west: ['spain', 'independent', 88],
  california: ['spain', 'rival_colony', 32],
  mexico: ['spain', 'rival_colony', 58],
  brazil: ['spain', 'rival_colony', 54],
  americas: ['spain', 'rival_colony', 60],
});
const VP_INITIAL_KNOWN = new Set(['joseon', 'ryukyu', 'japan', 'taiwan', 'annam', 'luzon']);
const VP_INITIAL_RUMORED = new Set(['siam', 'malacca', 'java', 'india', 'samarkand', 'persia']);

export function projectRumorRange(
  trueValue,
  { seed, turn, key, corruptionIndex, intelCoverage, config, min = 0, max = Infinity }
) {
  const baseWidth = config.rumorBaseHalfWidthRatio;
  const precisionGain = config.intelPrecisionGain;
  const effectiveIntel = clamp01(intelCoverage);
  const halfWidthRatio = baseWidth * (1 + corruptionIndex / 100) * (1 - precisionGain * effectiveIntel);

  const rng = new SeededRng(seed).fork(`fog:${turn}:${key}`);
  const centerBiasRatio = (rng.nextFloat() * 2 - 1) * (halfWidthRatio * 0.4);
  const center = Math.max(min, Math.min(max, trueValue * (1 + centerBiasRatio)));
  const half = Math.max(1, center * halfWidthRatio);

  const low = Math.max(min, Math.min(max, Math.round(center - half)));
  const high = Math.max(low, Math.min(max, Math.round(center + half)));

  return Object.freeze({
    low,
    high,
    precision: Number((1 - clamp01(halfWidthRatio)).toFixed(2)),
  });
}

function projectMacroMapRegions(state, psiEstimateCenter) {
  const garrisons = state.military.garrisons || {};
  const seaOpen = state.diplomacy.seaBanPolicy === 'licensed_trade';
  return MING_MACRO_MAP.regions.map(region => {
    const linkedGarrison = region.garrisonId ? garrisons[region.garrisonId] || null : null;
    let alertLevel = 'calm';
    let statusNote = '四境安堵，钱粮按期起运';

    if (linkedGarrison) {
      if (linkedGarrison.arrearsMonths >= 3 || linkedGarrison.supplyDays < 20) {
        alertLevel = 'critical';
        statusNote = `军饷积欠 ${linkedGarrison.arrearsMonths} 月 · 存粮 ${linkedGarrison.supplyDays} 日`;
      } else {
        alertLevel = 'watch';
        statusNote = `驻军 ${(linkedGarrison.troops / 10000).toFixed(1)} 万 · 士气 ${linkedGarrison.morale}`;
      }
    } else if (region.kind === 'maritime') {
      statusNote = seaOpen ? '月港开海通商，番银源源入库' : '寸板不许下海，私商暗流涌动';
      alertLevel = seaOpen ? 'prosperous' : 'calm';
    } else if (psiEstimateCenter >= 65 && region.kind === 'heartland') {
      alertLevel = 'watch';
      statusNote = '流民渐增，催科日紧';
    } else if (region.kind === 'wealth_hub') {
      statusNote = state.fiscal.reforms?.land_survey?.unlocked
        ? '鱼鳞黄册清丈毕功，豪右隐田尽归正赋'
        : '东南财赋重地，士绅优免盘根';
    }

    const stabilityScore = clamp100(
      Math.round(
        linkedGarrison
          ? linkedGarrison.morale - linkedGarrison.arrearsMonths * 6
          : 100 - psiEstimateCenter * 0.65 + (region.kind === 'wealth_hub' ? 10 : 0)
      )
    );

    return {
      ...region,
      stabilityScore,
      alertLevel,
      statusNote,
      garrisonSummary: linkedGarrison
        ? {
            id: linkedGarrison.id,
            name: linkedGarrison.name,
            troops: linkedGarrison.troops,
            morale: linkedGarrison.morale,
            arrearsMonths: linkedGarrison.arrearsMonths,
            supplyDays: linkedGarrison.supplyDays,
          }
        : null,
    };
  });
}

function projectEmperorView(state) {
  const emp = state.emperor || {};
  const dayPhasesMap = AFTER_COURT_SCENES.dayPhases || {};
  const dayPhase = dayPhasesMap[emp.dayPhase] ? emp.dayPhase : 'morning_court';
  const dayPhaseMeta = dayPhasesMap[dayPhase] || {
    id: 'morning_court',
    order: 1,
    label: '巳时·早朝理政',
    shortLabel: '巳时·早朝',
    title: '巳时·早朝理政',
    subtitle: '百官伏阙，御案批红',
    atmosphere: '清墨晨曦',
    backdropKey: 'bg_01_ink_map.jpg',
  };

  const health = clamp100(Math.round(Number(emp.health ?? 82)));
  const maxEnergy = Math.max(4, Math.round(Number(emp.maxEnergy ?? 6)));
  const energy = Math.max(0, Math.min(maxEnergy, Math.round(Number(emp.energy ?? maxEnergy))));
  const stress = clamp100(Math.round(Number(emp.stress ?? 24)));
  const prestige = clamp100(Math.round(Number(emp.prestige ?? 55)));
  const dread = clamp100(Math.round(Number(emp.dread ?? 35)));
  const dayNumber = Math.max(1, Math.round(Number(emp.dayNumber ?? 1)));
  const rawWeekOfMonth = Number(emp.weekOfMonth);
  const weekOfMonth =
    Number.isFinite(rawWeekOfMonth) && rawWeekOfMonth >= 1
      ? Math.max(1, Math.min(4, Math.round(rawWeekOfMonth)))
      : Math.max(1, Math.min(4, (Math.floor((dayNumber - 1) / 7) % 4) + 1));
  const completedMonthCycleBySleep = Boolean(emp.completedMonthCycleBySleep);

  const healthLabel =
    health >= 80 ? '龙体康健' : health >= 60 ? '圣躬尚可' : health >= 40 ? '龙体微恙' : '圣躬危殆';
  const stressLabel =
    stress <= 25 ? '神清气爽' : stress <= 50 ? '勤政微劳' : stress <= 75 ? '心神倦怠' : '宵衣过劳';

  const rawTalents = emp.talents || {};
  const talents = {
    statecraft: clamp100(Math.round(Number(rawTalents.statecraft ?? 52))),
    learning: clamp100(Math.round(Number(rawTalents.learning ?? 58))),
    martial: clamp100(Math.round(Number(rawTalents.martial ?? 44))),
    mysticism: clamp100(Math.round(Number(rawTalents.mysticism ?? 28))),
  };

  const talentEntries = (AFTER_COURT_SCENES.talentsMeta || []).map(meta => ({
    key: meta.key,
    label: meta.label,
    shortLabel: meta.shortLabel,
    description: meta.description,
    value: talents[meta.key] ?? 50,
  }));

  const rawActs = Array.isArray(emp.activitiesDoneThisMonth) ? emp.activitiesDoneThisMonth : [];
  const visitCounts = {};
  const activitiesDoneThisMonth = rawActs.map((item, idx) => {
    if (typeof item === 'string') {
      visitCounts[item] = (visitCounts[item] || 0) + 1;
      const v = VP_VENUES_BY_ID[item];
      return {
        id: `act_view_${idx + 1}`,
        venueId: item,
        venueTitle: v?.title || '宫中燕居',
        summary: v ? `曾赴「${v.title}」` : '退朝游憩',
        turn: state.meta?.turn || 1,
        dayNumber,
        phase: dayPhase,
        phaseLabel: dayPhaseMeta.label,
      };
    }
    const vid = item?.venueId || '';
    if (vid) visitCounts[vid] = (visitCounts[vid] || 0) + 1;
    const pMeta = dayPhasesMap[item?.phase] || dayPhaseMeta;
    return {
      id: item?.id || `act_view_${idx + 1}`,
      venueId: vid,
      venueTitle: item?.venueTitle || '宫中燕居',
      summary: item?.summary || '退朝游憩',
      turn: item?.turn || state.meta?.turn || 1,
      dayNumber: item?.dayNumber || dayNumber,
      phase: item?.phase || dayPhase,
      phaseLabel: pMeta.label,
    };
  });

  const venues = (AFTER_COURT_SCENES.venues || []).map(v => {
    const cost = v.energyCost ?? 1;
    const count = visitCounts[v.id] || 0;
    return {
      id: v.id,
      title: v.title,
      shortTitle: v.shortTitle,
      subtitle: v.subtitle,
      sealGlyph: v.sealGlyph || (v.sealBadge ? String(v.sealBadge).slice(0, 1) : '宫'),
      sealBadge: v.sealBadge,
      poeticLine: v.poeticLine,
      description: v.description,
      backdropKey: v.backdropKey,
      preferredPhase: v.preferredPhase,
      preferredPhases: Array.isArray(v.preferredPhases) ? [...v.preferredPhases] : [v.preferredPhase].filter(Boolean),
      phaseTag: v.phaseTag,
      tags: Array.isArray(v.tags) ? [...v.tags] : [],
      energyCost: cost,
      canAfford: energy >= cost,
      visitedThisMonth: count > 0,
      visitCountThisMonth: count,
      selectablePartnerKind: v.selectablePartnerKind || null,
      pickerKind: v.pickerKind ?? v.selectablePartnerKind ?? null,
      partnerHint: v.partnerHint,
      primaryTalent: v.primaryTalent,
      primaryTalentLabel: v.primaryTalentLabel,
      effectPreview: v.effectPreview,
      defaultDeltas: { ...(v.defaultDeltas || {}) },
    };
  });

  const dayPhases = ['dawn_wake', 'morning_court', 'midday_rest', 'after_court', 'palace_night']
    .map(pid => dayPhasesMap[pid])
    .filter(Boolean)
    .map(p => ({ ...p }));

  const age = Math.max(12, Math.round(Number(emp.age ?? 18)));
  const mood = String(emp.mood || '沉稳');
  const moodNote = AFTER_COURT_SCENES.moodStates?.[mood] || '神色渊渟，喜怒不形于色';

  const rawMem = emp.npcMemories && typeof emp.npcMemories === 'object' ? emp.npcMemories : {};
  const npcMemories = structuredClone(rawMem);
  const rememberedNpcList = Object.values(npcMemories)
    .filter(m => m && typeof m === 'object' && m.name)
    .sort((a, b) => (b.lastDay || 0) - (a.lastDay || 0) || (b.lastTurn || 0) - (a.lastTurn || 0))
    .map(m => ({
      id: m.id,
      name: m.name,
      kind: m.kind || 'minister',
      title: m.title || '',
      impression: m.impression || '初晤留痕',
      trust: clamp100(Math.round(Number(m.trust ?? 50))),
      fear: clamp100(Math.round(Number(m.fear ?? 35))),
      bond: clamp100(Math.round(Number(m.bond ?? 40))),
      lastTopic: m.lastTopic || '',
      rememberedQuotes: Array.isArray(m.rememberedQuotes) ? [...m.rememberedQuotes] : [],
      secretKnown: m.secretKnown || '',
      lastTurn: m.lastTurn || 1,
      lastDay: m.lastDay || 1,
    }));

  const rawThreads = Array.isArray(emp.foreshadowThreads) ? emp.foreshadowThreads : [];
  const foreshadowThreads = rawThreads.map(t => ({
    id: t.id,
    title: t.title,
    sourceVenue: t.sourceVenue || '宫闱私晤',
    seedSummary: t.seedSummary || t.title,
    ownerName: t.ownerName || '宫中耳目',
    dueInDays: Math.max(0, Math.round(Number(t.dueInDays ?? 0))),
    severity: t.severity || 'medium',
    severityLabel: t.severity === 'high' ? '紧要暗线' : t.severity === 'low' ? '细微端倪' : '待发酵',
    resolved: Boolean(t.resolved),
    resolutionNote: t.resolutionNote || '',
    createdDay: t.createdDay || 1,
  }));
  const dueForeshadowCount = foreshadowThreads.filter(t => !t.resolved && t.dueInDays <= 1).length;

  const reputationTraits =
    Array.isArray(emp.reputationTraits) && emp.reputationTraits.length > 0
      ? [...emp.reputationTraits]
      : ['初登大宝'];
  const reputationTraitEntries = reputationTraits.map(label => ({
    label,
    hint: VP_TRAIT_RULES_MAP[label] || '朝野据此揣摩圣心',
  }));

  const dailyBrief =
    emp.dailyBrief && typeof emp.dailyBrief === 'object'
      ? { ...emp.dailyBrief }
      : {
          weather: '晨曦微寒 · 朔风卷瓦',
          breakfastNote: '尚膳监进红枣莲子粥、御制松仁酥与雨前龙井一盏。',
          servantWhisper: '王承恩低声禀报：昨夜东华门外待漏院灯火亮至四更，似有言官连夜修改弹章。',
          moodHint: '晨起神清，宜先定今日早朝主旨。',
        };

  const absentCourtStreak = Math.max(0, Math.round(Number(emp.absentCourtStreak) || 0));
  const haremDaysStreak = Math.max(0, Math.round(Number(emp.haremDaysStreak) || 0));
  const skipCourtToday = Boolean(emp.skipCourtToday);
  let lifestyleStyle = 'balanced';
  let lifestyleTagline = '劳逸兼济，张弛有度';
  let freedomStatusLabel = '励精图治';
  if (absentCourtStreak >= 4) {
    lifestyleStyle = 'wanli_recluse';
    lifestyleTagline = '屡日不御早朝，外朝尽付司礼监代批';
    freedomStatusLabel = '深居内宫 · 司礼代批';
  } else if (haremDaysStreak >= 3) {
    lifestyleStyle = 'harem_devotee';
    lifestyleTagline = '从此君王不早朝，春宵偏短枕边长';
    freedomStatusLabel = '春宵苦短 · 朝野议论';
  } else if (absentCourtStreak >= 2 || skipCourtToday || haremDaysStreak >= 2) {
    lifestyleStyle = 'leisurely';
    lifestyleTagline = '暂搁章奏闲看花，任凭百官待漏院议论';
    freedomStatusLabel = haremDaysStreak >= 2 ? '春宵苦短 · 朝野议论' : '略倦朝纲';
  } else if (activitiesDoneThisMonth.length >= 3) {
    lifestyleStyle = 'unfettered';
    lifestyleTagline = '不受成规拘束，理政燕居皆出随心';
    freedomStatusLabel = '率性无拘 · 闲适御极';
  }

  return Object.freeze({
    name: String(emp.name || '朱由检'),
    templeTitle: String(emp.templeTitle || ''),
    age,
    ageLabel: `圣龄 ${age} 岁`,
    health,
    healthLabel,
    energy,
    maxEnergy,
    stress,
    stressLabel,
    mood,
    moodNote,
    prestige,
    dread,
    dayNumber,
    dayLabel: `御极第 ${dayNumber} 日`,
    weekOfMonth,
    weekLabel: `第 ${weekOfMonth} 周`,
    completedMonthCycleBySleep,
    weeklyActions: weeklyLedger(state),
    meeting: emp.meeting ? { ...emp.meeting } : null,
    courtAttendance: emp.courtAttendance || null,
    dayPhase,
    dayPhaseLabel: dayPhaseMeta.label,
    dayPhaseShortLabel: dayPhaseMeta.shortLabel,
    dayPhaseAtmosphere: dayPhaseMeta.atmosphere,
    dayPhaseBackdropKey: dayPhaseMeta.backdropKey || 'bg_01_ink_map.jpg',
    dayPhases,
    talents,
    benefits: imperialBenefits(emp),
    talentEntries: eraTemplate(state.meta.scenarioId, talentEntries),
    personaTitle: String(emp.personaTitle || '勤政新君'),
    personaTagline: String(emp.personaTagline || '初登大宝，励精图治'),
    absentCourtStreak,
    haremDaysStreak,
    skipCourtToday,
    courtOpen: courtIsOpen(emp),
    lifestyleStyle,
    lifestyleTagline,
    freedomStatusLabel,
    reputationTraits,
    reputationTraitEntries,
    dailyBrief,
    dailyLog: Array.isArray(emp.dailyLog) ? [...emp.dailyLog] : [],
    npcMemories,
    pastAssignments: structuredClone(emp.pastAssignments || {}),
    rememberedNpcList,
    foreshadowThreads,
    dueForeshadowCount,
    sleepDream: emp.sleepDream ? structuredClone(emp.sleepDream) : null,
    activitiesDoneThisMonth,
    activeScene: emp.activeScene ? structuredClone(emp.activeScene) : null,
    aiConfig: emp.aiConfig
      ? structuredClone(emp.aiConfig)
      : {
          narrativeStyle: 'palace_romance',
          proseLength: 'standard',
          writerSelection: { provider: '', model: '', reasoningEffort: '' },
          logicSelection: { provider: '', model: '', reasoningEffort: '' },
          writerPreset: '',
          customAuthorNote: '',
          autoOpenHaremTheater: true,
        },
    venues: eraTemplate(state.meta.scenarioId, venues),
  });
}

function projectDiplomacyView(state) {
  const dip = state.diplomacy || {};
  const rawNodes = dip.worldNodes && typeof dip.worldNodes === 'object' ? dip.worldNodes : {};
  const worldNodes = {};
  let vassalCount = 0;
  let protectorateCount = 0;
  let atWarCount = 0;
  let discoveredCount = 0;
  let annualTributeSilver = 0;
  const atlas = state.campaign ? reignAtlas(state.meta.scenarioId, KUNYU_WORLD_MAP) : KUNYU_WORLD_MAP;
  for (const node of atlas.nodes || []) {
    const saved = rawNodes[node.id];
    const [defSphere, defSov, defDef] =
      node.layer === 'china' ? ['ming', 'ming_core', 70] : VP_DEFAULT_GEO[node.id] || ['independent', 'independent', 45];
    const defaultFog =
      node.layer === 'china' || VP_INITIAL_KNOWN.has(node.id)
        ? 'known'
        : VP_INITIAL_RUMORED.has(node.id)
          ? 'rumored'
          : 'fogged';
    const fogLevel = saved?.fogLevel || defaultFog;
    const defaultContact =
      node.layer === 'china' || node.id === 'joseon' || node.id === 'annam'
        ? 'ally'
        : node.id === 'ryukyu'
          ? 'embassy'
          : node.id === 'luzon' || node.id === 'malacca' || node.id === 'japan'
            ? 'trade'
            : node.id === 'americas'
              ? 'unknown'
              : 'heard';
    const sovereignty = saved?.sovereignty || defSov;
    const sphere = saved?.sphere || (sovereignty === 'ming_vassal' || sovereignty === 'ming_protectorate' ? 'ming' : defSphere);
    const warState = saved?.warState || 'peace';
    const pot = Math.max(40000, Number(node.tradeSilverPotential || 120000));
    const tributeSilver =
      sovereignty === 'ming_vassal'
        ? Math.round(pot * 0.28)
        : sovereignty === 'ming_protectorate'
          ? Math.round(pot * 0.52)
          : 0;
    if (node.layer === 'world') {
      if (fogLevel === 'known') discoveredCount += 1;
      if (sovereignty === 'ming_vassal') vassalCount += 1;
      if (sovereignty === 'ming_protectorate') protectorateCount += 1;
      if (warState === 'at_war') atWarCount += 1;
      annualTributeSilver += tributeSilver;
    }
    worldNodes[node.id] = {
      sprite: envoyPortrait(node.id),
      attitude: Math.max(-100, Math.min(100, Math.round(Number(saved?.attitude ?? node.defaultAttitude ?? 0)))),
      contactLevel: saved?.contactLevel || defaultContact,
      tradeActive:
        saved?.tradeActive !== undefined
          ? Boolean(saved.tradeActive)
          : node.layer === 'china' || node.id === 'joseon' || node.id === 'ryukyu' || (node.id === 'luzon' && dip.seaBanPolicy === 'licensed_trade'),
      sphere,
      sovereignty,
      defenseStrength: Math.max(5, Math.min(100, Math.round(Number(saved?.defenseStrength ?? defDef)))),
      warState,
      campaignProgress: Math.max(0, Math.min(100, Math.round(Number(saved?.campaignProgress ?? 0)))),
      fogLevel,
      tributeSilver,
      pactMonths: saved?.pactMonths || 0,
      expectedReturns: node.layer === 'world' && fogLevel === 'known' ? {
        trade: computeExpeditionProfit(node, 'trade', dip.seaBanPolicy),
        ally: computeExpeditionProfit(node, 'ally', dip.seaBanPolicy),
        explore: computeExpeditionProfit(node, 'explore', dip.seaBanPolicy),
      } : null,
      lastLetter: saved?.lastLetter || '',
      lastReturn: saved?.lastReturn || null,
      lastActionSummary: saved?.lastActionSummary || eraTemplate(state.meta.scenarioId, node.poeticNote) || '远邦通使待定',
    };
  }
  const { worldNodes: _rawWorldNodes, expeditions: rawExpeditions, ...dipRest } = dip;
  const expeditions = Array.isArray(rawExpeditions) ? structuredClone(rawExpeditions) : [];
  return {
    ...structuredClone(dipRest),
    worldNodes,
    missionTerms: MISSION_META,
    expeditions,
    empireSphereStats: {
      vassalCount,
      protectorateCount,
      atWarCount,
      discoveredCount,
      annualTributeSilver,
    },
    aidFront: state.meta.scenarioId === 'song_1140' ? '京西' : state.meta.scenarioId === 'ming_1582' ? '蓟镇' : state.meta.scenarioId === 'ming_1542_jiajing' ? '浙江海防' : '辽东',
    kunyuWorldMap: atlas,
  };
}

function projectHaremView(state, compact) {
  const rawHarem = state.harem || {};
  const rawConsorts = rawHarem.consorts && typeof rawHarem.consorts === 'object' ? rawHarem.consorts : {};
  const consorts = {};
  const portraits = palacePortraits(state);
  for (const [id, c] of Object.entries(rawConsorts)) {
    if (!c || typeof c !== 'object') continue;
    const rankId = String(c.rankId || 'concubine');
    const memories = Array.isArray(c.bedchamberMemories)
      ? c.bedchamberMemories
          .slice(-12)
          .map(m => (typeof m === 'string' ? m : structuredClone(m)))
      : [];
    // Intentionally omit private/secret internal fields (e.g. secretPlot, hiddenAgenda) if present
    consorts[id] = {
      id: c.id || id,
      personaId: c.personaId || c.id || id,
      name: String(c.name || id),
      title: String(c.title || '嫔御'),
      rankId,
      rankTitle: String(c.rankTitle || c.title || '嫔御'),
      clanId: c.clanId || null,
      clanName: c.clanName || null,
      linkedToExistingClan: Boolean(c.linkedToExistingClan),
      ...(c.familyNews && { familyNews: { ...c.familyNews } }),
      favor: clamp100(Math.round(Number(c.favor ?? 60))),
      intimacy: clamp100(Math.round(Number(c.intimacy ?? 40))),
      jealousy: clamp100(Math.round(Number(c.jealousy ?? 15))),
      health: clamp100(Math.round(Number(c.health ?? 84))),
      scheming: clamp100(Math.round(Number(c.scheming ?? 35))),
      pregnancyMonths: Math.max(0, Math.min(10, Math.round(Number(c.pregnancyMonths ?? 0)))),
      personaArchetype: String(c.personaArchetype || 'gentle_noble'),
      spriteKey: portraits[id],
      personality: c.personality ? String(c.personality) : '',
      bio: c.bio ? String(c.bio) : '',
      confined: Boolean(c.inColdPalace ?? c.confined),
      inColdPalace: Boolean(c.inColdPalace ?? c.confined),
      bedchamberMemories: memories,
      evening: palaceNightView(state, c, compact),
    };
  }
  const recentChamberEvents = Array.isArray(rawHarem.recentChamberEvents)
    ? structuredClone(rawHarem.recentChamberEvents.slice(-12))
    : [];
  return {
    consorts,
    heirs: Array.isArray(rawHarem.heirs) ? structuredClone(rawHarem.heirs) : [],
    clanPopulation: Math.max(0, Math.round(Number(rawHarem.clanPopulation ?? 85000))),
    annualClanStipendLoad: Math.max(0, Math.round(Number(rawHarem.annualClanStipendLoad ?? 420000))),
    recentChamberEvents,
  };
}

export function projectPlayerView(state, balanceConfig, { latestOnly = false } = {}) {
  state = resumeReign(state);
  const fiscalCfg = balanceConfig.fiscal;
  const whisperThreshold = balanceConfig.court?.secretWhisperAuditThreshold ?? 0.38;
  const seed = state.meta.seed;
  const turn = state.meta.turn;
  const corruption = state.fiscal.corruptionIndex;
  const auditCoverage = clamp01(state.espionage.auditCoverage);

  // Dual Ledger Projection: Ministry of Revenue whitewashes deficits when corruption is high and audit is low
  const lieRatio = fiscalCfg.lieSlope * (corruption / 100) * (1 - fiscalCfg.auditEffectiveness * auditCoverage);
  const treasuryReported = Math.round(state.fiscal.treasuryTrue * (1 + lieRatio));
  const auditRevealed = auditCoverage >= 0.5;

  const officeTitleMap = VP_OFFICE_TITLE_MAP;
  const factionNameMap = VP_FACTION_NAME_MAP;

  // Sanitize ministers: hide true loyalty/ambition unless espionage has investigated them
  const hooks = state.espionage.hooks || {};
  const visibleMinisters = {};
  for (const [id, m] of Object.entries(state.court.ministers || {})) {
    const investigated = Boolean(hooks[id]?.investigated);
    visibleMinisters[id] = {
      id: m.id,
      personaId: m.personaId || m.id || id,
      name: m.name,
      officeId: m.officeId || null,
      officeTitle: m.postTitle && m.officeId === m.originalOffice ? m.postTitle : m.officeId ? officeTitleMap[m.officeId] || m.officeId : (m.reserveTitle || '闲住勋戚'),
      factionId: m.factionId,
      factionName: state.court.factions[m.factionId]?.name || factionNameMap[m.factionId] || m.factionId,
      clanId: m.clanId || null,
      governance: m.governance,
      prestige: m.prestige,
      blackmailed: Boolean(m.blackmailed),
      disgraced: Boolean(m.disgraced),
      imprisoned: Boolean(m.imprisoned),
      bio: m.bio || '',
      spriteKey: courtPortrait(id, m.spriteKey),
      integrityPerceived: investigated
        ? m.integrity
        : projectRumorRange(m.integrity, {
            seed,
            turn,
            key: `min_int:${id}`,
            corruptionIndex: corruption,
            intelCoverage: auditCoverage,
            config: fiscalCfg,
            min: 0,
            max: 100,
          }),
      loyaltyKnown: investigated ? m.loyalty : null,
      hookStrength: hooks[id]?.strength || 'none',
      hookConsumed: Boolean(hooks[id]?.consumed),
    };
  }

  // Filter secret whispers on pending memorials unless Jinyiwei audit is high enough or author is hooked
  const visibleMemorials = (state.court.pendingMemorials || []).map(mem => {
    const authorHooked = mem.authorId && Boolean(hooks[mem.authorId]?.investigated);
    const showWhisper = auditCoverage >= whisperThreshold || authorHooked;
    return {
      ...structuredClone(mem),
      secretWhisper: showWhisper
        ? mem.secretWhisper ||
          (authorHooked
            ? '厂卫密夹签：该臣底牌已入北镇抚司黑档，所奏未敢欺瞒。'
            : '六科风闻夹签：此疏牵涉部院钱粮考成，宜察各党利害。')
        : null,
      whisperLocked: !showWhisper,
    };
  });

  const psiEstimate = projectRumorRange(state.strata.psi, {
    seed,
    turn,
    key: 'strata_psi',
    corruptionIndex: corruption,
    intelCoverage: auditCoverage,
    config: fiscalCfg,
    min: 0,
    max: 100,
  });
  const psiCenter = Math.round((psiEstimate.low + psiEstimate.high) / 2);
  const realmMorale = clamp100(100 - psiCenter);

  const corruptionPerceived = projectRumorRange(corruption, {
    seed,
    turn,
    key: 'corruption_idx',
    corruptionIndex: corruption,
    intelCoverage: auditCoverage,
    config: fiscalCfg,
    min: 0,
    max: 100,
  });
  const corruptionCenter = Math.round((corruptionPerceived.low + corruptionPerceived.high) / 2);

  const visibleFacts = (state.chronicle.turnFacts || []).filter(
    f => f.visibility !== VISIBILITY_LEVELS.HIDDEN
  );

  // Older saves also kept private character attributes in public appointment events.
  const entries = structuredClone(latestOnly ? state.chronicle.entries.slice(-1) : state.chronicle.entries);
  const publicFacts = structuredClone(visibleFacts);
  function hidePrivateTraits(facts) {
    for (const { type, payload } of facts || []) {
      if (!payload) continue;
      if (type === 'EXAM_MINISTER_RECRUITED') {
        delete payload.loyalty;
        delete payload.integrity;
        delete payload.ambition;
      }
      if (type === 'CONSORT_INDUCTED') delete payload.scheming;
    }
  }
  hidePrivateTraits(publicFacts);
  for (const entry of entries) hidePrivateTraits(entry.highlights);

  const audienceLines = structuredClone(state.chronicle.audienceLines || []);
  const activeDebate = structuredClone(state.chronicle.activeDebate || null);
  const activeMinisters = Object.values(visibleMinisters).filter(m => m.officeId);

  const latestDecreeOutcome = structuredClone(state.chronicle.latestDecreeOutcome || null);
  const latestGazette = structuredClone(state.chronicle.latestGazette || null);
  const latestVerdict = structuredClone(state.chronicle.latestVerdict || null);
  const monthlyEnc = state.chronicle.monthlyEncounterState;
  const encUsed = monthlyEnc && monthlyEnc.turn === turn ? monthlyEnc.count : 0;
  const encounterQuota = Object.freeze({
    used: encUsed,
    max: 2,
    remaining: Math.max(0, 2 - encUsed),
  });

  // Compute crisp zero-English urgent briefing for 01 Ink Map bottom banner
  const garrisonsList = Object.values(state.military.garrisons || {});
  const criticalGarrisons = garrisonsList.filter(g => g.arrearsMonths >= 3 || g.supplyDays < 20)
    .sort((a, b) => a.supplyDays - b.supplyDays);
  const urgentEmergent = visibleMemorials.find(m => m.emergent && m.urgency === 'urgent');
  const vagrantPop = state.strata.groups?.vagrant?.population ?? 0;
  const arrears = state.fiscal.arrearsSilver ?? 0;

  let urgentBriefing;
  if (urgentEmergent) {
    const restCount = visibleMemorials.length - 1;
    urgentBriefing =
      restCount > 0
        ? `急报：御案新呈突发奇奏${urgentEmergent.title}，另有 ${restCount} 折候旨批红`
        : `急报：御案新呈突发奇奏${urgentEmergent.title}，速往批红裁夺`;
  } else if (criticalGarrisons.length > 0) {
    const cg = criticalGarrisons[0];
    urgentBriefing = `急报：${cg.name}欠饷 ${cg.arrearsMonths} 月、存粮 ${cg.supplyDays} 日，案头尚有 ${visibleMemorials.length} 道章奏待批`;
  } else if (realmMorale <= 38) {
    urgentBriefing = `急报：四境民心跌至 ${realmMorale}、流民 ${vagrantPop} 户，宜减赋开仓招抚以安天下`;
  } else if (visibleMemorials.length > 0) {
    urgentBriefing =
      arrears > 0
        ? `急报：案头尚有 ${visibleMemorials.length} 道急奏待批 · 边军积欠 ${(arrears / 10000).toFixed(1)} 万两`
        : `急报：案头尚有 ${visibleMemorials.length} 道章奏候旨批红 · 可择机微服听风`;
  } else {
    urgentBriefing = `邸报：案头清肃，四境民心 ${realmMorale} · 可微服听风寻访奇遇或推进下月结算`;
  }

  // Compute 3 clear, zero-English-jargon playable dynasty goals with live progress
  const arrearsDone = arrears === 0 && criticalGarrisons.length === 0;
  const arrearsProgress = arrearsDone
    ? 100
    : clamp100(
        Math.round(
          Math.max(0, 1 - arrears / 450000) * 70 +
            Math.max(0, 1 - criticalGarrisons.length / Math.max(1, garrisonsList.length)) * 30
        )
      );

  const kaochengNode = getReformStatus(state.fiscal.reforms, 'kaocheng');
  const reformIds = new Set(Object.keys(state.fiscal.reforms || {}).map(normalizeCanonicalId));
  const unlockedReformsCount = [...reformIds].filter(id => getReformStatus(state.fiscal.reforms, id).unlocked).length;
  const supervision = resolveReformNode(state, 'kaocheng').shortName;
  const cleanScore = clamp100(100 - corruptionCenter);
  const reformDone = Boolean(kaochengNode.unlocked) && corruptionCenter <= 45;
  const reformProgress = reformDone
    ? 100
    : clamp100(
        Math.round(
          (kaochengNode.unlocked ? 50 : Math.round((kaochengNode.progress || 0) * 0.5)) +
            Math.min(50, Math.round((cleanScore / 55) * 50))
        )
      );

  const realmDone = realmMorale >= 65 && vagrantPop <= 600;
  const realmProgress = realmDone
    ? 100
    : clamp100(
        Math.round(
          Math.min(60, Math.round((realmMorale / 65) * 60)) +
            Math.min(40, Math.round(Math.max(0, 1 - Math.max(0, vagrantPop - 600) / 800) * 40))
        )
      );

  const arrearsNote = arrearsDone
    ? '九边积欠已清，三军饱腾'
    : `积欠余 ${(arrears / 10000).toFixed(1)}万两 · 危急边镇 ${criticalGarrisons.length} 处`;
  const reformNote = reformDone
    ? `已行新政 ${unlockedReformsCount} 项 · 吏治清明`
    : kaochengNode.unlocked
      ? `${supervision}已立 · 吏治清廉度 ${cleanScore}/55`
      : `${supervision}进度 ${kaochengNode.progress || 0}% · 吏治清廉度 ${cleanScore}`;
  const realmNote = realmDone
    ? '四海安堵，流民归农，天命所归'
    : `当前民心 ${realmMorale}/65 · 流民 ${vagrantPop} 户`;

  const dynastyGoals = [
    {
      id: 'goal_clear_arrears',
      title: '清偿九边积欠',
      progress: arrearsProgress,
      done: arrearsDone,
      completed: arrearsDone,
      progressText: arrearsNote,
      status: arrearsNote,
      statusNote: arrearsNote,
      targetScreen: '09_nine_garrisons_war_scroll',
    },
    {
      id: 'goal_reform_and_clean',
      title: reformDone ? '红梅新政大成' : supervision + '肃贪',
      progress: reformProgress,
      done: reformDone,
      completed: reformDone,
      progressText: reformNote,
      status: reformNote,
      statusNote: reformNote,
      targetScreen: '05_plum_tree_fiscal_abacus',
    },
    {
      id: 'goal_pacify_realm',
      title: '安抚四海民心',
      progress: realmProgress,
      done: realmDone,
      completed: realmDone,
      progressText: realmNote,
      status: realmNote,
      statusNote: realmNote,
      targetScreen: '10_veritable_record_armillary',
    },
  ];

  return Object.freeze({
    meta: { ...state.meta },
    ...(state.campaign && { chapter: campaignView(state, treasuryReported) }),
    calendar: { ...state.calendar },
    emperor: structuredClone(state.emperor),
    emperorView: projectEmperorView(state),
    frameworkMeta: {
      ...eraTemplate(state.meta.scenarioId, MING_FRAMEWORK),
      reforms: MING_FRAMEWORK.reforms.map(item => {
        const node = resolveReformNode(state, item.id);
        return { ...item, name: node.name, prereqs: node.parentIds };
      }),
    },
    debateTopics: reignTopics(state.meta.scenarioId, MEMORIAL_CATALOG.debateTopics),
    ...(!latestOnly && { shortlists: {
      exam: selectionRoster(state, 'exam').map(item => item.publicProfile),
      palace: selectionRoster(state, 'palace').map(item => item.publicProfile),
    } }),
    mapView: {
      viewBox: MING_MACRO_MAP.viewBox,
      rivers: MING_MACRO_MAP.rivers,
      mountainRanges: MING_MACRO_MAP.mountainRanges,
      canalIntegrity: state.military.canalIntegrity,
      regions: reignRegions(state.meta.scenarioId, projectMacroMapRegions(state, psiCenter)),
    },
    fiscalView: {
      treasuryReported,
      treasuryAuditedEstimate: auditRevealed
        ? state.fiscal.treasuryTrue
        : projectRumorRange(state.fiscal.treasuryTrue, {
            seed,
            turn,
            key: 'treasury_true',
            corruptionIndex: corruption,
            intelCoverage: auditCoverage,
            config: fiscalCfg,
          }),
      innerTreasury: state.fiscal.innerTreasury,
      arrearsReported: state.fiscal.arrearsSilver,
      lastRelief: state.fiscal.lastRelief ? { ...state.fiscal.lastRelief } : null,
      granaryReported: Math.round(state.fiscal.granaryTrue * (1 + lieRatio * 0.5)),
      corruptionPerceived,
      levers: { ...state.fiscal.levers },
      budgetInputs: budgetInputs(state, balanceConfig),
      reforms: structuredClone(state.fiscal.reforms),
      ...(!latestOnly && { policyTechTree: {
        nodes: structuredClone(POLICY_TECH_TREE.nodes.map(node => resolveReformNode(state, node.id))),
      } }),
      customReformNodes: structuredClone(state.fiscal.customReformNodes || []),
      reformLaunchCost: fiscalCfg.reformLaunchSilverCost,
      reformPrices: reformPrices(state, balanceConfig),
    },
    courtView: {
      plans: courtPlans(state, balanceConfig),
      governanceMode: state.court.governanceMode || 'personal',
      delegationHistory: structuredClone(state.court.delegationHistory || []),
      delegatedMonths: Number(state.court.delegatedMonths || 0),
      cabinetVsEunuchBalance: state.court.cabinetVsEunuchBalance,
      offices: { ...state.court.offices },
      factions: structuredClone(state.court.factions),
      ministers: visibleMinisters,
      pendingMemorials: visibleMemorials,
      queuedEdicts: structuredClone(state.court.queuedEdicts),
      activeDebate,
      morningCourtLog: Array.isArray(activeDebate?.history)
        ? structuredClone(activeDebate.history)
        : [],
    },
    strataView: {
      psiEstimate,
      groups: structuredClone(state.strata.groups),
      clout: structuredClone(state.strata.clout || {}),
    },
    espionageView: {
      agentsTotal: state.espionage.agentsTotal,
      agentsActive: state.espionage.agentsActive,
      auditCoverage,
      missions: structuredClone(state.espionage.missions),
      hooks: structuredClone(hooks),
      seizure: {
        strong: fiscalCfg.confiscateStrongHookSilver, weak: fiscalCfg.confiscateWeakHookSilver,
        corruptionDrop: fiscalCfg.confiscateCorruptionDrop,
      },
    },
    militaryView: (() => {
      const mil = structuredClone(state.military || {});

      const garrisons = mil.garrisons && typeof mil.garrisons === 'object' ? mil.garrisons : {};
      for (const [gid, g] of Object.entries(garrisons)) {
        if (!g || typeof g !== 'object') continue;
        const combat = combatForecast(g, state.meta.turn);
        g.scoutBonus = combat.scoutBonus;
        g.training = combat.training;
        g.equipmentLevel = combat.equipLvl;
        g.enemyPressure = combat.enemyPressure;
        g.front = { ...frontStatus(state, gid), combat };
        g.front.scoutWindow = Boolean(g.scoutBonus && !g.front.block && g.front.suggestedOrder === 'scout');
        g.front.plans = previewPositions(g, mil.courierQueue || []);
      }
      mil.garrisons = garrisons;
      return mil;
    })(),
    diplomacyView: projectDiplomacyView(state),
    haremView: projectHaremView(state, latestOnly),
    chronicleView: {
      ...(!latestOnly && { journal: structuredClone(state.chronicle.journal || []) }),
      entries,
      visibleFacts: publicFacts,
      audienceLines,
      latestDecreeOutcome,
      latestGazette,
      latestVerdict,
      encounterQuota,
    },
    latestDecreeOutcome,
    latestGazette,
    latestVerdict,
    urgentBriefing,
    dynastyGoals: eraTemplate(state.meta.scenarioId, dynastyGoals),
    encounterQuota,
    stageView: {
      castNames: activeMinisters.slice(0, 6).map(m => m.name),
      lines: audienceLines,
    },
  });
}
