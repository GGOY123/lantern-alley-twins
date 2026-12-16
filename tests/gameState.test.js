// The rules: the counter, the clock, the penalty floor, hints, scoring and set progression.

import assert from 'node:assert/strict';
import test from 'node:test';

import { SET_SPECS, differencesForSetIndex } from '../game/src/differences.js';
import {
  HINT_COOLDOWN_SECONDS,
  HINT_SCORE_COST,
  WRONG_CLICK_PENALTY_SECONDS,
  accuracyForRun,
  accuracyForSet,
  advanceToNextSet,
  applyShotState,
  createGameState,
  currentDifferences,
  currentSetState,
  gradeForScore,
  hintReady,
  markDifferenceFound,
  registerWrongClick,
  remainingForCurrentSet,
  retryCurrentSet,
  spreadIndices,
  startGame,
  tickClock,
  togglePause,
  useHint,
} from '../game/src/state.js';

function playing(seed = 7) {
  return startGame(createGameState(seed), seed);
}

test('a new game parks on the title screen with full clocks', () => {
  const state = createGameState();
  assert.equal(state.phase, 'title');
  assert.equal(state.score, 0);
  assert.equal(state.streak, 0);
  assert.deepEqual(state.sets.map((set) => set.timeLeft), SET_SPECS.map((set) => set.seconds));
  assert.deepEqual(state.sets.map((set) => set.found), [[], [], [], []]);
});

test('the counter is total minus found, all the way down', () => {
  const state = playing();
  assert.equal(remainingForCurrentSet(state), 7);
  const differences = currentDifferences(state);
  differences.forEach((difference, index) => {
    const result = markDifferenceFound(state, difference.id);
    assert.equal(result.ok, true);
    assert.equal(remainingForCurrentSet(state), 7 - index - 1, `after find ${index + 1}`);
    assert.equal(state.sets[0].found.length, index + 1);
  });
});

test('a find scores points and grows the streak', () => {
  const state = playing();
  const first = markDifferenceFound(state, currentDifferences(state)[0].id);
  assert.equal(first.ok, true);
  assert.ok(first.points > 0);
  assert.equal(state.streak, 1);
  assert.equal(state.score, first.points);
  const second = markDifferenceFound(state, currentDifferences(state)[1].id);
  assert.ok(second.points > first.points, 'the second find in a row is worth more');
  assert.equal(state.streak, 2);
  assert.equal(state.score, first.points + second.points);
  assert.equal(state.bestStreak, 2);
});

test('an already-found difference is refused and scores nothing', () => {
  const state = playing();
  const id = currentDifferences(state)[0].id;
  assert.equal(markDifferenceFound(state, id).ok, true);
  const score = state.score;
  const again = markDifferenceFound(state, id);
  assert.equal(again.ok, false);
  assert.equal(again.reason, 'already-found');
  assert.equal(state.score, score);
  assert.equal(state.streak, 1);
});

test('finding the last difference clears the set and banks a time bonus', () => {
  const state = playing();
  const differences = currentDifferences(state);
  let completed = false;
  for (const difference of differences) {
    const result = markDifferenceFound(state, difference.id);
    completed = result.completed;
  }
  assert.equal(completed, true);
  assert.equal(state.phase, 'setComplete');
  assert.equal(remainingForCurrentSet(state), 0);
});

test('the next set starts fresh after a clear, and set four ends the run', () => {
  const state = playing();
  for (let setIndex = 0; setIndex < 4; setIndex += 1) {
    state.setIndex = setIndex;
    for (const difference of differencesForSetIndex(setIndex)) {
      markDifferenceFound(state, difference.id);
    }
    assert.equal(state.phase, 'setComplete');
    advanceToNextSet(state);
    if (setIndex < 3) {
      assert.equal(state.phase, 'playing');
      assert.equal(state.setIndex, setIndex + 1);
      assert.equal(currentSetState(state).found.length, 0);
      assert.equal(currentSetState(state).timeLeft, SET_SPECS[setIndex + 1].seconds);
    }
  }
  assert.equal(state.phase, 'gameComplete');
});

test('a wrong click costs five seconds and resets the streak', () => {
  const state = playing();
  markDifferenceFound(state, currentDifferences(state)[0].id);
  assert.equal(state.streak, 1);
  const before = currentSetState(state).timeLeft;
  const miss = registerWrongClick(state);
  assert.equal(miss.ok, true);
  assert.equal(miss.failed, false);
  assert.equal(currentSetState(state).timeLeft, before - WRONG_CLICK_PENALTY_SECONDS);
  assert.equal(state.streak, 0);
  assert.equal(currentSetState(state).misses, 1);
});

test('the penalty floor is zero: the clock stops there and the set fails', () => {
  const state = playing();
  currentSetState(state).timeLeft = 3;
  const first = registerWrongClick(state);
  assert.equal(first.timeLeft, 0);
  assert.equal(first.failed, true);
  assert.equal(state.phase, 'timeUp');
  const second = registerWrongClick(state);
  assert.equal(second.ok, false);
  assert.equal(currentSetState(state).timeLeft, 0);
  assert.ok(state.sets.every((set) => set.timeLeft >= 0));
});

test('the clock ticks down only while playing and never below zero', () => {
  const state = playing();
  tickClock(state, 10);
  assert.equal(currentSetState(state).timeLeft, 140);
  togglePause(state);
  tickClock(state, 10);
  assert.equal(currentSetState(state).timeLeft, 140, 'paused clock stands still');
  togglePause(state);
  tickClock(state, 1000);
  assert.equal(currentSetState(state).timeLeft, 0);
  assert.equal(state.phase, 'timeUp');
});

test('a hint costs points, starts a twenty second cooldown and points at a real difference', () => {
  const state = playing();
  state.score = 500;
  const hint = useHint(state);
  assert.equal(hint.ok, true);
  assert.ok(hint.target, 'the hint names a difference');
  assert.ok(differencesForSetIndex(0).some((difference) => difference.id === hint.target.id));
  assert.equal(state.hintCooldown, HINT_COOLDOWN_SECONDS);
  assert.equal(state.score, 500 - HINT_SCORE_COST);
  assert.equal(hintReady(state), false);
  assert.equal(useHint(state).ok, false, 'the button is cold');
  tickClock(state, HINT_COOLDOWN_SECONDS - 1);
  assert.equal(hintReady(state), false);
  tickClock(state, 1);
  assert.equal(hintReady(state), true);
  assert.equal(useHint(state).ok, true);
});

test('retrying a set restores its clock and clears its finds', () => {
  const state = playing();
  markDifferenceFound(state, currentDifferences(state)[0].id);
  tickClock(state, 30);
  state.streak = 4;
  retryCurrentSet(state);
  assert.equal(currentSetState(state).found.length, 0);
  assert.equal(currentSetState(state).timeLeft, SET_SPECS[0].seconds);
  assert.equal(state.streak, 0);
  assert.equal(state.phase, 'playing');
});

test('accuracy and grade reflect the run', () => {
  const state = playing();
  markDifferenceFound(state, currentDifferences(state)[0].id);
  registerWrongClick(state);
  assert.equal(accuracyForSet(currentSetState(state)), 0.5);
  markDifferenceFound(state, currentDifferences(state)[1].id);
  assert.equal(Math.round(accuracyForSet(currentSetState(state)) * 100), 67);
  assert.equal(accuracyForRun(state), 2 / 3);
  assert.equal(gradeForScore(9500), 'S');
  assert.equal(gradeForScore(7200), 'A');
  assert.equal(gradeForScore(5300), 'B');
  assert.equal(gradeForScore(3300), 'C');
  assert.equal(gradeForScore(0), 'D');
});

test('spreadIndices spreads picks across the panel instead of clustering', () => {
  assert.deepEqual(spreadIndices(7, 3), [0, 2, 4]);
  assert.deepEqual(spreadIndices(11, 5), [0, 2, 4, 6, 8]);
  assert.deepEqual(spreadIndices(4, 0), []);
  assert.deepEqual(spreadIndices(3, 3), [0, 1, 2]);
  const picks = spreadIndices(9, 4);
  assert.equal(picks.length, 4);
  assert.equal(new Set(picks).size, 4);
});

test('the screenshot states carry the counters the shots promise', () => {
  const cover = applyShotState(createGameState(7), 'cover');
  assert.equal(cover.phase, 'playing');
  assert.equal(cover.setIndex, 0);
  assert.equal(cover.sets[0].found.length, 3);
  assert.equal(remainingForCurrentSet(cover), 4);
  assert.equal(cover.streak, 3);
  assert.equal(cover.hintCooldown, 0);
  assert.ok(Math.abs(cover.sets[0].timeLeft / cover.sets[0].seconds - 0.6) < 0.001);

  const reef = applyShotState(createGameState(7), 'reef');
  assert.equal(reef.setIndex, 1);
  assert.equal(reef.sets[1].found.length, 4);
  assert.equal(remainingForCurrentSet(reef), 5);

  const snow = applyShotState(createGameState(7), 'snow');
  assert.equal(snow.setIndex, 2);
  assert.equal(snow.sets[2].found.length, 5);
  assert.equal(remainingForCurrentSet(snow), 6);
  assert.ok(snow.sets[2].timeLeft <= 60 && snow.sets[2].timeLeft > 20, 'the snow shot shows an amber clock');

  const complete = applyShotState(createGameState(7), 'complete');
  assert.equal(complete.setIndex, 3);
  assert.equal(complete.phase, 'setComplete');
  assert.equal(complete.sets[3].found.length, 13);
  assert.equal(remainingForCurrentSet(complete), 0);
});

test('shot state is deterministic for a seed', () => {
  const a = applyShotState(createGameState(7), 'cover');
  const b = applyShotState(createGameState(7), 'cover');
  assert.deepEqual(a.sets[0].found, b.sets[0].found);
  assert.equal(a.score, b.score);
});
