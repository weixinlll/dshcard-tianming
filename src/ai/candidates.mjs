import { EXAM_CANDIDATE_POOL, HAREM_CANDIDATE_POOL } from '../data/candidates.mjs';
import { SeededRng } from '../kernel/rng.mjs';
import { clamp } from '../kernel/invariants.mjs';
import { buildAiWorldContext } from './context-builder.mjs';
import { buildLogicCallArgs, invokeAgentWithTimeout, extractJsonObject } from './agent-runtime.mjs';

/**
 * Imperial Examination Champion Generator (`generateImperialExamCandidate`)
 * Powers `HOLD_IMPERIAL_EXAM` -> `RECRUIT_EXAM_MINISTER`.
 */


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
          track: ['military', 'fiscal', 'integrity'].includes(focus) ? focus : inferExamTrack(parsed, cleanPrompt),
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
    track: picked.focus || (['military', 'fiscal', 'integrity'].includes(focus) ? focus : 'fiscal'),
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
          track: ['grace', 'wit', 'clan'].includes(preference) ? preference : inferHaremTrack(parsed, cleanPrompt),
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
    track: picked.preference || (['grace', 'wit', 'clan'].includes(preference) ? preference : 'clan'),
    personality: cleanPrompt ? cleanPrompt.slice(0, 20) : picked.personality,
    secretNote: cleanPrompt
      ? `应圣意特选入宫（${cleanPrompt.slice(0, 42)}），风姿独绝，六宫侧目。`
      : picked.secretNote,
    source: 'offline_selection',
  };
}

function inferExamTrack(parsed, prompt) {
  const text = [prompt, parsed?.specialty, parsed?.examEssay].filter(Boolean).join(' ');
  if (/军|边|兵|海防|辽东|城|驿/.test(text)) return 'military';
  if (/清廉|考成|乡|田|查|民|廉/.test(text)) return 'integrity';
  return 'fiscal';
}

function inferHaremTrack(parsed, prompt) {
  const text = [prompt, parsed?.personality, parsed?.secretNote].filter(Boolean).join(' ');
  if (/书|文|学|诗|画|识字|墨/.test(text)) return 'wit';
  if (/乐|琴|舞|香|膳|医|艺/.test(text)) return 'grace';
  return 'clan';
}
