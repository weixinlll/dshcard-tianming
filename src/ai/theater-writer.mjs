import { debtStatement, reportWithAdvice } from './fiscal-dialogue.mjs';
import { inDisguise, revealsIdentity, streetEncounter, witnessBackground } from './incognito.mjs';
import { writeScene } from './writing-strategies.mjs';
import { clamp } from '../kernel/invariants.mjs';
import { buildCharacterRecall } from './context-builder.mjs';
import {
  setLastAiError,
  getLastAiError,
  formatAiErrorMessage,
  resolveProseLength,
  buildStylePromptSuffix,
  buildPersonaCallArgs,
  tryExtractLegacyJson,
  cleanPureProseText,
 } from './agent-runtime.mjs';
import { inferMoodFromProse, extractProseMetadataFast } from './prose-metadata.mjs';
import { buildScopedStateDigest } from './state-digest.mjs';
import { sanitizeAiOps, validateAndSanitizeMemorial, summarizeOpsInChinese } from './operation-guard.mjs';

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
      useConversation,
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

    const incognito = inDisguise(venue?.id, partner);
    const recognized = partner?.knowsIdentity || revealsIdentity(playerInput || '');
    const streetRole = recognized
      ? '你已知道眼前人就是皇帝，记住先前的便服来访。你仍只知道市面上能查到的事。'
      : '你只认识一位便服客人，称客官或兄台。只讲自己的见闻，不知内廷钱粮和朝中密事。';
    const visitor = incognito ? '客人' : '天子';
    const roleTitle = partner?.title || (isConsort ? '宫妃' : '朝臣');
    const partnerName = partner?.name || '近臣';

    // Stable character-anchored system prefix (DSH Tavern `gameModeAgentConversation` best practice!)
    const system = [
      `你是《天命·山河》中真实活着的${cal.dynastyName || '大明'}人物：${roleTitle}「${partnerName}」（${partner?.factionName || '宫廷'}；${partner?.bio || '各有城府与情意'}）。`,
      styleDirective,
      '【输出铁律】直接输出纯中文文学小说正文（包含环境光影、微表情动作、人物对白与心理氛围）。严禁输出 JSON、严禁使用 Markdown 代码块、严禁输出任何英文术语或系统元说明！',
    ].join('\n');

    const recall = buildCharacterRecall(perceivedView, partner?.id || partnerName);
    const recentHistory = history.slice(-4).map(h => {
      const pLine = h.playerAction ? `${visitor}【${h.playerAction.tone}】：「${h.playerAction.text}」` : '';
      const nLine = `${h.speaker || partnerName}：${String(h.npcSpeech || h.text || '').slice(-360)}`;
      return [pLine, nLine].filter(Boolean).join('\n');
    });

    const isOpening = mode === 'open';
    const isContinue = mode === 'continue';
    const isRegenerate = mode === 'regenerate';

    const statement = !incognito && !isConsort && ['open', 'turn'].includes(mode) && debtStatement(perceivedView, playerInput || customTopic || '');
    const promptLines = [
      statement && '户部已经报明：' + statement + '只补充个人意见，不重复报数和计算。',
      incognito ? witnessBackground(partner) : '',
      incognito ? streetRole : `【圣躬】${emp.name || '皇上'} · ${emp.personaTitle || '勤政新君'} · ${emp.mood || '沉稳'}`,
      `【当下场景】${venue?.title || '禁苑燕居'}（${venue?.subtitle || ''}） · ${cal.eraName || '崇祯'}${cal.eraYear || 1}年${cal.month || 1}月（${cal.season || '冬'}）`,
      `【人物当前心绪】对${visitor}信任 ${trust}/100 · 戒心/畏惧 ${fear}/100 · 当前场势张力 ${tension}/100 · 第 ${turnCount} 幕`,
      incognito ? '' : `【朝局与宫闱背景】${digest.recentCourtAnnals || '朝野风云暗涌，内廷灯火深沉'}`,
      recall ? `【你与${visitor}的旧话】${JSON.stringify(recall)}` : '',
      !isConsort && !incognito ? `【户部奏报】太仓银${digest.treasuryReported}两，积欠${digest.arrearsReported}两，存粮${digest.granaryReported}石。` : '',
      recentHistory.length > 0 ? `【本场前情】\n${recentHistory.join('\n---\n')}` : '',
    ];

    if (isOpening) {
      const cleanTopic = String(customTopic || '').trim().slice(0, 80);
      if (incognito) {
        promptLines.push('从手边一笔买卖、眼下一桩难处或上次未谈妥的条件开口。' + (cleanTopic ? '客人问起' + cleanTopic : ''));
      } else {
        promptLines.push(
          `【本轮任务：开场起戏】请立刻拉开本场戏幕，生动铺陈「${venue?.title || '宫苑'}」的光影氛围、${partnerName}见驾时的神态举止与开场对白，并自然带出一条与当前朝局或深宫情愫相关的暗流。` +
            (cleanTopic ? `\n【天子本次亲定议题】本场密晤围绕「${cleanTopic}」展开。` : '')
        );
      }
    } else if (isContinue) {
      promptLines.push(
        `【前文末端】\n${String(existingProse || '').slice(-1200)}`,
        `【本轮任务：无缝续写】请紧接上文最后一句话自然往下续写（绝对不要重复上文已写过的句子！），继续深化此刻的互动、神态细节、感官氛围与情感/博弈张力。`
      );
    } else if (isRegenerate) {
      promptLines.push(
        `【本轮言行】${visitor}以【${playerTone}】之态说道/做出：「${playerInput || '静观其变'}」`,
        `【本轮任务：另辟蹊径重写】请换一种更传神、更具张力与细节的角度重新演绎${partnerName}对${visitor}言行的回应，避免套话。`
      );
    } else {
      promptLines.push(
        `【本轮言行】${visitor}以【${playerTone}】之态说道/做出：「${playerInput || '静观其变'}」`,
        `【本轮任务：顺势接戏】请紧扣${visitor}的话与动作，结合你对${visitor}的信任(${trust})/戒心(${fear})与过往记忆自然接戏，让情绪、关系与情节明显推进。`
      );
    }

    promptLines.push(
      `请严格紧扣${visitor}的每一句话自然回应，并写足【篇幅目标】要求的字数（${lengthSpec.label}：${incognito ? lengthSpec.charGuide.replaceAll('天子', '来人') : lengthSpec.charGuide}）！`
    );

    const callArgs = buildPersonaCallArgs({
      gameId,
      seed: perceivedView?.meta?.seed ?? 20261225,
      hostStoryPrefix,
      personId: perceivedView.courtView?.ministers?.[partner?.id]?.personaId ||
        perceivedView.haremView?.consorts?.[partner?.id]?.personaId || partner?.id || partnerName,
      personName: partnerName,
      roleTitle,
      chapter: `${cal.eraName || '崇祯'}${cal.eraYear || 1}年 · ${venue?.title || '紫禁对戏'}`,
      system,
      prompt: promptLines.filter(Boolean).join('\n\n'),
      useConversation,
      aiConfig: cfg,
    });
    callArgs.track = 'writer';

    const response = await writeScene(agent, callArgs, { scene: 'theater', config: cfg, timeout: lengthSpec.timeoutMs });
    if (!response || typeof response.text !== 'string' || response.text.trim().length < 10) {
      setLastAiError(agent, getLastAiError(agent) || '模型返回内容为空或过短，已切本地兜底');
      return null;
    }

    // Legacy mock compatibility: if a test mock returns strict JSON, parse cleanly
    const legacy = tryExtractLegacyJson(response.text);
    if (incognito) {
      const npcSpeech = cleanPureProseText(legacy?.npcSpeech || response.text, lengthSpec.maxChars);
      if (npcSpeech.length < 10) return null;
      acceptAgent?.(response);
      const beat = streetEncounter(partner, playerInput || customTopic || '', turnCount, partner.knowsIdentity);
      return { ...beat, npcSpeech, stageDirection: '', source: 'llm', concluded: turnCount >= maxTurns };
    }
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
        npcSpeech: reportWithAdvice(statement, legacy.npcSpeech.trim().slice(0, lengthSpec.maxChars)),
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

    // A continuation extends the current answer, without a second decision or settlement.
    if (isContinue) {
      return { npcSpeech: pureProse, partnerMood: inferMoodFromProse(pureProse, playerTone, isConsort), source: 'llm' };
    }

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
      npcSpeech: reportWithAdvice(statement, pureProse),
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
