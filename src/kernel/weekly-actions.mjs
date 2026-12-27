/**
 * Idempotency ledger for actions that are intended to be decided once per week.
 * The ledger lives in chronicle because it is part of the player's visible reign record.
 */
export function weeklyActionKey(state) {
  return `${state?.meta?.turn ?? 0}:${state?.emperor?.weekOfMonth ?? 1}`;
}

export function hasWeeklyAction(state, id) {
  const ledger = state?.chronicle?.weeklyActions;
  return Boolean(ledger?.key === weeklyActionKey(state) && ledger.ids?.includes(id));
}

export function markWeeklyAction(state, id) {
  const next = structuredClone(state);
  const key = weeklyActionKey(next);
  const current = next.chronicle?.weeklyActions;
  const ledger = current?.key === key ? current : { key, ids: [] };
  if (!ledger.ids.includes(id)) ledger.ids.push(id);
  next.chronicle = { ...(next.chronicle || {}), weeklyActions: ledger };
  return next;
}

export function weeklyActionId(kind, payload = {}) {
  if (kind === 'MORNING_COURT_ACTION' && payload.action) {
    return `court:${payload.action}`;
  }
  if (kind === 'DELEGATE_COURT_GOVERNANCE' && payload.mode) {
    return `governance:${payload.mode}`;
  }
  if (kind !== 'EXECUTE_OPS') return null;
  const op = Array.isArray(payload.ops) && payload.ops.length === 1 ? payload.ops[0] : null;
  if (!op?.type) return null;
  if (op.type === 'SET_SEA_BAN_POLICY') return 'sea:policy';
  if (op.type === 'ALLOCATE_EMERGENCY_SUPPLY') return `grain:${op.garrisonId || 'all'}`;
  if (op.type === 'TRANSFER_INNER_TREASURY') return 'inner:transfer';
  if (op.type === 'DREDGE_GRAND_CANAL') return 'canal:dredge';
  if (op.type === 'TIGHTEN_AUDIT_SWEEP') return 'audit:sweep';
  if (op.type === 'BOOST_GARRISON_MORALE') return `morale:${op.garrisonId || 'all'}`;
  return null;
}

