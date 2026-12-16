// Hit testing: the click circle, the "already found" rule, and the tie-break when two circles touch.

import assert from 'node:assert/strict';
import test from 'node:test';

import {
  allDifferencesFound,
  applyDifferenceVariant,
  differencesForSetIndex,
  hitTestDifference,
} from '../game/src/differences.js';

const ALL = differencesForSetIndex(0);

test('a click on a difference centre finds it', () => {
  for (const difference of ALL) {
    const hit = hitTestDifference(ALL, difference.x, difference.y, new Set());
    assert.ok(hit, `centre of ${difference.id} missed`);
    assert.equal(hit.id, difference.id);
  }
});

test('a click just inside the radius still finds it, and just outside does not', () => {
  const difference = ALL[0];
  const inside = hitTestDifference(ALL, difference.x + difference.r * 0.99, difference.y, new Set());
  assert.equal(inside?.id, difference.id);
  const outside = hitTestDifference(ALL, difference.x + difference.r + 1, difference.y, new Set());
  assert.equal(outside, null);
});

test('a click on empty sky misses', () => {
  assert.equal(hitTestDifference(ALL, 580, 500, new Set()), null);
  assert.equal(hitTestDifference(ALL, 5, 5, new Set()), null);
});

test('a found difference cannot be found twice', () => {
  const difference = ALL[2];
  const found = new Set([difference.id]);
  assert.equal(hitTestDifference(ALL, difference.x, difference.y, found), null);
  // and the same with an array of ids, the shape state.js stores
  assert.equal(hitTestDifference(ALL, difference.x, difference.y, [difference.id]), null);
});

test('the nearest centre wins when click circles overlap', () => {
  const synthetic = [
    { id: 'a', kind: 'color-swap', x: 100, y: 100, r: 40 },
    { id: 'b', kind: 'size-change', x: 118, y: 100, r: 40 },
  ];
  assert.equal(hitTestDifference(synthetic, 104, 100, new Set()).id, 'a');
  assert.equal(hitTestDifference(synthetic, 114, 100, new Set()).id, 'b');
});

test('allDifferencesFound only after the last one', () => {
  const found = ALL.slice(0, -1).map((difference) => difference.id);
  assert.equal(allDifferencesFound(ALL, found), false);
  found.push(ALL[ALL.length - 1].id);
  assert.equal(allDifferencesFound(ALL, found), true);
});

test('applyDifferenceVariant runs exactly one of the two drawings', () => {
  const calls = [];
  applyDifferenceVariant(false, () => calls.push('base'), () => calls.push('changed'));
  assert.deepEqual(calls, ['base']);
  applyDifferenceVariant(true, () => calls.push('base'), () => calls.push('changed'));
  assert.deepEqual(calls, ['base', 'changed']);
});
