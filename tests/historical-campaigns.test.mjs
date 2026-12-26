import test from 'node:test';
import assert from 'node:assert/strict';
import { createGameModeController } from '../src/host/game-mode-controller.mjs';

const { gameModeSpec: game } = createGameModeController();
const project = state => game.project({ state });
async function play(state, kind, payload = {}) {
  const step = await game.advance({ state, input: { kind, payload } });
  return JSON.parse(JSON.stringify(step.state));
}
const ask = (state, person) => play(state, 'CONSULT_CAMPAIGN', { turn: project(state).chapter.serial, person });
const seal = (state, choice) => play(state, 'SEAL_CAMPAIGN_ORDER', { turn: project(state).chapter.serial, choice });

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
