// 嘉靖二十一年开局。所有裁决都会落到钱粮、海防、内廷和朝臣权力上，保留自由治国主流程。
export const JIAJING = {
  id: 'ming_1542_jiajing', title: '西苑听政', dynastyName: '大明', eraName: '嘉靖', eraYear: 21, year: 1542,
  ruler: '朱厚熜', portrait: 'jiajing', seat: '北京 · 西苑无逸殿',
  goal: '大礼议余波未平。你可以把权柄交给严嵩、夏言或徐阶，也可以亲自以海防、河工和斋醮开出另一条路。',
  people: {
    yansong: { name: '严嵩', title: '内阁首辅', voice: '善揣圣意，主张以财用和礼制维系朝局，愿替陛下挡下言官。' },
    xia_yan: { name: '夏言', title: '兵部尚书', voice: '刚直敢言，熟悉边饷与河套军务，认为首辅应当对天下公议负责。' },
    xujie: { name: '徐阶', title: '吏部侍郎', voice: '外柔内坚，先问制度能否长久，再谈谁在今日得势。' },
    qijiguang: { name: '戚继光', title: '浙江参将', voice: '初掌东南军务，主张练兵、造船、清海盗三件事一并做。' },
    yudayou: { name: '俞大猷', title: '福建参将', voice: '熟悉海岛潮汐与水寨，认为海防不能只靠追剿，必须给渔民一条活路。' },
    huzongxian: { name: '胡宗宪', title: '总督浙直军务', voice: '受内阁提携，又须养活沿海军民。先算粮船能到几艘，敢替下属担责，也防地方借军需侵田。' },
    yansongjunior: { name: '严世蕃', title: '工部侍郎', voice: '熟知织造与商路，替父亲筹银。爱算售丝所得，被追问才承认垫款与田契的风险。' },
    hai_rui: { name: '海瑞', title: '淳安知县', voice: '直言民间税粮已到极限，愿以一县账目换陛下准许实查。' },
    taozhongwen: { name: '陶仲文', title: '少保·道教真人', voice: '以斋醮、祥瑞和内廷仪式迎合圣心，所需金帛却要从国库另开一门。' },
  },
  measures: { funds: '太仓', reform: '朝局', hearts: '民力', defense: '海防' },
  units: { funds: '万两' },
  initial: { funds: 54, reform: 48, hearts: 52, defense: 46 },
  sessions: [
    { month: 2, date: '二月', title: '西苑开斋，谁来掌内阁？', brief: '夏言与严嵩各自上疏。内阁若只听一人，命令会快，反弹也会快。你要先定权柄的去处。', voices: { yansong: '臣愿替陛下分忧，六部有了一个能落印的人，诸事才不会悬空。', xia_yan: '陛下亲裁天下，首辅更该把争议摊在殿上，不可只求顺旨。', xujie: '请先定票拟与召对的规矩，人物进退才不会变成朝廷的唯一政事。' }, choices: [
      { id: 'yan_power', label: '授严嵩票拟权，速办急务', delta: { reform: 8, funds: 5, hearts: -8 }, result: '章奏流转加快，严嵩在六部安插亲信，言官开始积存弹章。' },
      { id: 'xia_power', label: '留夏言主边务，公开会推', delta: { reform: 5, defense: 7, hearts: 3 }, result: '边务有人负责，内阁暂时保持争论。每道诏令都要多等几日。' },
      { id: 'personal', label: '票拟归内阁，御笔逐件覆核', delta: { reform: 10, funds: -4, hearts: 5 }, result: '你亲自掌住关键章奏，内阁不敢专擅，但西苑起居会被奏疏填满。' },
    ] },
    { month: 3, date: '三月', title: '东南海警，禁海还是开互市？', brief: '浙江、福建同时报海盗。严禁会断渔盐生计，放商又可能给倭船补给。', voices: { qijiguang: '给臣一支练熟的水陆营，逐港清查，比封海更能断倭。', yudayou: '渔户不是倭寇。准小额互市，才能让沿海百姓替官军认船报信。', hai_rui: '一纸海禁落到县里，就是把无船可归的人推向海上。' }, choices: [
      { id: 'strict_sea', label: '严禁出海，先清港口', delta: { defense: 9, hearts: -14, funds: 4 }, result: '港口暂安，渔户失业，私船转入暗线，来年查缉更难。' },
      { id: 'licensed_sea', label: '设牌照互市，官军护航', delta: { defense: 5, hearts: 10, funds: 8 }, result: '商税入库，沿海有了报信网络。牌照官吏若不清查，私盐也会随之增长。' },
      { id: 'coastal_muster', by: 'qijiguang', label: '练浙兵，军民分港守望', delta: { funds: -10, defense: 16, hearts: 2 }, result: '戚继光开始按村编练，军费见底前可压住一轮海警。' },
    ] },
    { month: 5, date: '五月', title: '漕运告急，河工与海防争银', brief: '黄河改道，漕船在徐州淤滞。拨银修堤会延误海防，征夫抢险又会误农。', voices: { yudayou: '海防缺银还能借商船，漕河一断，京师百官连米都吃不上。', hai_rui: '请把灾田从旧册中剔出，别让抢险的民夫回乡还要补一年的税。', yansong: '内帑可先垫一笔，但往后仍须从盐课和漕粮里补回来。' }, choices: [
      { id: 'canal', label: '先修河工，保漕运', delta: { funds: -14, hearts: 8, defense: -5 }, result: '漕船恢复北上，东南水寨少领一月饷银。' },
      { id: 'sea_first', label: '先补海防，漕运缓修', delta: { funds: -12, defense: 12, hearts: -6 }, result: '沿海水寨添了火器，徐州米价开始上涨。' },
      { id: 'relief', by: 'hai_rui', label: '灾田复核，雇工修堤', delta: { funds: -9, hearts: 14, reform: 5 }, result: '灾户拿到新册，熟工护住险段，但今年太仓少收一季。' },
    ] },
    { month: 7, date: '七月', title: '斋醮耗银，内帑要不要开？', brief: '西苑法坛请增金帛。你可以把仪式变成政治资源，也可以把内帑投向军民。', voices: { taozhongwen: '祥瑞既至，礼不可废。臣只请一笔有数的供奉，不扰常赋。', yansong: '若停斋醮，外廷会以为陛下失去天意。若要办，臣可另找盐课补足。', xujie: '礼是为民而设。内帑若有余，先救灾、后修坛，才不损圣德。' }, choices: [
      { id: 'ritual', by: 'taozhongwen', label: '照办大醮，内帑供奉', delta: { funds: -12, reform: 6, hearts: -8 }, result: '西苑鼓乐不绝，陶仲文声势大盛，边军又少领一笔冬饷。' },
      { id: 'measured_ritual', label: '小醮定额，余银入军民', delta: { funds: -4, defense: 5, hearts: 6, reform: 3 }, result: '礼制保留而开支有数，内阁获得一套可核销的供奉簿。' },
      { id: 'stop_ritual', label: '停醮三月，内帑赈海', delta: { funds: -8, defense: 4, hearts: 12, reform: -4 }, result: '沿海灾户先得粮银，西苑道士与近幸开始疏远你。' },
    ] },
    { month: 9, date: '九月', title: '倭患再起，招安还是决战？', brief: '一支海盗愿交出人船换取互市。戚继光主张先验真伪，俞大猷主张趁潮追击。', voices: { qijiguang: '先点验船、人、兵器，招安才不会把倭刀编进军册。', yudayou: '潮汛只有三日。错过这次，海盗会散进岛屿，明年更难寻。', hai_rui: '招安须给田与生计，不能只换一张免死牌。' }, choices: [
      { id: 'raid', by: 'yudayou', label: '趁潮出击，封锁海口', delta: { funds: -8, defense: 17, hearts: -4 }, result: '海口一战得胜，沿海船户愿报军情，但水寨损失不轻。' },
      { id: 'verify', by: 'qijiguang', label: '验船招安，编入屯营', delta: { funds: -5, defense: 8, hearts: 8, reform: 5 }, result: '部分海盗受抚，另有几船趁验船逃走。军籍新增一批熟海水手。' },
      { id: 'amnesty', by: 'hai_rui', label: '给田安置，限期归籍', delta: { funds: -10, hearts: 16, defense: -6 }, result: '数百人上岸领田，沿海短期安定，军中有人认为朝廷示弱。' },
    ] },
    { month: 12, date: '十二月', title: '年终独断，谁替朕担责？', brief: '一年里，海防、河工、斋醮和内阁都留下了账。请把明年的权力与钱粮写进一道能被追责的诏书。', voices: { xujie: '请把票拟、军费和供奉都列出上限，让后来者也能照账追问。', yansong: '陛下若信臣，明年东南可自给军费，不必再向内帑伸手。', qijiguang: '军队只认饷与操。愿陛下给臣三年，不问虚名，只看海口是否安。' }, choices: [
      { id: 'cabinet_limit', label: '定内阁与内帑三重核销', min: { reform: 55 }, delta: { reform: 10, funds: -3, hearts: 5 }, result: '账目分权互核，首辅不能独取内帑，海防需按月报实。' },
      { id: 'coastal_mandate', label: '专给东南三年军政权', min: { defense: 58 }, delta: { defense: 15, reform: -6, hearts: -3 }, result: '东南军政归一，短期见效，地方将领的权柄也随之坐大。' },
      { id: 'people_first', label: '减海税，停大醮一年', delta: { hearts: 15, funds: -8, defense: -4 }, result: '沿海百姓得到喘息，太仓收入下滑，明年海防只能靠更精确的调度。' },
    ] },
  ],
};
