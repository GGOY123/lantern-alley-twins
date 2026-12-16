// The four pictures, their planted differences, and the hit test that turns a click into a find.
// Coordinates are panel-local: x in 0..PANEL_SIZE.width, y in 0..PANEL_SIZE.height, r the generous
// click radius around the changed spot. Scene modules import these coordinates so the thing they draw
// and the thing the player clicks can never drift apart.

export const PANEL_SIZE = { width: 588, height: 512 };

/** Radii stay in a band that is easy to click but never swallows a neighbour. */
export const MIN_DIFFERENCE_RADIUS = 18;
export const MAX_DIFFERENCE_RADIUS = 52;

/** The kinds of change the art pass plants, in the order they are mixed into every set. */
export const DIFFERENCE_KINDS = Object.freeze([
  'missing-object',
  'extra-object',
  'color-swap',
  'count-change',
  'pattern-change',
  'mirrored-glyph',
  'size-change',
  'position-shift',
  'lit-lamp',
  'open-closed',
]);

export const SET_SPECS = [
  {
    id: 'lanternAlley',
    title: 'Lantern Alley',
    tagline: 'Neon night market',
    seconds: 150,
    accent: '#ffb347',
    differences: [
      { id: 'la-cat', kind: 'missing-object', x: 472, y: 392, r: 36 },
      { id: 'la-extra-lantern', kind: 'extra-object', x: 148, y: 116, r: 30 },
      { id: 'la-awning-pattern', kind: 'pattern-change', x: 487, y: 238, r: 40 },
      { id: 'la-sign-glyph', kind: 'mirrored-glyph', x: 300, y: 120, r: 32 },
      { id: 'la-crate-count', kind: 'count-change', x: 108, y: 400, r: 40 },
      { id: 'la-lamp-lit', kind: 'lit-lamp', x: 38, y: 300, r: 26 },
      { id: 'la-pot-size', kind: 'size-change', x: 252, y: 372, r: 36 },
    ],
  },
  {
    id: 'coralPostOffice',
    title: 'Coral Post Office',
    tagline: 'Underwater reef',
    seconds: 165,
    accent: '#4fd6c8',
    differences: [
      { id: 'cp-fish-count', kind: 'count-change', x: 150, y: 140, r: 44 },
      { id: 'cp-coral-color', kind: 'color-swap', x: 500, y: 300, r: 40 },
      { id: 'cp-chest-open', kind: 'open-closed', x: 120, y: 420, r: 42 },
      { id: 'cp-helmet', kind: 'missing-object', x: 420, y: 180, r: 32 },
      { id: 'cp-flag-shift', kind: 'position-shift', x: 330, y: 300, r: 30 },
      { id: 'cp-extra-kelp', kind: 'extra-object', x: 60, y: 250, r: 30 },
      { id: 'cp-shell-pattern', kind: 'pattern-change', x: 250, y: 452, r: 30 },
      { id: 'cp-sign-glyph', kind: 'mirrored-glyph', x: 300, y: 96, r: 34 },
      { id: 'cp-starfish-size', kind: 'size-change', x: 470, y: 448, r: 32 },
    ],
  },
  {
    id: 'snowcapVillage',
    title: 'Snowcap Village',
    tagline: 'Dawn over the pass',
    seconds: 180,
    accent: '#9ec7ff',
    differences: [
      { id: 'sv-smoke-count', kind: 'count-change', x: 150, y: 164, r: 44 },
      { id: 'sv-window-pattern', kind: 'pattern-change', x: 260, y: 262, r: 32 },
      { id: 'sv-scarf-color', kind: 'color-swap', x: 402, y: 317, r: 24 },
      { id: 'sv-snowman-arm', kind: 'missing-object', x: 446, y: 330, r: 24 },
      { id: 'sv-sled', kind: 'missing-object', x: 110, y: 430, r: 34 },
      { id: 'sv-sign-glyph', kind: 'mirrored-glyph', x: 300, y: 150, r: 32 },
      { id: 'sv-lamp-lit', kind: 'lit-lamp', x: 480, y: 300, r: 26 },
      { id: 'sv-pine-size', kind: 'size-change', x: 520, y: 380, r: 38 },
      { id: 'sv-door-open', kind: 'open-closed', x: 200, y: 320, r: 30 },
      { id: 'sv-bird-count', kind: 'count-change', x: 330, y: 80, r: 40 },
      { id: 'sv-extra-fence', kind: 'extra-object', x: 60, y: 350, r: 28 },
    ],
  },
  {
    id: 'orbitalGreenhouse',
    title: 'Orbital Greenhouse',
    tagline: 'Space station ring',
    seconds: 195,
    accent: '#8ef0a8',
    differences: [
      { id: 'og-plant-count', kind: 'count-change', x: 150, y: 330, r: 44 },
      { id: 'og-flower-color', kind: 'color-swap', x: 300, y: 300, r: 26 },
      { id: 'og-extra-drone', kind: 'extra-object', x: 430, y: 150, r: 30 },
      { id: 'og-panel-light', kind: 'lit-lamp', x: 500, y: 420, r: 22 },
      { id: 'og-sign-glyph', kind: 'mirrored-glyph', x: 110, y: 90, r: 32 },
      { id: 'og-pot-pattern', kind: 'pattern-change', x: 230, y: 400, r: 28 },
      { id: 'og-arm-size', kind: 'size-change', x: 470, y: 300, r: 34 },
      { id: 'og-earth-shift', kind: 'position-shift', x: 330, y: 110, r: 40 },
      { id: 'og-vent-open', kind: 'open-closed', x: 60, y: 440, r: 26 },
      { id: 'og-leaf-missing', kind: 'missing-object', x: 390, y: 380, r: 30 },
      { id: 'og-extra-pod', kind: 'extra-object', x: 200, y: 180, r: 26 },
      { id: 'og-pipe-color', kind: 'color-swap', x: 40, y: 260, r: 30 },
      { id: 'og-lamp-lit', kind: 'lit-lamp', x: 540, y: 60, r: 24 },
    ],
  },
];

/** The difference list for a set index, empty for an index outside the four. */
export function differencesForSetIndex(setIndex) {
  const spec = SET_SPECS[setIndex];
  return spec ? spec.differences : [];
}

/** The difference list for a set id ('lanternAlley'), empty when the id is unknown. */
export function differencesForSetId(setId) {
  const spec = SET_SPECS.find((candidate) => candidate.id === setId);
  return spec ? spec.differences : [];
}

/** One difference by set id and difference id; throws so a typo in a scene fails loudly at boot. */
export function differenceById(setId, differenceId) {
  const found = differencesForSetId(setId).find((difference) => difference.id === differenceId);
  if (!found) throw new Error(`unknown difference ${setId}/${differenceId}`);
  return found;
}

/** How many differences in this set are still unmarked. */
export function countRemainingDifferences(differences, foundIds) {
  const found = foundIds instanceof Set ? foundIds : new Set(foundIds ?? []);
  return differences.reduce((remaining, difference) => (found.has(difference.id) ? remaining : remaining + 1), 0);
}

/** Whether every difference in the set has been marked. */
export function allDifferencesFound(differences, foundIds) {
  return countRemainingDifferences(differences, foundIds) === 0;
}

/**
 * The difference under a click, or null. `foundIds` may be a Set or an array; an already-marked
 * difference is never returned twice. When two radii overlap the closer centre wins, so the result is
 * stable rather than dependent on declaration order.
 */
export function hitTestDifference(differences, x, y, foundIds) {
  const found = foundIds instanceof Set ? foundIds : new Set(foundIds ?? []);
  let best = null;
  let bestDistance = Infinity;
  for (const difference of differences) {
    if (found.has(difference.id)) continue;
    const dx = x - difference.x;
    const dy = y - difference.y;
    const distance = Math.hypot(dx, dy);
    if (distance > difference.r) continue;
    if (distance < bestDistance) {
      best = difference;
      bestDistance = distance;
    }
  }
  return best;
}

/**
 * Draws one of two variants of the same spot: the base picture or the changed one. Scenes call this
 * at every planted difference, which keeps "what the right panel shows" in one readable place.
 */
export function applyDifferenceVariant(isVariant, drawBase, drawChanged) {
  if (isVariant) drawChanged();
  else drawBase();
}

/** Total differences across the four sets: 40. Used by the final card. */
export function totalDifferenceCount() {
  return SET_SPECS.reduce((sum, spec) => sum + spec.differences.length, 0);
}
