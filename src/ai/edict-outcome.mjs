import { eraTemplate } from '../data/scenarios/reign-language.mjs';
import { SeededRng } from '../kernel/rng.mjs';
import { clamp } from '../kernel/invariants.mjs';
import { buildLogicCallArgs, invokeAgentWithTimeout, extractJsonObject } from './agent-runtime.mjs';
import { buildScopedStateDigest } from './state-digest.mjs';
import { interpretFreeformEdictOffline } from './edict-parser.mjs';
import {
  buildDynastyContext,
  resolveOpPlaceholders,
  sanitizeAiOps,
  validateAndSanitizeMemorial,
  summarizeOpsInChinese,
 } from './operation-guard.mjs';

/**
 * Deterministic Heaven's Mandate Roll for Freeform Imperial Edicts
 */
export function rollMandateOutcomeTier(decreeText, perceivedView, salt = 0) {
  const seed = perceivedView?.meta?.seed ?? 20261225;
  const turn = perceivedView?.meta?.turn ?? 1;
  const rng = new SeededRng(seed).fork(`mandate_roll:t${turn}:s${salt}:${String(decreeText).trim()}`);

  const prestige = perceivedView?.emperor?.prestige ?? 55;
  const corrP = perceivedView?.fiscalView?.corruptionPerceived;
  const corrCenter = corrP ? Math.round((corrP.low + corrP.high) / 2) : 55;
  const activeMinisters = Object.values(perceivedView?.courtView?.ministers || {}).filter(m => m.officeId);
  const avgGov =
    activeMinisters.length > 0
      ? activeMinisters.reduce((s, m) => s + (m.governance || 65), 0) / activeMinisters.length
      : 70;

  const rawRoll = rng.nextFloat();
  let tier;
  if (rawRoll >= 0.8) {
    tier = '意料之外反转';
  } else {
    const weighted = clamp(
      rawRoll + (prestige - 55) * 0.004 + (avgGov - 70) * 0.003 - (corrCenter - 55) * 0.0035,
      0,
      1
    );
    if (weighted >= 0.54) {
      tier = '大成奇效';
    } else if (weighted >= 0.24) {
      tier = '稳妥施行';
    } else {
      tier = '一波三折';
    }
  }

  return { tier, rng };
}

function buildChainFollowUpMemorial(theme, decreeText, ctx) {
  if (theme === 'incognito') {
    return {
      title: `《急奏微服私访余波：酒楼寒士连夜上呈万言治国策疏》`,
      excerpt: `陛下微服「${decreeText.slice(0, 24)}」之行竟已被京城识者传为佳话！当日酒楼偶遇的那位落魄举子连夜叩阙，呈上揭发京畿漕粮黑幕的密账与盐政改良万言书，乞陛下破格召用。`,
      cabinetDraft: `内阁首辅·${ctx.grandSecretary}票拟：天子轻车简从虽涉险，然能得此民间直声，可酌予褒奖。`,
      secretWhisper: '厂卫密夹签：此寒士所揭账目直指两淮与通州仓官，若放手查办，立得十万两充饷！',
      urgency: 'high',
      authorName: `司礼监急递`,
      category: 'edict_chain',
      source: 'edict_chain',
      options: [
        {
          id: 'chain_raid_corrupt_granary',
          label: '朱批：按寒士密账连夜查抄贪官！赐寒士七品实职',
          rescriptText: '民间大才岂可遗于野！着依账抄没贪官充饷，特授该生翰林待诏！',
          ops: [
            { type: 'APPLY_FISCAL_OUTCOME', treasuryDelta: 105000, corruptionDelta: -5, reason: '依微服所得密账查抄贪官' },
            { type: 'SHIFT_COURT_FACTION', factionId: 'imperial_loyalist', powerDelta: 7 },
          ],
        },
        {
          id: 'chain_quiet_reward',
          label: '朱批：厚赐白银留中密账，以免打草惊蛇',
          rescriptText: '嘉其忠忱，赐银遣归乡里，密账留作朕日后考核百官之凭。',
          ops: [
            { type: 'APPLY_FISCAL_OUTCOME', innerTreasuryDelta: -15000, reason: '密赏民间献策寒士' },
            { type: 'APPLY_STRATA_SHOCK', groupId: 'yeoman', satisfactionDelta: 6 },
          ],
        },
      ],
    };
  }
  if (theme === 'espionage_divide') {
    return {
      title: `《辽东密报：离间奇谋生效，关外诸部惊传内讧疑云疏》`,
      excerpt: `奉密旨施行「${decreeText.slice(0, 24)}」后，关外细作飞报：敌营诸贝勒果然互相猜忌，竟有敌酋密遣使者叩关试探互市停战，然兵部亦有主战将领力请趁乱出兵偷袭！`,
      cabinetDraft: `兵部尚书·${ctx.warMinister}议：敌既自乱，无论是趁机休兵喘息抑或奇袭扬威，皆千载良机！`,
      secretWhisper: '厂卫密夹签：敌营虽乱而骑兵精锐未损，乘机敲定半年休兵或夺其外围草场最为稳妥。',
      urgency: 'urgent',
      authorName: `兵部尚书·${ctx.warMinister}`,
      category: 'edict_chain',
      source: 'edict_chain',
      options: [
        {
          id: 'chain_press_truce',
          label: '朱批：乘乱逼签半年关市休兵，专力整顿内政！',
          rescriptText: '不战而屈人之兵！着边臣借势定约休兵半年，令九边养精蓄锐，钦此。',
          ops: [
            { type: 'SIGN_FRONTIER_TRUCE', polityId: 'later_jin' },
            { type: 'BOOST_GARRISON_MORALE', scope: 'all', bonus: 8 },
          ],
        },
        {
          id: 'chain_raid_camp',
          label: '朱批：令精骑夜袭敌军粮草大营，震慑塞外！',
          rescriptText: '机不可失！着选敢死精骑踏破敌营草场，缴获尽赏三军，钦此！',
          ops: [
            { type: 'BOOST_GARRISON_MORALE', scope: 'all', bonus: 14 },
            { type: 'APPLY_FISCAL_OUTCOME', treasuryDelta: 55000, reason: '夜袭缴获塞外驼马军资' },
          ],
        },
      ],
    };
  }
  return {
    title: `《御旨连锁急奏：「${decreeText.slice(0, 18)}」引发朝野剧烈回响疏》`,
    excerpt: `自陛下亲颁「${decreeText.slice(0, 32)}」以来，两京官员商民议论沸腾！江南富商连夜递呈捐输请愿，而部分清流言官亦上疏争辩法度利弊，请旨定夺善后方略。`,
    cabinetDraft: `内阁首辅·${ctx.grandSecretary}票拟：奇诏既出，当因势利导以收实效，切勿半途而废。`,
    secretWhisper: '厂卫密夹签：朝中观望派正试探陛下决心，此刻顺势推进一步便可收银揽权。',
    urgency: 'high',
    authorName: `内阁首辅·${ctx.grandSecretary}`,
    category: 'edict_chain',
    source: 'edict_chain',
    options: [
      {
        id: 'chain_press_advantage',
        label: '朱批：乘胜追击！命户部趁势追缴羡余充实太仓',
        rescriptText: '既起风雷便须收全功！着户部借势清核余款解入太仓，钦此。',
        ops: [
          { type: 'APPLY_FISCAL_OUTCOME', treasuryDelta: 85000, corruptionDelta: -3, reason: '奇诏余势追缴太仓羡余' },
          { type: 'SHIFT_COURT_FACTION', factionId: 'imperial_loyalist', powerDelta: 5 },
        ],
      },
      {
        id: 'chain_soothe_realm',
        label: '朱批：见好就收，颁温旨安抚士民以固邦本',
        rescriptText: '一张一弛文武之道，着地方官善加抚慰百姓，毋得借旨滋扰，钦此。',
        ops: [
          { type: 'APPLY_STRATA_SHOCK', satisfactionDelta: 7, groupId: 'yeoman', vagrantToYeoman: 60 },
        ],
      },
    ],
  };
}

function synthesizeOfflineFreeformOutcome(cleanText, perceivedView, { tier, rng, hasCanonicalRule, canonicalOps }) {
  const ctx = buildDynastyContext(perceivedView, rng);
  const shortDecree = cleanText.slice(0, 36);

  // Classify thematic archetype
  let theme = 'general';
  if (/微服|出宫|私访|酒楼|茶楼|茶馆|街市|百姓骂|听风/.test(cleanText)) theme = 'incognito';
  else if (/离间|细作|反间|后金|建州|贝勒|刺杀|敌营|间谍/.test(cleanText)) theme = 'espionage_divide';
  else if (/盐商|敲打|筹饷|捐输|抄商|富商|逼捐/.test(cleanText)) theme = 'extort_merchants';
  else if (/大赦|祈雨|减免|宽民|休养|免税|恩科|普赦/.test(cleanText)) theme = 'amnesty_mercy';
  else if (/夜探|东林|书院|严刑|肃贪|诏狱|清洗|拷问|抓捕/.test(cleanText)) theme = 'iron_purge';
  else if (/奇技|望远镜|造船|火铳|番薯|土豆|红薯|蒸汽|机器|格物|科技|历法|炼钢/.test(cleanText)) theme = 'innovation';
  else if (/盐茶|专卖|钱法|铸钱|开矿|商税|票号|纸钞|宝钞/.test(cleanText)) theme = 'fiscal_scheme';
  else if (/选秀|后宫|贵妃|皇后|选妃|封妃|冷宫|东宫|宗室|和亲|皇嗣/.test(cleanText)) theme = 'harem_clan';
  else if (hasCanonicalRule) theme = 'canonical';

  let headline = '';
  let narrative = '';
  let twistOps = [];
  let courtReaction = null;
  let followUpMemorial = null;

  if (theme === 'canonical') {
    const reactionsByTier = {
      大成奇效: {
        headline: '雷霆新政得天时，百司奉行如响斯应',
        narrative: `圣旨「${shortDecree}」甫出紫禁，朝野震动！${ctx.grandSecretary}连夜召集六部堂官拟定细则，地方有司不敢推诿，竟比预期更早见效，连坊间都传颂天子英断！`,
        ops: [
          { type: 'SHIFT_COURT_FACTION', ministerId: ctx.grandSecretaryId, loyaltyDelta: 6 },
          { type: 'APPLY_STRATA_SHOCK', groupId: 'yeoman', satisfactionDelta: 4 },
        ],
        line: `陛下此诏正中时弊！臣等奉旨不敢稍懈，六科销号俱称大顺！`,
      },
      稳妥施行: {
        headline: '玉玺钤印颁行四海，各部循章稳步推进',
        narrative: `司礼监用宝颁行「${shortDecree}」，六部堂官接旨领命。${ctx.revenueMinister}核算钱粮、各司按部就班推演，虽偶有保守老臣窃语，大局波澜不惊。`,
        ops: [{ type: 'SHIFT_COURT_FACTION', factionId: 'imperial_loyalist', powerDelta: 3 }],
        line: `臣谨遵圣谕，已饬令所属衙门依限办理，按月呈报进境。`,
      },
      一波三折: {
        headline: '诏书下达遭逢阳奉阴违，部院暗中推诿扯皮',
        narrative: `圣旨「${shortDecree}」发下后，虽已正式成案，但部分旧派堂官与江南豪右私下串联拖延文书。幸得天子威严犹在，政令仍勉强推行，唯官场杂音四起。`,
        ops: [{ type: 'SHIFT_COURT_FACTION', factionId: 'qingliu', powerDelta: 4 }],
        line: `启奏陛下，此政虽善，然触动旧例甚广，下面州县颇多观望，恳请宽限几日。`,
      },
      意料之外反转: {
        headline: '一纸新诏竟惊动沉年暗桩，意外牵出朝野连锁波澜！',
        narrative: `谁料「${shortDecree}」甫一落地，竟像一石激起千层浪——不仅原定政令火速生效，更意外震出几家心虚豪强连夜托人递话、暗献急报，御案转眼又添一道烫手连锁秘折！`,
        ops: [
          { type: 'APPLY_FISCAL_OUTCOME', treasuryDelta: 55000, reason: '新政震慑心虚豪右补缴陈欠' },
          { type: 'SHIFT_COURT_FACTION', factionId: 'imperial_loyalist', powerDelta: 5 },
        ],
        line: `奇哉！圣旨刚出午门，外头便风声大变，几桩陈年旧案竟不打自招！`,
      },
    };
    const pack = reactionsByTier[tier];
    headline = pack.headline;
    narrative = pack.narrative;
    twistOps = pack.ops;
    courtReaction = { speaker: ctx.grandSecretary, title: '内阁首辅', line: pack.line };
    if (tier === '意料之外反转') {
      followUpMemorial = buildChainFollowUpMemorial('general', cleanText, ctx);
    }
  } else if (theme === 'incognito') {
    const map = {
      大成奇效: {
        headline: '微服酒楼听尽真言，顺手端掉京畿苛吏黑窝！',
        narrative: `陛下换上青布儒衫潜出宣武门，在嘈杂老酒楼里一边喝着劣酒，一边听市井百姓痛骂税关贪官与豪强。陛下不动声色记下实名，回宫一声令下抄没贪吏私产，京师百姓口耳相传「天子就在咱们身旁」！`,
        ops: [
          { type: 'APPLY_FISCAL_OUTCOME', treasuryDelta: 75000, corruptionDelta: -5, reason: '微服暗访查抄贪横税吏' },
          { type: 'APPLY_STRATA_SHOCK', groupId: 'yeoman', satisfactionDelta: 9, vagrantToYeoman: 70 },
        ],
        speaker: ctx.grandSecretary,
        title: '内阁首辅',
        line: '陛下孤身微服涉险，臣闻之魂飞魄散！然此番直击民瘼、震慑百官，确胜过十道空文圣旨！',
      },
      稳妥施行: {
        headline: '青衫游街体察人间烟火，暗记六部积弊回宫',
        narrative: `陛下携两名便衣锦衣卫走街串巷，听茶客议论米价、听书生品评朝政，虽未惊动官府，却将民间真情与虚报漏洞一一记在袖中密笺，满载而归。`,
        ops: [
          { type: 'APPLY_FISCAL_OUTCOME', corruptionDelta: -3, reason: '微服暗记官场漏洞' },
          { type: 'APPLY_STRATA_SHOCK', groupId: 'yeoman', satisfactionDelta: 5 },
        ],
        speaker: ctx.revenueMinister,
        title: '户部尚书',
        line: '陛下今晨竟一语道破城南米铺斗秤猫腻，臣佩服得五体投地，立刻严查！',
      },
      一波三折: {
        headline: '微服半途竟被微醺御史撞破，引来清流连夜哭谏！',
        narrative: `陛下刚在酒楼坐定听得兴起，偏巧邻桌醉酒言官抬头瞥见龙颜，吓得酒杯落地、次日竟率十三道御史跪于午门哭谏「千金之子坐不垂堂，万不可轻出宫禁」！虽得些民情，却挨了一通唠叨。`,
        ops: [
          { type: 'SHIFT_COURT_FACTION', factionId: 'qingliu', powerDelta: 6 },
          { type: 'APPLY_STRATA_SHOCK', groupId: 'yeoman', satisfactionDelta: 4 },
        ],
        speaker: ctx.grandSecretary,
        title: '内阁首辅',
        line: '陛下乃九五之尊，万一街市有歹徒冲撞如何是好？臣恳请嗣后由厂卫代为采风！',
      },
      意料之外反转: {
        headline: '酒楼听骂竟撞见落魄奇才，反钓出通州粮仓惊天密账！',
        narrative: `陛下本想听百姓骂朕图个清醒，谁知隔壁桌上那名喝得半醉的落第寒士非但没骂天子，反而一针见血痛斥朝中贪墨，更拍出一本盗卖官粮的暗账！次日此生连夜叩阙，一道连锁急奏已呈上御案！`,
        ops: [
          { type: 'APPLY_FISCAL_OUTCOME', corruptionDelta: -4, reason: '微服奇遇意外获密账线索' },
          { type: 'SHIFT_COURT_FACTION', factionId: 'imperial_loyalist', powerDelta: 6 },
        ],
        speaker: ctx.grandSecretary,
        title: '内阁首辅',
        line: '陛下真乃鸿福齐天！微服吃一顿酒竟能钓出如此奇才与大案！',
        chain: 'incognito',
      },
    };
    const p = map[tier];
    headline = p.headline;
    narrative = p.narrative;
    twistOps = p.ops;
    courtReaction = { speaker: p.speaker, title: p.title, line: p.line };
    if (p.chain) followUpMemorial = buildChainFollowUpMemorial(p.chain, cleanText, ctx);
  } else if (theme === 'espionage_divide') {
    const map = {
      大成奇效: {
        headline: '反间密信直刺敌营心腹，塞外诸部顿生嫌隙！',
        narrative: `陛下密遣精通满蒙语的死士携伪造密约潜入关外，果然挑起建州诸贝勒互相猜疑、撤兵自保！${ctx.garrison}趁势出击斩获颇丰，边镇士气大振！`,
        ops: [
          { type: 'BOOST_GARRISON_MORALE', scope: 'all', bonus: 13 },
          { type: 'SIGN_FRONTIER_TRUCE', polityId: 'later_jin' },
        ],
        speaker: ctx.warMinister,
        title: '兵部尚书',
        line: '攻心为上，攻城为下！陛下一纸反间计胜过百万饷银，九边无不振奋！',
      },
      稳妥施行: {
        headline: '死士潜入关外散布疑云，敌军探马明显迟疑',
        narrative: `锦衣卫与边镇夜不收联手出关，成功将离间密笺送入敌营外围。虽未令敌酋立刻内讧，却成功打乱其秋冬季叩关部署，为我军争得宝贵喘息。`,
        ops: [
          { type: 'BOOST_GARRISON_MORALE', scope: 'all', bonus: 7 },
          { type: 'APPLY_FISCAL_OUTCOME', innerTreasuryDelta: -20000, reason: '密赏关外死士活动银两' },
        ],
        speaker: ctx.warMinister,
        title: '兵部尚书',
        line: '敌骑近日只在长城外逡巡不前，陛下疑兵之计已见奇效！',
      },
      一波三折: {
        headline: '细作半途险遭识破，耗银数万才勉强脱身回关',
        narrative: `关外盘查骤严，派出的密使刚递出半截风声便被敌哨察觉，只得重金贿赂马市牙人方才脱身逃回，虽带回些许敌营粮草虚实，却也折损了暗桩经费。`,
        ops: [
          { type: 'APPLY_FISCAL_OUTCOME', innerTreasuryDelta: -45000, reason: '营救暴露暗桩耗费密费' },
          { type: 'BOOST_GARRISON_MORALE', scope: 'all', bonus: 3 },
        ],
        speaker: ctx.warMinister,
        title: '兵部尚书',
        line: '敌酋狡诈异常，所幸死士拼死带回些军情，请陛下准许徐图再举。',
      },
      意料之外反转: {
        headline: '将计就计引发关外真内讧！敌部密使竟连夜叩关献诚！',
        narrative: `原本只是试探性的一招离间，谁料敌营内部本就积怨已深，陛下的密信竟成了压垮骆驼的最后一根稻草！不仅敌军仓皇退舍，更有关外密使星夜递来急奏！`,
        ops: [
          { type: 'BOOST_GARRISON_MORALE', scope: 'all', bonus: 10 },
          { type: 'APPLY_FISCAL_OUTCOME', innerTreasuryDelta: -15000, reason: '厚赏离间有功死士' },
        ],
        speaker: ctx.warMinister,
        title: '兵部尚书',
        line: '天佑大明！臣在边关十载从未见过敌营如此自乱阵脚，急奏已置御案！',
        chain: 'espionage_divide',
      },
    };
    const p = map[tier];
    headline = p.headline;
    narrative = p.narrative;
    twistOps = p.ops;
    courtReaction = { speaker: p.speaker, title: p.title, line: p.line };
    if (p.chain) followUpMemorial = buildChainFollowUpMemorial(p.chain, cleanText, ctx);
  } else if (theme === 'extort_merchants') {
    const map = {
      大成奇效: {
        headline: '敲山震虎立见奇功，江南盐海巨商连夜「报效」巨银！',
        narrative: `陛下一招「${shortDecree}」精准点中江南大商命门！两淮与苏松豪贾吓得魂不附体，唯恐天子真掀盐引黑账，连夜凑齐十八万两雪花官银送抵太仓，口称「急公好义」！`,
        ops: [
          { type: 'APPLY_FISCAL_OUTCOME', treasuryDelta: 180000, payArrearsFirst: true, reason: '敲打江南盐商筹得巨额军饷' },
          { type: 'APPLY_STRATA_SHOCK', groupDeltas: { merchant: { satisfactionDelta: -6 }, yeoman: { satisfactionDelta: 5 } } },
        ],
        speaker: ctx.revenueMinister,
        title: '户部尚书',
        line: '奇谋啊陛下！臣催了一年江南欠税毫无动静，陛下一句敲打便进账十八万两！',
      },
      稳妥施行: {
        headline: '富商权衡利弊顺势纳银，太仓入账十万解燃眉之急',
        narrative: `朝廷风声传至江南，诸大盐商虽满腹牢骚，但仍乖乖凑出十万两银票充作捐输，换取朝廷暂免深查旧账。太仓银库立时宽裕不少。`,
        ops: [
          { type: 'APPLY_FISCAL_OUTCOME', treasuryDelta: 100000, reason: '江南商帮捐输筹饷' },
          { type: 'APPLY_STRATA_SHOCK', groupId: 'merchant', satisfactionDelta: -5 },
        ],
        speaker: ctx.revenueMinister,
        title: '户部尚书',
        line: '十万两现银已验明入库，九边冬衣总算有着落了！',
      },
      一波三折: {
        headline: '江南豪商串通盐官罢市叫苦，仅筹得微银反惹物议',
        narrative: `消息走漏过早，江南大商竟联手关闭盐行、哄抬盐价以逼宫，并买通言官在朝中大呼「与民争利」。经多番角力仅追回五万两，市井颇有怨言。`,
        ops: [
          { type: 'APPLY_FISCAL_OUTCOME', treasuryDelta: 50000, reason: '角力之下仅筹得部分商银' },
          { type: 'APPLY_STRATA_SHOCK', groupDeltas: { merchant: { satisfactionDelta: -11 }, gentry: { satisfactionDelta: -5 } } },
        ],
        speaker: ctx.grandSecretary,
        title: '内阁首辅',
        line: '东南商贾与士绅盘根错节，操之过急恐伤商路，宜恩威并施。',
      },
      意料之外反转: {
        headline: '敲打盐商竟顺带抖出外戚私股！内帑意外暴涨！',
        narrative: `原只想向江南盐商化缘十万，谁知大盐商为求自保，竟当场咬出京师勋戚与${ctx.rivalMinister}暗占干股！勋戚惊惧之下赶忙主动向御用内帑献银十四万两息事宁人！`,
        ops: [
          { type: 'APPLY_FISCAL_OUTCOME', innerTreasuryDelta: 140000, corruptionDelta: -4, reason: '盐商供出干股吓得勋戚献银内帑' },
          { type: 'SHIFT_COURT_FACTION', ministerId: ctx.rivalMinisterId, prestigeDelta: -8, loyaltyDelta: 6 },
        ],
        speaker: ctx.revenueMinister,
        title: '户部尚书',
        line: '真乃无心插柳柳成荫！敲一盐商竟震出满京勋戚的私房银子！',
        chain: 'general',
      },
    };
    const p = map[tier];
    headline = p.headline;
    narrative = p.narrative;
    twistOps = p.ops;
    courtReaction = { speaker: p.speaker, title: p.title, line: p.line };
    if (p.chain) followUpMemorial = buildChainFollowUpMemorial(p.chain, cleanText, ctx);
  } else if (theme === 'amnesty_mercy') {
    const map = {
      大成奇效: {
        headline: '浩荡皇恩遍泽四海，百余户流民弃械欢呼归农！',
        narrative: `「${shortDecree}」诏书悬于天下州县城门，百姓焚香跪谢，连山谷中啸聚的饥民都纷纷散去重返田亩！四境民心大振，史官挥毫记作中兴德政！`,
        ops: [
          { type: 'APPLY_FISCAL_OUTCOME', treasuryDelta: -45000, reason: '大赦减免与宽农抚恤耗银' },
          { type: 'APPLY_STRATA_SHOCK', vagrantToYeoman: 180, groupDeltas: { yeoman: { satisfactionDelta: 11 }, vagrant: { satisfactionDelta: 12 } } },
        ],
        speaker: ctx.grandSecretary,
        title: '内阁首辅',
        line: '仁者无敌！陛下以德化民，胜过十万雄兵苦战！',
      },
      稳妥施行: {
        headline: '宽政恩诏传遍南北，民间戾气渐消',
        narrative: `州县官吏依旨开释轻囚、酌减杂派，田间地头复闻耕牛之声，天下动荡势头为之一缓。`,
        ops: [
          { type: 'APPLY_FISCAL_OUTCOME', treasuryDelta: -40000, reason: '恩诏宽免杂赋减收' },
          { type: 'APPLY_STRATA_SHOCK', vagrantToYeoman: 95, satisfactionDelta: 6, groupId: 'yeoman' },
        ],
        speaker: ctx.grandSecretary,
        title: '内阁首辅',
        line: '宽一分民受一分之赐，今岁秋收大有可期。',
      },
      一波三折: {
        headline: '恩诏遭州县胥吏截留私吞，实惠仅及十之三四',
        narrative: `陛下一片仁心颁下恩诏，怎奈部分州县衙役依旧按旧册催逼「火耗」，反令百姓怨声微起，户部空损银两却未收全功。`,
        ops: [
          { type: 'APPLY_FISCAL_OUTCOME', treasuryDelta: -55000, corruptionDelta: 3, reason: '州县截留恩免钱粮' },
          { type: 'APPLY_STRATA_SHOCK', groupId: 'yeoman', satisfactionDelta: 2 },
        ],
        speaker: ctx.revenueMinister,
        title: '户部尚书',
        line: '臣罪该万死！吏治不清则德政皆成胥吏肥肉，恳请严加考成！',
      },
      意料之外反转: {
        headline: '恩诏祈雨竟真逢瑞雪甘霖！天下士绅感泣自发捐粮！',
        narrative: `奇绝！圣旨甫出三日，久旱之地竟降透雨瑞雪！民间盛传天子至诚感天，江南义绅竟自发捐米十万石入官仓共襄善举！`,
        ops: [
          { type: 'APPLY_FISCAL_OUTCOME', granaryDelta: 150000, reason: '瑞雨感天江南义绅自发捐米' },
          { type: 'APPLY_STRATA_SHOCK', vagrantToYeoman: 140, satisfactionDelta: 10, groupId: 'yeoman' },
        ],
        speaker: ctx.grandSecretary,
        title: '内阁首辅',
        line: '至诚感天，天人相应！此诚大明百余年来未见之大瑞也！',
      },
    };
    const p = map[tier];
    headline = p.headline;
    narrative = p.narrative;
    twistOps = p.ops;
    courtReaction = { speaker: p.speaker, title: p.title, line: p.line };
  } else if (theme === 'iron_purge') {
    const map = {
      大成奇效: {
        headline: '缇骑夜出风雷震动！直捣私党密窟起获巨额黑账！',
        narrative: `陛下密令「${shortDecree}」，北镇抚司缇骑踏雪突袭，当场搜出密信数十封与暗账一箱！朝中贪渎之徒无不股栗，纷纷主动退赃补库！`,
        ops: [
          { type: 'APPLY_FISCAL_OUTCOME', treasuryDelta: 130000, corruptionDelta: -7, reason: '夜探肃贪震慑百官退赃' },
          { type: 'SHIFT_COURT_FACTION', factionId: 'imperial_loyalist', powerDelta: 7 },
        ],
        speaker: ctx.rivalMinister,
        title: '朝堂重臣',
        line: '陛下明察秋毫如神明临照！臣等从此兢兢业业，万死不敢有半分欺瞒！',
      },
      稳妥施行: {
        headline: '厂卫雷厉风行彻查可疑书院与私宅，朝风为之一肃',
        narrative: `锦衣卫连夜查核名册、盘问涉案门客，虽未揪出滔天谋逆，却已令结党之徒胆寒收敛，吏治贪腐明显回落。`,
        ops: [
          { type: 'APPLY_FISCAL_OUTCOME', corruptionDelta: -4, reason: '严查私党整肃政风' },
          { type: 'SHIFT_COURT_FACTION', factionId: 'qingliu', powerDelta: -4, balanceDelta: -4 },
        ],
        speaker: ctx.grandSecretary,
        title: '内阁首辅',
        line: '雷霆雨露俱是君恩，只望锦衣卫慎用酷刑，勿令忠良寒心。',
      },
      一波三折: {
        headline: '夜探书院惊动天下儒林，清流联章抗议厂卫专权！',
        narrative: `缇骑破门搜查激怒了士林清流，次日数十名翰林与言官集体跪伏文华门外高呼「祖宗优礼士大夫，岂容缇骑横行书院」，朝堂气氛剑拔弩张！`,
        ops: [
          { type: 'SHIFT_COURT_FACTION', factionId: 'qingliu', powerDelta: 7, balanceDelta: 6 },
          { type: 'APPLY_STRATA_SHOCK', groupId: 'gentry', satisfactionDelta: -9 },
        ],
        speaker: ctx.grandSecretary,
        title: '内阁首辅',
        line: '陛下！士林清议乃天下公器，如此动用缇骑，恐失天下读书人之心啊！',
      },
      意料之外反转: {
        headline: '原查东林清议，却意外从暗格翻出外戚通敌走私铁证！',
        narrative: `大反转！锦衣卫夜探本为敲打书院清流，谁料竟在暗巷隔壁误撞外戚私仓，人赃并获私运边关铁器的黑货！清流反倒拍手称赞天子神断！`,
        ops: [
          { type: 'APPLY_FISCAL_OUTCOME', treasuryDelta: 115000, corruptionDelta: -6, reason: '夜探意外截获走私铁器赃银' },
          { type: 'SHIFT_COURT_FACTION', factionId: 'consort_kin', powerDelta: -8 },
          { type: 'SHIFT_COURT_FACTION', factionId: 'qingliu', powerDelta: 5 },
        ],
        speaker: ctx.grandSecretary,
        title: '内阁首辅',
        line: '臣原以为陛下欲兴文字狱，不料竟是声东击西擒获大蠹！陛下圣明！',
        chain: 'general',
      },
    };
    const p = map[tier];
    headline = p.headline;
    narrative = p.narrative;
    twistOps = p.ops;
    courtReaction = { speaker: p.speaker, title: p.title, line: p.line };
    if (p.chain) followUpMemorial = buildChainFollowUpMemorial(p.chain, cleanText, ctx);
  } else if (theme === 'innovation') {
    const map = {
      大成奇效: {
        headline: '格物奇思竟真试制大成！工部巧匠齐呼千古绝技！',
        narrative: `陛下钦点「${shortDecree}」，礼工二部广召巧匠与泰西算师日夜钻研，竟真试制出可用实物！推广军民后，九边战力与民生稼穑同步跃升！`,
        ops: [
          { type: 'APPLY_FISCAL_OUTCOME', innerTreasuryDelta: -30000, reason: '拨内帑奖赏工部格物巧匠' },
          { type: 'BOOST_GARRISON_MORALE', scope: 'all', bonus: 9 },
          { type: 'APPLY_STRATA_SHOCK', groupId: 'yeoman', satisfactionDelta: 7, wealthDelta: 4 },
        ],
        speaker: ctx.warMinister,
        title: '兵部尚书',
        line: '陛下天纵圣明！此等奇器新法若全面推开，十年之内何惧塞外铁骑！',
      },
      稳妥施行: {
        headline: '工部设局试造新器，虽耗银钱却渐具雏形',
        narrative: `工匠们依圣谕绘制图样试制样品，虽距大批量推广尚需时日，但京师作坊已兴起实学之风。`,
        ops: [
          { type: 'APPLY_FISCAL_OUTCOME', treasuryDelta: -35000, reason: '工部设局试造奇器' },
          { type: 'SHIFT_COURT_FACTION', factionId: 'imperial_loyalist', powerDelta: 4 },
        ],
        speaker: ctx.grandSecretary,
        title: '内阁首辅',
        line: '实学济世本非一日之功，工部既见眉目，可令按季呈报试效。',
      },
      一波三折: {
        headline: '新器试炉当场炸膛惊坏老臣，酸儒痛斥奇技淫巧',
        narrative: `试造之日轰然一声黑烟冲天，虽未伤人，却把旁观的礼部老官吓得冠带歪斜，纷纷上疏请陛下「毋效宋徽宗玩物耗财」。`,
        ops: [
          { type: 'APPLY_FISCAL_OUTCOME', treasuryDelta: -45000, reason: '奇器试制失败折损物料' },
          { type: 'SHIFT_COURT_FACTION', factionId: 'qingliu', powerDelta: 4 },
        ],
        speaker: ctx.grandSecretary,
        title: '内阁首辅',
        line: '陛下圣意虽美，然匠人技艺未精、耗银颇巨，暂且缓图为宜啊。',
      },
      意料之外反转: {
        headline: '本造奇器未成，却意外炼出极廉精铁与高产新作！',
        narrative: `妙极！原定奇想虽受限于时代工艺未能全成，工匠却在反复试炼中阴差阳错摸索出精炼军刀铁料与改良耕犁之法，商帮争相出银购买官许图样！`,
        ops: [
          { type: 'APPLY_FISCAL_OUTCOME', treasuryDelta: 90000, reason: '商帮出资认购工部改良图样' },
          { type: 'APPLY_STRATA_SHOCK', groupDeltas: { merchant: { satisfactionDelta: 7 }, yeoman: { satisfactionDelta: 6 } } },
        ],
        speaker: ctx.revenueMinister,
        title: '户部尚书',
        line: '失之东隅，收之桑榆！工部这回非但没亏钱，反替太仓赚回九万两！',
      },
    };
    const p = map[tier];
    headline = p.headline;
    narrative = p.narrative;
    twistOps = p.ops;
    courtReaction = { speaker: p.speaker, title: p.title, line: p.line };
  } else if (theme === 'fiscal_scheme') {
    const map = {
      大成奇效: {
        headline: '理财奇策一举打通银脉！太仓实银滚滚涌入！',
        narrative: `「${shortDecree}」新法一出，商帮竞相认领官引，原先流入私囊的盐茶矿税尽归公库！太仓银流顿宽，连吏治弊窦也顺带堵住大半！`,
        ops: [
          { type: 'APPLY_FISCAL_OUTCOME', treasuryDelta: 155000, corruptionDelta: -4, reason: '盐茶矿税新策大收奇效' },
          { type: 'APPLY_STRATA_SHOCK', groupId: 'merchant', satisfactionDelta: 6, wealthDelta: 4 },
        ],
        speaker: ctx.revenueMinister,
        title: '户部尚书',
        line: '陛下真乃管仲桑弘羊再生！太仓久旱逢甘霖，今月再不愁边饷欠缺矣！',
      },
      稳妥施行: {
        headline: '户部依诏推行度支新措，库银稳增八万两',
        narrative: `各省布政司与盐运司按诏执行，虽不免有些许折损，本月仍实打实为朝廷多筹八万两现银。`,
        ops: [{ type: 'APPLY_FISCAL_OUTCOME', treasuryDelta: 80000, reason: '度支新措稳步增收' }],
        speaker: ctx.revenueMinister,
        title: '户部尚书',
        line: '银两俱已验足成色入库，请陛下放心调度！',
      },
      一波三折: {
        headline: '新法遭地方牙行阳奉阴违，市面物价微起波澜',
        narrative: `新策刚下，囤积居奇的牙商便趁机抬价转嫁百姓，导致银子没多收几两，市井却先起埋怨。`,
        ops: [
          { type: 'APPLY_FISCAL_OUTCOME', treasuryDelta: 25000, corruptionDelta: 3, reason: '新法遭地方牙商盘剥' },
          { type: 'APPLY_STRATA_SHOCK', groupId: 'yeoman', satisfactionDelta: -6 },
        ],
        speaker: ctx.revenueMinister,
        title: '户部尚书',
        line: '奸商刁滑，趁新法未稳借机抬价，臣请严拿几家首恶示众！',
      },
      意料之外反转: {
        headline: '理财新策竟逼出地下私钱庄！连本带利抄回十五万！',
        narrative: `谁承想一纸「${shortDecree}」直接戳穿了京师地下钱庄的空壳兑票！挤兑风潮中锦衣卫顺势查封奸商黑产，不仅稳住市面，还倒赚十五万两！`,
        ops: [
          { type: 'APPLY_FISCAL_OUTCOME', treasuryDelta: 150000, corruptionDelta: -5, reason: '借势查封地下黑钱庄充公' },
          { type: 'APPLY_STRATA_SHOCK', groupId: 'merchant', satisfactionDelta: -5 },
        ],
        speaker: ctx.revenueMinister,
        title: '户部尚书',
        line: '妙啊！这帮硕鼠盘踞市肆十年，竟被陛下一道奇诏连根拔起！',
        chain: 'general',
      },
    };
    const p = map[tier];
    headline = p.headline;
    narrative = p.narrative;
    twistOps = p.ops;
    courtReaction = { speaker: p.speaker, title: p.title, line: p.line };
    if (p.chain) followUpMemorial = buildChainFollowUpMemorial(p.chain, cleanText, ctx);
  } else if (theme === 'harem_clan') {
    const map = {
      大成奇效: {
        headline: '六宫和睦宗室感戴，竟意外省出内廷巨费！',
        narrative: `圣谕「${shortDecree}」传至坤宁与东西六宫，${ctx.consort}率六宫主动倡行节俭并倾心教养皇嗣，宫闱肃穆祥和，前朝外戚亦收敛锋芒！`,
        ops: [
          { type: 'APPLY_HAREM_TWIST', consortId: ctx.consortId, favorDelta: 12, healthDelta: 5, clanStipendDelta: -30000, heirTalentDelta: 4, reason: '六宫和睦节俭兴家' },
          { type: 'APPLY_FISCAL_OUTCOME', innerTreasuryDelta: 40000, reason: '六宫倡俭省银归内帑' },
        ],
        speaker: ctx.consort,
        title: '六宫宫妃',
        line: '陛下垂范宫闱，妾身与姐妹们敢不效法节俭、同心为社稷分忧！',
      },
      稳妥施行: {
        headline: '宫廷礼制有序推行，六宫圣眷平稳流转',
        narrative: `司礼监与尚宫局依旨施行「${shortDecree}」，六宫各有欢欣思量，后宫气象安稳。`,
        ops: [
          { type: 'APPLY_HAREM_TWIST', consortId: ctx.consortId, favorDelta: 7, reason: '奉旨整肃赏赐六宫' },
        ],
        speaker: ctx.consort,
        title: '六宫宫妃',
        line: '谢陛下隆恩，宫中一应事务皆遵祖制妥当办齐。',
      },
      一波三折: {
        headline: '内廷旨意引动六宫争风，外戚暗中托词抱怨',
        narrative: `旨意传出后，东西两宫各有猜度，外戚府邸亦暗通书信议论皇恩厚薄，幸未演成大风波。`,
        ops: [
          { type: 'APPLY_HAREM_TWIST', consortId: ctx.consortId, favorDelta: -6, schemingDelta: 6, reason: '宫闱争风暗生心计' },
          { type: 'SHIFT_COURT_FACTION', factionId: 'consort_kin', powerDelta: 4 },
        ],
        speaker: ctx.consort,
        title: '六宫宫妃',
        line: '陛下圣心莫测，妾身唯愿诸姐妹莫要因此生出嫌隙才好。',
      },
      意料之外反转: {
        headline: '大喜！宫闱佳音突降，太医脉诊竟报皇嗣吉兆！',
        narrative: `圣旨「${shortDecree}」才下，宫中竟意外传出喜讯——${ctx.consort}凤体大安且玉牒添丁报喜！满朝文武山呼万岁，天下人望大振！`,
        ops: [
          { type: 'APPLY_HAREM_TWIST', consortId: ctx.consortId, favorDelta: 14, birthHeir: true, reason: '六宫添丁大喜' },
          { type: 'APPLY_STRATA_SHOCK', satisfactionDelta: 5, groupId: 'royal_clan' },
        ],
        speaker: ctx.consort,
        title: '六宫宫妃',
        line: '天佑皇家绵延国本，妾身叩谢陛下鸿恩！',
      },
    };
    const p = map[tier];
    headline = p.headline;
    narrative = p.narrative;
    twistOps = p.ops;
    courtReaction = { speaker: p.speaker, title: p.title, line: p.line };
  } else {
    // Universal creative wildcard edict drama across all 4 tiers!
    const map = {
      大成奇效: {
        headline: `奇诏「${shortDecree.slice(0, 14)}」震动两京，竟收意想不到之奇效！`,
        narrative: `满朝原本以为「${shortDecree}」乃是天子一时兴起，谁知付诸施行竟如神来之笔！${ctx.grandSecretary}赞叹「不拘一格方成大业」，不但太仓暗增羡余，四海民心亦随之雀跃！`,
        ops: [
          { type: 'APPLY_FISCAL_OUTCOME', treasuryDelta: 85000, corruptionDelta: -3, reason: '奇诏大成意外充实国库' },
          { type: 'APPLY_STRATA_SHOCK', satisfactionDelta: 7, groupId: 'yeoman', vagrantToYeoman: 65 },
          { type: 'SHIFT_COURT_FACTION', factionId: 'imperial_loyalist', powerDelta: 6 },
        ],
        speaker: ctx.grandSecretary,
        title: '内阁首辅',
        line: '臣拘泥旧章险些误会圣意，陛下此策实有拨云见日之奇功！',
      },
      稳妥施行: {
        headline: `御笔亲拟「${shortDecree.slice(0, 14)}」颁行百司，朝野平稳响应`,
        narrative: `司礼监用宝发出圣谕「${shortDecree}」，六部堂官与京营依旨奉行，各项度支民情渐显温润之效，政令条理分明。`,
        ops: [
          { type: 'APPLY_STRATA_SHOCK', satisfactionDelta: 4, groupId: 'yeoman' },
          { type: 'SHIFT_COURT_FACTION', ministerId: ctx.grandSecretaryId, loyaltyDelta: 5 },
          { type: 'QUEUE_EDICT', title: shortDecree, cabinetStance: 'endorse' },
        ],
        speaker: ctx.grandSecretary,
        title: '内阁首辅',
        line: '圣谕明晰，内阁已票发六科建档督办，必不负圣望！',
      },
      一波三折: {
        headline: `奇旨落地触动旧例，六科清流与实务派当廷激辩`,
        narrative: `「${shortDecree}」一出，守旧言官连夜翻检《大明会典》指称于祖制无据，几番拉锯虽勉强推行，却耗去些许内帑打点周旋，朝堂暗流涌动。`,
        ops: [
          { type: 'APPLY_FISCAL_OUTCOME', innerTreasuryDelta: -25000, reason: '推行新奇诏旨周旋耗费' },
          { type: 'SHIFT_COURT_FACTION', factionId: 'qingliu', powerDelta: 5, ministerId: ctx.rivalMinisterId, prestigeDelta: 4 },
          { type: 'QUEUE_EDICT', title: shortDecree, cabinetStance: 'oppose' },
        ],
        speaker: ctx.rivalMinister,
        title: '朝堂重臣',
        line: '陛下新意虽奇，然祖宗成宪不可轻变，还望容臣等细议利弊！',
      },
      意料之外反转: {
        headline: `天命大反转！「${shortDecree.slice(0, 12)}」竟阴差阳错炸出朝堂隐藏大鱼！`,
        narrative: `满朝谁也没料到，陛下随口颁下的「${shortDecree}」竟误打误撞击中某股暗藏势力的软肋！不仅意外震出银粮与军心，还立刻催生了一道烫手连锁密折直呈御案！`,
        ops: [
          { type: 'APPLY_FISCAL_OUTCOME', treasuryDelta: 95000, corruptionDelta: -4, reason: '奇诏误中暗流意外抄获羡余' },
          { type: 'BOOST_GARRISON_MORALE', scope: 'all', bonus: 6 },
        ],
        speaker: ctx.revenueMinister,
        title: '户部尚书',
        line: '天意难测，圣心难料！一道看似随性的口谕竟掀出如此大变局，后续急奏已至御案！',
        chain: 'general',
      },
    };
    const p = map[tier];
    headline = p.headline;
    narrative = p.narrative;
    twistOps = p.ops;
    courtReaction = { speaker: p.speaker, title: p.title, line: p.line };
    if (p.chain) followUpMemorial = buildChainFollowUpMemorial(p.chain, cleanText, ctx);
  }

  const sanitizedTwistOps = twistOps
    .map(o => resolveOpPlaceholders(o, ctx, perceivedView))
    .filter(Boolean);

  const scenario = perceivedView.meta?.scenarioId;
  const adapt = text => eraTemplate(scenario, text, shortDecree);
  const allEffectOps = hasCanonicalRule ? [...canonicalOps, ...sanitizedTwistOps] : sanitizedTwistOps;
  const effectsSummary = summarizeOpsInChinese(allEffectOps, perceivedView);

  return {
    coreOps: hasCanonicalRule ? canonicalOps : [],
    twistOps: sanitizedTwistOps,
    followUpMemorial: followUpMemorial
      ? validateAndSanitizeMemorial(adapt(followUpMemorial), perceivedView, 'edict_chain')
      : null,
    outcome: {
      decreeText: cleanText,
      outcomeTier: tier,
      headline: adapt(headline),
      narrative: adapt(narrative),
      effectsSummary: effectsSummary.length ? effectsSummary : ['诏旨已入六科销号备查'],
      courtReaction: adapt(courtReaction),
      source: 'offline_synthesizer',
    },
    source: 'offline_synthesizer',
  };
}

/**
 * Open-Ended Imperial Freeform Edict · AI Mandate-Twist Director (`FREEFORM_EDICT`)
 */
export async function resolveFreeformEdictWithTwist(
  text,
  perceivedView,
  { gameId = 'local', agent, acceptAgent, edictSeq = 0, aiConfig = null, memorial = null, confirmedOps = null } = {}
) {
  const cleanText = String(text || '').trim();
  if (!cleanText) {
    return { coreOps: [], twistOps: [], outcome: null, followUpMemorial: null, source: 'empty' };
  }

  const canonicalOps = confirmedOps ?? interpretFreeformEdictOffline(cleanText, perceivedView);
  const hasCanonicalRule = !(canonicalOps.length === 1 && canonicalOps[0].type === 'QUEUE_EDICT');
  const { tier, rng } = rollMandateOutcomeTier(cleanText, perceivedView, edictSeq);

  if (typeof agent === 'function') {
    try {
      const digest = buildScopedStateDigest(perceivedView, { viewerRole: 'emperor' });
      const ministers = Object.values(perceivedView.courtView?.ministers || {}).filter(m => m.officeId).map(m => ({
        id: m.id,
        name: m.name,
        officeTitle: m.officeTitle,
        factionId: m.factionId,
        factionName: m.factionName,
      }));
      const consorts = Object.values(perceivedView.haremView?.consorts || {}).map(c => ({
        id: c.id,
        name: c.name,
        title: c.title,
      }));
      const garrisons = Object.values(perceivedView.militaryView?.garrisons || {}).map(g => ({
        id: g.id,
        name: g.name,
        arrearsMonths: g.arrearsMonths,
        supplyDays: g.supplyDays,
      }));

      const system = [
        `你是《天命·山河》的「AI 天命剧作导演」。皇帝亲口下了一道自由圣旨：「${cleanText}」。`,
        `天命骰盘已掷出本次裁决档位：【${tier}】！`,
        `今为${digest.era}。按此档位写出旨意传到谁手里、谁受益、谁为难。只用本朝制度和所给在任人物、军镇，写一句当事人回话。已定命令以 matchedCoreOps 为准，其余事项只能提出待批建议，不得描述为既成事实。`,
        '若档位是「意料之外反转」，可顺势生成一道后续连锁密折 followUpMemorial（否则设为 null）。',
        '严格返回纯 JSON（不要 Markdown 代码块）：',
        '{"headline":"8~22字吸睛裁决标题","narrative":"80~220字符合本朝人事和实际处置的回报","effectsSummary":["太仓实银 +8.0万两","民心 +6"],"courtReaction":{"speaker":"真实人物姓名","title":"官职","line":"30~80字当场台词"},"ops":[...],"followUpMemorial":null}',
        'ops 为待批建议，默认为空数组。建议中必须指定有效目标，禁止追加既成结果。',
        '- APPLY_FISCAL_OUTCOME {treasuryDelta?:-250000..250000, innerTreasuryDelta?:-180000..180000, granaryDelta?:-400000..400000, corruptionDelta?:-12..12, reason}',
        '- APPLY_STRATA_SHOCK {groupId?:"all"|"gentry"|"yeoman"|"merchant"|"military_household"|"vagrant"|"royal_clan", satisfactionDelta?:-18..18, vagrantToYeoman?:-300..300}',
        '- SHIFT_COURT_FACTION {factionId?, powerDelta?:-20..20, ministerId?, loyaltyDelta?:-20..20, prestigeDelta?:-20..20}',
        '- APPLY_HAREM_TWIST {consortId?, favorDelta?:-20..20, healthDelta?:-15..15, clanStipendDelta?:-80000..80000, reason}',
        '- BOOST_GARRISON_MORALE {garrisonId, bonus:1..20}',
        '- SIGN_FRONTIER_TRUCE {polityId}, DREDGE_GRAND_CANAL {}, RESETTLE_VAGRANTS {}, TIGHTEN_AUDIT_SWEEP {}',
      ].join('\n');

      const response = await invokeAgentWithTimeout(
        agent,
        buildLogicCallArgs({
          id: `${gameId}:mandate-twist-director`,
          system,
          prompt: JSON.stringify({
            emperorDecree: cleanText,
            memorial,
            outcomeTier: tier,
            digest,
            ministers,
            consorts,
            garrisons,
            polities: Object.values(perceivedView.diplomacyView?.polities || {}).map(({ id, name }) => ({ id, name })),
            matchedCoreOps: hasCanonicalRule ? canonicalOps : [],
          }),
          aiConfig: aiConfig || perceivedView?.emperorView?.aiConfig,
        }),
        45000
      );
      const parsed = extractJsonObject(response?.text);
      if (
        parsed &&
        typeof parsed.headline === 'string' &&
        parsed.headline.trim().length >= 4 &&
        typeof parsed.narrative === 'string' &&
        parsed.narrative.trim().length >= 16
      ) {
        acceptAgent?.(response);
        const coreTypes = new Set(hasCanonicalRule ? canonicalOps.map(o => o.type) : []);
        const rawTwistOps = sanitizeAiOps(parsed.ops || [], perceivedView).filter(
          o => !coreTypes.has(o.type)
        );
        const followUpMemorial = parsed.followUpMemorial
          ? validateAndSanitizeMemorial(parsed.followUpMemorial, perceivedView, 'llm_chain')
          : null;
        const effectsSummary =
          Array.isArray(parsed.effectsSummary) && parsed.effectsSummary.length > 0
            ? parsed.effectsSummary.map(s => String(s).trim()).filter(Boolean).slice(0, 6)
            : summarizeOpsInChinese(
                [...(hasCanonicalRule ? canonicalOps : []), ...rawTwistOps],
                perceivedView
              );

        return {
          coreOps: hasCanonicalRule ? canonicalOps : [],
          twistOps: rawTwistOps,
          followUpMemorial,
          outcome: {
            decreeText: cleanText,
            outcomeTier: tier,
            headline: parsed.headline.trim().slice(0, 80),
            narrative: parsed.narrative.trim().slice(0, 580),
            effectsSummary: effectsSummary.length ? effectsSummary : ['朝野闻风震动'],
            courtReaction: parsed.courtReaction || null,
            source: 'llm',
          },
          source: 'llm',
        };
      }
    } catch {
      // Fall through cleanly to offline classical mandate-twist synthesizer
    }
  }

  return synthesizeOfflineFreeformOutcome(cleanText, perceivedView, {
    tier,
    rng,
    hasCanonicalRule,
    canonicalOps,
  });
}
