// Standing audiences after the opening year. A decision holds until the next audience.
export const SEASONAL_COUNCILS = {
  song_1140: [
    {
      title: '开春，沿淮军屯借不借种？',
      brief: '沿淮归户请借军粮作种。若从顺昌旧船队运种，能少雇一批民船。',
      voices: {
        liuqi: '给乡户一季，等他们收了麦子，守军才有近处可买的粮。',
        wushi: '乡户回去了，渡头还有人守船吗？请留几家轮值。',
      },
      choices: [
        { id: 'spring_seed', label: '拨粮给种，遣民归田', delta: { grain: -9, hearts: 9 }, result: '归户领种，春耕期间每月有流民落籍。' },
        { id: 'spring_supply', label: '官买麦种，优先军屯', delta: { funds: -8, grain: 12, hearts: -3 }, result: '麦种由军屯领用，前军每月添粮。' },
      ],
    },
    {
      title: '水涨，战船还是商船先过闸？',
      brief: '淮河水涨，商贩愿交抽分钱换一条水路。水师要用同一批船夜巡。',
      voices: { hanshizhong: '夜里若少一班巡船，敌军就敢试渡。', qinhui: '许商贩白日通船，课银足以养巡检。' },
      choices: [
        { id: 'patrol', label: '雇舟巡淮，分守渡口', delta: { funds: -6, force: 7 }, result: '各渡口设夜哨，三军每月少受敌压。' },
        { id: 'customs', label: '放行商船，收取抽分', delta: { hearts: 5, force: -6 }, result: '商舶复行，每月抽分入库，前军警戒加重。' },
      ],
    },
    {
      title: '秋收后，要不要越淮立寨？',
      brief: '北来义军再请接应。若有停战国书在先，屯粮练兵也能留待来日。',
      voices: { yuefei: '渡河之后要守住粮台。只打下一座空城，不能让百姓安心。', liuqi: '若不渡河，臣便把沿淮荒地再垦一遍。' },
      choices: [
        { id: 'bridgehead', label: '越淮设寨，接应义军', min: { grain: 20, force: 48 }, delta: { grain: -12, force: 10, hearts: 6 }, result: '北岸起寨，前军每月以粮换操练。' },
        { id: 'autumn_farm', label: '沿淮收谷，充实仓廪', delta: { force: -4, grain: 15 }, result: '谷入沿江诸仓，前军每月添粮。' },
      ],
    },
    {
      title: '岁暮，和市还是冬防？',
      brief: '金使许开榷场，守将要修营寨。明春之前，沿淮州县只能先做一件。',
      voices: { qinhui: '通市可让两岸人家有过冬的衣食。', hanshizhong: '城栅不固，便是有约，军户也睡不安稳。' },
      choices: [
        { id: 'market', label: '订三月和约，开榷场', delta: { funds: -5, hearts: 6, force: -4 }, result: '双方约定休兵三个月，榷场每月纳银。' },
        { id: 'forts', label: '修三路营寨，备冬防', delta: { funds: -7, force: 8 }, result: '城栅相通，三军每月少受敌压。' },
      ],
    },
  ],
  ming_1582: [
    {
      title: '春册开征，要不要许百姓自报灾田？',
      brief: '州县催取今年的田额。给灾户留复核之门会推迟银粮入仓，沿用旧额又怕有田无收。',
      voices: { panjixun: '先核去年淤地。河改了道，田册也得跟着改。', litaihou: '皇儿，若有农人来到阙下，你打算让他找谁？' },
      choices: [
        { id: 'appeal', label: '开灾田复核，退还浮征', delta: { funds: -6, hearts: 10, reform: 4 }, result: '受理灾田复核，春季每月有流民归田。' },
        { id: 'levy', label: '按册限征，严核拖欠', delta: { funds: 8, reform: 5, hearts: -9 }, result: '旧册催征，每月加收税银，民力继续消耗。' },
      ],
    },
    {
      title: '黄河涨水，民夫和银从何出？',
      brief: '堤工与春漕争船。河图可省工银，征夫则要误农时。',
      voices: { panjixun: '河势年年不同，请拨银雇熟手守险工。', litaihou: '农家壮丁都上了堤，田里便只剩老幼。' },
      choices: [
        { id: 'dikes', label: '雇工护漕，按险段修堤', delta: { funds: -14, hearts: 6 }, result: '熟工接防，漕运每月修复。' },
        { id: 'corvee', label: '征夫抢险，暂缓核田', delta: { hearts: -7, reform: -4 }, result: '征夫堵住决口，漕运每月小幅修复。' },
      ],
    },
    {
      title: '秋防点兵，查空额还是发练饷？',
      brief: '蓟镇报来的名册与校场点验不一。若一概扣饷，车营的老卒也得等。',
      voices: { litaihou: '肯来点卯的先领了饷，再核名册也使得。', panjixun: '漕船带来的银有定数，须给冬河留一份。' },
      choices: [
        { id: 'drill', label: '先拨练饷，恢复秋操', delta: { funds: -10, defense: 12 }, result: '车营开操，蓟镇每月增加操练。' },
        { id: 'roll', label: '暂扣冒领，清查军册', delta: { defense: -5, reform: 9 }, result: '按籍核人，每月清理虚冒。' },
      ],
    },
    {
      title: '岁考，要用哪一本簿子评官？',
      brief: '六部呈上完银与赈济两簿。收得最齐的几县，逃户也最多。',
      voices: { litaihou: '明年还得靠今年留下的人种田。', panjixun: '请把水毁复垦之数一并入考。' },
      choices: [
        { id: 'returning', label: '以归户与复垦为先', delta: { hearts: 8, reform: -4 }, result: '地方按复垦论功，每月招还流民。' },
        { id: 'review', label: '逐笔查核六部积案', delta: { funds: -4, reform: 10 }, result: '六部互相核账，每月减少贪腐。' },
      ],
    },
  ],
  ming_1542_jiajing: [
    { title: '春汛后，海防与漕运先保哪一处？', brief: '东南塘报和漕河水情同时告急。你可以沿用上一季的政策，也可以改换钱粮去处。', voices: { qijiguang: '海口要看操练，不是只看船数。', yudayou: '漕船若断，沿海的盐粮也会跟着涨。' }, choices: [
      { id: 'coastal_muster', label: '继续练兵，分港守望', delta: { funds: -8, defense: 9, hearts: -2 }, result: '浙江水寨继续操练，沿海军户须轮值。' },
      { id: 'canal', label: '拨银修河，保漕北运', delta: { funds: -10, hearts: 5, defense: -4 }, result: '漕船按期北上，沿海军饷延后一批。' },
    ] },
    { title: '夏税入库，牌照互市要不要扩？', brief: '商人请船引出海，水寨担心私盐和倭船混入港口。', voices: { yansong: '商税可补太仓，只要牌照归内廷收发。', hai_rui: '牌照要让县里看得见，不能只在海关留一份。' }, choices: [
      { id: 'licensed_sea', label: '扩大牌照互市', delta: { funds: 7, hearts: 4, defense: -2 }, result: '商税增加，港口核验成本也随之上升。' },
      { id: 'strict_sea', label: '收紧海禁，清查船籍', delta: { defense: 6, hearts: -7, funds: -2 }, result: '短期少有海警，渔户转入内河谋生。' },
    ] },
    { title: '秋潮将至，倭船踪迹已现', brief: '沿海军镇请增饷，县衙请先赈灾。', voices: { qijiguang: '给兵一月饷，至少能把水寨守到潮退。', hai_rui: '灾户若无粮，海上招安只会变成下一批倭患。' }, choices: [
      { id: 'raid', label: '先发军饷，封锁海口', delta: { funds: -9, defense: 12, hearts: -5 }, result: '水寨提前出哨，海口暂时安静。' },
      { id: 'amnesty', label: '先赈灾户，准限期归籍', delta: { funds: -8, hearts: 12, defense: -4 }, result: '沿海百姓得到粮银，部分海盗交船归籍。' },
    ] },
    { title: '岁末斋醮，内帑账要不要封存？', brief: '道门请续明年大醮，六部要求把供奉和军费分账。', voices: { taozhongwen: '礼不可骤废，愿以小醮代大醮。', xujie: '账目若不公开，明年仍会争同一笔银。' }, choices: [
      { id: 'measured_ritual', label: '小醮定额，三重核销', innerCost: 4, delta: { reform: 8, hearts: 3 }, result: '斋醮保留，供奉账开始由三司互核。' },
      { id: 'stop_ritual', label: '停醮一年，内帑赈海', innerCost: 7, delta: { hearts: 10, defense: 3, reform: -3 }, result: '沿海赈银增加，西苑近幸暂时失势。' },
    ] },
  ],
};
