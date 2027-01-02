export const WEEKLY_DONE = '本周已办理';

// Older cards used different keys for the same order at court and at a ministry.
function canonicalAction(id) {
  if (id === 'court:inner_fund') return 'inner:transfer';
  if (id === 'court:audit') return 'audit:sweep';
  if (id.startsWith('court:grain_')) return 'grain:' + id.slice('court:grain_'.length);
  if (id.startsWith('governance:')) return 'governance';
  return id;
}

export function weeklyLedger(state) {
  const { dayNumber = 1, weekOfMonth } = state.emperor;
  const week = Number(weekOfMonth) || Math.floor((dayNumber - 1) / 7) % 4 + 1;
  const key = state.meta.turn + ':' + week;
  const saved = state.chronicle.weeklyActions;
  const ids = saved?.key === key && Array.isArray(saved.ids) ? saved.ids.map(canonicalAction) : [];
  if (ids.includes('heir:tutor') && state.harem.heirs?.length) ids.push('heir:tutor:' + state.harem.heirs[0].id);
  return { key, ids: [...new Set(ids)] };
}

export function markWeeklyAction(state, id) {
  const ledger = weeklyLedger(state);
  if (!ledger.ids.includes(id)) ledger.ids.push(id);
  return { ...state, chronicle: { ...state.chronicle, weeklyActions: ledger } };
}

export function courtActionId(action) {
  return canonicalAction('court:' + action);
}

// Track the actual order even when it accompanies a memorial, a payment or a signed edict.
export function weeklyOrderId(op) {
  switch (op.type) {
    case 'INTIMATE_CHAMBER_ACTION': return ['bedchamber', 'stay'].includes(op.action) ? 'palace:overnight' : null;
    case 'SET_SEA_BAN_POLICY': return 'sea:policy';
    case 'TRANSFER_INNER_TREASURY': return 'inner:transfer';
    case 'DREDGE_GRAND_CANAL': return 'canal:dredge';
    case 'TIGHTEN_AUDIT_SWEEP': return 'audit:sweep';
    case 'RESETTLE_VAGRANTS': return 'resettle';
    case 'CURB_CLAN_STIPEND': return 'clan:stipend';
    case 'COLLECT_MARITIME_CUSTOMS': return 'customs';
    case 'TUTOR_IMPERIAL_HEIR': return 'heir:tutor:' + op.heirId;
    case 'ALLOCATE_EMERGENCY_SUPPLY': return 'grain:' + op.garrisonId;
    case 'RECRUIT_GARRISON_TROOPS': return 'recruit:' + op.garrisonId;
    case 'TRAIN_EQUIP_GARRISON': return 'train:' + op.garrisonId;
    // Realm-wide morale changes are also consequences of unrelated petitions.
    case 'BOOST_GARRISON_MORALE': return op.garrisonId ? 'morale:' + op.garrisonId : null;
    default: return null;
  }
}

export function weeklyOrderBlocked(data, ops) {
  const ids = data.emperorView?.weeklyActions?.ids || [];
  return ops?.some(op => ids.includes(weeklyOrderId(op))) ? WEEKLY_DONE : '';
}

