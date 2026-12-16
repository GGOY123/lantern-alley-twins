// Boot and main loop: builds the canvas, renders the two panels once per set into offscreen buffers,
// then composites panels, feedback markers, HUD and overlays every frame. Also owns the screenshot
// mode (?shot=cover|reef|snow|complete&seed=7), which draws one deterministic frame and raises
// window.__shotReady.

import {
  PANEL_SIZE,
  differencesForSetIndex,
  hitTestDifference,
} from './differences.js';
import {
  accuracyForRun,
  accuracyForSet,
  advanceToNextSet,
  applyShotState,
  createGameState,
  currentDifferences,
  foundIdsForCurrentSet,
  gradeForScore,
  hintReady,
  markDifferenceFound,
  registerWrongClick,
  remainingForCurrentSet,
  retryCurrentSet,
  startGame,
  tickClock,
  togglePause,
  useHint,
} from './state.js';
import {
  LAYOUT,
  drawBottomStrip,
  drawGameCompleteCard,
  drawPanelFrames,
  cardButtonRect,
  drawPauseCard,
  drawSetCompleteCard,
  drawTimeUpCard,
  drawTimerBar,
  drawTitleScreen,
  drawTopStrip,
  panelRects,
} from './hud.js';
import { createInput, panelAt, toPanelSpace } from './input.js';
import {
  createBurst,
  createConfetti,
  createRipple,
  drawConfetti,
  drawCrosshair,
  drawFoundMarker,
  drawHintPulse,
  drawMagnifier,
  drawParticles,
  drawRipples,
  quadrantCentre,
  quadrantFor,
  updateConfetti,
  updateParticles,
  updateRipples,
} from './markers.js';
import { createAudio } from './audio.js';
import { createRandom, sceneSeed } from './seededRandom.js';
import * as lanternAlley from './scenes/lanternAlley.js';
import * as coralPostOffice from './scenes/coralPostOffice.js';
import * as snowcapVillage from './scenes/snowcapVillage.js';
import * as orbitalGreenhouse from './scenes/orbitalGreenhouse.js';

const SCENES = [lanternAlley, coralPostOffice, snowcapVillage, orbitalGreenhouse];
const THUMBNAIL = { width: 264, height: 198, scale: 2 };
const PANEL_SCALE = 2;
const HINT_PULSE_SECONDS = 3.2;

const canvas = document.getElementById('game');
const ctx = canvas.getContext('2d', { alpha: false });
const statusLine = document.getElementById('status');
const audio = createAudio();

const params = new URLSearchParams(window.location.search);
const shotName = params.get('shot');
const shotSeed = Number.parseInt(params.get('seed') ?? '7', 10);
const shotMode = Boolean(shotName);

const state = createGameState(Number.isFinite(shotSeed) ? shotSeed : 7);
state.remaining = 0;

const effects = {
  particles: [],
  ripples: [],
  confetti: [],
};

let lensOverride = null;
let hintPulse = null;
let hintClock = 0;
let lastPhase = state.phase;
let lastTime = 0;

const viewport = { scale: 1, offsetX: 0, offsetY: 0, dpr: 1 };

// ---------------------------------------------------------------- panel buffers ------------------

const panelBuffers = {
  left: createPanelBuffer(),
  right: createPanelBuffer(),
};
const panelKeys = { left: '', right: '' };

function createPanelBuffer() {
  const buffer = document.createElement('canvas');
  buffer.width = PANEL_SIZE.width * PANEL_SCALE;
  buffer.height = PANEL_SIZE.height * PANEL_SCALE;
  return buffer;
}

/** Paints one panel's whole illustration into its offscreen buffer, only when the set or seed changes. */
function ensurePanel(side, setIndex, seed, variant) {
  const key = `${setIndex}:${seed}:${variant ? 1 : 0}`;
  if (panelKeys[side] === key) return panelBuffers[side];
  const buffer = panelBuffers[side];
  const paint = buffer.getContext('2d');
  paint.setTransform(1, 0, 0, 1, 0, 0);
  paint.clearRect(0, 0, buffer.width, buffer.height);
  paint.save();
  paint.scale(PANEL_SCALE, PANEL_SCALE);
  const scene = SCENES[setIndex] ?? SCENES[0];
  scene.drawScene(paint, createRandom(sceneSeed(seed, setIndex)), variant);
  paint.restore();
  panelKeys[side] = key;
  return buffer;
}

const thumbnails = [];

/** The four title-screen thumbnails, painted once at boot. */
function buildThumbnails() {
  for (let i = 0; i < SCENES.length; i += 1) {
    const buffer = document.createElement('canvas');
    buffer.width = THUMBNAIL.width * THUMBNAIL.scale;
    buffer.height = THUMBNAIL.height * THUMBNAIL.scale;
    const paint = buffer.getContext('2d');
    paint.save();
    paint.scale(THUMBNAIL.scale, THUMBNAIL.scale);
    SCENES[i].drawThumbnail(paint, createRandom(sceneSeed(state.seed, i)), THUMBNAIL.width, THUMBNAIL.height);
    paint.restore();
    thumbnails.push(buffer);
  }
}

// ---------------------------------------------------------------- viewport ------------------------

function resize() {
  const dpr = Math.min(3, window.devicePixelRatio || 1);
  const cssWidth = window.innerWidth;
  const cssHeight = window.innerHeight;
  canvas.width = Math.max(1, Math.round(cssWidth * dpr));
  canvas.height = Math.max(1, Math.round(cssHeight * dpr));
  canvas.style.width = `${cssWidth}px`;
  canvas.style.height = `${cssHeight}px`;
  const scale = Math.min(cssWidth / LAYOUT.view.width, cssHeight / LAYOUT.view.height);
  viewport.dpr = dpr;
  viewport.scale = scale;
  viewport.offsetX = (cssWidth - LAYOUT.view.width * scale) / 2;
  viewport.offsetY = (cssHeight - LAYOUT.view.height * scale) / 2;
  if (input) input.setViewport(viewport);
}

// ---------------------------------------------------------------- game actions --------------------

function setStatus(text) {
  if (statusLine) statusLine.textContent = text;
}

function refreshCounters() {
  state.remaining = remainingForCurrentSet(state);
  setStatus(`${state.remaining} differences left in ${currentSetOf().title}. Score ${state.score}.`);
}

function currentSetOf() {
  return state.sets[state.setIndex];
}

function addFindBurst(difference) {
  const rects = panelRects();
  for (const side of ['left', 'right']) {
    const rect = rects[side];
    effects.particles.push(...createBurst(rect.x + difference.x, rect.y + difference.y));
  }
}

function startConfetti() {
  effects.confetti = createConfetti(170, { seed: state.seed + state.setIndex * 31 });
  for (let i = 0; i < 40; i += 1) updateConfetti(effects.confetti, 1 / 60, LAYOUT.view.height);
}

function markAt(x, y) {
  if (state.phase !== 'playing') return;
  const panel = panelAt(x, y);
  if (!panel) return;
  const local = toPanelSpace(x, y, panel);
  const difference = hitTestDifference(currentDifferences(state), local.x, local.y, foundIdsForCurrentSet(state));
  if (difference) {
    const result = markDifferenceFound(state, difference.id);
    if (!result.ok) {
      audio.tick();
      return;
    }
    audio.found(state.streak);
    addFindBurst(difference);
    refreshCounters();
    if (result.completed) {
      startConfetti();
      audio.setComplete();
      setStatus(`Set cleared. ${state.score} points.`);
    } else if (state.remaining === 1) {
      setStatus(`One difference left in ${currentSetOf().title}.`);
    }
    return;
  }
  const miss = registerWrongClick(state);
  effects.ripples.push(createRipple(x, y));
  audio.miss();
  refreshCounters();
  if (miss.failed) {
    audio.timeUp();
    setStatus(`Time is up in ${currentSetOf().title}.`);
  }
}

function buyHint() {
  if (state.phase !== 'playing') return;
  const result = useHint(state);
  if (!result.ok) {
    audio.tick();
    return;
  }
  audio.hint();
  hintPulse = {
    differenceId: result.target.id,
    until: hintClock + HINT_PULSE_SECONDS,
  };
  refreshCounters();
  setStatus(`Hint: look in the ${describeQuadrant(result.target)}.`);
}

function describeQuadrant(difference) {
  const quadrant = quadrantFor(difference.x, difference.y, PANEL_SIZE.width, PANEL_SIZE.height);
  const vertical = quadrant[0] === 't' ? 'top' : 'bottom';
  const horizontal = quadrant[1] === 'l' ? 'left' : 'right';
  return `${vertical} ${horizontal} of the picture`;
}

function beginRun() {
  startGame(state, state.seed);
  effects.particles = [];
  effects.ripples = [];
  effects.confetti = [];
  hintPulse = null;
  refreshCounters();
  audio.tick();
}

function advanceFromCard() {
  if (state.phase === 'setComplete') {
    advanceToNextSet(state);
    effects.confetti = [];
    hintPulse = null;
    refreshCounters();
    if (state.phase === 'gameComplete') {
      startConfetti();
      audio.gameComplete();
      setStatus(`All four sets cleared. Final score ${state.score}.`);
    }
  } else if (state.phase === 'gameComplete') {
    beginRun();
  } else if (state.phase === 'timeUp') {
    retryCurrentSet(state);
    effects.ripples = [];
    refreshCounters();
  } else if (state.phase === 'paused') {
    togglePause(state);
  }
}

function inRect(rect, x, y) {
  return x >= rect.x && x <= rect.x + rect.w && y >= rect.y && y <= rect.y + rect.h;
}

function handlePress(x, y) {
  if (state.phase === 'title') {
    if (inRect(LAYOUT.playButton, x, y)) beginRun();
    return;
  }
  if (state.phase === 'playing') {
    if (inRect(LAYOUT.hintButton, x, y)) {
      buyHint();
      return;
    }
    markAt(x, y);
    return;
  }
  if (inRect(cardButtonRect(), x, y)) advanceFromCard();
}

function handleIntent(type, payload = {}) {
  switch (type) {
    case 'unlock':
      audio.unlock();
      break;
    case 'confirm': {
      if (state.phase === 'playing') markAt(payload.x, payload.y);
      else if (state.phase === 'title') beginRun();
      else advanceFromCard();
      break;
    }
    case 'hint':
      if (state.phase === 'playing') buyHint();
      break;
    case 'pause':
      if (state.phase === 'playing' || state.phase === 'paused') togglePause(state);
      break;
    case 'restart':
      if (state.phase === 'playing' || state.phase === 'paused' || state.phase === 'timeUp') {
        retryCurrentSet(state);
        effects.ripples = [];
        hintPulse = null;
        refreshCounters();
      }
      break;
    case 'mute':
      audio.setEnabled(!audio.enabled);
      setStatus(audio.enabled ? 'Sound on' : 'Sound off');
      break;
    case 'press':
      handlePress(payload.x, payload.y);
      break;
    default:
      break;
  }
}

const input = createInput({ canvas, onIntent: handleIntent });

// ---------------------------------------------------------------- update --------------------------

function update(dt) {
  hintClock += dt;
  if (state.phase === 'playing') {
    tickClock(state, dt);
    state.remaining = remainingForCurrentSet(state);
    if (state.phase === 'timeUp') {
      audio.timeUp();
      setStatus(`Time is up in ${currentSetOf().title}. Press R to retry.`);
    }
  }
  if (state.phase !== lastPhase) {
    if (state.phase === 'setComplete') refreshCounters();
    lastPhase = state.phase;
  }
  effects.particles = updateParticles(effects.particles, dt);
  effects.ripples = updateRipples(effects.ripples, dt);
  if (effects.confetti.length > 0) updateConfetti(effects.confetti, dt, LAYOUT.view.height);
  if (hintPulse && hintClock > hintPulse.until) hintPulse = null;
}

// ---------------------------------------------------------------- rendering -----------------------

function applyViewport() {
  ctx.setTransform(1, 0, 0, 1, 0, 0);
  ctx.fillStyle = '#05070c';
  ctx.fillRect(0, 0, canvas.width, canvas.height);
  ctx.setTransform(
    viewport.dpr * viewport.scale,
    0,
    0,
    viewport.dpr * viewport.scale,
    viewport.dpr * viewport.offsetX,
    viewport.dpr * viewport.offsetY,
  );
}

function drawPanels() {
  const rects = panelRects();
  const setIndex = state.setIndex;
  ensurePanel('left', setIndex, state.seed, false);
  ensurePanel('right', setIndex, state.seed, true);
  for (const side of ['left', 'right']) {
    const rect = rects[side];
    ctx.save();
    ctx.beginPath();
    ctx.roundRect
      ? ctx.roundRect(rect.x, rect.y, rect.w, rect.h, 9)
      : ctx.rect(rect.x, rect.y, rect.w, rect.h);
    ctx.clip();
    ctx.drawImage(panelBuffers[side], rect.x, rect.y, rect.w, rect.h);
    // a faint inner shade keeps the plate from looking pasted on
    const shade = ctx.createLinearGradient(0, rect.y, 0, rect.y + rect.h);
    shade.addColorStop(0, 'rgba(4, 7, 12, 0.16)');
    shade.addColorStop(0.18, 'rgba(4, 7, 12, 0)');
    shade.addColorStop(1, 'rgba(4, 7, 12, 0.22)');
    ctx.fillStyle = shade;
    ctx.fillRect(rect.x, rect.y, rect.w, rect.h);
    ctx.restore();
  }
}

/** Gold rings for every found difference, on both panels. */
function drawFoundRings(alpha = 1) {
  const rects = panelRects();
  const differences = differencesForSetIndex(state.setIndex);
  const found = foundIdsForCurrentSet(state);
  for (const difference of differences) {
    if (!found.has(difference.id)) continue;
    for (const side of ['left', 'right']) {
      const rect = rects[side];
      drawFoundMarker(ctx, rect.x + difference.x, rect.y + difference.y, difference.r, 1, alpha);
    }
  }
}

function drawHintOverlay() {
  if (!hintPulse) return;
  const difference = differencesForSetIndex(state.setIndex).find((entry) => entry.id === hintPulse.differenceId);
  if (!difference) return;
  const quadrant = quadrantFor(difference.x, difference.y, PANEL_SIZE.width, PANEL_SIZE.height);
  const centre = quadrantCentre(quadrant, PANEL_SIZE.width, PANEL_SIZE.height);
  const rects = panelRects();
  const time = hintClock;
  for (const side of ['left', 'right']) {
    const rect = rects[side];
    drawHintPulse(ctx, rect.x + centre.x, rect.y + centre.y, 66, time);
  }
}

function drawOverlay() {
  switch (state.phase) {
    case 'paused':
      drawPauseCard(ctx);
      break;
    case 'setComplete':
      drawSetCompleteCard(ctx, state, accuracyForSet(currentSetOf()));
      break;
    case 'gameComplete':
      drawGameCompleteCard(ctx, state, accuracyForRun(state), gradeForScore(state.score));
      break;
    case 'timeUp':
      drawTimeUpCard(ctx, state);
      break;
    default:
      break;
  }
}

function drawLens() {
  const rects = panelRects();
  const lens = lensOverride ?? (input.state.magnifier.active && state.phase === 'playing' ? input.state.magnifier : null);
  if (!lens) return;
  const panel = lens.panel ?? panelAt(lens.x, lens.y);
  if (!panel) return;
  const rect = rects[panel];
  // Keep the glass wholly inside the plate; near an edge it shows the nearest patch rather than a
  // circle sliced off by the frame.
  const margin = 86;
  const centreX = Math.min(rect.x + rect.w - margin, Math.max(rect.x + margin, lens.x));
  const centreY = Math.min(rect.y + rect.h - margin, Math.max(rect.y + margin, lens.y));
  drawMagnifier(ctx, {
    centreX,
    centreY,
    radius: 78,
    zoom: 2,
    source: panelBuffers[panel],
    sourceCentreX: centreX - rect.x,
    sourceCentreY: centreY - rect.y,
    sourceScale: PANEL_SCALE,
  });
}

function render() {
  applyViewport();

  if (state.phase === 'title') {
    drawTitleScreen(ctx, thumbnails);
    drawCrosshairIfVisible();
    if (shotMode) window.__shotReady = true;
    return;
  }

  drawPanels();
  drawFoundRings();
  drawLens();
  drawHintOverlay();
  drawParticles(ctx, effects.particles);
  drawRipples(ctx, effects.ripples);

  drawTopStrip(ctx, state);
  drawTimerBar(ctx, state);
  drawBottomStrip(ctx, state);
  drawPanelFrames(ctx);

  // Confetti falls in front of the play field but never over the HUD strips; it is drawn before the
  // summary card so the card is the last thing on screen.
  if (state.phase === 'setComplete' || state.phase === 'gameComplete') {
    ctx.save();
    ctx.beginPath();
    ctx.rect(0, LAYOUT.panels.top, LAYOUT.view.width, LAYOUT.bottom.y - LAYOUT.panels.top);
    ctx.clip();
    drawConfetti(ctx, effects.confetti);
    ctx.restore();
  }

  // Always the topmost layer: panels -> markers -> summary card, so no ring can cross the card.
  drawOverlay();

  drawCrosshairIfVisible();

  if (shotMode) window.__shotReady = true;
}

function drawCrosshairIfVisible() {
  if (!input.state.crosshair.visible) return;
  if (state.phase !== 'playing') return;
  drawCrosshair(ctx, input.state.crosshair.x, input.state.crosshair.y, hintReady(state));
}

// ---------------------------------------------------------------- shot mode -----------------------

function setupShot() {
  applyShotState(state, shotName);
  refreshCounters();
  const rects = panelRects();
  if (shotName === 'cover') {
    lensOverride = { x: rects.right.x + 120, y: rects.right.y + 232, panel: 'right' };
  } else if (shotName === 'reef') {
    // Centre on the shell mailbox (drawMailbox: bx 330, by 330) so the 2x window shows the shell,
    // flag and the counter parcels instead of the flat teal booth wall.
    lensOverride = { x: rects.left.x + 330, y: rects.left.y + 330, panel: 'left' };
  } else {
    // Defect 2: No magnifier lens in complete phase
    lensOverride = null;
  }

  // Give the effects a moment of their own so the frame is not empty: a few sparks at each ring and,
  // for the cleared set, confetti already on its way down.
  const found = foundIdsForCurrentSet(state);
  for (const difference of differencesForSetIndex(state.setIndex)) {
    if (!found.has(difference.id)) continue;
    for (const side of ['left', 'right']) {
      const rect = rects[side];
      effects.particles.push(...createBurst(rect.x + difference.x, rect.y + difference.y, { count: 8 }));
    }
  }
  for (let i = 0; i < 14; i += 1) effects.particles = updateParticles(effects.particles, 1 / 60);

  if (shotName === 'complete') {
    effects.confetti = createConfetti(170, { seed: 7 + 31 * 3 });
    for (let i = 0; i < 55; i += 1) updateConfetti(effects.confetti, 1 / 60, LAYOUT.view.height);
  }
  render();
}

// ---------------------------------------------------------------- boot -----------------------------

function loop(now) {
  const seconds = now / 1000;
  const dt = lastTime === 0 ? 1 / 60 : Math.min(0.05, seconds - lastTime);
  lastTime = seconds;
  update(dt);
  render();
  requestAnimationFrame(loop);
}

function boot() {
  resize();
  buildThumbnails();
  window.addEventListener('resize', () => {
    resize();
    if (shotMode) render();
  });

  if (shotMode) {
    setupShot();
    return;
  }

  refreshCounters();
  requestAnimationFrame(loop);
}

boot();
