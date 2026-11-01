import test from 'node:test';
import assert from 'node:assert/strict';
import { CREATURES, initialState, normalizeState, drawCreature, feedCreature, claimReward } from '../src/state.js';

const day = '2026-11-01';

test('new visitors receive a potato and enough joy to interact', () => {
  const state = initialState(day);
  assert.equal(state.owned.potato.count, 1);
  assert.equal(state.joy, 80);
  assert.deepEqual(state.daily.claimed, []);
});

test('every creature can be drawn at the midpoint of its probability range', () => {
  const total = CREATURES.reduce((sum, creature) => sum + creature.weight, 0);
  let offset = 0;
  for (const creature of CREATURES) {
    const original = initialState(day);
    const result = drawCreature(original, () => (offset + creature.weight / 2) / total, day);
    assert.equal(result.creature.id, creature.id);
    assert.equal(result.state.joy, 90);
    assert.equal(result.state.daily.draws, 1);
    assert.equal(original.joy, 80, 'drawing must not mutate the previous state');
    offset += creature.weight;
  }
});

test('duplicate draws increment ownership without losing nicknames or affection', () => {
  const state = initialState(day);
  state.owned.potato.nickname = '小土';
  state.owned.potato.feeds = 3;
  const result = drawCreature(state, () => 0, day);
  assert.equal(result.isNew, false);
  assert.deepEqual(result.state.owned.potato, { count: 2, nickname: '小土', feeds: 3, lastFed: 0 });
});

test('feeding charges five joy, increases affection, and enforces the chewing cooldown', () => {
  const first = feedCreature(initialState(day), 'potato', 10000, day);
  assert.equal(first.state.joy, 75);
  assert.equal(first.state.owned.potato.feeds, 1);
  assert.equal(first.state.daily.feeds, 1);
  assert.ok(feedCreature(first.state, 'potato', 11000, day).error);
  assert.equal(feedCreature(first.state, 'potato', 16000, day).state.joy, 70);
});

test('unowned creatures and insufficient balances cannot be fed', () => {
  const state = initialState(day);
  assert.ok(feedCreature(state, 'octopus', 10000, day).error);
  state.joy = 4;
  assert.ok(feedCreature(state, 'potato', 10000, day).error);
  assert.equal(state.owned.potato.feeds, 0);
});

test('rewards cannot be claimed early or claimed twice', () => {
  const state = initialState(day);
  assert.ok(claimReward(state, 'draw', day).error);
  assert.ok(claimReward(state, 'unknown', day).error);
  const gift = claimReward(state, 'gift', day);
  assert.equal(gift.state.joy, 110);
  assert.ok(claimReward(gift.state, 'gift', day).error);
  const drawn = drawCreature(gift.state, () => .5, day).state;
  const task = claimReward(drawn, 'draw', day);
  assert.equal(task.reward, 10);
  assert.equal(task.state.joy, 130);
});

test('a new local day resets daily tasks but retains collection, names, and joy', () => {
  let state = claimReward(initialState(day), 'gift', day).state;
  state = drawCreature(state, () => .99, day).state;
  state.owned.octopus.nickname = '奇思妙想';
  const tomorrow = normalizeState(state, '2026-11-02');
  assert.equal(tomorrow.owned.octopus.nickname, '奇思妙想');
  assert.equal(tomorrow.joy, state.joy);
  assert.equal(tomorrow.draws, 1);
  assert.deepEqual(tomorrow.daily, { date: '2026-11-02', draws: 0, feeds: 0, claimed: [] });
  assert.equal(claimReward(tomorrow, 'gift', '2026-11-02').reward, 30);
});

test('malformed saved data is sanitized without losing the starter creature', () => {
  assert.deepEqual(normalizeState(null, day), initialState(day));
  assert.deepEqual(normalizeState({ version: 9 }, day), initialState(day));
  const restored = normalizeState({ version: 1, joy: -10, draws: Infinity, owned: { ghost: { count: 1, feeds: -4, nickname: '😀'.repeat(30) }, fake: { count: 100 } }, daily: { date: day, claimed: ['gift', 'gift', 'fake'] } }, day);
  assert.equal(restored.joy, 0);
  assert.equal(restored.draws, 0);
  assert.equal(restored.owned.ghost.feeds, 0);
  assert.equal(Array.from(restored.owned.ghost.nickname).length, 12);
  assert.ok(restored.owned.potato);
  assert.equal(restored.owned.fake, undefined);
  assert.deepEqual(restored.daily.claimed, ['gift']);
});
