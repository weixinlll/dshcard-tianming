import { createGameModeController, PLUGIN_PACKAGE_NAME } from './game-mode-controller.mjs';

/**
 * Layer 4b DSH Tavern Card Plugin Entry (`index.mjs` inside `plugins/dsh-card-tianming/`)
 * Requires `ctx.tavern.capabilities.gameMode === 1` (`tavernApi: 8` compatible).
 */

export const name = PLUGIN_PACKAGE_NAME;
export const inject = ['tavern'];

export function apply(ctx) {
  if (ctx.tavern.capabilities?.gameMode !== 1) {
    throw new Error('《天命·山河》需要支持 gameMode 能力的 DSH Tavern 宿主');
  }

  // Disable unrelated generic background agents while programmatic gameMode governs the dynasty
  if (ctx.tavern.capabilities?.hostBehavior === 1 && typeof ctx.tavern.hostBehavior === 'function') {
    ctx.tavern.hostBehavior({ backgroundAgents: false });
  }

  const useConversation = ctx.tavern.capabilities?.gameModeAgentConversation === 1;
  const resolveHostStoryPrefix = () => {
    try {
      if (typeof ctx.tavern.getStorySettingPrefix === 'function') {
        const prefix = ctx.tavern.getStorySettingPrefix();
        return typeof prefix === 'string' ? prefix.slice(0, 1800) : '';
      }
    } catch {
      // Safe silent fallback if host denies or omits story prefix API
    }
    return '';
  };

  const controller = createGameModeController({
    useConversation,
    getHostStoryPrefix: resolveHostStoryPrefix,
  });

  ctx.tavern.gameMode(controller.gameModeSpec);

  // Zero-side-effect Six-Offices Edict Feasibility Preview RPC
  ctx.tavern.handle(`${PLUGIN_PACKAGE_NAME}:preview-edict`, async ({ text, perceivedView }) => {
    return controller.previewFreeformFromProjection(perceivedView, text);
  });
}
