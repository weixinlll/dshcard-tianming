import { writeScene } from './writing-strategies.mjs';
import { buildAiWorldContext } from './context-builder.mjs';
import {
  setLastAiError,
  getLastAiError,
  formatAiErrorMessage,
  resolveProseLength,
  resolveNarrativeStyle,
  buildStylePromptSuffix,
  buildPersonaCallArgs,
  tryExtractLegacyJson,
  cleanPureProseText,
 } from './agent-runtime.mjs';
import { buildDynamicProseChoices, extractProseMetadataFast } from './prose-metadata.mjs';

/**
 * Rich Literary Chamber Intimacy Scene Generator (`composeHaremChamberScene`)
 * Powers `HAREM_CHAMBER_INTIMATE` — safe, lush, evocative Song-Ming classical romance prose
 * supporting all 4 DSH Tavern `narrativeStyle` modes + `customAuthorNote` LLM passthrough.
 */
const CHAMBER_ACTION_LABELS = Object.freeze({
  bathe: '赐浴更衣',
  bedchamber: '红帐侍寝',
  wine: '合卺微醺',
  gift: '赏赐珠翠',
  promote: '晋封位分',
  pillow_talk: '枕边密语',
  cold_palace: '禁足冷宫',
});

export async function composeHaremChamberScene(
  {
    consort,
    action = 'wine',
    perceivedView,
    narrativeStyle = null,
    proseLength = null,
    writerPreset = null,
    customAuthorNote = null,
    hostStoryPrefix = '',
    playerNote = '',
    outcomeMeta = {},
    gameId = 'local',
    aiConfig = null,
    useConversation = false,
  } = {},
  agent = null,
  acceptAgent = null
) {
  const cfg = aiConfig || perceivedView?.emperorView?.aiConfig || {};
  const effStyle = narrativeStyle || cfg.narrativeStyle || 'palace_romance';
  const effLength = proseLength || cfg.proseLength || 'standard';
  const effPreset = writerPreset ?? cfg.writerPreset ?? '';
  const effNote = customAuthorNote ?? cfg.customAuthorNote ?? '';
  const lengthSpec = resolveProseLength(effLength);

  const evening = outcomeMeta.evening;
  const actionLabel = outcomeMeta.actionLabel || CHAMBER_ACTION_LABELS[action] || '夜召侍奉';
  const details = perceivedView.haremView?.consorts?.[consort?.id]?.evening;
  const consortName = consort?.name || '六宫佳人';
  const consortTitle = consort?.title || '宫妃';
  const archetype = consort?.personaArchetype || '';
  const ctx = buildAiWorldContext(perceivedView, { viewerRole: 'consort', consortId: consort?.id });
  const cal = perceivedView?.calendar || {};
  const styleSpec = resolveNarrativeStyle(effStyle);
  const styleDirective = buildStylePromptSuffix({
    useConversation,
    narrativeStyle: effStyle,
    proseLength: effLength,
    writerPreset: effPreset,
    customAuthorNote: effNote,
    hostStoryPrefix,
  });

  let aiFallbackReason = null;

  if (typeof agent === 'function') {
    try {
      setLastAiError(agent, null);
      const system = [
        `你是《天命·山河》中真实活着的${cal.dynastyName || '大明'}深宫人物：${consortTitle}「${consortName}」（人设：${consort?.bio || '蕙质兰心、各有性情'}）。`,
        styleDirective,
        lengthSpec.id === 'exchange'
          ? '直接用她的口吻答一句。头一句回应天子刚说的话，至多穿插一个小动作。少写陈设和天气，勿复述天子的原话。'
          : '以细微动作、鲜活对白和人物心思推进这一场。用自然段写纯中文正文。',
        '只写中文正文，禁用 JSON、Markdown 和写作说明。',
      ]
        .filter(Boolean)
        .join('\n');

      const promptParts = [
        `【今夜仪节】天子于深宫召见${consortTitle}·${consortName}，举行【${actionLabel}】。`,
        evening && '【已发生】' + JSON.stringify({ 事情: evening.story, 当面所问: evening.topic, 实际选择: evening.label,
          眼前结果: evening.line, 上回相约: evening.prior, 相处: details?.relation, 合她心意: evening.favorite,
          孩子: evening.child, 本人性情: consort.personality, 上回留话: evening.story && evening.promise, 家事进展: evening.story ? details?.matter?.message : undefined }),
        '她可以有自己的打算。用一件具体的小事和一句带试探的回话推进关系。涉及用度，说明谁会吃亏。尊重实际选择，未到期的消息留待下周。若只想聊天或游玩，就陪他做这件事。',
        `【当前情势】恩宠 ${consort?.favor ?? 70}/100 · 情愫 ${consort?.intimacy ?? 55}/100 · 醋意 ${consort?.jealousy ?? 20}/100${consort?.pregnancyMonths ? ` · 身怀龙裔第${consort.pregnancyMonths}月` : ''}`,
        playerNote ? `【天子亲口言语/意图】「${String(playerNote).trim().slice(0, 240)}」` : '',
        ctx.npcMemory?.assignment ? '【初任差事与朱批】' + JSON.stringify(ctx.npcMemory.assignment) : '',
        ctx.npcMemory?.rememberedQuotes?.length
          ? `【你铭记的过往】${ctx.npcMemory.rememberedQuotes.slice(-3).join('；')}`
          : '',
        `【前朝近闻】${ctx.digest?.recentCourtAnnals || '前朝事繁，深宫夜静'}`,
        evening?.story && '请接着本次选择说。办结就交代谁得到什么、谁为难。尚待查证时，只说下周如何回信。',
        lengthSpec.charGuide,
      ];

      const callArgs = buildPersonaCallArgs({
        gameId,
        seed: perceivedView?.meta?.seed ?? 20261225,
        hostStoryPrefix,
        personId: consort?.personaId || consort?.id || 'consort',
        personName: consortName,
        roleTitle: consortTitle,
        chapter: `${cal.eraName || '崇祯'}${cal.eraYear || 1}年 · 深宫${actionLabel}`,
        system,
        prompt: promptParts.filter(Boolean).join('\n\n'),
        useConversation,
        aiConfig: cfg,
      });
      callArgs.track = 'writer';

      const response = await writeScene(agent, callArgs, { scene: 'palace', config: cfg, timeout: lengthSpec.timeoutMs });
      if (response && typeof response.text === 'string' && response.text.trim().length >= 12) {
        // Legacy JSON mock compatibility
        const legacy = tryExtractLegacyJson(response.text);
        if (legacy && typeof legacy.narrative === 'string' && legacy.narrative.trim().length >= 12) {
          acceptAgent?.(response);
          return {
            headline: String(legacy.headline || `${actionLabel} · ${consortName}`).trim().slice(0, 48),
            narrative: legacy.narrative.trim().slice(0, lengthSpec.maxChars),
            whisperLine: String(legacy.whisperLine || '陛下万望保重龙体，妾身愿常伴君侧。').trim().slice(0, 260),
            partnerMood: String(legacy.partnerMood || '含情垂眸').trim().slice(0, 12),
            memoryQuote: String(legacy.memoryQuote || `${actionLabel}之夜，深宫灯暖`).trim().slice(0, 48),
            foreshadow:
              legacy.foreshadowTitle && legacy.foreshadowSummary
                ? {
                    title: String(legacy.foreshadowTitle).trim().slice(0, 28),
                    sourceVenue: `椒房 · ${consortName}`,
                    seedSummary: String(legacy.foreshadowSummary).trim().slice(0, 120),
                    ownerName: consortName,
                    dueInDays: 2,
                    severity: 'medium',
                  }
                : null,
            choices: buildDynamicProseChoices({ partnerName: consortName, isConsort: true, venueId: 'harem_night', turnCount: 1 }),
            styleLabel: styleSpec.label,
            aiFallbackReason: null,
            source: 'llm',
          };
        }

        // Primary Unshackled Pure-Prose Path!
        const pureProse = cleanPureProseText(response.text, lengthSpec.maxChars);
        if (pureProse.length >= 12) {
          acceptAgent?.(response);
          const meta = await extractProseMetadataFast({
            prose: pureProse,
            partner: {
              id: consort?.id,
              name: consortName,
              title: consortTitle,
              rankId: consort?.rankId,
              favor: consort?.favor,
              kind: 'consort',
            },
            venue: { id: 'harem_night', title: `椒房 · ${actionLabel}` },
            playerTone: action === 'cold_palace' ? '拍案震怒' : '温言抚慰',
            playerInput: playerNote || actionLabel,
            turnCount: 1,
            trust: consort?.favor ?? 70,
            fear: consort?.jealousy ?? 20,
            perceivedView,
            gameId,
            aiConfig: cfg,
            agent,
            acceptAgent,
          });
          return {
            headline: `${actionLabel} · ${consortName}`,
            narrative: pureProse,
            stageDirection: meta.stageDirection,
            whisperLine: '',
            innerThought: meta.innerThought,
            partnerMood: meta.partnerMood,
            memoryQuote: meta.memoryQuote,
            foreshadow: meta.foreshadow || null,
            choices: meta.choices,
            worldEffectsSummary: meta.worldEffectsSummary,
            safeOps: meta.safeOps,
            styleLabel: styleSpec.label,
            aiFallbackReason: null,
            source: 'llm',
          };
        }
      }
      aiFallbackReason = getLastAiError(agent) || '模型返回内容为空或过短，已切本地兜底';
      setLastAiError(agent, aiFallbackReason);
    } catch (err) {
      aiFallbackReason = formatAiErrorMessage(err, lengthSpec.timeoutMs);
      setLastAiError(agent, aiFallbackReason);
    }
  }

  if (evening?.line) {
    const closeness = details?.relation || '相伴';
    const prose = [
      evening.topic && consortName + '把私笺递到你手里。「' + evening.topic + '」',
      evening.line,
    ].filter(Boolean).join('\n\n');
    const topics = evening.story ? ['你是从哪里看出蹊跷的？', '这件事，你最担心谁？']
      : ['若一切都由你作主，今晚想做什么？', '你还记得我们上回说了什么吗？'];
    return {
      headline: (evening.story || actionLabel) + ' · ' + consortName,
      narrative: prose, stageDirection: consortName + ' · ' + actionLabel,
      whisperLine: '', innerThought: evening.clue || details?.invitation, partnerMood: closeness,
      memoryQuote: evening.label + ' · ' + String(evening.note || evening.line).slice(0, 52),
      choices: topics.map((label, i) => ({ id: 'evening_' + i, label, tone: '温言抚慰', stanceTag: '问她', previewHint: '听她亲口说' })),
      styleLabel: actionLabel, aiFallbackReason, source: 'offline_romance',
    };
  }

  const dancerFlair = archetype === 'exotic_dancer'
    ? '腕间金铃随呼吸发出极轻的清响，西域郁金香混着龙涎幽雾氤氲满室。'
    : '发间步摇随烛影轻轻摇曳，沉水香雾漫过青玉屏风与描金窗棂。';
  const noteEcho = playerNote ? '听完你的话，她抬眸看了你一眼。' : '';

  const offlineMap = {
    bathe: {
      headline: `香汤赐浴 · ${consortName}暖烟解倦`,
      partnerMood: '羞赧温顺',
      narrative:
        `偏殿温池升起淡淡艾草与玫瑰水汽，铜鹤香炉青烟如缕，将白日朝堂上的剑拔弩张尽数隔在朱门之外。${dancerFlair}${noteEcho}\n\n` +
        `${consortName}亲手绞了温热丝帕轻拭天子眉宇间的疲倦，素手微微发抖，眼底映着跳跃的红烛微光，既像畏惧天威，又藏着几分难掩的依恋。一池暖水洗尽龙袍风尘，只余君妃轻声呢喃。`,
      whisperLine: '白日里六部那些吵嚷话听得奴家都心疼陛下，今夜便让温汤化去万机劳瘁罢。',
      memoryQuote: `赐浴暖烟间，${consortName}轻拭圣眉`,
    },
    bedchamber: {
      headline: `红帐春暖 · ${consortName}秉烛承恩`,
      partnerMood: '含情脉脉',
      narrative:
        `宫漏滴至二更，窗外雪意渐深，殿内绯色鲛绡罗帐却缓缓垂落，只漏入一缕柔和的鎏金烛晕。${dancerFlair}${noteEcho}\n\n` +
        `${consortName}倚于绣龙软枕之畔，青丝如墨散落肩头，呼吸清浅温热。她抬眸望进天子深邃眼底，悄然褪去平日六宫端肃的礼数，将一腔柔情尽数交付这深宫长夜；直至五更鼓角隐隐响起，帐中沉香犹温。`,
      whisperLine: '外头都传君心难测，妾身只盼今夜这一盏烛火，能让陛下记得这红帐里的一片真心。',
      memoryQuote: `红帐长夜，与${consortName}执手同眠`,
    },
    wine: {
      headline: `合卺微醺 · ${consortName}浅醉吐真`,
      partnerMood: '微醺柔媚',
      narrative:
        `白玉小案上设着两盏青花暖酒与蜜渍梅果，炉上炭火噼啪作响。${dancerFlair}${noteEcho}\n\n` +
        `酒过三巡，${consortName}双颊染起一层极艳的晚霞微红，眼神渐渐氤氲水汽。她举杯与天子轻碰玉沿，声音软得像三月的春雪化水，平日藏在心底的几分酸意与牵挂，此刻俱随酒香一点点流淌出来。`,
      whisperLine: '陛下……酒入愁肠化作几分真心？前日您去别宫时，妾身这盏灯可一直亮到了三更呢。',
      memoryQuote: `合卺微醺，听${consortName}笑嗔醋意`,
    },
    gift: {
      headline: `恩赏珠翠 · ${consortName}盈盈谢恩`,
      partnerMood: '明艳动容',
      narrative:
        `司礼内侍捧着朱漆描金匣跪呈御前，掀开红绫，里头一柄点翠衔珠凤钗与南洋东珠在灯火下流转华彩。${dancerFlair}${noteEcho}\n\n` +
        `${consortName}凝视御赐珍宝良久，盈盈下拜时袖角拂过青砖微响。比起珠翠本身，她更欣喜天子还记得她随口提过的心愿，抬起头时眼角已泛起一丝温润光华。`,
      whisperLine: '这份珠翠妾身定仔细珍藏；若宫中姐妹问起，妾身只说是陛下怜恤宫寒。',
      memoryQuote: `御赐东珠步摇，${consortName}心花怒放`,
    },
    promote: {
      headline: `丹书晋封 · ${consortName}荣升${consort?.title || '新位'}`,
      partnerMood: '端庄欣慰',
      narrative:
        `礼部金册展开，朱砂御印落下那一刻，殿外宫灯齐明、丝竹清越。${dancerFlair}${noteEcho}\n\n` +
        `${consortName}身着新赐锦绣礼服缓步登阶，眉眼间既添了三分母仪气度，又在望向天子时瞬间融回一汪春水。六宫上下尽皆屏息行礼，暗中盘算着前朝与后宫的新一轮风云消长。`,
      whisperLine: '位分愈高，风浪愈大。妾身誓以这份荣宠为陛下稳住六宫、绝不令外戚生乱！',
      memoryQuote: `金册晋封${consortName}，六宫侧目`,
    },
    pillow_talk: {
      headline: `枕边密语 · ${consortName}暗透前朝`,
      partnerMood: '压声献策',
      narrative:
        `红烛燃去半寸，殿中再无一名值夜内侍。${consortName}半敛长睫凑近天子耳畔，呼出的暖气带着淡淡梅花茶香，字字却直击前朝最隐秘的要害。${dancerFlair}${noteEcho}\n\n` +
        `她说得不疾不徐，既顾及六宫体面，又将外朝几位重臣私下传递的银票与盐引暗线悄然点破。原来深宫锦帐从来不只是温柔乡，亦是九重紫禁最敏锐的耳目之地。`,
      whisperLine: '前儿个宫外递进来的家书里提了一嘴：江南盐商与京中勋贵近日夜夜密会，陛下可要多留个心眼！',
      memoryQuote: `枕边低语，${consortName}暗陈前朝秘辛`,
      foreshadow: {
        title: `${consortName}枕边所泄暗线`,
        sourceVenue: `椒房 · ${consortName}`,
        seedSummary: `${consortName}于枕边悄悄透出江南盐商与外戚私会的消息，数日后或有连环密折呈上御案。`,
        ownerName: consortName,
        dueInDays: 2,
        severity: 'high',
      },
    },
    cold_palace: {
      headline: `冷雨敲阶 · 传旨禁足${consortName}`,
      partnerMood: '惨然失色',
      narrative:
        `一纸冷峻朱谕送抵宫门，廊下宫灯瞬间熄灭半数。${noteEcho}\n\n` +
        `${consortName}闻旨瞬间如坠冰窟，手中茶盏倾覆在锦裙之上，却不敢发出半分哭声。门扉轰然阖上，留她在寂冷深院中独听夜雨滴阶；而宫墙之外，同宗外戚已闻风如惊弓之鸟。`,
      whisperLine: '臣妾自省其身……唯求陛下念及昔日一丝微情，莫要迁怒于寒微无辜之人。',
      memoryQuote: `冷宫禁足，${consortName}独泣长夜`,
    },
  };

  const picked = offlineMap[action] || offlineMap.wine;
  const extendedEnding =
    effStyle === 'tavern_longform' || effStyle === 'palace_unbounded' || effLength === 'longform'
      ? `\n\n窗外更鼓悠远，红烛灯芯轻爆出一朵金花。${consortName}指尖仍轻轻勾着天子龙袍袖缘，呼吸微促而滚烫，仿佛想把这一刻深宫长夜里的余温与呢喃都留住。`
      : '';

  return {
    headline: picked.headline,
    narrative: picked.narrative + extendedEnding,
    stageDirection: `红烛映帐，${consortName}${picked.partnerMood}，殿中暖香浮动。`,
    whisperLine: picked.whisperLine,
    innerThought: picked.whisperLine,
    partnerMood: picked.partnerMood,
    memoryQuote: picked.memoryQuote,
    foreshadow: picked.foreshadow || null,
    choices: buildDynamicProseChoices({
      partnerName: consortName,
      isConsort: true,
      venueId: 'harem_night',
      turnCount: 1,
    }),
    styleLabel: styleSpec.label,
    aiFallbackReason,
    source: 'offline_romance',
  };
}
