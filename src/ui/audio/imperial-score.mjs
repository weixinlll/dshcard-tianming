// Original themes for the game's seven instrumental palettes. Each line is a
// phrase in degrees of its own scale. The answer follows the opening phrase.
function imperialTheme(bed, lead, beat, first, second, third) {
  return { bed, lead, beat, lines: [first, second, third] };
}

export const IMPERIAL_SCORE = {
  map: imperialTheme('map', 'xiao', .62, [0,3,6,5,3], [5,4,2,3,0], [3,5,8,6,4]),
  court: imperialTheme('court', 'bell', .66, [5,3,6,4,0], [3,5,7,8,5], [0,4,3,6,5]),
  desk: imperialTheme('court', 'qin', .53, [6,4,5,3,4], [3,5,4,2,0], [4,3,5,7,6]),
  cabinet: imperialTheme('court', 'pipa', .49, [3,2,5,6,5], [4,7,5,3,0], [6,4,6,3,5]),
  fiscal: imperialTheme('map', 'pipa', .47, [3,5,3,6,4], [0,4,3,5,2], [4,2,5,3,0]),
  shadow: imperialTheme('shadow', 'qin', .65, [0,3,2,6,5], [4,1,3,1,0], [5,6,4,2,3]),
  palace: imperialTheme('palace', 'harmonic', .58, [1,4,3,5,0], [3,2,5,4,3], [4,6,3,1,0]),
  audience: imperialTheme('map', 'qin', .62, [3,5,4,2,3], [6,3,5,4,0], [2,4,6,5,2]),
  war: imperialTheme('war', 'pipa', .48, [3,0,3,4,6], [6,3,5,1,3], [1,4,6,7,3]),
  garden: imperialTheme('garden', 'xiao', .55, [1,3,2,4,5], [3,6,4,3,1], [5,3,6,7,5]),
  night_street: imperialTheme('night_street', 'pipa', .48, [3,6,4,2,3], [1,5,7,4,3], [5,3,6,1,0]),
  chamber: imperialTheme('palace', 'qin', .69, [3,1,2,4,3], [1,3,5,2,1], [2,4,3,1,0]),
  tablets: imperialTheme('palace', 'pipa', .46, [2,5,4,2,3], [0,3,5,1,3], [3,6,4,5,2]),
  exam: imperialTheme('court', 'bell', .54, [3,5,4,6,8], [4,8,7,5,6], [6,3,4,7,5]),
  selection: imperialTheme('garden', 'pipa', .44, [2,4,6,5,3], [6,5,3,4,1], [3,5,7,4,5]),
  chronicle: imperialTheme('map', 'harmonic', .71, [4,2,3,0,2], [5,6,3,4,0], [6,4,2,5,3]),
  envoy: imperialTheme('night_street', 'xiao', .57, [2,5,7,6,4], [4,1,6,3,5], [3,6,2,4,1]),
  study: imperialTheme('garden', 'qin', .63, [3,2,4,5,1], [1,4,6,3,2], [5,2,3,1,0]),
  hunt: imperialTheme('war', 'xiao', .42, [3,6,7,4,6], [4,3,6,4,1], [3,4,1,3,7]),
  temple: imperialTheme('court', 'bell', .76, [0,5,3,4,3], [6,4,3,0,5], [5,3,4,2,0]),
  dream: imperialTheme('shadow', 'harmonic', .72, [4,7,6,3,5], [5,8,7,5,4], [3,6,5,2,0]),
  gazette: imperialTheme('map', 'bell', .61, [0,5,4,6,3], [3,7,6,4,5], [4,6,3,5,0]),
  banquet: imperialTheme('garden', 'pipa', .45, [4,3,6,4,5], [2,5,6,3,4], [5,2,3,7,5]),
  council: imperialTheme('court', 'xiao', .56, [4,3,0,5,4], [6,5,8,4,3], [3,4,7,5,3]),
};

const IMPERIAL_RHYTHMS = [
  [0, 1, 3, 4.5, 7],
  [0, 2, 3, 5.5, 6.5],
  [0, 1.5, 2.5, 5, 7.5],
];

export function imperialPhrase(scene, variation, bar) {
  const score = IMPERIAL_SCORE[scene];
  const line = score.lines[variation];
  const answer = score.lines[(variation + 1) % 3];
  const phrases = [
    line,
    [line[4], answer[1], answer[3], line[2], answer[4]],
    [line[0], line[1], answer[0], line[3], answer[2]],
    [answer[2], line[3], line[2], answer[1], line[0]],
  ];
  const timbres = [score.lead, score.lead === 'pipa' ? 'qin' : 'pipa', score.lead === 'harmonic' ? 'xiao' : 'harmonic'];
  return {
    notes: phrases[bar], rhythm: IMPERIAL_RHYTHMS[(variation + bar) % 3],
    beat: score.beat * [1, .91, 1.09][variation], lead: bar === 1 ? timbres[variation] : score.lead,
  };
}

const IMPERIAL_VENUE_SCORES = {
  harem_night: 'chamber', private_banquet: 'banquet', midday_banquet: 'banquet', court_banquet: 'banquet',
  imperial_garden: 'garden', imperial_clinic: 'garden', morning_toilette: 'palace',
  study_arts: 'study', imperial_academy: 'study', grand_hunt: 'hunt', leopard_house: 'hunt',
  alchemy_stargaze: 'dream', royal_temple: 'temple', foreign_embassy: 'envoy',
};

export function imperialVenueScore(venue) {
  return IMPERIAL_VENUE_SCORES[venue] || 'night_street';
}

// A short musical response to a committed action. The second ending alternates
// when the player repeats an order. These share BGM volume, not the click bus.
export const IMPERIAL_CUES = {
  accession: ['court', 'bell', .33, [0,3,5,8], [3,6,5,8]],
  debate: ['court', 'qin', .28, [4,6,3], [3,5,4]],
  decree: ['court', 'bell', .27, [6,4,5], [5,3,0]],
  retire: ['court', 'bell', .34, [5,4,0], [3,2,0]],
  rescript: ['court', 'qin', .21, [4,7,5], [3,6,4]],
  audit: ['map', 'pipa', .18, [3,4,2,3], [5,3,4,2]],
  investigation: ['shadow', 'qin', .24, [6,3,1], [4,6,2]],
  confiscation: ['shadow', 'bell', .31, [4,3,0], [5,1,0]],
  audience: ['map', 'harmonic', .29, [3,5,4], [4,2,3]],
  scout: ['war', 'qin', .23, [1,3,5], [3,1,4]],
  guard: ['war', 'bell', .29, [3,6,3], [4,3,1]],
  supplies: ['war', 'pipa', .19, [1,3,1,4], [3,5,3,6]],
  drill: ['war', 'qin', .17, [3,3,6,4], [1,1,4,3]],
  recruit: ['war', 'bell', .26, [0,4,6], [1,3,6]],
  assault: ['war', 'pipa', .16, [0,3,4,6,7], [1,4,3,6,7]],
  envoy: ['night_street', 'qin', .24, [2,5,4], [3,6,4]],
  alliance: ['night_street', 'bell', .32, [3,6,5], [2,4,7]],
  relief: ['night_street', 'pipa', .17, [1,3,5,7], [3,6,5,8]],
  trade: ['night_street', 'pipa', .24, [3,4,6,5], [4,7,6,3]],
  voyage: ['map', 'harmonic', .28, [0,3,6,8], [2,5,4,6]],
  exam: ['court', 'bell', .3, [3,5,7,8], [4,7,6,8]],
  selection: ['garden', 'pipa', .21, [2,4,5,7], [3,6,4,5]],
  flip: ['palace', 'pipa', .14, [1,4,3], [2,5,4]],
  guess: ['palace', 'pipa', .16, [3,1,3,5], [4,2,1,4]],
  letter: ['palace', 'qin', .31, [3,2,0], [4,3,1]],
  answer: ['palace', 'harmonic', .28, [1,3,5,4], [2,5,4,3]],
  music: ['palace', 'qin', .26, [0,4,3,5,2], [3,5,4,1,3]],
  visit: ['palace', 'harmonic', .33, [0,3,1], [3,5,2]],
  feast: ['garden', 'pipa', .22, [4,2,5,6], [3,5,3,4]],
  rest: ['garden', 'qin', .37, [4,3,1,0], [5,2,3,0]],
  omen: ['shadow', 'harmonic', .35, [2,6,5], [4,7,6]],
  month: ['map', 'bell', .36, [0,3,5], [2,4,5]],
  encounter: ['night_street', 'pipa', .22, [2,5,3,6], [4,3,6,2]],
};

const IMPERIAL_ORDER_CUES = {
  ALLOCATE_EMERGENCY_SUPPLY: 'supplies', SET_FRONTIER_ORDERS: 'guard', BOOST_GARRISON_MORALE: 'recruit',
  SIGN_FRONTIER_TRUCE: 'alliance', DREDGE_GRAND_CANAL: 'voyage', SET_SEA_BAN_POLICY: 'trade',
  DISPATCH_JINYIWEI_INVESTIGATION: 'investigation', BLACKMAIL_MINISTER: 'investigation',
  CONFISCATE_ILLICIT_ESTATE: 'confiscation', PUNISH_MINISTER: 'confiscation', APPOINT_OFFICE: 'exam',
  TUTOR_IMPERIAL_HEIR: 'audience', CURB_CLAN_STIPEND: 'audit', ADJUST_FISCAL_LEVER: 'audit',
};

const IMPERIAL_ACTION_CUES = {
  SELECT_SCENARIO: 'accession', CONSULT_CAMPAIGN: 'debate', SEAL_CAMPAIGN_ORDER: 'decree',
  RESOLVE_MEMORIAL_OPTION: 'rescript', FREEFORM_EDICT: 'decree', SPROUT_AI_REFORM: 'audit',
  CONVENE_COURT_DEBATE: 'debate', SPEAK_IN_MORNING_COURT: 'debate', MORNING_COURT_ACTION: 'decree',
  DELEGATE_COURT_GOVERNANCE: 'decree', SKIP_COURT_INDULGE: 'retire', END_MONTH: 'month',
  TRIGGER_RANDOM_ENCOUNTER: 'encounter', HOLD_IMPERIAL_EXAM: 'exam', HOLD_HAREM_SELECTION: 'selection',
  TRAIN_EQUIP_GARRISON: 'drill', RECRUIT_GARRISON_TROOPS: 'recruit', LAUNCH_GARRISON_OFFENSIVE: 'assault',
  AUDIENCE_SPEAK: 'audience', COMPILE_TEMPLE_VERDICT: 'month',
};

export function imperialEventCue({ kind, payload = {} }, data) {
  if (payload.retire) return 'retire';
  if (kind === 'SLEEP_END_DAY') return data.emperorView.weekOfMonth === 4 ? 'month' : 'rest';
  if (kind === 'CONSULT_FRONTIER') return payload.regionId ? 'envoy' : 'scout';
  if (kind === 'INTERVIEW_CANDIDATE') return payload.selection === 'exam' ? 'audience' : 'visit';
  if (kind === 'WORLD_REGION_ACTION') {
    return { urgent_aid: 'relief', trade: 'trade', explore: 'voyage', ally: 'alliance', pressure: 'guard',
      subvert: 'investigation', invade: 'assault', vassalize: 'decree', annex: 'confiscation' }[payload.missionKind] || 'envoy';
  }
  if (kind === 'EXECUTE_OPS') {
    const counsel = payload.counselLineId && data.chronicleView?.audienceLines?.find(line => line.id === payload.counselLineId);
    const order = counsel?.suggestion?.ops?.[0] || payload.ops?.[0];
    if (order?.type === 'SET_FRONTIER_ORDERS' && order.kind === 'scout') return 'scout';
    return IMPERIAL_ORDER_CUES[order?.type] || 'decree';
  }
  if (kind === 'HAREM_CHAMBER_INTIMATE') {
    return { guess: 'guess', petition: 'letter', answer: 'answer', music: 'music', banquet: 'feast',
      cold_palace: 'investigation', pardon: 'answer', promote: 'selection', gift: 'flip', wine: 'feast' }[payload.action] || 'visit';
  }
  if (kind === 'START_AFTER_COURT_SCENE') {
    const scene = imperialVenueScore(payload.venueId);
    return { hunt: 'drill', chamber: 'visit', temple: 'omen', study: 'audience', envoy: 'envoy',
      banquet: 'feast', garden: 'music', dream: 'omen' }[scene] || 'encounter';
  }
  return IMPERIAL_ACTION_CUES[kind];
}
