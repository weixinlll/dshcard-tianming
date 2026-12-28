import { frontStatus } from '../kernel/frontier.mjs';
import { courtIsOpen } from '../kernel/court-session.mjs';
import { assignmentDecision, assignmentReply } from './first-assignment.mjs';
import { ACTOR_ROLES } from '../kernel/contracts.mjs';
import { resolveFreeformEdictWithTwist } from './ports.mjs';

export async function applyOrders({ engine, workingState, payload }) {
  let ops = Array.isArray(payload.ops) ? payload.ops : [];
  const debate = workingState.chronicle.activeDebate;
  if (payload.debateId) {
    if (!courtIsOpen(workingState.emperor)) throw new Error('本周已经退朝，安寝至下周再议');
    if (debate?.kind !== 'formal' || debate.id !== payload.debateId || debate.adoptedIndex != null ||
        debate.turn !== workingState.meta.turn || debate.dayNumber !== workingState.emperor.dayNumber) {
      throw new Error('此议已办或已过时，请重新廷议');
    }
    const ruling = debate.rulings[payload.rulingIndex];
    if (!Number.isInteger(payload.rulingIndex) || !ruling?.ops?.length) throw new Error('此议尚无可执行的政令');
    ops = [...ruling.ops];
    if (!ops.some(op => op.type === 'QUEUE_EDICT')) {
      ops.push({ type: 'QUEUE_EDICT', title: ruling.label, handlerId: debate.speeches[payload.rulingIndex].speakerId });
    }
  } else if (payload.counselLineId) {
    const lines = workingState.chronicle.audienceLines;
    const line = lines.find(item => item.id === payload.counselLineId);
    if (!line?.suggestion?.ops?.length || line.adopted) throw new Error('此议已办或已失效');
    if (line.subjectId?.startsWith('front.') && (line.turn !== workingState.meta.turn ||
        line.speaker !== frontStatus(workingState, line.subjectId.slice(6)).name)) {
      throw new Error('边情已变，请再问主将');
    }
    if (line.subjectId && lines.findLast(item => item.subjectId === line.subjectId) !== line) {
      throw new Error('此人已有新奏对，请查看最新建议');
    }
    ops = [...line.suggestion.ops, { type: 'MARK_COUNSEL_ADOPTED', lineId: line.id }];
  }
  if (ops.length === 0) {
    throw new Error('未提供待执行的政令操作');
  }
  const changes = ops.filter(op => op.type !== 'QUEUE_EDICT' && op.type !== 'MARK_COUNSEL_ADOPTED');
  if (changes.length === 1 && changes[0].type === 'SET_SEA_BAN_POLICY' &&
      changes[0].policy === workingState.diplomacy.seaBanPolicy) throw new Error('已按此例执行');
  const res = engine.executeOperations(workingState, ops, { atomic: true });
  if (!res.committed) {
    const reason = res.receipts.map(r => r.reason).filter(Boolean).join('；') || '政令前置条件未满足';
    throw new Error(reason);
  }
  if (payload.debateId) {
    res.state.chronicle.activeDebate = { ...debate, adoptedIndex: payload.rulingIndex };
  }
  return {
    state: res.state,
    events: res.events,
    receipts: res.receipts,
    turnEnd: false,
  };
}

export async function resolveMemorial({ engine, workingState, kind, payload }) {
  const mem = (workingState.court.pendingMemorials || []).find(m => m.id === payload.memorialId);
  if (!mem) {
    throw new Error('该奏疏已批红归档');
  }
  const option = mem.options?.find(o => o.id === payload.optionId);
  if (!option) throw new Error('该批复选项已失效，请重新阅折');
  const decision = assignmentDecision(workingState, mem, option.id, payload.rescriptText || option.rescriptText);
  const combinedOps = [
    {
      type: 'RESOLVE_MEMORIAL',
      memorialId: mem.id,
      optionId: option?.id || 'custom',
      rescriptText: payload.rescriptText || option?.rescriptText,
    },
    ...(option?.ops || []),
    ...(decision ? [decision] : []),
  ];
  const res = engine.executeOperations(workingState, combinedOps, { atomic: true });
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
      .filter(r => r.status === 'feasible' && !['RESOLVE_MEMORIAL', 'UPDATE_NPC_MEMORY'].includes(r.op?.type) && r.summary)
      .map(r => r.summary)
      .slice(0, 5);
    const outcomeOp = {
      type: 'RECORD_DECREE_OUTCOME',
      outcome: {
        kind: 'memorial',
        decreeText: decision ? option.label.split(' · ')[0] : option.label || mem.title,
        outcomeTier: mem.urgency === 'urgent' ? '雷霆乾断' : '御笔朱批',
        headline: `已批红${mem.title}`,
        narrative: payload.rescriptText || option?.rescriptText || '知道了，着依议办理，钦此。',
        effectsSummary: effectsSummary.length ? effectsSummary : ['旨意已交六科颁行天下'],
        courtReaction: decision ? {
          speaker: decision.name,
          title: decision.assignment.report ? '复命结案' : '初任回奏',
          line: decision.assignment.report
            ? decision.assignment.acknowledgement
            : assignmentReply(decision.assignment) + (decision.assignment.returnDue ? '下月我带凭据来复命。' : ''),
        } : {
          speaker: mem.authorName || '通政司',
          title: '呈奏堂官',
          line: '臣奉朱批星夜遵办，敢不竭力图报圣恩！',
        },
        source: decision ? 'assignment' : mem.source || 'emergent',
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

export async function issueEdict({ engine, workingState, payload, gameId, agent, acceptAgent }) {
  const text = String(payload.text || '').trim();
  if (!text) throw new Error('圣旨或朱批内容不可为空');
  const targetMemorialId = payload.memorialId ? String(payload.memorialId) : null;
  const targetMemorial = targetMemorialId
    ? (workingState.court?.pendingMemorials || []).find(m => m.id === targetMemorialId) || null
    : null;
  if (targetMemorialId && !targetMemorial) throw new Error('该奏疏已批红归档');
  const perceived = engine.project(workingState, { latestOnly: true });
  const edictSeq = (workingState.chronicle?.nextOutcomeSeq ?? workingState.chronicle?.recentOutcomes?.length ?? 0) + 1;

  const resolved = await resolveFreeformEdictWithTwist(text, perceived, {
    memorial: targetMemorial && {
      title: targetMemorial.title,
      authorName: targetMemorial.authorName,
      excerpt: String(targetMemorial.excerpt || '').slice(0, 140),
    },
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
      atomic: true,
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
    nextState = twistRes.state;
    allEvents.push(...twistRes.events);
    allReceipts.push(...twistRes.receipts);
  }

  // 4c. Dismiss target memorial if handwritten reply, inject follow-up chain memorial + record outcome
  const systemOps = [];
  if (targetMemorial) {
    const decision = assignmentDecision(workingState, targetMemorial, 'custom', text);
    if (decision) systemOps.push(decision);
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
  if (resolved.outcome) {
    systemOps.push({
      type: 'RECORD_DECREE_OUTCOME',
      outcome: {
        ...resolved.outcome,
        effectsSummary: allReceipts.length
          ? allReceipts.map(r => r.status === 'feasible' ? r.summary : `未执行 · ${r.reason}`)
          : ['本次批复已记入起居注'],
        decreeText: text,
        followUpMemorialTitle,
      },
    });
  }
  if (systemOps.length > 0) {
    const sysRes = engine.executeOperations(nextState, systemOps, { actorRole: ACTOR_ROLES.SYSTEM, atomic: true });
    if (!sysRes.committed) throw new Error(sysRes.receipts.find(r => r.reason)?.reason || '批复归档失败');
    nextState = sysRes.state;
    allEvents.push(...sysRes.events);
    allReceipts.push(...sysRes.receipts);
  }

  return {
    state: nextState,
    events: allEvents,
    receipts: allReceipts,
    interpreterSource: resolved.source,
    turnEnd: false,
  };
}
