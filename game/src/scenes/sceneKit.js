// Shared drawing helpers for the four illustrations: geometry, light, texture and the small motifs
// (lanterns, runes, steam, bubbles, fish, pines, snow) that all four scenes reuse. Everything here
// paints into a canvas 2D context in panel-local coordinates; nothing here reads the DOM or the clock.

export const TAU = Math.PI * 2;

export function clamp(value, min, max) {
  return value < min ? min : value > max ? max : value;
}

export function lerp(from, to, amount) {
  return from + (to - from) * amount;
}

/** '#rrggbb' (or '#rgb') plus an alpha, as an rgba() string. Unknown input is passed through. */
export function alpha(hex, a) {
  const short = /^#([0-9a-f])([0-9a-f])([0-9a-f])$/i.exec(hex);
  const long = /^#([0-9a-f]{2})([0-9a-f]{2})([0-9a-f]{2})$/i.exec(hex);
  if (short) {
    const [r, g, b] = [short[1], short[2], short[3]].map((part) => parseInt(part + part, 16));
    return `rgba(${r}, ${g}, ${b}, ${a})`;
  }
  if (long) {
    const [r, g, b] = [long[1], long[2], long[3]].map((part) => parseInt(part, 16));
    return `rgba(${r}, ${g}, ${b}, ${a})`;
  }
  return hex;
}

export function roundedRectPath(ctx, x, y, w, h, r) {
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

export function fillRounded(ctx, x, y, w, h, r, fill) {
  roundedRectPath(ctx, x, y, w, h, r);
  if (fill) {
    ctx.fillStyle = fill;
    ctx.fill();
  }
}

export function strokeRounded(ctx, x, y, w, h, r, stroke, lineWidth = 1) {
  roundedRectPath(ctx, x, y, w, h, r);
  ctx.strokeStyle = stroke;
  ctx.lineWidth = lineWidth;
  ctx.stroke();
}

export function polygon(ctx, points, fill, stroke = null, lineWidth = 1) {
  if (points.length === 0) return;
  ctx.beginPath();
  ctx.moveTo(points[0][0], points[0][1]);
  for (let i = 1; i < points.length; i += 1) ctx.lineTo(points[i][0], points[i][1]);
  ctx.closePath();
  if (fill) {
    ctx.fillStyle = fill;
    ctx.fill();
  }
  if (stroke) {
    ctx.strokeStyle = stroke;
    ctx.lineWidth = lineWidth;
    ctx.stroke();
  }
}

export function disc(ctx, x, y, r, fill, stroke = null, lineWidth = 1) {
  ctx.beginPath();
  ctx.arc(x, y, Math.max(0.2, r), 0, TAU);
  if (fill) {
    ctx.fillStyle = fill;
    ctx.fill();
  }
  if (stroke) {
    ctx.strokeStyle = stroke;
    ctx.lineWidth = lineWidth;
    ctx.stroke();
  }
}

export function ellipse(ctx, x, y, rx, ry, fill, rotation = 0) {
  ctx.beginPath();
  ctx.ellipse(x, y, Math.max(0.2, rx), Math.max(0.2, ry), rotation, 0, TAU);
  if (fill) {
    ctx.fillStyle = fill;
    ctx.fill();
  }
}

export function ring(ctx, x, y, r, stroke, lineWidth = 2) {
  ctx.beginPath();
  ctx.arc(x, y, Math.max(0.2, r), 0, TAU);
  ctx.strokeStyle = stroke;
  ctx.lineWidth = lineWidth;
  ctx.stroke();
}

export function line(ctx, x1, y1, x2, y2, stroke, lineWidth = 1, dash = null) {
  ctx.beginPath();
  ctx.moveTo(x1, y1);
  ctx.lineTo(x2, y2);
  ctx.strokeStyle = stroke;
  ctx.lineWidth = lineWidth;
  if (dash) ctx.setLineDash(dash);
  ctx.stroke();
  if (dash) ctx.setLineDash([]);
}

/** Vertical gradient fill over a rectangle; stops are [offset, colour] pairs. */
export function verticalGradient(ctx, x, y, w, h, stops) {
  const gradient = ctx.createLinearGradient(x, y, x, y + h);
  for (const [offset, colour] of stops) gradient.addColorStop(offset, colour);
  ctx.fillStyle = gradient;
  ctx.fillRect(x, y, w, h);
  return gradient;
}

/** Horizontal gradient fill over a rectangle; stops are [offset, colour] pairs. */
export function horizontalGradient(ctx, x, y, w, h, stops) {
  const gradient = ctx.createLinearGradient(x, y, x + w, y);
  for (const [offset, colour] of stops) gradient.addColorStop(offset, colour);
  ctx.fillStyle = gradient;
  ctx.fillRect(x, y, w, h);
  return gradient;
}

/** A round pool of light: bright centre fading to nothing at `r`. */
export function radialGlow(ctx, x, y, r, inner, outer) {
  const gradient = ctx.createRadialGradient(x, y, 0, x, y, Math.max(1, r));
  gradient.addColorStop(0, inner);
  gradient.addColorStop(1, outer);
  ctx.fillStyle = gradient;
  ctx.beginPath();
  ctx.arc(x, y, r, 0, TAU);
  ctx.fill();
}

/** Contact shadow under a prop. */
export function contactShadow(ctx, x, y, rx, ry, strength = 0.35) {
  ctx.save();
  ctx.globalAlpha = strength;
  ellipse(ctx, x, y, rx, ry, '#000000');
  ctx.restore();
}

/** A band of tiny dots: the cheapest way to make a flat area feel painted. */
export function speckle(ctx, rng, { x, y, w, h, count = 60, colour = '#ffffff', size = 1.4, alpha: opacity = 0.18 }) {
  ctx.save();
  ctx.globalAlpha = opacity;
  ctx.fillStyle = colour;
  for (let i = 0; i < count; i += 1) {
    const px = x + rng.float(0, w);
    const py = y + rng.float(0, h);
    const pr = rng.float(size * 0.4, size);
    ctx.beginPath();
    ctx.arc(px, py, pr, 0, TAU);
    ctx.fill();
  }
  ctx.restore();
}

/** Scattered stars of varying brightness. */
export function starField(ctx, rng, { x, y, w, h, count = 90, colour = '#ffffff', maxRadius = 1.7 }) {
  for (let i = 0; i < count; i += 1) {
    const px = x + rng.float(0, w);
    const py = y + rng.float(0, h);
    const radius = rng.float(0.4, maxRadius);
    ctx.save();
    ctx.globalAlpha = rng.float(0.25, 0.95);
    ctx.fillStyle = colour;
    ctx.beginPath();
    ctx.arc(px, py, radius, 0, TAU);
    ctx.fill();
    ctx.restore();
  }
}

/** A four-point twinkle. */
export function sparkle(ctx, x, y, size, colour) {
  ctx.save();
  ctx.fillStyle = colour;
  ctx.beginPath();
  ctx.moveTo(x, y - size);
  ctx.quadraticCurveTo(x + size * 0.18, y - size * 0.18, x + size, y);
  ctx.quadraticCurveTo(x + size * 0.18, y + size * 0.18, x, y + size);
  ctx.quadraticCurveTo(x - size * 0.18, y + size * 0.18, x - size, y);
  ctx.quadraticCurveTo(x - size * 0.18, y - size * 0.18, x, y - size);
  ctx.fill();
  ctx.restore();
}

/** Darkens the four edges of a panel so the picture reads as a painted plate, not a flat rectangle. */
export function vignette(ctx, w, h, strength = 0.55) {
  const gradient = ctx.createRadialGradient(w / 2, h * 0.48, Math.min(w, h) * 0.28, w / 2, h / 2, Math.max(w, h) * 0.72);
  gradient.addColorStop(0, 'rgba(0,0,0,0)');
  gradient.addColorStop(1, `rgba(0,0,0,${strength})`);
  ctx.fillStyle = gradient;
  ctx.fillRect(0, 0, w, h);
}

// ---------------------------------------------------------------- runes: the sign "glyphs" --------
// Signs in these pictures use invented letters drawn as line work, never a font, so the mirrored-glyph
// differences are exact mirrors and the art looks the same on every machine.

const RUNES = [
  [[-0.5, -0.9], [-0.5, 0.9]], // 0 stem
  [[-0.5, -0.9], [0.5, -0.9], [0.5, 0.9]], // 1 bracket
  [[-0.5, 0.9], [0, -0.9], [0.5, 0.9]], // 2 peak
  [[-0.5, -0.9], [0.5, -0.9], [-0.5, 0.2], [0.5, 0.2]], // 3 folded band
  [[-0.5, -0.9], [0.5, 0], [-0.5, 0.9]], // 4 chevron
  [[-0.5, 0.9], [-0.5, -0.2], [0.5, -0.2], [0.5, 0.9]], // 5 cup
  [[0, -0.9], [0, 0.9], [-0.5, 0.1], [0.5, 0.1]], // 6 post and crossbar
  [[-0.5, -0.6], [0.5, -0.6], [-0.5, 0.4], [0.5, 0.4], [0, -0.9], [0, 0.9]], // 7 lattice
];

export const RUNE_COUNT = RUNES.length;

/** Draws rune `index` centred at (x, y) at `size` tall. `mirrored` flips it horizontally. */
export function drawRune(ctx, index, x, y, size, colour, { lineWidth = 2, mirrored = false, alpha: opacity = 1 } = {}) {
  const points = RUNES[((index % RUNES.length) + RUNES.length) % RUNES.length];
  ctx.save();
  ctx.globalAlpha = opacity;
  ctx.translate(x, y);
  ctx.scale(mirrored ? -1 : 1, 1);
  ctx.strokeStyle = colour;
  ctx.lineWidth = lineWidth;
  ctx.lineCap = 'round';
  ctx.lineJoin = 'round';
  ctx.beginPath();
  for (const [px, py] of points) {
    ctx.lineTo(px * size * 0.5, py * size * 0.5);
  }
  ctx.stroke();
  ctx.restore();
}

/** A row of runes inside a sign board, centred on (x, y). */
export function drawRuneWord(ctx, word, x, y, size, colour, options = {}) {
  const gap = size * 0.78;
  const start = x - ((word.length - 1) * gap) / 2;
  for (let i = 0; i < word.length; i += 1) {
    drawRune(ctx, word[i], start + i * gap, y, size, colour, options);
  }
}

// ------------------------------------------------------------------- motifs ----------------------

/**
 * A paper lantern: body, ribs, cap and cord. `lit` adds the warm halo; `colour` the body. Used for the
 * alley lanterns and (with different colours) as a village lamp shade.
 */
export function drawLantern(ctx, x, y, {
  scale = 1,
  colour = '#ff7a4d',
  cord = 26,
  lit = true,
  glow = '#ffb066',
} = {}) {
  ctx.save();
  ctx.translate(x, y);
  ctx.scale(scale, scale);
  if (cord > 0) line(ctx, 0, -cord, 0, -14, alpha('#2a1a16', 0.9), 1.6);
  if (lit) radialGlow(ctx, 0, 6, 46, alpha(glow, 0.42), alpha(glow, 0));
  ellipse(ctx, 0, 6, 15, 18, colour);
  ctx.save();
  ctx.globalAlpha = 0.35;
  for (let rib = -2; rib <= 2; rib += 1) {
    ctx.beginPath();
    ctx.ellipse(0, 6, Math.abs(rib) === 2 ? 14.2 : 12.6, 17.4, 0, 0, TAU);
    ctx.strokeStyle = alpha('#3a1408', 0.6);
    ctx.lineWidth = 0.7;
    ctx.stroke();
  }
  ctx.restore();
  ctx.fillStyle = '#2a1a16';
  ctx.fillRect(-8, -13, 16, 4);
  ctx.fillRect(-8, 21, 16, 4);
  if (lit) {
    ellipse(ctx, -4, -1, 4.6, 6.4, alpha('#fff2c8', 0.55));
  }
  ctx.restore();
}

/** A wooden crate with plank lines and corner braces. */
export function drawCrate(ctx, x, y, size, tone = '#8a5a34') {
  const half = size / 2;
  ctx.save();
  ctx.translate(x, y);
  ctx.fillStyle = tone;
  ctx.fillRect(-half, -half, size, size);
  ctx.strokeStyle = alpha('#3a2210', 0.7);
  ctx.lineWidth = 1.4;
  ctx.strokeRect(-half, -half, size, size);
  for (let i = 1; i < 3; i += 1) {
    line(ctx, -half, -half + (size * i) / 3, half, -half + (size * i) / 3, alpha('#4a2c14', 0.55), 1);
  }
  line(ctx, -half + 2, -half + 2, half - 2, half - 2, alpha('#c08a52', 0.5), 2);
  ctx.fillStyle = alpha('#f0c88c', 0.22);
  ctx.fillRect(-half, -half, size, 3);
  ctx.restore();
}

/** An awning with scalloped hem; `pattern` is 'stripes' or 'dots' (a planted difference in set one). */
export function drawAwning(ctx, x, y, w, h, pattern, colours) {
  const [first, second] = colours;
  ctx.save();
  ctx.beginPath();
  ctx.moveTo(x, y);
  ctx.lineTo(x + w, y);
  ctx.lineTo(x + w, y + h);
  for (let i = 6; i >= 0; i -= 1) {
    const cx = x + (w * i) / 6;
    ctx.quadraticCurveTo(cx - w / 12, y + h + 9, cx - w / 6, y + h);
  }
  ctx.closePath();
  ctx.fillStyle = first;
  ctx.fill();
  ctx.save();
  ctx.clip();
  if (pattern === 'dots') {
    for (let row = 0; row < 3; row += 1) {
      for (let col = 0; col < 9; col += 1) {
        ctx.beginPath();
        ctx.arc(x + 10 + col * (w / 8.6) + (row % 2) * 6, y + 9 + row * 11, 3.6, 0, TAU);
        ctx.fillStyle = second;
        ctx.fill();
      }
    }
  } else {
    ctx.fillStyle = second;
    for (let col = 0; col < 6; col += 1) {
      ctx.fillRect(x + (w * col) / 6, y, w / 12, h + 12);
    }
  }
  ctx.restore();
  ctx.strokeStyle = alpha('#2b1410', 0.6);
  ctx.lineWidth = 1.2;
  ctx.beginPath();
  ctx.moveTo(x, y);
  ctx.lineTo(x + w, y);
  ctx.stroke();
  ctx.restore();
}

/** A string of small bulbs sagging between two points; returns the bulb positions. */
export function drawStringLights(ctx, rng, { x1, y1, x2, y2, sag = 30, count = 12, colours = ['#ffd166', '#ff8fa3', '#9ae6ff'], radius = 3.2 }) {
  const bulbs = [];
  ctx.save();
  ctx.strokeStyle = 'rgba(20, 12, 20, 0.75)';
  ctx.lineWidth = 1.3;
  ctx.beginPath();
  ctx.moveTo(x1, y1);
  ctx.quadraticCurveTo((x1 + x2) / 2, (y1 + y2) / 2 + sag, x2, y2);
  ctx.stroke();
  for (let i = 0; i <= count; i += 1) {
    const t = i / count;
    const mt = 1 - t;
    const bx = mt * mt * x1 + 2 * mt * t * ((x1 + x2) / 2) + t * t * x2;
    const by = mt * mt * y1 + 2 * mt * t * ((y1 + y2) / 2 + sag) + t * t * y2;
    const colour = rng.pick(colours);
    const r = radius * rng.float(0.8, 1.25);
    radialGlow(ctx, bx, by + 2, r * 6, alpha(colour, 0.32), alpha(colour, 0));
    disc(ctx, bx, by + 2, r, colour);
    bulbs.push({ x: bx, y: by + 2, r, colour });
  }
  ctx.restore();
  return bulbs;
}

/** Three or more soft puffs of steam rising from (x, y). */
export function drawSteam(ctx, rng, x, y, count = 5, colour = '#dfe9f2') {
  ctx.save();
  for (let i = 0; i < count; i += 1) {
    const px = x + rng.float(-14, 14);
    const py = y - i * 11 - rng.float(0, 6);
    const r = 6 + i * 2.4 + rng.float(0, 3);
    ctx.globalAlpha = 0.16 - i * 0.016;
    disc(ctx, px, py, r, colour);
  }
  ctx.restore();
}

/** One bubble with a highlight. */
export function drawBubble(ctx, x, y, r, tint = '#bfefff') {
  ctx.save();
  ctx.globalAlpha = 0.55;
  ring(ctx, x, y, r, tint, Math.max(0.7, r * 0.16));
  ctx.globalAlpha = 0.28;
  disc(ctx, x, y, r * 0.92, alpha(tint, 0.18));
  ctx.globalAlpha = 0.9;
  disc(ctx, x - r * 0.32, y - r * 0.34, Math.max(0.6, r * 0.22), '#ffffff');
  ctx.restore();
}

/** A rising column of bubbles; returns their positions. */
export function drawBubbleColumn(ctx, rng, { x, y, count = 8, spread = 12, rise = 90, minRadius = 1.6, maxRadius = 5 }) {
  const bubbles = [];
  for (let i = 0; i < count; i += 1) {
    const bx = x + rng.float(-spread, spread);
    const by = y - rng.float(0, rise);
    const r = rng.float(minRadius, maxRadius);
    drawBubble(ctx, bx, by, r);
    bubbles.push({ x: bx, y: by, r });
  }
  return bubbles;
}

/** A fish silhouette with a tail and an eye; `flip` faces it left. */
export function drawFish(ctx, x, y, size, body, fin, flip = false) {
  ctx.save();
  ctx.translate(x, y);
  ctx.scale(flip ? -1 : 1, 1);
  ctx.beginPath();
  ctx.moveTo(-size, 0);
  ctx.quadraticCurveTo(-size * 0.2, -size * 0.55, size, 0);
  ctx.quadraticCurveTo(-size * 0.2, size * 0.55, -size, 0);
  ctx.fillStyle = body;
  ctx.fill();
  polygon(ctx, [[-size, 0], [-size * 1.5, -size * 0.42], [-size * 1.5, size * 0.42]], fin);
  disc(ctx, size * 0.45, -size * 0.1, Math.max(0.7, size * 0.1), '#10222b');
  ctx.restore();
}

/** A pine: stacked triangles with a trunk and snow on the upper edges. */
export function drawPine(ctx, x, y, height, { needles = '#2f5d4a', snow = '#e8f2ff', trunk = '#4a3524' } = {}) {
  const half = height * 0.34;
  ctx.save();
  ctx.translate(x, y);
  ctx.fillStyle = trunk;
  ctx.fillRect(-height * 0.045, 0, height * 0.09, height * 0.14);
  for (let tier = 0; tier < 3; tier += 1) {
    const tierBase = -tier * height * 0.22;
    const tierHalf = half * (1 - tier * 0.22);
    const tierHeight = height * 0.46;
    polygon(ctx, [[-tierHalf, tierBase], [0, tierBase - tierHeight], [tierHalf, tierBase]], needles);
    ctx.save();
    ctx.globalAlpha = 0.85;
    polygon(ctx, [
      [-tierHalf * 0.86, tierBase - tierHeight * 0.12],
      [0, tierBase - tierHeight],
      [tierHalf * 0.2, tierBase - tierHeight * 0.52],
      [-tierHalf * 0.3, tierBase - tierHeight * 0.62],
    ], snow);
    ctx.restore();
  }
  ctx.restore();
}

/** A single snowflake: six spokes with barbs. */
export function drawFlake(ctx, x, y, size, colour = '#ffffff', opacity = 0.85) {
  ctx.save();
  ctx.translate(x, y);
  ctx.globalAlpha = opacity;
  ctx.strokeStyle = colour;
  ctx.lineWidth = Math.max(0.6, size * 0.16);
  ctx.lineCap = 'round';
  for (let i = 0; i < 3; i += 1) {
    const angle = (i * Math.PI) / 3;
    const dx = Math.cos(angle) * size;
    const dy = Math.sin(angle) * size;
    ctx.beginPath();
    ctx.moveTo(-dx, -dy);
    ctx.lineTo(dx, dy);
    ctx.stroke();
  }
  ctx.restore();
}

/** A five-point star (starfish, ornaments, sparks). */
export function drawStarShape(ctx, x, y, radius, inner = 0.44, points = 5, fill = '#ffd166', rotation = -Math.PI / 2) {
  ctx.beginPath();
  for (let i = 0; i < points * 2; i += 1) {
    const r = i % 2 === 0 ? radius : radius * inner;
    const angle = rotation + (i * Math.PI) / points;
    const px = x + Math.cos(angle) * r;
    const py = y + Math.sin(angle) * r;
    if (i === 0) ctx.moveTo(px, py);
    else ctx.lineTo(px, py);
  }
  ctx.closePath();
  ctx.fillStyle = fill;
  ctx.fill();
}

/** A leaf with a centre vein. */
export function drawLeaf(ctx, x, y, length, rotation, fill) {
  ctx.save();
  ctx.translate(x, y);
  ctx.rotate(rotation);
  ctx.beginPath();
  ctx.moveTo(0, 0);
  ctx.quadraticCurveTo(length * 0.5, -length * 0.42, length, 0);
  ctx.quadraticCurveTo(length * 0.5, length * 0.42, 0, 0);
  ctx.fillStyle = fill;
  ctx.fill();
  line(ctx, 2, 0, length * 0.86, 0, alpha('#0b2b18', 0.45), Math.max(0.6, length * 0.05));
  ctx.restore();
}

/** Cobbles: offset rounded stones with wet highlights. Returns stone centres. */
export function drawCobbles(ctx, rng, { x, y, w, h, rows = 8, columns = 12, base = '#2a2433' }) {
  const stones = [];
  const stoneW = w / columns;
  const stoneH = h / rows;
  for (let row = 0; row < rows; row += 1) {
    for (let col = 0; col < columns; col += 1) {
      const offset = row % 2 === 0 ? 0 : stoneW * 0.5;
      const cx = x + col * stoneW + offset + rng.float(-1.5, 1.5);
      const cy = y + row * stoneH + rng.float(-1.2, 1.2);
      const rx = stoneW * rng.float(0.4, 0.5);
      const ry = stoneH * rng.float(0.36, 0.48);
      const tone = rng.float(0, 1);
      const shade = `rgb(${Math.round(38 + tone * 22)}, ${Math.round(32 + tone * 18)}, ${Math.round(46 + tone * 24)})`;
      ellipse(ctx, cx, cy, rx, ry, shade);
      ctx.save();
      ctx.globalAlpha = 0.22;
      ellipse(ctx, cx - rx * 0.2, cy - ry * 0.3, rx * 0.6, ry * 0.42, '#c9d4ff');
      ctx.restore();
      stones.push({ x: cx, y: cy, rx, ry });
    }
  }
  ctx.save();
  ctx.globalAlpha = 0.5;
  ctx.fillStyle = base;
  ctx.fillRect(x, y, w, 2);
  ctx.restore();
  return stones;
}

/** Brick courses for a wall or chimney. */
export function drawBricks(ctx, rng, { x, y, w, h, rows = 10, columns = 8, colour = '#6b3a2e', mortar = '#2a1512' }) {
  ctx.save();
  ctx.fillStyle = mortar;
  ctx.fillRect(x, y, w, h);
  const bh = h / rows;
  const bw = w / columns;
  for (let row = 0; row < rows; row += 1) {
    const offset = row % 2 === 0 ? 0 : -bw / 2;
    for (let col = -1; col < columns; col += 1) {
      const bx = x + col * bw + offset + 1;
      const by = y + row * bh + 1;
      ctx.fillStyle = alpha(colour, rng.float(0.55, 0.95));
      ctx.fillRect(bx, by, bw - 2, bh - 2);
    }
  }
  ctx.restore();
}

/** A window with muntins: 'cross' (four panes) or 'grid' (six panes) — a planted difference pattern. */
export function drawWindow(ctx, x, y, w, h, { pattern = 'cross', glass = '#ffd79a', frame = '#3a2418', glow = true } = {}) {
  ctx.save();
  if (glow) radialGlow(ctx, x + w / 2, y + h / 2, Math.max(w, h) * 1.1, alpha(glass, 0.4), alpha(glass, 0));
  ctx.fillStyle = frame;
  ctx.fillRect(x - 2, y - 2, w + 4, h + 4);
  ctx.fillStyle = glass;
  ctx.fillRect(x, y, w, h);
  ctx.fillStyle = frame;
  if (pattern === 'grid') {
    ctx.fillRect(x + w / 3 - 1, y, 2, h);
    ctx.fillRect(x + (2 * w) / 3 - 1, y, 2, h);
    ctx.fillRect(x, y + h / 2 - 1, w, 2);
  } else {
    ctx.fillRect(x + w / 2 - 1, y, 2, h);
    ctx.fillRect(x, y + h / 2 - 1, w, 2);
  }
  ctx.globalAlpha = 0.4;
  polygon(ctx, [[x + 2, y + h - 2], [x + w * 0.42, y + 2], [x + w * 0.62, y + 2], [x + w * 0.2, y + h - 2]], '#ffffff');
  ctx.restore();
}

/** A wall lamp on a bracket, lit or dark — a planted difference in sets one and three. */
export function drawWallLamp(ctx, x, y, { lit = true, scale = 1 } = {}) {
  ctx.save();
  ctx.translate(x, y);
  ctx.scale(scale, scale);
  line(ctx, 0, -10, 14, -10, '#2b2118', 2.4);
  line(ctx, 14, -10, 14, 0, '#2b2118', 2.4);
  if (lit) radialGlow(ctx, 14, 6, 42, 'rgba(255, 196, 96, 0.5)', 'rgba(255, 196, 96, 0)');
  polygon(ctx, [[6, 0], [22, 0], [18, 12], [10, 12]], lit ? '#ffd479' : '#5a5148');
  ctx.fillStyle = '#2b2118';
  ctx.fillRect(5, -1, 18, 2.5);
  ctx.restore();
}
