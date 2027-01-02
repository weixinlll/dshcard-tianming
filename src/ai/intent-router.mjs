import { actionPrice, isOvernight, nextMeeting, availableEnergy, EXHAUSTED_HINT } from '../kernel/action-cost.mjs';
import { monthlyOpening } from './monthly-report.mjs';
import { handleCampaign } from './historical-audience.mjs';
import { recordReignAction } from './reign-journal.mjs';
import { courtIsOpen } from '../kernel/court-session.mjs';
import { consultFrontier } from './diplomatic-envoy.mjs';
import { beginReign, resumeReign } from '../kernel/state-factory.mjs';
import { INTENT_KINDS } from './intent-kinds.mjs';
import { applyOrders, resolveMemorial, issueEdict } from './order-intents.mjs';
import { visitIncognito, changePhase, advancePhase, restForWeek, closeMonth } from './calendar-intents.mjs';
import { startScene, stepScene, leaveScene } from './scene-intents.mjs';
import { skipCourt, visitChamber } from './palace-intents.mjs';
import { conductDiplomacy, designReform, compileVerdict, configureAi } from './policy-intents.mjs';
import { runWritingTrial } from './writing-trials.mjs';
import { interviewCandidate } from './candidate-interview.mjs';
import { holdExam, holdSelection } from './recruit-intents.mjs';
import { debateAtCourt, speakAtCourt, summonPerson } from './audience-intents.mjs';
import { trainGarrison, launchOffensive } from './military-intents.mjs';
import { delegateCourt, actAtCourt } from './governance-intents.mjs';
import { markWeeklyAction, weeklyLedger, WEEKLY_DONE } from '../kernel/weekly-actions.mjs';

export { INTENT_KINDS };

const HANDLERS = Object.freeze({
  [INTENT_KINDS.EXECUTE_OPS]: applyOrders,
  [INTENT_KINDS.RESOLVE_MEMORIAL_OPTION]: resolveMemorial,
  [INTENT_KINDS.FREEFORM_EDICT]: issueEdict,
  [INTENT_KINDS.TRIGGER_RANDOM_ENCOUNTER]: visitIncognito,
  [INTENT_KINDS.SET_DAY_PHASE]: changePhase,
  [INTENT_KINDS.ADVANCE_SHICHEN]: advancePhase,
  [INTENT_KINDS.SLEEP_END_DAY]: restForWeek,
  [INTENT_KINDS.START_AFTER_COURT_SCENE]: startScene,
  [INTENT_KINDS.SCENE_INTERACT]: stepScene,
  [INTENT_KINDS.CONCLUDE_SCENE]: leaveScene,
  [INTENT_KINDS.SKIP_COURT_INDULGE]: skipCourt,
  [INTENT_KINDS.HAREM_CHAMBER_INTIMATE]: visitChamber,
  [INTENT_KINDS.CONSULT_FRONTIER]: consultFrontier,
  [INTENT_KINDS.WORLD_REGION_ACTION]: conductDiplomacy,
  [INTENT_KINDS.SPROUT_AI_REFORM]: designReform,
  [INTENT_KINDS.INTERVIEW_CANDIDATE]: interviewCandidate,
  [INTENT_KINDS.HOLD_IMPERIAL_EXAM]: holdExam,
  [INTENT_KINDS.HOLD_HAREM_SELECTION]: holdSelection,
  [INTENT_KINDS.COMPILE_TEMPLE_VERDICT]: compileVerdict,
  [INTENT_KINDS.RUN_WRITING_TRIAL]: runWritingTrial,
  [INTENT_KINDS.UPDATE_AI_CONFIG]: configureAi,
  [INTENT_KINDS.CONVENE_COURT_DEBATE]: debateAtCourt,
  [INTENT_KINDS.SPEAK_IN_MORNING_COURT]: speakAtCourt,
  [INTENT_KINDS.RECRUIT_GARRISON_TROOPS]: trainGarrison,
  [INTENT_KINDS.TRAIN_EQUIP_GARRISON]: trainGarrison,
  [INTENT_KINDS.LAUNCH_GARRISON_OFFENSIVE]: launchOffensive,
  [INTENT_KINDS.AUDIENCE_SPEAK]: summonPerson,
  [INTENT_KINDS.DELEGATE_COURT_GOVERNANCE]: delegateCourt,
  [INTENT_KINDS.MORNING_COURT_ACTION]: actAtCourt,
  [INTENT_KINDS.END_MONTH]: closeMonth,
});

export async function dispatchPlayerIntent({
  engine,
  state,
  intent,
  gameId = 'local',
  signal = null,
  agent = null,
  acceptAgent = null,
  useConversation = false,
  hostStoryPrefix = '',
}) {
  if (signal?.aborted) {
    throw signal.reason || Object.assign(new Error('操作已中止'), { name: 'AbortError' });
  }
  const rawAgent = agent;
  if (typeof rawAgent === 'function' && signal) {
    const wrappedAgent = callArgs => {
      if (signal.aborted) {
        return Promise.reject(
          signal.reason || Object.assign(new Error('操作已中止'), { name: 'AbortError' })
        );
      }
      return rawAgent({ ...callArgs, signal });
    };
    wrappedAgent.__abortSignal = signal;
    wrappedAgent.__rawAgent = rawAgent;
    if (typeof rawAgent.__getLastError === 'function') {
      wrappedAgent.__getLastError = () => rawAgent.__getLastError();
    }
    if (typeof rawAgent.__hasDistinctBgModel === 'function') {
      wrappedAgent.__hasDistinctBgModel = () => rawAgent.__hasDistinctBgModel();
    }
    agent = wrappedAgent;
  }
  state = resumeReign(state);
  const reignContext = state.campaign
    ? '当朝为' + state.calendar.dynastyName + state.calendar.eraName + '，天子' + state.emperor.name +
      (state.meta.scenarioId === 'song_1140' ? '，临安行在，金宋对峙。' : state.meta.scenarioId === 'ming_1542_jiajing' ? '，嘉靖西苑听政，东南海防与内阁权柄相争。' : '，万历亲政，蓟镇备边。') +
      '以存档官职和已颁诏书为准，不预知后世，不引入别朝人物。' : '';
  const safeHostPrefix = reignContext + (typeof hostStoryPrefix === 'string' ? hostStoryPrefix.trim().slice(0, 3800) : '');
  const kind = intent?.kind;
  const payload = intent?.payload || {};

  if (!kind) {
    throw new Error('缺少有效的行动意图 (intent.kind)');
  }

  // 1. Scenario selection / Custom Dynasty Charter inauguration (turnEnd: false)
  if (kind === INTENT_KINDS.SELECT_SCENARIO) {
    const nextState = beginReign({
      mode: payload.mode === 'custom' ? 'custom' : 'historical',
      scenarioId: payload.scenarioId,
      dynastyName: payload.dynastyName,
      eraName: payload.eraName,
      emperorName: payload.emperorName,
      sealText: payload.sealText,
      startYear: payload.startYear,
      difficulty: payload.difficulty,
      seed: payload.seed,
    });
    return {
      state: nextState,
      events: [{ type: 'DYNASTY_INAUGURATED', mode: nextState.meta.mode }],
      receipts: [],
      turnEnd: false,
    };
  }

  if (!state.chronicle.openingSnapshot) {
    const openingSnapshot = monthlyOpening(engine.project(state, { latestOnly: true }));
    state = { ...state, chronicle: { ...state.chronicle, openingSnapshot } };
  }

  const overnight = isOvernight(intent);
  const { emperor } = state;
  let completeLegacyNight = false;
  if (overnight) {
    const ledger = weeklyLedger(state);
    if ((payload.weekKey && payload.weekKey !== ledger.key) ||
        (!payload.weekKey && emperor.lastOvernightRevision === state.meta.actionRevision && emperor.lastOvernightRevision != null)) {
      throw new Error('上次留宿已结算，请查看当前周次');
    }
    if (payload.sceneId && (payload.sceneId !== emperor.activeScene?.id ||
        emperor.activeScene.partner?.id !== payload.consortId)) throw new Error('此次邀约已结束，请重新翻牌');
    const previous = Object.values(state.harem.consorts).find(c => c.bedchamberMemories?.some(m =>
      m.dayNumber === emperor.dayNumber && ['stay', 'bedchamber'].includes(m.action)));
    if (previous && previous.id !== payload.consortId) throw new Error('本周已留宿，请回宫安寝至下周');
    completeLegacyNight = Boolean(previous || ledger.ids.includes('palace:overnight'));
    if (emperor.activeScene && !completeLegacyNight && (!payload.sceneId || !emperor.activeScene.chamberAction)) {
      throw new Error('请先结束当前会面');
    }
  }
  const price = actionPrice(intent, emperor);
  if (price.blocked) throw new Error(price.blocked);
  if (price.renew && !payload.renew) throw new Error('本场两次追问已用完，请确认续谈 1 点');
  const cost = completeLegacyNight ? 0 : price.cost;
  const energy = availableEnergy(emperor);
  if (energy < cost) throw new Error(EXHAUSTED_HINT);
  const delegating = kind === INTENT_KINDS.DELEGATE_COURT_GOVERNANCE;
  const revision = (state.meta.actionRevision || 0) + 1;

  function finish(result) {
    if (signal?.aborted) throw signal.reason || new Error('操作已中止');
    const current = { ...result.state.emperor };
    if (current.dayNumber === emperor.dayNumber) {
      current.meeting = nextMeeting(intent, current, price);
      if (delegating && payload.mode !== 'personal') {
        current.courtAttendance ||= 'delegated';
      } else if (['SPEAK_IN_MORNING_COURT', 'CONVENE_COURT_DEBATE', 'MORNING_COURT_ACTION',
        'CONSULT_CAMPAIGN', 'SEAL_CAMPAIGN_ORDER', 'HOLD_IMPERIAL_EXAM', 'RESOLVE_MEMORIAL_OPTION',
        'DELEGATE_COURT_GOVERNANCE', 'EXECUTE_OPS'].includes(kind) ||
        (kind === 'FREEFORM_EDICT' && !payload.noteOnly)) {
        current.courtAttendance = 'present';
        current.absentCourtStreak = 0;
      }
    }
    if (overnight) current.lastOvernightRevision = revision;
    result.state = { ...result.state, emperor: current, meta: { ...result.state.meta, actionRevision: revision } };
    if (delegating) result.state = markWeeklyAction(result.state, 'governance');
    return recordReignAction(state, result, kind, payload);
  }

  // Venue operations already charge before applying their own recovery.
  let workingState = cost && kind !== 'START_AFTER_COURT_SCENE'
    ? { ...state, emperor: { ...emperor, energy: energy - cost } } : state;
  if (kind === INTENT_KINDS.CONSULT_CAMPAIGN || kind === INTENT_KINDS.SEAL_CAMPAIGN_ORDER) {
    if (!workingState.campaign) throw new Error('本朝暂无此奏');
    const result = await handleCampaign({ workingState, kind, payload, agent, acceptAgent, useConversation, safeHostPrefix, signal });
    return finish(result);
  }
  if (workingState.meta.turnPhase === 'setup') {
    workingState = structuredClone(workingState);
    workingState.meta.turnPhase = 'court';
  }

  if ((kind === INTENT_KINDS.SCENE_INTERACT || kind === INTENT_KINDS.CONCLUDE_SCENE) &&
      payload.sceneId && payload.sceneId !== workingState.emperor?.activeScene?.id) {
    throw new Error('场景已经切换，请在当前场景继续对话');
  }

  if (['SPEAK_IN_MORNING_COURT', 'CONVENE_COURT_DEBATE', 'MORNING_COURT_ACTION', 'SKIP_COURT_INDULGE', 'DELEGATE_COURT_GOVERNANCE'].includes(kind)
      && !courtIsOpen(workingState.emperor)) {
    throw new Error('本周已经退朝，可在暖阁召对或安寝至下周');
  }
  if (delegating && weeklyLedger(workingState).ids.includes('governance')) {
    throw new Error(WEEKLY_DONE + '委政，安寝至下周可再改');
  }

  const handler = HANDLERS[kind];
  if (!Object.hasOwn(HANDLERS, kind)) throw new Error(`未知的行动意图类型: ${String(kind)}`);
  const context = { engine, workingState, kind, payload, gameId, signal, agent, acceptAgent, useConversation, safeHostPrefix, cost };
  if (completeLegacyNight) return finish(await restForWeek(context));
  const result = await handler(context);
  if (!overnight) return finish(result);
  const rest = await restForWeek({ ...context, workingState: result.state, skipDream: true });
  return finish({ ...rest, chamberScene: result.chamberScene,
    events: rest.turnEnd ? rest.events : [...result.events, ...rest.events],
    receipts: [...result.receipts, ...rest.receipts] });
}
