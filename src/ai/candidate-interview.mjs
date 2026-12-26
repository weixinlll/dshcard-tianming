import { HALF_PLANS, NEXT_STEP } from './first-assignment.mjs';
import { writeScene } from './writing-strategies.mjs';
import { selectionRoster } from '../kernel/selection.mjs';
import { ACTOR_ROLES } from '../kernel/contracts.mjs';
import { buildPersonaCallArgs, cleanPureProseText } from './agent-runtime.mjs';
import { fiscalAnswer, fiscalTopic } from './fiscal-dialogue.mjs';

export function resolveNominee(state, kind, id) {
  const nominee = selectionRoster(state, kind).find(item => item.publicProfile.id === id);
  if (!nominee) throw new Error('名册已经更换，请重新阅卷或看选');
  const lines = state.chronicle.audienceLines.filter(line => line.subjectId === id);
  const exchange = lines.slice(-2);
  const statement = exchange.at(-1)?.text || nominee.publicProfile.answer;
  return {
    ...nominee.candidate,
    trialId: id,
    halfAsked: nominee.publicProfile.halfAsked,
    halfQuestion: nominee.publicProfile.halfQuestion,
    track: nominee.track,
    question: exchange[0]?.text || nominee.publicProfile.question,
    statement,
    source: exchange.at(-1)?.source || 'offline',
    lines,
  };
}

const FOLLOW_UP = {
  military: '若驿道有失，臣愿领三十骑亲往验路。只是沿线的民夫，必须先付工钱，不能白征。',
  fiscal: '请给臣三日，只抽验三艘粮船。发单、船户收据和到仓数若对不上，再议彻查。',
  integrity: '同乡若涉案，我先交出本县田册，请邻道御史复核。宁可慢一旬，不留私相授受的口实。',
  grace: '只怕有人借轮休之名克扣月例。我愿先把手下人的名册摊开，让她们自己画押领银。',
  wit: '宫人中自有识字的。只消让她们轮流执笔，灯油从我的月例里扣，便可试行一月。',
  clan: '我会请母亲先把递来的礼单带回去。若连自家都开了例，往后这账我便管不成了。',
};

export async function interviewCandidate({ engine, workingState, payload, agent, acceptAgent, useConversation, safeHostPrefix }) {
  const kind = payload.selection;
  if (!['exam', 'palace'].includes(kind)) throw new Error('请先选定殿试或选秀');
  const nominee = resolveNominee(workingState, kind, payload.candidateId);
  const text = String(payload.text || '').trim();
  if (!text || text.length > 360) throw new Error('请写下 1 至 360 字的御前问话');
  const exam = kind === 'exam';
  const view = engine.project(workingState, { latestOnly: true });
  const halfPlan = text === nominee.halfQuestion ? HALF_PLANS[nominee.track] : '';
  const fiscal = exam && fiscalTopic(text) && !halfPlan ? fiscalAnswer(view, text) : '';
  const verify = /凭据|成效|验明|查证|验收/.test(text) || nominee.statement === FOLLOW_UP[nominee.track];
  const reply = verify ? NEXT_STEP[nominee.track] : FOLLOW_UP[nominee.track];
  let answer = halfPlan || fiscal || reply;
  let source = 'offline';
  if (agent) {
    const args = buildPersonaCallArgs({
      hostStoryPrefix: safeHostPrefix,
      personId: nominee.trialId, personName: nominee.name, roleTitle: exam ? '贡士' : '候选女官',
      chapter: exam ? '殿试' : '宫中面选', useConversation, aiConfig: workingState.emperor.aiConfig,
      system: '你是尚未获选的' + nominee.name + '。用第一人称作答，不替天子补写追问，先回应问题，再给一个能让天子追问的细节。只写中文答话，约一百字，不代天子定夺。',
      prompt: JSON.stringify({
        设定: useConversation ? undefined : safeHostPrefix, 所长: nominee.specialty || nominee.personality,
        出身或策论: nominee.clanName || nominee.examEssay, 户部奏报: fiscal || undefined,
        半额预案: halfPlan ? '请用自己的话说明这项取舍，保留具体做法与范围。尚未拨款。' + halfPlan : undefined,
        前文: nominee.lines.slice(-4).map(line => [line.speaker, line.text]),
        天子问: text,
      }),
    });
    try {
      const response = await writeScene(agent, args, { scene: exam ? 'exam' : 'selection', config: workingState.emperor.aiConfig, timeout: 30000 });
      const prose = cleanPureProseText(response?.text, 500);
      if (prose.length >= 8 && !/^[{[]/.test(prose)) {
        answer = prose;
        source = 'llm';
        acceptAgent?.(response);
      }
    } catch (error) {
      if (agent.__abortSignal?.aborted) throw error;
    }
  }
  const record = (dialogueRole, speaker, words) => ({
    type: 'RECORD_AUDIENCE_LINE', subjectId: nominee.trialId, dialogueRole, speaker, text: words, source,
  });
  const result = engine.executeOperations(workingState, [
    record('question', '天子', text), record('reply', nominee.name, answer),
  ], { actorRole: ACTOR_ROLES.SYSTEM, atomic: true });
  if (!result.committed) throw new Error('御前答话未能入册');
  return { ...result, turnEnd: false };
}
