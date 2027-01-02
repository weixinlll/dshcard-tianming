import { createHash } from 'node:crypto';
import { buildReignPack, REIGN_BOOKS, applyReignStats, retireOfficial } from './reign-world.mjs';
import { enactReignOrder } from './reign-calendar.mjs';
import { REIGN_PROFILES } from '../data/scenarios/reign-profiles.mjs';
import { SCENARIO_CHONGZHEN_1627, CUSTOM_DYNASTY_LEXICON, MING_FRAMEWORK } from '../data/index.mjs';
import { computeCliodynamicsPsi } from './population-pressure.mjs';
import { assertWorldInvariants } from './invariants.mjs';
import { SeededRng } from './rng.mjs';
import { assignmentEligible, canServe, retireAssignments } from './order-terms.mjs';

/**
 * Canonical Deterministic JSON Serialization & State Hashing
 */
function canonicalStringify(value) {
  if (value === null || typeof value !== 'object') {
    return JSON.stringify(value);
  }
  if (Array.isArray(value)) {
    return '[' + value.map(canonicalStringify).join(',') + ']';
  }
  const keys = Object.keys(value).sort();
  return '{' + keys.map(k => JSON.stringify(k) + ':' + canonicalStringify(value[k])).join(',') + '}';
}

export function computeStateHash(state) {
  return createHash('sha256').update(canonicalStringify(state)).digest('hex');
}

/**
 * Base deterministic state constructor (backward-compatible with unit tests & custom overrides).
 */
export function createInitialWorldState(overrides = {}) {
  const rawEmperor = overrides.emperor || {};
  const defaultTalents = {
    statecraft: 52,
    learning: 58,
    martial: 44,
    mysticism: 28,
  };
  const mergedTalents = {
    ...defaultTalents,
    ...(rawEmperor.talents || {}),
  };
  const defaultDailyBrief = {
    weather: '晨曦微寒 · 朔风卷瓦',
    breakfastNote: '尚膳监进红枣莲子粥、御制松仁酥与雨前龙井一盏。',
    servantWhisper: '王承恩低声禀报：昨夜东华门外待漏院灯火亮至四更，似有言官连夜修改弹章。',
    moodHint: '晨起神清，宜先定今日早朝主旨。',
  };
  const defaultAiConfig = {
    narrativeStyle: 'chronicle',
    proseLength: 'exchange',
    writerSelection: { provider: '', model: '', reasoningEffort: '' },
    logicSelection: { provider: '', model: '', reasoningEffort: '' },
    presetMode: 'follow_game',
    presetId: '',
    writerPreset: '',
    customAuthorNote: '',
    autoOpenHaremTheater: true,
  };
  const rawAiCfg = rawEmperor.aiConfig && typeof rawEmperor.aiConfig === 'object' ? rawEmperor.aiConfig : {};
  const mergedAiConfig = {
    ...defaultAiConfig,
    ...rawAiCfg,
    writerSelection: {
      ...defaultAiConfig.writerSelection,
      ...(rawAiCfg.writerSelection && typeof rawAiCfg.writerSelection === 'object' ? rawAiCfg.writerSelection : {}),
    },
    logicSelection: {
      ...defaultAiConfig.logicSelection,
      ...(rawAiCfg.logicSelection && typeof rawAiCfg.logicSelection === 'object' ? rawAiCfg.logicSelection : {}),
    },
  };

  const base = {
    meta: {
      schemaVersion: 1,
      scenarioId: 'ming_1627_chongzhen',
      mode: 'historical',
      seed: 20261225,
      turn: 1,
      turnPhase: 'court',
      sealText: '受命于天既寿永昌',
      ...overrides.meta,
    },
    calendar: {
      dynastyName: '大明',
      eraName: '崇祯',
      eraYear: 1,
      year: 1627,
      month: 11,
      season: '冬',
      ...overrides.calendar,
    },
    emperor: {
      name: '朱由检',
      age: 18,
      health: 82,
      energy: 6,
      maxEnergy: 6,
      stress: 24,
      mood: '沉稳',
      dayPhase: 'morning_court',
      dayNumber: 1,
      personaTitle: '勤政新君',
      personaTagline: '初登大宝，励精图治',
      prestige: 55,
      dread: 35,
      ambitionId: 'restore_dynasty',
      ...rawEmperor,
      talents: mergedTalents,
      dailyBrief:
        rawEmperor.dailyBrief && typeof rawEmperor.dailyBrief === 'object'
          ? { ...defaultDailyBrief, ...rawEmperor.dailyBrief }
          : defaultDailyBrief,
      dailyLog: Array.isArray(rawEmperor.dailyLog) ? rawEmperor.dailyLog : [],
      npcMemories:
        rawEmperor.npcMemories && typeof rawEmperor.npcMemories === 'object'
          ? rawEmperor.npcMemories
          : {},
      foreshadowThreads: Array.isArray(rawEmperor.foreshadowThreads)
        ? rawEmperor.foreshadowThreads
        : [],
      sleepDream: rawEmperor.sleepDream ?? null,
      absentCourtStreak: Math.max(0, Math.round(Number(rawEmperor.absentCourtStreak) || 0)),
      haremDaysStreak: Math.max(0, Math.round(Number(rawEmperor.haremDaysStreak) || 0)),
      skipCourtToday: Boolean(rawEmperor.skipCourtToday),
      lifestyleStyle: String(rawEmperor.lifestyleStyle || 'balanced'),
      reputationTraits:
        Array.isArray(rawEmperor.reputationTraits) && rawEmperor.reputationTraits.length > 0
          ? rawEmperor.reputationTraits.slice(0, 4)
          : ['初登大宝'],
      activitiesDoneThisMonth: Array.isArray(rawEmperor.activitiesDoneThisMonth)
        ? rawEmperor.activitiesDoneThisMonth
        : [],
      activeScene: rawEmperor.activeScene ?? null,
      aiConfig: mergedAiConfig,
    },
    court: {
      governanceMode: 'personal',
      delegatedMonths: 0,
      cabinetVsEunuchBalance: 50,
      offices: {
        grand_secretary: 'm_han_kuang',
        ceremonial_eunuch: 'm_wang_tiren',
        ministry_revenue: 'm_bi_ziyan',
      },
      factions: {
        qingliu: { id: 'qingliu', name: '东林清流', power: 52 },
        eunuch: { id: 'eunuch', name: '司礼内廷', power: 34 },
        consort_kin: { id: 'consort_kin', name: '外戚宗室', power: 28 },
      },
      ministers: {
        m_han_kuang: {
          id: 'm_han_kuang',
          name: '韩爌',
          officeId: 'grand_secretary',
          clanId: 'clan_han',
          factionId: 'qingliu',
          governance: 78,
          loyalty: 74,
          integrity: 82,
          ambition: 30,
          prestige: 80,
        },
        m_wang_tiren: {
          id: 'm_wang_tiren',
          name: '王体乾',
          officeId: 'ceremonial_eunuch',
          clanId: null,
          factionId: 'eunuch',
          governance: 62,
          loyalty: 70,
          integrity: 45,
          ambition: 48,
          prestige: 40,
        },
        m_bi_ziyan: {
          id: 'm_bi_ziyan',
          name: '毕自严',
          officeId: 'ministry_revenue',
          clanId: 'clan_bi',
          factionId: 'qingliu',
          governance: 84,
          loyalty: 76,
          integrity: 80,
          ambition: 28,
          prestige: 72,
        },
        m_zhou_kui: {
          id: 'm_zhou_kui',
          name: '周奎',
          officeId: null,
          clanId: 'clan_zhou',
          factionId: 'consort_kin',
          governance: 42,
          loyalty: 60,
          integrity: 38,
          ambition: 50,
          prestige: 55,
        },
      },
      pendingMemorials: [],
      queuedEdicts: [],
      ...overrides.court,
    },
    fiscal: {
      treasuryTrue: 1200000,
      innerTreasury: 850000,
      granaryTrue: 3800000,
      arrearsSilver: 450000,
      corruptionIndex: 64,
      levers: {
        landTaxRate: 50,
        frontierStipendRate: 60,
        reliefBudget: 20,
        espionageBudget: 35,
      },
      reforms: {
        single_whip: { unlocked: true, progress: 100 },
        kaocheng: { unlocked: false, progress: 0 },
        land_survey: { unlocked: false, progress: 0 },
        maritime_trade: { unlocked: false, progress: 0 },
        red_barbarian_cannon: { unlocked: false, progress: 0 },
      },
      ...overrides.fiscal,
    },
    strata: {
      psi: 56,
      groups: {
        gentry: { population: 240, wealth: 85, satisfaction: 58 },
        yeoman: { population: 6200, wealth: 28, satisfaction: 46 },
        merchant: { population: 480, wealth: 72, satisfaction: 52 },
        military_household: { population: 1100, wealth: 18, satisfaction: 38 },
        vagrant: { population: 950, wealth: 5, satisfaction: 20 },
        royal_clan: { population: 85, wealth: 92, satisfaction: 65 },
      },
      ...overrides.strata,
    },
    espionage: {
      agentsTotal: 8,
      agentsActive: 6,
      auditCoverage: 0.25,
      missions: [],
      hooks: {},
      ...overrides.espionage,
    },
    military: {
      canalIntegrity: 0.82,
      garrisons: {
        liaodong: {
          id: 'liaodong',
          name: '辽东镇',
          troops: 120000,
          morale: 52,
          arrearsMonths: 3,
          supplyDays: 42,
          generalLoyalty: 74,
        },
      },
      courierQueue: [],
      ...overrides.military,
    },
    diplomacy: {
      seaBanPolicy: 'strict',
      polities: {
        later_jin: { id: 'later_jin', name: '建州后金', hostility: 92, truceMonths: 0 },
        joseon: { id: 'joseon', name: '朝鲜', tributaryStatus: 'loyal', hostility: 5, truceMonths: 0 },
      },
      ...overrides.diplomacy,
    },
    harem: {
      consorts: {
        c_empress_zhou: {
          id: 'c_empress_zhou',
          name: '周皇后',
          rankId: 'empress',
          clanId: 'clan_zhou',
          favor: 78,
          health: 86,
          scheming: 42,
        },
      },
      heirs: [],
      clanPopulation: 85000,
      annualClanStipendLoad: 420000,
      ...overrides.harem,
    },
    chronicle: {
      entries: [],
      turnFacts: [],
      audienceLines: [],
      ...overrides.chronicle,
    },
  };

  assertWorldInvariants(base);
  return base;
}

/**
 * Creates a full Historical Scenario WorldState from a pure Layer 0 JSON Scenario Pack.
 */
export function createHistoricalScenarioState(
  scenario = SCENARIO_CHONGZHEN_1627,
  { seed = 20261225, turnPhase = 'court' } = {}
) {
  const cloned = structuredClone(scenario);
  const world = createInitialWorldState({
    meta: {
      schemaVersion: 1,
      scenarioId: cloned.id,
      mode: 'historical',
      seed: Number(seed) || 20261225,
      turn: 1,
      turnPhase,
      sealText: cloned.sealText || '受命于天既寿永昌',
    },
    calendar: cloned.calendar,
    emperor: {
      ...cloned.emperor,
      energy: Math.max(6, cloned.emperor?.energy || 6),
      maxEnergy: Math.max(6, cloned.emperor?.maxEnergy || 6),
    },
    court: cloned.court,
    fiscal: cloned.fiscal,
    strata: cloned.strata,
    espionage: cloned.espionage,
    military: cloned.military,
    diplomacy: cloned.diplomacy,
    harem: cloned.harem,
    chronicle: {
      entries: [
        {
          eraLabel: `${cloned.calendar.eraName}${cloned.calendar.eraYear}年${cloned.calendar.month}月`,
          year: cloned.calendar.year,
          month: cloned.calendar.month,
          factCount: 1,
          highlights: [
            {
              id: 'evt_coronation',
              type: 'EMPEROR_ACCESSION',
              payload: {
                summary: `${cloned.calendar.dynastyName}${cloned.calendar.eraName}天子 ${cloned.emperor.name} 奉天承运，登极视事。`,
              },
            },
          ],
        },
      ],
      turnFacts: [],
      audienceLines: [
        {
          id: `line_${seed}_init_0`,
          speaker: null,
          text: `${cloned.calendar.dynastyName}${cloned.calendar.eraName}元年冬，乾清宫暖阁烛火摇曳，司礼监呈上三道紧要本章。`,
        },
      ],
    },
  });
  if (cloned.id === SCENARIO_CHONGZHEN_1627.id) world.strata.psi = computeCliodynamicsPsi(world);
  return world;
}

/**
 * Deterministically builds a Ming-institution Fictional Dynasty from custom parameters + SeededRng.
 */
export function createCustomDynastyState(
  spec = {},
  {
    lexicon = CUSTOM_DYNASTY_LEXICON,
    framework = MING_FRAMEWORK,
    baseTemplate = SCENARIO_CHONGZHEN_1627,
    turnPhase = 'court',
  } = {}
) {
  const seed = Number(spec.seed) || 15800815;
  const rng = new SeededRng(seed).fork('custom_dynasty_gen');
  const dynastyName = String(spec.dynastyName || '大宸').trim().slice(0, 8) || '大宸';
  const eraName = String(spec.eraName || '永昌').trim().slice(0, 8) || '永昌';
  const emperorName = String(spec.emperorName || '萧景琰').trim().slice(0, 12) || '萧景琰';
  const startYear = Number(spec.startYear) || 1580;
  const difficulty = spec.difficulty === 'crisis' ? 'crisis' : 'balanced';
  const sealText =
    String(spec.sealText || `受命于天${eraName}${dynastyName}`).trim().slice(0, 12) || '受命于天既寿永昌';

  const pick = list => list[rng.nextInt(0, list.length - 1)];
  const usedNames = new Set([emperorName]);
  const nextScholarName = isEunuch => {
    for (let attempt = 0; attempt < 40; attempt++) {
      const surname = isEunuch ? pick(lexicon.eunuchSurnames) : pick(lexicon.surnames);
      const given = isEunuch
        ? pick(lexicon.eunuchGiven)
        : pick(lexicon.givenFirst) + pick(lexicon.givenSecond);
      const candidate = surname + given;
      if (!usedNames.has(candidate)) {
        usedNames.add(candidate);
        return { fullName: candidate, surname };
      }
    }
    return { fullName: `沈秉正${usedNames.size}`, surname: '沈' };
  };

  const offices = {};
  const ministers = {};
  const factionIds = framework.factions.map(f => f.id);

  for (let i = 0; i < framework.offices.length; i++) {
    const off = framework.offices[i];
    const isEunuch = off.id === 'ceremonial_eunuch';
    const { fullName, surname } = nextScholarName(isEunuch);
    const id = `m_custom_${i + 1}`;
    const clanId = isEunuch ? null : `clan_${surname}_${i}`;
    const factionId = isEunuch
      ? 'eunuch'
      : off.id === 'ministry_war'
        ? 'military_nobles'
        : factionIds[rng.nextInt(0, factionIds.length - 1)];

    offices[off.id] = id;
    ministers[id] = {
      id,
      name: fullName,
      officeId: off.id,
      clanId,
      factionId,
      governance: rng.nextInt(58, 92),
      loyalty: rng.nextInt(55, 90),
      integrity: rng.nextInt(42, 90),
      ambition: rng.nextInt(20, 75),
      prestige: rng.nextInt(48, 86),
      bio: `${dynastyName}${off.title}，出自${surname}氏门第。`,
    };
  }

  // Add an unappointed Consort-Kin Marquis linked to the Empress's clan
  const empressSurname = pick(lexicon.consortSurnames);
  const empressClanId = `clan_${empressSurname}_empress`;
  const kinId = 'm_custom_kin';
  ministers[kinId] = {
    id: kinId,
    name: `${empressSurname}${pick(lexicon.givenFirst)}${pick(lexicon.givenSecond)}`,
    officeId: null,
    clanId: empressClanId,
    factionId: 'consort_kin',
    governance: rng.nextInt(38, 64),
    loyalty: rng.nextInt(55, 78),
    integrity: rng.nextInt(30, 56),
    ambition: rng.nextInt(45, 72),
    prestige: rng.nextInt(50, 70),
    bio: `${dynastyName}国丈恩泽侯，执掌外戚田庄与京畿盐引。`,
  };

  const secId = offices.grand_secretary;
  const revId = offices.ministry_revenue;

  const consorts = {
    c_custom_empress: {
      id: 'c_custom_empress',
      name: `${empressSurname}皇后`,
      title: '中宫皇后',
      rankId: 'empress',
      clanId: empressClanId,
      favor: 80,
      health: 88,
      scheming: 38,
      bio: `${dynastyName}元配中宫，母仪天下，与外戚恩泽侯同宗。`,
    },
    c_custom_noble: {
      id: 'c_custom_noble',
      name: `${ministers[secId].name.slice(0, 1)}${pick(lexicon.consortGiven)}`,
      title: '皇贵妃',
      rankId: 'imperial_noble_consort',
      clanId: ministers[secId].clanId,
      favor: 76,
      health: 84,
      scheming: 52,
      bio: `内阁首辅同族贵女，工于诗词弈道。`,
    },
  };

  const factions = {};
  for (const f of framework.factions) {
    factions[f.id] = { id: f.id, name: f.name, power: rng.nextInt(28, 56) };
  }

  const polities = {};
  for (const pol of lexicon.polityTemplates) {
    polities[pol.id] = { ...pol };
  }

  const templateClone = structuredClone(baseTemplate);
  const crisisMod = difficulty === 'crisis';

  const pendingMemorials = [
    {
      id: 'mem_custom_fiscal',
      authorId: revId,
      authorName: `户部尚书·${ministers[revId].name}`,
      urgency: 'urgent',
      title: `《题为${eraName}新政核定天下钱粮与九边军饷疏》`,
      excerpt: `臣谨奏：${dynastyName}新元伊始，九边卫所待哺，江南豪右多隐田漏赋，伏乞圣裁度支方略。`,
      cabinetDraft: `内阁首辅·${ministers[secId].name}票拟：宜拨内帑以安边军，徐图考成清丈。`,
      options: [
        {
          id: 'custom_inner_silver',
          label: '朱批：发内帑银二十万两充实太仓',
          rescriptText: '准奏。着司礼监拨内帑二十万两解交太仓以备军国重需，钦此。',
          ops: [{ type: 'TRANSFER_INNER_TREASURY', amount: 200000 }],
        },
        {
          id: 'custom_launch_kaocheng',
          label: '朱批：立开《考成法》整顿百官吏治',
          rescriptText: '纪纲不振则万事皆堕，着即行考成新政，按月销号稽核，钦此。',
          ops: [{ type: 'START_REFORM', reformId: 'kaocheng' }],
        },
        {
          id: 'custom_audit_kin',
          label: '朱批：密遣锦衣卫暗查外戚田庄隐匿',
          rescriptText: '留中。密令北镇抚司暗核京畿勋戚庄田实数，毋得徇私。',
          ops: [{ type: 'DISPATCH_JINYIWEI_INVESTIGATION', targetMinisterId: kinId }],
        },
      ],
    },
  ];

  return createInitialWorldState({
    meta: {
      schemaVersion: 1,
      scenarioId: `custom_${seed}`,
      mode: 'custom',
      seed,
      turn: 1,
      turnPhase,
      sealText,
    },
    calendar: {
      dynastyName,
      eraName,
      eraYear: 1,
      year: startYear,
      month: 1,
      season: '春',
    },
    emperor: {
      name: emperorName,
      age: 21,
      health: 88,
      energy: 6,
      maxEnergy: 6,
      stress: crisisMod ? 30 : 20,
      mood: crisisMod ? '忧勤' : '沉稳',
      dayPhase: 'morning_court',
      dayNumber: 1,
      talents: {
        statecraft: crisisMod ? 54 : 58,
        learning: 58,
        martial: 48,
        mysticism: 28,
      },
      personaTitle: '勤政新君',
      personaTagline: crisisMod ? '临危受命，励精图治' : '初登大宝，励精图治',
      dailyBrief: {
        weather: '碧空澄净 · 日照金銮',
        breakfastNote: '尚膳监进清淡粟米羹、酱渍嫩姜与武夷岩茶一瓯。',
        servantWhisper: `司礼监低声禀报：${dynastyName}改元${eraName}，百官俱在待漏院静候圣上早朝首谕。`,
        moodHint: '新元伊始，宜先定朝局与度支根本。',
      },
      dailyLog: [],
      npcMemories: {},
      foreshadowThreads: [],
      sleepDream: null,
      absentCourtStreak: 0,
      haremDaysStreak: 0,
      skipCourtToday: false,
      lifestyleStyle: 'balanced',
      reputationTraits: ['初登大宝'],
      activitiesDoneThisMonth: [],
      activeScene: null,
      prestige: crisisMod ? 52 : 66,
      dread: crisisMod ? 36 : 45,
      ambitionId: 'founding_renaissance',
    },
    court: {
      cabinetVsEunuchBalance: 50,
      offices,
      factions,
      ministers,
      pendingMemorials,
      queuedEdicts: [],
    },
    fiscal: {
      ...templateClone.fiscal,
      treasuryTrue: crisisMod ? 1050000 : 1850000,
      innerTreasury: crisisMod ? 700000 : 1100000,
      arrearsSilver: crisisMod ? 520000 : 150000,
      corruptionIndex: crisisMod ? 66 : 44,
    },
    strata: {
      ...templateClone.strata,
      psi: crisisMod ? 58 : 34,
    },
    espionage: {
      agentsTotal: 8,
      agentsActive: 2,
      auditCoverage: 0.3,
      missions: [],
      hooks: {},
    },
    military: templateClone.military,
    diplomacy: {
      seaBanPolicy: 'strict',
      polities,
    },
    harem: {
      consorts,
      heirs: [],
      clanPopulation: crisisMod ? 75000 : 24000,
      annualClanStipendLoad: crisisMod ? 370000 : 120000,
    },
    chronicle: {
      entries: [
        {
          eraLabel: `${eraName}1年1月`,
          year: startYear,
          month: 1,
          factCount: 1,
          highlights: [
            {
              id: 'evt_custom_coronation',
              type: 'EMPEROR_ACCESSION',
              payload: {
                summary: `${dynastyName}改元${eraName}，天子 ${emperorName} 御奉天殿受朝贺，颁宝玺「${sealText}」。`,
              },
            },
          ],
        },
      ],
      turnFacts: [],
      audienceLines: [
        {
          id: `line_${seed}_init_0`,
          speaker: null,
          text: `${dynastyName}${eraName}元年孟春，山河初定，百官于奉天门候旨，户部新呈钱粮本章已置御案。`,
        },
      ],
    },
  });
}

/**
 * Unified game factory supporting setup phase, historical scenarios, and custom dynasties.
 */
export function buildScenarioWorldState(input = null) {
  if (!input || input.mode === 'setup') {
    return createHistoricalScenarioState(SCENARIO_CHONGZHEN_1627, {
      seed: Number(input?.seed) || 20261225,
      turnPhase: 'setup',
    });
  }
  if (input.mode === 'custom') {
    return createCustomDynastyState(input, { turnPhase: 'court' });
  }
  if (input.scenarioId && input.scenarioId !== SCENARIO_CHONGZHEN_1627.id) {
    const pack = buildReignPack(SCENARIO_CHONGZHEN_1627, input.scenarioId);
    const world = createHistoricalScenarioState(pack, { seed: input.seed });
    const profile = REIGN_PROFILES[pack.id];
    world.chronicle.entries[0].highlights[0].payload.summary = profile.opening;
    world.chronicle.audienceLines[0].text = profile.opening;
    world.campaign = { index: 0, reform: REIGN_BOOKS[pack.id].initial.reform ?? 0, decisions: [], exchanges: [] };
    world.strata.psi = computeCliodynamicsPsi(world);
    return world;
  }
  return createHistoricalScenarioState(SCENARIO_CHONGZHEN_1627, {
    seed: Number(input.seed) || 20261225,
    turnPhase: 'court',
  });
}

// Upgrade the roster in older full-world saves without undoing appointments or dismissals.
function restoreCourt(state, id) {
  const { court } = state;
  const lateMing = id === SCENARIO_CHONGZHEN_1627.id;
  const profile = REIGN_PROFILES[id];
  if (lateMing && court.factions.wei_remnant && court.factions.jin_merchants) return state;
  if (!lateMing && (!profile || Object.entries(profile.factions).every(([key, name]) => court.factions[key]?.name === name))) return state;
  const factions = { ...court.factions };
  if (lateMing) {
    for (const key of ['wei_remnant', 'jin_merchants']) {
      factions[key] ??= { ...SCENARIO_CHONGZHEN_1627.court.factions[key] };
    }
    return { ...state, court: { ...court, factions } };
  }
  const roster = buildReignPack(SCENARIO_CHONGZHEN_1627, id).court;
  for (const [key, faction] of Object.entries(roster.factions)) {
    factions[key] = { ...faction, power: factions[key]?.power ?? faction.power };
  }
  const ministers = { ...court.ministers };
  for (const [key, person] of Object.entries(roster.ministers)) {
    if (ministers[key]) ministers[key] = { ...ministers[key], factionId: person.factionId };
  }
  if (ministers['ming_1542_jiajing.shiwenbin']) {
    const hu = 'ming_1542_jiajing.huzongxian';
    ministers[hu] ??= roster.ministers[hu];
  }
  return { ...state, court: { ...court, factions, ministers } };
}

// Campaign identity belongs to the save, independently of the simulation seed.
export function beginReign(input, createScenario = buildScenarioWorldState) {
  const state = createScenario(input);
  state.meta.reignId = globalThis.crypto.randomUUID().replaceAll('-', '').slice(0, 16);
  return state;
}

export function resumeReign(state) {
  const id = state.meta.scenarioId;
  if (state.court) {
    const restored = restoreCourt(state, id);
    const { court } = restored;
    let emperor = restored.emperor;
    for (const memory of Object.values(emperor.npcMemories || {})) {
      const task = memory.assignment;
      if (!task || !['待裁', '准行', '半额试办', '待验收', '交接复核'].includes(task.status)) continue;
      const handler = task.handlerId || memory.id;
      if (!canServe(court.ministers[handler]) && !restored.harem.consorts[handler]) {
        emperor = retireAssignments(emperor, handler, restored.meta.turn);
      }
    }
    const valid = item => assignmentEligible(restored, item);
    if (emperor === restored.emperor && court.pendingMemorials.every(valid) && !court.scheduledMemorials?.some(item => !valid(item))) return restored;
    return { ...restored, emperor, court: { ...court, pendingMemorials: court.pendingMemorials.filter(valid),
      scheduledMemorials: (court.scheduledMemorials || []).filter(valid) } };
  }
  if (!state.campaign) return state;

  // v0.3.0 saved only the audience. Restore its choices into a playable realm on first read.
  const book = REIGN_BOOKS[id];
  const world = buildScenarioWorldState(state.meta);
  const old = state.campaign;
  const current = book.sessions[old.decisions.length];
  world.campaign.decisions = structuredClone(old.decisions);
  world.campaign.exchanges = structuredClone(old.exchanges);
  world.campaign.index = old.decisions.length;
  world.calendar.month = current?.month ?? book.sessions.at(-1).month;
  world.calendar.season = ['春', '夏', '秋', '冬'][Math.floor((world.calendar.month - 1) / 3)];
  world.meta.turn = world.calendar.month - book.sessions[0].month + 1;
  world.emperor.weekOfMonth = REIGN_PROFILES[id].watches[old.decisions.length] || 4;
  world.emperor.dayNumber = (world.meta.turn - 1) * 28 + (world.emperor.weekOfMonth - 1) * 7 + 1;
  Object.assign(world.emperor.aiConfig, state.emperor.aiConfig);
  const funds = Math.floor(world.fiscal.treasuryTrue / 10000) + old.stats.funds - book.initial.funds;
  applyReignStats(world, { ...old.stats, funds });
  if (id === 'ming_1582') {
    if (world.calendar.month >= 6) retireOfficial(world, 'zhangjuzheng', 'zhangsiwei');
    const mother = world.harem.consorts['ming_1582.wanggongfei'];
    mother.pregnancyMonths = world.calendar.month < 8 ? world.calendar.month + 2 : 0;
    if (world.calendar.month >= 8) {
      world.harem.heirs.push({ id: 'h_zhuchangluo', name: '皇长子·常洛', age: 1, motherId: mother.id, talent: 76 });
    }
  }
  for (const decision of old.decisions) enactReignOrder(world, decision.id);
  return world;
}
