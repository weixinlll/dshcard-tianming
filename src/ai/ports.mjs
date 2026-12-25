import { EMERGENT_TWIST_DECK, MING_MACRO_MAP } from '../data/index.mjs';
import { SeededRng } from '../kernel/rng.mjs';
import { clamp } from '../kernel/invariants.mjs';
import { buildAiWorldContext, buildLifestyleDramaHint, buildAiImperialCounsel } from './context-builder.mjs';

/**
 * Supported Narrative Styles & Length Tiers for DSH Tavern Literary Immersion
 */
export const PROSE_LENGTH_SPECS = Object.freeze({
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

function setLastAiError(agent, message) {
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

function formatAiErrorMessage(err, timeoutMs = 60000) {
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
} = {}) {
  const styleSpec = resolveNarrativeStyle(narrativeStyle);
  const lengthSpec = resolveProseLength(proseLength);
  const parts = [];
  const hostPrefix = String(hostStoryPrefix || '').trim().slice(0, 3800);
  if (hostPrefix) {
    parts.push(`【DSH酒馆本局原生设定（自动继承）】\n${hostPrefix}`);
  }
  const preset = String(writerPreset || '').trim().slice(0, 3200);
  if (preset) {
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
  useConversation = false,
  aiConfig = null,
} = {}) {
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
    system,
    prompt,
  };
  if (useConversation) {
    const safeTitle = `${roleTitle || '宫中人物'}·${personName || '近臣'}`.trim().slice(0, 120) || '紫禁人物';
    const safeChapter = String(chapter || '紫禁春秋').trim().slice(0, 120) || '紫禁春秋';
    const conv = {
      title: safeTitle,
      chapter: safeChapter,
      compactionPrompt: `保留${roleTitle || '宫中人物'}${personName || '近臣'}与天子之间所有关键对话、亲密与恩怨转折、暗中承诺、知晓的前朝秘闻与当前心理态度，略去重复景物。`,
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

function tryExtractLegacyJson(rawText) {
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

function cleanPureProseText(rawText, maxChars = 6000) {
  let text = String(rawText || '').trim();
  if (!text) return '';
  // Strip accidental markdown fence wrappers if a model wrapped prose
  const fenced = /^```(?:markdown|text|txt)?\s*([\s\S]*?)```$/i.exec(text);
  if (fenced) text = fenced[1].trim();
  // Remove leading accidental "正文：" labels
  text = text.replace(/^(?:正文|戏幕正文|演绎正文)[:：]\s*/i, '').trim();
  return text.slice(0, maxChars);
}

function inferMoodFromProse(prose, tone = '温言抚慰', isConsort = false) {
  const s = String(prose || '');
  if (/泪|泣|哽咽|湿润|眼眶/.test(s)) return isConsort ? '含泪动容' : '叩首泣陈';
  if (/跪|颤|抖|惶恐|冷汗|变色/.test(s)) return '惶恐屏息';
  if (/笑|轻嗤|揶揄|勾唇|眉眼弯/.test(s)) return isConsort ? '娇笑含嗔' : '会心微笑';
  if (/红晕|酡红|喘|贴近|耳畔|温热|轻颤|娇吟|依偎|羞/.test(s)) return '情动微醺';
  if (/沉吟|皱眉|冷笑|眼神一沉|暗忖/.test(s)) return '眸光微沉';
  if (tone === '拍案震怒') return '凛然屏息';
  if (tone === '笑里藏刀') return '暗自揣摩';
  return isConsort ? '含情凝望' : '垂首恭谨';
}

function extractStageDirectionFromProse(prose, partnerName = '对方', venueTitle = '殿中') {
  const lines = String(prose || '')
    .split(/\n+/)
    .map(l => l.trim())
    .filter(Boolean);
  const first = lines[0] || '';
  if (first && !/^[「『“"]/.test(first) && first.length >= 10) {
    const firstSentence = first.split(/[。！？]/)[0] || first;
    if (firstSentence.length >= 10) {
      return `${firstSentence.slice(0, 72)}。`;
    }
  }
  return `${venueTitle}烛影微摇，${partnerName}神色随圣意流转。`;
}

function buildDynamicProseChoices({ partnerName = '对方', isConsort = false, venueId = 'imperial_garden', turnCount = 1 } = {}) {
  if (isConsort || venueId === 'harem_night') {
    const sets = [
      [
        { id: `dyn_h_${turnCount}_1`, stanceTag: '温存', tone: '温言抚慰', label: `揽${partnerName}入怀轻抚鬓发，细听她未尽之语`, previewHint: '情愫升温 · 续写亲密' },
        { id: `dyn_h_${turnCount}_2`, stanceTag: '戏谑', tone: '随性戏谑', label: `挑起她的下颌含笑打趣，逗她吐露心底醋意`, previewHint: '气氛旖旎 · 撩拨心弦' },
        { id: `dyn_h_${turnCount}_3`, stanceTag: '深探', tone: '笑里藏刀', label: `借枕边耳语顺势打探外家与前朝秘辛`, previewHint: '暗线伏笔 · 洞察实情' },
      ],
      [
        { id: `dyn_h_${turnCount}_1`, stanceTag: '宠幸', tone: '温言抚慰', label: `挥退值夜宫人、垂下罗帐，与${partnerName}共度良宵`, previewHint: '红帐春暖 · 圣眷大增' },
        { id: `dyn_h_${turnCount}_2`, stanceTag: '赏赐', tone: '随性戏谑', label: `解下贴身玉佩相赠，许她明日不必早起请安`, previewHint: '恩宠愈隆 · 六宫侧目' },
        { id: `dyn_h_${turnCount}_3`, stanceTag: '问心', tone: '笑里藏刀', label: `凝视她的双眼，轻声问她究竟盼朕作何抉择`, previewHint: '直叩本心 · 情义试炼' },
      ],
    ];
    return sets[turnCount % sets.length];
  }
  const courtSets = [
    [
      { id: `dyn_c_${turnCount}_1`, stanceTag: '温言', tone: '温言抚慰', label: `赐座赐茶，命${partnerName}屏退顾虑直言肺腑`, previewHint: '信任上升 · 吐露真策' },
      { id: `dyn_c_${turnCount}_2`, stanceTag: '敲打', tone: '笑里藏刀', label: `似笑非笑点出朝中风声，试探其背后牵连`, previewHint: '场势紧绷 · 逼出实话' },
      { id: `dyn_c_${turnCount}_3`, stanceTag: '天威', tone: '拍案震怒', label: `冷声申饬推诿之辞，令其立下军令状领命`, previewHint: '戒心大涨 · 雷霆施压' },
    ],
    [
      { id: `dyn_c_${turnCount}_1`, stanceTag: '嘉许', tone: '温言抚慰', label: `颔首称善，允其密折专奏、不经通政司`, previewHint: '缔结心腹 · 长期暗棋' },
      { id: `dyn_c_${turnCount}_2`, stanceTag: '制衡', tone: '笑里藏刀', label: `顺水推舟提及敌对派系动向，观其如何接招`, previewHint: '党争博弈 · 纵横捭阖' },
      { id: `dyn_c_${turnCount}_3`, stanceTag: '戏谑', tone: '随性戏谑', label: `举杯淡笑岔开话题，于闲谈间反套其口风`, previewHint: '举重若轻 · 卸下心防' },
    ],
  ];
  return courtSets[turnCount % courtSets.length];
}

function mergeDialogueSafeOps(rawOps, perceivedView) {
  const fiscal = { type: 'APPLY_FISCAL_OUTCOME' };
  let hasFiscal = false;
  const emp = { type: 'APPLY_EMPEROR_DELTA' };
  let hasEmp = false;
  const harem = { type: 'APPLY_HAREM_TWIST' };
  let hasHarem = false;
  const others = [];

  for (const op of rawOps || []) {
    if (!op || typeof op !== 'object') continue;
    if (op.type === 'APPLY_FISCAL_OUTCOME') {
      hasFiscal = true;
      for (const k of ['treasuryDelta', 'innerTreasuryDelta', 'granaryDelta', 'arrearsDelta', 'corruptionDelta']) {
        if (typeof op[k] === 'number' && Number.isFinite(op[k])) {
          fiscal[k] = (fiscal[k] || 0) + op[k];
        }
      }
      if (op.payArrearsFirst) fiscal.payArrearsFirst = true;
      if (op.reason && !fiscal.reason) fiscal.reason = op.reason;
    } else if (op.type === 'APPLY_EMPEROR_DELTA') {
      hasEmp = true;
      for (const k of ['healthDelta', 'stressDelta', 'energyDelta', 'prestigeDelta', 'dreadDelta']) {
        if (typeof op[k] === 'number' && Number.isFinite(op[k])) {
          emp[k] = (emp[k] || 0) + op[k];
        }
      }
      if (op.talentKey && typeof op.talentDelta === 'number' && !emp.talentKey) {
        emp.talentKey = op.talentKey;
        emp.talentDelta = op.talentDelta;
      }
      if (op.mood && !emp.mood) emp.mood = op.mood;
      if (op.reason && !emp.reason) emp.reason = op.reason;
    } else if (op.type === 'APPLY_HAREM_TWIST') {
      hasHarem = true;
      if (op.consortId && !harem.consortId) harem.consortId = op.consortId;
      for (const k of ['favorDelta', 'healthDelta', 'schemingDelta', 'clanStipendDelta', 'heirTalentDelta']) {
        if (typeof op[k] === 'number' && Number.isFinite(op[k])) {
          harem[k] = (harem[k] || 0) + op[k];
        }
      }
      if (op.birthHeir) harem.birthHeir = true;
      if (op.reason && !harem.reason) harem.reason = op.reason;
    } else {
      others.push(op);
    }
  }

  const merged = [];
  if (hasFiscal) merged.push(fiscal);
  if (hasHarem) merged.push(harem);
  if (hasEmp) merged.push(emp);
  merged.push(...others);
  return perceivedView ? sanitizeAiOps(merged, perceivedView) : merged.slice(0, 5);
}

function synthesizeProseMetadataDeterministically({
  prose,
  partner,
  venue,
  playerTone = '温言抚慰',
  playerInput = '',
  turnCount = 1,
  trust = null,
  fear = null,
  perceivedView = null,
} = {}) {
  const partnerName = partner?.name || '对方';
  const isConsort = partner?.kind === 'consort' || venue?.id === 'harem_night';
  const mood = inferMoodFromProse(prose, playerTone, isConsort);
  const stageDirection = extractStageDirectionFromProse(prose, partnerName, venue?.title || '深殿');

  let trustDelta = 4;
  let fearDelta = 0;
  let tensionDelta = 3;
  if (playerTone === '温言抚慰') {
    trustDelta = 7;
    fearDelta = -3;
    tensionDelta = 2;
  } else if (playerTone === '拍案震怒') {
    trustDelta = -4;
    fearDelta = 10;
    tensionDelta = 9;
  } else if (playerTone === '笑里藏刀') {
    trustDelta = 1;
    fearDelta = 6;
    tensionDelta = 7;
  } else if (playerTone === '随性戏谑') {
    trustDelta = 5;
    fearDelta = -2;
    tensionDelta = 4;
  }

  const playerStr = String(playerInput || '');
  const proseStr = String(prose || '');
  const combined = `${playerStr}\n${proseStr}`;
  const effTrust = Number.isFinite(Number(trust)) ? Number(trust) : Number(partner?.favor ?? 55);
  const effFear = Number.isFinite(Number(fear)) ? Number(fear) : 30;
  const seed = perceivedView?.meta?.seed ?? 20261225;
  const gameTurn = perceivedView?.meta?.turn ?? 1;
  const impactRng = new SeededRng(seed).fork(
    `dialogue_impact:t${gameTurn}:act${turnCount}:${partner?.id || partnerName}:${playerStr.slice(0, 32)}`
  );

  const rawSafeOps = [];
  const impactSummaries = [];

  // 1. Coaxing / Tricking / Asking for Silver / Jewels / Donations
  const moneyRegex = /银|钱|首饰|嫁妆|私蓄|私房|贴补|捐|内帑|库银|拿钱|借钱|筹钱|给钱|资助|贿|献银|变卖/;
  if (moneyRegex.test(combined)) {
    if (isConsort) {
      const proseAgrees = /愿|奉上|献出|拿出|交出|箱|首饰|嫁妆|万两|贴补|私蓄|体己|匣/.test(proseStr);
      const proseRefuses = /一文不名|绝不交出|实在拿不出|岂敢私藏银两/.test(proseStr);
      if ((effTrust >= 45 || effFear >= 55 || proseAgrees) && !proseRefuses) {
        const rankBonus =
          partner?.rankId === 'empress'
            ? 25000
            : partner?.rankId === 'imperial_noble_consort'
              ? 15000
              : partner?.rankId === 'consort'
                ? 8000
                : 0;
        const statFactor = clamp((Math.max(effTrust, effFear) - 35) / 65, 0, 1);
        const rawAmt = 35000 + impactRng.nextInt(0, 25) * 1000 + rankBonus + Math.round(statFactor * 35000);
        const amount = clamp(Math.round(rawAmt / 5000) * 5000, 35000, 120000);
        const coerced = playerTone === '拍案震怒' || /逼|骗|抄|拿来|交出/.test(playerStr);
        rawSafeOps.push({
          type: 'APPLY_FISCAL_OUTCOME',
          innerTreasuryDelta: amount,
          reason: `${partnerName}奉上私蓄/首饰贴补内帑`,
        });
        rawSafeOps.push({
          type: 'APPLY_HAREM_TWIST',
          ...(partner?.id ? { consortId: partner.id } : {}),
          favorDelta: coerced ? -5 : 4,
          ...(coerced ? { schemingDelta: 4 } : {}),
          reason: coerced ? `${partnerName}慑于圣威交出私蓄贴补内帑` : `${partnerName}倾心献出私蓄贴补内帑`,
        });
        impactSummaries.push(`💰 ${partnerName}献出私蓄：内帑 +${(amount / 10000).toFixed(1)}万两`);
      }
    } else {
      const courtMoneyStakes =
        /银|钱|捐|筹|拿钱|借钱|给钱|资助|贿|献银|报效|库银|补库|退赃/.test(playerStr) ||
        /愿捐|奉上|报效|献银|补库|万两|退赃|筹银/.test(proseStr);
      if (courtMoneyStakes) {
        const statFactor = clamp((Math.max(effTrust, effFear) - 30) / 70, 0, 1);
        const rawAmt = 40000 + impactRng.nextInt(0, 35) * 1000 + Math.round(statFactor * 40000);
        const amount = clamp(Math.round(rawAmt / 5000) * 5000, 40000, 120000);
        rawSafeOps.push({
          type: 'APPLY_FISCAL_OUTCOME',
          treasuryDelta: amount,
          corruptionDelta: -2,
          reason: `${partnerName}感念/慑于圣威捐输报效`,
        });
        if (partner?.kind === 'minister' && partner?.id) {
          rawSafeOps.push({
            type: 'SHIFT_COURT_FACTION',
            ministerId: partner.id,
            loyaltyDelta: playerTone === '拍案震怒' ? -3 : 4,
          });
        }
        impactSummaries.push(`💰 筹得报效银：国库 +${(amount / 10000).toFixed(1)}万两`);
      }
    }
  }

  // 2. Intimacy / Romance / Pillow Talk with consort
  if (isConsort && /侍寝|宠幸|做爱|欢好|红帐|温存|抱|亲|吻|留宿|宽衣|同榻|赏赐/.test(combined)) {
    rawSafeOps.push({
      type: 'APPLY_HAREM_TWIST',
      ...(partner?.id ? { consortId: partner.id } : {}),
      favorDelta: 10,
      healthDelta: 2,
      reason: `与${partnerName}深宫温存圣眷倍增`,
    });
    rawSafeOps.push({
      type: 'APPLY_EMPEROR_DELTA',
      stressDelta: -10,
      mood: '温润',
      reason: `与${partnerName}深宫温存大舒圣怀`,
    });
    impactSummaries.push('💗 圣眷 +10 · 😌 劳心 -10');
  }

  // 3. Extracting Secrets / Corruption / Political Dirt
  const secretHit =
    /把柄|秘闻|密账|贪污|勾结|实情|坦白|告发|弹劾|黑料/.test(combined) ||
    (/谁/.test(playerStr) && /贪|勾结|主谋|幕后|暗|账|卖|害|党|搞鬼|干的/.test(combined));
  if (secretHit) {
    rawSafeOps.push({
      type: 'APPLY_FISCAL_OUTCOME',
      corruptionDelta: -3,
      reason: '私晤套得朝中隐情震慑贪墨',
    });
    rawSafeOps.push({
      type: 'APPLY_EMPEROR_DELTA',
      prestigeDelta: 2,
      talentKey: 'statecraft',
      talentDelta: 2,
      reason: '私晤套出秘闻精进权术',
    });
    impactSummaries.push('🕵 套出秘闻：贪腐 -3 · 权术 +2');
  }

  // 4. Military / Troop / Morale Pep-Talk
  if (/打仗|出兵|练兵|军饷|北伐|杀敌|犒赏/.test(combined)) {
    rawSafeOps.push({ type: 'BOOST_GARRISON_MORALE', bonus: 5 });
    rawSafeOps.push({
      type: 'APPLY_EMPEROR_DELTA',
      talentKey: 'martial',
      talentDelta: 2,
      reason: '私晤论兵精进韬略',
    });
    impactSummaries.push('⚔ 振奋军心 +5 · 武略 +2');
  }

  const safeOps = mergeDialogueSafeOps(rawSafeOps, perceivedView);

  const quoteMatch = /[「『“]([^」』”]{8,30})[」』”]/.exec(proseStr);
  const memoryQuote = quoteMatch
    ? quoteMatch[1].trim()
    : playerInput
      ? String(playerInput).trim().slice(0, 26)
      : `${venue?.title || '深宫'}夜谈，${mood}`;

  const innerThought = isConsort
    ? `圣意如春水难测，今日这份温存与试探，妾身须细细记在心上。`
    : `天子话中有话，此时应对稍有差池便关乎前程荣辱，断不可轻忽。`;

  const defaultSummary = isConsort
    ? `情愫升温 · ${mood}`
    : `圣眷 ${trustDelta >= 0 ? '+' : ''}${trustDelta} · ${mood}`;
  const worldEffectsSummary =
    impactSummaries.length > 0 ? [...impactSummaries, defaultSummary].slice(0, 5) : [defaultSummary];

  return {
    title: null,
    stageDirection,
    partnerMood: mood,
    innerThought,
    trustDelta,
    fearDelta,
    tensionDelta,
    memoryQuote,
    choices: buildDynamicProseChoices({
      partnerName,
      isConsort,
      venueId: venue?.id || 'imperial_garden',
      turnCount,
    }),
    worldEffectsSummary,
    safeOps,
    foreshadow: null,
    concluded: false,
    conclusionSummary: null,
    followUpMemorial: null,
  };
}

/**
 * Pass-2 Fast Background Metadata Extractor:
 * - Invokes an LLM call when a dedicated fast Logic Model (`logicSelection` or a distinct host `bgModel`)
 *   is configured, extracting both rich scene metadata AND bounded gameplay `safeOps` (silver, favor,
 *   factions, morale, punishments).
 * - Always merges with / falls back in 0ms to deterministic prose gameplay-impact analysis so
 *   Pass-1's prose and tangible dialogue impacts are NEVER lost.
 */
async function extractProseMetadataFast({
  prose,
  partner,
  venue,
  playerTone = '温言抚慰',
  playerInput = '',
  turnCount = 1,
  trust = null,
  fear = null,
  perceivedView,
  gameId = 'local',
  aiConfig = null,
  agent = null,
  acceptAgent = null,
} = {}) {
  const fallback = synthesizeProseMetadataDeterministically({
    prose,
    partner,
    venue,
    playerTone,
    playerInput,
    turnCount,
    trust,
    fear,
    perceivedView,
  });

  const logicSel = resolveTrackSelection(aiConfig, 'logic');
  const hasDistinctBg = Boolean(agent?.__hasDistinctBgModel?.());
  if (typeof agent !== 'function' || (!logicSel && !hasDistinctBg)) {
    return fallback;
  }

  try {
    const isConsort = partner?.kind === 'consort' || venue?.id === 'harem_night';
    const system = [
      '你是高速后台剧情与数值抽取器。阅读刚生成的中文剧情正文与天子原话，提取结构化状态与真实游戏数值变动 JSON（严禁重写正文，不要 Markdown）：',
      '{"partnerMood":"4字神态","stageDirection":"20~55字场景微写","innerThought":"25~70字对方未说出口的心声","trustDelta":-15..15,"fearDelta":-15..15,"tensionDelta":-15..15,"memoryQuote":"10~24字值得记住的一句关键话","worldEffectsSummary":["💰 ..."],"safeOps":[...],"choices":[{"id":"ch1","stanceTag":"2~4字","tone":"温言抚慰|拍案震怒|笑里藏刀|随性戏谑","label":"14~32字自然续演抉择","previewHint":"6~14字暗示"}]}',
      '【极其重要】只要对话里合理发生了以下实质结果，必须在 safeOps 里输出对应合法指令（否则为空数组[]）：',
      '- 妃嫔献出私蓄/首饰/嫁妆或大臣捐输/退赃/罚银：APPLY_FISCAL_OUTCOME {innerTreasuryDelta?:-180000..180000, treasuryDelta?:-250000..250000, corruptionDelta?:-12..12, reason}',
      '- 恩宠/温存/失宠/赏赐：APPLY_HAREM_TWIST {consortId?, favorDelta?:-20..20, healthDelta?:-15..15, schemingDelta?:-15..15, reason}',
      '- 帝王劳心/圣望/威仪/权术/武略变化：APPLY_EMPEROR_DELTA {stressDelta?:-20..20, prestigeDelta?:-12..12, dreadDelta?:-12..12, talentKey?:"statecraft"|"learning"|"martial"|"mysticism", talentDelta?:-6..8, mood?, reason}',
      '- 朝堂派系/大臣忠诚变化或惩处：SHIFT_COURT_FACTION {factionId?, powerDelta?:-20..20, ministerId?, loyaltyDelta?:-20..20} 或 PUNISH_MINISTER {ministerId, severity:"reprimanded"|"dismissed"|"imprisoned"}',
      '- 军心士气/民心变动：BOOST_GARRISON_MORALE {bonus:1..20} 或 APPLY_STRATA_SHOCK {groupId?, satisfactionDelta?:-18..18}',
    ].join('\n');
    const response = await invokeAgentWithTimeout(
      agent,
      buildLogicCallArgs({
        id: `${gameId}:scene-extractor`,
        system,
        prompt: JSON.stringify({
          venue: venue?.title || '深宫',
          partner: { id: partner?.id || null, name: partner?.name || '对方', kind: partner?.kind || null },
          isConsort,
          playerTone,
          playerInput: String(playerInput || '').slice(0, 180),
          proseExcerpt: String(prose || '').slice(0, 2200),
        }),
        aiConfig,
      }),
      20000
    );
    const parsed = tryExtractLegacyJson(response?.text);
    if (!parsed) return fallback;

    const numOr = (val, fb) => {
      const n = Number(val);
      return Number.isFinite(n) ? n : fb;
    };

    const validTones = ['温言抚慰', '拍案震怒', '笑里藏刀', '随性戏谑'];
    const extractedChoices = Array.isArray(parsed.choices)
      ? parsed.choices
          .filter(c => c && typeof c.label === 'string' && c.label.trim())
          .slice(0, 3)
          .map((c, idx) => ({
            id: String(c.id || `ext_ch_${turnCount}_${idx + 1}`).slice(0, 32),
            stanceTag: String(c.stanceTag || (isConsort ? '温存' : '权术')).trim().slice(0, 8),
            tone: validTones.includes(c.tone) ? c.tone : validTones[idx % validTones.length],
            label: c.label.trim().slice(0, 64),
            previewHint: String(c.previewHint || '顺势续演').trim().slice(0, 32),
          }))
      : [];

    const llmSafeOps = sanitizeAiOps(parsed.safeOps || [], perceivedView);
    const llmOpTypes = new Set(llmSafeOps.map(o => o.type));
    const mergedSafeOps =
      llmSafeOps.length > 0
        ? [
            ...llmSafeOps,
            ...(fallback.safeOps || []).filter(op => !llmOpTypes.has(op.type)),
          ].slice(0, 5)
        : fallback.safeOps || [];

    const llmEffects = Array.isArray(parsed.worldEffectsSummary)
      ? parsed.worldEffectsSummary.map(s => String(s).trim().slice(0, 56)).filter(Boolean)
      : [];
    const computedFromLlmOps = llmSafeOps.length > 0 ? summarizeOpsInChinese(llmSafeOps, perceivedView) : [];
    const combinedEffects = [
      ...llmEffects,
      ...computedFromLlmOps,
      ...(fallback.worldEffectsSummary || []),
    ];
    const dedupEffects = [...new Set(combinedEffects)].slice(0, 5);

    const result = {
      ...fallback,
      partnerMood: String(parsed.partnerMood || fallback.partnerMood).trim().slice(0, 12),
      stageDirection: String(parsed.stageDirection || fallback.stageDirection).trim().slice(0, 180),
      innerThought: String(parsed.innerThought || fallback.innerThought).trim().slice(0, 220),
      trustDelta: clamp(Math.round(numOr(parsed.trustDelta, fallback.trustDelta)), -18, 18),
      fearDelta: clamp(Math.round(numOr(parsed.fearDelta, fallback.fearDelta)), -18, 18),
      tensionDelta: clamp(Math.round(numOr(parsed.tensionDelta, fallback.tensionDelta)), -18, 18),
      memoryQuote: String(parsed.memoryQuote || fallback.memoryQuote).trim().slice(0, 48),
      choices: extractedChoices.length >= 2 ? extractedChoices : fallback.choices,
      worldEffectsSummary: dedupEffects.length > 0 ? dedupEffects : fallback.worldEffectsSummary,
      safeOps: mergedSafeOps,
    };
    acceptAgent?.(response);
    return result;
  } catch {
    return fallback;
  }
}

/**
 * Layer 3 AI Bridge Ports & Deterministic Classical Dual-Engine Fallback
 * Powers:
 * 1. Scoped Information-Fog StateDigests (with Clan & Chronicle Memory)
 * 2. Dual-Engine Imperial Edict Semantic Parser (16+ StateOp verbs)
 * 3. Open-Ended Imperial Freeform Edict Mandate-Twist Director (`resolveFreeformEdictWithTwist`)
 * 4. Monthly Emergent Drama Director & Gazette Compiler (`generateEmergentMonthlyMemorial`, `buildMonthlyGazette`)
 * 5. Active Incognito / Random Encounter Generator (`generateRandomEncounter`)
 * 6. Golden Hall Three-Minister Live Court Debate (`generateCourtDebate`)
 * 7. Warm Pavilion / Kunning Palace Persona Audience with Actionable Secret Counsel (`generateAudienceResponse`)
 * 8. Royal Historian Month-End Veritable Record Appraisal (`generateHistorianPolish`)
 */

export function buildScopedStateDigest(
  perceivedView,
  { viewerRole = 'emperor', ministerId = null, consortId = null } = {}
) {
  const cal = perceivedView.calendar;
  const fis = perceivedView.fiscalView;
  const latestChronicle = perceivedView.chronicleView?.entries?.at(-1);
  const recentProse = latestChronicle?.literaryProse || '';

  const baseDigest = {
    era: `${cal.dynastyName}·${cal.eraName}${cal.eraYear}年${cal.month}月（${cal.season}）`,
    treasuryReported: fis.treasuryReported,
    arrearsReported: fis.arrearsReported,
    granaryReported: fis.granaryReported,
    psiRange: perceivedView.strataView.psiEstimate,
    seaBanPolicy: perceivedView.diplomacyView.seaBanPolicy,
    recentCourtAnnals: recentProse,
  };

  if (viewerRole === 'emperor') {
    return Object.freeze({
      ...baseDigest,
      innerTreasury: fis.innerTreasury,
      treasuryAuditedEstimate: fis.treasuryAuditedEstimate,
      activeAgents: `${perceivedView.espionageView.agentsActive}/${perceivedView.espionageView.agentsTotal}`,
    });
  }

  if (viewerRole === 'consort' && consortId) {
    const consort = perceivedView.haremView.consorts?.[consortId] || null;
    const kinMinisters = Object.values(perceivedView.courtView.ministers || {}).filter(
      m => consort?.clanId && m.clanId === consort.clanId
    );
    const kinDisgraced = kinMinisters.some(m => !m.officeId);
    return Object.freeze({
      ...baseDigest,
      viewerConsortId: consortId,
      consortName: consort?.name || '',
      consortTitle: consort?.title || '',
      favor: consort?.favor ?? 50,
      clanKinNames: kinMinisters.map(k => k.name),
      clanKinDisgraced: kinDisgraced,
    });
  }

  const minister = ministerId ? perceivedView.courtView.ministers?.[ministerId] : null;
  return Object.freeze({
    ...baseDigest,
    viewerMinisterId: ministerId,
    ministerName: minister?.name || '',
    officeTitle: minister?.officeTitle || '',
    factionName: minister?.factionName || '',
    isUnderSecretBlackmail: Boolean(minister?.blackmailed),
  });
}

/**
 * Deterministic classical/vernacular Edict Parser covering all 8 domains.
 */
export function interpretFreeformEdictOffline(text, perceivedView) {
  const raw = String(text || '').trim();
  if (!raw) return [];
  const proposedOps = [];

  if (/抄家|籍没|抄没/.test(raw)) {
    for (const m of Object.values(perceivedView.courtView.ministers)) {
      if (raw.includes(m.name) || (m.hookStrength !== 'none' && !m.hookConsumed && /贪|外戚|勋戚/.test(raw))) {
        proposedOps.push({ type: 'CONFISCATE_ILLICIT_ESTATE', ministerId: m.id });
        proposedOps.push({ type: 'CONSUME_MINISTER_HOOK', ministerId: m.id });
        break;
      }
    }
  }
  if (/暗查|密查|锦衣卫|镇抚司|缇骑/.test(raw)) {
    let matchedAny = false;
    for (const m of Object.values(perceivedView.courtView.ministers)) {
      if (raw.includes(m.name)) {
        proposedOps.push({ type: 'DISPATCH_JINYIWEI_INVESTIGATION', targetMinisterId: m.id });
        matchedAny = true;
      }
    }
    if (!matchedAny && /清查账|核账|黄册|太仓/.test(raw)) {
      proposedOps.push({ type: 'TIGHTEN_AUDIT_SWEEP' });
    }
  }
  if (/清查账|突击查账|核对黄册/.test(raw) && !proposedOps.some(o => o.type === 'TIGHTEN_AUDIT_SWEEP')) {
    proposedOps.push({ type: 'TIGHTEN_AUDIT_SWEEP' });
  }
  if (/内帑|发内库|私库济边/.test(raw)) {
    proposedOps.push({
      type: 'TRANSFER_INNER_TREASURY',
      amount: Math.min(200000, Math.max(50000, perceivedView.fiscalView.innerTreasury)),
    });
  }
  if (/考成/.test(raw)) {
    proposedOps.push({ type: 'START_REFORM', reformId: 'kaocheng' });
  }
  if (/清丈|丈量田亩/.test(raw)) {
    proposedOps.push({ type: 'START_REFORM', reformId: 'land_survey' });
  }
  if (/红夷|火器|大炮/.test(raw)) {
    proposedOps.push({ type: 'START_REFORM', reformId: 'red_barbarian_cannon' });
  }
  if (/开海|通商|月港/.test(raw)) {
    proposedOps.push({ type: 'SET_SEA_BAN_POLICY', policy: 'licensed_trade' });
  }
  if (/禁海|海禁|片板不许/.test(raw)) {
    proposedOps.push({ type: 'SET_SEA_BAN_POLICY', policy: 'strict' });
  }
  if (/挑浚|疏浚|运河|漕运/.test(raw)) {
    proposedOps.push({ type: 'DREDGE_GRAND_CANAL' });
  }
  if (/议和|议款|马市|休兵/.test(raw)) {
    proposedOps.push({ type: 'SIGN_FRONTIER_TRUCE' });
  }
  if (/招抚|流民归农|安抚饥民/.test(raw)) {
    proposedOps.push({ type: 'RESETTLE_VAGRANTS' });
  }
  if (/裁抑宗禄|核减宗禄|裁减宗藩/.test(raw)) {
    proposedOps.push({ type: 'CURB_CLAN_STIPEND' });
  }
  if (/经筵|东宫讲学|教习皇嗣/.test(raw)) {
    proposedOps.push({ type: 'TUTOR_IMPERIAL_HEIR' });
  }
  if (/减税|轻徭薄赋|宽农|蠲免/.test(raw)) {
    proposedOps.push({
      type: 'ADJUST_FISCAL_LEVER',
      lever: 'landTaxRate',
      value: Math.max(10, perceivedView.fiscalView.levers.landTaxRate - 10),
    });
  }
  if (/加派|加税|催科|辽饷/.test(raw)) {
    proposedOps.push({
      type: 'ADJUST_FISCAL_LEVER',
      lever: 'landTaxRate',
      value: Math.min(90, perceivedView.fiscalView.levers.landTaxRate + 10),
    });
  }
  if (/发粮|赈济|驰援|军粮/.test(raw)) {
    const garrisons = Object.values(perceivedView.militaryView.garrisons || {});
    const matched = garrisons.find(g => raw.includes(g.name.slice(0, 2))) || garrisons[0];
    if (matched) {
      proposedOps.push({ type: 'ALLOCATE_EMERGENCY_SUPPLY', garrisonId: matched.id });
    }
  }
  if (/革职|罢官|下狱|诏狱|申饬/.test(raw)) {
    const severity = /下狱|诏狱/.test(raw) ? 'imprisoned' : /革职|罢官/.test(raw) ? 'dismissed' : 'reprimanded';
    for (const m of Object.values(perceivedView.courtView.ministers)) {
      if (raw.includes(m.name)) {
        proposedOps.push({ type: 'PUNISH_MINISTER', ministerId: m.id, severity });
      }
    }
  }

  if (proposedOps.length === 0) {
    proposedOps.push({
      type: 'QUEUE_EDICT',
      title: raw.slice(0, 60),
      cabinetStance: 'neutral',
    });
  }

  return proposedOps;
}

function extractJsonObject(rawText) {
  const trimmed = String(rawText || '').trim();
  const fenced = /```(?:json)?\s*([\s\S]*?)```/i.exec(trimmed);
  const candidate = fenced ? fenced[1].trim() : trimmed;
  return JSON.parse(candidate);
}

export async function interpretFreeformEdict(text, perceivedView, { agent, acceptAgent, aiConfig = null } = {}) {
  const cleanText = String(text || '').trim();
  if (!cleanText) return { ops: [], source: 'empty' };

  if (typeof agent === 'function') {
    try {
      const digest = buildScopedStateDigest(perceivedView, { viewerRole: 'emperor' });
      const ministerRoster = Object.values(perceivedView.courtView.ministers).map(m => ({
        id: m.id,
        name: m.name,
        officeId: m.officeId,
        hooked: m.hookStrength !== 'none' && !m.hookConsumed,
      }));
      const garrisonIds = Object.keys(perceivedView.militaryView.garrisons || {});
      const system = [
        '你是《天命·山河》司礼监拟旨解析器。将皇帝口谕解析为合法的 StateOp JSON 对象：{"ops":[...]}，禁止输出 Markdown。',
        '允许的 op.type：',
        '- ADJUST_FISCAL_LEVER {lever:"landTaxRate"|"frontierStipendRate"|"reliefBudget"|"espionageBudget", value:0..100}',
        '- TRANSFER_INNER_TREASURY {amount:正整数}',
        '- CONFISCATE_ILLICIT_ESTATE {ministerId}',
        '- START_REFORM {reformId:"single_whip"|"kaocheng"|"land_survey"|"maritime_trade"|"red_barbarian_cannon"}',
        '- DISPATCH_JINYIWEI_INVESTIGATION {targetMinisterId}',
        '- TIGHTEN_AUDIT_SWEEP {}',
        '- PUNISH_MINISTER {ministerId, severity:"reprimanded"|"dismissed"|"imprisoned"}',
        '- BLACKMAIL_MINISTER {ministerId}',
        '- ALLOCATE_EMERGENCY_SUPPLY {garrisonId}',
        '- DREDGE_GRAND_CANAL {}',
        '- BOOST_GARRISON_MORALE {bonus:8}',
        '- SET_SEA_BAN_POLICY {policy:"strict"|"licensed_trade"}',
        '- SIGN_FRONTIER_TRUCE {}',
        '- RESETTLE_VAGRANTS {}',
        '- CURB_CLAN_STIPEND {}',
        '- TUTOR_IMPERIAL_HEIR {}',
        '- QUEUE_EDICT {title, handlerId?, cabinetStance?:"endorse"|"neutral"|"oppose"}',
      ].join('\n');

      const response = await invokeAgentWithTimeout(
        agent,
        buildLogicCallArgs({
          id: 'imperial-edict-interpreter',
          system,
          prompt: JSON.stringify({ digest, ministerRoster, garrisonIds, emperorDecree: cleanText }),
          aiConfig,
        }),
        45000
      );
      const parsed = extractJsonObject(response?.text);
      if (Array.isArray(parsed?.ops) && parsed.ops.length > 0) {
        acceptAgent?.(response);
        return { ops: parsed.ops, source: 'llm' };
      }
    } catch {
      // Fall through cleanly to deterministic offline engine
    }
  }

  return {
    ops: interpretFreeformEdictOffline(cleanText, perceivedView),
    source: 'offline_rule',
  };
}

/**
 * Golden Hall Three-Minister Court Debate Orchestrator (`04 金銮廷议·三立轴争鸣`)
 */
export async function generateCourtDebate({
  topic,
  perceivedView,
  gameId = 'local',
  agent,
  acceptAgent,
  aiConfig = null,
} = {}) {
  const cleanTopic = String(topic || '军国大计筹饷定策').trim().slice(0, 120);
  const activeMinisters = Object.values(perceivedView.courtView.ministers || {}).filter(m => m.officeId);
  const grandSec =
    activeMinisters.find(m => m.officeId === 'grand_secretary') || activeMinisters[0];
  const revOrWar =
    activeMinisters.find(m =>
      /海|炮|边|兵|辽/.test(cleanTopic) ? m.officeId === 'ministry_war' : m.officeId === 'ministry_revenue'
    ) ||
    activeMinisters[1] ||
    grandSec;
  const innerOrCensor =
    activeMinisters.find(
      m =>
        (m.officeId === 'ceremonial_eunuch' || m.officeId === 'jinyiwei_commander' || m.officeId === 'ministry_works') &&
        m.id !== grandSec?.id &&
        m.id !== revOrWar?.id
    ) ||
    activeMinisters[2] ||
    grandSec;

  const debaters = [grandSec, revOrWar, innerOrCensor].filter(Boolean);

  if (typeof agent === 'function' && debaters.length >= 2) {
    try {
      const digest = buildScopedStateDigest(perceivedView, { viewerRole: 'minister', ministerId: grandSec.id });
      const roster = debaters.map(d => ({
        id: d.id,
        name: d.name,
        officeTitle: d.officeTitle,
        factionName: d.factionName,
        bio: d.bio,
      }));
      const system = [
        `你是《天命·山河》皇极门廷议编排器。皇帝就议题「${cleanTopic}」召三位重臣当廷辩难。`,
        '请让三位大臣各自站在其官职与党派利害立场上针锋相对（古雅明代朝堂奏对文风，每人60~130字），并给出3个可供皇帝一键圣裁的方案。',
        '严格返回 JSON（不要 Markdown）：',
        '{"speeches":[{"speaker":"姓名","officeTitle":"官职","factionName":"党派","stance":"主抚/主剿/主变法等四字标签","text":"奏对正文","emotion":"激昂|忧虑|沉稳"}],"rulings":[{"id":"r1","label":"圣裁方案名","rescript":"朱批圣旨原文","ops":[{"type":"..."}]}]}',
        'ops 仅限使用合法指令：ADJUST_FISCAL_LEVER, TRANSFER_INNER_TREASURY, START_REFORM, TIGHTEN_AUDIT_SWEEP, ALLOCATE_EMERGENCY_SUPPLY, DREDGE_GRAND_CANAL, SET_SEA_BAN_POLICY, SIGN_FRONTIER_TRUCE, RESETTLE_VAGRANTS, CURB_CLAN_STIPEND, QUEUE_EDICT。',
      ].join('\n');

      const response = await invokeAgentWithTimeout(
        agent,
        buildLogicCallArgs({
          id: `${gameId}:golden-hall-debate`,
          system,
          prompt: JSON.stringify({ topic: cleanTopic, digest, debaters: roster }),
          aiConfig,
        }),
        45000
      );
      const parsed = extractJsonObject(response?.text);
      if (Array.isArray(parsed?.speeches) && parsed.speeches.length >= 2 && Array.isArray(parsed?.rulings)) {
        acceptAgent?.(response);
        return {
          topic: cleanTopic,
          source: 'llm',
          speeches: parsed.speeches.slice(0, 3),
          rulings: parsed.rulings.slice(0, 3),
        };
      }
    } catch {
      // Fall back to rich classical debate synthesizer
    }
  }

  // Deterministic, topic-sensitive Three-Scroll Classical Debate Synthesizer
  const isMaritime = /海|舶|洋|炮|商/.test(cleanTopic);
  const isBandit = /流民|寇|匪|赈|荒|剿|抚/.test(cleanTopic);
  const firstGarrison = Object.values(perceivedView.militaryView.garrisons || {})[0];

  let speeches;
  let rulings;

  if (isMaritime) {
    speeches = [
      {
        speaker: grandSec?.name || '内阁首辅',
        officeTitle: grandSec?.officeTitle || '内阁首辅',
        factionName: grandSec?.factionName || '东林清流',
        stance: '慎改祖制',
        emotion: '沉稳',
        text: '祖宗设海禁以防倭警，倘一旦尽撤藩篱，恐沿海豪强勾连番舶，非惟正赋难稽，抑且震动东南海防，臣请慎之。',
      },
      {
        speaker: revOrWar?.name || '户兵堂官',
        officeTitle: revOrWar?.officeTitle || '六部尚书',
        factionName: revOrWar?.factionName || '经世派',
        stance: '开海铸炮',
        emotion: '激昂',
        text: '首辅此言差矣！今私商下海百禁不止，利尽归豪右而害归朝廷。不若于月港公开给引征银，更引西洋红夷巨炮以固九边城防！',
      },
      {
        speaker: innerOrCensor?.name || '司礼内臣',
        officeTitle: innerOrCensor?.officeTitle || '内廷重臣',
        factionName: innerOrCensor?.factionName || '司礼内廷',
        stance: '市舶归公',
        emotion: '恳切',
        text: '奴婢伏思：开海果有巨万番银，当由市舶司与厂卫会同稽核，半入太仓济边、半充御用内帑，庶免外臣上下其手。',
      },
    ];
    rulings = [
      {
        id: 'ruling_open_sea',
        label: '圣裁：准月港开海颁引，岁收番银济边',
        rescript: '海舶既难禁绝，不若因势利导！着即弛月港海禁颁引征税，钦此。',
        ops: [{ type: 'SET_SEA_BAN_POLICY', policy: 'licensed_trade' }],
      },
      {
        id: 'ruling_strict_sea',
        label: '圣裁：恪守太祖海禁成宪，整饬沿海卫所',
        rescript: '祖制不可轻摇，着申严沿海寸板下海之禁，违者以通倭论，钦此。',
        ops: [{ type: 'SET_SEA_BAN_POLICY', policy: 'strict' }, { type: 'BOOST_GARRISON_MORALE', bonus: 6 }],
      },
      {
        id: 'ruling_audit_customs',
        label: '圣裁：开海与厂卫稽账并行，提解番银入内帑',
        rescript: '准开月港互市，并着北镇抚司突击稽核税银羡余解京，钦此。',
        ops: [{ type: 'SET_SEA_BAN_POLICY', policy: 'licensed_trade' }, { type: 'COLLECT_MARITIME_CUSTOMS' }],
      },
    ];
  } else if (isBandit) {
    speeches = [
      {
        speaker: grandSec?.name || '内阁首辅',
        officeTitle: grandSec?.officeTitle || '内阁首辅',
        factionName: grandSec?.factionName || '东林清流',
        stance: '宽农招抚',
        emotion: '忧虑',
        text: '盗贼本皆完粮赤子，只缘岁饥催科过急，挺而走险。臣请速发赈银招抚编户，少宽夏秋田赋，乱源可不战自消！',
      },
      {
        speaker: revOrWar?.name || '兵部尚书',
        officeTitle: revOrWar?.officeTitle || '兵部尚书',
        factionName: revOrWar?.factionName || '九边勋贵',
        stance: '剿抚立威',
        emotion: '激昂',
        text: '竖旗掠城岂可徒恃姑息！彼既尝劫掠甜头，朝抚夕叛耳。必先调精兵痛加惩创，再分良莠安插，方保中原腹心！',
      },
      {
        speaker: innerOrCensor?.name || '厂卫重臣',
        officeTitle: innerOrCensor?.officeTitle || '都察厂卫',
        factionName: innerOrCensor?.factionName || '天子孤臣',
        stance: '查赈防贪',
        emotion: '沉稳',
        text: '无论言剿言抚，州县有司侵吞赈银、克扣行粮乃是病根。请先遣缇骑清查账册，再发粮安民，方免肉包子打狗。',
      },
    ];
    rulings = [
      {
        id: 'ruling_resettle',
        label: '圣裁：开仓招抚流民复业，轻减夏秋田赋',
        rescript: '民不聊生朕甚悯焉！着即招抚流民归农，田赋算珠下调半成，钦此。',
        ops: [
          { type: 'RESETTLE_VAGRANTS' },
          {
            type: 'ADJUST_FISCAL_LEVER',
            lever: 'landTaxRate',
            value: Math.max(20, perceivedView.fiscalView.levers.landTaxRate - 5),
          },
        ],
      },
      {
        id: 'ruling_suppress',
        label: '圣裁：颁五省合剿严旨，拨军粮壮边兵声威',
        rescript: '着五省总督严限进剿敢战顽寇，先发太仓军粮济师，钦此。',
        ops: [
          ...(firstGarrison ? [{ type: 'ALLOCATE_EMERGENCY_SUPPLY', garrisonId: firstGarrison.id }] : []),
          { type: 'QUEUE_EDICT', title: '五省总督限期合围平寇诏', cabinetStance: 'endorse' },
        ],
      },
      {
        id: 'ruling_audit_and_resettle',
        label: '圣裁：厂卫督赈严查贪墨，一面招抚一面清账',
        rescript: '着锦衣卫巡视灾区核对黄册，敢有侵欺赈粮者立拿诏狱，钦此。',
        ops: [{ type: 'RESETTLE_VAGRANTS' }, { type: 'TIGHTEN_AUDIT_SWEEP' }],
      },
    ];
  } else {
    speeches = [
      {
        speaker: grandSec?.name || '内阁首辅',
        officeTitle: grandSec?.officeTitle || '内阁首辅',
        factionName: grandSec?.factionName || '东林清流',
        stance: '考成节流',
        emotion: '沉稳',
        text: '生财有大道，生之者众、食之者寡。与其骤加田赋惊扰黎庶，不若申明六科《考成法》并裁抑宗藩溢禄，岁省何止数十万！',
      },
      {
        speaker: revOrWar?.name || '户部尚书',
        officeTitle: revOrWar?.officeTitle || '户部尚书',
        factionName: revOrWar?.factionName || '度支实务',
        stance: '内帑济急',
        emotion: '忧虑',
        text: '远水难救近火！今九边将士枵腹荷戈，变法非数月可成，伏乞皇上先发内帑二十万两清偿欠饷，再徐图清丈隐田。',
      },
      {
        speaker: innerOrCensor?.name || '厂卫统领',
        officeTitle: innerOrCensor?.officeTitle || '内廷厂卫',
        factionName: innerOrCensor?.factionName || '天子鹰犬',
        stance: '严缉侵欺',
        emotion: '激昂',
        text: '太仓何以常亏？皆因勋戚巨室诡寄田粮、部曹胥吏虚报冒领！请容北镇抚司突击查核账册，拿一巨贪即可抵一省加派！',
      },
    ];
    rulings = [
      {
        id: 'ruling_inner_and_supply',
        label: '圣裁：发内帑二十万两清偿积欠，加急运粮安边',
        rescript: '边军苦寒，朕岂惜内库之藏！着即拨内帑二十万两入太仓济饷，钦此。',
        ops: [
          {
            type: 'TRANSFER_INNER_TREASURY',
            amount: Math.min(200000, Math.max(50000, perceivedView.fiscalView.innerTreasury || 100000)),
          },
        ],
      },
      {
        id: 'ruling_curb_clan',
        label: '圣裁：核减宗藩勋戚冗禄二成，永纾太仓岁出',
        rescript: '着宗人府会同户部核减远支宗藩溢额岁禄，以充边防正用，钦此。',
        ops: [{ type: 'CURB_CLAN_STIPEND' }],
      },
      {
        id: 'ruling_audit_sweep',
        label: '圣裁：命厂卫六科突击核对太仓黄册，重振纪纲',
        rescript: '着北镇抚司会同六科给事中彻查部库实银，廓清虚报积弊，钦此。',
        ops: [{ type: 'TIGHTEN_AUDIT_SWEEP' }],
      },
    ];
  }

  return {
    topic: cleanTopic,
    source: 'offline_synthesizer',
    speeches,
    rulings,
  };
}

function selectMorningCourtSpeakers(playerSpeech, perceivedView) {
  const clean = String(playerSpeech || '');
  const allMinisters = Object.values(perceivedView?.courtView?.ministers || {});
  const active = allMinisters.filter(m => m.officeId);
  const pool = active.length > 0 ? active : allMinisters;

  const findBy = fn => pool.find(fn) || null;
  const grandSec = findBy(m => m.officeId === 'grand_secretary');
  const revMin = findBy(m => m.officeId === 'ministry_revenue');
  const warMin = findBy(m => m.officeId === 'ministry_war');
  const censor = findBy(m => m.officeId === 'censorate' || m.officeId === 'jinyiwei_commander');
  const eunuch = findBy(m => m.officeId === 'ceremonial_eunuch' || m.factionId === 'eunuch');
  const ritesOrWorks = findBy(m => m.officeId === 'ministry_rites' || m.officeId === 'ministry_works');
  const qingliu = findBy(m => m.factionId === 'qingliu' && m.id !== grandSec?.id);

  const arrears = Number(perceivedView?.fiscalView?.arrearsReported || 0);
  const garrisons = Object.values(perceivedView?.militaryView?.garrisons || {});
  const frontierUrgent = garrisons.some(g => (g.supplyDays ?? 60) < 35 || (g.arrearsMonths ?? 0) >= 2);

  let ordered;
  if (/兵|战|辽|边|军|炮|剿|北伐|出兵|军饷|将|防/.test(clean)) {
    ordered = [warMin, revMin, grandSec, censor || eunuch];
  } else if (/银|钱|税|赋|加派|减税|内帑|太仓|盐|商|海|开海|宗禄|捐/.test(clean)) {
    ordered = [revMin, grandSec, eunuch || censor || qingliu];
  } else if (/贪|查|抄|杀|斩|下狱|诏狱|锦衣卫|厂卫|考成|弹劾|罢官|斥|肃/.test(clean)) {
    ordered = [censor || eunuch, grandSec, revMin];
  } else if (/民|赈|粮|荒|灾|流民|运河|漕|赦|免|农/.test(clean)) {
    ordered = [grandSec, revMin, ritesOrWorks || censor || qingliu];
  } else if (/后宫|选秀|立储|东宫|皇嗣|祭天|礼|科举|恩科|罢朝/.test(clean)) {
    ordered = [grandSec, ritesOrWorks || qingliu, eunuch || censor];
  } else if (frontierUrgent && arrears > 100000) {
    ordered = [grandSec, warMin, revMin];
  } else {
    ordered = [grandSec, arrears > 100000 ? revMin : warMin, censor || eunuch || warMin];
  }

  const picked = [];
  const seen = new Set();
  for (const m of [...ordered, ...pool]) {
    if (!m || seen.has(m.id)) continue;
    seen.add(m.id);
    picked.push(m);
    if (picked.length >= 3) break;
  }
  return picked;
}

function extractMorningCourtSemanticOps(playerSpeech, perceivedView) {
  const clean = String(playerSpeech || '').trim();
  const canonical = interpretFreeformEdictOffline(clean, perceivedView);
  const hasRealCanonical = !(canonical.length === 1 && canonical[0].type === 'QUEUE_EDICT');
  const rawOps = hasRealCanonical ? [...canonical] : [];

  if (/减税|免税|蠲免|赈|恤民|宽农|招抚|放粮/.test(clean)) {
    rawOps.push({ type: 'APPLY_STRATA_SHOCK', groupId: 'yeoman', satisfactionDelta: 6, vagrantToYeoman: 60 });
    rawOps.push({ type: 'APPLY_EMPEROR_DELTA', prestigeDelta: 3, mood: '清朗', reason: '早朝颁布仁政安民' });
  }
  if (/加税|加派|逼捐|捐输|抄|追赃|筹银|筹饷|补库|征银|搜刮/.test(clean)) {
    rawOps.push({
      type: 'APPLY_FISCAL_OUTCOME',
      treasuryDelta: 65000,
      corruptionDelta: -2,
      reason: '早朝当廷督责筹银补库',
    });
    rawOps.push({ type: 'APPLY_EMPEROR_DELTA', dreadDelta: 3, reason: '当廷雷霆筹饷' });
  }
  if (/出兵|练兵|北伐|犒赏|平辽|杀敌|整军|军饷|红夷|火器/.test(clean)) {
    rawOps.push({ type: 'BOOST_GARRISON_MORALE', bonus: 7 });
    rawOps.push({
      type: 'APPLY_EMPEROR_DELTA',
      prestigeDelta: 2,
      talentKey: 'martial',
      talentDelta: 2,
      reason: '早朝议兵振奋三军',
    });
  }
  if (/斥|滚|斩|贪|渎|考成|肃贪|严查|查账|拿问|下狱|廷杖/.test(clean)) {
    rawOps.push({ type: 'APPLY_FISCAL_OUTCOME', corruptionDelta: -3, reason: '早朝当廷严词肃贪' });
    rawOps.push({
      type: 'APPLY_EMPEROR_DELTA',
      dreadDelta: 4,
      prestigeDelta: 2,
      talentKey: 'statecraft',
      talentDelta: 2,
      mood: '威严',
      reason: '早朝立威整肃朝纲',
    });
  }
  if (/退朝|散朝|罢了|休养|交内阁|代批|垂拱/.test(clean)) {
    rawOps.push({ type: 'APPLY_EMPEROR_DELTA', stressDelta: -6, mood: '舒泰', reason: '早朝从容处断减压' });
  }

  if (rawOps.length === 0 && clean.length >= 4) {
    rawOps.push({ type: 'QUEUE_EDICT', title: clean.slice(0, 60), cabinetStance: 'neutral' });
    rawOps.push({ type: 'APPLY_EMPEROR_DELTA', prestigeDelta: 1, talentKey: 'statecraft', talentDelta: 1, reason: '御门听政乾纲独运' });
  }

  return mergeDialogueSafeOps(rawOps, perceivedView);
}

/**
 * Solemn Morning Court Live Speech & Minister Remonstrance (`generateMorningCourtAudience`)
 * Powers live Golden Hall decrees where 2-3 active ministers support, fiercely remonstrate (`叩首苦谏`),
 * or debate each other in direct response to `playerSpeech` and live empire conditions.
 */
export async function generateMorningCourtAudience({
  playerSpeech = '',
  perceivedView,
  history = [],
  gameId = 'local',
  agent = null,
  acceptAgent = null,
  aiConfig = null,
  hostStoryPrefix = '',
} = {}) {
  const cleanSpeech = String(playerSpeech || '').trim().slice(0, 400);
  const effectiveSpeech = cleanSpeech || '诸卿奏明今月太仓、九边与四海民情虚实。';
  const cal = perceivedView?.calendar || {};
  const fis = perceivedView?.fiscalView || {};
  const psi = perceivedView?.strataView?.psiEstimate || { low: 45, high: 55 };
  const popularMorale = clamp(Math.round(100 - (psi.low + psi.high) / 2), 0, 100);
  const garrisons = Object.values(perceivedView?.militaryView?.garrisons || {});
  const worstGarrison =
    [...garrisons].sort((a, b) => (a.supplyDays ?? 60) - (b.supplyDays ?? 60) || (b.arrearsMonths ?? 0) - (a.arrearsMonths ?? 0))[0] || {
      name: '辽东宁锦镇',
      supplyDays: 38,
      arrearsMonths: 2,
      morale: 55,
    };

  const speakers = selectMorningCourtSpeakers(effectiveSpeech, perceivedView);
  const baseSafeOps = extractMorningCourtSemanticOps(effectiveSpeech, perceivedView);
  let aiError = null;

  if (typeof agent === 'function' && speakers.length >= 1) {
    const cfg = aiConfig || perceivedView?.emperorView?.aiConfig || {};
    const writerSel = resolveTrackSelection(cfg, 'writer');
    const styleDirective = buildStylePromptSuffix({
      narrativeStyle: cfg.narrativeStyle || 'chronicle',
      proseLength: cfg.proseLength || 'standard',
      writerPreset: cfg.writerPreset || '',
      customAuthorNote: cfg.customAuthorNote || '',
      hostStoryPrefix,
    });
    const digest = buildScopedStateDigest(perceivedView, { viewerRole: 'emperor' });
    const roster = speakers.map(m => ({
      speakerId: m.id,
      speaker: m.name,
      officeTitle: m.officeTitle || '朝堂重臣',
      factionName: m.factionName || '内阁六部',
      bio: m.bio || '朝中重臣，各怀主张',
    }));
    const recentCourt = (Array.isArray(history) ? history : []).slice(-3).map(h => ({
      emperor: String(h?.emperorLine || h?.playerSpeech || '').slice(0, 90),
      summary: String(h?.outcomeSummary || h?.topicSummary || '').slice(0, 120),
    }));

    const system = [
      `你是《天命·山河》奉天殿早朝临场剧作导演。此刻${cal.dynastyName || '大明'}${cal.eraName || '崇祯'}${cal.eraYear || 1}年${cal.month || 1}月，钟鼓三响，文武百官肃立金銮殿丹陛之下。`,
      '天子当廷亲口发话/颁旨，请让出班的 2~3 位真实在任重臣紧扣天子原话与当前真实国库、边镇、民心数据正面回应：既有赞襄附议者，也必须有敢于犯颜直谏、叩首苦谏或当廷争辩利害者，写出真实明代大朝堂的庄严感、压迫感与派系暗流！',
      styleDirective,
      '严格返回纯 JSON（不要 Markdown 代码块，严禁英文术语）：',
      '{"topicSummary":"8~20字早朝议题概括","emperorLine":"天子当廷原话润色（30~80字）","speeches":[{"speakerId":"大臣id","speaker":"姓名","officeTitle":"官职","stance":"力赞圣断|叩首苦谏|当廷辩难|密察献策","emotion":"激昂|叩首泣谏|忧愤|沉稳|凛然","text":"100~240字庄严传神的出班奏对正文"}],"outcomeSummary":"45~120字金銮殿此番朝议的定调、百官震动与后续暗流","safeOps":[...],"effectsSummary":["太仓实银 +6.5万两"]}',
      'safeOps 仅限使用合法有界指令：APPLY_FISCAL_OUTCOME, APPLY_STRATA_SHOCK, SHIFT_COURT_FACTION, APPLY_EMPEROR_DELTA, BOOST_GARRISON_MORALE, ADJUST_FISCAL_LEVER, TRANSFER_INNER_TREASURY, TIGHTEN_AUDIT_SWEEP, ALLOCATE_EMERGENCY_SUPPLY, DREDGE_GRAND_CANAL, SET_SEA_BAN_POLICY, SIGN_FRONTIER_TRUCE, RESETTLE_VAGRANTS, CURB_CLAN_STIPEND, QUEUE_EDICT。',
    ].join('\n');

    const callArgs = {
      id: normalizeDshAgentId('morning-court-audience', 'court'),
      track: 'writer',
      system,
      prompt: JSON.stringify({
        emperorSpeech: effectiveSpeech,
        digest,
        liveMetrics: {
          treasuryWan: Number(((fis.treasuryReported ?? 0) / 10000).toFixed(1)),
          innerTreasuryWan: Number(((fis.innerTreasury ?? 0) / 10000).toFixed(1)),
          arrearsWan: Number(((fis.arrearsReported ?? 0) / 10000).toFixed(1)),
          popularMorale,
          worstGarrison: {
            name: worstGarrison.name,
            supplyDays: worstGarrison.supplyDays,
            arrearsMonths: worstGarrison.arrearsMonths,
            morale: worstGarrison.morale,
          },
        },
        speakers: roster,
        recentCourtHistory: recentCourt,
      }),
      ...(writerSel ? { selection: writerSel } : {}),
    };

    try {
      setLastAiError(agent, null);
      const response = await invokeAgentWithTimeout(agent, callArgs, 75000);
      const rawText = typeof response?.text === 'string' ? response.text.trim() : '';
      if (rawText.length >= 16) {
        let parsed = null;
        try {
          parsed = extractJsonObject(rawText);
        } catch {
          parsed = null;
        }

        if (parsed && Array.isArray(parsed.speeches) && parsed.speeches.length >= 1) {
          const normalizedSpeeches = parsed.speeches
            .filter(s => s && typeof s.text === 'string' && s.text.trim().length >= 8)
            .slice(0, 3)
            .map((s, idx) => {
              const matched =
                speakers.find(m => m.id === s.speakerId || m.name === s.speaker) ||
                speakers[idx % speakers.length];
              return {
                speakerId: matched?.id || String(s.speakerId || `m_${idx + 1}`),
                speaker: String(s.speaker || matched?.name || '廷臣').trim().slice(0, 20),
                officeTitle: String(s.officeTitle || matched?.officeTitle || '朝堂重臣').trim().slice(0, 24),
                stance: String(s.stance || (idx === 1 ? '叩首苦谏' : '出班奏对')).trim().slice(0, 12),
                emotion: String(s.emotion || '沉稳').trim().slice(0, 12),
                text: s.text.trim().slice(0, 720),
              };
            });

          if (normalizedSpeeches.length >= 1) {
            acceptAgent?.(response);
            const llmOps = sanitizeAiOps(parsed.safeOps || [], perceivedView);
            const llmTypes = new Set(llmOps.map(o => o.type));
            const finalOps =
              llmOps.length > 0
                ? [...llmOps, ...baseSafeOps.filter(o => !llmTypes.has(o.type))].slice(0, 5)
                : baseSafeOps;
            const parsedEffects = Array.isArray(parsed.effectsSummary)
              ? parsed.effectsSummary.map(x => String(x).trim().slice(0, 56)).filter(Boolean)
              : [];
            const derivedEffects = summarizeOpsInChinese(finalOps, perceivedView);
            const effectsSummary = [...new Set([...parsedEffects, ...derivedEffects])].slice(0, 5);

            return {
              topicSummary: String(parsed.topicSummary || effectiveSpeech.slice(0, 20)).trim().slice(0, 48),
              emperorLine: String(parsed.emperorLine || effectiveSpeech).trim().slice(0, 220),
              speeches: normalizedSpeeches,
              outcomeSummary: String(
                parsed.outcomeSummary || '金銮殿群臣议毕俯首待旨，圣心已定今日朝纲方向。'
              )
                .trim()
                .slice(0, 320),
              safeOps: finalOps,
              effectsSummary: effectsSummary.length ? effectsSummary : ['御门听政 · 百官凛然奉旨'],
              source: 'llm',
              aiError: null,
            };
          }
        }

        // Graceful fallback if writer model returned rich non-JSON Golden Hall prose!
        const prose = cleanPureProseText(rawText, 3600);
        if (prose.length >= 40) {
          acceptAgent?.(response);
          const paragraphs = prose
            .split(/\n{2,}|\n/)
            .map(p => p.trim())
            .filter(p => p.length >= 10);
          const speeches = speakers.slice(0, Math.min(3, Math.max(1, paragraphs.length))).map((m, idx) => {
            const matchedPara = paragraphs.find(p => p.includes(m.name));
            const chunk = matchedPara || paragraphs[idx] || prose;
            return {
              speakerId: m.id,
              speaker: m.name,
              officeTitle: m.officeTitle || '朝堂重臣',
              stance: idx === 1 ? '叩首苦谏' : idx === 2 ? '折中献策' : '出班奏对',
              emotion: idx === 1 ? '叩首泣谏' : '激昂',
              text: chunk.slice(0, 720),
            };
          });
          const effectsSummary = summarizeOpsInChinese(baseSafeOps, perceivedView);
          return {
            topicSummary: effectiveSpeech.slice(0, 22),
            emperorLine: effectiveSpeech,
            speeches,
            outcomeSummary: `奉天殿百官闻圣谕「${effectiveSpeech.slice(0, 24)}」激辩良久，终俯伏听候乾纲独断。`,
            safeOps: baseSafeOps,
            effectsSummary: effectsSummary.length ? effectsSummary : ['御门听政 · 百官凛然奉旨'],
            source: 'llm',
            aiError: null,
          };
        }
        aiError = getLastAiError(agent) || '模型未返回有效早朝奏对正文';
      } else {
        aiError = getLastAiError(agent) || '模型返回空内容，已切本地朝议兜底';
      }
    } catch (err) {
      aiError = formatAiErrorMessage(err, 75000);
      setLastAiError(agent, aiError);
    }
  }

  // Rich, context-aware offline multi-minister remonstrance reacting directly to `playerSpeech` & live empire numbers!
  const treasuryWan = ((fis.treasuryReported ?? 0) / 10000).toFixed(1);
  const arrearsWan = ((fis.arrearsReported ?? 0) / 10000).toFixed(1);
  const innerWan = ((fis.innerTreasury ?? 0) / 10000).toFixed(1);
  const snippet = effectiveSpeech.slice(0, 38);
  const m1 = speakers[0] || { id: 'm_grand', name: '内阁首辅', officeTitle: '内阁首辅' };
  const m2 = speakers[1] || { id: 'm_rev', name: '户部尚书', officeTitle: '户部尚书' };
  const m3 = speakers[2] || { id: 'm_censor', name: '左都御史', officeTitle: '都察院左都御史' };

  let speeches;
  let outcomeSummary;

  if (/加税|加派|逼捐|征银|搜刮|筹银|筹饷/.test(effectiveSpeech)) {
    speeches = [
      {
        speakerId: m1.id,
        speaker: m1.name,
        officeTitle: m1.officeTitle || '户部尚书',
        stance: '度支陈难',
        emotion: '忧虑',
        text: `陛下垂询「${snippet}」，臣实不敢隐瞒！目下太仓奏报仅余 ${treasuryWan} 万两，九边尚积欠 ${arrearsWan} 万两（内帑存银 ${innerWan} 万两）。若不急辟财源，${worstGarrison.name}存粮仅足 ${worstGarrison.supplyDays} 日，恐有哗变之虞！`,
      },
      {
        speakerId: m2.id,
        speaker: m2.name,
        officeTitle: m2.officeTitle || '内阁首辅',
        stance: '叩首苦谏',
        emotion: '叩首泣谏',
        text: `臣伏阙叩首死谏！方今四海民心已跌至 ${popularMorale}，陕北中原灾民易子而食！${m1.name}只见太仓空虚，岂不见加派催科正驱良民为盗？陛下宁可清查豪强隐田、核减宗禄，万万不可再向穷苦百姓加派分毫啊！`,
      },
      {
        speakerId: m3.id,
        speaker: m3.name,
        officeTitle: m3.officeTitle || '都察院/司礼监',
        stance: '严缉中饱',
        emotion: '凛然',
        text: `二位堂官且息争！臣敢直言：太仓缺银并非天下无银，而是全漏进了江南大商、盐官与京中勋戚的私囊！请陛下准以考成法配合缇骑核账，先拿两家巨贪开刀补库，既得现银又不伤穷民！`,
      },
    ];
    outcomeSummary = `丹陛之下户部催饷与清流苦谏针锋相对，终以「清核贪蠹补库」折中定调，百官各怀震悚退班。`;
  } else if (/兵|战|辽|边|军|炮|剿|北伐|出兵|杀敌/.test(effectiveSpeech)) {
    speeches = [
      {
        speakerId: m1.id,
        speaker: m1.name,
        officeTitle: m1.officeTitle || '兵部尚书',
        stance: '慨然请战',
        emotion: '激昂',
        text: `陛下赫然颁谕「${snippet}」，三军闻之无不血沸！${worstGarrison.name}将士苦寒荷戈（目下存粮 ${worstGarrison.supplyDays} 日、军心 ${worstGarrison.morale ?? 55}），只要粮械到位、辅以红夷巨炮，臣愿立军令状痛击来犯敌骑！`,
      },
      {
        speakerId: m2.id,
        speaker: m2.name,
        officeTitle: m2.officeTitle || '户部尚书',
        stance: '叩首苦谏',
        emotion: '忧愤',
        text: `兵凶战危，臣不得不冒死泼一盆冷水！大军一动日费万金，如今太仓账面才 ${treasuryWan} 万两、旧饷犹欠 ${arrearsWan} 万两，若贸然浪战挫锐，非但丧师辱国，更恐京畿震动！臣请先稳守关城、积粮铸炮，待饷足再议大举！`,
      },
      {
        speakerId: m3.id,
        speaker: m3.name,
        officeTitle: m3.officeTitle || '内阁首辅',
        stance: '稳守图进',
        emotion: '沉稳',
        text: `兵部锐气可嘉，户部忧虑亦中肯綮。臣请圣上先降旨犒军振奋士气、严查边镇吃空饷积弊，一面发粮固守${worstGarrison.name}，一面遣精骑袭扰敌军粮道，进退俱在吾掌中！`,
      },
    ];
    outcomeSummary = `奉天殿主战与慎战两派激烈交锋，圣旨既鼓舞九边军心，亦责成户兵二部联手核查军粮实数。`;
  } else if (/减税|免税|蠲免|赈|恤民|宽农|招抚|放粮/.test(effectiveSpeech)) {
    speeches = [
      {
        speakerId: m1.id,
        speaker: m1.name,
        officeTitle: m1.officeTitle || '内阁首辅',
        stance: '力赞仁政',
        emotion: '激昂',
        text: `陛下亲口降旨「${snippet}」，诚尧舜尧仁之心！方今四海民心约 ${popularMorale}，州县饥民翘首盼恩，此诏一出，流民自散、社稷根本立稳，胜过十万雄师征剿！`,
      },
      {
        speakerId: m2.id,
        speaker: m2.name,
        officeTitle: m2.officeTitle || '户部尚书',
        stance: '叩首苦谏',
        emotion: '忧虑',
        text: `陛下施仁于民，臣岂敢阻挠？然臣执掌度支不得不叩首直陈：太仓现仅存 ${treasuryWan} 万两、欠饷 ${arrearsWan} 万两，骤然蠲免赋税，下月${worstGarrison.name}边饷从何处支应？乞陛下同时准予裁减冗费或开海征商银以补亏空！`,
      },
      {
        speakerId: m3.id,
        speaker: m3.name,
        officeTitle: m3.officeTitle || '都察院/司礼监',
        stance: '督赈防贪',
        emotion: '凛然',
        text: `启禀皇爷：免税赈灾最怕州县胥吏「上头免三成、下头仍照旧催征」落入私囊！请旨令六科给事中与御史分巡张榜，敢有截留恩免者立拿诏狱严办！`,
      },
    ];
    outcomeSummary = `群臣盛赞天子宽仁之诏，同时议定严防地方胥吏截留恩惠，并令户部另筹节流之法以固边饷。`;
  } else {
    speeches = [
      {
        speakerId: m1.id,
        speaker: m1.name,
        officeTitle: m1.officeTitle || '内阁首辅',
        stance: '出班奏对',
        emotion: '沉稳',
        text: `臣恭聆圣谕「${snippet}」。方今${cal.eraName || '崇祯'}${cal.eraYear || 1}年${cal.month || 1}月，太仓奏报 ${treasuryWan} 万两、欠饷 ${arrearsWan} 万两、四海民心 ${popularMorale}。陛下既明示圣意，内阁当即票拟细则、饬令六部依限销号，不敢稍有延误！`,
      },
      {
        speakerId: m2.id,
        speaker: m2.name,
        officeTitle: m2.officeTitle || '户部/兵部尚书',
        stance: '叩首苦谏',
        emotion: '叩首泣谏',
        text: `臣冒死出班补充一言！圣旨立意虽高，然目下${worstGarrison.name}存粮仅 ${worstGarrison.supplyDays} 日、朝野积弊盘根错节，若单凭一纸公文下发，州县势必阳奉阴违！恳请陛下明定赏罚限期，并斟酌钱粮实数，方免美意落空！`,
      },
      {
        speakerId: m3.id,
        speaker: m3.name,
        officeTitle: m3.officeTitle || '都察院/司礼监',
        stance: '肃纪奉行',
        emotion: '凛然',
        text: `二位大人所言极是。臣请旨由六科与厂卫并轨稽察：凡奉「${snippet.slice(0, 18)}」雷厉风行者记功升擢，凡推诿扯皮、暗中作梗者即刻参奏拿问！`,
      },
    ];
    outcomeSummary = `奉天殿就圣谕「${snippet.slice(0, 22)}」展开激辩，既有老臣苦谏利弊，亦有台谏请命督办，御旨已入六科施行。`;
  }

  const effectsSummary = summarizeOpsInChinese(baseSafeOps, perceivedView);

  return {
    topicSummary: snippet.slice(0, 24),
    emperorLine: effectiveSpeech,
    speeches,
    outcomeSummary,
    safeOps: baseSafeOps,
    effectsSummary: effectsSummary.length ? effectsSummary : ['御门听政 · 圣谕交六科督办'],
    source: 'offline_court',
    aiError,
  };
}

function buildOfflineCounselForSubject(subject, isConsort, perceivedView) {
  if (isConsort) {
    return {
      label: '准奏：开文华殿经筵教习东宫皇嗣',
      ops: [{ type: 'TUTOR_IMPERIAL_HEIR' }],
    };
  }
  switch (subject.officeId) {
    case 'ministry_revenue':
      return perceivedView.fiscalView.innerTreasury >= 100000
        ? {
            label: '准其密策：发内帑十万两贴补太仓急饷',
            ops: [{ type: 'TRANSFER_INNER_TREASURY', amount: 100000 }],
          }
        : {
            label: '准其密策：核减宗藩勋戚冗禄二成',
            ops: [{ type: 'CURB_CLAN_STIPEND' }],
          };
    case 'ministry_war': {
      const g = Object.values(perceivedView.militaryView.garrisons || {})[0];
      return g
        ? {
            label: `准其密策：八百里加急调拨军粮赴${g.name}`,
            ops: [{ type: 'ALLOCATE_EMERGENCY_SUPPLY', garrisonId: g.id }],
          }
        : null;
    }
    case 'ministry_rites':
      return {
        label: '准其密策：弛月港海禁通商引器',
        ops: [{ type: 'SET_SEA_BAN_POLICY', policy: 'licensed_trade' }],
      };
    case 'ministry_works':
      return {
        label: '准其密策：募饥民挑浚京杭漕运水道',
        ops: [{ type: 'DREDGE_GRAND_CANAL' }],
      };
    case 'jinyiwei_commander':
      return {
        label: '准其密策：厂卫突击核查太仓实银黄册',
        ops: [{ type: 'TIGHTEN_AUDIT_SWEEP' }],
      };
    default:
      return !perceivedView.fiscalView.reforms?.kaocheng?.unlocked &&
        (perceivedView.fiscalView.reforms?.kaocheng?.progress ?? 0) === 0
        ? {
            label: '准其密策：颁诏重开《考成法》整肃百司',
            ops: [{ type: 'START_REFORM', reformId: 'kaocheng' }],
          }
        : {
            label: '准其密策：开仓招抚四境流民归农',
            ops: [{ type: 'RESETTLE_VAGRANTS' }],
          };
  }
}

/**
 * Warm Pavilion / Kunning Palace Audience Dialogue Generator (with Clan Memory & Actionable Counsel!)
 */
export async function generateAudienceResponse({
  subjectKind = 'minister',
  subjectId,
  playerText,
  perceivedView,
  gameId = 'local',
  agent,
  acceptAgent,
  useConversation = false,
  aiConfig = null,
  hostStoryPrefix = '',
} = {}) {
  const isConsort = subjectKind === 'consort';
  const subject = isConsort
    ? perceivedView.haremView.consorts?.[subjectId] || Object.values(perceivedView.haremView.consorts || {})[0]
    : perceivedView.courtView.ministers?.[subjectId] || Object.values(perceivedView.courtView.ministers || {})[0];

  if (!subject) {
    return {
      speaker: '司礼监秉笔',
      reply: '启奏皇爷，传召之人目下不在宫禁之内。',
      emotion: '平静',
      suggestion: null,
    };
  }

  const digest = buildScopedStateDigest(perceivedView, {
    viewerRole: isConsort ? 'consort' : 'minister',
    ministerId: isConsort ? null : subject.id,
    consortId: isConsort ? subject.id : null,
  });

  const suggestion = buildOfflineCounselForSubject(subject, isConsort, perceivedView);

  if (typeof agent === 'function') {
    try {
      const cfg = aiConfig || perceivedView?.emperorView?.aiConfig || {};
      const lengthSpec = resolveProseLength(cfg.proseLength || 'concise');
      const roleTitle = isConsort ? subject.title || '宫妃' : subject.officeTitle || '朝臣';
      const memoryHint = isConsort && digest.clanKinDisgraced
        ? '注意：你的前朝外戚族人近期已被皇帝惩处革职，你心中惶恐悲戚。'
        : !isConsort && digest.isUnderSecretBlackmail
          ? '注意：皇帝手中握有锦衣卫查实的你的贪墨黑档且留中未发，你对皇上既畏惧又极力表忠。'
          : '';
      const styleDirective = buildStylePromptSuffix({
        narrativeStyle: cfg.narrativeStyle || (isConsort ? 'palace_romance' : 'chronicle'),
        proseLength: cfg.proseLength || 'concise',
        writerPreset: cfg.writerPreset || '',
        customAuthorNote: cfg.customAuthorNote || '',
        hostStoryPrefix,
      });
      const system = [
        `你是${perceivedView.calendar.dynastyName}${roleTitle}「${subject.name}」（${subject.bio || '朝廷重臣'}）。`,
        memoryHint,
        styleDirective,
        '请直接以角色第一/第三人称古风奏对正文作答（不要输出 JSON 或 Markdown 代码块，严禁出现英文术语）。',
      ]
        .filter(Boolean)
        .join('\n');
      const callArgs = buildPersonaCallArgs({
        gameId,
        seed: perceivedView.meta.seed,
        personId: subject.id,
        personName: subject.name,
        roleTitle,
        chapter: `${perceivedView.calendar.eraName}${perceivedView.calendar.eraYear}年 · 暖阁召对`,
        system,
        prompt: JSON.stringify({ scene: '暖阁独召', digest, emperorWords: playerText }),
        useConversation,
        aiConfig: cfg,
      });
      const response = await invokeAgentWithTimeout(agent, callArgs, lengthSpec.timeoutMs);
      const legacy = tryExtractLegacyJson(response?.text);
      if (typeof legacy?.reply === 'string' && legacy.reply.trim()) {
        acceptAgent?.(response);
        return {
          speaker: subject.name,
          reply: legacy.reply.trim().slice(0, lengthSpec.maxChars),
          emotion: String(legacy.emotion || '平静').slice(0, 24),
          suggestion,
          source: 'llm',
        };
      }
      const pureProse = cleanPureProseText(response?.text, lengthSpec.maxChars);
      if (pureProse.length >= 10) {
        acceptAgent?.(response);
        return {
          speaker: subject.name,
          reply: pureProse,
          emotion: inferMoodFromProse(pureProse, '温言抚慰', isConsort),
          suggestion,
          source: 'llm',
        };
      }
    } catch {
      // Fall through cleanly to offline classical response
    }
  }

  let reply;
  let emotion = '恳切';
  if (isConsort) {
    if (digest.clanKinDisgraced) {
      reply = `妾身叩见陛下……外家${digest.clanKinNames.join('、')}不肖，上负圣恩获罪前朝，妾身日夜惶悚泣涕，不敢乞陛下枉祖宗之法，唯愿陛下念结发微情，稍宽其残年，妾身在佛前日夜为圣躬祈福。`;
      emotion = '惶恐';
    } else {
      reply = `妾身叩见陛下。今岁六宫脂粉用度已遵旨俭省三成，听闻前朝军国浩繁，陛下宵衣旰食，万望保重龙体。${
        subject.favor >= 75 ? '东宫皇嗣近日习字大进，妾身已备参汤候驾。' : '宫闱静谧，惟仰圣裁。'
      }`;
      emotion = subject.favor >= 75 ? '欣慰' : '平静';
    }
  } else if (digest.isUnderSecretBlackmail) {
    reply = `罪臣${subject.name}叩首流涕！蒙陛下天高地厚之恩，将北镇抚司黑档留中不发，臣肝脑涂地亦难报万一！陛下但有所命，纵刀山火海、得罪满朝清议，臣亦万死奉行，断不敢有半分欺隐！`;
    emotion = '惶恐';
  } else if (/饷|银|税|太仓|内帑|宗禄/.test(playerText)) {
    reply = `臣${subject.name}顿首谨奏：目下户部奏报太仓银约 ${(digest.treasuryReported / 10000).toFixed(1)} 万两，积欠边饷 ${(digest.arrearsReported / 10000).toFixed(1)} 万两。依臣愚见，徒加田赋恐驱良民为盗，不若清查账目、裁抑冗禄并暂发内帑以固根本。`;
    emotion = '忧虑';
  } else if (/辽|边|军|兵|战|炮/.test(playerText)) {
    reply = `臣${subject.name}伏惟圣鉴：九边将士苦寒荷戈，军心全系粮道畅通与火器精良。当务之急在疏通京杭漕脉、星夜解粮关宁，辅以红夷巨炮凭城固守，切戒浪战。`;
    emotion = '忧虑';
  } else {
    reply = `臣${subject.name}恭聆圣谕。方今${digest.era}，${digest.recentCourtAnnals || '百司庶务千头万绪'}臣敢不竭股肱之力，谨献一策以佐圣明裁夺！`;
  }

  return {
    speaker: subject.name,
    reply,
    emotion,
    suggestion,
  };
}

/**
 * Optional Month-End AI Royal Historian Polish (`国史馆太史公月度史评`)
 */
export async function generateHistorianPolish(
  settledPerceivedView,
  { gameId = 'local', agent, acceptAgent, aiConfig = null } = {}
) {
  if (typeof agent !== 'function') return null;
  const lastEntry = settledPerceivedView.chronicleView?.entries?.at(-1);
  if (!lastEntry || lastEntry.factCount < 2) return null;

  try {
    const system =
      '你是国史馆修撰（明实录体裁）。根据本月已发生的真实政要纪事，撰写一段凝练深沉的文言「史臣曰」月度评赞（40~90字，不可捏造未发生之事）。只返回 JSON：{"commentary":"史臣曰：..."}，不要 Markdown。';
    const response = await invokeAgentWithTimeout(
      agent,
      buildLogicCallArgs({
        id: `${gameId}:royal-historian`,
        system,
        prompt: JSON.stringify({
          eraLabel: lastEntry.eraLabel,
          annalsProse: lastEntry.literaryProse,
          psiRange: settledPerceivedView.strataView.psiEstimate,
        }),
        aiConfig: aiConfig || settledPerceivedView?.emperorView?.aiConfig,
      }),
      45000
    );
    const parsed = extractJsonObject(response?.text);
    if (typeof parsed?.commentary === 'string' && parsed.commentary.trim()) {
      acceptAgent?.(response);
      return parsed.commentary.trim();
    }
  } catch {
    // Keep deterministic compiler appraisal on error
  }
  return null;
}

/* ============================================================================
 * Emergent Randomness, Mandate-Twist Engine & Monthly Drama Director
 * ============================================================================ */

const AI_SAFE_BOUNDED_OPS = new Set([
  'APPLY_EMPEROR_DELTA',
  'APPLY_FISCAL_OUTCOME',
  'APPLY_STRATA_SHOCK',
  'SHIFT_COURT_FACTION',
  'APPLY_HAREM_TWIST',
  'SEND_WORLD_ENVOY',
  'UPDATE_WORLD_REGION',
  'BOOST_GARRISON_MORALE',
  'ADJUST_FISCAL_LEVER',
  'TRANSFER_INNER_TREASURY',
  'COLLECT_MARITIME_CUSTOMS',
  'START_REFORM',
  'DISPATCH_JINYIWEI_INVESTIGATION',
  'TIGHTEN_AUDIT_SWEEP',
  'PUNISH_MINISTER',
  'ALLOCATE_EMERGENCY_SUPPLY',
  'DREDGE_GRAND_CANAL',
  'SET_SEA_BAN_POLICY',
  'SIGN_FRONTIER_TRUCE',
  'RESETTLE_VAGRANTS',
  'CURB_CLAN_STIPEND',
  'TUTOR_IMPERIAL_HEIR',
  'QUEUE_EDICT',
]);

function buildDynastyContext(perceivedView, rng) {
  const cal = perceivedView.calendar || {};
  const ministers = Object.values(perceivedView.courtView?.ministers || {});
  const activeMinisters = ministers.filter(m => m.officeId);
  const grandSec =
    activeMinisters.find(m => m.officeId === 'grand_secretary') || activeMinisters[0] || ministers[0] || null;
  const revMin =
    activeMinisters.find(m => m.officeId === 'ministry_revenue') || activeMinisters[1] || grandSec;
  const warMin =
    activeMinisters.find(m => m.officeId === 'ministry_war') || activeMinisters[2] || grandSec;

  const rivalPool = ministers.filter(
    m => m.id !== grandSec?.id && (m.factionId === 'consort_kin' || m.factionId === 'eunuch' || m.factionId !== grandSec?.factionId)
  );
  const rivalMin =
    (rivalPool.length > 0 ? rng.pick(rivalPool) : ministers.find(m => m.id !== grandSec?.id)) || grandSec;

  const consorts = Object.values(perceivedView.haremView?.consorts || {});
  const consort = consorts.length > 0 ? rng.pick(consorts) : null;
  const garrisons = Object.values(perceivedView.militaryView?.garrisons || {});
  const garrison = garrisons.length > 0 ? rng.pick(garrisons) : null;
  const regionList = MING_MACRO_MAP.regions || [];
  const region = regionList.length > 0 ? rng.pick(regionList) : { name: '南直隶·应天' };
  const factionIds = Object.keys(perceivedView.courtView?.factions || {});
  const factionId = factionIds.length > 0 ? rng.pick(factionIds) : 'qingliu';

  return {
    dynasty: cal.dynastyName || '大明',
    era: `${cal.eraName || '崇祯'}${cal.eraYear || 1}年`,
    eraLabel: `${cal.eraName || '崇祯'}${cal.eraYear || 1}年${cal.month || 1}月`,
    season: cal.season || '冬',
    grandSecretary: grandSec?.name || '内阁首辅',
    grandSecretaryId: grandSec?.id || null,
    revenueMinister: revMin?.name || '户部尚书',
    revenueMinisterId: revMin?.id || null,
    warMinister: warMin?.name || '兵部尚书',
    warMinisterId: warMin?.id || null,
    minister: grandSec?.name || '内阁重臣',
    ministerId: grandSec?.id || null,
    rivalMinister: rivalMin?.name || '勋戚权臣',
    rivalMinisterId: rivalMin?.id || grandSec?.id || null,
    consort: consort?.name || '贵妃',
    consortId: consort?.id || null,
    garrison: garrison?.name || '辽东镇',
    garrisonId: garrison?.id || null,
    province: region.name.split('·')[0],
    factionId,
  };
}

function interpolateTemplateText(text, ctx) {
  if (typeof text !== 'string') return '';
  return text
    .replaceAll('{{dynasty}}', ctx.dynasty)
    .replaceAll('{{era}}', ctx.era)
    .replaceAll('{{minister}}', ctx.minister)
    .replaceAll('{{grandSecretary}}', ctx.grandSecretary)
    .replaceAll('{{revenueMinister}}', ctx.revenueMinister)
    .replaceAll('{{warMinister}}', ctx.warMinister)
    .replaceAll('{{rivalMinister}}', ctx.rivalMinister)
    .replaceAll('{{consort}}', ctx.consort)
    .replaceAll('{{garrison}}', ctx.garrison)
    .replaceAll('{{province}}', ctx.province);
}

function resolveOpPlaceholders(rawOp, ctx, perceivedView) {
  if (!rawOp || typeof rawOp !== 'object' || !AI_SAFE_BOUNDED_OPS.has(rawOp.type)) return null;
  const op = structuredClone(rawOp);

  const replaceToken = val => {
    if (val === '__MINISTER_ID__') return ctx.ministerId;
    if (val === '__RIVAL_MINISTER_ID__') return ctx.rivalMinisterId;
    if (val === '__CONSORT_ID__') return ctx.consortId;
    if (val === '__GARRISON_ID__') return ctx.garrisonId;
    if (val === '__FACTION_ID__') return ctx.factionId;
    return val;
  };

  if (op.ministerId) op.ministerId = replaceToken(op.ministerId);
  if (op.targetMinisterId) op.targetMinisterId = replaceToken(op.targetMinisterId);
  if (op.consortId) op.consortId = replaceToken(op.consortId);
  if (op.garrisonId) op.garrisonId = replaceToken(op.garrisonId);
  if (op.factionId) op.factionId = replaceToken(op.factionId);
  if (typeof op.reason === 'string') op.reason = interpolateTemplateText(op.reason, ctx).slice(0, 80);
  if (typeof op.title === 'string') op.title = interpolateTemplateText(op.title, ctx).slice(0, 80);

  return sanitizeSingleAiOp(op, perceivedView);
}

export function sanitizeSingleAiOp(rawOp, perceivedView) {
  if (!rawOp || typeof rawOp !== 'object' || !AI_SAFE_BOUNDED_OPS.has(rawOp.type)) return null;
  const ministers = perceivedView?.courtView?.ministers || {};
  const factions = perceivedView?.courtView?.factions || {};
  const consorts = perceivedView?.haremView?.consorts || {};
  const garrisons = perceivedView?.militaryView?.garrisons || {};
  const groups = perceivedView?.strataView?.groups || {};

  switch (rawOp.type) {
    case 'APPLY_EMPEROR_DELTA': {
      const cleaned = { type: 'APPLY_EMPEROR_DELTA' };
      let hasAny = false;
      const bounds = [
        ['healthDelta', -15, 15],
        ['stressDelta', -20, 20],
        ['energyDelta', -2, 2],
        ['prestigeDelta', -12, 12],
        ['dreadDelta', -12, 12],
      ];
      for (const [k, lo, hi] of bounds) {
        if (typeof rawOp[k] === 'number' && Number.isFinite(rawOp[k]) && rawOp[k] !== 0) {
          cleaned[k] = clamp(Math.round(rawOp[k]), lo, hi);
          hasAny = true;
        }
      }
      const validTalents = ['statecraft', 'learning', 'martial', 'mysticism'];
      if (
        validTalents.includes(rawOp.talentKey) &&
        typeof rawOp.talentDelta === 'number' &&
        Number.isFinite(rawOp.talentDelta) &&
        rawOp.talentDelta !== 0
      ) {
        cleaned.talentKey = rawOp.talentKey;
        cleaned.talentDelta = clamp(Math.round(rawOp.talentDelta), -6, 8);
        hasAny = true;
      }
      if (typeof rawOp.mood === 'string' && rawOp.mood.trim()) {
        cleaned.mood = rawOp.mood.trim().slice(0, 16);
        hasAny = true;
      }
      if (!hasAny) return null;
      if (rawOp.reason) cleaned.reason = String(rawOp.reason).trim().slice(0, 80);
      return cleaned;
    }

    case 'SEND_WORLD_ENVOY': {
      const regionId = String(rawOp.regionId || '').trim().slice(0, 32);
      const validMissions = ['explore', 'trade', 'ally', 'pressure'];
      if (!regionId) return null;
      return {
        type: 'SEND_WORLD_ENVOY',
        regionId,
        missionKind: validMissions.includes(rawOp.missionKind) ? rawOp.missionKind : 'explore',
        ...(typeof rawOp.attitudeDelta === 'number' && Number.isFinite(rawOp.attitudeDelta)
          ? { attitudeDelta: clamp(Math.round(rawOp.attitudeDelta), -25, 25) }
          : {}),
        ...(rawOp.note ? { note: String(rawOp.note).trim().slice(0, 80) } : {}),
      };
    }

    case 'UPDATE_WORLD_REGION': {
      const regionId = String(rawOp.regionId || '').trim().slice(0, 32);
      if (!regionId) return null;
      const validLevels = ['unknown', 'heard', 'embassy', 'trade', 'hostile', 'ally'];
      return {
        type: 'UPDATE_WORLD_REGION',
        regionId,
        attitudeDelta: clamp(Math.round(Number(rawOp.attitudeDelta) || 0), -25, 25),
        ...(validLevels.includes(rawOp.contactLevel) ? { contactLevel: rawOp.contactLevel } : {}),
        ...(typeof rawOp.tradeActive === 'boolean' ? { tradeActive: rawOp.tradeActive } : {}),
        ...(rawOp.summary ? { summary: String(rawOp.summary).trim().slice(0, 96) } : {}),
      };
    }

    case 'APPLY_FISCAL_OUTCOME': {
      const cleaned = { type: 'APPLY_FISCAL_OUTCOME' };
      let hasDelta = false;
      const bounds = [
        ['treasuryDelta', -250000, 250000],
        ['innerTreasuryDelta', -180000, 180000],
        ['granaryDelta', -400000, 400000],
        ['arrearsDelta', -200000, 200000],
        ['corruptionDelta', -12, 12],
      ];
      for (const [k, lo, hi] of bounds) {
        if (typeof rawOp[k] === 'number' && Number.isFinite(rawOp[k]) && rawOp[k] !== 0) {
          cleaned[k] = clamp(Math.round(rawOp[k]), lo, hi);
          hasDelta = true;
        }
      }
      if (!hasDelta) return null;
      if (rawOp.payArrearsFirst) cleaned.payArrearsFirst = true;
      if (rawOp.reason) cleaned.reason = String(rawOp.reason).trim().slice(0, 80);
      return cleaned;
    }

    case 'APPLY_STRATA_SHOCK': {
      const cleaned = { type: 'APPLY_STRATA_SHOCK' };
      let hasAny = false;
      if (rawOp.groupId && (rawOp.groupId === 'all' || groups[rawOp.groupId])) {
        cleaned.groupId = rawOp.groupId;
      }
      if (typeof rawOp.satisfactionDelta === 'number' && Number.isFinite(rawOp.satisfactionDelta) && rawOp.satisfactionDelta !== 0) {
        cleaned.satisfactionDelta = clamp(Math.round(rawOp.satisfactionDelta), -18, 18);
        hasAny = true;
      }
      if (typeof rawOp.wealthDelta === 'number' && Number.isFinite(rawOp.wealthDelta) && rawOp.wealthDelta !== 0) {
        cleaned.wealthDelta = clamp(Math.round(rawOp.wealthDelta), -12, 12);
        hasAny = true;
      }
      if (typeof rawOp.vagrantToYeoman === 'number' && Number.isFinite(rawOp.vagrantToYeoman) && rawOp.vagrantToYeoman !== 0) {
        cleaned.vagrantToYeoman = clamp(Math.round(rawOp.vagrantToYeoman), -300, 300);
        hasAny = true;
      }
      if (rawOp.groupDeltas && typeof rawOp.groupDeltas === 'object') {
        const cleanMap = {};
        for (const [gid, d] of Object.entries(rawOp.groupDeltas)) {
          if (!groups[gid] || !d || typeof d !== 'object') continue;
          const entry = {};
          if (typeof d.satisfactionDelta === 'number' && Number.isFinite(d.satisfactionDelta) && d.satisfactionDelta !== 0) {
            entry.satisfactionDelta = clamp(Math.round(d.satisfactionDelta), -18, 18);
          }
          if (typeof d.wealthDelta === 'number' && Number.isFinite(d.wealthDelta) && d.wealthDelta !== 0) {
            entry.wealthDelta = clamp(Math.round(d.wealthDelta), -12, 12);
          }
          if (Object.keys(entry).length > 0) {
            cleanMap[gid] = entry;
            hasAny = true;
          }
        }
        if (Object.keys(cleanMap).length > 0) cleaned.groupDeltas = cleanMap;
      }
      return hasAny ? cleaned : null;
    }

    case 'SHIFT_COURT_FACTION': {
      const cleaned = { type: 'SHIFT_COURT_FACTION' };
      let hasTarget = false;
      if (rawOp.factionId && factions[rawOp.factionId]) {
        cleaned.factionId = rawOp.factionId;
        cleaned.powerDelta = clamp(Math.round(Number(rawOp.powerDelta) || 0), -20, 20);
        hasTarget = true;
      }
      if (rawOp.ministerId && ministers[rawOp.ministerId]) {
        cleaned.ministerId = rawOp.ministerId;
        if (typeof rawOp.loyaltyDelta === 'number' && Number.isFinite(rawOp.loyaltyDelta)) {
          cleaned.loyaltyDelta = clamp(Math.round(rawOp.loyaltyDelta), -20, 20);
        }
        if (typeof rawOp.prestigeDelta === 'number' && Number.isFinite(rawOp.prestigeDelta)) {
          cleaned.prestigeDelta = clamp(Math.round(rawOp.prestigeDelta), -20, 20);
        }
        if (typeof rawOp.ambitionDelta === 'number' && Number.isFinite(rawOp.ambitionDelta)) {
          cleaned.ambitionDelta = clamp(Math.round(rawOp.ambitionDelta), -20, 20);
        }
        if (typeof rawOp.integrityDelta === 'number' && Number.isFinite(rawOp.integrityDelta)) {
          cleaned.integrityDelta = clamp(Math.round(rawOp.integrityDelta), -20, 20);
        }
        hasTarget = true;
      }
      if (typeof rawOp.balanceDelta === 'number' && Number.isFinite(rawOp.balanceDelta) && rawOp.balanceDelta !== 0) {
        cleaned.balanceDelta = clamp(Math.round(rawOp.balanceDelta), -20, 20);
        hasTarget = true;
      }
      return hasTarget ? cleaned : null;
    }

    case 'APPLY_HAREM_TWIST': {
      const cleaned = { type: 'APPLY_HAREM_TWIST' };
      if (rawOp.consortId && consorts[rawOp.consortId]) {
        cleaned.consortId = rawOp.consortId;
      } else if (rawOp.consortId) {
        const firstConsort = Object.values(consorts)[0];
        if (firstConsort) cleaned.consortId = firstConsort.id;
      }
      let hasAny = false;
      const bounds = [
        ['favorDelta', -20, 20],
        ['healthDelta', -15, 15],
        ['schemingDelta', -15, 15],
        ['clanStipendDelta', -80000, 80000],
        ['heirTalentDelta', -10, 15],
      ];
      for (const [k, lo, hi] of bounds) {
        if (typeof rawOp[k] === 'number' && Number.isFinite(rawOp[k]) && rawOp[k] !== 0) {
          cleaned[k] = clamp(Math.round(rawOp[k]), lo, hi);
          hasAny = true;
        }
      }
      if (rawOp.birthHeir === true) {
        cleaned.birthHeir = true;
        hasAny = true;
      }
      if (!hasAny) return null;
      if (rawOp.reason) cleaned.reason = String(rawOp.reason).trim().slice(0, 80);
      return cleaned;
    }

    case 'BOOST_GARRISON_MORALE':
      return {
        type: 'BOOST_GARRISON_MORALE',
        bonus: clamp(Math.round(Number(rawOp.bonus) || 6), 1, 20),
        ...(rawOp.garrisonId && garrisons[rawOp.garrisonId] ? { garrisonId: rawOp.garrisonId } : {}),
      };

    case 'ADJUST_FISCAL_LEVER': {
      const levers = perceivedView?.fiscalView?.levers || {};
      if (!(rawOp.lever in levers) || typeof rawOp.value !== 'number' || !Number.isFinite(rawOp.value)) return null;
      return { type: 'ADJUST_FISCAL_LEVER', lever: rawOp.lever, value: clamp(Math.round(rawOp.value), 0, 100) };
    }

    case 'TRANSFER_INNER_TREASURY': {
      const avail = perceivedView?.fiscalView?.innerTreasury ?? 0;
      const amt = clamp(Math.round(Number(rawOp.amount) || 0), 0, Math.min(250000, avail));
      return amt >= 10000 ? { type: 'TRANSFER_INNER_TREASURY', amount: amt } : null;
    }

    case 'DISPATCH_JINYIWEI_INVESTIGATION':
      return rawOp.targetMinisterId && ministers[rawOp.targetMinisterId]
        ? { type: 'DISPATCH_JINYIWEI_INVESTIGATION', targetMinisterId: rawOp.targetMinisterId }
        : null;

    case 'PUNISH_MINISTER':
      return rawOp.ministerId &&
        ministers[rawOp.ministerId] &&
        ['reprimanded', 'dismissed', 'imprisoned'].includes(rawOp.severity)
        ? { type: 'PUNISH_MINISTER', ministerId: rawOp.ministerId, severity: rawOp.severity }
        : null;

    case 'ALLOCATE_EMERGENCY_SUPPLY': {
      const gid = rawOp.garrisonId && garrisons[rawOp.garrisonId]
        ? rawOp.garrisonId
        : Object.keys(garrisons)[0];
      return gid ? { type: 'ALLOCATE_EMERGENCY_SUPPLY', garrisonId: gid } : null;
    }

    case 'SET_SEA_BAN_POLICY':
      return ['strict', 'licensed_trade'].includes(rawOp.policy)
        ? { type: 'SET_SEA_BAN_POLICY', policy: rawOp.policy }
        : null;

    case 'START_REFORM': {
      const ref = perceivedView?.fiscalView?.reforms?.[rawOp.reformId];
      if (!ref || ref.unlocked || ref.progress > 0) return null;
      return { type: 'START_REFORM', reformId: rawOp.reformId };
    }

    case 'QUEUE_EDICT': {
      const title = String(rawOp.title || '').trim().slice(0, 80);
      if (!title) return null;
      return {
        type: 'QUEUE_EDICT',
        title,
        cabinetStance: ['endorse', 'neutral', 'oppose'].includes(rawOp.cabinetStance)
          ? rawOp.cabinetStance
          : 'neutral',
      };
    }

    case 'COLLECT_MARITIME_CUSTOMS':
    case 'TIGHTEN_AUDIT_SWEEP':
    case 'DREDGE_GRAND_CANAL':
    case 'SIGN_FRONTIER_TRUCE':
    case 'RESETTLE_VAGRANTS':
    case 'CURB_CLAN_STIPEND':
    case 'TUTOR_IMPERIAL_HEIR':
      return { type: rawOp.type };

    default:
      return null;
  }
}

export function sanitizeAiOps(rawOps, perceivedView) {
  if (!Array.isArray(rawOps)) return [];
  const out = [];
  for (const raw of rawOps.slice(0, 5)) {
    const clean = sanitizeSingleAiOp(raw, perceivedView);
    if (clean) out.push(clean);
  }
  return out;
}

export function validateAndSanitizeMemorial(candidate, perceivedView, source = 'llm') {
  if (!candidate || typeof candidate !== 'object') return null;
  const title = String(candidate.title || '').trim().slice(0, 96);
  const excerpt = String(candidate.excerpt || '').trim().slice(0, 550);
  if (!title || excerpt.length < 12) return null;
  if (!Array.isArray(candidate.options) || candidate.options.length === 0) return null;

  const options = [];
  for (let i = 0; i < Math.min(3, candidate.options.length); i++) {
    const opt = candidate.options[i];
    if (!opt || typeof opt !== 'object') continue;
    const label = String(opt.label || '').trim().slice(0, 110);
    if (!label) continue;
    options.push({
      id: String(opt.id || `ai_opt_${i + 1}`).slice(0, 48),
      label,
      rescriptText: String(opt.rescriptText || '知道了，着依议办理，钦此。').trim().slice(0, 180),
      ops: sanitizeAiOps(opt.ops || [], perceivedView),
    });
  }
  if (options.length === 0) return null;

  const ministers = perceivedView?.courtView?.ministers || {};
  const authorId = candidate.authorId && ministers[candidate.authorId] ? candidate.authorId : null;
  const authorObj = authorId ? ministers[authorId] : null;
  const authorName = String(
    candidate.authorName || (authorObj ? `${authorObj.officeTitle}·${authorObj.name}` : '通政司八百里急递')
  )
    .trim()
    .slice(0, 48);

  return {
    id: `mem_${source}_t${perceivedView?.meta?.turn || 1}_${title.length}_${options.length}`,
    templateId: String(candidate.templateId || `ai_twist_t${perceivedView?.meta?.turn || 1}`).slice(0, 64),
    category: String(candidate.category || 'emergent_twist').slice(0, 36),
    authorId,
    authorName,
    urgency: ['urgent', 'high', 'normal'].includes(candidate.urgency) ? candidate.urgency : 'high',
    title: title.startsWith('《') ? title : `《${title}》`,
    excerpt,
    cabinetDraft: String(candidate.cabinetDraft || '内阁票拟：此事变起仓促，伏候圣明乾纲独断。')
      .trim()
      .slice(0, 220),
    secretWhisper: String(
      candidate.secretWhisper || '厂卫密夹签：此奏牵动朝野多方暗利，请圣上权衡银粮与人心。'
    )
      .trim()
      .slice(0, 240),
    emergent: true,
    source,
    options,
  };
}

/**
 * Deterministic Heaven's Mandate Roll for Freeform Imperial Edicts
 */
export function rollMandateOutcomeTier(decreeText, perceivedView, salt = 0) {
  const seed = perceivedView?.meta?.seed ?? 20261225;
  const turn = perceivedView?.meta?.turn ?? 1;
  const rng = new SeededRng(seed).fork(`mandate_roll:t${turn}:s${salt}:${String(decreeText).trim()}`);

  const prestige = perceivedView?.emperor?.prestige ?? 55;
  const corrP = perceivedView?.fiscalView?.corruptionPerceived;
  const corrCenter = corrP ? Math.round((corrP.low + corrP.high) / 2) : 55;
  const activeMinisters = Object.values(perceivedView?.courtView?.ministers || {}).filter(m => m.officeId);
  const avgGov =
    activeMinisters.length > 0
      ? activeMinisters.reduce((s, m) => s + (m.governance || 65), 0) / activeMinisters.length
      : 70;

  const rawRoll = rng.nextFloat();
  let tier;
  if (rawRoll >= 0.8) {
    tier = '意料之外反转';
  } else {
    const weighted = clamp(
      rawRoll + (prestige - 55) * 0.004 + (avgGov - 70) * 0.003 - (corrCenter - 55) * 0.0035,
      0,
      1
    );
    if (weighted >= 0.54) {
      tier = '大成奇效';
    } else if (weighted >= 0.24) {
      tier = '稳妥施行';
    } else {
      tier = '一波三折';
    }
  }

  return { tier, rng };
}

function summarizeOpsInChinese(ops, perceivedView) {
  const summary = [];
  const ministers = perceivedView?.courtView?.ministers || {};
  const factions = perceivedView?.courtView?.factions || {};
  const consorts = perceivedView?.haremView?.consorts || {};

  for (const op of ops) {
    if (!op) continue;
    switch (op.type) {
      case 'APPLY_EMPEROR_DELTA': {
        if (op.healthDelta) summary.push(`龙体 ${op.healthDelta > 0 ? '+' : ''}${op.healthDelta}`);
        if (op.stressDelta) summary.push(`劳心 ${op.stressDelta > 0 ? '+' : ''}${op.stressDelta}`);
        if (op.prestigeDelta) summary.push(`圣望 ${op.prestigeDelta > 0 ? '+' : ''}${op.prestigeDelta}`);
        if (op.dreadDelta) summary.push(`帝威 ${op.dreadDelta > 0 ? '+' : ''}${op.dreadDelta}`);
        const tNames = { statecraft: '心术', learning: '圣学', martial: '武略', mysticism: '玄修' };
        if (op.talentKey && op.talentDelta) {
          summary.push(`${tNames[op.talentKey] || '修为'} ${op.talentDelta > 0 ? '+' : ''}${op.talentDelta}`);
        }
        break;
      }
      case 'APPLY_FISCAL_OUTCOME':
        if (op.treasuryDelta) summary.push(`太仓实银 ${op.treasuryDelta > 0 ? '+' : ''}${(op.treasuryDelta / 10000).toFixed(1)}万两`);
        if (op.innerTreasuryDelta) summary.push(`御用内帑 ${op.innerTreasuryDelta > 0 ? '+' : ''}${(op.innerTreasuryDelta / 10000).toFixed(1)}万两`);
        if (op.granaryDelta) summary.push(`京通仓粮 ${op.granaryDelta > 0 ? '+' : ''}${(op.granaryDelta / 10000).toFixed(1)}万石`);
        if (op.corruptionDelta) summary.push(`吏治贪腐 ${op.corruptionDelta > 0 ? '+' : ''}${op.corruptionDelta}`);
        break;
      case 'APPLY_STRATA_SHOCK':
        if (op.vagrantToYeoman) {
          summary.push(op.vagrantToYeoman > 0 ? `流民归农 +${op.vagrantToYeoman} 户` : `失地流民 +${Math.abs(op.vagrantToYeoman)} 户`);
        }
        if (op.satisfactionDelta) summary.push(`天下民心 ${op.satisfactionDelta > 0 ? '+' : ''}${op.satisfactionDelta}`);
        if (op.groupDeltas) {
          const gNames = { gentry: '士绅', yeoman: '自耕农', merchant: '盐海商', military_household: '军户', vagrant: '流民', royal_clan: '宗室' };
          for (const [gid, d] of Object.entries(op.groupDeltas)) {
            if (d.satisfactionDelta) summary.push(`${gNames[gid] || gid}民心 ${d.satisfactionDelta > 0 ? '+' : ''}${d.satisfactionDelta}`);
          }
        }
        break;
      case 'SHIFT_COURT_FACTION':
        if (op.factionId && op.powerDelta) {
          summary.push(`${factions[op.factionId]?.name || op.factionId}势力 ${op.powerDelta > 0 ? '+' : ''}${op.powerDelta}`);
        }
        if (op.ministerId) {
          const mName = ministers[op.ministerId]?.name || '重臣';
          if (op.loyaltyDelta) summary.push(`${mName}忠诚 ${op.loyaltyDelta > 0 ? '+' : ''}${op.loyaltyDelta}`);
          if (op.prestigeDelta) summary.push(`${mName}威望 ${op.prestigeDelta > 0 ? '+' : ''}${op.prestigeDelta}`);
        }
        break;
      case 'APPLY_HAREM_TWIST': {
        const cName = (op.consortId && consorts[op.consortId]?.name) || '后宫';
        if (op.favorDelta) summary.push(`${cName}圣眷 ${op.favorDelta > 0 ? '+' : ''}${op.favorDelta}`);
        if (op.clanStipendDelta) summary.push(`宗藩岁禄 ${op.clanStipendDelta > 0 ? '+' : ''}${(op.clanStipendDelta / 10000).toFixed(1)}万两`);
        if (op.birthHeir) summary.push('六宫喜诞皇嗣');
        break;
      }
      case 'BOOST_GARRISON_MORALE':
        summary.push(`九边士气 +${op.bonus || 8}`);
        break;
      case 'START_REFORM':
        summary.push('开启红梅变法新政');
        break;
      case 'SET_SEA_BAN_POLICY':
        summary.push(op.policy === 'licensed_trade' ? '准月港开海通商' : '申严沿海海禁');
        break;
      case 'TRANSFER_INNER_TREASURY':
        summary.push(`内帑济边 ${(op.amount / 10000).toFixed(1)}万两`);
        break;
      case 'SIGN_FRONTIER_TRUCE':
        summary.push('边镇关市休兵议款');
        break;
      case 'DREDGE_GRAND_CANAL':
        summary.push('挑浚京杭漕运金脉');
        break;
      case 'RESETTLE_VAGRANTS':
        summary.push('开仓招抚流民复业');
        break;
      case 'TIGHTEN_AUDIT_SWEEP':
        summary.push('厂卫突击核账廓清迷雾');
        break;
      case 'QUEUE_EDICT':
        summary.push(`颁诏《${op.title}》交六科销号`);
        break;
      default:
        break;
    }
  }
  return summary.slice(0, 6);
}

function buildChainFollowUpMemorial(theme, decreeText, ctx) {
  if (theme === 'incognito') {
    return {
      title: `《急奏微服私访余波：酒楼寒士连夜上呈万言治国策疏》`,
      excerpt: `陛下微服「${decreeText.slice(0, 24)}」之行竟已被京城识者传为佳话！当日酒楼偶遇的那位落魄举子连夜叩阙，呈上揭发京畿漕粮黑幕的密账与盐政改良万言书，乞陛下破格召用。`,
      cabinetDraft: `内阁首辅·${ctx.grandSecretary}票拟：天子轻车简从虽涉险，然能得此民间直声，可酌予褒奖。`,
      secretWhisper: '厂卫密夹签：此寒士所揭账目直指两淮与通州仓官，若放手查办，立得十万两充饷！',
      urgency: 'high',
      authorName: `司礼监急递`,
      category: 'edict_chain',
      source: 'edict_chain',
      options: [
        {
          id: 'chain_raid_corrupt_granary',
          label: '朱批：按寒士密账连夜查抄贪官！赐寒士七品实职',
          rescriptText: '民间大才岂可遗于野！着依账抄没贪官充饷，特授该生翰林待诏！',
          ops: [
            { type: 'APPLY_FISCAL_OUTCOME', treasuryDelta: 105000, corruptionDelta: -5, reason: '依微服所得密账查抄贪官' },
            { type: 'SHIFT_COURT_FACTION', factionId: 'imperial_loyalist', powerDelta: 7 },
          ],
        },
        {
          id: 'chain_quiet_reward',
          label: '朱批：厚赐白银留中密账，以免打草惊蛇',
          rescriptText: '嘉其忠忱，赐银遣归乡里，密账留作朕日后考核百官之凭。',
          ops: [
            { type: 'APPLY_FISCAL_OUTCOME', innerTreasuryDelta: -15000, reason: '密赏民间献策寒士' },
            { type: 'APPLY_STRATA_SHOCK', groupId: 'yeoman', satisfactionDelta: 6 },
          ],
        },
      ],
    };
  }
  if (theme === 'espionage_divide') {
    return {
      title: `《辽东密报：离间奇谋生效，关外诸部惊传内讧疑云疏》`,
      excerpt: `奉密旨施行「${decreeText.slice(0, 24)}」后，关外细作飞报：敌营诸贝勒果然互相猜忌，竟有敌酋密遣使者叩关试探互市停战，然兵部亦有主战将领力请趁乱出兵偷袭！`,
      cabinetDraft: `兵部尚书·${ctx.warMinister}议：敌既自乱，无论是趁机休兵喘息抑或奇袭扬威，皆千载良机！`,
      secretWhisper: '厂卫密夹签：敌营虽乱而骑兵精锐未损，乘机敲定半年休兵或夺其外围草场最为稳妥。',
      urgency: 'urgent',
      authorName: `兵部尚书·${ctx.warMinister}`,
      category: 'edict_chain',
      source: 'edict_chain',
      options: [
        {
          id: 'chain_press_truce',
          label: '朱批：乘乱逼签半年关市休兵，专力整顿内政！',
          rescriptText: '不战而屈人之兵！着边臣借势定约休兵半年，令九边养精蓄锐，钦此。',
          ops: [
            { type: 'SIGN_FRONTIER_TRUCE' },
            { type: 'BOOST_GARRISON_MORALE', bonus: 8 },
          ],
        },
        {
          id: 'chain_raid_camp',
          label: '朱批：令精骑夜袭敌军粮草大营，震慑塞外！',
          rescriptText: '机不可失！着选敢死精骑踏破敌营草场，缴获尽赏三军，钦此！',
          ops: [
            { type: 'BOOST_GARRISON_MORALE', bonus: 14 },
            { type: 'APPLY_FISCAL_OUTCOME', treasuryDelta: 55000, reason: '夜袭缴获塞外驼马军资' },
          ],
        },
      ],
    };
  }
  return {
    title: `《御旨连锁急奏：「${decreeText.slice(0, 18)}」引发朝野剧烈回响疏》`,
    excerpt: `自陛下亲颁「${decreeText.slice(0, 32)}」以来，两京官员商民议论沸腾！江南富商连夜递呈捐输请愿，而部分清流言官亦上疏争辩法度利弊，请旨定夺善后方略。`,
    cabinetDraft: `内阁首辅·${ctx.grandSecretary}票拟：奇诏既出，当因势利导以收实效，切勿半途而废。`,
    secretWhisper: '厂卫密夹签：朝中观望派正试探陛下决心，此刻顺势推进一步便可收银揽权。',
    urgency: 'high',
    authorName: `内阁首辅·${ctx.grandSecretary}`,
    category: 'edict_chain',
    source: 'edict_chain',
    options: [
      {
        id: 'chain_press_advantage',
        label: '朱批：乘胜追击！命户部趁势追缴羡余充实太仓',
        rescriptText: '既起风雷便须收全功！着户部借势清核余款解入太仓，钦此。',
        ops: [
          { type: 'APPLY_FISCAL_OUTCOME', treasuryDelta: 85000, corruptionDelta: -3, reason: '奇诏余势追缴太仓羡余' },
          { type: 'SHIFT_COURT_FACTION', factionId: 'imperial_loyalist', powerDelta: 5 },
        ],
      },
      {
        id: 'chain_soothe_realm',
        label: '朱批：见好就收，颁温旨安抚士民以固邦本',
        rescriptText: '一张一弛文武之道，着地方官善加抚慰百姓，毋得借旨滋扰，钦此。',
        ops: [
          { type: 'APPLY_STRATA_SHOCK', satisfactionDelta: 7, groupId: 'yeoman', vagrantToYeoman: 60 },
        ],
      },
    ],
  };
}

function synthesizeOfflineFreeformOutcome(cleanText, perceivedView, { tier, rng, hasCanonicalRule, canonicalOps }) {
  const ctx = buildDynastyContext(perceivedView, rng);
  const shortDecree = cleanText.slice(0, 36);

  // Classify thematic archetype
  let theme = 'general';
  if (/微服|出宫|私访|酒楼|茶楼|茶馆|街市|百姓骂|听风/.test(cleanText)) theme = 'incognito';
  else if (/离间|细作|反间|后金|建州|贝勒|刺杀|敌营|间谍/.test(cleanText)) theme = 'espionage_divide';
  else if (/选秀|盐商|敲打|筹饷|捐输|抄商|富商|逼捐/.test(cleanText)) theme = 'extort_merchants';
  else if (/大赦|祈雨|减免|宽民|休养|免税|恩科|普赦/.test(cleanText)) theme = 'amnesty_mercy';
  else if (/夜探|东林|书院|严刑|肃贪|诏狱|清洗|拷问|抓捕/.test(cleanText)) theme = 'iron_purge';
  else if (/奇技|望远镜|造船|火铳|番薯|土豆|红薯|蒸汽|机器|格物|科技|历法|炼钢/.test(cleanText)) theme = 'innovation';
  else if (/盐茶|专卖|钱法|铸钱|开矿|商税|票号|纸钞|宝钞/.test(cleanText)) theme = 'fiscal_scheme';
  else if (/后宫|贵妃|皇后|选妃|封妃|冷宫|东宫|宗室|和亲|皇嗣/.test(cleanText)) theme = 'harem_clan';
  else if (hasCanonicalRule) theme = 'canonical';

  let headline = '';
  let narrative = '';
  let twistOps = [];
  let courtReaction = null;
  let followUpMemorial = null;

  if (theme === 'canonical') {
    const reactionsByTier = {
      大成奇效: {
        headline: '雷霆新政得天时，百司奉行如响斯应',
        narrative: `圣旨「${shortDecree}」甫出紫禁，朝野震动！${ctx.grandSecretary}连夜召集六部堂官拟定细则，地方有司不敢推诿，竟比预期更早见效，连坊间都传颂天子英断！`,
        ops: [
          { type: 'SHIFT_COURT_FACTION', ministerId: ctx.grandSecretaryId, loyaltyDelta: 6 },
          { type: 'APPLY_STRATA_SHOCK', groupId: 'yeoman', satisfactionDelta: 4 },
        ],
        line: `陛下此诏正中时弊！臣等奉旨不敢稍懈，六科销号俱称大顺！`,
      },
      稳妥施行: {
        headline: '玉玺钤印颁行四海，各部循章稳步推进',
        narrative: `司礼监用宝颁行「${shortDecree}」，六部堂官接旨领命。${ctx.revenueMinister}核算钱粮、各司按部就班推演，虽偶有保守老臣窃语，大局波澜不惊。`,
        ops: [{ type: 'SHIFT_COURT_FACTION', factionId: 'imperial_loyalist', powerDelta: 3 }],
        line: `臣谨遵圣谕，已饬令所属衙门依限办理，按月呈报进境。`,
      },
      一波三折: {
        headline: '诏书下达遭逢阳奉阴违，部院暗中推诿扯皮',
        narrative: `圣旨「${shortDecree}」发下后，虽已正式成案，但部分旧派堂官与江南豪右私下串联拖延文书。幸得天子威严犹在，政令仍勉强推行，唯官场杂音四起。`,
        ops: [{ type: 'SHIFT_COURT_FACTION', factionId: 'qingliu', powerDelta: 4 }],
        line: `启奏陛下，此政虽善，然触动旧例甚广，下面州县颇多观望，恳请宽限几日。`,
      },
      意料之外反转: {
        headline: '一纸新诏竟惊动沉年暗桩，意外牵出朝野连锁波澜！',
        narrative: `谁料「${shortDecree}」甫一落地，竟像一石激起千层浪——不仅原定政令火速生效，更意外震出几家心虚豪强连夜托人递话、暗献急报，御案转眼又添一道烫手连锁秘折！`,
        ops: [
          { type: 'APPLY_FISCAL_OUTCOME', treasuryDelta: 55000, reason: '新政震慑心虚豪右补缴陈欠' },
          { type: 'SHIFT_COURT_FACTION', factionId: 'imperial_loyalist', powerDelta: 5 },
        ],
        line: `奇哉！圣旨刚出午门，外头便风声大变，几桩陈年旧案竟不打自招！`,
      },
    };
    const pack = reactionsByTier[tier];
    headline = pack.headline;
    narrative = pack.narrative;
    twistOps = pack.ops;
    courtReaction = { speaker: ctx.grandSecretary, title: '内阁首辅', line: pack.line };
    if (tier === '意料之外反转') {
      followUpMemorial = buildChainFollowUpMemorial('general', cleanText, ctx);
    }
  } else if (theme === 'incognito') {
    const map = {
      大成奇效: {
        headline: '微服酒楼听尽真言，顺手端掉京畿苛吏黑窝！',
        narrative: `陛下换上青布儒衫潜出宣武门，在嘈杂老酒楼里一边喝着劣酒，一边听市井百姓痛骂税关贪官与豪强。陛下不动声色记下实名，回宫一声令下抄没贪吏私产，京师百姓口耳相传「天子就在咱们身旁」！`,
        ops: [
          { type: 'APPLY_FISCAL_OUTCOME', treasuryDelta: 75000, corruptionDelta: -5, reason: '微服暗访查抄贪横税吏' },
          { type: 'APPLY_STRATA_SHOCK', groupId: 'yeoman', satisfactionDelta: 9, vagrantToYeoman: 70 },
        ],
        speaker: ctx.grandSecretary,
        title: '内阁首辅',
        line: '陛下孤身微服涉险，臣闻之魂飞魄散！然此番直击民瘼、震慑百官，确胜过十道空文圣旨！',
      },
      稳妥施行: {
        headline: '青衫游街体察人间烟火，暗记六部积弊回宫',
        narrative: `陛下携两名便衣锦衣卫走街串巷，听茶客议论米价、听书生品评朝政，虽未惊动官府，却将民间真情与虚报漏洞一一记在袖中密笺，满载而归。`,
        ops: [
          { type: 'APPLY_FISCAL_OUTCOME', corruptionDelta: -3, reason: '微服暗记官场漏洞' },
          { type: 'APPLY_STRATA_SHOCK', groupId: 'yeoman', satisfactionDelta: 5 },
        ],
        speaker: ctx.revenueMinister,
        title: '户部尚书',
        line: '陛下今晨竟一语道破城南米铺斗秤猫腻，臣佩服得五体投地，立刻严查！',
      },
      一波三折: {
        headline: '微服半途竟被微醺御史撞破，引来清流连夜哭谏！',
        narrative: `陛下刚在酒楼坐定听得兴起，偏巧邻桌醉酒言官抬头瞥见龙颜，吓得酒杯落地、次日竟率十三道御史跪于午门哭谏「千金之子坐不垂堂，万不可轻出宫禁」！虽得些民情，却挨了一通唠叨。`,
        ops: [
          { type: 'SHIFT_COURT_FACTION', factionId: 'qingliu', powerDelta: 6 },
          { type: 'APPLY_STRATA_SHOCK', groupId: 'yeoman', satisfactionDelta: 4 },
        ],
        speaker: ctx.grandSecretary,
        title: '内阁首辅',
        line: '陛下乃九五之尊，万一街市有歹徒冲撞如何是好？臣恳请嗣后由厂卫代为采风！',
      },
      意料之外反转: {
        headline: '酒楼听骂竟撞见落魄奇才，反钓出通州粮仓惊天密账！',
        narrative: `陛下本想听百姓骂朕图个清醒，谁知隔壁桌上那名喝得半醉的落第寒士非但没骂天子，反而一针见血痛斥朝中贪墨，更拍出一本盗卖官粮的暗账！次日此生连夜叩阙，一道连锁急奏已呈上御案！`,
        ops: [
          { type: 'APPLY_FISCAL_OUTCOME', corruptionDelta: -4, reason: '微服奇遇意外获密账线索' },
          { type: 'SHIFT_COURT_FACTION', factionId: 'imperial_loyalist', powerDelta: 6 },
        ],
        speaker: ctx.grandSecretary,
        title: '内阁首辅',
        line: '陛下真乃鸿福齐天！微服吃一顿酒竟能钓出如此奇才与大案！',
        chain: 'incognito',
      },
    };
    const p = map[tier];
    headline = p.headline;
    narrative = p.narrative;
    twistOps = p.ops;
    courtReaction = { speaker: p.speaker, title: p.title, line: p.line };
    if (p.chain) followUpMemorial = buildChainFollowUpMemorial(p.chain, cleanText, ctx);
  } else if (theme === 'espionage_divide') {
    const map = {
      大成奇效: {
        headline: '反间密信直刺敌营心腹，塞外诸部顿生嫌隙！',
        narrative: `陛下密遣精通满蒙语的死士携伪造密约潜入关外，果然挑起建州诸贝勒互相猜疑、撤兵自保！${ctx.garrison}趁势出击斩获颇丰，边镇士气大振！`,
        ops: [
          { type: 'BOOST_GARRISON_MORALE', bonus: 13 },
          { type: 'SIGN_FRONTIER_TRUCE' },
        ],
        speaker: ctx.warMinister,
        title: '兵部尚书',
        line: '攻心为上，攻城为下！陛下一纸反间计胜过百万饷银，九边无不振奋！',
      },
      稳妥施行: {
        headline: '死士潜入关外散布疑云，敌军探马明显迟疑',
        narrative: `锦衣卫与边镇夜不收联手出关，成功将离间密笺送入敌营外围。虽未令敌酋立刻内讧，却成功打乱其秋冬季叩关部署，为我军争得宝贵喘息。`,
        ops: [
          { type: 'BOOST_GARRISON_MORALE', bonus: 7 },
          { type: 'APPLY_FISCAL_OUTCOME', innerTreasuryDelta: -20000, reason: '密赏关外死士活动银两' },
        ],
        speaker: ctx.warMinister,
        title: '兵部尚书',
        line: '敌骑近日只在长城外逡巡不前，陛下疑兵之计已见奇效！',
      },
      一波三折: {
        headline: '细作半途险遭识破，耗银数万才勉强脱身回关',
        narrative: `关外盘查骤严，派出的密使刚递出半截风声便被敌哨察觉，只得重金贿赂马市牙人方才脱身逃回，虽带回些许敌营粮草虚实，却也折损了暗桩经费。`,
        ops: [
          { type: 'APPLY_FISCAL_OUTCOME', innerTreasuryDelta: -45000, reason: '营救暴露暗桩耗费密费' },
          { type: 'BOOST_GARRISON_MORALE', bonus: 3 },
        ],
        speaker: ctx.warMinister,
        title: '兵部尚书',
        line: '敌酋狡诈异常，所幸死士拼死带回些军情，请陛下准许徐图再举。',
      },
      意料之外反转: {
        headline: '将计就计引发关外真内讧！敌部密使竟连夜叩关献诚！',
        narrative: `原本只是试探性的一招离间，谁料敌营内部本就积怨已深，陛下的密信竟成了压垮骆驼的最后一根稻草！不仅敌军仓皇退舍，更有关外密使星夜递来急奏！`,
        ops: [
          { type: 'BOOST_GARRISON_MORALE', bonus: 10 },
          { type: 'APPLY_FISCAL_OUTCOME', innerTreasuryDelta: -15000, reason: '厚赏离间有功死士' },
        ],
        speaker: ctx.warMinister,
        title: '兵部尚书',
        line: '天佑大明！臣在边关十载从未见过敌营如此自乱阵脚，急奏已置御案！',
        chain: 'espionage_divide',
      },
    };
    const p = map[tier];
    headline = p.headline;
    narrative = p.narrative;
    twistOps = p.ops;
    courtReaction = { speaker: p.speaker, title: p.title, line: p.line };
    if (p.chain) followUpMemorial = buildChainFollowUpMemorial(p.chain, cleanText, ctx);
  } else if (theme === 'extort_merchants') {
    const map = {
      大成奇效: {
        headline: '敲山震虎立见奇功，江南盐海巨商连夜「报效」巨银！',
        narrative: `陛下一招「${shortDecree}」精准点中江南大商命门！两淮与苏松豪贾吓得魂不附体，唯恐天子真掀盐引黑账，连夜凑齐十八万两雪花官银送抵太仓，口称「急公好义」！`,
        ops: [
          { type: 'APPLY_FISCAL_OUTCOME', treasuryDelta: 180000, payArrearsFirst: true, reason: '敲打江南盐商筹得巨额军饷' },
          { type: 'APPLY_STRATA_SHOCK', groupDeltas: { merchant: { satisfactionDelta: -6 }, yeoman: { satisfactionDelta: 5 } } },
        ],
        speaker: ctx.revenueMinister,
        title: '户部尚书',
        line: '奇谋啊陛下！臣催了一年江南欠税毫无动静，陛下一句敲打便进账十八万两！',
      },
      稳妥施行: {
        headline: '富商权衡利弊顺势纳银，太仓入账十万解燃眉之急',
        narrative: `朝廷风声传至江南，诸大盐商虽满腹牢骚，但仍乖乖凑出十万两银票充作捐输，换取朝廷暂免深查旧账。太仓银库立时宽裕不少。`,
        ops: [
          { type: 'APPLY_FISCAL_OUTCOME', treasuryDelta: 100000, reason: '江南商帮捐输筹饷' },
          { type: 'APPLY_STRATA_SHOCK', groupId: 'merchant', satisfactionDelta: -5 },
        ],
        speaker: ctx.revenueMinister,
        title: '户部尚书',
        line: '十万两现银已验明入库，九边冬衣总算有着落了！',
      },
      一波三折: {
        headline: '江南豪商串通盐官罢市叫苦，仅筹得微银反惹物议',
        narrative: `消息走漏过早，江南大商竟联手关闭盐行、哄抬盐价以逼宫，并买通言官在朝中大呼「与民争利」。经多番角力仅追回五万两，市井颇有怨言。`,
        ops: [
          { type: 'APPLY_FISCAL_OUTCOME', treasuryDelta: 50000, reason: '角力之下仅筹得部分商银' },
          { type: 'APPLY_STRATA_SHOCK', groupDeltas: { merchant: { satisfactionDelta: -11 }, gentry: { satisfactionDelta: -5 } } },
        ],
        speaker: ctx.grandSecretary,
        title: '内阁首辅',
        line: '东南商贾与士绅盘根错节，操之过急恐伤商路，宜恩威并施。',
      },
      意料之外反转: {
        headline: '敲打盐商竟顺带抖出外戚私股！内帑意外暴涨！',
        narrative: `原只想向江南盐商化缘十万，谁知大盐商为求自保，竟当场咬出京师勋戚与${ctx.rivalMinister}暗占干股！勋戚惊惧之下赶忙主动向御用内帑献银十四万两息事宁人！`,
        ops: [
          { type: 'APPLY_FISCAL_OUTCOME', innerTreasuryDelta: 140000, corruptionDelta: -4, reason: '盐商供出干股吓得勋戚献银内帑' },
          { type: 'SHIFT_COURT_FACTION', ministerId: ctx.rivalMinisterId, prestigeDelta: -8, loyaltyDelta: 6 },
        ],
        speaker: ctx.revenueMinister,
        title: '户部尚书',
        line: '真乃无心插柳柳成荫！敲一盐商竟震出满京勋戚的私房银子！',
        chain: 'general',
      },
    };
    const p = map[tier];
    headline = p.headline;
    narrative = p.narrative;
    twistOps = p.ops;
    courtReaction = { speaker: p.speaker, title: p.title, line: p.line };
    if (p.chain) followUpMemorial = buildChainFollowUpMemorial(p.chain, cleanText, ctx);
  } else if (theme === 'amnesty_mercy') {
    const map = {
      大成奇效: {
        headline: '浩荡皇恩遍泽四海，百余户流民弃械欢呼归农！',
        narrative: `「${shortDecree}」诏书悬于天下州县城门，百姓焚香跪谢，连山谷中啸聚的饥民都纷纷散去重返田亩！四境民心大振，史官挥毫记作中兴德政！`,
        ops: [
          { type: 'APPLY_FISCAL_OUTCOME', treasuryDelta: -45000, reason: '大赦减免与宽农抚恤耗银' },
          { type: 'APPLY_STRATA_SHOCK', vagrantToYeoman: 180, groupDeltas: { yeoman: { satisfactionDelta: 11 }, vagrant: { satisfactionDelta: 12 } } },
        ],
        speaker: ctx.grandSecretary,
        title: '内阁首辅',
        line: '仁者无敌！陛下以德化民，胜过十万雄兵苦战！',
      },
      稳妥施行: {
        headline: '宽政恩诏传遍南北，民间戾气渐消',
        narrative: `州县官吏依旨开释轻囚、酌减杂派，田间地头复闻耕牛之声，天下动荡势头为之一缓。`,
        ops: [
          { type: 'APPLY_FISCAL_OUTCOME', treasuryDelta: -40000, reason: '恩诏宽免杂赋减收' },
          { type: 'APPLY_STRATA_SHOCK', vagrantToYeoman: 95, satisfactionDelta: 6, groupId: 'yeoman' },
        ],
        speaker: ctx.grandSecretary,
        title: '内阁首辅',
        line: '宽一分民受一分之赐，今岁秋收大有可期。',
      },
      一波三折: {
        headline: '恩诏遭州县胥吏截留私吞，实惠仅及十之三四',
        narrative: `陛下一片仁心颁下恩诏，怎奈部分州县衙役依旧按旧册催逼「火耗」，反令百姓怨声微起，户部空损银两却未收全功。`,
        ops: [
          { type: 'APPLY_FISCAL_OUTCOME', treasuryDelta: -55000, corruptionDelta: 3, reason: '州县截留恩免钱粮' },
          { type: 'APPLY_STRATA_SHOCK', groupId: 'yeoman', satisfactionDelta: 2 },
        ],
        speaker: ctx.revenueMinister,
        title: '户部尚书',
        line: '臣罪该万死！吏治不清则德政皆成胥吏肥肉，恳请严加考成！',
      },
      意料之外反转: {
        headline: '恩诏祈雨竟真逢瑞雪甘霖！天下士绅感泣自发捐粮！',
        narrative: `奇绝！圣旨甫出三日，久旱之地竟降透雨瑞雪！民间盛传天子至诚感天，江南义绅竟自发捐米十万石入官仓共襄善举！`,
        ops: [
          { type: 'APPLY_FISCAL_OUTCOME', granaryDelta: 150000, reason: '瑞雨感天江南义绅自发捐米' },
          { type: 'APPLY_STRATA_SHOCK', vagrantToYeoman: 140, satisfactionDelta: 10, groupId: 'yeoman' },
        ],
        speaker: ctx.grandSecretary,
        title: '内阁首辅',
        line: '至诚感天，天人相应！此诚大明百余年来未见之大瑞也！',
      },
    };
    const p = map[tier];
    headline = p.headline;
    narrative = p.narrative;
    twistOps = p.ops;
    courtReaction = { speaker: p.speaker, title: p.title, line: p.line };
  } else if (theme === 'iron_purge') {
    const map = {
      大成奇效: {
        headline: '缇骑夜出风雷震动！直捣私党密窟起获巨额黑账！',
        narrative: `陛下密令「${shortDecree}」，北镇抚司缇骑踏雪突袭，当场搜出密信数十封与暗账一箱！朝中贪渎之徒无不股栗，纷纷主动退赃补库！`,
        ops: [
          { type: 'APPLY_FISCAL_OUTCOME', treasuryDelta: 130000, corruptionDelta: -7, reason: '夜探肃贪震慑百官退赃' },
          { type: 'SHIFT_COURT_FACTION', factionId: 'imperial_loyalist', powerDelta: 7 },
        ],
        speaker: ctx.rivalMinister,
        title: '朝堂重臣',
        line: '陛下明察秋毫如神明临照！臣等从此兢兢业业，万死不敢有半分欺瞒！',
      },
      稳妥施行: {
        headline: '厂卫雷厉风行彻查可疑书院与私宅，朝风为之一肃',
        narrative: `锦衣卫连夜查核名册、盘问涉案门客，虽未揪出滔天谋逆，却已令结党之徒胆寒收敛，吏治贪腐明显回落。`,
        ops: [
          { type: 'APPLY_FISCAL_OUTCOME', corruptionDelta: -4, reason: '严查私党整肃政风' },
          { type: 'SHIFT_COURT_FACTION', factionId: 'qingliu', powerDelta: -4, balanceDelta: -4 },
        ],
        speaker: ctx.grandSecretary,
        title: '内阁首辅',
        line: '雷霆雨露俱是君恩，只望锦衣卫慎用酷刑，勿令忠良寒心。',
      },
      一波三折: {
        headline: '夜探书院惊动天下儒林，清流联章抗议厂卫专权！',
        narrative: `缇骑破门搜查激怒了士林清流，次日数十名翰林与言官集体跪伏文华门外高呼「祖宗优礼士大夫，岂容缇骑横行书院」，朝堂气氛剑拔弩张！`,
        ops: [
          { type: 'SHIFT_COURT_FACTION', factionId: 'qingliu', powerDelta: 7, balanceDelta: 6 },
          { type: 'APPLY_STRATA_SHOCK', groupId: 'gentry', satisfactionDelta: -9 },
        ],
        speaker: ctx.grandSecretary,
        title: '内阁首辅',
        line: '陛下！士林清议乃天下公器，如此动用缇骑，恐失天下读书人之心啊！',
      },
      意料之外反转: {
        headline: '原查东林清议，却意外从暗格翻出外戚通敌走私铁证！',
        narrative: `大反转！锦衣卫夜探本为敲打书院清流，谁料竟在暗巷隔壁误撞外戚私仓，人赃并获私运边关铁器的黑货！清流反倒拍手称赞天子神断！`,
        ops: [
          { type: 'APPLY_FISCAL_OUTCOME', treasuryDelta: 115000, corruptionDelta: -6, reason: '夜探意外截获走私铁器赃银' },
          { type: 'SHIFT_COURT_FACTION', factionId: 'consort_kin', powerDelta: -8 },
          { type: 'SHIFT_COURT_FACTION', factionId: 'qingliu', powerDelta: 5 },
        ],
        speaker: ctx.grandSecretary,
        title: '内阁首辅',
        line: '臣原以为陛下欲兴文字狱，不料竟是声东击西擒获大蠹！陛下圣明！',
        chain: 'general',
      },
    };
    const p = map[tier];
    headline = p.headline;
    narrative = p.narrative;
    twistOps = p.ops;
    courtReaction = { speaker: p.speaker, title: p.title, line: p.line };
    if (p.chain) followUpMemorial = buildChainFollowUpMemorial(p.chain, cleanText, ctx);
  } else if (theme === 'innovation') {
    const map = {
      大成奇效: {
        headline: '格物奇思竟真试制大成！工部巧匠齐呼千古绝技！',
        narrative: `陛下钦点「${shortDecree}」，礼工二部广召巧匠与泰西算师日夜钻研，竟真试制出可用实物！推广军民后，九边战力与民生稼穑同步跃升！`,
        ops: [
          { type: 'APPLY_FISCAL_OUTCOME', innerTreasuryDelta: -30000, reason: '拨内帑奖赏工部格物巧匠' },
          { type: 'BOOST_GARRISON_MORALE', bonus: 9 },
          { type: 'APPLY_STRATA_SHOCK', groupId: 'yeoman', satisfactionDelta: 7, wealthDelta: 4 },
        ],
        speaker: ctx.warMinister,
        title: '兵部尚书',
        line: '陛下天纵圣明！此等奇器新法若全面推开，十年之内何惧塞外铁骑！',
      },
      稳妥施行: {
        headline: '工部设局试造新器，虽耗银钱却渐具雏形',
        narrative: `工匠们依圣谕绘制图样试制样品，虽距大批量推广尚需时日，但京师作坊已兴起实学之风。`,
        ops: [
          { type: 'APPLY_FISCAL_OUTCOME', treasuryDelta: -35000, reason: '工部设局试造奇器' },
          { type: 'SHIFT_COURT_FACTION', factionId: 'imperial_loyalist', powerDelta: 4 },
        ],
        speaker: ctx.grandSecretary,
        title: '内阁首辅',
        line: '实学济世本非一日之功，工部既见眉目，可令按季呈报试效。',
      },
      一波三折: {
        headline: '新器试炉当场炸膛惊坏老臣，酸儒痛斥奇技淫巧',
        narrative: `试造之日轰然一声黑烟冲天，虽未伤人，却把旁观的礼部老官吓得冠带歪斜，纷纷上疏请陛下「毋效宋徽宗玩物耗财」。`,
        ops: [
          { type: 'APPLY_FISCAL_OUTCOME', treasuryDelta: -45000, reason: '奇器试制失败折损物料' },
          { type: 'SHIFT_COURT_FACTION', factionId: 'qingliu', powerDelta: 4 },
        ],
        speaker: ctx.grandSecretary,
        title: '内阁首辅',
        line: '陛下圣意虽美，然匠人技艺未精、耗银颇巨，暂且缓图为宜啊。',
      },
      意料之外反转: {
        headline: '本造奇器未成，却意外炼出极廉精铁与高产新作！',
        narrative: `妙极！原定奇想虽受限于时代工艺未能全成，工匠却在反复试炼中阴差阳错摸索出精炼军刀铁料与改良耕犁之法，商帮争相出银购买官许图样！`,
        ops: [
          { type: 'APPLY_FISCAL_OUTCOME', treasuryDelta: 90000, reason: '商帮出资认购工部改良图样' },
          { type: 'APPLY_STRATA_SHOCK', groupDeltas: { merchant: { satisfactionDelta: 7 }, yeoman: { satisfactionDelta: 6 } } },
        ],
        speaker: ctx.revenueMinister,
        title: '户部尚书',
        line: '失之东隅，收之桑榆！工部这回非但没亏钱，反替太仓赚回九万两！',
      },
    };
    const p = map[tier];
    headline = p.headline;
    narrative = p.narrative;
    twistOps = p.ops;
    courtReaction = { speaker: p.speaker, title: p.title, line: p.line };
  } else if (theme === 'fiscal_scheme') {
    const map = {
      大成奇效: {
        headline: '理财奇策一举打通银脉！太仓实银滚滚涌入！',
        narrative: `「${shortDecree}」新法一出，商帮竞相认领官引，原先流入私囊的盐茶矿税尽归公库！太仓银流顿宽，连吏治弊窦也顺带堵住大半！`,
        ops: [
          { type: 'APPLY_FISCAL_OUTCOME', treasuryDelta: 155000, corruptionDelta: -4, reason: '盐茶矿税新策大收奇效' },
          { type: 'APPLY_STRATA_SHOCK', groupId: 'merchant', satisfactionDelta: 6, wealthDelta: 4 },
        ],
        speaker: ctx.revenueMinister,
        title: '户部尚书',
        line: '陛下真乃管仲桑弘羊再生！太仓久旱逢甘霖，今月再不愁边饷欠缺矣！',
      },
      稳妥施行: {
        headline: '户部依诏推行度支新措，库银稳增八万两',
        narrative: `各省布政司与盐运司按诏执行，虽不免有些许折损，本月仍实打实为朝廷多筹八万两现银。`,
        ops: [{ type: 'APPLY_FISCAL_OUTCOME', treasuryDelta: 80000, reason: '度支新措稳步增收' }],
        speaker: ctx.revenueMinister,
        title: '户部尚书',
        line: '银两俱已验足成色入库，请陛下放心调度！',
      },
      一波三折: {
        headline: '新法遭地方牙行阳奉阴违，市面物价微起波澜',
        narrative: `新策刚下，囤积居奇的牙商便趁机抬价转嫁百姓，导致银子没多收几两，市井却先起埋怨。`,
        ops: [
          { type: 'APPLY_FISCAL_OUTCOME', treasuryDelta: 25000, corruptionDelta: 3, reason: '新法遭地方牙商盘剥' },
          { type: 'APPLY_STRATA_SHOCK', groupId: 'yeoman', satisfactionDelta: -6 },
        ],
        speaker: ctx.revenueMinister,
        title: '户部尚书',
        line: '奸商刁滑，趁新法未稳借机抬价，臣请严拿几家首恶示众！',
      },
      意料之外反转: {
        headline: '理财新策竟逼出地下私钱庄！连本带利抄回十五万！',
        narrative: `谁承想一纸「${shortDecree}」直接戳穿了京师地下钱庄的空壳兑票！挤兑风潮中锦衣卫顺势查封奸商黑产，不仅稳住市面，还倒赚十五万两！`,
        ops: [
          { type: 'APPLY_FISCAL_OUTCOME', treasuryDelta: 150000, corruptionDelta: -5, reason: '借势查封地下黑钱庄充公' },
          { type: 'APPLY_STRATA_SHOCK', groupId: 'merchant', satisfactionDelta: -5 },
        ],
        speaker: ctx.revenueMinister,
        title: '户部尚书',
        line: '妙啊！这帮硕鼠盘踞市肆十年，竟被陛下一道奇诏连根拔起！',
        chain: 'general',
      },
    };
    const p = map[tier];
    headline = p.headline;
    narrative = p.narrative;
    twistOps = p.ops;
    courtReaction = { speaker: p.speaker, title: p.title, line: p.line };
    if (p.chain) followUpMemorial = buildChainFollowUpMemorial(p.chain, cleanText, ctx);
  } else if (theme === 'harem_clan') {
    const map = {
      大成奇效: {
        headline: '六宫和睦宗室感戴，竟意外省出内廷巨费！',
        narrative: `圣谕「${shortDecree}」传至坤宁与东西六宫，${ctx.consort}率六宫主动倡行节俭并倾心教养皇嗣，宫闱肃穆祥和，前朝外戚亦收敛锋芒！`,
        ops: [
          { type: 'APPLY_HAREM_TWIST', consortId: ctx.consortId, favorDelta: 12, healthDelta: 5, clanStipendDelta: -30000, heirTalentDelta: 4, reason: '六宫和睦节俭兴家' },
          { type: 'APPLY_FISCAL_OUTCOME', innerTreasuryDelta: 40000, reason: '六宫倡俭省银归内帑' },
        ],
        speaker: ctx.consort,
        title: '六宫宫妃',
        line: '陛下垂范宫闱，妾身与姐妹们敢不效法节俭、同心为社稷分忧！',
      },
      稳妥施行: {
        headline: '宫廷礼制有序推行，六宫圣眷平稳流转',
        narrative: `司礼监与尚宫局依旨施行「${shortDecree}」，六宫各有欢欣思量，后宫气象安稳。`,
        ops: [
          { type: 'APPLY_HAREM_TWIST', consortId: ctx.consortId, favorDelta: 7, reason: '奉旨整肃赏赐六宫' },
        ],
        speaker: ctx.consort,
        title: '六宫宫妃',
        line: '谢陛下隆恩，宫中一应事务皆遵祖制妥当办齐。',
      },
      一波三折: {
        headline: '内廷旨意引动六宫争风，外戚暗中托词抱怨',
        narrative: `旨意传出后，东西两宫各有猜度，外戚府邸亦暗通书信议论皇恩厚薄，幸未演成大风波。`,
        ops: [
          { type: 'APPLY_HAREM_TWIST', consortId: ctx.consortId, favorDelta: -6, schemingDelta: 6, reason: '宫闱争风暗生心计' },
          { type: 'SHIFT_COURT_FACTION', factionId: 'consort_kin', powerDelta: 4 },
        ],
        speaker: ctx.consort,
        title: '六宫宫妃',
        line: '陛下圣心莫测，妾身唯愿诸姐妹莫要因此生出嫌隙才好。',
      },
      意料之外反转: {
        headline: '大喜！宫闱佳音突降，太医脉诊竟报皇嗣吉兆！',
        narrative: `圣旨「${shortDecree}」才下，宫中竟意外传出喜讯——${ctx.consort}凤体大安且玉牒添丁报喜！满朝文武山呼万岁，天下人望大振！`,
        ops: [
          { type: 'APPLY_HAREM_TWIST', consortId: ctx.consortId, favorDelta: 14, birthHeir: true, reason: '六宫添丁大喜' },
          { type: 'APPLY_STRATA_SHOCK', satisfactionDelta: 5, groupId: 'royal_clan' },
        ],
        speaker: ctx.consort,
        title: '六宫宫妃',
        line: '天佑皇家绵延国本，妾身叩谢陛下鸿恩！',
      },
    };
    const p = map[tier];
    headline = p.headline;
    narrative = p.narrative;
    twistOps = p.ops;
    courtReaction = { speaker: p.speaker, title: p.title, line: p.line };
  } else {
    // Universal creative wildcard edict drama across all 4 tiers!
    const map = {
      大成奇效: {
        headline: `奇诏「${shortDecree.slice(0, 14)}」震动两京，竟收意想不到之奇效！`,
        narrative: `满朝原本以为「${shortDecree}」乃是天子一时兴起，谁知付诸施行竟如神来之笔！${ctx.grandSecretary}赞叹「不拘一格方成大业」，不但太仓暗增羡余，四海民心亦随之雀跃！`,
        ops: [
          { type: 'APPLY_FISCAL_OUTCOME', treasuryDelta: 85000, corruptionDelta: -3, reason: '奇诏大成意外充实国库' },
          { type: 'APPLY_STRATA_SHOCK', satisfactionDelta: 7, groupId: 'yeoman', vagrantToYeoman: 65 },
          { type: 'SHIFT_COURT_FACTION', factionId: 'imperial_loyalist', powerDelta: 6 },
        ],
        speaker: ctx.grandSecretary,
        title: '内阁首辅',
        line: '臣拘泥旧章险些误会圣意，陛下此策实有拨云见日之奇功！',
      },
      稳妥施行: {
        headline: `御笔亲拟「${shortDecree.slice(0, 14)}」颁行百司，朝野平稳响应`,
        narrative: `司礼监用宝发出圣谕「${shortDecree}」，六部堂官与京营依旨奉行，各项度支民情渐显温润之效，政令条理分明。`,
        ops: [
          { type: 'APPLY_STRATA_SHOCK', satisfactionDelta: 4, groupId: 'yeoman' },
          { type: 'SHIFT_COURT_FACTION', ministerId: ctx.grandSecretaryId, loyaltyDelta: 5 },
          { type: 'QUEUE_EDICT', title: shortDecree, cabinetStance: 'endorse' },
        ],
        speaker: ctx.grandSecretary,
        title: '内阁首辅',
        line: '圣谕明晰，内阁已票发六科建档督办，必不负圣望！',
      },
      一波三折: {
        headline: `奇旨落地触动旧例，六科清流与实务派当廷激辩`,
        narrative: `「${shortDecree}」一出，守旧言官连夜翻检《大明会典》指称于祖制无据，几番拉锯虽勉强推行，却耗去些许内帑打点周旋，朝堂暗流涌动。`,
        ops: [
          { type: 'APPLY_FISCAL_OUTCOME', innerTreasuryDelta: -25000, reason: '推行新奇诏旨周旋耗费' },
          { type: 'SHIFT_COURT_FACTION', factionId: 'qingliu', powerDelta: 5, ministerId: ctx.rivalMinisterId, prestigeDelta: 4 },
          { type: 'QUEUE_EDICT', title: shortDecree, cabinetStance: 'oppose' },
        ],
        speaker: ctx.rivalMinister,
        title: '朝堂重臣',
        line: '陛下新意虽奇，然祖宗成宪不可轻变，还望容臣等细议利弊！',
      },
      意料之外反转: {
        headline: `天命大反转！「${shortDecree.slice(0, 12)}」竟阴差阳错炸出朝堂隐藏大鱼！`,
        narrative: `满朝谁也没料到，陛下随口颁下的「${shortDecree}」竟误打误撞击中某股暗藏势力的软肋！不仅意外震出银粮与军心，还立刻催生了一道烫手连锁密折直呈御案！`,
        ops: [
          { type: 'APPLY_FISCAL_OUTCOME', treasuryDelta: 95000, corruptionDelta: -4, reason: '奇诏误中暗流意外抄获羡余' },
          { type: 'BOOST_GARRISON_MORALE', bonus: 6 },
        ],
        speaker: ctx.revenueMinister,
        title: '户部尚书',
        line: '天意难测，圣心难料！一道看似随性的口谕竟掀出如此大变局，后续急奏已至御案！',
        chain: 'general',
      },
    };
    const p = map[tier];
    headline = p.headline;
    narrative = p.narrative;
    twistOps = p.ops;
    courtReaction = { speaker: p.speaker, title: p.title, line: p.line };
    if (p.chain) followUpMemorial = buildChainFollowUpMemorial(p.chain, cleanText, ctx);
  }

  const sanitizedTwistOps = twistOps
    .map(o => resolveOpPlaceholders(o, ctx, perceivedView))
    .filter(Boolean);

  const allEffectOps = hasCanonicalRule ? [...canonicalOps, ...sanitizedTwistOps] : sanitizedTwistOps;
  const effectsSummary = summarizeOpsInChinese(allEffectOps, perceivedView);

  return {
    coreOps: hasCanonicalRule ? canonicalOps : [],
    twistOps: sanitizedTwistOps,
    followUpMemorial: followUpMemorial
      ? validateAndSanitizeMemorial(followUpMemorial, perceivedView, 'edict_chain')
      : null,
    outcome: {
      decreeText: cleanText,
      outcomeTier: tier,
      headline,
      narrative,
      effectsSummary: effectsSummary.length ? effectsSummary : ['诏旨已入六科销号备查'],
      courtReaction,
      source: 'offline_synthesizer',
    },
    source: 'offline_synthesizer',
  };
}

/**
 * Open-Ended Imperial Freeform Edict · AI Mandate-Twist Director (`FREEFORM_EDICT`)
 */
export async function resolveFreeformEdictWithTwist(
  text,
  perceivedView,
  { gameId = 'local', agent, acceptAgent, edictSeq = 0, aiConfig = null } = {}
) {
  const cleanText = String(text || '').trim();
  if (!cleanText) {
    return { coreOps: [], twistOps: [], outcome: null, followUpMemorial: null, source: 'empty' };
  }

  const canonicalOps = interpretFreeformEdictOffline(cleanText, perceivedView);
  const hasCanonicalRule = !(canonicalOps.length === 1 && canonicalOps[0].type === 'QUEUE_EDICT');
  const { tier, rng } = rollMandateOutcomeTier(cleanText, perceivedView, edictSeq);

  if (typeof agent === 'function') {
    try {
      const digest = buildScopedStateDigest(perceivedView, { viewerRole: 'emperor' });
      const ministers = Object.values(perceivedView.courtView?.ministers || {}).map(m => ({
        id: m.id,
        name: m.name,
        officeTitle: m.officeTitle,
        factionId: m.factionId,
        factionName: m.factionName,
      }));
      const consorts = Object.values(perceivedView.haremView?.consorts || {}).map(c => ({
        id: c.id,
        name: c.name,
        title: c.title,
      }));
      const garrisons = Object.values(perceivedView.militaryView?.garrisons || {}).map(g => ({
        id: g.id,
        name: g.name,
        arrearsMonths: g.arrearsMonths,
        supplyDays: g.supplyDays,
      }));

      const system = [
        `你是《天命·山河》的「AI 天命剧作导演」。皇帝亲口下了一道自由圣旨：「${cleanText}」。`,
        `天命骰盘已掷出本次裁决档位：【${tier}】！`,
        '请完全依照该天命档位与当下活生生的明代朝局，即兴演绎一幕跌宕起伏、充满历史细节与意外反差的朝野大戏（纯中文，严禁英文术语），并给出真实安全数值变动 ops 与某位真实大臣/太监/后妃的当场反应台词。',
        '若档位是「意料之外反转」，可顺势生成一道后续连锁密折 followUpMemorial（否则设为 null）。',
        '严格返回纯 JSON（不要 Markdown 代码块）：',
        '{"headline":"8~22字吸睛裁决标题","narrative":"80~220字极具戏剧张力的明代朝野演绎","effectsSummary":["太仓实银 +8.0万两","民心 +6"],"courtReaction":{"speaker":"真实人物姓名","title":"官职","line":"30~80字当场台词"},"ops":[...],"followUpMemorial":null}',
        'ops 仅允许使用以下安全有界指令（禁止造假不存在的ID）：',
        '- APPLY_FISCAL_OUTCOME {treasuryDelta?:-250000..250000, innerTreasuryDelta?:-180000..180000, granaryDelta?:-400000..400000, corruptionDelta?:-12..12, reason}',
        '- APPLY_STRATA_SHOCK {groupId?:"all"|"gentry"|"yeoman"|"merchant"|"military_household"|"vagrant"|"royal_clan", satisfactionDelta?:-18..18, vagrantToYeoman?:-300..300}',
        '- SHIFT_COURT_FACTION {factionId?, powerDelta?:-20..20, ministerId?, loyaltyDelta?:-20..20, prestigeDelta?:-20..20}',
        '- APPLY_HAREM_TWIST {consortId?, favorDelta?:-20..20, healthDelta?:-15..15, clanStipendDelta?:-80000..80000, reason}',
        '- BOOST_GARRISON_MORALE {bonus:1..20}',
        '- SIGN_FRONTIER_TRUCE {}, DREDGE_GRAND_CANAL {}, RESETTLE_VAGRANTS {}, TIGHTEN_AUDIT_SWEEP {}',
      ].join('\n');

      const response = await invokeAgentWithTimeout(
        agent,
        buildLogicCallArgs({
          id: `${gameId}:mandate-twist-director`,
          system,
          prompt: JSON.stringify({
            emperorDecree: cleanText,
            outcomeTier: tier,
            digest,
            ministers,
            consorts,
            garrisons,
            matchedCoreOps: hasCanonicalRule ? canonicalOps : [],
          }),
          aiConfig: aiConfig || perceivedView?.emperorView?.aiConfig,
        }),
        45000
      );
      const parsed = extractJsonObject(response?.text);
      if (
        parsed &&
        typeof parsed.headline === 'string' &&
        parsed.headline.trim().length >= 4 &&
        typeof parsed.narrative === 'string' &&
        parsed.narrative.trim().length >= 16
      ) {
        acceptAgent?.(response);
        const coreTypes = new Set(hasCanonicalRule ? canonicalOps.map(o => o.type) : []);
        const rawTwistOps = sanitizeAiOps(parsed.ops || [], perceivedView).filter(
          o => !coreTypes.has(o.type)
        );
        const followUpMemorial = parsed.followUpMemorial
          ? validateAndSanitizeMemorial(parsed.followUpMemorial, perceivedView, 'llm_chain')
          : null;
        const effectsSummary =
          Array.isArray(parsed.effectsSummary) && parsed.effectsSummary.length > 0
            ? parsed.effectsSummary.map(s => String(s).trim()).filter(Boolean).slice(0, 6)
            : summarizeOpsInChinese(
                [...(hasCanonicalRule ? canonicalOps : []), ...rawTwistOps],
                perceivedView
              );

        return {
          coreOps: hasCanonicalRule ? canonicalOps : [],
          twistOps: rawTwistOps,
          followUpMemorial,
          outcome: {
            decreeText: cleanText,
            outcomeTier: tier,
            headline: parsed.headline.trim().slice(0, 80),
            narrative: parsed.narrative.trim().slice(0, 580),
            effectsSummary: effectsSummary.length ? effectsSummary : ['朝野闻风震动'],
            courtReaction: parsed.courtReaction || null,
            source: 'llm',
          },
          source: 'llm',
        };
      }
    } catch {
      // Fall through cleanly to offline classical mandate-twist synthesizer
    }
  }

  return synthesizeOfflineFreeformOutcome(cleanText, perceivedView, {
    tier,
    rng,
    hasCanonicalRule,
    canonicalOps,
  });
}

/**
 * Deterministic Offline Draw from the 24-card Emergent Twist Deck
 */
export function drawOfflineEmergentMemorial(perceivedView, { seenTwistIds = [] } = {}) {
  const seed = perceivedView?.meta?.seed ?? 20261225;
  const turn = perceivedView?.meta?.turn ?? 1;
  const rng = new SeededRng(seed).fork(`monthly_twist:t${turn}`);
  const ctx = buildDynastyContext(perceivedView, rng);

  const pendingIds = new Set((perceivedView.courtView?.pendingMemorials || []).map(m => m.templateId));
  const seenSet = new Set(seenTwistIds || []);
  const deck = EMERGENT_TWIST_DECK.memorialTwists || [];

  let pool = deck.filter(t => !pendingIds.has(t.id) && !seenSet.has(t.id));
  if (pool.length === 0) {
    pool = deck.filter(t => !pendingIds.has(t.id));
  }
  if (pool.length === 0) pool = [...deck];

  const isWinter = perceivedView.calendar?.season === '冬';
  const seaOpen = perceivedView.diplomacyView?.seaBanPolicy === 'licensed_trade';
  const corrP = perceivedView.fiscalView?.corruptionPerceived;
  const highCorr = corrP ? (corrP.low + corrP.high) / 2 >= 52 : false;
  const psiP = perceivedView.strataView?.psiEstimate;
  const highPsi = psiP ? (psiP.low + psiP.high) / 2 >= 52 : false;
  const frontierTense = Object.values(perceivedView.militaryView?.garrisons || {}).some(
    g => g.arrearsMonths >= 2 || g.supplyDays < 35
  );

  const weighted = pool.map(tpl => {
    let w = tpl.weight || 70;
    const tags = tpl.tags || [];
    if (isWinter && tags.includes('winter')) w += 55;
    if (seaOpen && tags.includes('sea_open')) w += 40;
    if (highCorr && tags.includes('high_corruption')) w += 30;
    if (highPsi && tags.includes('high_psi')) w += 35;
    if (frontierTense && tags.includes('frontier')) w += 30;
    return { tpl, w };
  });

  const totalW = weighted.reduce((s, item) => s + item.w, 0);
  let ticket = rng.nextFloat() * totalW;
  let chosen = weighted[0].tpl;
  for (const item of weighted) {
    ticket -= item.w;
    if (ticket <= 0) {
      chosen = item.tpl;
      break;
    }
  }

  const officeHolderId = perceivedView.courtView?.offices?.[chosen.authorOffice] || null;
  const authorObj = officeHolderId ? perceivedView.courtView?.ministers?.[officeHolderId] : null;
  const authorName = authorObj
    ? `${authorObj.officeTitle}·${authorObj.name}`
    : chosen.fallbackAuthorName || '通政司急递';

  const options = (chosen.options || []).map((opt, idx) => ({
    id: opt.id || `tw_opt_${idx + 1}`,
    label: interpolateTemplateText(opt.label, ctx),
    rescriptText: interpolateTemplateText(opt.rescriptText, ctx),
    ops: (opt.ops || []).map(o => resolveOpPlaceholders(o, ctx, perceivedView)).filter(Boolean),
  }));

  const memorial = {
    id: `mem_t${turn}_${chosen.id}`,
    templateId: chosen.id,
    category: chosen.category || 'emergent_twist',
    authorId: authorObj?.id || null,
    authorName,
    urgency: chosen.urgency || 'high',
    title: interpolateTemplateText(chosen.title, ctx),
    excerpt: interpolateTemplateText(chosen.excerpt, ctx),
    cabinetDraft: interpolateTemplateText(chosen.cabinetDraft, ctx),
    secretWhisper: interpolateTemplateText(chosen.secretWhisper, ctx),
    emergent: true,
    source: 'offline_deck',
    options,
  };

  return { memorial, twistId: chosen.id, source: 'offline_deck' };
}

/**
 * AI Monthly Drama Director (LLM first -> strictly validated -> seamless fallback to 24-card deck)
 */
export async function generateEmergentMonthlyMemorial(
  settledPerceivedView,
  turnEvents = [],
  { gameId = 'local', agent, acceptAgent, seenTwistIds = [], aiConfig = null } = {}
) {
  if (typeof agent === 'function') {
    try {
      const digest = buildScopedStateDigest(settledPerceivedView, { viewerRole: 'emperor' });
      const ministers = Object.values(settledPerceivedView.courtView?.ministers || {}).map(m => ({
        id: m.id,
        name: m.name,
        officeTitle: m.officeTitle,
        factionId: m.factionId,
        factionName: m.factionName,
      }));
      const consorts = Object.values(settledPerceivedView.haremView?.consorts || {}).map(c => ({
        id: c.id,
        name: c.name,
        title: c.title,
      }));
      const recentEventTypes = turnEvents.slice(-8).map(e => e.type);

      const system = [
        '你是《天命·山河》月度风云剧作导演。请根据当前王朝的真实局势与人物，即兴创作 1 道绝不重样、充满明代历史张力与意外反差的突发奇遇/宫闱/朝堂暗流奏折！',
        '严禁出现任何英文术语。提供 2~3 个鲜明取舍的朱批选项（附安全有界 ops）和 1 条辛辣的厂卫密夹签 secretWhisper。',
        '严格返回纯 JSON（不要 Markdown）：',
        '{"title":"《...疏》","authorId":"真实大臣id或null","authorName":"官职·姓名","urgency":"urgent|high|normal","excerpt":"80~180字古雅奏疏正文","cabinetDraft":"内阁票拟意见","secretWhisper":"厂卫密夹签辛辣内幕","options":[{"id":"opt1","label":"朱批：...","rescriptText":"...钦此。","ops":[{"type":"APPLY_FISCAL_OUTCOME","treasuryDelta":90000,"reason":"..."}]}]}',
        'ops 仅限：APPLY_FISCAL_OUTCOME, APPLY_STRATA_SHOCK, SHIFT_COURT_FACTION, APPLY_HAREM_TWIST, BOOST_GARRISON_MORALE, DREDGE_GRAND_CANAL, SIGN_FRONTIER_TRUCE, RESETTLE_VAGRANTS, SET_SEA_BAN_POLICY, QUEUE_EDICT。',
      ].join('\n');

      const response = await invokeAgentWithTimeout(
        agent,
        buildLogicCallArgs({
          id: `${gameId}:monthly-drama-director`,
          system,
          prompt: JSON.stringify({
            digest,
            ministers,
            consorts,
            recentEventTypes,
            avoidRepeatingTitles: (settledPerceivedView.courtView?.pendingMemorials || []).map(m => m.title),
          }),
          aiConfig: aiConfig || settledPerceivedView?.emperorView?.aiConfig,
        }),
        45000
      );
      const parsed = extractJsonObject(response?.text);
      const clean = validateAndSanitizeMemorial(parsed, settledPerceivedView, 'llm');
      if (clean) {
        acceptAgent?.(response);
        return { memorial: clean, twistId: clean.templateId, source: 'llm' };
      }
    } catch {
      // Fall through silently to deterministic 24-card deck
    }
  }

  return drawOfflineEmergentMemorial(settledPerceivedView, { seenTwistIds });
}

/**
 * Deterministic Monthly Macro Realm Pulse Simulation (`simulateMonthlyRealmPulse`)
 * Runs on every `END_MONTH` so each passing month genuinely simulates agricultural, commercial,
 * frontier, scholarly, diplomatic, and court developments across the empire.
 */
export function simulateMonthlyRealmPulse(beforePerceivedView, settledPerceivedView, turnEvents = []) {
  const cal = settledPerceivedView?.calendar || {};
  const month = Number(cal.month || 1);
  const season = String(cal.season || '春');
  const seed = settledPerceivedView?.meta?.seed ?? 20261225;
  const turn = settledPerceivedView?.meta?.turn ?? 1;
  const rng = new SeededRng(seed).fork(`monthly-pulse:t${turn}:m${month}`);
  const dynasty = cal.dynastyName || '大明';
  const seaOpen = settledPerceivedView?.diplomacyView?.seaBanPolicy === 'licensed_trade';
  const garrisons = Object.values(settledPerceivedView?.militaryView?.garrisons || {});
  const worstG = garrisons.sort((a, b) => (a.morale ?? 50) - (b.morale ?? 50))[0] || null;

  const pool = [
    {
      id: 'pulse_jiangnan_silk',
      category: '江南商贸',
      seasons: ['春', '夏', '秋', '冬'],
      title: '苏杭机户丝绸大销，钞关商税骤增',
      summary: `本月苏松杭嘉湖织造兴旺，商船络绎北上通州，沿途钞关实征商税较常月大增，东南商帮市气一振。`,
      effectText: '太仓库银 +5.5万两 · 商帮民意 +4',
      ops: [
        { type: 'APPLY_FISCAL_OUTCOME', treasuryDelta: 55000, reason: '苏杭丝绸旺销增收钞关税银' },
        { type: 'APPLY_STRATA_SHOCK', groupId: 'merchant', satisfactionDelta: 4 },
      ],
    },
    {
      id: 'pulse_huguang_harvest',
      category: '农桑丰稔',
      seasons: ['夏', '秋'],
      title: '湖广早稻丰收，漕运粮船连樯北抵',
      summary: `「湖广熟，天下足。」本月两湖风调雨顺、早稻归仓，京师与运河沿线米价小幅回落，自耕农与流民稍得喘息。`,
      effectText: '粮仓存粮 +18万石 · 自耕农 +4 · 流民 +3',
      ops: [
        { type: 'APPLY_FISCAL_OUTCOME', granaryDelta: 180000, reason: '湖广丰收增调漕粮入仓' },
        { type: 'APPLY_STRATA_SHOCK', groupId: 'yeoman', satisfactionDelta: 4 },
        { type: 'APPLY_STRATA_SHOCK', groupId: 'vagrant', satisfactionDelta: 3 },
      ],
    },
    {
      id: 'pulse_shaanxi_drought',
      category: '地方灾祥',
      seasons: ['春', '夏', '冬'],
      title: '关中陕北旱寒交加，州县急请平粜赈粮',
      summary: `本月延安、凤翔一带雨雪稀少，冬麦返青艰难，乡间粮价暗涨，地方府县紧急开仓平粜以防饥民南流。`,
      effectText: '粮仓存粮 -10万石 · 流民民意 -4 · 圣望 +1',
      ops: [
        { type: 'APPLY_FISCAL_OUTCOME', granaryDelta: -100000, reason: '陕北关中开仓平粜赈荒' },
        { type: 'APPLY_STRATA_SHOCK', groupId: 'vagrant', satisfactionDelta: -4 },
        { type: 'APPLY_EMPEROR_DELTA', prestigeDelta: 1, reason: '州县及时平粜安民' },
      ],
    },
    {
      id: 'pulse_frontier_horse_market',
      category: '边关互市',
      seasons: ['春', '秋', '冬'],
      title: '宣大边关茶马互市通畅，军屯稍见起色',
      summary: `本月边镇哨探未见大股敌骑南下，茶马互市与沿边军屯运转如常，${worstG ? worstG.name : '各边镇'}士卒领得冬夏衣料与加菜钱，军心微振。`,
      effectText: '太仓库银 +3.5万两 · 三军军心 +4 · 军户 +3',
      ops: [
        { type: 'APPLY_FISCAL_OUTCOME', treasuryDelta: 35000, reason: '边关茶马互市抽分银两' },
        { type: 'BOOST_GARRISON_MORALE', bonus: 4 },
        { type: 'APPLY_STRATA_SHOCK', groupId: 'military', satisfactionDelta: 3 },
      ],
    },
    {
      id: 'pulse_yellow_river_dike',
      category: '河工水利',
      seasons: ['夏', '秋'],
      title: '黄河徐淮段汛涨渗水，工部连夜抢筑埽坝',
      summary: `本月伏秋大汛将至，总河衙门急调银料抢筑徐淮堤防，虽耗去一笔河工款项，却保住了运河漕道免遭决口之患。`,
      effectText: '太仓库银 -4.5万两 · 自耕农 +3 · 帝王圣望 +2',
      ops: [
        { type: 'APPLY_FISCAL_OUTCOME', treasuryDelta: -45000, reason: '工部拨银抢修徐淮黄河堤防' },
        { type: 'APPLY_STRATA_SHOCK', groupId: 'yeoman', satisfactionDelta: 3 },
        { type: 'APPLY_EMPEROR_DELTA', prestigeDelta: 2, reason: '河防稳固漕道无虞' },
      ],
    },
    {
      id: 'pulse_maritime_silver',
      category: seaOpen ? '海外商舶' : '海禁缉私',
      seasons: ['春', '夏', '秋', '冬'],
      title: seaOpen
        ? '月港洋船满载番银抵岸，市舶关税丰盈'
        : '东南海防查获私贩番货，充入内帑库藏',
      summary: seaOpen
        ? `本月南洋与吕宋商船趁季风入港，以生丝瓷器换回大批美洲白银，市舶司按例抽分，国库与商民皆受其利。`
        : `海禁之下东南沿海仍有豪强私通番舶，水师本月截获两艘走私货船，查没白银与香料悉数折银解京。`,
      effectText: seaOpen ? '太仓库银 +7.5万两 · 商帮 +4' : '内帑私银 +5.0万两 · 贪腐 -1',
      ops: seaOpen
        ? [
            { type: 'APPLY_FISCAL_OUTCOME', treasuryDelta: 75000, reason: '市舶司征收海外商舶白银关税' },
            { type: 'APPLY_STRATA_SHOCK', groupId: 'merchant', satisfactionDelta: 4 },
          ]
        : [
            { type: 'APPLY_FISCAL_OUTCOME', innerTreasuryDelta: 50000, corruptionDelta: -1, reason: '东南缉私充实内帑' },
          ],
    },
    {
      id: 'pulse_academy_shuyuan',
      category: '文教士林',
      seasons: ['春', '秋', '冬'],
      title: '各地书院传颂新朝政声，士林清议渐趋平和',
      summary: `本月南北两直隶与江南书院士子聚议时政，刊刻经世实学文集，朝野对${dynasty}中兴气象多有赞许。`,
      effectText: '士绅民意 +4 · 帝王圣望 +2 · 圣学文采 +1',
      ops: [
        { type: 'APPLY_STRATA_SHOCK', groupId: 'gentry', satisfactionDelta: 4 },
        { type: 'APPLY_EMPEROR_DELTA', prestigeDelta: 2, talentKey: 'learning', talentDelta: 1, reason: '书院清议赞颂新政气象' },
      ],
    },
    {
      id: 'pulse_winter_snow_relief',
      category: '京畿民生',
      seasons: ['冬', '春'],
      title: '京师设粥厂济寒，顺天府市井安靖',
      summary: `本月京畿寒气逼人，五城兵马司依例增设暖棚粥厂，耗用官仓米粮却稳住了京城民心，街头盗警大减。`,
      effectText: '粮仓存粮 -6万石 · 流民 +5 · 圣望 +2',
      ops: [
        { type: 'APPLY_FISCAL_OUTCOME', granaryDelta: -60000, reason: '京师五城设粥厂赈济寒民' },
        { type: 'APPLY_STRATA_SHOCK', groupId: 'vagrant', satisfactionDelta: 5 },
        { type: 'APPLY_EMPEROR_DELTA', prestigeDelta: 2, reason: '京畿设粥济寒民心感戴' },
      ],
    },
    {
      id: 'pulse_frontier_skirmish',
      category: '边塞风云',
      seasons: ['春', '秋', '冬'],
      title: '塞外游骑小股袭扰屯堡，边军凭坚击退',
      summary: `本月${worstG ? worstG.name : '北疆边镇'}外围遭遇小股敌骑掠马，幸赖墩台烽火及时示警、守军以火铳击退，然粮械耗费颇多。`,
      effectText: '太仓库银 -3.0万两 · 三军军心 +3 · 军户 +2',
      ops: [
        { type: 'APPLY_FISCAL_OUTCOME', treasuryDelta: -30000, reason: '补发边镇迎击游骑赏银药弹' },
        { type: 'BOOST_GARRISON_MORALE', bonus: 3 },
        { type: 'APPLY_STRATA_SHOCK', groupId: 'military', satisfactionDelta: 2 },
      ],
    },
    {
      id: 'pulse_clan_donation',
      category: '宗室动向',
      seasons: ['春', '夏', '秋', '冬'],
      title: '亲藩宗室感怀国艰，自愿输银助饷',
      summary: `本月数位远支亲王与京中勋戚见圣上勤政节俭，联名具表捐献庄田租银助充国用，宗室观感亦随之一稳。`,
      effectText: '内帑私银 +4.0万两 · 宗室民意 +3 · 圣望 +1',
      ops: [
        { type: 'APPLY_FISCAL_OUTCOME', innerTreasuryDelta: 40000, reason: '宗室勋戚助饷献银' },
        { type: 'APPLY_STRATA_SHOCK', groupId: 'clan', satisfactionDelta: 3 },
        { type: 'APPLY_EMPEROR_DELTA', prestigeDelta: 1, reason: '宗室感德助饷' },
      ],
    },
  ];

  const seasonal = pool.filter(item => item.seasons.includes(season));
  const picked = rng.pick(seasonal.length > 0 ? seasonal : pool);
  return {
    id: picked.id,
    category: picked.category,
    title: picked.title,
    summary: picked.summary,
    effectText: picked.effectText,
    ops: picked.ops,
  };
}

/**
 * Builds the Comprehensive Month-End《大明月度大朝结报》Gazette Summary (100% Chinese, zero English jargon)
 */
export function buildMonthlyGazette(
  settledPerceivedView,
  turnEvents = [],
  { beforePerceivedView = null, emergentMemorial = null, realmPulse = null, source = 'offline_deck' } = {}
) {
  const cal = settledPerceivedView.calendar || {};
  const lastEntry = settledPerceivedView.chronicleView?.entries?.at(-1);
  const eraLabel = lastEntry?.eraLabel || `${cal.eraName}${cal.eraYear}年${cal.month}月`;

  const calcMorale = view => {
    const est = view?.strataView?.psiEstimate || { low: 45, high: 55 };
    return Math.max(0, Math.min(100, 100 - Math.round((est.low + est.high) / 2)));
  };
  const calcArmyAvg = view => {
    const gs = Object.values(view?.militaryView?.garrisons || {});
    if (gs.length === 0) return 55;
    return Math.round(gs.reduce((acc, g) => acc + (g.morale ?? 55), 0) / gs.length);
  };

  const realmMorale = calcMorale(settledPerceivedView);
  const prevMorale = beforePerceivedView ? calcMorale(beforePerceivedView) : realmMorale;
  const moraleDiff = realmMorale - prevMorale;

  const treasuryNow = settledPerceivedView.fiscalView?.treasuryReported ?? 0;
  const treasuryPrev = beforePerceivedView?.fiscalView?.treasuryReported ?? treasuryNow;
  const treasuryDiff = treasuryNow - treasuryPrev;

  const granaryNow = settledPerceivedView.fiscalView?.granaryReported ?? 0;
  const granaryPrev = beforePerceivedView?.fiscalView?.granaryReported ?? granaryNow;
  const granaryDiff = granaryNow - granaryPrev;

  const innerNow = settledPerceivedView.fiscalView?.innerTreasury ?? 0;
  const innerPrev = beforePerceivedView?.fiscalView?.innerTreasury ?? innerNow;
  const innerDiff = innerNow - innerPrev;

  const arrears = settledPerceivedView.fiscalView?.arrearsReported ?? 0;

  const armyAvg = calcArmyAvg(settledPerceivedView);
  const prevArmyAvg = beforePerceivedView ? calcArmyAvg(beforePerceivedView) : armyAvg;
  const armyDiff = armyAvg - prevArmyAvg;

  const empNow = settledPerceivedView.emperorView || {};
  const empPrev = beforePerceivedView?.emperorView || empNow;
  const healthNow = empNow.health ?? 85;
  const healthDiff = healthNow - (empPrev.health ?? healthNow);
  const energyNow = empNow.energy ?? 6;
  const maxEnergyNow = empNow.maxEnergy ?? 6;

  const pendingNow = settledPerceivedView.courtView?.pendingMemorials?.length ?? 0;
  const pendingPrev = beforePerceivedView?.courtView?.pendingMemorials?.length ?? 0;
  const newMemorialCount = Math.max(0, pendingNow - pendingPrev);

  const fmtSigned = (n, unit = '', decimals = 0) => {
    const val = decimals > 0 ? Number(n).toFixed(decimals) : Math.round(n);
    if (Number(val) > 0) return `+${val}${unit}`;
    if (Number(val) < 0) return `${val}${unit}`;
    return `持平`;
  };

  const kpis = [
    {
      label: '太仓库银',
      value: `${(treasuryNow / 10000).toFixed(1)}万两`,
      delta: fmtSigned(treasuryDiff / 10000, '万两', 1),
      tone: treasuryDiff > 0 ? 'good' : treasuryDiff < -50000 ? 'bad' : treasuryDiff < 0 ? 'warn' : 'neutral',
    },
    {
      label: '官仓存粮',
      value: `${Math.round(granaryNow / 10000)}万石`,
      delta: fmtSigned(granaryDiff / 10000, '万石', 0),
      tone: granaryDiff > 0 ? 'good' : granaryDiff < -100000 ? 'bad' : granaryDiff < 0 ? 'warn' : 'neutral',
    },
    {
      label: '四海民心',
      value: `${realmMorale}`,
      delta: fmtSigned(moraleDiff, ''),
      tone: moraleDiff > 0 ? 'good' : moraleDiff < 0 ? 'bad' : realmMorale < 45 ? 'warn' : 'neutral',
    },
    {
      label: '三军军心',
      value: `${armyAvg}`,
      delta: fmtSigned(armyDiff, ''),
      tone: armyDiff > 0 ? 'good' : armyDiff < 0 ? 'bad' : armyAvg < 45 ? 'warn' : 'neutral',
    },
    {
      label: '龙体安康',
      value: `${healthNow}`,
      delta: `精力 ${energyNow}/${maxEnergyNow}`,
      tone: healthDiff < -4 || healthNow < 55 ? 'bad' : healthDiff > 0 ? 'good' : 'neutral',
    },
    {
      label: '御案章奏',
      value: `${pendingNow} 折`,
      delta: newMemorialCount > 0 ? `新呈 +${newMemorialCount} 折` : '待圣裁',
      tone: pendingNow >= 5 ? 'warn' : 'neutral',
    },
  ];

  // 1. Fiscal & Policy Tech Tree Section
  const fiscalItems = [];
  const revEvt = turnEvents.find(e => e.type === 'MONTHLY_REVENUE_COLLECTED');
  const expEvt = turnEvents.find(e => e.type === 'MONTHLY_EXPENDITURE_SETTLED');
  if (revEvt || expEvt) {
    const netIn = ((revEvt?.payload?.netSilver || 0) / 10000).toFixed(1);
    const totalOut = ((expEvt?.payload?.totalBill || 0) / 10000).toFixed(1);
    const unpaid = expEvt?.payload?.unpaid || 0;
    fiscalItems.push(
      unpaid > 0
        ? `本月赋税实收 ${netIn}万两，岁出 ${totalOut}万两，新添欠饷 ${(unpaid / 10000).toFixed(1)}万两（累计积欠 ${(arrears / 10000).toFixed(1)}万两）`
        : `本月赋税实收 ${netIn}万两，足额支应岁出 ${totalOut}万两，库银收支安稳`
    );
  } else {
    fiscalItems.push(`太仓库银 ${(treasuryNow / 10000).toFixed(1)}万两 · 累计欠饷 ${(arrears / 10000).toFixed(1)}万两`);
  }
  if (Math.abs(innerDiff) >= 1000) {
    fiscalItems.push(`皇帝内帑本月变动 ${fmtSigned(innerDiff / 10000, '万两', 1)}，现存 ${(innerNow / 10000).toFixed(1)}万两`);
  }
  const worldTradeEvts = turnEvents.filter(e => e.type === 'WORLD_TRADE_PROFIT');
  if (worldTradeEvts.length > 0) {
    const sumSilver = worldTradeEvts.reduce((s, e) => s + Number(e.payload?.silver || e.payload?.treasuryDelta || 0), 0);
    fiscalItems.push(
      sumSilver > 0
        ? `海外邦交与商贸航线本月汇入关税红利 ${(sumSilver / 10000).toFixed(1)}万两`
        : `海外海贸商队按月返航结账，东南市舶活跃`
    );
  }
  for (const evt of turnEvents.filter(e => e.type === 'REFORM_COMPLETED')) {
    fiscalItems.push(`【国策大成】《${evt.payload?.reformName || '新政'}》功成定鼎，永著祖制！`);
  }
  const activeReforms = Object.values(settledPerceivedView.fiscalView?.reforms || {}).filter(r => r.status === 'active');
  if (activeReforms.length > 0) {
    fiscalItems.push(
      `正在推行新政：${activeReforms.slice(0, 2).map(r => `《${r.name}》（余 ${r.remainingMonths ?? 1} 月）`).join('、')}`
    );
  }

  // 2. Realm & Six Strata Section
  const realmItems = [];
  if (realmPulse) {
    realmItems.push(`【${realmPulse.category}】${realmPulse.title}（${realmPulse.effectText}）`);
  }
  const STRATA_LABELS = {
    gentry: '乡绅士林',
    yeoman: '自耕农',
    merchant: '商贾市舶',
    military_household: '军户将士',
    vagrant: '流民饥众',
    royal_clan: '宗室亲藩',
  };
  const groupsNow = settledPerceivedView.strataView?.groups || {};
  const groupsPrev = beforePerceivedView?.strataView?.groups || {};
  const strataShifts = Object.entries(groupsNow)
    .map(([id, g]) => ({
      name: g?.name || STRATA_LABELS[id] || id,
      val: Math.round(g?.satisfaction ?? 50),
      diff: Math.round((g?.satisfaction ?? 50) - (groupsPrev[id]?.satisfaction ?? g?.satisfaction ?? 50)),
    }))
    .sort((a, b) => Math.abs(b.diff) - Math.abs(a.diff));
  const movedStrata = strataShifts.filter(s => s.diff !== 0).slice(0, 3);
  if (movedStrata.length > 0) {
    realmItems.push(
      `六阶民意消长：${movedStrata.map(s => `${s.name} ${s.val}（${fmtSigned(s.diff)}）`).join(' · ')}`
    );
  } else {
    const lowest = [...strataShifts].sort((a, b) => a.val - b.val)[0];
    if (lowest) {
      realmItems.push(`天下六阶尚称平稳，唯「${lowest.name}」满意度偏低（${lowest.val}），宜多加体恤`);
    }
  }
  if (turnEvents.some(e => e.type === 'DYNASTIC_STRESS_CRITICAL')) {
    realmItems.push('【社稷警讯】民间怨气逼近临界线，流民聚啸风险剧增，亟须轻徭赈恤！');
  }

  // 3. Military & Foreign Diplomacy Section
  const militaryItems = [];
  for (const evt of turnEvents) {
    const p = evt.payload || {};
    if (evt.type === 'GARRISON_MUTINY_ERUPTED') {
      militaryItems.push(`【边镇哗变】${p.garrisonName || '边关守军'}久欠月饷爆发军变，三军震动！`);
    } else if (evt.type === 'FRONTIER_RAID_SIGNALED') {
      militaryItems.push(`【边塞烽火】${p.polityName || '关外敌骑'}游骑叩关犯边，诸镇戒备！`);
    } else if (evt.type === 'TRIBUTE_ENVOY_ARRIVED') {
      militaryItems.push(`【万国来朝】${p.polityName || '远邦使节'}遣使献表朝贡，礼部已妥善款待！`);
    }
  }
  const garrisons = Object.values(settledPerceivedView.militaryView?.garrisons || {});
  if (garrisons.length > 0) {
    const worstG = [...garrisons].sort((a, b) => (a.supplyDays ?? 60) - (b.supplyDays ?? 60) || (a.morale ?? 50) - (b.morale ?? 50))[0];
    militaryItems.push(
      `战区最急：${worstG.name} 存粮 ${worstG.supplyDays} 日、军心 ${worstG.morale}、敌压 ${worstG.enemyPressure ?? 0}`
    );
  }
  const worldRegions = Object.values(settledPerceivedView.diplomacyView?.worldRegions || {});
  const exploredCount = worldRegions.filter(r => r.discovered || r.stance === 'vassal' || r.stance === 'allied').length;
  const vassalCount = worldRegions.filter(r => r.stance === 'vassal' || r.stance === 'tributary').length;
  if (worldRegions.length > 0) {
    militaryItems.push(`坤舆邦交：已探明海外地域 ${exploredCount}/${worldRegions.length} 处 · 藩属/朝贡邦国 ${vassalCount} 处`);
  }

  // 4. Court Bureaucracy & Jinyiwei Shadow Web Section
  const courtItems = [];
  for (const evt of turnEvents) {
    const p = evt.payload || {};
    if (evt.type === 'MINISTER_INTRIGUE_ERUPTED') {
      courtItems.push(`【朝堂暗流】${p.ministerName || '重臣'}暗结${p.factionName || '党羽'}串联攻讦，党争升温！`);
    } else if (evt.type === 'HOOK_ACQUIRED') {
      courtItems.push(`【锦衣卫密报】北镇抚司查获${p.targetMinisterName || '官员'}私弊实据，秘档已呈！`);
    } else if (evt.type === 'EDICT_EXECUTED') {
      courtItems.push(`【政令落实】前月颁行圣旨已由六科督办落案`);
    } else if (evt.type === 'DELEGATE_GOVERNANCE_REPORT') {
      courtItems.push(
        `【${p.roleLabel || '首辅'}代政】${p.delegateName || '重臣'}代行批红（累计委政第 ${p.delegatedMonths || 1} 月，代决常折 ${p.resolvedCount || 0} 份，其党羽权势渐增）`
      );
    }
  }
  const factions = Object.values(settledPerceivedView.courtView?.factions || {});
  if (factions.length > 0) {
    const sortedF = [...factions].sort((a, b) => (b.power ?? 0) - (a.power ?? 0));
    const topF = sortedF[0];
    const secondF = sortedF[1];
    courtItems.push(
      secondF
        ? `朝堂派系格局：${topF.name}权势最盛（权重 ${topF.power}），次为${secondF.name}（${secondF.power}）`
        : `当前朝堂权势最盛派系：${topF.name}（权重 ${topF.power}）`
    );
  }
  const activeThreads = (empNow.foreshadowThreads || []).filter(t => !t.resolved);
  if (activeThreads.length > 0) {
    courtItems.push(`暗线伏笔发酵中（${activeThreads.length} 条）：「${activeThreads[0].title}」`);
  }
  if (newMemorialCount > 0 || pendingNow > 0) {
    courtItems.push(`本月六部与地方新呈奏折已置御案，现共 ${pendingNow} 折待陛下批红`);
  }

  // 5. Harem & Emperor's Daily Life Section
  const palaceItems = [];
  for (const evt of turnEvents) {
    const p = evt.payload || {};
    if (evt.type === 'HEIR_BORN') {
      palaceItems.push(`【天家大喜】后宫喜诞皇嗣${p.heirName ? `「${p.heirName}」` : ''}，六宫同庆！`);
    } else if (evt.type === 'HAREM_RIVALRY_EVENT') {
      palaceItems.push(`【六宫风波】${p.summary || '后宫妃嫔争宠生隙，内廷传言微起'}`);
    } else if (evt.type === 'HAREM_CLAN_RESENTMENT') {
      palaceItems.push(`【外戚动向】${p.summary || '外戚宗族因后宫位分变动心生怨望'}`);
    }
  }
  const consorts = Object.values(settledPerceivedView.haremView?.consorts || {});
  const pregnantList = consorts.filter(c => (c.pregnancyMonths || 0) > 0);
  if (pregnantList.length > 0) {
    palaceItems.push(
      `六宫孕喜：${pregnantList.map(c => `${c.name}（已怀胎 ${c.pregnancyMonths} 月）`).join('、')}`
    );
  }
  const heirs = settledPerceivedView.haremView?.heirs || [];
  palaceItems.push(
    `六宫现存妃嫔 ${consorts.length} 位、皇嗣 ${heirs.length} 位；圣躬龙体 ${healthNow}、劳心 ${empNow.stress ?? 10}，新月精力已复满至 ${energyNow}/${maxEnergyNow}`
  );

  const sections = [
    {
      id: 'fiscal',
      icon: '💰',
      title: '户部钱粮与新政',
      badge: treasuryDiff >= 0 ? '收支稳健' : '国库吃紧',
      items: fiscalItems.slice(0, 4),
    },
    {
      id: 'realm',
      icon: '🌾',
      title: '天下百姓与灾祥',
      badge: `民心 ${realmMorale}`,
      items: realmItems.slice(0, 4),
    },
    {
      id: 'military',
      icon: '⚔️',
      title: '兵部战事与邦交',
      badge: `军心 ${armyAvg}`,
      items: militaryItems.slice(0, 4),
    },
    {
      id: 'court',
      icon: '🏛️',
      title: '朝堂人事与厂卫',
      badge: `待批 ${pendingNow} 折`,
      items: courtItems.slice(0, 4),
    },
    {
      id: 'palace',
      icon: '🏮',
      title: '后宫玉牒与起居',
      badge: `龙体 ${healthNow}`,
      items: palaceItems.slice(0, 4),
    },
  ];

  // Legacy flat bullets preserved cleanly for backward compatibility & tests
  const bullets = [
    fiscalItems[0],
    realmItems[0],
    militaryItems[0],
    courtItems[0],
    palaceItems[0],
  ].filter(Boolean);

  let mandateStatus = '危局待挽';
  if (realmMorale >= 65 && arrears === 0) mandateStatus = '中兴气象';
  else if (realmMorale >= 52 && arrears <= 250000) mandateStatus = '局势渐稳';
  else if (realmMorale <= 30 || turnEvents.some(e => e.type === 'GARRISON_MUTINY_ERUPTED')) mandateStatus = '危机四伏';

  const hasMutiny = turnEvents.some(e => e.type === 'GARRISON_MUTINY_ERUPTED');
  const hasReformDone = turnEvents.some(e => e.type === 'REFORM_COMPLETED');
  const hasHeirBorn = turnEvents.some(e => e.type === 'HEIR_BORN');
  const hasIntrigue = turnEvents.some(e => e.type === 'MINISTER_INTRIGUE_ERUPTED');

  let headline;
  if (hasMutiny) headline = `${cal.dynastyName}月报：边镇哗变震动京师，朝野急盼圣裁！`;
  else if (hasHeirBorn) headline = `${cal.dynastyName}月报：六宫喜诞皇嗣，紫禁同庆国本弥坚！`;
  else if (hasReformDone) headline = `${cal.dynastyName}月报：国策新政大成，中兴气象初显！`;
  else if (hasIntrigue) headline = `${cal.dynastyName}月报：党争暗流骤起，急奏新呈御案！`;
  else if (arrears === 0) headline = `${cal.dynastyName}月报：太仓宿逋一清，四境军民渐安`;
  else headline = `${cal.dynastyName}月报：${eraLabel}月终结报毕功，天下万象新呈`;

  const twistSummary = emergentMemorial
    ? `【本月突发急奏】${emergentMemorial.title} 已置顶呈上御案，请陛下速往批红！`
    : '本月宫府运转如常，请审阅御案新折并筹划下月方略。';

  return {
    eraLabel,
    headline,
    twistSummary,
    bullets,
    kpis,
    realmPulse: realmPulse
      ? {
          category: realmPulse.category,
          title: realmPulse.title,
          summary: realmPulse.summary,
          effectText: realmPulse.effectText,
        }
      : null,
    sections,
    mandateStatus,
    emergentTitle: emergentMemorial?.title || null,
    source,
  };
}

/**
 * Active Incognito Patrol / Random Encounter Generator (`TRIGGER_RANDOM_ENCOUNTER`)
 */
export async function generateRandomEncounter(
  perceivedView,
  { focus = 'any', seenIds = [], encounterIndex = 0, gameId = 'local', agent, acceptAgent, aiConfig = null } = {}
) {
  const seed = perceivedView?.meta?.seed ?? 20261225;
  const turn = perceivedView?.meta?.turn ?? 1;
  const rng = new SeededRng(seed).fork(`encounter:t${turn}:idx${encounterIndex}:${focus}`);
  const ctx = buildDynastyContext(perceivedView, rng);

  if (typeof agent === 'function') {
    try {
      const digest = buildScopedStateDigest(perceivedView, { viewerRole: 'emperor' });
      const system = [
        `你是《天命·山河》「微服听风 / 突发奇遇」即兴导演。皇帝微服出巡或暗访（方位：${focus}）。`,
        '请即兴编织一段充满明代烟火气与意外惊喜的随机遭遇（如酒楼听民怨、街市遇奇人、暗探截密信、宫苑偶遇等），绝不出现英文术语！',
        '严格返回纯 JSON（不要 Markdown）：',
        '{"id":"llm_enc","title":"短标题","headline":"10~20字奇遇主标题","narrative":"80~180字生动描写","outcomeTier":"微服奇遇|大成奇效|意料之外反转","effectsSummary":["太仓实银 +6.0万两"],"courtReaction":{"speaker":"真实人物姓名","title":"官职","line":"30~70字台词"},"ops":[{"type":"APPLY_FISCAL_OUTCOME","treasuryDelta":60000,"reason":"..."}]}',
      ].join('\n');

      const response = await invokeAgentWithTimeout(
        agent,
        buildLogicCallArgs({
          id: `${gameId}:incognito-encounter`,
          system,
          prompt: JSON.stringify({
            focus,
            digest,
            grandSecretary: ctx.grandSecretary,
            revenueMinister: ctx.revenueMinister,
            warMinister: ctx.warMinister,
            consort: ctx.consort,
            garrison: ctx.garrison,
          }),
          aiConfig: aiConfig || perceivedView?.emperorView?.aiConfig,
        }),
        45000
      );
      const parsed = extractJsonObject(response?.text);
      if (
        parsed &&
        typeof parsed.headline === 'string' &&
        parsed.headline.trim().length >= 4 &&
        typeof parsed.narrative === 'string' &&
        parsed.narrative.trim().length >= 16
      ) {
        acceptAgent?.(response);
        const cleanOps = sanitizeAiOps(parsed.ops || [], perceivedView);
        const effectsSummary =
          Array.isArray(parsed.effectsSummary) && parsed.effectsSummary.length > 0
            ? parsed.effectsSummary.map(s => String(s).trim()).filter(Boolean).slice(0, 6)
            : summarizeOpsInChinese(cleanOps, perceivedView);
        return {
          encounterId: String(parsed.id || `llm_enc_t${turn}_${encounterIndex}`).slice(0, 48),
          ops: cleanOps,
          outcome: {
            decreeText: String(parsed.title || '微服听风·巡察京师').slice(0, 60),
            outcomeTier: String(parsed.outcomeTier || '微服奇遇').slice(0, 20),
            headline: parsed.headline.trim().slice(0, 80),
            narrative: parsed.narrative.trim().slice(0, 560),
            effectsSummary: effectsSummary.length ? effectsSummary : ['体察民间真情'],
            courtReaction: parsed.courtReaction || null,
            source: 'llm',
          },
          source: 'llm',
        };
      }
    } catch {
      // Fall through cleanly to offline encounter deck
    }
  }

  const deck = EMERGENT_TWIST_DECK.randomEncounters || [];
  const seenSet = new Set(seenIds || []);
  let pool = deck.filter(e => !seenSet.has(e.id));
  if (pool.length === 0) pool = [...deck];

  if (focus && focus !== 'any') {
    const focusMatches = pool.filter(e => e.focus === focus);
    if (focusMatches.length > 0) pool = focusMatches;
  }

  const picked = rng.pick(pool);
  const resolvedOps = (picked.ops || [])
    .map(o => resolveOpPlaceholders(o, ctx, perceivedView))
    .filter(Boolean);

  return {
    encounterId: picked.id,
    ops: resolvedOps,
    outcome: {
      decreeText: interpolateTemplateText(picked.title, ctx),
      outcomeTier: picked.outcomeTier || '微服奇遇',
      headline: interpolateTemplateText(picked.headline, ctx),
      narrative: interpolateTemplateText(picked.narrative, ctx),
      effectsSummary: (picked.effectsSummary || []).map(s => interpolateTemplateText(s, ctx)),
      courtReaction: picked.courtReaction
        ? {
            speaker: interpolateTemplateText(picked.courtReaction.speaker, ctx),
            title: interpolateTemplateText(picked.courtReaction.title, ctx),
            line: interpolateTemplateText(picked.courtReaction.line, ctx),
          }
        : null,
      source: 'offline_deck',
    },
    source: 'offline_deck',
  };
}

/**
 * Multi-Turn AI Immersive Theater Turn Director Bridge (`directAiTheaterTurn`)
 * Powers Screen 12 (`ai_theater`) in DSH Tavern online LLM mode with strict JSON & bounded-op validation.
 * Returns `null` cleanly when `agent` is absent or fails schema validation so `scene-director.mjs`
 * seamlessly falls back to its rich stateful multi-turn offline engine.
 */
export async function directAiTheaterTurn(context, agent, acceptAgent = null) {
  if (typeof agent !== 'function' || !context) return null;

  const {
    gameId = 'local',
    mode = 'turn',
    venue,
    partner,
    perceivedView,
    turnCount = 1,
    maxTurns = 4,
    trust = 50,
    fear = 30,
    tension = 35,
    history = [],
    playerInput = null,
    playerTone = '温言抚慰',
    existingProse = '',
    customTopic = '',
    narrativeStyle = null,
    proseLength = null,
    writerPreset = null,
    customAuthorNote = null,
    hostStoryPrefix = '',
    aiConfig = null,
    useConversation = false,
  } = context;

  try {
    setLastAiError(agent, null);
    const cfg = aiConfig || perceivedView?.emperorView?.aiConfig || {};
    const isConsort = partner?.kind === 'consort' || venue?.id === 'harem_night';
    const effStyle = narrativeStyle || cfg.narrativeStyle || (isConsort ? 'palace_romance' : 'chronicle');
    const effLength = proseLength || cfg.proseLength || 'standard';
    const effPreset = writerPreset ?? cfg.writerPreset ?? '';
    const effNote = customAuthorNote ?? cfg.customAuthorNote ?? '';
    const lengthSpec = resolveProseLength(effLength);

    const styleDirective = buildStylePromptSuffix({
      narrativeStyle: effStyle,
      proseLength: effLength,
      writerPreset: effPreset,
      customAuthorNote: effNote,
      hostStoryPrefix,
    });
    const digest = buildScopedStateDigest(perceivedView, {
      viewerRole: isConsort ? 'consort' : 'minister',
      ministerId: isConsort ? null : partner?.id,
      consortId: isConsort ? partner?.id : null,
    });
    const emp = perceivedView?.emperorView || perceivedView?.emperor || {};
    const cal = perceivedView?.calendar || {};

    const roleTitle = partner?.title || (isConsort ? '宫妃' : '朝臣');
    const partnerName = partner?.name || '近臣';

    // Stable character-anchored system prefix (DSH Tavern `gameModeAgentConversation` best practice!)
    const system = [
      `你是《天命·山河》中真实活着的${cal.dynastyName || '大明'}人物：${roleTitle}「${partnerName}」（${partner?.factionName || '宫廷'}；${partner?.bio || '各有城府与情意'}）。`,
      `你正在与天子 ${emp.name || '皇上'}（当前称号「${emp.personaTitle || '勤政新君'}」，心境「${emp.mood || '沉稳'}」）进行沉浸式对手戏。`,
      styleDirective,
      '【输出铁律】直接输出纯中文文学小说正文（包含环境光影、微表情动作、人物对白与心理氛围）。严禁输出 JSON、严禁使用 Markdown 代码块、严禁输出任何英文术语或系统元说明！',
    ].join('\n');

    const recentHistory = history.slice(-4).map(h => {
      const pLine = h.playerAction ? `天子【${h.playerAction.tone}】：「${h.playerAction.text}」` : '';
      const nLine = `${h.speaker || partnerName}：${String(h.npcSpeech || h.text || '').slice(0, 320)}`;
      return [pLine, nLine].filter(Boolean).join('\n');
    });

    const isOpening = mode === 'open';
    const isContinue = mode === 'continue';
    const isRegenerate = mode === 'regenerate';

    const promptLines = [
      `【当下场景】${venue?.title || '禁苑燕居'}（${venue?.subtitle || ''}） · ${cal.eraName || '崇祯'}${cal.eraYear || 1}年${cal.month || 1}月（${cal.season || '冬'}）`,
      `【人物当前心绪】对天子圣眷/信任 ${trust}/100 · 戒心/畏惧 ${fear}/100 · 当前场势张力 ${tension}/100 · 第 ${turnCount} 幕`,
      `【朝局与宫闱背景】${digest.recentCourtAnnals || '朝野风云暗涌，内廷灯火深沉'}`,
      recentHistory.length > 0 ? `【本场前情】\n${recentHistory.join('\n---\n')}` : '',
    ];

    if (isOpening) {
      const cleanTopic = String(customTopic || '').trim().slice(0, 80);
      promptLines.push(
        `【本轮任务：开场起戏】请立刻拉开本场戏幕，生动铺陈「${venue?.title || '宫苑'}」的光影氛围、${partnerName}见驾时的神态举止与开场对白，并自然带出一条与当前朝局或深宫情愫相关的暗流。` +
          (cleanTopic ? `\n【天子本次亲定议题】本场密晤围绕「${cleanTopic}」展开。` : '')
      );
    } else if (isContinue) {
      promptLines.push(
        `【前文末端】\n${String(existingProse || '').slice(-1200)}`,
        `【本轮任务：无缝续写】请紧接上文最后一句话自然往下续写（绝对不要重复上文已写过的句子！），继续深化此刻的互动、神态细节、感官氛围与情感/博弈张力。`
      );
    } else if (isRegenerate) {
      promptLines.push(
        `【天子本轮言行】皇帝以【${playerTone}】之态说道/做出：「${playerInput || '静观其变'}」`,
        `【本轮任务：另辟蹊径重写】请换一种更传神、更具张力与细节的角度重新演绎${partnerName}对天子此番言行的回应，避免套话。`
      );
    } else {
      promptLines.push(
        `【天子本轮言行】皇帝以【${playerTone}】之态说道/做出：「${playerInput || '静观其变'}」`,
        `【本轮任务：顺势接戏】请紧扣天子刚说的话与动作，结合你对天子的信任(${trust})/戒心(${fear})与过往记忆自然接戏，让情绪、关系与情节明显推进。`
      );
    }

    promptLines.push(
      `请严格紧扣天子刚说的每一句话自然回应，并写足【篇幅目标】要求的字数（${lengthSpec.label}：${lengthSpec.charGuide}）！`
    );

    const callArgs = buildPersonaCallArgs({
      gameId,
      seed: perceivedView?.meta?.seed ?? 20261225,
      personId: partner?.id || venue?.id || 'npc',
      personName: partnerName,
      roleTitle,
      chapter: `${cal.eraName || '崇祯'}${cal.eraYear || 1}年 · ${venue?.title || '紫禁对戏'}`,
      system,
      prompt: promptLines.filter(Boolean).join('\n\n'),
      useConversation,
      aiConfig: cfg,
    });
    callArgs.track = 'writer';

    const response = await invokeAgentWithTimeout(agent, callArgs, lengthSpec.timeoutMs);
    if (!response || typeof response.text !== 'string' || response.text.trim().length < 10) {
      setLastAiError(agent, getLastAiError(agent) || '模型返回内容为空或过短，已切本地兜底');
      return null;
    }

    // Legacy mock compatibility: if a test mock returns strict JSON, parse cleanly
    const legacy = tryExtractLegacyJson(response.text);
    if (legacy && typeof legacy.npcSpeech === 'string' && legacy.npcSpeech.trim().length >= 10) {
      acceptAgent?.(response);
      const safeOps = sanitizeAiOps(legacy.safeOps || [], perceivedView);
      const followUpMemorial = legacy.followUpMemorial
        ? validateAndSanitizeMemorial(legacy.followUpMemorial, perceivedView, 'llm_theater')
        : null;
      const validTones = ['温言抚慰', '拍案震怒', '笑里藏刀', '随性戏谑'];
      const choices = Array.isArray(legacy.choices)
        ? legacy.choices
            .filter(c => c && typeof c.label === 'string' && c.label.trim())
            .slice(0, 4)
            .map((c, idx) => ({
              id: String(c.id || `llm_ch_${turnCount}_${idx + 1}`).slice(0, 32),
              stanceTag: String(c.stanceTag || '权术').trim().slice(0, 8),
              tone: validTones.includes(c.tone) ? c.tone : validTones[idx % validTones.length],
              label: c.label.trim().slice(0, 64),
              previewHint: String(c.previewHint || '静观其变').trim().slice(0, 36),
            }))
        : [];
      const effectsSummary =
        Array.isArray(legacy.worldEffectsSummary) && legacy.worldEffectsSummary.length > 0
          ? legacy.worldEffectsSummary.map(s => String(s).trim().slice(0, 48)).filter(Boolean).slice(0, 5)
          : summarizeOpsInChinese(safeOps, perceivedView);

      return {
        title: typeof legacy.title === 'string' && legacy.title.trim() ? legacy.title.trim().slice(0, 40) : null,
        npcSpeech: legacy.npcSpeech.trim().slice(0, lengthSpec.maxChars),
        stageDirection: String(legacy.stageDirection || '烛影微摇，殿中茶香幽然，二人目光相交。').trim().slice(0, 220),
        partnerMood: String(legacy.partnerMood || '沉吟凝神').trim().slice(0, 12),
        innerThought: String(legacy.innerThought || '圣心莫测，今日一言一行俱关涉身家前程，不可不慎。').trim().slice(0, 240),
        trustDelta: clamp(Math.round(Number(legacy.trustDelta) || 0), -18, 18),
        fearDelta: clamp(Math.round(Number(legacy.fearDelta) || 0), -18, 18),
        tensionDelta: clamp(Math.round(Number(legacy.tensionDelta) || 0), -18, 18),
        choices,
        worldEffectsSummary: effectsSummary,
        safeOps,
        concluded: Boolean(legacy.concluded) || turnCount >= maxTurns + 3,
        conclusionSummary:
          typeof legacy.conclusionSummary === 'string' && legacy.conclusionSummary.trim()
            ? legacy.conclusionSummary.trim().slice(0, 240)
            : null,
        followUpMemorial,
        source: 'llm',
      };
    }

    // Primary Pass-1 Pure Unshackled Prose Path (NEVER drops prose on JSON errors!)
    const pureProse = cleanPureProseText(response.text, lengthSpec.maxChars);
    if (pureProse.length < 12) {
      setLastAiError(agent, getLastAiError(agent) || '模型正文过短，已切本地兜底');
      return null;
    }

    acceptAgent?.(response);

    // Pass-2 Fast Metadata Extraction (uses Logic Track if configured, plus deterministic gameplay impacts!)
    const meta = await extractProseMetadataFast({
      prose: pureProse,
      partner,
      venue,
      playerTone,
      playerInput,
      turnCount,
      trust,
      fear,
      perceivedView,
      gameId,
      aiConfig: cfg,
      agent,
      acceptAgent,
    });

    return {
      title: meta.title,
      npcSpeech: pureProse,
      stageDirection: meta.stageDirection,
      partnerMood: meta.partnerMood,
      innerThought: meta.innerThought,
      trustDelta: meta.trustDelta,
      fearDelta: meta.fearDelta,
      tensionDelta: meta.tensionDelta,
      choices: meta.choices,
      worldEffectsSummary: meta.worldEffectsSummary,
      safeOps: meta.safeOps,
      concluded: false,
      conclusionSummary: null,
      followUpMemorial: meta.followUpMemorial,
      memoryQuote: meta.memoryQuote,
      source: 'llm',
    };
  } catch (err) {
    const cfg = aiConfig || perceivedView?.emperorView?.aiConfig || {};
    const lengthSpec = resolveProseLength(proseLength || cfg.proseLength || 'standard');
    setLastAiError(agent, formatAiErrorMessage(err, lengthSpec.timeoutMs));
    return null;
  }
}

/**
 * AI Custom Policy Branch Designer (`designCustomReformNode`)
 * Powers「御笔续枝 · AI 衍生新策」(`SPROUT_AI_REFORM`) on the 29-node Plum Policy Tech Tree.
 * Online LLM designs authentic Ming institutional policy details; offline engine deterministically
 * crafts bounded, poetic, thematically matched child policy branches from `ideaText` + `parentNode`.
 */
export async function designCustomReformNode(
  { parentNode, ideaText, worldSummary = {}, rng = null, gameId = 'local', aiConfig = null } = {},
  agent = null,
  acceptAgent = null
) {
  const cleanIdea = String(ideaText || '').trim().slice(0, 80);
  if (!cleanIdea) {
    throw new Error('请御笔写下欲续枝之新策构想');
  }
  const parentName = parentNode?.name || '一条鞭法';
  const branch = ['fiscal', 'bureaucracy', 'commerce', 'military_tech'].includes(parentNode?.branch)
    ? parentNode.branch
    : 'fiscal';

  if (typeof agent === 'function') {
    try {
      const system = [
        `你是《天命·山河》的「内阁典章拟策师」。皇帝欲在既有国策《${parentName}》（所属枝干：${branch}）之下「御笔续枝」，亲创一枝新国策：「${cleanIdea}」。`,
        '请以明代真实制度底色与古典雅致笔法，补全这枝新国策的官修名目、六字内简称、一句梅花题咏、实政效力、银两耗时与派系支持/反对，并附一句说明此策如何承接母国策的推演依据（全中文，严禁英文术语！）。',
        '严格返回纯 JSON（不要 Markdown 代码块）：',
        '{"name":"4~8字官修国策名","shortName":"2~4字梅花牌简称","poeticLine":"12~24字梅花古韵题句","effectSummary":"20~56字清晰实效说明","aiRationale":"20~60字承接母策与朝局的推演依据","costSilver":60000..320000,"durationMonths":1..3,"monthlySilverDelta":-20000..50000,"taxEfficiencyDelta":-0.02..0.06,"corruptionDelta":-4..2,"execRateDelta":-0.01..0.05,"militaryBoost":0..6,"factionSupport":["imperial_loyalist"],"factionOppose":["gentry"]}',
      ].join('\n');

      const response = await invokeAgentWithTimeout(
        agent,
        buildLogicCallArgs({
          id: `${gameId}:custom-reform-sprout`,
          system,
          prompt: JSON.stringify({
            parentNode: { id: parentNode?.id, name: parentName, branch },
            ideaText: cleanIdea,
            worldSummary,
          }),
          aiConfig,
        }),
        45000
      );
      const parsed = extractJsonObject(response?.text);
      if (parsed && typeof parsed.name === 'string' && parsed.name.trim().length >= 2) {
        acceptAgent?.(response);
        const validFactions = new Set(['qingliu', 'eunuch', 'military_nobles', 'consort_kin', 'imperial_loyalist']);
        return {
          name: parsed.name.trim().slice(0, 12),
          shortName: String(parsed.shortName || parsed.name.trim().slice(0, 4)).trim().slice(0, 6),
          branch,
          parentId: parentNode?.id || 'single_whip',
          poeticLine: String(parsed.poeticLine || '御笔生春添新枝，孤梅万里吐芳华。').trim().slice(0, 36),
          effectSummary: String(parsed.effectSummary || `承《${parentName}》而行「${cleanIdea.slice(0, 22)}」，逐月增广国力。`).trim().slice(0, 80),
          aiRationale: String(parsed.aiRationale || `此策自《${parentName}》生发，顺应当下度支与朝局之需。`).trim().slice(0, 96),
          costSilver: clamp(Math.round(Number(parsed.costSilver) || 150000), 60000, 320000),
          durationMonths: clamp(Math.round(Number(parsed.durationMonths) || 2), 1, 3),
          monthlySilverDelta: clamp(Math.round(Number(parsed.monthlySilverDelta) || 18000), -30000, 60000),
          taxEfficiencyDelta: Number(clamp(Number(parsed.taxEfficiencyDelta) || 0.02, -0.04, 0.08).toFixed(3)),
          corruptionDelta: clamp(Math.round(Number(parsed.corruptionDelta) || -1), -4, 3),
          execRateDelta: Number(clamp(Number(parsed.execRateDelta) || 0.01, -0.03, 0.06).toFixed(3)),
          militaryBoost: clamp(Math.round(Number(parsed.militaryBoost) || 0), 0, 8),
          factionSupport: Array.isArray(parsed.factionSupport)
            ? parsed.factionSupport.filter(f => validFactions.has(f)).slice(0, 2)
            : ['imperial_loyalist'],
          factionOppose: Array.isArray(parsed.factionOppose)
            ? parsed.factionOppose.filter(f => validFactions.has(f)).slice(0, 2)
            : [],
          source: 'llm',
        };
      }
    } catch {
      // Fall through cleanly to classical offline designer
    }
  }

  const pickRng = rng || new SeededRng(`${parentNode?.id || 'root'}:${cleanIdea}`);
  let name = cleanIdea
    .replace(/^[把将着命请于在试办推行设立拟]+/, '')
    .replace(/[。！，,.!？?]+$/g, '')
    .slice(0, 7);
  if (name.length < 3) name = `钦定${name || '新政'}法`;

  let poeticLine = '御笔生春添新枝，孤梅万里吐芳华。';
  let monthlySilverDelta = 18000;
  let taxEfficiencyDelta = 0.02;
  let corruptionDelta = -1;
  let execRateDelta = 0.01;
  let militaryBoost = 0;
  let costSilver = 140000;
  let durationMonths = 2;
  let factionSupport = ['imperial_loyalist'];
  let factionOppose = ['qingliu'];
  let effectSummary = '';
  let aiRationale = '';

  if (/银号|银行|票号|纸钞|宝钞|钱庄|国债|借贷|金融/.test(cleanIdea)) {
    name =
      name.length >= 4 && name.length <= 6 && /银号|钞引|票号|国债|钱庄/.test(name)
        ? name
        : '官办汇兑银号';
    poeticLine = '朱票通流千江水，一枝红梅汇九州。';
    monthlySilverDelta = 34000;
    taxEfficiencyDelta = 0.03;
    corruptionDelta = -2;
    costSilver = 180000;
    durationMonths = 3;
    factionSupport = ['imperial_loyalist', 'eunuch'];
    factionOppose = ['qingliu'];
    effectSummary = '设官督汇兑银号畅通南北饷道，月增库银约3.4万两、赋效+3%、贪腐渐降';
    aiRationale = `承《${parentName}》折银之制，进一步以官信统摄商汇，省却运银损耗与私钱盘剥。`;
  } else if (/火|炮|铳|枪|船|舰|铁|钢|军|营|骑|兵|甲/.test(cleanIdea)) {
    name = name.length >= 4 && /火|炮|铳|船|舰|军|营|兵/.test(name) ? name : '神机改良新营';
    poeticLine = '雷霆火绽塞北雪，铁甲春风护山河。';
    monthlySilverDelta = -8000;
    taxEfficiencyDelta = 0;
    corruptionDelta = 0;
    militaryBoost = 6;
    costSilver = 190000;
    durationMonths = 2;
    factionSupport = ['military_nobles', 'imperial_loyalist'];
    factionOppose = ['qingliu'];
    effectSummary = '依新策改进军械火器与营阵，九边常备战力与士气大振（+6），略耗月度维护银';
    aiRationale = `自《${parentName}》生发军工实学，以利器代血肉，巩固九边与海疆防线。`;
  } else if (/海|商|洋|番|市舶|关|税|盐|茶|矿/.test(cleanIdea)) {
    name = name.length >= 4 && /海|商|洋|税|盐|茶|矿/.test(name) ? name : '通商榷税新例';
    poeticLine = '风满月港番舶至，金蕊暗生百货香。';
    monthlySilverDelta = 38000;
    taxEfficiencyDelta = 0.02;
    corruptionDelta = -1;
    costSilver = 150000;
    durationMonths = 2;
    factionSupport = ['eunuch', 'imperial_loyalist'];
    factionOppose = ['consort_kin'];
    effectSummary = '以官引明税取代暗中私贩，太仓月增商海税银约3.8万两，赋税流失再减';
    aiRationale = `借《${parentName}》制度根基化私利为公赋，为九边筹措长期源头活水。`;
  } else if (/查|廉|察|监|考|密|律|刑|科|吏|反腐|肃贪/.test(cleanIdea)) {
    name = name.length >= 4 && /查|廉|察|监|考|律|吏|肃/.test(name) ? name : '清吏督察新章';
    poeticLine = '寒霜淬骨百枝净，朱印悬明奸鼠惊。';
    monthlySilverDelta = 12000;
    taxEfficiencyDelta = 0.025;
    corruptionDelta = -3;
    execRateDelta = 0.03;
    costSilver = 120000;
    durationMonths = 2;
    factionSupport = ['imperial_loyalist'];
    factionOppose = ['consort_kin', 'eunuch'];
    effectSummary = '立限销号兼督吏治，政令执行度+3%、季度贪腐显著回落并追补漏赋';
    aiRationale = `上承《${parentName}》考成精神，直击州县阳奉阴违与耗羡截留之顽疾。`;
  } else if (/农|水|粮|仓|赈|田|种|番薯|土豆|蚕|桑|流民/.test(cleanIdea)) {
    name = name.length >= 4 && /农|水|粮|仓|田|薯|蚕|桑/.test(name) ? name : '劝农兴利新法';
    poeticLine = '沃野千重春雨足，满枝白花报丰年。';
    monthlySilverDelta = 14000;
    taxEfficiencyDelta = 0.035;
    corruptionDelta = -1;
    costSilver = 110000;
    durationMonths = 1;
    factionSupport = ['qingliu', 'imperial_loyalist'];
    factionOppose = [];
    effectSummary = '兴修水利推广高产粮作，赋收实效+3.5%、流民渐归农籍，奠定中兴根基';
    aiRationale = `民惟邦本，在《${parentName}》框架上厚植农桑，可治本平抑天下动荡。`;
  } else {
    monthlySilverDelta = pickRng.nextInt(14, 28) * 1000;
    taxEfficiencyDelta = 0.02;
    corruptionDelta = -1;
    execRateDelta = 0.02;
    effectSummary = `依御笔「${cleanIdea.slice(0, 18)}」试行新政，月增羡余 ${(monthlySilverDelta / 10000).toFixed(1)}万两、政令执行+2%`;
    aiRationale = `此策紧扣当下朝局痛点，自《${parentName}》抽枝扩展，兼顾开源与肃纪。`;
  }

  return {
    name: name.slice(0, 12),
    shortName: name.slice(0, 4),
    branch,
    parentId: parentNode?.id || 'single_whip',
    poeticLine,
    effectSummary: effectSummary.slice(0, 80),
    aiRationale: aiRationale.slice(0, 96),
    costSilver,
    durationMonths,
    monthlySilverDelta,
    taxEfficiencyDelta,
    corruptionDelta,
    execRateDelta,
    militaryBoost,
    factionSupport,
    factionOppose,
    source: 'offline_designer',
  };
}

/**
 * AI Nightly Dream & Echoes Synthesizer (`composeImperialDream`)
 * Runs on `SLEEP_END_DAY` to distill today's dailyLog, deepest NPC interactions, and open foreshadowThreads
 * into an evocative Ming imperial dream omen (`sleepDream`) — showcasing true long-term AI memory!
 */
export async function composeImperialDream(
  perceivedView,
  {
    dailyLog = [],
    npcMemories = {},
    foreshadowThreads = [],
    firedForeshadow = null,
    gameId = 'local',
    agent = null,
    acceptAgent = null,
    aiConfig = null,
  } = {}
) {
  const emp = perceivedView?.emperorView || perceivedView?.emperor || {};
  const openThreads = (foreshadowThreads || []).filter(t => !t.resolved);
  const memEntries = Object.entries(npcMemories || {});
  const deepestMem =
    memEntries.sort(
      (a, b) =>
        (b[1].rememberedQuotes?.length || 0) - (a[1].rememberedQuotes?.length || 0) ||
        Math.abs((b[1].trust || 50) - 50) - Math.abs((a[1].trust || 50) - 50)
    )[0] || null;
  const lastQuote = deepestMem?.[1]?.rememberedQuotes?.at(-1) || '';
  const memPersonName = deepestMem?.[1]?.name || (deepestMem ? deepestMem[0] : '宫中旧影');

  if (typeof agent === 'function') {
    try {
      const digest = buildScopedStateDigest(perceivedView, { viewerRole: 'emperor' });
      const system = [
        '你是《天命·山河》的「司天夜梦编织师」。天子刚结束一日朝寝，请依据今日真实经历、最近与臣妃对话留下的记忆原话，以及未结暗线伏笔，为皇帝编织一场幽微震撼的古雅梦兆！',
        '严禁任何英文术语。严格返回纯 JSON（不要 Markdown）：',
        '{"title":"6~12字诗意梦名","omen":"吉兆|警兆|玄机|暗流|吉凶参半","narrative":"70~160字梦幻意象，务必隐含或呼应今日真实发生之事与记忆原话","echoes":["回响1","回响2"],"aiTag":"记忆共鸣 · 伏笔预示"}',
      ].join('\n');
      const dreamSelection = resolveTrackSelection(aiConfig || perceivedView?.emperorView?.aiConfig, 'writer');
      const dreamCall = {
        id: normalizeDshAgentId('imperial-sleep-dream', 'dream'),
        track: 'writer',
        system,
        prompt: JSON.stringify({
          digest,
          personaTitle: emp.personaTitle,
          mood: emp.mood,
          dailyLog: dailyLog.slice(-6),
          deepestMemory: deepestMem
            ? { name: memPersonName, quote: lastQuote, impression: deepestMem[1].impression }
            : null,
          openForeshadow: openThreads.slice(0, 3),
          firedForeshadow,
        }),
      };
      if (dreamSelection) dreamCall.selection = dreamSelection;
      const response = await invokeAgentWithTimeout(agent, dreamCall, 45000);
      const parsed = extractJsonObject(response?.text);
      if (parsed && typeof parsed.narrative === 'string' && parsed.narrative.trim().length >= 16) {
        acceptAgent?.(response);
        return {
          title: String(parsed.title || '寒灯紫微梦').trim().slice(0, 24),
          omen: String(parsed.omen || '玄机').trim().slice(0, 12),
          narrative: parsed.narrative.trim().slice(0, 320),
          echoes: Array.isArray(parsed.echoes)
            ? parsed.echoes.map(s => String(s).trim().slice(0, 60)).filter(Boolean).slice(0, 3)
            : [],
          aiTag: String(parsed.aiTag || '活态记忆 · 梦兆感应').trim().slice(0, 28),
          source: 'llm',
        };
      }
    } catch {
      // Fall through cleanly to classical dream synthesizer
    }
  }

  const echoes = [];
  if (lastQuote) {
    const cleanQ = String(lastQuote).trim();
    const trimmedQ = cleanQ.length > 48 ? `${cleanQ.slice(0, 48).replace(/[「『“、，,；;：:]+$/, '')}…` : cleanQ;
    echoes.push(`耳畔萦绕与「${memPersonName}」所言：「${trimmedQ}」`);
  }
  if (firedForeshadow) {
    echoes.push(`伏笔应验：「${firedForeshadow.title}」已化作明晨御案急奏！`);
  } else if (openThreads[0]) {
    echoes.push(`暗线未歇：「${openThreads[0].title}」（尚余 ${Math.max(1, openThreads[0].dueInDays)} 日或将生变）`);
  }
  if (dailyLog.length > 0) {
    const rawEntry = typeof dailyLog.at(-1) === 'string' ? dailyLog.at(-1) : dailyLog.at(-1)?.text || '';
    if (rawEntry) {
      let trimmed = rawEntry.trim();
      if (trimmed.length > 58) {
        trimmed = trimmed.slice(0, 58).replace(/[（「『“、，,；;：:]+$/, '') + '…';
      }
      const openQuotes = (trimmed.match(/「/g) || []).length - (trimmed.match(/」/g) || []).length;
      if (openQuotes > 0) trimmed += '」';
      const openParens = (trimmed.match(/（/g) || []).length - (trimmed.match(/）/g) || []).length;
      if (openParens > 0) trimmed += '）';
      echoes.push(`今日起居回声：${trimmed}`);
    }
  }

  let title = '玉漏长夜 · 山河灯影';
  let omen = '玄机';
  let narrative = '';

  const absentStreak = emp.absentCourtStreak || 0;
  const haremStreak = emp.haremDaysStreak || 0;
  if (absentStreak >= 2 && haremStreak >= 2) {
    title = '芙蓉帐暖 · 晨钟杳杳';
    omen = '暗流';
    narrative = `梦里锦帐重重、暖香醉人，宫外却隐约传来百官跪伏午门哭请早朝之声，司礼监掌印正手持朱笔笑吟吟立于屏风后。梦醒时分，枕畔余温尚存，前朝暗潮却已涌上宫阶！`;
    echoes.unshift(`连日眷恋深宫（罢朝 ${absentStreak} 日 · 椒房 ${haremStreak} 日），司礼监权柄渐重`);
  } else if (firedForeshadow) {
    title = '赤鸢衔折 · 伏笔破晓';
    omen = '警兆';
    narrative = `五更鼓响前，梦中忽见一只朱喙黑鸢自宫墙外疾掠而入，将一封浸透雪水的密折重重掷于御案！「${firedForeshadow.title}」墨字骤然化作金火，惊得龙帐灯影剧颤——待醒来时，司礼监果真敲门高报：急奏已至！`;
  } else if (lastQuote) {
    title = `幽廊回声 · 梦遇${memPersonName}`;
    omen = (emp.stress ?? 24) >= 55 ? '暗流' : '玄机';
    narrative = `梦游紫禁长廊，雪光映地如银。转角处忽见${memPersonName}立于红灯下欲言又止，耳畔反复回荡白日那句「${lastQuote.slice(0, 22)}」。正欲细问，远方传来九边烽燧低沉鼓声，一缕檀香将天子缓缓唤回晨曦。`;
  } else if ((emp.stress ?? 24) >= 60) {
    title = '朱笔如山 · 惊漏还魂';
    omen = '警兆';
    narrative = `梦见奏折化作漫天雪片纷纷压向御案，每批一折便生出两折新章。忽有一朵绯红梅花自砚台破冰而出，化作清冽琴音散尽疲惫——提醒陛下劳逸有节，莫忘退朝燕居。`;
  } else {
    title = '紫微澄清 · 金乌初升';
    omen = '吉兆';
    narrative = `一梦酣畅，梦见千里江山化作温润青绿长卷，黄河与长江流金泛光，九边孤烟尽化炊烟。紫微垣星斗端稳，天子执玉笔临风而立，恰似中兴初曙。`;
  }

  return {
    title,
    omen,
    narrative,
    echoes: echoes.slice(0, 3),
    aiTag: lastQuote || firedForeshadow ? '记忆回响 · 因果织梦' : '圣躬心象 · 夜半梦兆',
    source: 'offline_dream',
  };
}

/**
 * Generates an evocative morning/phase transition daily brief (`dailyBrief`).
 */
export function buildPhaseDailyBrief(phase, perceivedView) {
  const cal = perceivedView?.calendar || {};
  const season = cal.season || '冬';
  const emp = perceivedView?.emperorView || perceivedView?.emperor || {};
  const openThreads = (emp.foreshadowThreads || []).filter(t => !t.resolved);
  const hintThread = openThreads[0]?.title;

  const weatherBySeason = {
    春: '晨雾微润，御苑杏花带露',
    夏: '薰风初起，宫檐蝉鸣渐晰',
    秋: '天高云清，丹陛金桂飘香',
    冬: '朔风微雪，琉璃瓦覆薄霜',
  };

  if (phase === 'dawn_wake') {
    return {
      weather: weatherBySeason[season] || weatherBySeason['冬'],
      breakfastNote: '御膳房呈燕窝莲子羹、御焙细饼与龙井新茶。',
      servantWhisper: hintThread
        ? `司礼监秉笔低声道：「陛下，『${hintThread}』暗线仍未平息，今日早朝宜多留心。」`
        : '司礼监秉笔轻声报：「辰时将至，百官已于午门外候驾朝参。」',
      moodHint: '晨兴理政，万象更新',
    };
  }
  if (phase === 'morning_court') {
    return {
      weather: weatherBySeason[season] || weatherBySeason['冬'],
      breakfastNote: '奉天门钟鼓三响，九边羽书与六部章奏已备御案。',
      servantWhisper: hintThread
        ? `阁臣与言官似已在议论「${hintThread}」，请陛下乾纲独断。`
        : '今日百司齐备，可批红、开廷议或微服听风。',
      moodHint: '巳时御门，决断江山',
    };
  }
  if (phase === 'midday_rest') {
    return {
      weather: '日影正中，雕花木窗透入暖金光柱',
      breakfastNote: '御膳房已备松鼠桂鱼、八宝鸭与御酿黄酒，可独享或赏赐儒臣。',
      servantWhisper: '文华殿内书案已拭净，西洋浑天图与经筵讲官候驾。',
      moodHint: '午未闲憩，经筵论政',
    };
  }
  if (phase === 'after_court') {
    return {
      weather: '夕阳熔金，太液池波光潋滟，宫灯初点',
      breakfastNote: '退朝换穿常服，御茶房新沏碧螺春与桂花糖藕。',
      servantWhisper: '西苑箭圃、御花园水榭与乾清偏殿均已备妥，任陛下移驾。',
      moodHint: '申酉燕居，偷得浮生',
    };
  }
  return {
    weather: '夜幕四合，雪风轻扣朱窗，灯火如星',
    breakfastNote: '尚食局备妥安神参汤与温热黄酒，可夜宴、椒房夜话或微服出宫。',
    servantWhisper: hintThread
      ? `宫灯曳动，暗桩密报「${hintThread}」近日似有异动，亦可趁夜寝观梦兆。`
      : '若觉倦怠，随时可「就寝入梦」，静候司天梦兆与明晨新朝。',
    moodHint: '戌亥夜游，暗流涌动',
  };
}

/**
 * Kunyu Global Diplomacy AI Adjudicator (`adjudicateWorldDiplomacy`)
 * Powers `WORLD_REGION_ACTION` on the draggable/zoomable《坤舆万国全图》world map.
 */
const WORLD_POLITY_PROFILES = Object.freeze({
  joseon: { name: '朝鲜王国', rulerTitle: '汉城宗藩大臣', persona: '恭顺礼敬，然苦于建州兵锋频逼' },
  japan: { name: '日本长崎', rulerTitle: '幕府奉行', persona: '精明警觉，喜白银生丝却严防传教' },
  ryukyu: { name: '琉球王国', rulerTitle: '中山王府正使', persona: '忠诚顺服，深谙东洋南洋转口航道' },
  taiwan: { name: '台湾大员', rulerTitle: '红毛热兰遮城长官', persona: '踞大员孤城征税东海，忌惮郑氏与大明水师' },
  annam: { name: '安南交趾', rulerTitle: '升龙宣抚使', persona: '奉天朝正朔而暗怀自立，畏大明陆海两路威势' },
  siam: { name: '暹罗阿瑜陀耶', rulerTitle: '暹罗御前大库官', persona: '善用华商通市，愿借天朝威望制衡西洋船队' },
  luzon: { name: '吕宋马尼拉', rulerTitle: '西班牙驻菲总督', persona: '手握美洲白银大帆船，觊觎月港丝瓷' },
  malacca: { name: '满刺加', rulerTitle: '海峡港务总管', persona: '控马六甲咽喉，仰慕天朝宝船旧威' },
  java: { name: '爪哇巴达维亚', rulerTitle: '荷兰东印度总督', persona: '以炮舰香料垄断南洋，骄横而畏大明巨舰' },
  australia: { name: '新荷兰南方大陆', rulerTitle: '南洋拓殖船长', persona: '荒远未辟，奇珍海产丰饶而守备薄弱' },
  india: { name: '天竺果阿', rulerTitle: '葡属东印度总督', persona: '熟稔红夷火炮与泰西航海测算' },
  samarkand: { name: '撒马尔罕', rulerTitle: '河中汗国大宰相', persona: '扼丝路咽喉，珍视中华丝瓷茶马' },
  persia: { name: '波斯萨法维', rulerTitle: '伊斯法罕御前宰相', persona: '豪阔善交，愿联手夹击草原与海寇' },
  mecca: { name: '天方麦加', rulerTitle: '红海圣城谢里夫', persona: '万商云集红海，敬重中华历算礼仪' },
  cairo: { name: '埃及开罗', rulerTitle: '尼罗河行省总督', persona: '握地中海与红海转运枢纽，富甲北非' },
  malindi: { name: '麻林地', rulerTitle: '东非海港苏丹', persona: '犹记郑和宝船献麒麟佳话，礼敬大明' },
  cape_good_hope: { name: '大浪山好望角', rulerTitle: '好望角补给要塞司令', persona: '扼守东西双洋咽喉，全赖欧洲商舰补给' },
  moscow: { name: '罗刹莫斯科', rulerTitle: '沙皇东方军务大臣', persona: '方拓西伯利亚毛皮之路，忌惮天朝北疆威势' },
  ottoman: { name: '奥斯曼', rulerTitle: '高门大维齐尔', persona: '雄视三洲，自诩天子同等之西域大邦' },
  europe_west: { name: '泰西葡西', rulerTitle: '里斯本皇家使节', persona: '热衷贸易传教，敬畏天朝地大物博' },
  holland: { name: '红毛荷兰', rulerTitle: '东印度公司巴达维亚总督', persona: '擅巨舰重炮与海上商业竞逐，硬朗务实' },
  england: { name: '英吉利', rulerTitle: '伦敦东印度商团董事', persona: '急欲打破葡荷垄断，热盼与大明直接通商' },
  papal_rome: { name: '罗马教廷', rulerTitle: '远东教区宗座特使', persona: '博通天文历法几何，力求交流西学' },
  california: { name: '加利福尼亚', rulerTitle: '新西班牙北岸巡检', persona: '孤悬太平洋东岸，全靠马尼拉帆船补给' },
  mexico: { name: '新西班牙墨西哥', rulerTitle: '阿卡普尔科总督', persona: '坐拥白银铸币局，直通太平洋丝银航路' },
  brazil: { name: '伯西尔南美', rulerTitle: '南美糖港总督', persona: '盛产红木砂糖，远在南大西洋彼岸' },
  americas: { name: '新大陆银矿', rulerTitle: '波托西矿镇商长', persona: '白银如山而孤悬万里，须借帆船通商' },
});

export async function adjudicateWorldDiplomacy(
  {
    regionId,
    regionName,
    missionKind = 'explore',
    prompt = '',
    perceivedView,
    gameId = 'local',
    aiConfig = null,
  } = {},
  agent = null,
  acceptAgent = null
) {
  const cleanPrompt = String(prompt || '').trim().slice(0, 120);
  const profile = WORLD_POLITY_PROFILES[regionId] || {
    name: regionName || regionId || '海外远邦',
    rulerTitle: '远邦总督',
    persona: '敬畏大明天朝，亦精于海贸算计',
  };
  const ctx = buildAiWorldContext(perceivedView, { regionId });
  const lifestyleHint = buildLifestyleDramaHint(ctx.emperor);

  const missionLabels = {
    explore: '通使探查',
    trade: '开市互市',
    ally: '结好盟约',
    pressure: '耀武施压',
    subvert: '离间削防',
    vassalize: '遣使册封·劝降附庸',
    invade: '兴师远征·跨海征伐',
    annex: '改设大明都护府',
  };
  const mLabel = missionLabels[missionKind] || '御笔远交';
  const curNode = ctx.worldState.focusedWorldNode || {};
  const curDefense = Number(curNode.defenseStrength ?? 50);
  const curProgress = Number(curNode.campaignProgress ?? 0);
  const curAttitude = Number(curNode.attitude ?? 0);
  const curSovereignty = curNode.sovereignty || 'independent';

  if (typeof agent === 'function') {
    try {
      const system = [
        `你是《天命·山河》的「坤舆四海万国司」。天子自紫禁城向【${profile.name}】（代表人物：${profile.rulerTitle}，${profile.persona}）发出外交国书/使团（方式：${mLabel}）。`,
        cleanPrompt ? `皇帝亲笔国书/意图：「${cleanPrompt}」` : '',
        lifestyleHint ? `天子当前宫廷状态参考：${lifestyleHint}` : '',
        '请以极其生动的明代《坤舆万国全图》历史视角，演绎远邦回应、实得收益/风波与一条可选的全球暗线伏笔。全中文，严禁英文术语！',
        '严格返回纯 JSON（不要 Markdown）：',
        '{"headline":"8~18字外交回响标题","narrative":"70~180字生动描写","outcomeTier":"万国来朝|通商利市|铁血远征|犁庭扫穴|开疆拓土|不卑不亢|暗潮涌动","attitudeDelta":-25..25,"contactLevel":"heard|embassy|trade|ally|hostile","tradeActive":true|false,"sovereignty":"independent|rival_colony|ming_vassal|ming_protectorate|null","warState":"peace|at_war|truce|null","campaignProgressDelta":0..80,"defenseDelta":-25..5,"silverDelta":-120000..180000,"courtReaction":{"speaker":"代表人物","title":"头衔","line":"30~75字回话"},"effectsSummary":["..."],"foreshadowTitle":"可选暗线伏笔短名或null","foreshadowSummary":"可选伏笔简述或null"}',
      ]
        .filter(Boolean)
        .join('\n');

      const response = await invokeAgentWithTimeout(
        agent,
        buildLogicCallArgs({
          id: `${gameId}:kunyu-diplomacy:${regionId}`,
          system,
          prompt: JSON.stringify({
            regionId,
            profile,
            missionKind,
            emperorDecree: cleanPrompt,
            digest: ctx.digest,
            focusedWorldNode: ctx.worldState.focusedWorldNode,
          }),
          aiConfig: aiConfig || perceivedView?.emperorView?.aiConfig,
        }),
        45000
      );
      const parsed = extractJsonObject(response?.text);
      if (parsed && typeof parsed.narrative === 'string' && parsed.narrative.trim().length >= 16) {
        acceptAgent?.(response);
        const attDelta = clamp(Math.round(Number(parsed.attitudeDelta) || 8), -25, 25);
        const silverDelta = clamp(Math.round(Number(parsed.silverDelta) || 0), -120000, 180000);
        const validLevels = ['unknown', 'heard', 'embassy', 'trade', 'hostile', 'ally'];
        const contactLevel = validLevels.includes(parsed.contactLevel) ? parsed.contactLevel : 'embassy';
        const tradeActive = Boolean(parsed.tradeActive);
        const validSovs = ['independent', 'rival_colony', 'ming_vassal', 'ming_protectorate'];
        const parsedSov = validSovs.includes(parsed.sovereignty) ? parsed.sovereignty : undefined;
        const validWars = ['peace', 'at_war', 'truce'];
        const parsedWar = validWars.includes(parsed.warState) ? parsed.warState : undefined;
        const campaignProgressDelta = Number.isFinite(Number(parsed.campaignProgressDelta))
          ? clamp(Math.round(Number(parsed.campaignProgressDelta)), 0, 80)
          : 0;
        const defenseDelta = Number.isFinite(Number(parsed.defenseDelta))
          ? clamp(Math.round(Number(parsed.defenseDelta)), -25, 10)
          : 0;
        const effectsSummary = Array.isArray(parsed.effectsSummary)
          ? parsed.effectsSummary.map(s => String(s).trim()).filter(Boolean).slice(0, 5)
          : [`${profile.name}态度 ${attDelta > 0 ? '+' : ''}${attDelta}`];

        return {
          regionId,
          regionName: profile.name,
          missionKind,
          attitudeDelta: attDelta,
          contactLevel,
          tradeActive,
          sphere: parsedSov === 'ming_vassal' || parsedSov === 'ming_protectorate' ? 'ming' : undefined,
          sovereignty: parsedSov,
          warState: parsedWar,
          campaignProgressDelta,
          defenseDelta,
          silverDelta,
          outcome: {
            kind: 'diplomacy',
            decreeText: cleanPrompt || `${mLabel} · ${profile.name}`,
            outcomeTier: String(parsed.outcomeTier || '万国来朝').slice(0, 16),
            headline: String(parsed.headline || `${profile.name}遣使奉表回应天朝`).trim().slice(0, 60),
            narrative: parsed.narrative.trim().slice(0, 420),
            effectsSummary: effectsSummary.join(' · '),
            courtReaction: parsed.courtReaction || {
              speaker: profile.rulerTitle,
              title: profile.name,
              line: '天朝远德泽被四海，敝邦敢不谨遵国书！',
            },
            source: 'llm',
          },
          foreshadow:
            parsed.foreshadowTitle && parsed.foreshadowSummary
              ? {
                  title: String(parsed.foreshadowTitle).trim().slice(0, 28),
                  sourceVenue: `坤舆 · ${profile.name}`,
                  seedSummary: String(parsed.foreshadowSummary).trim().slice(0, 120),
                  ownerName: profile.rulerTitle,
                  dueInDays: 2,
                  severity: 'high',
                }
              : null,
          source: 'llm',
        };
      }
    } catch {
      // Fall through cleanly to offline global diplomacy synthesizer
    }
  }

  const rng = new SeededRng(perceivedView?.meta?.seed ?? 20261225).fork(
    `kunyu:${perceivedView?.meta?.turn || 1}:${regionId}:${missionKind}:${cleanPrompt.slice(0, 16)}`
  );

  let attitudeDelta = 10;
  let contactLevel = curNode.contactLevel || 'embassy';
  let tradeActive = Boolean(curNode.tradeActive);
  let silverDelta = 0;
  let sphere;
  let sovereignty;
  let warState;
  let campaignProgressDelta = 0;
  let defenseDelta = 0;
  let outcomeTier = '万国来朝';
  let headline = '';
  let narrative = '';
  let reactionLine = '';
  let foreshadow = null;

  if (missionKind === 'invade' || /征伐|出兵|攻打|远征|踏平|奇袭|水师攻|讨伐/.test(cleanPrompt)) {
    const garrisonVals = Object.values(perceivedView?.militaryView?.garrisons || {});
    const avgGarrisonMorale = garrisonVals.length
      ? garrisonVals.reduce((sum, g) => sum + Number(g?.morale ?? 55), 0) / garrisonVals.length
      : 55;
    const empPower =
      (Number(perceivedView?.emperorView?.prestige ?? 55) + Number(perceivedView?.emperorView?.dread ?? 35)) / 2;
    const mingPower = 55 + avgGarrisonMorale * 0.45 + empPower * 0.25;
    const rawGain = clamp(Math.round(44 + (mingPower - curDefense) * 0.55 + rng.nextInt(-6, 12)), 26, 78);
    const nextProg = clamp(curProgress + rawGain, 0, 100);
    campaignProgressDelta = rawGain;
    defenseDelta = -rng.nextInt(12, 22);
    attitudeDelta = -rng.nextInt(18, 25);
    if (nextProg >= 100) {
      warState = 'peace';
      sovereignty = 'ming_vassal';
      sphere = 'ming';
      contactLevel = 'ally';
      tradeActive = true;
      silverDelta = rng.nextInt(90000, 170000);
      outcomeTier = '犁庭扫穴';
      headline = `大明王师攻克${profile.name}！城下之盟称臣纳贡！`;
      narrative = `天子兴师远征${profile.name}，水陆雄师炮火齐发，一举击溃敌军最后防线（征讨进度达 100%）！${profile.rulerTitle}出城请降，奉上战利银两与国玺，正式归入【大明朝贡势力范围】，从此岁岁纳贡称臣！`;
      reactionLine = '天朝神威难敌！敝邦愿去号称臣、永作大明藩属，只求陛下息兵安民！';
    } else {
      warState = 'at_war';
      contactLevel = 'hostile';
      silverDelta = -rng.nextInt(45000, 95000);
      outcomeTier = '铁血远征';
      headline = `大明水陆雄师进逼${profile.name}，战线推进至 ${nextProg}%！`;
      narrative = `大明远征舰队与精锐营兵直扑${profile.name}！激战数旬，击毁其沿海炮台与前哨（守备 ${defenseDelta}），战果推进至 ${nextProg}%！再遣大军乘胜追击即可破城称臣，或可顺势勒令其纳表为附庸。`;
      reactionLine = '大明竟真敢兴兵万里而来？！传令死守要塞，急向盟邦求援！';
      foreshadow = {
        title: `${profile.name}前线捷报与军需急催`,
        sourceVenue: `坤舆 · ${profile.name}`,
        seedSummary: `远征军已在${profile.name}站稳脚跟（战局 ${nextProg}%），敌军残部犹在顽抗，可继续推进一举破城。`,
        ownerName: '远征水师提督',
        dueInDays: 2,
        severity: 'high',
      };
    }
  } else if (missionKind === 'vassalize' || /册封|附庸|称臣|归顺|藩属|纳贡/.test(cleanPrompt)) {
    const canSubjugate =
      curSovereignty === 'ming_vassal' ||
      curProgress >= 65 ||
      curAttitude >= 38 ||
      curDefense <= 36;
    if (canSubjugate) {
      sovereignty = 'ming_vassal';
      sphere = 'ming';
      warState = 'peace';
      contactLevel = 'ally';
      tradeActive = true;
      attitudeDelta = rng.nextInt(10, 18);
      silverDelta = rng.nextInt(55000, 120000);
      outcomeTier = '万国来朝';
      headline = `敕封${profile.name}为大明藩属！版图声威再扩四海！`;
      narrative = `天子颁下金印诰命赴${profile.name}！${profile.rulerTitle}感怀天威与通商之利，北面叩首受封，正式成为【大明附庸藩属】！即日起${profile.name}划入大明势力范围，每季自动向太仓缴纳藩属岁贡白银！`;
      reactionLine = '臣谨奉大明正朔与金印册封，世世修贡，永为天朝屏藩！';
    } else {
      attitudeDelta = rng.nextInt(-4, 6);
      defenseDelta = -5;
      silverDelta = -25000;
      outcomeTier = '不卑不亢';
      headline = `${profile.name}尚存观望，未肯轻受册封（需先增好感或兴兵削防）`;
      narrative = `天使持诏宣谕${profile.name}称臣，然${profile.rulerTitle}自恃城坚兵厚（守备 ${curDefense}、当前态度 ${curAttitude}），婉辞称臣，仅设宴款待天使。建议先「结好盟约」提至态度 ≥ 38，或「离间削防 / 兴师远征」挫其锐气后再行册封！`;
      reactionLine = '大明礼仪之邦我等素所敬仰，但称臣纳贡事关国体，容后再议！';
    }
  } else if (missionKind === 'annex' || /都护府|直辖|吞并|设省|改土/.test(cleanPrompt)) {
    const canAnnex = curSovereignty === 'ming_vassal' || curProgress >= 75 || curDefense <= 26;
    if (canAnnex) {
      sovereignty = 'ming_protectorate';
      sphere = 'ming';
      warState = 'peace';
      contactLevel = 'ally';
      tradeActive = true;
      attitudeDelta = -6;
      silverDelta = -65000;
      outcomeTier = '开疆拓土';
      headline = `于${profile.name}正式置「大明都护府」！海外赤金版图确立！`;
      narrative = `陛下力排众议，在${profile.name}正式设立大明都护府，派驻总兵官与市舶提举，直接接管港口关税与矿脉！虽初期开府耗费军资，但此后该地每季贡银翻倍，成为大明经略四海的铁血桥头堡！`;
      reactionLine = '从今而后，此间关隘港埠皆悬大明龙旗，万商辐辏不敢犯禁！';
    } else {
      attitudeDelta = -10;
      silverDelta = -30000;
      outcomeTier = '暗潮涌动';
      headline = `${profile.name}守备尚存，强设都护遇阻（须先攻破或纳为附庸）`;
      narrative = `欲于${profile.name}直设都护府，然当地军政未服（战局 ${curProgress}%、守备 ${curDefense}），须先兴师推进战局至 75% 以上，或先册封为大明附庸后再改土设府！`;
      reactionLine = '天朝未克我城而欲置官管辖，岂非轻视敝邦将士？！';
    }
  } else if (missionKind === 'subvert' || /离间|策反|细作|禁运|瓦解/.test(cleanPrompt)) {
    defenseDelta = -rng.nextInt(14, 22);
    attitudeDelta = -rng.nextInt(6, 12);
    silverDelta = -35000;
    outcomeTier = '暗潮涌动';
    headline = `锦衣海商暗线策反成功！${profile.name}防务大乱（守备 ${defenseDelta}）`;
    narrative = `大明密使潜入${profile.name}，重金结交当地土酋与失意商帮，散布流言离间其守军与泰西宗主！敌城内讧渐起、防务陡降，此刻无论是乘势劝降还是出兵远征皆事半功倍！`;
    reactionLine = '城中竟有细作勾结华商作乱？速闭城门清查奸细！';
  } else if (missionKind === 'trade' || /商|银|丝|瓷|茶|货|贸易|互市/.test(cleanPrompt)) {
    attitudeDelta = rng.nextInt(10, 18);
    contactLevel = 'trade';
    tradeActive = true;
    silverDelta = regionId === 'luzon' || regionId === 'americas' ? 115000 : regionId === 'japan' || regionId === 'holland' ? 85000 : 65000;
    outcomeTier = '通商利市';
    headline = `${profile.name}欣然开市，大帆船番银驶向月港！`;
    narrative = `大明国书乘季风抵至${profile.name}！${profile.rulerTitle}见天朝准予丝绸、景德瓷与武夷茶互市，喜出望外，立遣满载白银与奇器的商船护送回航，太仓商路顿开！${cleanPrompt ? `（回应圣谕：「${cleanPrompt.slice(0, 26)}」）` : ''}`;
    reactionLine = '愿与大明皇帝永保商航！下季季风一到，双倍番银即刻起航！';
  } else if (missionKind === 'ally' || /盟|联|夹击|助|聘|火炮|历/.test(cleanPrompt)) {
    attitudeDelta = rng.nextInt(14, 22);
    contactLevel = 'ally';
    tradeActive = true;
    silverDelta = regionId === 'india' || regionId === 'papal_rome' ? -35000 : 40000;
    outcomeTier = '万国来朝';
    headline = `${profile.name}与大明结定远洋盟约，西学奇器渐入神州！`;
    narrative = `天子「${cleanPrompt || '协和万邦、互通有无'}」国书令${profile.name}朝野动容！${profile.rulerTitle}特奉上精铜星盘、火炮图谱与方物重礼，誓与大明互为声援、牵制四方海寇与强敌！`;
    reactionLine = '天朝既有万里气魄，敝邦愿派巧匠随使赴京效力！';
    foreshadow = {
      title: `${profile.name}远洋特使抵港`,
      sourceVenue: `坤舆 · ${profile.name}`,
      seedSummary: `${profile.name}已答应遣使携带珍奇火器图谱或白银航海赴华，不日将抵月港引发朝野激辩。`,
      ownerName: profile.rulerTitle,
      dueInDays: 2,
      severity: 'medium',
    };
  } else if (missionKind === 'pressure' || /压|打|舰|炮|战|罚|逐|威/.test(cleanPrompt)) {
    attitudeDelta = rng.nextInt(-18, -8);
    contactLevel = attitudeDelta <= -14 ? 'hostile' : 'heard';
    silverDelta = rng.chance(0.55) ? 75000 : 0;
    outcomeTier = '暗潮涌动';
    headline = `大明耀武${profile.name}，远邦震栗亦暗生戒备！`;
    narrative = `天朝严旨「${cleanPrompt || '谨守航界、勿扰东海商旅'}」传抵${profile.name}！${profile.rulerTitle}虽惊惧大明天威、${silverDelta > 0 ? '连夜缴纳罚银赔礼，' : '口头收敛锋芒，'}然暗地里亦加紧修筑炮台、拉拢他国舰队以待变局。`;
    reactionLine = '我等暂退三舍……但大洋辽阔，来日方长，请皇帝好自为之！';
    foreshadow = {
      title: `${profile.name}暗聚战船图谋报复`,
      sourceVenue: `坤舆 · ${profile.name}`,
      seedSummary: `受天朝施压后，${profile.name}暗中整备舰队并试探东南海防，数日后或有海上急报。`,
      ownerName: profile.rulerTitle,
      dueInDays: 2,
      severity: 'high',
    };
  } else {
    attitudeDelta = rng.nextInt(6, 12);
    contactLevel = 'embassy';
    silverDelta = curNode.fogLevel === 'fogged' ? -25000 : 25000;
    outcomeTier = '破雾开海';
    headline = `大明远洋宝船破雾抵${profile.name}！虚实军力与海图全数探明！`;
    narrative = `奉天子命遣宝船舰队乘季风劈波斩浪，首次冲破未知海雾抵达${profile.name}！${profile.rulerTitle}惊见大明巨舰云帆蔽日，以礼延见。舰队详绘周边海道、测得当地守备军力（${curDefense}）与所属势力虚实，并顺势打探出邻邦风闻！`;
    reactionLine = '早就听闻东方大明有郑和宝船之威，今日果见天朝巨舰破浪而来！';
  }

  const effectsList = [
    `${profile.name}态度 ${attitudeDelta > 0 ? '+' : ''}${attitudeDelta}`,
    campaignProgressDelta > 0 ? `征讨推进 +${campaignProgressDelta}%` : '',
    defenseDelta < 0 ? `敌军守备 ${defenseDelta}` : '',
    sovereignty === 'ming_vassal' ? '✦ 晋为大明附庸藩属' : sovereignty === 'ming_protectorate' ? '✦ 置大明都护府' : '',
    silverDelta > 0 ? `太仓进项 +${(silverDelta / 10000).toFixed(1)}万两` : silverDelta < 0 ? `军资使费 ${(silverDelta / 10000).toFixed(1)}万两` : '',
    tradeActive ? '已开通远洋互市' : '',
  ].filter(Boolean);

  return {
    regionId,
    regionName: profile.name,
    missionKind,
    attitudeDelta,
    contactLevel,
    tradeActive,
    sphere,
    sovereignty,
    warState,
    campaignProgressDelta,
    defenseDelta,
    fogLevel: 'known',
    silverDelta,
    outcome: {
      kind: 'diplomacy',
      decreeText: cleanPrompt || `${mLabel} · ${profile.name}`,
      outcomeTier,
      headline,
      narrative,
      effectsSummary: effectsList.join(' · '),
      courtReaction: {
        speaker: profile.rulerTitle,
        title: profile.name,
        line: reactionLine,
      },
      source: 'offline_kunyu',
    },
    foreshadow,
    source: 'offline_kunyu',
  };
}

/**
 * Generates a vivid AI-flavored court/harem backlash/commentary outcome when the Emperor skips court
 * to indulge in the harem, gardens, archery grounds, or night markets!
 */
export function buildIndulgeOutcome(destination, emperorSummary, perceivedView) {
  const absent = (emperorSummary?.absentCourtStreak || 0) + 1;
  const harem = destination === 'harem' ? (emperorSummary?.haremDaysStreak || 0) + 1 : emperorSummary?.haremDaysStreak || 0;
  const cal = perceivedView?.calendar || {};
  const grandSecName =
    Object.values(perceivedView?.courtView?.ministers || {}).find(m => m.officeId === 'grand_secretary')?.name ||
    '内阁首辅';
  const eunuchName =
    Object.values(perceivedView?.courtView?.ministers || {}).find(m => m.officeId === 'ceremonial_eunuch')?.name ||
    '司礼监掌印';

  if (destination === 'harem') {
    return {
      kind: 'lifestyle',
      decreeText: '今日罢朝 · 径入后宫',
      outcomeTier: absent >= 3 ? '春宵苦短' : '偷得浮生',
      headline: absent >= 3 ? `连罢早朝 ${absent} 日！六宫恩浓而前朝议论沸腾` : '「从此君王不早朝？」——径幸椒房温柔乡',
      narrative:
        absent >= 3
          ? `奉天门文武百官在寒风中空候两刻钟，闻传「今日免朝」，东林御史红着眼眶联名起草《恳请御朝疏》！与此同时，司礼监·${eunuchName}笑眯眯接过奏折箱代拟票批，而深宫锦帐内却暖香袭人……`
          : `陛下挥手传免早朝，一身常服径赴坤宁/西宫赏雪听曲，劳心疲惫一扫而空！外朝${grandSecName}摇头长叹，后宫却传来笑语盈盈（连入后宫 ${harem} 日）。`,
      effectsSummary: `劳心 -12 · 龙体 +4 · 罢朝 ${absent} 日 · 后宫眷恋 ${harem} 日`,
      courtReaction: {
        speaker: eunuchName,
        title: '司礼监掌印',
        line:
          absent >= 3
            ? '皇爷放心歇着，前朝那些唠叨折子奴婢替您先收着，天塌不下来！'
            : '老奴已传旨百官各回部院办事，今夜六宫灯火绝不敢误了皇爷清兴。',
      },
      source: 'offline_lifestyle',
    };
  }
  return {
    kind: 'lifestyle',
    decreeText: '今日罢朝 · 随性逸游',
    outcomeTier: '逍遥圣君',
    headline: `天子罢朝一日游乐，${cal.dynastyName || '大明'}市井津津乐道`,
    narrative: `陛下暂抛堆积如山的红本奏折，换下衮服潇洒逍遥去也！朝堂清流虽啧有烦言，帝心却难得豁然开朗（已罢朝 ${absent} 日）。`,
    effectsSummary: `劳心 -12 · 龙体 +3 · 罢朝 ${absent} 日`,
    courtReaction: {
      speaker: grandSecName,
      title: '内阁首辅',
      line: '臣不敢苛责圣上劳逸相济，只望皇爷玩兴既尽，仍以九边社稷为重！',
    },
    source: 'offline_lifestyle',
  };
}

/**
 * Imperial Examination Champion Generator (`generateImperialExamCandidate`)
 * Powers `HOLD_IMPERIAL_EXAM` -> `RECRUIT_EXAM_MINISTER`.
 */
const EXAM_CANDIDATE_POOL = Object.freeze([
  {
    name: '陈子龙',
    focus: 'military',
    factionId: 'imperial_loyalist',
    governance: 84,
    loyalty: 88,
    integrity: 90,
    ambition: 42,
    prestige: 76,
    specialty: '海防兵策·经世诗文',
    examEssay: '策论直指「以东南番银铸红夷火器、以实学整饬九边卫所」，笔锋凛然，主考拍案叹绝！',
  },
  {
    name: '黄宗羲',
    focus: 'fiscal',
    factionId: 'qingliu',
    governance: 89,
    loyalty: 79,
    integrity: 93,
    ambition: 36,
    prestige: 80,
    specialty: '赋役清丈·史学大儒',
    examEssay: '策论力陈「天下之大害惟君私之，必均田清丈、省宗藩冗禄而后太仓可盈」，言辞峭直振聋发聩！',
  },
  {
    name: '顾炎武',
    focus: 'integrity',
    factionId: 'imperial_loyalist',
    governance: 91,
    loyalty: 86,
    integrity: 94,
    ambition: 32,
    prestige: 82,
    specialty: '郡县考成·舆地实学',
    examEssay: '策论倡导「天下兴亡匹夫有责」，详考十三省漕道险隘与矿盐利弊，诚经国干才！',
  },
  {
    name: '宋应星',
    focus: 'fiscal',
    factionId: 'imperial_loyalist',
    governance: 86,
    loyalty: 85,
    integrity: 88,
    ambition: 28,
    prestige: 74,
    specialty: '格物火器·水利农工',
    examEssay: '策论弃八股空谈而献「水车水利、冶铁铸炮与火药配比」实录，满堂词臣皆惊叹奇才！',
  },
  {
    name: '史可法',
    focus: 'military',
    factionId: 'qingliu',
    governance: 82,
    loyalty: 95,
    integrity: 93,
    ambition: 26,
    prestige: 78,
    specialty: '忠肝铁骨·督师安民',
    examEssay: '策论恳切痛陈「恤民心以固根本、严军纪以安江北」，忠义之气透纸而出！',
  },
  {
    name: '张煌言',
    focus: 'military',
    factionId: 'military_nobles',
    governance: 80,
    loyalty: 92,
    integrity: 89,
    ambition: 45,
    prestige: 73,
    specialty: '舟师海战·辽东奇谋',
    examEssay: '策论独辟蹊径议「联合舟师扼守辽东海道、绝敌后勤」，极具奇袭兵家气象！',
  },
  {
    name: '孙承宗',
    focus: 'integrity',
    factionId: 'imperial_loyalist',
    governance: 90,
    loyalty: 90,
    integrity: 87,
    ambition: 38,
    prestige: 83,
    specialty: '关宁筑城·统筹全局',
    examEssay: '策论纵论「筑城屯田、稳扎稳打五年定辽」，气象宏阔，堪称宰辅之器！',
  },
]);

export async function generateImperialExamCandidate(
  { focus = 'any', customPrompt = '', chosenName = '', existingNames = [], perceivedView, gameId = 'local' } = {},
  agent = null,
  acceptAgent = null
) {
  const ctx = buildAiWorldContext(perceivedView);
  const takenSet = new Set(existingNames || []);
  const cleanPrompt = String(customPrompt || '').trim().slice(0, 120);
  const cleanChosenName = String(chosenName || '').trim().slice(0, 10);

  if (typeof agent === 'function') {
    try {
      const system = [
        '你是《天命·山河》的「文华殿殿试主考」。天子诏开恩科抡才，请从天下寒士中拟出 1 位极具明代历史气韵、绝不与现有重臣重名的今科状元，并附殿试对策精华与榜眼探花短评。全中文，严禁英文术语！',
        cleanPrompt ? `【天子特别旨意】务必贴合陛下心愿生成此人：${cleanPrompt}` : '',
        '严格返回纯 JSON（不要 Markdown）：',
        '{"name":"2~3字古雅姓名","factionId":"qingliu|imperial_loyalist|military_nobles|consort_kin","governance":68..93,"loyalty":72..94,"integrity":65..95,"ambition":24..60,"prestige":64..85,"specialty":"4~10字专长","examEssay":"40~100字对策精华","otherRanksNote":"20~55字榜眼探花侧评"}',
      ].filter(Boolean).join('\n');
      const response = await invokeAgentWithTimeout(
        agent,
        buildLogicCallArgs({
          id: `${gameId}:imperial-exam`,
          system,
          prompt: JSON.stringify({
            focus,
            customPrompt: cleanPrompt || undefined,
            chosenName: cleanChosenName || undefined,
            era: ctx.digest.era,
            arrearsReported: ctx.digest.arrearsReported,
            avoidNames: [...takenSet].slice(0, 20),
          }),
          aiConfig: perceivedView?.emperorView?.aiConfig,
        }),
        45000
      );
      const parsed = extractJsonObject(response?.text);
      const resolvedName = cleanChosenName || String(parsed?.name || '').trim().slice(0, 10);
      if (parsed && resolvedName.length >= 2 && !takenSet.has(resolvedName)) {
        acceptAgent?.(response);
        const validFactions = ['qingliu', 'imperial_loyalist', 'military_nobles', 'consort_kin'];
        return {
          name: resolvedName,
          factionId: validFactions.includes(parsed.factionId) ? parsed.factionId : 'imperial_loyalist',
          governance: clamp(Math.round(Number(parsed.governance) || 82), 65, 94),
          loyalty: clamp(Math.round(Number(parsed.loyalty) || 84), 60, 95),
          integrity: clamp(Math.round(Number(parsed.integrity) || 85), 55, 95),
          ambition: clamp(Math.round(Number(parsed.ambition) || 35), 20, 75),
          prestige: clamp(Math.round(Number(parsed.prestige) || 72), 55, 90),
          specialty: String(parsed.specialty || '经世实学').trim().slice(0, 24),
          examEssay: String(parsed.examEssay || '对策切中时弊，条理分明。').trim().slice(0, 160),
          otherRanksNote: String(parsed.otherRanksNote || '榜眼探花亦俱系一时俊彦，已分派翰林历练。').trim().slice(0, 90),
          source: 'llm',
        };
      }
    } catch {
      // Fall through cleanly to classical candidate pool
    }
  }

  const rng = new SeededRng(perceivedView?.meta?.seed ?? 20261225).fork(
    `exam:t${perceivedView?.meta?.turn || 1}:${existingNames.length}:${focus}:${cleanPrompt}`
  );
  let pool = EXAM_CANDIDATE_POOL.filter(c => !takenSet.has(c.name));
  if (focus && focus !== 'any') {
    const fMatches = pool.filter(c => c.focus === focus);
    if (fMatches.length > 0) pool = fMatches;
  }
  const picked =
    pool.length > 0
      ? rng.pick(pool)
      : {
          name: `沈秉策`,
          factionId: 'imperial_loyalist',
          governance: rng.nextInt(76, 89),
          loyalty: rng.nextInt(78, 92),
          integrity: rng.nextInt(78, 94),
          ambition: rng.nextInt(25, 48),
          prestige: rng.nextInt(68, 82),
          specialty: '钱谷兵农·经世致用',
          examEssay: '策论纵横开阖，直陈裁抑冗费、振刷考成与安抚九边三策，切中时弊！',
        };

  return {
    ...picked,
    name: cleanChosenName || picked.name,
    specialty: cleanPrompt ? cleanPrompt.slice(0, 20) : picked.specialty,
    examEssay: cleanPrompt
      ? `殿试对策紧扣圣意「${cleanPrompt.slice(0, 36)}」，条分缕析，字字切中肯綮！`
      : picked.examEssay,
    otherRanksNote: '榜眼、探花亦已赐同进士出身，入翰林院编修储才以备大用。',
    source: 'offline_exam',
  };
}

/**
 * Imperial Harem Selection Candidate Generator (`generateHaremSelectionCandidate`)
 * Powers `HOLD_HAREM_SELECTION` -> `INDUCT_CONSORT`.
 */
const HAREM_CANDIDATE_POOL = Object.freeze([
  {
    name: '陈圆圆',
    rankTitle: '才人',
    clanName: '苏松名门',
    favor: 64,
    health: 84,
    scheming: 44,
    personality: '绝色善歌·柔婉聪慧',
    secretNote: '出身江南梨园名门，妙音惊艳宫阙，然暗中颇受江南商绅托请关照。',
    preference: 'grace',
  },
  {
    name: '柳如是',
    rankTitle: '贵人',
    clanName: '吴江寒门',
    favor: 60,
    health: 86,
    scheming: 56,
    personality: '诗画冠世·刚烈知兵',
    secretNote: '胸藏古今策论与文人清流人脉，可助天子暗察江南东林动向。',
    preference: 'wit',
  },
  {
    name: '李香君',
    rankTitle: '选侍',
    clanName: '秦淮清流',
    favor: 58,
    health: 82,
    scheming: 42,
    personality: '傲骨铮铮·忠贞明理',
    secretNote: '虽出身微贱却疾恶如仇，敢于在御前直言讽刺奸佞权臣。',
    preference: 'wit',
  },
  {
    name: '陆令仪',
    rankTitle: '嫔',
    clanName: '畿辅勋戚',
    favor: 62,
    health: 88,
    scheming: 52,
    personality: '雍容端丽·精于理家',
    secretNote: '娘家与京畿旧勋往来密切，若善加笼络可稳固外朝勋戚向背。',
    preference: 'clan',
  },
  {
    name: '沈青蘅',
    rankTitle: '贵人',
    clanName: '杭州书香',
    favor: 66,
    health: 85,
    scheming: 34,
    personality: '温婉娴雅·擅调香煮茗',
    secretNote: '最擅疏解君王批折劳心之苦，与中宫和睦相处不争锋芒。',
    preference: 'grace',
  },
  {
    name: '董小宛',
    rankTitle: '才人',
    clanName: '如皋清门',
    favor: 63,
    health: 80,
    scheming: 36,
    personality: '蕙质兰心·精烹御膳',
    secretNote: '巧手善制江南药膳参汤，常侍夜读以调养天子圣躬。',
    preference: 'grace',
  },
]);

export async function generateHaremSelectionCandidate(
  { preference = 'any', customPrompt = '', chosenName = '', existingNames = [], perceivedView, gameId = 'local' } = {},
  agent = null,
  acceptAgent = null
) {
  const ctx = buildAiWorldContext(perceivedView);
  const takenSet = new Set(existingNames || []);
  const cleanPrompt = String(customPrompt || '').trim().slice(0, 120);
  const cleanChosenName = String(chosenName || '').trim().slice(0, 10);

  if (typeof agent === 'function') {
    try {
      const system = [
        '你是《天命·山河》的「司礼监选妃录」。天子钦点选秀，请遴选 1 位绝不与现有六宫重名、极富宋明古韵与性格反差的佳人入宫（纯中文，严禁英文术语）。',
        cleanPrompt ? `【天子特别心意】请严格按陛下要求塑造此位新妃：${cleanPrompt}` : '',
        '严格返回纯 JSON（不要 Markdown）：',
        '{"name":"2~3字典雅姓名","rankTitle":"才人|选侍|贵人|嫔","clanName":"4字内娘家门第","favor":52..72,"health":76..92,"scheming":28..64,"personality":"8~14字性情标签","secretNote":"30~75字暗藏身世与前朝联动伏笔"}',
      ].filter(Boolean).join('\n');
      const response = await invokeAgentWithTimeout(
        agent,
        buildLogicCallArgs({
          id: `${gameId}:harem-selection`,
          system,
          prompt: JSON.stringify({
            preference,
            customPrompt: cleanPrompt || undefined,
            chosenName: cleanChosenName || undefined,
            era: ctx.digest.era,
            avoidNames: [...takenSet].slice(0, 16),
          }),
          aiConfig: perceivedView?.emperorView?.aiConfig,
        }),
        45000
      );
      const parsed = extractJsonObject(response?.text);
      const resolvedName = cleanChosenName || String(parsed?.name || '').trim().slice(0, 10);
      if (parsed && resolvedName.length >= 2 && !takenSet.has(resolvedName)) {
        acceptAgent?.(response);
        return {
          name: resolvedName,
          rankTitle: ['才人', '选侍', '贵人', '嫔'].includes(parsed.rankTitle) ? parsed.rankTitle : '才人',
          clanName: String(parsed.clanName || '寒素清门').trim().slice(0, 12),
          favor: clamp(Math.round(Number(parsed.favor) || 60), 40, 80),
          health: clamp(Math.round(Number(parsed.health) || 84), 60, 95),
          scheming: clamp(Math.round(Number(parsed.scheming) || 40), 20, 75),
          personality: String(parsed.personality || '温婉灵秀').trim().slice(0, 24),
          secretNote: String(parsed.secretNote || '初入宫阙，仪态端方。').trim().slice(0, 120),
          source: 'llm',
        };
      }
    } catch {
      // Fall through cleanly to offline pool
    }
  }

  const rng = new SeededRng(perceivedView?.meta?.seed ?? 20261225).fork(
    `select_consort:t${perceivedView?.meta?.turn || 1}:${existingNames.length}:${preference}:${cleanPrompt}`
  );
  let pool = HAREM_CANDIDATE_POOL.filter(c => !takenSet.has(c.name));
  if (preference && preference !== 'any') {
    const pMatches = pool.filter(c => c.preference === preference);
    if (pMatches.length > 0) pool = pMatches;
  }
  const picked =
    pool.length > 0
      ? rng.pick(pool)
      : {
          name: `顾映雪`,
          rankTitle: '才人',
          clanName: '金陵书香',
          favor: 62,
          health: 86,
          scheming: 38,
          personality: '冰雪聪明·工于丹青',
          secretNote: '久慕宫廷礼乐，初入禁苑静候圣裁。',
        };

  return {
    ...picked,
    name: cleanChosenName || picked.name,
    personality: cleanPrompt ? cleanPrompt.slice(0, 20) : picked.personality,
    secretNote: cleanPrompt
      ? `应圣意特选入宫（${cleanPrompt.slice(0, 42)}），风姿独绝，六宫侧目。`
      : picked.secretNote,
    source: 'offline_selection',
  };
}

/**
 * Optional AI Historian Polish for Temple Title & Posthumous Verdict (`polishTempleVerdictComment`)
 */
export async function polishTempleVerdictComment(verdict, perceivedView, agent = null, acceptAgent = null) {
  if (typeof agent !== 'function' || !verdict) return verdict?.historianVerdict || '';
  try {
    const ctx = buildAiWorldContext(perceivedView);
    const system =
      '你是《明史》修撰太史公。根据规则评定出的真实庙号、谥号与在位实绩，撰写一段兼具春秋笔法、大气沉郁的《史臣曰》总评（50~110字，纯中文严禁英文术语，不可捏造数据）。严格返回纯 JSON：{"commentary":"史臣曰：..."}';
    const response = await invokeAgentWithTimeout(
      agent,
      buildLogicCallArgs({
        id: `local:temple-verdict`,
        system,
        prompt: JSON.stringify({
          fullTitle: verdict.fullTitle,
          score: verdict.score,
          grade: verdict.grade,
          meritTags: verdict.meritTags,
          metrics: verdict.metrics,
          emperorPersona: ctx.emperor.personaTitle,
        }),
        aiConfig: perceivedView?.emperorView?.aiConfig,
      }),
      45000
    );
    const parsed = extractJsonObject(response?.text);
    if (parsed && typeof parsed.commentary === 'string' && parsed.commentary.trim().length >= 16) {
      acceptAgent?.(response);
      return parsed.commentary.trim().slice(0, 260);
    }
  } catch {
    // Keep deterministic verdict commentary
  }
  return verdict.historianVerdict || '';
}

/**
 * Rich Literary Chamber Intimacy Scene Generator (`composeHaremChamberScene`)
 * Powers `HAREM_CHAMBER_INTIMATE` — safe, lush, evocative Song-Ming classical romance prose
 * supporting all 4 DSH Tavern `narrativeStyle` modes + `customAuthorNote` LLM passthrough.
 */
const CHAMBER_ACTION_LABELS = Object.freeze({
  bathe: '赐浴更衣',
  bedchamber: '红帐侍寝',
  wine: '合卺微醺',
  gift: '赏赐珠翠',
  promote: '晋封位分',
  pillow_talk: '枕边密语',
  cold_palace: '禁足冷宫',
});

export async function composeHaremChamberScene(
  {
    consort,
    action = 'wine',
    perceivedView,
    narrativeStyle = null,
    proseLength = null,
    writerPreset = null,
    customAuthorNote = null,
    hostStoryPrefix = '',
    playerNote = '',
    outcomeMeta = {},
    gameId = 'local',
    aiConfig = null,
    useConversation = false,
  } = {},
  agent = null,
  acceptAgent = null
) {
  const cfg = aiConfig || perceivedView?.emperorView?.aiConfig || {};
  const effStyle = narrativeStyle || cfg.narrativeStyle || 'palace_romance';
  const effLength = proseLength || cfg.proseLength || 'standard';
  const effPreset = writerPreset ?? cfg.writerPreset ?? '';
  const effNote = customAuthorNote ?? cfg.customAuthorNote ?? '';
  const lengthSpec = resolveProseLength(effLength);

  const actionLabel = CHAMBER_ACTION_LABELS[action] || '夜召侍奉';
  const consortName = consort?.name || '六宫佳人';
  const consortTitle = consort?.title || '宫妃';
  const archetype = consort?.personaArchetype || '';
  const ctx = buildAiWorldContext(perceivedView, { viewerRole: 'consort', consortId: consort?.id });
  const cal = perceivedView?.calendar || {};
  const styleSpec = resolveNarrativeStyle(effStyle);
  const styleDirective = buildStylePromptSuffix({
    narrativeStyle: effStyle,
    proseLength: effLength,
    writerPreset: effPreset,
    customAuthorNote: effNote,
    hostStoryPrefix,
  });

  let aiFallbackReason = null;

  if (typeof agent === 'function') {
    try {
      setLastAiError(agent, null);
      const system = [
        `你是《天命·山河》中真实活着的${cal.dynastyName || '大明'}深宫人物：${consortTitle}「${consortName}」（人设：${consort?.bio || '蕙质兰心、各有性情'}）。`,
        styleDirective,
        '【输出铁律】直接输出纯中文深宫文学小说正文（分自然段展开红烛光影、细微动作、气息氛围、神态心理与鲜活对白）。严禁输出 JSON、严禁使用 Markdown 代码块、严禁输出任何英文术语或元说明！',
      ]
        .filter(Boolean)
        .join('\n');

      const promptParts = [
        `【今夜仪节】天子于深宫召见${consortTitle}·${consortName}，举行【${actionLabel}】。`,
        `【当前情势】恩宠 ${consort?.favor ?? 70}/100 · 情愫 ${consort?.intimacy ?? 55}/100 · 醋意 ${consort?.jealousy ?? 20}/100${consort?.pregnancyMonths ? ` · 身怀龙裔第${consort.pregnancyMonths}月` : ''}`,
        playerNote ? `【天子亲口言语/意图】「${String(playerNote).trim().slice(0, 240)}」` : '',
        ctx.npcMemory?.rememberedQuotes?.length
          ? `【你铭记的过往】${ctx.npcMemory.rememberedQuotes.slice(-3).join('；')}`
          : '',
        `【前朝近闻】${ctx.digest?.recentCourtAnnals || '前朝事繁，深宫夜静'}`,
        `请直接演绎今夜「${actionLabel}」的沉浸场景正文，并自然留出可供天子继续互动、追问或缠绵的悬念与呼吸感。`,
        `请严格紧扣天子意图自然书写，并写足【篇幅目标】要求的字数（${lengthSpec.label}：${lengthSpec.charGuide}）！`,
      ];

      const callArgs = buildPersonaCallArgs({
        gameId,
        seed: perceivedView?.meta?.seed ?? 20261225,
        personId: consort?.id || 'consort',
        personName: consortName,
        roleTitle: consortTitle,
        chapter: `${cal.eraName || '崇祯'}${cal.eraYear || 1}年 · 深宫${actionLabel}`,
        system,
        prompt: promptParts.filter(Boolean).join('\n\n'),
        useConversation,
        aiConfig: cfg,
      });
      callArgs.track = 'writer';

      const response = await invokeAgentWithTimeout(agent, callArgs, lengthSpec.timeoutMs);
      if (response && typeof response.text === 'string' && response.text.trim().length >= 12) {
        // Legacy JSON mock compatibility
        const legacy = tryExtractLegacyJson(response.text);
        if (legacy && typeof legacy.narrative === 'string' && legacy.narrative.trim().length >= 12) {
          acceptAgent?.(response);
          return {
            headline: String(legacy.headline || `${actionLabel} · ${consortName}`).trim().slice(0, 48),
            narrative: legacy.narrative.trim().slice(0, lengthSpec.maxChars),
            whisperLine: String(legacy.whisperLine || '陛下万望保重龙体，妾身愿常伴君侧。').trim().slice(0, 260),
            partnerMood: String(legacy.partnerMood || '含情垂眸').trim().slice(0, 12),
            memoryQuote: String(legacy.memoryQuote || `${actionLabel}之夜，深宫灯暖`).trim().slice(0, 48),
            foreshadow:
              legacy.foreshadowTitle && legacy.foreshadowSummary
                ? {
                    title: String(legacy.foreshadowTitle).trim().slice(0, 28),
                    sourceVenue: `椒房 · ${consortName}`,
                    seedSummary: String(legacy.foreshadowSummary).trim().slice(0, 120),
                    ownerName: consortName,
                    dueInDays: 2,
                    severity: 'medium',
                  }
                : null,
            choices: buildDynamicProseChoices({ partnerName: consortName, isConsort: true, venueId: 'harem_night', turnCount: 1 }),
            styleLabel: styleSpec.label,
            aiFallbackReason: null,
            source: 'llm',
          };
        }

        // Primary Unshackled Pure-Prose Path!
        const pureProse = cleanPureProseText(response.text, lengthSpec.maxChars);
        if (pureProse.length >= 12) {
          acceptAgent?.(response);
          const meta = await extractProseMetadataFast({
            prose: pureProse,
            partner: {
              id: consort?.id,
              name: consortName,
              title: consortTitle,
              rankId: consort?.rankId,
              favor: consort?.favor,
              kind: 'consort',
            },
            venue: { id: 'harem_night', title: `椒房 · ${actionLabel}` },
            playerTone: action === 'cold_palace' ? '拍案震怒' : '温言抚慰',
            playerInput: playerNote || actionLabel,
            turnCount: 1,
            trust: consort?.favor ?? 70,
            fear: consort?.jealousy ?? 20,
            perceivedView,
            gameId,
            aiConfig: cfg,
            agent,
            acceptAgent,
          });
          return {
            headline: `${actionLabel} · ${consortName}`,
            narrative: pureProse,
            stageDirection: meta.stageDirection,
            whisperLine: meta.innerThought || '陛下万望保重龙体，妾身愿常伴君侧。',
            innerThought: meta.innerThought,
            partnerMood: meta.partnerMood,
            memoryQuote: meta.memoryQuote,
            foreshadow: meta.foreshadow || null,
            choices: meta.choices,
            worldEffectsSummary: meta.worldEffectsSummary,
            safeOps: meta.safeOps,
            styleLabel: styleSpec.label,
            aiFallbackReason: null,
            source: 'llm',
          };
        }
      }
      aiFallbackReason = getLastAiError(agent) || '模型返回内容为空或过短，已切本地兜底';
      setLastAiError(agent, aiFallbackReason);
    } catch (err) {
      aiFallbackReason = formatAiErrorMessage(err, lengthSpec.timeoutMs);
      setLastAiError(agent, aiFallbackReason);
    }
  }

  const dancerFlair = archetype === 'exotic_dancer'
    ? '腕间金铃随呼吸发出极轻的清响，西域郁金香混着龙涎幽雾氤氲满室。'
    : '发间步摇随烛影轻轻摇曳，沉水香雾漫过青玉屏风与描金窗棂。';
  const noteEcho = playerNote ? `听闻圣上亲口低语「${String(playerNote).trim().slice(0, 28)}」，她眸光倏然一颤。` : '';

  const offlineMap = {
    bathe: {
      headline: `香汤赐浴 · ${consortName}暖烟解倦`,
      partnerMood: '羞赧温顺',
      narrative:
        `偏殿温池升起淡淡艾草与玫瑰水汽，铜鹤香炉青烟如缕，将白日朝堂上的剑拔弩张尽数隔在朱门之外。${dancerFlair}${noteEcho}\n\n` +
        `${consortName}亲手绞了温热丝帕轻拭天子眉宇间的疲倦，素手微微发抖，眼底映着跳跃的红烛微光，既像畏惧天威，又藏着几分难掩的依恋。一池暖水洗尽龙袍风尘，只余君妃轻声呢喃。`,
      whisperLine: '白日里六部那些吵嚷话听得奴家都心疼陛下，今夜便让温汤化去万机劳瘁罢。',
      memoryQuote: `赐浴暖烟间，${consortName}轻拭圣眉`,
    },
    bedchamber: {
      headline: `红帐春暖 · ${consortName}秉烛承恩`,
      partnerMood: '含情脉脉',
      narrative:
        `宫漏滴至二更，窗外雪意渐深，殿内绯色鲛绡罗帐却缓缓垂落，只漏入一缕柔和的鎏金烛晕。${dancerFlair}${noteEcho}\n\n` +
        `${consortName}倚于绣龙软枕之畔，青丝如墨散落肩头，呼吸清浅温热。她抬眸望进天子深邃眼底，悄然褪去平日六宫端肃的礼数，将一腔柔情尽数交付这深宫长夜；直至五更鼓角隐隐响起，帐中沉香犹温。`,
      whisperLine: '外头都传君心难测，妾身只盼今夜这一盏烛火，能让陛下记得这红帐里的一片真心。',
      memoryQuote: `红帐长夜，与${consortName}执手同眠`,
    },
    wine: {
      headline: `合卺微醺 · ${consortName}浅醉吐真`,
      partnerMood: '微醺柔媚',
      narrative:
        `白玉小案上设着两盏青花暖酒与蜜渍梅果，炉上炭火噼啪作响。${dancerFlair}${noteEcho}\n\n` +
        `酒过三巡，${consortName}双颊染起一层极艳的晚霞微红，眼神渐渐氤氲水汽。她举杯与天子轻碰玉沿，声音软得像三月的春雪化水，平日藏在心底的几分酸意与牵挂，此刻俱随酒香一点点流淌出来。`,
      whisperLine: '陛下……酒入愁肠化作几分真心？前日您去别宫时，妾身这盏灯可一直亮到了三更呢。',
      memoryQuote: `合卺微醺，听${consortName}笑嗔醋意`,
    },
    gift: {
      headline: `恩赏珠翠 · ${consortName}盈盈谢恩`,
      partnerMood: '明艳动容',
      narrative:
        `司礼内侍捧着朱漆描金匣跪呈御前，掀开红绫，里头一柄点翠衔珠凤钗与南洋东珠在灯火下流转华彩。${dancerFlair}${noteEcho}\n\n` +
        `${consortName}凝视御赐珍宝良久，盈盈下拜时袖角拂过青砖微响。比起珠翠本身，她更欣喜天子还记得她随口提过的心愿，抬起头时眼角已泛起一丝温润光华。`,
      whisperLine: '这份珠翠妾身定仔细珍藏；若宫中姐妹问起，妾身只说是陛下怜恤宫寒。',
      memoryQuote: `御赐东珠步摇，${consortName}心花怒放`,
    },
    promote: {
      headline: `丹书晋封 · ${consortName}荣升${consort?.title || '新位'}`,
      partnerMood: '端庄欣慰',
      narrative:
        `礼部金册展开，朱砂御印落下那一刻，殿外宫灯齐明、丝竹清越。${dancerFlair}${noteEcho}\n\n` +
        `${consortName}身着新赐锦绣礼服缓步登阶，眉眼间既添了三分母仪气度，又在望向天子时瞬间融回一汪春水。六宫上下尽皆屏息行礼，暗中盘算着前朝与后宫的新一轮风云消长。`,
      whisperLine: '位分愈高，风浪愈大。妾身誓以这份荣宠为陛下稳住六宫、绝不令外戚生乱！',
      memoryQuote: `金册晋封${consortName}，六宫侧目`,
    },
    pillow_talk: {
      headline: `枕边密语 · ${consortName}暗透前朝`,
      partnerMood: '压声献策',
      narrative:
        `红烛燃去半寸，殿中再无一名值夜内侍。${consortName}半敛长睫凑近天子耳畔，呼出的暖气带着淡淡梅花茶香，字字却直击前朝最隐秘的要害。${dancerFlair}${noteEcho}\n\n` +
        `她说得不疾不徐，既顾及六宫体面，又将外朝几位重臣私下传递的银票与盐引暗线悄然点破。原来深宫锦帐从来不只是温柔乡，亦是九重紫禁最敏锐的耳目之地。`,
      whisperLine: '前儿个宫外递进来的家书里提了一嘴：江南盐商与京中勋贵近日夜夜密会，陛下可要多留个心眼！',
      memoryQuote: `枕边低语，${consortName}暗陈前朝秘辛`,
      foreshadow: {
        title: `${consortName}枕边所泄暗线`,
        sourceVenue: `椒房 · ${consortName}`,
        seedSummary: `${consortName}于枕边悄悄透出江南盐商与外戚私会的消息，数日后或有连环密折呈上御案。`,
        ownerName: consortName,
        dueInDays: 2,
        severity: 'high',
      },
    },
    cold_palace: {
      headline: `冷雨敲阶 · 传旨禁足${consortName}`,
      partnerMood: '惨然失色',
      narrative:
        `一纸冷峻朱谕送抵宫门，廊下宫灯瞬间熄灭半数。${noteEcho}\n\n` +
        `${consortName}闻旨瞬间如坠冰窟，手中茶盏倾覆在锦裙之上，却不敢发出半分哭声。门扉轰然阖上，留她在寂冷深院中独听夜雨滴阶；而宫墙之外，同宗外戚已闻风如惊弓之鸟。`,
      whisperLine: '臣妾自省其身……唯求陛下念及昔日一丝微情，莫要迁怒于寒微无辜之人。',
      memoryQuote: `冷宫禁足，${consortName}独泣长夜`,
    },
  };

  const picked = offlineMap[action] || offlineMap.wine;
  const extendedEnding =
    effStyle === 'tavern_longform' || effStyle === 'palace_unbounded' || effLength === 'longform'
      ? `\n\n窗外更鼓悠远，红烛灯芯轻爆出一朵金花。${consortName}指尖仍轻轻勾着天子龙袍袖缘，呼吸微促而滚烫，仿佛想把这一刻深宫长夜里的余温与呢喃都留住。`
      : '';

  return {
    headline: picked.headline,
    narrative: picked.narrative + extendedEnding,
    stageDirection: `红烛映帐，${consortName}${picked.partnerMood}，殿中暖香浮动。`,
    whisperLine: picked.whisperLine,
    innerThought: picked.whisperLine,
    partnerMood: picked.partnerMood,
    memoryQuote: picked.memoryQuote,
    foreshadow: picked.foreshadow || null,
    choices: buildDynamicProseChoices({
      partnerName: consortName,
      isConsort: true,
      venueId: 'harem_night',
      turnCount: 1,
    }),
    styleLabel: styleSpec.label,
    aiFallbackReason,
    source: 'offline_romance',
  };
}

export { buildAiImperialCounsel };
