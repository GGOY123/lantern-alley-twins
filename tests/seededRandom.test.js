// Determinism: a seed paints the same picture, and both panels of a pair start from the same stream.

import assert from 'node:assert/strict';
import test from 'node:test';

import {
  createRandom,
  mixSeed,
  mulberry32,
  sceneSeed,
  seedFromString,
} from '../game/src/seededRandom.js';

function draw(seed) {
  const rng = createRandom(seed);
  const values = [];
  for (let i = 0; i < 200; i += 1) {
    values.push(rng.float(0, 1), rng.int(0, 50), rng.pick(['a', 'b', 'c', 'd']), rng.chance(0.5));
  }
  return values;
}

test('the same seed produces the same stream twice', () => {
  assert.deepEqual(draw(7), draw(7));
  assert.deepEqual(draw(123456), draw(123456));
});

test('different seeds produce different streams', () => {
  const a = draw(7);
  const b = draw(8);
  assert.notDeepEqual(a, b);
  let differences = 0;
  for (let i = 0; i < a.length; i += 1) if (a[i] !== b[i]) differences += 1;
  assert.ok(differences > a.length * 0.5, 'streams should diverge almost immediately');
});

test('raw mulberry32 stays inside [0, 1)', () => {
  const next = mulberry32(42);
  for (let i = 0; i < 5000; i += 1) {
    const value = next();
    assert.ok(value >= 0 && value < 1, `out of range: ${value}`);
  }
});

test('the helper ranges are inclusive and bounded', () => {
  const rng = createRandom(99);
  for (let i = 0; i < 2000; i += 1) {
    const value = rng.int(3, 6);
    assert.ok(value >= 3 && value <= 6);
    assert.ok(Number.isInteger(value));
    const float = rng.float(-2, 5);
    assert.ok(float >= -2 && float <= 5);
  }
});

test('shuffling is deterministic and keeps every element', () => {
  const source = [1, 2, 3, 4, 5, 6, 7, 8];
  const first = createRandom(5).shuffle(source);
  const second = createRandom(5).shuffle(source);
  assert.deepEqual(first, second);
  assert.deepEqual(first.slice().sort((a, b) => a - b), source);
  assert.deepEqual(source, [1, 2, 3, 4, 5, 6, 7, 8], 'the source array is untouched');
});

test('scene seeds are stable per set and distinct between sets', () => {
  assert.equal(sceneSeed(7, 0), sceneSeed(7, 0));
  const seeds = new Set([0, 1, 2, 3].map((index) => sceneSeed(7, index)));
  assert.equal(seeds.size, 4);
  assert.notEqual(sceneSeed(7, 0), sceneSeed(8, 0));
  assert.equal(seedFromString('cover'), seedFromString('cover'));
  assert.notEqual(seedFromString('cover'), seedFromString('reef'));
  assert.notEqual(mixSeed(1, 2), mixSeed(2, 1));
});
