import { ACTOR_ROLES, VISIBILITY_LEVELS } from '../../kernel/contracts.mjs';

/**
 * Domain 8: calendar-chronicle (历法演进、暖阁召对台词留痕与实录起居注归档)
 * Owned Slices: 'calendar', 'chronicle'
 */

const SEASONS_BY_MONTH = Object.freeze({
  1: '春', 2: '春', 3: '春',
  4: '夏', 5: '夏', 6: '夏',
  7: '秋', 8: '秋', 9: '秋',
  10: '冬', 11: '冬', 12: '冬',
});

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
        };
        chronicle.audienceLines.push(line);
        // Cap in-state lines buffer to 60 entries to keep state snapshot compact while preserving stable IDs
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
  },

  phases: {
    events_and_chronicle({ state, turnEvents }) {
      const calendar = structuredClone(state.calendar);
      const chronicle = structuredClone(state.chronicle);
      if (!Array.isArray(chronicle.audienceLines)) chronicle.audienceLines = [];

      const publicSummaryFacts = turnEvents
        .filter(e => e.visibility === VISIBILITY_LEVELS.PUBLIC || e.visibility === VISIBILITY_LEVELS.COURT)
        .map(e => ({ id: e.id, type: e.type, payload: e.payload }));

      const eraLabel = `${calendar.eraName}${calendar.eraYear}年${calendar.month}月`;
      chronicle.entries.push({
        eraLabel,
        year: calendar.year,
        month: calendar.month,
        factCount: publicSummaryFacts.length,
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
        id: `line_${state.meta.seed}_m_${calendar.year}_${calendar.month}`,
        speaker: null,
        text: `【${calendar.dynastyName}实录】时维${calendar.eraName}${calendar.eraYear}年${calendar.month}月（${calendar.season}），百司奏报毕集。`,
      });

      return {
        slicePatches: { calendar, chronicle },
        events: [],
      };
    },
  },
});
