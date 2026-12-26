export const WANLI = {
  id: 'ming_1582', title: '先生去后', dynastyName: '大明', eraName: '万历', eraYear: 10, year: 1582,
  ruler: '朱翊钧', portrait: 'wanli', seat: '北京 · 文华殿',
  goal: '亲政之初，既要守住新法的实效，又要让百姓交得起税。民力不足，征银便要打折。',
  people: {
    zhangjuzheng: { name: '张居正', title: '内阁首辅', voice: '病中条陈，只称臣。重考成、清丈与边饷，对亲授多年的少年天子仍有师傅的切望。' },
    qijiguang: { name: '戚继光', title: '蓟镇总兵', voice: '守蓟门，受张居正知遇。关切军饷、车营和练兵，避谈内廷秘事。' },
    fengbao: { name: '冯保', title: '司礼监掌印', voice: '内廷老臣，知宫中旧事。倚太后与首辅，不愿失去过手章奏的权力，自称奴婢。' },
    litaihou: { name: '李太后', title: '慈圣皇太后', voice: '天子生母。称皇帝为皇儿，自称我。曾托张居正辅政，望儿子亲断而不意气用事。' },
    panjixun: { name: '潘季驯', title: '治河重臣', voice: '主持治河，主张束水攻沙，拿河工、漕船和民夫的实情说话。' },
  },
  measures: { funds: '太仓', reform: '新法', hearts: '民力', defense: '边备' },
  units: { funds: '万两' },
  initial: { funds: 46, reform: 58, hearts: 50, defense: 55 },
  sessions: [
    {
      month: 4, date: '四月', title: '先生病中上疏，谁来核实丈册？',
      brief: '张居正抱病上疏，清丈已近收尾。州县呈来的田亩比旧册多出一截，百姓却说连河滩也算了税田。你要亲自过问第一笔账。',
      voices: {
        zhangjuzheng: '臣病体难支，仍有一请。豪右寄田在贫户名下，若此时停丈，旧册便又成了他们的护身符。',
        fengbao: '万岁爷若疑州县奏报，奴婢取十县的原册来。只是逐页查下去，今年的新粮怕要迟收。',
        panjixun: '臣治河见过昨日还是田、今日已成水的地方。请派人拿河图对丈册，先剔去水冲沙压之地。',
      },
      choices: [
        { id: 'quota', label: '限期交册，照亩起科', delta: { funds: 12, reform: 12, hearts: -14 }, result: '丈册准时交齐，税银已经入库。江北已有佃户敲鼓诉冤。' },
        { id: 'inspect', label: '抽十县复丈，缓征一季', delta: { funds: -5, hearts: 12, reform: 5 }, result: '复丈查出几处重复计亩。小户拿到更正的田帖，税银却迟了一季。' },
        { id: 'flood', by: 'panjixun', label: '按河图先除淹田', delta: { funds: -3, hearts: 9, reform: 9 }, result: '淹田另编一册。潘季驯手中有了可供下次修堤核验的图册。' },
      ],
    },
    {
      month: 5, date: '五月', title: '一条鞭下，谁替小户换银？',
      brief: '本县把田赋、徭役等折成银两一并征收。小户只有粮，若赶在同一日卖米换银，牙行便可压价。',
      voices: {
        zhangjuzheng: '臣请陛下守住一条鞭的本意。诸役合并，少经一层胥吏，就能少一层勒索。',
        litaihou: '皇儿，一张银票花得容易，种田的人却要先背着米去换。准许他们分两次交，总能挑个好价。',
        fengbao: '通州还有官仓。由官仓收米，照月价替百姓折银，也免了他们受牙行的气。',
      },
      choices: [
        { id: 'silver', label: '限期一次完银', delta: { funds: 14, reform: 9, hearts: -15 }, result: '一季银额迅速报齐，米价却在县城跌了两成，卖粮的农户开始借债。' },
        { id: 'stagger', label: '分夏秋两限征收', delta: { funds: 5, hearts: 10, reform: -4 }, result: '粮价渐稳，官府须多办一次征收。下半年的军需不能再指望一次收足。' },
        { id: 'depot', by: 'fengbao', label: '官仓按月价代折', delta: { funds: -6, hearts: 14, reform: 7 }, result: '农户在仓门口换到完粮凭据。代折账由内廷经手，冯保多了一道权柄。' },
      ],
    },
    {
      month: 6, date: '六月', title: '首辅病逝，留下的考成簿怎么办？',
      brief: '张居正病逝。案头仍摆着按期追责的考成簿。一批言官请求尽罢旧例，另有人担心积案重新堆满六部。',
      voices: {
        litaihou: '他是教过你的先生，也是大明的臣子。皇儿亲政，先分清哪些是他的恩怨，哪些是百姓用得上的办法。',
        fengbao: '奴婢保管过这些簿册。万岁爷若要旧例照走，明日就能把逾期的名册呈到御前。',
        qijiguang: '蓟镇发饷有定期，全赖有人按簿追问。朝中换谁掌印，军士只认领到手的饷。',
      },
      choices: [
        { id: 'retain', label: '留考成法，改由六部互核', delta: { reform: 12, funds: -5, defense: 4 }, result: '六部各留一册，销案须有对署。旧法得以延续，冯保失去独掌考成的便利。' },
        { id: 'abolish', label: '罢考成，赦拖欠', delta: { reform: -24, hearts: 14, defense: -8 }, result: '官吏与欠户暂免追责。蓟镇饷簿上却已有一笔过期未销。' },
        { id: 'delegate', label: '交冯保照旧催办', delta: { funds: 9, reform: 7, hearts: -9 }, result: '冯保把积案压了下去，六部递上来的章奏也都要先过他的手。' },
      ],
    },
    {
      month: 7, date: '七月', title: '蓟门要饷，黄河要工',
      brief: '戚继光请补边军饷，潘季驯请修堤护漕。两支人马都在等第一批银。先办一处，另一处要自己熬过汛期。',
      variants: { flood: '先前勘定的淹田图派上了用场。河工可以少征民夫，省下八万两。', abolish: '蓟镇报来第二封催饷文书。旧考成簿已经收起，竟无人能说清迟在哪一司。' },
      voices: {
        qijiguang: '蓟门的车营不是凑满人数就能上阵。熟练的军士一散，添再多新兵也替不上。',
        panjixun: '黄河若决，漕船不通，明年北边一样吃不着粮。请先筑堤，把水束回正槽。',
        litaihou: '皇儿，若库中一时支不开，宁可停一停宫里的营造，也别再让河边的人白出力。',
      },
      choices: [
        { id: 'front', label: '先足蓟饷，保车营', delta: { funds: -18, defense: 23, hearts: -7 }, result: '车营军士按名领银。沿河州县自行筹工，民夫又添一轮徭役。' },
        { id: 'levee', label: '先筑堤，保漕运', delta: { funds: -16, hearts: 14, defense: -7 }, result: '新堤合龙，漕船通行。蓟门训练却因缺饷缩减。' },
        { id: 'joint', by: 'litaihou', label: '停宫工，河防与边饷同办', delta: { funds: -22, defense: 13, hearts: 10, reform: -5 }, result: '宫中木料折价支河工，太仓拨款发边饷。调账多绕一层，核销延后。' },
      ],
    },
    {
      month: 10, date: '十月', title: '言官弹劾旧人，查到哪一步？',
      brief: '言官弹章将张居正旧部、冯保与戚继光列在一处。案卷里确有几笔来往，却没有逐笔说明用途。你先看哪一卷？',
      variants: { delegate: '冯保亲手把考成簿捧来。他既是经手人，也掌着查别人的账。', depot: '经手官仓代折的簿子也在冯保案中，查封就会影响下季收粮。' },
      voices: {
        fengbao: '请万岁爷将银票与收条一张张对。奴婢愿交印候勘，只求不要把替朝廷办差的也一概拿去。',
        qijiguang: '臣与故相有书信往来。请差人查蓟镇实兵实饷，若缺一人一两，臣领罪。',
        litaihou: '先生已不能答你。若只听最响的那封弹章，你往后还能听见几句真话？',
      },
      choices: [
        { id: 'purge', label: '尽换旧班，追缴私赠', delta: { funds: 12, reform: -18, defense: -16 }, result: '旧臣纷纷离任，追银解入太仓。蓟门换将，去年练成的阵法无人督演。' },
        { id: 'audit', label: '收回司礼监印，逐笔核账', delta: { funds: -5, reform: 6, hearts: 4 }, result: '冯保交印。私赠另案核办，六部仍按条文办差。' },
        { id: 'muster', by: 'qijiguang', label: '先点蓟兵，凭实绩留任', delta: { defense: 10, reform: -4 }, result: '校场名册与兵额相符，戚继光暂留蓟镇。内廷的往来账还没有查清。' },
      ],
    },
    {
      month: 12, date: '十二月', title: '亲政第一道年终诏',
      brief: '一年来的旧账都摊在御案上。各省等着来年征收的章程。先生已经不在，这一回，诏书上只署你的意思。',
      voices: {
        litaihou: '你亲自看过河工、边饷和田册。今日无论留什么、改什么，明年都要亲自听他们回报。',
        panjixun: '请留一道让受灾州县改册的门。水道会变，簿上的田亩也该能变。',
      },
      choices: [
        { id: 'law', label: '定清丈与复核为常法', min: { reform: 65, hearts: 45 }, delta: { reform: 6, funds: -3 }, result: '新章程颁下，田额有据，灾田也有复核的路。旧日先生的规矩成了朝廷的成法。' },
        { id: 'reprieve', label: '减征一年，先养民力', delta: { reform: -7, hearts: 15 }, result: '各县收到了缓征诏。百姓得以留粮过冬，六部又要从头商议来年银额。' },
        { id: 'army', label: '专留边饷，先保蓟门', delta: { funds: -10, defense: 16, hearts: -5 }, result: '蓟镇饷银另册封存，新年开操已有着落。地方仍在等清丈争议的答复。' },
      ],
    },
  ],
};
