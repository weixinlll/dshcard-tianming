import { ACTOR_ROLES } from '../kernel/contracts.mjs';
import { generateRandomEncounter, composeImperialDream, buildPhaseDailyBrief } from './ports.mjs';
import { runMonthlySettlementPipeline, tryDetonateDueForeshadow } from './monthly-settlement.mjs';
const MONTHLY_ENCOUNTER_LIMIT = 2;
const SHICHEN_ORDER = Object.freeze([
  'dawn_wake',
  'morning_court',
  'midday_rest',
  'after_court',
  'palace_night',
]);

export async function visitIncognito({ engine, workingState, kind, payload, gameId, agent, acceptAgent }) {
  const encState = workingState.chronicle?.monthlyEncounterState || null;
  const usedThisMonth = encState && encState.turn === workingState.meta.turn ? encState.count : 0;
  if (usedThisMonth >= MONTHLY_ENCOUNTER_LIMIT) {
    throw new Error('本月微服听风已达两回上限，侍卫苦劝回銮，请待下月再行出巡');
  }

  const perceived = engine.project(workingState, { latestOnly: true });
  const focus = String(payload.focus || 'any');
  const seenIds = Array.isArray(encState?.seenIds) ? encState.seenIds : [];
  const encounter = await generateRandomEncounter(perceived, {
    focus,
    seenIds,
    encounterIndex: usedThisMonth,
    gameId,
    agent,
    acceptAgent,
    aiConfig: workingState.emperor?.aiConfig || null,
  });

  let nextState = workingState;
  const allEvents = [];
  const allReceipts = [];

  if (encounter.ops.length > 0) {
    for (const eop of encounter.ops) {
      const opRes = engine.executeOperations(nextState, [eop], { actorRole: ACTOR_ROLES.PLAYER });
      if (opRes.committed) {
        nextState = opRes.state;
        allEvents.push(...opRes.events);
        allReceipts.push(...opRes.receipts);
      }
    }
  }

  const recordOps = [
    { type: 'RECORD_ENCOUNTER_USED', encounterId: encounter.encounterId },
    { type: 'RECORD_DECREE_OUTCOME', outcome: { ...encounter.outcome, kind: 'encounter' } },
  ];
  const recRes = engine.executeOperations(nextState, recordOps, { actorRole: ACTOR_ROLES.SYSTEM });
  if (recRes.committed) {
    nextState = recRes.state;
    allEvents.push(...recRes.events);
    allReceipts.push(...recRes.receipts);
  }

  return {
    state: nextState,
    events: allEvents,
    receipts: allReceipts,
    encounterSource: encounter.source,
    turnEnd: false,
  };
}

export async function changePhase({ engine, workingState, payload }) {
  const phase = String(payload.phase || 'after_court').trim();
  const res = engine.executeOperations(
    workingState,
    [{ type: 'TRANSITION_DAY_PHASE', phase, logText: payload.retire && phase === 'after_court' ? '早朝礼毕，退朝回宫' : undefined }],
    { actorRole: ACTOR_ROLES.PLAYER }
  );
  if (!res.committed) {
    const reason = res.receipts.map(r => r.reason).filter(Boolean).join('；') || '无法切换当前时辰';
    throw new Error(reason);
  }
  return {
    state: res.state,
    events: res.events,
    receipts: res.receipts,
    turnEnd: false,
  };
}

export async function advancePhase({ engine, workingState }) {
  const curPhase = workingState.emperor?.dayPhase || 'morning_court';
  const curIdx = SHICHEN_ORDER.indexOf(curPhase);
  const nextPhase =
    curIdx >= 0 && curIdx < SHICHEN_ORDER.length - 1
      ? SHICHEN_ORDER[curIdx + 1]
      : 'palace_night';

  // If domain supports 5-phase order, step smoothly; otherwise gracefully target after_court/palace_night
  const phaseTry = engine.executeOperations(
    workingState,
    [{ type: 'TRANSITION_DAY_PHASE', phase: nextPhase }],
    { actorRole: ACTOR_ROLES.PLAYER }
  );
  let nextState = phaseTry.committed ? phaseTry.state : workingState;
  const allEvents = phaseTry.committed ? [...phaseTry.events] : [];
  const allReceipts = phaseTry.committed ? [...phaseTry.receipts] : [];

  if (!phaseTry.committed) {
    const fallbackPhase = curPhase === 'morning_court' ? 'after_court' : 'palace_night';
    const fb = engine.executeOperations(
      nextState,
      [{ type: 'TRANSITION_DAY_PHASE', phase: fallbackPhase }],
      { actorRole: ACTOR_ROLES.PLAYER }
    );
    if (fb.committed) {
      nextState = fb.state;
      allEvents.push(...fb.events);
      allReceipts.push(...fb.receipts);
    }
  }

  const perceived = engine.project(nextState, { latestOnly: true });
  const brief = buildPhaseDailyBrief(nextState.emperor?.dayPhase || nextPhase, perceived);
  const optOps = [
    { type: 'SET_DAILY_BRIEF', dailyBrief: brief },
    { type: 'RECORD_DAILY_LOG', text: `移时转入「${brief.moodHint}」` },
  ];
  for (const op of optOps) {
    const opRes = engine.executeOperations(nextState, [op], { actorRole: ACTOR_ROLES.SYSTEM });
    if (opRes.committed) {
      nextState = opRes.state;
      allEvents.push(...opRes.events);
      allReceipts.push(...opRes.receipts);
    }
  }

  return {
    state: nextState,
    events: allEvents,
    receipts: allReceipts,
    dailyBrief: brief,
    turnEnd: false,
  };
}

export async function restForWeek({ engine, workingState, gameId, agent, acceptAgent, skipDream = false }) {
  const perceived = engine.project(workingState, { latestOnly: true });
  const dailyLog = Array.isArray(workingState.emperor?.dailyLog)
    ? workingState.emperor.dailyLog
    : [];
  const npcMemories = workingState.emperor?.npcMemories || {};
  const foreshadowThreads = Array.isArray(workingState.emperor?.foreshadowThreads)
    ? workingState.emperor.foreshadowThreads
    : [];

  const due = tryDetonateDueForeshadow(workingState, 7);
  const dream = skipDream ? null : await composeImperialDream(perceived, {
    dailyLog,
    npcMemories,
    foreshadowThreads,
    firedForeshadow: due?.thread || null,
    gameId,
    agent,
    acceptAgent,
    aiConfig: workingState.emperor?.aiConfig || null,
  });

  let nextState = workingState;
  const allEvents = [];
  const allReceipts = [];

  if (due?.memorial) {
    const inj = engine.executeOperations(
      nextState,
      [
        { type: 'INJECT_EMERGENT_MEMORIAL', memorial: due.memorial },
        { type: 'PLANT_FORESHADOW_THREAD', resolveThreadId: due.thread.id },
      ],
      { actorRole: ACTOR_ROLES.SYSTEM, atomic: true }
    );
    if (!inj.committed) throw new Error(inj.receipts.find(r => r.reason)?.reason || '梦兆急奏未能呈递');
    nextState = inj.state;
    allEvents.push(...inj.events);
    allReceipts.push(...inj.receipts);
  }

  const tickRes = engine.executeOperations(
    nextState,
    [
      {
        type: 'TICK_DAY_AND_DREAM',
        dream,
        dailyBrief: buildPhaseDailyBrief('dawn_wake', engine.project(nextState, { latestOnly: true })),
      },
    ],
    { actorRole: ACTOR_ROLES.SYSTEM }
  );
  if (!tickRes.committed) throw new Error(tickRes.receipts.find(r => r.reason)?.reason || '本周未能结算');
  nextState = tickRes.state;
  allEvents.push(...tickRes.events);
  allReceipts.push(...tickRes.receipts);
  if (dream) {
    const record = engine.executeOperations(nextState, [{
      type: 'RECORD_AUDIENCE_LINE',
      speaker: '【夜半梦兆 · ' + dream.omen + '】',
      text: dream.title + '——' + dream.narrative,
      emotion: '幽微',
    }], { actorRole: ACTOR_ROLES.SYSTEM });
    if (record.committed) {
      nextState = record.state;
      allEvents.push(...record.events);
      allReceipts.push(...record.receipts);
    }
  }

  // Weekly cycle rollover: sleeping at Week 4 automatically settles the entire month!
  if (nextState.emperor?.completedMonthCycleBySleep === true) {
    const settled = await runMonthlySettlementPipeline({
      engine,
      workingState: nextState,
      gameId,
      agent,
      acceptAgent,
    });
    return {
      state: settled.state,
      // The month report already contains the old week's committed turn facts.
      events: settled.events,
      receipts: [...allReceipts, ...settled.receipts],
      sleepDream: dream,
      turnReport: settled.turnReport,
      aiAdvisorHints: settled.aiAdvisorHints,
      monthCompletedBySleep: true,
      turnEnd: true,
    };
  }

  return {
    state: nextState,
    events: allEvents,
    receipts: allReceipts,
    sleepDream: dream,
    turnEnd: false,
  };
}

export async function closeMonth(context) {
  let workingState = context.workingState;
  const receipts = [];
  for (let week = workingState.emperor.weekOfMonth || 1; week <= 4; week++) {
    if (context.signal?.aborted) throw context.signal.reason;
    const result = await restForWeek({ ...context, workingState, skipDream: true });
    receipts.push(...result.receipts);
    if (result.turnEnd) return { ...result, receipts, monthCompletedBySleep: false };
    workingState = result.state;
  }
  throw new Error('周次有误，未能结算本月');
}
