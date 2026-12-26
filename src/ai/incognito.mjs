import { fiscalTopic } from './fiscal-dialogue.mjs';

const leads = {
  salt_merchant: {
    title: '灯市问盐',
    start: '盐船还在河里，岸上倒先收了两遍钱。您猜猜，哪一遍能开票？',
    price: '太仓的账我没瞧过。只知盐船过一道关，多摊一笔茶钱，回头就添在您买的那包盐里。',
    question: '哪笔钱没开票？拿张盐引来看看。',
    clue: '看这张盐引，背面那朵梅花是栈里的暗记。正账上只有一船，明儿您去数数，有几船挂这个号。',
    check: '明早在哪儿能数清这几船？',
    proof: '通州北栈，卯正开闸。您站在桥上记船号，回头拿关簿一对。千万别提我的名字。',
    risk: '查封一处，用不着半日。可若连干净的船也扣下，明儿盐价一涨，骂人的还是百姓。',
    thought: '只给看半张引，先看看这人敢不敢去。',
  },
  prodigy_scholar: {
    title: '寒士论漕',
    start: '兄台，您看这碗粥。前日还插得住筷子，今儿就能照见人影了。城外可才卸了好几船粮啊。',
    price: '官仓有多少，小生哪进得去看？我替粮铺抄过账，米价涨得最凶那日，运粮的脚钱分文没涨。',
    question: '粮既到了，城里的米为何还贵？',
    clue: '那几船米都入了牙行的私仓。铺门上挂着售罄的木牌，后巷里头却还在倒袋。',
    check: '去哪儿能查出粮食的下落？',
    proof: '到东便门找脚夫。搬一袋，领一根竹筹。把筹上的仓号跟铺头的进簿对一对，谁在囤粮便清楚了。',
    risk: '只怕脚夫作了证，明日整条河都没人敢雇他。若要取供，先替他们寻条活路。',
    thought: '若有人肯查，替脚夫抄下的那份底册便有了用处。',
  },
  storyteller: {
    title: '茶楼听书',
    start: '今儿有桩怪事。小老儿才说到赈粥，楼下便有人出双份茶钱，要我把这段掐了。',
    price: '库里银子几何，您得问管库的。我只听施粥的婆子说，领米的名册一天比一天厚，灶却撤了两口。',
    question: '是谁要你掐了赈粥那段？',
    clue: '那人袖头一圈米糠，手上却是点名册的朱砂。他说再讲下去，明日便有人来收棚子。',
    check: '明日在哪儿能找到证人？',
    proof: '天亮去广宁门外粥棚，先数灶，再看领柴的单子。那两口灶的柴钱，至今有人照领。',
    risk: '一个棚子停了柴，领粥的人便挤去别处。要查柴单，可得先留够明早烧火的那一份。',
    thought: '说书能藏人名，若真要作证，得先护住那婆子。',
  },
};

export function witnessBackground(partner) {
  const lead = leads[partner.archetype];
  return lead ? '【亲历】' + lead.clue + '【可以追问的下落】' + lead.proof + '按本轮问题作答，线索可以有所保留。' : '';
}

export function inDisguise(venueId, partner) {
  return venueId === 'incognito_beijing' && partner?.kind === 'citizen';
}

export function revealsIdentity(text) {
  return /亮(?:明身份|出.{0,6}(?:御佩|龙佩|玉佩))|朕(?:就是|是|乃|在此)|见驾|传朕/.test(text);
}

export function streetEncounter(partner, text, turn, known, alternate = false) {
  const lead = leads[partner.archetype] || leads.storyteller;
  const opening = turn === 1;
  const reveal = !known && revealsIdentity(text);
  const addressed = known || reveal;
  const askingPrice = fiscalTopic(text);
  const investigating = text.includes(lead.check) || /查证|证人|凭据|何时|哪里查|在哪儿/.test(text);
  const askRisk = /牵连|受累|担心|最怕|怕什么/.test(text);
  let answer = opening ? lead.start : lead.clue;
  if (investigating) answer = lead.proof;
  if (askRisk || (turn >= 4 && !investigating)) answer = lead.risk;
  if (askingPrice) answer = lead.price;
  if (alternate) answer = lead.proof;
  const prefix = reveal ? '草民眼拙，竟是陛下！' : known ? '陛下，' : opening ? '' : '客官，';
  const choices = [
    { id: 'street_lead', stanceTag: '细问', tone: '温言抚慰',
      label: opening || askingPrice ? lead.question : lead.check, previewHint: '顺着口供找凭据' },
    { id: 'street_price', stanceTag: '问价', tone: '随性戏谑',
      label: '街上都说太仓缺银，你亲眼见着什么了？', previewHint: '分清传闻和见闻' },
  ];
  if (investigating || turn === 3) choices[0] = {
    id: 'street_risk', stanceTag: '权衡', tone: '温言抚慰',
    label: '若真查起此事，你最怕谁受牵连？', previewHint: '问清利害，散席后可取折',
  };
  if (askingPrice) choices[1] = { id: 'street_check', stanceTag: '查证', tone: '笑里藏刀',
    label: lead.check, previewHint: '打听查证的去处' };
  if (!addressed) choices.push({ id: 'street_reveal', stanceTag: '亮明身份', tone: '拍案震怒',
    label: '亮出龙佩，朕要听实话。', previewHint: '此人以后会认得你' });
  return {
    title: lead.title + ' · ' + partner.name,
    npcSpeech: '「' + prefix + answer + '」',
    stageDirection: partner.name + (reveal ? '看清玉佩上的龙纹，慌忙起身行礼。' : '掩上临街的窗，将茶盏往里挪了挪。'),
    partnerMood: reveal ? '惊疑' : '低声相告',
    innerThought: lead.thought,
    trust: 44, fear: 18, tension: 46,
    trustDelta: opening ? 0 : reveal ? -2 : 5,
    fearDelta: reveal ? 24 : 0,
    tensionDelta: reveal ? 18 : 4,
    choices,
  };
}
