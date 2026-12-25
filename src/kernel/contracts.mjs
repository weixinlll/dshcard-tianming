/**
 * Layer 1 Kernel Contracts — Pure Structural Definitions
 * Zero knowledge of specific scenarios, UI, or LLMs.
 */

export const TURN_PHASE_ORDER = Object.freeze([
  'expired_deadlines',
  'courier_arrival',
  'edict_execution',
  'fiscal_revenue',
  'fiscal_expenditure',
  'reform_progress',
  'logistics_and_war',
  'diplomacy_tick',
  'strata_cliodynamics',
  'espionage_and_plots',
  'harem_and_clan',
  'events_and_chronicle',
]);

export const ACTOR_ROLES = Object.freeze({
  PLAYER: 'player',
  SCENARIO: 'scenario',
  SYSTEM: 'system',
});

export const VISIBILITY_LEVELS = Object.freeze({
  PUBLIC: 'public',
  COURT: 'court',
  SECRET: 'secret',
  HIDDEN: 'hidden',
});

export const VALID_SLICE_KEYS = new Set([
  'meta',
  'calendar',
  'emperor',
  'court',
  'fiscal',
  'strata',
  'espionage',
  'military',
  'diplomacy',
  'harem',
  'chronicle',
]);

/**
 * Validates that a Domain Module satisfies the orthogonal plug-in contract.
 */
export function assertValidDomainModule(mod) {
  if (!mod || typeof mod !== 'object') {
    throw new TypeError('Domain module must be an object');
  }
  if (typeof mod.id !== 'string' || !/^[a-z][a-z0-9_-]*$/.test(mod.id)) {
    throw new TypeError(`Invalid domain module id: ${String(mod.id)}`);
  }
  if (!Array.isArray(mod.ownedSlices) || mod.ownedSlices.length === 0) {
    throw new TypeError(`Domain module "${mod.id}" must declare non-empty ownedSlices`);
  }
  for (const slice of mod.ownedSlices) {
    if (!VALID_SLICE_KEYS.has(slice)) {
      throw new TypeError(`Domain module "${mod.id}" declared unknown slice "${slice}"`);
    }
  }
  if (mod.phases) {
    for (const [phaseId, handler] of Object.entries(mod.phases)) {
      if (!TURN_PHASE_ORDER.includes(phaseId)) {
        throw new TypeError(`Domain module "${mod.id}" registered unknown phase "${phaseId}"`);
      }
      if (typeof handler !== 'function') {
        throw new TypeError(`Domain module "${mod.id}" phase "${phaseId}" must be a function`);
      }
    }
  }
  if (mod.operations) {
    for (const [opType, spec] of Object.entries(mod.operations)) {
      if (typeof spec?.validate !== 'function' || typeof spec?.apply !== 'function') {
        throw new TypeError(`Domain module "${mod.id}" op "${opType}" must provide validate() and apply()`);
      }
    }
  }
  return mod;
}
