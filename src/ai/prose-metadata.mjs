import { SeededRng } from '../kernel/rng.mjs';
import { clamp } from '../kernel/invariants.mjs';
import { asksForContribution, fiscalQuestions, fiscalTopic } from './fiscal-dialogue.mjs';
import {
  resolveTrackSelection,
  buildLogicCallArgs,
  invokeAgentWithTimeout,
  tryExtractLegacyJson,
 } from './agent-runtime.mjs';
import { sanitizeAiOps, summarizeOpsInChinese } from './operation-guard.mjs';

export function inferMoodFromProse(prose, tone = '温言抚慰', isConsort = false) {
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

export function buildDynamicProseChoices({ partnerName = '对方', isConsort = false, venueId = 'imperial_garden', turnCount = 1 } = {}) {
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

export function mergeDialogueSafeOps(rawOps, perceivedView) {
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
  const contribution = asksForContribution(playerStr);
  if (contribution && !/不愿|不可|不能|不肯|恕难|无力|不曾|绝不|拿不出|一文不名/.test(proseStr)) {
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
      if (/银|钱|捐|报效|私蓄|退赃|万两/.test(combined)) {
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
  if (/传令|着令|下旨|即刻|犒赏/.test(playerStr) && /出兵|练兵|北伐|杀敌|犒赏/.test(playerStr)) {
    rawSafeOps.push({ type: 'BOOST_GARRISON_MORALE', scope: 'all', bonus: 5 });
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

  const questionTopic = !isConsort && !contribution && fiscalTopic(playerStr);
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
    choices: questionTopic ? fiscalQuestions(questionTopic) : buildDynamicProseChoices({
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
export async function extractProseMetadataFast({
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
      '只记录已经执行的行动，谈论钱粮、询价、提议、拒绝或许诺都不能视为已收款。',
      '【极其重要】只要对话里合理发生了以下实质结果，必须在 safeOps 里输出对应合法指令（否则为空数组[]）：',
      '- 妃嫔献出私蓄/首饰/嫁妆或大臣捐输/退赃/罚银：APPLY_FISCAL_OUTCOME {innerTreasuryDelta?:-180000..180000, treasuryDelta?:-250000..250000, corruptionDelta?:-12..12, reason}',
      '- 恩宠/温存/失宠/赏赐：APPLY_HAREM_TWIST {consortId?, favorDelta?:-20..20, healthDelta?:-15..15, schemingDelta?:-15..15, reason}',
      '- 帝王劳心/圣望/威仪/权术/武略变化：APPLY_EMPEROR_DELTA {stressDelta?:-20..20, prestigeDelta?:-12..12, dreadDelta?:-12..12, talentKey?:"statecraft"|"learning"|"martial"|"mysticism", talentDelta?:-6..8, mood?, reason}',
      '- 朝堂派系/大臣忠诚变化或惩处：SHIFT_COURT_FACTION {factionId?, powerDelta?:-20..20, ministerId?, loyaltyDelta?:-20..20} 或 PUNISH_MINISTER {ministerId, severity:"reprimanded"|"dismissed"|"imprisoned"}',
      '- 军心士气/民心变动：BOOST_GARRISON_MORALE {garrisonId, bonus:1..20} 或 APPLY_STRATA_SHOCK {groupId?, satisfactionDelta?:-18..18}',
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
      6000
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
    // An explicit empty list means the dialogue did not change world state.
    const mergedSafeOps = Array.isArray(parsed.safeOps) ? llmSafeOps : fallback.safeOps;
    const dedupEffects = summarizeOpsInChinese(mergedSafeOps, perceivedView);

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
      worldEffectsSummary: dedupEffects,
      safeOps: mergedSafeOps,
    };
    acceptAgent?.(response);
    return result;
  } catch {
    return fallback;
  }
}
