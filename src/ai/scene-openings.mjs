import { clamp100 } from '../kernel/invariants.mjs';
import { checkConsortKinDisgraced } from './scene-cast.mjs';

export function buildOpeningOfflineDrama(venueId, partner, snap, perceivedView) {
  const kinInfo = checkConsortKinDisgraced(partner, perceivedView);

  if (venueId === 'morning_toilette') {
    return {
      title: `乾清晨曦 · ${partner.name}侍奉早膳呈报`,
      stageDirection: `卯辰之交，金阳斜照乾清宫龙帐，铜盆温水冒出白雾。${partner.name}轻手轻脚奉上一盏温润碧螺春与燕窝莲子羹，低声禀告宫内外晨间动静。`,
      npcSpeech: `皇爷早安！昨夜风雪已渐敛，今晨百官已在午门外候驾。奴婢备好了御膳，顺便听闻司礼监与通政司今早又收到边镇与太仓新风声（积欠约 ${snap.arrearsWan} 万两），不知皇爷今日想先整哪一桩、或是先立何等圣心？`,
      partnerMood: '谨饬伺候',
      innerThought: `（早起这一杯茶最见圣上今日龙颜喜怒，我须把宫外风声恰到好处地透出来！）`,
      trust: 72,
      fear: 34,
      tension: 26,
      choices: [
        {
          id: 'mt_ask_rumor',
          stanceTag: '打探',
          tone: '笑里藏刀',
          label: `呷口早茶轻声问：「今日午门外，哪些大臣聚在一起咬耳朵？」`,
          previewHint: '掌握朝堂暗流，心术 +3',
        },
        {
          id: 'mt_calm',
          stanceTag: '养气',
          tone: '温言抚慰',
          label: `舒展眉目：「且慢急，先陪朕安静用完这盏莲子羹，再谈朝局」`,
          previewHint: '大减劳心养龙体',
        },
        {
          id: 'mt_vow',
          stanceTag: '定调',
          tone: '拍案震怒',
          label: `拂袖起身：「今日早朝，朕要让那些尸位素餐的堂官好好出一番汗！」`,
          previewHint: '立扬天威，帝威 +5',
        },
      ],
    };
  }

  if (venueId === 'midday_banquet') {
    return {
      title: `暖午赐膳 · 与${partner.name}对食论政`,
      stageDirection: `日影正午，暖阁摆开松鼠桂鱼、八宝鸭与青梅温酒。${partner.name}受赐同膳，受宠若惊地连连告罪，举箸之际神情渐露真心。`,
      npcSpeech: `臣蒙天子午间赐膳，实乃三生殊荣！如今四海民心约 ${snap.morale}，太仓积欠 ${snap.arrearsWan} 万两，陛下上午批阅章奏辛苦，午后不妨听臣讲一件朝野里不曾写进折子的真事……`,
      partnerMood: '受宠若惊',
      innerThought: `（一顿午膳便胜过十道赏赐！趁着圣心松弛，我定要把最要紧的实话献给皇上。）`,
      trust: 66,
      fear: 26,
      tension: 32,
      choices: [
        {
          id: 'mb_toast',
          stanceTag: '恩赏',
          tone: '温言抚慰',
          label: `夹菜赐酒微笑：「不必拘礼，卿且把没写进折子的真话原原本本说来」`,
          previewHint: '增进信任并减劳心',
        },
        {
          id: 'mb_reform',
          stanceTag: '实学',
          tone: '随性戏谑',
          label: `指点桌上佳肴打趣：「先吃菜，再替朕算算江南那笔盐粮糊涂账」`,
          previewHint: '套出财政实情并增圣学',
        },
        {
          id: 'mb_stern',
          stanceTag: '考成',
          tone: '拍案震怒',
          label: `搁下象牙箸：「这饭菜香是香，可朕念着九边将士咽干粮，着实咽不下！」`,
          previewHint: '激升圣望与边军士气',
        },
      ],
    };
  }

  if (venueId === 'harem_night') {
    const disgracedHook = kinInfo.disgraced
      ? `外家${kinInfo.kinName || '族人'}前番获罪前朝，妾身不敢妄求破例，唯忧前朝有人借此攻讦中宫……`
      : `白日里听宫人窃语，说九边尚欠饷银 ${snap.arrearsWan} 万两，陛下批折至三更，妾身特炖了雪梨参汤候驾。`;
    return {
      title: kinInfo.disgraced ? `坤宁雪夜 · ${partner.name}含泪乞怜` : `椒房灯影 · ${partner.name}夜话宫闱`,
      stageDirection: `窗外飞雪敲打朱红棂窗，暖炉炭火噼啪微响。${partner.name}轻解斗篷执壶斟茶，指尖在温润白瓷盏缘微微一顿，抬眸望向天子。`,
      npcSpeech: `陛下终于得空来宫里歇息片刻了。${disgracedHook}只是今夜宫中刚收到一封外朝递进来的密笺，妾身不知当讲不当讲……`,
      partnerMood: kinInfo.disgraced ? '含泪拉袖' : '柔情暗探',
      innerThought: kinInfo.disgraced
        ? `（外家失势，若今夜不能探明圣意或献上一份前朝政敌的把柄，恐怕连六宫体面都难保！）`
        : `（陛下近来心事重重，若我趁机透露外戚听来的江南盐商秘闻，既可帮陛下筹银，也能固我圣眷。）`,
      trust: clamp100(Math.round((partner.favor ?? 70) * 0.8)),
      fear: kinInfo.disgraced ? 58 : 26,
      tension: kinInfo.disgraced ? 62 : 34,
      choices: [
        {
          id: 'h_warm',
          stanceTag: '温言',
          tone: '温言抚慰',
          label: `执其手温声宽慰：「宫外事不必惊心，密笺何人所递，但说无妨」`,
          previewHint: '提升信任，引出后宫真话',
        },
        {
          id: 'h_probe',
          stanceTag: '权术',
          tone: '笑里藏刀',
          label: `轻抿参汤笑而不语：「外朝书信竟能直入六宫？朕倒想看看是谁的手伸得这么长」`,
          previewHint: '激升戒心，逼出背后主谋',
        },
        {
          id: 'h_stern',
          stanceTag: '天威',
          tone: '拍案震怒',
          label: `将茶盏重重一搁：「祖制后宫不得干政！交出密笺，朕自有决断」`,
          previewHint: '立扬天威，压制外戚干政',
        },
        {
          id: 'h_playful',
          stanceTag: '戏谑',
          tone: '随性戏谑',
          label: `挽袖赏雪轻笑：「今夜不谈那些烦心奏折，爱妃且陪朕弈棋听雪」`,
          previewHint: '大减劳心，融洽六宫恩宠',
        },
      ],
    };
  }

  if (venueId === 'private_banquet') {
    const blackmailNote = partner.blackmailed
      ? '其袖中双手隐隐微颤，显然仍忌惮御前留中的北镇抚司黑档。'
      : '灯影映在其乌纱帽翅上，神色恭谨却深藏几分试探。';
    return {
      title: `乾清夜宴 · 秉烛杯酒探${partner.name}`,
      stageDirection: `乾清宫偏殿红烛高烧，御案撤去奏折，只设两席青花酒盏与江南醉蟹。${partner.name}起身执壶垂首，${blackmailNote}`,
      npcSpeech: `臣${partner.name}叩谢陛下夜宴赐酒！白日里奉天殿上人多口杂，许多肺腑之言臣不便当廷直陈。如今${snap.worstGarrison.name}催饷甚急、太仓又多耗蠹，不知陛下今夜独召微臣，所忧者何事？`,
      partnerMood: partner.blackmailed ? '诚惶诚恐' : '沉吟试探',
      innerThought: partner.blackmailed
        ? `（圣上握我把柄却今夜赐酒，究竟是赏我死力，还是设下鸿门宴试我忠奸？）`
        : `（天子退朝后私设夜宴必有所图！我须先探明圣上究竟倾向清流还是实务，再决定吐露几分机密。）`,
      trust: partner.blackmailed ? 48 : 54,
      fear: partner.blackmailed ? 76 : 38,
      tension: 52,
      choices: [
        {
          id: 'b_toast',
          stanceTag: '温言',
          tone: '温言抚慰',
          label: `亲斟御酒赐饮：「卿乃朕之股肱，今夜不论君臣礼数，只谈朝中真病根」`,
          previewHint: '增进推心置腹，套出实情',
        },
        {
          id: 'b_scheme',
          stanceTag: '权术',
          tone: '笑里藏刀',
          label: `指尖轻叩玉杯：「听闻${snap.rival.name}近来门庭若市，卿素晓朝局，怎看此事？」`,
          previewHint: '借酒试探党争，钓出把柄',
        },
        {
          id: 'b_dread',
          stanceTag: '天威',
          tone: '拍案震怒',
          label: `冷目凝视：「太仓漏银、九边欠饷 ${snap.arrearsWan} 万两，尔等堂官真当朕一无所知？」`,
          previewHint: '雷霆震慑，逼其吐露黑幕',
        },
        {
          id: 'b_joke',
          stanceTag: '戏谑',
          tone: '随性戏谑',
          label: `举箸笑言：「先尝这江南霜蟹，待酒过三巡，卿再替朕算一笔糊涂账」`,
          previewHint: '松弛戒备，暗中观其破绽',
        },
      ],
    };
  }

  if (venueId === 'incognito_beijing') {
    const isMerchant = partner.archetype === 'salt_merchant';
    return {
      title: isMerchant ? `正阳夜灯 · 暗听盐商露马脚` : `前门醉楼 · 微服奇遇落魄才`,
      stageDirection: `前门外花灯如昼，雪风裹着烤肉与烧酒香气扑面而来。你一身青缎员外常服坐于茶楼隔间，屏风那侧，${partner.title}·${partner.name}正压低声音拍着一只紫檀算盘匣。`,
      npcSpeech: isMerchant
        ? `“这位京城来的公子哥儿，你是不知道门道！如今太仓空虚、盐引紧俏，咱家给城里几家大衙门打点三成冰敬，两淮盐船夜夜照发不误！公子若想入伙，今晚便带你见识见识真财路……”`
        : `“这位兄台也是读书人？哼，满朝公卿只知在奉天殿上吵架，却不知京师粮价暗涨、${snap.worstGarrison.name}士卒寒衣未足！若让我见着当今天子，三策便可解太仓与辽东之困！”`,
      partnerMood: isMerchant ? '得意忘形' : '激昂醉语',
      innerThought: isMerchant
        ? `（看这年轻公子通身贵气、手戴羊脂玉扳指，定是哪家豪门纨绔，正可拉他入股共分私盐暴利！）`
        : `（这青衫公子气度非凡、眉宇隐有威严，莫非是哪位内阁大人微服出来采风？我须把平生奇策说透！）`,
      trust: 44,
      fear: 18,
      tension: 56,
      choices: [
        {
          id: 'i_bait',
          stanceTag: '权术',
          tone: '笑里藏刀',
          label: isMerchant
            ? `假作心动端杯凑近：「哦？三成冰敬都送进了哪几座府邸？说来听听我便入股！」`
            : `含笑续酒：「兄台好大口气！且细说这三策妙处，若有真才我便引荐达官」`,
          previewHint: '稳住对方，深挖惊天内幕',
        },
        {
          id: 'i_pendant',
          stanceTag: '亮出龙佩',
          tone: '拍案震怒',
          label: `骤然拍出腰间盘龙御玉佩，冷喝：「睁开眼看清楚，朕就是当今天子！」`,
          previewHint: '全场震骇跪伏，立刻雷霆查办',
        },
        {
          id: 'i_warm',
          stanceTag: '温言',
          tone: '温言抚慰',
          label: `轻声相询：「民间米价与州县催科究竟苦到何等地步？只管实言相告」`,
          previewHint: '体察真民情，大涨民心圣望',
        },
        {
          id: 'i_jest',
          stanceTag: '戏谑',
          tone: '随性戏谑',
          label: `摇扇轻笑：「听说今上最爱抄家肃贪，阁下就不怕锦衣卫此刻就在楼下喝茶？」`,
          previewHint: '借机敲打，观察对方惊惶破绽',
        },
      ],
    };
  }

  if (venueId === 'leopard_house') {
    return {
      title: `西苑校场 · 与${partner.name}弯弓论边`,
      stageDirection: `西苑豹房箭垛前朔风猎猎，你挽开六力硬弓连中红心，引来侍卫齐声喝彩。${partner.name}解下猩红披风单膝抱拳，铠甲霜气未消，双目炯炯盯着沙盘上的九边山川。`,
      npcSpeech: `陛下神射威武，大有太祖成祖雄风！臣斗胆启奏：${snap.worstGarrison.name}目下存粮 ${snap.worstGarrison.supplyDays} 日，将士非不能战，实苦于朝中掣肘与饷银屡拖！陛下若真欲雪关外之耻，今日校场无人，臣敢献一条奇险之策……`,
      partnerMood: '英气勃发',
      innerThought: `（文官只知空谈清议，唯有在西苑校场让天子亲见兵锋锐气，方能争得足饷与火器专权！）`,
      trust: 58,
      fear: 30,
      tension: 48,
      choices: [
        {
          id: 'l_spar',
          stanceTag: '武略',
          tone: '随性戏谑',
          label: `掷过一副强弓大笑：「少说虚言！卿先与朕比试三箭，赢了便依卿所请！」`,
          previewHint: '大增武略与九边将心',
        },
        {
          id: 'l_ask_plan',
          stanceTag: '温言',
          tone: '温言抚慰',
          label: `并肩俯察沙盘：「此地无外臣，卿尽管细陈关外破敌奇策与缺饷实情」`,
          previewHint: '获取军情，大振边军士气',
        },
        {
          id: 'l_warn',
          stanceTag: '权术',
          tone: '笑里藏刀',
          label: `收弓眯眼：「奇策朕爱听，但边镇虚报兵额、吃空饷的旧账，卿也一并算清罢？」`,
          previewHint: '恩威并施，整肃军纪清贪',
        },
        {
          id: 'l_stern',
          stanceTag: '天威',
          tone: '拍案震怒',
          label: `按剑厉声：「朕发内帑筹辽饷，却年年听闻敌骑叩关！军令状你敢不敢立？」`,
          previewHint: '激升帝威，迫其立下死志',
        },
      ],
    };
  }

  if (venueId === 'study_arts') {
    return {
      title: `文华书房 · 与${partner.name}灯下论道`,
      stageDirection: `文华殿御书房松烟墨香袅袅，长案上摊着《大明会典》、泰西坤舆万国图与一叠未盖朱印的密笺。${partner.name}手持竹尺轻点东南漕运图，眉宇间既有忧色又藏兴奋。`,
      npcSpeech: `陛下退朝仍手不释卷，实乃天下之幸！方才臣核对前朝鱼鳞册与泰西历算图，忽见江南隐田与海舶白银流向竟藏着一条惊天暗脉——只是若要动这盘棋，必触怒半朝既得士绅……`,
      partnerMood: '神思敏锐',
      innerThought: `（不知天子真有刮骨疗毒的定力，还是只图清谈雅兴？我须试一试圣上的变法胆魄！）`,
      trust: 62,
      fear: 24,
      tension: 42,
      choices: [
        {
          id: 's_reform',
          stanceTag: '温言',
          tone: '温言抚慰',
          label: `提笔圈点舆图：「卿尽管放手直言，只要利在社稷，清议骂名朕一人担之！」`,
          previewHint: '大幅提升信任，获实学奇策',
        },
        {
          id: 's_probe',
          stanceTag: '权术',
          tone: '笑里藏刀',
          label: `轻敲《大明会典》：「士绅隐田背后，满朝六部堂官又有几人干净？卿敢不敢点名？」`,
          previewHint: '撬开朝堂内幕，提升帝王心术',
        },
        {
          id: 's_calligraphy',
          stanceTag: '雅逸',
          tone: '随性戏谑',
          label: `研墨挥毫笑言：「政事且放一放，先与朕品鉴这幅米芾真迹，顺议历算农政」`,
          previewHint: '舒缓劳心，提升圣学文采',
        },
        {
          id: 's_press',
          stanceTag: '天威',
          tone: '拍案震怒',
          label: `沉声喝问：「空谈误国！朕要的是三月之内让太仓见银、百姓见粮的铁办法！」`,
          previewHint: '高压催生急策，提升威压',
        },
      ],
    };
  }

  if (venueId === 'alchemy_stargaze') {
    return {
      title: `观象丹台 · 夜测荧惑问天命`,
      stageDirection: `夜色苍茫，青铜浑天仪在星光下泛着冷辉，丹炉松香袅袅升腾。${partner.name}仰观西北天际微红星芒，拂尘一顿，神色忽明忽暗。`,
      npcSpeech: `启禀圣上：今夜紫微垣明暗交织，西北隐见赤芒微动。外间方士或言宜炼秘丹祈祥、或言当斋戒改政以应天心；${partner.officeId === 'ceremonial_eunuch' || partner.factionId === 'eunuch' ? '奴婢' : '微臣'}不敢妄断，只觉今夜星象恰映九边与四海民心（当前民心 ${snap.morale}）……`,
      partnerMood: '深不可测',
      innerThought: `（星象本可两解，全看圣上今夜心境倾向玄修清静，还是借天命之说压服朝堂异议。）`,
      trust: 52,
      fear: 34,
      tension: 44,
      choices: [
        {
          id: 'a_mandate',
          stanceTag: '天威',
          tone: '拍案震怒',
          label: `负手立于仪台：「天命岂在方士丹丸！朕以人事胜天变，传旨明日颁诏安民！」`,
          previewHint: '稳固圣望与天下民心',
        },
        {
          id: 'a_meditate',
          stanceTag: '玄修',
          tone: '温言抚慰',
          label: `闭目吐纳静听松风：「且抛开朝堂烦忧，与朕共推星轨、静养元神」`,
          previewHint: '极大舒缓劳心，大增玄修',
        },
        {
          id: 'a_use_omen',
          stanceTag: '权术',
          tone: '笑里藏刀',
          label: `低笑一声：「既然星象可两解，不若令钦天监借天象敲打敲打那帮拥兵自重之徒？」`,
          previewHint: '借天命权术震慑朝臣',
        },
        {
          id: 'a_elixir',
          stanceTag: '试探',
          tone: '随性戏谑',
          label: `饶有兴致端详丹炉：「外间都说炼丹延寿，你实话告诉朕，这里头到底有几分真假？」`,
          previewHint: '揭穿方士虚实，或得秘药奇遇',
        },
      ],
    };
  }

  if (venueId === 'imperial_clinic') {
    return {
      title: `养心暖阁 · 太医院请脉调理`,
      stageDirection: `养心殿东暖阁药香温润，艾草清气氤氲。${partner.name}轻置紫檀脉枕于榻侧，三指搭脉凝神静候片刻，躬身奉上一盏刚煎好的辽东老参安神汤。`,
      npcSpeech: `微臣恭请圣安！观陛下脉象虽因连日批红略见弦紧，幸而元气深厚、根基尚固。微臣已配好人参茯神归脾汤，再辅以舒筋导引，定可令圣躬舒泰、精力复振——不知陛下近日是想温补静养，还是顺便问一问宫中丹药忌讳？`,
      partnerMood: '恭谨关切',
      innerThought: `（圣上日理万机，若能劝得陛下静心休养片刻，远胜百副奇药！）`,
      trust: 76,
      fear: 20,
      tension: 18,
      choices: [
        {
          id: 'ic_tonic',
          stanceTag: '温补',
          tone: '温言抚慰',
          label: `接过药盏饮尽：「有劳院判费心，朕确实觉察眉间郁结，今番且依方静养」`,
          previewHint: '大增龙体安康、大幅减压并复振精力',
        },
        {
          id: 'ic_elixir_warn',
          stanceTag: '辨伪',
          tone: '笑里藏刀',
          label: `拂袖轻问：「外间方士常献金石长生丹，卿实话告诉朕，那些方子有几分毒？」`,
          previewHint: '增长玄修格物与帝王心术',
        },
        {
          id: 'ic_court_care',
          stanceTag: '体恤',
          tone: '随性戏谑',
          label: `舒眉微笑：「也替朕配几副温补汤药，赏赐坤宁宫与几位老阁臣」`,
          previewHint: '舒缓劳心并广布圣恩',
        },
      ],
    };
  }

  if (venueId === 'grand_hunt') {
    return {
      title: `南海子秋狝 · 驰马围猎耀天威`,
      stageDirection: `京南南海子皇家猎苑秋草连天，三千禁军虎贲张开羽翼合围林麓。号角齐鸣间，一头雪白梅花鹿跃出灌木！${partner.name}勒马指向东坡，眸光炽热。`,
      npcSpeech: `万岁请看！那头白鹿正往东坡疾驰！陛下亲御龙驹行秋狝大礼，三军将士无不振奋！如今${snap.worstGarrison.name}尚需整军经武，不知陛下是欲亲发鸣镝一箭定乾坤，还是趁猎苑行营与臣等议一议京营军纪？`,
      partnerMood: '豪情激昂',
      innerThought: `（天子亲临校猎，正可让满朝文武看看什么叫尚武英主！）`,
      trust: 64,
      fear: 28,
      tension: 44,
      choices: [
        {
          id: 'gh_shoot',
          stanceTag: '神射',
          tone: '随性戏谑',
          label: `拍马挽弓长笑：「看朕一箭贯云！赏三军酒肉，今日猎苑不醉不归！」`,
          previewHint: '大涨弓马武略、龙体与军心',
        },
        {
          id: 'gh_inspect',
          stanceTag: '整军',
          tone: '拍案震怒',
          label: `勒马凝视行阵：「射鹿易，肃贪难！趁今番秋狝，把京营吃空饷的蠹虫给朕揪出来！」`,
          previewHint: '振扬帝威并震慑军中积弊',
        },
        {
          id: 'gh_talk',
          stanceTag: '论兵',
          tone: '温言抚慰',
          label: `行营篝火旁并坐：「且慢追猎，卿把关外最新敌情与练兵实策细细道来」`,
          previewHint: '融洽将心并稳固边防筹谋',
        },
      ],
    };
  }

  if (venueId === 'imperial_academy') {
    return {
      title: `国子监彝伦堂 · 临雍讲学拔英才`,
      stageDirection: `国子监古柏森森，彝伦堂内外数百名监生与寒门举子青衫肃立。御案前摊开三份锋芒毕露的治国策论，${partner.name}双手捧呈，眼中满含期许。`,
      npcSpeech: `陛下亲行临雍大典，京师士林无不感奋！这三份策论里，一论均赋清丈、一论水利实学、一论守边筹饷（目下太仓积欠约 ${snap.arrearsWan} 万两），皆非空谈八股之作。伏请陛下亲定策题，明示朝廷取士所向！`,
      partnerMood: '欣然期许',
      innerThought: `（若天子力倡经世实学、不拘一格拔寒门，天下俊才必归心紫禁！）`,
      trust: 66,
      fear: 20,
      tension: 34,
      choices: [
        {
          id: 'ia_practical',
          stanceTag: '实学',
          tone: '温言抚慰',
          label: `提笔御题策问：「空谈误国，实干兴邦！凡精于农政、火器、算学者，皆可破格录用！」`,
          previewHint: '大涨圣学文采与清流贤望',
        },
        {
          id: 'ia_debate',
          stanceTag: '考校',
          tone: '笑里藏刀',
          label: `目光扫过诸生：「若有人问你们，民心（${snap.morale}）与国库银两孰重，你们敢说真话么？」`,
          previewHint: '增长帝王心术并激出奇策',
        },
        {
          id: 'ia_praise',
          stanceTag: '雅赏',
          tone: '随性戏谑',
          label: `朗声笑赞：「这几位寒门举子笔锋犀利，今日一律赐宴翰林院，记名待擢！」`,
          previewHint: '舒缓劳心并广收士林人心',
        },
      ],
    };
  }

  if (venueId === 'court_banquet') {
    return {
      title: `奉天殿恩荣御宴 · 赐酒群臣探丹心`,
      stageDirection: `奉天殿丹陛上下红漆食案林立，教坊丝竹悠扬。文武勋贵按品就座，酒过三巡微醺渐起，白日朝会剑拔弩张的气氛悄然化为杯觥交错间的暗流。${partner.name}离席捧杯伏拜。`,
      npcSpeech: `陛下大宴百官，文武同欢，臣等感戴天恩！酒酣耳热之际，臣敢冒死奏一句白日殿上不便明说的实话：如今各部不是缺人手，而是互相掣肘怕担骂名——陛下今日特赐微臣御酒，可是有肺腑密旨要托付？`,
      partnerMood: '微醺恳挚',
      innerThought: `（御宴赐酒乃天大恩宠，既能借酒表忠，也能趁机看看圣上真正倚重哪一派！）`,
      trust: 62,
      fear: 28,
      tension: 42,
      choices: [
        {
          id: 'cb_trust',
          stanceTag: '恩宠',
          tone: '温言抚慰',
          label: `亲扶起身赐金爵：「满饮此杯！放手替朕把实事办成，流言蜚语朕替你挡着」`,
          previewHint: '大增群臣归心与皇威',
        },
        {
          id: 'cb_probe',
          stanceTag: '权衡',
          tone: '笑里藏刀',
          label: `微笑举杯望向席间：「酒席上人人称忠，卿且悄悄告诉朕，谁的杯中酒最难咽？」`,
          previewHint: '增长心术，摸清派系暗流',
        },
        {
          id: 'cb_warn',
          stanceTag: '警醒',
          tone: '拍案震怒',
          label: `举樽环视百官：「此酒虽醇，莫忘关外将士饮雪！今岁政绩不佳者，莫怪朕不讲情面」`,
          previewHint: '席间立威，提振圣望',
        },
      ],
    };
  }

  if (venueId === 'capital_market') {
    return {
      title: `京师东市聚珍坊 · 微服逛市察民商`,
      stageDirection: `换下龙袍出东华门数里，京师东市商坊车水马龙，古玩阁、绸缎庄与茶肆幌子招展。二楼雅间里，${partner.name}正拨着紫檀算盘查点江南船货，见你青衫落座含笑拱手。`,
      npcSpeech: `哎呀，看公子气度非凡！眼下东市里生丝、西洋自鸣钟与两淮盐引一日三价，百姓米粮也紧得很。在下走南闯北二十年，敢问公子今日出宫——呃，今日出游，是想淘些奇珍异宝，还是打听京城银粮行情背后真正的门道？`,
      partnerMood: '精明热络',
      innerThought: `（这位年轻贵公子举止沉稳、随从皆带铁血气，绝非寻常富户，须得机灵应对！）`,
      trust: 50,
      fear: 20,
      tension: 40,
      choices: [
        {
          id: 'cm_trade',
          stanceTag: '察商',
          tone: '笑里藏刀',
          label: `轻摇折扇含笑：「少绕弯子，把京城米盐囤积居奇与海贸白银流向说透，少不了你的好处」`,
          previewHint: '暗察商情漏税，大增帝王心术',
        },
        {
          id: 'cm_folk',
          stanceTag: '体民',
          tone: '温言抚慰',
          label: `斟茶相询：「且讲讲寻常百姓今年米价炭价过得如何，官府税吏可有苛索？」`,
          previewHint: '体察真实民意，安抚坊市并减压',
        },
        {
          id: 'cm_reveal',
          stanceTag: '亮出龙佩',
          tone: '拍案震怒',
          label: `拍出腰间盘龙御玉佩冷笑：「你方才差点说漏嘴的两个字，朕听得清清楚楚！」`,
          previewHint: '当场震慑豪商，逼出暗账现银',
        },
      ],
    };
  }

  if (venueId === 'royal_temple') {
    return {
      title: `南郊天坛圜丘 · 焚香祭天祈丰年`,
      stageDirection: `御驾出正阳门抵南郊天坛，古柏参天、钟磬清越。白玉圜丘之上青烟直上云霄，${partner.name}捧着新绘节气星象表侍立阶前，神色澄明肃穆。`,
      npcSpeech: `微臣恭迎圣驾！今日南郊风清气朗、瑞云环日，正宜陛下焚香告天、为四海苍生祈求风调雨顺。宫墙之内万机劳神，偶出郊野听松风清钟，最能涵养圣心——不知陛下此番祭天祈福，最愿为社稷祈求何种祥瑞？`,
      partnerMood: '肃穆澄明',
      innerThought: `（天子虔诚祭天、心系苍生，既可安定民心，也能趁郊外清静一解连日劳顿。）`,
      trust: 72,
      fear: 18,
      tension: 20,
      choices: [
        {
          id: 'rt_pray',
          stanceTag: '祈民',
          tone: '温言抚慰',
          label: `亲拈三炷心香肃立：「不为朕一人求长生，只愿四海丰稔、兵戈早息、百姓安居！」`,
          previewHint: '大幅减压并提振天命威望与玄修',
        },
        {
          id: 'rt_omen',
          stanceTag: '问象',
          tone: '笑里藏刀',
          label: `负手望云低声问：「来年各省水旱丰歉，钦天监推演的实话究竟怎样？」`,
          previewHint: '洞察灾祥预兆，增长玄修与心术',
        },
        {
          id: 'rt_rest',
          stanceTag: '听钟',
          tone: '随性戏谑',
          label: `松下烹泉静坐：「今日暂忘案头折子，陪朕听半个时辰松涛古钟」`,
          previewHint: '极大舒缓劳心并恢复龙体安康',
        },
      ],
    };
  }

  if (venueId === 'foreign_embassy') {
    return {
      title: `鸿胪寺四夷馆 · 会见番使议邦交`,
      stageDirection: `鸿胪寺四夷馆朱柱高悬坤舆万国全图，红案上摆着西洋望远镜、自鸣钟与红夷炮缩样，一旁朝鲜与南洋藩属贡使捧表候见。${partner.name}趋前施礼，满堂屏息。`,
      npcSpeech: `启禀大明皇帝陛下！泰西商使携红夷重炮铸法与美洲白银，求准于东南口岸开市通商；藩属使节亦献方物并密报海上与塞外风声。敢问陛下欲准其互市引进火器、厚赐结盟，还是先振天朝国威再议岁贡海税？`,
      partnerMood: '敬畏试探',
      innerThought: `（大明新君气度非凡，今日一言将定东南海贸与万国朝贡格局！）`,
      trust: 56,
      fear: 34,
      tension: 48,
      choices: [
        {
          id: 'fe_trade',
          stanceTag: '互市',
          tone: '笑里藏刀',
          label: `端详红夷炮图含笑：「通商可以谈，但须以西洋新式火器铸法与足额海税为先！」`,
          previewHint: '外交折冲谋实利，大增心术与国威',
        },
        {
          id: 'fe_ally',
          stanceTag: '怀柔',
          tone: '温言抚慰',
          label: `赐茶回礼：「四海皆兄弟，厚赐朝鲜南洋贡使以固藩篱，传旨礼部优待远人」`,
          previewHint: '提升天朝圣望与外邦好感',
        },
        {
          id: 'fe_awe',
          stanceTag: '宣威',
          tone: '拍案震怒',
          label: `按案朗声：「天朝岂缺区区奇技淫巧！凡入我海域者，必守大明律法、岁纳正贡！」`,
          previewHint: '大扬帝威震慑番使，掌握谈判主动',
        },
      ],
    };
  }

  // Default: imperial_garden (御花园听琴)
  return {
    title: `太液秋波 · 御花园听${partner.name}抚琴`,
    stageDirection: `暮色金光洒满太液池残荷，水榭红灯初亮。${partner.name}轻抚焦尾古琴，正奏《梅花三弄》，忽听「铮」的一声商弦骤断，曲音戛然而止！`,
    npcSpeech: `呀，惊扰圣驾了！${partner.kind === 'consort' ? '妾身' : '微臣'}心绪不宁竟崩断琴弦……方才闻宫墙外风声萧瑟，想起天下百姓与朝中纷争，一时失神。这琴囊夹层里，还藏着一首坊间流传的奇诗，陛下可愿一观？`,
    partnerMood: '眸光微闪',
    innerThought: `（这首借古讽今的诗正点中朝中大弊，若陛下宽容雅量，便能借风雅之名进一番忠言。）`,
    trust: 58,
    fear: 26,
    tension: 36,
    choices: [
      {
        id: 'g_warm',
        stanceTag: '温言',
        tone: '温言抚慰',
        label: `微笑接过诗笺：「弦断无妨，朕正愿听几句宫墙之外的真声音」`,
        previewHint: '增进信任，缓和劳心并获真谏',
      },
      {
        id: 'g_music',
        stanceTag: '雅逸',
        tone: '随性戏谑',
        label: `亲手换弦试音：「朝事明日再议，先听朕亲自抚一曲《流水》与卿和之！」`,
        previewHint: '大幅舒缓劳心，提升圣学与好感',
      },
      {
        id: 'g_probe',
        stanceTag: '权术',
        tone: '笑里藏刀',
        label: `捻起诗笺细看字迹：「这笔锋倒似江南名士手笔，是谁悄悄递进禁苑的？」`,
        previewHint: '深挖幕后推手，增长帝王心术',
      },
      {
        id: 'g_stern',
        stanceTag: '天威',
        tone: '拍案震怒',
        label: `眉峰一凛：「宫禁森严，怨谤之诗安得传入御苑？速实言来源！」`,
        previewHint: '威慑宫禁，逼出暗流线索',
      },
    ],
  };
}
