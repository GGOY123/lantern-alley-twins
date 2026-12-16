// Everything the player reads: the top strip (title, the big "4 LEFT" counter, hint button, streak,
// score), the timer bar, the bottom set strip, and the title / pause / summary / retry cards.
// All coordinates are logical pixels on the 1280x720 frame.

import { SET_SPECS } from './differences.js';

export const LAYOUT = {
  view: { width: 1280, height: 720 },
  hud: { height: 88 },
  timer: { x: 28, y: 92, w: 1224, h: 12 },
  panels: { width: 588, height: 512, top: 118, left: 32, right: 660 },
  bottom: { y: 646, height: 74 },
  hintButton: { x: 872, y: 20, w: 128, h: 44 },
  playButton: { x: 530, y: 486, w: 220, h: 56 },
};

export const COLOURS = {
  ink: '#070a10',
  strip: '#0b0f18',
  stripEdge: '#1c2433',
  gold: '#ffcf5a',
  amber: '#ffb347',
  red: '#ff5f56',
  green: '#5fe0a0',
  teal: '#4fd6c8',
  text: '#e8eef8',
  dim: '#8fa2b8',
  faint: '#5c6c80',
};

export const FONT_STACK = '"Inter", "Segoe UI", system-ui, -apple-system, sans-serif';

/** The two panel rectangles in frame coordinates. */
export function panelRects() {
  const { width, height, top, left, right } = LAYOUT.panels;
  return {
    left: { x: left, y: top, w: width, h: height },
    right: { x: right, y: top, w: width, h: height },
  };
}

/** mm:ss for the clock, rounded up so 89.2 seconds reads 1:30. */
export function formatClock(seconds) {
  const total = Math.max(0, Math.ceil(seconds));
  const minutes = Math.floor(total / 60);
  const rest = total % 60;
  return `${minutes}:${String(rest).padStart(2, '0')}`;
}

export function setFont(ctx, size, weight = 800) {
  ctx.font = `${weight} ${size}px ${FONT_STACK}`;
}

/** One line of text with explicit alignment; `baseline` defaults to alphabetic. */
export function drawText(ctx, text, x, y, {
  size = 16,
  weight = 700,
  colour = COLOURS.text,
  align = 'left',
  baseline = 'alphabetic',
  opacity = 1,
} = {}) {
  ctx.save();
  ctx.globalAlpha = opacity;
  setFont(ctx, size, weight);
  ctx.textAlign = align;
  ctx.textBaseline = baseline;
  ctx.fillStyle = colour;
  ctx.fillText(text, x, y);
  ctx.restore();
}

function roundedRectPath(ctx, x, y, w, h, r) {
  const radius = Math.min(r, w / 2, h / 2);
  ctx.beginPath();
  ctx.moveTo(x + radius, y);
  ctx.lineTo(x + w - radius, y);
  ctx.quadraticCurveTo(x + w, y, x + w, y + radius);
  ctx.lineTo(x + w, y + h - radius);
  ctx.quadraticCurveTo(x + w, y + h, x + w - radius, y + h);
  ctx.lineTo(x + radius, y + h);
  ctx.quadraticCurveTo(x, y + h, x, y + h - radius);
  ctx.lineTo(x, y + radius);
  ctx.quadraticCurveTo(x, y, x + radius, y);
  ctx.closePath();
}

function fillRoundRect(ctx, x, y, w, h, r, fill) {
  roundedRectPath(ctx, x, y, w, h, r);
  ctx.fillStyle = fill;
  ctx.fill();
}

function strokeRoundRect(ctx, x, y, w, h, r, stroke, lineWidth = 1) {
  roundedRectPath(ctx, x, y, w, h, r);
  ctx.strokeStyle = stroke;
  ctx.lineWidth = lineWidth;
  ctx.stroke();
}

function alpha(hex, a) {
  const match = /^#([0-9a-f]{2})([0-9a-f]{2})([0-9a-f]{2})$/i.exec(hex);
  if (!match) return hex;
  return `rgba(${parseInt(match[1], 16)}, ${parseInt(match[2], 16)}, ${parseInt(match[3], 16)}, ${a})`;
}

/** A flame for the streak counter: three teardrops, warmer in the middle. */
function drawFlame(ctx, x, y, size, hot) {
  ctx.save();
  ctx.translate(x, y);
  const body = hot ? COLOURS.amber : COLOURS.faint;
  const core = hot ? '#fff2c0' : '#7a889c';
  ctx.beginPath();
  ctx.moveTo(0, size);
  ctx.bezierCurveTo(-size * 0.95, size * 0.3, -size * 0.25, -size * 0.1, 0, -size);
  ctx.bezierCurveTo(size * 0.25, -size * 0.1, size * 0.95, size * 0.3, 0, size);
  ctx.closePath();
  ctx.fillStyle = body;
  ctx.fill();
  ctx.beginPath();
  ctx.moveTo(0, size * 0.72);
  ctx.bezierCurveTo(-size * 0.42, size * 0.24, -size * 0.1, 0, 0, -size * 0.38);
  ctx.bezierCurveTo(size * 0.1, 0, size * 0.42, size * 0.24, 0, size * 0.72);
  ctx.closePath();
  ctx.fillStyle = core;
  ctx.globalAlpha = hot ? 0.95 : 0.5;
  ctx.fill();
  ctx.restore();
}

/** The huge remaining counter: the one thing that must read at thumbnail size. */
export function drawCounter(ctx, remaining) {
  const big = remaining <= 3;
  // "4 LEFT" laid out as one centred group so the two-line pair stays readable
  setFont(ctx, 54, 900);
  const numberWidth = ctx.measureText(String(remaining)).width;
  setFont(ctx, 22, 800);
  const labelWidth = ctx.measureText('LEFT').width;
  const gap = 10;
  const startX = 640 - (numberWidth + gap + labelWidth) / 2;
  drawText(ctx, `${remaining}`, startX, 58, {
    size: 54,
    weight: 900,
    colour: big ? COLOURS.gold : COLOURS.text,
    align: 'left',
  });
  drawText(ctx, 'LEFT', startX + numberWidth + gap, 54, {
    size: 22,
    weight: 800,
    colour: big ? COLOURS.gold : COLOURS.dim,
    align: 'left',
  });
}

/** Hint button with its cooldown sweep and the seconds left before it is ready again. */
export function drawHintButton(ctx, state) {
  const { x, y, w, h } = LAYOUT.hintButton;
  const ready = state.hintCooldown <= 0;
  fillRoundRect(ctx, x, y, w, h, 10, ready ? '#1d2a3a' : '#141b26');
  strokeRoundRect(ctx, x, y, w, h, 10, ready ? COLOURS.teal : '#2a3546', ready ? 2 : 1.4);
  if (!ready) {
    // sweep: the dark wedge shrinks as the cooldown runs out
    ctx.save();
    roundedRectPath(ctx, x, y, w, h, 10);
    ctx.clip();
    ctx.fillStyle = 'rgba(7, 10, 16, 0.62)';
    ctx.fillRect(x, y, w, h);
    const fraction = Math.max(0, Math.min(1, state.hintCooldown / 20));
    ctx.beginPath();
    ctx.moveTo(x + w / 2, y + h / 2);
    ctx.arc(x + w / 2, y + h / 2, w, -Math.PI / 2, -Math.PI / 2 + fraction * Math.PI * 2);
    ctx.closePath();
    ctx.fillStyle = alpha(COLOURS.teal, 0.22);
    ctx.fill();
    ctx.restore();
  }
  drawText(ctx, 'HINT', x + 18, y + 27, {
    size: 17,
    weight: 900,
    colour: ready ? COLOURS.text : COLOURS.faint,
  });
  if (ready) {
    drawText(ctx, 'H', x + w - 20, y + 27, { size: 14, weight: 800, colour: COLOURS.teal, align: 'right' });
    drawText(ctx, 'READY', x + 18, y + 39, { size: 9, weight: 700, colour: COLOURS.teal });
  } else {
    drawText(ctx, `${Math.ceil(state.hintCooldown)}s`, x + w - 18, y + 28, {
      size: 15,
      weight: 800,
      colour: COLOURS.faint,
      align: 'right',
    });
    drawText(ctx, 'COOLDOWN', x + 18, y + 39, { size: 9, weight: 700, colour: COLOURS.faint });
  }
}

/** Streak flame and multiplier. */
export function drawStreak(ctx, streak) {
  const hot = streak >= 2;
  drawFlame(ctx, 1022, 30, 12, hot);
  drawText(ctx, `x${streak}`, 1044, 46, {
    size: 24,
    weight: 900,
    colour: hot ? COLOURS.amber : COLOURS.faint,
  });
  drawText(ctx, 'STREAK', 1044, 62, { size: 9, weight: 700, colour: COLOURS.faint });
}

/** Score, right aligned to the frame edge with breathing room. */
export function drawScore(ctx, score) {
  drawText(ctx, 'SCORE', 1252, 30, { size: 10, weight: 800, colour: COLOURS.faint, align: 'right' });
  drawText(ctx, score.toLocaleString('en-US'), 1252, 60, {
    size: 26,
    weight: 900,
    colour: COLOURS.gold,
    align: 'right',
  });
}

/** The top strip: backdrop, title, counter, hint, streak, score, clock readout. */
export function drawTopStrip(ctx, state) {
  ctx.save();
  const gradient = ctx.createLinearGradient(0, 0, 0, LAYOUT.hud.height);
  gradient.addColorStop(0, '#101622');
  gradient.addColorStop(1, '#0a0e16');
  ctx.fillStyle = gradient;
  ctx.fillRect(0, 0, 1280, LAYOUT.hud.height);
  ctx.fillStyle = COLOURS.stripEdge;
  ctx.fillRect(0, LAYOUT.hud.height - 1, 1280, 1);
  ctx.restore();

  drawText(ctx, 'LANTERN ALLEY TWINS', 28, 34, { size: 17, weight: 900, colour: COLOURS.gold });
  const setState = state.sets[state.setIndex];
  drawText(ctx, `SET ${state.setIndex + 1} · ${setState.title.toUpperCase()}`, 28, 55, {
    size: 11,
    weight: 700,
    colour: COLOURS.dim,
  });

  const remaining = state.remaining ?? 0;
  drawCounter(ctx, remaining);
  drawHintButton(ctx, state);
  drawStreak(ctx, state.streak);
  drawScore(ctx, state.score);
  drawText(ctx, `${formatClock(setState.timeLeft)} LEFT`, 1252, 80, {
    size: 11,
    weight: 700,
    colour: setState.timeLeft <= 20 ? COLOURS.red : COLOURS.faint,
    align: 'right',
  });
}

/** Timer bar: green above a minute, amber under it, red under twenty seconds. */
export function drawTimerBar(ctx, state) {
  const setState = state.sets[state.setIndex];
  const { x, y, w, h } = LAYOUT.timer;
  const ratio = Math.max(0, Math.min(1, setState.timeLeft / setState.seconds));
  fillRoundRect(ctx, x, y, w, h, h / 2, '#141a26');
  strokeRoundRect(ctx, x, y, w, h, h / 2, '#202a3a', 1);
  const colour = setState.timeLeft <= 20 ? COLOURS.red : setState.timeLeft <= 60 ? COLOURS.amber : COLOURS.green;
  if (ratio > 0.004) {
    ctx.save();
    roundedRectPath(ctx, x, y, Math.max(h, w * ratio), h, h / 2);
    const gradient = ctx.createLinearGradient(x, y, x + w * ratio, y);
    gradient.addColorStop(0, alpha(colour, 0.75));
    gradient.addColorStop(1, colour);
    ctx.fillStyle = gradient;
    ctx.fill();
    ctx.restore();
  }
  // tick marks every quarter
  for (let i = 1; i < 4; i += 1) {
    ctx.fillStyle = 'rgba(7, 10, 16, 0.6)';
    ctx.fillRect(x + (w * i) / 4, y, 1.5, h);
  }
}

/** The bottom strip: four set pips with names and progress, plus the penalty note. */
export function drawBottomStrip(ctx, state) {
  const { y, height } = LAYOUT.bottom;
  ctx.save();
  ctx.fillStyle = COLOURS.strip;
  ctx.fillRect(0, y, 1280, height);
  ctx.fillStyle = COLOURS.stripEdge;
  ctx.fillRect(0, y, 1280, 1);
  ctx.restore();

  const startX = 32;
  const step = 176;
  SET_SPECS.forEach((spec, index) => {
    const x = startX + index * step;
    const done = index < state.setIndex;
    const active = index === state.setIndex;
    const setState = state.sets[index];
    const found = setState.found.length;
    const colour = done ? COLOURS.green : active ? COLOURS.gold : COLOURS.faint;
    // pip
    ctx.beginPath();
    ctx.arc(x + 6, y + 30, 7, 0, Math.PI * 2);
    ctx.fillStyle = done ? COLOURS.green : 'transparent';
    if (done) ctx.fill();
    ctx.strokeStyle = colour;
    ctx.lineWidth = 2;
    ctx.stroke();
    if (active) {
      ctx.beginPath();
      ctx.arc(x + 6, y + 30, 12, 0, Math.PI * 2);
      ctx.strokeStyle = alpha(COLOURS.gold, 0.4);
      ctx.lineWidth = 1.4;
      ctx.stroke();
    }
    drawText(ctx, spec.title, x + 22, y + 27, {
      size: 13,
      weight: active ? 800 : 600,
      colour: active ? COLOURS.text : done ? COLOURS.text : COLOURS.faint,
    });
    drawText(ctx, `${found}/${spec.differences.length}${done ? ' · CLEARED' : ''}`, x + 22, y + 43, {
      size: 10,
      weight: 700,
      colour: done ? COLOURS.green : active ? COLOURS.dim : COLOURS.faint,
    });
  });

  // penalty note, in its own column so it never runs into the set names
  const px = 806;
  drawText(ctx, '-5s', px, y + 28, { size: 16, weight: 900, colour: COLOURS.red, align: 'right' });
  drawText(ctx, 'WRONG CLICK', px, y + 44, { size: 9, weight: 800, colour: COLOURS.faint, align: 'right' });
  // control reminder, stacked in the right-hand column
  drawText(ctx, 'CLICK EITHER PANEL · ARROWS/WASD MOVE', 1252, y + 24, {
    size: 9,
    weight: 700,
    colour: COLOURS.faint,
    align: 'right',
  });
  drawText(ctx, 'ENTER MARK · H HINT · P PAUSE · R RESTART', 1252, y + 40, {
    size: 9,
    weight: 700,
    colour: COLOURS.faint,
    align: 'right',
  });
}

/** Frame around each picture with corner ticks, so the two panels read as a pair of plates. */
export function drawPanelFrames(ctx) {
  const rects = panelRects();
  for (const side of ['left', 'right']) {
    const rect = rects[side];
    strokeRoundRect(ctx, rect.x - 1.5, rect.y - 1.5, rect.w + 3, rect.h + 3, 10, '#232c3c', 2);
    strokeRoundRect(ctx, rect.x, rect.y, rect.w, rect.h, 9, '#0c1119', 1);
    ctx.save();
    ctx.strokeStyle = alpha(COLOURS.gold, 0.5);
    ctx.lineWidth = 2;
    const tick = 14;
    const corners = [
      [rect.x + 1, rect.y + 1, 1, 1],
      [rect.x + rect.w - 1, rect.y + 1, -1, 1],
      [rect.x + 1, rect.y + rect.h - 1, 1, -1],
      [rect.x + rect.w - 1, rect.y + rect.h - 1, -1, -1],
    ];
    for (const [cx, cy, sx, sy] of corners) {
      ctx.beginPath();
      ctx.moveTo(cx, cy + sy * tick);
      ctx.lineTo(cx, cy);
      ctx.lineTo(cx + sx * tick, cy);
      ctx.stroke();
    }
    ctx.restore();
  }
}

/** A generic button; `hot` brightens it. Returns nothing, the hit rectangle is the caller's. */
export function drawButton(ctx, rect, label, { hot = false, sublabel = null, colour = COLOURS.gold } = {}) {
  fillRoundRect(ctx, rect.x, rect.y, rect.w, rect.h, 12, hot ? '#26364a' : '#1a2331');
  strokeRoundRect(ctx, rect.x, rect.y, rect.w, rect.h, 12, hot ? colour : '#33415a', hot ? 2.2 : 1.6);
  drawText(ctx, label, rect.x + rect.w / 2, rect.y + rect.h / 2 + (sublabel ? -2 : 8), {
    size: 20,
    weight: 900,
    colour: hot ? colour : COLOURS.text,
    align: 'center',
  });
  if (sublabel) {
    drawText(ctx, sublabel, rect.x + rect.w / 2, rect.y + rect.h - 12, {
      size: 10,
      weight: 700,
      colour: COLOURS.dim,
      align: 'center',
    });
  }
}

/** Full-frame scrim behind an overlay card. */
export function drawScrim(ctx, opacity = 0.55) {
  ctx.save();
  ctx.fillStyle = `rgba(4, 6, 10, ${opacity})`;
  ctx.fillRect(0, 0, 1280, 720);
  ctx.restore();
}

/** Card geometry for the current phase, so clicks and drawing agree. */
export function cardRect() {
  return { x: 356, y: 214, w: 568, h: 316 };
}

export function cardButtonRect() {
  const card = cardRect();
  return { x: card.x + card.w / 2 - 150, y: card.y + card.h - 74, w: 300, h: 52 };
}

function drawCardFrame(ctx) {
  const card = cardRect();
  fillRoundRect(ctx, card.x, card.y, card.w, card.h, 18, '#0c111a');
  strokeRoundRect(ctx, card.x, card.y, card.w, card.h, 18, '#2b3a50', 2);
  strokeRoundRect(ctx, card.x + 6, card.y + 6, card.w - 12, card.h - 12, 14, alpha(COLOURS.gold, 0.18), 1);
  return card;
}

/** Pause card. */
export function drawPauseCard(ctx) {
  drawScrim(ctx, 0.5);
  const card = drawCardFrame(ctx);
  drawText(ctx, 'PAUSED', card.x + card.w / 2, card.y + 86, {
    size: 44,
    weight: 900,
    colour: COLOURS.text,
    align: 'center',
  });
  drawText(ctx, 'The clock is stopped. Take your time.', card.x + card.w / 2, card.y + 122, {
    size: 14,
    weight: 600,
    colour: COLOURS.dim,
    align: 'center',
  });
  drawText(ctx, 'P or Esc to resume', card.x + card.w / 2, card.y + 158, {
    size: 13,
    weight: 700,
    colour: COLOURS.faint,
    align: 'center',
  });
  drawButton(ctx, cardButtonRect(), 'RESUME', { hot: true, sublabel: 'P' });
}

/** Set-complete summary: time left, accuracy, score, then on to the next picture. */
export function drawSetCompleteCard(ctx, state, accuracy) {
  const card = drawCardFrame(ctx);
  const setState = state.sets[state.setIndex];
  drawText(ctx, `SET ${state.setIndex + 1} CLEARED`, card.x + card.w / 2, card.y + 62, {
    size: 30,
    weight: 900,
    colour: COLOURS.gold,
    align: 'center',
  });
  drawText(ctx, setState.title.toUpperCase(), card.x + card.w / 2, card.y + 86, {
    size: 12,
    weight: 800,
    colour: COLOURS.dim,
    align: 'center',
  });
  const rows = [
    ['TIME LEFT', formatClock(setState.timeLeft)],
    ['ACCURACY', `${Math.round(accuracy * 100)}%`],
    ['SCORE', state.score.toLocaleString('en-US')],
  ];
  rows.forEach(([label, value], index) => {
    const y = card.y + 132 + index * 40;
    drawText(ctx, label, card.x + 64, y, { size: 11, weight: 800, colour: COLOURS.faint });
    drawText(ctx, value, card.x + card.w - 64, y, {
      size: 22,
      weight: 900,
      colour: index === 2 ? COLOURS.gold : COLOURS.text,
      align: 'right',
    });
    ctx.fillStyle = 'rgba(43, 58, 80, 0.6)';
    ctx.fillRect(card.x + 64, y + 12, card.w - 128, 1);
  });
  const last = state.setIndex >= SET_SPECS.length - 1;
  drawButton(ctx, cardButtonRect(), last ? 'SEE RESULTS' : 'NEXT PICTURE', {
    hot: true,
    sublabel: last ? 'Enter' : 'Enter or click',
  });
}

/** Final card after set four: total score, grade, accuracy. */
export function drawGameCompleteCard(ctx, state, accuracy, grade) {
  drawScrim(ctx, 0.5);
  const card = drawCardFrame(ctx);
  drawText(ctx, 'ALL FOUR SETS CLEARED', card.x + card.w / 2, card.y + 56, {
    size: 26,
    weight: 900,
    colour: COLOURS.gold,
    align: 'center',
  });
  drawText(ctx, 'GRADE', card.x + card.w / 2 - 120, card.y + 106, {
    size: 11,
    weight: 800,
    colour: COLOURS.faint,
    align: 'center',
  });
  drawText(ctx, grade, card.x + card.w / 2 - 120, card.y + 166, {
    size: 64,
    weight: 900,
    colour: COLOURS.gold,
    align: 'center',
  });
  drawText(ctx, 'TOTAL SCORE', card.x + card.w / 2 + 96, card.y + 106, {
    size: 11,
    weight: 800,
    colour: COLOURS.faint,
    align: 'center',
  });
  drawText(ctx, state.score.toLocaleString('en-US'), card.x + card.w / 2 + 96, card.y + 148, {
    size: 34,
    weight: 900,
    colour: COLOURS.text,
    align: 'center',
  });
  drawText(ctx, `ACCURACY ${Math.round(accuracy * 100)}%  ·  BEST STREAK x${state.bestStreak}`, card.x + card.w / 2, card.y + 196, {
    size: 13,
    weight: 700,
    colour: COLOURS.dim,
    align: 'center',
  });
  drawButton(ctx, cardButtonRect(), 'PLAY AGAIN', { hot: true, sublabel: 'Enter or click' });
}

/** Out-of-time card for the live set. */
export function drawTimeUpCard(ctx, state) {
  drawScrim(ctx, 0.5);
  const card = drawCardFrame(ctx);
  drawText(ctx, "TIME'S UP", card.x + card.w / 2, card.y + 88, {
    size: 42,
    weight: 900,
    colour: COLOURS.red,
    align: 'center',
  });
  const setState = state.sets[state.setIndex];
  drawText(ctx, `${setState.found.length} of ${setState.found.length + (state.remaining ?? 0)} found in ${setState.title}`, card.x + card.w / 2, card.y + 124, {
    size: 14,
    weight: 600,
    colour: COLOURS.dim,
    align: 'center',
  });
  drawText(ctx, 'The same picture comes back when you retry.', card.x + card.w / 2, card.y + 156, {
    size: 12,
    weight: 600,
    colour: COLOURS.faint,
    align: 'center',
  });
  drawButton(ctx, cardButtonRect(), 'RETRY SET', { hot: true, sublabel: 'R or click' });
}

/** Title screen: name, the four pictures as thumbnails, play button and the how-to lines. */
export function drawTitleScreen(ctx, thumbnails) {
  const gradient = ctx.createLinearGradient(0, 0, 0, 720);
  gradient.addColorStop(0, '#0a1122');
  gradient.addColorStop(0.55, '#0b0f18');
  gradient.addColorStop(1, '#070a10');
  ctx.fillStyle = gradient;
  ctx.fillRect(0, 0, 1280, 720);

  // soft coloured wash behind the title
  const wash = ctx.createRadialGradient(640, 120, 40, 640, 160, 520);
  wash.addColorStop(0, 'rgba(255, 179, 71, 0.16)');
  wash.addColorStop(1, 'rgba(255, 179, 71, 0)');
  ctx.fillStyle = wash;
  ctx.fillRect(0, 0, 1280, 400);

  drawText(ctx, 'LANTERN ALLEY TWINS', 640, 132, {
    size: 58,
    weight: 900,
    colour: COLOURS.gold,
    align: 'center',
  });
  drawText(ctx, 'A spot-the-difference picture hunt in four illustrated sets', 640, 170, {
    size: 17,
    weight: 600,
    colour: COLOURS.dim,
    align: 'center',
  });

  const thumbW = 264;
  const thumbH = 198;
  const gap = 24;
  const startX = (1280 - (thumbW * 4 + gap * 3)) / 2;
  thumbnails.forEach((thumbnail, index) => {
    const x = startX + index * (thumbW + gap);
    const y = 206;
    ctx.save();
    roundedRectPath(ctx, x, y, thumbW, thumbH, 10);
    ctx.clip();
    if (thumbnail) ctx.drawImage(thumbnail, x, y, thumbW, thumbH);
    ctx.restore();
    strokeRoundRect(ctx, x, y, thumbW, thumbH, 10, '#2b3a50', 2);
    drawText(ctx, `${index + 1} · ${SET_SPECS[index].title}`, x + thumbW / 2, y + thumbH + 24, {
      size: 13,
      weight: 800,
      colour: COLOURS.text,
      align: 'center',
    });
    drawText(ctx, `${SET_SPECS[index].differences.length} differences · ${formatClock(SET_SPECS[index].seconds)}`, x + thumbW / 2, y + thumbH + 42, {
      size: 10,
      weight: 600,
      colour: COLOURS.faint,
      align: 'center',
    });
  });

  drawButton(ctx, LAYOUT.playButton, 'PLAY', { hot: true, sublabel: 'Enter or click' });
  drawText(ctx, 'Click a difference on either panel · H buys a hint · P pauses', 640, 578, {
    size: 14,
    weight: 700,
    colour: COLOURS.text,
    align: 'center',
  });
  drawText(ctx, 'Arrow keys or WASD move the crosshair, Enter marks it, R restarts the set', 640, 600, {
    size: 12,
    weight: 600,
    colour: COLOURS.faint,
    align: 'center',
  });
  drawText(ctx, '40 differences across four sets · built for make.fun', 640, 690, {
    size: 11,
    weight: 700,
    colour: COLOURS.faint,
    align: 'center',
  });
}
