import { REIGN_PROFILES } from '../data/scenarios/reign-profiles.mjs';
import { SHAOXING } from '../data/scenarios/shaoxing.mjs';
import { WANLI } from '../data/scenarios/wanli.mjs';
import { JIAJING } from '../data/scenarios/jiajing.mjs';
import { computeCliodynamicsPsi } from './population-pressure.mjs';
import { courtPortrait } from './portraits.mjs';
import { clamp100 } from './invariants.mjs';

export const REIGN_BOOKS = { [SHAOXING.id]: SHAOXING, [WANLI.id]: WANLI, [JIAJING.id]: JIAJING };

function initialMemorials(id, court) {
  const song = id === SHAOXING.id;
  function petition(office, title, excerpt, options) {
    const author = court.ministers[court.offices[office]];
    return {
      id: 'mem_open_' + author.id, authorId: author.id, authorName: author.postTitle + '·' + author.name,
      title: '《' + title + '》', urgency: 'high', excerpt, cabinetDraft: '拟请' + options[0][0] + '，伏候裁夺。',
      options: options.map(([label, ...ops], index) => ({
        id: 'ruling_' + index, label, rescriptText: '着' + label + '。', ops,
      })),
    };
  }
  const lever = (key, value) => ({ type: 'ADJUST_FISCAL_LEVER', lever: key, value });
  if (id === JIAJING.id) return [
    petition('ministry_war', '浙闽两路水寨请粮', '浙江正等米下锅，福建巡船也催粮。先给哪一路发粮？驿队抵达后，余粮才会增加。', [
      ['发粮接济浙江海防', { type: 'ALLOCATE_EMERGENCY_SUPPLY', garrisonId: 'liaodong' }],
      ['发粮接济福建水寨', { type: 'ALLOCATE_EMERGENCY_SUPPLY', garrisonId: 'xuanda' }],
    ]),
    petition('ministry_revenue', '徐州灾田请缓征', '漕河淤塞，灾户难以交粮。请定往后每月的田赋与赈济成数。', [
      ['抚恤调至三成，接济灾户', lever('reliefBudget', 30)],
      ['田赋调至五成五，先保漕额', lever('landTaxRate', 55)],
    ]),
  ];
  return [
    petition('ministry_war', song ? '请由鄂州发粮接济郾城' : '蓟门车营缺练饷请按月支发',
      song ? '粮舟逆水，今日发运也要等驿队抵达。若先给军饷，渡口只得再等。' : '请先补车营耗粮，或月月增拨练饷，偿清旧欠。', [
        [song ? '拨粮北上，接济京西' : '发粮接济蓟镇', { type: 'ALLOCATE_EMERGENCY_SUPPLY', garrisonId: 'liaodong' }],
        ['将军饷调至七成，逐月清欠', lever('frontierStipendRate', 70)],
        ['暂缓发运，先查军册'],
      ]),
    petition('ministry_revenue', song ? '淮上避兵人户请缓征' : '清丈新册请缓征灾田',
      song ? '沿淮百姓离乡，旧额若照征，只会让邻户代输。' : '请将受淹小户与隐田豪户分册，给受灾乡里留一季生计。', [
        ['减田赋至四成五，赈济调至三成', lever('landTaxRate', 45), lever('reliefBudget', 30)],
        ['暂守旧额，仅增赈济至二成五', lever('reliefBudget', 25)],
      ]),
  ];
}

export function buildReignPack(base, id) {
  const book = REIGN_BOOKS[id];
  if (!Object.hasOwn(REIGN_BOOKS, id)) throw new Error('未找到所选朝局');
  const profile = REIGN_PROFILES[id];
  const song = book === SHAOXING;
  const pack = structuredClone(base);
  pack.id = id;
  pack.calendar = { dynastyName: book.dynastyName, eraName: book.eraName, eraYear: book.eraYear,
    year: book.year, month: book.sessions[0].month, season: profile.season };
  Object.assign(pack.emperor, {
    name: book.ruler, reignId: id, templeTitle: profile.title, age: profile.age, personaTitle: profile.style,
    personaTagline: book.goal, reputationTraits: [profile.style], weekOfMonth: 1,
    dailyBrief: { weather: song ? '江雨初歇，潮声入殿' : '京城春尽，檐间燕归',
      breakfastNote: song ? '行在进粥与时蔬。' : '尚膳监进春饼与清茶。', servantWhisper: profile.whisper, moodHint: profile.opening },
  });
  const { court, military, fiscal, diplomacy, harem } = pack;
  court.factions = Object.fromEntries(Object.entries(profile.factions).map(([key, name]) =>
    [key, { id: key, name, power: court.factions[key]?.power ?? 35 }]));
  const affiliations = new Map(Object.entries(profile.affiliations).flatMap(([group, people]) =>
    people.map(key => [key, group])));
  const original = Object.values(court.ministers);
  court.offices = {};
  court.ministers = {};
  for (const [i, row] of profile.officials.entries()) {
    const [officeId, key, name, title, governance, loyalty, integrity] = row;
    const role = key === 'zhangcheng' ? original[1] : original[i] || original[5];
    const actor = book.people[key];
    const ministerId = id + '.' + key;
    court.ministers[ministerId] = {
      id: ministerId, name, officeId, originalOffice: officeId, postTitle: title, reserveTitle: title,
      factionId: affiliations.get(key) || role.factionId, clanId: 'family_' + key, governance, loyalty, integrity,
      ambition: role.ambition, prestige: role.prestige, bio: actor?.voice || title + '，奉诏入对。',
      spriteKey: courtPortrait(ministerId) || 'sprite_' + (actor ? key : role === original[1] ? 'court_eunuch' : i === 8 ? 'guard_chief' :
        i === 9 ? 'nobleman' : i >= 11 ? 'war_general' : 'civil_minister') + '.webp',
    };
    if (officeId) court.offices[officeId] = ministerId;
  }
  court.pendingMemorials = initialMemorials(id, court);
  Object.assign(fiscal, { treasuryTrue: profile.treasury, innerTreasury: profile.inner, arrearsSilver: profile.arrears,
    granaryTrue: profile.granary, corruptionIndex: profile.corruption });
  if (book === WANLI) fiscal.reforms.kaocheng = { unlocked: true, progress: 100 };
  pack.strata.groups.yeoman.satisfaction = book.initial.hearts;
  pack.strata.groups.vagrant.population = song ? 760 : 360;
  military.canalIntegrity = song ? 0.72 : 0.67;
  Object.values(military.garrisons).forEach((g, index) => {
    const [name, key, posts, troops, morale, supplyDays, enemyPressure, polityId] = profile.fronts[index];
    const commander = court.ministers[id + '.' + key];
    Object.assign(g, { name, troops, morale, supplyDays, enemyPressure, arrearsMonths: index === 0 ? 1 : 0,
      generalLoyalty: commander.loyalty, training: song ? 68 : 72,
      sector: { polityId, posts: [...posts], personaId: commander.id, name: commander.name,
        equipment: song ? ['', '步弓营', '神臂弓营', '床弩营', '背嵬精锐'] : ['', '步兵营', '鸟铳营', '佛郎机炮营', '车营精锐'],
        title: commander.postTitle, voice: commander.bio, sprite: commander.spriteKey } });
  });
  Object.values(diplomacy.polities).forEach((polity, index) => {
    const [name, hostility, truceMonths] = profile.rivals[index];
    Object.assign(polity, { name, hostility, truceMonths });
  });
  diplomacy.seaBanPolicy = book === JIAJING ? 'strict' : 'licensed_trade';
  harem.clanPopulation = song ? 6800 : 42000;
  harem.annualClanStipendLoad = song ? 95000 : 250000;
  harem.heirs = structuredClone(profile.heirs);
  harem.consorts = {};
  for (const [key, name, title, rankId, kin, clanName, bio, sprite] of profile.consorts) {
    const personId = id + '.' + key;
    harem.consorts[personId] = { id: personId, name, title, rankId, clanName, clanId: kin ? 'family_' + kin : null,
      spriteKey: 'sprite_' + sprite + '.webp', favor: 70, intimacy: 60, jealousy: 18, health: 83,
      scheming: 35, pregnancyMonths: 0, bedchamberMemories: [], personality: bio, bio };
  }
  if (id === WANLI.id) harem.consorts['ming_1582.wanggongfei'].pregnancyMonths = 6;
  for (const child of harem.heirs) child.motherId = id + '.' + child.motherId;
  return pack;
}

export function reignStats(state) {
  const main = state.military.garrisons.liaodong;
  const hearts = state.strata.groups.yeoman.satisfaction;
  const funds = Math.floor(state.fiscal.treasuryTrue / 10000);
  return state.meta.scenarioId === SHAOXING.id
    ? { grain: main.supplyDays, force: main.morale, hearts, funds }
    : { funds, reform: state.campaign.reform, hearts, defense: main.morale };
}

export function applyReignStats(state, next) {
  const main = state.military.garrisons.liaodong;
  state.fiscal.treasuryTrue += (next.funds - reignStats(state).funds) * 10000;
  state.strata.groups.yeoman.satisfaction = next.hearts;
  state.strata.psi = computeCliodynamicsPsi(state);
  main.morale = next.force ?? next.defense;
  if (next.grain != null) main.supplyDays = next.grain;
  if (next.reform != null) state.campaign.reform = next.reform;
}

export function retireOfficial(state, key, successor) {
  const { ministers, offices } = state.court;
  const prefix = state.meta.scenarioId + '.';
  const person = ministers[prefix + key];
  if (!person) return;
  const next = ministers[prefix + successor];
  if (person.officeId && offices[person.officeId] === person.id) {
    const available = next && !next.officeId && !next.disgraced && !next.imprisoned;
    offices[person.officeId] = available ? next.id : null;
    if (available) next.officeId = person.officeId;
    const regentOffice = { eunuch: 'ceremonial_eunuch', chancellor: 'grand_secretary' }[state.court.governanceMode];
    if (person.officeId === regentOffice) {
      state.court.governanceMode = 'personal';
      state.court.delegatedMonths = 0;
    }
  }
  delete ministers[person.id];
  delete state.espionage.hooks[person.id];
  const previous = state.espionage.missions.length;
  state.espionage.missions = state.espionage.missions.filter(item => item.targetMinisterId !== person.id);
  state.espionage.agentsActive = Math.max(0, state.espionage.agentsActive - (previous - state.espionage.missions.length));
  state.court.pendingMemorials = state.court.pendingMemorials.filter(item => item.authorId !== person.id);
  state.chronicle.activeDebate = null;
}

export function changeWorks(state, amount) {
  state.military.canalIntegrity = Math.min(1, state.military.canalIntegrity + amount / 100);
}

export function adjustReform(state) {
  const { fiscal, campaign } = state;
  const employed = fiscal.reforms.kaocheng?.unlocked;
  const survey = fiscal.reforms.land_survey?.unlocked;
  const loss = fiscal.corruptionIndex >= 60 ? 2 : 0;
  campaign.reform = clamp100(campaign.reform + (employed ? 1 : -1) + (survey ? 1 : 0) - loss);
}
