// A follow-up travels through the ordinary memorial desk. Outcomes use its verified operations.
const returns = {
  yan_power: ['hai_rui', '淳安驿站扣下一箱过路银', '来人自称督府家眷，打了驿丞，还要县里白供船马。臣扣箱封存，胡总督愿出家书验人。银子是先解京，还是先赔驿户？',
    ['验明身份，追赃二万入库', 20000, 'gentry', -6], ['按受损户发还，严查冒领', 0, 'yeoman', 7]],
  xia_power: ['huzongxian', '军仓两份押单差一船米', '浙直仓收粮有印，营中却说没见着船。两署会签留下了船户的名字，若照册追粮，苦的恐怕是遭风的船家。',
    ['出三万补买军粮，逐船验损', -30000, 'military_household', 6], ['责粮行照契赔补', 0, 'merchant', -7, 3]],
  personal: ['hai_rui', '御前底册多出四十户空名', '臣核过驿站扣下的封箱。豪户把田分在四十个空名下，旧税却让邻里代交。退还旧税要另开一笔银。',
    ['退还代征银三万', -30000, 'yeoman', 9], ['向隐田追缴五万入库', 50000, 'gentry', -9]],
  strict_sea: ['yudayou', '封港后渔户求领近岸鱼票', '鱼汛只剩十日。乡里愿五船联保，在岸上看得见的地方下网，水寨要添巡船。',
    ['出两万雇巡船，许近岸捕鱼', -20000, 'yeoman', 8], ['留船在港，征用守寨', 0, 'yeoman', -6, 4]],
  licensed_sea: ['hai_rui', '两船共用一张船引', '一张船引盖着县印，另一张却有市舶司的关防。两船都缴过钱，再罚船户只会让真账沉海。',
    ['退重复征银两万，核验两署印信', -20000, 'merchant', 9], ['没收重号货物折银四万', 40000, 'merchant', -10]],
  coastal_muster: ['qijiguang', '练兵人户误了春耕', '新兵的妻儿替营中缝衣，又要下田。若强留整营，今秋许多人家交不起粮。',
    ['给军户三万雇工', -30000, 'military_household', 8], ['放半营轮休，照旧饷额', 0, 'yeoman', 4]],
  sea_first: ['hai_rui', '淳安田契上的手印', '二十七户佃田只按了一个人的手印。粮价已涨，织造局拿着盖印的契书来收田。若退契，得先退一部分垫银。',
    ['太仓退六万，准佃户赎回口粮田', -60000, 'yeoman', 14], ['依契收田，再收三万丝款', 30000, 'yeoman', -11, 4]],
  canal: ['huzongxian', '漕船到了，织造局索赔', '运米的船靠了岸，商人却要照契追赔延期的丝价。军门愿拿自己的名帖作保，把交丝缓到明春。',
    ['太仓出四万结清赔契', -40000, 'merchant', 7], ['准军门具保延缴，保住现银', 0, 'merchant', -5, 3]],
  relief: ['hai_rui', '验契后，粮户要领回田', '县里查明几份空白契纸，都是先按押后填亩数。田能还给佃户，预收的丝款却已送去充饷。',
    ['出五万赎契，还田给佃户', -50000, 'yeoman', 11], ['追缴经手人侵银三万', 30000, 'gentry', -9]],
  ritual: ['xujie', '供奉单里的两笔脚价', '香药已经入坛，车马钱却分别向驿站和供奉房报了两次。请定追回的银子给谁。',
    ['追回虚报银二万解太仓', 20000, 'gentry', -4], ['就地退还驿户', 0, 'yeoman', 6]],
  measured_ritual: ['xujie', '两本账共用一队车夫', '同一辆车去时送香，回来捎米。若两头都收全价，便辜负了陛下定额的本意。',
    ['收回重报脚价一万', 10000, 'merchant', -3], ['以差价补足沿海赈粮', 0, 'yeoman', 5]],
  stop_ritual: ['hai_rui', '赈粮到了，佃户手里没有券', '赈券照田册发，领到的是田主。耕地的人拿不出田契，只能守着粮仓等。',
    ['准保甲联名补券，太仓添两万', -20000, 'yeoman', 8], ['责田主按佃户人数分发', 0, 'gentry', -5]],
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
  const available = person => person && !person.disgraced && !person.imprisoned;
  const author = [key, ...(view.meta.scenarioId === 'ming_1542_jiajing' ? ['xujie', 'hai_rui'] : [])]
    .map(id => view.courtView.ministers[view.meta.scenarioId + '.' + id]).find(available);
  if (!author) return null;
  const templateId = 'return_' + order.id;
  const options = choices.map(([label, silver, groupId, satisfactionDelta, bonus], index) => ({
    id: templateId + '_' + index, label, rescriptText: '着' + label + '。',
    ops: [
      ...(silver ? [{ type: 'APPLY_FISCAL_OUTCOME', treasuryDelta: silver, requireFunds: silver < 0, reason: title }] : []),
      { type: 'APPLY_STRATA_SHOCK', groupId, satisfactionDelta },
      ...(bonus ? [{ type: 'BOOST_GARRISON_MORALE', scope: 'all', bonus }] : []),
    ],
  }));
  const memorial = {
    id: 'mem_' + view.meta.turn + '_' + templateId, templateId, category: 'reign_return',
    source: 'reign_return', authorId: author.id, authorName: author.officeTitle + '·' + author.name,
    title: '《' + title + '》', urgency: 'high', excerpt: '前奉「' + order.label + '」之旨。' + excerpt,
    cabinetDraft: '拟请' + options[0].label + '，伏候亲裁。', options,
    secretWhisper: '前旨已办，此次只核后续请求，旧账可查御录。',
  };
  return { memorial, twistId: templateId, source: 'reign_return', orderTurn: order.turn };
}
