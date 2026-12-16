// The pictures' difference data: right counts, tidy coordinates and no two click circles fighting.

import assert from 'node:assert/strict';
import test from 'node:test';

import {
  DIFFERENCE_KINDS,
  MAX_DIFFERENCE_RADIUS,
  MIN_DIFFERENCE_RADIUS,
  PANEL_SIZE,
  SET_SPECS,
  countRemainingDifferences,
  differenceById,
  differencesForSetId,
  differencesForSetIndex,
  totalDifferenceCount,
} from '../game/src/differences.js';

const EXPECTED_COUNTS = [7, 9, 11, 13];
const EXPECTED_SECONDS = [150, 165, 180, 195];

test('the four sets hold exactly 7, 9, 11 and 13 differences', () => {
  assert.equal(SET_SPECS.length, 4);
  assert.deepEqual(SET_SPECS.map((set) => set.differences.length), EXPECTED_COUNTS);
  assert.equal(totalDifferenceCount(), 40);
});

test('each set keeps its own time limit', () => {
  assert.deepEqual(SET_SPECS.map((set) => set.seconds), EXPECTED_SECONDS);
});

test('difference ids are unique inside a set and across all four', () => {
  const seen = new Set();
  for (const set of SET_SPECS) {
    const local = new Set();
    for (const difference of set.differences) {
      assert.ok(difference.id.length > 0, 'every difference has an id');
      assert.ok(!local.has(difference.id), `duplicate id ${difference.id} inside ${set.id}`);
      local.add(difference.id);
      assert.ok(!seen.has(difference.id), `id ${difference.id} reused across sets`);
      seen.add(difference.id);
    }
  }
  assert.equal(seen.size, 40);
});

test('every difference sits fully inside its panel with a sane click radius', () => {
  for (const set of SET_SPECS) {
    for (const difference of set.differences) {
      assert.ok(difference.r >= MIN_DIFFERENCE_RADIUS, `${difference.id} radius too small: ${difference.r}`);
      assert.ok(difference.r <= MAX_DIFFERENCE_RADIUS, `${difference.id} radius too large: ${difference.r}`);
      assert.ok(difference.x - difference.r >= 0, `${difference.id} reaches past the left edge`);
      assert.ok(difference.x + difference.r <= PANEL_SIZE.width, `${difference.id} reaches past the right edge`);
      assert.ok(difference.y - difference.r >= 0, `${difference.id} reaches past the top edge`);
      assert.ok(difference.y + difference.r <= PANEL_SIZE.height, `${difference.id} reaches past the bottom edge`);
    }
  }
});

test('two differences never share a click area', () => {
  for (const set of SET_SPECS) {
    for (let i = 0; i < set.differences.length; i += 1) {
      for (let j = i + 1; j < set.differences.length; j += 1) {
        const a = set.differences[i];
        const b = set.differences[j];
        const distance = Math.hypot(a.x - b.x, a.y - b.y);
        assert.ok(
          distance > a.r + b.r * 0.5,
          `${set.id}: ${a.id} and ${b.id} overlap (distance ${distance.toFixed(1)}, ${a.r} + ${b.r * 0.5})`,
        );
      }
    }
  }
});

test('each set mixes several kinds of change and only known kinds', () => {
  for (const set of SET_SPECS) {
    const kinds = new Set(set.differences.map((difference) => difference.kind));
    assert.ok(kinds.size >= 4, `${set.id} only plants ${kinds.size} kinds of change`);
    for (const kind of kinds) assert.ok(DIFFERENCE_KINDS.includes(kind), `${set.id} uses unknown kind ${kind}`);
  }
  // the full vocabulary shows up somewhere across the four pictures
  const allKinds = new Set(SET_SPECS.flatMap((set) => set.differences.map((difference) => difference.kind)));
  for (const kind of DIFFERENCE_KINDS) assert.ok(allKinds.has(kind), `no set uses ${kind}`);
});

test('differences can be looked up by set index or set id', () => {
  assert.equal(differencesForSetIndex(0).length, 7);
  assert.equal(differencesForSetIndex(3).length, 13);
  assert.deepEqual(differencesForSetIndex(9), []);
  assert.equal(differencesForSetId('coralPostOffice').length, 9);
  assert.deepEqual(differencesForSetId('no-such-set'), []);
  assert.equal(differenceById('snowcapVillage', 'sv-sled').kind, 'missing-object');
  assert.throws(() => differenceById('snowcapVillage', 'nope'), /unknown difference/);
});

test('remaining count walks down to zero as finds are recorded', () => {
  const differences = differencesForSetIndex(0);
  const found = [];
  assert.equal(countRemainingDifferences(differences, found), 7);
  found.push(differences[0].id);
  assert.equal(countRemainingDifferences(differences, found), 6);
  found.push(differences[3].id);
  assert.equal(countRemainingDifferences(differences, new Set(found)), 5);
  for (const difference of differences) found.push(difference.id);
  assert.equal(countRemainingDifferences(differences, found), 0);
  // duplicates in the found list cannot push the count below zero
  found.push(differences[0].id);
  assert.equal(countRemainingDifferences(differences, found), 0);
});
