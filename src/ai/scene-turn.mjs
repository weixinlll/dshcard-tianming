import { inDisguise, revealsIdentity, streetEncounter } from './incognito.mjs';
import { SeededRng } from '../kernel/rng.mjs';
import { asksForContribution, fiscalAnswer, fiscalTopic } from './fiscal-dialogue.mjs';
import { clamp100 } from '../kernel/invariants.mjs';
import { directAiTheaterTurn } from './ports.mjs';
import { resolveAiFallbackReason, EMPEROR_TONES, THEATER_VENUE_SPECS, getWorldCrisisSnapshot } from './scene-cast.mjs';
import { streetMemorial } from './street-petitions.mjs';
import { advanceOfflineTheaterTurn } from './scene-replies.mjs';

/**
 * Advances an active Multi-Turn AI Theater Scene (`SCENE_INTERACT`)
 * Supports:
 * - `revealInsight: true` (peeks NPC's hidden inner thought using Emperor's statecraft!)
 * - `action: 'switch_version'` (instant 0ms swipe between generated prose versions)
 * - `action: 'edit_text'` (instant 0ms in-card direct prose editing)
 * - `action: 'continue'` (seamless Tavern-style continuation `续写` on the same character subagent!)
 * - `action: 'regenerate'` (Tavern-style swipe regeneration `重写` appending a new version!)
 * - `choiceId` / `speech` + `tone` (normal multi-turn interaction!)
 */
export async function advanceAfterCourtScene({
  activeScene,
  action = 'reply',
  versionIndex = null,
  editedText = '',
  choiceId = null,
  speech = '',
  tone = null,
  revealInsight = false,
  narrativeStyle = null,
  proseLength = null,
  writerPreset = null,
  customAuthorNote = null,
  hostStoryPrefix = '',
  aiConfig = null,
  useConversation = false,
  perceivedView,
  gameId = 'local',
  agent = null,
  acceptAgent = null,
} = {}) {
  if (!activeScene || typeof activeScene !== 'object') {
    throw new Error('当前并无进行中的退朝对手戏剧场');
  }

  const cfg = aiConfig || perceivedView?.emperorView?.aiConfig || {};
  const effStyle = narrativeStyle || cfg.narrativeStyle || activeScene.narrativeStyle || 'chronicle';
  const effLength = proseLength || cfg.proseLength || activeScene.proseLength || 'standard';
  const effPreset = writerPreset ?? cfg.writerPreset ?? '';
  const effNote = customAuthorNote ?? cfg.customAuthorNote ?? '';

  // Ensure existing scenes always have a normalized `versions` list
  const ensureVersions = sc => {
    if (Array.isArray(sc.versions) && sc.versions.length > 0) return sc.versions;
    return [
      {
        id: `v_${sc.turnCount || 1}_0`,
        npcSpeech: sc.npcSpeech || sc.text || '',
        stageDirection: sc.stageDirection || '',
        partnerMood: sc.partnerMood || '沉吟凝神',
        innerThought: sc.innerThought || '',
        choices: Array.isArray(sc.choices) ? sc.choices : [],
        source: sc.source || 'offline_director',
        label: '初稿',
      },
    ];
  };

  // Mode 0a: Instant Swipe Version Switch (`‹ 1/2 ›`, 0ms, zero LLM cost)
  if (action === 'switch_version') {
    const nextScene = structuredClone(activeScene);
    const versions = ensureVersions(nextScene);
    const targetIdx = Math.max(0, Math.min(versions.length - 1, Math.round(Number(versionIndex) || 0)));
    const picked = versions[targetIdx];
    nextScene.versions = versions;
    nextScene.activeVersionIndex = targetIdx;
    nextScene.source = picked.source || nextScene.source;
    nextScene.npcSpeech = picked.npcSpeech;
    nextScene.text = picked.npcSpeech;
    nextScene.stageDirection = picked.stageDirection || nextScene.stageDirection;
    nextScene.partnerMood = picked.partnerMood || nextScene.partnerMood;
    nextScene.innerThought = picked.innerThought || nextScene.innerThought;
    if (Array.isArray(picked.choices) && picked.choices.length > 0) {
      nextScene.choices = picked.choices;
    }
    if (Array.isArray(nextScene.history) && nextScene.history.length > 0) {
      const last = nextScene.history[nextScene.history.length - 1];
      last.npcSpeech = picked.npcSpeech;
      last.text = picked.npcSpeech;
      last.stageDirection = nextScene.stageDirection;
      last.partnerMood = nextScene.partnerMood;
    }
    return { scene: nextScene, safeOps: [], followUpMemorial: null, source: 'version_switch' };
  }

  // Mode 0b: Instant In-Card Direct Text Edit (`润色改文`, 0ms, zero LLM cost)
  if (action === 'edit_text') {
    const cleanEdited = String(editedText || '').trim();
    if (cleanEdited.length > 12000) throw new Error('改写正文请控制在 12000 字内');
    if (!cleanEdited) throw new Error('改写正文不可为空');
    const nextScene = structuredClone(activeScene);
    const versions = ensureVersions(nextScene);
    const curIdx = Math.max(0, Math.min(versions.length - 1, Number(nextScene.activeVersionIndex) || 0));
    versions[curIdx] = {
      ...versions[curIdx],
      npcSpeech: cleanEdited,
      source: 'manual_edit',
      label: versions[curIdx].label?.includes('已润色') ? versions[curIdx].label : `${versions[curIdx].label || '稿'}·已润色`,
    };
    nextScene.versions = versions;
    nextScene.activeVersionIndex = curIdx;
    nextScene.source = 'manual_edit';
    nextScene.npcSpeech = cleanEdited;
    nextScene.text = cleanEdited;
    if (Array.isArray(nextScene.history) && nextScene.history.length > 0) {
      const last = nextScene.history[nextScene.history.length - 1];
      last.npcSpeech = cleanEdited;
      last.text = cleanEdited;
    }
    return { scene: nextScene, safeOps: [], followUpMemorial: null, source: 'manual_edit' };
  }

  // Mode 0c: Seamless Tavern Continuation (`续写`) on the same persistent character subagent!
  if (action === 'continue') {
    const nextScene = structuredClone(activeScene);
    const venueSpec = THEATER_VENUE_SPECS[activeScene.venueId] || THEATER_VENUE_SPECS.imperial_garden;
    const existingProse = String(activeScene.npcSpeech || activeScene.text || '').trim();
    const llmCont = await directAiTheaterTurn(
      {
        gameId,
        mode: 'continue',
        venue: { id: activeScene.venueId, title: activeScene.venueTitle, subtitle: venueSpec.subtitle },
        partner: activeScene.partner,
        perceivedView,
        turnCount: activeScene.turnCount || 1,
        maxTurns: activeScene.maxTurns || 6,
        trust: activeScene.trust ?? 50,
        fear: activeScene.fear ?? 30,
        tension: activeScene.tension ?? 40,
        history: activeScene.history || [],
        existingProse,
        playerTone: activeScene.lastPlayerTone || '温言抚慰',
        narrativeStyle: effStyle,
        proseLength: effLength,
        writerPreset: effPreset,
        customAuthorNote: effNote,
        hostStoryPrefix,
        aiConfig: cfg,
        useConversation,
      },
      agent,
      acceptAgent
    );

    const isConsort = activeScene.partner?.kind === 'consort' || activeScene.venueId === 'harem_night';
    const partnerName = activeScene.partner?.name || '对方';
    const street = inDisguise(activeScene.venueId, activeScene.partner);
    const offlineCont = activeScene.evening?.story
      ? partnerName + '将纸笺翻到背面，指给你看。「' + activeScene.evening.clue + '」'
      : street
      ? streetEncounter(activeScene.partner, '', 4, activeScene.partner.knowsIdentity).npcSpeech
      : isConsort
      ? `红烛悄然滴下一串烛泪，暖香在罗帐间愈发缱绻。${partnerName}微微抬眸望向天子，指尖轻轻摩挲着帝王温热的掌心，低声呢喃道：「外头雪深风紧，陛下今夜便多留片刻……莫急着去想六部那些烦心事，可好？」`
      : `殿内炉火噼啪轻响，茶烟袅袅散开。${partnerName}略一沉吟，复又趋前半步压低嗓音道：「陛下圣明洞鉴，方才臣尚有一句紧要隐情未敢直言——此事牵涉盘根错节，若圣上真欲雷霆一击，臣愿暗中先行查清脉络，再呈密折御览。」`;

    const previousQuestion = activeScene.lastPlayerInput || '';
    const topic = !street && !isConsort && !asksForContribution(previousQuestion) && fiscalTopic(previousQuestion);
    const addedText = (llmCont?.npcSpeech || (topic
      ? `${partnerName}又补了一句：「${fiscalAnswer(perceivedView, topic === 'grain' ? '欠饷' : '哪一镇存粮最少')}」`
      : offlineCont)).trim();
    if (existingProse.endsWith(addedText)) throw new Error('此段已写完，可用下方建议继续追问');
    const aiFallbackReason = llmCont ? null : resolveAiFallbackReason(agent);
    const combined = existingProse ? `${existingProse}\n\n${addedText}` : addedText;
    if (combined.length > 12000) throw new Error('本段已满，请另起一句继续对话');
    const versions = ensureVersions(nextScene);
    const curIdx = Math.max(0, Math.min(versions.length - 1, Number(nextScene.activeVersionIndex) || 0));
    versions[curIdx] = {
      ...versions[curIdx],
      npcSpeech: combined,
      partnerMood: llmCont?.partnerMood || versions[curIdx].partnerMood,
      innerThought: llmCont?.innerThought || versions[curIdx].innerThought,
      choices: llmCont?.choices?.length ? llmCont.choices : versions[curIdx].choices,
      source: llmCont?.source || 'offline_continue',
    };
    nextScene.versions = versions;
    nextScene.activeVersionIndex = curIdx;
    nextScene.npcSpeech = combined;
    nextScene.text = combined;
    nextScene.partnerMood = versions[curIdx].partnerMood;
    nextScene.innerThought = versions[curIdx].innerThought;
    if (versions[curIdx].choices?.length) nextScene.choices = versions[curIdx].choices;
    nextScene.aiFallbackReason = aiFallbackReason;
    nextScene.source = llmCont?.source || 'offline_continue';
    if (Array.isArray(nextScene.history) && nextScene.history.length > 0) {
      const last = nextScene.history[nextScene.history.length - 1];
      last.npcSpeech = combined;
      last.text = combined;
    }
    return {
      scene: nextScene,
      safeOps: [],
      followUpMemorial: null,
      aiFallbackReason,
      source: llmCont ? 'llm' : 'offline_continue',
    };
  }

  // Mode 0d: Tavern Swipe Regeneration (`重写` -> appends new version `versions[k]`)
  if (action === 'regenerate') {
    const nextScene = structuredClone(activeScene);
    const venueSpec = THEATER_VENUE_SPECS[activeScene.venueId] || THEATER_VENUE_SPECS.imperial_garden;
    const lastHist = Array.isArray(activeScene.history) && activeScene.history.length > 0
      ? activeScene.history[activeScene.history.length - 1]
      : null;
    const lastInput = activeScene.lastPlayerInput || lastHist?.playerAction?.text || '';
    const lastTone = activeScene.lastPlayerTone || lastHist?.playerAction?.tone || '温言抚慰';

    const llmRegen = await directAiTheaterTurn(
      {
        gameId,
        mode: lastInput ? 'regenerate' : 'open',
        venue: { id: activeScene.venueId, title: activeScene.venueTitle, subtitle: venueSpec.subtitle },
        partner: activeScene.partner,
        perceivedView,
        turnCount: activeScene.turnCount || 1,
        maxTurns: activeScene.maxTurns || 6,
        trust: activeScene.trust ?? 50,
        fear: activeScene.fear ?? 30,
        tension: activeScene.tension ?? 40,
        history: (activeScene.history || []).slice(0, -1),
        playerInput: lastInput,
        playerTone: lastTone,
        narrativeStyle: effStyle,
        proseLength: effLength,
        writerPreset: effPreset,
        customAuthorNote: effNote,
        hostStoryPrefix,
        aiConfig: cfg,
        useConversation,
      },
      agent,
      acceptAgent
    );

    const versions = ensureVersions(nextScene);
    const altCount = versions.length + 1;
    let newVersion;
    if (llmRegen) {
      newVersion = {
        id: `v_${activeScene.turnCount || 1}_${versions.length}`,
        npcSpeech: llmRegen.npcSpeech,
        stageDirection: llmRegen.stageDirection,
        partnerMood: llmRegen.partnerMood,
        innerThought: llmRegen.innerThought,
        choices: llmRegen.choices?.length ? llmRegen.choices : activeScene.choices,
        source: 'llm',
        label: `第${altCount}稿`,
      };
    } else {
      const isConsort = activeScene.partner?.kind === 'consort' || activeScene.venueId === 'harem_night';
      const pName = activeScene.partner?.name || '宫妃';
      if (isConsort) {
        const haremAlts = [
          {
            stageDirection: `红烛摇曳，鲛绡帐影轻晃，${pName}含情抬眸，指尖轻轻搭在天子袖口。`,
            npcSpeech: lastInput
              ? `听陛下轻声提及「${lastInput.slice(0, 24)}」，${pName}双颊微绯，眼波盈盈如春水，缓步依偎至御榻之侧低语道：「宫门深锁，夜雪无声，陛下白日为天下操劳，今夜在臣妾这儿，便只做一回寻常夫婿可好？」`
              : `殿内沉水香袅袅漫过织金红帐，${pName}褪去平日端肃礼数，轻解云鬓上的白玉步摇，含羞垂眸道：「外头雪紧风寒，臣妾早早温好了梅花酿与汤婆子，只盼陛下今夜不必再为前朝奏章费神，多陪臣妾说说话……」`,
            partnerMood: '柔情似水',
            innerThought: `（今夜烛影温柔，天子神色难得松弛，妾身须好生温存，莫让前朝烦忧惊扰良宵。）`,
          },
          {
            stageDirection: `烛花轻爆，暖香扑面，${pName}执起玉壶为天子满上一盏微温桂花酿，眉梢带着几分娇嗔。`,
            npcSpeech: `「陛下瞧瞧，方才还说要歇息，眉头却又悄悄皱起来了。」${pName}说着便伸出温软纤指，轻轻抚平天子眉心，气息温热地凑近耳畔呢喃：「六宫诸事与前朝折子明日再理也不迟，今夜红烛既燃，陛下眼里可只能有臣妾一人。」`,
            partnerMood: '娇嗔醋意',
            innerThought: `（听闻近来别宫姐妹颇受圣眷，今夜可得牢牢留住陛下心神才好。）`,
          },
        ];
        const pickedAlt = haremAlts[versions.length % haremAlts.length];
        newVersion = {
          id: `v_${activeScene.turnCount || 1}_${versions.length}`,
          npcSpeech: pickedAlt.npcSpeech,
          stageDirection: pickedAlt.stageDirection,
          partnerMood: pickedAlt.partnerMood,
          innerThought: pickedAlt.innerThought,
          choices: activeScene.choices?.length ? activeScene.choices : [],
          source: 'offline_romance',
          label: `第${altCount}稿`,
        };
      } else if (inDisguise(activeScene.venueId, activeScene.partner)) {
        const beat = streetEncounter(activeScene.partner, lastInput, activeScene.turnCount, activeScene.partner.knowsIdentity, true);
        newVersion = {
          ...beat, id: 'v_' + activeScene.turnCount + '_' + versions.length,
          choices: activeScene.choices, source: 'offline_director', label: '第' + altCount + '稿',
        };
      } else {
        const offlineAlt = advanceOfflineTheaterTurn(
          { ...activeScene, turnCount: Math.max(1, (activeScene.turnCount || 1) - 1) },
          { playerText: lastInput || '朕且听卿细陈底细', tone: lastTone, perceivedView }
        );
        newVersion = {
          id: `v_${activeScene.turnCount || 1}_${versions.length}`,
          npcSpeech: offlineAlt.npcSpeech,
          stageDirection: offlineAlt.stageDirection,
          partnerMood: offlineAlt.partnerMood,
          innerThought: offlineAlt.innerThought,
          choices: offlineAlt.choices?.length ? offlineAlt.choices : activeScene.choices,
          source: 'offline_director',
          label: `第${altCount}稿`,
        };
      }
    }

    const updatedVersions = [...versions, newVersion].slice(-5);
    const newIdx = updatedVersions.length - 1;
    const aiFallbackReason = llmRegen ? null : resolveAiFallbackReason(agent);
    nextScene.versions = updatedVersions;
    nextScene.activeVersionIndex = newIdx;
    nextScene.npcSpeech = newVersion.npcSpeech;
    nextScene.text = newVersion.npcSpeech;
    nextScene.stageDirection = newVersion.stageDirection;
    nextScene.partnerMood = newVersion.partnerMood;
    nextScene.innerThought = newVersion.innerThought;
    if (newVersion.choices?.length) nextScene.choices = newVersion.choices;
    nextScene.aiFallbackReason = aiFallbackReason;
    nextScene.source = newVersion.source;
    if (Array.isArray(nextScene.history) && nextScene.history.length > 0) {
      const last = nextScene.history[nextScene.history.length - 1];
      last.npcSpeech = newVersion.npcSpeech;
      last.text = newVersion.npcSpeech;
      last.stageDirection = newVersion.stageDirection;
      last.partnerMood = newVersion.partnerMood;
    }
    return {
      scene: nextScene,
      safeOps: [],
      followUpMemorial: null,
      aiFallbackReason,
      source: newVersion.source,
    };
  }

  // Mode A: Pure insight peek (`运起心术·察言观色`) without advancing the dramatic act
  if (revealInsight && !choiceId && !String(speech || '').trim()) {
    const nextScene = structuredClone(activeScene);
    if (nextScene.insightUnlocked) return { scene: nextScene, safeOps: [], source: 'insight' };
    nextScene.insightUnlocked = true;
    nextScene.tension = clamp100((nextScene.tension ?? 40) + 3);
    const insightSummary = '已洞察对方心声 · 帝王心术 +1';
    if (!nextScene.worldEffectsSummary.includes(insightSummary)) {
      nextScene.worldEffectsSummary = [insightSummary, ...nextScene.worldEffectsSummary].slice(0, 5);
    }
    return {
      scene: nextScene,
      safeOps: [
        {
          type: 'APPLY_EMPEROR_DELTA',
          talentKey: 'statecraft',
          talentDelta: 1,
          reason: '察言观色洞察人心',
        },
      ],
      followUpMemorial: null,
      source: 'insight',
    };
  }

  if (activeScene.concluded) {
    throw new Error('本幕戏已圆满收尾，请起驾回宫或再赴他处');
  }

  const chosenObj = choiceId
    ? (activeScene.choices || []).find(c => c.id === choiceId) || null
    : null;
  if (choiceId && !chosenObj) throw new Error('此建议已过期，请看当前答复后再宣谕');
  const playerText = String(speech || chosenObj?.label || '').trim();
  if (!playerText) {
    throw new Error('请点选一项抉择或输入御口宣谕');
  }
  if (playerText.length > 1600) throw new Error('每次宣谕请控制在 1600 字内');

  const chosenTone = EMPEROR_TONES.includes(tone)
    ? tone
    : chosenObj?.tone && EMPEROR_TONES.includes(chosenObj.tone)
      ? chosenObj.tone
      : '温言抚慰';

  const venueSpec = THEATER_VENUE_SPECS[activeScene.venueId] || THEATER_VENUE_SPECS.imperial_garden;
  const nextTurnCount = (activeScene.turnCount || 1) + 1;

  // Try LLM first, fall back cleanly to rich stateful offline engine
  let turnResult = await directAiTheaterTurn(
    {
      gameId,
      mode: 'turn',
      venue: { id: activeScene.venueId, title: activeScene.venueTitle, subtitle: venueSpec.subtitle },
      partner: activeScene.partner,
      perceivedView,
      turnCount: nextTurnCount,
      maxTurns: activeScene.maxTurns || 4,
      trust: activeScene.trust ?? 50,
      fear: activeScene.fear ?? 30,
      tension: activeScene.tension ?? 40,
      history: activeScene.history || [],
      playerInput: playerText,
      playerTone: chosenTone,
      narrativeStyle: effStyle,
      proseLength: effLength,
      writerPreset: effPreset,
      customAuthorNote: effNote,
      hostStoryPrefix,
      aiConfig: cfg,
      useConversation,
    },
    agent,
    acceptAgent
  );

  let aiFallbackReason = null;
  if (!turnResult) {
    aiFallbackReason = resolveAiFallbackReason(agent);
    turnResult = advanceOfflineTheaterTurn(activeScene, {
      playerText,
      tone: chosenTone,
      perceivedView,
    });
  }

  const street = inDisguise(activeScene.venueId, activeScene.partner);
  const knowsIdentity = street && (activeScene.partner.knowsIdentity || revealsIdentity(playerText));
  if (street && turnResult.concluded) {
    turnResult.followUpMemorial = streetMemorial(activeScene, turnResult.npcSpeech, perceivedView);
    turnResult.conclusionSummary = '前门散席，' + activeScene.partner.name +
      (knowsIdentity ? '已经知晓圣驾来访。' : '仍只当您是寻常茶客。');
    if (turnResult.followUpMemorial) {
      turnResult.worldEffectsSummary = [turnResult.followUpMemorial.title + '已呈御案，候旨处置'];
    }
  }

  // A request for figures never authorizes an operation inferred by the writing model.
  if (!street && fiscalTopic(playerText) && !asksForContribution(playerText) &&
      /[?？]|多少|如何|几日|几月|何处|能否|可否|奏明|查问/.test(playerText)) {
    turnResult.safeOps = [];
    turnResult.worldEffectsSummary = [];
    turnResult.followUpMemorial = null;
  }

  const nextTrust = clamp100((activeScene.trust ?? 50) + (turnResult.trustDelta || 0));
  const nextFear = clamp100((activeScene.fear ?? 30) + (turnResult.fearDelta || 0));
  const nextTension = clamp100((activeScene.tension ?? 40) + (turnResult.tensionDelta || 0));
  const effects = turnResult.worldEffectsSummary || [];
  const followUpMemorial = turnResult.followUpMemorial || null;

  const historyEntry = {
    turn: nextTurnCount,
    playerAction: {
      text: playerText,
      tone: chosenTone,
      stanceTag: chosenObj?.stanceTag || '御口宣谕',
    },
    speaker: activeScene.partner?.name || '近臣',
    stageDirection: turnResult.stageDirection,
    text: turnResult.npcSpeech,
    npcSpeech: turnResult.npcSpeech,
    partnerMood: turnResult.partnerMood,
    effects,
  };

  const statecraft = perceivedView?.emperorView?.talents?.statecraft ?? 52;
  const partnerKey = activeScene.partner?.id || activeScene.partner?.name || 'anon';
  const prevBond = Number(activeScene.bond) || 0;
  const bondDelta = (turnResult.trustDelta || 0) >= 8 ? 6 : (turnResult.fearDelta || 0) >= 12 ? 3 : 2;
  const nextBond = clamp100(prevBond + bondDelta);
  const quoteSnippet = playerText.slice(0, 42);
  const impressionLabel =
    nextFear >= 68
      ? '畏天威如雷霆，不敢轻瞒'
      : nextTrust >= 74
        ? '视天子为知己明君，倾心相报'
        : nextTrust <= 35
          ? '疑忌深重，表面顺从暗藏计较'
          : '谨慎侍奉，暗观圣意风向';

  // Plant a living AI foreshadow thread when a dramatic pivot or climax occurs!
  let plantedForeshadow = activeScene.plantedForeshadow || null;
  const shouldPlantForeshadow =
    !street && !plantedForeshadow &&
    !fiscalTopic(playerText) &&
    (nextTurnCount >= 2 && (Math.abs(turnResult.tensionDelta || 0) >= 10 || /密|账|盐|辽东|龙佩|把柄|外家|隐田|星/.test(playerText)));
  if (shouldPlantForeshadow) {
    const snap = getWorldCrisisSnapshot(perceivedView);
    const fsRng = new SeededRng(perceivedView?.meta?.seed ?? 20261225).fork(
      `foreshadow:${activeScene.id}:t${nextTurnCount}`
    );
    const dayNum = perceivedView?.emperorView?.dayNumber || perceivedView?.emperor?.dayNumber || 1;
    const dueDays = fsRng.nextInt(1, 2);
    const partnerName = activeScene.partner?.name || '近臣';
    if (activeScene.venueId === 'harem_night') {
      plantedForeshadow = {
        id: `fs_t${perceivedView?.meta?.turn || 1}_${activeScene.venueId}_${dayNum}`,
        title: `${partnerName}外家深夜密车`,
        sourceVenue: activeScene.venueTitle,
        seedSummary: `坤宁宫夜谈后，${partnerName}宫外外家似与江南绅商频通密信，数日内或将牵出前朝弹章。`,
        ownerName: partnerName,
        dueInDays: dueDays,
        severity: 'high',
        resolved: false,
      };
    } else if (activeScene.venueId === 'leopard_house') {
      plantedForeshadow = {
        id: `fs_t${perceivedView?.meta?.turn || 1}_${activeScene.venueId}_${dayNum}`,
        title: `${snap.worstGarrison.name}夜不收秘报`,
        sourceVenue: activeScene.venueTitle,
        seedSummary: `西苑校场论兵后，${partnerName}密令边镇夜不收探查关外敌营异动，数日后将递急折。`,
        ownerName: partnerName,
        dueInDays: dueDays,
        severity: 'high',
        resolved: false,
      };
    } else {
      plantedForeshadow = {
        id: `fs_t${perceivedView?.meta?.turn || 1}_${activeScene.venueId}_${dayNum}`,
        title: `${partnerName}所忧朝堂暗流`,
        sourceVenue: activeScene.venueTitle,
        seedSummary: `「${activeScene.venueTitle}」深谈后，${partnerName}正暗自串联旧部核查太仓与党争疑案。`,
        ownerName: partnerName,
        dueInDays: dueDays,
        severity: 'high',
        resolved: false,
      };
    }
  }

  const memoryUpdateOp = {
    type: 'UPDATE_NPC_MEMORY',
    personId: partnerKey,
    ...(knowsIdentity ? { knowsIdentity: true } : {}),
    ...(street && followUpMemorial ? { petitionTurn: perceivedView.meta.turn } : {}),
    name: activeScene.partner?.name || '近臣',
    kind: activeScene.partner?.kind || 'minister',
    impression: impressionLabel,
    trust: nextTrust,
    fear: nextFear,
    bond: nextBond,
    lastTopic: `${activeScene.venueTitle} · ${quoteSnippet}`,
    lastReply: turnResult.npcSpeech,
    rememberedQuote: quoteSnippet,
    secretKnown: Boolean(revealInsight) || Boolean(activeScene.insightUnlocked) || nextFear >= 70,
  };
  const memoryUpdatedNote = `「${activeScene.partner?.name || '对方'}」已铭记圣谕：${impressionLabel}`;
  const aiBadges = ['活人记忆已更新'];
  if (activeScene.recalledMemoryQuote) aiBadges.unshift('活人记忆回响');
  if (plantedForeshadow) aiBadges.push(`埋下伏笔：${plantedForeshadow.title}`);

  const turnVersion = {
    id: `v_${nextTurnCount}_0`,
    npcSpeech: turnResult.npcSpeech,
    stageDirection: turnResult.stageDirection,
    partnerMood: turnResult.partnerMood,
    innerThought: turnResult.innerThought,
    choices: turnResult.concluded ? [] : turnResult.choices || [],
    source: turnResult.source || 'offline_director',
    label: '初稿',
  };

  const nextScene = {
    ...structuredClone(activeScene),
    ...(knowsIdentity ? { partner: { ...activeScene.partner, knowsIdentity: true } } : {}),
    title: turnResult.title || activeScene.title,
    turnCount: nextTurnCount,
    narrativeStyle: effStyle,
    proseLength: effLength,
    partnerMood: turnResult.partnerMood,
    trust: nextTrust,
    fear: nextFear,
    tension: nextTension,
    bond: nextBond,
    insightUnlocked: Boolean(revealInsight) || statecraft >= 80,
    innerThought: turnResult.innerThought,
    stageDirection: turnResult.stageDirection,
    npcSpeech: turnResult.npcSpeech,
    text: turnResult.npcSpeech,
    choices: turnResult.concluded ? [] : turnResult.choices || [],
    versions: [turnVersion],
    activeVersionIndex: 0,
    lastPlayerInput: playerText,
    lastPlayerTone: chosenTone,
    worldEffectsSummary: effects,
    cumulativeEffects: [...(activeScene.cumulativeEffects || []), ...effects].slice(-12),
    memoryImpression: impressionLabel,
    memoryUpdatedNote,
    plantedForeshadow,
    aiBadges,
    history: [...(activeScene.history || []), historyEntry].slice(-10),
    concluded: Boolean(turnResult.concluded),
    conclusionSummary: turnResult.conclusionSummary || null,
    followUpMemorialTitle: followUpMemorial?.title || activeScene.followUpMemorialTitle || null,
    aiFallbackReason,
    source: turnResult.source || 'offline_director',
  };

  return {
    scene: nextScene,
    safeOps: turnResult.safeOps || [],
    memoryUpdateOp,
    plantedForeshadow: shouldPlantForeshadow ? plantedForeshadow : null,
    dailyLogLine: `${activeScene.venueTitle}：以「${chosenTone}」晤${activeScene.partner?.name || '近臣'}（${quoteSnippet.length > 26 ? `「${quoteSnippet.slice(0, 26)}…」` : `「${quoteSnippet}」`}）`,
    followUpMemorial,
    aiFallbackReason,
    source: nextScene.source,
  };
}
