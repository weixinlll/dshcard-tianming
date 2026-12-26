import { ACTOR_ROLES, VISIBILITY_LEVELS } from '../../kernel/contracts.mjs';

/**
 * Domain 8: calendar-chronicle (历法演进、暖阁起居注、金銮廷议存档与《实录》春秋笔法自动编纂)
 * Owned Slices: 'calendar', 'chronicle'
 */

const SEASONS_BY_MONTH = Object.freeze({
  1: '春', 2: '春', 3: '春',
  4: '夏', 5: '夏', 6: '夏',
  7: '秋', 8: '秋', 9: '秋',
  10: '冬', 11: '冬', 12: '冬',
});

const QUIET_MONTH_FALLBACK_CLAUSE = '宫府静谧，百司循例奏事，按月征解钱粮';

function sanitizeChronicleClause(text) {
  return String(text || '')
    .trim()
    .replace(/[。；;，,]+$/g, '')
    .trim();
}

function normalizeChronicleProse(text) {
  let s = String(text || '').trim();
  if (!s) return '';
  s = s
    .replace(/[；;]+/g, '；')
    .replace(/；+([。！？])/g, '$1')
    .replace(/([。！？])；+/g, '$1')
    .replace(/。{2,}/g, '。')
    .replace(/！{2,}/g, '！')
    .replace(/？{2,}/g, '？')
    .replace(/([！？])。+/g, '$1')
    .replace(/，+([。；！？])/g, '$1')
    .replace(/^[；，。]+/, '')
    .trim();
  if (s && !/[。！？」』]$/.test(s)) {
    s += '。';
  }
  return s;
}

function extractBodyClauses(literaryProse, eraLabel) {
  let body = String(literaryProse || '').trim();
  if (!body) return [];
  const prefixRe = new RegExp(`^${String(eraLabel || '').replace(/[.*+?^${}()|[\]\\]/g, '\\$&')}（[^）]*），?`);
  body = body.replace(prefixRe, '').trim();
  return body
    .split(/[；;]/)
    .map(sanitizeChronicleClause)
    .filter(c => c && c !== QUIET_MONTH_FALLBACK_CLAUSE);
}

function mergeMonthlyHighlights(existingList, incomingList, limit = 8) {
  const merged = [];
  const seen = new Set();
  for (const item of [...(Array.isArray(existingList) ? existingList : []), ...(Array.isArray(incomingList) ? incomingList : [])]) {
    if (!item || typeof item !== 'object') continue;
    const key = item.id ? `id:${item.id}` : `sig:${item.type}:${JSON.stringify(item.payload || {})}`;
    if (seen.has(key)) continue;
    seen.add(key);
    merged.push(item);
  }
  return merged.slice(-limit);
}

function getChronicleMonthKey(entry) {
  if (!entry || typeof entry !== 'object') return '';
  if (Number.isFinite(Number(entry.year)) && Number.isFinite(Number(entry.month))) {
    return `ym:${Number(entry.year)}-${Number(entry.month)}`;
  }
  if (Number.isFinite(Number(entry.eraYear)) && Number.isFinite(Number(entry.month))) {
    return `eym:${Number(entry.eraYear)}-${Number(entry.month)}`;
  }
  return `lbl:${String(entry.eraLabel || '').trim()}`;
}

function isSameChronicleMonth(entry, calendar, eraLabel) {
  if (!entry || typeof entry !== 'object') return false;
  if (entry.eraLabel && entry.eraLabel === eraLabel) return true;
  if (
    Number.isFinite(Number(entry.eraYear)) &&
    Number.isFinite(Number(entry.month)) &&
    Number(entry.eraYear) === Number(calendar.eraYear) &&
    Number(entry.month) === Number(calendar.month)
  ) {
    return true;
  }
  if (
    Number.isFinite(Number(entry.year)) &&
    Number.isFinite(Number(entry.month)) &&
    Number(entry.year) === Number(calendar.year) &&
    Number(entry.month) === Number(calendar.month)
  ) {
    return true;
  }
  return false;
}

function sortChronicleEntries(entries) {
  return [...entries].sort((a, b) => {
    const ya = Number(a?.year ?? 0);
    const yb = Number(b?.year ?? 0);
    if (ya !== yb) return ya - yb;
    const eya = Number(a?.eraYear ?? 0);
    const eyb = Number(b?.eraYear ?? 0);
    if (eya !== eyb) return eya - eyb;
    return Number(a?.month ?? 0) - Number(b?.month ?? 0);
  });
}

export function compileClassicalEventSentence(evt) {
  const p = evt.payload || {};
  switch (evt.type) {
    case 'MEMORIAL_RESCRIPTED':
      return `御批${p.title || '章奏'}，旨云：「${p.rescriptText || '知道了'}」`;
    case 'EDICT_QUEUED':
      return `颁诏《${p.title}》，命${p.handlerName || '堂官'}督办`;
    case 'EDICT_EXECUTED':
      return `六科销号《${p.title}》，实效成数${Math.round((p.execRate || 0) * 100)}分`;
    case 'INNER_TREASURY_TRANSFERRED':
      return `发御用内帑银${Math.round((p.amount || 0) / 10000)}万两济太仓军国之急`;
    case 'ESTATE_CONFISCATED':
      return `命北镇抚司籍没${p.ministerName || '贪臣'}私庄，得窖银${Math.round((p.seizedSilver || 0) / 10000)}万两充饷`;
    case 'REFORM_STARTED':
      return `诏开《${p.reformName}》新政，朝野震动`;
    case 'REFORM_COMPLETED':
      return `《${p.reformName}》大成，永著祖制`;
    case 'MINISTER_APPOINTED':
      return `特简${p.ministerName}入掌${p.officeTitle || p.officeId}`;
    case 'MINISTER_PUNISHED':
      return `诏责${p.ministerName}（${p.severity}），朝局激荡`;
    case 'EMERGENCY_SUPPLY_DISPATCHED':
      return `八百里羽书押解漕粮驰援${p.garrisonName}`;
    case 'GRAND_CANAL_DREDGED':
      return `募夫挑浚京杭漕脉，南粮北运复通`;
    case 'GARRISON_MUTINY_ERUPTED':
      return `【边警】${p.garrisonName}久欠月饷，饥军哗变溃散！`;
    case 'SEA_BAN_POLICY_CHANGED':
      return p.after === 'licensed_trade' ? '弛月港海禁，设市舶司征番银' : '申严海禁，片板不许下海';
    case 'FRONTIER_DISPATCH_REPORTED':
      return p.garrisonName + '报：' + p.summary;
    case 'GARRISON_OFFENSIVE_RESOLVED':
      return p.garrisonName + '出击' + p.tier + '，折兵' + p.casualties + '人';
    case 'FRONTIER_TRUCE_SIGNED':
      return `许${p.polityName}关市议款，边鄙暂息兵戈`;
    case 'FRONTIER_RAID_SIGNALED':
      return `【烽燧】${p.polityName}游骑叩关犯边，羽书告急`;
    case 'TRIBUTE_ENVOY_ARRIVED':
      return `${p.polityName}遣使奉表朝贡方物`;
    case 'CLAN_STIPEND_CURBED':
      return `诏核宗藩勋戚溢额岁禄，以纾民力`;
    case 'IMPERIAL_HEIR_TUTORED':
      return `御文华殿开经筵，简宿儒辅导${p.heirName}`;
    case 'VAGRANTS_RESETTLED':
      return `开仓招抚流民${p.restoredUnits}户归农复业`;
    case 'EMERGENT_MEMORIAL_INJECTED':
      return `通政司急递突发章奏${p.title || ''}`;
    case 'COURT_FACTION_SHIFTED':
      return p.summary || '朝堂党派势力暗流更易';
    case 'MINISTER_INTRIGUE_ERUPTED':
      return `【朝堂暗流】${p.ministerName}暗结${p.factionName}兴风作浪`;
    case 'FISCAL_OUTCOME_APPLIED':
      return p.summary || '户部奉旨应急核算银粮';
    case 'STRATA_SHOCK_APPLIED':
      return p.summary || '四海民情激荡';
    case 'HAREM_TWIST_APPLIED':
      return p.summary || '六宫玉牒生变';
    case 'DAY_PHASE_CHANGED':
      if (p.phase === 'after_court') return '早朝既罢，驾幸西苑燕居散怀';
      if (p.phase === 'palace_night') return '暮色四合，宫灯初上，帝退御内廷夜游';
      return '晨钟三响，天子复御奉天殿临朝听政';
    case 'EMPEROR_ACTIVITY_PERFORMED':
      return p.summary || `退朝游幸${p.venueTitle || '禁苑'}，圣躬心境微舒`;
    case 'AI_SCENE_CONCLUDED':
      return p.conclusionSummary || `【起居注】${p.venueTitle || '燕居'}密晤${p.partnerName || '近臣'}毕，记档备考`;
    case 'CUSTOM_REFORM_SPROUTED':
      return `御笔续枝，于《${p.parentName || '祖制'}》下新萌国策《${p.reformName || '新策'}》`;
    case 'FORESHADOW_TRIGGERED':
    case 'FORESHADOW_RESOLVED':
      return `【暗线伏笔应验】${p.title || '前日密事今朝发难'}，急奏已呈御案`;
    case 'IMPERIAL_DREAM_RECORDED':
    case 'EMPEROR_SLEPT_DREAM':
      return `【夜半梦兆】${p.dreamTitle || p.title || '深宫异梦'}——${p.omen || '天人相应'}`;
    case 'COURT_SKIPPED_FOR_LEISURE':
      return p.summary || '上免早朝，移驾内廷游憩，外朝议论微起';
    case 'WORLD_ENVOY_SENT':
      return `遣使航海赴坤舆远邦（${p.regionName || p.regionId || '海外'}），广宣天朝德威`;
    case 'WORLD_REGION_UPDATED':
      return p.summary || `远邦邦交风势更易`;
    case 'WORLD_TRADE_PROFIT': {
      if (p.summary && p.missionKind) return p.summary;
      if (typeof p.summary === 'string' && p.summary.trim()) return p.summary.trim();
      const silverAmt = Number.isFinite(p.silverProfit) ? p.silverProfit : Number(p.silver) || 0;
      return `四海市舶抵港，岁纳番银${(silverAmt / 10000).toFixed(1)}万两充入太仓`;
    }
    case 'EXAM_MINISTER_RECRUITED':
      return `殿试策士，钦点${p.ministerName || '新科进士'}入朝，授${p.officeTitle || '侍读学士·候补清流'}`;
    case 'CONSORT_INDUCTED':
      return `奉旨选秀，册封${p.clanName ? p.clanName + '之女' : ''}${p.consortName || '淑女'}为${p.rankTitle || '才人'}，入侍六宫`;
    case 'TEMPLE_VERDICT_COMPILED':
      return `国史馆奉旨拟上庙号「${p.templeTitle || '穆宗'}」、谥曰「${p.posthumousTitle || '端肃深居'}」，总评${p.score ?? 0}分`;
    case 'DYNASTIC_STRESS_CRITICAL':
      return `【大警】天下民穷财尽，揭竿烽火四起（PSI ${p.psi}）`;
    default:
      return null;
  }
}

export function compileHistorianAppraisal(state, proseItems) {
  const psi = state.strata?.psi ?? 50;
  const corr = state.fiscal?.corruptionIndex ?? 50;
  const arrears = state.fiscal?.arrearsSilver ?? 0;

  if (psi >= 80) {
    return '史臣曰：民惟邦本，本摇则国危。是月流亡载道而催科未息，虽有严旨峻法，犹抱薪救火也。';
  }
  if (corr <= 40 && arrears === 0) {
    return '史臣曰：上厉精图治，百司各尽其职，太仓宿逋一清，边军饱腾，诚中兴之气象也！';
  }
  if (proseItems.some(s => s.includes('籍没') || s.includes('新政'))) {
    return '史臣曰：乾纲独断，雷霆破积弊之私；然朝局水深，犹赖持之以恒，方收全功。';
  }
  return '史臣曰：宵衣旰食，批答万机，然边镇与太仓相维，轻重缓急之间，圣心亦良苦矣。';
}

const CHINA_KUNYU_NODE_IDS = new Set([
  'liaodong',
  'xuanda',
  'beijing',
  'shaanxi',
  'nanjing',
  'jiangnan',
  'yuegang',
  'yunnan',
]);

function countRecordedActions(state) {
  let purgeCount = 0;
  let mutinyCount = 0;
  const seenIds = new Set();
  const inspectEvent = evt => {
    if (!evt || typeof evt !== 'object') return;
    if (evt.id) {
      if (seenIds.has(evt.id)) return;
      seenIds.add(evt.id);
    }
    if (evt.type === 'ESTATE_CONFISCATED') {
      purgeCount += 1;
    } else if (evt.type === 'MINISTER_PUNISHED' && evt.payload?.severity === 'imprisoned') {
      purgeCount += 1;
    } else if (evt.type === 'GARRISON_MUTINY_ERUPTED') {
      mutinyCount += 1;
    }
  };

  for (const entry of state.chronicle?.entries || []) {
    for (const h of entry?.highlights || []) {
      inspectEvent(h);
    }
  }
  for (const f of state.chronicle?.turnFacts || []) {
    inspectEvent(f);
  }
  return { purgeCount, mutinyCount };
}

export function computeTempleVerdict(state) {
  const safe = state && typeof state === 'object' ? state : {};
  const dynastyName = String(safe.calendar?.dynastyName || '大明');
  const eraName = String(safe.calendar?.eraName || '崇祯');
  const emperorName = String(safe.emperor?.name || '今上');
  const turn = Math.max(1, Number(safe.meta?.turn) || 1);
  const entryCount = Array.isArray(safe.chronicle?.entries) ? safe.chronicle.entries.length : 0;
  const reignMonths = Math.max(1, turn, entryCount);
  const reignYears = Math.max(1, Math.floor((reignMonths - 1) / 12) + 1);

  const unlockedReforms = Object.values(safe.fiscal?.reforms || {}).filter(r => r?.unlocked).length;
  const treasuryTrue = Math.max(0, Math.round(Number(safe.fiscal?.treasuryTrue ?? 0)));
  const innerTreasury = Math.max(0, Math.round(Number(safe.fiscal?.innerTreasury ?? 0)));
  const arrearsSilver = Math.max(0, Math.round(Number(safe.fiscal?.arrearsSilver ?? 0)));
  const corruptionIndex = Math.max(0, Math.min(100, Math.round(Number(safe.fiscal?.corruptionIndex ?? 50))));
  const psi = Math.max(0, Math.min(100, Math.round(Number(safe.strata?.psi ?? 50))));
  const realmMorale = Math.max(0, Math.min(100, 100 - psi));

  const garrisons = Object.values(safe.military?.garrisons || {});
  const avgGarrisonMorale = garrisons.length
    ? Math.round(garrisons.reduce((sum, g) => sum + Number(g?.morale ?? 50), 0) / garrisons.length)
    : 50;

  const worldNodes = safe.diplomacy?.worldNodes || {};
  const overseasTradeCount = Object.entries(worldNodes).filter(
    ([id, node]) => !CHINA_KUNYU_NODE_IDS.has(id) && Boolean(node?.tradeActive)
  ).length;
  const seaBanOpen = safe.diplomacy?.seaBanPolicy === 'licensed_trade';

  const absentCourtStreak = Math.max(0, Math.round(Number(safe.emperor?.absentCourtStreak) || 0));
  const haremDaysStreak = Math.max(0, Math.round(Number(safe.emperor?.haremDaysStreak) || 0));
  const dread = Math.max(0, Math.min(100, Math.round(Number(safe.emperor?.dread ?? 35))));
  const martial = Math.max(0, Math.min(100, Math.round(Number(safe.emperor?.talents?.martial ?? 44))));
  const examRecruitsCount = Object.keys(safe.court?.ministers || {}).filter(id => id.startsWith('m_exam_')).length;
  const inductedConsortsCount = Object.keys(safe.harem?.consorts || {}).filter(id => id.startsWith('c_sel_')).length;
  const { purgeCount, mutinyCount } = countRecordedActions(safe);

  // Deterministic composite score [0, 100]
  const reformPts = Math.min(25, unlockedReforms * 4);
  const treasuryPts = Math.min(12, Math.round(treasuryTrue / 250000));
  const arrearsPts = arrearsSilver === 0 ? 8 : Math.max(0, 8 - Math.round(arrearsSilver / 100000));
  const moralePts = Math.round((realmMorale / 100) * 14);
  const cleanPts = Math.round(((100 - corruptionIndex) / 100) * 6);
  const defensePts = Math.max(0, Math.round((avgGarrisonMorale / 100) * 15) - mutinyCount * 4);
  const tradePts = Math.min(10, overseasTradeCount * 2 + (seaBanOpen ? 2 : 0));
  const reignPts = Math.min(6, Math.floor(reignMonths / 6)) + Math.min(4, examRecruitsCount);
  const penalty =
    (absentCourtStreak >= 3 ? Math.min(12, (absentCourtStreak - 2) * 2) : 0) +
    (haremDaysStreak >= 5 ? Math.min(10, (haremDaysStreak - 4) * 2) : 0) +
    (purgeCount >= 4 ? Math.min(12, (purgeCount - 3) * 2) : 0);
  const score = Math.max(0, Math.min(100, reformPts + treasuryPts + arrearsPts + moralePts + cleanPts + defensePts + tradePts + reignPts - penalty));

  // Temple Name & Posthumous Title rules
  let templeTitle = '穆宗';
  let posthumousTitle = '端肃深居';
  let grade = '守成令主';
  let historianVerdict = '';

  if (score >= 82 && unlockedReforms >= 5 && realmMorale >= 65) {
    templeTitle = '太宗';
    posthumousTitle = '圣神文武';
    grade = '千古一帝';
    historianVerdict = `史臣曰：${dynastyName}${eraName}朝，上御极${reignMonths}月，新政盛开${unlockedReforms}枝，太仓充盈而四海归心，边镇饱腾，诚圣神文武之主也！`;
  } else if (psi >= 82 || (mutinyCount >= 2 && realmMorale <= 25)) {
    templeTitle = '哀宗';
    posthumousTitle = '忧勤悯怀';
    grade = '末世忧君';
    historianVerdict = `史臣曰：民穷财尽，兵变四起，虽屡降严旨终难挽倾厦于既倒，呜呼哀哉，非独天命，实积弊已深也。`;
  } else if (score >= 70 && realmMorale >= 58) {
    templeTitle = '宣宗';
    posthumousTitle = '弘毅中兴';
    grade = '中兴英主';
    historianVerdict = `史臣曰：${eraName}之治，上能兴革除弊、安抚黎元，使太仓渐实、九边靖谧，有宣宗中兴之气象焉。`;
  } else if (haremDaysStreak >= 3 && absentCourtStreak >= 2) {
    templeTitle = '武宗';
    posthumousTitle = '风流逸游';
    grade = '争议之君';
    historianVerdict = `史臣曰：上天资聪颖而性好逸游，连日罢朝，眷恋椒房，致使待漏院议论沸腾；然随心御宇，亦留风流逸事于后世。`;
  } else if (purgeCount >= 4 && (dread >= 60 || unlockedReforms >= 2)) {
    templeTitle = '世宗';
    posthumousTitle = '端肃深居';
    grade = '争议之君';
    historianVerdict = `史臣曰：上严厉刚断，籍没诏狱不避勋戚，朝野股栗而大柄独操，虽颇伤和平，亦足震慑积年宿弊。`;
  } else if (absentCourtStreak >= 4) {
    templeTitle = '神宗';
    posthumousTitle = '端肃深居';
    grade = '争议之君';
    historianVerdict = `史臣曰：上深居大内，屡日不御早朝，外朝章奏多付司礼代批，然国本未动、四方尚存，功过实难一言定评。`;
  } else if (martial >= 70 && avgGarrisonMorale >= 70) {
    templeTitle = '武宗';
    posthumousTitle = '圣神文武';
    grade = '中兴英主';
    historianVerdict = `史臣曰：上好武任侠，整饬九边锐卒，威震塞外，虽性多不羁，亦不失英武振作之概。`;
  } else if (unlockedReforms >= 3 && score >= 52) {
    templeTitle = '景宗';
    posthumousTitle = '弘毅中兴';
    grade = '守成令主';
    historianVerdict = `史臣曰：上励精图治，累推新政以纾国用，虽尚有未竟之业，已为${dynastyName}续命培本矣。`;
  } else if (score >= 40 && psi < 65) {
    templeTitle = '穆宗';
    posthumousTitle = '端肃深居';
    grade = '守成令主';
    historianVerdict = `史臣曰：上端拱守成，不兴大狱，不轻扰民，在位${reignMonths}月之间，朝野尚得喘息休养。`;
  } else {
    templeTitle = '思宗';
    posthumousTitle = '忧勤悯怀';
    grade = '末世忧君';
    historianVerdict = `史臣曰：上即位以来宵衣旰食，每忧边饷与旱蝗，然积弊盘根、党争未息，苦心孤诣之志，亦足令后人掩卷太息。`;
  }

  // Up to 5 pure-Chinese merit/demerit tags derived from real state
  const tags = [];
  if (unlockedReforms >= 4) tags.push('新政大成');
  else if (unlockedReforms >= 2) tags.push('变法图强');
  if (arrearsSilver === 0 && treasuryTrue >= 1500000) tags.push('太仓充盈');
  else if (arrearsSilver === 0) tags.push('积欠尽清');
  if (overseasTradeCount >= 3 || seaBanOpen) tags.push('开海通商');
  if (avgGarrisonMorale >= 70 && mutinyCount === 0) tags.push('九边饱腾');
  else if (mutinyCount >= 1) tags.push('边镇哗变');
  if (realmMorale >= 65) tags.push('四海升平');
  else if (psi >= 72) tags.push('民怨鼎沸');
  if (examRecruitsCount >= 1) tags.push('殿试得人');
  if (inductedConsortsCount >= 2) tags.push('六宫盈春');
  if (haremDaysStreak >= 3) tags.push('春宵忘朝');
  else if (absentCourtStreak >= 4) tags.push('深居垂拱');
  if (purgeCount >= 3) tags.push('严刑抄没');
  if (tags.length === 0) tags.push('宵衣守成');

  const meritTags = tags.slice(0, 5);
  const fullTitle = `${dynastyName}${templeTitle}${posthumousTitle}皇帝`;

  return {
    dynastyName,
    eraName,
    emperorName,
    templeTitle,
    posthumousTitle,
    fullTitle,
    score,
    grade,
    meritTags,
    historianVerdict,
    metrics: {
      reignMonths,
      reignYears,
      unlockedReforms,
      treasuryTrue,
      innerTreasury,
      arrearsSilver,
      corruptionIndex,
      realmMorale,
      unrestIndex: psi,
      avgGarrisonMorale,
      overseasTradeCount,
      seaBanOpen,
      absentCourtStreak,
      haremDaysStreak,
      purgeCount,
      mutinyCount,
      examRecruitsCount,
      inductedConsortsCount,
    },
    computedAtTurn: turn,
  };
}

export const CalendarChronicleModule = Object.freeze({
  id: 'calendar-chronicle',
  ownedSlices: ['calendar', 'chronicle'],

  operations: {
    RECORD_AUDIENCE_LINE: {
      allowedRoles: [ACTOR_ROLES.PLAYER, ACTOR_ROLES.SYSTEM],
      validate(_state, op) {
        const text = String(op.text || '').trim();
        const limit = op.subjectId && op.dialogueRole === 'reply' ? 10500 : 1600;
        if (!text || text.length > limit) {
          return { ok: false, code: 'INVALID_LINE_TEXT', reason: `召对言辞需在 1~${limit} 字之间` };
        }
        return { ok: true, summary: '起居注记言' };
      },
      apply(state, op) {
        const chronicle = { ...state.chronicle };
        chronicle.audienceLines = [...(chronicle.audienceLines || [])];
        const seq = Math.max(Number(chronicle.nextLineSeq) || 0, chronicle.audienceLines.length) + 1;
        chronicle.nextLineSeq = seq;
        const line = {
          id: op.lineId || `line_${state.meta.seed}_t${state.meta.turn}_${seq}`,
          speaker: op.speaker || null,
          eraLabel: state.calendar.eraName + state.calendar.eraYear + '年' + state.calendar.month + '月',
          turn: state.meta.turn,
          factIndex: state.chronicle.turnFacts.length,
          ...(op.subjectId ? {
            subjectId: op.subjectId,
            dialogueRole: op.dialogueRole || 'reply',
            source: op.source || (op.dialogueRole === 'question' ? 'player' : 'offline'),
          } : {}),
          text: String(op.text).trim(),
          emotion: op.emotion || '',
          suggestion: op.suggestion || null,
        };
        chronicle.audienceLines.push(line);
        if (chronicle.audienceLines.length > 60) {
          chronicle.audienceLines = chronicle.audienceLines.slice(-60);
        }
        return {
          slicePatches: { chronicle },
          summary: `${line.speaker || '起居注'}：${line.text.slice(0, 32)}`,
          events: [],
        };
      },
    },

    MARK_COUNSEL_ADOPTED: {
      allowedRoles: [ACTOR_ROLES.PLAYER],
      validate(state, op) {
        const line = state.chronicle.audienceLines.find(item => item.id === op.lineId);
        if (!line?.suggestion || line.adopted) {
          return { ok: false, code: 'STALE_COUNSEL', reason: '此议已办或已失效' };
        }
        return { ok: true, summary: '召对所议已办' };
      },
      apply(state, op) {
        const audienceLines = state.chronicle.audienceLines.map(line =>
          line.id === op.lineId ? { ...line, adopted: true } : line
        );
        return { slicePatches: { chronicle: { ...state.chronicle, audienceLines } }, events: [] };
      },
    },

    RECORD_COURT_DEBATE: {
      allowedRoles: [ACTOR_ROLES.SYSTEM],
      validate(_state, op) {
        if (!op.debate || typeof op.debate !== 'object') {
          return { ok: false, code: 'INVALID_DEBATE', reason: '无效廷议记录' };
        }
        return { ok: true, summary: '记录皇极门廷议争鸣纪要' };
      },
      apply(state, op) {
        const chronicle = { ...state.chronicle };
        chronicle.activeDebate = structuredClone(op.debate);
        return {
          slicePatches: { chronicle },
          summary: `廷议录档：《${op.debate.topic}》`,
          events: [],
        };
      },
    },

    RECORD_DECREE_OUTCOME: {
      allowedRoles: [ACTOR_ROLES.SYSTEM, ACTOR_ROLES.PLAYER],
      validate(_state, op) {
        if (!op.outcome || typeof op.outcome !== 'object' || !String(op.outcome.headline || '').trim()) {
          return { ok: false, code: 'INVALID_DECREE_OUTCOME', reason: '圣旨天命结果卡缺少标题内容' };
        }
        return { ok: true, summary: '录档圣旨天命回响' };
      },
      apply(state, op) {
        const chronicle = { ...state.chronicle };
        const cal = state.calendar;
        const eraLabel = `${cal.eraName}${cal.eraYear}年${cal.month}月`;
        const raw = op.outcome;
        const seq = Math.max(Number(chronicle.nextOutcomeSeq) || 0, chronicle.recentOutcomes?.length || 0) + 1;
        chronicle.nextOutcomeSeq = seq;

        let reactionText = '';
        let reactionDetail = null;
        if (typeof raw.courtReaction === 'string' && raw.courtReaction.trim()) {
          reactionText = raw.courtReaction.trim().slice(0, 280);
        } else if (raw.courtReaction && typeof raw.courtReaction === 'object' && raw.courtReaction.line) {
          const sp = String(raw.courtReaction.speaker || '司礼监内侍').slice(0, 32);
          const tt = String(raw.courtReaction.title || '朝臣').slice(0, 32);
          const ln = String(raw.courtReaction.line).trim().slice(0, 240);
          reactionDetail = { speaker: sp, title: tt, line: ln };
          reactionText = tt && !sp.includes(tt) ? `${tt}·${sp}：「${ln}」` : `${sp}：「${ln}」`;
        }

        const effectsList = Array.isArray(raw.effectsSummary)
          ? raw.effectsSummary.map(s => String(s).trim().slice(0, 80)).filter(Boolean).slice(0, 8)
          : typeof raw.effectsSummary === 'string' && raw.effectsSummary.trim()
            ? [raw.effectsSummary.trim().slice(0, 220)]
            : [];
        const followUpTitle = raw.followUpMemorialTitle
          ? String(raw.followUpMemorialTitle).trim().slice(0, 96)
          : null;
        if (followUpTitle && !effectsList.some(s => s.includes(followUpTitle))) {
          effectsList.push(`御案新呈连锁密折${followUpTitle}`);
        }
        const effectsSummary = effectsList.join(' · ');

        const outcome = {
          id: String(raw.id || `outcome_t${state.meta.turn}_${seq}`).slice(0, 64),
          kind: String(raw.kind || 'edict').slice(0, 24),
          decreeText: String(raw.decreeText || '').trim().slice(0, 140),
          outcomeTier: String(raw.outcomeTier || '稳妥施行').slice(0, 24),
          headline: String(raw.headline).trim().slice(0, 80),
          narrative: String(raw.narrative || '').trim().slice(0, 600),
          effectsSummary,
          effectsList,
          courtReaction: reactionText || null,
          courtReactionDetail: reactionDetail,
          followUpMemorialTitle: followUpTitle,
          eraLabel,
          turn: state.meta.turn,
          source: String(raw.source || 'offline_synthesizer').slice(0, 32),
        };

        chronicle.latestDecreeOutcome = outcome;
        chronicle.recentOutcomes = [...(chronicle.recentOutcomes || [])];
        chronicle.recentOutcomes.push(outcome);
        if (chronicle.recentOutcomes.length > 8) {
          chronicle.recentOutcomes = chronicle.recentOutcomes.slice(-8);
        }

        if (op.appendToLog !== false) {
          chronicle.audienceLines = [...(chronicle.audienceLines || [])];
          const lineSeq = Math.max(Number(chronicle.nextLineSeq) || 0, chronicle.audienceLines.length) + 1;
          chronicle.nextLineSeq = lineSeq;
          chronicle.audienceLines.push({
            id: `line_${state.meta.seed}_out_t${state.meta.turn}_${lineSeq}`,
            speaker: `【${outcome.outcomeTier}】`,
            text: `${outcome.headline}——${outcome.narrative.slice(0, 140)}`,
            emotion: outcome.outcomeTier === '意料之外反转' ? '惊异' : '威严',
          });
          if (chronicle.audienceLines.length > 60) {
            chronicle.audienceLines = chronicle.audienceLines.slice(-60);
          }
        }

        return {
          slicePatches: { chronicle },
          summary: `天命回响【${outcome.outcomeTier}】：${outcome.headline}`,
          events: [],
        };
      },
    },

    RECORD_MONTHLY_GAZETTE: {
      allowedRoles: [ACTOR_ROLES.SYSTEM],
      validate(_state, op) {
        if (!op.gazette || typeof op.gazette !== 'object' || !String(op.gazette.headline || '').trim()) {
          return { ok: false, code: 'INVALID_GAZETTE', reason: '月度邸报内容无效' };
        }
        return { ok: true, summary: '编纂本月《大明邸报》风云摘要' };
      },
      apply(state, op) {
        const chronicle = { ...state.chronicle };
        const raw = op.gazette;
        chronicle.latestGazette = {
          eraLabel: String(raw.eraLabel || `${state.calendar.eraName}${state.calendar.eraYear}年${state.calendar.month}月`).slice(0, 32),
          headline: String(raw.headline).trim().slice(0, 80),
          twistSummary: normalizeChronicleProse(String(raw.twistSummary || '').trim()).slice(0, 260),
          bullets: Array.isArray(raw.bullets)
            ? raw.bullets.map(b => normalizeChronicleProse(String(b).trim()).slice(0, 140)).filter(Boolean).slice(0, 6)
            : [],
          kpis: Array.isArray(raw.kpis)
            ? raw.kpis.slice(0, 8).map(k => ({
                label: String(k?.label || '').slice(0, 20),
                value: String(k?.value || '').slice(0, 28),
                delta: String(k?.delta || '').slice(0, 28),
                tone: ['good', 'bad', 'warn', 'neutral'].includes(k?.tone) ? k.tone : 'neutral',
              }))
            : [],
          realmPulse:
            raw.realmPulse && typeof raw.realmPulse === 'object'
              ? {
                  category: String(raw.realmPulse.category || '').slice(0, 24),
                  title: String(raw.realmPulse.title || '').slice(0, 64),
                  summary: String(raw.realmPulse.summary || '').slice(0, 220),
                  effectText: String(raw.realmPulse.effectText || '').slice(0, 120),
                }
              : null,
          caseReports: (raw.caseReports || []).map(r => ({ ministerId: r.ministerId, summary: r.summary })),
          familyReports: (raw.familyReports || []).map(r => ({ consortId: r.consortId, summary: r.summary })),
          dispatches: Array.isArray(raw.dispatches)
            ? raw.dispatches.map(report => ({
                garrisonId: report.garrisonId || null,
                regionId: report.regionId || null,
                summary: String(report.summary).slice(0, 180),
              }))
            : [],
          sections: Array.isArray(raw.sections)
            ? raw.sections.slice(0, 6).map(sec => ({
                id: String(sec?.id || '').slice(0, 24),
                icon: String(sec?.icon || '').slice(0, 8),
                title: String(sec?.title || '').slice(0, 32),
                badge: String(sec?.badge || '').slice(0, 24),
                items: Array.isArray(sec?.items)
                  ? sec.items.map(item => String(item).trim().slice(0, 180)).filter(Boolean).slice(0, 5)
                  : [],
              }))
            : [],
          mandateStatus: String(raw.mandateStatus || '危局待挽').slice(0, 24),
          emergentTitle: raw.emergentTitle ? String(raw.emergentTitle).trim().slice(0, 96) : null,
          turn: state.meta.turn,
          source: String(raw.source || 'offline_deck').slice(0, 32),
        };

        if (op.seenTwistId) {
          chronicle.seenTwistIds = [...(chronicle.seenTwistIds || [])];
          if (!chronicle.seenTwistIds.includes(op.seenTwistId)) {
            chronicle.seenTwistIds.push(String(op.seenTwistId).slice(0, 64));
          }
          if (chronicle.seenTwistIds.length > 20) {
            chronicle.seenTwistIds = chronicle.seenTwistIds.slice(-20);
          }
        }

        return {
          slicePatches: { chronicle },
          summary: `邸报颁行：${chronicle.latestGazette.headline}`,
          events: [],
        };
      },
    },

    RECORD_ENCOUNTER_USED: {
      allowedRoles: [ACTOR_ROLES.SYSTEM],
      validate() {
        return { ok: true, summary: '记录本月微服听风次数' };
      },
      apply(state, op) {
        const chronicle = { ...state.chronicle };
        const prev = chronicle.monthlyEncounterState || { turn: state.meta.turn, count: 0, seenIds: [] };
        const sameTurn = prev.turn === state.meta.turn;
        const seenIds = Array.isArray(prev.seenIds) ? [...prev.seenIds] : [];
        if (op.encounterId && !seenIds.includes(op.encounterId)) {
          seenIds.push(String(op.encounterId).slice(0, 64));
        }
        chronicle.monthlyEncounterState = {
          turn: state.meta.turn,
          count: (sameTurn ? prev.count : 0) + 1,
          seenIds: seenIds.slice(-30),
        };
        return {
          slicePatches: { chronicle },
          summary: `本月微服听风第 ${chronicle.monthlyEncounterState.count} 回`,
          events: [],
        };
      },
    },

    APPEND_HISTORIAN_COMMENTARY: {
      allowedRoles: [ACTOR_ROLES.SYSTEM],
      validate(_state, op) {
        if (typeof op.commentary !== 'string' || !op.commentary.trim()) {
          return { ok: false, code: 'EMPTY_COMMENTARY', reason: '史臣评赞不可为空' };
        }
        return { ok: true, summary: '国史馆史官附评' };
      },
      apply(state, op) {
        const chronicle = { ...state.chronicle };
        const entries = Array.isArray(chronicle.entries) ? [...chronicle.entries] : [];
        let target = null;
        if (op.eraLabel) {
          target = entries.find(e => e?.eraLabel === op.eraLabel) || null;
        } else if (Number.isFinite(Number(op.eraYear)) && Number.isFinite(Number(op.month))) {
          target =
            entries.find(
              e => Number(e?.eraYear) === Number(op.eraYear) && Number(e?.month) === Number(op.month)
            ) || null;
        }
        const last = target || entries.at(-1);
        if (last) {
          const updated = { ...last, historianCommentary: normalizeChronicleProse(op.commentary).slice(0, 500) };
          entries[entries.indexOf(last)] = updated;
          chronicle.entries = entries;
          if (op.literaryProse) {
            updated.literaryProse = normalizeChronicleProse(op.literaryProse).slice(0, 800);
          }
        }
        return {
          slicePatches: { chronicle },
          summary: '太史公评赞已入实录',
          events: [],
        };
      },
    },

    RECORD_TEMPLE_VERDICT: {
      allowedRoles: [ACTOR_ROLES.PLAYER, ACTOR_ROLES.SCENARIO, ACTOR_ROLES.SYSTEM],
      validate() {
        return { ok: true, summary: '修纂庙号定谥与《史臣曰》总评' };
      },
      apply(state, op) {
        const chronicle = { ...state.chronicle };
        const verdict = computeTempleVerdict(state);
        if (typeof op.historianVerdict === 'string' && op.historianVerdict.trim()) {
          verdict.historianVerdict = op.historianVerdict.trim().slice(0, 600);
        }
        chronicle.latestVerdict = verdict;

        return {
          slicePatches: { chronicle },
          summary: `定谥「${verdict.fullTitle}」（总评 ${verdict.score} 分）`,
          previewImpact: {
            templeTitle: verdict.templeTitle,
            posthumousTitle: verdict.posthumousTitle,
            score: verdict.score,
            grade: verdict.grade,
          },
          events: [
            {
              type: 'TEMPLE_VERDICT_COMPILED',
              visibility: VISIBILITY_LEVELS.PUBLIC,
              payload: {
                templeTitle: verdict.templeTitle,
                posthumousTitle: verdict.posthumousTitle,
                fullTitle: verdict.fullTitle,
                score: verdict.score,
                grade: verdict.grade,
                meritTags: verdict.meritTags,
                reignMonths: verdict.metrics.reignMonths,
              },
            },
          ],
        };
      },
    },
  },

  phases: {
    events_and_chronicle({ state, turnEvents }) {
      const calendar = structuredClone(state.calendar);
      const chronicle = { ...state.chronicle };
      chronicle.audienceLines = [...(chronicle.audienceLines || [])];
      if (!Array.isArray(chronicle.entries)) chronicle.entries = [];

      const publicSummaryFacts = turnEvents
        .filter(e => e.visibility === VISIBILITY_LEVELS.PUBLIC || e.visibility === VISIBILITY_LEVELS.COURT)
        .map(e => ({ id: e.id, type: e.type, payload: e.payload }));

      const rawClauses = turnEvents
        .filter(e => e.visibility === VISIBILITY_LEVELS.PUBLIC || e.visibility === VISIBILITY_LEVELS.COURT)
        .map(compileClassicalEventSentence)
        .map(sanitizeChronicleClause)
        .filter(Boolean);
      const proseSentences = [...new Set(rawClauses)];

      const eraLabel = `${calendar.eraName}${calendar.eraYear}年${calendar.month}月`;
      const seasonLabel = calendar.season || SEASONS_BY_MONTH[calendar.month] || '春';

      // Strictly enforce ONE entry per (eraYear, month): collapse any pre-existing same-month duplicates first
      const deduped = [];
      const byMonthKey = new Map();
      for (const item of chronicle.entries) {
        if (!item || typeof item !== 'object') continue;
        const mKey = getChronicleMonthKey(item);
        const existing = byMonthKey.get(mKey);
        if (existing) {
          existing.highlights = mergeMonthlyHighlights(existing.highlights, item.highlights, 8);
          existing.factCount = Math.max(Number(existing.factCount) || 0, existing.highlights.length);
          const mergedBody = [
            ...new Set([
              ...extractBodyClauses(existing.literaryProse, existing.eraLabel),
              ...extractBodyClauses(item.literaryProse, item.eraLabel || existing.eraLabel),
            ]),
          ].slice(0, 6);
          if (mergedBody.length > 0) {
            const eSeason = SEASONS_BY_MONTH[existing.month] || seasonLabel;
            existing.literaryProse = normalizeChronicleProse(
              `${existing.eraLabel}（${eSeason}），${mergedBody.join('；')}。`
            );
          }
          if (item.historianCommentary) {
            existing.historianCommentary = normalizeChronicleProse(item.historianCommentary);
          }
        } else {
          const normalizedItem = {
            ...item,
            literaryProse: normalizeChronicleProse(item.literaryProse),
            historianCommentary: item.historianCommentary
              ? normalizeChronicleProse(item.historianCommentary)
              : item.historianCommentary,
          };
          byMonthKey.set(mKey, normalizedItem);
          deduped.push(normalizedItem);
        }
      }

      const existingIdx = deduped.findIndex(e => isSameChronicleMonth(e, calendar, eraLabel));
      let literaryProse = '';

      if (existingIdx >= 0) {
        const cur = deduped[existingIdx];
        const combinedClauses = [
          ...new Set([...extractBodyClauses(cur.literaryProse, cur.eraLabel || eraLabel), ...proseSentences]),
        ].slice(0, 6);
        literaryProse = normalizeChronicleProse(
          combinedClauses.length > 0
            ? `${eraLabel}（${seasonLabel}），${combinedClauses.join('；')}。`
            : `${eraLabel}（${seasonLabel}），${QUIET_MONTH_FALLBACK_CLAUSE}。`
        );
        const mergedHighlights = mergeMonthlyHighlights(cur.highlights, publicSummaryFacts, 8);
        deduped[existingIdx] = {
          ...cur,
          eraLabel,
          year: calendar.year,
          eraYear: calendar.eraYear,
          month: calendar.month,
          factCount: Math.max((Number(cur.factCount) || 0) + publicSummaryFacts.length, mergedHighlights.length),
          literaryProse,
          historianCommentary: normalizeChronicleProse(compileHistorianAppraisal(state, combinedClauses)),
          highlights: mergedHighlights,
        };
      } else {
        literaryProse = normalizeChronicleProse(
          proseSentences.length > 0
            ? `${eraLabel}（${seasonLabel}），${proseSentences.slice(0, 6).join('；')}。`
            : `${eraLabel}（${seasonLabel}），${QUIET_MONTH_FALLBACK_CLAUSE}。`
        );
        const historianCommentary = normalizeChronicleProse(compileHistorianAppraisal(state, proseSentences));
        deduped.push({
          eraLabel,
          year: calendar.year,
          eraYear: calendar.eraYear,
          month: calendar.month,
          factCount: publicSummaryFacts.length,
          literaryProse,
          historianCommentary,
          highlights: publicSummaryFacts.slice(0, 8),
        });
      }

      chronicle.entries = sortChronicleEntries(deduped);

      if (calendar.month >= 12) {
        calendar.month = 1;
        calendar.year += 1;
        calendar.eraYear += 1;
      } else {
        calendar.month += 1;
      }
      calendar.season = SEASONS_BY_MONTH[calendar.month];

      chronicle.audienceLines.push({
        id: `line_${state.meta.seed}_m_${calendar.year}_${calendar.month}_t${state.meta.turn}`,
        speaker: null,
        text: `【${calendar.dynastyName}实录】${literaryProse}`,
      });

      chronicle.audienceLines = chronicle.audienceLines.slice(-60);
      return {
        slicePatches: { calendar, chronicle },
        events: [],
      };
    },
  },
});
