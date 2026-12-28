import { courtPortrait } from './portraits.mjs';
import { clamp, clamp100 } from './invariants.mjs';

// Each of the three commands covers three historical defence sectors.
// A campaign allocates the command's existing manpower, never three copies of it.
export const SECTORS = {
  liaodong: {
    polityId: 'later_jin', name: '邵承远', title: '辽东经略', voice: '重城防和红夷炮，先问援军几时到。',
    sprite: 'sprite_general_liao.webp',
    posts: ['宁远', '锦州', '山海关'],
  },
  xuanda: {
    polityId: 'mongol_chahar', name: '高定川', title: '宣大总督', voice: '熟悉马市与草原商路，担忧商队失信。',
    sprite: 'sprite_general_xuan.webp',
    posts: ['宣府', '大同', '山西'],
  },
  shaanxi_three_borders: {
    polityId: 'mongol_chahar', name: '秦守义', title: '三边总制', voice: '看重军屯和脚夫，反对饥年强征。',
    sprite: 'sprite_general_shan.webp',
    posts: ['延绥', '宁夏', '甘肃', '固原'],
  },
};

export function enemyPressureOf(g) {
  if (Number.isFinite(g.enemyPressure)) return clamp100(Math.round(g.enemyPressure));
  return { liaodong: 76, xuanda: 62 }[g.id] ?? 58;
}

export function combatForecast(g, turn) {
  const equipLvl = Number.isFinite(g.equipmentLevel) ? clamp(Math.round(g.equipmentLevel), 1, 4) : g.equippedCannons ? 3 : 1;
  const training = clamp100(Math.round(g.training ?? 55));
  const enemyPressure = enemyPressureOf(g);
  const scoutBonus = g.scoutedTurn === turn ? g.scoutPower || 18 : 0;
  const ourPower = Math.round(g.troops / 1000 * 0.45 + training * 0.55 + equipLvl * 16 +
    g.morale * 0.45 + (g.generalLoyalty ?? 70) * 0.15 + scoutBonus);
  const enemyPower = Math.round(enemyPressure * 1.65 + 32);
  const winChance = clamp(Math.round(50 + (ourPower - enemyPower) * 0.65), 12, 92);
  return { equipLvl, training, enemyPressure, scoutBonus, ourPower, enemyPower, winChance };
}

export function frontStatus(state, id) {
  const assignment = state.military.garrisons[id]?.sector;
  const commander = assignment && state.court.ministers[assignment.personaId];
  const sector = commander?.imprisoned || commander?.disgraced
    ? { ...assignment, personaId: state.meta.scenarioId + '.acting.' + id, name: '署理副将',
      title: '暂领军务', voice: '接掌军务，先核兵册粮道。', sprite: 'sprite_war_general.webp' }
    : assignment ? { ...assignment, sprite: courtPortrait(assignment.personaId, commander?.spriteKey || assignment.sprite) } : SECTORS[id];
  const g = state.military.garrisons[id];
  const polityId = sector?.polityId === 'japanese_pirates' ? 'later_jin' : sector?.polityId;
  const opponent = state.diplomacy?.polities?.[polityId];
  const allyMonths = id === 'liaodong' ? state.diplomacy?.worldNodes?.joseon?.pactMonths || 0 : 0;
  const truce = opponent?.truceMonths || 0;
  const deployed = g.lastBattle?.turn === state.meta.turn;
  const disposition = g.orders?.turn === state.meta.turn ? g.orders.kind : '';
  const block = disposition ? '已有驻防军令，待月末回报' : truce ? '与' + opponent.name + '休兵尚余' + truce + '月'
    : deployed ? '本月已出战，下月可再调兵'
    : g.supplyDays < 10 ? '军粮不足十日，须先运粮'
    : g.troops < 15000 ? '兵力不足一万五千'
    : g.morale < 20 ? '军心不足二十，请先犒军' : '';
  return {
    ...sector, polityId, allyMonths, truce, opponent: opponent?.name || '', block,
    suggestedOrder: g.supplyDays < 8 || truce ? 'farm' : enemyPressureOf(g) >= 75 ? 'guard' : g.supplyDays < 20 ? 'farm' : 'scout',
    pressureDrift: (truce ? -3 : opponent?.hostility >= 85 ? 4 : 2) - (allyMonths > 0 ? 5 : 0),
    disposition,
  };
}

export function resolvePosition(g, front, post, kind) {
  const position = front.posts.indexOf(post);
  const guard = kind === 'guard';
  const farm = kind === 'farm';
  const threatened = !front.truce && g.enemyPressure >= 75;
  const loss = threatened && !guard ? Math.min(Math.max(0, g.troops - 10000), Math.round(g.troops * 0.01)) : 0;
  const extraCost = post === '固原' ? 1 : 3;
  const supplyChange = farm ? (position === 1 ? 18 : 15) : kind ? -extraCost : 0;
  const pressureChange = guard ? -12 : farm ? 6 : 0;
  return {
    enemyPressure: clamp100(g.enemyPressure + front.pressureDrift + pressureChange),
    supplyDays: Math.max(0, g.supplyDays - 5 + supplyChange),
    moraleBonus: guard && position === 0 ? 3 : 0,
    scoutPower: kind === 'scout' ? (position === 2 ? 24 : 18) : 0,
    loss, threatened,
  };
}

// Use the settlement calculation so the emperor, the adviser and the report see the same trade-off.
export function previewPositions(g, queue) {
  const arriving = queue.filter(item => item.garrisonId === g.id && item.kind === 'grain_relief' && item.monthsRemaining <= 1)
    .reduce((total, item) => total + (item.supplyDaysGain || 20), 0);
  const supplied = { ...g, supplyDays: g.supplyDays + arriving };
  const plans = [];
  for (const [index, post] of g.front.posts.entries()) {
    for (const [specialty, [kind, label]] of [['guard', '守城'], ['farm', '屯田'], ['scout', '探哨']].entries()) {
      const result = resolvePosition(supplied, g.front, post, kind);
      const effects = [
        '敌压' + result.enemyPressure, '余粮' + result.supplyDays + '日',
        result.loss && '料折兵' + result.loss + '人',
        result.threatened && !result.loss && '免袭',
        result.moraleBonus && '军心+' + result.moraleBonus,
        result.scoutPower && '下月战力+' + result.scoutPower,
      ].filter(Boolean);
      plans.push({
        post, kind, label, preferred: specialty === index, loss: result.loss,
        available: kind === 'farm' || g.supplyDays >= 8,
        cost: '月末预计' + effects.join(' · '),
      });
    }
  }
  return plans;
}
