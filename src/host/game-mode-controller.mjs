import { createTianmingEngine } from './create-engine.mjs';
import { dispatchPlayerIntent, INTENT_KINDS } from '../ai/intent-router.mjs';
import { interpretFreeformEdictOffline, normalizeDshAgentId } from '../ai/ports.mjs';

/**
 * Layer 4b DSH Tavern `gameMode` Host Controller (`imperial-chronicle`)
 * Adapts the 5-layer Tianming Engine into DSH Tavern's authoritative `gameMode` lifecycle:
 * - `create({ gameId, input })` -> `{ state }`
 * - `project({ state })` -> `PerceivedView` (secrets strictly stripped!)
 * - `advance({ gameId, state, input, agent, acceptAgent })` -> `{ state, events, turnEnd }`
 * - `foreground({ data })` -> Classical Veritable Record summary for native chat fallback
 * - `handoff` -> Supports DSH Tavern `gameModeHandoff` contractVersion 1
 */

export const GAME_MODE_NAME = 'imperial-chronicle';
export const PLUGIN_PACKAGE_NAME = 'dsh-card-tianming';

const STORY_INTENTS = new Set([
  INTENT_KINDS.CONSULT_CAMPAIGN,
  INTENT_KINDS.CONSULT_FRONTIER,
  INTENT_KINDS.WORLD_REGION_ACTION,
  INTENT_KINDS.INTERVIEW_CANDIDATE,
  INTENT_KINDS.RUN_WRITING_TRIAL,
  INTENT_KINDS.AUDIENCE_SPEAK,
  INTENT_KINDS.SPEAK_IN_MORNING_COURT,
  INTENT_KINDS.START_AFTER_COURT_SCENE,
  INTENT_KINDS.SCENE_INTERACT,
  INTENT_KINDS.SKIP_COURT_INDULGE,
  INTENT_KINDS.HAREM_CHAMBER_INTIMATE,
]);

async function readStorySetting(resolve, context) {
  if (typeof resolve !== 'function') return '';
  let timer;
  try {
    const timeout = new Promise(done => { timer = setTimeout(() => done(''), 2500); });
    const text = await Promise.race([resolve(context), timeout]);
    return typeof text === 'string' ? text.trim() : '';
  } catch {
    return '';
  } finally {
    clearTimeout(timer);
  }
}

const FOREGROUND_LUNAR_MONTHS = Object.freeze([
  '孟春', '仲春', '季春', '孟夏', '仲夏', '季夏', '孟秋', '仲秋', '季秋', '孟冬', '仲冬', '嘉平',
]);

function foregroundEraYear(eraYear) {
  const n = Number(eraYear) || 1;
  if (n === 1) return '元年';
  const digits = ['零', '一', '二', '三', '四', '五', '六', '七', '八', '九'];
  if (n < 10) return `${digits[n]}年`;
  if (n === 10) return '十年';
  if (n < 20) return `十${digits[n - 10]}年`;
  return `${n}年`;
}

function foregroundWan(num, unit) {
  if (typeof num !== 'number' || !Number.isFinite(num)) return '—';
  const w = num / 10000;
  return Number.isInteger(w) || Math.abs(w) >= 100 ? `${Math.round(w)}万${unit}` : `${w.toFixed(1)}万${unit}`;
}

export function formatForegroundSummary(data) {
  if (!data) return '《天命·山河》紫禁深殿，宫漏轻沉，司礼监正展卷备驾…';
  if (data.meta?.turnPhase === 'setup') {
    return [
      '【天命宝典 · 奉天承运】',
      '请选择绍兴、万历两部御前篇，或从崇祯朝与自定王朝开始一生。',
    ].join('\n\n');
  }

  if (data.chapter) {
    const { chapter, emperorView, calendar } = data;
    const last = chapter.decisions.at(-1);
    return [calendar.dynastyName + ' · ' + calendar.eraName + calendar.eraYear + '年' + chapter.date + ' · ' + emperorView.name,
      chapter.topic, chapter.brief, chapter.ending?.join(' · '),
      last && '前旨「' + last.label + '」' + last.result,
      chapter.stats.map(s => s.name + s.value + s.unit).join(' ｜ ')].filter(Boolean).join('\n');
  }
  const cal = data.calendar || {};
  const empView = data.emperorView || null;
  const emp = empView || data.emperor || {};
  const fis = data.fiscalView || {};
  const psi = data.strataView?.psiEstimate || { low: 45, high: 55 };
  const popularMorale = Math.max(0, Math.min(100, Math.round(100 - (psi.low + psi.high) / 2)));
  const lunarMonth = FOREGROUND_LUNAR_MONTHS[(Number(cal.month) || 1) - 1] || `${cal.month || 1}月`;
  const eraLine = `${cal.dynastyName || '大明'} · ${cal.eraName || '崇祯'}${foregroundEraYear(cal.eraYear)}${lunarMonth}（${cal.season || '冬'}）`;
  const dayPhaseLabel = empView?.dayPhaseLabel || '巳时 · 早朝理政';
  const freedomLabel = empView?.freedomStatusLabel || '励精图治';
  const personaTitle = empView?.personaTitle || '勤政新君';
  const mood = empView?.mood || '沉稳';

  const parts = [];

  // 1. Opening Imperial Chronicle Scene Atmosphere
  parts.push(
    `【${eraLine}｜${dayPhaseLabel}】\n` +
      `天子 ${emp.name || '御极'}（${personaTitle} · 心境${mood} · ${freedomLabel}）。` +
      (empView?.dailyBrief?.weather ? `${empView.dailyBrief.weather}，` : '') +
      (empView?.dailyBrief?.servantWhisper || '紫禁檐角宫灯微晃，龙涎香袅袅萦绕梁间，朝野暗流与深宫心绪皆在今朝一念。')
  );

  // 2. Active AI Drama Theater or Latest Decree / Chamber Echo (Tavern-grade prose!)
  const activeScene = empView?.activeScene || null;
  const latestOutcome = data.latestDecreeOutcome || null;
  if (activeScene && (activeScene.npcSpeech || activeScene.text)) {
    const dir = activeScene.stageDirection ? `*（${activeScene.stageDirection}）*\n` : '';
    const speaker = activeScene.partner?.name ? `${activeScene.partner.name}${activeScene.partnerMood ? `〔${activeScene.partnerMood}〕` : ''}：` : '';
    const thought = activeScene.insightUnlocked && activeScene.innerThought ? `\n> 潜台词心声：「${activeScene.innerThought}」` : '';
    parts.push(
      `【正在上演 · ${activeScene.venueTitle || '紫禁对戏'} · ${activeScene.title || ''}】\n` +
        dir +
        `${speaker}「${activeScene.npcSpeech || activeScene.text}」` +
        thought
    );
  } else if (latestOutcome && latestOutcome.narrative) {
    const reactionText =
      typeof latestOutcome.courtReaction === 'string'
        ? latestOutcome.courtReaction
        : latestOutcome.courtReaction &&
            typeof latestOutcome.courtReaction === 'object' &&
            latestOutcome.courtReaction.line
          ? `${latestOutcome.courtReaction.speaker || '朝臣'}：「${latestOutcome.courtReaction.line}」`
          : '';
    parts.push(
      `【${latestOutcome.outcomeTier || '御旨回响'} · ${latestOutcome.headline || ''}】\n` +
        `${latestOutcome.narrative}` +
        (reactionText ? `\n${reactionText}` : '')
    );
  }

  // 3. Harem Atmosphere & Recent Intimate/Court Echoes
  const consorts = Object.values(data.haremView?.consorts || {});
  const recentChamber = data.haremView?.recentChamberEvents?.at?.(-1);
  if (recentChamber?.summary) {
    parts.push(`【深宫红帐近闻】\n${recentChamber.summary}`);
  } else if (consorts.length > 0) {
    const topFavor = [...consorts].sort((a, b) => (b.favor || 0) - (a.favor || 0))[0];
    const expecting = consorts.filter(c => Number(c.pregnancyMonths || 0) > 0);
    const jealousyHigh = consorts.filter(c => Number(c.jealousy || 0) >= 55);
    const haremNotes = [`六宫以${topFavor.name}（圣眷 ${topFavor.favor ?? 60}）最盛`];
    if (expecting.length > 0) haremNotes.push(`${expecting.map(c => `${c.name}有孕${c.pregnancyMonths}月`).join('、')}`);
    if (jealousyHigh.length > 0) haremNotes.push(`${jealousyHigh.map(c => c.name).join('、')}微有醋意暗生`);
    parts.push(`【六宫气韵】\n${haremNotes.join('，')}。`);
  }

  // 4. Warm Pavilion / Audience Lines
  const latestLines = (data.chronicleView?.audienceLines || []).slice(-3);
  if (latestLines.length > 0 && !activeScene) {
    parts.push(
      '【暖阁起居注】\n' +
        latestLines.map(l => (l.speaker ? `${l.speaker}：「${l.text}」` : l.text)).join('\n')
    );
  }

  // 5. Latest Veritable Highlights (if no active theater dominates)
  const latestEntry = data.chronicleView?.entries?.at(-1);
  if (latestEntry?.highlights?.length) {
    parts.push(
      '【本纪要闻】' +
        latestEntry.highlights
          .slice(0, 3)
          .map(h => h.payload?.summary || h.payload?.title || h.type)
          .join('；')
    );
  }

  // 6. Concise Pure-Chinese Ledger Strip (zero English jargon!)
  parts.push(
    `— 国库奏报 ${foregroundWan(fis.treasuryReported, '两')} ｜ 内帑 ${foregroundWan(fis.innerTreasury, '两')} ｜ ` +
      `民心 ${popularMorale} ｜ 龙体 ${emp.health ?? 84} · 精力 ${emp.energy ?? 6}/${emp.maxEnergy ?? 6} —`
  );

  return parts.join('\n\n');
}

function normalizeHostSelection(raw) {
  if (!raw || typeof raw !== 'object') return null;
  const provider = String(raw.provider || '').trim();
  const model = String(raw.model || raw.id || '').trim();
  if (!provider || !model) return null;
  const reasoningEffort = String(raw.reasoningEffort || '').trim();
  return reasoningEffort ? { provider, model, reasoningEffort } : { provider, model };
}

function extractTextResponse(raw) {
  if (typeof raw === 'string') {
    const trimmed = raw.trim();
    return trimmed ? { text: trimmed } : null;
  }
  if (raw && typeof raw === 'object') {
    const txt =
      typeof raw.text === 'string'
        ? raw.text
        : typeof raw.content === 'string'
          ? raw.content
          : '';
    if (txt.trim()) {
      return raw.text === txt ? raw : { ...raw, text: txt };
    }
  }
  return null;
}

export function createGameModeController({
  engine = createTianmingEngine(),
  useConversation = false,
  adviserMembers = new Set(),
  getHostStoryPrefix = null,
  resolveHostPresetText = null,
  resolveForegroundModel = null,
  resolveBackgroundModel = null,
  runHostTask = null,
} = {}) {
  const gameModeSpec = {
    name: GAME_MODE_NAME,
    title: '天命·山河',
    version: 1,

    async create({ input }) {
      const state = engine.createScenarioGame(input);
      return { state };
    },

    project({ state }) {
      return engine.project(state);
    },

    foreground({ data }) {
      return formatForegroundSummary(data);
    },

    async advance({ gameId, state, input, signal, agent, acceptAgent, modelText }) {
      if (signal?.aborted) {
        throw signal.reason || Object.assign(new Error('操作已中止'), { name: 'AbortError' });
      }
      const prefixChunks = [];
      if (STORY_INTENTS.has(input?.kind)) {
        const context = { gameId, state, input, aiConfig: state?.emperor?.aiConfig || null };
        const [story, preset] = await Promise.all([
          readStorySetting(getHostStoryPrefix, context),
          readStorySetting(resolveHostPresetText, context),
        ]);
        if (story) prefixChunks.push(story.slice(0, 1400));
        if (preset) prefixChunks.push(`【DSH 酒馆预设指令】\n${preset.slice(0, 2600)}`);
      }
      if (signal?.aborted) {
        throw signal.reason || Object.assign(new Error('操作已中止'), { name: 'AbortError' });
      }
      const hostStoryPrefix = prefixChunks.join('\n\n').slice(0, 3800);

      // Strict DSH Tavern v8 3-Tier Bridge:
      // 1. Enforces `keyPattern = /^[a-z][a-z0-9._-]{0,63}$/` on every call id.
      // 2. Lazily resolves & caches host `foregroundModel` / `backgroundModel` per advance() call so
      //    players' selected chat model (e.g. gemini-4-neon-high) is ALWAYS attached cleanly even when
      //    custom Dual-Model Routing overrides are blank.
      // 3. Tier 1 (Conversational Persona `agent({ ..., conversation })`) -> Tier 2 (Explicit Model
      //    `modelText` or `runHostTask`) -> Tier 3 (Stateless `agent`), recording `lastAiError` cleanly.
      // 4. Only forwards `acceptAgent(res)` for actual Tier 1 conversational `agent({ ..., conversation })`
      //    responses, preventing DSH's `Error('玩法角色回复不属于当前历史')` on stateless / modelText / runTask responses.
      const conversationalResults = new WeakSet();
      const hasHostAi =
        typeof agent === 'function' ||
        typeof modelText === 'function' ||
        typeof runHostTask === 'function';

      let modelResolution;
      let cachedFgModel = null;
      let cachedBgModel = null;
      let lastAiError = null;

      const resolveModel = async resolver => {
        if (typeof resolver !== 'function') return null;
        try {
          return normalizeHostSelection(await resolver({ gameId, state, input }));
        } catch {
          return null;
        }
      };

      // Concurrent monthly writers must wait for the same model lookup.
      const ensureHostModels = () => {
        modelResolution ??= Promise.all([
          resolveModel(resolveForegroundModel),
          resolveModel(resolveBackgroundModel),
        ]).then(([fgModel, bgModel]) => {
          cachedFgModel = fgModel;
          cachedBgModel = bgModel;
          return { fgModel, bgModel };
        });
        return modelResolution;
      };

      const adaptedAgent = hasHostAi
        ? async callArgs => {
            if (signal?.aborted) {
              throw signal.reason || Object.assign(new Error('操作已中止'), { name: 'AbortError' });
            }
            const { fgModel, bgModel } = await ensureHostModels();
            if (signal?.aborted) {
              throw signal.reason || Object.assign(new Error('操作已中止'), { name: 'AbortError' });
            }

            const safeId = normalizeDshAgentId(
              callArgs?.id,
              callArgs?.conversation ? 'persona' : 'logic'
            );
            const system = String(callArgs?.system || '');
            const prompt = String(callArgs?.prompt || '');
            const onText = typeof callArgs?.onText === 'function' ? callArgs.onText : undefined;

            const explicitSel = normalizeHostSelection(callArgs?.selection);
            const convSel = normalizeHostSelection(callArgs?.conversation?.selection);
            const isWriterTrack = Boolean(callArgs?.conversation || callArgs?.track === 'writer');
            const effectiveSelection =
              explicitSel ||
              convSel ||
              (isWriterTrack ? fgModel || bgModel : bgModel || fgModel);

            // Tier 1: Conversational Persona (`agent({ id, system, prompt, conversation })`)
            if (callArgs?.conversation && typeof agent === 'function') {
              const convObj = { ...callArgs.conversation };
              if (effectiveSelection && !normalizeHostSelection(convObj.selection)) {
                convObj.selection = effectiveSelection;
              }
              try {
                const res = await agent({
                  id: safeId,
                  system,
                  prompt,
                  conversation: convObj,
                  ...(onText ? { onText } : {}),
                });
                if (res && typeof res === 'object' && typeof res.text === 'string' && res.text.trim()) {
                  conversationalResults.add(res);
                  lastAiError = null;
                  return res;
                }
                lastAiError = '角色对话模型返回空内容';
              } catch (err) {
                if (signal?.aborted || err?.name === 'AbortError') throw err;
                lastAiError = err?.message || String(err);
              }
            }

            // A member reuses a worker with a fresh context. Explicit model choices take precedence.
            if (!explicitSel && !callArgs.conversation && adviserMembers.has(callArgs.member) && typeof agent === 'function') {
              const raw = await agent({ id: safeId, member: callArgs.member, system, prompt });
              return extractTextResponse(raw);
            }

            // Tier 2: Explicit Model (`modelText` or host `runTask`)
            if (effectiveSelection?.provider && effectiveSelection?.model) {
              if (typeof modelText === 'function') {
                try {
                  const raw = await modelText({
                    id: safeId,
                    selection: effectiveSelection,
                    system,
                    prompt,
                    ...(onText ? { onText } : {}),
                  });
                  const res = extractTextResponse(raw);
                  if (res) {
                    lastAiError = null;
                    return res;
                  }
                  lastAiError = '模型接口(modelText)返回空内容';
                } catch (err) {
                  if (signal?.aborted || err?.name === 'AbortError') throw err;
                  lastAiError = err?.message || String(err);
                }
              }

              if (typeof runHostTask === 'function') {
                try {
                  const raw = await runHostTask({
                    gameId,
                    selection: effectiveSelection,
                    system,
                    prompt,
                    signal,
                    ...(Number.isFinite(callArgs?.temperature)
                      ? { temperature: callArgs.temperature }
                      : {}),
                  });
                  const res = extractTextResponse(raw);
                  if (res) {
                    lastAiError = null;
                    return res;
                  }
                  lastAiError = '宿主任务接口(runTask)返回空内容';
                } catch (err) {
                  if (signal?.aborted || err?.name === 'AbortError') throw err;
                  lastAiError = err?.message || String(err);
                }
              }
            }

            // Tier 3: Stateless `agent`
            if (typeof agent === 'function') {
              try {
                const raw = await agent({
                  id: safeId,
                  system,
                  prompt,
                  ...(onText ? { onText } : {}),
                });
                const res = extractTextResponse(raw);
                if (res) {
                  lastAiError = null;
                  return res;
                }
                lastAiError = lastAiError || '默认模型返回空内容';
                return raw;
              } catch (err) {
                if (signal?.aborted || err?.name === 'AbortError') throw err;
                lastAiError = err?.message || String(err);
                throw err;
              }
            }

            if (lastAiError) {
              throw new Error(lastAiError);
            }
            return null;
          }
        : null;

      if (adaptedAgent) {
        adaptedAgent.__getLastError = () => lastAiError;
        adaptedAgent.__hasDistinctBgModel = () =>
          Boolean(
            cachedBgModel &&
              (!cachedFgModel ||
                cachedBgModel.provider !== cachedFgModel.provider ||
                cachedBgModel.model !== cachedFgModel.model)
          );
      }

      const adaptedAcceptAgent =
        typeof acceptAgent === 'function'
          ? response => {
              if (response && typeof response === 'object' && conversationalResults.has(response)) {
                return acceptAgent(response);
              }
              return undefined;
            }
          : null;

      const result = await dispatchPlayerIntent({
        engine,
        state,
        intent: input,
        gameId: gameId || 'dsh-game',
        signal,
        agent: adaptedAgent,
        acceptAgent: adaptedAcceptAgent,
        useConversation,
        hostStoryPrefix,
      });
      if (signal?.aborted) {
        throw signal.reason || Object.assign(new Error('操作已中止'), { name: 'AbortError' });
      }
      return {
        state: result.state,
        events: result.events || [],
        // One confirmed UI action is one Tavern rollback point. Calendar time stays in the simulation.
        turnEnd: Boolean(result.turnEnd || input?.checkpoint === true),
      };
    },

    handoff: {
      contractVersion: 1,
      deferAutoStart: false,
      supports() {
        return { supported: true, reason: null };
      },
      async initialize({ snapshot }) {
        const payload = snapshot?.payload || null;
        const state = engine.createScenarioGame(payload);
        return {
          state,
          events: [],
          slotIds: ['scenario', 'dynasty', 'seed'],
          unsupportedFields: [],
        };
      },
    },
  };

  /**
   * Side-effect-free Edict Feasibility Preview (usable both by full state in local preview
   * and by projected snapshot in DSH RPC handler).
   */
  function previewFreeformOnState(state, text) {
    if (state.campaign) return { ops: [], receipts: [] };
    const perceived = engine.project(state);
    const ops = interpretFreeformEdictOffline(text, perceived);
    const { receipts } = engine.previewOperations(state, ops);
    return { ops, receipts };
  }

  function previewFreeformFromProjection(perceivedView, text) {
    if (!perceivedView || perceivedView.chapter) return { ops: [], receipts: [] };
    const ops = interpretFreeformEdictOffline(text, perceivedView);
    const receipts = ops.map(op => ({
      op,
      status: 'feasible',
      summary: `拟发政令指令：${op.type}`,
    }));
    return { ops, receipts };
  }

  return Object.freeze({
    engine,
    gameModeSpec,
    previewFreeformOnState,
    previewFreeformFromProjection,
  });
}
