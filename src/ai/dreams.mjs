import { writeScene } from './writing-strategies.mjs';
import {
  resolveTrackSelection,
  normalizeDshAgentId,
  extractJsonObject,
 } from './agent-runtime.mjs';
import { buildScopedStateDigest } from './state-digest.mjs';

/**
 * AI Nightly Dream & Echoes Synthesizer (`composeImperialDream`)
 * Runs on `SLEEP_END_DAY` to distill today's dailyLog, deepest NPC interactions, and open foreshadowThreads
 * into an evocative Ming imperial dream omen (`sleepDream`) — showcasing true long-term AI memory!
 */
export async function composeImperialDream(
  perceivedView,
  {
    dailyLog = [],
    npcMemories = {},
    foreshadowThreads = [],
    firedForeshadow = null,
    gameId = 'local',
    agent = null,
    acceptAgent = null,
    aiConfig = null,
  } = {}
) {
  const emp = perceivedView?.emperorView || perceivedView?.emperor || {};
  const openThreads = (foreshadowThreads || []).filter(t => !t.resolved);
  const currentMemory = Object.values(npcMemories || {})
    .filter(memory => memory?.lastDay === emp.dayNumber && memory?.rememberedQuotes?.length)
    .at(-1);
  const lastQuote = currentMemory?.rememberedQuotes.at(-1) || '';
  const memPersonName = currentMemory?.name || '宫中旧影';

  if (typeof agent === 'function') {
    try {
      const digest = buildScopedStateDigest(perceivedView, { viewerRole: 'emperor' });
      const system = [
        '你是《天命·山河》的「司天夜梦编织师」。天子刚结束一日朝寝，请依据今日真实经历、最近与臣妃对话留下的记忆原话，以及未结暗线伏笔，为皇帝编织一场幽微震撼的古雅梦兆！',
        '严禁任何英文术语。严格返回纯 JSON（不要 Markdown）：',
        '{"title":"6~12字诗意梦名","omen":"吉兆|警兆|玄机|暗流|吉凶参半","narrative":"70~160字梦幻意象，务必隐含或呼应今日真实发生之事与记忆原话","echoes":["回响1","回响2"],"aiTag":"记忆共鸣 · 伏笔预示"}',
      ].join('\n');
      const dreamSelection = resolveTrackSelection(aiConfig || perceivedView?.emperorView?.aiConfig, 'writer');
      const dreamCall = {
        id: normalizeDshAgentId('imperial-sleep-dream', 'dream'),
        track: 'writer',
        system,
        prompt: JSON.stringify({
          digest,
          personaTitle: emp.personaTitle,
          mood: emp.mood,
          dailyLog: dailyLog.slice(-6),
          deepestMemory: currentMemory
            ? { name: memPersonName, quote: lastQuote, impression: currentMemory.impression }
            : null,
          openForeshadow: openThreads.slice(0, 3),
          firedForeshadow,
        }),
      };
      if (dreamSelection) dreamCall.selection = dreamSelection;
      const response = await writeScene(agent, dreamCall, { scene: 'dream', config: aiConfig, timeout: 45000 });
      const parsed = extractJsonObject(response?.text);
      if (parsed && typeof parsed.narrative === 'string' && parsed.narrative.trim().length >= 16) {
        acceptAgent?.(response);
        return {
          title: String(parsed.title || '寒灯紫微梦').trim().slice(0, 24),
          omen: String(parsed.omen || '玄机').trim().slice(0, 12),
          narrative: parsed.narrative.trim().slice(0, 320),
          echoes: Array.isArray(parsed.echoes)
            ? parsed.echoes.map(s => String(s).trim().slice(0, 60)).filter(Boolean).slice(0, 3)
            : [],
          aiTag: String(parsed.aiTag || '活态记忆 · 梦兆感应').trim().slice(0, 28),
          source: 'llm',
        };
      }
    } catch {
      // Fall through cleanly to classical dream synthesizer
    }
  }

  const echoes = [];
  if (lastQuote) {
    const cleanQ = String(lastQuote).trim();
    const trimmedQ = cleanQ.length > 48 ? `${cleanQ.slice(0, 48).replace(/[「『“、，,；;：:]+$/, '')}…` : cleanQ;
    echoes.push(`耳畔萦绕与「${memPersonName}」所言：「${trimmedQ}」`);
  }
  if (firedForeshadow) {
    echoes.push(`伏笔应验：「${firedForeshadow.title}」已化作明晨御案急奏！`);
  } else if (openThreads[0]) {
    echoes.push(`暗线未歇：「${openThreads[0].title}」（尚余 ${Math.max(1, openThreads[0].dueInDays)} 日或将生变）`);
  }
  if (dailyLog.length > 0) {
    const rawEntry = typeof dailyLog.at(-1) === 'string' ? dailyLog.at(-1) : dailyLog.at(-1)?.text || '';
    if (rawEntry) {
      let trimmed = rawEntry.trim();
      if (trimmed.length > 58) {
        trimmed = trimmed.slice(0, 58).replace(/[（「『“、，,；;：:]+$/, '') + '…';
      }
      const openQuotes = (trimmed.match(/「/g) || []).length - (trimmed.match(/」/g) || []).length;
      if (openQuotes > 0) trimmed += '」';
      const openParens = (trimmed.match(/（/g) || []).length - (trimmed.match(/）/g) || []).length;
      if (openParens > 0) trimmed += '）';
      echoes.push(`今日起居回声：${trimmed}`);
    }
  }

  let title = '玉漏长夜 · 山河灯影';
  let omen = '玄机';
  let narrative = '';

  const week = emp.weekOfMonth || 1;
  const pending = perceivedView.courtView?.pendingMemorials || [];
  const priority = pending.find(m => m.urgency === 'urgent') || pending[0];
  const town = Object.values(perceivedView.militaryView?.garrisons || {})
    .sort((a, b) => a.supplyDays - b.supplyDays)[0];
  const absentStreak = emp.absentCourtStreak || 0;
  const haremStreak = emp.haremDaysStreak || 0;
  if (absentStreak >= 2 && haremStreak >= 2) {
    title = '芙蓉帐暖 · 晨钟杳杳';
    omen = '暗流';
    narrative = `梦里锦帐重重、暖香醉人，宫外却隐约传来百官跪伏午门哭请早朝之声，司礼监掌印正手持朱笔笑吟吟立于屏风后。梦醒时分，枕畔余温尚存，前朝暗潮却已涌上宫阶！`;
    echoes.unshift(`连日眷恋深宫（罢朝 ${absentStreak} 日 · 椒房 ${haremStreak} 日），司礼监权柄渐重`);
  } else if (firedForeshadow) {
    title = '赤鸢衔折 · 伏笔破晓';
    omen = '警兆';
    narrative = `五更鼓响前，梦中忽见一只朱喙黑鸢自宫墙外疾掠而入，将一封浸透雪水的密折重重掷于御案！「${firedForeshadow.title}」墨字骤然化作金火，惊得龙帐灯影剧颤——待醒来时，司礼监果真敲门高报：急奏已至！`;
  } else if (lastQuote) {
    title = `幽廊回声 · 梦遇${memPersonName}`;
    omen = (emp.stress ?? 24) >= 55 ? '暗流' : '玄机';
    narrative = `梦游紫禁长廊，雪光映地如银。转角处忽见${memPersonName}立于红灯下欲言又止，耳畔反复回荡白日那句「${lastQuote.slice(0, 22)}」。正欲细问，远方传来九边烽燧低沉鼓声，一缕檀香将天子缓缓唤回晨曦。`;
  } else if ((emp.stress ?? 24) >= 60) {
    title = '朱笔如山 · 惊漏还魂';
    omen = '警兆';
    narrative = `梦见奏折化作漫天雪片纷纷压向御案，每批一折便生出两折新章。忽有一朵绯红梅花自砚台破冰而出，化作清冽琴音散尽疲惫——提醒陛下劳逸有节，莫忘退朝燕居。`;
  } else if (week === 1 && priority) {
    title = '灯下未干 · 御案留笺';
    narrative = `窗纸上摇着一星烛火，梦中有个小吏，一遍遍将同一封奏折捧过丹墀。待朕看清封面，正是「${priority.title}」。天色初白，朱笔还横在砚边。`;
    echoes.push(`御案尚有 ${pending.length} 道奏折待批，可在早朝点「当廷批奏」。`);
  } else if (week === 2 && town) {
    title = '驿马过关 · 烽台夜色';
    omen = town.supplyDays < 20 ? '警兆' : '玄机';
    narrative = `远处有马蹄声踏过石桥，骑手背上驮的却是一捆空麻袋。关门上「${town.name}」几个大字映在月下。朕伸手去接驿书，掌中只剩几粒粟米。`;
    echoes.push(`${town.name}报存粮 ${town.supplyDays} 日，欠饷 ${town.arrearsMonths} 月。可往兵部核对粮道。`);
  } else if (week === 3) {
    title = '更漏将尽 · 户部封账';
    narrative = '檐下更漏一滴一滴，落在算盘上竟成了银珠。堂官刚将收支相抵，一阵风就吹乱了账册。醒时听见值夜人报更，离月底只剩一周。';
    echoes.push(`本月尚余一周，户部所报积欠 ${((perceivedView.fiscalView?.arrearsReported ?? 0) / 10000).toFixed(1)} 万两。`);
  } else {
    title = '紫微澄清 · 金乌初升';
    omen = '吉兆';
    narrative = `一梦酣畅，梦见千里江山化作温润青绿长卷，黄河与长江流金泛光，九边孤烟尽化炊烟。紫微垣星斗端稳，天子执玉笔临风而立，恰似中兴初曙。`;
  }

  return {
    title,
    omen,
    narrative,
    echoes: echoes.slice(0, 3),
    aiTag: lastQuote || firedForeshadow ? '记忆回响 · 因果织梦' : '圣躬心象 · 夜半梦兆',
    source: 'offline_dream',
  };
}

/**
 * Generates an evocative morning/phase transition daily brief (`dailyBrief`).
 */
export function buildPhaseDailyBrief(phase, perceivedView) {
  const cal = perceivedView?.calendar || {};
  const season = cal.season || '冬';
  const emp = perceivedView?.emperorView || perceivedView?.emperor || {};
  const openThreads = (emp.foreshadowThreads || []).filter(t => !t.resolved);
  const hintThread = openThreads[0]?.title;

  const weatherBySeason = {
    春: '晨雾微润，御苑杏花带露',
    夏: '薰风初起，宫檐蝉鸣渐晰',
    秋: '天高云清，丹陛金桂飘香',
    冬: '朔风微雪，琉璃瓦覆薄霜',
  };

  if (phase === 'dawn_wake') {
    return {
      weather: weatherBySeason[season] || weatherBySeason['冬'],
      breakfastNote: '御膳房呈燕窝莲子羹、御焙细饼与龙井新茶。',
      servantWhisper: hintThread
        ? `司礼监秉笔低声道：「陛下，『${hintThread}』暗线仍未平息，今日早朝宜多留心。」`
        : '司礼监秉笔轻声报：「辰时将至，百官已于午门外候驾朝参。」',
      moodHint: '晨兴理政，万象更新',
    };
  }
  if (phase === 'morning_court') {
    return {
      weather: weatherBySeason[season] || weatherBySeason['冬'],
      breakfastNote: '奉天门钟鼓三响，九边羽书与六部章奏已备御案。',
      servantWhisper: hintThread
        ? `阁臣与言官似已在议论「${hintThread}」，请陛下乾纲独断。`
        : '今日百司齐备，可批红、开廷议或微服听风。',
      moodHint: '巳时御门，决断江山',
    };
  }
  if (phase === 'midday_rest') {
    return {
      weather: '日影正中，雕花木窗透入暖金光柱',
      breakfastNote: '御膳房已备松鼠桂鱼、八宝鸭与御酿黄酒，可独享或赏赐儒臣。',
      servantWhisper: '文华殿内书案已拭净，西洋浑天图与经筵讲官候驾。',
      moodHint: '午未闲憩，经筵论政',
    };
  }
  if (phase === 'after_court') {
    return {
      weather: '夕阳熔金，太液池波光潋滟，宫灯初点',
      breakfastNote: '退朝换穿常服，御茶房新沏碧螺春与桂花糖藕。',
      servantWhisper: '西苑箭圃、御花园水榭与乾清偏殿均已备妥，任陛下移驾。',
      moodHint: '申酉燕居，偷得浮生',
    };
  }
  return {
    weather: '夜幕四合，雪风轻扣朱窗，灯火如星',
    breakfastNote: '尚食局备妥安神参汤与温热黄酒，可夜宴、椒房夜话或微服出宫。',
    servantWhisper: hintThread
      ? `宫灯曳动，暗桩密报「${hintThread}」近日似有异动，亦可趁夜寝观梦兆。`
      : '若觉倦怠，随时可「就寝入梦」，静候司天梦兆与明晨新朝。',
    moodHint: '戌亥夜游，暗流涌动',
  };
}

/**
 * Generates a vivid AI-flavored court/harem backlash/commentary outcome when the Emperor skips court
 * to indulge in the harem, gardens, archery grounds, or night markets!
 */
export function buildIndulgeOutcome(destination, emperorSummary, perceivedView) {
  const absent = (emperorSummary?.absentCourtStreak || 0) + 1;
  const harem = destination === 'harem' ? (emperorSummary?.haremDaysStreak || 0) + 1 : emperorSummary?.haremDaysStreak || 0;
  const cal = perceivedView?.calendar || {};
  const grandSecName =
    Object.values(perceivedView?.courtView?.ministers || {}).find(m => m.officeId === 'grand_secretary')?.name ||
    '内阁首辅';
  const eunuchName =
    Object.values(perceivedView?.courtView?.ministers || {}).find(m => m.officeId === 'ceremonial_eunuch')?.name ||
    '司礼监掌印';

  if (destination === 'harem') {
    return {
      kind: 'lifestyle',
      decreeText: '今日罢朝 · 径入后宫',
      outcomeTier: absent >= 3 ? '春宵苦短' : '偷得浮生',
      headline: absent >= 3 ? `连罢早朝 ${absent} 日！六宫恩浓而前朝议论沸腾` : '「从此君王不早朝？」——径幸椒房温柔乡',
      narrative:
        absent >= 3
          ? `奉天门文武百官在寒风中空候两刻钟，闻传「今日免朝」，东林御史红着眼眶联名起草《恳请御朝疏》！与此同时，司礼监·${eunuchName}笑眯眯接过奏折箱代拟票批，而深宫锦帐内却暖香袭人……`
          : `陛下挥手传免早朝，一身常服径赴坤宁/西宫赏雪听曲，劳心疲惫一扫而空！外朝${grandSecName}摇头长叹，后宫却传来笑语盈盈（连入后宫 ${harem} 日）。`,
      effectsSummary: `劳心 -12 · 龙体 +4 · 罢朝 ${absent} 日 · 后宫眷恋 ${harem} 日`,
      courtReaction: {
        speaker: eunuchName,
        title: '司礼监掌印',
        line:
          absent >= 3
            ? '皇爷放心歇着，前朝那些唠叨折子奴婢替您先收着，天塌不下来！'
            : '老奴已传旨百官各回部院办事，今夜六宫灯火绝不敢误了皇爷清兴。',
      },
      source: 'offline_lifestyle',
    };
  }
  return {
    kind: 'lifestyle',
    decreeText: '今日罢朝 · 随性逸游',
    outcomeTier: '逍遥圣君',
    headline: `天子罢朝一日游乐，${cal.dynastyName || '大明'}市井津津乐道`,
    narrative: `陛下暂抛堆积如山的红本奏折，换下衮服潇洒逍遥去也！朝堂清流虽啧有烦言，帝心却难得豁然开朗（已罢朝 ${absent} 日）。`,
    effectsSummary: `劳心 -12 · 龙体 +3 · 罢朝 ${absent} 日`,
    courtReaction: {
      speaker: grandSecName,
      title: '内阁首辅',
      line: '臣不敢苛责圣上劳逸相济，只望皇爷玩兴既尽，仍以九边社稷为重！',
    },
    source: 'offline_lifestyle',
  };
}
