// The feedback layer: gold rings on both panels, pop particles, red miss ripples, hint pulses,
// confetti, the keyboard crosshair and the 2x magnifier lens that reads from a panel's own render.

export const GOLD = '#ffcf5a';

/** A short pop of sparks at a find. Positions are frame coordinates. */
export function createBurst(x, y, { count = 14, colour = GOLD, speed = 120 } = {}) {
  const particles = [];
  for (let i = 0; i < count; i += 1) {
    const angle = (i / count) * Math.PI * 2 + (i % 3) * 0.22;
    const velocity = speed * (0.55 + ((i * 7) % 10) / 14);
    particles.push({
      x,
      y,
      vx: Math.cos(angle) * velocity,
      vy: Math.sin(angle) * velocity - 30,
      life: 0,
      ttl: 0.55 + ((i * 5) % 7) / 18,
      size: 1.6 + ((i * 3) % 5) * 0.7,
      colour: i % 4 === 0 ? '#ffffff' : colour,
    });
  }
  return particles;
}

/** Moves particles and drops the dead ones. */
export function updateParticles(particles, dt) {
  for (const particle of particles) {
    particle.life += dt;
    particle.x += particle.vx * dt;
    particle.y += particle.vy * dt;
    particle.vy += 240 * dt;
    particle.vx *= 1 - 1.6 * dt;
  }
  return particles.filter((particle) => particle.life < particle.ttl);
}

export function drawParticles(ctx, particles) {
  ctx.save();
  for (const particle of particles) {
    const fade = Math.max(0, 1 - particle.life / particle.ttl);
    ctx.globalAlpha = fade;
    ctx.fillStyle = particle.colour;
    ctx.beginPath();
    ctx.arc(particle.x, particle.y, particle.size * (0.6 + fade * 0.6), 0, Math.PI * 2);
    ctx.fill();
  }
  ctx.restore();
}

/** Red X ripple at a wrong click; the two rings expand and fade. */
export function createRipple(x, y) {
  return { x, y, age: 0, ttl: 0.62 };
}

export function updateRipples(ripples, dt) {
  for (const ripple of ripples) ripple.age += dt;
  return ripples.filter((ripple) => ripple.age < ripple.ttl);
}

export function drawRipples(ctx, ripples) {
  ctx.save();
  for (const ripple of ripples) {
    const t = Math.min(1, ripple.age / ripple.ttl);
    const fade = 1 - t;
    ctx.globalAlpha = fade * 0.9;
    ctx.strokeStyle = '#ff5f56';
    ctx.lineWidth = 3 * fade + 1;
    ctx.beginPath();
    ctx.arc(ripple.x, ripple.y, 10 + t * 34, 0, Math.PI * 2);
    ctx.stroke();
    // the X
    const arm = 9 * (1 - t * 0.55);
    ctx.lineWidth = 4 * fade + 1.2;
    ctx.strokeStyle = '#ff8a80';
    ctx.beginPath();
    ctx.moveTo(ripple.x - arm, ripple.y - arm);
    ctx.lineTo(ripple.x + arm, ripple.y + arm);
    ctx.moveTo(ripple.x + arm, ripple.y - arm);
    ctx.lineTo(ripple.x - arm, ripple.y + arm);
    ctx.stroke();
  }
  ctx.restore();
}

/**
 * The find marker drawn on both panels: a gold double ring, a white core dot and a small tick.
 * `pulse` in 0..1 animates the ring settling in after a find.
 */
export function drawFoundMarker(ctx, x, y, radius, pulse = 1, alpha = 1) {
  const ringRadius = Math.max(11, radius * 0.62) * (0.82 + 0.18 * pulse);
  ctx.save();
  // halo
  ctx.globalAlpha = 0.22 * pulse * alpha;
  ctx.fillStyle = GOLD;
  ctx.beginPath();
  ctx.arc(x, y, ringRadius + 7, 0, Math.PI * 2);
  ctx.fill();
  // outer glow ring
  ctx.globalAlpha = 0.35 * alpha;
  ctx.strokeStyle = GOLD;
  ctx.lineWidth = 6;
  ctx.beginPath();
  ctx.arc(x, y, ringRadius, 0, Math.PI * 2);
  ctx.stroke();
  // crisp ring
  ctx.globalAlpha = alpha;
  ctx.strokeStyle = GOLD;
  ctx.lineWidth = 2.6;
  ctx.beginPath();
  ctx.arc(x, y, ringRadius, 0, Math.PI * 2);
  ctx.stroke();
  // white core dot
  ctx.globalAlpha = alpha;
  ctx.fillStyle = '#ffffff';
  ctx.beginPath();
  ctx.arc(x, y, 4.2, 0, Math.PI * 2);
  ctx.fill();
  // tick at the upper right of the ring
  ctx.globalAlpha = alpha;
  ctx.strokeStyle = '#ffffff';
  ctx.lineWidth = 2.8;
  ctx.lineCap = 'round';
  ctx.beginPath();
  const tickX = x + ringRadius * 0.72;
  const tickY = y - ringRadius * 0.72;
  ctx.moveTo(tickX - 6, tickY + 1);
  ctx.lineTo(tickX - 1.5, tickY + 5.5);
  ctx.lineTo(tickX + 7, tickY - 6);
  ctx.stroke();
  ctx.restore();
}

/** The hint: a pulsing ring over one quadrant of the panel, never showing the exact spot. */
export function drawHintPulse(ctx, x, y, radius, time) {
  const wave = (time % 1.4) / 1.4;
  ctx.save();
  ctx.globalAlpha = 0.5 * (1 - wave);
  ctx.strokeStyle = '#8be9fd';
  ctx.lineWidth = 3;
  ctx.beginPath();
  ctx.arc(x, y, radius * (0.55 + wave * 0.55), 0, Math.PI * 2);
  ctx.stroke();
  ctx.globalAlpha = 0.28;
  ctx.strokeStyle = '#8be9fd';
  ctx.setLineDash([6, 7]);
  ctx.lineWidth = 2;
  ctx.beginPath();
  ctx.arc(x, y, radius, 0, Math.PI * 2);
  ctx.stroke();
  ctx.restore();
}

/** Quarter of the panel a point falls in: 'tl', 'tr', 'bl', 'br'. */
export function quadrantFor(x, y, width, height) {
  return `${y < height / 2 ? 't' : 'b'}${x < width / 2 ? 'l' : 'r'}`;
}

/** Centre of that quadrant with a little inset, in panel coordinates. */
export function quadrantCentre(quadrant, width, height) {
  return {
    x: width * (quadrant[1] === 'l' ? 0.25 : 0.75),
    y: height * (quadrant[0] === 't' ? 0.26 : 0.74),
  };
}

/** Confetti for a cleared set: torn paper in the set's colours, falling and tumbling. */
export function createConfetti(count, { width = 1280, height = 720, seed = 7 } = {}) {
  const colours = ['#ffcf5a', '#ff8fa3', '#8be9fd', '#8ef0a8', '#ffb347', '#ffffff'];
  const pieces = [];
  let state = seed >>> 0 || 1;
  const next = () => {
    state = (Math.imul(state, 1664525) + 1013904223) >>> 0;
    return state / 4294967296;
  };
  for (let i = 0; i < count; i += 1) {
    pieces.push({
      x: next() * width,
      y: -20 - next() * height * 0.9,
      vx: (next() - 0.5) * 60,
      vy: 90 + next() * 160,
      spin: (next() - 0.5) * 8,
      angle: next() * Math.PI,
      w: 5 + next() * 6,
      h: 8 + next() * 8,
      colour: colours[Math.floor(next() * colours.length)],
      sway: next() * Math.PI * 2,
    });
  }
  return pieces;
}

export function updateConfetti(pieces, dt, height = 720) {
  for (const piece of pieces) {
    piece.sway += dt * 3;
    piece.x += (piece.vx + Math.sin(piece.sway) * 26) * dt;
    piece.y += piece.vy * dt;
    piece.angle += piece.spin * dt;
  }
  return pieces;
}

export function drawConfetti(ctx, pieces) {
  ctx.save();
  for (const piece of pieces) {
    ctx.save();
    ctx.translate(piece.x, piece.y);
    ctx.rotate(piece.angle);
    ctx.fillStyle = piece.colour;
    ctx.globalAlpha = 0.9;
    ctx.fillRect(-piece.w / 2, -piece.h / 2, piece.w, piece.h);
    ctx.restore();
  }
  ctx.restore();
}

/**
 * The magnifier: a circular window onto the panel's own offscreen render, at 2x. `source` is the
 * offscreen canvas for the panel under the lens, `sourceScale` its backing-store scale (2).
 */
export function drawMagnifier(ctx, {
  centreX,
  centreY,
  radius = 78,
  zoom = 2,
  source,
  sourceCentreX,
  sourceCentreY,
  sourceScale = 2,
}) {
  if (!source) return;
  const cropSize = (radius * 2) / zoom;
  const sx = (sourceCentreX - cropSize / 2) * sourceScale;
  const sy = (sourceCentreY - cropSize / 2) * sourceScale;
  const sw = cropSize * sourceScale;
  const sh = cropSize * sourceScale;

  ctx.save();
  // drop shadow under the lens
  ctx.globalAlpha = 0.5;
  ctx.fillStyle = '#04070c';
  ctx.beginPath();
  ctx.arc(centreX, centreY + 4, radius + 4, 0, Math.PI * 2);
  ctx.fill();
  ctx.globalAlpha = 1;
  // the magnified picture
  ctx.save();
  ctx.beginPath();
  ctx.arc(centreX, centreY, radius, 0, Math.PI * 2);
  ctx.clip();
  ctx.fillStyle = '#05070c';
  ctx.fillRect(centreX - radius, centreY - radius, radius * 2, radius * 2);
  ctx.drawImage(source, sx, sy, sw, sh, centreX - radius, centreY - radius, radius * 2, radius * 2);
  // crosshair inside the glass
  ctx.globalAlpha = 0.28;
  ctx.strokeStyle = '#ffffff';
  ctx.lineWidth = 1;
  ctx.beginPath();
  ctx.moveTo(centreX - radius, centreY);
  ctx.lineTo(centreX + radius, centreY);
  ctx.moveTo(centreX, centreY - radius);
  ctx.lineTo(centreX, centreY + radius);
  ctx.stroke();
  // glass shading towards the rim
  const shade = ctx.createRadialGradient(centreX, centreY, radius * 0.55, centreX, centreY, radius);
  shade.addColorStop(0, 'rgba(255,255,255,0)');
  shade.addColorStop(1, 'rgba(4,7,12,0.45)');
  ctx.globalAlpha = 1;
  ctx.fillStyle = shade;
  ctx.fillRect(centreX - radius, centreY - radius, radius * 2, radius * 2);
  ctx.restore();
  // rim
  ctx.strokeStyle = '#0b0f18';
  ctx.lineWidth = 7;
  ctx.beginPath();
  ctx.arc(centreX, centreY, radius + 2, 0, Math.PI * 2);
  ctx.stroke();
  ctx.strokeStyle = GOLD;
  ctx.lineWidth = 2.4;
  ctx.beginPath();
  ctx.arc(centreX, centreY, radius + 5.5, 0, Math.PI * 2);
  ctx.stroke();
  ctx.globalAlpha = 0.35;
  ctx.strokeStyle = '#ffffff';
  ctx.lineWidth = 1.4;
  ctx.beginPath();
  ctx.arc(centreX, centreY, radius - 2, Math.PI * 1.05, Math.PI * 1.55);
  ctx.stroke();
  ctx.globalAlpha = 1;
  // zoom badge on the rim
  const badgeX = centreX + radius * 0.72;
  const badgeY = centreY - radius * 0.74;
  ctx.fillStyle = 'rgba(8, 12, 18, 0.9)';
  ctx.beginPath();
  ctx.arc(badgeX, badgeY, 13, 0, Math.PI * 2);
  ctx.fill();
  ctx.strokeStyle = GOLD;
  ctx.lineWidth = 1.6;
  ctx.stroke();
  ctx.fillStyle = GOLD;
  ctx.font = `900 11px "Inter", system-ui, sans-serif`;
  ctx.textAlign = 'center';
  ctx.textBaseline = 'middle';
  ctx.fillText(`${zoom}x`, badgeX, badgeY + 0.5);
  ctx.restore();
}

/** Keyboard crosshair: a ringed plus that sits on the picture under the arrow keys. */
export function drawCrosshair(ctx, x, y, ready = true) {
  ctx.save();
  ctx.strokeStyle = ready ? GOLD : '#8fa2b8';
  ctx.lineWidth = 2;
  ctx.globalAlpha = 0.95;
  ctx.beginPath();
  ctx.arc(x, y, 13, 0, Math.PI * 2);
  ctx.stroke();
  ctx.beginPath();
  ctx.moveTo(x - 20, y);
  ctx.lineTo(x - 7, y);
  ctx.moveTo(x + 7, y);
  ctx.lineTo(x + 20, y);
  ctx.moveTo(x, y - 20);
  ctx.lineTo(x, y - 7);
  ctx.moveTo(x, y + 7);
  ctx.lineTo(x, y + 20);
  ctx.stroke();
  ctx.restore();
}
