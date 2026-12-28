import { eraTemplate } from '../data/scenarios/reign-language.mjs';
import { requiresImperialReview } from '../kernel/order-terms.mjs';
import { ACTOR_ROLES } from '../kernel/contracts.mjs';
import { resolveMorningCourtAction } from './court-actions.mjs';

export async function delegateCourt({ engine, workingState, payload }) {
  const mode = ['chancellor', 'eunuch', 'personal'].includes(payload.mode) ? payload.mode : 'chancellor';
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
    if (!holder) throw new Error('此职空缺，请先任命');
    const holderName = holder.name;
    const roleTitle = holder.officeTitle || (isEunuch ? '司礼监掌印' : '内阁首辅');
    const pendingCount = (court.pendingMemorials || []).filter(m => !requiresImperialReview(m)).length;
    if (!permanent && (!handlePendingNow || !pendingCount)) throw new Error('眼下没有可交办的常折');

    if (permanent) {
      ops.push({ type: 'SET_GOVERNANCE_MODE', mode });
    }
    if (handlePendingNow && pendingCount) {
      ops.push({ type: 'DELEGATE_RESOLVE_MEMORIALS', delegateRole: mode });
    }

    const gov = holder?.governance ?? 75;
    const integ = holder?.integrity ?? 65;
    const amb = holder?.ambition ?? 40;
    const effectsParts = [];
    let narrative = '';
    let outcomeTier = isEunuch ? '司礼代批' : '委政首辅';

    if (isEunuch) {
      ops.push({
        type: 'APPLY_FISCAL_OUTCOME',
        innerTreasuryDelta: 65000,
        corruptionDelta: 2,
        reason: `${holderName}代行批红并催缴商税充实内帑`,
      });
      ops.push({ type: 'SHIFT_COURT_FACTION', factionId: 'qingliu', powerDelta: -4 });
      ops.push({
        type: 'APPLY_EMPEROR_DELTA',
        stressDelta: -12,
        healthDelta: 3,
        mood: '舒泰',
        reason: '委任司礼监代批得以歇息',
      });
      effectsParts.push(
        `代决奏折 ${handlePendingNow ? pendingCount : 0} 份`,
        '内帑 +6.5万两',
        '劳心 -12',
        '清流势力 -4',
        '司礼势力上升',
        '贪腐 +2'
      );
      narrative = `你将朱笔与批红之权暂托${roleTitle}·${holderName}。内廷办事雷厉风行，不仅代批了御案积折，更借榷关替你搜罗了一笔内帑私银；然东林清流私下颇有微词，内廷权焰亦随之高涨。`;
    } else if (gov >= 72 && integ >= 62) {
      ops.push({
        type: 'APPLY_FISCAL_OUTCOME',
        treasuryDelta: 60000,
        corruptionDelta: -2,
        reason: `贤相${holderName}代行理政清核钱粮`,
      });
      ops.push({ type: 'APPLY_STRATA_SHOCK', groupId: 'yeoman', satisfactionDelta: 3 });
      ops.push({
        type: 'APPLY_EMPEROR_DELTA',
        stressDelta: -14,
        healthDelta: 4,
        mood: '清朗',
        reason: '委政贤相垂拱而治',
      });
      outcomeTier = '垂拱治平';
      effectsParts.push(
        `首辅代决奏折 ${handlePendingNow ? pendingCount : 0} 份`,
        '太仓库银 +6.0万两',
        '贪腐 -2',
        '自耕农 +3',
        '劳心 -14 · 龙体 +4',
        `${holderName}权势渐增`
      );
      narrative = `你垂拱深宫，将朝堂一应常政全权委托${roleTitle}·${holderName}调度。幸而${holderName}老成持重、治政干练，条分缕析批完积折并督催钱粮入库，让你得以腾出全部精力游幸后宫或微服巡游——只是六部堂官如今遇事渐先请示首辅，内阁权势已悄然看涨。`;
    } else {
      ops.push({
        type: 'APPLY_FISCAL_OUTCOME',
        treasuryDelta: -35000,
        corruptionDelta: 3,
        reason: `${holderName}专权代政门生故吏趁机渔利`,
      });
      ops.push({
        type: 'APPLY_EMPEROR_DELTA',
        stressDelta: -12,
        healthDelta: 3,
        mood: '温润',
        reason: '暂离案牍烦忧',
      });
      outcomeTier = '权相暗炽';
      effectsParts.push(
        `代决奏折 ${handlePendingNow ? pendingCount : 0} 份`,
        '太仓库银 -3.5万两',
        '贪腐 +3',
        '劳心 -12',
        `${holderName}野心与派系势力大增！`
      );
      narrative = `你将朝政全权托付给${roleTitle}·${holderName}。你固然清闲舒心，但${holderName}野心颇炽（野心 ${amb}），其门生党羽趁机大肆安插亲信、上下其手。若久不制衡或遣锦衣卫敲打，恐生权相专政之患！`;
    }

    ops.push({
      type: 'RECORD_DECREE_OUTCOME',
      outcome: {
        headline: permanent
          ? `【长期委政】${roleTitle}·${holderName}受命总揽常政！`
          : `【本月代政】${roleTitle}·${holderName}已批本次常折`,
        decreeText: permanent
          ? `着${roleTitle}${holderName}总领日常票拟批办，朕垂拱而治，紧要军国大事仍须密奏！`
          : `本月常折着交${roleTitle}${holderName}妥为拟办，其余留待朕亲裁。`,
        outcomeTier,
        narrative,
        effectsSummary: effectsParts.join(' · '),
        courtReaction: {
          speaker: holderName,
          line: isEunuch
            ? '奴婢叩谢皇爷天恩！外朝那些酸儒只管交给奴婢应对，皇爷尽管回宫安心歇息！'
            : '臣蒙圣上托付心腹重任，必当鞠躬尽瘁、不负陛下知遇之恩！',
        },
      },
    });
  }

  const decree = ops.find(op => op.type === 'RECORD_DECREE_OUTCOME');
  decree.outcome = eraTemplate(workingState.meta.scenarioId, decree.outcome);
  const res = engine.executeOperations(workingState, ops, { actorRole: ACTOR_ROLES.SYSTEM, atomic: true });
  if (!res.committed) throw new Error(res.receipts.find(item => item.reason)?.reason || '委政未成');
  return {
    state: res.state,
    events: res.events,
    receipts: res.receipts,
    turnEnd: false,
  };
}

export async function actAtCourt({ engine, workingState, payload }) {
  return resolveMorningCourtAction(engine, workingState, payload);
}
