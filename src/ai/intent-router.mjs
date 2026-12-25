import { ACTOR_ROLES } from '../kernel/contracts.mjs';
import { buildScenarioWorldState } from '../kernel/state-factory.mjs';
import {
  resolveFreeformEdictWithTwist,
  generateEmergentMonthlyMemorial,
  simulateMonthlyRealmPulse,
  buildMonthlyGazette,
  generateRandomEncounter,
  generateAudienceResponse,
  generateCourtDebate,
  generateMorningCourtAudience,
  generateHistorianPolish,
  designCustomReformNode,
  composeImperialDream,
  buildPhaseDailyBrief,
  adjudicateWorldDiplomacy,
  buildIndulgeOutcome,
  generateImperialExamCandidate,
  generateHaremSelectionCandidate,
  polishTempleVerdictComment,
  composeHaremChamberScene,
} from './ports.mjs';
import { buildAiWorldContext, buildAiImperialCounsel } from './context-builder.mjs';
import {
  openAfterCourtScene,
  advanceAfterCourtScene,
  buildHaremTheaterSceneFromChamber,
} from './scene-director.mjs';
import { SeededRng } from '../kernel/rng.mjs';

const MONTHLY_ENCOUNTER_LIMIT = 2;
const SHICHEN_ORDER = Object.freeze([
  'dawn_wake',
  'morning_court',
  'midday_rest',
  'after_court',
  'palace_night',
]);

function buildForeshadowDetonationMemorial(thread, state) {
  const cal = state.calendar || {};
  const era = `${cal.eraName || '崇祯'}${cal.eraYear || 1}年${cal.month || 1}月`;
  return {
    id: `mem_fs_det_${state.meta.turn}_${thread.id}`.slice(0, 64),
    templateId: `fs_det_${thread.id}`.slice(0, 64),
    category: 'foreshadow_payoff',
    authorId: null,
    authorName: '北镇抚司急递',
    urgency: thread.severity === 'urgent' ? 'urgent' : 'high',
    emergent: true,
    source: 'foreshadow_payoff',
    title: `《伏笔应验急奏：${thread.title}骤起大变疏》`,
    excerpt: `${era}急报！数日前陛下在「${thread.sourceVenue || '深宫'}」留下的暗线伏笔——「${thread.seedSummary}」——今日果真骤然发作！涉事人等${thread.ownerName ? `（牵涉${thread.ownerName}）` : ''}闻风异动，请陛下立断雷霆之策！`,
    cabinetDraft: '司礼监密签：此乃前日伏笔因果回响，未经内阁常规票拟，特置御案最顶！',
    secretWhisper: `厂卫密夹签：此刻若当机立断收网，非但能追回巨额银粮，更令满朝惊叹圣上「未卜先知」！`,
    options: [
      {
        id: 'fs_strike_hard',
        label: '朱批：雷霆收网！按伏笔实据查抄追银充饷并振朝纲',
        rescriptText: '朕早有察觉，果不出所料！着即雷霆收网追缴赃银十万两，钦此！',
        ops: [
          { type: 'APPLY_FISCAL_OUTCOME', treasuryDelta: 105000, corruptionDelta: -4, reason: '伏笔应验雷霆收网追银' },
          { type: 'APPLY_EMPEROR_DELTA', dreadDelta: 4, prestigeDelta: 3, talentKey: 'statecraft', talentDelta: 3, reason: '未卜先知震慑朝堂' },
        ],
      },
      {
        id: 'fs_quiet_leverage',
        label: '朱批：留中敲打、安抚牵连者，化暗流为天子暗棋',
        rescriptText: '且勿打草惊蛇！着密召干系人等示以实据，令其倾心戴罪效命！',
        ops: [
          { type: 'SHIFT_COURT_FACTION', factionId: 'imperial_loyalist', powerDelta: 7 },
          { type: 'APPLY_EMPEROR_DELTA', stressDelta: -4, talentKey: 'statecraft', talentDelta: 4, reason: '妙用伏笔收揽暗棋' },
        ],
      },
    ],
  };
}

function tryDetonateDueForeshadow(state, { tickDays = false } = {}) {
  const threads = Array.isArray(state.emperor?.foreshadowThreads)
    ? state.emperor.foreshadowThreads
    : [];
  let due = null;
  for (const t of threads) {
    if (!t || t.resolved) continue;
    const rem = Number(t.dueInDays ?? 1) - (tickDays ? 1 : 0);
    if (rem <= 0) {
      due = t;
      break;
    }
  }
  if (!due) return null;
  return {
    thread: due,
    memorial: buildForeshadowDetonationMemorial(due, state),
  };
}

/**
 * Layer 3 Structured PlayerIntent Router
 * Mediates between UI / DSH `advance({ state, input, agent })` and the deterministic engine.
 * Keeps intra-month actions as `turnEnd: false` and month-end settlement as `turnEnd: true`.
 */

export const INTENT_KINDS = Object.freeze({
  SELECT_SCENARIO: 'SELECT_SCENARIO',
  EXECUTE_OPS: 'EXECUTE_OPS',
  RESOLVE_MEMORIAL_OPTION: 'RESOLVE_MEMORIAL_OPTION',
  FREEFORM_EDICT: 'FREEFORM_EDICT',
  TRIGGER_RANDOM_ENCOUNTER: 'TRIGGER_RANDOM_ENCOUNTER',
  SET_DAY_PHASE: 'SET_DAY_PHASE',
  ADVANCE_SHICHEN: 'ADVANCE_SHICHEN',
  SLEEP_END_DAY: 'SLEEP_END_DAY',
  START_AFTER_COURT_SCENE: 'START_AFTER_COURT_SCENE',
  SCENE_INTERACT: 'SCENE_INTERACT',
  CONCLUDE_SCENE: 'CONCLUDE_SCENE',
  SKIP_COURT_INDULGE: 'SKIP_COURT_INDULGE',
  HAREM_CHAMBER_INTIMATE: 'HAREM_CHAMBER_INTIMATE',
  WORLD_REGION_ACTION: 'WORLD_REGION_ACTION',
  SPROUT_AI_REFORM: 'SPROUT_AI_REFORM',
  HOLD_IMPERIAL_EXAM: 'HOLD_IMPERIAL_EXAM',
  HOLD_HAREM_SELECTION: 'HOLD_HAREM_SELECTION',
  COMPILE_TEMPLE_VERDICT: 'COMPILE_TEMPLE_VERDICT',
  UPDATE_AI_CONFIG: 'UPDATE_AI_CONFIG',
  CONVENE_COURT_DEBATE: 'CONVENE_COURT_DEBATE',
  SPEAK_IN_MORNING_COURT: 'SPEAK_IN_MORNING_COURT',
  RECRUIT_GARRISON_TROOPS: 'RECRUIT_GARRISON_TROOPS',
  TRAIN_EQUIP_GARRISON: 'TRAIN_EQUIP_GARRISON',
  LAUNCH_GARRISON_OFFENSIVE: 'LAUNCH_GARRISON_OFFENSIVE',
  DELEGATE_COURT_GOVERNANCE: 'DELEGATE_COURT_GOVERNANCE',
  MORNING_COURT_ACTION: 'MORNING_COURT_ACTION',
  AUDIENCE_SPEAK: 'AUDIENCE_SPEAK',
  END_MONTH: 'END_MONTH',
});

async function runMonthlySettlementPipeline({
  engine,
  workingState,
  gameId,
  agent,
  acceptAgent,
}) {
  const beforePerceived = engine.project(workingState);
  const { state: settledState, turnReport } = engine.endMonthlyTurn(workingState);
  let finalState = settledState;
  const extraEvents = [];

  // 7a. Deterministic Monthly Macro Realm Pulse (agriculture/trade/river/frontier/scholarly monthly developments)
  const realmPulse = simulateMonthlyRealmPulse(
    beforePerceived,
    engine.project(finalState),
    turnReport.events
  );
  if (realmPulse && Array.isArray(realmPulse.ops) && realmPulse.ops.length > 0) {
    const pulseRes = engine.executeOperations(finalState, realmPulse.ops, {
      actorRole: ACTOR_ROLES.SYSTEM,
    });
    if (pulseRes.committed) {
      finalState = pulseRes.state;
      extraEvents.push(...pulseRes.events);
    }
  }

  // 7b. Inject 1 fresh Emergent Twist Memorial (or detonate due Foreshadow Thread!) & Comprehensive Monthly Gazette
  const settledPerceived = engine.project(finalState);
  const seenTwistIds = Array.isArray(finalState.chronicle?.seenTwistIds)
    ? finalState.chronicle.seenTwistIds
    : [];
  const dueForeshadow = tryDetonateDueForeshadow(finalState, { tickDays: true });
  let emergent;
  let polishedCommentary = null;
  const monthAiCfg = finalState.emperor?.aiConfig || null;
  if (dueForeshadow?.memorial) {
    emergent = {
      memorial: dueForeshadow.memorial,
      twistId: dueForeshadow.memorial.templateId,
      source: 'foreshadow_payoff',
    };
    const resFs = engine.executeOperations(
      finalState,
      [{ type: 'PLANT_FORESHADOW_THREAD', resolveThreadId: dueForeshadow.thread.id }],
      { actorRole: ACTOR_ROLES.SYSTEM }
    );
    if (resFs.committed) finalState = resFs.state;
    if (typeof agent === 'function') {
      polishedCommentary = await generateHistorianPolish(settledPerceived, {
        gameId,
        agent,
        acceptAgent,
        aiConfig: monthAiCfg,
      });
    }
  } else if (typeof agent === 'function') {
    [emergent, polishedCommentary] = await Promise.all([
      generateEmergentMonthlyMemorial(settledPerceived, turnReport.events, {
        gameId,
        agent,
        acceptAgent,
        seenTwistIds,
        aiConfig: monthAiCfg,
      }),
      generateHistorianPolish(settledPerceived, {
        gameId,
        agent,
        acceptAgent,
        aiConfig: monthAiCfg,
      }),
    ]);
  } else {
    emergent = await generateEmergentMonthlyMemorial(settledPerceived, turnReport.events, {
      gameId,
      agent,
      acceptAgent,
      seenTwistIds,
      aiConfig: monthAiCfg,
    });
  }

  if (emergent?.memorial) {
    const memRes = engine.executeOperations(
      finalState,
      [{ type: 'INJECT_EMERGENT_MEMORIAL', memorial: emergent.memorial }],
      { actorRole: ACTOR_ROLES.SYSTEM }
    );
    if (memRes.committed) {
      finalState = memRes.state;
      extraEvents.push(...memRes.events);
    }
  }

  const postMemoPerceived = engine.project(finalState);
  const gazette = buildMonthlyGazette(postMemoPerceived, [...turnReport.events, ...extraEvents], {
    beforePerceivedView: beforePerceived,
    emergentMemorial: emergent?.memorial || null,
    realmPulse,
    source: emergent?.source || 'offline_deck',
  });
  const gazRes = engine.executeOperations(
    finalState,
    [
      {
        type: 'RECORD_MONTHLY_GAZETTE',
        gazette,
        seenTwistId: emergent?.twistId || null,
      },
    ],
    { actorRole: ACTOR_ROLES.SYSTEM }
  );
  if (gazRes.committed) {
    finalState = gazRes.state;
    extraEvents.push(...gazRes.events);
  }

  if (polishedCommentary) {
    const polRes = engine.executeOperations(
      finalState,
      [{ type: 'APPEND_HISTORIAN_COMMENTARY', commentary: polishedCommentary }],
      { actorRole: ACTOR_ROLES.SYSTEM }
    );
    if (polRes.committed) finalState = polRes.state;
  }

  return {
    state: finalState,
    events: [...turnReport.events, ...extraEvents],
    turnReport,
    aiAdvisorHints: buildAiImperialCounsel(engine.project(finalState)),
    turnEnd: true,
  };
}

export async function dispatchPlayerIntent({
  engine,
  state,
  intent,
  gameId = 'local',
  signal = null,
  agent = null,
  acceptAgent = null,
  useConversation = false,
  hostStoryPrefix = '',
}) {
  if (signal?.aborted) {
    throw signal.reason || Object.assign(new Error('操作已中止'), { name: 'AbortError' });
  }
  const rawAgent = agent;
  if (typeof rawAgent === 'function' && signal) {
    const wrappedAgent = callArgs => {
      if (signal.aborted) {
        return Promise.reject(
          signal.reason || Object.assign(new Error('操作已中止'), { name: 'AbortError' })
        );
      }
      return rawAgent({ ...callArgs, signal });
    };
    wrappedAgent.__abortSignal = signal;
    wrappedAgent.__rawAgent = rawAgent;
    if (typeof rawAgent.__getLastError === 'function') {
      wrappedAgent.__getLastError = () => rawAgent.__getLastError();
    }
    if (typeof rawAgent.__hasDistinctBgModel === 'function') {
      wrappedAgent.__hasDistinctBgModel = () => rawAgent.__hasDistinctBgModel();
    }
    agent = wrappedAgent;
  }
  const safeHostPrefix = typeof hostStoryPrefix === 'string' ? hostStoryPrefix.trim().slice(0, 3800) : '';
  const kind = intent?.kind;
  const payload = intent?.payload || {};

  if (!kind) {
    throw new Error('缺少有效的行动意图 (intent.kind)');
  }

  // 1. Scenario selection / Custom Dynasty Charter inauguration (turnEnd: false)
  if (kind === INTENT_KINDS.SELECT_SCENARIO) {
    const nextState = buildScenarioWorldState({
      mode: payload.mode === 'custom' ? 'custom' : 'historical',
      dynastyName: payload.dynastyName,
      eraName: payload.eraName,
      emperorName: payload.emperorName,
      sealText: payload.sealText,
      startYear: payload.startYear,
      difficulty: payload.difficulty,
      seed: payload.seed,
    });
    return {
      state: nextState,
      events: [{ type: 'DYNASTY_INAUGURATED', mode: nextState.meta.mode }],
      receipts: [],
      turnEnd: false,
    };
  }

  let workingState = state;
  if (workingState.meta.turnPhase === 'setup') {
    workingState = structuredClone(workingState);
    workingState.meta.turnPhase = 'court';
  }

  // 2. Direct deterministic StateOp[] execution
  if (kind === INTENT_KINDS.EXECUTE_OPS) {
    const ops = Array.isArray(payload.ops) ? payload.ops : [];
    if (ops.length === 0) {
      throw new Error('未提供待执行的政令操作');
    }
    const res = engine.executeOperations(workingState, ops, { actorRole: ACTOR_ROLES.PLAYER });
    if (!res.committed) {
      const reason = res.receipts.map(r => r.reason).filter(Boolean).join('；') || '政令前置条件未满足';
      throw new Error(reason);
    }
    return {
      state: res.state,
      events: res.events,
      receipts: res.receipts,
      turnEnd: false,
    };
  }

  // 3. Memorial Red-Ink Rescript (批红奏折 + atomic execution of attached StateOps)
  if (kind === INTENT_KINDS.RESOLVE_MEMORIAL_OPTION) {
    const mem = (workingState.court.pendingMemorials || []).find(m => m.id === payload.memorialId);
    if (!mem) {
      throw new Error('该奏疏已批红归档');
    }
    const option = (mem.options || []).find(o => o.id === payload.optionId) || mem.options?.[0];
    const combinedOps = [
      {
        type: 'RESOLVE_MEMORIAL',
        memorialId: mem.id,
        optionId: option?.id || 'custom',
        rescriptText: payload.rescriptText || option?.rescriptText,
      },
      ...(option?.ops || []),
    ];
    const res = engine.executeOperations(workingState, combinedOps, { actorRole: ACTOR_ROLES.PLAYER });
    if (!res.committed) {
      const reason = res.receipts.map(r => r.reason).filter(Boolean).join('；') || '朱批执行受阻';
      throw new Error(reason);
    }

    let nextState = res.state;
    const allEvents = [...res.events];
    const allReceipts = [...res.receipts];

    // Emergent twist memorials also generate a crisp imperial rescript outcome card!
    if (mem.emergent) {
      const effectsSummary = res.receipts
        .filter(r => r.status === 'feasible' && r.op?.type !== 'RESOLVE_MEMORIAL' && r.summary)
        .map(r => r.summary)
        .slice(0, 5);
      const outcomeOp = {
        type: 'RECORD_DECREE_OUTCOME',
        outcome: {
          kind: 'memorial',
          decreeText: option?.label || mem.title,
          outcomeTier: mem.urgency === 'urgent' ? '雷霆乾断' : '御笔朱批',
          headline: `已批红${mem.title}`,
          narrative: payload.rescriptText || option?.rescriptText || '知道了，着依议办理，钦此。',
          effectsSummary: effectsSummary.length ? effectsSummary : ['旨意已交六科颁行天下'],
          courtReaction: {
            speaker: mem.authorName || '通政司',
            title: '呈奏堂官',
            line: '臣奉朱批星夜遵办，敢不竭力图报圣恩！',
          },
          source: mem.source || 'emergent',
        },
        appendToLog: false,
      };
      const outRes = engine.executeOperations(nextState, [outcomeOp], { actorRole: ACTOR_ROLES.SYSTEM });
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
      turnEnd: false,
    };
  }

  // 4. Imperial Freeform Edict / Hand-Written Memorial Rescript (御笔亲拟圣旨 / AI 手写奏折朱批)
  if (kind === INTENT_KINDS.FREEFORM_EDICT) {
    const text = String(payload.text || '').trim();
    if (!text) throw new Error('圣旨或朱批内容不可为空');
    const targetMemorialId = payload.memorialId ? String(payload.memorialId) : null;
    const targetMemorial = targetMemorialId
      ? (workingState.court?.pendingMemorials || []).find(m => m.id === targetMemorialId) || null
      : null;
    const contextualPrompt = targetMemorial
      ? `针对奏折《${targetMemorial.title}》（${targetMemorial.authorName || '廷臣'}奏：${String(targetMemorial.excerpt || '').slice(0, 140)}），皇帝御笔亲批：${text}`
      : text;
    const perceived = engine.project(workingState);
    const edictSeq = (workingState.chronicle?.recentOutcomes?.length || 0) + 1;

    const resolved = await resolveFreeformEdictWithTwist(contextualPrompt, perceived, {
      gameId,
      agent,
      acceptAgent,
      edictSeq,
    });

    let nextState = workingState;
    const allEvents = [];
    const allReceipts = [];

    // 4a. Execute explicit canonical player ops first so known directives always honor strict validation
    if (resolved.coreOps.length > 0) {
      const coreRes = engine.executeOperations(nextState, resolved.coreOps, {
        actorRole: ACTOR_ROLES.PLAYER,
      });
      if (!coreRes.committed) {
        const reason = coreRes.receipts.map(r => r.reason).filter(Boolean).join('；') || '圣旨遭六科封驳';
        throw new Error(reason);
      }
      nextState = coreRes.state;
      allEvents.push(...coreRes.events);
      allReceipts.push(...coreRes.receipts);
    }

    // 4b. Apply safe bounded twist / dramatic ripple ops (non-blocking if an optional op fails precondition)
    if (resolved.twistOps.length > 0) {
      const twistRes = engine.executeOperations(nextState, resolved.twistOps, {
        actorRole: ACTOR_ROLES.PLAYER,
      });
      if (twistRes.committed) {
        nextState = twistRes.state;
        allEvents.push(...twistRes.events);
        allReceipts.push(...twistRes.receipts);
      }
    }

    // 4c. Dismiss target memorial if handwritten reply, inject follow-up chain memorial + record outcome
    const systemOps = [];
    if (targetMemorial) {
      systemOps.push({
        type: 'DISMISS_MEMORIAL_BY_RESCRIPT',
        memorialId: targetMemorial.id,
        rescriptText: text,
      });
    }
    let followUpMemorialTitle = null;
    if (resolved.followUpMemorial) {
      systemOps.push({ type: 'INJECT_EMERGENT_MEMORIAL', memorial: resolved.followUpMemorial });
      followUpMemorialTitle = resolved.followUpMemorial.title;
      const fsCheck = engine.previewOperations(
        nextState,
        [{ type: 'PLANT_FORESHADOW_THREAD', title: `奇诏「${text.slice(0, 12)}」朝野余波` }],
        { actorRole: ACTOR_ROLES.SYSTEM }
      );
      if (fsCheck.receipts?.[0]?.code && fsCheck.receipts[0].code !== 'UNKNOWN_OP') {
        systemOps.push({
          type: 'PLANT_FORESHADOW_THREAD',
          title: `奇诏「${text.slice(0, 12)}」朝野余波`,
          sourceVenue: '奉天御案',
          seedSummary: `陛下亲颁「${text.slice(0, 32)}」后，两京暗流涌动，数日后或有连环变局发作。`,
          ownerName: '内阁六部',
          dueInDays: 1,
          severity: 'high',
        });
      }
    }
    if (resolved.outcome) {
      systemOps.push({
        type: 'RECORD_DECREE_OUTCOME',
        outcome: {
          ...resolved.outcome,
          decreeText: text,
          followUpMemorialTitle,
        },
      });
    }
    if (systemOps.length > 0) {
      const sysRes = engine.executeOperations(nextState, systemOps, { actorRole: ACTOR_ROLES.SYSTEM });
      if (sysRes.committed) {
        nextState = sysRes.state;
        allEvents.push(...sysRes.events);
        allReceipts.push(...sysRes.receipts);
      }
    }

    return {
      state: nextState,
      events: allEvents,
      receipts: allReceipts,
      interpreterSource: resolved.source,
      turnEnd: false,
    };
  }

  // 4.5. Active Incognito Patrol / Random Encounter (微服听风 · 突发奇遇，每月限 2 次)
  if (kind === INTENT_KINDS.TRIGGER_RANDOM_ENCOUNTER) {
    const encState = workingState.chronicle?.monthlyEncounterState || null;
    const usedThisMonth = encState && encState.turn === workingState.meta.turn ? encState.count : 0;
    if (usedThisMonth >= MONTHLY_ENCOUNTER_LIMIT) {
      throw new Error('本月微服听风已达两回上限，侍卫苦劝回銮，请待下月再行出巡');
    }

    const perceived = engine.project(workingState);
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

  // 4.6. Switch Twelve-Hour Imperial Day Phase (5-slot cycle + legacy 3-slot compatible!)
  if (kind === INTENT_KINDS.SET_DAY_PHASE) {
    const phase = String(payload.phase || 'after_court').trim();
    const res = engine.executeOperations(
      workingState,
      [{ type: 'TRANSITION_DAY_PHASE', phase }],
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

  // 4.65. Advance one Shichen slot (`dawn_wake -> morning_court -> midday_rest -> after_court -> palace_night`)
  if (kind === INTENT_KINDS.ADVANCE_SHICHEN) {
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

    const perceived = engine.project(nextState);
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

  // 4.68. Imperial Sleep & AI Nightly Dream (`SLEEP_END_DAY` — detonates due foreshadow threads!)
  if (kind === INTENT_KINDS.SLEEP_END_DAY) {
    const perceived = engine.project(workingState);
    const dailyLog = Array.isArray(workingState.emperor?.dailyLog)
      ? workingState.emperor.dailyLog
      : [];
    const npcMemories = workingState.emperor?.npcMemories || {};
    const foreshadowThreads = Array.isArray(workingState.emperor?.foreshadowThreads)
      ? workingState.emperor.foreshadowThreads
      : [];

    const due = tryDetonateDueForeshadow(workingState, { tickDays: true });
    const dream = await composeImperialDream(perceived, {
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
        { actorRole: ACTOR_ROLES.SYSTEM }
      );
      if (inj.committed) {
        nextState = inj.state;
        allEvents.push(...inj.events);
        allReceipts.push(...inj.receipts);
      }
    }

    const tickRes = engine.executeOperations(
      nextState,
      [
        {
          type: 'TICK_DAY_AND_DREAM',
          dream,
          dailyBrief: buildPhaseDailyBrief('dawn_wake', engine.project(nextState)),
        },
      ],
      { actorRole: ACTOR_ROLES.SYSTEM }
    );
    if (tickRes.committed) {
      nextState = tickRes.state;
      allEvents.push(...tickRes.events);
      allReceipts.push(...tickRes.receipts);
    } else {
      // Backward-safe fallback if TICK_DAY_AND_DREAM not registered yet
      const fb = engine.executeOperations(
        nextState,
        [
          { type: 'TRANSITION_DAY_PHASE', phase: 'morning_court' },
          { type: 'APPLY_EMPEROR_DELTA', stressDelta: -18, energyDelta: 2, healthDelta: 3, mood: '清朗', reason: '寝宫安眠恢复圣躬' },
        ],
        { actorRole: ACTOR_ROLES.SYSTEM }
      );
      if (fb.committed) {
        nextState = fb.state;
        allEvents.push(...fb.events);
        allReceipts.push(...fb.receipts);
      }
    }

    const recRes = engine.executeOperations(
      nextState,
      [
        {
          type: 'RECORD_AUDIENCE_LINE',
          speaker: `【夜半梦兆 · ${dream.omen}】`,
          text: `${dream.title}——${dream.narrative}`,
          emotion: '幽微',
        },
      ],
      { actorRole: ACTOR_ROLES.SYSTEM }
    );
    if (recRes.committed) {
      nextState = recRes.state;
      allEvents.push(...recRes.events);
      allReceipts.push(...recRes.receipts);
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
        events: [...allEvents, ...settled.events],
        receipts: allReceipts,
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

  // 4.7. Start After-Court Immersive AI Theater Scene (退朝燕居 -> 进入多轮 AI 对手戏剧场)
  if (kind === INTENT_KINDS.START_AFTER_COURT_SCENE) {
    const venueId = String(payload.venueId || 'imperial_garden').trim();
    const perceived = engine.project(workingState);

    const opened = await openAfterCourtScene({
      venueId,
      partnerId: payload.partnerId || null,
      partnerKind: payload.partnerKind || null,
      customTopic: payload.customTopic || '',
      narrativeStyle: payload.narrativeStyle || null,
      proseLength: payload.proseLength || null,
      writerPreset: payload.writerPreset ?? null,
      customAuthorNote: payload.customAuthorNote ?? null,
      hostStoryPrefix: safeHostPrefix,
      aiConfig: workingState.emperor?.aiConfig || null,
      useConversation,
      perceivedView: perceived,
      gameId,
      agent,
      acceptAgent,
    });

    let nextState = workingState;
    const allEvents = [];
    const allReceipts = [];

    // Transition day phase automatically if still in morning court or entering night venue
    const targetPhase = opened.venueSpec?.targetDayPhase || 'after_court';
    if (nextState.emperor?.dayPhase !== targetPhase) {
      const phaseRes = engine.executeOperations(
        nextState,
        [{ type: 'TRANSITION_DAY_PHASE', phase: targetPhase }],
        { actorRole: ACTOR_ROLES.SYSTEM }
      );
      if (phaseRes.committed) {
        nextState = phaseRes.state;
        allEvents.push(...phaseRes.events);
        allReceipts.push(...phaseRes.receipts);
      }
    }

    // Deduct emperor energy & apply venue activity effects (enforces energy >= cost!)
    const actRes = engine.executeOperations(nextState, [opened.activityOp], {
      actorRole: ACTOR_ROLES.PLAYER,
    });
    if (!actRes.committed) {
      const reason = actRes.receipts.map(r => r.reason).filter(Boolean).join('；') || '圣躬精力不足，请先休养或推进下月';
      throw new Error(reason);
    }
    nextState = actRes.state;
    allEvents.push(...actRes.events);
    allReceipts.push(...actRes.receipts);

    // Apply any safe opening ops returned by LLM director
    if (opened.openingSafeOps?.length > 0) {
      for (const sop of opened.openingSafeOps) {
        const opRes = engine.executeOperations(nextState, [sop], {
          actorRole: ACTOR_ROLES.PLAYER,
        });
        if (opRes.committed) {
          nextState = opRes.state;
          allEvents.push(...opRes.events);
          allReceipts.push(...opRes.receipts);
        }
      }
    }

    // Mount active multi-turn scene onto emperor slice
    const mountRes = engine.executeOperations(
      nextState,
      [{ type: 'SET_ACTIVE_AI_SCENE', scene: opened.scene }],
      { actorRole: ACTOR_ROLES.SYSTEM }
    );
    if (!mountRes.committed) {
      const reason = mountRes.receipts.map(r => r.reason).filter(Boolean).join('；') || '未能开启沉浸剧场';
      throw new Error(reason);
    }
    nextState = mountRes.state;
    allEvents.push(...mountRes.events);
    allReceipts.push(...mountRes.receipts);

    return {
      state: nextState,
      events: allEvents,
      receipts: allReceipts,
      sceneSource: opened.source,
      turnEnd: false,
    };
  }

  // 4.8. Multi-Turn AI Theater Interaction (抉择 / 自由御口宣谕 + 语气 / 察言观色窥心)
  if (kind === INTENT_KINDS.SCENE_INTERACT) {
    const activeScene = workingState.emperor?.activeScene || null;
    if (!activeScene) {
      throw new Error('当前并无进行中的退朝对手戏剧场');
    }
    const perceived = engine.project(workingState);
    const stepped = await advanceAfterCourtScene({
      activeScene,
      action: payload.action || 'reply',
      versionIndex: payload.versionIndex ?? null,
      editedText: payload.editedText ?? payload.text ?? '',
      choiceId: payload.choiceId || null,
      speech: payload.speech ?? payload.text ?? '',
      tone: payload.tone || null,
      revealInsight: Boolean(payload.revealInsight),
      narrativeStyle: payload.narrativeStyle || null,
      proseLength: payload.proseLength || null,
      writerPreset: payload.writerPreset ?? null,
      customAuthorNote: payload.customAuthorNote ?? null,
      hostStoryPrefix: safeHostPrefix,
      aiConfig: workingState.emperor?.aiConfig || null,
      useConversation,
      perceivedView: perceived,
      gameId,
      agent,
      acceptAgent,
    });

    let nextState = workingState;
    const allEvents = [];
    const allReceipts = [];

    if (stepped.safeOps?.length > 0) {
      for (const sop of stepped.safeOps) {
        const opRes = engine.executeOperations(nextState, [sop], {
          actorRole: ACTOR_ROLES.PLAYER,
        });
        if (opRes.committed) {
          nextState = opRes.state;
          allEvents.push(...opRes.events);
          allReceipts.push(...opRes.receipts);
        }
      }
    }

    const sysOps = [{ type: 'SET_ACTIVE_AI_SCENE', scene: stepped.scene }];
    if (stepped.followUpMemorial) {
      sysOps.push({ type: 'INJECT_EMERGENT_MEMORIAL', memorial: stepped.followUpMemorial });
    }
    if (stepped.scene.concluded && stepped.scene.conclusionSummary) {
      sysOps.push({
        type: 'RECORD_AUDIENCE_LINE',
        speaker: `【${stepped.scene.venueTitle}】`,
        text: stepped.scene.conclusionSummary,
        emotion: '深远',
      });
    }

    const mountRes = engine.executeOperations(nextState, sysOps, {
      actorRole: ACTOR_ROLES.SYSTEM,
    });
    if (mountRes.committed) {
      nextState = mountRes.state;
      allEvents.push(...mountRes.events);
      allReceipts.push(...mountRes.receipts);
    }

    // Best-effort live AI Memory, Foreshadow Thread & Daily Log persistence (zero breakage if older slice schema)
    const liveOps = [];
    if (stepped.memoryUpdateOp) liveOps.push(stepped.memoryUpdateOp);
    if (stepped.plantedForeshadow) {
      liveOps.push({ type: 'PLANT_FORESHADOW_THREAD', ...stepped.plantedForeshadow });
    }
    if (stepped.dailyLogLine) {
      liveOps.push({ type: 'RECORD_DAILY_LOG', text: stepped.dailyLogLine });
    }
    for (const lop of liveOps) {
      const lr = engine.executeOperations(nextState, [lop], { actorRole: ACTOR_ROLES.SYSTEM });
      if (lr.committed) {
        nextState = lr.state;
        allEvents.push(...lr.events);
        allReceipts.push(...lr.receipts);
      }
    }

    return {
      state: nextState,
      events: allEvents,
      receipts: allReceipts,
      sceneSource: stepped.source,
      turnEnd: false,
    };
  }

  // 4.9. Conclude & Close Active AI Theater Scene (起驾回宫)
  if (kind === INTENT_KINDS.CONCLUDE_SCENE) {
    let nextState = workingState;
    const allEvents = [];
    const allReceipts = [];

    const clearRes = engine.executeOperations(
      nextState,
      [{ type: 'SET_ACTIVE_AI_SCENE', scene: null }],
      { actorRole: ACTOR_ROLES.SYSTEM }
    );
    if (clearRes.committed) {
      nextState = clearRes.state;
      allEvents.push(...clearRes.events);
      allReceipts.push(...clearRes.receipts);
    }

    if (payload.nextPhase) {
      const phaseRes = engine.executeOperations(
        nextState,
        [{ type: 'TRANSITION_DAY_PHASE', phase: String(payload.nextPhase) }],
        { actorRole: ACTOR_ROLES.PLAYER }
      );
      if (phaseRes.committed) {
        nextState = phaseRes.state;
        allEvents.push(...phaseRes.events);
        allReceipts.push(...phaseRes.receipts);
      }
    }

    return {
      state: nextState,
      events: allEvents,
      receipts: allReceipts,
      turnEnd: false,
    };
  }

  // 4.92. Skip Morning Court & Indulge freely（「今日罢朝 · 径入后宫/逸游」）
  if (kind === INTENT_KINDS.SKIP_COURT_INDULGE) {
    const dest = ['harem', 'garden', 'night_market', 'leopard_house'].includes(payload.destination)
      ? payload.destination
      : 'harem';
    const perceived = engine.project(workingState);
    const ctx = buildAiWorldContext(perceived);
    const outcome = buildIndulgeOutcome(dest, ctx.emperor, perceived);

    let nextState = workingState;
    const allEvents = [];
    const allReceipts = [];

    const skipRes = engine.executeOperations(
      nextState,
      [
        {
          type: 'SKIP_COURT_TO_HAREM',
          destination: dest,
          energyCost: 0,
          summary: outcome.headline,
        },
      ],
      { actorRole: ACTOR_ROLES.PLAYER }
    );
    if (skipRes.committed) {
      nextState = skipRes.state;
      allEvents.push(...skipRes.events);
      allReceipts.push(...skipRes.receipts);
    }

    // Record playful/dramatic backlash outcome AND inject 《恳请御朝疏》 once absent >= 3!
    const sysOps = [{ type: 'RECORD_DECREE_OUTCOME', outcome }];
    const absentAfter = nextState.emperor?.absentCourtStreak || 0;
    if (absentAfter >= 3) {
      const grandSec =
        Object.values(nextState.court.ministers || {}).find(m => m.officeId === 'grand_secretary')?.name ||
        '内阁首辅';
      sysOps.push({
        type: 'INJECT_EMERGENT_MEMORIAL',
        memorial: {
          id: `mem_plea_court_${nextState.meta.turn}_${absentAfter}`,
          templateId: `tpl_plea_court_${absentAfter >= 5 ? 'urgent' : 'normal'}`,
          category: 'lifestyle_backlash',
          authorId: null,
          authorName: `东林言官·联名急奏`,
          urgency: absentAfter >= 5 ? 'urgent' : 'high',
          emergent: true,
          source: 'lifestyle_backlash',
          title: `《恳请圣驾御门听政并防司礼代批揽权疏》`,
          excerpt: `臣等泣血上奏：皇上已连日免朝 ${absentAfter} 日，九边羽书积压、六科章奏多由内侍代批！伏乞陛下节制燕游，早临奉天殿以安天下臣民之心！`,
          cabinetDraft: `内阁首辅·${grandSec}票拟：天子虽可劳逸相济，然连日罢朝恐滋内廷专擅之患，请圣明垂察。`,
          secretWhisper: '厂卫密夹签：司礼监掌印已趁此机暗收数名外朝堂官门帖，若继续放手亦别有一番权谋玩法！',
          options: [
            {
              id: 'return_to_court_vigor',
              label: '朱批：朕知之矣！明日复御早朝，嘉勉直言清流',
              rescriptText: '言官忠爱可嘉，朕当振作精神复临奉天殿！',
              ops: [
                { type: 'SHIFT_COURT_FACTION', factionId: 'qingliu', powerDelta: 6 },
                { type: 'APPLY_EMPEROR_DELTA', prestigeDelta: 4, stressDelta: 5, reason: '纳谏复朝挽回圣望' },
              ],
            },
            {
              id: 'let_eunuch_rule',
              label: '朱批：知道了，继续交司礼监代拟票批，朕在深宫垂拱！',
              rescriptText: '无妨，大小庶务仍着司礼监与内阁协办，大事再奏朕知！',
              ops: [
                { type: 'SHIFT_COURT_FACTION', factionId: 'eunuch', powerDelta: 8, balanceDelta: -8 },
                { type: 'APPLY_EMPEROR_DELTA', stressDelta: -10, dreadDelta: -3, reason: '万历式垂拱深宫静养' },
              ],
            },
          ],
        },
      });
    }
    const sysRes = engine.executeOperations(nextState, sysOps, { actorRole: ACTOR_ROLES.SYSTEM });
    if (sysRes.committed) {
      nextState = sysRes.state;
      allEvents.push(...sysRes.events);
      allReceipts.push(...sysRes.receipts);
    }

    // Also optionally launch matching AI theater scene right away if requested!
    if (payload.openScene !== false) {
      const venueMap = {
        harem: 'harem_night',
        garden: 'imperial_garden',
        night_market: 'incognito_beijing',
        leopard_house: 'leopard_house',
      };
      const venueId = venueMap[dest] || 'harem_night';
      const opened = await openAfterCourtScene({
        venueId,
        partnerId: payload.partnerId || null,
        partnerKind: dest === 'harem' ? 'consort' : null,
        hostStoryPrefix: safeHostPrefix,
        aiConfig: nextState.emperor?.aiConfig || null,
        useConversation,
        perceivedView: engine.project(nextState),
        gameId,
        agent,
        acceptAgent,
      });
      const mount = engine.executeOperations(
        nextState,
        [{ type: 'SET_ACTIVE_AI_SCENE', scene: opened.scene }],
        { actorRole: ACTOR_ROLES.SYSTEM }
      );
      if (mount.committed) {
        nextState = mount.state;
        allEvents.push(...mount.events);
        allReceipts.push(...mount.receipts);
      }
    }

    return {
      state: nextState,
      events: allEvents,
      receipts: allReceipts,
      outcome,
      turnEnd: false,
    };
  }

  // 4.93. Rich Literary Harem Chamber Intimate Action (`HAREM_CHAMBER_INTIMATE`)
  if (kind === INTENT_KINDS.HAREM_CHAMBER_INTIMATE) {
    const consortId = String(payload.consortId || '').trim();
    const action = String(payload.action || 'wine').trim();
    const validActions = ['bathe', 'bedchamber', 'wine', 'gift', 'promote', 'pillow_talk', 'cold_palace'];
    if (!validActions.includes(action)) {
      throw new Error('未知后宫宣召仪节');
    }
    const consort = workingState.harem?.consorts?.[consortId] || Object.values(workingState.harem?.consorts || {})[0];
    if (!consort) throw new Error('六宫玉牒查无此妃');

    let nextState = workingState;
    const allEvents = [];
    const allReceipts = [];

    const actRes = engine.executeOperations(
      nextState,
      [{ type: 'INTIMATE_CHAMBER_ACTION', consortId: consort.id, action }],
      { actorRole: ACTOR_ROLES.PLAYER }
    );
    if (!actRes.committed) {
      const reason = actRes.receipts.map(r => r.reason).filter(Boolean).join('；') || '当前无法施行此宫闱仪节';
      throw new Error(reason);
    }
    nextState = actRes.state;
    allEvents.push(...actRes.events);
    allReceipts.push(...actRes.receipts);

    const updatedConsort = nextState.harem?.consorts?.[consort.id] || consort;
    const chamberEvt = actRes.events?.find(e => e.type === 'HAREM_CHAMBER_ACTION')?.payload || {};
    const haremAiCfg = nextState.emperor?.aiConfig || {};
    const postActionPerceived = engine.project(nextState);
    const sceneText = await composeHaremChamberScene(
      {
        consort: updatedConsort,
        action,
        perceivedView: postActionPerceived,
        narrativeStyle: payload.narrativeStyle || null,
        proseLength: payload.proseLength || null,
        writerPreset: payload.writerPreset ?? null,
        customAuthorNote: payload.customAuthorNote ?? null,
        hostStoryPrefix: safeHostPrefix,
        playerNote: payload.playerNote || payload.note || '',
        outcomeMeta: chamberEvt,
        gameId,
        aiConfig: haremAiCfg,
        useConversation,
      },
      agent,
      acceptAgent
    );

    const effSummary =
      actRes.receipts?.[0]?.summary ||
      `恩宠 ${updatedConsort.favor} · 情愫 ${updatedConsort.intimacy ?? '—'} · 醋意 ${updatedConsort.jealousy ?? '—'}`;
    const shouldOpenTheater =
      action !== 'cold_palace' &&
      payload.openTheater !== false &&
      haremAiCfg.autoOpenHaremTheater !== false;

    const sysOps = [
      {
        type: 'UPDATE_NPC_MEMORY',
        personId: consort.id,
        name: updatedConsort.name,
        kind: 'consort',
        impression: action === 'cold_palace' ? '惊惧凄凉，心存幽怨' : '红烛恩浓，情愫渐深',
        trust: Math.min(100, (updatedConsort.favor ?? 70)),
        fear: action === 'cold_palace' ? 78 : 24,
        bond: Math.min(100, (updatedConsort.intimacy ?? 55) + 6),
        lastTopic: sceneText.headline,
        rememberedQuote: sceneText.memoryQuote,
        secretKnown:
          action === 'pillow_talk'
            ? String(sceneText.whisperLine || sceneText.memoryQuote || '枕边深宫密闻').slice(0, 64)
            : '',
      },
      {
        type: 'RECORD_DAILY_LOG',
        text: `${sceneText.headline}（${sceneText.memoryQuote}）`,
      },
      {
        type: 'RECORD_DECREE_OUTCOME',
        outcome: {
          kind: 'harem_chamber',
          decreeText: payload.playerNote ? `「${String(payload.playerNote).slice(0, 48)}」` : `${consort.name} · ${sceneText.styleLabel}`,
          outcomeTier: sceneText.styleLabel || '旖旎深宫',
          headline: sceneText.headline,
          narrative: sceneText.narrative,
          effectsSummary: effSummary,
          courtReaction: {
            speaker: updatedConsort.name,
            title: updatedConsort.title || '宫妃',
            line: sceneText.whisperLine,
          },
          source: sceneText.source,
        },
      },
    ];
    if (shouldOpenTheater) {
      const theaterScene = buildHaremTheaterSceneFromChamber({
        consort: updatedConsort,
        action,
        chamberScene: sceneText,
        perceivedView: postActionPerceived,
        playerNote: payload.playerNote || payload.note || '',
        effectsSummary: effSummary,
        aiConfig: haremAiCfg,
      });
      sysOps.push({ type: 'SET_ACTIVE_AI_SCENE', scene: theaterScene });
    }
    if (sceneText.foreshadow) {
      sysOps.push({ type: 'PLANT_FORESHADOW_THREAD', ...sceneText.foreshadow });
    }
    for (const sop of sysOps) {
      const sr = engine.executeOperations(nextState, [sop], { actorRole: ACTOR_ROLES.SYSTEM });
      if (sr.committed) {
        nextState = sr.state;
        allEvents.push(...sr.events);
        allReceipts.push(...sr.receipts);
      }
    }

    return {
      state: nextState,
      events: allEvents,
      receipts: allReceipts,
      chamberScene: sceneText,
      turnEnd: false,
    };
  }

  // 4.94. Kunyu Global World Diplomacy AI Action (`WORLD_REGION_ACTION`)
  if (kind === INTENT_KINDS.WORLD_REGION_ACTION) {
    const regionId = String(payload.regionId || '').trim();
    if (!regionId) throw new Error('请先于《坤舆万国全图》择定一处海外邦国');
    const VALID_WORLD_MISSIONS = new Set([
      'explore', 'trade', 'ally', 'pressure', 'invade', 'vassalize', 'annex', 'subvert',
    ]);
    const normalizedMissionKind = VALID_WORLD_MISSIONS.has(payload.missionKind)
      ? payload.missionKind
      : 'explore';
    const perceived = engine.project(workingState);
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

  // 4.95. AI Policy Tree Branch Sprouting（「御笔续枝 · 衍生新策」）
  if (kind === INTENT_KINDS.SPROUT_AI_REFORM) {
    const parentId = String(payload.parentId || 'single_whip').trim();
    const ideaText = String(payload.ideaText || payload.prompt || '').trim();
    if (!ideaText) {
      throw new Error('请御笔写下欲续枝之新策构想');
    }
    const perceived = engine.project(workingState);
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

  // 4.96. Imperial Examination（「诏开恩科 · 钦点状元入朝」）
  if (kind === INTENT_KINDS.HOLD_IMPERIAL_EXAM) {
    const perceived = engine.project(workingState);
    const existingNames = Object.values(workingState.court.ministers || {}).map(m => m.name);
    const cand = await generateImperialExamCandidate(
      {
        focus: payload.focus || 'any',
        customPrompt: payload.customPrompt || '',
        chosenName: payload.chosenName || '',
        existingNames,
        perceivedView: perceived,
        gameId,
      },
      agent,
      acceptAgent
    );
    const recruitRes = engine.executeOperations(
      workingState,
      [
        {
          type: 'RECRUIT_EXAM_MINISTER',
          name: payload.chosenName ? String(payload.chosenName).trim().slice(0, 10) : cand.name,
          factionId: cand.factionId,
          governance: cand.governance,
          loyalty: cand.loyalty,
          integrity: cand.integrity,
          ambition: cand.ambition,
          prestige: cand.prestige,
          specialty: cand.specialty,
          examEssay: cand.examEssay,
        },
      ],
      { actorRole: ACTOR_ROLES.PLAYER }
    );
    if (!recruitRes.committed) {
      const reason = recruitRes.receipts.map(r => r.reason).filter(Boolean).join('；') || '殿试抡才受阻';
      throw new Error(reason);
    }

    let nextState = recruitRes.state;
    const allEvents = [...recruitRes.events];
    const allReceipts = [...recruitRes.receipts];
    const hiredName = payload.chosenName ? String(payload.chosenName).trim().slice(0, 10) : cand.name;
    const outRes = engine.executeOperations(
      nextState,
      [
        {
          type: 'RECORD_DECREE_OUTCOME',
          outcome: {
            kind: 'exam',
            decreeText: '诏开恩科 · 钦点今科状元',
            outcomeTier: '金榜题名',
            headline: `钦点今科状元「${hiredName}」入朝侍读！`,
            narrative: `【对策精华】${cand.examEssay} ${cand.otherRanksNote || ''}`,
            effectsSummary: `专长「${cand.specialty}」 · 治政 ${cand.governance} · 忠诚 ${cand.loyalty} · 清廉 ${cand.integrity}`,
            courtReaction: {
              speaker: hiredName,
              title: '新科状元',
              line: '臣一介寒微蒙天子钦点大魁，敢不以平生所学鞠躬尽瘁，报答知遇！',
            },
            source: cand.source,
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
      candidate: cand,
      turnEnd: false,
    };
  }

  // 4.97. Imperial Harem Selection（「钦选秀女 · 册封新妃入宫」）
  if (kind === INTENT_KINDS.HOLD_HAREM_SELECTION) {
    const perceived = engine.project(workingState);
    const existingNames = Object.values(workingState.harem.consorts || {}).map(c => c.name);
    const cand = await generateHaremSelectionCandidate(
      {
        preference: payload.preference || 'any',
        customPrompt: payload.customPrompt || '',
        chosenName: payload.chosenName || '',
        existingNames,
        perceivedView: perceived,
        gameId,
      },
      agent,
      acceptAgent
    );
    const inductedName = payload.chosenName ? String(payload.chosenName).trim().slice(0, 10) : cand.name;
    const indRes = engine.executeOperations(
      workingState,
      [
        {
          type: 'INDUCT_CONSORT',
          name: inductedName,
          rankTitle: cand.rankTitle,
          clanName: cand.clanName,
          favor: cand.favor,
          health: cand.health,
          scheming: cand.scheming,
          personality: cand.personality,
          secretNote: cand.secretNote,
        },
      ],
      { actorRole: ACTOR_ROLES.PLAYER }
    );
    if (!indRes.committed) {
      const reason = indRes.receipts.map(r => r.reason).filter(Boolean).join('；') || '选秀册封受阻';
      throw new Error(reason);
    }

    let nextState = indRes.state;
    const allEvents = [...indRes.events];
    const allReceipts = [...indRes.receipts];
    const outRes = engine.executeOperations(
      nextState,
      [
        {
          type: 'RECORD_DECREE_OUTCOME',
          outcome: {
            kind: 'selection',
            decreeText: '钦选秀女 · 册封六宫佳人',
            outcomeTier: '椒房添芳',
            headline: `册封${cand.clanName}「${inductedName}」为${cand.rankTitle}！`,
            narrative: `【性情】${cand.personality}。${cand.secretNote}`,
            effectsSummary: `位分「${cand.rankTitle}」 · 圣眷 ${cand.favor} · 凤体 ${cand.health} · 门第「${cand.clanName}」`,
            courtReaction: {
              speaker: inductedName,
              title: cand.rankTitle,
              line: '妾身叩谢陛下天恩，入宫自当谨守礼法、抚慰圣躬！',
            },
            source: cand.source,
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
      consortCandidate: cand,
      turnEnd: false,
    };
  }

  // 4.98. Compile Temple Title & Posthumous Verdict（「史官拟谥 · 《明史》先评」）
  if (kind === INTENT_KINDS.COMPILE_TEMPLE_VERDICT) {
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
      const polished = await polishTempleVerdictComment(verdict, engine.project(nextState), agent, acceptAgent);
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

  // 4.99. Update AI Dual-Model Routing, Prose Length, Narrative Style & Tavern Preset (`UPDATE_AI_CONFIG`)
  if (kind === INTENT_KINDS.UPDATE_AI_CONFIG) {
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

  // 5. Golden Hall Three-Minister Live Debate (04 金銮廷议·三臣唇枪舌剑争鸣)
  if (kind === INTENT_KINDS.CONVENE_COURT_DEBATE) {
    const topic = String(payload.topic || '').trim();
    if (!topic) throw new Error('请钦定廷议议题');
    const perceived = engine.project(workingState);
    const debate = await generateCourtDebate({
      topic,
      perceivedView: perceived,
      gameId,
      agent,
      acceptAgent,
      aiConfig: workingState.emperor?.aiConfig || null,
    });

    const prevHistory = Array.isArray(workingState.chronicle?.activeDebate?.history)
      ? workingState.chronicle.activeDebate.history
      : [];
    const debateToStore = { ...debate, history: prevHistory };
    const systemOps = [
      { type: 'RECORD_COURT_DEBATE', debate: debateToStore },
      ...debate.speeches.map(sp => ({
        type: 'RECORD_AUDIENCE_LINE',
        speaker: `${sp.speaker}（${sp.stance || sp.officeTitle}）`,
        text: sp.text,
        emotion: sp.emotion || '激昂',
      })),
    ];
    const res = engine.executeOperations(workingState, systemOps, { actorRole: ACTOR_ROLES.SYSTEM });
    return {
      state: res.state,
      events: res.events,
      receipts: res.receipts,
      turnEnd: false,
    };
  }

  // 5b. Live Solemn Morning Court Audience (奉天殿早朝 · 皇帝临轩发言 + 群臣劝谏奏对 + 实效落地)
  if (kind === INTENT_KINDS.SPEAK_IN_MORNING_COURT) {
    const text = String(payload.text || payload.speech || '').trim() || '诸卿奏明今月太仓、九边与四海民情虚实。';
    const perceived = engine.project(workingState);
    const prevDebate = workingState.chronicle?.activeDebate || null;
    const prevHistory = Array.isArray(prevDebate?.history) ? prevDebate.history : [];

    const audience = await generateMorningCourtAudience({
      playerSpeech: text,
      perceivedView: perceived,
      history: prevHistory,
      gameId,
      agent,
      acceptAgent,
      aiConfig: workingState.emperor?.aiConfig || null,
      hostStoryPrefix: safeHostPrefix,
    });

    let nextState = workingState;
    const allEvents = [];
    const allReceipts = [];
    const executedSummaries = [];

    if (Array.isArray(audience.safeOps) && audience.safeOps.length > 0) {
      for (const sop of audience.safeOps) {
        const opRes = engine.executeOperations(nextState, [sop], { actorRole: ACTOR_ROLES.PLAYER });
        if (opRes.committed) {
          nextState = opRes.state;
          allEvents.push(...opRes.events);
          allReceipts.push(...opRes.receipts);
          const s = opRes.receipts?.[0]?.summary;
          if (s) executedSummaries.push(s);
        }
      }
    }

    const combinedEffects = [
      ...new Set([
        ...(Array.isArray(audience.effectsSummary) ? audience.effectsSummary : []),
        ...executedSummaries,
      ]),
    ]
      .filter(Boolean)
      .slice(0, 6);

    const turnEntry = {
      id: `mc_${workingState.meta.turn}_${prevHistory.length + 1}`,
      kind: 'morning_court',
      topicSummary: audience.topicSummary || text.slice(0, 22),
      emperorLine: audience.emperorLine || text,
      emperorSpeech: audience.emperorLine || text,
      speeches: Array.isArray(audience.speeches) ? audience.speeches : [],
      outcomeSummary: audience.outcomeSummary || '',
      effectsSummary: combinedEffects,
      source: audience.source || 'offline_court',
      aiError: audience.aiError || null,
    };
    const nextHistory = [...prevHistory, turnEntry].slice(-10);

    const recordOps = [
      {
        type: 'RECORD_COURT_DEBATE',
        debate: {
          ...(prevDebate && typeof prevDebate === 'object' ? prevDebate : {}),
          kind: 'morning_court',
          topic: turnEntry.topicSummary,
          emperorLine: turnEntry.emperorLine,
          speeches: turnEntry.speeches,
          outcomeSummary: turnEntry.outcomeSummary,
          effectsSummary: turnEntry.effectsSummary,
          source: turnEntry.source,
          aiError: turnEntry.aiError,
          history: nextHistory,
        },
      },
      {
        type: 'RECORD_AUDIENCE_LINE',
        speaker: `圣谕临轩（${perceived.emperor?.name || '天子'}）`,
        text: turnEntry.emperorLine,
        emotion: '威严',
      },
      ...turnEntry.speeches.slice(0, 3).map(sp => ({
        type: 'RECORD_AUDIENCE_LINE',
        speaker: `${sp.speaker}（${sp.stance || sp.officeTitle || '廷臣'}）`,
        text: sp.text,
        emotion: sp.emotion || '激昂',
      })),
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
      morningCourtTurn: turnEntry,
      turnEnd: false,
    };
  }

  // 5c. Military Warfare — Recruit Garrison Troops (兵部 · 招兵扩军: -6万两, -5万石, +1.5万精兵)
  if (kind === INTENT_KINDS.RECRUIT_GARRISON_TROOPS) {
    const garrisonId = String(payload.garrisonId || '').trim();
    const garrison = workingState.military?.garrisons?.[garrisonId];
    if (!garrison) throw new Error('九边兵册查无此军镇');
    const silverCost = 60000;
    const grainCost = 50000;
    if ((workingState.fiscal?.treasuryTrue ?? 0) < silverCost) {
      throw new Error('太仓库银不足 6.0 万两，难以募兵扩编');
    }
    if ((workingState.fiscal?.granaryTrue ?? 0) < grainCost) {
      throw new Error('太仓存粮不足 5.0 万石，难以供给新募兵卒');
    }
    const troopsGain = Math.max(3000, Math.min(50000, Math.round(Number(payload.troopsGain ?? 15000))));
    const ops = [
      {
        type: 'APPLY_FISCAL_OUTCOME',
        treasuryDelta: -silverCost,
        granaryDelta: -grainCost,
        reason: `兵部为${garrison.name}募兵扩编`,
      },
      {
        type: 'RECRUIT_GARRISON_TROOPS',
        garrisonId,
        troopsGain,
      },
    ];
    const res = engine.executeOperations(workingState, ops, { actorRole: ACTOR_ROLES.PLAYER });
    if (!res.committed) {
      const reason = res.receipts.map(r => r.reason).filter(Boolean).join('；') || '募兵扩编受阻';
      throw new Error(reason);
    }
    return {
      state: res.state,
      events: res.events,
      receipts: res.receipts,
      turnEnd: false,
    };
  }

  // 5d. Military Warfare — Train & Equip Firearms (兵部 · 练兵列装火器: -8万两, 训练+12, 换装+1阶)
  if (kind === INTENT_KINDS.TRAIN_EQUIP_GARRISON) {
    const garrisonId = String(payload.garrisonId || '').trim();
    const garrison = workingState.military?.garrisons?.[garrisonId];
    if (!garrison) throw new Error('九边兵册查无此军镇');
    const silverCost = 80000;
    if ((workingState.fiscal?.treasuryTrue ?? 0) < silverCost) {
      throw new Error('太仓库银不足 8.0 万两，难以操演战阵与列装新式火器');
    }
    const ops = [
      {
        type: 'APPLY_FISCAL_OUTCOME',
        treasuryDelta: -silverCost,
        reason: `兵部督令${garrison.name}练兵列装火器`,
      },
      {
        type: 'TRAIN_EQUIP_GARRISON',
        garrisonId,
        trainingGain: Math.max(4, Math.min(25, Math.round(Number(payload.trainingGain ?? 12)))),
        upgradeEquipment: payload.upgradeEquipment !== false,
      },
    ];
    const res = engine.executeOperations(workingState, ops, { actorRole: ACTOR_ROLES.PLAYER });
    if (!res.committed) {
      const reason = res.receipts.map(r => r.reason).filter(Boolean).join('；') || '练兵列装受阻';
      throw new Error(reason);
    }
    return {
      state: res.state,
      events: res.events,
      receipts: res.receipts,
      turnEnd: false,
    };
  }

  // 5e. Military Warfare — Launch Garrison Offensive (兵部 · 挥师进攻 + 缴获战利品 + 完整战报弹窗)
  if (kind === INTENT_KINDS.LAUNCH_GARRISON_OFFENSIVE) {
    const garrisonId = String(payload.garrisonId || '').trim();
    const garrison = workingState.military?.garrisons?.[garrisonId];
    if (!garrison) throw new Error('九边兵册查无此军镇');

    const res = engine.executeOperations(
      workingState,
      [{ type: 'LAUNCH_GARRISON_OFFENSIVE', garrisonId }],
      { actorRole: ACTOR_ROLES.PLAYER }
    );
    if (!res.committed) {
      const reason = res.receipts.map(r => r.reason).filter(Boolean).join('；') || '当前兵粮士气不足，难以主动出击';
      throw new Error(reason);
    }

    let nextState = res.state;
    const allEvents = [...res.events];
    const allReceipts = [...res.receipts];
    const evt = res.events.find(e => e.type === 'GARRISON_OFFENSIVE_RESOLVED')?.payload || null;

    if (evt) {
      const postOps = [];
      if (evt.lootSilver > 0 || evt.lootGrain > 0) {
        postOps.push({
          type: 'APPLY_FISCAL_OUTCOME',
          treasuryDelta: evt.lootSilver || 0,
          granaryDelta: evt.lootGrain || 0,
          reason: `${evt.garrisonName}出击${evt.tier}缴获军资`,
        });
      }
      postOps.push({
        type: 'APPLY_EMPEROR_DELTA',
        prestigeDelta: evt.prestigeDelta || 0,
        talentKey: 'martial',
        talentDelta: evt.tier === '大捷' ? 3 : evt.tier === '险胜' ? 2 : 1,
        mood: evt.tier === '大捷' || evt.tier === '险胜' ? '振奋' : '沉凝',
        reason: `${evt.garrisonName}挥师出击战果「${evt.tier}」`,
      });

      const narrativeMap = {
        大捷: `${evt.garrisonName}三军闻旨誓师出塞，火器齐发、步骑并进，一举击破敌锋！敌军狼狈北遁，我军缴获大批牛羊银粮，边关敌压骤降至 ${evt.enemyPressureAfter}！`,
        险胜: `${evt.garrisonName}将士浴血死战，虽损兵 ${(evt.casualties / 10000).toFixed(2)} 万，终凭锐气与火器击退敌骑，夺获敌营辎重，敌压压减至 ${evt.enemyPressureAfter}。`,
        僵持: `${evt.garrisonName}出击遇敌顽抗，双方于关外拉锯十日各有死伤，虽稍挫敌锋（敌压 ${evt.enemyPressureAfter}），仍须续补粮草、加紧练兵以图大举。`,
        失利: `${evt.garrisonName}轻进遇伏，粮道受阻而折兵 ${(evt.casualties / 10000).toFixed(2)} 万，敌军气焰复炽（敌压升至 ${evt.enemyPressureAfter}），请陛下速筹援饷火器以重整旗鼓！`,
      };
      const effectsParts = [
        `战果：${evt.tier}（预估胜率 ${evt.winChance}%）`,
        `敌压：${evt.enemyPressureAfter}`,
        `战损：${evt.casualties} 人`,
        `消耗存粮 10 日`,
      ];
      if (evt.lootSilver > 0) effectsParts.push(`缴获军银 +${(evt.lootSilver / 10000).toFixed(1)} 万两`);
      if (evt.lootGrain > 0) effectsParts.push(`缴获军粮 +${(evt.lootGrain / 10000).toFixed(1)} 万石`);
      if (evt.prestigeDelta) effectsParts.push(`圣望 ${evt.prestigeDelta > 0 ? '+' : ''}${evt.prestigeDelta}`);

      postOps.push({
        type: 'RECORD_DECREE_OUTCOME',
        outcome: {
          kind: 'military_offensive',
          decreeText: `敕令${evt.garrisonName}挥师主动出击`,
          outcomeTier: `边关战报 · ${evt.tier}`,
          headline: `【${evt.tier}】${evt.garrisonName}关外会战捷报`,
          narrative: narrativeMap[evt.tier] || res.receipts?.[0]?.summary || '边关战报已星夜递至御前。',
          effectsSummary: effectsParts.join(' · '),
          courtReaction: {
            speaker: garrison.commanderName || '边镇总兵',
            title: `${evt.garrisonName}主将`,
            line:
              evt.tier === '大捷' || evt.tier === '险胜'
                ? '托陛下洪福与火器军饷之利，三军死战破敌，谨献露布捷报！'
                : '臣指挥失察致三军受挫，恳请陛下宽限整军、增拨火炮粮饷，臣必戴罪立功！',
          },
          source: 'military_kernel',
        },
      });

      const postRes = engine.executeOperations(nextState, postOps, { actorRole: ACTOR_ROLES.SYSTEM });
      if (postRes.committed) {
        nextState = postRes.state;
        allEvents.push(...postRes.events);
        allReceipts.push(...postRes.receipts);
      }
    }

    return {
      state: nextState,
      events: allEvents,
      receipts: allReceipts,
      battleReport: evt,
      turnEnd: false,
    };
  }

  // 6. Warm Pavilion / Kunning Palace Audience Dialogue (07 暖阁召对 + Actionable Counsel Card)
  if (kind === INTENT_KINDS.AUDIENCE_SPEAK) {
    const text = String(payload.text || '').trim();
    if (!text) throw new Error('召对问话不可为空');
    const perceived = engine.project(workingState);
    const reply = await generateAudienceResponse({
      subjectKind: payload.subjectKind || 'minister',
      subjectId: payload.subjectId,
      playerText: text,
      perceivedView: perceived,
      gameId,
      agent,
      acceptAgent,
      useConversation,
      aiConfig: workingState.emperor?.aiConfig || null,
      hostStoryPrefix: safeHostPrefix,
    });

    const lineOps = [
      {
        type: 'RECORD_AUDIENCE_LINE',
        speaker: `圣谕（${perceived.emperor.name}）`,
        text,
        emotion: '威严',
      },
      {
        type: 'RECORD_AUDIENCE_LINE',
        speaker: reply.speaker,
        text: reply.reply,
        emotion: reply.emotion,
        suggestion: reply.suggestion || null,
      },
    ];
    const res = engine.executeOperations(workingState, lineOps, { actorRole: ACTOR_ROLES.SYSTEM });
    return {
      state: res.state,
      events: res.events,
      receipts: res.receipts,
      turnEnd: false,
    };
  }

  // 6b. Imperial Delegation Governance Playstyle (全权委政首辅 / 司礼监代批 / 收回亲政)
  if (kind === INTENT_KINDS.DELEGATE_COURT_GOVERNANCE) {
    const mode = ['chancellor', 'eunuch', 'personal'].includes(payload.mode) ? payload.mode : 'chancellor';
    const handlePendingNow = payload.handlePendingNow !== false;
    const permanent = payload.permanent !== false;
    const court = workingState.court || {};
    const ops = [];

    if (mode === 'personal') {
      ops.push({ type: 'SET_GOVERNANCE_MODE', mode: 'personal' });
      ops.push({
        type: 'APPLY_EMPEROR_DELTA',
        prestigeDelta: 5,
        dreadDelta: 4,
        stressDelta: 4,
        mood: '威严',
        reason: '收回乾纲亲御早朝',
      });
      ops.push({ type: 'SHIFT_COURT_FACTION', factionId: 'imperial_loyalist', powerDelta: 5 });
      ops.push({
        type: 'RECORD_DECREE_OUTCOME',
        outcome: {
          id: `gov_personal_${workingState.meta.turn}_${(workingState.chronicle?.recentOutcomes?.length || 0) + 1}`,
          headline: '乾纲独断 · 皇帝收回大权亲政！',
          decreeText: '自今日起，天下章奏尽归朕亲览裁决，百司各守职分！',
          outcomeTier: '天子亲政',
          narrative: '午门钟鼓齐鸣，你重登奉天殿御座，下旨收回此前委托内阁与司礼监的代决之权。满朝文武俯伏听宣，不敢稍有懈怠。',
          effectsSummary: '朝政模式切换为「皇帝亲政」 · 圣望 +5 · 帝威 +4 · 帝党势力 +5',
          courtReaction: { speaker: '百官公卿', line: '陛下乾纲独断，实乃社稷之福！臣等敢不竭股肱之力！' },
        },
      });
    } else {
      const isEunuch = mode === 'eunuch';
      const officeKey = isEunuch ? 'ceremonial_eunuch' : 'grand_secretary';
      const holderId = court.offices?.[officeKey];
      const holder = (holderId && court.ministers?.[holderId]) || Object.values(court.ministers || {})[0] || null;
      const holderName = holder?.name || (isEunuch ? '司礼监掌印' : '内阁首辅');
      const roleTitle = isEunuch ? '司礼监掌印' : '内阁首辅';
      const pendingCount = Array.isArray(court.pendingMemorials) ? court.pendingMemorials.length : 0;

      if (permanent) {
        ops.push({ type: 'SET_GOVERNANCE_MODE', mode });
      }
      if (handlePendingNow) {
        ops.push({ type: 'DELEGATE_RESOLVE_MEMORIALS', delegateRole: mode });
      }

      const gov = holder?.governance ?? 75;
      const integ = holder?.integrity ?? 65;
      const amb = holder?.ambition ?? 40;
      const effectsParts = [];
      let narrative = '';
      let outcomeTier = isEunuch ? '司礼代批' : '委政首辅';

      if (isEunuch) {
        ops.push({
          type: 'APPLY_FISCAL_OUTCOME',
          innerTreasuryDelta: 65000,
          corruptionDelta: 2,
          reason: `${holderName}代行批红并催缴矿税充实内帑`,
        });
        ops.push({ type: 'SHIFT_COURT_FACTION', factionId: 'qingliu', powerDelta: -4 });
        ops.push({
          type: 'APPLY_EMPEROR_DELTA',
          stressDelta: -12,
          healthDelta: 3,
          mood: '舒泰',
          reason: '委任司礼监代批得以歇息',
        });
        effectsParts.push(
          `代决奏折 ${handlePendingNow ? pendingCount : 0} 份`,
          '内帑 +6.5万两',
          '劳心 -12',
          '清流势力 -4',
          '司礼势力上升',
          '贪腐 +2'
        );
        narrative = `你将朱笔与批红之权暂托${roleTitle}·${holderName}。内廷办事雷厉风行，不仅代批了御案积折，更借矿税榷关替你搜罗了一笔内帑私银；然东林清流私下颇有微词，内廷权焰亦随之高涨。`;
      } else if (gov >= 72 && integ >= 62) {
        ops.push({
          type: 'APPLY_FISCAL_OUTCOME',
          treasuryDelta: 60000,
          corruptionDelta: -2,
          reason: `贤相${holderName}代行理政清核钱粮`,
        });
        ops.push({ type: 'APPLY_STRATA_SHOCK', groupId: 'yeoman', satisfactionDelta: 3 });
        ops.push({
          type: 'APPLY_EMPEROR_DELTA',
          stressDelta: -14,
          healthDelta: 4,
          mood: '清朗',
          reason: '委政贤相垂拱而治',
        });
        outcomeTier = '垂拱治平';
        effectsParts.push(
          `首辅代决奏折 ${handlePendingNow ? pendingCount : 0} 份`,
          '太仓库银 +6.0万两',
          '贪腐 -2',
          '自耕农 +3',
          '劳心 -14 · 龙体 +4',
          `${holderName}权势渐增`
        );
        narrative = `你垂拱深宫，将朝堂一应常政全权委托${roleTitle}·${holderName}调度。幸而${holderName}老成持重、治政干练，条分缕析批完积折并督催钱粮入库，让你得以腾出全部精力游幸后宫或微服巡游——只是六部堂官如今遇事渐先请示首辅，内阁权势已悄然看涨。`;
      } else {
        ops.push({
          type: 'APPLY_FISCAL_OUTCOME',
          treasuryDelta: -35000,
          corruptionDelta: 3,
          reason: `${holderName}专权代政门生故吏趁机渔利`,
        });
        ops.push({
          type: 'APPLY_EMPEROR_DELTA',
          stressDelta: -12,
          healthDelta: 3,
          mood: '温润',
          reason: '暂离案牍烦忧',
        });
        outcomeTier = '权相暗炽';
        effectsParts.push(
          `代决奏折 ${handlePendingNow ? pendingCount : 0} 份`,
          '太仓库银 -3.5万两',
          '贪腐 +3',
          '劳心 -12',
          `${holderName}野心与派系势力大增！`
        );
        narrative = `你将朝政全权托付给${roleTitle}·${holderName}。你固然清闲舒心，但${holderName}野心颇炽（野心 ${amb}），其门生党羽趁机大肆安插亲信、上下其手。若久不制衡或遣锦衣卫敲打，恐生权相专政之患！`;
      }

      ops.push({
        type: 'RECORD_DECREE_OUTCOME',
        outcome: {
          id: `gov_del_${workingState.meta.turn}_${(workingState.chronicle?.recentOutcomes?.length || 0) + 1}`,
          headline: permanent
            ? `【长期委政】${roleTitle}·${holderName}受命总揽常政！`
            : `【本月代政】${roleTitle}·${holderName}已代毕本月章奏`,
          decreeText: permanent
            ? `着${roleTitle}${holderName}总领日常票拟批办，朕垂拱而治，紧要军国大事仍须密奏！`
            : `本月常折着交${roleTitle}${holderName}妥为拟办，朕今日退朝休养。`,
          outcomeTier,
          narrative,
          effectsSummary: effectsParts.join(' · '),
          courtReaction: {
            speaker: holderName,
            line: isEunuch
              ? '奴婢叩谢皇爷天恩！外朝那些酸儒只管交给奴婢应对，皇爷尽管回宫安心歇息！'
              : '臣蒙圣上托付心腹重任，必当鞠躬尽瘁、不负陛下知遇之恩！',
          },
        },
      });
    }

    const res = engine.executeOperations(workingState, ops, { actorRole: ACTOR_ROLES.SYSTEM });
    return {
      state: res.state,
      events: res.events,
      receipts: res.receipts,
      turnEnd: false,
    };
  }

  // 6c. Morning Court Quick Statecraft Actions (当廷考成肃贪 / 当廷减税安民 / 当廷星夜援边)
  if (kind === INTENT_KINDS.MORNING_COURT_ACTION) {
    const action = String(payload.action || 'crackdown');
    const ops = [];
    if (action === 'crackdown') {
      ops.push({ type: 'APPLY_FISCAL_OUTCOME', treasuryDelta: 50000, corruptionDelta: -5, reason: '奉天殿当廷考成追赃肃贪' });
      ops.push({
        type: 'APPLY_EMPEROR_DELTA',
        dreadDelta: 6,
        prestigeDelta: 3,
        stressDelta: 6,
        mood: '威严',
        reason: '当廷雷霆督责百官',
      });
      ops.push({
        type: 'RECORD_DECREE_OUTCOME',
        outcome: {
          id: `court_crack_${workingState.meta.turn}_${(workingState.chronicle?.recentOutcomes?.length || 0) + 1}`,
          headline: '奉天殿雷霆考成 · 廷杖肃贪震百司！',
          decreeText: '限期追缴六部亏空，凡敷衍塞责、贪墨克扣者严惩不贷！',
          outcomeTier: '铁腕肃政',
          narrative: '你在早朝殿上厉声拍案，责成六科与都察院严核部院账册。贪墨书吏闻风丧胆，当场补缴积年亏欠五万两，满朝风气为之一肃，只是圣躬亦耗费了几分心神。',
          effectsSummary: '太仓库银 +5.0万两 · 贪腐 -5 · 帝威 +6 · 圣望 +3 · 劳心 +6',
          courtReaction: { speaker: '都察院左都御史', line: '陛下雷霆震怒，百司莫不凛然！臣即刻核办各部滞案！' },
        },
      });
    } else if (action === 'tax_relief') {
      ops.push({ type: 'APPLY_FISCAL_OUTCOME', treasuryDelta: -40000, reason: '奉天殿当廷降旨蠲免灾区钱粮' });
      ops.push({ type: 'APPLY_STRATA_SHOCK', groupId: 'yeoman', satisfactionDelta: 7 });
      ops.push({ type: 'APPLY_STRATA_SHOCK', groupId: 'vagrant', satisfactionDelta: 6 });
      ops.push({
        type: 'APPLY_EMPEROR_DELTA',
        prestigeDelta: 5,
        stressDelta: -4,
        mood: '清朗',
        reason: '轻徭薄赋民心感戴',
      });
      ops.push({
        type: 'RECORD_DECREE_OUTCOME',
        outcome: {
          id: `court_relief_${workingState.meta.turn}_${(workingState.chronicle?.recentOutcomes?.length || 0) + 1}`,
          headline: '当廷颁诏减税赈荒 · 天下苍生感戴！',
          decreeText: '朕念黎民疾苦，着即拨银四万两蠲免重灾州县赋税！',
          outcomeTier: '仁政安民',
          narrative: '早朝之上你断然力排加派之议，当廷颁旨减免重灾州县赋税。消息传出午门，士林交口称赞，四方流民与自耕农怨气顿消大半。',
          effectsSummary: '太仓库银 -4.0万两 · 自耕农 +7 · 流民 +6 · 帝王圣望 +5',
          courtReaction: { speaker: '内阁首辅', line: '民为邦本，本固邦宁！陛下此举胜过十万雄兵！' },
        },
      });
    } else if (action === 'military_aid') {
      ops.push({ type: 'APPLY_FISCAL_OUTCOME', treasuryDelta: -60000, reason: '当廷急拨犒军赏银驰援边关' });
      ops.push({ type: 'BOOST_GARRISON_MORALE', bonus: 10 });
      ops.push({ type: 'APPLY_STRATA_SHOCK', groupId: 'military', satisfactionDelta: 6 });
      ops.push({
        type: 'RECORD_DECREE_OUTCOME',
        outcome: {
          id: `court_mil_${workingState.meta.turn}_${(workingState.chronicle?.recentOutcomes?.length || 0) + 1}`,
          headline: '兵部急递犒军赏银 · 三军士气大振！',
          decreeText: '着户部即刻拨发犒军银六万两，星夜解送前线各镇！',
          outcomeTier: '振军经武',
          narrative: '你在奉天殿当廷敕令户部开库拨银犒赏各边将士。快马驿递传出京师，前线诸镇军心大振，将士人人思奋。',
          effectsSummary: '太仓库银 -6.0万两 · 三军军心 +10 · 军户 +6',
          courtReaction: { speaker: '兵部尚书', line: '皇上体恤边军，三军将士定当死战报国！' },
        },
      });
    } else {
      ops.push({ type: 'TRANSFER_INNER_TREASURY', amount: Math.min(200000, Math.max(50000, workingState.fiscal?.innerTreasury || 0)) });
      ops.push({
        type: 'RECORD_DECREE_OUTCOME',
        outcome: {
          id: `court_inner_${workingState.meta.turn}_${(workingState.chronicle?.recentOutcomes?.length || 0) + 1}`,
          headline: '御用内帑发银济国 · 百官感泣！',
          decreeText: '着发大内私库银两充入太仓，以济军国急需！',
          outcomeTier: '损上益下',
          narrative: '你亲命司礼监打开大内库藏，拨出皇室私蓄补贴国库太仓。满朝文武无不动容，直称圣主克己奉公。',
          effectsSummary: '内帑转入太仓 · 缓解燃眉欠饷',
          courtReaction: { speaker: '户部尚书', line: '陛下不惜私帑以济天下，臣等唯有竭诚理财以报圣恩！' },
        },
      });
    }

    const res = engine.executeOperations(workingState, ops, { actorRole: ACTOR_ROLES.SYSTEM });
    return {
      state: res.state,
      events: res.events,
      receipts: res.receipts,
      turnEnd: false,
    };
  }

  // 7. Advance Monthly Turn (12-Step Settlement + Monthly Realm Pulse + AI Drama Director + Comprehensive Monthly Report)
  if (kind === INTENT_KINDS.END_MONTH) {
    return runMonthlySettlementPipeline({
      engine,
      workingState,
      gameId,
      agent,
      acceptAgent,
    });
  }

  throw new Error(`未知的行动意图类型: ${String(kind)}`);
}
