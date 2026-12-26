/**
 * Layer 1 Mathematical & Structural Invariant Guards
 */

export function clamp(value, min, max) {
  if (!Number.isFinite(value)) {
    throw new RangeError(`Non-finite numeric value encountered: ${String(value)}`);
  }
  return Math.min(max, Math.max(min, value));
}

export function clamp01(value) {
  return clamp(value, 0, 1);
}

export function clamp100(value) {
  return clamp(value, 0, 100);
}

function scanFiniteNumbers(node, path = '') {
  if (typeof node === 'number') {
    if (!Number.isFinite(node)) {
      throw new Error(`INVARIANT_VIOLATION: Non-finite number at "${path || '/'}": ${String(node)}`);
    }
    return;
  }
  if (!node || typeof node !== 'object') return;
  if (Array.isArray(node)) {
    for (let i = 0; i < node.length; i++) {
      scanFiniteNumbers(node[i], `${path}/${i}`);
    }
    return;
  }
  for (const key of Object.keys(node)) {
    scanFiniteNumbers(node[key], `${path}/${key}`);
  }
}

/**
 * Asserts global structural & conservation invariants on WorldState.
 * Throws descriptive INVARIANT_VIOLATION error if any rule breaks.
 */
export function assertWorldInvariants(state) {
  if (!state || typeof state !== 'object') {
    throw new Error('INVARIANT_VIOLATION: WorldState must be an object');
  }
  scanFiniteNumbers(state);

  // Stock resources must never go negative (deficits belong in arrears/debt)
  const nonNegativePaths = [
    ['/fiscal/treasuryTrue', state.fiscal?.treasuryTrue],
    ['/fiscal/innerTreasury', state.fiscal?.innerTreasury],
    ['/fiscal/granaryTrue', state.fiscal?.granaryTrue],
    ['/harem/clanPopulation', state.harem?.clanPopulation],
  ];
  for (const [p, val] of nonNegativePaths) {
    if (val !== undefined && val < 0) {
      throw new Error(`INVARIANT_VIOLATION: Negative stock at "${p}": ${val}`);
    }
  }

  // Normalized [0, 100] indices
  const bounded100Paths = [
    ['/emperor/health', state.emperor?.health],
    ['/emperor/prestige', state.emperor?.prestige],
    ['/emperor/dread', state.emperor?.dread],
    ['/fiscal/corruptionIndex', state.fiscal?.corruptionIndex],
    ['/strata/psi', state.strata?.psi],
  ];
  for (const [p, val] of bounded100Paths) {
    if (val !== undefined && (val < 0 || val > 100)) {
      throw new Error(`INVARIANT_VIOLATION: Out-of-bounds [0,100] index at "${p}": ${val}`);
    }
  }

  // Office holder uniqueness: one minister cannot simultaneously hold two primary offices
  const offices = state.court?.offices;
  if (offices && typeof offices === 'object') {
    const seenHolders = new Map();
    for (const [officeId, holderId] of Object.entries(offices)) {
      if (!holderId) continue;
      if (seenHolders.has(holderId)) {
        throw new Error(
          `INVARIANT_VIOLATION: Minister "${holderId}" holds duplicate offices "${seenHolders.get(holderId)}" and "${officeId}"`
        );
      }
      seenHolders.set(holderId, officeId);
    }
  }

  return true;
}
