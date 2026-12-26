// A follow-up travels through the ordinary memorial desk. Outcomes use its verified operations.
const returns = {
  relay: ['liuqi', '顺昌船户来领脚钱', '渡头征过的船有三十余艘伤了底板。若让船户自修，来月未必还肯载粮。',
    ['给银三万修船，听商户自营', -30000, 'merchant', 8], ['交营中修补，留作军船', 0, 'merchant', -5, 5]],
  enlist: ['yuefei', '向导营请为留乡家小立籍', '新附乡兵担心家人仍在金境，愿以半月军饷换一张安置文书。',
    ['支五万安置来归军属', -50000, 'military_household', 9], ['先把能作向导的编入各营', 0, 'military_household', -4, 6]],
  peace: ['qinhui', '金使催定榷场抽分', '沿淮商人愿先运布帛试市。若首月便重课，市易恐怕做不长。',
    ['薄征留商', 10000, 'merchant', 6], ['增收关钱备边', 65000, 'merchant', -9]],
  north: ['yuefei', '北岸新寨入冬缺衣', '前营已在故都之外。民间有棉絮可买，沿江守军也尚未领足冬衣。',
    ['出银七万就地市衣', -70000, 'yeoman', 6, 6], ['先调旧衣应急', 0, 'military_household', -5]],
  flood: ['panjixun', '淹田新图与里甲旧册相差三百亩', '河图已成，里正却说水退仍能下种。若照旧征银，数十户得借钱完纳。',
    ['支三万复勘，先除受灾小户', -30000, 'yeoman', 8], ['照旧册征收，多得五万', 50000, 'yeoman', -9]],
  retain: ['zhangsiwei', '六部互核首批积案', '三县逾限皆因赈务未完。照例黜罚，别县往后怕不肯主动报灾。',
    ['缓三县之考，准据灾册销案', 0, 'yeoman', 6], ['追还虚冒库银，照限问责', 40000, 'gentry', -7]],
  front: ['qijiguang', '蓟营请验新车', '饷银已发，工匠愿随军拆验损车。若全换新轴，还要另支木价。',
    ['给四万修车，秋操验收', -40000, 'military_household', 5, 6], ['令营中拆旧补新', 0, 'military_household', -4]],
  law: ['panjixun', '首批依新法申请复核的灾田', '百姓持着年终诏的抄本到了县前，争的是退水后留下的一片沙滩。',
    ['依诏派员验地，出银两万', -20000, 'yeoman', 7], ['交乡绅具保，暂按原额收银', 30000, 'yeoman', -6]],
};

export function reignPetition(view, events) {
  if (!view.chapter) return null;
  const order = events.findLast(event => event.type === 'IMPERIAL_ORDER_SEALED' && returns[event.payload?.id])?.payload;
  if (!order) return null;
  const [key, title, excerpt, ...choices] = returns[order.id];
  const author = view.courtView.ministers[view.meta.scenarioId + '.' + key];
  if (!author || author.disgraced || author.imprisoned) return null;
  const templateId = 'return_' + order.id;
  const options = choices.map(([label, silver, groupId, satisfactionDelta, bonus], index) => ({
    id: templateId + '_' + index, label, rescriptText: '着' + label + '。',
    ops: [
      ...(silver ? [{ type: 'APPLY_FISCAL_OUTCOME', treasuryDelta: silver, reason: title }] : []),
      { type: 'APPLY_STRATA_SHOCK', groupId, satisfactionDelta },
      ...(bonus ? [{ type: 'BOOST_GARRISON_MORALE', bonus }] : []),
    ],
  }));
  const memorial = {
    id: 'mem_' + view.meta.turn + '_' + templateId, templateId, category: 'reign_return',
    source: 'reign_return', authorId: author.id, authorName: author.officeTitle + '·' + author.name,
    title: '《' + title + '》', urgency: 'high', excerpt: '前奉「' + order.label + '」之旨。' + excerpt,
    cabinetDraft: '拟请' + options[0].label + '，伏候亲裁。', options,
    secretWhisper: '前旨已办，此次只核后续请求，旧账可查御录。',
  };
  return { memorial, twistId: templateId, source: 'reign_return' };
}
