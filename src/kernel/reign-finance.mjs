// Scenario tuning, expressed as collection limits rather than historical tax rates.
// Only public facts enter the preview. The treasury still applies concealed leakage at closing.
export function collectionTerms(state) {
  const { scenarioId } = state.meta;
  const reforms = state.fiscal.reforms || {};
  const examined = reforms.kaocheng?.unlocked || reforms.kaocheng_law?.unlocked;
  const surveyed = reforms.land_survey?.unlocked;
  const inspection = Math.floor(Math.min(1, state.espionage.auditCoverage) * 10);
  const licensed = state.diplomacy.seaBanPolicy === 'licensed_trade';
  const checked = state.campaign?.decisions?.some(row => row.id === 'cabinet_limit' || row.id === 'personal');
  const court = state.court.factions;

  switch (scenarioId) {
    case 'song_1140': {
      const peace = state.diplomacy.polities.later_jin.truceMonths > 0;
      const water = Math.round(state.military.canalIntegrity * 20);
      return {
        title: '江淮转输', landLimit: 48 + Math.floor(water / 2),
        seaPercent: 60 + water + (peace ? 15 : 0), silkPercent: 20 + water + inspection,
        problem: peace ? '宋金休兵，沿淮榷场恢复，更多船只可转运民货。' : '前军征船，淮上米粮和货物争渡。',
        remedy: '疏通漕道可多运税粮，休兵有利榷场。',
      };
    }
    case 'ming_1542_jiajing': {
      const monopoly = (court.consort_kin?.power || 0) >= 45 && !checked;
      return {
        title: '织造与海防', landLimit: checked ? 60 : 52,
        seaPercent: 48 + inspection * 2 + (checked ? 20 : 0),
        silkPercent: Math.max(0, (licensed ? 32 : 8) + inspection + (checked ? 12 : 0) - (monopoly ? 10 : 0)),
        problem: monopoly ? '严氏门下把持织造，商人垫款先抵私契。' : licensed ? '海舶持引出港，织造旧契仍要核验。' : '海禁未开，丝行只能靠内销回款。',
        remedy: '持照通商可增丝课，御前留底或三署互核可减少侵吞。',
      };
    }
    case 'ming_1582':
      return {
        title: '清丈与考成', landLimit: 50 + (examined ? 8 : 0) + (surveyed ? 9 : 0),
        seaPercent: 60 + inspection + (examined ? 20 : 0),
        silkPercent: 14 + inspection + (examined ? 16 : 0) + (surveyed ? 8 : 0),
        problem: examined ? '考成簿按月销号，州县须交完税凭据。' : '考成已弛，官员拖延解送。',
        remedy: surveyed ? '田册已经清丈，维持考成可保征解。' : '清丈可找回隐田，考成可督促解款。',
      };
    case 'ming_1627_chongzhen': {
      const advance = (court.jin_merchants?.power || 0) >= 45;
      const obstruction = (court.wei_remnant?.power || 0) >= 45;
      const levy = (examined ? 6 : 0) + (surveyed ? 8 : 0) - (obstruction ? 4 : 0);
      return {
        title: '辽饷与积欠', landLimit: 42 + levy + Math.floor(inspection / 2),
        seaPercent: 22 + inspection * 2 + levy,
        silkPercent: Math.max(0, (inspection - 3) * 2 + levy - (advance ? 8 : 0)),
        problem: obstruction ? '阉党余脉压住解册，田赋征收上限再降四档。' : advance ? '晋商凭盐引优先抵扣，新增商税更难解京。' : '灾户逃亡，勋庄隐田。商货虽旺，钞关仍按旧额解京。',
        remedy: '查账可追回应解商税，清丈与考成能提高田赋实征上限。',
      };
    }
    default:
      return null;
  }
}

export function collectShare(amount, percent) {
  return Math.round(amount * (percent ?? 100) / 100);
}
