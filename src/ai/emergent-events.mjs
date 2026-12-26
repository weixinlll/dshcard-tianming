import { eraTemplate } from '../data/scenarios/reign-language.mjs';
import { reignPetition } from './reign-petitions.mjs';
import { EMERGENT_TWIST_DECK } from '../data/index.mjs';
import { SeededRng } from '../kernel/rng.mjs';
import { buildLogicCallArgs, invokeAgentWithTimeout, extractJsonObject } from './agent-runtime.mjs';
import { buildScopedStateDigest } from './state-digest.mjs';
import {
  buildDynastyContext,
  interpolateTemplateText,
  resolveOpPlaceholders,
  sanitizeAiOps,
  validateAndSanitizeMemorial,
  summarizeOpsInChinese,
 } from './operation-guard.mjs';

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
  const id = perceivedView.meta?.scenarioId;
  const deck = (EMERGENT_TWIST_DECK.memorialTwists || []).filter(card =>
    id !== 'song_1140' || !/western_clock|steppe_marriage|liaodong_defector|joseon_secret|wokou|shanxi_merchant|astronomer/.test(card.id));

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

  chosen = eraTemplate(id, chosen);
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
  const petition = reignPetition(settledPerceivedView, turnEvents);
  if (petition) return petition;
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
        '你是《天命·山河》月度风云剧作导演。请根据当前王朝的真实局势与人物，即兴创作 1 道绝不重样、符合所附朝代官制、人物与时令的突发奏折。只写眼前要办的事，切勿预知后世。',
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
            recentEventTypes, 朝代: settledPerceivedView.calendar,
            近旨: settledPerceivedView.chapter?.decisions.slice(-3).map(row => [row.label, row.result]),
            在守军镇: Object.values(settledPerceivedView.militaryView.garrisons).map(g => [g.name, g.front?.name, g.supplyDays]),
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

export { simulateMonthlyRealmPulse, buildMonthlyGazette } from './monthly-report.mjs';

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
        '请即兴编织一段符合当朝风俗与意外惊喜的随机遭遇（如酒楼听民怨、街市遇奇人、暗探截密信、宫苑偶遇等），绝不出现英文术语！',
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

  const deck = (EMERGENT_TWIST_DECK.randomEncounters || []).filter(item =>
    perceivedView.meta?.scenarioId !== 'song_1140' || !/western_curio|liulichang/.test(item.id));
  const seenSet = new Set(seenIds || []);
  let pool = deck.filter(e => !seenSet.has(e.id));
  if (pool.length === 0) pool = [...deck];

  if (focus && focus !== 'any') {
    const focusMatches = pool.filter(e => e.focus === focus);
    if (focusMatches.length > 0) pool = focusMatches;
  }

  const picked = eraTemplate(perceivedView.meta?.scenarioId, rng.pick(pool));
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
