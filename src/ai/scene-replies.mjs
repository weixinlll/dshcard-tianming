import { inDisguise, streetEncounter } from './incognito.mjs';
import { SeededRng } from '../kernel/rng.mjs';
import { asksForContribution, fiscalAnswer, fiscalQuestions, fiscalTopic } from './fiscal-dialogue.mjs';
import { clamp, clamp100 } from '../kernel/invariants.mjs';
import { sanitizeAiOps, validateAndSanitizeMemorial } from './ports.mjs';
import { THEATER_VENUE_SPECS, getWorldCrisisSnapshot } from './scene-cast.mjs';

function classifyPlayerSpeechIntent(text, tone) {
  const raw = String(text || '');
  if (/龙佩|天子|朕乃|拿人|锦衣卫|侍卫|斩|抄家|下狱|亮明|冷宫|废黜|拖出去/.test(raw)) return 'royal_reveal';
  if (asksForContribution(raw)) return 'coax_money';
  if (fiscalTopic(raw)) return 'fiscal_inquiry';
  if (/侍寝|宠幸|做爱|欢好|红帐|温存|抱|亲|吻|留宿|宽衣|同榻|床|爱妃|想你|美人|娇/.test(raw)) return 'romance_intimate';
  if (/把柄|秘闻|密账|贪污|贪墨|勾结|实情|坦白|告发|弹劾|黑料|查账|私庄|贿|盐引|冰敬|吃空饷|谁在|是谁/.test(raw)) return 'probe_secret';
  if (/番使|西洋|荷兰|日本|朝鲜|海贸|开海|通商|海外|远征|使团|番银/.test(raw)) return 'diplomacy_foreign';
  if (/打仗|出兵|练兵|军饷|北伐|杀敌|犒赏|辽东|边关|后金|骑射|火炮|军令|兵|战/.test(raw)) return 'military_talk';
  if (/百姓|流民|减税|赈|粮价|漕运|隐田|变法|新政|考成/.test(raw)) return 'statecraft_reform';
  if (/哈哈|笑话|逗|好玩|打赌|猜|吹牛|琴|诗|雪|棋|酒|丹|星|歇息|散心|风景|赏花/.test(raw)) return 'jokes_banter';
  if (tone === '拍案震怒') return 'stern_pressure';
  if (tone === '笑里藏刀') return 'probe_secret';
  if (tone === '随性戏谑') return 'jokes_banter';
  return 'bestow_warmth';
}

export function streetMemorial(scene, text, perceivedView) {
  if (scene.partner.archetype !== 'salt_merchant') return null;
  const questions = [...(scene.history || []).map(line => line.playerAction?.text), text];
  if (!questions.some(question => /盐引|船号|这几船|盐船|盐栈|私盐/.test(question))) return null;
  const raw = buildTheaterFollowUpMemorial(scene.venueId, scene.partner);
  return validateAndSanitizeMemorial(raw, perceivedView, 'theater_chain');
}

function buildTheaterFollowUpMemorial(venueId, partner, snap) {
  if (venueId === 'incognito_beijing') {
    return {
      title: `《夜行奇获：微服查获两淮私盐与京畿黑账急奏》`,
      excerpt: `昨夜圣驾微服夜游前门灯市，亲手从「${partner.name}」口中套出京畿暗通盐引、偷漏商税的铁证线索！今晨司礼监已连夜整理成折，请陛下决断究系雷霆抄没抑或放长线钓大鱼。`,
      cabinetDraft: `内阁票拟：陛下微服暗访竟获如此实据，宜密令北镇抚司顺藤摸瓜追缴巨银！`,
      secretWhisper: `厂卫密夹签：此案牵涉两淮大商与京城数家府邸，立即查封可得现银十五万两！`,
      urgency: 'urgent',
      authorName: `北镇抚司急递`,
      category: 'theater_chain',
      source: 'theater_chain',
      options: [
        {
          id: 'th_raid_salt',
          label: '朱批：雷霆收网！查抄私盐黑栈充实太仓十五万两',
          rescriptText: '朕亲耳所闻岂容抵赖！着即封栈抄没赃银十五万两充饷，钦此！',
          ops: [
            { type: 'APPLY_FISCAL_OUTCOME', treasuryDelta: 150000, corruptionDelta: -5, reason: '依微服夜行密账查抄私盐' },
            { type: 'APPLY_STRATA_SHOCK', groupId: 'yeoman', satisfactionDelta: 6 },
          ],
        },
        {
          id: 'th_recruit_talent',
          label: '朱批：网开一面收为眼线，令其补缴商税九万两入内帑',
          rescriptText: '水至清则无鱼，准其戴罪效命，着即补缴商税九万两入内帑！',
          ops: [
            { type: 'APPLY_FISCAL_OUTCOME', innerTreasuryDelta: 90000, reason: '收编夜行商线报效内帑' },
            { type: 'APPLY_STRATA_SHOCK', groupId: 'merchant', satisfactionDelta: 7 },
          ],
        },
      ],
    };
  }
  if (venueId === 'morning_toilette') {
    return {
      title: `《晨间密奏余波：${partner.name}核实午门风闻呈报六部滞案疏》`,
      excerpt: `今晨乾清宫早膳间，${partner.name}承旨暗访午门待漏院动向，查明部院有数笔积年银粮核销拖延未报（太仓积欠约 ${snap.arrearsWan} 万两），特赶呈密折候旨定夺！`,
      cabinetDraft: `司礼监密签：此系晨起御前问策牵出之部院滞案，拟请责成六科限期销号。`,
      secretWhisper: `厂卫密夹签：户部书办确有压折吃回扣之举，此刻雷霆清核最易收效。`,
      urgency: 'high',
      authorId: partner.kind === 'minister' ? partner.id : null,
      authorName: `${partner.title || '司礼监'}·${partner.name}`,
      category: 'theater_chain',
      source: 'theater_chain',
      options: [
        {
          id: 'th_mt_audit',
          label: '朱批：即命六科会同厂卫追核滞案，补征亏欠银八万两',
          rescriptText: '晨间一言既明弊端，岂容部院再拖！着限十日清核追缴，钦此！',
          ops: [
            { type: 'APPLY_FISCAL_OUTCOME', treasuryDelta: 80000, corruptionDelta: -3, reason: '依晨间密报清核部院滞案' },
            { type: 'APPLY_EMPEROR_DELTA', prestigeDelta: 3, talentKey: 'statecraft', talentDelta: 2, reason: '明察秋毫振肃朝纲' },
          ],
        },
        {
          id: 'th_mt_warn',
          label: '朱批：密传申饬令部堂自行补齐，不兴大狱以安官心',
          rescriptText: '姑念初犯，着各部堂官自查补齐，若再玩忽定严惩不贷！',
          ops: [
            { type: 'APPLY_FISCAL_OUTCOME', treasuryDelta: 45000, reason: '申饬部堂自行补齐欠账' },
            { type: 'APPLY_EMPEROR_DELTA', stressDelta: -4, prestigeDelta: 2, reason: '宽严相济稳驭百官' },
          ],
        },
      ],
    };
  }

  if (venueId === 'midday_banquet') {
    return {
      title: `《暖午经筵策议：${partner.name}条陈均赋裕民实策疏》`,
      excerpt: `午膳赐食论政后，${partner.name}感念知遇，退回公署即整理出江南赋役与漕运节流条陈呈御（当前四境民心约 ${snap.morale}），乞陛下准予试行！`,
      cabinetDraft: `内阁票拟：此策源于御前赐膳实谈，切合时弊，拟请敕下户部参酌施行。`,
      secretWhisper: `厂卫密夹签：${partner.name}确系倾心效命，所献账目条陈并无私弊。`,
      urgency: 'high',
      authorId: partner.kind === 'minister' ? partner.id : null,
      authorName: `${partner.title || '朝堂重臣'}·${partner.name}`,
      category: 'theater_chain',
      source: 'theater_chain',
      options: [
        {
          id: 'th_mb_adopt',
          label: '朱批：嘉纳实策！拨银恤农并清核江南盐粮',
          rescriptText: '卿午膳之言诚为老成谋国，着即照策试行，以舒民困！',
          ops: [
            { type: 'APPLY_FISCAL_OUTCOME', treasuryDelta: 90000, corruptionDelta: -3, reason: '采纳暖午论政清核盐粮' },
            { type: 'APPLY_STRATA_SHOCK', groupId: 'yeoman', satisfactionDelta: 6 },
          ],
        },
        {
          id: 'th_mb_scholar',
          label: '朱批：留置经筵详议，厚赏进策以励言路',
          rescriptText: '着交文华殿经筵详加推敲，赏赐文绮以嘉忠荩！',
          ops: [
            { type: 'APPLY_EMPEROR_DELTA', talentKey: 'learning', talentDelta: 4, prestigeDelta: 4, reason: '经筵纳谏圣望日隆' },
          ],
        },
      ],
    };
  }

  if (venueId === 'harem_night') {
    return {
      title: `《坤宁密语余波：外戚献策揭发江南隐田与盐课弊案疏》`,
      excerpt: `昨夜坤宁宫雪夜深谈后，${partner.name}感念圣恩/深怀敬畏，今晨密令外家呈上一份江南豪右诡寄隐田与买官贿银的暗册，乞为陛下分忧！`,
      cabinetDraft: `司礼监密签：此系六宫暗线递上之绝密线索，未经外朝知晓，伏候圣明裁夺。`,
      secretWhisper: `厂卫密夹签：暗册所列皆系实情，照册清追可得巨银并大挫贪墨之风。`,
      urgency: 'high',
      authorName: `司礼监密递`,
      category: 'theater_chain',
      source: 'theater_chain',
      options: [
        {
          id: 'th_harem_seize',
          label: '朱批：按密册追缴江南隐田漏赋十二万两，并厚赏后宫！',
          rescriptText: `六宫亦能为社稷分忧，善！着户部照册追征隐田欠赋，赐${partner.name}玉如意！`,
          ops: [
            { type: 'APPLY_FISCAL_OUTCOME', treasuryDelta: 120000, corruptionDelta: -4, reason: '依坤宁密册追缴江南漏赋' },
            ...(partner.id ? [{ type: 'APPLY_HAREM_TWIST', consortId: partner.id, favorDelta: 10, reason: '献策有功赐赏后宫' }] : []),
          ],
        },
        {
          id: 'th_harem_caution',
          label: '朱批：留中密册作握柄敲打百官，严诫外家不得借机揽权',
          rescriptText: '密册留中御览，着传旨申明内外有别，毋许外戚妄干外朝政务。',
          ops: [
            { type: 'APPLY_EMPEROR_DELTA', prestigeDelta: 4, dreadDelta: 4, talentKey: 'statecraft', talentDelta: 3, reason: '借密册稳掌内外廷平衡' },
          ],
        },
      ],
    };
  }
  const venueTitle = THEATER_VENUE_SPECS[venueId]?.title || '宫中私晤';
  return {
    title: `《${venueTitle}密议成案：${partner.name}连夜条陈军国急务密折》`,
    excerpt: `昨番「${venueTitle}」君臣深谈后，${partner.name}连夜秉烛起草密折，详列清核九边军饷、肃清部院积弊之实策，赶在早朝前亲呈御案！`,
    cabinetDraft: `内阁票拟：君臣既已密商定调，若即刻颁行，六部势必雷厉风行。`,
    secretWhisper: `厂卫密夹签：${partner.name}昨夜回去后便遣散了门下几名可疑清客，显然已彻底倒向圣上！`,
    urgency: 'high',
    authorId: partner.kind === 'minister' ? partner.id : null,
    authorName: `${partner.title}·${partner.name}`,
    category: 'theater_chain',
    source: 'theater_chain',
    options: [
      {
        id: 'th_execute_secret_plan',
        label: `朱批：准${partner.name}密策！清核太仓积弊并犒赏${snap.worstGarrison.name}`,
        rescriptText: `昨夜所议正合朕心！着即依议清核银粮、加厚边军赏格，钦此！`,
        ops: [
          { type: 'APPLY_FISCAL_OUTCOME', treasuryDelta: 95000, corruptionDelta: -4, reason: '夜宴密策清核部院耗羡' },
          { type: 'BOOST_GARRISON_MORALE', bonus: 9 },
        ],
      },
      {
        id: 'th_elevate_loyalist',
        label: `朱批：嘉其赤诚，赐尚方密谕令其专司整顿吏治`,
        rescriptText: `得一忠臣胜过十万雄兵！着赐密谕便宜行事，整饬风纪！`,
        ops: [
          ...(partner.kind === 'minister' && partner.id
            ? [{ type: 'SHIFT_COURT_FACTION', ministerId: partner.id, loyaltyDelta: 12, prestigeDelta: 6 }]
            : []),
          { type: 'SHIFT_COURT_FACTION', factionId: 'imperial_loyalist', powerDelta: 7 },
        ],
      },
    ],
  };
}

function buildOfflineTheaterReply({
  perceivedView,
  activeScene,
  playerText,
  tone,
  intent,
  snippet,
  snap,
  rng,
  nextTurn,
}) {
  const venueId = activeScene.venueId;
  const partner = activeScene.partner || { name: '近臣', kind: 'minister' };
  const isConsort = partner.kind === 'consort' || venueId === 'harem_night';
  const isEunuch = partner.officeId === 'ceremonial_eunuch' || partner.factionId === 'eunuch';
  const selfPronoun = isConsort ? '妾身' : isEunuch ? '奴婢' : '臣';
  const isStreetVenue = venueId === 'incognito_beijing' || venueId === 'capital_market';
  const curTrust = Number(activeScene.trust ?? partner.favor ?? 55);
  const curFear = Number(activeScene.fear ?? 30);

  let trustDelta = 0;
  let fearDelta = 0;
  let tensionDelta = 0;
  let partnerMood = '沉吟凝神';
  let stageDirection = '';
  let npcSpeech = '';
  let innerThought = '';
  const safeOps = [];
  const effectsSummary = [];

  if (intent === 'fiscal_inquiry') {
    partnerMood = '凝神细算';
    stageDirection = `${partner.name}略一思量，压低声音。`;
    npcSpeech = isConsort
      ? '「陛下问及钱粮，妾身只晓得宫中用度。若要节省，且把本月新裁衣料的单子取来，同旧账一比，哪里可省便清楚了。」'
      : `「${fiscalAnswer(perceivedView, playerText)}」`;
    innerThought = '账上所报与实存恐有出入，须留三分余地。';
  } else if (intent === 'coax_money') {
    const coerced = tone === '拍案震怒' || /逼|骗|抄|拿来|交出/.test(String(playerText || ''));
    if (isConsort) {
      if (curTrust >= 45 || curFear >= 55) {
        const rankBonus =
          partner.rankId === 'empress'
            ? 25000
            : partner.rankId === 'imperial_noble_consort'
              ? 15000
              : partner.rankId === 'consort'
                ? 8000
                : 0;
        const statBonus = Math.round(clamp((Math.max(curTrust, curFear) - 35) / 65, 0, 1) * 35000);
        const rawAmt = 35000 + rng.nextInt(0, 25) * 1000 + rankBonus + statBonus;
        const amount = clamp(Math.round(rawAmt / 5000) * 5000, 35000, 120000);
        const wanStr = (amount / 10000).toFixed(1);
        trustDelta = coerced ? -6 : 6;
        fearDelta = coerced ? 12 : -2;
        tensionDelta = coerced ? 10 : 4;
        partnerMood = coerced ? '惊惶献奁' : '解囊相助';
        stageDirection = coerced
          ? `${partner.name}听罢「${snippet}」，指尖骤然微颤，赶忙转身命贴身宫女抬出妆台下的紫檀百宝箱，亲手捧出地契银票与成匣东珠首饰跪呈御前。`
          : `红烛映照下，${partner.name}轻叹一声，笑意里带着三分娇嗔与七分疼惜，亲自取来钥匙打开妆奁暗格，将攒下的私房银票与几支点翠赤金步摇悉数推到天子面前。`;
        npcSpeech = coerced
          ? `陛下既开口提及「${snippet}」，${selfPronoun}岂敢私藏半分！这是${selfPronoun}历年积攒的私蓄与外家陪嫁首饰，折银足有 ${wanStr} 万两，悉数奉入内帑，只求陛下息怒莫再疑心${selfPronoun}！`
          : `陛下呀陛下，连${selfPronoun}这几匣压箱底的嫁妆体己都惦记上了？听您说「${snippet}」，叫人怎么狠得下心推辞——这 ${wanStr} 万两银票与南洋东珠便拿去贴补内帑急用罢，往后可不许薄待了${selfPronoun}！`;
        innerThought = coerced
          ? `（圣意莫测，破财免灾要紧！先把这笔私房银交上去稳住圣心再说。）`
          : `（银子散尽还能再攒，若借这笔体己银叫皇上记着我这份体贴情分，六宫之中谁还争得过我？）`;
        safeOps.push({
          type: 'APPLY_FISCAL_OUTCOME',
          innerTreasuryDelta: amount,
          reason: `${partner.name}奉上私蓄/首饰贴补内帑`,
        });
        if (partner.id) {
          safeOps.push({
            type: 'APPLY_HAREM_TWIST',
            consortId: partner.id,
            favorDelta: coerced ? -5 : 5,
            ...(coerced ? { schemingDelta: 4 } : {}),
            reason: coerced ? `${partner.name}慑于圣威交出私蓄` : `${partner.name}倾心献银贴补内帑`,
          });
        }
        effectsSummary.push(`💰 ${partner.name}献出私蓄：内帑 +${wanStr}万两`, coerced ? '圣眷 -5 · 戒心上升' : '圣眷 +5');
      } else {
        trustDelta = -4;
        fearDelta = 4;
        tensionDelta = 8;
        partnerMood = '眸光警觉';
        stageDirection = `${partner.name}听见「${snippet}」，端茶的手指微微一顿，眉梢挑起一丝不易察觉的防备，旋即掩唇轻叹。`;
        npcSpeech = `陛下说笑了，${selfPronoun}平日深居简出、连月例脂粉都时常紧巴巴的，听陛下提起「${snippet}」，倒叫${selfPronoun}好生惶恐——如今情分尚浅，陛下若真缺银两，不如先与${selfPronoun}多亲近些，再容${selfPronoun}慢慢向娘家打听门路罢？`;
        innerThought = `（皇上平日没怎么来过我宫里，一开口就打我私房钱的主意，若不拿捏几分，岂不白白吃亏？）`;
        effectsSummary.push('暂未松口献银（需先增圣眷或施压）');
      }
    } else {
      const statBonus = Math.round(clamp((Math.max(curTrust, curFear) - 30) / 70, 0, 1) * 40000);
      const rawAmt = 45000 + rng.nextInt(0, 30) * 1000 + statBonus;
      const amount = clamp(Math.round(rawAmt / 5000) * 5000, 45000, 120000);
      const wanStr = (amount / 10000).toFixed(1);
      trustDelta = coerced ? -5 : 5;
      fearDelta = coerced ? 14 : 3;
      tensionDelta = 11;
      partnerMood = coerced ? '冷汗应承' : '慷慨报效';
      stageDirection = `${partner.name}听罢圣上这句「${snippet}」，神色骤然凝重，权衡片刻后拱手深揖，立刻从袖中取出几张京城大票号的现银汇单。`;
      npcSpeech = isStreetVenue
        ? `公子开口提及「${snippet}」，小人岂敢不识抬举！商帮愿当场凑出 ${wanStr} 万两银票报效官家军饷，只求往后南北水陆商路行个方便！`
        : `陛下既明言「${snippet}」，${selfPronoun}敢不倾囊报效朝廷！${selfPronoun}即刻变卖几处庄田并联络同乡清流/商号，三日内筹足 ${wanStr} 万两现银解入太仓，以纾九边燃眉之急！`;
      innerThought = `（天子亲自开口要银子，绝不可装穷敷衍！痛快掏出这笔报效银，反倒能保住身家前程。）`;
      safeOps.push({
        type: 'APPLY_FISCAL_OUTCOME',
        treasuryDelta: amount,
        corruptionDelta: -2,
        reason: `${partner.name}感念/慑于圣威捐输报效`,
      });
      if (partner.kind === 'minister' && partner.id) {
        safeOps.push({
          type: 'SHIFT_COURT_FACTION',
          ministerId: partner.id,
          loyaltyDelta: coerced ? -3 : 5,
        });
      }
      effectsSummary.push(`💰 筹得报效银：国库 +${wanStr}万两`, '贪腐 -2');
    }
  } else if (intent === 'romance_intimate') {
    if (isConsort) {
      trustDelta = 14;
      fearDelta = -6;
      tensionDelta = 8;
      partnerMood = '情动微醺';
      stageDirection = `红烛轻爆出一朵金花，暖香愈发缱绻。${partner.name}闻听圣上低语「${snippet}」，双颊瞬间飞起一层绯红，眼波流转似春水荡漾，柔声轻唤着缓缓靠入天子怀中，青丝垂落龙袍袖侧。`;
      npcSpeech = `陛下……夜深人静了，您偏说「${snippet}」这般撩人的话，叫${selfPronoun}一颗心都乱跳起来。外头风雪再大、前朝事再繁，今夜红帐之内便只有您与${selfPronoun}二人——陛下可莫要再起身去碰那些冷冰冰的奏折了，容${selfPronoun}亲手替您解衣温酒罢……`;
      innerThought = `（红烛摇影，圣上此刻卸下所有冷峻防备，这份偏宠与温存，正是深宫长夜里最难得的真心。）`;
      safeOps.push(
        ...(partner.id
          ? [
              {
                type: 'APPLY_HAREM_TWIST',
                consortId: partner.id,
                favorDelta: 10,
                healthDelta: 2,
                reason: `与${partner.name}深宫温存圣眷倍增`,
              },
            ]
          : []),
        {
          type: 'APPLY_EMPEROR_DELTA',
          stressDelta: -10,
          mood: '温润',
          reason: `与${partner.name}深宫温存大舒圣怀`,
        }
      );
      effectsSummary.push('💗 圣眷 +10 · 😌 劳心 -10');
    } else {
      trustDelta = 4;
      fearDelta = 2;
      tensionDelta = 5;
      partnerMood = '啼笑皆非';
      stageDirection = `${partner.name}听闻「${snippet}」不由一怔，随即垂首拱手失笑，神态拘谨中透着几分不敢接话的窘迫。`;
      npcSpeech = `陛下莫拿${selfPronoun}打趣了！这等风月温存之语还是留给六宫娘娘们听罢，${selfPronoun}一个粗人/老臣可消受不起——不过见陛下今夜兴致如此舒展，${selfPronoun}也替圣躬高兴！`;
      innerThought = `（皇上难得露出年轻人的顽心，看来今夜龙颜大悦，正是进言的好时机。）`;
      safeOps.push({
        type: 'APPLY_EMPEROR_DELTA',
        stressDelta: -6,
        mood: '愉悦',
        reason: '殿中笑谈放松心神',
      });
      effectsSummary.push('劳心 -6');
    }
  } else if (intent === 'royal_reveal') {
    fearDelta = 24;
    tensionDelta = 22;
    trustDelta = isStreetVenue && partner.archetype === 'prodigy_scholar' ? 12 : -4;
    partnerMood = '骇然跪伏';
    stageDirection = `话音未落，满室空气骤然凝结！${partner.name}望见天子寒芒慑人的眼神，手中茶盏哐当落地，双膝一软轰然叩伏在地，额头冷汗涔涔。`;
    npcSpeech = isStreetVenue
      ? `草民有眼不识泰山，竟敢在圣驾面前妄言！罪该万死！陛下息怒，小人这就把私藏的账簿与京中勾连名单双手奉上，只求饶过一家老小性命！`
      : `陛下息雷霆之怒！${selfPronoun}闻听圣谕「${snippet}」，肝胆俱裂！${selfPronoun}不敢再有半字隐瞒，这就将暗中知晓的实情和盘托出，只求陛下开恩明鉴！`;
    innerThought = `（完了！天子今日根本不是来消遣的，早已胸有成竹布下天罗地网，唯有立刻交出底牌方能保命！）`;
    safeOps.push({
      type: 'APPLY_EMPEROR_DELTA',
      dreadDelta: 5,
      prestigeDelta: 3,
      talentKey: 'statecraft',
      talentDelta: 3,
      mood: '威严',
      reason: '亮出天威震慑对手',
    });
    effectsSummary.push('帝威 +5', '圣望 +3', '心术 +3');
    if (isStreetVenue) {
      safeOps.push({
        type: 'APPLY_FISCAL_OUTCOME',
        treasuryDelta: 85000,
        corruptionDelta: -3,
        reason: '微服亮佩当场震出贿银漏税',
      });
      effectsSummary.push('太仓实银 +8.5万两', '贪腐 -3');
    } else if (partner.kind === 'minister' && partner.id) {
      safeOps.push({
        type: 'SHIFT_COURT_FACTION',
        ministerId: partner.id,
        loyaltyDelta: 8,
        ambitionDelta: -8,
      });
      effectsSummary.push(`${partner.name}忠诚 +8`, `${partner.name}野心 -8`);
    }
  } else if (intent === 'probe_secret') {
    fearDelta = 11;
    tensionDelta = 14;
    trustDelta = tone === '笑里藏刀' ? 3 : -2;
    partnerMood = '眸光微闪';
    stageDirection = `烛焰轻轻一跳。${partner.name}听罢圣上那句「${snippet}」，袖中手指不易察觉地收紧，沉默三息方缓缓抬眼，声音压得极低。`;
    npcSpeech = isConsort
      ? `陛下果然洞若观火……${selfPronoun}方才犹自踌躇，既然圣上问起「${snippet}」，实不相瞒：前日有盐商托外家递话，想借江南田赋之机买通部曹，账目疑窦皆指向${snap.rival.name}门下！`
      : isStreetVenue
        ? `公子问得如此直白，倒叫小人暗惊！实话告诉你，通州仓与两淮盐引的漏子全出在「耗羡折银」上，每月平白漏掉十余万两，京里大人物人人有份！`
        : `陛下既问到「${snippet}」，${selfPronoun}便冒死直言！如今太仓明账光鲜，暗里却被${snap.rival.name}一系与江南大户吃掉了三成正赋，若陛下敢动真格，${selfPronoun}愿密呈一张实单！`;
    innerThought = `（陛下话里有话、句句直指要害！与其将来被锦衣卫牵连，不如趁今夜先把别人卖给天子作投名状！）`;
    safeOps.push(
      {
        type: 'APPLY_FISCAL_OUTCOME',
        corruptionDelta: -3,
        ...(nextTurn >= 3 ? { treasuryDelta: 65000 } : {}),
        reason: '私晤套得朝中隐情震慑贪墨',
      },
      {
        type: 'APPLY_EMPEROR_DELTA',
        prestigeDelta: 2,
        talentKey: 'statecraft',
        talentDelta: 2,
        dreadDelta: 2,
        mood: '深沉',
        reason: '言语机锋套出朝野密闻',
      }
    );
    effectsSummary.push(
      '🕵 套出秘闻：贪腐 -3 · 权术 +2',
      ...(nextTurn >= 3 ? ['太仓实银 +6.5万两'] : [])
    );
  } else if (intent === 'diplomacy_foreign') {
    trustDelta = 9;
    fearDelta = 1;
    tensionDelta = 7;
    partnerMood = '目露奇光';
    stageDirection = `${partner.name}闻及海外万国之事眼前一亮，略微前倾身子，目光落在案角舆图之上。`;
    npcSpeech = isConsort
      ? `陛下提及「${snippet}」，${selfPronoun}倒想起江南商船常带回泰西自鸣钟与南洋香料，听闻西洋番银堆积如山——陛下胸怀四海，真乃千古罕见之气象！`
      : `陛下洞悉海外大势，一句「${snippet}」发人深省！今泰西红夷巨炮与吕宋番银正改易天下格局，若我朝善用海贸通商与远洋使团，既可充盈太仓，亦能掣肘关外强敌！`;
    innerThought = `（圣上眼光早已越过宫墙直指四海万国，日后海政与外交必成大计！）`;
    safeOps.push({
      type: 'APPLY_EMPEROR_DELTA',
      prestigeDelta: 2,
      talentKey: 'statecraft',
      talentDelta: 3,
      mood: '明敏',
      reason: '纵论四海邦交开阔圣略',
    });
    effectsSummary.push('圣望 +2', '心术 +3');
  } else if (intent === 'military_talk') {
    trustDelta = 12;
    fearDelta = 4;
    tensionDelta = 10;
    partnerMood = '慨然请缨';
    stageDirection = `${partner.name}闻言双眉一扬，步至灯下以茶代墨在案几上勾画辽东山川，声若洪钟，满室豪气顿生！`;
    npcSpeech = `陛下谈及「${snippet}」，正中边防七寸！今${snap.worstGarrison.name}将士最盼天子明察前线疾苦——若能以红夷火器固城、清查吃空饷并厚赏敢死哨探，敌骑岂敢轻叩山海关！`;
    innerThought = `（天子非深宫柔弱之主，竟如此洞悉兵机！有此雄主在朝，九边大有可为！）`;
    safeOps.push(
      {
        type: 'APPLY_EMPEROR_DELTA',
        talentKey: 'martial',
        talentDelta: 3,
        prestigeDelta: 2,
        dreadDelta: 2,
        mood: '豪迈',
        reason: '夜论边防大增武略',
      },
      { type: 'BOOST_GARRISON_MORALE', bonus: 6 }
    );
    effectsSummary.push('⚔ 振奋军心 +6 · 武略 +3', '圣望 +2');
  } else if (intent === 'statecraft_reform') {
    trustDelta = 10;
    fearDelta = 2;
    tensionDelta = 6;
    partnerMood = '击节叹服';
    stageDirection = `${partner.name}提笔疾书几行批注，灯花爆出一点暖金火星，神情既敬且佩。`;
    npcSpeech = `陛下所言「${snippet}」直指治国根本！民惟邦本，如今四境民心约 ${snap.morale}，与其苛征驱民为盗，不若借考成严核隐田、疏通漕脉并招抚流民，此诚中兴第一正道！`;
    innerThought = `（圣上已摸透理财与安民的轻重缓急，明日早朝若顺势推行，保守派怕是拦不住了。）`;
    safeOps.push(
      {
        type: 'APPLY_EMPEROR_DELTA',
        talentKey: 'learning',
        talentDelta: 3,
        prestigeDelta: 3,
        mood: '明敏',
        reason: '深论民生变法',
      },
      {
        type: 'APPLY_STRATA_SHOCK',
        groupId: 'yeoman',
        satisfactionDelta: 6,
        vagrantToYeoman: 60,
      }
    );
    effectsSummary.push('圣学 +3', '自耕农民心 +6', '流民归农 +60户');
  } else if (intent === 'stern_pressure') {
    trustDelta = -6;
    fearDelta = 16;
    tensionDelta = 16;
    partnerMood = '噤若寒蝉';
    stageDirection = `殿中骤然鸦雀无声，只有漏刻滴水清晰可闻。${partner.name}伏地不起，背脊微湿，半晌才战栗作答。`;
    npcSpeech = isConsort
      ? `${selfPronoun}惶恐万分！听陛下震怒喝问「${snippet}」，${selfPronoun}魂飞魄散，绝不敢再有半分妄言！求陛下息怒，${selfPronoun}定严束宫人、警醒外家，唯圣意是从！`
      : `${selfPronoun}惶恐万分！圣上斥责「${snippet}」字字如雷霆惊心。${selfPronoun}回去后立刻自查门下、严饬属吏补齐缺额，绝不敢再有半分敷衍塞责！`;
    innerThought = `（天子喜怒难测、威势日重，日后行事唯有百倍小心，万不可撞在御前刀口上！）`;
    safeOps.push({
      type: 'APPLY_EMPEROR_DELTA',
      dreadDelta: 5,
      stressDelta: 3,
      mood: '威严',
      reason: '雷霆立威震慑近臣',
    });
    effectsSummary.push('帝威 +5', '劳心 +3');
    if (partner.kind === 'minister' && partner.id) {
      safeOps.push({
        type: 'SHIFT_COURT_FACTION',
        ministerId: partner.id,
        loyaltyDelta: 5,
        ambitionDelta: -9,
      });
      effectsSummary.push(`${partner.name}野心 -9`);
    }
  } else if (intent === 'jokes_banter') {
    trustDelta = 11;
    fearDelta = -10;
    tensionDelta = -10;
    partnerMood = '展颜轻笑';
    stageDirection = `一室紧绷骤然化作满堂春风。${partner.name}忍不住${isConsort ? '掩袖' : '抚须'}失笑，亲手添了一炉沉水香，松弛地陪天子谈笑风生。`;
    npcSpeech = isConsort
      ? `噗嗤——陛下可真会逗人开心！方才一句「${snippet}」把${selfPronoun}都说愣了。平日里见您批折总是拧着眉头，难得今夜这般风趣洒脱，且再陪${selfPronoun}多喝半盏梅花酿、说说宫外趣事罢！`
      : `陛下今日好雅兴，一句「${snippet}」倒把满殿肃杀之气都吹散了！古人云「一张一弛，文武之道」，陛下难得偷得浮生半日闲，且尽此杯，把那些烦心俗务暂抛九霄云外罢！`;
    innerThought = `（原以为天子终日冷面苦撑，不想亦有如此洒脱风雅的一面，伴君竟也生出几分真情实意。）`;
    safeOps.push({
      type: 'APPLY_EMPEROR_DELTA',
      stressDelta: -12,
      healthDelta: 3,
      talentKey: venueId === 'alchemy_stargaze' ? 'mysticism' : 'learning',
      talentDelta: 3,
      mood: '怡然',
      reason: '燕居风雅大舒圣怀',
    });
    effectsSummary.push('劳心 -12', '龙体 +3', venueId === 'alchemy_stargaze' ? '玄修 +3' : '圣学 +3');
    if (isConsort && partner.id) {
      safeOps.push({
        type: 'APPLY_HAREM_TWIST',
        consortId: partner.id,
        favorDelta: 8,
        healthDelta: 4,
        reason: '宫中笑谈恩情益笃',
      });
      effectsSummary.push(`${partner.name}恩宠 +8`);
    }
  } else {
    // bestow_warmth / natural responsive conversation (NO canned silver-saving cliché!)
    trustDelta = 14;
    fearDelta = -7;
    tensionDelta = -5;
    partnerMood = isConsort ? '含情动容' : '感泣拱手';
    stageDirection = `暖灯映照下，${partner.name}原本微敛的神色渐渐柔和下来，静静听完圣上这番「${snippet}」，眸底漾起一层真挚暖意。`;
    const consortWarmLines = [
      `听陛下亲口说出「${snippet}」，${selfPronoun}心里头竟比喝了热参汤还要暖上三分。深宫高墙寂寥，平日里谁不揣着七八分小心过日子？唯有在陛下面前，${selfPronoun}才敢吐露这几句肺腑真心话。`,
      `陛下这句「${snippet}」，${selfPronoun}可记在心坎里了。外头都说帝王心如深海难测，今日近身听您娓娓道来，反倒觉得陛下肩上担着万里江山，也不过盼着有个知冷知热的人能静静说几句贴心话罢了。`,
    ];
    npcSpeech = isConsort
      ? consortWarmLines[nextTurn % consortWarmLines.length]
      : isStreetVenue
        ? `这位公子仁厚坦诚，一番「${snippet}」听得小人佩服万分！小人这就把亲手整理的民间米价实录与漕运积弊细细说与公子，盼能上达天听，救一方黎庶！`
        : `陛下推心置腹言及「${snippet}」，${selfPronoun}${partner.name}纵肝脑涂地亦不足报万一！方才尚有几分顾忌未敢尽言，今夜${selfPronoun}便直言相告：只要稳住${snap.worstGarrison.name}军心、清核部院耗蠹，大局必有转机！`;
    innerThought = isConsort
      ? `（陛下愿同我说这些掏心窝的话，可见待我非同寻常，今夜须更加贴心伺候。）`
      : `（明君如此待我，何愁不能大展抱负？从今往后，我这条性命与前程便彻底系于圣上一身了！）`;
    safeOps.push({
      type: 'APPLY_EMPEROR_DELTA',
      stressDelta: -8,
      prestigeDelta: 3,
      mood: '欣慰',
      reason: '推心置腹收服人心',
    });
    effectsSummary.push('劳心 -8', '圣望 +3');
    if (isConsort && partner.id) {
      safeOps.push({
        type: 'APPLY_HAREM_TWIST',
        consortId: partner.id,
        favorDelta: 9,
        healthDelta: 3,
        reason: '深宫温语深得圣眷',
      });
      effectsSummary.push(`${partner.name}恩宠 +9`);
    } else if (partner.kind === 'minister' && partner.id) {
      safeOps.push({
        type: 'SHIFT_COURT_FACTION',
        ministerId: partner.id,
        loyaltyDelta: 10,
        prestigeDelta: 3,
      });
      effectsSummary.push(`${partner.name}忠诚 +10`);
    } else {
      safeOps.push({ type: 'APPLY_STRATA_SHOCK', groupId: 'yeoman', satisfactionDelta: 5 });
      effectsSummary.push('自耕农民心 +5');
    }
  }

  return {
    trustDelta,
    fearDelta,
    tensionDelta,
    partnerMood,
    stageDirection,
    npcSpeech,
    innerThought,
    safeOps,
    effectsSummary,
  };
}

export function advanceOfflineTheaterTurn(activeScene, { playerText, tone, perceivedView }) {
  const nextTurn = (activeScene.turnCount || 1) + 1;
  const maxTurns = activeScene.maxTurns || 4;
  const venueId = activeScene.venueId;
  const partner = activeScene.partner;
  const isConsort = partner?.kind === 'consort' || venueId === 'harem_night';
  if (inDisguise(venueId, partner)) {
    return {
      ...streetEncounter(partner, playerText, nextTurn, partner.knowsIdentity),
      concluded: nextTurn >= maxTurns,
      safeOps: [], worldEffectsSummary: [], source: 'offline_director',
    };
  }
  const seed = perceivedView?.meta?.seed ?? 20261225;
  const rng = new SeededRng(seed).fork(
    `theater:${activeScene.id}:act${nextTurn}:${tone}:${String(playerText).slice(0, 24)}`
  );
  const snap = getWorldCrisisSnapshot(perceivedView);
  const intent = classifyPlayerSpeechIntent(playerText, tone);
  const snippet = String(playerText || '').replace(/[「」"']/g, '').trim().slice(0, 26);

  const built = buildOfflineTheaterReply({
    perceivedView,
    activeScene,
    playerText,
    tone,
    intent,
    snippet,
    snap,
    rng,
    nextTurn,
  });
  const {
    trustDelta,
    fearDelta,
    tensionDelta,
    partnerMood,
    stageDirection,
    npcSpeech,
    innerThought,
    safeOps,
    effectsSummary,
  } = built;
  let followUpMemorial = null;

  const nextTrust = clamp100((activeScene.trust ?? 50) + trustDelta);
  const nextFear = clamp100((activeScene.fear ?? 30) + fearDelta);
  const nextTension = clamp100((activeScene.tension ?? 40) + tensionDelta);

  // Determine climax & conclusion (Act >= maxTurns OR royal_reveal at Act >= 3)
  const concluded = nextTurn >= maxTurns || (intent === 'royal_reveal' && nextTurn >= 3);
  let conclusionSummary = null;
  let nextChoices = [];

  if (concluded) {
    // Reward climactic payoff & possible next-morning follow-up chain memorial!
    const highDrama = intent !== 'fiscal_inquiry' && (nextTrust >= 68 || nextFear >= 68 || nextTension >= 64);
    if (highDrama) {
      const rawMem = buildTheaterFollowUpMemorial(venueId, partner, snap);
      followUpMemorial = validateAndSanitizeMemorial(rawMem, perceivedView, 'theater_chain');
      if (followUpMemorial) {
        effectsSummary.push(`次日早朝新呈密折${followUpMemorial.title}`);
      }
    }

    if (venueId === 'harem_night' && nextTrust >= 76 && rng.chance(0.35)) {
      safeOps.push({
        type: 'APPLY_HAREM_TWIST',
        consortId: partner.id,
        favorDelta: 8,
        birthHeir: true,
        reason: '雪夜恩浓六宫添喜',
      });
      effectsSummary.push('六宫喜传皇嗣吉兆');
    }

    if (nextTrust >= 70) {
      conclusionSummary = `【起居注】${activeScene.venueTitle}与${partner.name}深谈甚欢，${isConsort ? '君妃' : '君臣'}肺腑相照，圣怀大畅而归。`;
    } else if (nextFear >= 68) {
      conclusionSummary = `【起居注】${activeScene.venueTitle}天子雷霆立威，${partner.name}战栗俯首吐露实情，暗流尽入圣目。`;
    } else {
      conclusionSummary = `【起居注】${activeScene.venueTitle}夜色渐深，陛下尽兴罢席起驾回宫，所闻所见俱录密档。`;
    }
  } else if (intent === 'fiscal_inquiry' && !isConsort) {
    nextChoices = fiscalQuestions(fiscalTopic(playerText));
  } else {
    const isAct3 = nextTurn === maxTurns - 1;
    if (isAct3) {
      nextChoices = [
        {
          id: `act${nextTurn}_climax_trust`,
          stanceTag: '定调',
          tone: '温言抚慰',
          label: `趁势敲定秘约：「今夜之言天知地知，明日早朝便依此策推行，卿可敢担纲？」`,
          previewHint: '收官定计，高概率催生早朝密折',
        },
        {
          id: `act${nextTurn}_climax_dread`,
          stanceTag: venueId === 'incognito_beijing' ? '亮出龙佩' : '摊牌',
          tone: '拍案震怒',
          label:
            venueId === 'incognito_beijing'
              ? `亮出盘龙御佩雷霆收网：「传楼下暗桩拿人封账，一个也不许走脱！」`
              : `骤然摊牌施压：「朕已知底细！交出全部实据，明日朝堂朕保卿无虞！」`,
          previewHint: '以威势逼问实情',
        },
        {
          id: `act${nextTurn}_climax_scheme`,
          stanceTag: '权术',
          tone: '笑里藏刀',
          label: `举杯微笑：「今日话已透彻，留三分余地，且看明日朝堂谁先坐不住！」`,
          previewHint: '暗布后手，精进帝王心术',
        },
        {
          id: `act${nextTurn}_climax_grace`,
          stanceTag: '尽兴',
          tone: '随性戏谑',
          label: `挥袖止谈大笑：「夜深露重，赏赐御酒锦缎，今日尽兴而散！」`,
          previewHint: '安然收官，大减劳心养龙体',
        },
      ];
    } else {
      nextChoices = [
        {
          id: `act${nextTurn}_dig`,
          stanceTag: '深挖',
          tone: '笑里藏刀',
          label: `顺着话头紧追一句：「方才提及的暗账与幕后人，究竟牵扯朝中哪一派？」`,
          previewHint: '步步紧逼，套取深层秘密',
        },
        {
          id: `act${nextTurn}_warm`,
          stanceTag: '恩赏',
          tone: '温言抚慰',
          label: `亲手赐茶安抚：「不必拘谨，若有难言之隐，朕在此替卿作主」`,
          previewHint: '大幅拉近信任，换取真忠诚',
        },
        {
          id: `act${nextTurn}_pivot_state`,
          stanceTag: '国策',
          tone: '拍案震怒',
          label: `切入要害：「少说虚话！就辽东军饷与太仓亏空，卿今夜给朕一句准话！」`,
          previewHint: '直指军国实务，提振威望',
        },
        {
          id: `act${nextTurn}_ease`,
          stanceTag: '戏谑',
          tone: '随性戏谑',
          label: `举杯轻笑打趣：「瞧把你紧张的，且饮完这盏酒，放宽心再聊」`,
          previewHint: '缓和张力，降低戒心与劳心',
        },
      ];
    }
  }

  return {
    npcSpeech,
    stageDirection,
    partnerMood,
    innerThought,
    trustDelta,
    fearDelta,
    tensionDelta,
    choices: nextChoices,
    worldEffectsSummary: effectsSummary,
    safeOps: sanitizeAiOps(safeOps, perceivedView),
    concluded,
    conclusionSummary,
    followUpMemorial,
    source: 'offline_director',
  };
}
