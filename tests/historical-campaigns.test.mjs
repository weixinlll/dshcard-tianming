import test from 'node:test';
import assert from 'node:assert/strict';
import { createGameModeController } from '../src/host/game-mode-controller.mjs';

const { gameModeSpec: game } = createGameModeController();
const project = state => game.project({ state });
async function play(state, kind, payload) {
  const step = await game.advance({ state, input: { kind, payload: { turn: state.meta.turn, ...payload } } });
  return JSON.parse(JSON.stringify(step.state));
}

test('绍兴御前篇：问对解锁顺昌船队，前旨影响分渡，同一道诏只生效一次', async () => {
  let { state } = await game.create({ input: { mode: 'historical', scenarioId: 'song_1140' } });
  assert.equal(project(state).emperorView.name, '赵构');
  const order = { choice: 'relay', turn: 1, rescript: '勿误老幼过河。' };
  await assert.rejects(play(state, 'SEAL_CAMPAIGN_ORDER', order), /先问刘锜/);
  const other = await play(state, 'SEAL_CAMPAIGN_ORDER', { choice: 'advance' });
  assert.equal(project(other).chapter.choices.some(c => c.id === 'ferry'), false);
  state = await play(state, 'CONSULT_CAMPAIGN', { person: 'liuqi', text: '顺昌有船吗？' });
  assert.equal(state.campaign.stats.funds, 28);
  state = await play(state, 'SEAL_CAMPAIGN_ORDER', order);
  assert.equal(state.campaign.stats.funds, 22);
  assert.equal(project(state).chapter.choices.some(c => c.id === 'ferry'), true);
  await assert.rejects(play(state, 'SEAL_CAMPAIGN_ORDER', order), /结束/);
  for (const choice of ['ferry', 'hold', 'enlist', 'bastion', 'north']) {
    state = await play(state, 'SEAL_CAMPAIGN_ORDER', { choice });
  }
  assert.equal(project(state).chapter.ending[0], '中原有望');
  assert.equal(project(state).chapter.decisions[0].rescript, order.rescript);
});

test('万历御前篇：核河图节省工银，六月后不再向故相问话，御录保留旧答', async () => {
  const initial = await game.create({ input: null });
  let state = await play(initial.state, 'SELECT_SCENARIO', { mode: 'historical', scenarioId: 'ming_1582' });
  assert.equal(project(state).emperorView.name, '朱翊钧');
  state = await play(state, 'CONSULT_CAMPAIGN', { person: 'zhangjuzheng', text: '先生有何顾虑？' });
  state = await play(state, 'CONSULT_CAMPAIGN', { person: 'panjixun' });
  for (const choice of ['flood', 'stagger']) state = await play(state, 'SEAL_CAMPAIGN_ORDER', { choice });
  await assert.rejects(play(state, 'CONSULT_CAMPAIGN', { person: 'zhangjuzheng' }), /不在/);
  state = await play(state, 'SEAL_CAMPAIGN_ORDER', { choice: 'retain' });
  const before = state.campaign.stats.funds;
  state = await play(state, 'SEAL_CAMPAIGN_ORDER', { choice: 'levee' });
  assert.equal(before - state.campaign.stats.funds, 8);
  for (const choice of ['audit', 'law']) state = await play(state, 'SEAL_CAMPAIGN_ORDER', { choice });
  const view = project(state);
  assert.equal(view.chapter.exchanges[0].name, '张居正');
  assert.equal(view.chapter.decisions.length, 6);
  assert.match(game.foreground({ data: view }), /朱翊钧/);
  await assert.rejects(play(state, 'SEAL_CAMPAIGN_ORDER', { choice: 'law' }), /结束/);
});
