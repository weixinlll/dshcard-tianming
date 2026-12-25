import { createHash } from 'node:crypto';
import { assertWorldInvariants } from './invariants.mjs';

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

export function createInitialWorldState(overrides = {}) {
  const base = {
    meta: {
      schemaVersion: 1,
      scenarioId: 'ming_1627_chongzhen',
      mode: 'historical',
      seed: 20261225,
      turn: 1,
      turnPhase: 'court',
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
      energy: 4,
      maxEnergy: 4,
      prestige: 55,
      dread: 35,
      ambitionId: 'restore_dynasty',
      ...overrides.emperor,
    },
    court: {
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
        joseon: { id: 'joseon', name: '朝鲜', tributaryStatus: 'loyal', hostility: 5 },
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
      ...overrides.chronicle,
    },
  };

  assertWorldInvariants(base);
  return base;
}
