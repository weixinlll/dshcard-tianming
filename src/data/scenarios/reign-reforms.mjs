// Each tree keeps the same save IDs, prerequisites and costs. Only the proposals of the court change.
const common = {
  integrity_stipend: ['增俸止贪', '给州县补足俸钱，减少借办差之名向民户索取的陋规。'],
  secret_memorial_sys: ['密封奏事', '准许封章直达御前，让受阻的案情也能上闻。'],
  audit_censorate: ['台省会计', '台谏与计司合核钱粮，逐笔追问去处。'],
  meltage_fee_reform: ['核减折耗', '核定收解钱粮的折耗，杜绝层层加收。'],
  tanding_rudi: ['均平徭役', '按田产多寡分担差役，减轻贫户负担。'],
  salt_ticket_reform: ['整顿盐引', '核验盐引和实销，追回被豪商截留的盐课。'],
  chartered_sea_guild: ['海商联保', '商船互保同行，遇盗报官，按货物多寡纳税。'],
  kunyu_cartography: ['重绘舆图', '按水程、驿路实测远近，补齐沿途险隘和渡口。'],
};

const song = {
  kaocheng_law: ['磨勘官吏', '吏部按任期核实功过，催办各州积压的公事。'],
  six_office_deadline: ['台谏催办', '各路积案逐旬报限，追查拖欠的税粮。'],
  capital_evaluation: ['京朝官考课', '参看历任治绩，按实绩黜陟京朝官。'],
  post_station_cut: ['核省递铺', '按沿江军情轻重调度递铺，裁减冒领的脚钱。'],
  single_whip: ['两税征解', '依田籍征解夏秋二税，转运司将实收数上报行在。'],
  land_survey: ['经界法', '分乡丈量田界，清查形势户隐田，重新厘定税额。'],
  silver_conversion: ['和籴折纳', '准州县按当地粮价折纳，减少远途转运的消耗。'],
  fish_scale_register: ['砧基簿', '每户给簿，详记四至、田亩和税额，过割有据可查。'],
  audit_noble_estates: ['核形势田', '查实豪强隐田，把寄名田产还入乡籍。'],
  maritime_opening: ['招徕蕃舶', '准蕃舶投港抽解。须维持通商，舶税才有进项。'],
  strict_sea_ban: ['禁粮北运', '严查沿海粮船，防军需流入金境。'],
  yuegang_customs: ['泉州市舶', '由泉州市舶司清点香药、珠犀，按货抽解。'],
  nanyang_silver_fleet: ['香药抽解', '护送南海商船入港，按货等征收香药。'],
  merchant_salt_monopoly: ['入中支盐', '商人先把刍粮运到前线，凭券支取官盐。'],
  copper_coin_foundry: ['整顿钱监', '核定铸钱斤两，整顿短陌与私铸。'],
  hongyi_cannon: ['床弩守城', '在沿淮险隘架设床弩，交叉封锁渡口。'],
  western_astronomy: ['太史局测候', '重校浑仪，测候授时，供各路安排农事。'],
  tiangong_ordnance: ['弓弩院', '集中打造弩机与箭镞，让沿江各军能互换器材。'],
  rapid_breech_cannon: ['神臂弓', '强弩手据垒轮射，阻截金军骑兵。'],
  wagon_fire_array: ['拒马车阵', '车垒护住弓弩手，步军依托拒马抵御骑兵。'],
  hydraulic_farming: ['翻车引水', '推行脚踏翻车，旱时灌田，涝时排水。'],
};

const earlyMing = {
  hongyi_cannon: ['佛郎机铳', '铸造子母铳，按堡寨和水寨的需要配给铳手。'],
  western_astronomy: ['钦天监校历', '复测节气，校正历日，向州县颁布农时。'],
  tiangong_ordnance: ['军器局督造', '验收火药、弹丸与铳管，依样造办，分拨军镇。'],
  rapid_breech_cannon: ['子铳轮换', '统一子铳口径，提前装药，缩短两次发炮的间隔。'],
  hydraulic_farming: ['龙骨水车', '依水势置龙骨车，灌溉高田，减轻旱灾。'],
};

const byReign = {
  song_1140: song,
  ming_1542_jiajing: {
    ...earlyMing,
    kaocheng_law: ['核实章奏', '六科按旬勾稽发下的章奏，核查织造和边饷。'],
    single_whip: ['均徭编审', '编审户口与田产，使应役的轻重有据可查。'],
    maritime_opening: ['给引通商', '让浙闽商船凭引出海，按货纳税。闭港时停收舶税。'],
    yuegang_customs: ['泉州验引', '市舶司验明船引和货单，把走私货物纳入税册。'],
    nanyang_silver_fleet: ['南洋护航', '水寨按汛期护送商船，缉盗并清点舶货。'],
    wagon_fire_array: ['沿海联哨', '水寨以烽火联络哨船，卫所持铳守住登岸要口。'],
  },
  ming_1582: {
    ...earlyMing,
    land_survey: ['续丈隐田', '按张居正所定清丈旧册复核隐田，追究短报。田赋实征上限提高 9 档。'],
    wagon_fire_array: ['蓟镇车营', '按戚继光练兵成法，车营护持铳手，步骑互援。'],
  },
  ming_1627_chongzhen: {
    kaocheng_law: ['重行考成', '逐州追核辽饷解送的期限和收据，督办积欠。'],
    land_survey: ['清田济辽', '追查勋庄寄田，增补辽饷来源。田赋实征上限提高 8 档。'],
  },
};

export function reignReform(scenarioId, node) {
  const terms = byReign[scenarioId]?.[node.id] || common[node.id];
  if (!terms) return node;
  const [name, effectSummary] = terms;
  return { ...node, name, shortName: name, effectSummary, poeticLine: '' };
}
