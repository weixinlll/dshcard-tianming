import { requestAlternative } from './assignment-returns.mjs';
import { ACTOR_ROLES } from '../kernel/contracts.mjs';
import { generateAudienceResponse, generateCourtDebate, generateMorningCourtAudience } from './ports.mjs';
import { morningAttendance } from './court-actions.mjs';

export async function debateAtCourt({ engine, workingState, payload, gameId, agent, acceptAgent }) {
  const topic = String(payload.topic || '').trim();
  if (!topic) throw new Error('请钦定廷议议题');
  const perceived = engine.project(workingState, { latestOnly: true });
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
  const debateToStore = {
    ...debate, history: prevHistory, kind: 'formal',
    id: 'debate:' + workingState.meta.turn + ':' + ((workingState.chronicle.journalSeq || 0) + 1),
    dayNumber: workingState.emperor.dayNumber, turn: workingState.meta.turn,
  };
  const systemOps = [
    { type: 'RECORD_COURT_DEBATE', debate: debateToStore },
    ...debate.speeches.map(sp => ({
      type: 'RECORD_AUDIENCE_LINE',
      speaker: `${sp.speaker}（${sp.stance || sp.officeTitle}）`,
      subjectId: sp.speakerId, source: debate.source,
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

export async function speakAtCourt({ engine, workingState, kind, payload, gameId, agent, acceptAgent, useConversation, safeHostPrefix }) {
  const text = String(payload.text || payload.speech || '').trim() || '诸卿奏明今月太仓、九边与四海民情虚实。';
  const perceived = engine.project(workingState, { latestOnly: true });
  const prevDebate = workingState.chronicle?.activeDebate || null;
  const prevHistory = Array.isArray(prevDebate?.history) ? prevDebate.history : [];

  const council = payload.mode === 'council';
  const consultOnly = council || payload.mode === 'consult' ||
    (payload.mode !== 'decree' && /[？?]|如何|可否|奏明|速议|何策|是否/.test(text));
  const audience = await generateMorningCourtAudience({
    council, useConversation, consultOnly,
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
  if (!consultOnly && audience.safeOps?.length) {
    const effects = engine.executeOperations(nextState, audience.safeOps, { atomic: true });
    if (!effects.committed) throw new Error(effects.receipts.find(r => r.reason)?.reason || '旨意未能施行');
    nextState = effects.state;
    allEvents.push(...effects.events);
    allReceipts.push(...effects.receipts);
  }
  const combinedEffects = consultOnly
    ? ['问策待议 · 尚未下旨']
    : allReceipts.map(r => r.status === 'feasible' ? r.summary : `未执行 · ${r.reason}`).filter(Boolean);
  if (!combinedEffects.length) combinedEffects.push('尚无可执行条目，请在六部司务中选定具体政令');

  const turnEntry = {
    id: `mc_${workingState.meta.turn}_${(workingState.chronicle.nextLineSeq || prevHistory.length) + 1}`,
    kind: 'morning_court',
    dayNumber: workingState.emperor.dayNumber, turn: workingState.meta.turn,
    mode: council ? 'council' : consultOnly ? 'consult' : 'decree',
    options: consultOnly ? audience.options : [],
    topicSummary: audience.topicSummary || text.slice(0, 22),
    emperorLine: text,
    emperorSpeech: text,
    speeches: Array.isArray(audience.speeches) ? audience.speeches : [],
    outcomeSummary: consultOnly
      ? '群臣已陈利弊，候陛下裁决。'
      : allReceipts.length ? '已按旨办理' : '朝议已记，尚待明确施行之法。',
    effectsSummary: combinedEffects,
    source: audience.source || 'offline_court',
    aiError: audience.aiError || null,
  };
  const nextHistory = [...prevHistory, turnEntry].slice(-10);

  const recordOps = [
    ...morningAttendance(nextState),
    {
      type: 'RECORD_COURT_DEBATE',
      debate: {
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
      speaker: `${consultOnly ? '临轩垂询' : '圣谕临轩'}（${perceived.emperor?.name || '天子'}）`,
      text: turnEntry.emperorLine,
      emotion: '威严',
    },
    ...turnEntry.speeches.slice(0, 3).map(sp => ({
      subjectId: sp.speakerId, source: turnEntry.source,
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

export async function summonPerson({ engine, workingState, kind, payload, gameId, agent, acceptAgent, useConversation, safeHostPrefix }) {
  const text = String(payload.text || '').trim();
  if (!text) throw new Error('召对问话不可为空');
  const perceived = engine.project(workingState, { latestOnly: true });
  const subjectKind = payload.subjectKind === 'consort' ? 'consort' : 'minister';
  const people = subjectKind === 'consort' ? perceived.haremView.consorts : perceived.courtView.ministers;
  const subject = payload.subjectId ? people[payload.subjectId] : Object.values(people)[0];
  if (!subject?.id) throw new Error('传召之人已不在此处，请另择一人');
  if (subjectKind === 'consort' && subject.confined) throw new Error('尚在禁足，请到后宫玉牒解除禁足');
  if (text.length > 1600) throw new Error('召对问话请控制在 1600 字内');
  const alternative = requestAlternative(workingState, subject.id, text, payload.petition);
  const reply = await generateAudienceResponse({
    alternative,
    subjectKind,
    subjectId: subject.id,
    playerText: text,
    petitionFocus: payload.petition,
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
      subjectId: subject.id,
      dialogueRole: 'question',
      speaker: `圣谕（${perceived.emperor.name}）`,
      text,
      emotion: '威严',
    },
    {
      type: 'RECORD_AUDIENCE_LINE',
      subjectId: subject.id,
      dialogueRole: 'reply',
      source: reply.source || 'offline',
      speaker: reply.speaker,
      text: reply.reply,
      emotion: reply.emotion,
      suggestion: reply.suggestion || null,
    },
    {
      type: 'UPDATE_NPC_MEMORY',
      personId: subject.id,
      name: subject.name,
      kind: subjectKind,
      title: subject.officeTitle || subject.title,
      lastTopic: text,
      rememberedQuote: text,
      lastReply: reply.reply,
      ...(alternative && {
        assignment: {
          ...workingState.emperor.npcMemories[subject.id].assignment,
          proposal: { label: alternative.option.label, pledge: alternative.pledge },
        },
      }),
    },
  ];
  if (alternative) {
    lineOps.push({ type: 'SUPPLEMENT_ASSIGNMENT_RETURN', memorialId: alternative.memorialId, option: alternative.option });
  }
  const res = engine.executeOperations(workingState, lineOps, { actorRole: ACTOR_ROLES.SYSTEM, atomic: true });
  if (!res.committed) throw new Error(res.receipts.find(r => r.reason)?.reason || '召对未能记入起居注');
  return {
    state: res.state,
    events: res.events,
    receipts: res.receipts,
    turnEnd: false,
  };
}
