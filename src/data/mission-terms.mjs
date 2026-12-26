export const MISSION_META = Object.freeze({
  explore: Object.freeze({ label: '通使探查', defaultAttitude: 5, defaultCost: 25000 }),
  trade: Object.freeze({ label: '开市互市', defaultAttitude: 7, defaultCost: 45000 }),
  ally: Object.freeze({ label: '结好盟约', defaultAttitude: 12, defaultCost: 70000 }),
  pressure: Object.freeze({ label: '耀武施压', defaultAttitude: -10, defaultCost: 50000 }),
  subvert: Object.freeze({ label: '离间削防', defaultAttitude: -8, defaultCost: 60000 }),
  vassalize: Object.freeze({ label: '遣使册封', defaultAttitude: 8, defaultCost: 90000 }),
  invade: Object.freeze({ label: '兴师远征', defaultAttitude: -24, defaultCost: 140000 }),
  annex: Object.freeze({ label: '改设都护', defaultAttitude: -12, defaultCost: 160000 }),
});
