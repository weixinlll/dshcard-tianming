/**
 * Supported Narrative Styles & Length Tiers for DSH Tavern Literary Immersion
 */
export const PROSE_LENGTH_SPECS = Object.freeze({
  exchange: Object.freeze({
    id: 'exchange',
    label: '对答 · 约百字',
    shortLabel: '对答',
    charGuide: '约100至160字，以一来一往为限。先答当下这句，至多添一个动作，停在天子能接话的地方。',
    maxChars: 3200,
    timeoutMs: 45000,
  }),
  concise: Object.freeze({
    id: 'concise',
    label: '精炼 · 300字',
    shortLabel: '精炼',
    charGuide: '严格控制篇幅在 280~450 字之间（2个自然段），凝练传神、紧扣天子刚说的话。',
    maxChars: 2400,
    timeoutMs: 55000,
  }),
  standard: Object.freeze({
    id: 'standard',
    label: '沉浸 · 800字',
    shortLabel: '沉浸',
    charGuide: '必须写足 700~1050 字（3~5个自然段），充分展开动作神态、感官细节、对话推进与心理拉扯，切忌敷衍短答！',
    maxChars: 5600,
    timeoutMs: 85000,
  }),
  longform: Object.freeze({
    id: 'longform',
    label: '畅写 · 1500字+',
    shortLabel: '畅写',
    charGuide: '必须写足 1400~2200 字（5~8个自然段），极尽铺陈光影气息、细致互动、绵密对白与情绪张力，绝不可草草收尾！',
    maxChars: 10500,
    timeoutMs: 120000,
  }),
});

const LAST_AI_ERRORS = new WeakMap();

export function setLastAiError(agent, message) {
  if (typeof agent !== 'function') return;
  if (!message) {
    LAST_AI_ERRORS.delete(agent);
  } else {
    LAST_AI_ERRORS.set(agent, String(message).trim().slice(0, 220));
  }
}

export function getLastAiError(agent) {
  if (typeof agent !== 'function') return null;
  return agent.__getLastError?.() || LAST_AI_ERRORS.get(agent) || null;
}

export function formatAiErrorMessage(err, timeoutMs = 60000) {
  const raw = err?.message || String(err || '');
  if (raw === 'AI_AGENT_TIMEOUT') {
    return `模型响应超时（超过 ${Math.round(timeoutMs / 1000)} 秒），已切本地兜底`;
  }
  return raw.trim().slice(0, 200) || '模型调用失败，已切本地兜底';
}

export function resolveProseLength(lengthId) {
  return PROSE_LENGTH_SPECS[lengthId] || PROSE_LENGTH_SPECS.standard;
}

export const NARRATIVE_STYLES = Object.freeze({
  chronicle: Object.freeze({
    id: 'chronicle',
    label: '史传古雅',
    shortLabel: '史传',
    promptDirective: '行文取法《明史》《资治通鉴》与明代白话名著，凝练庄重、春秋笔法与鲜活对白相融，人物一言一行皆有骨力。',
  }),
  palace_romance: Object.freeze({
    id: 'palace_romance',
    label: '旖旎深宫',
    shortLabel: '旖旎',
    promptDirective: '行文细腻唯美、旖旎缠绵，重描红烛暖香、罗帐轻垂、眼波流转、指尖微颤、体温呼吸与幽微醋意，写出深宫温存与心弦拉扯。',
  }),
  palace_unbounded: Object.freeze({
    id: 'palace_unbounded',
    label: '深宫欢好·畅写',
    shortLabel: '欢好',
    promptDirective: '直接以酒馆成年古风言情/深宫亲密长文笔法自然书写，不做多余说教或生硬回避，顺应皇帝的言语动作细腻刻画红帐缠绵、感官氛围、喘息神态、情欲拉扯与深宫心绪流转。',
  }),
  political_noir: Object.freeze({
    id: 'political_noir',
    label: '权谋冷峻',
    shortLabel: '权谋',
    promptDirective: '行文犀利冷冽、步步惊心，重描暗流试探、机锋言外之意、利益交换与人心鬼蜮，如明代锦衣卫密档般令人背脊生寒。',
  }),
  tavern_longform: Object.freeze({
    id: 'tavern_longform',
    label: '酒馆长文沉浸',
    shortLabel: '长文',
    promptDirective: '充分发挥酒馆长篇小说演绎优势！分多自然段徐徐铺陈光影环境、细微肢体神态、心理暗涌与绵密鲜活的对白，极具临场代入感。',
  }),
});

export function resolveNarrativeStyle(styleId) {
  return NARRATIVE_STYLES[styleId] || NARRATIVE_STYLES.chronicle;
}

export function buildStylePromptSuffix({
  narrativeStyle = 'chronicle',
  proseLength = 'standard',
  writerPreset = '',
  customAuthorNote = '',
  hostStoryPrefix = '',
  useConversation = false,
} = {}) {
  const styleSpec = resolveNarrativeStyle(narrativeStyle);
  const lengthSpec = resolveProseLength(proseLength);
  const parts = [];
  const hostPrefix = String(hostStoryPrefix || '').trim().slice(0, 3800);
  if (hostPrefix && !useConversation) {
    parts.push(`【DSH酒馆本局原生设定（自动继承）】\n${hostPrefix}`);
  }
  const preset = String(writerPreset || '').trim().slice(0, 3200);
  if (preset && !useConversation) {
    parts.push(`【玩家导入酒馆写作预设 / 文风指令（最高优先级）】\n${preset}`);
  }
  parts.push(`【文风指导 · ${styleSpec.label}】${styleSpec.promptDirective}`);
  parts.push(`【篇幅目标 · ${lengthSpec.label}】${lengthSpec.charGuide}`);
  const note = String(customAuthorNote || '').trim().slice(0, 1200);
  if (note) {
    parts.push(`【作者注记 / 场景偏重】${note}`);
  }
  return parts.join('\n');
}

/**
 * Dual-Model Routing (`writer` vs `logic`), Persistent Character Subagent Call Builder,
 * and Timeout-Resilient Agent Invocation (prevents hung APIs from crashing `advance()`).
 */
export function resolveTrackSelection(aiConfig, track = 'logic') {
  if (!aiConfig || typeof aiConfig !== 'object') return undefined;
  const raw = track === 'writer' ? aiConfig.writerSelection : aiConfig.logicSelection;
  if (!raw || typeof raw !== 'object') return undefined;
  const provider = String(raw.provider || '').trim();
  const model = String(raw.model || '').trim();
  if (!provider || !model) return undefined;
  const reasoningEffort = String(raw.reasoningEffort || '').trim();
  return reasoningEffort ? { provider, model, reasoningEffort } : { provider, model };
}

export const DSH_AGENT_ID_PATTERN = /^[a-z][a-z0-9._-]{0,63}$/;

function shortStableSlug(raw) {
  const str = String(raw || '');
  let h = 2166136261;
  for (let i = 0; i < str.length; i += 1) {
    h ^= str.charCodeAt(i);
    h = Math.imul(h, 16777619);
  }
  return (h >>> 0).toString(36);
}

/**
 * Normalizes any logical agent identifier into DSH Tavern v8's strict `keyPattern`
 * (`/^[a-z][a-z0-9._-]{0,63}$/`). DSH already namespaces actors per `gameId`, so
 * leading `${gameId}:` prefixes are stripped while preserving semantic suffixes.
 */
export function normalizeDshAgentId(raw, prefix = 'tm') {
  const safePrefix =
    String(prefix || 'tm')
      .toLowerCase()
      .replace(/[^a-z0-9_-]+/g, '')
      .replace(/^[^a-z]+/, '')
      .slice(0, 12) || 'tm';
  const text = String(raw || '').trim();
  const segments = text.includes(':')
    ? text.split(':').map(s => s.trim()).filter(Boolean)
    : [text];
  const bodyRaw = segments.length > 1 ? segments.slice(1).join('.') : segments[0] || '';
  let cleaned = bodyRaw
    .toLowerCase()
    .replace(/[^a-z0-9._-]+/g, '-')
    .replace(/\.{2,}/g, '.')
    .replace(/-{2,}/g, '-')
    .replace(/^[._-]+|[._-]+$/g, '');
  if (!cleaned) cleaned = `${safePrefix}.${shortStableSlug(text || 'agent')}`;
  if (!/^[a-z]/.test(cleaned)) cleaned = `${safePrefix}.${cleaned}`;
  if (cleaned.length > 64) {
    const hash = shortStableSlug(text);
    const maxHead = Math.max(1, 64 - hash.length - 1);
    cleaned = `${cleaned.slice(0, maxHead).replace(/[._-]+$/, '')}.${hash}`;
  }
  return DSH_AGENT_ID_PATTERN.test(cleaned) ? cleaned : `${safePrefix}.${shortStableSlug(text)}`;
}

export function buildLogicCallArgs({ id, system, prompt, aiConfig = null } = {}) {
  const selection = resolveTrackSelection(aiConfig, 'logic');
  const args = { id: normalizeDshAgentId(id, 'logic'), system, prompt };
  if (selection) args.selection = selection;
  return args;
}

export function buildPersonaCallArgs({
  gameId = 'local',
  seed = 20261225,
  personId = 'anon',
  personName = '近臣',
  roleTitle = '宫中人物',
  chapter = '',
  system = '',
  prompt = '',
  hostStoryPrefix = '',
  useConversation = false,
  aiConfig = null,
} = {}) {
  system = [
    system,
    '用今天读得懂的短句说人话，保留身份和称谓。先回应眼前的问题。若提建议，讲明要谁去办、代价和时机。未见办结凭据时，只说打算，不冒称办妥。',
    aiConfig?.customAuthorNote ? '作者附言：' + String(aiConfig.customAuthorNote).slice(0, 600) : '',
  ].filter(Boolean).join('\n');
  const safePersonId =
    String(personId || 'anon')
      .trim()
      .replace(/[^a-zA-Z0-9._-]/g, '_')
      .replace(/^[_.-]+|[_.-]+$/g, '')
      .slice(0, 48) || shortStableSlug(`${personName}:${roleTitle}`);
  const selection = resolveTrackSelection(aiConfig, 'writer');
  const args = {
    id: normalizeDshAgentId(`persona.${safePersonId}`, 'persona'),
    track: 'writer',
    speaker: personName,
    system,
    prompt,
  };
  if (useConversation) {
    const publicSession = safePersonId.startsWith('public.');
    const safeTitle = ((publicSession ? '廷对 · ' : '御前 · ') + personName).slice(0, 120);
    // Keep the conversation prefix independent of promotions, scene and current relationships.
    const preset = String(aiConfig?.writerPreset || '').trim().slice(0, 3200);
    const setting = String(hostStoryPrefix || '').trim().slice(0, 3800);
    args.system = [
      '你始终扮演《天命·山河》中的' + personName + '。只写本人能知、能说、能做的事。以本轮存档、实际朱批和采纳的答话为准。',
      publicSession ? '这是公开廷议。只据公开奏报和殿上发言。' : '你有自己的牵挂和难言之处。只按亲眼所见和已知身份称呼对方。可以提条件，也可以指出他记错的地方。',
      setting, preset,
    ].filter(Boolean).join('\n');
    const sceneRules = system.trim();
    const fields = tryExtractLegacyJson(prompt);
    args.prompt = fields
      ? JSON.stringify({ 当前身份: roleTitle, 本场要求: sceneRules, ...fields })
      : '【当前身份】' + roleTitle + '\n' + sceneRules + '\n' + prompt;
    const safeChapter = String(chapter || '紫禁春秋').trim().slice(0, 120) || '紫禁春秋';
    const conv = {
      title: safeTitle,
      chapter: safeChapter,
      opening: `此处只接续${personName}亲历或确知的事。场景已换至${safeChapter}。前情与现在冲突时，以本轮给出的事实、已选稿和实际回执为准。`,
      compactionPrompt: publicSession
        ? '只记本人当廷所主张的办法、同僚异议、尚待核实的数字和已颁旨意。'
        : '为' + personName + '保留亲历、身份变化、对来人的称呼、原话和未偿承诺。保留实际拨款数，区分提议、准行、半额试办、暂缓和已办，舍去旧稿及重复景物。',
    };
    if (selection) conv.selection = selection;
    args.conversation = conv;
  } else if (selection) {
    args.selection = selection;
  }
  return args;
}

export async function invokeAgentWithTimeout(agent, callArgs, timeoutMs = 60000) {
  if (typeof agent !== 'function') return null;
  const signal = callArgs?.signal || agent?.__abortSignal || null;
  if (signal?.aborted) {
    throw signal.reason || Object.assign(new Error('操作已中止'), { name: 'AbortError' });
  }
  const normalizedArgs =
    callArgs && typeof callArgs === 'object' && callArgs.id
      ? { ...callArgs, id: normalizeDshAgentId(callArgs.id, callArgs.conversation ? 'persona' : 'logic') }
      : callArgs;
  let timer = null;
  let onAbort = null;
  try {
    const racePromise = new Promise((_, reject) => {
      timer = setTimeout(() => reject(new Error('AI_AGENT_TIMEOUT')), timeoutMs);
      if (typeof timer?.unref === 'function') timer.unref();
      if (signal && typeof signal.addEventListener === 'function') {
        onAbort = () =>
          reject(signal.reason || Object.assign(new Error('操作已中止'), { name: 'AbortError' }));
        signal.addEventListener('abort', onAbort, { once: true });
      }
    });
    const agentPromise = Promise.resolve().then(() => agent(normalizedArgs));
    // Neutralize late rejections after timeout/abort so Node host never sees UnhandledPromiseRejection
    agentPromise.catch(() => {});
    return await Promise.race([agentPromise, racePromise]);
  } finally {
    if (timer) clearTimeout(timer);
    if (signal && onAbort && typeof signal.removeEventListener === 'function') {
      signal.removeEventListener('abort', onAbort);
    }
  }
}

export function tryExtractLegacyJson(rawText) {
  const trimmed = String(rawText || '').trim();
  if (!trimmed) return null;
  const fenced = /^```(?:json)?\s*([\s\S]*?)```$/i.exec(trimmed);
  const candidate = fenced ? fenced[1].trim() : trimmed;
  if (!candidate.startsWith('{')) return null;
  try {
    const parsed = JSON.parse(candidate);
    return parsed && typeof parsed === 'object' && !Array.isArray(parsed) ? parsed : null;
  } catch {
    return null;
  }
}

export function cleanPureProseText(rawText, maxChars = 6000) {
  let text = String(rawText || '').trim();
  if (!text) return '';
  // Strip accidental markdown fence wrappers if a model wrapped prose
  const fenced = /^```(?:markdown|text|txt)?\s*([\s\S]*?)```$/i.exec(text);
  if (fenced) text = fenced[1].trim();
  // Remove leading accidental "正文：" labels
  text = text.replace(/^(?:正文|戏幕正文|演绎正文)[:：]\s*/i, '').trim();
  return text.slice(0, maxChars);
}

export function extractJsonObject(rawText) {
  const trimmed = String(rawText || '').trim();
  const fenced = /```(?:json)?\s*([\s\S]*?)```/i.exec(trimmed);
  const candidate = fenced ? fenced[1].trim() : trimmed;
  return JSON.parse(candidate);
}
