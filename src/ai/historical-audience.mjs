import { reignIssue } from '../kernel/reign-calendar.mjs';
import { consultBrief, sealCampaignOrder } from '../kernel/historical-campaigns.mjs';
import { buildPersonaCallArgs, cleanPureProseText } from './agent-runtime.mjs';
import { writeScene } from './writing-strategies.mjs';
import { INTENT_KINDS } from './intent-kinds.mjs';

const preferences = {
  yuefei: ['advance', 'hold', 'enlist', 'north', 'river'],
  liuqi: ['relay', 'ferry', 'bastion'],
  qinhui: ['consolidate', 'summon', 'disband', 'peace', 'rest'],
  hanshizhong: ['commandeer', 'flank', 'stall', 'river'],
  wushi: ['rescue', 'settle'],
  zhangjuzheng: ['quota', 'silver'],
  qijiguang: ['retain', 'front', 'muster'],
  fengbao: ['inspect', 'depot', 'delegate', 'muster'],
  litaihou: ['stagger', 'retain', 'joint', 'audit', 'reprieve'],
  panjixun: ['flood', 'levee', 'law'],
};

async function answerQuestion(context, person, text) {
  const { workingState: state, agent, acceptAgent, useConversation, safeHostPrefix } = context;
  const { chapter } = person;
  const history = chapter.exchanges.filter(row => row.person === person.id).slice(-5);
  const viable = chapter.choices.filter(item => !item.blocked || item.askPerson === person.id);
  const preferred = preferences[person.id].map(id => viable.find(item => item.id === id)).find(Boolean) || viable[0];
  if (agent) {
    const config = state.emperor.aiConfig;
    const args = buildPersonaCallArgs({
      personId: state.meta.scenarioId + '.' + person.id, personName: person.name, roleTitle: person.title,
      chapter: chapter.title + ' · ' + chapter.date, aiConfig: config, useConversation, hostStoryPrefix: safeHostPrefix,
      system: person.voice + '玩家是天子。你只说自己会对天子说的两三句话，先直答，再说可执行的办法和代价。' +
        '不得替皇帝下旨，不预知后世。上谕与军报以随附记录为准。不要照读游戏指标或编造新的银数。' +
        '若有合意办法，末行另写【请行1】这样的序号，序号只从可议办法取。可以不附。',
      prompt: JSON.stringify({
        时间: state.calendar.eraName + state.calendar.eraYear + '年' + chapter.date, 天子: state.emperor.name,
        议题: chapter.topic, 奏报: chapter.brief, 本人原话: person.line,
        本朝军情: Object.values(state.military.garrisons).map(g => [g.name, g.morale, g.supplyDays, g.orders?.label, g.lastReport]),
        已颁诏与回报: chapter.decisions.slice(-6).map(row => [row.date, row.label, row.rescript, row.result]),
        本人此前奏对: history.map(row => [row.question, row.reply]), 御问: text,
        可议办法: viable.map((item, i) => [i + 1, item.label, item.effect, item.note]),
      }),
    });
    try {
      const response = await writeScene(agent, args, { scene: 'audience', config, timeout: 18000, followUp: !!history.length });
      const raw = cleanPureProseText(response?.text, 550);
      const match = /【请行\s*(\d+)】\s*$/.exec(raw);
      const reply = (match ? raw.slice(0, match.index) : raw).trim();
      if (reply.length >= 8 && !/^[{[]/.test(reply)) {
        acceptAgent?.(response);
        return { reply, proposal: match ? viable[Number(match[1]) - 1]?.id || '' : '' };
      }
    } catch (error) {
      if (context.signal?.aborted || error.name === 'AbortError') throw error;
    }
  }
  const prior = chapter.decisions.at(-1);
  const recall = prior && /上回|先前|从前|上次|此前|记得|前旨|前次/.test(text) ? (prior.rescript ? '陛下曾批「' + prior.rescript + '」。' : '') + prior.result : '';
  const intro = history.at(-1)?.turn === chapter.serial ? '方才说的利害，归根到底要看这笔账。' : person.line;
  return { reply: recall + intro + (preferred ? '若行「' + preferred.label + '」，' + preferred.effect + '。' : ''),
    proposal: preferred?.id || '' };
}

export async function handleCampaign(context) {
  const { workingState: state, kind, payload } = context;
  const issue = reignIssue(state);
  if (!issue.due || payload.turn !== issue.serial) throw new Error('这场议事已经结束');
  if (kind === INTENT_KINDS.SEAL_CAMPAIGN_ORDER) return sealCampaignOrder(state, payload);
  if (kind !== INTENT_KINDS.CONSULT_CAMPAIGN) throw new Error('请从御前急奏办理');
  const person = consultBrief(state, payload.person);
  const question = String(payload.text || '').trim().slice(0, 240) || '依你看，朕该如何定夺？谁要为此付代价？';
  const answer = await answerQuestion(context, person, question);
  const next = structuredClone(state);
  next.campaign.exchanges.push({ turn: issue.serial, person: person.id, name: person.name, question, ...answer });
  return { state: next, events: [], receipts: [], turnEnd: false };
}
