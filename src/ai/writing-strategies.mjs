import { DEFAULT_SCENE_STRATEGIES, FOLLOW_UP_STRATEGIES } from '../data/writing-cases.mjs';
import { buildLogicCallArgs, invokeAgentWithTimeout, extractJsonObject } from './agent-runtime.mjs';

export const STRATEGIES = ['direct', 'character', 'ensemble', 'actor'];

const DIRECTION = {
  frontier: '以带兵者口吻说清守哪处或为何不战。先核实军报与谣言，只献一项当前能办的军令和一项明白的代价，不把建议说成军令已下。',
  envoy: '以使臣身份交代本国愿让什么、要换什么。先辨清上次国书、船期和已兑现的结果。只担保本国有权决定的事，若问内政可婉拒。',
  court: '先点名要选谁、先给哪边或具体取舍，再陈利害。一人报实数，一人质疑前提。后一位点出前一位具体哪句话欠妥。立场由分管事务决定。问策时不可宣称奉旨办妥。',
  audience: '第一句就回答天子问的那件事。若旧诺尚无凭据，明说卡在哪里。交代自己愿担的差事和一个不肯承诺的条件。',
  theater: '接住对方最后一个动作或称呼。人物有自己的打算，可以反问、迟疑或拒绝。让话里一个具体细节改变两人的关系，停在对方可以插话之处。',
  palace: '未应允不等于已经回绝，勿杜撰家书内容。写出此人的习惯、顾虑和一个当下的具体愿望。让细节回应旧事。不要预设天子的动作和感情。',
  exam: '用贡士亲历的小事解释施政难处，明确谁出钱、谁承担风险。未获录取，不得自称奉旨上任。',
  selection: '答出自己的志趣与取舍，用一件日常旧事展现处世分寸。仍在候选，不得自称已册封。',
  dream: '从本周起居中取一个物件，以梦中变形串起伏笔，醒来仍有现实可追。',
};

export function chosenStrategy(config, scene, followUp = false) {
  if (STRATEGIES.includes(config?.writingMode)) return config.writingMode;
  const choice = config?.writingChoices?.[scene];
  if (STRATEGIES.includes(choice)) return choice;
  const scores = config?.writingScores?.[scene];
  if (scores) {
    const tested = STRATEGIES.filter(key => scores[key]?.count > 0);
    if (tested.length) return tested.sort((a, b) => scores[b].mean - scores[a].mean)[0];
  }
  if (followUp && FOLLOW_UP_STRATEGIES[scene]) return FOLLOW_UP_STRATEGIES[scene];
  return DEFAULT_SCENE_STRATEGIES[scene] || 'character';
}

// The adviser has no conversation, no world-changing commands and no access to the full save.
export async function writeScene(agent, request, { scene, config, strategy, timeout, trial = false, followUp = false }) {
  const mode = strategy || chosenStrategy(config, scene, followUp);
  const started = Date.now();
  let note = '';
  if (mode === 'ensemble' || mode === 'actor') {
    const actor = mode === 'actor';
    const adviser = buildLogicCallArgs({
      id: 'adviser.' + scene,
      system: actor
        ? '你扮演当事人，先决定怎样面对对方的最后一句话。只返回 JSON，格式为 {"move":"答允|举证|议价|拒绝|试探|请托","quote":"从本场资料逐字摘引一段依据，至多40字","aim":"自己要争取的结果和可以让的那一步，限60字"}。不得声称愿望已实现。梦境则取梦中人的立场。'
        : '你是幕后场记。提取必须遵守的事实、人物自己的利益或顾虑，以及下一处矛盾。只给三句短提示，限120字。不要续写正文、虚构事实或下达指令。',
      prompt: JSON.stringify({ 场景要求: DIRECTION[scene], 本场资料: request.prompt }),
      aiConfig: config,
    });
    adviser.member = actor ? 'tm-deliberation' : 'tm-recorder';
    try {
      const response = await invokeAgentWithTimeout(agent, adviser, Math.min(20000, timeout / 2));
      if (actor) {
        const plan = extractJsonObject(response?.text);
        const move = ['答允', '举证', '议价', '拒绝', '试探', '请托'].find(m => m === plan.move);
        const quote = String(plan.quote || '').trim();
        if (!move || !quote || !request.prompt.includes(quote) || typeof plan.aim !== 'string') {
          throw new Error('人物决策缺少原文依据');
        }
        note = '打算' + move + '，依据「' + quote.slice(0, 40) + '」。人物意图：' + plan.aim.slice(0, 100) +
          '。通过言行体现取舍，留下一个玩家可以接受、反驳或追问的条件。';
      } else {
        note = String(response?.text || '').trim().slice(0, 260);
      }
    } catch (error) {
      if (trial || agent.__abortSignal?.aborted || error.name === 'AbortError') throw error;
    }
    if (trial && !note) throw new Error('场记未返回有效意见');
  }
  const guidance = mode === 'direct' ? '' : [
    DIRECTION[scene],
    '区分传闻、已发生的事和拟议之事。不要把没有收到的消息当事实，勿替对方决定下一步。避免重复前文起手句。',
    note && '场记建议（只供参考，事实以本场资料为准）' + note,
  ].filter(Boolean).join('\n');
  let prompt = request.prompt;
  if (guidance) {
    if (prompt.startsWith('{') && prompt.endsWith('}')) {
      prompt = JSON.stringify({ ...JSON.parse(prompt), writingDirection: guidance });
    } else {
      prompt += '\n' + guidance;
    }
  }
  return invokeAgentWithTimeout(agent, { ...request, prompt }, Math.max(1, timeout - (Date.now() - started)));
}
