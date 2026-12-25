import { MING_FRAMEWORK, MING_MACRO_MAP, MEMORIAL_CATALOG } from '../data/index.mjs';
import { SeededRng } from './rng.mjs';
import { clamp01, clamp100 } from './invariants.mjs';
import { VISIBILITY_LEVELS } from './contracts.mjs';

/**
 * Layer 1 Information Fog & Rumor-Interval Projector
 * Pure deterministic function: TruthState -> PerceivedView (Read-only DTO for UI & Public Prompts).
 * Secrets stay inside TruthState; UI NEVER receives raw hidden values unless audited by Jinyiwei.
 */

export function projectRumorRange(trueValue, { seed, turn, key, corruptionIndex, intelCoverage, config }) {
  const baseWidth = config.rumorBaseHalfWidthRatio;
  const precisionGain = config.intelPrecisionGain;
  const effectiveIntel = clamp01(intelCoverage);
  const halfWidthRatio = baseWidth * (1 + corruptionIndex / 100) * (1 - precisionGain * effectiveIntel);

  const rng = new SeededRng(seed).fork(`fog:${turn}:${key}`);
  const centerBiasRatio = (rng.nextFloat() * 2 - 1) * (halfWidthRatio * 0.4);
  const center = Math.max(0, trueValue * (1 + centerBiasRatio));
  const half = Math.max(1, center * halfWidthRatio);

  return Object.freeze({
    low: Math.max(0, Math.round(center - half)),
    high: Math.max(0, Math.round(center + half)),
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

export function projectPlayerView(state, balanceConfig) {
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

  const officeTitleMap = Object.fromEntries(MING_FRAMEWORK.offices.map(o => [o.id, o.title]));
  const factionNameMap = Object.fromEntries(MING_FRAMEWORK.factions.map(f => [f.id, f.name]));

  // Sanitize ministers: hide true loyalty/ambition unless espionage has investigated them
  const hooks = state.espionage.hooks || {};
  const visibleMinisters = {};
  for (const [id, m] of Object.entries(state.court.ministers || {})) {
    const investigated = Boolean(hooks[id]?.investigated);
    visibleMinisters[id] = {
      id: m.id,
      name: m.name,
      officeId: m.officeId || null,
      officeTitle: m.officeId ? officeTitleMap[m.officeId] || m.officeId : '闲住勋戚',
      factionId: m.factionId,
      factionName: factionNameMap[m.factionId] || m.factionId,
      clanId: m.clanId || null,
      governance: m.governance,
      prestige: m.prestige,
      blackmailed: Boolean(m.blackmailed),
      bio: m.bio || '',
      integrityPerceived: investigated
        ? m.integrity
        : projectRumorRange(m.integrity, {
            seed,
            turn,
            key: `min_int:${id}`,
            corruptionIndex: corruption,
            intelCoverage: auditCoverage,
            config: fiscalCfg,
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
  });
  const psiCenter = Math.round((psiEstimate.low + psiEstimate.high) / 2);

  const visibleFacts = (state.chronicle.turnFacts || []).filter(
    f => f.visibility !== VISIBILITY_LEVELS.HIDDEN
  );

  const audienceLines = structuredClone(state.chronicle.audienceLines || []);
  const activeDebate = structuredClone(state.chronicle.activeDebate || null);
  const activeMinisters = Object.values(visibleMinisters).filter(m => m.officeId);

  return Object.freeze({
    meta: { ...state.meta },
    calendar: { ...state.calendar },
    emperor: { ...state.emperor },
    frameworkMeta: MING_FRAMEWORK,
    debateTopics: MEMORIAL_CATALOG.debateTopics,
    mapView: {
      viewBox: MING_MACRO_MAP.viewBox,
      rivers: MING_MACRO_MAP.rivers,
      mountainRanges: MING_MACRO_MAP.mountainRanges,
      canalIntegrity: state.military.canalIntegrity,
      regions: projectMacroMapRegions(state, psiCenter),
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
      granaryReported: Math.round(state.fiscal.granaryTrue * (1 + lieRatio * 0.5)),
      corruptionPerceived: projectRumorRange(corruption, {
        seed,
        turn,
        key: 'corruption_idx',
        corruptionIndex: corruption,
        intelCoverage: auditCoverage,
        config: fiscalCfg,
      }),
      levers: { ...state.fiscal.levers },
      reforms: structuredClone(state.fiscal.reforms),
      reformLaunchCost: fiscalCfg.reformLaunchSilverCost,
    },
    courtView: {
      cabinetVsEunuchBalance: state.court.cabinetVsEunuchBalance,
      offices: { ...state.court.offices },
      factions: structuredClone(state.court.factions),
      ministers: visibleMinisters,
      pendingMemorials: visibleMemorials,
      queuedEdicts: structuredClone(state.court.queuedEdicts),
      activeDebate,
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
    },
    militaryView: structuredClone(state.military),
    diplomacyView: structuredClone(state.diplomacy),
    haremView: structuredClone(state.harem),
    chronicleView: {
      entries: structuredClone(state.chronicle.entries),
      visibleFacts: structuredClone(visibleFacts),
      audienceLines,
    },
    stageView: {
      castNames: activeMinisters.slice(0, 6).map(m => m.name),
      lines: audienceLines,
    },
  });
}
