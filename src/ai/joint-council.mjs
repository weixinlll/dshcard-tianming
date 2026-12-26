import { buildPersonaCallArgs, cleanPureProseText, invokeAgentWithTimeout } from './agent-runtime.mjs';

const PORTFOLIOS = {
  ministry_revenue: '你对银粮能否兑付负责。分清报数、实存和在途，最怕一笔钱被许给两处。',
  ministry_war: '你对边军守汛负责。衡量断粮与哗变哪个先到，重看欠饷、调兵和行程。',
  grand_secretary: '你须为各省善后。追问地方能否接得住，以及谁来担迟误的罪。',
  ceremonial_eunuch: '你掌内廷传旨。须辨清内帑与太仓的界线，当心有人借圣意推责。',
  censorate: '你须查奏报是否失实。追问原件在谁手里，谁不愿让人看见。',
};

// Public sessions are isolated from private audiences, including in DSH conversation history.
export async function conveneCouncil({ agent, acceptAgent, useConversation, config, speakers, hostStoryPrefix, question, view, history }) {
  if (!agent || speakers.length < 2) throw new Error('联席问策需连接酒馆模型，并有两位在任臣子。也可切回「问策」。');
  const replies = [];
  const responses = [];
  const { treasuryReported, arrearsReported, granaryReported } = view.fiscalView;
  const frontier = Object.values(view.militaryView.garrisons).map(({ name, supplyDays, arrearsMonths }) =>
    ({ name, supplyDays, arrearsMonths }));
  const publicRecord = history.slice(-2).map(turn => ({
    问: turn.emperorSpeech,
    答: turn.speeches.map(line => [line.speaker, line.text.slice(-160)]),
    成议: turn.effectsSummary,
  }));
  for (const minister of speakers.slice(0, 2)) {
    const args = buildPersonaCallArgs({
      personId: 'public.' + (minister.personaId || minister.id),
      hostStoryPrefix,
      personName: minister.name,
      roleTitle: minister.officeTitle,
      chapter: view.calendar.eraName + view.calendar.eraYear + '年 · 联席问策',
      useConversation,
      aiConfig: config,
      system: '你是' + minister.name + '，正当廷奏对。只说你本人的话，约120字。奏报数字未经实点。' +
        '只可提议，不能宣称奉旨或事情已办。直答问题，提出谁来做、谁担风险。不得透露私下独对。',
      prompt: JSON.stringify({
        官职: minister.officeTitle, 派系: minister.factionName,
        本职所虑: PORTFOLIOS[minister.officeId] || '只就自己分管的事，指出一个无人愿担的代价。',
        公开奏报: { 太仓报银两: treasuryReported, 欠饷两: arrearsReported, 京仓石: granaryReported, 边镇: frontier },
        前议: publicRecord, 天子问: question,
        同僚方才所言: replies[0]?.text, 同僚: replies[0]?.speaker,
        本轮任务: replies.length
          ? '先说你主张的另一种取舍，点出前一位哪一句最靠不住。若确须同选，务必提出与他不同的经费来源或先决条件。不得杜撰已到的援粮。'
          : '以你所掌部门的利害为先，提出明确取舍与一个需要核实的前提。',
        设定: useConversation ? undefined : hostStoryPrefix, 文风: useConversation ? undefined : config.writerPreset, 作者附言: config.customAuthorNote,
      }),
    });
    const response = await invokeAgentWithTimeout(agent, args, 45000);
    const text = cleanPureProseText(response?.text, 900);
    if (text.length < 8 || /^[{[]/.test(text)) throw new Error(minister.name + '未能奏对，请重试联席或改用问策。');
    responses.push(response);
    replies.push({
      speakerId: minister.id, speaker: minister.name, officeTitle: minister.officeTitle,
      stance: replies.length ? '覆议' : '首倡', text,
    });
  }
  for (const response of responses) acceptAgent?.(response);
  return { speeches: replies, safeOps: [], source: 'llm', topicSummary: question.slice(0, 22) };
}
