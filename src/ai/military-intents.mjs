import { frontStatus } from '../kernel/frontier.mjs';
import { ACTOR_ROLES } from '../kernel/contracts.mjs';
import { INTENT_KINDS } from './intent-kinds.mjs';

export async function trainGarrison({ engine, workingState, kind, payload }) {
  const garrisonId = String(payload.garrisonId || '').trim();
  const op = kind === INTENT_KINDS.RECRUIT_GARRISON_TROOPS
    ? { type: kind, garrisonId, troopsGain: payload.troopsGain }
    : {
        type: kind,
        garrisonId,
        trainingGain: Math.max(4, Math.min(25, Math.round(Number(payload.trainingGain ?? 12)))),
        upgradeEquipment: payload.upgradeEquipment !== false,
      };
  const res = engine.executeOperations(workingState, [op]);
  if (!res.committed) throw new Error(res.receipts[0].reason);
  return { state: res.state, events: res.events, receipts: res.receipts, turnEnd: false };
}

export async function launchOffensive({ engine, workingState, kind, payload }) {
  const garrisonId = String(payload.garrisonId || '').trim();
  const garrison = workingState.military?.garrisons?.[garrisonId];
  if (!garrison) throw new Error('兵册查无此军镇');

  const res = engine.executeOperations(
    workingState,
    [{ type: 'LAUNCH_GARRISON_OFFENSIVE', garrisonId }],
    { actorRole: ACTOR_ROLES.PLAYER }
  );
  if (!res.committed) {
    const reason = res.receipts.map(r => r.reason).filter(Boolean).join('；') || '当前兵粮士气不足，难以主动出击';
    throw new Error(reason);
  }

  let nextState = res.state;
  const allEvents = [...res.events];
  const allReceipts = [...res.receipts];
  const evt = res.events.find(e => e.type === 'GARRISON_OFFENSIVE_RESOLVED')?.payload || null;

  if (evt) {
    const postOps = [];
    if (evt.lootSilver > 0 || evt.lootGrain > 0) {
      postOps.push({
        type: 'APPLY_FISCAL_OUTCOME',
        treasuryDelta: evt.lootSilver || 0,
        granaryDelta: evt.lootGrain || 0,
        reason: `${evt.garrisonName}出击${evt.tier}缴获军资`,
      });
    }
    postOps.push({
      type: 'APPLY_EMPEROR_DELTA',
      prestigeDelta: evt.prestigeDelta || 0,
      talentKey: 'martial',
      talentDelta: evt.tier === '大捷' ? 3 : evt.tier === '险胜' ? 2 : 1,
      mood: evt.tier === '大捷' || evt.tier === '险胜' ? '振奋' : '沉凝',
      reason: `${evt.garrisonName}挥师出击战果「${evt.tier}」`,
    });

    const coastal = workingState.meta.scenarioId === 'ming_1542_jiajing' && garrisonId !== 'shaanxi_three_borders';
    const tactic = coastal ? '快船封住港汊，水寨伏兵断其退路' :
      workingState.meta.scenarioId === 'song_1140' ? (garrisonId === 'xuanda' ? '水师抢占渡口，截断金兵粮道' : '步弓压阵，骑兵绕击金军侧翼') :
      workingState.meta.scenarioId === 'ming_1582' ? '车营结阵，铳手轮番发射' : '守军以城炮压阵，步骑相继出击';
    const narrativeMap = {
      大捷: tactic + '。敌阵溃散，辎重尽落我军之手。敌压降至 ' + evt.enemyPressureAfter + '。',
      险胜: tactic + '。我军折兵 ' + evt.casualties + ' 人，勉强夺下敌方辎重。敌压降至 ' + evt.enemyPressureAfter + '。',
      僵持: evt.garrisonName + '出击受阻，双方拉锯十日。敌压仍有 ' + evt.enemyPressureAfter + '，请先补充军粮。',
      失利: evt.garrisonName + '轻进遇伏，折兵 ' + evt.casualties + ' 人。敌压已升至 ' + evt.enemyPressureAfter + '，请陛下准予休整。',
    };
    const effectsParts = [
      `战果：${evt.tier}（预估胜率 ${evt.winChance}%）`,
      `敌压：${evt.enemyPressureAfter}`,
      `战损：${evt.casualties} 人`,
      `消耗存粮 10 日`,
    ];
    if (evt.lootSilver > 0) effectsParts.push(`缴获军银 +${(evt.lootSilver / 10000).toFixed(1)} 万两`);
    if (evt.lootGrain > 0) effectsParts.push(`缴获军粮 +${(evt.lootGrain / 10000).toFixed(1)} 万石`);
    if (evt.prestigeDelta) effectsParts.push(`圣望 ${evt.prestigeDelta > 0 ? '+' : ''}${evt.prestigeDelta}`);

    postOps.push({
      type: 'RECORD_DECREE_OUTCOME',
      outcome: {
        kind: 'military_offensive',
        decreeText: `敕令${evt.garrisonName}挥师主动出击`,
        outcomeTier: `边关战报 · ${evt.tier}`,
        headline: `【${evt.tier}】${evt.garrisonName}出击军报`,
        narrative: narrativeMap[evt.tier] || res.receipts?.[0]?.summary || '边关战报已星夜递至御前。',
        effectsSummary: effectsParts.join(' · '),
        courtReaction: {
          speaker: frontStatus(workingState, garrisonId).name,
          title: `${evt.garrisonName}主将`,
          line:
            evt.tier === '大捷' || evt.tier === '险胜'
              ? '托陛下洪福，三军死战破敌，谨献露布捷报！'
              : '臣指挥失察致三军受挫，恳请陛下宽限整军、增拨粮饷，臣必戴罪立功！',
        },
        source: 'military_kernel',
      },
    });

    const postRes = engine.executeOperations(nextState, postOps, { actorRole: ACTOR_ROLES.SYSTEM });
    if (postRes.committed) {
      nextState = postRes.state;
      allEvents.push(...postRes.events);
      allReceipts.push(...postRes.receipts);
    }
  }

  return {
    state: nextState,
    events: allEvents,
    receipts: allReceipts,
    battleReport: evt,
    turnEnd: false,
  };
}
