import { createTianmingEngine } from './create-engine.mjs';
import { dispatchPlayerIntent } from '../ai/intent-router.mjs';
import { interpretFreeformEdictOffline } from '../ai/ports.mjs';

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

export function formatForegroundSummary(data) {
  if (!data) return '《天命·山河》司礼监正备御案…';
  if (data.meta?.turnPhase === 'setup') {
    return '【天命宝典】请于全屏画卷择定《崇祯元年·1627》史实危局，或钦定架空王朝国号、年号与御宝印文，钤印登极。';
  }
  const cal = data.calendar;
  const emp = data.emperor;
  const fis = data.fiscalView;
  const psi = data.strataView.psiEstimate;
  const latestEntry = data.chronicleView?.entries?.at(-1);
  const latestLines = (data.chronicleView?.audienceLines || []).slice(-3);

  const parts = [
    `【${cal.dynastyName}实录 · ${cal.eraName}${cal.eraYear}年${cal.month}月（${cal.season}）】`,
    `御名：${emp.name} ｜ 圣望 ${emp.prestige} · 天威 ${emp.dread}`,
    `户部奏报太仓：${(fis.treasuryReported / 10000).toFixed(1)}万两 ｜ 御用内帑：${(fis.innerTreasury / 10000).toFixed(1)}万两 ｜ 天下动荡风闻(PSI)：${psi.low}~${psi.high}`,
  ];
  if (latestEntry?.highlights?.length) {
    parts.push(
      '近期政要：' +
        latestEntry.highlights
          .map(h => h.payload?.summary || h.payload?.title || h.type)
          .join('；')
    );
  }
  if (latestLines.length) {
    parts.push(
      '暖阁起居注：\n' +
        latestLines.map(l => (l.speaker ? `${l.speaker}：「${l.text}」` : l.text)).join('\n')
    );
  }
  return parts.join('\n\n');
}

export function createGameModeController({ engine = createTianmingEngine(), useConversation = false } = {}) {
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

    async advance({ gameId, state, input, agent, acceptAgent }) {
      const result = await dispatchPlayerIntent({
        engine,
        state,
        intent: input,
        gameId: gameId || 'dsh-game',
        agent,
        acceptAgent,
        useConversation,
      });
      return {
        state: result.state,
        events: result.events || [],
        turnEnd: Boolean(result.turnEnd),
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
    const perceived = engine.project(state);
    const ops = interpretFreeformEdictOffline(text, perceived);
    const { receipts } = engine.previewOperations(state, ops);
    return { ops, receipts };
  }

  function previewFreeformFromProjection(perceivedView, text) {
    if (!perceivedView) return { ops: [], receipts: [] };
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
