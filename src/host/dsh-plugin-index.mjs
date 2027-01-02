import { createGameModeController, PLUGIN_PACKAGE_NAME } from './game-mode-controller.mjs';

/**
 * Layer 4b DSH Tavern Card Plugin Entry (`index.mjs` inside `plugins/dsh-card-tianming/`)
 * Requires `ctx.tavern.capabilities.gameMode === 1` (`tavernApi: 8` compatible).
 * Connects directly to DSH Tavern's native `llm` provider/model catalog and
 * native `generationPresets` library (`listGenerationPresets` / `readGenerationPreset`).
 */

export const name = PLUGIN_PACKAGE_NAME;
export const inject = ['tavern'];

const ST_PRESET_MARKERS = new Set([
  'worldInfoBefore',
  'worldInfoAfter',
  'personaDescription',
  'charDescription',
  'charPersonality',
  'scenario',
  'dialogueExamples',
  'chatHistory',
]);

/**
 * Extracts enabled literary / style / system directives from a raw SillyTavern JSON preset
 * returned by DSH Tavern `ctx.tavern.readGenerationPreset()`.
 */
export function extractTavernPresetPrompt(rawText, maxChars = 2800) {
  if (typeof rawText !== 'string' || !rawText.trim()) return '';
  let doc;
  try {
    doc = JSON.parse(rawText);
  } catch {
    return rawText.trim().slice(0, maxChars);
  }
  if (!doc || typeof doc !== 'object') return '';

  const parts = [];
  if (Array.isArray(doc.prompts) && doc.prompts.length > 0) {
    const byId = new Map();
    for (const p of doc.prompts) {
      if (p && typeof p.identifier === 'string') byId.set(p.identifier, p);
    }

    let ordered = null;
    if (Array.isArray(doc.prompt_order) && doc.prompt_order.length > 0) {
      const group =
        doc.prompt_order.find(g => Number(g?.character_id) === 100001) || doc.prompt_order[0];
      if (Array.isArray(group?.order)) {
        ordered = group.order
          .filter(entry => entry && entry.enabled !== false && typeof entry.identifier === 'string')
          .map(entry => byId.get(entry.identifier))
          .filter(Boolean);
      }
    }
    const list = ordered || doc.prompts.filter(p => p && p.enabled !== false);
    for (const item of list) {
      if (!item || item.marker === true || ST_PRESET_MARKERS.has(item.identifier)) continue;
      const content = String(item.content || '')
        .replace(/<!--[\s\S]*?-->/g, '')
        .replace(/\{\{[^}]{0,80}\}\}/g, '')
        .trim();
      if (content.length >= 6) parts.push(content);
    }
  } else {
    for (const key of ['system_prompt', 'jailbreak_prompt', 'post_history_instructions', 'impersonation_prompt']) {
      const v = typeof doc[key] === 'string' ? doc[key].trim() : '';
      if (v.length >= 6) parts.push(v);
    }
  }

  return parts.join('\n\n').slice(0, maxChars).trim();
}

const cleanId = value => (typeof value === 'string' ? value.trim() : '');

const normalizeModelSelection = raw => {
  if (!raw || typeof raw !== 'object') return null;
  const provider = String(raw.provider || '').trim();
  const model = String(raw.model || raw.id || '').trim();
  if (!provider || !model) return null;
  const reasoningEffort = String(raw.reasoningEffort || '').trim();
  return reasoningEffort ? { provider, model, reasoningEffort } : { provider, model };
};

export function apply(ctx) {
  const tavern = ctx?.tavern;
  if (!tavern || tavern.capabilities?.gameMode !== 1) {
    throw new Error('《天命·山河》需要支持 gameMode 能力的 DSH Tavern 宿主');
  }

  const disposers = [];
  const keep = fn => {
    if (typeof fn === 'function') disposers.push(fn);
    return fn;
  };
  const disposeAll = () => {
    for (const dispose of disposers.splice(0)) {
      try {
        dispose();
      } catch {}
    }
  };
  if (typeof ctx.effect === 'function') {
    try {
      ctx.effect(() => disposeAll);
    } catch {}
  }

  // Disable unrelated generic background agents while programmatic gameMode governs the dynasty
  if (tavern.capabilities?.hostBehavior === 1 && typeof tavern.hostBehavior === 'function') {
    try {
      keep(tavern.hostBehavior({ backgroundAgents: false }));
    } catch {}
  }

  // Subscribe cleanly to DSH Tavern's native LLM registry (same pattern as official plot-compass)
  let runtimeLlm = null;
  if (typeof ctx.inject === 'function') {
    try {
      ctx.inject(['llm'], scoped => {
        runtimeLlm = scoped?.llm || null;
        return () => {
          runtimeLlm = null;
        };
      });
    } catch {
      runtimeLlm = null;
    }
  }
  if (!runtimeLlm && typeof ctx.get === 'function') {
    try {
      runtimeLlm = ctx.get('llm') || null;
    } catch {
      runtimeLlm = null;
    }
  }

  const useConversation = tavern.capabilities?.gameModeAgentConversation === 1;
  const adviserMembers = new Set();
  if (typeof tavern.member === 'function') {
    for (const [name, title] of [['tm-recorder', '起居郎 · 场记'], ['tm-deliberation', '内议 · 人物取舍']]) {
      keep(tavern.member({ name, title }));
      adviserMembers.add(name);
    }
  }
  const presetCache = new Map();

  // Official DSH Tavern v8 API: `tavern.getStorySettingPrefix({ gameId })` is ASYNC and requires non-empty `gameId`!
  const resolveHostStoryPrefix = async ({ gameId } = {}) => {
    const safeGameId = cleanId(gameId);
    if (!safeGameId || typeof tavern.getStorySettingPrefix !== 'function') {
      return '';
    }
    try {
      const prefix = await tavern.getStorySettingPrefix({ gameId: safeGameId });
      if (typeof prefix === 'string') return prefix.slice(0, 1800);
      if (prefix && typeof prefix.prefix === 'string') return prefix.prefix.slice(0, 1800);
      if (prefix && typeof prefix.text === 'string') return prefix.text.slice(0, 1800);
      return '';
    } catch {
      // Safe silent fallback if host denies or omits story prefix API
      return '';
    }
  };

  // Directly reads the player's native DSH Tavern Preset Library (auto-follows bound game preset!)
  const resolveHostPresetText = async ({ gameId, aiConfig } = {}) => {
    if (tavern.capabilities?.generationPresets !== 1 || typeof tavern.readGenerationPreset !== 'function') {
      return '';
    }
    const mode = aiConfig?.presetMode || 'follow_game';
    if (mode === 'none') return '';
    const safeGameId = cleanId(gameId);
    const safePresetId = cleanId(aiConfig?.presetId);
    try {
      const target =
        mode === 'preset' && safePresetId
          ? { id: safePresetId }
          : safeGameId
            ? { gameId: safeGameId }
            : null;
      if (!target) return '';
      const raw = await tavern.readGenerationPreset(target);
      if (!raw || typeof raw.text !== 'string') return '';
      const cacheKey = `${raw.id || safeGameId}:${raw.revision || ''}`;
      if (presetCache.has(cacheKey)) return presetCache.get(cacheKey);
      const extracted = extractTavernPresetPrompt(raw.text, 2600);
      if (presetCache.size > 24) presetCache.clear();
      presetCache.set(cacheKey, extracted);
      return extracted;
    } catch {
      return '';
    }
  };

  const resolveForegroundModel = async ({ gameId } = {}) => {
    const safeGameId = cleanId(gameId);
    if (!safeGameId) return null;
    try {
      const fg =
        typeof tavern.foregroundModel === 'function'
          ? await tavern.foregroundModel({ gameId: safeGameId }).catch(() => null)
          : tavern.foregroundModel;
      return normalizeModelSelection(fg);
    } catch {
      return null;
    }
  };

  const resolveBackgroundModel = async ({ gameId } = {}) => {
    const safeGameId = cleanId(gameId);
    if (!safeGameId) return null;
    try {
      const bg =
        typeof tavern.backgroundModel === 'function'
          ? await tavern.backgroundModel({ gameId: safeGameId }).catch(() => null)
          : tavern.backgroundModel;
      return normalizeModelSelection(bg);
    } catch {
      return null;
    }
  };

  const runHostTask =
    typeof tavern.runTask === 'function'
      ? ({ gameId, selection, system, prompt, signal, temperature, onText } = {}) => {
          const safeGameId = cleanId(gameId);
          if (!safeGameId) return Promise.resolve(null);
          return tavern.runTask({
            gameId: safeGameId,
            selection,
            system,
            prompt,
            signal,
            ...(onText ? { onText } : {}),
            ...(Number.isFinite(temperature) ? { temperature } : {}),
          });
        }
      : null;

  const controller = createGameModeController({
    useConversation,
    adviserMembers,
    getHostStoryPrefix: resolveHostStoryPrefix,
    resolveHostPresetText,
    resolveForegroundModel,
    resolveBackgroundModel,
    runHostTask,
  });

  keep(tavern.gameMode(controller.gameModeSpec));

  // Zero-side-effect Six-Offices Edict Feasibility Preview RPC
  keep(
    tavern.handle(`${PLUGIN_PACKAGE_NAME}:preview-edict`, async ({ text, perceivedView, memorialId } = {}) => {
      return controller.previewFreeformFromProjection(perceivedView, text, memorialId);
    })
  );

  // Native DSH Tavern Model Catalog & Preset Library Bridge RPC
  keep(
    tavern.handle(`${PLUGIN_PACKAGE_NAME}:host-ai-catalog`, async ({ gameId } = {}) => {
      const safeGameId = cleanId(gameId);
      let modelCatalog = [];
      let defaultModel = null;
      let foregroundModel = null;

      // 1. Prefer official `tavern.taskModels({ gameId })` (returns `{ catalog, background }` without requiring `ctx.inject(['llm'])`)
      if (safeGameId && typeof tavern.taskModels === 'function') {
        try {
          const taskInfo = await tavern.taskModels({ gameId: safeGameId });
          if (Array.isArray(taskInfo?.catalog)) {
            modelCatalog = taskInfo.catalog
              .filter(g => g && g.provider && Array.isArray(g.models))
              .map(g => ({
                provider: String(g.provider),
                providerName: String(g.providerName || g.name || g.provider),
                models: g.models
                  .filter(m => m && m.id && (!Array.isArray(m.inputModalities) || m.inputModalities.includes('text')))
                  .map(m => ({ id: String(m.id), name: String(m.name || m.id) })),
              }))
              .filter(g => g.models.length > 0);
          }
          const bg = taskInfo?.background;
          if (bg && (bg.model || bg.id)) {
            defaultModel = { provider: String(bg.provider || ''), model: String(bg.model || bg.id || '') };
          }
          const fg = normalizeModelSelection(taskInfo?.foreground);
          if (fg) foregroundModel = fg;
        } catch {
          modelCatalog = [];
        }
      }

      // 2. Fallback to runtime `llm` service registry when `taskModels` is unavailable or returned empty
      if (
        modelCatalog.length === 0 &&
        runtimeLlm &&
        typeof runtimeLlm.listProviders === 'function' &&
        typeof runtimeLlm.listModels === 'function'
      ) {
        try {
          const providers = await Promise.resolve(runtimeLlm.listProviders());
          const groups = await Promise.all(
            (Array.isArray(providers) ? providers : []).map(async provider => {
              try {
                const models = await runtimeLlm.listModels(provider.id);
                return {
                  provider: provider.id,
                  providerName: provider.name || provider.id,
                  models: (Array.isArray(models) ? models : [])
                    .filter(m => !Array.isArray(m.inputModalities) || m.inputModalities.includes('text'))
                    .map(m => ({ id: m.id, name: m.name || m.id })),
                };
              } catch {
                return { provider: provider.id, providerName: provider.name || provider.id, models: [] };
              }
            })
          );
          modelCatalog = groups.filter(g => g.models.length > 0);
        } catch {
          modelCatalog = [];
        }
      }

      let presets = [];
      let gameBoundPreset = null;
      if (tavern.capabilities?.generationPresets === 1 && typeof tavern.listGenerationPresets === 'function') {
        try {
          const rawList = await tavern.listGenerationPresets();
          presets = (Array.isArray(rawList) ? rawList : [])
            .filter(p => p && p.id)
            .map(p => ({ id: String(p.id), name: String(p.name || p.id) }));
        } catch {
          presets = [];
        }
        if (safeGameId && typeof tavern.readGenerationPreset === 'function') {
          try {
            const bound = await tavern.readGenerationPreset({ gameId: safeGameId });
            if (bound?.id) gameBoundPreset = { id: String(bound.id), name: String(bound.name || bound.id) };
          } catch {
            gameBoundPreset = null;
          }
        }
      }

      if (!defaultModel) {
        try {
          const bg =
            typeof tavern.backgroundModel === 'function'
              ? safeGameId
                ? await tavern.backgroundModel({ gameId: safeGameId })
                : null
              : tavern.backgroundModel;
          if (bg && (bg.model || bg.id)) {
            defaultModel = { provider: String(bg.provider || ''), model: String(bg.model || bg.id || '') };
          }
        } catch {
          defaultModel = null;
        }
      }

      if (!foregroundModel) {
        try {
          const fg =
            typeof tavern.foregroundModel === 'function'
              ? safeGameId
                ? await tavern.foregroundModel({ gameId: safeGameId }).catch(() => null)
                : null
              : tavern.foregroundModel;
          foregroundModel = normalizeModelSelection(fg);
        } catch {
          foregroundModel = null;
        }
      }

      return {
        connected: true,
        useConversation,
        defaultModel,
        foregroundModel,
        modelCatalog,
        presets,
        gameBoundPreset,
      };
    })
  );

  return disposeAll;
}

export default { name, inject, apply };
