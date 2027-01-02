import { reignPetition } from './reign-petitions.mjs';
import { assignmentReturnOps } from './assignment-returns.mjs';
import { ACTOR_ROLES } from '../kernel/contracts.mjs';
import { generateEmergentMonthlyMemorial, generateHistorianPolish } from './ports.mjs';
import { simulateMonthlyRealmPulse, buildMonthlyGazette, monthlyOpening } from './monthly-report.mjs';
import { buildAiImperialCounsel } from './context-builder.mjs';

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

export function tryDetonateDueForeshadow(state, elapsedDays) {
  const threads = Array.isArray(state.emperor?.foreshadowThreads)
    ? state.emperor.foreshadowThreads
    : [];
  let due = null;
  for (const t of threads) {
    if (!t || t.resolved) continue;
    const rem = Number(t.dueInDays ?? 1) - elapsedDays;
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

export async function runMonthlySettlementPipeline({
  engine,
  workingState,
  gameId,
  agent,
  acceptAgent,
}) {
  const beforePerceived = engine.project(workingState, { latestOnly: true });
  const { state: settledState, turnReport: simulation } = engine.endMonthlyTurn(workingState);
  // Last month's closing events still feed domain reactions and the chronicle.
  // Only fresh facts should reach the gazette, narrative agents and host again.
  const turnReport = Object.freeze({
    ...simulation,
    events: Object.freeze(simulation.events.filter(event => !event.reportedAtClose)),
  });
  let finalState = settledState;
  const extraEvents = [];
  const receipts = [];

  // 7a. Deterministic Monthly Macro Realm Pulse (agriculture/trade/river/frontier/scholarly monthly developments)
  const realmPulse = simulateMonthlyRealmPulse(
    beforePerceived,
    engine.project(finalState, { latestOnly: true }),
    turnReport.events
  );
  if (realmPulse && Array.isArray(realmPulse.ops) && realmPulse.ops.length > 0) {
    const pulseRes = engine.executeOperations(finalState, realmPulse.ops, {
      actorRole: ACTOR_ROLES.SYSTEM,
      atomic: true,
    });
    if (!pulseRes.committed) {
      throw new Error(pulseRes.receipts.find(r => r.reason)?.reason || '月度事件结算失败');
    }
    finalState = pulseRes.state;
    extraEvents.push(...pulseRes.events);
    receipts.push(...pulseRes.receipts);
  }

  // 7b. Inject 1 fresh Emergent Twist Memorial (or detonate due Foreshadow Thread!) & Comprehensive Monthly Gazette
  const settledPerceived = engine.project(finalState, { latestOnly: true });
  const seenTwistIds = Array.isArray(finalState.chronicle?.seenTwistIds)
    ? finalState.chronicle.seenTwistIds
    : [];
  const dueForeshadow = tryDetonateDueForeshadow(finalState, 0);
  let emergent;
  let polishedCommentary = null;
  const monthAiCfg = finalState.emperor?.aiConfig || null;
  if (dueForeshadow?.memorial) {
    emergent = {
      memorial: dueForeshadow.memorial,
      twistId: dueForeshadow.memorial.templateId,
      source: 'foreshadow_payoff',
    };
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
    const ops = [{ type: 'INJECT_EMERGENT_MEMORIAL', memorial: emergent.memorial }];
    const followUp = dueForeshadow?.memorial ? reignPetition(settledPerceived, turnReport.events) : emergent;
    if (dueForeshadow?.memorial) {
      if (followUp) ops.push({ type: 'INJECT_EMERGENT_MEMORIAL', memorial: followUp.memorial });
      ops.push({ type: 'PLANT_FORESHADOW_THREAD', resolveThreadId: dueForeshadow.thread.id });
    }
    const memRes = engine.executeOperations(finalState, ops, { actorRole: ACTOR_ROLES.SYSTEM, atomic: true });
    if (!memRes.committed) {
      throw new Error(memRes.receipts.find(r => r.reason)?.reason || '月末急奏未能呈递');
    }
    finalState = memRes.state;
    if (followUp?.source === 'reign_return') {
      const order = finalState.campaign.decisions.find(row => row.turn === followUp.orderTurn);
      const { id, title, authorId } = followUp.memorial;
      if (order) order.followUp = { id, title, authorId };
    }
    extraEvents.push(...memRes.events);
    receipts.push(...memRes.receipts);
  }

  const returns = assignmentReturnOps(finalState);
  if (returns.length) {
    const result = engine.executeOperations(finalState, returns, { actorRole: ACTOR_ROLES.SYSTEM, atomic: true });
    if (!result.committed) throw new Error(result.receipts.find(r => r.reason)?.reason || '复命折未能呈递');
    finalState = result.state;
    extraEvents.push(...result.events);
    receipts.push(...result.receipts);
  }

  const postMemoPerceived = engine.project(finalState, { latestOnly: true });
  const gazette = buildMonthlyGazette(postMemoPerceived, [...turnReport.events, ...extraEvents], {
    beforePerceivedView: beforePerceived,
    openingSnapshot: workingState.chronicle.openingSnapshot,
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
    receipts.push(...gazRes.receipts);
  }

  if (polishedCommentary) {
    const polRes = engine.executeOperations(
      finalState,
      [{ type: 'APPEND_HISTORIAN_COMMENTARY', commentary: polishedCommentary }],
      { actorRole: ACTOR_ROLES.SYSTEM }
    );
    if (polRes.committed) finalState = polRes.state;
  }

  finalState.chronicle.openingSnapshot = monthlyOpening(postMemoPerceived);
  finalState.chronicle.turnFacts = finalState.chronicle.turnFacts.map(event => ({
    ...event, reportedAtClose: true,
  }));
  return {
    state: finalState,
    events: [...turnReport.events, ...extraEvents],
    receipts,
    turnReport,
    aiAdvisorHints: buildAiImperialCounsel(postMemoPerceived),
    turnEnd: true,
  };
}
