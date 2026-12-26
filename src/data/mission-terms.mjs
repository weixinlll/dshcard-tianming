export const MISSION_META = Object.freeze({
  explore: Object.freeze({ label: '通使探查', defaultAttitude: 5, defaultCost: 25000 }),
  trade: Object.freeze({ label: '开市互市', defaultAttitude: 7, defaultCost: 45000 }),
  ally: Object.freeze({ label: '结好盟约', defaultAttitude: 12, defaultCost: 70000 }),
  urgent_aid: Object.freeze({ label: '烽火急援', defaultAttitude: 4, defaultCost: 50000, regionId: 'joseon', distanceMonths: 1, pactMonths: 3 }),
  pressure: Object.freeze({ label: '耀武施压', defaultAttitude: -10, defaultCost: 50000 }),
  subvert: Object.freeze({ label: '离间削防', defaultAttitude: -8, defaultCost: 60000 }),
  vassalize: Object.freeze({ label: '遣使册封', defaultAttitude: 8, defaultCost: 90000 }),
  invade: Object.freeze({ label: '兴师远征', defaultAttitude: -24, defaultCost: 140000 }),
  annex: Object.freeze({ label: '改设都护', defaultAttitude: -12, defaultCost: 160000 }),
});

export function computeExpeditionProfit(node, missionKind, seaBanPolicy) {
  const basePotential = Math.max(0, Number(node.tradeSilverPotential || 0));
  const seaMult = node.layer === 'china' ? 0.35 : seaBanPolicy === 'licensed_trade' ? 1.0 : 0.45;
  if (missionKind === 'trade') return Math.round(basePotential * 0.42 * seaMult);
  if (missionKind === 'ally') return Math.round(basePotential * 0.25 * seaMult);
  if (missionKind === 'explore') return Math.round(basePotential * 0.14 * seaMult);
  return 0;
}
