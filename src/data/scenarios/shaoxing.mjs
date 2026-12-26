export const SHAOXING = {
  id: 'song_1140', title: '郾城之后', dynastyName: '南宋', eraName: '绍兴', eraYear: 10, year: 1140,
  ruler: '赵构', portrait: 'zhaogou', seat: '临安行在',
  goal: '守住淮河，或再向汴京。末议看军势与民望，断粮会折损军势。',
  people: {
    yuefei: { name: '岳飞', title: '湖北、京西宣抚使', voice: '身在郾城前线，珍惜中原义军接应，重军纪，最痛惜有兵无粮。以奏札远答。' },
    qinhui: { name: '秦桧', title: '宰相', voice: '主张休兵通使，忧行在财用与将帅尾大，善用军需账目说服官家。' },
    hanshizhong: { name: '韩世忠', title: '淮东宣抚使', voice: '久守淮东，熟悉舟师与沿淮港汊，直言快语，不轻信金人。' },
    wushi: { name: '吴氏', title: '内廷近侍', voice: '从驾南渡，见过兵乱流离，从宫人和渡口百姓的角度说话，自称妾。' },
    liuqi: { name: '刘锜', title: '顺昌守将', voice: '刚以少胜多守住顺昌，善于据城设伏，懂得步卒、弓弩与城防的限度。' },
  },
  measures: { grain: '军粮', force: '军势', hearts: '民望', funds: '库银' },
  units: { grain: '日', funds: '万两' },
  initial: { grain: 36, force: 55, hearts: 55, funds: 28 },
  sessions: [
    {
      month: 7, date: '七月上旬', title: '郾城报捷，谁来接应岳飞？',
      brief: '岳飞击退金军，前锋请向北挺进。临安收到两封相反的奏报。诏书一旦发出，沿河的船和夫役就要跟着走。',
      voices: {
        yuefei: '臣在郾城看见乡人背粮来投。他们押上了身家。若给十日军粮，臣敢把前锋再送一程。',
        qinhui: '官家只看捷报，也请看背面这行小字。诸军相隔百里，粮船未至，谁替前军守身后？',
        liuqi: '顺昌城下尚有余舟。陛下若准臣先接一段水路，不必等各军全到才动。',
      },
      choices: [
        { id: 'advance', label: '命岳飞经略颍昌', delta: { grain: -10, force: 15, hearts: 5 }, result: '颍昌有了援军。义军递来汴京城外的渡口图，后路却拉长了。' },
        { id: 'consolidate', label: '诸军就地结寨', delta: { force: -5, grain: 8, hearts: -4 }, result: '营垒连成一线，金军也趁机重整骑兵。北来的乡兵在寨外等了一夜。' },
        { id: 'relay', by: 'liuqi', label: '令刘锜在顺昌接运', delta: { funds: -6, force: 8, grain: 4 }, result: '顺昌拨船分段护送，前军得以换防。刘锜留下了一支可再调用的船队。' },
      ],
    },
    {
      month: 7, date: '七月中旬', title: '军粮过淮，先让谁的船？',
      brief: '淮上水涨，粮船、运兵船和渡难民的民船挤在同一处。水势转急前，只能先放一批。',
      variants: { advance: '颍昌前锋只够吃到下一批粮到。若先渡百姓，岳飞须分出战马驮粮。', relay: '刘锜留下的船队已到，可分出几条小船接人。' },
      voices: {
        hanshizhong: '臣可把船先拨给军粮。只是民船误了潮，岸上那几百口人，就得在水里过夜。',
        wushi: '妾南渡时也等过这样的船。若从内库出钱雇熟水性的船户，可否让老幼先走？',
        liuqi: '请把顺昌的浅底舟也列入船册。近岸渡人，大船押粮，慢上一程便是。',
      },
      choices: [
        { id: 'commandeer', label: '征船，先渡军粮', delta: { grain: 18, hearts: -16 }, result: '北岸接到整批粮秣。几家船户弃船逃散，渡口开始藏船。' },
        { id: 'rescue', label: '出银雇船，老幼先渡', delta: { funds: -8, hearts: 16, force: -5 }, result: '百姓先上了南岸。船户愿领官钱，替行在探听北岸消息。' },
        { id: 'ferry', requires: 'relay', label: '启用顺昌船队分渡', delta: { funds: -3, grain: 10, hearts: 7 }, result: '浅舟靠岸接人，大船押粮。顺昌粮道和渡口都保住了。' },
      ],
    },
    {
      month: 7, date: '七月下旬', title: '召还的金字牌，要发吗？',
      brief: '驿卒已在宫门候命。金使愿谈停战，条件是诸军南撤。前线只等你一句明白话。',
      variants: { advance: '颍昌守住了。岳飞奏称，若能与淮东相应，尚有一战之机。', consolidate: '诸军结寨已久，金骑在寨外轮番试探。' },
      voices: {
        qinhui: '若陛下要议和，先撤前锋才有人坐下来谈。只是召回之后，想再动兵，难了。',
        yuefei: '进退全听圣断。若召臣归，请容愿随军南下的百姓走在军前，留骑军殿后。',
        hanshizhong: '臣愿牵制淮东之敌。给臣船钱，便可迫使他们分兵，替岳军多争几日。',
      },
      choices: [
        { id: 'summon', label: '降诏班师，遣使议和', delta: { force: -18, hearts: -10, grain: 18 }, result: '前军奉诏南撤。粮车回到淮南，汴京方向的联络也随之中断。' },
        { id: 'hold', label: '留军河上，限期接应', delta: { grain: -12, force: 13, funds: -4 }, result: '岳飞奉命留军，北方义军再送密报。秦桧请你另定通使的底线。' },
        { id: 'flank', by: 'hanshizhong', label: '令淮东水师牵制敌骑', delta: { funds: -9, grain: -4, force: 9 }, result: '淮东舟师夜举火，金军分兵沿河戒备。岳军得到喘息的工夫。' },
      ],
    },
    {
      month: 8, date: '八月初', title: '北来的乡兵，收还是遣？',
      brief: '有数千北人携械来投。州县怕养不起，军中却缺熟悉道路的向导。你要给他们什么身份？',
      voices: {
        yuefei: '臣愿按营编入，逐名点验。要他们替朝廷领路，就要给他们一份和官军一样的口粮。',
        wushi: '把家小安顿在有田的地方，哪怕先借些农具，也比让母子四散好。',
        qinhui: '收械遣归，省得与金使另起争执。可他们回去，便再无人肯送消息来了。',
      },
      choices: [
        { id: 'enlist', label: '编为向导营', delta: { grain: -10, force: 12, hearts: 4 }, result: '乡兵领到军籍，绘出三条避开金骑的驿道，营中米又少了十日。' },
        { id: 'settle', label: '给田安家，守渡屯种', delta: { funds: -5, hearts: 13, grain: 5 }, result: '州县开仓借种，沿淮多了几处肯替官军报信的村落。' },
        { id: 'disband', label: '收械遣散，军粮归仓', delta: { grain: 8, hearts: -13, force: -4 }, result: '军粮得以封存。下次探路时，驿卒在旧渡口没等到向导。' },
      ],
    },
    {
      month: 8, date: '八月中旬', title: '金使要一个答复',
      brief: '使者带来停战条件。若拿岁币换撤军，边民可以赶上秋收。若仍要北进，便得准备过冬的军粮。',
      variants: { summon: '金使拿着班师诏书的抄件，问你是否肯就此划界。', enlist: '向导营带回敌军换防的消息。此时增兵，或能抢下一处渡口。' },
      voices: {
        qinhui: '使者只在临安留三日。请许一笔和市钱，先让两岸的人过个安稳秋天。',
        liuqi: '和议尚在纸上，城墙却在雨里塌。愿得几万两，修顺昌城，储守城粮。',
        hanshizhong: '不必把虚实都说给使者。让臣护住渡口，议和也多一分底气。',
      },
      choices: [
        { id: 'peace', label: '许和市，换取停战', delta: { funds: -8, hearts: 11, force: -9, grain: 10 }, result: '金使携书北归，边市试开。议和的开支已从行在库中划出。' },
        { id: 'bastion', label: '修顺昌，储军粮', delta: { funds: -5, grain: 14, force: 4 }, result: '顺昌城修起新瓮城，仓中又添两周粮。' },
        { id: 'stall', label: '缓议国书，诸军戒备', delta: { grain: -5, force: 6, hearts: -6 }, result: '使者空手而归。沿淮烽燧重新点起，农户放下了镰刀。' },
      ],
    },
    {
      month: 9, date: '九月', title: '你要在何处过冬？',
      brief: '秋雨将尽，诸将联名请示冬防。御案上放着一幅汴京旧图，也放着淮南各州新报的人户册。',
      voices: {
        yuefei: '陛下若要问鼎中原，请看还有多少营能出寨，多少粮能跟着走。两样缺一，臣都不敢轻许。',
        qinhui: '秋收已入仓。愿陛下把来年春耕也算进这道圣旨里。',
        hanshizhong: '留重兵控住渡头，进退都在自己手上。若放弃渡头，明春还得拿人命来夺。',
      },
      choices: [
        { id: 'north', label: '进屯汴京外围', min: { force: 72, grain: 14 }, excludes: ['summon','peace'], delta: { grain: -14, hearts: 7 }, result: '先锋越过旧营，沿路有人举宋旗相迎。离收复故都尚远，你已在河北留下耳目。' },
        { id: 'river', label: '以淮为屏，守住渡头', delta: { grain: 4, force: 3 }, result: '水陆军在淮上轮戍。渡头仍握在手里，一批流民返乡修屋。' },
        { id: 'rest', label: '罢征发，放军士归耕', delta: { force: -10, hearts: 14 }, result: '秋田有人收割，淮南户籍渐增。北岸军情只能等下一次商旅带回。' },
      ],
    },
  ],
};
