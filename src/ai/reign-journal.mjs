import { STRATUM_LABELS, LEVER_LABELS, memorialSubjectId } from '../kernel/order-terms.mjs';

// Only public changes belong here. Keep unverified treasury totals and private traits out of the journal.
export function publicChanges(before, after, monthly) {
  const changes = [];
  function delta(label, from, to, unit = '') {
    const n = to - from;
    if (Number.isFinite(n) && n !== 0) changes.push(label + (n > 0 ? ' +' : ' ') + n + unit);
  }
  if (!monthly) {
    delta('太仓', before.fiscal.treasuryTrue, after.fiscal.treasuryTrue, ' 两');
    delta('京仓', before.fiscal.granaryTrue, after.fiscal.granaryTrue, ' 石');
    delta('积欠', before.fiscal.arrearsSilver, after.fiscal.arrearsSilver, ' 两');
    delta('贪腐', before.fiscal.corruptionIndex, after.fiscal.corruptionIndex);
  }
  delta('内帑', before.fiscal.innerTreasury, after.fiscal.innerTreasury, ' 两');
  delta('核账覆盖', Math.round(before.espionage.auditCoverage * 100), Math.round(after.espionage.auditCoverage * 100), ' 个百分点');
  for (const [key, label] of Object.entries({ prestige: '威望', dread: '天威', energy: '精力', health: '健康', stress: '劳心' })) {
    delta(label, before.emperor[key], after.emperor[key]);
  }
  for (const [key, label] of Object.entries({ statecraft: '心术', learning: '圣学', martial: '武略', mysticism: '玄修' })) {
    delta(label, before.emperor.talents?.[key], after.emperor.talents?.[key]);
  }
  if (!monthly) {
    for (const [key, label] of Object.entries(LEVER_LABELS)) {
      delta(label + '档位', before.fiscal.levers[key], after.fiscal.levers[key]);
    }
    for (const [key, label] of Object.entries(STRATUM_LABELS)) {
      const from = before.strata.groups[key];
      const to = after.strata.groups[key];
      delta(label + '满意', from?.satisfaction, to?.satisfaction);
      delta(label + '家底', from?.wealth, to?.wealth);
    }
    delta('宗室岁禄', before.harem.annualClanStipendLoad, after.harem.annualClanStipendLoad, ' 两');
    for (const child of after.harem.heirs || []) {
      delta(child.name + '器识', before.harem.heirs?.find(old => old.id === child.id)?.talent, child.talent);
    }
    delta('在外缇骑', before.espionage.agentsActive, after.espionage.agentsActive);
    for (const [id, consort] of Object.entries(after.harem.consorts)) {
      const old = before.harem.consorts[id];
      if (!old) continue;
      delta(consort.name + '恩宠', old.favor, consort.favor);
      delta(consort.name + '健康', old.health, consort.health);
      delta(consort.name + '情愫', old.intimacy, consort.intimacy);
      delta(consort.name + '醋意', old.jealousy, consort.jealousy);
    }
    for (const [id, town] of Object.entries(after.military.garrisons)) {
      const old = before.military.garrisons[id];
      if (!old) continue;
      for (const [key, label] of Object.entries({ troops: '兵力', training: '操练', morale: '军心', supplyDays: '余粮天数' })) {
        delta(town.name + label, key === 'training' ? old.training ?? 55 : old[key], town[key]);
      }
    }
  }
  return changes;
}

const JOURNAL_TITLES = {
  CONSULT_CAMPAIGN: '御前奏对', SEAL_CAMPAIGN_ORDER: '御前用印',
  AUDIENCE_SPEAK: '暖阁召对', CONSULT_FRONTIER: '召见问策', INTERVIEW_CANDIDATE: '御前面询',
  CONVENE_COURT_DEBATE: '百官廷议', SPEAK_IN_MORNING_COURT: '早朝问策', MORNING_COURT_ACTION: '当廷裁决',
  RESOLVE_MEMORIAL_OPTION: '御笔朱批', SLEEP_END_DAY: '安寝', END_MONTH: '月终结算',
  SET_DAY_PHASE: '移驾', ADVANCE_SHICHEN: '时辰更替', START_AFTER_COURT_SCENE: '移驾', SCENE_INTERACT: '宫中问答',
  CONCLUDE_SCENE: '离席', TRAIN_EQUIP_GARRISON: '练兵列装', RECRUIT_GARRISON_TROOPS: '招募新军',
  EXECUTE_OPS: '施行政令', FREEFORM_EDICT: '亲拟手旨', SKIP_COURT_INDULGE: '罢朝',
  LAUNCH_GARRISON_OFFENSIVE: '挥师出击', WORLD_REGION_ACTION: '遣使', DELEGATE_COURT_GOVERNANCE: '委政',
  HOLD_IMPERIAL_EXAM: '殿试授官', HOLD_HAREM_SELECTION: '选秀册封', HAREM_CHAMBER_INTIMATE: '内廷起居',
  SPROUT_AI_REFORM: '新政', TRIGGER_RANDOM_ENCOUNTER: '微服出巡', COMPILE_TEMPLE_VERDICT: '史官拟谥',
};

export function recordReignAction(before, result, kind, payload) {
  if (!JOURNAL_TITLES[kind] || !result.state) return result;
  const after = result.state;
  const history = after.chronicle;
  const calendar = before.calendar;
  const monthEnd = before.meta.turn !== after.meta.turn;
  const latest = history.latestDecreeOutcome;
  const outcome = latest?.id !== before.chronicle.latestDecreeOutcome?.id ? latest : null;
  const oldLines = before.chronicle.audienceLines || [];
  const previousIds = new Set(oldLines.map(line => line.id));
  const lines = (history.audienceLines || []).filter(line => !previousIds.has(line.id));
  const counsel = payload.counselLineId && oldLines.find(line => line.id === payload.counselLineId);
  const ruling = kind === 'EXECUTE_OPS' && payload.debateId ? history.activeDebate?.rulings[payload.rulingIndex] : null;
  const applied = ruling?.ops || counsel?.suggestion?.ops || payload.ops || [];
  const op = applied.find(item => item.garrisonId) || applied[0];
  const garrisonId = op?.garrisonId || payload.garrisonId;
  const town = after.military.garrisons[garrisonId];
  const approval = kind === 'MORNING_COURT_ACTION' && payload.debateId ? history.activeDebate?.history?.at(-1) : null;
  const court = approval || result.morningCourtTurn;
  const memorial = before.court.pendingMemorials.find(item => item.id === payload.memorialId);
  const option = memorial?.options?.find(item => item.id === payload.optionId);
  const scene = ['START_AFTER_COURT_SCENE', 'SCENE_INTERACT'].includes(kind) && after.emperor.activeScene;
  if (scene && kind === 'SCENE_INTERACT' && scene.turnCount === before.emperor.activeScene?.turnCount) return result;
  const decree = kind === 'SEAL_CAMPAIGN_ORDER' && after.campaign.decisions.at(-1);
  const exchange = kind === 'CONSULT_CAMPAIGN' && after.campaign.exchanges.at(-1);
  const question = kind === 'HAREM_CHAMBER_INTIMATE' ? payload.playerNote || payload.note : exchange?.question || decree?.rescript || scene?.lastPlayerInput || payload.customTopic || court?.emperorLine || payload.rescriptText || option?.rescriptText ||
    ruling?.label || payload.text || payload.topic || payload.prompt || payload.ideaText || outcome?.decreeText;
  const replies = exchange ? [{ speaker: exchange.name, text: exchange.reply }] : scene ? [{ speaker: scene.partner?.name, text: scene.npcSpeech }] : court ? court.speeches : lines.filter(line => line.dialogueRole === 'reply');
  const recruited = result.events?.find(event => ['EXAM_MINISTER_RECRUITED', 'CONSORT_INDUCTED'].includes(event.type))?.payload;
  const officialId = op?.targetMinisterId || op?.ministerId;
  const subjectId = (exchange && before.meta.scenarioId + '.' + exchange.person) || (town && 'front.' + town.id) || (payload.regionId && 'envoy.' + payload.regionId) ||
    scene?.partner?.id || counsel?.subjectId || replies[0]?.speakerId || replies[0]?.subjectId || payload.subjectId || officialId || payload.consortId || memorialSubjectId(memorial) ||
    memorial?.ministerId || recruited?.ministerId || recruited?.consortId || null;
  const asked = (court && court.mode !== 'decree' && !approval) ||
    ['AUDIENCE_SPEAK', 'CONSULT_FRONTIER', 'INTERVIEW_CANDIDATE', 'CONVENE_COURT_DEBATE'].includes(kind);
  const supplement = result.receipts?.find(receipt => receipt.op?.type === 'SUPPLEMENT_ASSIGNMENT_RETURN');
  const changes = publicChanges(before, after, monthEnd);
  let title = JOURNAL_TITLES[kind];
  let text = scene?.venueTitle || outcome?.headline || memorial?.title || counsel?.suggestion?.label || question || town?.name;
  let status = scene ? '已记入起居注' : asked ? '已听取 · 当时尚未下旨' : outcome?.outcomeTier || '已办理';
  if (decree) {
    title = decree.label;
    text = decree.result;
    changes.unshift(decree.effect);
  } else if (exchange) {
    text = exchange.name + ' · ' + exchange.reply;
    status = '已听取 · 尚未用印';
  } else if (officialId && before.court.ministers[officialId]) {
    const labels = {
      DISPATCH_JINYIWEI_INVESTIGATION: '缇骑暗查', CONFISCATE_ILLICIT_ESTATE: '抄没私庄',
      APPOINT_OFFICE: '授官', BLACKMAIL_MINISTER: '留中示警', PUNISH_MINISTER: '问责',
    };
    title = labels[op.type] || title;
    text = result.receipts?.[0]?.summary || before.court.ministers[officialId].name + ' · ' + title;
    if (op.type === 'DISPATCH_JINYIWEI_INVESTIGATION') status = '已派人 · 等候密报';
  } else if (op?.type === 'ADJUST_FISCAL_LEVER') {
    title = '户部度支';
    status = '已改档 · 月末按新例结算';
  } else if (supplement) {
    status = '已听取 · 原折添议「' + supplement.op.option.label + '」，仍待批红';
  } else if (payload.retire) {
    title = '退朝';
    text = '本周朝会已散，奏折仍可在御案续批。';
  } else if (op?.type === 'SET_FRONTIER_ORDERS') {
    title = before.meta.scenarioId === 'song_1140' ? '江淮军令' : before.meta.scenarioId === 'ming_1542_jiajing' ? '海防与蓟镇军令' : '九边军令';
    text = town.orders.post + ' · ' + town.orders.label;
    status = '已传令 · 月底回报';
  } else if (kind === 'WORLD_REGION_ACTION' || op?.type === 'ALLOCATE_EMERGENCY_SUPPLY' || payload.action?.startsWith?.('grain_')) {
    status = '已启程 · 待回报';
  } else if (monthEnd) {
    text = history.latestGazette?.headline || '本月钱粮与边情已结算';
  }
  const shipment = result.events?.find(event => event.type === 'EMERGENCY_SUPPLY_DISPATCHED')?.payload;
  if (shipment) {
    const grain = before.fiscal.granaryTrue - after.fiscal.granaryTrue;
    title = '运粮赴' + shipment.garrisonName;
    text = '京仓发粮 ' + grain.toLocaleString('zh-CN') + ' 石，预计 ' + shipment.monthsRemaining + ' 个月后到达，补足 ' + shipment.supplyDaysGain + ' 日军粮。';
    status = '在途 · 等候抵报';
  } else if (title === '施行政令') {
    const labels = {
      BOOST_GARRISON_MORALE: '犒赏三军', DREDGE_GRAND_CANAL: '疏通漕运', SIGN_FRONTIER_TRUCE: '边境议和',
      TUTOR_IMPERIAL_HEIR: '经筵育储', CURB_CLAN_STIPEND: '裁抑宗禄', RESETTLE_VAGRANTS: '安置流民',
      SET_SEA_BAN_POLICY: '调整海禁', INTIMATE_CHAMBER_ACTION: '内廷起居',
    };
    const receipt = result.receipts?.find(r => r.op?.type === op?.type);
    text = receipt?.summary || text;
    title = labels[op?.type] || String(text || '内阁奉旨').split(/[（，·。]/)[0].trim().slice(0, 22);
  }
  if (kind === 'HAREM_CHAMBER_INTIMATE' && outcome?.headline) {
    title = outcome.headline;
    text = result.chamberScene?.stageDirection || outcome.headline;
  }
  if (approval) title = '准行 · ' + (approval.outcomeSummary || '').replace(/^已准行 · /, '');
  const seq = (history.journalSeq || 0) + 1;
  const entry = {
    id: 'reign_' + seq, title, text: String(text || changes.join(' · ') || title).slice(0, 300),
    turn: before.meta.turn, eraLabel: calendar.eraName + calendar.eraYear + '年' + calendar.month + '月',
    week: before.emperor.weekOfMonth || Math.floor(((before.emperor.dayNumber || 1) - 1) / 7) % 4 + 1,
    subjectId, status, changes, kind,
    ...(memorial?.category && memorialSubjectId(memorial) && { memorialId: memorial.id }),
    question: String(question || '').slice(0, 800),
    replies: replies.slice(0, 4).map(item => ({ speaker: item.speaker || '廷臣', text: String(item.text).slice(0, 1200) })),
    narrative: outcome?.narrative || '',
    decision: outcome?.kind === 'signed_edict' ? outcome.followUpMemorialTitle || '' :
      scene?.worldEffectsSummary?.join(' · ') || outcome?.effectsSummary || court?.effectsSummary?.join(' · ') ||
      (option && option.label) || (counsel && counsel.suggestion.label) || '',
    lineIds: lines.map(line => line.id),
  };
  if (memorial?.category === 'reign_return' && !after.court.pendingMemorials.some(row => row.id === memorial.id)) {
    const order = after.campaign?.decisions.find(row => row.followUp?.id === memorial.id);
    if (order) {
      order.followUp.ruling = option?.label || payload.text;
      order.followUp.receipt = changes.filter(change => !change.startsWith('精力')).join('，');
    }
  }
  const chronicle = { ...history, journalSeq: seq, journal: [...(history.journal || []), entry].slice(-100) };
  return { ...result, state: { ...after, chronicle } };
}
