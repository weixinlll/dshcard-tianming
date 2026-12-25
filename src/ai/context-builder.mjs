/**
 * Layer 3 Unified AI World Context Builder (`src/ai/context-builder.mjs`)
 * Single source of truth for assembling structured, information-fog-safe dynasty snapshots
 * across ALL AI engines (Freeform Edict, Monthly Drama Director, Multi-Turn Theater,
 * Policy Tech-Tree Custom Sprouting, Nightly Sleep Dreams, and Kunyu Global Diplomacy).
 *
 * Adding a new domain slice or swapping LLM models only requires updating this module.
 */

import { clamp100 } from '../kernel/invariants.mjs';

export function buildAiWorldContext(
  perceivedView,
  {
    viewerRole = 'emperor',
    ministerId = null,
    consortId = null,
    regionId = null,
  } = {}
) {
  const cal = perceivedView?.calendar || {};
  const fis = perceivedView?.fiscalView || {};
  const empView = perceivedView?.emperorView || perceivedView?.emperor || {};
  const empRaw = perceivedView?.emperor || {};
  const dip = perceivedView?.diplomacyView || {};
  const mil = perceivedView?.militaryView || {};
  const strata = perceivedView?.strataView || {};
  const esp = perceivedView?.espionageView || {};
  const court = perceivedView?.courtView || {};
  const harem = perceivedView?.haremView || {};
  const latestChronicle = perceivedView?.chronicleView?.entries?.at(-1) || null;

  const psiEst = strata.psiEstimate || { low: 45, high: 55 };
  const realmMorale = clamp100(100 - Math.round((psiEst.low + psiEst.high) / 2));

  const ministersList = Object.values(court.ministers || {});
  const activeMinisters = ministersList.filter(m => m.officeId);
  const consortsList = Object.values(harem.consorts || {});
  const garrisonsList = Object.values(mil.garrisons || {});
  const worstGarrison =
    [...garrisonsList].sort(
      (a, b) => (b.arrearsMonths || 0) - (a.arrearsMonths || 0) || (a.supplyDays || 0) - (b.supplyDays || 0)
    )[0] || null;

  const npcMemories = empView.npcMemories || empRaw.npcMemories || {};
  const foreshadowThreads = Array.isArray(empView.foreshadowThreads)
    ? empView.foreshadowThreads
    : Array.isArray(empRaw.foreshadowThreads)
      ? empRaw.foreshadowThreads
      : [];
  const openForeshadow = foreshadowThreads.filter(t => t && !t.resolved);

  const emperorSummary = {
    name: empView.name || empRaw.name || '天子',
    age: empView.age ?? empRaw.age ?? 18,
    health: empView.health ?? empRaw.health ?? 82,
    stress: empView.stress ?? empRaw.stress ?? 24,
    energy: empView.energy ?? empRaw.energy ?? 6,
    maxEnergy: empView.maxEnergy ?? empRaw.maxEnergy ?? 6,
    prestige: empView.prestige ?? empRaw.prestige ?? 55,
    dread: empView.dread ?? empRaw.dread ?? 35,
    mood: empView.mood || empRaw.mood || '沉稳',
    dayPhase: empView.dayPhase || empRaw.dayPhase || 'morning_court',
    dayNumber: empView.dayNumber ?? empRaw.dayNumber ?? 1,
    personaTitle: empView.personaTitle || empRaw.personaTitle || '勤政新君',
    reputationTraits: Array.isArray(empView.reputationTraits)
      ? empView.reputationTraits
      : Array.isArray(empRaw.reputationTraits)
        ? empRaw.reputationTraits
        : ['初登大宝'],
    absentCourtStreak: empView.absentCourtStreak ?? empRaw.absentCourtStreak ?? 0,
    haremDaysStreak: empView.haremDaysStreak ?? empRaw.haremDaysStreak ?? 0,
    lifestyleStyle: empView.lifestyleStyle || empRaw.lifestyleStyle || 'balanced',
    freedomStatusLabel: empView.freedomStatusLabel || '励精图治',
  };

  const baseDigest = {
    era: `${cal.dynastyName || '大明'}·${cal.eraName || '崇祯'}${cal.eraYear || 1}年${cal.month || 1}月（${cal.season || '冬'}）`,
    treasuryReported: fis.treasuryReported ?? 0,
    arrearsReported: fis.arrearsReported ?? 0,
    granaryReported: fis.granaryReported ?? 0,
    realmMorale,
    psiRange: psiEst,
    seaBanPolicy: dip.seaBanPolicy || 'strict',
    worstGarrison: worstGarrison
      ? {
          id: worstGarrison.id,
          name: worstGarrison.name,
          arrearsMonths: worstGarrison.arrearsMonths,
          supplyDays: worstGarrison.supplyDays,
          morale: worstGarrison.morale,
        }
      : null,
    recentCourtAnnals: latestChronicle?.literaryProse || '',
    emperorPersona: {
      personaTitle: emperorSummary.personaTitle,
      mood: emperorSummary.mood,
      absentCourtStreak: emperorSummary.absentCourtStreak,
      haremDaysStreak: emperorSummary.haremDaysStreak,
      lifestyleStyle: emperorSummary.lifestyleStyle,
      freedomStatusLabel: emperorSummary.freedomStatusLabel,
      reputationTraits: emperorSummary.reputationTraits,
    },
  };

  if (viewerRole === 'consort' && consortId) {
    const consort = harem.consorts?.[consortId] || null;
    const kinMinisters = ministersList.filter(
      m => consort?.clanId && m.clanId === consort.clanId
    );
    return Object.freeze({
      role: 'consort',
      digest: Object.freeze({
        ...baseDigest,
        viewerConsortId: consortId,
        consortName: consort?.name || '',
        consortTitle: consort?.title || '',
        favor: consort?.favor ?? 50,
        clanKinNames: kinMinisters.map(k => k.name),
        clanKinDisgraced: kinMinisters.some(k => !k.officeId),
      }),
      emperor: emperorSummary,
      npcMemory: npcMemories[consortId] || null,
      openForeshadow: openForeshadow.slice(0, 4),
    });
  }

  if (viewerRole === 'minister' && ministerId) {
    const minister = court.ministers?.[ministerId] || null;
    return Object.freeze({
      role: 'minister',
      digest: Object.freeze({
        ...baseDigest,
        viewerMinisterId: ministerId,
        ministerName: minister?.name || '',
        officeTitle: minister?.officeTitle || '',
        factionName: minister?.factionName || '',
        isUnderSecretBlackmail: Boolean(minister?.blackmailed),
      }),
      emperor: emperorSummary,
      npcMemory: npcMemories[ministerId] || null,
      openForeshadow: openForeshadow.slice(0, 4),
    });
  }

  const worldNodes = dip.worldNodes || {};
  const focusedWorldNode = regionId ? worldNodes[regionId] || null : null;

  return Object.freeze({
    role: 'emperor',
    digest: Object.freeze({
      ...baseDigest,
      innerTreasury: fis.innerTreasury ?? 0,
      treasuryAuditedEstimate: fis.treasuryAuditedEstimate,
      activeAgents: `${esp.agentsActive ?? 0}/${esp.agentsTotal ?? 8}`,
      customReformsCount: Array.isArray(fis.customReformNodes) ? fis.customReformNodes.length : 0,
    }),
    emperor: emperorSummary,
    activeMinisters: activeMinisters.map(m => ({
      id: m.id,
      name: m.name,
      officeId: m.officeId,
      officeTitle: m.officeTitle,
      factionId: m.factionId,
      factionName: m.factionName,
      blackmailed: Boolean(m.blackmailed),
    })),
    consorts: consortsList.map(c => ({
      id: c.id,
      name: c.name,
      title: c.title,
      favor: c.favor,
      clanId: c.clanId || null,
    })),
    garrisons: garrisonsList.map(g => ({
      id: g.id,
      name: g.name,
      arrearsMonths: g.arrearsMonths,
      supplyDays: g.supplyDays,
      morale: g.morale,
    })),
    npcMemories,
    openForeshadow,
    dailyLog: Array.isArray(empView.dailyLog) ? empView.dailyLog.slice(-8) : [],
    worldState: {
      seaBanPolicy: dip.seaBanPolicy || 'strict',
      worldNodes,
      focusedWorldNode,
      expeditions: Array.isArray(dip.expeditions) ? dip.expeditions : [],
    },
  });
}

export function buildLifestyleDramaHint(emperorSummary) {
  const absent = emperorSummary?.absentCourtStreak || 0;
  const harem = emperorSummary?.haremDaysStreak || 0;
  if (absent >= 3 && harem >= 2) {
    return '【深宫倦政 · 司礼代批】皇上已连日罢朝眷恋椒房，外朝言官惶愤激辩、司礼监内侍趁机代批揽权，后宫枕边风盛极一时。';
  }
  if (absent >= 2) {
    return '【连日未朝】天子近日怠于临朝，百官在奉天门交头接耳，清流御史蠢蠢欲动拟呈《恳请御朝疏》。';
  }
  if (harem >= 2) {
    return '【春宵苦短】天子近来流连后宫，六宫喜色盈门，前朝外戚颇为得意而清流侧目。';
  }
  return '';
}
