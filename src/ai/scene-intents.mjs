import { personalEffects, sceneFeedback } from './scene-feedback.mjs';
import { ACTOR_ROLES } from '../kernel/contracts.mjs';
import { openAfterCourtScene, advanceAfterCourtScene } from './scene-director.mjs';

export async function startScene({ engine, workingState, payload, gameId, agent, acceptAgent, useConversation, safeHostPrefix }) {
  const venueId = String(payload.venueId || 'imperial_garden').trim();
  const perceived = engine.project(workingState, { latestOnly: true });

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

  const words = payload.customTopic || '';
  const ops = personalEffects(opened, words, nextState);
  if (ops.length) {
    const effects = engine.executeOperations(nextState, ops, { atomic: true });
    nextState = effects.state;
    allEvents.push(...effects.events);
    allReceipts.push(...effects.receipts);
  }

  const feedback = sceneFeedback({ before: workingState, after: nextState, scene: opened.scene, view: perceived, words });
  const mountRes = engine.executeOperations(nextState, feedback, { actorRole: ACTOR_ROLES.SYSTEM, atomic: true });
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

export async function stepScene({ engine, workingState, payload, gameId, agent, acceptAgent, useConversation, safeHostPrefix }) {
  const activeScene = workingState.emperor?.activeScene || null;
  if (!activeScene) {
    throw new Error('当前并无进行中的退朝对手戏剧场');
  }
  const perceived = engine.project(workingState, { latestOnly: true });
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

  const speaking = stepped.scene.turnCount !== activeScene.turnCount;
  const words = stepped.scene.lastPlayerInput || '';
  const ops = speaking ? personalEffects(stepped, words, nextState) : stepped.safeOps;
  if (ops?.length) {
    const effects = engine.executeOperations(nextState, ops, { atomic: true });
    nextState = effects.state;
    allEvents.push(...effects.events);
    allReceipts.push(...effects.receipts);
  }

  const sysOps = speaking
    ? sceneFeedback({ before: workingState, after: nextState, scene: stepped.scene, view: perceived, words, memorial: stepped.followUpMemorial })
    : [{ type: 'SET_ACTIVE_AI_SCENE', scene: stepped.scene }];
  if (stepped.followUpMemorial) {
    sysOps.push({ type: 'INJECT_EMERGENT_MEMORIAL', memorial: stepped.followUpMemorial });
  }
  if (!activeScene.concluded && stepped.scene.concluded && stepped.scene.conclusionSummary) {
    sysOps.push({
      type: 'RECORD_AUDIENCE_LINE',
      speaker: `【${stepped.scene.venueTitle}】`,
      text: stepped.scene.conclusionSummary,
      emotion: '深远',
    });
  }

  if (stepped.memoryUpdateOp) sysOps.push(stepped.memoryUpdateOp);
  if (stepped.plantedForeshadow) {
    sysOps.push({ type: 'PLANT_FORESHADOW_THREAD', ...stepped.plantedForeshadow });
  }
  if (stepped.dailyLogLine) {
    sysOps.push({ type: 'RECORD_DAILY_LOG', text: stepped.dailyLogLine });
  }
  const mountRes = engine.executeOperations(nextState, sysOps, { actorRole: ACTOR_ROLES.SYSTEM, atomic: true });
  if (!mountRes.committed) throw new Error('本轮对话未能载入');
  nextState = mountRes.state;
  allEvents.push(...mountRes.events);
  allReceipts.push(...mountRes.receipts);

  return {
    state: nextState,
    events: allEvents,
    receipts: allReceipts,
    sceneSource: stepped.source,
    turnEnd: false,
  };
}

export async function leaveScene({ engine, workingState, payload }) {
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
