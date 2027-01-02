import { eraTemplate } from '../data/scenarios/reign-language.mjs';
import { courtReliefAmount } from '../kernel/court-plans.mjs';
import { courtActionId, markWeeklyAction } from '../kernel/weekly-actions.mjs';

export function morningAttendance(state) {
  return state.emperor?.dayPhase === 'dawn_wake'
    ? [{ type: 'TRANSITION_DAY_PHASE', phase: 'morning_court' }]
    : [];
}

export function resolveMorningCourtAction(engine, state, payload) {
  const action = String(payload.action || '');
  const debate = state.chronicle.activeDebate;
  const latest = debate?.history?.at(-1);
  const plans = engine.project(state, { latestOnly: true }).courtView.plans;
  if (!Object.hasOwn(plans, action)) throw new Error('请先选定一项朝议。');
  const plan = plans[action];
  if (plan.blocked) throw new Error(plan.blocked);
  if (payload.debateId && (!latest || latest.id !== payload.debateId || latest.adopted ||
      latest.dayNumber !== state.emperor.dayNumber || latest.turn !== state.meta.turn ||
      !latest.options?.includes(action))) {
    throw new Error('这份奏议已办理或已经过时，请重新问策。');
  }
  if (payload.terms && payload.terms !== plan.effect) throw new Error('钱粮已有变动，请重新核对用度。');
  const ops = morningAttendance(state);
  if (action === 'crackdown') {
    ops.push({ type: 'APPLY_FISCAL_OUTCOME', treasuryDelta: 50000, corruptionDelta: -5, reason: '奉天殿当廷考成追赃肃贪' });
    ops.push({
      type: 'APPLY_EMPEROR_DELTA',
      dreadDelta: 6,
      prestigeDelta: 3,
      stressDelta: 6,
      mood: '威严',
      reason: '当廷雷霆督责百官',
    });
    ops.push({
      type: 'RECORD_DECREE_OUTCOME',
      outcome: {
        headline: '奉天殿雷霆考成 · 廷杖肃贪震百司！',
        decreeText: '限期追缴六部亏空，凡敷衍塞责、贪墨克扣者严惩不贷！',
        outcomeTier: '铁腕肃政',
        narrative: '你在早朝殿上厉声拍案，责成六科与都察院严核部院账册。贪墨书吏闻风丧胆，当场补缴积年亏欠五万两，满朝风气为之一肃，只是圣躬亦耗费了几分心神。',
        effectsSummary: '太仓库银 +5.0万两 · 贪腐 -5 · 帝威 +6 · 圣望 +3 · 劳心 +6',
        courtReaction: { speaker: '都察院左都御史', line: '陛下雷霆震怒，百司莫不凛然！臣即刻核办各部滞案！' },
      },
    });
  } else if (action === 'tax_relief') {
    ops.push({ type: 'APPLY_FISCAL_OUTCOME', requireFunds: true, treasuryDelta: -40000, reason: '奉天殿当廷降旨蠲免灾区钱粮' });
    ops.push({ type: 'APPLY_STRATA_SHOCK', groupId: 'yeoman', satisfactionDelta: 7 });
    ops.push({ type: 'APPLY_STRATA_SHOCK', groupId: 'vagrant', satisfactionDelta: 6 });
    ops.push({
      type: 'APPLY_EMPEROR_DELTA',
      prestigeDelta: 5,
      stressDelta: -4,
      mood: '清朗',
      reason: '轻徭薄赋民心感戴',
    });
    ops.push({
      type: 'RECORD_DECREE_OUTCOME',
      outcome: {
        headline: '当廷颁诏减税赈荒 · 天下苍生感戴！',
        decreeText: '朕念黎民疾苦，着即拨银四万两蠲免重灾州县赋税！',
        outcomeTier: '仁政安民',
        narrative: '早朝之上你断然力排加派之议，当廷颁旨减免重灾州县赋税。消息传出午门，士林交口称赞，四方流民与自耕农怨气顿消大半。',
        effectsSummary: '太仓库银 -4.0万两 · 自耕农 +7 · 流民 +6 · 帝王圣望 +5',
        courtReaction: { speaker: '内阁首辅', line: '民为邦本，本固邦宁！陛下此举胜过十万雄兵！' },
      },
    });
  } else if (action === 'military_aid') {
    ops.push({ type: 'APPLY_FISCAL_OUTCOME', requireFunds: true, treasuryDelta: -60000, reason: '当廷急拨犒军赏银驰援边关' });
    ops.push({ type: 'BOOST_GARRISON_MORALE', scope: 'all', bonus: 10 });
    ops.push({ type: 'APPLY_STRATA_SHOCK', groupId: 'military_household', satisfactionDelta: 6 });
    ops.push({
      type: 'RECORD_DECREE_OUTCOME',
      outcome: {
        headline: '兵部急递犒军赏银 · 三军士气大振！',
        decreeText: '着户部即刻拨发犒军银六万两，星夜解送前线各镇！',
        outcomeTier: '振军经武',
        narrative: '你在奉天殿当廷敕令户部开库拨银犒赏各边将士。快马驿递传出京师，前线诸镇军心大振，将士人人思奋。',
        effectsSummary: '太仓库银 -6.0万两 · 三军军心 +10 · 军户 +6',
        courtReaction: { speaker: '兵部尚书', line: '皇上体恤边军，三军将士定当死战报国！' },
      },
    });
  } else if (action === 'inner_fund') {
    const amount = courtReliefAmount(state.fiscal.innerTreasury);
    if (amount === 0) throw new Error('内帑不足五万两，暂缓拨银');
    const debtPaid = Math.min(amount, state.fiscal.arrearsSilver);
    ops.push({ type: 'TRANSFER_INNER_TREASURY', amount });
    ops.push({
      type: 'RECORD_DECREE_OUTCOME',
      outcome: {
        headline: '御用内帑发银济国 · 百官感泣！',
        decreeText: '着发大内私库银两充入太仓，以济军国急需！',
        outcomeTier: '损上益下',
        narrative: '你亲命司礼监打开大内库藏，拨出皇室私蓄补贴国库太仓。满朝文武无不动容，直称圣主克己奉公。',
        effectsSummary: `内帑拨银 ${amount} 两 · 清偿积欠 ${debtPaid} 两 · 入库 ${amount - debtPaid} 两`,
        courtReaction: { speaker: '户部尚书', line: '陛下不惜私帑以济天下，臣等唯有竭诚理财以报圣恩！' },
      },
    });
  } else if (plan.order) {
    ops.push(plan.order, {
      type: 'RECORD_DECREE_OUTCOME',
      outcome: { headline: plan.label, decreeText: plan.label, outcomeTier: '户部奉旨',
        effectsSummary: plan.effect, narrative: plan.report },
    });
  } else if (plan.levers) {
    for (const [lever, value] of Object.entries(plan.levers)) {
      ops.push({ type: 'ADJUST_FISCAL_LEVER', lever, value });
    }
    ops.push({
      type: 'RECORD_DECREE_OUTCOME',
      outcome: { headline: plan.label, decreeText: plan.label, outcomeTier: '度支已改',
        effectsSummary: plan.effect, narrative: '户部已按新例改册。月末查阅收支，往后每月沿用，直到再次调拨。' },
    });
  } else if (action === 'audit' || plan.garrisonId) {
    ops.push(action === 'audit' ? { type: 'TIGHTEN_AUDIT_SWEEP' } :
      { type: 'ALLOCATE_EMERGENCY_SUPPLY', garrisonId: plan.garrisonId });
    ops.push({
      type: 'RECORD_DECREE_OUTCOME',
      outcome: { headline: plan.label, decreeText: plan.label, outcomeTier: plan.garrisonId ? '已启运' : '已核账',
        effectsSummary: plan.effect, narrative: plan.garrisonId ? '押粮官持令出京。可在九边查看在途粮队。' : '六科奉旨清查，可在户部核对库银。' },
    });
  } else {
    throw new Error('未识别的早朝政令');
  }

  const decree = ops.find(op => op.type === 'RECORD_DECREE_OUTCOME');
  if (decree) decree.outcome = eraTemplate(state.meta.scenarioId, decree.outcome);
  const res = engine.executeOperations(state, ops, { atomic: true });
  if (!res.committed) {
    throw new Error(res.receipts.find(r => r.reason)?.reason || '早朝政令未能施行');
  }
  const chronicle = markWeeklyAction(res.state, courtActionId(action)).chronicle;
  if (action === 'crackdown') chronicle.lastRecoveryDay = state.emperor.dayNumber;
  if (payload.debateId) {
    const effectsSummary = [chronicle.latestDecreeOutcome.effectsSummary];
    const adopted = { ...latest, adopted: action, effectsSummary, outcomeSummary: '已准行 · ' + plan.label };
    chronicle.activeDebate = { ...debate, effectsSummary, outcomeSummary: adopted.outcomeSummary,
      history: [...debate.history.slice(0, -1), adopted] };
  }
  return {
    state: { ...res.state, chronicle },
    events: res.events,
    receipts: res.receipts,
    turnEnd: false,
  };
}
