import { PALACE_STORIES } from '../data/palace-stories.mjs';

const PALACE_PREFERENCES = {
  c_empress_zhou: ['stroll', 'silk', '别叫人掌灯。陪我走完这条回廊，听一听檐下的雪。'],
  c_consort_tian: ['guess', 'salt', '我藏了枚玉钩。猜着了，今夜有一句话，任你问。'],
  c_consort_yuan: ['music', 'song', '这一阕词还缺个收尾，想借陛下半句。'],
  c_consort_chen: ['wine', 'song', '先把酒盏放稳。等我转完这一圈，你可不许移开眼。'],
  'song_1140.wushi': ['stroll', 'crossing', '今夜江上风小，想陪官家走到水边。'],
  'song_1140.zhangshi': ['pillow_talk', 'lamp', '灯油钱倒不值什么，我只怕有人借它生事。'],
  'ming_1542_jiajing.fanghuanghou': ['stroll', 'lamp', '昨晚西苑的灯又灭了。陛下陪我走一遍值夜的路，好么？'],
  'ming_1542_jiajing.shufei': ['pillow_talk', 'silk', '吴兴的绸我从小就认得。新送来的御袍，怕是有人多算了一笔。'],
  'ming_1542_jiajing.dufei': ['teach', 'tutor', '载坖画了条海船，非要等父皇来，才肯讲它往哪儿去。'],
  'ming_1582.wanghuanghou': ['banquet', 'silk', '宴席不必铺张，几张旧桌子也摆得开。'],
  'ming_1582.wanggongfei': ['care', 'lamp', '有陛下坐一坐，我心里就踏实了。'],
  'ming_1582.zhengfei': ['guess', 'song', '总是臣妾答话。今夜换我问一句，陛下敢不敢应？'],
};

const NIGHT_ACTIONS = {
  free: { label: '随心相约', stress: -4, intimacy: 5, line: '我听着呢。今夜不必照着宫里的规矩说话，你想怎么过？' },
  stroll: { label: '携手夜游', stress: -9, intimacy: 5, line: '她把伞稍稍偏过来，两人的肩便贴到了一处。「再走一段，别急着回去。」' },
  music: { label: '合奏一曲', stress: -6, intimacy: 7, line: '她握住你的指尖，在弦上轻轻一拨。「这个音，只教一回。下回你可得弹给我听。」' },
  guess: { label: '藏钩猜手', stress: -4, intimacy: 3 },
  banquet: { label: '六宫小宴', silver: 3000, stress: -5, rivals: -6, line: '席间有人试着说了个笑话。见你也笑，她们才敢放下筷子，聊起各宫的趣事来。' },
  care: { label: '煎茶照料', health: 8, jealousy: -5, intimacy: 4, line: '她把茶盏捧在掌间，往榻里挪了挪。「你坐近些，我就暖和了。」' },
  teach: { label: '陪孩子读书', heir: 3, stress: 3, intimacy: 5, line: '她悄悄把书合上，让孩子凭自己的话讲完刚才那一页。' },
  stay: { label: '陪宿至下周', intimacy: 3, stress: -4, line: '她掩了灯，只留下窗外的月光。天明再回宫。' },
  bedchamber: { label: '侍寝并留宿至下周', favor: 9, intimacy: 14, health: -2, jealousy: -8, rivals: 7, pregnancy: .28 },
  bathe: { label: '赐浴更衣', favor: 5, intimacy: 8, health: 4, jealousy: -4, rivals: 3 },
  wine: { label: '对月小酌', favor: 6, intimacy: 10, jealousy: -5, scheming: 2, rivals: 4 },
  pillow_talk: { label: '枕边密语', favor: 4, intimacy: 9, jealousy: -3, scheming: 3, rivals: 2 },
  gift: { label: '赏赐珠翠', silver: 2000, favor: 10, intimacy: 5, health: 1, jealousy: -10, rivals: 5 },
  promote: { label: '晋封位分', favor: 14, intimacy: 6, health: 2, jealousy: -14, scheming: 4, rivals: 10 },
  cold_palace: { label: '禁足冷宫', favor: -22, intimacy: -16, health: -6, jealousy: 18, scheming: 5, rivals: -8 },
  pardon: { label: '解除禁足', jealousy: -5, line: '门闩抽开，她没有急着跨过门槛，只抬手遮住了眼。「让我先看看外面的天。」' },
};

function palaceTraits(c) {
  const fixed = PALACE_PREFERENCES[c.id];
  if (fixed) return fixed;
  const profile = (c.personality || '') + (c.bio || '');
  if (/琴|曲|诗|书画/.test(profile)) return ['music', 'song', '刚谱了一段新曲，想先让你听。'];
  if (/账|节俭|算/.test(profile)) return ['pillow_talk', 'silk', '有笔开销看着不对，想同陛下合计。'];
  if (/武|骑|爽|英气/.test(profile)) return ['guess', 'lamp', '要不要赌一局？输了可得说句真心话。'];
  return ['stroll', 'lamp', '院里的花开了。若有空，陪我去看一眼吧。'];
}

function nightWeek(state) {
  const week = state.emperor.weekOfMonth || Math.floor(((state.emperor.dayNumber || 1) - 1) / 7) % 4 + 1;
  return (state.meta.turn - 1) * 4 + week;
}

// Older saves kept only the selected lead and the emperor's note.
function pendingLetter(c, week) {
  const open = c.palacePromise;
  const story = PALACE_STORIES[open?.id];
  const lead = story?.leads[open?.choice];
  if (!lead) return null;
  const ready = week > open.week;
  return {
    caseId: c.id + '.' + open.id + '.' + open.week, storyId: open.id, title: story.title,
    handlerId: c.id, visibility: 'private', week: open.week, dueWeek: open.week + 1,
    note: open.note || '', decision: open.decision || lead.label, fund: '内帑',
    spent: open.spent ?? lead.silver ?? 0, status: ready ? '待裁' : '待回信',
    evidence: ready ? lead.response : '',
  };
}

export function letterSummary(record) {
  const lines = [
    record.title + ' · ' + record.status,
    record.note && '当时陛下说「' + record.note + '」',
    record.decision + (record.spent ? '，内帑已付 ' + record.spent + ' 两' : '，未动内帑'),
    record.evidence || '下周回信',
    record.verdict && '后来陛下定了「' + record.verdict + '」' + (record.extraSpent ? '，另支 ' + record.extraSpent + ' 两' : '，未再支银'),
    record.result,
  ];
  return lines.filter(Boolean).join('。').replace(/。+/g, '。');
}

function palaceChild(state, c) {
  return state.harem.heirs?.find(child => child.motherId === c.id && child.age >= 5);
}

function describeNight(cost) {
  const notes = [];
  if (cost.silver) notes.push('内帑 −' + cost.silver + ' 两');
  const group = { yeoman: '自耕农', merchant: '商户', military_household: '军户', vagrant: '流民' };
  for (const [key, label] of [['intimacy','情愫'], ['jealousy','醋意'], ['rivals','各宫醋意'], ['favor','恩宠'],
    ['health','凤体'], ['stress','劳心'], ['heir','皇嗣器识'], ['corruption','贪腐'], ['support',group[cost.group] + '民心']]) {
    if (cost[key]) notes.push(label + (cost[key] > 0 ? ' +' : ' ') + cost[key]);
  }
  if (cost.pregnancy) notes.push('可能有喜');
  return notes.join(' · ');
}

function familyMatter(state, c) {
  const open = c.palacePromise;
  if (!open && c.matterClosedTurn === state.meta.turn) return null;
  const [, first] = palaceTraits(c);
  const stories = [first, 'lamp', 'song', 'silk'];
  if (palaceChild(state, c)) stories.splice(1, 0, 'tutor');
  if (c.clanId && !state.campaign) stories.push('salt');
  const deck = [...new Set(stories)];
  const silkOrder = c.id === 'ming_1542_jiajing.shufei' && !c.weavingResolved
    ? state.campaign?.decisions.find(row => Object.hasOwn(PALACE_STORIES.weaving.petitions, row.id))
    : null;
  const id = open?.id || (silkOrder ? 'weaving' : deck[(c.mattersDone || 0) % deck.length]);
  const story = PALACE_STORIES[id];
  if (!story) return null;
  const ready = open && nightWeek(state) > open.week;
  const stage = !open ? 'petition' : ready ? 'answer' : 'waiting';
  const branch = story.leads[open?.choice];
  const question = story.petitions?.[silkOrder?.id] || story.ask;
  return {
    id, stage, title: story.title, key: [c.id, id, stage, open?.week || nightWeek(state)].join('.'),
    message: ready ? branch.response : open ? '已定「' + branch.label + '」，下周等她回话。' : question,
    clue: story.clue, promise: open?.note || '',
    actions: ready ? story.ends : open ? [] : story.leads,
  };
}

function nightActivity(state, c, action) {
  if (!Object.hasOwn(NIGHT_ACTIONS, action)) return null;
  const confined = c.inColdPalace ?? c.confined;
  if (action === 'pardon' ? !confined : confined && action !== 'gift') return null;
  if (action === 'teach' && !palaceChild(state, c)) return null;
  const cost = { ...NIGHT_ACTIONS[action] };
  if (c.pregnancyMonths) cost.pregnancy = 0;
  if (action === 'wine' && c.pregnancyMonths) {
    cost.label = '以茶代酒';
    cost.line = '她用茶盏轻碰你的杯沿。「等孩子落地，再补这一杯。」';
  }
  if (action === palaceTraits(c)[0]) {
    cost.favorite = true;
    cost.intimacy += 3;
  }
  return cost;
}

export function palaceNightView(state, c, compact = false) {
  const [favorite, , invitation] = palaceTraits(c);
  const relation = c.jealousy >= 65 ? '心有芥蒂' : c.intimacy >= 80 ? '两心相许' : c.intimacy >= 55 ? '渐入知心' : '相互试探';
  const matter = familyMatter(state, c);
  const child = palaceChild(state, c);
  const preview = (item, action) => ({
    action, label: item.label, favorite: Boolean(item.favorite), effect: describeNight(item),
    blocked: item.silver > state.fiscal.innerTreasury ? '内帑不足' : '',
  });
  const options = compact ? undefined : Object.keys(NIGHT_ACTIONS).flatMap(key => {
    const item = nightActivity(state, c, key);
    return item ? [preview(item, key)] : [];
  });
  const letter = c.nightLetter && nightWeek(state) > c.nightLetter.week ? c.nightLetter.text : '';
  const pending = pendingLetter(c, nightWeek(state));
  const cases = (c.letterCases || []).map(record => ({ ...record }));
  if (pending) cases.push(pending);
  return {
    relation, favorite, invitation: c.jealousy >= 65 ? '陛下还记得，上回说要来陪我的事么？' : invitation,
    child: child?.name || null, letter, cases, ...(options && { options }),
    matter: matter && { ...matter, actions: compact ? [] : matter.actions.map(a => preview(a, matter.stage)) },
  };
}

// Both player-facing estimates and settlement resolve the same authored choices. A client can
// submit the choice and its key, never the rewards or the contents of a future reply.
export function palaceNightPlan(state, c, op) {
  if (['petition', 'answer'].includes(op.action)) {
    const matter = familyMatter(state, c);
    if ((c.inColdPalace ?? c.confined) || op.action !== matter?.stage || op.caseKey !== matter.key ||
        !Number.isInteger(op.choice) || !matter.actions[op.choice]) return null;
    const plan = matter.actions[op.choice];
    return { ...plan, story: matter.title, topic: matter.message, promise: matter.promise, id: matter.id, clue: matter.clue,
      line: plan.line || '她把纸笺折起，收进袖内。「' + plan.label + '，我记下了。下周有消息，亲自回你。」' };
  }
  if (op.action === 'free' && !String(op.note || '').trim()) return null;
  if (op.action === 'guess' && !['left', 'right'].includes(op.hand)) return null;
  return nightActivity(state, c, op.action);
}

export function palaceNightOrders(state, op) {
  const c = state.harem.consorts[op.consortId];
  const plan = c && palaceNightPlan(state, c, op);
  const ops = [op];
  if (!plan) return ops;
  if (plan.silver || plan.corruption) {
    ops.push({ type: 'APPLY_FISCAL_OUTCOME', innerTreasuryDelta: -(plan.silver || 0),
      corruptionDelta: plan.corruption || 0, requireFunds: true, reason: plan.label });
  }
  if (plan.group) ops.push({ type: 'APPLY_STRATA_SHOCK', groupId: plan.group, satisfactionDelta: plan.support });
  if (plan.stress) ops.push({ type: 'APPLY_EMPEROR_DELTA', stressDelta: plan.stress, reason: plan.label });
  if (!['gift','promote','cold_palace','pardon'].includes(op.action) && state.emperor.dayPhase !== 'palace_night') {
    ops.push({ type: 'TRANSITION_DAY_PHASE', phase: 'palace_night' });
  }
  return ops;
}

export function recordPalaceNight(state, harem, c, op, plan, roll) {
  const week = nightWeek(state);
  const note = String(op.note || '').trim().slice(0, 160);
  const prior = c.bedchamberMemories.at(-1)?.note || '';
  const child = palaceChild({ harem }, c);
  if (child && plan.heir) child.talent = Math.min(100, child.talent + plan.heir);
  if (op.action === 'petition') {
    c.palacePromise = { id: plan.id, week, choice: op.choice, note, decision: plan.label, spent: plan.silver || 0 };
  } else if (op.action === 'answer') {
    const record = pendingLetter(c, week);
    // Keep the last ruling on each distinct story when a petition recurs.
    c.letterCases = (c.letterCases || []).filter(item => item.storyId !== plan.id);
    c.letterCases.push({
      ...record, status: '已结案', closedWeek: week, verdict: plan.label,
      extraSpent: plan.silver || 0, result: plan.line || '', finalNote: note,
    });
    delete c.palacePromise;
    c.matterClosedTurn = state.meta.turn;
    if (plan.id === 'weaving') c.weavingResolved = true;
    else c.mattersDone = (c.mattersDone || 0) + 1;
  }
  let line = plan.line;
  let result;
  if (op.action === 'free') {
    if (/灯|许愿/.test(note)) line = '她在灯底写了两个字，手心挡着不让你看。「等它漂远了，我才告诉你许的什么愿。」';
    else if (/园|散步|散心|湖|骑马|出宫/.test(note)) line = '她从侧门探出半个身子，向你招手。「今夜我来领路，走岔了也不许笑。」';
    else if (/诗|词|书|画|琴|曲/.test(note)) line = '她提笔蘸墨，抬眼望着你。「我先起个头。接不上的人，罚他明日再来。」';
    else if (/担心|烦|怕|难过|累/.test(note)) line = '她往你手心里放了一杯温茶。「在我这儿，可以只说那件最难开口的事。」';
    else line = '她屏退宫人，拉你在身旁坐下。「好啊，依你。今夜只有咱们两个，你打算从哪儿开始？」';
  }
  if (op.action === 'guess') {
    const hand = roll < .5 ? 'left' : 'right';
    const won = hand === op.hand;
    result = (won ? '猜中' : '猜错') + ' · 玉钩在' + (hand === 'left' ? '左' : '右') + '手';
    const clue = familyMatter(state, c)?.clue || '她悄声承认，前两局都是故意让你的。';
    line = '玉钩在' + (hand === 'left' ? '左' : '右') + '手。' + (won
      ? '你猜中了，她依约说了一件秘密。' + clue
      : '你猜错了。她将玉钩扣在你的衣带上。「欠我的那句真心话，今晚就得还。」');
    if (won) c.intimacy = Math.min(100, c.intimacy + 4);
  }
  const reply = {
    stroll: '昨晚走过的那条小径，今早落了一地花。下回，换我来牵你的手。',
    music: '我留了半首曲谱，等你来补。上回教你的指法，还记得么？',
    guess: '玉钩还在我这儿。再来一局，赌注由你定。',
    banquet: '昨晚同席的姐妹，今早竟相约一道赏花去了。',
    care: '茶还温着，人也好多了。陛下今日可有按时用膳？',
    teach: '孩子把昨晚读的那一段背给我听了，正等你再考一回。',
    free: note ? '那晚你说「' + note.slice(0, 48) + '」。我还想听你接着往下说。' : '那晚的话还没说尽，何时再来坐坐？',
    bedchamber: '你走得急，发带落在枕边。我替你收着，等你亲自来取。',
    wine: '上回那一盏，我留了同一套杯子，等你来对坐。',
    pillow_talk: '你上回说的话，我没告诉第三个人。',
    bathe: '昨夜那枝梅花已经插进瓶里，开得正好。',
  }[op.action];
  if (reply) c.nightLetter = { week, text: reply };
  if (['answer', 'petition', 'cold_palace'].includes(op.action)) delete c.nightLetter;
  return { label: plan.label, line: line || '', note, prior, favorite: Boolean(plan.favorite),
    ...(result && { result }), ...(plan.story && { story: plan.story, topic: plan.topic, promise: plan.promise, clue: plan.clue }),
    ...(plan.heir && child && { child: child.name }) };
}
