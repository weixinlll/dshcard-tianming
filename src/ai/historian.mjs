import { buildAiWorldContext } from './context-builder.mjs';
import { buildLogicCallArgs, invokeAgentWithTimeout, extractJsonObject } from './agent-runtime.mjs';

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
