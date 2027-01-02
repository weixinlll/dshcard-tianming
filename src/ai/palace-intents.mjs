import { isOvernight } from '../kernel/action-cost.mjs';
import { publicChanges } from './reign-journal.mjs';
import { ACTOR_ROLES } from '../kernel/contracts.mjs';
import { buildIndulgeOutcome, composeHaremChamberScene } from './ports.mjs';
import { buildAiWorldContext } from './context-builder.mjs';
import { openAfterCourtScene, buildHaremTheaterSceneFromChamber } from './scene-director.mjs';

export async function skipCourt({ engine, workingState, payload, gameId, agent, acceptAgent, useConversation, safeHostPrefix }) {
  const dest = ['harem', 'garden', 'night_market', 'leopard_house'].includes(payload.destination)
    ? payload.destination
    : 'harem';
  const perceived = engine.project(workingState, { latestOnly: true });
  const ctx = buildAiWorldContext(perceived);
  const outcome = buildIndulgeOutcome(dest, ctx.emperor, perceived);

  let nextState = workingState;
  const allEvents = [];
  const allReceipts = [];

  const skipRes = engine.executeOperations(
    nextState,
    [
      {
        type: 'SKIP_COURT_TO_HAREM',
        destination: dest,
        energyCost: 0,
        summary: outcome.headline,
      },
    ],
    { actorRole: ACTOR_ROLES.PLAYER }
  );
  if (skipRes.committed) {
    nextState = skipRes.state;
    allEvents.push(...skipRes.events);
    allReceipts.push(...skipRes.receipts);
  }

  // Record playful/dramatic backlash outcome AND inject 《恳请御朝疏》 once absent >= 3!
  const sysOps = [{ type: 'RECORD_DECREE_OUTCOME', outcome }];
  const absentAfter = nextState.emperor?.absentCourtStreak || 0;
  if (absentAfter >= 3) {
    const grandSec =
      Object.values(nextState.court.ministers || {}).find(m => m.officeId === 'grand_secretary')?.name ||
      '内阁首辅';
    sysOps.push({
      type: 'INJECT_EMERGENT_MEMORIAL',
      memorial: {
        id: `mem_plea_court_${nextState.meta.turn}_${absentAfter}`,
        templateId: `tpl_plea_court_${absentAfter >= 5 ? 'urgent' : 'normal'}`,
        category: 'lifestyle_backlash',
        authorId: null,
        authorName: `东林言官·联名急奏`,
        urgency: absentAfter >= 5 ? 'urgent' : 'high',
        emergent: true,
        source: 'lifestyle_backlash',
        title: `《恳请圣驾御门听政并防司礼代批揽权疏》`,
        excerpt: `臣等泣血上奏：皇上已连日免朝 ${absentAfter} 日，九边羽书积压、六科章奏多由内侍代批！伏乞陛下节制燕游，早临奉天殿以安天下臣民之心！`,
        cabinetDraft: `内阁首辅·${grandSec}票拟：天子虽可劳逸相济，然连日罢朝恐滋内廷专擅之患，请圣明垂察。`,
        secretWhisper: '厂卫密夹签：司礼监掌印已趁此机暗收数名外朝堂官门帖，若继续放手亦别有一番权谋玩法！',
        options: [
          {
            id: 'return_to_court_vigor',
            label: '朱批：朕知之矣！明日复御早朝，嘉勉直言清流',
            rescriptText: '言官忠爱可嘉，朕当振作精神复临奉天殿！',
            ops: [
              { type: 'SHIFT_COURT_FACTION', factionId: 'qingliu', powerDelta: 6 },
              { type: 'APPLY_EMPEROR_DELTA', prestigeDelta: 4, stressDelta: 5, reason: '纳谏复朝挽回圣望' },
            ],
          },
          {
            id: 'let_eunuch_rule',
            label: '朱批：知道了，继续交司礼监代拟票批，朕在深宫垂拱！',
            rescriptText: '无妨，大小庶务仍着司礼监与内阁协办，大事再奏朕知！',
            ops: [
              { type: 'SHIFT_COURT_FACTION', factionId: 'eunuch', powerDelta: 8, balanceDelta: -8 },
              { type: 'APPLY_EMPEROR_DELTA', stressDelta: -10, dreadDelta: -3, reason: '万历式垂拱深宫静养' },
            ],
          },
        ],
      },
    });
  }
  const sysRes = engine.executeOperations(nextState, sysOps, { actorRole: ACTOR_ROLES.SYSTEM });
  if (sysRes.committed) {
    nextState = sysRes.state;
    allEvents.push(...sysRes.events);
    allReceipts.push(...sysRes.receipts);
  }

  // Also optionally launch matching AI theater scene right away if requested!
  if (payload.openScene !== false) {
    const venueMap = {
      harem: 'harem_night',
      garden: 'imperial_garden',
      night_market: 'incognito_beijing',
      leopard_house: 'leopard_house',
    };
    const venueId = venueMap[dest] || 'harem_night';
    const opened = await openAfterCourtScene({
      venueId,
      partnerId: payload.partnerId || null,
      partnerKind: dest === 'harem' ? 'consort' : null,
      hostStoryPrefix: safeHostPrefix,
      aiConfig: nextState.emperor?.aiConfig || null,
      useConversation,
      perceivedView: engine.project(nextState, { latestOnly: true }),
      gameId,
      agent,
      acceptAgent,
    });
    const mount = engine.executeOperations(
      nextState,
      [{ type: 'SET_ACTIVE_AI_SCENE', scene: opened.scene }],
      { actorRole: ACTOR_ROLES.SYSTEM }
    );
    if (mount.committed) {
      nextState = mount.state;
      allEvents.push(...mount.events);
      allReceipts.push(...mount.receipts);
    }
  }

  return {
    state: nextState,
    events: allEvents,
    receipts: allReceipts,
    outcome,
    turnEnd: false,
  };
}

export async function visitChamber({ engine, workingState, kind, payload, cost, gameId, agent, acceptAgent, useConversation, safeHostPrefix }) {
  const consortId = String(payload.consortId || '').trim();
  const action = String(payload.action || 'wine').trim();
  const consort = workingState.harem?.consorts?.[consortId];
  if (!consort?.id) throw new Error('六宫玉牒查无此妃');
  const playerNote = String(payload.playerNote || payload.note || '').trim().slice(0, 160);
  if (action === 'free' && !playerNote) throw new Error('写一句今晚想说的话，或选一件想一起做的事');
  const { hand, caseKey, choice } = payload;
  const op = { type: 'INTIMATE_CHAMBER_ACTION', consortId, action, hand, caseKey, choice, note: playerNote };

  let nextState = workingState;
  const allEvents = [];
  const allReceipts = [];

  const actRes = engine.executeOperations(
    nextState,
    [op],
    { actorRole: ACTOR_ROLES.PLAYER, atomic: true }
  );
  if (!actRes.committed) {
    const reason = actRes.receipts.map(r => r.reason).filter(Boolean).join('；') || '当前无法施行此宫闱仪节';
    throw new Error(reason);
  }
  nextState = actRes.state;
  allEvents.push(...actRes.events);
  allReceipts.push(...actRes.receipts);

  const updatedConsort = nextState.harem?.consorts?.[consort.id] || consort;
  const chamberEvt = actRes.events?.find(e => e.type === 'HAREM_CHAMBER_ACTION')?.payload || {};
  const haremAiCfg = nextState.emperor?.aiConfig || {};
  const postActionPerceived = engine.project(nextState, { latestOnly: true });
  const sceneText = await composeHaremChamberScene(
    {
      consort: updatedConsort,
      action,
      perceivedView: postActionPerceived,
      narrativeStyle: payload.narrativeStyle || null,
      proseLength: payload.proseLength || null,
      writerPreset: payload.writerPreset ?? null,
      customAuthorNote: payload.customAuthorNote ?? null,
      hostStoryPrefix: safeHostPrefix,
      playerNote,
      outcomeMeta: chamberEvt,
      gameId,
      aiConfig: haremAiCfg,
      useConversation,
    },
    agent,
    acceptAgent
  );

  const actual = publicChanges(workingState, nextState, false);
  const effSummary = [chamberEvt.actionLabel, chamberEvt.evening?.result, ...actual, cost ? '精力 -1' : '本场已付',
    isOvernight({ kind, payload }) && (workingState.emperor.weekOfMonth === 4 ? '留宿并结算本月' : '留宿至下周'),
    chamberEvt.conceived && '诊出喜脉', action === 'petition' && '下周等她回信'].filter(Boolean).join(' · ');
  const shouldOpenTheater =
    !isOvernight({ kind, payload }) &&
    !['cold_palace', 'pardon', 'gift', 'promote'].includes(action) &&
    payload.openTheater !== false &&
    haremAiCfg.autoOpenHaremTheater !== false;

  const sysOps = [
    {
      type: 'UPDATE_NPC_MEMORY',
      personId: consort.id,
      name: updatedConsort.name,
      kind: 'consort',
      impression: action === 'cold_palace' ? '惊惧凄凉，心存幽怨' : sceneText.partnerMood || chamberEvt.actionLabel,
      trust: Math.min(100, (updatedConsort.favor ?? 70)),
      fear: action === 'cold_palace' ? 78 : 24,
      bond: Math.min(100, (updatedConsort.intimacy ?? 55) + 6),
      lastTopic: sceneText.headline,
      rememberedQuote: [chamberEvt.actionLabel, playerNote || sceneText.memoryQuote].filter(Boolean).join(' · ').slice(0, 150),
      lastReply: String(sceneText.whisperLine || sceneText.narrative).slice(-240),
      secretKnown:
        action === 'pillow_talk'
          ? String(sceneText.whisperLine || sceneText.memoryQuote || '枕边深宫密闻').slice(0, 64)
          : '',
    },
    {
      type: 'RECORD_DAILY_LOG',
      text: `${sceneText.headline}（${sceneText.memoryQuote}）`,
    },
    {
      type: 'RECORD_DECREE_OUTCOME',
      outcome: {
        kind: 'harem_chamber',
        decreeText: playerNote ? `「${playerNote}」` : `${consort.name} · ${chamberEvt.actionLabel}`,
        outcomeTier: chamberEvt.actionLabel,
        headline: sceneText.headline,
        narrative: sceneText.narrative,
        effectsSummary: effSummary,
        courtReaction: {
          speaker: updatedConsort.name,
          title: updatedConsort.title || '宫妃',
          line: sceneText.whisperLine,
        },
        source: sceneText.source,
      },
    },
  ];
  if (shouldOpenTheater) {
    const theaterScene = buildHaremTheaterSceneFromChamber({
      consort: updatedConsort,
      action,
      chamberScene: sceneText,
      evening: chamberEvt.evening,
      perceivedView: postActionPerceived,
      playerNote,
      effectsSummary: effSummary,
      aiConfig: haremAiCfg,
    });
    sysOps.push({ type: 'SET_ACTIVE_AI_SCENE', scene: theaterScene });
  }
  const saved = engine.executeOperations(nextState, sysOps, { actorRole: ACTOR_ROLES.SYSTEM, atomic: true });
  if (!saved.committed) throw new Error(saved.receipts.find(r => r.reason)?.reason || '起居注未能写入');
  nextState = saved.state;
  allEvents.push(...saved.events);
  allReceipts.push(...saved.receipts);
  if (sceneText.foreshadow) {
    const future = engine.executeOperations(nextState, [{ ...sceneText.foreshadow, type: 'PLANT_FORESHADOW_THREAD' }], { actorRole: ACTOR_ROLES.SYSTEM });
    if (future.committed) {
      nextState = future.state;
      allEvents.push(...future.events);
      allReceipts.push(...future.receipts);
    }
  }

  return {
    state: nextState,
    events: allEvents,
    receipts: allReceipts,
    chamberScene: sceneText,
    turnEnd: false,
  };
}
