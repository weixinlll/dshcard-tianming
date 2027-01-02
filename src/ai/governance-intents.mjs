import { eraTemplate } from '../data/scenarios/reign-language.mjs';
import { canServe } from '../kernel/order-terms.mjs';
import { ACTOR_ROLES } from '../kernel/contracts.mjs';
import { resolveMorningCourtAction } from './court-actions.mjs';

export async function delegateCourt({ engine, workingState, payload }) {
  const mode = payload.mode || 'chancellor';
  if (!['chancellor', 'eunuch', 'personal'].includes(mode)) throw new Error('请选定代政人选');
  let handled = { state: workingState, receipts: [], events: [], decisions: [] };
  const handlePendingNow = payload.handlePendingNow !== false;
  const permanent = payload.permanent !== false;
  const court = workingState.court || {};
  const ops = [];
  if ((mode === 'personal' || permanent) && (court.governanceMode || 'personal') === mode) {
    throw new Error('已按此例理政');
  }

  if (mode === 'personal') {
    ops.push({ type: 'SET_GOVERNANCE_MODE', mode: 'personal' });
    ops.push({
      type: 'APPLY_EMPEROR_DELTA',
      prestigeDelta: 5,
      dreadDelta: 4,
      stressDelta: 4,
      mood: '威严',
      reason: '收回乾纲亲御早朝',
    });
    ops.push({ type: 'SHIFT_COURT_FACTION', factionId: 'imperial_loyalist', powerDelta: 5 });
    ops.push({
      type: 'RECORD_DECREE_OUTCOME',
      outcome: {
        headline: '乾纲独断 · 皇帝收回大权亲政！',
        decreeText: '自今日起，天下章奏尽归朕亲览裁决，百司各守职分！',
        outcomeTier: '天子亲政',
        narrative: '午门钟鼓齐鸣，你重登奉天殿御座，下旨收回此前委托内阁与司礼监的代决之权。满朝文武俯伏听宣，不敢稍有懈怠。',
        effectsSummary: '朝政模式切换为「皇帝亲政」 · 圣望 +5 · 帝威 +4 · 帝党势力 +5',
        courtReaction: { speaker: '百官公卿', line: '陛下乾纲独断，实乃社稷之福！臣等敢不竭股肱之力！' },
      },
    });
  } else {
    const isEunuch = mode === 'eunuch';
    const officeKey = isEunuch ? 'ceremonial_eunuch' : 'grand_secretary';
    const holderId = court.offices?.[officeKey];
    const holder = court.ministers?.[holderId];
    if (!canServe(holder)) throw new Error('此职空缺，请先任命');
    const holderName = holder.name;
    const roleTitle = holder.officeTitle || (isEunuch ? '司礼监掌印' : '内阁首辅');
    if (handlePendingNow) handled = engine.delegateMemorials(workingState, mode);
    if (!permanent && !handled.decisions.length) throw new Error('眼下没有可交办的常折，急奏或用度不足的折子仍候亲批');
    if (permanent) ops.push({ type: 'SET_GOVERNANCE_MODE', mode });
    const count = handled.decisions.length;
    const savedStress = Math.min(12, count * 4);
    if (count) ops.push({ type: 'APPLY_EMPEROR_DELTA', stressDelta: -savedStress, reason: holderName + '代阅常折' });
    const details = handled.decisions.map(item => item.title + ' · ' + item.label +
      (item.grain ? '，京仓拨出 ' + Math.abs(item.grain) + ' 石' : ''));
    const mandate = permanent ? '每月代批至多两份常折' : '本次代批常折';
    ops.push({
      type: 'RECORD_DECREE_OUTCOME',
      outcome: {
        headline: roleTitle + ' · ' + holderName + '已领命',
        decreeText: '着' + holderName + mandate + '。军国急奏、款项与人事仍由朕亲裁。',
        outcomeTier: isEunuch ? '司礼代批' : '委政首辅',
        narrative: details.join('。') || '本次尚无可交办的常折，待下月再呈代批清单。',
        effectsSummary: ['代批 ' + count + ' 份', '御案尚存 ' + handled.state.court.pendingMemorials.length + ' 份',
          count && '劳心 −' + savedStress, count && holderName + '权势渐增'].filter(Boolean).join(' · '),
      },
    });
  }

  const decree = ops.find(op => op.type === 'RECORD_DECREE_OUTCOME');
  decree.outcome = eraTemplate(workingState.meta.scenarioId, decree.outcome);
  const res = engine.executeOperations(handled.state, ops, { actorRole: ACTOR_ROLES.SYSTEM, atomic: true });
  if (!res.committed) throw new Error(res.receipts.find(item => item.reason)?.reason || '委政未成');
  return {
    state: res.state,
    events: [...handled.events, ...res.events],
    receipts: [...handled.receipts, ...res.receipts],
    turnEnd: false,
  };
}

export async function actAtCourt({ engine, workingState, payload }) {
  return resolveMorningCourtAction(engine, workingState, payload);
}
