/**
 * Layer 3 AI Bridge Ports & Deterministic Classical Dual-Engine Fallback
 * Powers:
 * 1. Scoped Information-Fog StateDigests (with Clan & Chronicle Memory)
 * 2. Dual-Engine Imperial Edict Semantic Parser (16+ StateOp verbs)
 * 3. Open-Ended Imperial Freeform Edict Mandate-Twist Director (`resolveFreeformEdictWithTwist`)
 * 4. Monthly Emergent Drama Director & Gazette Compiler (`generateEmergentMonthlyMemorial`, `buildMonthlyGazette`)
 * 5. Active Incognito / Random Encounter Generator (`generateRandomEncounter`)
 * 6. Golden Hall Three-Minister Live Court Debate (`generateCourtDebate`)
 * 7. Warm Pavilion / Kunning Palace Persona Audience with Actionable Secret Counsel (`generateAudienceResponse`)
 * 8. Royal Historian Month-End Veritable Record Appraisal (`generateHistorianPolish`)
 */

export function buildScopedStateDigest(
  perceivedView,
  { viewerRole = 'emperor', ministerId = null, consortId = null } = {}
) {
  const cal = perceivedView.calendar;
  const fis = perceivedView.fiscalView;
  const latestChronicle = perceivedView.chronicleView?.entries?.at(-1);
  const recentProse = latestChronicle?.literaryProse || '';

  const baseDigest = {
    era: `${cal.dynastyName}·${cal.eraName}${cal.eraYear}年${cal.month}月（${cal.season}）`,
    treasuryReported: fis.treasuryReported,
    arrearsReported: fis.arrearsReported,
    granaryReported: fis.granaryReported,
    psiRange: perceivedView.strataView.psiEstimate,
    seaBanPolicy: perceivedView.diplomacyView.seaBanPolicy,
    recentCourtAnnals: recentProse,
  };

  if (viewerRole === 'emperor') {
    return Object.freeze({
      ...baseDigest,
      innerTreasury: fis.innerTreasury,
      treasuryAuditedEstimate: fis.treasuryAuditedEstimate,
      activeAgents: `${perceivedView.espionageView.agentsActive}/${perceivedView.espionageView.agentsTotal}`,
    });
  }

  if (viewerRole === 'consort' && consortId) {
    const consort = perceivedView.haremView.consorts?.[consortId] || null;
    const kinMinisters = Object.values(perceivedView.courtView.ministers || {}).filter(
      m => consort?.clanId && m.clanId === consort.clanId
    );
    const kinDisgraced = kinMinisters.some(m => m.disgraced);
    return Object.freeze({
      ...baseDigest,
      viewerConsortId: consortId,
      consortName: consort?.name || '',
      consortTitle: consort?.title || '',
      favor: consort?.favor ?? 50,
      clanKinNames: kinMinisters.filter(k => !kinDisgraced || k.disgraced).map(k => k.name),
      clanKinDisgraced: kinDisgraced,
    });
  }

  const minister = ministerId ? perceivedView.courtView.ministers?.[ministerId] : null;
  return Object.freeze({
    ...baseDigest,
    viewerMinisterId: ministerId,
    ministerName: minister?.name || '',
    officeTitle: minister?.officeTitle || '',
    factionName: minister?.factionName || '',
    isUnderSecretBlackmail: Boolean(minister?.blackmailed),
  });
}
