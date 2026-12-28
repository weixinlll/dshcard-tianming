import { commandOptions, envoyOptions, parseProposal, proposalInstruction } from './dispatch-proposals.mjs';
import { WORLD_POLITY_PROFILES } from '../data/envoy-profiles.mjs';
import { MISSION_META } from '../data/mission-terms.mjs';
import { ACTOR_ROLES } from '../kernel/contracts.mjs';
import { buildPersonaCallArgs, cleanPureProseText } from './agent-runtime.mjs';
import { writeScene } from './writing-strategies.mjs';

function fieldReport(g, question, convoy, turn) {
  const { front, lastBattle } = g;
  if (/上回|上次|上月|战果|损失|折兵|伤亡|前次/.test(question)) {
    if (lastBattle && (lastBattle.turn === turn || /出战|出击|进攻/.test(question))) {
      return '上次出击' + lastBattle.tier + '，折兵' + lastBattle.casualties + '人，战后敌压' + lastBattle.enemyPressureAfter + '。';
    }
    if (g.lastReport) {
      const dispatch = g.lastReport.replace(/，下月出战战力加\d+。$/, '。');
      return '上次军报记的是「' + dispatch + '」';
    }
  }
  if (/欠饷|军饷/.test(question)) return g.name + '欠饷' + g.arrearsMonths + '月，军心' + g.morale + '。';
  if (/粮|援军/.test(question)) return g.name + '存粮' + g.supplyDays + '日，' + (convoy || '眼下还没有粮队在路上') + '。';
  return g.name + '敌压' + g.enemyPressure + '，' + (front.block ||
    '本月若出击，胜算约' + front.combat.winChance + '%，要耗十日粮') + '。';
}

function commandBrief(view, id, question) {
  const g = view.militaryView.garrisons[id];
  if (!g?.front?.name) throw new Error('请选择驻军');
  const front = g.front;
  const convoys = view.militaryView.courierQueue.filter(item => item.garrisonId === id);
  const convoy = convoys.map(q => q.monthsRemaining + '月后到粮' + q.supplyDaysGain + '日').join('，');
  const status = [
    g.name + '兵' + g.troops + '人，存粮' + g.supplyDays + '日，军心' + g.morale + '，敌压' + g.enemyPressure,
    '积欠' + g.arrearsMonths + '月，' + (convoy || '尚无粮队在途'),
    front.block || '本月可出击，预计胜率' + front.combat.winChance + '%，耗军粮十日',
    front.truce && '休兵中，不得出战',
    front.disposition && g.orders.post + '已奉令' + g.orders.label,
    g.scoutBonus && '探哨回报已到，本月出战战力加' + g.scoutBonus,
    front.allyMonths && '盟援尚余' + front.allyMonths + '月',
    g.lastBattle && '上次出战' + g.lastBattle.tier + '，折兵' + g.lastBattle.casualties + '人',
    g.lastReport,
  ].filter(Boolean).join('。');
  const options = commandOptions(g, view.meta.turn);
  const preferred = front.suggestedOrder;
  const suggestion = front.scoutWindow ? null : options.find(option => option.ops[0].kind === preferred) || options[0];
  const report = fieldReport(g, question, convoy, view.meta.turn);
  const order = front.disposition ? g.orders.post + '已奉令' + g.orders.label + '，月底再报。' : '本月已出战，下月再调兵。';
  const reason = preferred === 'guard' ? '可挡住来袭，代价是本月不能再出击。'
    : preferred === 'farm' ? '先补军粮，但敌压会升高。' : '摸清敌情，下月出击更有把握。';
  const advice = front.scoutWindow
    ? '哨报只在本月有用，出击胜算' + front.combat.winChance + '%，耗粮十日。' +
      (front.combat.winChance < 50 ? '臣请先练兵，再看胜算。' : '要战就趁此时，出兵后本月不能再设防。')
    : suggestion ? '臣请' + suggestion.label + '，' + reason : order;
  return {
    options, suggestion, scene: 'frontier',
    id: 'front.' + id, personaId: front.personaId, name: front.name, title: front.title,
    role: front.voice + '全镇各堡共用兵粮，月耗粮五日；敌压达75且未休兵，月末不守城有折兵风险。你只管' + g.name + '，不得替别镇许诺。问到旧战，先核实战损。军令尚待天子亲自颁下。只许引用可选军令列明的代价和时限，不可编造商路、伤亡、调兵或额外支出。若正休兵，说明当月优先什么。',
    status, fallback: front.scoutWindow && report.includes('胜算') ? advice : report + advice,
  };
}

function localEnvoyOffer(id, node, options, question, target) {
  const song = target === '京西';
  const coast = target === '浙江海防';
  const urgent = options.find(item => item.mission === 'urgent_aid');
  if (coast && urgent && /急援|告急|最快|尽快|来不及|等不及|下月/.test(question)) return {
    answer: '请拨五万两备船。来月起，敝国海哨见到倭船，便把船数和去向报给浙江水寨，连报三个月。',
    suggestion: { ...urgent, draft: '明廷拨五万两备船。请朝鲜海哨自下月起向浙江通报倭踪三个月。' },
  };
  if (urgent && /急援|告急|最快|尽快|来不及|等不及|下月/.test(question)) return {
    answer: song ? '请拨五万两备船。下月起敝国愿传递东路军情，牵制金军三个月。' : '若等不及大队，可先派哨骑。贵朝出五万两，来月到防，能守三个月。要守足半年，仍须另议盟书。',
    suggestion: { ...urgent, draft: song ? '拨银五万两，请高丽下月起牵制金军东路三个月。' : '请发哨骑，来月起协防' + target + '三个月。明廷拨银五万两为资。' },
  };
  const alliance = node.warState === 'at_war' || /协防|交兵|缔盟|结盟|停战|休兵/.test(question);
  if (id === 'joseon' && node.pactMonths > 2 && !/开市|通商/.test(question)) return null;
  const option = options.find(item => item.mission === (alliance ? 'ally' : 'trade'));
  if (!option) return null;
  if (alliance) {
    if (id === 'joseon' && coast) return {
      answer: '国书一到，两地海哨便可相通。半年内倭船往来，敝国都以快船先报浙江。护粮仍要靠贵朝水寨。',
      suggestion: { ...option, draft: '请朝鲜海哨通报倭船去向，协防浙江半年，明军自守粮道。' },
    };
    if (id === 'joseon') return {
      answer: song ? '愿在东路牵制金军半年。隔海传报需时，粮运仍要官家亲自照管。' : '请先保住' + target + '粮道。国书一到，敝国愿出哨守江，半年内遇敌便报烽火。',
      suggestion: { ...option, draft: song ? '请通报东路军情，牵制金兵半年，宋军自守粮道。' : '请贵国出哨协防' + target + '，为期半年。两岸举烽互报，粮道由明军自守。' },
    };
    return {
      answer: '请各自约束军士，使团抵达之日罢兵修好，互保商路。',
      suggestion: { ...option, draft: '两国约束军士，罢兵通市，各护往来商旅。' },
    };
  }
  if (id === 'japan' && coast) return {
    answer: '博多商人愿递船籍，以银换丝。请准官船往来，私船交两边查验。',
    suggestion: { ...option, draft: '限博多一港，官船凭引通商，以生丝易银。' },
  };
  if (id === 'japan' && !song) return {
    answer: '长崎可先开一港。商船入港须先报船籍和货单，只谈生丝与白银。',
    suggestion: { ...option, draft: '暂开长崎一港，以生丝易白银。入港前先交船籍和货单。' },
  };
  const cargo = id === 'luzon' ? '丝瓷与白银' : '两地货物';
  return {
    answer: '请先互换船籍，把' + cargo + '写进货单，在埠口照册验放。',
    suggestion: { ...option, draft: '两地互通，商船先报船籍，' + cargo + '照册验放。' },
  };
}

function envoyBrief(view, id, expedition, question = '') {
  const node = view.diplomacyView.worldNodes[id];
  const target = view.diplomacyView.aidFront;
  const destination = view.diplomacyView.kunyuWorldMap.nodes.find(item => item.id === id);
  const profile = view.chapter && destination ? {
    name: destination.name, rulerTitle: destination.name + '来使', persona: destination.poeticNote,
  } : WORLD_POLITY_PROFILES[id];
  if (!node || !profile) throw new Error('此处没有可召见的外使');
  const trip = expedition || view.diplomacyView.expeditions.find(e => e.regionId === id);
  const letter = trip?.note || node.lastLetter;
  const terms = trip
    ? MISSION_META[trip.missionKind].label + '使团已出发，已付' + trip.silverCost + '两，尚余' + trip.monthsRemaining + '个月抵达'
    : '暂无使团在途';
  const status = [
    terms, id === 'joseon' && '协防只牵制' + target + '之敌，生效期间每月敌压减5，不补兵粮',
    trip?.missionKind === 'urgent_aid' && '到防后协防三个月',
    id === 'joseon' && trip?.missionKind === 'ally' && '抵达后协防半年',
    node.pactMonths && '协防' + target + '余' + node.pactMonths + '月', letter && '上一封国书「' + letter + '」',
    node.lastReturn?.summary, node.warState === 'at_war' && '双方尚在交兵',
    node.tradeActive ? '已有商路' : '未开商路',
    node.contactLevel === 'ally' ? '已有盟约' : '两国尚未缔盟',
  ].filter(Boolean).join('。');
  const options = envoyOptions(node, trip, id, target);
  const offer = localEnvoyOffer(id, node, options, question, target);
  const prospects = !trip && options.length ? [
    '常规行程' + destination.distanceMonths + '个月',
    id === 'joseon' && '结盟两个月后协防半年，急援一个月后协防三个月。两约时长不叠加。',
    node.warState === 'at_war' && '交战中须先议和才能通商',
  ].filter(Boolean).join('。') : '';
  const pact = node.pactMonths ? '沿江烽哨还守' + node.pactMonths + '个月。' : '';
  const current = trip ? '使团还要' + trip.monthsRemaining + '个月才到。'
    : node.lastReturn ? node.lastReturn.summary + '。' : '';
  const answer = trip ? '国书的条件，待使团抵达再议。'
    : offer?.answer || (pact ? '这期间如有敌情，两岸举火相告。' : '请先议定下一次互遣使节的日子。');
  return {
    scene: 'envoy', options, suggestion: offer?.suggestion,
    id: 'envoy.' + id, name: profile.name + '使臣', title: profile.rulerTitle,
    role: profile.persona + '。只按所列方略的使费、期限和效力议价，不得擅加撤兵、额外付款或伤亡条件。你代表本国争取利益，称外臣。只知道外交往来，不知道对方内库军报。可以开条件、拒绝或还价。已发国书只是送出，抵达前不能声称办成。',
    status: [status, prospects].filter(Boolean).join('。'), fallback: current + pact + answer,
  };
}

async function speak(person, text, view, agent, acceptAgent, useConversation, hostStoryPrefix) {
  const cfg = view.emperorView.aiConfig;
  const log = view.chronicleView.audienceLines.filter(l => l.subjectId === person.id);
  const handover = log.findLastIndex(line => line.dialogueRole === 'reply' && line.speaker !== person.name);
  const history = log.slice(handover + 1).slice(-6);
  if (agent) {
    const memories = view.emperorView.npcMemories;
    const former = memories?.[person.id];
    const memory = memories?.[person.personaId] || (former?.name === person.name ? former : null);
    const args = buildPersonaCallArgs({
      personId: person.personaId || person.id, personName: person.name, roleTitle: person.title, chapter: person.title + ' · 御前问答',
      aiConfig: cfg, useConversation, hostStoryPrefix,
      system: person.role + '只以本人身份用中文直答七十至一百二十字。用今天读得懂的短句，先回应原问，再说该做什么、会损失什么。以当前回报为准，勿编造已执行的命令。' + proposalInstruction(person.options),
      prompt: JSON.stringify({
        朝局: view.calendar,
        前旨: person.personaId ? view.chapter?.decisions.slice(-3).map(row => [row.label, row.rescript, row.result]) : undefined,
        此前奏对: person.personaId ? view.chapter?.exchanges.filter(row => view.meta.scenarioId + '.' + row.person === person.personaId)
          .slice(-3).map(row => [row.question, row.reply]) : undefined,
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
  const decree = person.personaId && view.chapter?.decisions.at(-1);
  const lead = decree && /前旨|上道|圣旨|朱批/.test(text)
    ? '上道御旨「' + (decree.rescript || decree.label) + '」。' + decree.result
    : prior && /上回问|还记得|上次问/.test(text) ? '上回问的是「' + prior.slice(0, 38) + '」。' : '';
  return { reply: lead + person.fallback, suggestion: person.suggestion, source: 'offline' };
}

function record(person, question, answer) {
  return [
    {
      type: 'UPDATE_NPC_MEMORY', personId: person.personaId || person.id, name: person.name, kind: person.personaId ? 'minister' : person.scene,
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
  const person = payload.garrisonId ? commandBrief(view, payload.garrisonId, text) : envoyBrief(view, payload.regionId, null, text);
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
      headline: label + ' · ' + person.name.replace(/使臣$/, ''),
      narrative: '使团仍在途中，' + exp.monthsRemaining + '个月后回报。以抵达后的文书为准。',
      effectsSummary: '太仓支使费 ' + exp.silverCost + ' 两 · 预计回银 ' + exp.projectedSilverProfit + ' 两',
      courtReaction: { speaker: person.name, title: '临行答话', line: answer.reply },
      source: answer.source,
    },
  };
}
