// One player decision costs one point. A bundle of effects from that decision is paid only once.
const REST_OR_VIEW = new Set([
  'SELECT_SCENARIO', 'SLEEP_END_DAY', 'END_MONTH', 'SET_DAY_PHASE', 'ADVANCE_SHICHEN',
  'CONCLUDE_SCENE', 'UPDATE_AI_CONFIG', 'RUN_WRITING_TRIAL',
]);

export function actionEnergyCost({ kind, payload } = {}) {
  if (REST_OR_VIEW.has(kind)) return 0;
  if (kind === 'SCENE_INTERACT' && ['edit_text', 'switch_version', 'regenerate'].includes(payload?.action)) return 0;
  return 1;
}

export function availableEnergy(emperor) {
  return Math.max(0, Math.round(Number(emperor?.energy ?? emperor?.maxEnergy ?? 6)));
}

export const EXHAUSTED_HINT = '本周精力已用尽。可继续查阅，回宫安寝至下周恢复精力。';
