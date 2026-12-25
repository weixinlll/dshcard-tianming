import { VISIBILITY_LEVELS } from '../../kernel/contracts.mjs';

/**
 * Domain 8: calendar-chronicle (历法演进与实录起居注归档)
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

  phases: {
    events_and_chronicle({ state, turnEvents }) {
      const calendar = structuredClone(state.calendar);
      const chronicle = structuredClone(state.chronicle);

      // Archive public/court facts of the resolved month into structured chronicle log
      const publicSummaryFacts = turnEvents
        .filter(e => e.visibility === VISIBILITY_LEVELS.PUBLIC || e.visibility === VISIBILITY_LEVELS.COURT)
        .map(e => ({ id: e.id, type: e.type, payload: e.payload }));

      chronicle.entries.push({
        eraLabel: `${calendar.eraName}${calendar.eraYear}年${calendar.month}月`,
        year: calendar.year,
        month: calendar.month,
        factCount: publicSummaryFacts.length,
        highlights: publicSummaryFacts.slice(0, 8),
      });

      // Step calendar forward by 1 month
      if (calendar.month >= 12) {
        calendar.month = 1;
        calendar.year += 1;
        calendar.eraYear += 1;
      } else {
        calendar.month += 1;
      }
      calendar.season = SEASONS_BY_MONTH[calendar.month];

      return {
        slicePatches: { calendar, chronicle },
        events: [],
      };
    },
  },
});
