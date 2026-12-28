import test from 'node:test';
import assert from 'node:assert/strict';
import { simulateMonthlyRealmPulse } from '../src/ai/monthly-report.mjs';
import { createGameModeController } from '../src/host/game-mode-controller.mjs';

const { gameModeSpec: game } = createGameModeController();
const project = state => game.project({ state });

test('从人物卡选朝时，开局页面和第一道急奏均可交给酒馆', async () => {
  const opening = await game.create({ input: null });
  const lobby = project(opening.state);
  assert.equal(lobby.meta.turnPhase, 'setup');
  assert.deepEqual(lobby, JSON.parse(JSON.stringify(lobby)));
  for (const scenarioId of ['song_1140', 'ming_1542_jiajing', 'ming_1582', 'ming_1627_chongzhen']) {
    const input = { kind: 'SELECT_SCENARIO', payload: { mode: 'historical', scenarioId } };
    const step = await game.advance({ state: opening.state, input });
    const view = project(step.state);
    assert.equal(view.meta.turnPhase, 'court');
    // Tavern checks raw values before serialization can drop undefined fields.
    const snapshot = { step, view };
    assert.deepEqual(snapshot, JSON.parse(JSON.stringify(snapshot)), scenarioId);
  }
});
async function play(state, kind, payload = {}) {
  const step = await game.advance({ state, input: { kind, payload } });
  return JSON.parse(JSON.stringify(step.state));
}
const ask = (state, person) => play(state, 'CONSULT_CAMPAIGN', { turn: project(state).chapter.serial, person });
const seal = (state, choice) => play(state, 'SEAL_CAMPAIGN_ORDER', { turn: project(state).chapter.serial, choice });

test('崇祯丝市兴旺不必然增税，内帑和晋商垫饷各自入账', async () => {
  const { state } = await game.create({ input: { mode: 'historical', scenarioId: 'ming_1627_chongzhen' } });
  const view = project(state);
  const openingPressure = state.strata.psi;
  const silk = simulateMonthlyRealmPulse(view, { ...view, meta: { ...view.meta, seed: 14 } });
  assert.equal(silk.id, 'pulse_jiangnan_silk');
  assert.deepEqual(silk.ops, [{ type: 'APPLY_STRATA_SHOCK', groupId: 'merchant', satisfactionDelta: 4 }]);
  const approve = optionId => play(state, 'RESOLVE_MEMORIAL_OPTION', { memorialId: 'mem_1627_liaodong_arrears', optionId });
  const advance = await approve('merchant_advance');
  assert.equal(advance.fiscal.arrearsSilver, state.fiscal.arrearsSilver - 60000);
  assert.equal(advance.fiscal.treasuryTrue, state.fiscal.treasuryTrue);
  assert.match(project(advance).fiscalView.budgetInputs.collection.problem, /晋商/);
  const paid = await approve('approve_inner_silver');
  const month = await game.advance({ state: paid, input: { kind: 'END_MONTH', payload: {} } });
  const { kpis, sections } = month.state.chronicle.latestGazette;
  assert.ok(Math.abs(month.state.strata.psi - openingPressure) < 12, '还饷不应使民心在月末突然翻倍');
  assert.match(sections.find(section => section.id === 'court').items.join(''), /东林清流 52→56/);
  assert.equal(kpis.find(row => row.label === '皇帝内帑').delta, '-20.00万两');
  assert.equal(kpis.find(row => row.label === '积欠军饷').delta, '-20.0万两');
  const income = month.events.find(row => row.type === 'MONTHLY_REVENUE_COLLECTED').payload;
  const spending = month.events.find(row => row.type === 'MONTHLY_EXPENDITURE_SETTLED').payload;
  assert.ok(income.landUncollected > 0 && income.netSilver < spending.totalBill);
});

test('绍兴可先调军再听奏，军粮与兵部共用，退朝后批旨不会重新上朝', async () => {
  let { state } = await game.create({ input: { mode: 'historical', scenarioId: 'song_1140' } });
  const view = project(state);
  assert.equal(view.emperorView.name, '赵构');
  assert.equal(view.militaryView.garrisons.liaodong.front.name, '岳飞');
  assert.equal(view.courtView.ministers[view.courtView.offices.grand_secretary].name, '秦桧');
  assert.ok(view.shortlists && Object.values(view.haremView.consorts).some(c => c.name === '吴氏'));
  const order = { choice: 'relay', turn: 1, rescript: '勿误老幼过河。' };
  await assert.rejects(play(state, 'SEAL_CAMPAIGN_ORDER', order), /先问刘锜/);
  state = await play(state, 'EXECUTE_OPS', { ops: [
    { type: 'SET_FRONTIER_ORDERS', garrisonId: 'liaodong', post: '郾城', kind: 'guard' },
  ] });
  state = await ask(state, 'liuqi');
  state = await play(state, 'SET_DAY_PHASE', { phase: 'after_court', retire: true });
  const silver = state.fiscal.treasuryTrue;
  state = await play(state, 'SEAL_CAMPAIGN_ORDER', order);
  assert.equal(state.fiscal.treasuryTrue, silver - 60000);
  assert.equal(project(state).emperorView.courtOpen, false);
  assert.equal(project(state).chapter.due, false);
  await assert.rejects(play(state, 'SEAL_CAMPAIGN_ORDER', order), /结束/);
  state = await play(state, 'SLEEP_END_DAY');
  assert.equal(project(state).chapter.choices.some(c => c.id === 'ferry'), true);
  state = await seal(state, 'ferry');
  assert.equal(state.military.garrisons.liaodong.supplyDays, project(state).chapter.stats[0].value);
  for (let i = 0; i < 2; i++) state = await play(state, 'SLEEP_END_DAY');
  state = await seal(state, 'hold');
  state = await play(state, 'END_MONTH');
  assert.ok(state.strata.psi > 25, '前军运粮顺利也不能抹去其余民户的困境');
  const petition = project(state).courtView.pendingMemorials.find(item => item.templateId === 'return_relay');
  assert.equal(petition.authorId, 'song_1140.liuqi');
  const balance = state.fiscal.treasuryTrue;
  state = await play(state, 'RESOLVE_MEMORIAL_OPTION', { memorialId: petition.id, optionId: petition.options[0].id });
  assert.equal(state.fiscal.treasuryTrue, balance - 30000);
  state = await seal(state, 'enlist');
  for (let i = 0; i < 2; i++) state = await play(state, 'SLEEP_END_DAY');
  state = await seal(state, 'peace');
  assert.equal(project(state).militaryView.garrisons.xuanda.front.truce, 3);
  state = await play(state, 'END_MONTH');
  state = await seal(state, 'river');
  assert.ok(project(state).chapter.appraisal);
  assert.equal(project(state).chapter.decisions[0].rescript, order.rescript);
  state = await play(state, 'END_MONTH');
  assert.equal(state.calendar.month, 10);
  state = await seal(state, 'forts');
  assert.ok(state.campaign.policy);
  for (let i = 0; i < 3; i++) state = await play(state, 'END_MONTH');
  assert.equal(state.calendar.eraYear, 11);
  assert.match(project(state).chapter.topic, /军屯/);
});

test('嘉靖开局接入西苑、东南海防与自由议事', async () => {
  const { state } = await game.create({ input: { mode: 'historical', scenarioId: 'ming_1542_jiajing' } });
  const view = project(state);
  assert.equal(view.emperorView.name, '朱厚熜');
  assert.equal(view.calendar.eraName, '嘉靖');
  assert.equal(view.courtView.ministers[view.courtView.offices.grand_secretary].name, '严嵩');
  assert.deepEqual(Object.values(view.militaryView.garrisons).map(g => g.name), ['浙江海防', '福建水寨', '蓟镇边墙']);
  assert.equal(view.chapter.topic, '西苑开斋，谁来掌内阁？');
  assert.ok(view.chapter.choices.some(choice => choice.id === 'personal'));
  assert.ok(view.shortlists && Object.values(view.haremView.consorts).some(c => c.name === '方皇后'));
  assert.equal(view.haremView.consorts['ming_1542_jiajing.dufei'].evening.child, '皇子·朱载坖');
});

test('嘉靖奏对、改桑回折与内帑在同一局兑现，岁末只议一次', async () => {
  let { state } = await game.create({ input: { mode: 'historical', scenarioId: 'ming_1542_jiajing' } });
  const month = async () => { state = await play(state, 'END_MONTH'); };
  const hai = 'ming_1542_jiajing.hai_rui';
  assert.equal(state.diplomacy.seaBanPolicy, 'strict');
  assert.equal(project(state).militaryView.garrisons.xuanda.front.opponent, '倭寇海商');
  state = await ask(state, 'yansong');
  assert.equal(state.campaign.exchanges.at(-1).proposal, 'yan_power');
  state = await ask(state, 'xujie');
  assert.match(state.campaign.exchanges.at(-1).reply, /严嵩/);
  state = await seal(state, 'personal');
  await month();
  state = await seal(state, 'licensed_sea');
  assert.equal(state.diplomacy.seaBanPolicy, 'licensed_trade');
  await month();
  assert.equal(state.diplomacy.seaBanPolicy, 'licensed_trade');
  await month();
  state = await play(state, 'SLEEP_END_DAY');
  assert.equal(project(state).chapter.actors.find(p => p.id === 'yansongjunior').spriteKey, 'sprite_yanshifan.webp');
  state = await ask(state, 'yansongjunior');
  state = await ask(state, 'huzongxian');
  state = await ask(state, 'hai_rui');
  assert.equal(state.campaign.exchanges.at(-1).proposal, 'relief');
  const funds = state.fiscal.treasuryTrue;
  state = await seal(state, 'relief');
  assert.equal(state.fiscal.treasuryTrue, funds - 50000, '御前底册节省四万');
  const consortId = 'ming_1542_jiajing.shufei';
  const matter = () => project(state).haremView.consorts[consortId].evening.matter;
  const reply = (action, choice) => play(state, 'HAREM_CHAMBER_INTIMATE', {
    consortId, action, choice, caseKey: matter().key, openTheater: false,
  });
  assert.match(matter().message, /淳安奉旨验契/);
  state = await reply('petition', 1);
  await month();
  assert.match(matter().message, /拿全村来年的稻谷抵/);
  const privateFunds = state.fiscal.innerTreasury;
  state = await reply('answer', 0);
  assert.equal(state.fiscal.innerTreasury, privateFunds - 18000);
  const memorial = project(state).courtView.pendingMemorials.find(row => row.templateId === 'return_relief');
  assert.equal(memorial.authorId, hai);
  const balance = state.fiscal.treasuryTrue;
  state = await play(state, 'RESOLVE_MEMORIAL_OPTION', { memorialId: memorial.id, optionId: memorial.options[0].id });
  assert.equal(state.fiscal.treasuryTrue, balance - 50000);
  state = await play(state, 'AUDIENCE_SPEAK', { subjectKind: 'minister', subjectId: hai, text: '上次的回折如何批的？' });
  assert.match(state.chronicle.audienceLines.at(-1).text, /逐户验契.*出五万赎契.*50000/);
  await month();
  state = await ask(state, 'taozhongwen');
  const poor = structuredClone(state);
  poor.fiscal.innerTreasury = 500;
  await assert.rejects(seal(poor, 'ritual'), /内帑不足/);
  const { treasuryTrue, innerTreasury } = state.fiscal;
  state = await seal(state, 'ritual');
  assert.equal(state.fiscal.innerTreasury, innerTreasury - 120000);
  assert.equal(state.fiscal.treasuryTrue, treasuryTrue);
  await month();
  await month();
  state = await play(state, 'SLEEP_END_DAY');
  state = await ask(state, 'hai_rui');
  state = await seal(state, 'amnesty');
  await month();
  assert.match(project(state).chapter.lastReport, /海户归籍/);
  await month();
  await month();
  state = await seal(state, 'people_first');
  assert.equal(project(state).chapter.due, false);
  await month();
  assert.equal(state.calendar.year, 1543);
  assert.equal(project(state).chapter.due, true);
});

test('万历从御前问策开办清丈，月报显示进度，完工后才提高实征上限', async () => {
  const initial = await game.create({ input: { mode: 'historical', scenarioId: 'ming_1582' } });
  const question = '户部，究竟能让州县多交多少田赋？';
  let state = await play(initial.state, 'SPEAK_IN_MORNING_COURT', { mode: 'consult', text: question });
  const before = project(state);
  const turn = before.courtView.morningCourtLog.at(-1);
  const action = turn.options.find(key => before.courtView.plans[key].order?.reformId === 'land_survey');
  assert.ok(action);
  const plan = before.courtView.plans[action];
  const initialLimit = before.fiscalView.budgetInputs.collection.landLimit;
  const payload = { action, debateId: turn.id, terms: plan.effect };
  state = await play(state, 'MORNING_COURT_ACTION', payload);
  await assert.rejects(play(state, 'MORNING_COURT_ACTION', payload), /已办理|推行中/);
  assert.equal(project(state).fiscalView.budgetInputs.collection.landLimit, initialLimit);
  state = await play(state, 'END_MONTH');
  const first = project(state);
  const section = first.latestGazette.sections.find(item => item.id === 'fiscal');
  assert.ok(section.items.some(text => text.includes(plan.label) && text.includes(first.fiscalView.reforms.land_survey.progress + '%')));
  state = await play(state, 'END_MONTH');
  assert.equal(project(state).fiscalView.budgetInputs.collection.landLimit, initialLimit + 9);
});

test('万历清丈、河工、考成与时令相接，张居正病逝后仍可查旧奏，来年继续施政', async () => {
  const initial = await game.create({ input: null });
  let state = await play(initial.state, 'SELECT_SCENARIO', { mode: 'historical', scenarioId: 'ming_1582' });
  state = await ask(state, 'zhangjuzheng');
  state = await ask(state, 'panjixun');
  state = await seal(state, 'flood');
  state = await play(state, 'END_MONTH');
  state = await seal(state, 'stagger');
  state = await play(state, 'END_MONTH');
  await assert.rejects(ask(state, 'zhangjuzheng'), /不在/);
  assert.equal(state.court.ministers['ming_1582.zhangjuzheng'], undefined);
  assert.equal(state.court.ministers[state.court.offices.grand_secretary].name, '张四维');
  state = await seal(state, 'retain');
  state = await play(state, 'END_MONTH');
  const before = state.fiscal.treasuryTrue;
  const canal = state.military.canalIntegrity;
  state = await seal(state, 'levee');
  assert.equal(before - state.fiscal.treasuryTrue, 80000);
  assert.ok(state.military.canalIntegrity > canal);
  for (let i = 0; i < 3; i++) state = await play(state, 'END_MONTH');
  assert.ok(state.harem.heirs.some(child => child.name.includes('常洛')));
  state = await seal(state, 'audit');
  assert.equal(state.court.ministers[state.court.offices.ceremonial_eunuch].name, '张诚');
  for (let i = 0; i < 2; i++) state = await play(state, 'END_MONTH');
  state = await seal(state, 'law');
  assert.equal(state.fiscal.reforms.land_survey.unlocked, true);
  const view = project(state);
  assert.equal(view.chapter.exchanges[0].name, '张居正');
  assert.equal(view.chapter.decisions.length, 6);
  assert.match(game.foreground({ data: view }), /朱翊钧/);
  state = await play(state, 'END_MONTH');
  assert.equal(state.calendar.year, 1583);
  state = await seal(state, 'appeal');
  state = await play(state, 'END_MONTH');
  assert.match(state.campaign.lastReport, /归田/);
});

test('旧版合卷档能直接自由治国，错过当月急奏不阻塞后续', async () => {
  const legacy = { meta: { mode: 'historical', scenarioId: 'song_1140', turn: 7, seed: 17, turnPhase: 'epilogue' },
    emperor: { name: '赵构', aiConfig: {} }, campaign: { stats: { grain: 31, funds: 20, hearts: 55, force: 65 },
      decisions: ['relay', 'ferry', 'hold', 'enlist', 'bastion', 'river'].map((id, i) => ({ id, turn: i + 1 })), exchanges: [] } };
  assert.equal(project(legacy).militaryView.garrisons.liaodong.supplyDays, 31);
  let state = await play(legacy, 'END_MONTH');
  assert.equal(state.campaign.decisions.length, 6);
  assert.equal(state.calendar.month, 10);
  state = (await game.create({ input: { scenarioId: 'song_1140' } })).state;
  state = await play(state, 'END_MONTH');
  assert.equal(state.campaign.decisions.length, 3);
  assert.equal(project(state).chapter.serial, 4);
});
