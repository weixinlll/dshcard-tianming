import { buildPersonaCallArgs, cleanPureProseText, invokeAgentWithTimeout } from './agent-runtime.mjs';

// Public sessions are isolated from private audiences, including in DSH conversation history.
export async function conveneCouncil({ agent, acceptAgent, useConversation, config, speakers, question, view, history }) {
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
      personId: 'public.' + minister.id,
      personName: minister.name,
      roleTitle: '奉天殿廷对',
      chapter: view.calendar.eraName + view.calendar.eraYear + '年 · 联席问策',
      useConversation,
      aiConfig: config,
      system: '你是' + minister.name + '，正当廷奏对。只说你本人的话，约120字。奏报数字未经实点。' +
        '只可提议，不能宣称奉旨或事情已办。直答问题，提出谁来做、谁担风险。不得透露私下独对。',
      prompt: JSON.stringify({
        官职: minister.officeTitle, 身世: minister.bio, 派系: minister.factionName,
        公开奏报: { 太仓报银两: treasuryReported, 欠饷两: arrearsReported, 京仓石: granaryReported, 边镇: frontier },
        前议: publicRecord, 天子问: question,
        同僚方才所言: replies[0]?.text, 同僚: replies[0]?.speaker,
        本轮任务: replies.length
          ? '针对同僚的一句具体主张，说明会伤到谁，给出替代办法或补救条件。'
          : '以你所掌部门的利害为先，提出明确取舍与一个需要核实的前提。',
        文风: config.writerPreset, 作者附言: config.customAuthorNote,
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
