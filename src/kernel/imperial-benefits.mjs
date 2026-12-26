// One rank per 20 points. The projection and the simulation use the same rounded values.
export function imperialBenefits(emperor) {
  const { statecraft = 52, learning = 58, martial = 44, mysticism = 28 } = emperor?.talents || {};
  const rank = value => Math.floor(Math.min(100, Math.max(0, value)) / 20);
  return {
    auditPoints: 22 + rank(statecraft) * 2,
    scholarBonus: rank(learning),
    drillBonus: rank(martial) * 2,
    restRelief: 22 + rank(mysticism) * 2,
  };
}

export function imperialExamScore(emperor, base) {
  return Math.min(95, Math.max(20, Math.round(Number(base) || 78) + imperialBenefits(emperor).scholarBonus));
}
