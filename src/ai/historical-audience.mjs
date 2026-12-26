import { previousAudience } from './reign-recall.mjs';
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
  qijiguang: ['retain', 'front', 'muster', 'coastal_muster', 'verify', 'coastal_mandate', 'raid', 'drill'],
  fengbao: ['inspect', 'depot', 'delegate', 'muster'],
  litaihou: ['stagger', 'retain', 'joint', 'audit', 'reprieve'],
  panjixun: ['flood', 'levee', 'law', 'dikes', 'returning'],
  yansong: ['yan_power', 'measured_ritual', 'coastal_mandate', 'licensed_sea'],
  xia_yan: ['xia_power'],
  xujie: ['personal', 'stop_ritual', 'cabinet_limit'],
  yudayou: ['licensed_sea', 'raid', 'canal'],
  hai_rui: ['relief', 'amnesty', 'licensed_sea'],
  taozhongwen: ['ritual', 'measured_ritual'],
  huzongxian: ['canal'],
  yansongjunior: ['sea_first'],
};

async function answerQuestion(context, person, text) {
  const { workingState: state, agent, acceptAgent, useConversation, safeHostPrefix } = context;
  const { chapter } = person;
  const history = chapter.exchanges.filter(row => row.person === person.id).slice(-5);
  const viable = chapter.choices.filter(item => !item.blocked || item.askPerson === person.id);
  const position = (preferences[person.id] || []).map(id => viable.find(item => item.id === id)).find(Boolean);
  const preferred = position || viable[0];
  const colleague = chapter.exchanges.findLast(row => row.turn === chapter.serial && row.person !== person.id);
  const otherPlan = chapter.choices.find(item => item.id === colleague?.proposal);
  const prior = previousAudience(chapter, state.meta.scenarioId + '.' + person.id, text);
  const colleagueClaim = colleague && { 姓名: colleague.name, 原话: colleague.reply, 建议: otherPlan?.label };
  if (agent) {
    const config = state.emperor.aiConfig;
    const args = buildPersonaCallArgs({
      personId: 'public.' + state.meta.scenarioId + '.' + person.id, personName: person.name, roleTitle: person.title,
      chapter: chapter.title + ' · ' + chapter.date, aiConfig: config, useConversation, hostStoryPrefix: safeHostPrefix,
      system: person.voice + '玩家是天子。你只说自己会对天子说的两三句话，先直答，再说可执行的办法和代价。' +
        '不得替皇帝下旨，不预知后世。上谕与军报以随附记录为准。不要照读游戏指标或编造新的银数。' +
        '坚持本人原奏的利害。天子质疑代价时要直认受损的人、说明为何仍主张此策。只有天子另定前提或条件已变才改口。' +
        '若同僚已经发言，指出他的条件哪里站不住，或补一条如何验明的办法。若追问旧议，分清本人所请、御批及实收。' +
        '只从可议办法里选。建议必须和正文一致，末行另写【请行1】这样的序号。单纯追忆旧事可以不附。',
      prompt: JSON.stringify({
        时间: state.calendar.eraName + state.calendar.eraYear + '年' + state.calendar.month + '月', 天子: state.emperor.name,
        本人原拟办法: position ? [viable.indexOf(position) + 1, position.label] : undefined,
        同席方才奏对: colleagueClaim, 本人前议与批复: prior || undefined,
        现行海禁: state.diplomacy.seaBanPolicy === 'licensed_trade' ? '持照通商' : '禁海',
        内帑余银两: state.fiscal.innerTreasury, 本季回报: chapter.lastReport,
        议题: chapter.topic, 奏报: chapter.brief, 本人原话: person.line,
        本朝军情: Object.values(state.military.garrisons).map(g => [g.name, g.morale, g.supplyDays, g.orders?.label, g.lastReport]),
        已颁诏与回报: chapter.decisions.slice(-4).map(row => [row.date, row.label, row.rescript, row.result, row.followUp?.ruling]),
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
  if (prior) return { reply: prior, proposal: '' };
  const followUp = history.at(-1)?.turn === chapter.serial;
  const counter = otherPlan && otherPlan.id !== preferred?.id
    ? colleague.name + '请行「' + otherPlan.label + '」。' : '';
  if (!preferred) return { reply: person.line + '眼下条件未齐，请先留中。', proposal: '' };
  const opening = followUp ? '若怕底下办走了样，先让经手人逐笔具名。' : person.line;
  const proposal = (person.id === 'wushi' ? '妾请' : person.id === 'litaihou' ? '我看可行' : '臣请') + '「' + preferred.label + '」。';
  const impact = followUp ? [preferred.effect, preferred.note].filter(Boolean).join('。') + '。' : '';
  return { reply: counter + opening + proposal + impact, proposal: preferred.id };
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
  const proposalLabel = person.chapter.choices.find(item => item.id === answer.proposal)?.label;
  next.campaign.exchanges.push({ turn: issue.serial, person: person.id, name: person.name, question, ...answer, proposalLabel });
  return { state: next, events: [], receipts: [], turnEnd: false };
}
