/**
 * Layer 3 AI Bridge Ports & Deterministic Offline Fallback
 * LLMs NEVER mutate WorldState directly — they consume scoped StateDigests
 * and return candidate StateOp[] validated by Layer 1 CommandBus.
 */

export function buildScopedStateDigest(perceivedView, { viewerRole = 'emperor', ministerId = null } = {}) {
  const cal = perceivedView.calendar;
  const fis = perceivedView.fiscalView;
  const baseDigest = {
    era: `${cal.dynastyName}·${cal.eraName}${cal.eraYear}年${cal.month}月（${cal.season}）`,
    treasuryReported: fis.treasuryReported,
    granaryReported: fis.granaryReported,
    psiRange: perceivedView.strataView.psiEstimate,
  };

  if (viewerRole === 'emperor') {
    return Object.freeze({
      ...baseDigest,
      innerTreasury: fis.innerTreasury,
      treasuryAuditedEstimate: fis.treasuryAuditedEstimate,
      activeAgents: `${perceivedView.espionageView.agentsActive}/${perceivedView.espionageView.agentsTotal}`,
    });
  }

  // Minister-scoped view: ministers NEVER see the Emperor's secret innerTreasury or Jinyiwei secret hooks!
  return Object.freeze({
    ...baseDigest,
    viewerMinisterId: ministerId,
  });
}

/**
 * Deterministic keyword fallback interpreter when playing offline or with Mock provider.
 */
export function interpretFreeformEdictOffline(text, perceivedView) {
  const raw = String(text || '').trim();
  const proposedOps = [];

  if (/暗查|密查|锦衣卫|镇抚司/.test(raw)) {
    for (const m of Object.values(perceivedView.courtView.ministers)) {
      if (raw.includes(m.name)) {
        proposedOps.push({ type: 'DISPATCH_JINYIWEI_INVESTIGATION', targetMinisterId: m.id });
      }
    }
  }
  if (/减税|轻徭薄赋/.test(raw)) {
    proposedOps.push({
      type: 'ADJUST_FISCAL_LEVER',
      lever: 'landTaxRate',
      value: Math.max(10, perceivedView.fiscalView.levers.landTaxRate - 10),
    });
  }
  if (/加派|加税|催科/.test(raw)) {
    proposedOps.push({
      type: 'ADJUST_FISCAL_LEVER',
      lever: 'landTaxRate',
      value: Math.min(90, perceivedView.fiscalView.levers.landTaxRate + 10),
    });
  }

  return proposedOps;
}
