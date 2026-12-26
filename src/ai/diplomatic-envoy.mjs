import { commandOptions, envoyOptions, parseProposal, proposalInstruction } from './dispatch-proposals.mjs';
import { WORLD_POLITY_PROFILES } from '../data/envoy-profiles.mjs';
import { MISSION_META } from '../data/mission-terms.mjs';
import { ACTOR_ROLES } from '../kernel/contracts.mjs';
import { buildPersonaCallArgs, cleanPureProseText } from './agent-runtime.mjs';
import { writeScene } from './writing-strategies.mjs';

function commandBrief(view, id) {
  const g = view.militaryView.garrisons[id];
  if (!g?.front?.name) throw new Error('请选择九边驻军');
  const front = g.front;
  const convoys = view.militaryView.courierQueue.filter(item => item.garrisonId === id);
  const convoy = convoys.map(q => q.monthsRemaining + '月后到粮' + q.supplyDaysGain + '日').join('，');
  const status = [
    g.name + '兵' + g.troops + '人，存粮' + g.supplyDays + '日，军心' + g.morale + '，敌压' + g.enemyPressure,
    '积欠' + g.arrearsMonths + '月，' + (convoy || '尚无粮队在途'),
    front.block || '本月可出兵',
    front.disposition && g.orders.post + '已奉令' + g.orders.label,
    g.scoutBonus && '探哨回报已到，本月出战战力加' + g.scoutBonus,
    front.allyMonths && '朝鲜协防余' + front.allyMonths + '月',
    g.lastReport,
  ].filter(Boolean).join('。');
  const options = commandOptions(g, view.meta.turn);
  const preferred = g.enemyPressure >= 75 ? 'guard' : front.truce || g.supplyDays < 20 ? 'farm' : 'scout';
  const suggestion = options.find(option => option.ops[0].kind === preferred) || options[0];
  const advice = suggestion ? '请在' + suggestion.label + '，' + suggestion.cost + '。'
    : '本月已调兵，须等军报再作打算。';
  return {
    options, suggestion, scene: 'frontier',
    id: 'front.' + id, name: front.name, title: front.title,
    role: front.voice + '全镇各堡共用兵粮，月耗粮五日；敌压达75且未休兵，月末不守城有折兵风险。你只管' + g.name + '，不得替别镇许诺。问到旧战，先核实战损。军令尚待天子亲自颁下。',
    status, fallback: '臣' + front.name + '奏，' + status + '。' + advice,
  };
}

function envoyBrief(view, id, expedition) {
  const node = view.diplomacyView.worldNodes[id];
  const profile = WORLD_POLITY_PROFILES[id];
  if (!node || !profile) throw new Error('此处没有可召见的外使');
  const trip = expedition || view.diplomacyView.expeditions.find(e => e.regionId === id);
  const letter = trip?.note || node.lastLetter;
  const terms = trip ? MISSION_META[trip.missionKind].label + '使团已出发，尚余' + trip.monthsRemaining + '月' : '暂无使团在途';
  const status = [
    terms, node.pactMonths && '协防辽东余' + node.pactMonths + '月', letter && '上一封国书「' + letter + '」',
    node.lastReturn?.summary, node.warState === 'at_war' && '双方尚在交兵',
    node.tradeActive ? '已有商路' : '未开商路',
    node.contactLevel === 'ally' ? '已有盟约' : '两国尚未缔盟',
  ].filter(Boolean).join('。');
  const demand = id === 'joseon' ? '若肯先保辽东粮道，敝国愿与贵朝互报烽火。'
    : id === 'japan' ? '若许商船入港，须先交船籍和货单。只谈生丝与白银，传教一事恕难开口。'
    : '请贵朝先写明入港货色与抽税之例，敝国才好议价。';
  return {
    scene: 'envoy', options: envoyOptions(node, trip),
    id: 'envoy.' + id, name: profile.name + '使臣', title: profile.rulerTitle,
    role: profile.persona + '。你代表本国争取利益，称外臣。只知道外交往来，不知道大明内库军报。可以开条件、拒绝或还价。已发国书只是送出，抵达前不能声称办成。',
    status, fallback: status + '。' + (trip ? '待使团抵达，再凭两国文书复议。' : node.tradeActive ? '续市之事，还请明定下次船期。' : demand),
  };
}

async function speak(person, text, view, agent, acceptAgent, useConversation, hostStoryPrefix) {
  const cfg = view.emperorView.aiConfig;
  const history = view.chronicleView.audienceLines.filter(l => l.subjectId === person.id).slice(-6);
  if (agent) {
    const memory = view.emperorView.npcMemories?.[person.id];
    const args = buildPersonaCallArgs({
      personId: person.id, personName: person.name, roleTitle: person.title, chapter: person.title + ' · 御前问答',
      aiConfig: cfg, useConversation, hostStoryPrefix,
      system: person.role + '只以本人身份用中文直答七十至一百二十字。用今天读得懂的短句，先回应原问，再说该做什么、会损失什么。以当前回报为准，勿编造已执行的命令。' + proposalInstruction(person.options),
      prompt: JSON.stringify({
        当前回报: person.status, 时间: view.calendar.eraYear + '年' + view.calendar.month + '月',
        本人记得的原话: memory?.rememberedQuotes || [],
        上次答复: history.length ? '' : memory?.lastReply || '',
        交谈: history.map(l => [l.speaker, l.text, l.adopted ? '已采纳' : '']), 御问: text,
      }),
    });
    try {
      const response = await writeScene(agent, args, {
        scene: person.scene, config: cfg, timeout: 18000,
        followUp: Boolean(history.length || memory?.lastReply),
      });
      const { reply, suggestion } = parseProposal(cleanPureProseText(response?.text, 500), person.options);
      if (reply.length >= 8 && !/^[{[]/.test(reply)) {
        acceptAgent?.(response);
        return { reply, suggestion, source: 'llm' };
      }
    } catch (error) {
      if (agent.__abortSignal?.aborted || error.name === 'AbortError') throw error;
    }
  }
  const prior = history.at(-2)?.text;
  const lead = prior && /前|上回|记得/.test(text) ? '上回问的是「' + prior.slice(0, 38) + '」。' : '';
  return { reply: lead + person.fallback, suggestion: person.suggestion, source: 'offline' };
}

function record(person, question, answer) {
  return [
    {
      type: 'UPDATE_NPC_MEMORY', personId: person.id, name: person.name, kind: person.scene,
      title: person.title, lastTopic: question, rememberedQuote: question, lastReply: answer.reply,
    },
    { type: 'RECORD_AUDIENCE_LINE', subjectId: person.id, speaker: '天子', dialogueRole: 'question', text: question },
    { type: 'RECORD_AUDIENCE_LINE', subjectId: person.id, speaker: person.name, dialogueRole: 'reply', text: answer.reply, suggestion: answer.suggestion || null, source: answer.source },
  ];
}

export async function consultFrontier({ engine, workingState, payload, agent, acceptAgent, useConversation, safeHostPrefix }) {
  const text = String(payload.text || '').trim().slice(0, 320);
  if (!text) throw new Error('请写下要问的话');
  const view = engine.project(workingState, { latestOnly: true });
  const person = payload.garrisonId ? commandBrief(view, payload.garrisonId) : envoyBrief(view, payload.regionId);
  const answer = await speak(person, text, view, agent, acceptAgent, useConversation, safeHostPrefix);
  const result = engine.executeOperations(workingState, record(person, text, answer), { actorRole: ACTOR_ROLES.SYSTEM, atomic: true });
  if (!result.committed) throw new Error('问答未能入册');
  return { ...result, turnEnd: false };
}

export async function adjudicateWorldDiplomacy(
  { regionId, missionKind, prompt = '', perceivedView, expedition, useConversation, safeHostPrefix },
  agent, acceptAgent
) {
  const person = envoyBrief(perceivedView, regionId, expedition);
  const label = MISSION_META[missionKind].label;
  const question = '使团已奉命' + label + '。' + (prompt || '你方有何条件？');
  const answer = await speak(person, question, perceivedView, agent, acceptAgent, useConversation, safeHostPrefix);
  const exp = expedition || perceivedView.diplomacyView.expeditions.find(e => e.regionId === regionId);
  return {
    regionId, missionKind, source: answer.source, lines: record(person, question, answer),
    outcome: {
      kind: 'diplomacy', decreeText: prompt || label, outcomeTier: '使团启程',
      headline: label + ' · ' + WORLD_POLITY_PROFILES[regionId].name,
      narrative: '使团仍在途中，' + exp.monthsRemaining + '个月后回报。以抵达后的文书为准。',
      effectsSummary: '太仓支使费 ' + exp.silverCost + ' 两 · 预计回银 ' + exp.projectedSilverProfit + ' 两',
      courtReaction: { speaker: person.name, title: '临行答话', line: answer.reply },
      source: answer.source,
    },
  };
}
