import { budgetInputs, farmMigration, monthlyBudget } from './monthly-budget.mjs';
import { imperialBenefits } from './imperial-benefits.mjs';
import { collectionTerms } from './reign-finance.mjs';
import { computeLaunchCost, getReformStatus, resolveReformNode } from './reform-catalog.mjs';
import { courtActionId, weeklyLedger, weeklyOrderId, WEEKLY_DONE } from './weekly-actions.mjs';
// Public terms for the same orders available at the six ministries.
export function courtReliefAmount(reserve) {
  return reserve < 50000 ? 0 : Math.min(200000, reserve);
}

function collectionPlan(state, balance, current) {
  const scenario = state.meta.scenarioId;
  if (scenario === 'song_1140') {
    const canal = state.military.canalIntegrity;
    const gain = balance.military.canalDredgeGain || 0.12;
    const canalIntegrity = Number(Math.min(1, canal + gain).toFixed(2));
    const after = collectionTerms({ ...state, military: { ...state.military, canalIntegrity } });
    return {
      label: '疏通江淮漕道', order: { type: 'DREDGE_GRAND_CANAL' },
      effect: '漕道完好度 ' + Math.round(canal * 100) + '% → ' + Math.round(canalIntegrity * 100) +
        '%，田赋实征上限 ' + current.landLimit + ' → ' + after.landLimit + ' 档。新发的粮船也能少折损',
      blocked: canal >= .99 ? '漕道已经畅通' : '',
      report: '转运司奉旨疏浚。户部可查实征上限，江淮军图可查新发一批军粮能补几日。',
    };
  }
  if (scenario === 'ming_1542_jiajing') {
    const policy = 'licensed_trade';
    const after = collectionTerms({ ...state, diplomacy: { ...state.diplomacy, seaBanPolicy: policy } });
    return {
      label: '泉州给引通商', order: { type: 'SET_SEA_BAN_POLICY', policy },
      effect: '准商船持引出海，丝课实解比例 ' + current.silkPercent + '% → ' + after.silkPercent + '%。本周不能再改海令',
      blocked: state.diplomacy.seaBanPolicy === policy ? '已给引通商' : '',
      report: '市舶司依引放船。月报查海贸税收，织造的旧契还须核实。',
    };
  }
  if (scenario === 'ming_1582') {
    const law = resolveReformNode(state, 'land_survey');
    const status = getReformStatus(state.fiscal.reforms, law.id);
    const missing = law.parentIds.find(id => !getReformStatus(state.fiscal.reforms, id).unlocked);
    const reforms = { ...state.fiscal.reforms, land_survey: { unlocked: true } };
    const after = collectionTerms({ ...state, fiscal: { ...state.fiscal, reforms } });
    return {
      label: law.name, order: { type: 'START_REFORM', reformId: law.id },
      effect: '开办费 ' + computeLaunchCost(law, balance) + ' 两。推行完毕后田赋实征上限 ' +
        current.landLimit + ' → ' + after.landLimit + ' 档，不另加税',
      blocked: status.unlocked ? '田亩已丈清' : status.progress ? '清丈推行中' :
        missing ? '须先完成' + resolveReformNode(state, missing).name : '',
      report: '户部已经领银，州县按册复丈。月报会列出推行进度，丈清后再看实征上限。',
    };
  }
  return null;
}

export function courtPlans(state, balance) {
  const silver = courtReliefAmount(state.fiscal.innerTreasury);
  const repay = Math.min(silver, state.fiscal.arrearsSilver);
  const inputs = budgetInputs(state, balance);
  const { levers, arrearsSilver } = state.fiscal;
  const relief = {
    landTaxRate: Math.min(40, levers.landTaxRate),
    reliefBudget: Math.max(30, levers.reliefBudget),
  };
  const proposal = { ...levers, ...relief };
  const returning = farmMigration(proposal, inputs);
  const current = monthlyBudget(inputs, levers, arrearsSilver);
  const planned = monthlyBudget(inputs, proposal, arrearsSilver);
  const investigator = state.meta.scenarioId === 'song_1140' ? '亲事官' : '缇骑';
  const plans = {
    farm_relief: {
      label: '减赋赈灾', levers: relief,
      effect: '田赋调至 ' + relief.landTaxRate + '，赈灾调至 ' + relief.reliefBudget +
        '。每月少征约 ' + Math.round(current.grossTax - planned.grossTax) + ' 两，多支 ' +
        (planned.reliefBill - current.reliefBill) + ' 两，月末预计 ' + returning + ' 户归农',
      blocked: levers.landTaxRate === relief.landTaxRate && levers.reliefBudget === relief.reliefBudget ? '已按此例执行' : '',
    },
    full_pay: {
      label: '恢复足饷', levers: { frontierStipendRate: 60 },
      effect: '将军饷调回 60，每月多支 ' + current.newDebt + ' 两，库银充足时本月不再增欠。旧欠另计',
      blocked: current.newDebt ? '' : '已足额编饷',
    },
    tax_relief: { label: '减免灾区赋税', effect: '太仓支出 4 万两，自耕农满意 +7、流民 +6，圣望 +5、劳心 −4' },
    military_aid: { label: '犒赏三军', effect: '太仓支出 6 万两，各镇军心 +10、军户满意 +6。欠饷另计' },
    crackdown: { label: '追缴亏空', effect: '太仓收回 5 万两，贪腐 −5、天威 +6、圣望 +3、劳心 +6',
      blocked: state.chronicle.lastRecoveryDay === state.emperor.dayNumber ? '本周已追缴' : '' },
    inner_fund: { label: '开内帑补饷', effect: silver
      ? '动用皇室私银 ' + silver + ' 两，先偿欠饷 ' + repay + ' 两，余 ' + (silver - repay) + ' 两入太仓'
      : '内帑至少要有 5 万两', blocked: silver ? '' : '内帑不足' },
    audit: { label: '派人查账',
      effect: '本月占用一名' + investigator + '，核账覆盖率 +' + imperialBenefits(state.emperor).auditPoints + ' 个百分点，最高 100%',
      blocked: state.espionage.auditCoverage >= 0.95 ? '账册已查清' :
        state.espionage.agentsActive >= state.espionage.agentsTotal ? investigator + '已出勤' : '' },
  };
  const regional = collectionPlan(state, balance, inputs.collection);
  if (regional) plans.regional = regional;
  const policy = balance.military;
  const days = Math.round(policy.emergencySupplyDaysGain * Math.max(0.5, Math.min(1, state.military.canalIntegrity)));
  for (const town of Object.values(state.military.garrisons)) {
    plans['grain_' + town.id] = {
      label: '运粮赴' + town.name, garrisonId: town.id,
      effect: '京仓拨粮 ' + policy.emergencySupplyGrainBatch + ' 石，预计 ' +
        policy.emergencyCourierMonths + ' 个月后抵达，届时补粮 ' + days + ' 日',
    };
  }
  const { ids } = weeklyLedger(state);
  for (const [action, plan] of Object.entries(plans)) {
    if (ids.includes(courtActionId(action)) || (plan.order && ids.includes(weeklyOrderId(plan.order)))) {
      plan.blocked = WEEKLY_DONE;
    }
  }
  return plans;
}
