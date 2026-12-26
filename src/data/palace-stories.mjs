// Fictional petitions. A reply depends on who was entrusted with the first inquiry.
export const PALACE_STORIES = {
  weaving: {
    title: '夹在袍底的田契',
    petitions: {
      sea_first: '陛下准商人垫饷。这张契上，织户只押了一季的丝，怎么连水田都过了户？',
      canal: '陛下准等到秋收。田里还种着稻，织造局怎么已经在收今年的桑叶钱了？',
      relief: '淳安奉旨验契。这张就缝在御袍的里子里。县里给了收条，商行却还攥着一份。',
    },
    clue: '透过灯看，契尾有两排针眼。装订过两回，后半页叫人换过了。',
    leads: [
      { label: '从御袍查到经手人', stress: 4, intimacy: 5,
        response: '我认得这针脚。绣娘带来半页存根，缝上恰好合成一纸契。换页的是织造局的书吏。' },
      { label: '赎回商行的底契', silver: 5000, group: 'yeoman', support: 2,
        response: '商行交回了契。旁边还有一行小字，若宫里退货，就拿全村来年的稻谷抵。' },
    ],
    ends: [
      { label: '宫里认下这批货，解除连保', silver: 18000, group: 'yeoman', support: 4, intimacy: 4,
        line: '那家人按了手印，各拿一份新契。今年收了稻，他们终于能自己留种。' },
      { label: '停收御袍，逐家核契', corruption: -3, group: 'merchant', support: -3, stress: 4,
        line: '我把旧袍的袖口接长了。新契退下去重写，两家染坊却说，工钱也得等核完才能发。' },
    ],
  },
  silk: {
    title: '一匹绸，两本账',
    ask: '这件新衣，宫里付了三十两。织户收到的，怎么只有七两？',
    clue: '衣襟里缝着一张当票。落款是织户，背面却盖着采办的印。',
    leads: [
      { label: '先垫织户的工钱', silver: 6000, group: 'yeoman', support: 2, intimacy: 4,
        response: '钱送到了。织户却托人送回一张借据，说采办早逼他们把来年的丝也押了。' },
      { label: '封存宫中采买簿', stress: 5, corruption: -1,
        response: '两处账上的笔迹一模一样。原来采办既替宫里验货，又替商行收钱。' },
    ],
    ends: [
      { label: '准织户直接交货', silver: 12000, group: 'yeoman', support: 3, corruption: -2,
        line: '新绸送进来时，织娘自己签了名。这一笔，再没人替她写了。' },
      { label: '停织一季，宫里穿旧衣', group: 'merchant', support: -2, rivals: 4, stress: -5,
        line: '我把旧衣改短了半寸。可商人说，停一季，几家染坊也得跟着歇。' },
    ],
  },
  salt: {
    title: '家书夹着盐票',
    ask: '家里想借我的名字，过一道关。陛下若不应，我该怎么回这封信？',
    clue: '盐票没填数目，只留了钤印的位置。明日谁来填，谁便能拿这张纸做生意。',
    leads: [
      { label: '让她亲笔退回', jealousy: 5, corruption: -1,
        response: '信退回去了。家里却来问，是不是我在宫里已经失了宠？' },
      { label: '请她查出牵线人', intimacy: 5, stress: 4,
        response: '送票的人供出一个中间商。他拿同一张票，向三家收了过路钱。' },
    ],
    ends: [
      { label: '公开查办，亲族同审', corruption: -3, favor: -4, rivals: -4,
        line: '这回家里怨我，也怕我。以后递到我手里的，大约只剩家书了。' },
      { label: '退票，留她一分体面', jealousy: -8, intimacy: 7, corruption: 1,
        line: '我亲手把那张盐票剪了。外头的人见没人受罚，只怕还敢再试。' },
    ],
  },
  crossing: {
    title: '渡口的旧船',
    ask: '北岸还有人等船。军中要运粮，渡头要接家小，先接哪一头？',
    clue: '船家要的是一张凭据。上回征走的三条船，到今日也没人认账。',
    leads: [
      { label: '出内帑雇船接人', silver: 8000, group: 'vagrant', support: 3,
        response: '老人孩子都过来了。船家不肯走，说北岸还落着几户军眷。' },
      { label: '先接军粮，再给回船凭据', group: 'military_household', support: 2, stress: 4,
        response: '军粮到了。空船返程时，有人要船家出第二遍关钱。' },
    ],
    ends: [
      { label: '置义渡，免收渡钱', silver: 14000, group: 'vagrant', support: 4, intimacy: 5,
        line: '岸上那盏灯又亮了。我认得，南渡那年，我也是循着它过的江。' },
      { label: '让军中轮值护渡', group: 'military_household', support: -2, corruption: -2,
        line: '关钱免了。轮值的兵来信问，误了家里的农事，可有人替他们收割？' },
    ],
  },
  lamp: {
    title: '谁动了宫灯',
    ask: '昨夜廊灯灭了两回。有人说是争宠，有人说灯油让人换成了水。',
    clue: '值夜的宫人两手都是冻疮。问她冷不冷，她只敢问会不会丢了差事。',
    leads: [
      { label: '亲自陪她守一更', stress: 3, intimacy: 6,
        response: '守到三更，送油的小车果然拐了弯。灯油都送到掌事的私宅了。' },
      { label: '分头询问值夜宫人', rivals: 3, jealousy: -5,
        response: '六份口供，一个字都不差。有人教她们把怨气都往别宫身上推。' },
    ],
    ends: [
      { label: '撤换掌事，六宫对账', corruption: -2, rivals: -5, stress: 4,
        line: '今夜六宫的灯一齐亮了。要我说，灯亮了，许多闲话也就没了。' },
      { label: '先补炭火，免问小过', silver: 4500, health: 6, intimacy: 5,
        line: '炭盆挪到廊下了。那姑娘敢抬头看我了，还偷偷道了声谢。' },
    ],
  },
  tutor: {
    title: '落在案上的习字帖',
    ask: '先生夸字写得好。我拿到灯下一照，怎么每一页的墨痕都一样？',
    clue: '小内侍拿薄纸一张张描好了，孩子只用在末尾写个名。',
    leads: [
      { label: '把书案搬来，亲自听读', stress: 4, heir: 2,
        response: '他背熟了整篇，却问我，书里说的饥寒，究竟是什么滋味。' },
      { label: '先听近侍讲实话', intimacy: 4, rivals: 2,
        response: '近侍说，孩子一个字写坏，陪读的就要挨罚。谁还敢让他自己写？' },
    ],
    ends: [
      { label: '让先生带他到民间访学', silver: 5000, heir: 4, stress: 3,
        line: '他回来写了一篇市集见闻。字还歪着，我却把它裱起来了。' },
      { label: '撤去连坐，母子共读', rivals: -4, heir: 2, intimacy: 6,
        line: '今晚没有人替他磨墨。他慢慢写完，自己挑了个最丑的字给我看。' },
    ],
  },
  song: {
    title: '只唱给你听',
    ask: '这支曲子我只教过一个人。怎么今晚，隔墙也有人会唱了？',
    clue: '她把琵琶递给你，偏偏按住最后一根弦。要听最后一句，得拿一句真心话换。',
    leads: [
      { label: '以真心话换最后一句', intimacy: 8, rivals: 4,
        response: '唱错的那个字，原是我故意留下的暗号。隔墙的人连错处都学走了。' },
      { label: '约她隔帘合奏，听谁来和', stress: -8, jealousy: -4,
        response: '帘外传来一声轻笑。原来小宫人想替远嫁的姐姐学一支送别曲。' },
    ],
    ends: [
      { label: '留下末句，只许你我听', intimacy: 9, rivals: 6,
        line: '好。今后唱到这一句，我就停一停。你若在，便知道该接什么。' },
      { label: '请六宫同席，各添一句', silver: 3000, rivals: -8, stress: -6,
        line: '人人都添了一句。我把你那句藏在换气的地方，旁人猜不到。' },
    ],
  },
};
