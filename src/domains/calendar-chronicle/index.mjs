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
    return '史臣曰：上厉精图治，考成既明，太仓宿逋一清，九边饱腾，诚中兴之气象也！';
  }
  if (proseItems.some(s => s.includes('籍没') || s.includes('新政'))) {
    return '史臣曰：乾纲独断，雷霆破积弊之私；然朝局水深，犹赖持之以恒，方收全功。';
  }
  return '史臣曰：宵衣旰食，批答万机，然九边与太仓相维，轻重缓急之间，圣心亦良苦矣。';
}

export const CalendarChronicleModule = Object.freeze({
  id: 'calendar-chronicle',
  ownedSlices: ['calendar', 'chronicle'],

  operations: {
    RECORD_AUDIENCE_LINE: {
      allowedRoles: [ACTOR_ROLES.PLAYER, ACTOR_ROLES.SYSTEM],
      validate(_state, op) {
        const text = String(op.text || '').trim();
        if (!text || text.length > 1600) {
          return { ok: false, code: 'INVALID_LINE_TEXT', reason: '召对言辞需在 1~1600 字之间' };
        }
        return { ok: true, summary: '起居注记言' };
      },
      apply(state, op) {
        const chronicle = structuredClone(state.chronicle);
        if (!Array.isArray(chronicle.audienceLines)) chronicle.audienceLines = [];
        const seq = chronicle.audienceLines.length + 1;
        const line = {
          id: op.lineId || `line_${state.meta.seed}_t${state.meta.turn}_${seq}`,
          speaker: op.speaker || null,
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

    RECORD_COURT_DEBATE: {
      allowedRoles: [ACTOR_ROLES.SYSTEM],
      validate(_state, op) {
        if (!op.debate || typeof op.debate !== 'object') {
          return { ok: false, code: 'INVALID_DEBATE', reason: '无效廷议记录' };
        }
        return { ok: true, summary: '记录皇极门廷议争鸣纪要' };
      },
      apply(state, op) {
        const chronicle = structuredClone(state.chronicle);
        chronicle.activeDebate = structuredClone(op.debate);
        return {
          slicePatches: { chronicle },
          summary: `廷议录档：《${op.debate.topic}》`,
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
        const chronicle = structuredClone(state.chronicle);
        const last = chronicle.entries?.at(-1);
        if (last) {
          last.historianCommentary = op.commentary.trim().slice(0, 500);
          if (op.literaryProse) {
            last.literaryProse = String(op.literaryProse).trim().slice(0, 800);
          }
        }
        return {
          slicePatches: { chronicle },
          summary: '太史公评赞已入实录',
          events: [],
        };
      },
    },
  },

  phases: {
    events_and_chronicle({ state, turnEvents }) {
      const calendar = structuredClone(state.calendar);
      const chronicle = structuredClone(state.chronicle);
      if (!Array.isArray(chronicle.audienceLines)) chronicle.audienceLines = [];

      const publicSummaryFacts = turnEvents
        .filter(e => e.visibility === VISIBILITY_LEVELS.PUBLIC || e.visibility === VISIBILITY_LEVELS.COURT)
        .map(e => ({ id: e.id, type: e.type, payload: e.payload }));

      const proseSentences = turnEvents
        .filter(e => e.visibility === VISIBILITY_LEVELS.PUBLIC || e.visibility === VISIBILITY_LEVELS.COURT)
        .map(compileClassicalEventSentence)
        .filter(Boolean);

      const eraLabel = `${calendar.eraName}${calendar.eraYear}年${calendar.month}月`;
      const literaryProse =
        proseSentences.length > 0
          ? `${eraLabel}（${calendar.season}），${proseSentences.slice(0, 6).join('；')}。`
          : `${eraLabel}（${calendar.season}），宫府静谧，百司循例奏事，按月征解钱粮。`;
      const historianCommentary = compileHistorianAppraisal(state, proseSentences);

      chronicle.entries.push({
        eraLabel,
        year: calendar.year,
        month: calendar.month,
        factCount: publicSummaryFacts.length,
        literaryProse,
        historianCommentary,
        highlights: publicSummaryFacts.slice(0, 8),
      });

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

      return {
        slicePatches: { calendar, chronicle },
        events: [],
      };
    },
  },
});
