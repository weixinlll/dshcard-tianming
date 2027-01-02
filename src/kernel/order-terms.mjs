import { weeklyOrderBlocked } from './weekly-actions.mjs';

export function personalMemorial(item) {
  return ['first_assignment', 'assignment_return', 'assignment_audit'].includes(item?.category);
}

export function requiresImperialReview(item) {
  return item?.urgency === 'urgent' || personalMemorial(item) ||
    ['reign_return', 'court_intrigue', 'foreshadow_payoff', 'edict_followup'].includes(item?.category);
}

// Standing authority covers routine paperwork and standard grain shipments.
// Money, appointments, new policies and penalties must come back for a seal.
export function delegatedOption(item) {
  if (requiresImperialReview(item)) return null;
  if (!item.options?.length) return { id: 'file', label: '阅存', ops: [] };
  return item.options.find(option => option.ops?.every(op => {
    if (op.type === 'SHIFT_COURT_FACTION') return !op.ministerId;
    if (op.type === 'APPLY_FISCAL_OUTCOME') return !op.treasuryDelta && !op.innerTreasuryDelta &&
      !op.granaryDelta && !op.arrearsDelta;
    return ['ALLOCATE_EMERGENCY_SUPPLY', 'APPLY_STRATA_SHOCK', 'BOOST_GARRISON_MORALE'].includes(op.type);
  })) || null;
}

export function memorialSubjectId(item) {
  return personalMemorial(item) ? item.id.replace(/^(first|return|audit)_/, '') : item?.authorId;
}

export function canServe(minister) {
  return Boolean(minister && !minister.disgraced && !minister.imprisoned);
}

// Keep the original applicant's private testimony out of a successor's brief.
export function assignmentsFor(emperor, personId) {
  if (!personId) return [];
  const cases = [];
  const own = emperor.npcMemories?.[personId]?.assignment || emperor.pastAssignments?.[personId];
  if (own) cases.push(own);
  const tasks = [...Object.values(emperor.pastAssignments || {}),
    ...Object.values(emperor.npcMemories || {}).map(m => m.assignment)];
  for (const task of tasks) {
    if (!task || task === own || task.handlerId !== personId) continue;
    const { caseId, title, handlerId, handlerName, status, originalStatus, fund, spent, extraSpent,
      report, returnDue, acknowledgement, finalRescript, verdict, writtenOff } = task;
    cases.push({ caseId, title, handlerId, handlerName, status, originalStatus, fund, spent, extraSpent,
      report, returnDue, acknowledgement, finalRescript, verdict, writtenOff });
  }
  return cases;
}

export function assignmentEligible(state, item) {
  if (!personalMemorial(item)) return true;
  const id = memorialSubjectId(item);
  const task = state.emperor.npcMemories?.[id]?.assignment;
  if (item.category === 'assignment_audit') return task?.status === '待核销';
  if (item.category === 'first_assignment' && task && task.status !== '待裁') return false;
  if (item.category === 'assignment_return' && task && task.status !== '待验收') return false;
  const handler = task?.handlerId || id;
  return canServe(state.court.ministers[handler]) || Boolean(state.harem.consorts[handler]);
}

// A paid case stays on the original account until its handover or write-off.
export function retireAssignments(emperor, ministerId, turn) {
  let memories = emperor.npcMemories;
  for (const memory of Object.values(memories || {})) {
    const task = memory.assignment;
    if (!task || (task.handlerId || memory.id) !== ministerId) continue;
    if (!['待裁', '准行', '半额试办', '待验收', '交接复核'].includes(task.status)) continue;
    if (memories === emperor.npcMemories) memories = { ...memories };
    const status = task.spent > 0 ? '待核销' : '已撤回';
    const assignment = { ...task, status, removedTurn: turn, originalStatus: task.originalStatus || task.status };
    memories[memory.id] = { ...memory, assignment, impression: task.title + ' · ' + status };
  }
  return memories === emperor.npcMemories ? emperor : { ...emperor, npcMemories: memories };
}

// Only use figures the player can see. Final validation belongs to the command bus.
export const STRATUM_LABELS = {
  yeoman: '自耕农', vagrant: '流民', military_household: '军户', gentry: '士绅', merchant: '商户', royal_clan: '宗室',
};
export const LEVER_LABELS = {
  landTaxRate: '田赋', reliefBudget: '抚恤', frontierStipendRate: '边饷', espionageBudget: '厂卫经费',
};

function orderChange(name, value, unit = '') {
  return value ? name + (value > 0 ? ' +' : ' −') + Math.abs(value) + unit : '';
}

export function orderTerms(data, ops) {
  const fiscal = data.fiscalView;
  const song = data.meta?.scenarioId === 'song_1140';
  const investigator = song ? '亲事官' : '缇骑';
  const plans = data.courtView.plans || {};
  let debt = fiscal.arrearsReported;
  const effects = [];
  let blocked = '';
  for (const op of ops || []) {
    const agentBusy = data.espionageView?.agentsActive >= data.espionageView?.agentsTotal;
    switch (op.type) {
      case 'TRANSFER_INNER_TREASURY': {
        const paid = Math.min(op.amount, debt);
        if (op.amount > fiscal.innerTreasury) blocked = '内帑仅余 ' + fiscal.innerTreasury + ' 两';
        effects.push('内帑支出 ' + op.amount + ' 两，偿欠 ' + paid + ' 两，余 ' + (op.amount - paid) + ' 两入太仓');
        debt -= paid;
        break;
      }
      case 'ADJUST_FISCAL_LEVER':
        effects.push((LEVER_LABELS[op.lever] || '度支') + '档位 ' + fiscal.levers[op.lever] + ' → ' + op.value + '，月末结算');
        if (op.lever === 'landTaxRate' && op.value > fiscal.budgetInputs?.collection?.landLimit) {
          effects.push('征收上限 ' + fiscal.budgetInputs.collection.landLimit + ' 档，多派部分收不上来');
        }
        break;
      case 'ALLOCATE_EMERGENCY_SUPPLY':
        blocked ||= plans['grain_' + op.garrisonId]?.blocked;
        effects.push(plans['grain_' + op.garrisonId]?.effect);
        break;
      case 'CONFISCATE_ILLICIT_ESTATE': {
        const hook = data.espionageView.hooks[op.ministerId];
        const seizure = data.espionageView.seizure;
        if (!seizure) {
          effects.push('抄没私庄，先偿积欠，余银入太仓');
          break;
        }
        if (!hook?.investigated || hook.consumed) blocked = '此案已结或尚无凭据';
        const seized = seizure[hook?.strength] || 0;
        const paid = Math.min(seized, debt);
        effects.push('抄没' + data.courtView.ministers[op.ministerId].name + '私庄，追银 ' + seized + ' 两，偿欠 ' + paid + ' 两，余 ' + (seized - paid) +
          ' 两入太仓', '贪腐 −' + seizure.corruptionDrop);
        debt -= paid;
        break;
      }
      case 'DISPATCH_JINYIWEI_INVESTIGATION':
        if (agentBusy) blocked = investigator + '已全部出勤';
        if (data.espionageView.missions.some(m => m.targetMinisterId === op.targetMinisterId)) blocked = '已派' + investigator;
        if (data.espionageView.hooks[op.targetMinisterId]?.investigated) blocked = '已有密档';
        effects.push('派一名' + investigator + '密查' + (data.courtView.ministers[op.targetMinisterId]?.name || '涉事官员') + '，等候回报');
        break;
      case 'TIGHTEN_AUDIT_SWEEP':
        blocked ||= plans.audit.blocked;
        effects.push(plans.audit.effect);
        break;
      case 'START_REFORM': {
        const status = fiscal.reforms[op.reformId];
        if (status?.unlocked || status?.progress > 0) blocked = '这项国策已推行';
        const cost = fiscal.reformPrices?.[op.reformId] ?? fiscal.reformLaunchCost;
        const name = { kaocheng: '考成法', land_survey: '清丈田亩', red_barbarian_cannon: '火器新法' }[op.reformId];
        effects.push((name || status?.name || '变法') + '开办费，太仓支出 ' + cost + ' 两');
        break;
      }
      case 'APPLY_FISCAL_OUTCOME':
        if (op.requireFunds && -op.innerTreasuryDelta > fiscal.innerTreasury) blocked = '内帑仅余 ' + fiscal.innerTreasury + ' 两';
        if (op.payArrearsFirst && op.treasuryDelta > 0) {
          const paid = Math.min(debt, op.treasuryDelta);
          effects.push('先抵欠饷 ' + paid + ' 两，余 ' + (op.treasuryDelta - paid) + ' 两入太仓');
          debt -= paid;
        } else effects.push(orderChange('太仓', op.treasuryDelta, ' 两'));
        effects.push(
          orderChange('内帑', op.innerTreasuryDelta, ' 两'), orderChange('京仓', op.granaryDelta, ' 石'),
          orderChange('积欠', op.arrearsDelta, ' 两'), orderChange('贪腐', op.corruptionDelta));
        break;
      case 'APPLY_HAREM_TWIST':
        effects.push(orderChange('恩宠', op.favorDelta), orderChange('健康', op.healthDelta),
          orderChange('宗室岁禄', op.clanStipendDelta, ' 两'), orderChange('皇嗣器识', op.heirTalentDelta));
        break;
      case 'SHIFT_COURT_FACTION':
        if (op.powerDelta) effects.push(orderChange((data.courtView.factions[op.factionId]?.name || '该派') + '权势', op.powerDelta));
        break;
      case 'APPLY_STRATA_SHOCK': {
        const name = STRATUM_LABELS[op.groupId] || '各阶层';
        effects.push(orderChange(name + '满意', op.satisfactionDelta), orderChange(name + '家底', op.wealthDelta),
          orderChange('流民归农', op.vagrantToYeoman, ' 户'));
        break;
      }
      case 'BOOST_GARRISON_MORALE':
        effects.push(orderChange((data.militaryView.garrisons[op.garrisonId]?.name || '各镇') + '军心', op.bonus || 8));
        break;
      case 'SET_SEA_BAN_POLICY':
        if (ops.length === 1 && data.diplomacyView?.seaBanPolicy === op.policy) blocked = '已按此例执行';
        effects.push(op.policy === 'licensed_trade' ? '准许持照通商' : '暂停海贸税收');
        break;
      case 'QUEUE_EDICT':
        effects.push('交' + (song ? '都堂' : '内阁') + '议行，月末看回报');
        break;
      default:
        effects.push({
          SIGN_FRONTIER_TRUCE: '与' + (data.diplomacyView?.polities?.[op.polityId]?.name || '边境对手') + '议和休兵，期间不能出击',
          RESETTLE_VAGRANTS: '流民归农，流民满意 +12，自耕农满意 +6',
          DREDGE_GRAND_CANAL: '疏通漕河，减少运粮损耗',
          TUTOR_IMPERIAL_HEIR: '开经筵，教习' + (data.haremView?.heirs?.find(h => h.id === op.heirId)?.name || '皇嗣'),
          CURB_CLAN_STIPEND: '削减宗室岁禄，各宫恩宠 −5',
          BESTOW_HAREM_FAVOR: '增加后宫恩宠',
          COLLECT_MARITIME_CUSTOMS: '关税收入内帑',
          BLACKMAIL_MINISTER: '以把柄胁迫效力',
          PUNISH_MINISTER: (data.courtView.ministers[op.ministerId]?.name || '涉事官员') +
            ({ dismissed: '革职', imprisoned: '下狱', reprimanded: '申饬' }[op.severity] || '受罚'),
          SHIFT_COURT_FACTION: '改变朝中党势',
        }[op.type] || op.reason);
    }
  }
  return { effect: [...new Set(effects.filter(Boolean))].join(' · '), blocked: weeklyOrderBlocked(data, ops) || blocked };
}

export function edictPreviewText(data, preview) {
  if (preview?.summary) return preview.summary;
  const refusal = preview?.receipts?.find(item => item.reason);
  if (refusal) return refusal.reason;
  const { effect, blocked } = orderTerms(data, preview?.ops);
  return blocked || effect || '交六科拟办，实际成效以回执为准';
}
