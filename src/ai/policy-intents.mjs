import { ACTOR_ROLES } from '../kernel/contracts.mjs';
import { designCustomReformNode, adjudicateWorldDiplomacy, polishTempleVerdictComment } from './ports.mjs';
import { SeededRng } from '../kernel/rng.mjs';

export async function conductDiplomacy({ engine, workingState, payload, gameId, agent, acceptAgent }) {
  const regionId = String(payload.regionId || '').trim();
  if (!regionId) throw new Error('请先于《坤舆万国全图》择定一处海外邦国');
  const VALID_WORLD_MISSIONS = new Set([
    'explore', 'trade', 'ally', 'pressure', 'invade', 'vassalize', 'annex', 'subvert',
  ]);
  const normalizedMissionKind = VALID_WORLD_MISSIONS.has(payload.missionKind)
    ? payload.missionKind
    : 'explore';
  const perceived = engine.project(workingState, { latestOnly: true });
  const result = await adjudicateWorldDiplomacy(
    {
      regionId,
      regionName: payload.regionName || regionId,
      missionKind: normalizedMissionKind,
      prompt: payload.prompt || payload.text || '',
      perceivedView: perceived,
      gameId,
    },
    agent,
    acceptAgent
  );

  let nextState = workingState;
  const allEvents = [];
  const allReceipts = [];

  const envoyMissionKind = VALID_WORLD_MISSIONS.has(result.missionKind)
    ? result.missionKind
    : normalizedMissionKind;

  const updateRes = engine.executeOperations(
    nextState,
    [
      {
        type: 'UPDATE_WORLD_REGION',
        regionId: result.regionId,
        attitudeDelta: result.attitudeDelta,
        contactLevel: result.contactLevel,
        tradeActive: result.tradeActive,
        sphere: result.sphere,
        sovereignty: result.sovereignty,
        warState: result.warState,
        campaignProgress: result.campaignProgress,
        campaignProgressDelta: result.campaignProgressDelta,
        defenseDelta: result.defenseDelta,
        fogLevel: result.fogLevel || 'known',
        summary: result.outcome.headline,
      },
    ],
    { actorRole: ACTOR_ROLES.SYSTEM }
  );
  if (updateRes.committed) {
    nextState = updateRes.state;
    allEvents.push(...updateRes.events);
    allReceipts.push(...updateRes.receipts);
  }

  // `SEND_WORLD_ENVOY` requires PLAYER role; pass attitudeDelta: 0 & silverCost: 0 because UPDATE_WORLD_REGION / APPLY_FISCAL_OUTCOME already apply immediate deltas
  const envoyRes = engine.executeOperations(
    nextState,
    [
      {
        type: 'SEND_WORLD_ENVOY',
        regionId: result.regionId,
        missionKind: envoyMissionKind,
        attitudeDelta: 0,
        silverCost: 0,
        note: result.outcome.decreeText,
      },
    ],
    { actorRole: ACTOR_ROLES.PLAYER }
  );
  if (envoyRes.committed) {
    nextState = envoyRes.state;
    allEvents.push(...envoyRes.events);
    allReceipts.push(...envoyRes.receipts);
  }

  const sysOps = [{ type: 'RECORD_DECREE_OUTCOME', outcome: result.outcome }];
  if (result.silverDelta) {
    sysOps.push({
      type: 'APPLY_FISCAL_OUTCOME',
      treasuryDelta: result.silverDelta,
      reason: `坤舆远交 · ${result.regionName}`,
    });
  }
  if (result.foreshadow) {
    sysOps.push({ type: 'PLANT_FORESHADOW_THREAD', ...result.foreshadow });
  }
  const sr = engine.executeOperations(nextState, sysOps, { actorRole: ACTOR_ROLES.SYSTEM });
  if (sr.committed) {
    nextState = sr.state;
    allEvents.push(...sr.events);
    allReceipts.push(...sr.receipts);
  }

  return {
    state: nextState,
    events: allEvents,
    receipts: allReceipts,
    diplomacyOutcome: result,
    turnEnd: false,
  };
}

export async function designReform({ engine, workingState, kind, payload, gameId, agent, acceptAgent }) {
  const parentId = String(payload.parentId || 'single_whip').trim();
  const ideaText = String(payload.ideaText || payload.prompt || '').trim();
  if (!ideaText) {
    throw new Error('请御笔写下欲续枝之新策构想');
  }
  const perceived = engine.project(workingState, { latestOnly: true });
  const parentNode = {
    id: parentId,
    name: String(payload.parentName || '').trim() || parentId,
    branch: payload.branch || 'fiscal',
  };
  const worldSummary = {
    era: `${perceived.calendar.eraName}${perceived.calendar.eraYear}年`,
    treasuryReported: perceived.fiscalView.treasuryReported,
    arrearsReported: perceived.fiscalView.arrearsReported,
    personaTitle: perceived.emperorView?.personaTitle || '勤政新君',
  };
  const rng = new SeededRng(workingState.meta.seed).fork(
    `sprout_reform:t${workingState.meta.turn}:${parentId}:${ideaText}`
  );
  const designed = await designCustomReformNode(
    {
      parentNode,
      ideaText,
      worldSummary,
      rng,
      gameId,
      aiConfig: workingState.emperor?.aiConfig || null,
    },
    agent,
    acceptAgent
  );

  const sproutRes = engine.executeOperations(
    workingState,
    [
      {
        type: 'SPROUT_CUSTOM_REFORM',
        ...designed,
        autoStart: Boolean(payload.autoStart),
      },
    ],
    { actorRole: ACTOR_ROLES.PLAYER }
  );
  if (!sproutRes.committed) {
    const reason = sproutRes.receipts.map(r => r.reason).filter(Boolean).join('；') || '御笔续枝未能成案';
    throw new Error(reason);
  }

  let nextState = sproutRes.state;
  const allEvents = [...sproutRes.events];
  const allReceipts = [...sproutRes.receipts];

  const outRes = engine.executeOperations(
    nextState,
    [
      {
        type: 'RECORD_DECREE_OUTCOME',
        outcome: {
          kind: 'reform_sprout',
          decreeText: `御笔续枝：「${ideaText}」`,
          outcomeTier: designed.source === 'llm' ? '御笔生花' : '钦定新枝',
          headline: `梅谱添新枝：《${designed.name}》`,
          narrative: `${designed.poeticLine} ${designed.aiRationale}`,
          effectsSummary: designed.effectSummary,
          courtReaction: {
            speaker: perceived.courtView?.ministers?.[perceived.courtView?.offices?.grand_secretary]?.name || '内阁首辅',
            title: '内阁首辅',
            line: `陛下新辟《${designed.name}》一枝，实乃前无古人之创见，臣已录入变法梅谱！`,
          },
          source: designed.source,
        },
      },
    ],
    { actorRole: ACTOR_ROLES.SYSTEM }
  );
  if (outRes.committed) {
    nextState = outRes.state;
    allEvents.push(...outRes.events);
    allReceipts.push(...outRes.receipts);
  }

  return {
    state: nextState,
    events: allEvents,
    receipts: allReceipts,
    customReform: designed,
    turnEnd: false,
  };
}

export async function compileVerdict({ engine, workingState, kind, agent, acceptAgent }) {
  const recRes = engine.executeOperations(
    workingState,
    [{ type: 'RECORD_TEMPLE_VERDICT' }],
    { actorRole: ACTOR_ROLES.SYSTEM }
  );
  if (!recRes.committed) {
    const reason = recRes.receipts.map(r => r.reason).filter(Boolean).join('；') || '史官未能定谥';
    throw new Error(reason);
  }
  let nextState = recRes.state;
  const verdict = nextState.chronicle?.latestVerdict;
  if (verdict && typeof agent === 'function') {
    const polished = await polishTempleVerdictComment(verdict, engine.project(nextState, { latestOnly: true }), agent, acceptAgent);
    if (polished && polished !== verdict.historianVerdict) {
      const up = engine.executeOperations(
        nextState,
        [{ type: 'RECORD_TEMPLE_VERDICT', historianVerdict: polished }],
        { actorRole: ACTOR_ROLES.SYSTEM }
      );
      if (up.committed) nextState = up.state;
    }
  }
  const finalVerdict = nextState.chronicle?.latestVerdict || verdict;
  const allEvents = [...recRes.events];
  const allReceipts = [...recRes.receipts];
  if (finalVerdict) {
    const outRes = engine.executeOperations(
      nextState,
      [
        {
          type: 'RECORD_DECREE_OUTCOME',
          outcome: {
            kind: 'verdict',
            decreeText: '国史馆拟定庙号与谥号先评',
            outcomeTier: `${finalVerdict.grade} · ${finalVerdict.score}分`,
            headline: `《明史》拟谥：${finalVerdict.fullTitle}`,
            narrative: finalVerdict.historianVerdict,
            effectsSummary: (finalVerdict.meritTags || []).join(' · ') || '功过待盖棺论定',
            courtReaction: {
              speaker: '国史馆修撰',
              title: '太史公',
              line: '臣谨据在位月数、国策盛衰、财粮民心与坤舆外邦实绩秉笔先评！',
            },
            source: typeof agent === 'function' ? 'llm' : 'rule_verdict',
          },
        },
      ],
      { actorRole: ACTOR_ROLES.SYSTEM }
    );
    if (outRes.committed) {
      nextState = outRes.state;
      allEvents.push(...outRes.events);
      allReceipts.push(...outRes.receipts);
    }
  }
  return {
    state: nextState,
    events: allEvents,
    receipts: allReceipts,
    verdict: finalVerdict,
    turnEnd: false,
  };
}

export async function configureAi({ engine, workingState, payload }) {
  const res = engine.executeOperations(
    workingState,
    [{ type: 'UPDATE_AI_CONFIG', config: payload.config || payload }],
    { actorRole: ACTOR_ROLES.PLAYER }
  );
  if (!res.committed) {
    const reason = res.receipts.map(r => r.reason).filter(Boolean).join('；') || '灵枢配置更新失败';
    throw new Error(reason);
  }
  return {
    state: res.state,
    events: res.events,
    receipts: res.receipts,
    turnEnd: false,
  };
}
