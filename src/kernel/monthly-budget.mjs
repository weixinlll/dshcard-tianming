import { collectionTerms } from './reign-finance.mjs';

// The abacus uses only public quantities. The true balance and collection losses stay in the treasury.
export function budgetInputs(state, balance) {
  const troops = Object.values(state.military.garrisons).reduce((count, town) => count + town.troops, 0);
  return {
    collection: collectionTerms(state),
    fullPay: troops * balance.military.monthlySilverPerSoldier,
    taxBase: (state.strata.groups.yeoman?.population || 0) * balance.fiscal.baseSilverPerPeasantUnit * 20,
    clanBill: Math.round((state.harem.annualClanStipendLoad || 0) / 12),
    spyLimit: balance.espionage.monthlyBudgetLimit,
    investigationGain: balance.espionage.monthlyInvestigationBaseGain,
    highTax: balance.cliodynamics.highTaxThreshold,
    lowTax: balance.cliodynamics.lowTaxRecoveryThreshold,
    recoveryFactor: balance.cliodynamics.reliefVagrantReabsorbFactor,
    vagrants: state.strata.groups.vagrant?.population || 0,
    farmers: state.strata.groups.yeoman?.population || 0,
  };
}

export function investigationProgress(budget, baseGain) {
  return Math.round(baseGain * Math.max(0.4, budget / 50));
}

export function farmMigration({ landTaxRate, reliefBudget }, inputs) {
  if (landTaxRate > inputs.highTax) {
    return -Math.min(inputs.farmers, Math.round((landTaxRate - inputs.highTax) * 1.5));
  }
  if (landTaxRate <= inputs.lowTax && reliefBudget >= 30) {
    return Math.min(Math.max(0, inputs.vagrants - 60), Math.round(reliefBudget * inputs.recoveryFactor));
  }
  return 0;
}

export function monthlyBudget(inputs, levers, arrears) {
  const assessed = inputs.taxBase * levers.landTaxRate / 50;
  const landLimit = inputs.collection?.landLimit ?? 100;
  const grossTax = inputs.taxBase * Math.min(landLimit, levers.landTaxRate) / 50;
  const fullPay = Math.round(inputs.fullPay);
  const militaryBill = Math.round(inputs.fullPay * (levers.frontierStipendRate / 60));
  const newDebt = Math.max(0, fullPay - militaryBill);
  const repayment = Math.min(arrears, Math.max(0, militaryBill - fullPay));
  const reliefBill = Math.round(levers.reliefBudget * 600);
  const spyBill = Math.round(levers.espionageBudget * inputs.spyLimit / 100);
  const totalBill = fullPay - newDebt + inputs.clanBill + reliefBill + spyBill;
  return { assessed, grossTax, totalBill, newDebt, repayment, reliefBill, spyBill, fullPay };
}
