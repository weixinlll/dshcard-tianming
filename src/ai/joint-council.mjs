import { debtStatement, reportWithAdvice, fiscalAnswer, fiscalTopic, supplyTarget } from './fiscal-dialogue.mjs';
import { buildPersonaCallArgs, cleanPureProseText, invokeAgentWithTimeout } from './agent-runtime.mjs';

const PORTFOLIOS = {
  ministry_revenue: '你对银粮能否兑付负责。分清报数、实存和在途，最怕一笔钱被许给两处。',
  ministry_war: '你对边军守汛负责。衡量断粮与哗变哪个先到，重看欠饷、调兵和行程。',
  grand_secretary: '你须为各省善后。追问地方能否接得住，以及谁来担迟误的罪。',
  ceremonial_eunuch: '你掌内廷传旨。须辨清内帑与太仓的界线，当心有人借圣意推责。',
  censorate: '你须查奏报是否失实。追问原件在谁手里，谁不愿让人看见。',
};

function courtOptions(question, view, previous) {
  if (/^(?:.{2,4}，)?(?:再问|方才|你说|此事|若不|代价|哪一步|接着)/.test(question) && previous?.options?.length) {
    return previous.adopted ? [] : previous.options;
  }
  const topic = fiscalTopic(question);
  if (topic === 'tax') {
    const plans = view.courtView.plans;
    const keys = plans.regional ? ['regional', 'audit', 'farm_relief'] : ['audit', 'inner_fund', 'farm_relief'];
    return keys.sort((a, b) => Number(Boolean(plans[a]?.blocked)) - Number(Boolean(plans[b]?.blocked))).slice(0, 2);
  }
  if (topic === 'grain' || /缺粮|断粮|救哪|救谁|先救/.test(question)) {
    const town = supplyTarget(view, question);
    return town ? ['grain_' + town.id, 'military_aid'] : [];
  }
  if (/军饷|足饷|少拨|缺饷/.test(question) && view.fiscalView.levers.frontierStipendRate < 60) return ['full_pay', 'inner_fund'];
  if (topic === 'arrears' || /补饷/.test(question)) return ['inner_fund', 'audit'];
  if (/肃贪|追赃|亏空|查账|核账/.test(question)) return ['audit', 'crackdown'];
  if (/灾|流民|安民|免税|减税|赈|百姓/.test(question)) return ['farm_relief', 'tax_relief'];
  if (topic === 'silver') return ['audit', 'inner_fund'];
  if (/犒军|军心|练兵|整军/.test(question)) return ['military_aid', 'inner_fund'];
  return [];
}

function preparedReply(index, choices, view, previous) {
  const option = choices[index] || choices[0];
  const town = view.militaryView.garrisons[option?.garrisonId];
  const reason = town ? town.name + '只报存粮 ' + town.supplyDays + ' 日，要算上路程。' :
    option?.label === '开内帑补饷' ? '户部还欠饷 ' + view.fiscalView.arrearsReported + ' 两。' : '';
  if (!option) return previous?.adopted ? '上回已准行。' + previous.effectsSummary.join('。') :
    '此事尚待核实。请指明要查哪笔银、哪一镇的军粮，或带原折到暖阁详问。';
  if (option.blocked) return option.blocked + '，臣请暂缓。';
  if (option.levers?.reliefBudget) return '臣请先让流民有田可种。少征的银子月月都得从别处省，换来的是明年还能收粮。';
  if (option.levers?.frontierStipendRate) return '旧欠可以分期补，眼前的饷得先发足。再少发一月，恐怕连守堡的人都要走了。';
  if (option.label === '减免灾区赋税') return '眼下有人等米下锅。先拨一笔银解急，往后的税额还可以随年景再议。';
  return reason + (index ? '臣另有一策，' : '臣请') + option.label + '。' + option.effect + '。';
}

// Public sessions are isolated from private audiences, including in DSH conversation history.
export async function conveneCouncil({ agent, acceptAgent, useConversation, config, speakers, hostStoryPrefix, question, view, history, count = 2 }) {
  const taxQuestion = fiscalTopic(question) === 'tax';
  const statement = taxQuestion ? '' : debtStatement(view, question);
  const options = statement ? [] : courtOptions(question, view, history.at(-1)).filter(key => view.courtView.plans[key]);
  const choices = options.map(key => view.courtView.plans[key]);
  const replies = [];
  const responses = [];
  const { treasuryReported, arrearsReported, granaryReported } = view.fiscalView;
  const frontier = Object.values(view.militaryView.garrisons).map(({ name, supplyDays, arrearsMonths, enemyPressure, orders, lastReport }) =>
    ({ name, supplyDays, arrearsMonths, enemyPressure, 军令: orders?.label, 上月军报: lastReport }));
  const publicRecord = history.slice(-2).map(turn => ({
    问: turn.emperorSpeech,
    答: turn.speeches.map(line => [line.speaker, line.text.slice(-160)]),
    成议: turn.effectsSummary,
  }));
  for (const minister of speakers.slice(0, count)) {
    const args = buildPersonaCallArgs({
      personId: 'public.' + (minister.personaId || minister.id),
      hostStoryPrefix,
      personName: minister.name,
      roleTitle: minister.officeTitle,
      chapter: view.calendar.eraName + view.calendar.eraYear + '年 · ' + (view.meta.scenarioId === 'song_1140' ? '垂拱殿' : view.meta.scenarioId === 'ming_1542_jiajing' ? '西苑无逸殿' : '奉天殿'),
      useConversation,
      aiConfig: config,
      system: '你是' + minister.name + '，正当廷奏对。用两三句明白的口语奏对，约80字，首句直接回答，次句说明谁受益、代价和若拖延会怎样。奏报数字未经实点。' +
        '只可提议，不能宣称奉旨或事情已办。直答问题，提出谁来做、谁担风险。不得透露私下独对。',
      prompt: JSON.stringify({
        官职: minister.officeTitle, 派系: minister.factionName,
        当朝: view.calendar, 本人所虑: minister.bio,
        御前待议: view.chapter?.due ? view.chapter.topic : undefined,
        已颁前旨: view.chapter?.decisions.slice(-3).map(row => [row.label, row.result, row.followUp?.ruling]),
        本人御前主张: view.chapter?.exchanges.findLast(row => view.meta.scenarioId + '.' + row.person === minister.id)?.proposalLabel,
        民力: view.chapter?.stats.find(stat => ['民力', '民望'].includes(stat.name))?.value,
        本职所虑: PORTFOLIOS[minister.officeId] || '只就自己分管的事，指出一个无人愿担的代价。',
        本月度支档位: view.fiscalView.levers, 内帑两: view.fiscalView.innerTreasury,
        本朝征收实情: view.fiscalView.budgetInputs?.collection,
        彼此牵制: Object.values(view.courtView.factions || {}).map(group => [group.name, group.power]),
        本朝征解: taxQuestion ? fiscalAnswer(view, question) : undefined,
        公开奏报: { 太仓报银两: treasuryReported, 欠饷两: arrearsReported, 京仓石: granaryReported, 边镇: frontier },
        已由户部当面读出的账簿: statement ? statement + '只议后果，不复述数字或再扣减。' : undefined,
        可当殿办理的备选方案: choices.map(({ label, effect, blocked }) => ({ label, effect, blocked })),
        分寸: '先答天子本意，相关时指出赞成或反对哪一案，钱粮、到达时间必须与该案一致。另提的主意须说明还要去哪一步办。拨内帑先清全国总欠账，不能指定某镇。不可把犒赏当成还饷或运粮。',
        前议: publicRecord, 天子问: question,
        同僚方才所言: replies[0]?.text, 同僚: replies[0]?.speaker,
        本轮任务: replies.length
          ? '先说你主张的另一种取舍，点出前一位哪一句最靠不住。若确须同选，务必提出与他不同的经费来源或先决条件。不得杜撰已到的援粮。'
          : '以你所掌部门的利害为先，提出明确取舍与一个需要核实的前提。',
        设定: useConversation ? undefined : hostStoryPrefix, 文风: useConversation ? undefined : config.writerPreset, 作者附言: config.customAuthorNote,
      }),
    });
    let text = '';
    if (agent) {
      try {
        const response = await invokeAgentWithTimeout(agent, args, count === 2 ? 14000 : 18000);
        const answer = cleanPureProseText(response?.text, 480);
        if (answer.length >= 8 && !/^[{[]/.test(answer)) {
          text = answer;
          responses.push(response);
        }
      } catch (error) {
        if (error?.name === 'AbortError' || agent.__abortSignal?.aborted) throw error;
      }
    }
    const prepared = !text;
    if (prepared) {
      text = statement ? '臣请核查各镇签收的凭据。' : preparedReply(replies.length, choices, view, history.at(-1));
      if (taxQuestion && !replies.length) {
        const plan = choices[0];
        const proposal = !plan || plan.blocked ? '' : '臣请' + plan.label + '。';
        text = fiscalAnswer(view, question) + proposal;
      }
    }
    text = reportWithAdvice(statement, text);
    replies.push({
      speakerId: minister.id, speaker: minister.name, officeTitle: minister.officeTitle,
      stance: prepared ? '据奏册' : replies.length ? '覆议' : '奏对', text,
    });
  }
  for (const response of responses) acceptAgent?.(response);
  return { speeches: replies, safeOps: [], options, source: responses.length ? 'llm' : 'offline_court', topicSummary: question.slice(0, 22) };
}
