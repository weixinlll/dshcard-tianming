import { eraTemplate } from '../data/scenarios/reign-language.mjs';
import { inDisguise, streetEncounter } from './incognito.mjs';
import { SeededRng } from '../kernel/rng.mjs';
import { fiscalAnswer, fiscalQuestions, fiscalTopic } from './fiscal-dialogue.mjs';
import { buildAiWorldContext, buildLifestyleDramaHint, buildAiImperialCounsel } from './context-builder.mjs';
import { clamp100 } from '../kernel/invariants.mjs';
import { directAiTheaterTurn } from './ports.mjs';
import {
  resolveAiFallbackReason,
  THEATER_VENUE_SPECS,
  resolveSpriteForPartner,
  pickPortraitForConsort,
  resolveTheaterPartner,
  getWorldCrisisSnapshot,
 } from './scene-cast.mjs';
import { buildOpeningOfflineDrama } from './scene-openings.mjs';

/**
 * Opens a brand-new Multi-Turn AI Theater Scene for Screen 12 (`START_AFTER_COURT_SCENE`)
 */
export async function openAfterCourtScene({
  venueId,
  partnerId = null,
  partnerKind = null,
  customTopic = '',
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
  const cleanTopic = String(customTopic || '').trim().slice(0, 80);
  const cfg = aiConfig || perceivedView?.emperorView?.aiConfig || {};
  const effStyle = narrativeStyle || cfg.narrativeStyle || (venueId === 'harem_night' ? 'palace_romance' : 'chronicle');
  const effLength = proseLength || cfg.proseLength || 'standard';
  const effPreset = writerPreset ?? cfg.writerPreset ?? '';
  const effNote = customAuthorNote ?? cfg.customAuthorNote ?? '';
  const spec = eraTemplate(perceivedView.meta.scenarioId, THEATER_VENUE_SPECS[venueId] || THEATER_VENUE_SPECS.imperial_garden);
  const seed = perceivedView?.meta?.seed ?? 20261225;
  const turn = perceivedView?.meta?.turn ?? 1;
  const doneCount = (perceivedView?.emperorView?.activitiesDoneThisMonth || []).length;
  const rng = new SeededRng(seed).fork(`open_theater:t${turn}:${spec.id}:${doneCount}:${partnerId || 'auto'}`);

  const partner = resolveTheaterPartner({
    venueId: spec.id,
    partnerId,
    partnerKind,
    perceivedView,
    rng,
  });
  const ctx = buildAiWorldContext(perceivedView);
  const snap = getWorldCrisisSnapshot(perceivedView);
  const lifestyleHint = buildLifestyleDramaHint(ctx.emperor);

  // Merge any venue metadata provided by emperor-life-domain's `emperorView.venues`
  const domainVenue = Array.isArray(perceivedView?.emperorView?.venues)
    ? perceivedView.emperorView.venues.find(v => v.id === spec.id)
    : null;
  const venueMeta = {
    ...spec,
    title: domainVenue?.title || spec.title,
    subtitle: domainVenue?.subtitle || spec.subtitle,
    backdropKey: domainVenue?.backdropKey || spec.backdropKey,
  };

  // Apply live NPC long-term memory recall inside opening scene!
  const npcMemories = perceivedView?.emperorView?.npcMemories || perceivedView?.emperor?.npcMemories || {};
  const partnerKey = partner.id || partner.name;
  const existingMem = partnerKey ? npcMemories[partnerKey] || null : null;
  const street = inDisguise(spec.id, partner);
  if (street && existingMem?.knowsIdentity) partner.knowsIdentity = true;
  const rememberedQuotes = Array.isArray(existingMem?.rememberedQuotes)
    ? existingMem.rememberedQuotes
    : [];
  // Prefer the most memorable / longest promise quote from the player (not just the last short line)
  const recalledMemoryQuote =
    rememberedQuotes.length > 0
      ? rememberedQuotes.reduce((best, q) => (String(q).length >= String(best).length ? q : best), rememberedQuotes[0])
      : null;
  const memImpression = existingMem?.impression || null;
  const memTrust = typeof existingMem?.trust === 'number' ? existingMem.trust : null;
  const memFear = typeof existingMem?.fear === 'number' ? existingMem.fear : null;
  const memBond = typeof existingMem?.bond === 'number' ? existingMem.bond : 0;

  // Try online LLM first; seamlessly fall back to rich offline director
  let opening = await directAiTheaterTurn(
    {
      gameId,
      mode: 'open',
      venue: venueMeta,
      partner,
      perceivedView,
      turnCount: 1,
      maxTurns: spec.maxTurns,
      trust: memTrust ?? 54,
      fear: memFear ?? 30,
      tension: 42,
      history: [],
      npcMemory: existingMem,
      recalledMemoryQuote,
      customTopic: cleanTopic,
      lifestyleHint,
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

  let trust = memTrust ?? 54;
  let fear = memFear ?? 30;
  let tension = 42;
  let title = `${venueMeta.title} · ${partner.name}`;
  let safeOps = [];
  let worldEffectsSummary = [];
  let aiFallbackReason = null;

  if (opening) {
    title = opening.title || title;
    trust = clamp100((memTrust ?? 54) + (opening.trustDelta || 0));
    fear = clamp100((memFear ?? 30) + (opening.fearDelta || 0));
    tension = clamp100(42 + (opening.tensionDelta || 0));
    safeOps = opening.safeOps || [];
    worldEffectsSummary = opening.worldEffectsSummary || [];
  } else {
    aiFallbackReason = resolveAiFallbackReason(agent);
    const offline = street
      ? streetEncounter(partner, cleanTopic, 1, partner.knowsIdentity)
      : eraTemplate(perceivedView.meta.scenarioId, buildOpeningOfflineDrama(spec.id, partner, snap, perceivedView));
    title = offline.title;
    trust = memTrust !== null ? Math.round(memTrust * 0.65 + offline.trust * 0.35) : offline.trust;
    fear = memFear !== null ? Math.round(memFear * 0.65 + offline.fear * 0.35) : offline.fear;
    tension = offline.tension;
    let openingSpeech = offline.npcSpeech;
    const openingTopic = !street && partner.kind !== 'consort' && fiscalTopic(cleanTopic);
    if (openingTopic) {
      openingSpeech = fiscalAnswer(perceivedView, cleanTopic);
    } else if (cleanTopic && !street) {
      openingSpeech = `（天子此番特为「${cleanTopic}」召晤。）${openingSpeech}`;
    }
    if (street && recalledMemoryQuote) {
      openingSpeech = '「' + (partner.knowsIdentity ? '陛下' : '客官') + '，上回那句『' +
        recalledMemoryQuote.slice(0, 26) + '』，我还记着。」' + openingSpeech;
    } else if (recalledMemoryQuote) {
      openingSpeech = `「陛下……${partner.kind === 'consort' ? '妾身' : '臣'}至今还记得前回陛下亲口说过『${recalledMemoryQuote.slice(0, 26)}』，故而今日绝不敢相欺。」${openingSpeech}`;
    } else if (lifestyleHint && (spec.id === 'harem_night' || spec.id === 'private_banquet')) {
      openingSpeech = `${
        ctx.emperor.absentCourtStreak >= 2
          ? `（外朝已议论圣上连日未朝 ${ctx.emperor.absentCourtStreak} 日，司礼监代拟票批。）`
          : `（近日圣驾眷恋深宫 ${ctx.emperor.haremDaysStreak} 日，六宫喜气盈门。）`
      }${openingSpeech}`;
    }
    opening = {
      npcSpeech: openingSpeech,
      stageDirection: offline.stageDirection,
      partnerMood: memFear !== null && memFear >= 68 ? '余悸未消' : offline.partnerMood,
      innerThought: !street && recalledMemoryQuote
        ? `（天子连前回那句『${recalledMemoryQuote.slice(0, 18)}』都记在心上，此番对答更须斟酌分寸！）${offline.innerThought}`
        : offline.innerThought,
      choices: openingTopic ? fiscalQuestions(openingTopic) : offline.choices,
      source: 'offline_director',
    };
  }

  const statecraft = perceivedView?.emperorView?.talents?.statecraft ?? 52;
  const autoInsight = statecraft >= 80;
  const aiBadges = [];
  if (recalledMemoryQuote) aiBadges.push('活人记忆回响');
  if ((perceivedView?.emperorView?.foreshadowThreads || []).some(t => !t.resolved)) {
    aiBadges.push('暗线伏笔联动');
  }

  const counselHints = buildAiImperialCounsel(perceivedView);
  const initialVersion = {
    id: `v_1_0`,
    npcSpeech: opening.npcSpeech,
    stageDirection: opening.stageDirection,
    partnerMood: opening.partnerMood,
    innerThought: opening.innerThought,
    choices: opening.choices,
    source: opening.source || 'offline_director',
    label: '初稿',
  };
  const scene = {
    id: `scene_t${turn}_${spec.id}_${perceivedView.emperorView.dayNumber}_${perceivedView.meta.actionRevision || 0}_${doneCount + 1}`,
    venueId: spec.id,
    venueTitle: venueMeta.title,
    title,
    backdropKey: venueMeta.backdropKey,
    atmosphereKind: spec.atmosphereKind,
    turnCount: 1,
    maxTurns: spec.maxTurns,
    partner: {
      ...partner,
      spriteKey: partner.spriteKey || resolveSpriteForPartner(partner),
    },
    spriteKey: partner.spriteKey || resolveSpriteForPartner(partner),
    narrativeStyle: effStyle,
    proseLength: effLength,
    partnerMood: opening.partnerMood,
    trust,
    fear,
    tension,
    bond: memBond,
    insightUnlocked: autoInsight,
    innerThought: opening.innerThought,
    stageDirection: opening.stageDirection,
    npcSpeech: opening.npcSpeech,
    text: opening.npcSpeech,
    choices: opening.choices,
    versions: [initialVersion],
    activeVersionIndex: 0,
    lastPlayerInput: '',
    lastPlayerTone: '温言抚慰',
    worldEffectsSummary,
    cumulativeEffects: [...worldEffectsSummary],
    recalledMemoryQuote,
    memoryImpression: memImpression,
    memoryUpdatedNote: recalledMemoryQuote
      ? `已唤起「${partner.name}」对圣上过往言行之记忆`
      : null,
    plantedForeshadow: null,
    aiBadges,
    aiAdvisorHints: counselHints,
    history: [
      {
        turn: 1,
        playerAction: null,
        speaker: partner.name,
        stageDirection: opening.stageDirection,
        text: opening.npcSpeech,
        npcSpeech: opening.npcSpeech,
        partnerMood: opening.partnerMood,
        effects: worldEffectsSummary,
      },
    ],
    concluded: false,
    conclusionSummary: null,
    followUpMemorialTitle: null,
    aiFallbackReason,
    source: opening.source || 'offline_director',
  };

  return {
    scene,
    venueSpec: venueMeta,
    activityOp: {
      type: 'PERFORM_EMPEROR_ACTIVITY',
      venueId: spec.id,
      venueTitle: venueMeta.title,
      ...spec.activityDelta,
      summary: `退朝赴「${venueMeta.title}」，与${partner.title}·${partner.name}对晤`,
    },
    openingSafeOps: safeOps,
    aiFallbackReason,
    source: scene.source,
  };
}

/**
 * Mounts a Harem Chamber Intimate Scene (`HAREM_CHAMBER_INTIMATE`) directly into the In-Card
 * Full-Screen Tavern-Grade Longform Theater (`Screen 12`) so players can keep flirting, continuing,
 * swiping, or editing seamlessly without ever switching back to Tavern chat!
 */
export function buildHaremTheaterSceneFromChamber({
  consort,
  action = 'bedchamber',
  chamberScene,
  evening,
  perceivedView,
  playerNote = '',
  effectsSummary = '',
  aiConfig = null,
} = {}) {
  const cfg = aiConfig || perceivedView?.emperorView?.aiConfig || {};
  const turn = perceivedView?.meta?.turn ?? 1;
  const consortId = consort?.id || 'c_empress_zhou';
  const consortName = consort?.name || '六宫佳人';
  const consortTitle = consort?.title || consort?.rankTitle || '宫妃';
  const partner = {
    id: consortId,
    name: consortName,
    title: consortTitle,
    kind: 'consort',
    rankId: consort?.rankId || '',
    factionName: '后宫玉牒',
    bio: consort?.bio || '蕙质兰心，深宫长伴',
    portraitKey: pickPortraitForConsort(consort),
    spriteKey: perceivedView?.haremView?.consorts?.[consortId]?.spriteKey || resolveSpriteForPartner({ ...consort, kind: 'consort' }),
  };

  const prose = String(chamberScene?.narrative || '').trim();
  const whisper = String(chamberScene?.whisperLine || '').trim();
  const fullSpeech = whisper && !prose.includes(whisper) ? `${prose}\n\n${consortName}轻声道：「${whisper}」` : prose;
  const stageDir =
    chamberScene?.stageDirection ||
    `红烛映帐，${consortName}${chamberScene?.partnerMood || '含情垂眸'}，暖香漫过鲛绡罗帷。`;
  const choices =
    Array.isArray(chamberScene?.choices) && chamberScene.choices.length > 0
      ? chamberScene.choices
      : [
          {
            id: `harem_ch_${turn}_1`,
            stanceTag: '温存',
            tone: '温言抚慰',
            label: `揽${consortName}入怀轻声安抚，续写今夜红帐温情`,
            previewHint: '情愫升温 · 续写缠绵',
          },
          {
            id: `harem_ch_${turn}_2`,
            stanceTag: '戏谑',
            tone: '随性戏谑',
            label: `含笑轻挑她的下颌打趣，逗她吐露心底醋意`,
            previewHint: '氛围旖旎 · 撩拨心弦',
          },
          {
            id: `harem_ch_${turn}_3`,
            stanceTag: '密语',
            tone: '笑里藏刀',
            label: `趁枕边耳语顺势打探外家与前朝秘辛`,
            previewHint: '前朝暗线 · 枕边探密',
          },
        ];

  const effectsArr = effectsSummary ? effectsSummary.split(' · ') : [];
  const trust = clamp100(Number(consort?.favor ?? 70));
  const fear = clamp100(Number(consort?.jealousy ?? 24));
  const tension = clamp100(Math.max(45, Number(consort?.intimacy ?? 60)));

  const initialVersion = {
    id: `v_1_0`,
    npcSpeech: fullSpeech,
    stageDirection: stageDir,
    partnerMood: chamberScene?.partnerMood || '含情脉脉',
    innerThought: chamberScene?.innerThought || whisper || '红烛长夜，妾身唯愿圣心常留此间。',
    choices,
    source: chamberScene?.source || 'offline_romance',
    label: '初稿',
  };

  return {
    id: `scene_harem_t${turn}_${perceivedView.emperorView.dayNumber}_${perceivedView.meta.actionRevision || 0}_${consortId}_${action}`,
    venueId: 'harem_night',
    venueTitle: evening?.story || evening?.label || '椒房夜话',
    evening,
    chamberAction: action,
    title: chamberScene?.headline || `红帐夜话 · ${consortName}`,
    backdropKey: 'bg_08_kunning_snow.jpg',
    atmosphereKind: 'snow',
    turnCount: 1,
    maxTurns: 8,
    partner,
    spriteKey: partner.spriteKey,
    narrativeStyle: cfg.narrativeStyle || 'palace_romance',
    proseLength: cfg.proseLength || 'standard',
    partnerMood: initialVersion.partnerMood,
    trust,
    fear,
    tension,
    bond: clamp100(Number(consort?.intimacy ?? 58)),
    insightUnlocked: Boolean(Number(consort?.intimacy ?? 50) >= 50),
    innerThought: initialVersion.innerThought,
    stageDirection: stageDir,
    npcSpeech: fullSpeech,
    text: fullSpeech,
    choices,
    versions: [initialVersion],
    activeVersionIndex: 0,
    lastPlayerInput: String(playerNote || '').trim(),
    lastPlayerTone: '温言抚慰',
    worldEffectsSummary: effectsArr,
    cumulativeEffects: [...effectsArr],
    recalledMemoryQuote: chamberScene?.memoryQuote || null,
    memoryImpression: '红烛恩浓，情愫渐深',
    memoryUpdatedNote: consortName + '记下了今晚的话',
    plantedForeshadow: chamberScene?.foreshadow || null,
    aiBadges: ['后宫红帐长文', chamberScene?.source === 'llm' ? '专属角色子代理' : '本地演义'],
    aiAdvisorHints: buildAiImperialCounsel(perceivedView),
    history: [
      {
        turn: 1,
        playerAction: playerNote ? { text: String(playerNote).slice(0, 120), tone: '温言抚慰', stanceTag: evening?.label || '宣召' } : null,
        speaker: consortName,
        stageDirection: stageDir,
        text: fullSpeech,
        npcSpeech: fullSpeech,
        partnerMood: initialVersion.partnerMood,
        effects: effectsArr,
      },
    ],
    concluded: false,
    conclusionSummary: null,
    followUpMemorialTitle: null,
    aiFallbackReason: chamberScene?.aiFallbackReason || null,
    source: chamberScene?.source || 'offline_romance',
  };
}
