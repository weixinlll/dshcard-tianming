export const DESK_COURT_MONTH_NAMES = Object.freeze([
  '正月',
  '二月',
  '三月',
  '四月',
  '五月',
  '六月',
  '七月',
  '八月',
  '九月',
  '十月',
  '十一月',
  '腊月',
]);

export const DESK_COURT_THRONE_PROMPTS = Object.freeze([
  Object.freeze({
    id: 'prompt_silver',
    label: '问计太仓筹饷',
    speech: '众卿以为，如今太仓钱粮紧张、边饷待支，当如何开源节流而不伤民本？',
  }),
  Object.freeze({
    id: 'prompt_faction',
    label: '严斥百官党争',
    speech: '朕观近日朝堂党同伐异、弹章纷飞，诸卿不思报国安民，反行门户之私，该当何罪？',
  }),
  Object.freeze({
    id: 'prompt_military',
    label: '议北伐强军之策',
    speech: '辽东与九边烽烟未息，兵部与群臣速议整军练兵、筹措粮械、图谋克敌之方略！',
  }),
  Object.freeze({
    id: 'prompt_relief',
    label: '问计轻徭赈灾',
    speech: '天下黎民久苦苛捐灾荒，朕意轻徭薄赋、开仓赈济，户部与内阁可有异议？',
  }),
]);

export function deskCourtFormatSimpleMonth(monthNum) {
  const idx = Number(monthNum) - 1;
  if (idx >= 0 && idx < DESK_COURT_MONTH_NAMES.length) {
    return DESK_COURT_MONTH_NAMES[idx];
  }
  return `${monthNum || 11}月`;
}

export function deskCourtClassifyStance(stance) {
  const s = String(stance || '');
  if (/苦谏|直谏|哭谏|叩首|死谏|切谏|弹劾|忧谏|进谏/.test(s)) return 'remonstrate';
  if (/力赞|附议|领命|遵旨|颂圣|赞同|奉旨|称善|归心/.test(s)) return 'endorse';
  if (/针锋|驳议|争辩|辩难|反对|力争|质疑|抗声|反驳/.test(s)) return 'clash';
  return 'report';
}

export function deskCourtExtractEffects(raw) {
  if (!raw) return [];
  if (Array.isArray(raw)) {
    return raw
      .map(item => (typeof item === 'string' ? item.trim() : item?.label || item?.summary || ''))
      .filter(Boolean);
  }
  if (typeof raw === 'string') {
    return raw
      .split(/[·；;、，,]+/)
      .map(s => s.trim())
      .filter(Boolean);
  }
  return [];
}

export function deskCourtClassifyEffectTone(text) {
  const s = String(text || '');
  const hasMinus = /[-－−]\s*\d|下降|减少|亏|跌|怒|哗变|积欠/.test(s);
  const hasPlus = /[+＋]\s*\d|提升|大振|增|归心|追赃|充|稳|解/.test(s);
  const isBadMetric = /贪腐|劳心|戒心|欠饷|流民|危机|醋意|怨/.test(s);
  if (isBadMetric && hasMinus) return 'jade';
  if (isBadMetric && hasPlus) return 'crimson';
  if (hasMinus) return 'crimson';
  if (/银|两|内帑|国库|太仓|饷|赋|粮|石/.test(s)) return 'gold';
  if (hasPlus) return 'jade';
  return 'gold';
}

export function deskCourtNormalizeMorningLog(data) {
  const cv = data?.courtView || {};
  const ad = cv.activeDebate || null;
  const rawSource =
    (Array.isArray(cv.morningCourtLog) && cv.morningCourtLog) ||
    (Array.isArray(cv.morningAudienceLog) && cv.morningAudienceLog) ||
    (Array.isArray(cv.morningCourtHistory) && cv.morningCourtHistory) ||
    (Array.isArray(cv.courtSpeechLog) && cv.courtSpeechLog) ||
    (Array.isArray(cv.morningCourtSpeeches) && cv.morningCourtSpeeches) ||
    (Array.isArray(cv.morningSpeeches) && cv.morningSpeeches) ||
    (Array.isArray(cv.morningCourtSession?.entries) && cv.morningCourtSession.entries) ||
    (Array.isArray(cv.morningCourtSession?.turns) && cv.morningCourtSession.turns) ||
    (Array.isArray(cv.morningCourtSession?.log) && cv.morningCourtSession.log) ||
    (Array.isArray(cv.morningCourtSession?.history) && cv.morningCourtSession.history) ||
    (Array.isArray(ad?.history) && ad.history) ||
    (Array.isArray(ad?.turns) && ad.turns) ||
    (Array.isArray(ad?.morningCourtLog) && ad.morningCourtLog) ||
    (Array.isArray(data?.chronicleView?.morningCourtLog) && data.chronicleView.morningCourtLog) ||
    (Array.isArray(data?.chronicleView?.morningAudienceLog) && data.chronicleView.morningAudienceLog) ||
    (ad && (ad.kind === 'morning_court' || ad.mode === 'morning_court' || ad.emperorLine || ad.emperorSpeech) ? [ad] : []);

  if (rawSource.length > 0) {
    const turns = [];
    let currentFlatTurn = null;
    for (let i = 0; i < rawSource.length; i++) {
      const item = rawSource[i];
      if (!item || typeof item !== 'object') continue;
      // Grouped turn object (matches generateMorningCourtAudience & common backend schemas)
      const rawResps =
        (Array.isArray(item.responses) && item.responses) ||
        (Array.isArray(item.ministers) && item.ministers) ||
        (Array.isArray(item.replies) && item.replies) ||
        (Array.isArray(item.remonstrances) && item.remonstrances) ||
        (Array.isArray(item.speeches) && item.speeches) ||
        null;
      if (rawResps || item.emperorSpeech || item.emperorLine || item.playerSpeech || item.playerText || item.decreeText) {
        currentFlatTurn = null;
        turns.push({
          id: item.id || `mc_turn_${i}`,
          topicSummary: String(item.topicSummary || '').trim(),
          emperorSpeech: String(
            item.emperorLine || item.emperorSpeech || item.playerSpeech || item.playerText || item.decreeText || ''
          ).trim(),
          responses: (rawResps || [])
            .filter(r => r && typeof r === 'object')
            .map((r, rIdx) => ({
              id: r.speakerId || r.id || r.ministerId || `resp_${i}_${rIdx}`,
              ministerId: r.speakerId || r.ministerId || r.id || null,
              speaker: String(r.speaker || r.name || r.ministerName || '廷臣').trim(),
              officeTitle: String(r.officeTitle || r.title || r.office || '朝臣').trim(),
              stance: String(r.stance || r.attitude || r.tag || '出班奏对').trim(),
              text: String(r.text || r.speech || r.reply || r.line || r.content || '').trim(),
            }))
            .filter(r => r.text),
          effectsSummary: deskCourtExtractEffects(
            item.effectsSummary || item.worldEffectsSummary || item.effects || item.impactSummary
          ),
          summaryNote: String(item.outcomeSummary || item.summaryNote || item.summary || item.narrative || '').trim(),
          source: String(item.source || '').trim(),
          aiError: String(item.aiError || item.aiFallbackReason || '').trim(),
        });
        continue;
      }

      // Flat speaker rows
      const role = String(item.role || item.kind || '').toLowerCase();
      if (role === 'emperor' || role === 'player') {
        currentFlatTurn = {
          id: item.id || `mc_flat_${i}`,
          topicSummary: '',
          emperorSpeech: String(item.text || item.speech || item.content || '').trim(),
          responses: [],
          effectsSummary: deskCourtExtractEffects(item.effectsSummary || item.effects),
          summaryNote: '',
          source: String(item.source || '').trim(),
          aiError: String(item.aiError || item.aiFallbackReason || '').trim(),
        };
        turns.push(currentFlatTurn);
      } else {
        if (!currentFlatTurn) {
          currentFlatTurn = {
            id: item.id || `mc_flat_${i}`,
            topicSummary: '',
            emperorSpeech: '',
            responses: [],
            effectsSummary: [],
            summaryNote: '',
            source: String(item.source || '').trim(),
            aiError: String(item.aiError || item.aiFallbackReason || '').trim(),
          };
          turns.push(currentFlatTurn);
        }
        const text = String(item.text || item.speech || item.reply || item.line || item.content || '').trim();
        if (text) {
          currentFlatTurn.responses.push({
            id: item.speakerId || item.id || item.ministerId || `flat_r_${i}`,
            ministerId: item.speakerId || item.ministerId || null,
            speaker: String(item.speaker || item.name || item.ministerName || '廷臣').trim(),
            officeTitle: String(item.officeTitle || item.title || item.office || '朝臣').trim(),
            stance: String(item.stance || item.attitude || item.tag || '出班奏对').trim(),
            text,
          });
        }
        const extraEff = deskCourtExtractEffects(item.effectsSummary || item.worldEffectsSummary || item.effects);
        if (extraEff.length > 0) {
          currentFlatTurn.effectsSummary = [...currentFlatTurn.effectsSummary, ...extraEff];
        }
      }
    }
    if (turns.length > 0) return turns;
  }

  // Fallback if backend wrote latestDecreeOutcome with kind === 'morning_court'
  const out = data?.latestDecreeOutcome;
  if (out && (out.kind === 'morning_court' || out.kind === 'court_speech')) {
    const resps = Array.isArray(out.responses)
      ? out.responses.map((r, idx) => ({
          id: r.speakerId || r.id || `out_r_${idx}`,
          ministerId: r.speakerId || r.ministerId || null,
          speaker: String(r.speaker || r.name || '廷臣'),
          officeTitle: String(r.officeTitle || r.title || '朝臣'),
          stance: String(r.stance || '出班奏对'),
          text: String(r.text || r.speech || r.line || ''),
        }))
      : out.courtReaction
        ? [
            {
              id: 'out_react_0',
              ministerId: null,
              speaker: typeof out.courtReaction === 'string' ? '百官公卿' : out.courtReaction.speaker || '百官公卿',
              officeTitle: typeof out.courtReaction === 'string' ? '奉天殿群臣' : out.courtReaction.title || '当廷重臣',
              stance: '出班奏对',
              text: typeof out.courtReaction === 'string' ? out.courtReaction : out.courtReaction.line || out.narrative || '',
            },
          ]
        : [];
    return [
      {
        id: out.id || 'mc_latest_outcome',
        topicSummary: String(out.topicSummary || '').trim(),
        emperorSpeech: String(out.decreeText || out.emperorLine || out.emperorSpeech || '').trim(),
        responses: resps.filter(r => r.text),
        effectsSummary: deskCourtExtractEffects(out.effectsSummary),
        summaryNote: String(out.outcomeSummary || out.narrative || '').trim(),
        source: String(out.source || '').trim(),
        aiError: String(out.aiError || out.aiFallbackReason || '').trim(),
      },
    ];
  }

  return [];
}

export const DESK_COURT_OCTAGON_NODES = Object.freeze([
  { officeId: 'grand_secretary', title: '内阁首辅', x: 27, y: 20, side: 'left' },
  { officeId: 'ceremonial_eunuch', title: '司礼监掌印', x: 73, y: 20, side: 'right' },
  { officeId: 'ministry_personnel', title: '吏部尚书', x: 12, y: 50, side: 'left' },
  { officeId: 'ministry_revenue', title: '户部尚书', x: 34, y: 56, side: 'left' },
  { officeId: 'ministry_rites', title: '礼部尚书', x: 66, y: 56, side: 'right' },
  { officeId: 'ministry_works', title: '工部尚书', x: 88, y: 50, side: 'right' },
  { officeId: 'ministry_war', title: '兵部尚书', x: 34, y: 84, side: 'left' },
  { officeId: 'ministry_justice', title: '刑部尚书', x: 66, y: 84, side: 'right' },
]);
