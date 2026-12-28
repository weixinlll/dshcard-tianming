// Only adapt author-provided template copy. Never rewrite a player's question, decree or stored dialogue.
const earlyMing = {
  王承恩: '当值内侍', 周皇后: '王皇后', 毕自严: '张学颜', 袁崇焕: '戚继光', 韩爌: '阁臣',
  关宁: '蓟门', 大明九边: '北疆诸镇', 辽东宁锦镇: '蓟镇车营', 宁锦: '蓟门', 宁远: '蓟州',
  建州后金: '建州诸部', 后金: '建州诸部', 红夷大炮: '佛郎机炮', 红夷火炮: '佛郎机炮',
  红夷巨炮: '佛郎机炮', 红夷重炮: '佛郎机炮', 红夷: '佛郎机', 东林清流: '言官清议', 东林: '台谏',
  崇祯: '万历', 皇太极: '建州首领', 魏忠贤: '内监', 嘉定伯: '外戚', 周奎: '王伟',
};
const jiajing = {
  紫禁皇城: '西苑', 紫禁城: '西苑', 紫禁: '西苑', 文华殿: '无逸殿', 奉天殿: '无逸殿',
  司礼监掌印: '司礼监秉笔', 九边: '各路军镇', 辽东宁锦镇: '浙江海防', 辽东: '浙江', 关宁: '浙闽',
  宁锦: '台州、宁波', 宁远: '台州', 宣大: '福建', 后金: '沿海倭寇', 建州后金: '倭寇', 皇太极: '海盗首领',
  月港: '泉州港', 长崎: '博多', 红夷大炮: '佛郎机炮', 红夷火炮: '佛郎机炮', 红夷: '佛郎机', 皇爷: '陛下',
  王承恩: '黄锦', 周皇后: '方皇后', 毕自严: '高耀', 袁崇焕: '戚继光', 韩爌: '严嵩', 骆养性: '陆炳',
  崇祯: '嘉靖', 东林清流: '清议言官', 东林: '言官', 魏忠贤: '内侍', 嘉定伯: '勋戚', 周奎: '勋戚',
};
const southernSong = {
  两京: '行在内外', 六科给事中: '给事中', 六科: '台谏', 黄册: '户籍', 宗人府: '大宗正司',
  满蒙语: '女真语', 建州: '金营', 贝勒: '将领', 通州仓: '临安仓', 关宁: '襄阳', 关外: '淮北', 南直隶: '江南东路', 直隶: '两浙', 阁臣: '宰执', 藩王: '宗室',
  三边: '沿淮三路', 关西: '荆襄', 府尹: '知府', 琉璃厂: '瓦子', 司天监: '太史局', 京杭: '江淮',
  王承恩: '蓝珪', 周皇后: '吴贵妃', 韩爌: '秦桧', 袁崇焕: '岳飞', 毕自严: '胡交修',
  周奎: '吴益', 骆养性: '皇城司官', 魏忠贤: '内侍', 嘉定伯: '外戚', 皇太极: '金兀术',
  顺天京师: '临安行在', 顺天府: '临安府', 紫禁皇城: '临安行宫', 紫禁城: '行在', 紫禁: '禁中',
  皇极门: '宫门', 午门: '丽正门', 奉天殿: '垂拱殿', 乾清宫: '寝殿', 养心殿: '便殿',
  文华殿: '崇政殿', 西苑豹房: '御营校场', 前门: '御街', 北京: '临安', 京师: '行在',
  内阁首辅: '宰相', 内阁票拟: '宰执拟议', 内阁: '都堂', 首辅: '宰相', 司礼监掌印: '内侍省押班',
  司礼监: '内侍省', 司礼: '内侍', 锦衣卫北镇抚司: '皇城司', 锦衣卫: '皇城司', 北镇抚司: '皇城司',
  厂卫: '察事', 缇骑: '亲事官', 通政司: '通进司', 东林清流: '台谏清议', 东林: '台谏',
  九边: '江淮', 辽东宁锦镇: '京西鄂州军', 辽东: '京西', 宁锦: '京西', 宁远: '郾城', 宣大: '淮东',
  建州后金: '大金', 后金: '金国', 朝鲜: '高丽', 一条鞭法: '经界法', 一条鞭: '经界',
  考成法: '磨勘法', 考成: '磨勘', 鱼鳞黄册: '砧基簿', 月港: '泉州', 长崎: '博多',
  泰西: '大食', 西洋: '海商', 红夷大炮: '床弩', 红夷火炮: '床弩', 红夷巨炮: '床弩',
  神铳: '强弩', 番银: '舶税银', 红夷重炮: '床弩', 红夷: '海商', 火铳: '强弩', 鸟铳: '神臂弓', 神机营: '弓弩营',
  美洲白银: '海舶香料', 大明会典: '宋刑统', 大明: '大宋', 明廷: '宋廷', 明军: '宋军',
  明朝: '宋朝', 崇祯: '绍兴', 皇爷: '官家', 万岁爷: '官家', 布政使: '转运使', 两直隶: '两浙',
  京师五城: '临安府', 两湖: '荆湖', '延安、凤翔': '江陵、襄阳', 京畿: '两浙', 五城兵马司: '临安府',
};
const vocabularies = {};
for (const [id, words] of Object.entries({ song_1140: southernSong, ming_1582: earlyMing, ming_1542_jiajing: jiajing })) {
  vocabularies[id] = { words, pattern: new RegExp(Object.keys(words).sort((a, b) => b.length - a.length).join('|'), 'g') };
}

export function eraTemplate(id, template, quoted = '') {
  const vocabulary = vocabularies[id];
  if (!vocabulary || !template) return template;
  if (typeof template === 'string') {
    // Edicts may quote a shortened passage of the player's original order.
    const start = quoted ? template.indexOf('「') : -1;
    if (start >= 0) {
      const end = template.indexOf('」', start + 1);
      if (end > start && quoted.startsWith(template.slice(start + 1, end))) {
        return eraTemplate(id, template.slice(0, start)) + template.slice(start, end + 1) +
          eraTemplate(id, template.slice(end + 1));
      }
    }
    return template.replace(vocabulary.pattern, word => vocabulary.words[word]);
  }
  if (Array.isArray(template)) return template.map(item => eraTemplate(id, item, quoted));
  if (typeof template !== 'object') return template;
  return Object.fromEntries(Object.entries(template).map(([key, value]) => [key, eraTemplate(id, value, quoted)]));
}

const reignQuestions = {
  song_1140: [
    ['江淮筹饷', '淮上诸军待饷，是裁减宗室支用，动内帑，还是先查转运司的账？'],
    ['泉州市舶', '泉州蕃舶来市，是准其纳税，收紧海口防粮食北运，还是先核市舶司账册？'],
    ['淮西归农', '淮西流民避兵南渡，是先减租招抚，还是给前军运粮，防军士向村里索食？'],
  ],
  ming_1542_jiajing: [
    ['织造亏空', '织造局称库银不足，边饷还在催。是节宗禄、动内帑，还是先查经手人的账？'],
    ['闽浙给引', '倭船混在商船里，是给引通商，收紧海口，还是先核泉州舶账？'],
    ['沿海安民', '沿海村落受扰，流民涌入城中。是先减赋招抚，还是给水寨运粮？'],
  ],
  ming_1582: [
    ['考成与军饷', '先帝旧臣交来的考成簿上积欠未销。是裁禄、动内帑，还是追核解饷旧账？'],
    ['月港商税', '月港商船往来，通商得银几何？是给引、收紧海口，还是先核舶账？'],
    ['清丈安民', '清丈后有流民诉称豪户转嫁田赋，是先减征招抚，还是先核赈账？'],
  ],
  ming_1627_chongzhen: [
    ['关宁欠饷', '辽饷积欠日久，是裁宗禄、发内帑，还是查清亏空去向？'],
    ['海贸筹银', '要从海贸中筹辽饷，是准商船持引纳税，收紧海口，还是先核舶账？'],
    ['陕北赈饥', '陕北饥民流散，是减赋招抚、运粮稳军，还是一面赈济一面查账？'],
  ],
};

export function reignTopics(scenarioId, catalog) {
  const topics = reignQuestions[scenarioId];
  return catalog.map((topic, i) => {
    const pair = topics?.[i];
    return pair ? { ...topic, title: pair[0], prompt: pair[1] } : eraTemplate(scenarioId, topic);
  });
}

const songSites = {
  beizhili: ['临安行在', 120.16, 30.25], liaodong: ['京西 · 襄阳', 112.14, 32.04],
  xuanda: ['淮东 · 楚州', 119.14, 33.5], shaanxi_frontier: ['淮西 · 顺昌', 115.82, 32.9],
  nanzhili: ['建康府', 118.8, 32.06], fujian: ['泉州市舶司', 118.67, 24.87],
  zhejiang: ['两浙东路', 121.55, 29.87], jiangxi: ['江南西路', 115.86, 28.68],
  hugwang: ['荆湖北路', 114.3, 30.58], guangdong: ['广南东路', 113.26, 23.13],
  sichuan: ['成都府路', 104.07, 30.67], henan: ['金境 · 汴京', 114.31, 34.8],
};
const wanliSites = { liaodong: ['蓟镇车营', 117.4, 40.05], shaanxi_frontier: ['辽东边墙', 123.17, 41.27] };
const jiajingSites = { liaodong: ['浙江海防', 121.4, 28.6], xuanda: ['福建水寨', 119.3, 26.1], shaanxi_frontier: ['蓟镇边墙', 119.8, 40.0] };

export function reignRegions(id, regions) {
  if (id !== 'song_1140' && id !== 'ming_1582' && id !== 'ming_1542_jiajing') return regions;
  const sites = id === 'song_1140' ? songSites : id === 'ming_1542_jiajing' ? jiajingSites : wanliSites;
  return regions.flatMap(region => {
    const site = sites[region.id];
    if (!site) return id === 'song_1140' ? [] : [region];
    return [{ ...region, name: site[0], location: site.slice(1), statusNote: region.id === 'henan'
      ? '金军据守，北来消息由京西军核验' : eraTemplate(id, region.statusNote) }];
  });
}

const songPorts = {
  joseon: ['高丽', '青瓷、海舶', '海舶通问，愿以海上军情牵制金军东路。'],
  japan: ['日本博多', '硫黄、木材', '博多商人以木材、硫黄换宋瓷与书籍。'],
  annam: ['大越', '沉香、犀角', '南来商旅愿在邕州互市。'],
  malacca: ['三佛齐', '龙脑、香药', '海道经此转运，商船每年候风而至。'],
  java: ['阇婆', '胡椒、香料', '爪哇海船北上，愿以香料换瓷。'],
  india: ['天竺', '胡椒、棉布', '西南季风起，海舶自故临东来。'],
  persia: ['波斯', '琉璃、珍珠', '商人请许船舶经泉州停靠。'],
  mecca: ['大食', '乳香、药材', '远客持香药而来，欲议海税。'],
  samarkand: ['西辽', '马匹、玉石', '陆路迢递，须先探明金夏关津。'],
  luzon: ['麻逸', '黄蜡、玳瑁', '南海小舶以土物易瓷货。'],
  taiwan: ['澎湖', '鱼盐、海舶', '海岛居民愿为商旅引水。'],
  ryukyu: ['琉球诸岛', '海贝、木材', '往来船只可在岛间避风。'],
};

export function reignPort(id, node) {
  if (!node || node.layer !== 'world') return node;
  if (id === 'ming_1542_jiajing' && node.id === 'joseon') return { ...node, name: '朝鲜', shortTitle: '朝鲜',
    poeticNote: '朝鲜海哨可报倭船数目和去向。急援下月起传警三个月，盟约两个月后生效半年。' };
  if (id === 'ming_1542_jiajing' && node.id === 'japan') return { ...node, name: '日本博多', shortTitle: '博多',
    polity: '室町幕府', poeticNote: '博多商人请验勘合，以银换丝；水寨须辨别商舶与倭船。' };
  if (id === 'ming_1582' && node.id === 'japan') return { ...node, polity: '日本诸侯' };
  if ((id === 'ming_1582' || id === 'ming_1542_jiajing') && node.id === 'taiwan') return { ...node, name: '东番', shortTitle: '东番',
    polity: '东番诸社', poeticNote: '沿岸诸社以鹿皮与海商互易。' };
  if (id !== 'song_1140') return node;
  const row = songPorts[node.id];
  if (!row) return null;
  const [name, specialty, poeticNote] = row;
  return { ...node, name, specialty, poeticNote, polity: name, shortTitle: name.slice(-2), sealText: name.slice(-2),
    connectedIds: node.connectedIds.filter(key => songPorts[key] || ['yuegang', 'guangzhou'].includes(key)) };
}

export function reignAtlas(id, atlas) {
  const nodes = atlas.nodes.map(node => {
    const key = ({ beijing: 'beizhili', shaanxi: 'shaanxi_frontier', nanjing: 'nanzhili', yuegang: 'fujian' })[node.id] || node.id;
    const sites = id === 'song_1140' ? songSites : id === 'ming_1542_jiajing' ? jiajingSites : wanliSites;
    const site = sites[key];
    if (site) return { ...node, name: site[0], shortTitle: site[0].slice(0, 2), sealText: site[0].slice(0, 2),
      location: site.slice(1), polity: id === 'song_1140' ? '南宋' : '大明', specialty: site[0], poeticNote: '沿路军民与商旅的消息在此汇集。' };
    if (node.layer === 'world') return reignPort(id, node);
    return eraTemplate(id, node);
  }).filter(Boolean);
  const visible = new Set(nodes.map(node => node.id));
  return { ...atlas, nodes, routes: atlas.routes.filter(route => visible.has(route.from) && visible.has(route.to)) };
}
