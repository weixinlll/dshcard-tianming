// A successful audience buys the opening and two follow-ups. The active
// meeting lives on the emperor so saving, undoing and reloading restore it.
const REST_OR_VIEW = new Set([
  'SELECT_SCENARIO', 'SLEEP_END_DAY', 'END_MONTH', 'SET_DAY_PHASE', 'ADVANCE_SHICHEN',
  'CONCLUDE_SCENE', 'UPDATE_AI_CONFIG', 'RUN_WRITING_TRIAL',
]);
const EDITS = new Set(['edit_text', 'switch_version', 'regenerate', 'continue']);

export function isOvernight({ kind, payload } = {}) {
  return kind === 'HAREM_CHAMBER_INTIMATE' && ['bedchamber', 'stay'].includes(payload?.action);
}

export function asksForContribution(words) {
  const text = String(words || '');
  if (/不用|不必|不得|不准|勿|无需|莫要|拒绝|免捐|不愿|不肯|不许|不要/.test(text)) return false;
  return /捐输|献银|认捐|退赃|解囊|出资|借钱|给钱|拿钱|(?:捐|献|交出|拿出|奉上|贴补|变卖|借给|资助|给朕|骗)[^。，！？；]{0,10}(?:银|钱|私蓄|体己|财物|珠宝|首饰|嫁妆|金簪|万两|家产)/.test(text);
}

function meetingKey(kind, payload, emperor) {
  switch (kind) {
    case 'AUDIENCE_SPEAK': return [kind, payload.subjectId, payload.petition?.id || payload.petition || ''];
    case 'INTERVIEW_CANDIDATE': return [kind, payload.selection, payload.candidateId];
    case 'CONSULT_FRONTIER': return [kind, payload.garrisonId || payload.regionId];
    case 'CONSULT_CAMPAIGN': return [kind, payload.turn, payload.person];
    case 'CONVENE_COURT_DEBATE': return [kind, payload.topic];
    case 'SPEAK_IN_MORNING_COURT': return [kind, payload.mode || 'consult', payload.topicId];
    case 'SCENE_INTERACT': return [kind, emperor.activeScene?.id];
    default: return null;
  }
}

export function actionPrice(intent = {}, emperor = {}) {
  const { kind, payload = {} } = intent;
  const meeting = emperor.meeting?.dayNumber === emperor.dayNumber ? emperor.meeting : null;
  if (REST_OR_VIEW.has(kind)) return { cost: 0 };
  if (isOvernight(intent)) {
    const paid = meeting?.consortId && meeting.consortId === payload.consortId;
    return { cost: paid ? 0 : 1 };
  }
  if (kind === 'SCENE_INTERACT') {
    if (EDITS.has(payload.action)) return { cost: 0 };
    if (payload.revealInsight && !payload.choiceId && !String(payload.speech || payload.text || '').trim()) {
      return { cost: emperor.activeScene?.insightUnlocked ? 0 : 1 };
    }
    if (asksForContribution(payload.speech || payload.text)) return { cost: 1 };
  }
  const parts = meetingKey(kind, payload, emperor);
  if (!parts) return { cost: 1 };
  const key = JSON.stringify(parts);
  const used = meeting?.key === key ? meeting.used : 0;
  if (used >= 6) return { cost: 0, blocked: '本场已谈六轮，请先定夺或散场' };
  const renew = used === 3;
  return { key, used, renew, cost: !used || renew ? 1 : 0 };
}

export function meetingHint(intent, emperor) {
  const { cost, used, renew, blocked } = actionPrice(intent, emperor);
  if (blocked) return blocked;
  if (cost > availableEnergy(emperor)) return '本周精力已用尽，安寝后再谈';
  if (used == null) return '此项 ' + cost + ' 点';
  if (renew) return '续谈 1 点，含两次追问';
  if (!cost) return '追问 0 点 · 还可问 ' + (3 - used % 3) + ' 次';
  return '会谈 1 点，含两次追问' + (emperor.energy === 1 ? ' · 问完可留议，下周再批' : '');
}

export function nextMeeting(intent, emperor, price) {
  const { kind, payload = {} } = intent;
  if (price.key) return { ...emperor.meeting, dayNumber: emperor.dayNumber, key: price.key, used: price.used + 1,
    consortId: kind === 'SCENE_INTERACT' ? emperor.meeting?.consortId ?? null : null };
  const visit = kind === 'HAREM_CHAMBER_INTIMATE' && !isOvernight(intent) &&
    !['gift', 'promote', 'cold_palace', 'pardon', 'petition', 'answer'].includes(payload.action);
  const scene = emperor.activeScene;
  if (visit || (scene && ['START_AFTER_COURT_SCENE', 'SKIP_COURT_INDULGE', 'HAREM_CHAMBER_INTIMATE'].includes(kind))) {
    return { key: JSON.stringify(['SCENE_INTERACT', scene?.id]), used: 1,
      dayNumber: emperor.dayNumber, consortId: visit ? payload.consortId : null };
  }
  if (kind === 'CONCLUDE_SCENE' || kind === 'HAREM_CHAMBER_INTIMATE') return null;
  return emperor.meeting || null;
}

export function availableEnergy(emperor) {
  return Math.max(0, Math.round(Number(emperor?.energy ?? emperor?.maxEnergy ?? 6)));
}

export const EXHAUSTED_HINT = '本周精力已用尽。可继续查阅，回宫安寝至下周恢复精力。';
