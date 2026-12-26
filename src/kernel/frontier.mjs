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
    posts: ['延绥', '宁夏', '甘肃'],
  },
};

export function frontStatus(state, id) {
  const sector = SECTORS[id];
  const g = state.military.garrisons[id];
  const opponent = state.diplomacy?.polities?.[sector?.polityId];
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
    ...sector, allyMonths, truce, opponent: opponent?.name || '', block,
    disposition,
  };
}
