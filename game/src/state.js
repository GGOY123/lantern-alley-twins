// The game's state machine, kept free of canvas and DOM so the rules can be tested in plain Node.
// One object holds the phase (title, playing, paused, setComplete, gameComplete, timeUp), which set is
// live, what has been found in it, the clock, the streak and the score.

import {
  SET_SPECS,
  countRemainingDifferences,
  differencesForSetIndex,
} from './differences.js';

export const HINT_COOLDOWN_SECONDS = 20;
export const WRONG_CLICK_PENALTY_SECONDS = 5;
export const HINT_SCORE_COST = 150;

/** Phases the game can be in; the renderer switches on exactly these. */
export const PHASES = Object.freeze(['title', 'playing', 'paused', 'setComplete', 'gameComplete', 'timeUp']);

/** A fresh set record: nothing found, full clock, no misses. */
function createSetState(spec, index) {
  return {
    index,
    id: spec.id,
    title: spec.title,
    seconds: spec.seconds,
    timeLeft: spec.seconds,
    found: [],
    misses: 0,
  };
}

/** A fresh game, parked on the title screen. `seed` drives every illustration. */
export function createGameState(seed = 7) {
  return {
    seed,
    phase: 'title',
    setIndex: 0,
    sets: SET_SPECS.map(createSetState),
    score: 0,
    streak: 0,
    bestStreak: 0,
    hintsUsed: 0,
    hintCooldown: 0,
    hintDifferenceId: null,
    lastFindPoints: 0,
    totalFinds: 0,
    totalMisses: 0,
  };
}

/** Title screen -> set one, everything reset. */
export function startGame(state, seed = state.seed) {
  state.seed = seed;
  state.sets = SET_SPECS.map(createSetState);
  state.setIndex = 0;
  state.score = 0;
  state.streak = 0;
  state.bestStreak = 0;
  state.hintsUsed = 0;
  state.hintCooldown = 0;
  state.hintDifferenceId = null;
  state.lastFindPoints = 0;
  state.totalFinds = 0;
  state.totalMisses = 0;
  state.phase = 'playing';
  return state;
}

/** The live set record. */
export function currentSetState(state) {
  return state.sets[state.setIndex];
}

/** The live set's difference list. */
export function currentDifferences(state) {
  return differencesForSetIndex(state.setIndex);
}

/** Found ids of the live set as a Set, the shape the hit test wants. */
export function foundIdsForCurrentSet(state) {
  return new Set(currentSetState(state).found);
}

/** How many differences are left in the live set. */
export function remainingForCurrentSet(state) {
  return countRemainingDifferences(currentDifferences(state), foundIdsForCurrentSet(state));
}

/** Score for one find: a flat 90, up to 70 for the clock, 25 per streak step (capped at six). */
export function scoreForFind(setState, streak) {
  const clockRatio = Math.max(0, Math.min(1, setState.timeLeft / setState.seconds));
  return Math.round(90 + clockRatio * 70 + Math.min(streak, 6) * 25);
}

/**
 * Marks a difference. Returns {ok:false, reason} for an unknown or already-found id, otherwise the
 * points earned and whether that find finished the set (which also banks a time bonus).
 */
export function markDifferenceFound(state, differenceId) {
  if (state.phase !== 'playing') return { ok: false, reason: 'not-playing', points: 0, completed: false };
  const setState = currentSetState(state);
  const difference = currentDifferences(state).find((candidate) => candidate.id === differenceId);
  if (!difference) return { ok: false, reason: 'unknown', points: 0, completed: false };
  if (setState.found.includes(differenceId)) return { ok: false, reason: 'already-found', points: 0, completed: false };

  setState.found.push(differenceId);
  state.streak += 1;
  state.bestStreak = Math.max(state.bestStreak, state.streak);
  state.totalFinds += 1;
  const points = scoreForFind(setState, state.streak);
  state.score += points;
  state.lastFindPoints = points;

  const remaining = countRemainingDifferences(currentDifferences(state), setState.found);
  if (remaining === 0) {
    const bonus = Math.round(setState.timeLeft) * 4;
    state.score += bonus;
    state.phase = 'setComplete';
    return { ok: true, points, bonus, completed: true, remaining };
  }
  return { ok: true, points, bonus: 0, completed: false, remaining };
}

/**
 * A click on empty picture: five seconds off the clock, streak back to zero. The clock stops at zero
 * and the phase becomes timeUp; it never goes negative.
 */
export function registerWrongClick(state) {
  if (state.phase !== 'playing') return { ok: false, timeLeft: currentSetState(state).timeLeft, failed: false };
  const setState = currentSetState(state);
  setState.misses += 1;
  state.totalMisses += 1;
  state.streak = 0;
  setState.timeLeft = Math.max(0, setState.timeLeft - WRONG_CLICK_PENALTY_SECONDS);
  if (setState.timeLeft === 0) {
    state.phase = 'timeUp';
    return { ok: true, timeLeft: 0, failed: true };
  }
  return { ok: true, timeLeft: setState.timeLeft, failed: false };
}

/** Advances the clock (seconds). Stops at zero and fails the set. Also cools the hint button down. */
export function tickClock(state, deltaSeconds) {
  if (state.phase !== 'playing') return state;
  const setState = currentSetState(state);
  setState.timeLeft = Math.max(0, setState.timeLeft - Math.max(0, deltaSeconds));
  state.hintCooldown = Math.max(0, state.hintCooldown - Math.max(0, deltaSeconds));
  if (setState.timeLeft === 0) state.phase = 'timeUp';
  return state;
}

/**
 * Buys a hint if the button is ready: 20 seconds of cooldown and 150 points. The hint picks the
 * first unmarked difference so the pulsing circle it draws is always on something real.
 */
export function useHint(state) {
  if (state.phase !== 'playing') return { ok: false, reason: 'not-playing', target: null };
  if (state.hintCooldown > 0) return { ok: false, reason: 'cooling-down', target: null };
  const remaining = currentDifferences(state).filter(
    (difference) => !currentSetState(state).found.includes(difference.id),
  );
  if (remaining.length === 0) return { ok: false, reason: 'nothing-left', target: null };
  state.hintCooldown = HINT_COOLDOWN_SECONDS;
  state.hintsUsed += 1;
  state.score = Math.max(0, state.score - HINT_SCORE_COST);
  const target = remaining[0];
  state.hintDifferenceId = target.id;
  return { ok: true, target };
}

/** Whether the hint button is ready right now. */
export function hintReady(state) {
  return state.phase === 'playing' && state.hintCooldown <= 0;
}

/** Set-complete card -> next set, or the final card after set four. */
export function advanceToNextSet(state) {
  if (state.phase !== 'setComplete') return state;
  if (state.setIndex >= SET_SPECS.length - 1) {
    state.phase = 'gameComplete';
    return state;
  }
  state.setIndex += 1;
  state.sets[state.setIndex] = createSetState(SET_SPECS[state.setIndex], state.setIndex);
  state.hintCooldown = 0;
  state.hintDifferenceId = null;
  state.phase = 'playing';
  return state;
}

/** Retry the live set: same seed, same picture, clock and finds reset. */
export function retryCurrentSet(state) {
  state.sets[state.setIndex] = createSetState(SET_SPECS[state.setIndex], state.setIndex);
  state.streak = 0;
  state.hintCooldown = 0;
  state.hintDifferenceId = null;
  state.phase = 'playing';
  return state;
}

/** Back to the title screen from anywhere. */
export function returnToTitle(state) {
  state.phase = 'title';
  return state;
}

/** Pause toggles only between playing and paused. */
export function togglePause(state) {
  if (state.phase === 'playing') state.phase = 'paused';
  else if (state.phase === 'paused') state.phase = 'playing';
  return state;
}

/** Found / (found + misses) for one set, 1 when nothing has been attempted yet. */
export function accuracyForSet(setState) {
  const attempts = setState.found.length + setState.misses;
  if (attempts === 0) return 1;
  return setState.found.length / attempts;
}

/** Found / (found + misses) across the whole run. */
export function accuracyForRun(state) {
  const attempts = state.totalFinds + state.totalMisses;
  if (attempts === 0) return 1;
  return state.totalFinds / attempts;
}

/** A letter for the final card, scaled to the 40 differences the four sets hold. */
export function gradeForScore(score) {
  if (score >= 9000) return 'S';
  if (score >= 7000) return 'A';
  if (score >= 5200) return 'B';
  if (score >= 3200) return 'C';
  return 'D';
}

/** Picks `count` entries spread through `total` indices: the screenshot states use it for tidy rings. */
export function spreadIndices(total, count) {
  if (count <= 0) return [];
  if (count >= total) return Array.from({ length: total }, (_, i) => i);
  return Array.from({ length: count }, (_, i) => Math.min(total - 1, Math.floor((i * total) / count)));
}

/**
 * Arranges the game into one of the four screenshot states: set, found rings, clock, streak. Pure and
 * deterministic, so ?shot=cover&seed=7 always photographs the same moment.
 */
export function applyShotState(state, shot) {
  startGame(state, state.seed);
  const shotIndex = shot === 'reef' ? 1 : shot === 'snow' ? 2 : shot === 'complete' ? 3 : 0;
  if (shotIndex > 0) {
    state.setIndex = shotIndex;
    state.sets[shotIndex] = createSetState(SET_SPECS[shotIndex], shotIndex);
  }
  // The sets behind this one were cleared on the way here, so their strips read 7/7, 9/9 and so on.
  for (let index = 0; index < shotIndex; index += 1) {
    state.sets[index].found = SET_SPECS[index].differences.map((difference) => difference.id);
  }
  const spec = SET_SPECS[shotIndex];
  const all = spec.differences;
  const live = currentSetState(state);
  const picks = shot === 'complete' ? all.length : shot === 'cover' ? 3 : shot === 'reef' ? 4 : shot === 'snow' ? 5 : 0;
  const indices = spreadIndices(all.length, picks);
  live.found = indices.map((i) => all[i].id);
  state.totalFinds = state.sets.reduce((sum, set) => sum + set.found.length, 0);

  if (shot === 'cover') {
    live.timeLeft = live.seconds * 0.6;
    state.streak = 3;
    state.bestStreak = 3;
    state.score = 1840;
  } else if (shot === 'reef') {
    live.timeLeft = live.seconds * 0.55;
    state.streak = 2;
    state.bestStreak = 2;
    state.score = 2310;
  } else if (shot === 'snow') {
    live.timeLeft = 47;
    state.streak = 4;
    state.bestStreak = 4;
    state.score = 3620;
  } else if (shot === 'complete') {
    live.timeLeft = 78;
    state.streak = 6;
    state.bestStreak = 6;
    state.score = 7415;
    state.phase = 'setComplete';
  } else {
    live.timeLeft = live.seconds;
  }
  state.hintCooldown = 0;
  state.hintDifferenceId = null;
  state.lastFindPoints = 0;
  state.totalMisses = 0;
  return state;
}
