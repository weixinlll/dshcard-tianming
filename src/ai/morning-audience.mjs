import { conveneCouncil } from './joint-council.mjs';
import { mergeDialogueSafeOps } from './prose-metadata.mjs';
import { interpretFreeformEdictOffline } from './edict-parser.mjs';
import { summarizeOpsInChinese } from './operation-guard.mjs';

function selectMorningCourtSpeakers(playerSpeech, perceivedView) {
  const clean = String(playerSpeech || '');
  const allMinisters = Object.values(perceivedView?.courtView?.ministers || {});
  const active = allMinisters.filter(m => m.officeId);
  const pool = active.length > 0 ? active : allMinisters;

  const findBy = fn => pool.find(fn) || null;
  const grandSec = findBy(m => m.officeId === 'grand_secretary');
  const revMin = findBy(m => m.officeId === 'ministry_revenue');
  const warMin = findBy(m => m.officeId === 'ministry_war');
  const censor = findBy(m => m.officeId === 'censorate' || m.officeId === 'jinyiwei_commander');
  const eunuch = findBy(m => m.officeId === 'ceremonial_eunuch' || m.factionId === 'eunuch');
  const ritesOrWorks = findBy(m => m.officeId === 'ministry_rites' || m.officeId === 'ministry_works');
  const qingliu = findBy(m => m.factionId === 'qingliu' && m.id !== grandSec?.id);

  const arrears = Number(perceivedView?.fiscalView?.arrearsReported || 0);
  const garrisons = Object.values(perceivedView?.militaryView?.garrisons || {});
  const frontierUrgent = garrisons.some(g => (g.supplyDays ?? 60) < 35 || (g.arrearsMonths ?? 0) >= 2);

  let ordered;
  if (/兵|战|辽|边|军|炮|剿|北伐|出兵|军饷|将|防/.test(clean)) {
    ordered = [warMin, revMin, grandSec, censor || eunuch];
  } else if (/银|钱|税|赋|加派|减税|内帑|太仓|盐|商|海|开海|宗禄|捐/.test(clean)) {
    ordered = [revMin, grandSec, eunuch || censor || qingliu];
  } else if (/贪|查|抄|杀|斩|下狱|诏狱|锦衣卫|厂卫|考成|弹劾|罢官|斥|肃/.test(clean)) {
    ordered = [censor || eunuch, grandSec, revMin];
  } else if (/民|赈|粮|荒|灾|流民|运河|漕|赦|免|农/.test(clean)) {
    ordered = [grandSec, revMin, ritesOrWorks || censor || qingliu];
  } else if (/后宫|选秀|立储|东宫|皇嗣|祭天|礼|科举|恩科|罢朝/.test(clean)) {
    ordered = [grandSec, ritesOrWorks || qingliu, eunuch || censor];
  } else if (frontierUrgent && arrears > 100000) {
    ordered = [grandSec, warMin, revMin];
  } else {
    ordered = [grandSec, arrears > 100000 ? revMin : warMin, censor || eunuch || warMin];
  }

  const candidates = perceivedView.chapter
    ? allMinisters.filter(person => !person.imprisoned && !person.disgraced) : pool;
  const nominations = candidates.map(person => {
    const department = person.officeTitle?.match(/^(户部|兵部|工部|吏部|礼部|刑部|内阁|司礼监)/)?.[0] ||
      ({ grand_secretary: '都堂', ministry_war: '兵部', ceremonial_eunuch: '内侍省' })[person.officeId];
    const position = person.name && clean.includes(person.name) ? clean.indexOf(person.name)
      : department ? clean.indexOf(department) : -1;
    return { person, position };
  });
  const named = nominations.filter(item => item.position >= 0)
    .sort((a, b) => a.position - b.position).map(item => item.person);
  const picked = [];
  const seen = new Set();
  for (const m of [...named, ...ordered, ...pool]) {
    if (!m || seen.has(m.id)) continue;
    seen.add(m.id);
    picked.push(m);
    if (picked.length >= 3) break;
  }
  return picked;
}

function extractMorningCourtSemanticOps(playerSpeech, perceivedView) {
  const clean = String(playerSpeech || '').trim();
  if (/[？?]|如何|可否|是否|不可|不许|不要|勿|且慢|暂缓|暂不|否决|驳回|不得|不准|莫要|停止|禁止|切忌/.test(clean)) return [];
  const canonical = interpretFreeformEdictOffline(clean, perceivedView);
  const hasRealCanonical = !(canonical.length === 1 && canonical[0].type === 'QUEUE_EDICT');
  const rawOps = hasRealCanonical ? [...canonical] : [];

  if (/减税|免税|蠲免|赈|恤民|宽农|招抚|放粮/.test(clean)) {
    rawOps.push({ type: 'APPLY_STRATA_SHOCK', groupId: 'yeoman', satisfactionDelta: 6, vagrantToYeoman: 60 });
    rawOps.push({ type: 'APPLY_EMPEROR_DELTA', prestigeDelta: 3, mood: '清朗', reason: '早朝颁布仁政安民' });
  }
  if (/加税|加派|逼捐|捐输|抄|追赃|筹银|筹饷|补库|征银|搜刮/.test(clean)) {
    rawOps.push({
      type: 'APPLY_FISCAL_OUTCOME',
      treasuryDelta: 65000,
      corruptionDelta: -2,
      reason: '早朝当廷督责筹银补库',
    });
    rawOps.push({ type: 'APPLY_EMPEROR_DELTA', dreadDelta: 3, reason: '当廷雷霆筹饷' });
  }
  if (/出兵|练兵|北伐|犒赏|平辽|杀敌|整军|军饷|红夷|火器/.test(clean)) {
    rawOps.push({ type: 'BOOST_GARRISON_MORALE', scope: 'all', bonus: 7 });
    rawOps.push({
      type: 'APPLY_EMPEROR_DELTA',
      prestigeDelta: 2,
      talentKey: 'martial',
      talentDelta: 2,
      reason: '早朝议兵振奋三军',
    });
  }
  if (/斥|滚|斩|贪|渎|考成|肃贪|严查|查账|拿问|下狱|廷杖/.test(clean)) {
    rawOps.push({ type: 'APPLY_FISCAL_OUTCOME', corruptionDelta: -3, reason: '早朝当廷严词肃贪' });
    rawOps.push({
      type: 'APPLY_EMPEROR_DELTA',
      dreadDelta: 4,
      prestigeDelta: 2,
      talentKey: 'statecraft',
      talentDelta: 2,
      mood: '威严',
      reason: '早朝立威整肃朝纲',
    });
  }
  if (/退朝|散朝|罢了|休养|交内阁|代批|垂拱/.test(clean)) {
    rawOps.push({ type: 'APPLY_EMPEROR_DELTA', stressDelta: -6, mood: '舒泰', reason: '早朝从容处断减压' });
  }

  if (rawOps.length === 0 && clean.length >= 4) {
    rawOps.push({ type: 'QUEUE_EDICT', title: clean.slice(0, 60), cabinetStance: 'neutral' });
    rawOps.push({ type: 'APPLY_EMPEROR_DELTA', prestigeDelta: 1, talentKey: 'statecraft', talentDelta: 1, reason: '御门听政乾纲独运' });
  }

  return mergeDialogueSafeOps(rawOps, perceivedView);
}

export async function generateMorningCourtAudience({
  council = false,
  useConversation = false,
  consultOnly = false,
  playerSpeech = '',
  perceivedView,
  history = [],
  gameId = 'local',
  agent = null,
  acceptAgent = null,
  aiConfig = null,
  hostStoryPrefix = '',
} = {}) {
  const cleanSpeech = String(playerSpeech || '').trim().slice(0, 400);
  const effectiveSpeech = cleanSpeech || '诸卿奏明今月太仓、九边与四海民情虚实。';
  const speakers = selectMorningCourtSpeakers(effectiveSpeech, perceivedView);
  const orders = consultOnly || council ? [] : extractMorningCourtSemanticOps(effectiveSpeech, perceivedView);
  const audience = await conveneCouncil({
    agent, acceptAgent, useConversation, config: aiConfig || {}, speakers, hostStoryPrefix,
    question: effectiveSpeech, view: perceivedView, history, count: council ? 2 : 1,
  });
  return {
    ...audience, emperorLine: effectiveSpeech,
    safeOps: orders, effectsSummary: summarizeOpsInChinese(orders, perceivedView),
  };
}
