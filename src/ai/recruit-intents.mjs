import { resolveNominee } from './candidate-interview.mjs';
import { firstAssignment } from './first-assignment.mjs';
import { ACTOR_ROLES } from '../kernel/contracts.mjs';
import { generateImperialExamCandidate, generateHaremSelectionCandidate } from './ports.mjs';

export async function holdExam({ engine, workingState, kind, payload, gameId, agent, acceptAgent }) {
  const perceived = engine.project(workingState, { latestOnly: true });
  const existingNames = Object.values(workingState.court.ministers || {}).map(m => m.name);
  const selected = payload.candidateId ? resolveNominee(workingState, 'exam', payload.candidateId) : null;
  const cand = selected || await generateImperialExamCandidate(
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
        name: cand.name,
        spriteKey: cand.spriteKey,
        factionId: cand.factionId,
        governance: cand.governance,
        loyalty: cand.loyalty,
        integrity: cand.integrity,
        ambition: cand.ambition,
        prestige: cand.prestige,
        specialty: cand.specialty,
        examEssay: cand.statement || cand.examEssay,
        personaId: cand.trialId || undefined,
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
  const hiredName = cand.name;
  const ministerId = recruitRes.receipts[0].previewImpact.ministerId;
  const assignmentCandidate = cand.trialId
    ? cand
    : { ...cand, trialId: ministerId, statement: cand.statement || cand.examEssay || cand.specialty };
  const outRes = engine.executeOperations(
    nextState,
    [
      ...firstAssignment(assignmentCandidate, ministerId, true),
      {
        type: 'RECORD_DECREE_OUTCOME',
        outcome: {
          kind: 'exam',
          decreeText: '诏开恩科 · 钦点今科状元',
          outcomeTier: '金榜题名',
          headline: `钦点今科状元「${hiredName}」入朝侍读！`,
          narrative: `【对策精华】${cand.statement || cand.examEssay} ${selected ? '下月留意御案中的初任请示。' : cand.otherRanksNote || ''}`,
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
    { actorRole: ACTOR_ROLES.SYSTEM, atomic: true }
  );
  if (!outRes.committed) throw new Error(outRes.receipts.find(r => r.reason)?.reason || '未能完成遴选');
  nextState = outRes.state;
  allEvents.push(...outRes.events);
  allReceipts.push(...outRes.receipts);

  return {
    state: nextState,
    events: allEvents,
    receipts: allReceipts,
    candidate: cand,
    turnEnd: false,
  };
}

export async function holdSelection({ engine, workingState, kind, payload, gameId, agent, acceptAgent }) {
  const perceived = engine.project(workingState, { latestOnly: true });
  const existingNames = Object.values(workingState.harem.consorts || {}).map(c => c.name);
  const selected = payload.candidateId ? resolveNominee(workingState, 'palace', payload.candidateId) : null;
  const cand = selected || await generateHaremSelectionCandidate(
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
  const inductedName = cand.name;
  const indRes = engine.executeOperations(
    workingState,
    [
      {
        type: 'INDUCT_CONSORT',
        name: inductedName,
        spriteKey: cand.spriteKey,
        rankTitle: cand.rankTitle,
        clanName: cand.clanName,
        favor: cand.favor,
        health: cand.health,
        scheming: cand.scheming,
        personality: cand.personality,
        secretNote: cand.secretNote,
        personaId: cand.trialId || undefined,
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
  const consortId = indRes.receipts[0].previewImpact.consortId;
  const assignmentCandidate = cand.trialId
    ? cand
    : { ...cand, trialId: consortId, statement: cand.statement || cand.secretNote || cand.personality };
  const outRes = engine.executeOperations(
    nextState,
    [
      ...firstAssignment(assignmentCandidate, consortId, false),
      {
        type: 'RECORD_DECREE_OUTCOME',
        outcome: {
          kind: 'selection',
          decreeText: '钦选秀女 · 册封六宫佳人',
          outcomeTier: '椒房添芳',
          headline: `册封${cand.clanName}「${inductedName}」为${cand.rankTitle}！`,
          narrative: `【性情】${cand.personality}。${selected ? cand.statement + " 下月留意尚宫局代呈的请示。" : cand.secretNote}`,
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
    { actorRole: ACTOR_ROLES.SYSTEM, atomic: true }
  );
  if (!outRes.committed) throw new Error(outRes.receipts.find(r => r.reason)?.reason || '未能完成遴选');
  nextState = outRes.state;
  allEvents.push(...outRes.events);
  allReceipts.push(...outRes.receipts);

  return {
    state: nextState,
    events: allEvents,
    receipts: allReceipts,
    consortCandidate: cand,
    turnEnd: false,
  };
}
