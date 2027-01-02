import { eraTemplate } from '../../data/scenarios/reign-language.mjs';
import { imperialBenefits } from '../../kernel/imperial-benefits.mjs';
import { courtIsOpen } from '../../kernel/court-session.mjs';
import { retireAssignments } from '../../kernel/order-terms.mjs';
import { AFTER_COURT_SCENES } from '../../data/index.mjs';
import { ACTOR_ROLES, VISIBILITY_LEVELS } from '../../kernel/contracts.mjs';
import { clamp, clamp100 } from '../../kernel/invariants.mjs';

/**
 * Domain 9: emperor-persona (天子圣躬、五刻十二时辰、退朝燕居修为、活人长期记忆、暗线伏笔与夜半梦兆)
 * Owned Slice: 'emperor'
 * Cross-domain coupling: ZERO (zero sibling imports, strictly pure deterministic logic).
 * Reacts strictly to FactEvents via `onEvent` & monthly `events_and_chronicle` settlement.
 */

const VALID_DAY_PHASES = Object.freeze([
  'dawn_wake',
  'morning_court',
  'midday_rest',
  'after_court',
  'palace_night',
]);
const VALID_TALENT_KEYS = Object.freeze(['statecraft', 'learning', 'martial', 'mysticism']);
const MAX_FORESHADOW_THREADS = 12;
const MAX_DAILY_LOG = 16;
const MAX_REMEMBERED_QUOTES = 4;
const MAX_NPC_MEMORIES = 36;
const MAX_REPUTATION_TRAITS = 4;

const DEFAULT_TALENTS = Object.freeze({
  statecraft: 52,
  learning: 58,
  martial: 44,
  mysticism: 28,
});

const DEFAULT_DAILY_BRIEF = Object.freeze({
  weather: '晨曦微寒 · 朔风卷瓦',
  breakfastNote: '尚膳监进红枣莲子粥、御制松仁酥与雨前龙井一盏。',
  servantWhisper: '王承恩低声禀报：昨夜东华门外待漏院灯火亮至四更，似有言官连夜修改弹章。',
  moodHint: '晨起神清，宜先定今日早朝主旨。',
});

const VALID_NARRATIVE_STYLES = Object.freeze([
  'chronicle',
  'palace_romance',
  'palace_unbounded',
  'political_noir',
  'tavern_longform',
]);
const VALID_PROSE_LENGTHS = Object.freeze(['exchange', 'concise', 'standard', 'longform']);

const VALID_PRESET_MODES = Object.freeze(['follow_game', 'preset', 'none']);

const DEFAULT_AI_CONFIG = Object.freeze({
  narrativeStyle: 'palace_romance',
  proseLength: 'standard',
  writerSelection: Object.freeze({ provider: '', model: '', reasoningEffort: '' }),
  logicSelection: Object.freeze({ provider: '', model: '', reasoningEffort: '' }),
  presetMode: 'follow_game',
  presetId: '',
  writerPreset: '',
  customAuthorNote: '',
  autoOpenHaremTheater: true,
});

function normalizeModelSelection(raw) {
  const src = raw && typeof raw === 'object' ? raw : {};
  return {
    provider: String(src.provider || '').trim().slice(0, 80),
    model: String(src.model || '').trim().slice(0, 120),
    reasoningEffort: String(src.reasoningEffort || '').trim().slice(0, 24),
  };
}

function normalizeAiConfig(raw) {
  const src = raw && typeof raw === 'object' ? raw : {};
  const style = VALID_NARRATIVE_STYLES.includes(src.narrativeStyle)
    ? src.narrativeStyle
    : DEFAULT_AI_CONFIG.narrativeStyle;
  const length = VALID_PROSE_LENGTHS.includes(src.proseLength)
    ? src.proseLength
    : DEFAULT_AI_CONFIG.proseLength;
  const presetMode = VALID_PRESET_MODES.includes(src.presetMode)
    ? src.presetMode
    : DEFAULT_AI_CONFIG.presetMode;
  return {
    narrativeStyle: style,
    proseLength: length,
    writingChoices: Object.fromEntries(Object.entries(src.writingChoices || {}).filter(([scene, mode]) =>
      ['court', 'audience', 'theater', 'palace', 'exam', 'selection', 'dream', 'frontier', 'envoy'].includes(scene) &&
      ['direct', 'character', 'ensemble', 'actor'].includes(mode))),
    writingMode: ['direct', 'character', 'ensemble', 'actor'].includes(src.writingMode) ? src.writingMode : 'auto',
    writingScores: src.writingScores && typeof src.writingScores === 'object' ? src.writingScores : {},
    writerSelection: normalizeModelSelection(src.writerSelection),
    logicSelection: normalizeModelSelection(src.logicSelection),
    presetMode,
    presetId: String(src.presetId || '').trim().slice(0, 160),
    writerPreset: String(src.writerPreset || '').trim().slice(0, 4000),
    customAuthorNote: String(src.customAuthorNote || '').trim().slice(0, 1600),
    autoOpenHaremTheater: src.autoOpenHaremTheater !== false,
  };
}

const VENUE_MAP = Object.freeze(
  Object.fromEntries((AFTER_COURT_SCENES.venues || []).map(v => [v.id, v]))
);

const TITLE_META_MAP = Object.freeze(
  Object.fromEntries((AFTER_COURT_SCENES.personaTitles || []).map(t => [t.title, t]))
);

const DAY_PHASE_META_MAP = AFTER_COURT_SCENES.dayPhases || {};

const TALENT_ZH_MAP = Object.freeze(
  Object.fromEntries((AFTER_COURT_SCENES.talentsMeta || []).map(t => [t.key, t.label]))
);

const MORNING_BRIEF_LIST = AFTER_COURT_SCENES.morningBriefTemplates || [DEFAULT_DAILY_BRIEF];
const DREAM_TEMPLATE_LIST = AFTER_COURT_SCENES.dreamTemplates || [];

function getPhaseLabel(phase) {
  return DAY_PHASE_META_MAP[phase]?.label || '上午 · 宣政临朝';
}

function stableHashId(seedText) {
  let h = 2166136261 >>> 0;
  const s = String(seedText || '');
  for (let i = 0; i < s.length; i++) {
    h ^= s.charCodeAt(i);
    h = Math.imul(h, 16777619) >>> 0;
  }
  return h.toString(36);
}

function sanitizeSceneValue(value, depth = 0) {
  if (depth > 8) return null;
  if (value === null || value === undefined) return null;
  if (typeof value === 'boolean') return value;
  if (typeof value === 'number') return Number.isFinite(value) ? value : 0;
  if (typeof value === 'string') return value.slice(0, 12000);
  if (Array.isArray(value)) {
    return value.slice(0, 60).map(item => sanitizeSceneValue(item, depth + 1));
  }
  if (typeof value === 'object') {
    const out = {};
    const entries = Object.entries(value).slice(0, 64);
    for (const [k, v] of entries) {
      if (v === undefined || typeof v === 'function' || typeof v === 'symbol') continue;
      out[String(k).slice(0, 64)] = sanitizeSceneValue(v, depth + 1);
    }
    return out;
  }
  return null;
}

function pushDailyLogEntry(emp, text) {
  const clean = String(text || '').trim().slice(0, 140);
  if (!clean) return;
  if (!Array.isArray(emp.dailyLog)) emp.dailyLog = [];
  if (emp.dailyLog[emp.dailyLog.length - 1] === clean) return;
  emp.dailyLog.push(clean);
  if (emp.dailyLog.length > MAX_DAILY_LOG) {
    emp.dailyLog = emp.dailyLog.slice(-MAX_DAILY_LOG);
  }
}

function buildMorningBriefForDay(dayNumber, emp, seed = 20261225) {
  const idx = Math.abs((Number(dayNumber) || 1) + Number(seed || 0)) % MORNING_BRIEF_LIST.length;
  const tpl = eraTemplate(emp.reignId, MORNING_BRIEF_LIST[idx] || DEFAULT_DAILY_BRIEF);
  const activeThreads = (emp.foreshadowThreads || []).filter(t => !t.resolved);
  const dueSoon = activeThreads.find(t => (t.dueInDays ?? 9) <= 1);
  const servantWhisper = dueSoon
    ? `内侍低声急禀：前日暗线「${dueSoon.title}」已见风声，今日恐有连锁奏折或人情变动！`
    : tpl.servantWhisper;
  return {
    weather: String(tpl.weather || DEFAULT_DAILY_BRIEF.weather).slice(0, 60),
    breakfastNote: String(tpl.breakfastNote || DEFAULT_DAILY_BRIEF.breakfastNote).slice(0, 120),
    servantWhisper: String(servantWhisper || DEFAULT_DAILY_BRIEF.servantWhisper).slice(0, 160),
    moodHint: String(tpl.moodHint || DEFAULT_DAILY_BRIEF.moodHint).slice(0, 80),
  };
}

function deriveLifestyleInfo(emp) {
  const absent = Math.max(0, Math.round(Number(emp.absentCourtStreak) || 0));
  const harem = Math.max(0, Math.round(Number(emp.haremDaysStreak) || 0));
  const skipToday = Boolean(emp.skipCourtToday);
  const acts = Array.isArray(emp.activitiesDoneThisMonth) ? emp.activitiesDoneThisMonth : [];
  const indulgeCount = acts.filter(a =>
    [
      'harem_night',
      'imperial_garden',
      'leopard_house',
      'grand_hunt',
      'incognito_beijing',
      'capital_market',
      'private_banquet',
      'court_banquet',
    ].includes(typeof a === 'string' ? a : a?.venueId)
  ).length;

  let lifestyleStyle = 'balanced';
  let lifestyleTagline = '劳逸兼济，张弛有度';
  let freedomStatusLabel = '励精图治';

  if (absent >= 4) {
    lifestyleStyle = 'wanli_recluse';
    lifestyleTagline = '屡日不御早朝，外朝尽付司礼监代批';
    freedomStatusLabel = '深居内宫 · 司礼代批';
  } else if (harem >= 3) {
    lifestyleStyle = 'harem_devotee';
    lifestyleTagline = '从此君王不早朝，春宵偏短枕边长';
    freedomStatusLabel = '春宵苦短 · 朝野议论';
  } else if (absent >= 2 || skipToday || harem >= 2) {
    lifestyleStyle = 'leisurely';
    lifestyleTagline = '暂搁章奏闲看花，任凭百官待漏院议论';
    freedomStatusLabel = harem >= 2 ? '春宵苦短 · 朝野议论' : '略倦朝纲';
  } else if (indulgeCount >= 3) {
    lifestyleStyle = 'unfettered';
    lifestyleTagline = '不受成规拘束，理政燕居皆出随心';
    freedomStatusLabel = '率性无拘 · 闲适御极';
  }

  return { lifestyleStyle, lifestyleTagline, freedomStatusLabel };
}

function deriveReputationTraits(emp) {
  const traits = [];
  const t = emp.talents || DEFAULT_TALENTS;
  const acts = Array.isArray(emp.activitiesDoneThisMonth) ? emp.activitiesDoneThisMonth : [];
  const counts = {};
  for (const act of acts) {
    const vid = typeof act === 'string' ? act : act?.venueId;
    if (vid) counts[vid] = (counts[vid] || 0) + 1;
  }

  const memList = Object.values(emp.npcMemories || {});
  const avgTrust = memList.length
    ? memList.reduce((s, m) => s + (m.trust ?? 50), 0) / memList.length
    : 55;
  const avgFear = memList.length
    ? memList.reduce((s, m) => s + (m.fear ?? 35), 0) / memList.length
    : 35;

  if ((emp.absentCourtStreak || 0) >= 2) traits.push('深居垂拱');
  if ((emp.haremDaysStreak || 0) >= 2) traits.push('独宠椒房');
  if ((counts.incognito_beijing || 0) + (counts.capital_market || 0) >= 1) traits.push('微服察奸');
  if (emp.dread >= 58 || avgFear >= 62) traits.push('威严如狱');
  if (avgFear >= 52 && avgTrust <= 44) traits.push('多疑阴沉');
  if (emp.prestige >= 66 && avgTrust >= 58) traits.push('爱民如子');
  if (t.martial >= 54 || (counts.leopard_house || 0) + (counts.grand_hunt || 0) >= 1) traits.push('尚武好骑');
  if (t.learning >= 64 || (counts.study_arts || 0) + (counts.imperial_academy || 0) >= 1) traits.push('风雅好文');
  if (t.mysticism >= 40 || (counts.alchemy_stargaze || 0) + (counts.royal_temple || 0) >= 1) traits.push('敬天玄思');
  if ((counts.harem_night || 0) >= 2 && (counts.study_arts || 0) + (counts.imperial_academy || 0) === 0) traits.push('贪欢好乐');
  if (emp.skipCourtToday && traits.length < MAX_REPUTATION_TRAITS) traits.push('率性无拘');
  if (emp.prestige >= 58 && emp.dread >= 46 && traits.length < 2) traits.push('外柔内刚');

  if (traits.length === 0) traits.push('初登大宝');
  return [...new Set(traits)].slice(0, MAX_REPUTATION_TRAITS);
}

export function normalizeEmperorSlice(raw = {}) {
  const emp = structuredClone(raw || {});
  const maxEnergy = clamp(Math.round(Number(emp.maxEnergy) || 6), 4, 8);
  const rawEnergy = emp.energy === undefined ? maxEnergy : Number(emp.energy);
  const talents = {
    statecraft: clamp100(Math.round(Number(emp.talents?.statecraft ?? DEFAULT_TALENTS.statecraft))),
    learning: clamp100(Math.round(Number(emp.talents?.learning ?? DEFAULT_TALENTS.learning))),
    martial: clamp100(Math.round(Number(emp.talents?.martial ?? DEFAULT_TALENTS.martial))),
    mysticism: clamp100(Math.round(Number(emp.talents?.mysticism ?? DEFAULT_TALENTS.mysticism))),
  };

  emp.name = String(emp.name || '朱由检');
  emp.age = Math.max(12, Math.round(Number(emp.age) || 18));
  emp.health = clamp100(Math.round(Number(emp.health ?? 82)));
  emp.maxEnergy = maxEnergy;
  emp.energy = clamp(Math.round(Number.isFinite(rawEnergy) ? rawEnergy : maxEnergy), 0, maxEnergy);
  emp.stress = clamp100(Math.round(Number(emp.stress ?? 24)));
  emp.prestige = clamp100(Math.round(Number(emp.prestige ?? 55)));
  emp.dread = clamp100(Math.round(Number(emp.dread ?? 35)));
  emp.mood = String(emp.mood || '沉稳').slice(0, 12);
  emp.dayPhase = VALID_DAY_PHASES.includes(emp.dayPhase) ? emp.dayPhase : 'morning_court';
  emp.dayNumber = Math.max(1, Math.round(Number(emp.dayNumber) || 1));
  const rawWeek = Number(emp.weekOfMonth);
  emp.weekOfMonth =
    Number.isFinite(rawWeek) && rawWeek >= 1
      ? clamp(Math.round(rawWeek), 1, 4)
      : clamp((Math.floor((emp.dayNumber - 1) / 7) % 4) + 1, 1, 4);
  emp.completedMonthCycleBySleep = Boolean(emp.completedMonthCycleBySleep);
  emp.talents = talents;
  emp.personaTitle = String(emp.personaTitle || '勤政新君');
  emp.personaTagline = String(emp.personaTagline || '初登大宝，励精图治');
  emp.dailyBrief =
    emp.dailyBrief && typeof emp.dailyBrief === 'object'
      ? {
          weather: String(emp.dailyBrief.weather || DEFAULT_DAILY_BRIEF.weather).slice(0, 60),
          breakfastNote: String(emp.dailyBrief.breakfastNote || DEFAULT_DAILY_BRIEF.breakfastNote).slice(0, 120),
          servantWhisper: String(emp.dailyBrief.servantWhisper || DEFAULT_DAILY_BRIEF.servantWhisper).slice(0, 160),
          moodHint: String(emp.dailyBrief.moodHint || DEFAULT_DAILY_BRIEF.moodHint).slice(0, 80),
        }
      : { ...DEFAULT_DAILY_BRIEF };
  emp.dailyLog = Array.isArray(emp.dailyLog)
    ? emp.dailyLog.map(s => String(s || '').slice(0, 140)).filter(Boolean).slice(-MAX_DAILY_LOG)
    : [];
  emp.npcMemories =
    emp.npcMemories && typeof emp.npcMemories === 'object' && !Array.isArray(emp.npcMemories)
      ? emp.npcMemories
      : {};
  emp.foreshadowThreads = Array.isArray(emp.foreshadowThreads)
    ? emp.foreshadowThreads.filter(t => t && typeof t === 'object').slice(-MAX_FORESHADOW_THREADS)
    : [];
  emp.sleepDream =
    emp.sleepDream && typeof emp.sleepDream === 'object' ? emp.sleepDream : null;
  emp.absentCourtStreak = Math.max(0, Math.round(Number(emp.absentCourtStreak) || 0));
  emp.haremDaysStreak = Math.max(0, Math.round(Number(emp.haremDaysStreak) || 0));
  emp.skipCourtToday = Boolean(emp.skipCourtToday);
  emp.lifestyleStyle = String(emp.lifestyleStyle || deriveLifestyleInfo(emp).lifestyleStyle).slice(0, 32);
  emp.reputationTraits =
    Array.isArray(emp.reputationTraits) && emp.reputationTraits.length > 0
      ? emp.reputationTraits.map(s => String(s).slice(0, 16)).filter(Boolean).slice(0, MAX_REPUTATION_TRAITS)
      : ['初登大宝'];
  emp.activitiesDoneThisMonth = Array.isArray(emp.activitiesDoneThisMonth)
    ? emp.activitiesDoneThisMonth
    : [];
  emp.activeScene = emp.activeScene && typeof emp.activeScene === 'object' ? emp.activeScene : null;
  emp.aiConfig = normalizeAiConfig(emp.aiConfig);
  return emp;
}

export function computeEmperorPersonaTitle(emp) {
  const t = emp.talents || DEFAULT_TALENTS;
  const prestige = emp.prestige ?? 55;
  const dread = emp.dread ?? 35;
  const stress = emp.stress ?? 24;
  const health = emp.health ?? 82;
  const acts = Array.isArray(emp.activitiesDoneThisMonth) ? emp.activitiesDoneThisMonth : [];

  const counts = {};
  for (const act of acts) {
    const vid = typeof act === 'string' ? act : act?.venueId;
    if (vid) counts[vid] = (counts[vid] || 0) + 1;
  }

  let title = '勤政新君';
  const absent = emp.absentCourtStreak || 0;
  const haremStreak = emp.haremDaysStreak || 0;

  if (absent >= 4 && haremStreak < 3) {
    title = '万历垂拱';
  } else if (haremStreak >= 3) {
    title = '深宫眷主';
  } else if (
    absent >= 2 &&
    ((counts.incognito_beijing || 0) + (counts.capital_market || 0) + (counts.leopard_house || 0) + (counts.grand_hunt || 0) >= 1)
  ) {
    title = '怠政浪子';
  } else if (stress >= 80 && health <= 55) {
    title = '忧勤倦主';
  } else if (prestige >= 80 && t.statecraft >= 70 && t.learning >= 68 && stress <= 45) {
    title = '中兴明主';
  } else if (t.martial >= 58 || (counts.leopard_house || 0) + (counts.grand_hunt || 0) >= 2) {
    title = '豹房武皇';
  } else if (t.mysticism >= 45 || (counts.alchemy_stargaze || 0) + (counts.royal_temple || 0) >= 2) {
    title = '玄修道君';
  } else if (dread >= 60 || (dread >= 54 && dread >= prestige - 4)) {
    title = '铁腕雄主';
  } else if (
    (counts.incognito_beijing || 0) + (counts.capital_market || 0) >= 2 ||
    ((counts.incognito_beijing || 0) + (counts.capital_market || 0) >= 1 && prestige >= 60) ||
    (prestige >= 70 && t.statecraft >= 60)
  ) {
    title = '微服圣君';
  } else if (
    t.learning >= 66 ||
    (counts.imperial_garden || 0) +
      (counts.harem_night || 0) +
      (counts.study_arts || 0) +
      (counts.imperial_academy || 0) >=
      2
  ) {
    title = '风流雅帝';
  } else if (emp.skipCourtToday) {
    title = '逍遥圣君';
  }

  const meta = TITLE_META_MAP[title] || {
    title: '勤政新君',
    tagline: '初登大宝，励精图治',
  };
  return {
    personaTitle: meta.title,
    personaTagline: meta.tagline,
  };
}

export function computeNextMonthEnergy(health, stress) {
  let nextEnergy = 6;
  if (health < 55 || stress >= 75) {
    nextEnergy = 4;
  } else if (health < 75 || stress >= 50) {
    nextEnergy = 5;
  }
  return clamp(nextEnergy, 4, 6);
}

function refreshMoodAndTitle(emp, explicitMood = null) {
  if (typeof explicitMood === 'string' && explicitMood.trim()) {
    emp.mood = explicitMood.trim().slice(0, 12);
  } else if (emp.stress >= 78) {
    emp.mood = '倦怠';
  } else if (emp.stress >= 60) {
    emp.mood = '忧勤';
  } else if (emp.dread >= 68 && emp.mood === '沉稳') {
    emp.mood = '深沉';
  } else if (emp.stress <= 20 && (emp.mood === '倦怠' || emp.mood === '忧勤')) {
    emp.mood = '清朗';
  }

  emp.lifestyleStyle = deriveLifestyleInfo(emp).lifestyleStyle;
  const { personaTitle, personaTagline } = computeEmperorPersonaTitle(emp);
  emp.personaTitle = personaTitle;
  emp.personaTagline = personaTagline;
}

function applyEmperorEventReaction(emp, evt) {
  if (!evt || typeof evt.type !== 'string') return false;
  switch (evt.type) {
    case 'MEMORIAL_RESCRIPTED':
      emp.stress = clamp100(emp.stress + 2);
      return true;
    case 'HAREM_FAVOR_BESTOWED':
      emp.stress = clamp100(emp.stress - 6);
      emp.haremDaysStreak = Math.min(99, (emp.haremDaysStreak || 0) + 1);
      return true;
    case 'ESTATE_CONFISCATED':
      emp.dread = clamp100(emp.dread + 2);
      return true;
    default:
      return false;
  }
}

export const EmperorPersonaModule = Object.freeze({
  id: 'emperor-persona',
  ownedSlices: ['emperor'],

  /**
   * Event listener hook for zero-coupling FactEvent reactions.
   * Also replayed deterministically during monthly `events_and_chronicle` settlement.
   */
  onEvent(state, evt) {
    const emperor = normalizeEmperorSlice(state.emperor);
    const changed = applyEmperorEventReaction(emperor, evt);
    if (!changed) return null;
    refreshMoodAndTitle(emperor);
    return {
      slicePatches: { emperor },
      events: [],
    };
  },

  charges: {
    PUNISH_MINISTER: {
      validate: () => ({ ok: true }),
      apply(state, op) {
        if (op.severity === 'reprimanded') return {};
        return { slicePatches: { emperor: retireAssignments(state.emperor, op.ministerId, state.meta.turn) } };
      },
    },
  },

  operations: {
    TRANSITION_DAY_PHASE: {
      allowedRoles: [ACTOR_ROLES.PLAYER, ACTOR_ROLES.SCENARIO, ACTOR_ROLES.SYSTEM],
      validate(state, op) {
        if (['dawn_wake', 'morning_court'].includes(op.phase) && !courtIsOpen(state.emperor)) {
          return { ok: false, code: 'COURT_CLOSED', reason: '本周已经退朝，安寝至下周才能再开朝会' };
        }
        if (!VALID_DAY_PHASES.includes(op.phase)) {
          return {
            ok: false,
            code: 'INVALID_DAY_PHASE',
            reason: '未知时辰阶段，须为晨起漱盥、早朝理政、午膳经筵、退朝燕居或夜宴安寝',
          };
        }
        return {
          ok: true,
          summary: `移时换景，转入「${getPhaseLabel(op.phase)}」`,
        };
      },
      apply(state, op) {
        const emperor = normalizeEmperorSlice(state.emperor);
        const fromPhase = emperor.dayPhase;
        const toPhase = op.phase;
        emperor.dayPhase = toPhase;

        if (op.dailyBrief && typeof op.dailyBrief === 'object') {
          emperor.dailyBrief = {
            ...emperor.dailyBrief,
            weather: String(op.dailyBrief.weather || emperor.dailyBrief.weather).slice(0, 60),
            breakfastNote: String(op.dailyBrief.breakfastNote || emperor.dailyBrief.breakfastNote).slice(0, 120),
            servantWhisper: String(op.dailyBrief.servantWhisper || emperor.dailyBrief.servantWhisper).slice(0, 160),
            moodHint: String(op.dailyBrief.moodHint || emperor.dailyBrief.moodHint).slice(0, 80),
          };
        }

        const fromLabel = getPhaseLabel(fromPhase);
        const toLabel = getPhaseLabel(toPhase);
        const summary =
          toPhase === 'dawn_wake'
            ? `天色破晓，转入「${toLabel}」`
            : toPhase === 'midday_rest'
              ? `散朝传膳，时入「${toLabel}」`
              : toPhase === 'after_court'
                ? `退朝更衣，时入「${toLabel}」`
                : toPhase === 'palace_night'
                  ? `宫灯初上，时入「${toLabel}」`
                  : `晨钟鸣响，还御「${toLabel}」`;

        if (op.logText || fromPhase !== toPhase) {
          pushDailyLogEntry(emperor, op.logText || `${toLabel}：${DAY_PHASE_META_MAP[toPhase]?.subtitle || summary}`);
        }

        return {
          slicePatches: { emperor },
          summary,
          previewImpact: { fromPhase, toPhase, dayPhaseLabel: toLabel },
          events: [
            {
              type: 'DAY_PHASE_CHANGED',
              visibility: VISIBILITY_LEVELS.COURT,
              payload: { phase: toPhase, fromPhase, toPhase, fromLabel, toLabel, summary },
            },
          ],
        };
      },
    },

    PERFORM_EMPEROR_ACTIVITY: {
      allowedRoles: [ACTOR_ROLES.PLAYER, ACTOR_ROLES.SCENARIO, ACTOR_ROLES.SYSTEM],
      validate(state, op) {
        const venue = VENUE_MAP[op.venueId];
        if (!venue) {
          return { ok: false, code: 'UNKNOWN_VENUE', reason: '紫禁内外查无此退朝去处' };
        }
        const rawCost = op.energyCost === undefined ? (venue.energyCost ?? 1) : Number(op.energyCost);
        if (!Number.isFinite(rawCost) || rawCost < 0 || rawCost > 4) {
          return { ok: false, code: 'INVALID_ENERGY_COST', reason: '精力消耗须在 0~4 点之间' };
        }
        const cost = Math.round(rawCost);
        const emperor = normalizeEmperorSlice(state.emperor);
        if (emperor.energy < cost) {
          return {
            ok: false,
            code: 'INSUFFICIENT_ENERGY',
            reason: `圣躬精力不足（尚余 ${emperor.energy} 点，此行需 ${cost} 点），请安寝入次日或推进下月`,
          };
        }
        if (op.talentKey && !VALID_TALENT_KEYS.includes(op.talentKey)) {
          return { ok: false, code: 'INVALID_TALENT_KEY', reason: '未知天子修为项' };
        }
        return {
          ok: true,
          summary: `耗精力 ${cost} 点，赴「${venue.title}」`,
        };
      },
      apply(state, op) {
        const emperor = normalizeEmperorSlice(state.emperor);
        const venue = VENUE_MAP[op.venueId];
        const defaults = venue.defaultDeltas || {};

        const cost = clamp(
          Math.round(op.energyCost === undefined ? (venue.energyCost ?? 1) : Number(op.energyCost)),
          0,
          4
        );
        const healthDelta = clamp(
          Math.round(op.healthDelta !== undefined ? Number(op.healthDelta) || 0 : defaults.healthDelta || 0),
          -15,
          15
        );
        const stressDelta = clamp(
          Math.round(op.stressDelta !== undefined ? Number(op.stressDelta) || 0 : defaults.stressDelta || 0),
          -25,
          20
        );
        const prestigeDelta = clamp(
          Math.round(op.prestigeDelta !== undefined ? Number(op.prestigeDelta) || 0 : defaults.prestigeDelta || 0),
          -12,
          12
        );
        const dreadDelta = clamp(
          Math.round(op.dreadDelta !== undefined ? Number(op.dreadDelta) || 0 : defaults.dreadDelta || 0),
          -12,
          12
        );
        const talentKey = op.talentKey || defaults.talentKey || null;
        const talentDelta = talentKey
          ? clamp(
              Math.round(op.talentDelta !== undefined ? Number(op.talentDelta) || 0 : defaults.talentDelta || 0),
              -8,
              10
            )
          : 0;

        emperor.energy = clamp(emperor.energy - cost, 0, emperor.maxEnergy);

        // Special rest/clinic recovery: allow imperial_clinic (or energyRecover > 0) to restore energy gently up to maxEnergy
        const rawEnergyRecover =
          op.energyRecover !== undefined
            ? Number(op.energyRecover) || 0
            : defaults.energyRecover !== undefined
              ? Number(defaults.energyRecover) || 0
              : venue.id === 'imperial_clinic'
                ? 1
                : 0;
        const repeatClinic = venue.id === 'imperial_clinic' && emperor.activitiesDoneThisMonth.some(
          entry => entry.dayNumber === emperor.dayNumber && entry.venueId === venue.id
        );
        const energyRecoverCap = repeatClinic ? 0 : clamp(Math.round(rawEnergyRecover), 0, 2);
        let energyRecovered = 0;
        if (energyRecoverCap > 0 && emperor.energy < emperor.maxEnergy) {
          const prevEnergy = emperor.energy;
          emperor.energy = clamp(emperor.energy + energyRecoverCap, 0, emperor.maxEnergy);
          energyRecovered = emperor.energy - prevEnergy;
        }

        emperor.health = clamp100(emperor.health + healthDelta);
        emperor.stress = clamp100(emperor.stress + stressDelta);
        emperor.prestige = clamp100(emperor.prestige + prestigeDelta);
        emperor.dread = clamp100(emperor.dread + dreadDelta);
        if (talentKey && talentDelta) {
          emperor.talents[talentKey] = clamp100(emperor.talents[talentKey] + talentDelta);
        }

        // Natural Time Auto-Advance (时刻自然推进): consuming cost > 0 smoothly advances 1 phase along VALID_DAY_PHASES, clamped at palace_night
        const phaseBefore = emperor.dayPhase;
        let phaseAfter = phaseBefore;
        let phaseAdvanced = false;
        if (cost > 0 && op.autoAdvancePhase !== false) {
          const curPhaseIdx = VALID_DAY_PHASES.indexOf(phaseBefore);
          if (curPhaseIdx >= 0 && curPhaseIdx < VALID_DAY_PHASES.length - 1) {
            phaseAfter = VALID_DAY_PHASES[curPhaseIdx + 1];
            emperor.dayPhase = phaseAfter;
            phaseAdvanced = true;
          } else if (curPhaseIdx === -1) {
            phaseAfter = 'palace_night';
            emperor.dayPhase = phaseAfter;
            phaseAdvanced = phaseAfter !== phaseBefore;
          }
        }

        const noteParts = [];
        if (energyRecovered > 0) noteParts.push(`精力 +${energyRecovered}`);
        if (healthDelta) noteParts.push(`龙体 ${healthDelta > 0 ? '+' : ''}${healthDelta}`);
        if (stressDelta) noteParts.push(`劳心 ${stressDelta > 0 ? '+' : ''}${stressDelta}`);
        if (prestigeDelta) noteParts.push(`威望 ${prestigeDelta > 0 ? '+' : ''}${prestigeDelta}`);
        if (dreadDelta) noteParts.push(`帝威 ${dreadDelta > 0 ? '+' : ''}${dreadDelta}`);
        if (talentKey && talentDelta) {
          noteParts.push(`${TALENT_ZH_MAP[talentKey] || '修为'} ${talentDelta > 0 ? '+' : ''}${talentDelta}`);
        }

        const summary =
          typeof op.summary === 'string' && op.summary.trim()
            ? op.summary.trim().slice(0, 120)
            : `赴「${venue.title}」${noteParts.length ? `（${noteParts.join('，')}）` : ''}`;

        emperor.activitiesDoneThisMonth.push({
          id: `act_t${state.meta.turn}_${emperor.activitiesDoneThisMonth.length + 1}`,
          venueId: venue.id,
          venueTitle: venue.title,
          summary,
          turn: state.meta.turn,
          dayNumber: emperor.dayNumber,
          phase: phaseBefore,
        });
        if (emperor.activitiesDoneThisMonth.length > 16) {
          emperor.activitiesDoneThisMonth = emperor.activitiesDoneThisMonth.slice(-16);
        }

        pushDailyLogEntry(emperor, `${getPhaseLabel(phaseBefore)}·${summary}`);
        if (venue.id === 'harem_night') {
          emperor.haremDaysStreak = Math.min(99, (emperor.haremDaysStreak || 0) + 1);
        }
        if (op.skipCourt) {
          emperor.skipCourtToday = true;
          emperor.absentCourtStreak = Math.min(99, (emperor.absentCourtStreak || 0) + 1);
        }
        emperor.reputationTraits = deriveReputationTraits(emperor);
        refreshMoodAndTitle(emperor, op.mood || defaults.mood || null);

        return {
          slicePatches: { emperor },
          summary,
          previewImpact: {
            venueId: venue.id,
            energyAfter: emperor.energy,
            energyRecovered,
            healthAfter: emperor.health,
            stressAfter: emperor.stress,
            prestigeAfter: emperor.prestige,
            dreadAfter: emperor.dread,
            talentKey,
            talentAfter: talentKey ? emperor.talents[talentKey] : null,
            phaseBefore,
            phaseAfter,
            phaseAdvanced,
            dayPhaseLabel: getPhaseLabel(phaseAfter),
            personaTitle: emperor.personaTitle,
            reputationTraits: emperor.reputationTraits,
          },
          events: [
            {
              type: 'EMPEROR_ACTIVITY_PERFORMED',
              visibility: VISIBILITY_LEVELS.COURT,
              payload: {
                venueId: venue.id,
                venueTitle: venue.title,
                energyCost: cost,
                energyRecovered,
                healthDelta,
                stressDelta,
                prestigeDelta,
                dreadDelta,
                talentKey,
                talentDelta,
                phaseBefore,
                phaseAfter,
                phaseAdvanced,
                mood: emperor.mood,
                personaTitle: emperor.personaTitle,
                summary,
              },
            },
          ],
        };
      },
    },

    SET_ACTIVE_AI_SCENE: {
      allowedRoles: [ACTOR_ROLES.PLAYER, ACTOR_ROLES.SCENARIO, ACTOR_ROLES.SYSTEM],
      validate(_state, op) {
        if (op.scene === null || op.scene === undefined) {
          return { ok: true, summary: '收束当前退朝对手戏剧场' };
        }
        if (typeof op.scene !== 'object' || Array.isArray(op.scene)) {
          return { ok: false, code: 'INVALID_SCENE_OBJECT', reason: '剧场数据必须为对象或空值' };
        }
        if (!op.scene.venueId && !op.scene.title && !op.scene.id) {
          return { ok: false, code: 'INCOMPLETE_SCENE', reason: '剧场数据缺少去处或剧目标识' };
        }
        return {
          ok: true,
          summary: `演进剧场「${String(op.scene.title || op.scene.venueTitle || '燕居戏幕').slice(0, 48)}」`,
        };
      },
      apply(state, op) {
        const emperor = normalizeEmperorSlice(state.emperor);
        const prevScene = emperor.activeScene;
        const events = [];

        if (op.scene === null || op.scene === undefined) {
          emperor.activeScene = null;
          const shouldEmitConcluded =
            Boolean(prevScene) &&
            !op.silent &&
            (Boolean(prevScene.concluded) ||
              Boolean(op.concluded) ||
              Boolean(op.conclusionSummary) ||
              Boolean(prevScene.conclusionSummary));

          const conclusionSummary = String(
            op.conclusionSummary || prevScene?.conclusionSummary || '戏幕收尾，圣驾还宫。'
          )
            .trim()
            .slice(0, 240);

          if (shouldEmitConcluded) {
            pushDailyLogEntry(emperor, `戏幕落成：${conclusionSummary.slice(0, 96)}`);
            events.push({
              type: 'AI_SCENE_CONCLUDED',
              visibility: VISIBILITY_LEVELS.COURT,
              payload: {
                sceneId: prevScene.id || null,
                venueId: prevScene.venueId || null,
                venueTitle: prevScene.venueTitle || VENUE_MAP[prevScene.venueId]?.title || '退朝燕居',
                title: prevScene.title || '宫闱私晤',
                partnerName: prevScene.partner?.name || prevScene.partnerName || '',
                rounds: Number(prevScene.turnCount || prevScene.round) || 1,
                conclusionSummary,
                summary: conclusionSummary,
              },
            });
          }

          return {
            slicePatches: { emperor },
            summary: shouldEmitConcluded
              ? `剧场落幕：${conclusionSummary.slice(0, 64)}`
              : '已离席还宫',
            previewImpact: { activeSceneCleared: true, concluded: shouldEmitConcluded },
            events,
          };
        }

        const cleanScene = sanitizeSceneValue(op.scene);
        // Editing or switching an answer changes its wording, never its settled effects.
        const personId = cleanScene.partner?.id;
        const memory = emperor.npcMemories[personId];
        if (memory && prevScene?.id === cleanScene.id && prevScene?.turnCount === cleanScene.turnCount &&
            prevScene?.lastPlayerInput && cleanScene.npcSpeech !== prevScene.npcSpeech) {
          memory.lastReply = String(cleanScene.npcSpeech || '').slice(-240);
        }
        emperor.activeScene = cleanScene;
        const title = String(cleanScene.title || cleanScene.venueTitle || '退朝戏幕').slice(0, 60);

        return {
          slicePatches: { emperor },
          summary: `当前戏幕：「${title}」`,
          previewImpact: { sceneId: cleanScene.id || null, venueId: cleanScene.venueId || null },
          events,
        };
      },
    },

    UPDATE_AI_CONFIG: {
      allowedRoles: [ACTOR_ROLES.PLAYER, ACTOR_ROLES.SCENARIO, ACTOR_ROLES.SYSTEM],
      validate(_state, op) {
        if (!op || typeof op !== 'object') {
          return { ok: false, code: 'INVALID_AI_CONFIG', reason: '灵枢调度配置格式有误' };
        }
        return { ok: true, summary: '更新灵枢双轨模型与酒馆文风预设' };
      },
      apply(state, op) {
        const emperor = normalizeEmperorSlice(state.emperor);
        const cur = normalizeAiConfig(emperor.aiConfig);
        const patch = op.config && typeof op.config === 'object' ? op.config : op;
        emperor.aiConfig = normalizeAiConfig({
          ...cur,
          ...patch,
          writerSelection:
            patch.writerSelection === null
              ? { provider: '', model: '', reasoningEffort: '' }
              : patch.writerSelection && typeof patch.writerSelection === 'object'
                ? { ...cur.writerSelection, ...patch.writerSelection }
                : cur.writerSelection,
          logicSelection:
            patch.logicSelection === null
              ? { provider: '', model: '', reasoningEffort: '' }
              : patch.logicSelection && typeof patch.logicSelection === 'object'
                ? { ...cur.logicSelection, ...patch.logicSelection }
                : cur.logicSelection,
        });
        return {
          slicePatches: { emperor },
          summary: `灵枢调度已生效（${emperor.aiConfig.narrativeStyle} · ${emperor.aiConfig.proseLength}）`,
          previewImpact: { aiConfig: emperor.aiConfig },
          events: [],
        };
      },
    },

    APPLY_EMPEROR_DELTA: {
      allowedRoles: [ACTOR_ROLES.PLAYER, ACTOR_ROLES.SCENARIO, ACTOR_ROLES.SYSTEM],
      validate(_state, op) {
        const numericKeys = [
          'healthDelta',
          'stressDelta',
          'energyDelta',
          'prestigeDelta',
          'dreadDelta',
          'talentDelta',
        ];
        const hasNumeric = numericKeys.some(k => typeof op[k] === 'number' && Number.isFinite(op[k]));
        const hasTalentMap =
          op.talentDeltas && typeof op.talentDeltas === 'object' && Object.keys(op.talentDeltas).length > 0;
        const hasMood = typeof op.mood === 'string' && op.mood.trim().length > 0;

        if (!hasNumeric && !hasTalentMap && !hasMood) {
          return { ok: false, code: 'EMPTY_EMPEROR_DELTA', reason: '圣躬微调参数为空' };
        }
        if (op.talentKey && !VALID_TALENT_KEYS.includes(op.talentKey)) {
          return { ok: false, code: 'INVALID_TALENT_KEY', reason: '未知天子修为项' };
        }
        return {
          ok: true,
          summary: op.reason ? String(op.reason).slice(0, 80) : '圣躬状态与帝王心境微调',
        };
      },
      apply(state, op) {
        const emperor = normalizeEmperorSlice(state.emperor);

        const healthDelta = clamp(Math.round(Number(op.healthDelta) || 0), -15, 15);
        const stressDelta = clamp(Math.round(Number(op.stressDelta) || 0), -20, 20);
        const energyDelta = clamp(Math.round(Number(op.energyDelta) || 0), -2, 2);
        const prestigeDelta = clamp(Math.round(Number(op.prestigeDelta) || 0), -12, 12);
        const dreadDelta = clamp(Math.round(Number(op.dreadDelta) || 0), -12, 12);

        const notes = [];
        if (healthDelta) {
          emperor.health = clamp100(emperor.health + healthDelta);
          notes.push(`龙体 ${healthDelta > 0 ? '+' : ''}${healthDelta}`);
        }
        if (stressDelta) {
          emperor.stress = clamp100(emperor.stress + stressDelta);
          notes.push(`劳心 ${stressDelta > 0 ? '+' : ''}${stressDelta}`);
        }
        if (energyDelta) {
          emperor.energy = clamp(emperor.energy + energyDelta, 0, emperor.maxEnergy);
          notes.push(`精力 ${energyDelta > 0 ? '+' : ''}${energyDelta}`);
        }
        if (prestigeDelta) {
          emperor.prestige = clamp100(emperor.prestige + prestigeDelta);
          notes.push(`威望 ${prestigeDelta > 0 ? '+' : ''}${prestigeDelta}`);
        }
        if (dreadDelta) {
          emperor.dread = clamp100(emperor.dread + dreadDelta);
          notes.push(`帝威 ${dreadDelta > 0 ? '+' : ''}${dreadDelta}`);
        }

        const appliedTalents = {};
        if (op.talentKey && VALID_TALENT_KEYS.includes(op.talentKey)) {
          const td = clamp(Math.round(Number(op.talentDelta) || 0), -8, 10);
          if (td) {
            emperor.talents[op.talentKey] = clamp100(emperor.talents[op.talentKey] + td);
            appliedTalents[op.talentKey] = td;
            notes.push(`${TALENT_ZH_MAP[op.talentKey] || '修为'} ${td > 0 ? '+' : ''}${td}`);
          }
        }
        if (op.talentDeltas && typeof op.talentDeltas === 'object') {
          for (const [k, rawV] of Object.entries(op.talentDeltas)) {
            if (!VALID_TALENT_KEYS.includes(k)) continue;
            const td = clamp(Math.round(Number(rawV) || 0), -8, 10);
            if (td) {
              emperor.talents[k] = clamp100(emperor.talents[k] + td);
              appliedTalents[k] = (appliedTalents[k] || 0) + td;
              notes.push(`${TALENT_ZH_MAP[k] || '修为'} ${td > 0 ? '+' : ''}${td}`);
            }
          }
        }

        const explicitMood = typeof op.mood === 'string' && op.mood.trim() ? op.mood.trim().slice(0, 12) : null;
        refreshMoodAndTitle(emperor, explicitMood);
        emperor.reputationTraits = deriveReputationTraits(emperor);
        if (explicitMood) notes.push(`心境转「${explicitMood}」`);

        const reason = op.reason ? String(op.reason).trim().slice(0, 80) : '圣躬心境流转';
        const summary = notes.length ? `${reason}（${notes.join('，')}）` : reason;

        return {
          slicePatches: { emperor },
          summary,
          previewImpact: {
            healthDelta,
            stressDelta,
            energyDelta,
            prestigeDelta,
            dreadDelta,
            appliedTalents,
            mood: emperor.mood,
            personaTitle: emperor.personaTitle,
          },
          events: [
            {
              type: 'EMPEROR_DELTA_APPLIED',
              visibility: VISIBILITY_LEVELS.COURT,
              payload: {
                reason,
                healthDelta,
                stressDelta,
                energyDelta,
                prestigeDelta,
                dreadDelta,
                appliedTalents,
                mood: emperor.mood,
                personaTitle: emperor.personaTitle,
                summary,
              },
            },
          ],
        };
      },
    },

    UPDATE_NPC_MEMORY: {
      allowedRoles: [ACTOR_ROLES.PLAYER, ACTOR_ROLES.SCENARIO, ACTOR_ROLES.SYSTEM],
      validate(_state, op) {
        const personId = String(op.personId || op.npcId || '').trim();
        if (!personId) {
          return { ok: false, code: 'MISSING_PERSON_ID', reason: '记言留痕缺少人物标识' };
        }
        return { ok: true, summary: `更新 ${String(op.name || personId).slice(0, 20)} 的活人长期记忆` };
      },
      apply(state, op) {
        const emperor = normalizeEmperorSlice(state.emperor);
        const personId = String(op.personId || op.npcId).trim().slice(0, 64);
        const existing = emperor.npcMemories[personId] || {
          id: personId,
          name: String(op.name || personId).slice(0, 32),
          kind: String(op.kind || 'minister').slice(0, 20),
          title: String(op.title || '').slice(0, 32),
          impression: '初晤留痕，静观圣心。',
          trust: 50,
          fear: 35,
          bond: 40,
          lastTopic: '',
          rememberedQuotes: [],
          secretKnown: '',
          lastTurn: state.meta.turn,
          lastDay: emperor.dayNumber,
        };

        const trustBase = typeof op.trust === 'number' && Number.isFinite(op.trust) ? op.trust : existing.trust;
        const fearBase = typeof op.fear === 'number' && Number.isFinite(op.fear) ? op.fear : existing.fear;
        const bondBase = typeof op.bond === 'number' && Number.isFinite(op.bond) ? op.bond : existing.bond;
        const trustDelta = clamp(Math.round(Number(op.trustDelta) || 0), -25, 25);
        const fearDelta = clamp(Math.round(Number(op.fearDelta) || 0), -25, 25);
        const bondDelta = clamp(Math.round(Number(op.bondDelta) || 0), -25, 25);

        const quotes = Array.isArray(existing.rememberedQuotes) ? [...existing.rememberedQuotes] : [];
        const newQuote = String(op.quote || op.rememberedQuote || '').trim().slice(0, 120);
        if (newQuote) {
          const previous = quotes.indexOf(newQuote);
          if (previous >= 0) quotes.splice(previous, 1);
          quotes.push(newQuote);
        }
        const trimmedQuotes = quotes.slice(-MAX_REMEMBERED_QUOTES);

        const nextMem = {
          ...existing,
          id: personId,
          name: String(op.name || existing.name || personId).slice(0, 32),
          kind: String(op.kind || existing.kind || 'minister').slice(0, 20),
          title: String(op.title || existing.title || '').slice(0, 32),
          impression: op.impression
            ? String(op.impression).trim().slice(0, 80)
            : existing.impression,
          trust: clamp100(Math.round(trustBase + trustDelta)),
          fear: clamp100(Math.round(fearBase + fearDelta)),
          bond: clamp100(Math.round(bondBase + bondDelta)),
          lastTopic: op.lastTopic ? String(op.lastTopic).trim().slice(0, 64) : existing.lastTopic,
          rememberedQuotes: trimmedQuotes,
          ...(op.petitionTurn === state.meta.turn ? { petitionTurn: op.petitionTurn } : {}),
          ...(op.knowsIdentity ? { knowsIdentity: true } : {}),
          ...(op.assignment ? { assignment: structuredClone(op.assignment) } : {}),
          lastReply: String(op.lastReply || existing.lastReply || '').slice(-240),
          secretKnown: op.secretKnown
            ? String(op.secretKnown).trim().slice(0, 120)
            : existing.secretKnown,
          lastTurn: state.meta.turn,
          lastDay: emperor.dayNumber,
        };

        // Keep insertion order chronological even on a return visit in the same week.
        delete emperor.npcMemories[personId];
        emperor.npcMemories[personId] = nextMem;

        // Keep memory table bounded deterministically
        const keys = Object.keys(emperor.npcMemories);
        if (keys.length > MAX_NPC_MEMORIES) {
          const inProgress = key => ['待裁', '半额试办', '准行', '待验收', '待核销', '交接复核'].includes(emperor.npcMemories[key].assignment?.status);
          const sorted = keys.sort(
            (a, b) =>
              Number(inProgress(a)) - Number(inProgress(b)) ||
              (emperor.npcMemories[a].lastTurn || 0) - (emperor.npcMemories[b].lastTurn || 0) ||
              (emperor.npcMemories[a].lastDay || 0) - (emperor.npcMemories[b].lastDay || 0) ||
              a.localeCompare(b)
          );
          while (sorted.length > MAX_NPC_MEMORIES && !inProgress(sorted[0])) {
            const id = sorted.shift();
            const task = emperor.npcMemories[id].assignment;
            if (task) {
              emperor.pastAssignments ??= {};
              emperor.pastAssignments[id] = task;
            }
            delete emperor.npcMemories[id];
          }
        }

        emperor.reputationTraits = deriveReputationTraits(emperor);

        return {
          slicePatches: { emperor },
          summary: `${nextMem.name}铭记圣谕（信重 ${nextMem.trust} · 敬畏 ${nextMem.fear}）`,
          previewImpact: { personId, name: nextMem.name, trust: nextMem.trust, fear: nextMem.fear, bond: nextMem.bond },
          events: [
            {
              type: 'NPC_MEMORY_UPDATED',
              visibility: VISIBILITY_LEVELS.SECRET,
              payload: {
                personId,
                name: nextMem.name,
                impression: nextMem.impression,
                trust: nextMem.trust,
                fear: nextMem.fear,
                quote: newQuote || null,
              },
            },
          ],
        };
      },
    },

    PLANT_FORESHADOW_THREAD: {
      allowedRoles: [ACTOR_ROLES.PLAYER, ACTOR_ROLES.SCENARIO, ACTOR_ROLES.SYSTEM],
      validate(_state, op) {
        if (op.resolveThreadId) {
          return { ok: true, summary: '结案暗线伏笔' };
        }
        const title = String(op.title || op.thread?.title || '').trim();
        if (!title) {
          return { ok: false, code: 'EMPTY_FORESHADOW_TITLE', reason: '伏笔标题不可为空' };
        }
        return { ok: true, summary: `埋下暗线伏笔「${title.slice(0, 32)}」` };
      },
      apply(state, op) {
        const emperor = normalizeEmperorSlice(state.emperor);
        if (op.resolveThreadId) {
          const tid = String(op.resolveThreadId);
          const target = emperor.foreshadowThreads.find(t => t.id === tid);
          if (target) {
            target.resolved = true;
            target.dueInDays = 0;
            if (op.resolutionNote) {
              target.resolutionNote = String(op.resolutionNote).trim().slice(0, 120);
            }
          }
          return {
            slicePatches: { emperor },
            summary: target ? `伏笔已应验：「${target.title}」` : '伏笔已归档',
            events: target
              ? [
                  {
                    type: 'FORESHADOW_RESOLVED',
                    visibility: VISIBILITY_LEVELS.COURT,
                    payload: { threadId: target.id, title: target.title },
                  },
                ]
              : [],
          };
        }

        const raw = op.thread && typeof op.thread === 'object' ? op.thread : op;
        const title = String(raw.title || '').trim().slice(0, 48);
        const existingIdx = emperor.foreshadowThreads.findIndex(t => !t.resolved && t.title === title);
        const threadId = String(
          raw.id || `fs_t${state.meta.turn}_d${emperor.dayNumber}_${stableHashId(title)}`
        ).slice(0, 48);
        const severity = ['low', 'medium', 'high'].includes(raw.severity) ? raw.severity : 'medium';

        const thread = {
          id: threadId,
          title,
          sourceVenue: String(raw.sourceVenue || '宫闱私晤').trim().slice(0, 32),
          seedSummary: String(raw.seedSummary || title).trim().slice(0, 160),
          ownerName: String(raw.ownerName || '宫中耳目').trim().slice(0, 32),
          dueInDays: clamp(Math.round(Number(raw.dueInDays ?? 2) || 2), 1, 5),
          severity,
          resolved: false,
          createdTurn: state.meta.turn,
          createdDay: emperor.dayNumber,
        };

        if (existingIdx >= 0) {
          emperor.foreshadowThreads[existingIdx] = { ...emperor.foreshadowThreads[existingIdx], ...thread };
        } else {
          if (emperor.foreshadowThreads.length >= MAX_FORESHADOW_THREADS) {
            const resolvedIdx = emperor.foreshadowThreads.findIndex(t => t.resolved);
            emperor.foreshadowThreads.splice(resolvedIdx >= 0 ? resolvedIdx : 0, 1);
          }
          emperor.foreshadowThreads.push(thread);
        }

        pushDailyLogEntry(emperor, `暗线初埋：${thread.title}`);

        return {
          slicePatches: { emperor },
          summary: `伏笔暗埋：「${thread.title}」（约 ${thread.dueInDays} 日后生变）`,
          previewImpact: { threadId: thread.id, dueInDays: thread.dueInDays, severity: thread.severity },
          events: [
            {
              type: 'FORESHADOW_PLANTED',
              visibility: VISIBILITY_LEVELS.SECRET,
              payload: thread,
            },
          ],
        };
      },
    },

    TICK_DAY_AND_DREAM: {
      allowedRoles: [ACTOR_ROLES.PLAYER, ACTOR_ROLES.SCENARIO, ACTOR_ROLES.SYSTEM],
      validate() {
        return { ok: true, summary: '安寝入梦，休养一周迎新周晨曦并结算暗线伏笔' };
      },
      apply(state, op) {
        const emperor = normalizeEmperorSlice(state.emperor);
        const prevDay = emperor.dayNumber;
        const elapsedDays = 7;
        const nextDay = prevDay + elapsedDays;
        const prevWeek = clamp(Math.round(Number(emperor.weekOfMonth) || 1), 1, 4);
        const monthCompletedBySleep = prevWeek >= 4;
        const nextWeek = monthCompletedBySleep ? 1 : prevWeek + 1;

        // 1. Tick foreshadow threads down cleanly for weekly sleep pacing and collect newly due threads
        const dueThreads = [];
        for (const th of emperor.foreshadowThreads) {
          if (th.resolved) continue;
          th.dueInDays = Math.max(0, (Number(th.dueInDays) || 0) - elapsedDays);
          if (th.dueInDays === 0) {
            dueThreads.push({ id: th.id, title: th.title, ownerName: th.ownerName, seedSummary: th.seedSummary });
            if (op.autoResolveDue) {
              th.resolved = true;
            }
          }
        }

        // 2. Compose or accept AI Sleep Dream
        const rawDream = op.dream && typeof op.dream === 'object' ? op.dream : null;
        const tpl =
          DREAM_TEMPLATE_LIST.length > 0
            ? DREAM_TEMPLATE_LIST[(prevDay + Number(state.meta.seed || 0)) % DREAM_TEMPLATE_LIST.length]
            : {
                title: '梦境 · 金秤称山河',
                omen: '心有明镜，权衡见真',
                narrative: '烛影渐暗，白日未尽的低语化作梦中微澜，待新周破晓再观朝局风云。',
                aiTag: '梦兆回响',
              };

        const echoes = rawDream?.echoes && Array.isArray(rawDream.echoes)
          ? rawDream.echoes.map(e => String(e).trim().slice(0, 120)).filter(Boolean).slice(0, 4)
          : [
              ...emperor.dailyLog.slice(-2),
              ...dueThreads.slice(0, 2).map(t => `伏笔将动：「${t.title}」`),
            ].slice(0, 4);

        const sleepDream = {
          title: String(rawDream?.title || tpl.title).trim().slice(0, 48),
          omen: String(rawDream?.omen || tpl.omen).trim().slice(0, 48),
          narrative: String(rawDream?.narrative || tpl.narrative).trim().slice(0, 360),
          echoes,
          dayNumber: prevDay,
          weekOfMonth: nextWeek,
          monthCompletedBySleep,
          aiTag: String(rawDream?.aiTag || tpl.aiTag || '梦兆回响').slice(0, 16),
          source: String(rawDream?.source || 'offline').slice(0, 24),
          dueThreadTitles: dueThreads.map(t => t.title).slice(0, 3),
        };

        // 3. Weekly sleep restores full energy (6/6), recovers health and reduces stress according to cultivation
        const prevEnergy = emperor.energy;
        emperor.energy = emperor.maxEnergy;
        const energyGain = Math.max(0, emperor.energy - prevEnergy);
        emperor.stress = clamp100(emperor.stress - imperialBenefits(emperor).restRelief);
        emperor.health = clamp100(emperor.health + 5);

        const attendance = emperor.courtAttendance || (emperor.skipCourtToday ? 'skipped' : 'absent');
        if (attendance === 'absent') emperor.absentCourtStreak = Math.min(99, emperor.absentCourtStreak + 1);
        if (attendance === 'present') emperor.absentCourtStreak = 0;
        emperor.lastCourtAttendance = attendance;
        emperor.courtAttendance = null;
        emperor.meeting = null;
        emperor.skipCourtToday = false;

        // 4. Advance by 1 week (+7 days) into dawn_wake & clear daily log
        emperor.dayNumber = nextDay;
        emperor.weekOfMonth = nextWeek;
        emperor.completedMonthCycleBySleep = monthCompletedBySleep;
        emperor.dayPhase = 'dawn_wake';
        emperor.activeScene = null;
        emperor.dailyLog = [];
        emperor.sleepDream = sleepDream;
        emperor.dailyBrief =
          op.dailyBrief && typeof op.dailyBrief === 'object'
            ? {
                weather: String(op.dailyBrief.weather || DEFAULT_DAILY_BRIEF.weather).slice(0, 60),
                breakfastNote: String(op.dailyBrief.breakfastNote || DEFAULT_DAILY_BRIEF.breakfastNote).slice(0, 120),
                servantWhisper: String(op.dailyBrief.servantWhisper || DEFAULT_DAILY_BRIEF.servantWhisper).slice(0, 160),
                moodHint: String(op.dailyBrief.moodHint || DEFAULT_DAILY_BRIEF.moodHint).slice(0, 80),
              }
            : buildMorningBriefForDay(nextDay, emperor, state.meta.seed);

        emperor.reputationTraits = deriveReputationTraits(emperor);
        refreshMoodAndTitle(emperor, '清朗');

        const nextWeekLabel = monthCompletedBySleep ? '新月第 1 周' : `本月第 ${nextWeek} 周`;
        return {
          slicePatches: { emperor },
          summary: `第 ${prevWeek} 周安寝入梦「${sleepDream.title}」，一觉七日迎${nextWeekLabel}晨曦（精力回满 ${emperor.energy}/${emperor.maxEnergy}）`,
          previewImpact: {
            dayNumber: nextDay,
            prevWeek,
            weekOfMonth: nextWeek,
            monthCompletedBySleep,
            energyAfter: emperor.energy,
            energyGain,
            dueThreadsCount: dueThreads.length,
          },
          events: [
            {
              type: 'EMPEROR_SLEPT_DREAM',
              visibility: VISIBILITY_LEVELS.COURT,
              payload: {
                prevDay,
                dayNumber: nextDay,
                prevWeek,
                weekOfMonth: nextWeek,
                monthCompletedBySleep,
                dreamTitle: sleepDream.title,
                omen: sleepDream.omen,
                dueThreads,
                summary: `安寝入梦「${sleepDream.title}」（${sleepDream.omen}），一觉七日迎来${nextWeekLabel}晨曦`,
              },
            },
          ],
        };
      },
    },

    RECORD_DAILY_LOG: {
      allowedRoles: [ACTOR_ROLES.PLAYER, ACTOR_ROLES.SCENARIO, ACTOR_ROLES.SYSTEM],
      validate(_state, op) {
        if (!String(op.text || '').trim()) {
          return { ok: false, code: 'EMPTY_LOG_TEXT', reason: '起居足迹不可为空' };
        }
        return { ok: true, summary: '记录今日起居足迹' };
      },
      apply(state, op) {
        const emperor = normalizeEmperorSlice(state.emperor);
        pushDailyLogEntry(emperor, op.text);
        return {
          slicePatches: { emperor },
          summary: `起居注记：${String(op.text).trim().slice(0, 32)}`,
          events: [],
        };
      },
    },

    UPDATE_EMPEROR_TRAITS: {
      allowedRoles: [ACTOR_ROLES.PLAYER, ACTOR_ROLES.SCENARIO, ACTOR_ROLES.SYSTEM],
      validate(_state, op) {
        if (!Array.isArray(op.traits) || op.traits.length === 0) {
          return { ok: false, code: 'EMPTY_TRAITS', reason: '帝王声名签不可为空' };
        }
        return { ok: true, summary: '更新帝王性格声名画像' };
      },
      apply(state, op) {
        const emperor = normalizeEmperorSlice(state.emperor);
        emperor.reputationTraits = [
          ...new Set(op.traits.map(t => String(t || '').trim().slice(0, 16)).filter(Boolean)),
        ].slice(0, MAX_REPUTATION_TRAITS);
        if (emperor.reputationTraits.length === 0) {
          emperor.reputationTraits = ['初登大宝'];
        }
        return {
          slicePatches: { emperor },
          summary: `天下评断圣德：「${emperor.reputationTraits.join(' · ')}」`,
          events: [],
        };
      },
    },

    SKIP_COURT_TO_HAREM: {
      allowedRoles: [ACTOR_ROLES.PLAYER, ACTOR_ROLES.SCENARIO, ACTOR_ROLES.SYSTEM],
      validate(_state, op) {
        const dest = String(op.destination || 'harem');
        const allowed = ['harem', 'garden', 'night_market', 'leopard_house'];
        if (!allowed.includes(dest)) {
          return { ok: false, code: 'INVALID_DESTINATION', reason: '未知罢朝去处' };
        }
        return { ok: true, summary: '罢朝免议，随心逸游' };
      },
      apply(state, op) {
        const emperor = normalizeEmperorSlice(state.emperor);
        const dest = String(op.destination || 'harem');
        const destMeta = {
          harem: {
            label: '椒房后宫',
            phase: 'palace_night',
            mood: '温润',
            stressDelta: -14,
            healthDelta: 2,
            prestigeDelta: -1,
            dreadDelta: 0,
            isHarem: true,
          },
          garden: {
            label: '御花园听琴',
            phase: 'after_court',
            mood: '雅致',
            stressDelta: -12,
            healthDelta: 2,
            prestigeDelta: 0,
            dreadDelta: 0,
            isHarem: false,
          },
          night_market: {
            label: '京师夜市微服',
            phase: 'palace_night',
            mood: '明察',
            stressDelta: -10,
            healthDelta: 0,
            prestigeDelta: 1,
            dreadDelta: 0,
            isHarem: false,
          },
          leopard_house: {
            label: '西苑豹房骑射',
            phase: 'after_court',
            mood: '豪迈',
            stressDelta: -11,
            healthDelta: 4,
            prestigeDelta: 0,
            dreadDelta: 2,
            isHarem: false,
          },
        }[dest];

        if (!emperor.courtAttendance && !emperor.skipCourtToday) {
          emperor.absentCourtStreak = Math.min(99, (emperor.absentCourtStreak || 0) + 1);
          emperor.courtAttendance = 'skipped';
        }
        emperor.skipCourtToday = true;
        if (destMeta.isHarem) {
          emperor.haremDaysStreak = Math.min(99, (emperor.haremDaysStreak || 0) + 1);
        }
        emperor.dayPhase = destMeta.phase;
        emperor.stress = clamp100(emperor.stress + destMeta.stressDelta);
        emperor.health = clamp100(emperor.health + destMeta.healthDelta);
        emperor.prestige = clamp100(emperor.prestige + destMeta.prestigeDelta);
        emperor.dread = clamp100(emperor.dread + destMeta.dreadDelta);

        // Energy cost is optional (0 by default so player is NEVER blocked from skipping court!)
        const rawCost = op.energyCost !== undefined ? Number(op.energyCost) : 0;
        const energyCost = clamp(Math.round(Number.isFinite(rawCost) ? rawCost : 0), 0, 1);
        emperor.energy = Math.max(0, emperor.energy - energyCost);

        const summary =
          typeof op.summary === 'string' && op.summary.trim()
            ? op.summary.trim().slice(0, 120)
            : `今日罢朝免议，径赴「${destMeta.label}」（劳心 ${destMeta.stressDelta}，已连罢朝 ${emperor.absentCourtStreak} 日${destMeta.isHarem ? `，眷恋后宫 ${emperor.haremDaysStreak} 日` : ''}）`;

        emperor.activitiesDoneThisMonth.push({
          id: `skip_t${state.meta.turn}_${emperor.activitiesDoneThisMonth.length + 1}`,
          venueId: dest === 'harem' ? 'harem_night' : dest === 'garden' ? 'imperial_garden' : dest === 'night_market' ? 'incognito_beijing' : 'leopard_house',
          venueTitle: `罢朝·${destMeta.label}`,
          summary,
          turn: state.meta.turn,
          dayNumber: emperor.dayNumber,
          phase: emperor.dayPhase,
        });
        if (emperor.activitiesDoneThisMonth.length > 16) {
          emperor.activitiesDoneThisMonth = emperor.activitiesDoneThisMonth.slice(-16);
        }

        pushDailyLogEntry(emperor, `今日罢朝 · 径赴${destMeta.label}`);
        emperor.reputationTraits = deriveReputationTraits(emperor);
        refreshMoodAndTitle(emperor, destMeta.mood);
        const lifestyle = deriveLifestyleInfo(emperor);

        return {
          slicePatches: { emperor },
          summary,
          previewImpact: {
            destination: dest,
            absentCourtStreak: emperor.absentCourtStreak,
            haremDaysStreak: emperor.haremDaysStreak,
            personaTitle: emperor.personaTitle,
            freedomStatusLabel: lifestyle.freedomStatusLabel,
          },
          events: [
            {
              type: 'COURT_SKIPPED_FOR_LEISURE',
              visibility: VISIBILITY_LEVELS.COURT,
              payload: {
                destination: dest,
                destinationLabel: destMeta.label,
                absentCourtStreak: emperor.absentCourtStreak,
                haremDaysStreak: emperor.haremDaysStreak,
                personaTitle: emperor.personaTitle,
                summary,
              },
            },
          ],
        };
      },
    },

    SET_DAILY_BRIEF: {
      allowedRoles: [ACTOR_ROLES.PLAYER, ACTOR_ROLES.SCENARIO, ACTOR_ROLES.SYSTEM],
      validate(_state, op) {
        if (!op.dailyBrief || typeof op.dailyBrief !== 'object') {
          return { ok: false, code: 'INVALID_DAILY_BRIEF', reason: '晨起简报格式无效' };
        }
        return { ok: true, summary: '更新今日晨起风物与近侍私报' };
      },
      apply(state, op) {
        const emperor = normalizeEmperorSlice(state.emperor);
        emperor.dailyBrief = {
          weather: String(op.dailyBrief.weather || emperor.dailyBrief.weather).slice(0, 60),
          breakfastNote: String(op.dailyBrief.breakfastNote || emperor.dailyBrief.breakfastNote).slice(0, 120),
          servantWhisper: String(op.dailyBrief.servantWhisper || emperor.dailyBrief.servantWhisper).slice(0, 160),
          moodHint: String(op.dailyBrief.moodHint || emperor.dailyBrief.moodHint).slice(0, 80),
        };
        return {
          slicePatches: { emperor },
          summary: '晨起风物简报已更新',
          events: [],
        };
      },
    },
  },

  phases: {
    events_and_chronicle({ state, turnEvents }) {
      const emperor = normalizeEmperorSlice(state.emperor);
      const events = [];

      // 1. Replay cross-domain FactEvents via zero-coupling onEvent rules
      for (const evt of turnEvents || []) {
        applyEmperorEventReaction(emperor, evt);
      }

      // 2. High stress gently wears down imperial health; low stress lightly restores vitality
      let healthDelta = 0;
      if (emperor.stress >= 85) {
        healthDelta = -3;
      } else if (emperor.stress >= 70) {
        healthDelta = -2;
      } else if (emperor.stress <= 20 && emperor.health < 92) {
        healthDelta = 1;
      }
      if (healthDelta !== 0) {
        emperor.health = clamp100(emperor.health + healthDelta);
      }

      // 3. Reset next month's energy (4~6 points based on health & stress)
      emperor.maxEnergy = Math.max(6, emperor.maxEnergy || 6);
      emperor.energy = computeNextMonthEnergy(emperor.health, emperor.stress);

      // Weekly sleep has already advanced the clock when it closes week four.
      const remainingDays = emperor.completedMonthCycleBySleep ? 0 : (5 - emperor.weekOfMonth) * 7;
      emperor.dayNumber += remainingDays;
      for (const th of emperor.foreshadowThreads) {
        if (!th.resolved && th.dueInDays > 0) {
          th.dueInDays = Math.max(0, th.dueInDays - remainingDays);
        }
      }

      // 5. Increment emperor's age at year boundary (month 12 -> month 1 of next year)
      if (state.calendar?.month === 12) {
        emperor.age += 1;
      }

      // 6. Reset monthly cycle state for new week & morning court
      emperor.weekOfMonth = 1;
      emperor.completedMonthCycleBySleep = false;
      emperor.dayPhase = 'morning_court';
      emperor.skipCourtToday = false;
      emperor.activitiesDoneThisMonth = [];
      emperor.activeScene = null;
      emperor.dailyLog = [];
      emperor.dailyBrief = buildMorningBriefForDay(emperor.dayNumber, emperor, state.meta?.seed);
      emperor.reputationTraits = deriveReputationTraits(emperor);

      refreshMoodAndTitle(emperor);

      return {
        slicePatches: { emperor },
        events,
      };
    },
  },
});
