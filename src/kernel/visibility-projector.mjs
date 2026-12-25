import { SeededRng } from './rng.mjs';
import { clamp01 } from './invariants.mjs';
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

  // Deterministic per-turn seeded jitter so refreshing the view within the same turn never flickers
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

export function projectPlayerView(state, balanceConfig) {
  const fiscalCfg = balanceConfig.fiscal;
  const seed = state.meta.seed;
  const turn = state.meta.turn;
  const corruption = state.fiscal.corruptionIndex;
  const auditCoverage = clamp01(state.espionage.auditCoverage);

  // Dual Ledger Projection: Ministry of Revenue whitewashes deficits when corruption is high and audit is low
  const lieRatio = fiscalCfg.lieSlope * (corruption / 100) * (1 - fiscalCfg.auditEffectiveness * auditCoverage);
  const treasuryReported = Math.round(state.fiscal.treasuryTrue * (1 + lieRatio));
  const auditRevealed = auditCoverage >= 0.5;

  // Sanitize ministers: hide true loyalty/ambition unless espionage has investigated them
  const hooks = state.espionage.hooks || {};
  const visibleMinisters = {};
  for (const [id, m] of Object.entries(state.court.ministers || {})) {
    const investigated = Boolean(hooks[id]?.investigated);
    visibleMinisters[id] = {
      id: m.id,
      name: m.name,
      officeId: m.officeId || null,
      factionId: m.factionId,
      governance: m.governance,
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
    };
  }

  // Filter chronicle facts to only those visible to the Emperor (exclude 'hidden' unexposed plots)
  const visibleFacts = (state.chronicle.turnFacts || []).filter(
    f => f.visibility !== VISIBILITY_LEVELS.HIDDEN
  );

  return Object.freeze({
    meta: { ...state.meta },
    calendar: { ...state.calendar },
    emperor: { ...state.emperor },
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
      granaryReported: Math.round(state.fiscal.granaryTrue * (1 + lieRatio * 0.5)),
      levers: { ...state.fiscal.levers },
      reforms: structuredClone(state.fiscal.reforms),
    },
    courtView: {
      cabinetVsEunuchBalance: state.court.cabinetVsEunuchBalance,
      offices: { ...state.court.offices },
      ministers: visibleMinisters,
      pendingMemorials: structuredClone(state.court.pendingMemorials),
      queuedEdicts: structuredClone(state.court.queuedEdicts),
    },
    strataView: {
      psiEstimate: projectRumorRange(state.strata.psi, {
        seed,
        turn,
        key: 'strata_psi',
        corruptionIndex: corruption,
        intelCoverage: auditCoverage,
        config: fiscalCfg,
      }),
      groups: structuredClone(state.strata.groups),
    },
    espionageView: {
      agentsTotal: state.espionage.agentsTotal,
      agentsActive: state.espionage.agentsActive,
      auditCoverage,
      hooks: structuredClone(hooks),
    },
    militaryView: structuredClone(state.military),
    diplomacyView: structuredClone(state.diplomacy),
    haremView: structuredClone(state.harem),
    chronicleView: {
      entries: structuredClone(state.chronicle.entries),
      visibleFacts: structuredClone(visibleFacts),
    },
  });
}
