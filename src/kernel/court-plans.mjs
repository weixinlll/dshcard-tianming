import { imperialBenefits } from './imperial-benefits.mjs';
// Public terms for the same orders available at the six ministries.
export function courtReliefAmount(reserve) {
  return reserve < 50000 ? 0 : Math.min(200000, reserve);
}

export function courtPlans(state, balance) {
  const silver = courtReliefAmount(state.fiscal.innerTreasury);
  const repay = Math.min(silver, state.fiscal.arrearsSilver);
  const plans = {
    tax_relief: { label: '减免灾区赋税', effect: '太仓支出 4 万两，自耕农满意 +7、流民 +6，圣望 +5、劳心 −4' },
    military_aid: { label: '犒赏三军', effect: '太仓支出 6 万两，各镇军心 +10、军户满意 +6。欠饷另计' },
    crackdown: { label: '追缴亏空', effect: '太仓收回 5 万两，贪腐 −5、天威 +6、圣望 +3、劳心 +6',
      blocked: state.chronicle.lastRecoveryDay === state.emperor.dayNumber ? '本周已追缴' : '' },
    inner_fund: { label: '开内帑补饷', effect: silver
      ? '动用皇室私银 ' + silver + ' 两，先偿欠饷 ' + repay + ' 两，余 ' + (silver - repay) + ' 两入太仓'
      : '内帑至少要有 5 万两', blocked: silver ? '' : '内帑不足' },
    audit: { label: '派人查账',
      effect: '本月占用一名缇骑，核账覆盖率 +' + imperialBenefits(state.emperor).auditPoints + ' 个百分点，最高 100%',
      blocked: state.espionage.auditCoverage >= 0.95 ? '账册已查清' :
        state.espionage.agentsActive >= state.espionage.agentsTotal ? '缇骑已出勤' : '' },
  };
  const policy = balance.military;
  const days = Math.round(policy.emergencySupplyDaysGain * Math.max(0.5, Math.min(1, state.military.canalIntegrity)));
  for (const town of Object.values(state.military.garrisons)) {
    plans['grain_' + town.id] = {
      label: '运粮赴' + town.name, garrisonId: town.id,
      effect: '京仓拨粮 ' + policy.emergencySupplyGrainBatch + ' 石，预计 ' +
        policy.emergencyCourierMonths + ' 个月后抵达，届时补粮 ' + days + ' 日',
    };
  }
  return plans;
}
