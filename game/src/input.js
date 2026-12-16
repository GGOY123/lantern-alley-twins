// Input: pointer position and clicks, the always-on magnifier lens, arrow-key crosshair movement and
// the shortcut keys. The module keeps the raw "where is the hand" state and reports intents through
// one callback; the game decides what each intent means.

import { panelRects } from './hud.js';

const CROSSHAIR_STEP = 14;

/** Which panel a logical point falls in, or null. */
export function panelAt(x, y) {
  const rects = panelRects();
  for (const side of ['left', 'right']) {
    const rect = rects[side];
    if (x >= rect.x && x <= rect.x + rect.w && y >= rect.y && y <= rect.y + rect.h) return side;
  }
  return null;
}

/** Converts a point inside a panel to panel-local coordinates. */
export function toPanelSpace(x, y, side) {
  const rect = panelRects()[side];
  return { x: x - rect.x, y: y - rect.y };
}

export function createInput({ canvas, onIntent }) {
  const state = {
    pointer: { x: 640, y: 360, inside: false },
    crosshair: { x: 640, y: 360, visible: false },
    magnifier: { active: false, x: 640, y: 360, panel: null },
  };
  let viewport = { scale: 1, offsetX: 0, offsetY: 0 };

  /** Refreshes the letterbox transform after a resize. */
  function setViewport(next) {
    viewport = next;
  }

  function toLogical(clientX, clientY) {
    const rect = canvas.getBoundingClientRect();
    return {
      x: (clientX - rect.left - viewport.offsetX) / viewport.scale,
      y: (clientY - rect.top - viewport.offsetY) / viewport.scale,
    };
  }

  function updatePointer(x, y) {
    state.pointer.x = x;
    state.pointer.y = y;
    const panel = panelAt(x, y);
    state.pointer.inside = panel !== null;
    state.magnifier.active = panel !== null;
    state.magnifier.panel = panel;
    state.magnifier.x = x;
    state.magnifier.y = y;
    if (panel) state.crosshair.visible = false;
  }

  function onPointerMove(event) {
    const point = toLogical(event.clientX, event.clientY);
    updatePointer(point.x, point.y);
  }

  function onPointerDown(event) {
    if (event.button !== undefined && event.button > 0) return;
    const point = toLogical(event.clientX, event.clientY);
    updatePointer(point.x, point.y);
    onIntent('unlock', point);
    // One press intent: the game decides whether that spot means a mark, the hint button, the play
    // button or a card button. Without that split a click on a summary card would also count as a
    // mark on the panel underneath it.
    onIntent('press', point);
  }

  function onPointerLeave() {
    state.magnifier.active = false;
    state.pointer.inside = false;
  }

  function moveCrosshair(dx, dy) {
    state.crosshair.x = Math.max(0, Math.min(1280, state.crosshair.x + dx));
    state.crosshair.y = Math.max(0, Math.min(720, state.crosshair.y + dy));
    state.crosshair.visible = true;
    const panel = panelAt(state.crosshair.x, state.crosshair.y);
    state.magnifier.active = panel !== null;
    state.magnifier.panel = panel;
    state.magnifier.x = state.crosshair.x;
    state.magnifier.y = state.crosshair.y;
  }

  function onKeyDown(event) {
    const key = event.key;
    const repeat = event.repeat;
    const handled = [
      'ArrowLeft', 'ArrowRight', 'ArrowUp', 'ArrowDown', ' ', 'Enter', 'h', 'H', 'p', 'P', 'r', 'R', 'Escape', 'm', 'M',
    ].includes(key);
    if (handled) event.preventDefault();
    if (key === 'ArrowLeft' || key === 'a' || key === 'A') moveCrosshair(-CROSSHAIR_STEP, 0);
    else if (key === 'ArrowRight' || key === 'd' || key === 'D') moveCrosshair(CROSSHAIR_STEP, 0);
    else if (key === 'ArrowUp' || key === 'w' || key === 'W') moveCrosshair(0, -CROSSHAIR_STEP);
    else if (key === 'ArrowDown' || key === 's' || key === 'S') moveCrosshair(0, CROSSHAIR_STEP);
    else if (key === ' ' || key === 'Enter') {
      onIntent('unlock', { x: state.crosshair.x, y: state.crosshair.y });
      if (!repeat) onIntent('confirm', { x: state.crosshair.x, y: state.crosshair.y });
    } else if (key === 'h' || key === 'H') onIntent('hint', { x: state.pointer.x, y: state.pointer.y });
    else if (key === 'p' || key === 'P' || key === 'Escape') onIntent('pause');
    else if (key === 'r' || key === 'R') onIntent('restart');
    else if (key === 'm' || key === 'M') onIntent('mute');
    else if (!handled) return;
    onIntent('focused', { keyboard: true });
  }

  canvas.addEventListener('pointermove', onPointerMove);
  canvas.addEventListener('pointerdown', onPointerDown);
  canvas.addEventListener('pointerleave', onPointerLeave);
  window.addEventListener('keydown', onKeyDown);

  return {
    state,
    setViewport,
    toLogical,
    dispose() {
      canvas.removeEventListener('pointermove', onPointerMove);
      canvas.removeEventListener('pointerdown', onPointerDown);
      canvas.removeEventListener('pointerleave', onPointerLeave);
      window.removeEventListener('keydown', onKeyDown);
    },
  };
}
