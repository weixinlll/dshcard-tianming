/**
 * Layer 3 Unified AI World Context Builder (`src/ai/context-builder.mjs`)
 * Single source of truth for assembling structured, information-fog-safe dynasty snapshots
 * across ALL AI engines (Freeform Edict, Monthly Drama Director, Multi-Turn Theater,
 * Policy Tech-Tree Custom Sprouting, Nightly Sleep Dreams, and Kunyu Global Diplomacy).
 *
 * Adding a new domain slice or swapping LLM models only requires updating this module.
 */

import { clamp100 } from '../kernel/invariants.mjs';

export function buildAiWorldContext(
  perceivedView,
  {
    viewerRole = 'emperor',
    ministerId = null,
    consortId = null,
    regionId = null,
  } = {}
) {
  const cal = perceivedView?.calendar || {};
  const fis = perceivedView?.fiscalView || {};
  const empView = perceivedView?.emperorView || perceivedView?.emperor || {};
  const empRaw = perceivedView?.emperor || {};
  const dip = perceivedView?.diplomacyView || {};
  const mil = perceivedView?.militaryView || {};
  const strata = perceivedView?.strataView || {};
  const esp = perceivedView?.espionageView || {};
  const court = perceivedView?.courtView || {};
  const harem = perceivedView?.haremView || {};
  const latestChronicle = perceivedView?.chronicleView?.entries?.at(-1) || null;

  const psiEst = strata.psiEstimate || { low: 45, high: 55 };
  const realmMorale = clamp100(100 - Math.round((psiEst.low + psiEst.high) / 2));

  const ministersList = Object.values(court.ministers || {});
  const activeMinisters = ministersList.filter(m => m.officeId);
  const consortsList = Object.values(harem.consorts || {});
  const garrisonsList = Object.values(mil.garrisons || {});
  const worstGarrison =
    [...garrisonsList].sort(
      (a, b) => (b.arrearsMonths || 0) - (a.arrearsMonths || 0) || (a.supplyDays || 0) - (b.supplyDays || 0)
    )[0] || null;

  const npcMemories = empView.npcMemories || empRaw.npcMemories || {};
  const foreshadowThreads = Array.isArray(empView.foreshadowThreads)
    ? empView.foreshadowThreads
    : Array.isArray(empRaw.foreshadowThreads)
      ? empRaw.foreshadowThreads
      : [];
  const openForeshadow = foreshadowThreads.filter(t => t && !t.resolved);

  const emperorSummary = {
    name: empView.name || empRaw.name || '天子',
    age: empView.age ?? empRaw.age ?? 18,
    health: empView.health ?? empRaw.health ?? 82,
    stress: empView.stress ?? empRaw.stress ?? 24,
    energy: empView.energy ?? empRaw.energy ?? 6,
    maxEnergy: empView.maxEnergy ?? empRaw.maxEnergy ?? 6,
    prestige: empView.prestige ?? empRaw.prestige ?? 55,
    dread: empView.dread ?? empRaw.dread ?? 35,
    mood: empView.mood || empRaw.mood || '沉稳',
    dayPhase: empView.dayPhase || empRaw.dayPhase || 'morning_court',
    dayNumber: empView.dayNumber ?? empRaw.dayNumber ?? 1,
    personaTitle: empView.personaTitle || empRaw.personaTitle || '勤政新君',
    reputationTraits: Array.isArray(empView.reputationTraits)
      ? empView.reputationTraits
      : Array.isArray(empRaw.reputationTraits)
        ? empRaw.reputationTraits
        : ['初登大宝'],
    absentCourtStreak: empView.absentCourtStreak ?? empRaw.absentCourtStreak ?? 0,
    haremDaysStreak: empView.haremDaysStreak ?? empRaw.haremDaysStreak ?? 0,
    lifestyleStyle: empView.lifestyleStyle || empRaw.lifestyleStyle || 'balanced',
    freedomStatusLabel: empView.freedomStatusLabel || '励精图治',
  };

  const baseDigest = {
    era: `${cal.dynastyName || '大明'}·${cal.eraName || '崇祯'}${cal.eraYear || 1}年${cal.month || 1}月（${cal.season || '冬'}）`,
    treasuryReported: fis.treasuryReported ?? 0,
    arrearsReported: fis.arrearsReported ?? 0,
    granaryReported: fis.granaryReported ?? 0,
    realmMorale,
    psiRange: psiEst,
    seaBanPolicy: dip.seaBanPolicy || 'strict',
    worstGarrison: worstGarrison
      ? {
          id: worstGarrison.id,
          name: worstGarrison.name,
          arrearsMonths: worstGarrison.arrearsMonths,
          supplyDays: worstGarrison.supplyDays,
          morale: worstGarrison.morale,
        }
      : null,
    recentCourtAnnals: latestChronicle?.literaryProse || '',
    emperorPersona: {
      personaTitle: emperorSummary.personaTitle,
      mood: emperorSummary.mood,
      absentCourtStreak: emperorSummary.absentCourtStreak,
      haremDaysStreak: emperorSummary.haremDaysStreak,
      lifestyleStyle: emperorSummary.lifestyleStyle,
      freedomStatusLabel: emperorSummary.freedomStatusLabel,
      reputationTraits: emperorSummary.reputationTraits,
    },
  };

  if (viewerRole === 'consort' && consortId) {
    const consort = harem.consorts?.[consortId] || null;
    const kinMinisters = ministersList.filter(
      m => consort?.clanId && m.clanId === consort.clanId
    );
    return Object.freeze({
      role: 'consort',
      digest: Object.freeze({
        ...baseDigest,
        viewerConsortId: consortId,
        consortName: consort?.name || '',
        consortTitle: consort?.title || '',
        favor: consort?.favor ?? 50,
        clanKinNames: kinMinisters.map(k => k.name),
        clanKinDisgraced: kinMinisters.some(k => k.disgraced),
      }),
      emperor: emperorSummary,
      npcMemory: npcMemories[consortId] || null,
      openForeshadow: openForeshadow.slice(0, 4),
    });
  }

  if (viewerRole === 'minister' && ministerId) {
    const minister = court.ministers?.[ministerId] || null;
    return Object.freeze({
      role: 'minister',
      digest: Object.freeze({
        ...baseDigest,
        viewerMinisterId: ministerId,
        ministerName: minister?.name || '',
        officeTitle: minister?.officeTitle || '',
        factionName: minister?.factionName || '',
        isUnderSecretBlackmail: Boolean(minister?.blackmailed),
      }),
      emperor: emperorSummary,
      npcMemory: npcMemories[ministerId] || null,
      openForeshadow: openForeshadow.slice(0, 4),
    });
  }

  const worldNodes = dip.worldNodes || {};
  const focusedWorldNode = regionId ? worldNodes[regionId] || null : null;

  return Object.freeze({
    role: 'emperor',
    digest: Object.freeze({
      ...baseDigest,
      innerTreasury: fis.innerTreasury ?? 0,
      treasuryAuditedEstimate: fis.treasuryAuditedEstimate,
      activeAgents: `${esp.agentsActive ?? 0}/${esp.agentsTotal ?? 8}`,
      customReformsCount: Array.isArray(fis.customReformNodes) ? fis.customReformNodes.length : 0,
    }),
    emperor: emperorSummary,
    activeMinisters: activeMinisters.map(m => ({
      id: m.id,
      name: m.name,
      officeId: m.officeId,
      officeTitle: m.officeTitle,
      factionId: m.factionId,
      factionName: m.factionName,
      blackmailed: Boolean(m.blackmailed),
    })),
    consorts: consortsList.map(c => ({
      id: c.id,
      name: c.name,
      title: c.title,
      favor: c.favor,
      clanId: c.clanId || null,
    })),
    garrisons: garrisonsList.map(g => ({
      id: g.id,
      name: g.name,
      arrearsMonths: g.arrearsMonths,
      supplyDays: g.supplyDays,
      morale: g.morale,
    })),
    npcMemories,
    openForeshadow,
    dailyLog: Array.isArray(empView.dailyLog) ? empView.dailyLog.slice(-8) : [],
    worldState: {
      seaBanPolicy: dip.seaBanPolicy || 'strict',
      worldNodes,
      focusedWorldNode,
      expeditions: Array.isArray(dip.expeditions) ? dip.expeditions : [],
    },
  });
}

export function buildLifestyleDramaHint(emperorSummary) {
  const absent = emperorSummary?.absentCourtStreak || 0;
  const harem = emperorSummary?.haremDaysStreak || 0;
  if (absent >= 3 && harem >= 2) {
    return '【深宫倦政 · 司礼代批】皇上已连日罢朝眷恋椒房，外朝言官惶愤激辩、司礼监内侍趁机代批揽权，后宫枕边风盛极一时。';
  }
  if (absent >= 2) {
    return '【连日未朝】天子近日怠于临朝，百官在奉天门交头接耳，清流御史蠢蠢欲动拟呈《恳请御朝疏》。';
  }
  if (harem >= 2) {
    return '【春宵苦短】天子近来流连后宫，六宫喜色盈门，前朝外戚颇为得意而清流侧目。';
  }
  return '';
}

/**
 * Truly Actionable AI Imperial Counsel (`buildAiImperialCounsel`)
 * Dynamically reads live fiscal arrears, Jinyiwei hooks, harem jealousy/pregnancy,
 * policy reforms, absent-court streaks, and Kunyu world opportunities to produce
 * 3 crisp, high-IQ, one-click executable strategic counsels (`ops[]`).
 */
export function buildAiImperialCounsel(perceivedView) {
  const advices = [];
  const fis = perceivedView?.fiscalView || {};
  const court = perceivedView?.courtView || {};
  const esp = perceivedView?.espionageView || {};
  const mil = perceivedView?.militaryView || {};
  const harem = perceivedView?.haremView || {};
  const dip = perceivedView?.diplomacyView || {};
  const emp = perceivedView?.emperorView || perceivedView?.emperor || {};
  const strata = perceivedView?.strataView || {};
  const psiEst = strata.psiEstimate || { low: 45, high: 55 };
  const realmMorale = clamp100(100 - Math.round((psiEst.low + psiEst.high) / 2));

  const ministers = Object.values(court.ministers || {});
  const grandSec = ministers.find(m => m.officeId === 'grand_secretary') || ministers[0];
  const revMin = ministers.find(m => m.officeId === 'ministry_revenue') || grandSec;
  const jinyiwei = ministers.find(m => m.officeId === 'jinyiwei_commander') || grandSec;
  const warMin = ministers.find(m => m.officeId === 'ministry_war') || grandSec;
  const consorts = Object.values(harem.consorts || {});

  // 1. Unconsumed investigated Jinyiwei hook -> massive silver seizure!
  const readyHookEntry = Object.entries(esp.hooks || {}).find(
    ([mId, hk]) => hk?.investigated && !hk?.consumed && court.ministers?.[mId]
  );
  if (readyHookEntry) {
    const [mId, hk] = readyHookEntry;
    const mName = court.ministers[mId].name;
    advices.push({
      id: `counsel_hook_${mId}`,
      tag: '厂卫秘计',
      advisor: jinyiwei ? `${jinyiwei.officeTitle}·${jinyiwei.name}` : '北镇抚司',
      title: `籍没「${mName}」私庄，一举充实太仓`,
      insight: `${mName}把柄（${hk.strength === 'strong' ? '铁证如山' : '确凿可凭'}）已入北镇抚司黑档，抄没私庄立解燃眉欠饷。`,
      impactNote: hk.strength === 'strong' ? '预计追缴约 28 万两并压降贪腐' : '预计追缴约 11 万两并压降贪腐',
      ops: [
        { type: 'CONFISCATE_ILLICIT_ESTATE', ministerId: mId },
        { type: 'CONSUME_MINISTER_HOOK', ministerId: mId },
      ],
    });
  }

  // 2. Frontier arrears / low supply crisis -> transfer inner treasury or emergency grain
  const criticalGarrison = Object.values(mil.garrisons || {}).find(
    g => g.arrearsMonths >= 3 || g.supplyDays < 24
  );
  if (criticalGarrison && (fis.innerTreasury ?? 0) >= 200000 && (fis.arrearsReported ?? 0) >= 150000) {
    advices.push({
      id: 'counsel_inner_relief',
      tag: '度支救急',
      advisor: revMin ? `${revMin.officeTitle}·${revMin.name}` : '户部尚书',
      title: '发内帑二十万两平息九边欠饷',
      insight: `${criticalGarrison.name}已欠饷 ${criticalGarrison.arrearsMonths} 月、存粮 ${criticalGarrison.supplyDays} 日。先行垫饷稳军心，远胜哗变后再兴兵。`,
      impactNote: '直减积欠 20 万两 · 稳固边军士气',
      ops: [{ type: 'TRANSFER_INNER_TREASURY', amount: 200000 }],
    });
  } else if (criticalGarrison && (fis.granaryReported ?? 0) >= 300000) {
    advices.push({
      id: `counsel_grain_${criticalGarrison.id}`,
      tag: '军机急策',
      advisor: warMin ? `${warMin.officeTitle}·${warMin.name}` : '兵部尚书',
      title: `八百里加急驰援${criticalGarrison.name}`,
      insight: `${criticalGarrison.name}粮道吃紧（仅余 ${criticalGarrison.supplyDays} 日），速调京通漕粮二十五万石可保无虞。`,
      impactNote: '下月抵镇增粮约 20 日 · 提振军心',
      ops: [{ type: 'ALLOCATE_EMERGENCY_SUPPLY', garrisonId: criticalGarrison.id }],
    });
  }

  // 3. Harem jealousy / pregnancy emotional diplomacy!
  const pregnantConsort = consorts.find(c => (c.pregnancyMonths || 0) > 0);
  const jealousConsort = [...consorts].sort((a, b) => (b.jealousy || 0) - (a.jealousy || 0))[0];
  if (pregnantConsort && advices.length < 3) {
    advices.push({
      id: `counsel_pregnant_${pregnantConsort.id}`,
      tag: '六宫祥瑞',
      advisor: '尚宫局女史',
      title: `厚赏怀胎的「${pregnantConsort.name}」安胎固本`,
      insight: `${pregnantConsort.name}已身怀六甲 ${pregnantConsort.pregnancyMonths} 月，此时赐珠翠温言慰抚，既安皇嗣亦稳后宫人心。`,
      impactNote: '恩宠与凤体俱增 · 压抑宫闱暗算',
      ops: [{ type: 'INTIMATE_CHAMBER_ACTION', consortId: pregnantConsort.id, action: 'gift' }],
    });
  } else if (jealousConsort && (jealousConsort.jealousy || 0) >= 48 && advices.length < 3) {
    advices.push({
      id: `counsel_jealous_${jealousConsort.id}`,
      tag: '深宫平衡',
      advisor: '司礼监掌印',
      title: `赐酒温抚心怀酸意的「${jealousConsort.name}」`,
      insight: `${jealousConsort.name}近日醋意渐炽（醋意 ${jealousConsort.jealousy}），恐生宫斗争风或借外家生事，一盏合卺微醺即可化解。`,
      impactNote: '大幅平抑醋意 · 增进情愫',
      ops: [{ type: 'INTIMATE_CHAMBER_ACTION', consortId: jealousConsort.id, action: 'wine' }],
    });
  }

  // 4. Unlaunched key reform (kaocheng / maritime)
  const kaocheng = fis.reforms?.kaocheng;
  if (advices.length < 3 && kaocheng && !kaocheng.unlocked && (kaocheng.progress ?? 0) === 0 && (fis.treasuryReported ?? 0) >= 220000) {
    advices.push({
      id: 'counsel_kaocheng',
      tag: '梅树新政',
      advisor: grandSec ? `${grandSec.officeTitle}·${grandSec.name}` : '内阁首辅',
      title: '颁诏重开《考成法》振刷百司',
      insight: '政令拖沓、库账虚报皆源于无人销号。先立考成总纲，即可点亮整条吏治梅树并逐步压降贪腐。',
      impactNote: '开启考成变法 · 政令执行率跃升',
      ops: [{ type: 'START_REFORM', reformId: 'kaocheng' }],
    });
  }

  // 5. Sea-ban opening silver stream
  if (advices.length < 3 && dip.seaBanPolicy !== 'licensed_trade') {
    advices.push({
      id: 'counsel_open_sea',
      tag: '海疆开源',
      advisor: '经世派儒臣',
      title: '弛月港海禁，引南洋番银入库',
      insight: '严禁之下利尽归私商豪右；不如公开给引征税，为太仓开辟持续不断的番银活水。',
      impactNote: '月增市舶银税 · 商贾民心大振',
      ops: [{ type: 'SET_SEA_BAN_POLICY', policy: 'licensed_trade' }],
    });
  }

  // 6. Low audit coverage -> sweep accounts
  if (advices.length < 3 && (esp.auditCoverage ?? 0) < 0.45 && (esp.agentsActive ?? 0) < (esp.agentsTotal ?? 8)) {
    advices.push({
      id: 'counsel_audit_sweep',
      tag: '廓清迷雾',
      advisor: jinyiwei ? `${jinyiwei.officeTitle}·${jinyiwei.name}` : '锦衣卫',
      title: '突击核对太仓黄册，揭开真账',
      insight: `当前监察覆盖仅 ${Math.round((esp.auditCoverage ?? 0) * 100)}%，户部奏报多有粉饰，速遣缇骑清账即可解锁全部厂卫密夹签！`,
      impactNote: '监察度 +22% · 解锁奏折密签与真银数',
      ops: [{ type: 'TIGHTEN_AUDIT_SWEEP' }],
    });
  }

  // 7. Low morale / vagrants -> resettle
  if (advices.length < 3 && realmMorale < 58 && (strata.groups?.vagrant?.population ?? 0) > 120) {
    advices.push({
      id: 'counsel_resettle',
      tag: '安民固本',
      advisor: grandSec ? `${grandSec.officeTitle}·${grandSec.name}` : '内阁首辅',
      title: '开仓招抚四境流民编户归农',
      insight: `当前四海民心偏紧（${realmMorale}），流民 ${strata.groups.vagrant.population} 户，化盗为民胜过兴师十万。`,
      impactNote: '数百流民归农 · 民心与长远赋基双升',
      ops: [{ type: 'RESETTLE_VAGRANTS' }],
    });
  }

  // 8. High stress / absent court fallback -> gentle inner care
  if (advices.length < 3 && (emp.stress ?? 0) >= 50) {
    advices.push({
      id: 'counsel_rest_stress',
      tag: '圣躬颐养',
      advisor: '司礼监掌印',
      title: '移驾御苑舒怀，消解劳心倦怠',
      insight: `皇上劳心已达 ${emp.stress}，长此以往有损龙体，宜暂缓朱笔略作休歇。`,
      impactNote: '劳心骤减 · 龙体康泰',
      ops: [{ type: 'APPLY_EMPEROR_DELTA', stressDelta: -14, healthDelta: 4, reason: '纳谏小憩颐养天和' }],
    });
  }

  // Final guaranteed filler so UI always receives up to 3 actionable options
  if (advices.length < 3) {
    advices.push({
      id: 'counsel_dredge_canal',
      tag: '漕脉维稳',
      advisor: '工部尚书',
      title: '挑浚京杭漕脉，厚植北运粮道',
      insight: '早先一步疏浚淮黄清口，冬春南粮北运损耗大减，京师仓廒高枕无忧。',
      impactNote: '提升京杭漕运完好率 +12%',
      ops: [{ type: 'DREDGE_GRAND_CANAL' }],
    });
  }

  return advices.slice(0, 3);
}

// A stateless model needs the same character-specific context as a persistent conversation.
export function buildCharacterRecall(view, personId) {
  if (!personId) return null;
  const memory = view.emperorView?.npcMemories?.[personId];
  const dialogue = (view.chronicleView?.audienceLines || [])
    .filter(line => line.subjectId === personId)
    .slice(-6)
    .map(line => ({ speaker: line.speaker, text: line.text.slice(-240),
      ruling: line.adopted ? '已准行 · ' + line.suggestion.label : line.suggestion ? '当时仅提议' : undefined }));
  const court = (view.courtView?.morningCourtLog || []).flatMap(turn =>
    (turn.speeches || []).filter(s => s.speakerId === personId)
      .map(s => ({ question: turn.emperorSpeech, reply: s.text.slice(-320), ruling: turn.effectsSummary }))
  ).slice(-2);
  const consort = view.haremView?.consorts?.[personId];
  if (!memory && !dialogue.length && !court.length && !consort) return null;
  const evening = consort?.evening;
  return {
    court,
    ...(evening && { 宫中旧事: {
      上回: consort.bedchamberMemories.at(-1)?.note, 近况: evening.relation, 回笺: evening.letter,
      牵挂: evening.matter?.title, 进展: evening.matter?.message, 陛下原话: evening.matter?.promise,
      本人旧笺: evening.cases?.slice(-2),
    } }),
    assignment: memory?.assignment,
    impression: memory?.impression,
    lastTopic: memory?.lastTopic,
    quotes: memory?.rememberedQuotes?.slice(-3),
    lastReply: memory?.lastReply,
    dialogue,
  };
}
