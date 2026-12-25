import { ACTOR_ROLES } from '../kernel/contracts.mjs';
import { buildScenarioWorldState } from '../kernel/state-factory.mjs';
import {
  interpretFreeformEdict,
  generateAudienceResponse,
  generateCourtDebate,
  generateHistorianPolish,
} from './ports.mjs';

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
  CONVENE_COURT_DEBATE: 'CONVENE_COURT_DEBATE',
  AUDIENCE_SPEAK: 'AUDIENCE_SPEAK',
  END_MONTH: 'END_MONTH',
});

export async function dispatchPlayerIntent({
  engine,
  state,
  intent,
  gameId = 'local',
  agent = null,
  acceptAgent = null,
  useConversation = false,
}) {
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
    return {
      state: res.state,
      events: res.events,
      receipts: res.receipts,
      turnEnd: false,
    };
  }

  // 4. Imperial Freeform Edict (御笔亲拟圣旨 -> Dual-Engine Interpreter -> CommandBus Validation)
  if (kind === INTENT_KINDS.FREEFORM_EDICT) {
    const text = String(payload.text || '').trim();
    if (!text) throw new Error('圣旨内容不可为空');
    const perceived = engine.project(workingState);
    const interpreted = await interpretFreeformEdict(text, perceived, { agent, acceptAgent });
    const res = engine.executeOperations(workingState, interpreted.ops, { actorRole: ACTOR_ROLES.PLAYER });
    if (!res.committed) {
      const reason = res.receipts.map(r => r.reason).filter(Boolean).join('；') || '圣旨遭六科封驳';
      throw new Error(reason);
    }
    return {
      state: res.state,
      events: res.events,
      receipts: res.receipts,
      interpreterSource: interpreted.source,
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
    });

    const systemOps = [
      { type: 'RECORD_COURT_DEBATE', debate },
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

  // 7. Advance Monthly Turn (12-Step Deterministic Settlement Pipeline + Optional AI Royal Historian Polish)
  if (kind === INTENT_KINDS.END_MONTH) {
    const { state: settledState, turnReport } = engine.endMonthlyTurn(workingState);
    let finalState = settledState;

    if (typeof agent === 'function') {
      const settledPerceived = engine.project(finalState);
      const polishedCommentary = await generateHistorianPolish(settledPerceived, {
        gameId,
        agent,
        acceptAgent,
      });
      if (polishedCommentary) {
        const polRes = engine.executeOperations(
          finalState,
          [{ type: 'APPEND_HISTORIAN_COMMENTARY', commentary: polishedCommentary }],
          { actorRole: ACTOR_ROLES.SYSTEM }
        );
        if (polRes.committed) finalState = polRes.state;
      }
    }

    return {
      state: finalState,
      events: [...turnReport.events],
      turnReport,
      turnEnd: true,
    };
  }

  throw new Error(`未知的行动意图类型: ${String(kind)}`);
}
