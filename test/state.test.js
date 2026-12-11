import test from 'node:test';
import assert from 'node:assert/strict';
import { CREATURES, initialState, normalizeState, drawCreature, feedCreature, equipOutfit, signIn } from '../src/state.js';
import { OUTFITS, OUTFIT_PRICE } from '../src/chronicle.js';

const day = '2026-11-01';

test('new visitors receive a potato and enough joy to interact', () => {
  const state = initialState();
  assert.equal(state.owned.potato.count, 1);
  assert.equal(state.joy, 80);
  assert.deepEqual(state.checkIn, { lastDate: null, total: 0 });
});

test('every creature can be drawn at the midpoint of its probability range', () => {
  const total = CREATURES.reduce((sum, creature) => sum + creature.weight, 0);
  let offset = 0;
  for (const creature of CREATURES) {
    const original = initialState();
    const result = drawCreature(original, () => (offset + creature.weight / 2) / total);
    assert.equal(result.creature.id, creature.id);
    assert.equal(result.state.joy, 90);
    assert.equal(result.state.draws, 1);
    assert.equal(result.state.owned[creature.id].outfit, OUTFITS[creature.id][0].id);
    assert.equal(original.joy, 80, 'drawing must not mutate the previous state');
    offset += creature.weight;
  }
});

test('duplicate draws keep nicknames, affection, and an equipped outfit', () => {
  const state = equipOutfit(initialState(), 'potato', 'stars', true).state;
  state.owned.potato.nickname = '小土';
  state.owned.potato.feeds = 3;
  const result = drawCreature(state, () => 0);
  assert.equal(result.isNew, false);
  assert.deepEqual(result.state.owned.potato, { count: 2, nickname: '小土', feeds: 3, lastFed: 0, outfit: 'stars', wardrobe: ['post', 'stars'] });
});

test('feeding charges five joy, increases affection, and enforces the chewing cooldown', () => {
  const first = feedCreature(initialState(), 'potato', 10000);
  assert.equal(first.state.joy, 75);
  assert.equal(first.state.owned.potato.feeds, 1);
  assert.ok(feedCreature(first.state, 'potato', 11000).error);
  assert.equal(feedCreature(first.state, 'potato', 16000).state.joy, 70);
});

test('unowned creatures and insufficient balances cannot be fed', () => {
  const state = initialState();
  assert.ok(feedCreature(state, 'octopus', 10000).error);
  state.joy = 4;
  assert.ok(feedCreature(state, 'potato', 10000).error);
  assert.equal(state.owned.potato.feeds, 0);
});

test('sign-in is available right away, pays once per local day, and does not require a streak', () => {
  const gift = signIn(initialState(), day);
  assert.equal(gift.state.joy, 110);
  assert.equal(signIn(gift.state, day).reward, 0);
  assert.equal(signIn(gift.state, '2026-10-31').reward, 0);
  const later = signIn(gift.state, '2026-11-05');
  assert.equal(later.state.joy, 140);
  assert.deepEqual(later.state.checkIn, { lastDate: '2026-11-05', total: 2 });
});

test('an old save keeps its progress and maps its previously claimed gift to sign-in', () => {
  const migrated = normalizeState({
    version: 1,
    joy: 123,
    draws: 17,
    sound: true,
    owned: { octopus: { count: 3, nickname: '奇思妙想', feeds: 7, lastFed: 15000 } },
    daily: { date: day, draws: 1, feeds: 1, claimed: ['gift', 'draw'] },
  });
  assert.equal(migrated.version, 2);
  assert.equal(migrated.joy, 123);
  assert.equal(migrated.draws, 17);
  assert.equal(migrated.sound, true);
  assert.deepEqual(migrated.owned.octopus, { count: 3, nickname: '奇思妙想', feeds: 7, lastFed: 15000, outfit: 'fixer', wardrobe: ['fixer'] });
  assert.equal(signIn(migrated, day).reward, 0);
  assert.equal(signIn(migrated, '2026-11-02').reward, 30);
  assert.equal(Object.hasOwn(migrated, 'daily'), false);
});

test('malformed saved data is sanitized without losing the starter creature', () => {
  assert.deepEqual(normalizeState(null), initialState());
  assert.deepEqual(normalizeState({ version: 9 }), initialState());
  const restored = normalizeState({ version: 2, joy: -10, draws: Infinity, owned: { ghost: { count: 1, feeds: -4, nickname: '😀'.repeat(30), outfit: 'atlas', wardrobe: ['atlas'] }, fake: { count: 100 } } });
  assert.equal(restored.joy, 0);
  assert.equal(restored.draws, 0);
  assert.equal(restored.owned.ghost.feeds, 0);
  assert.equal(Array.from(restored.owned.ghost.nickname).length, 12);
  assert.ok(restored.owned.potato);
  assert.equal(restored.owned.fake, undefined);
  assert.equal(restored.owned.ghost.outfit, null);
  assert.deepEqual(restored.owned.ghost.wardrobe, ['brew']);
});

test('outfit unlocks charge only once and cannot be applied to unowned or different characters', () => {
  const state = initialState();
  assert.ok(equipOutfit(state, 'jelly', 'dive', true).error);
  assert.ok(equipOutfit(state, 'potato', 'atlas', true).error);
  assert.ok(equipOutfit(state, 'potato', 'stars').error);
  assert.ok(equipOutfit({ ...state, joy: OUTFIT_PRICE - 1 }, 'potato', 'stars', true).error);
  const unlocked = equipOutfit(state, 'potato', 'stars', true).state;
  assert.equal(unlocked.joy, 80 - OUTFIT_PRICE);
  const restored = normalizeState(JSON.parse(JSON.stringify(unlocked)));
  const original = equipOutfit(restored, 'potato', null).state;
  assert.equal(original.owned.potato.outfit, null);
  const reequipped = equipOutfit(original, 'potato', 'stars', true).state;
  assert.equal(reequipped.joy, unlocked.joy);
  assert.deepEqual(reequipped.owned.potato.wardrobe, ['post', 'stars']);
});
