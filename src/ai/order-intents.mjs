import { frontStatus } from '../kernel/frontier.mjs';
import { courtIsOpen } from '../kernel/court-session.mjs';
import { assignmentDecision, assignmentReply } from './first-assignment.mjs';
import { ACTOR_ROLES } from '../kernel/contracts.mjs';
import { resolveFreeformEdictWithTwist } from './ports.mjs';
import { edictPlan } from './edict-parser.mjs';
import { orderTerms } from '../kernel/order-terms.mjs';

export async function applyOrders({ engine, workingState, payload }) {
  let ops = Array.isArray(payload.ops) ? payload.ops : [];
  if (ops.some(op => ['INTIMATE_CHAMBER_ACTION', 'PERFORM_EMPEROR_ACTIVITY', 'SKIP_COURT_TO_HAREM',
    'DELEGATE_RESOLVE_MEMORIALS', 'SET_GOVERNANCE_MODE', 'RESOLVE_MEMORIAL', 'DISMISS_MEMORIAL_BY_RESCRIPT'].includes(op.type))) {
    throw new Error('请从对应去处确认行程与精力');
  }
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

// Record the committed receipt, including any enforced spending limits, on the
// same unpublished draft. Only the final state is returned to the host.
function commitRuling(engine, state, orders, memorial, optionId, text) {
  const result = engine.executeOperations(state, orders, { atomic: true });
  if (!result.committed) throw new Error(result.receipts.find(r => r.reason)?.reason || '朱批执行受阻');
  const decision = assignmentDecision(state, memorial, optionId, text, result.receipts);
  if (!decision) return result;
  const saved = engine.executeOperations(result.state, [decision], { actorRole: ACTOR_ROLES.SYSTEM });
  if (!saved.committed) throw new Error(saved.receipts[0]?.reason || '原案未能归档');
  return {
    state: saved.state, decision, events: [...result.events, ...saved.events],
    receipts: [...result.receipts, ...saved.receipts],
  };
}

export async function resolveMemorial({ engine, workingState, payload }) {
  const mem = (workingState.court.pendingMemorials || []).find(m => m.id === payload.memorialId);
  if (!mem) {
    throw new Error('该奏疏已批红归档');
  }
  const option = mem.options?.find(o => o.id === payload.optionId);
  if (!option) throw new Error('该批复选项已失效，请重新阅折');
  const text = payload.rescriptText || option.rescriptText || option.label;
  const orders = signedOrders(workingState, { optionId: option.id, ops: option.ops || [] }, text, mem.id);
  const res = commitRuling(engine, workingState, orders, mem, option.id, text);
  const { decision } = res;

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
          speaker: mem.category === 'assignment_audit' ? '户部' : decision.assignment.handlerName || decision.name,
          title: mem.category === 'assignment_audit' ? '离任核账' : decision.assignment.report ? '复命结案' : '初任回奏',
          line: decision.assignment.report || mem.category === 'assignment_audit'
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

// Resolve the memorial and the signed instructions on the same draft. A failed
// payment, stale appointment or exhausted weekly order also rolls back the seal.
function signedOrders(state, plan, text, memorialId) {
  if (!memorialId) return plan.ops;
  const memorial = state.court.pendingMemorials.find(item => item.id === memorialId);
  if (!memorial) throw new Error('该奏疏已批红归档');
  const choice = plan.optionId || 'custom';
  return [{ type: 'RESOLVE_MEMORIAL', memorialId, optionId: choice, rescriptText: text }, ...plan.ops];
}

export function previewEdict(engine, state, view, text, memorialId = null) {
  const plan = edictPlan(text, view, memorialId);
  if (plan.blocked) return { ...plan, receipts: [{ status: 'rejected', reason: plan.blocked }] };
  if (!state) return { ...plan, receipts: plan.ops.map(op => ({ op, status: 'pending' })) };
  const orders = signedOrders(state, plan, text, memorialId);
  const { receipts } = engine.previewOperations(state, orders);
  const blocked = receipts.find(r => r.status !== 'feasible')?.reason;
  if (blocked) return { ...plan, planId: null, blocked, status: '封驳', summary: blocked, receipts };
  return { ...plan, status: '可执行', receipts };
}

function additionalPetition(resolved, perceived, seq) {
  const additions = resolved.twistOps.filter(op => [
    'SIGN_FRONTIER_TRUCE', 'TRANSFER_INNER_TREASURY', 'ALLOCATE_EMERGENCY_SUPPLY',
    'PUNISH_MINISTER', 'DISPATCH_JINYIWEI_INVESTIGATION', 'START_REFORM', 'SET_SEA_BAN_POLICY',
    'ADJUST_FISCAL_LEVER', 'DREDGE_GRAND_CANAL', 'CURB_CLAN_STIPEND', 'RESETTLE_VAGRANTS',
  ].includes(op.type) || (op.type === 'APPLY_FISCAL_OUTCOME' && (op.treasuryDelta < 0 || op.innerTreasuryDelta < 0)))
    .slice(0, 4).map(op => op.type === 'APPLY_FISCAL_OUTCOME' ? { ...op, requireFunds: true } : op);
  const id = 'edict_follow_' + perceived.meta.turn + '_' + seq;
  if (!additions.length) {
    return resolved.followUpMemorial && { ...resolved.followUpMemorial, id, templateId: id, urgency: 'urgent', category: 'edict_followup' };
  }
  const effect = orderTerms(perceived, additions).effect;
  return {
    id, templateId: id, title: '《手旨续议 · ' + effect.slice(0, 28) + '》', category: 'edict_followup',
    excerpt: '原旨已办，另有一议尚待亲裁。' + effect, authorName: '通政司', urgency: 'urgent',
    options: [
      { id: 'approve', label: '准行续议', rescriptText: '依所列条款另办。', ops: additions },
      { id: 'decline', label: '驳回续议', rescriptText: '止于原旨。', ops: [] },
    ],
  };
}

export async function issueEdict({ engine, workingState, payload, gameId, agent, acceptAgent }) {
  const text = String(payload.text || '').trim();
  if (!text || text.length > 320) throw new Error('请将手书写在 1 到 320 字以内');
  const memorialId = payload.memorialId || null;
  const memorial = memorialId && workingState.court.pendingMemorials.find(m => m.id === memorialId);
  if (memorialId && !memorial) throw new Error('该奏疏已批红归档');
  const perceived = engine.project(workingState, { latestOnly: true });
  const seq = (workingState.chronicle.nextOutcomeSeq ?? workingState.chronicle.recentOutcomes?.length ?? 0) + 1;
  const noteOnly = payload.noteOnly === true;
  let result = { state: workingState, receipts: [], events: [] };
  const archive = [];
  let outcome;
  if (noteOnly) {
    outcome = {
      headline: memorial ? '留中 · ' + memorial.title : '御笔批语已记入起居注', outcomeTier: '仅留批语',
      narrative: text, effectsSummary: [memorial ? '原折留中，仍可亲批' : '批语存查'], source: 'annotation',
    };
  } else {
    const plan = previewEdict(engine, workingState, perceived, text, memorialId);
    if (plan.blocked) throw new Error(plan.blocked);
    if (payload.planId !== plan.planId) throw new Error('手旨或朝局已有变化，请重新预核并确认');
    const orders = signedOrders(workingState, plan, text, memorialId);
    result = commitRuling(engine, workingState, orders, memorial, plan.optionId, text);
    const resolved = await resolveFreeformEdictWithTwist(text, perceived, {
      memorial: memorial && { title: memorial.title, authorName: memorial.authorName },
      gameId, agent, acceptAgent, edictSeq: seq, confirmedOps: plan.ops,
    });
    const followUp = additionalPetition(resolved, perceived, seq);
    if (followUp) archive.push({ type: 'INJECT_EMERGENT_MEMORIAL', memorial: followUp });
    const actual = result.receipts.filter(r => r.op.type !== 'UPDATE_NPC_MEMORY').map(r => r.summary).filter(Boolean);
    outcome = {
      ...resolved.outcome, kind: 'signed_edict', effectsSummary: actual, followUpMemorialTitle: followUp?.title || null,
      headline: memorial ? '已批红 · ' + memorial.title : '手旨已办 · ' + text.slice(0, 22),
      outcomeTier: followUp ? '原旨已办 · 续折待批' : '已用印',
      narrative: actual.join('。') + '。',
      courtReaction: resolved.twistOps.length ? null : resolved.outcome?.courtReaction,
    };
  }
  archive.push({ type: 'RECORD_DECREE_OUTCOME', outcome: { ...outcome, decreeText: text } });
  const saved = engine.executeOperations(result.state, archive, { actorRole: ACTOR_ROLES.SYSTEM, atomic: true });
  if (!saved.committed) throw new Error(saved.receipts.find(r => r.reason)?.reason || '批复归档失败');
  return { state: saved.state, events: [...result.events, ...saved.events],
    receipts: [...result.receipts, ...saved.receipts], interpreterSource: outcome.source, turnEnd: false };
}
