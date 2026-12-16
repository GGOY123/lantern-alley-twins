// Set 1 — Lantern Alley: a neon night market. Wet cobbles, stacked crates, steaming food carts,
// paper lanterns and painted signs. Seven planted differences; the right panel is the variant.

import { differenceById, applyDifferenceVariant } from '../differences.js';
import {
  TAU,
  alpha,
  contactShadow,
  disc,
  drawAwning,
  drawBricks,
  drawCobbles,
  drawCrate,
  drawLantern,
  drawRuneWord,
  drawSteam,
  drawStringLights,
  drawWallLamp,
  ellipse,
  fillRounded,
  line,
  polygon,
  radialGlow,
  speckle,
  starField,
  verticalGradient,
  vignette,
} from './sceneKit.js';

export const id = 'lanternAlley';
export const title = 'Lantern Alley';
export const tagline = 'Neon night market';

const W = 588;
const H = 512;

// True while the right-hand panel of the pair is being painted. Set by drawScene, read by the helpers
// that stand at a planted difference; scenes paint synchronously, so this never straddles two panels.
let variantPanel = false;

const DIFF = {
  cat: differenceById(id, 'la-cat'),
  extraLantern: differenceById(id, 'la-extra-lantern'),
  awning: differenceById(id, 'la-awning-pattern'),
  sign: differenceById(id, 'la-sign-glyph'),
  crates: differenceById(id, 'la-crate-count'),
  lamp: differenceById(id, 'la-lamp-lit'),
  pot: differenceById(id, 'la-pot-size'),
};

/** Deep indigo sky, a hazy moon and the first row of stars. */
function drawNightSky(ctx, rng) {
  verticalGradient(ctx, 0, 0, W, 300, [
    [0, '#120b20'],
    [0.45, '#241338'],
    [0.78, '#3d2148'],
    [1, '#57304f'],
  ]);
  radialGlow(ctx, 516, 54, 92, 'rgba(255, 214, 160, 0.22)', 'rgba(255, 214, 160, 0)');
  disc(ctx, 516, 54, 24, '#ffe7bd');
  disc(ctx, 508, 46, 20, '#fff3d6');
  starField(ctx, rng, { x: 0, y: 0, w: W, h: 220, count: 90, colour: '#ffe9ff', maxRadius: 1.5 });
  ctx.save();
  ctx.globalAlpha = 0.16;
  for (let band = 0; band < 3; band += 1) {
    ellipse(ctx, rng.float(80, 500), rng.float(40, 140), rng.float(60, 130), rng.float(10, 22), '#8f6bd6');
  }
  ctx.restore();
}

/** Rooftops behind the alley: dark blocks with a scatter of lit windows and water tanks. */
function drawDistantCity(ctx, rng) {
  let x = -12;
  while (x < W + 20) {
    const width = rng.float(34, 62);
    const height = rng.float(52, 150);
    const top = 250 - height;
    ctx.fillStyle = rng.chance(0.5) ? '#1b1430' : '#221938';
    ctx.fillRect(x, top, width, height + 90);
    // roof lip
    ctx.fillStyle = '#2c2044';
    ctx.fillRect(x - 2, top - 4, width + 4, 5);
    for (let row = 0; row < Math.floor(height / 22); row += 1) {
      for (let col = 0; col < Math.floor(width / 15); col += 1) {
        if (!rng.chance(0.42)) continue;
        ctx.fillStyle = rng.pick(['#ffcf8a', '#ff9f7a', '#9fd8ff', '#ffe6a8']);
        ctx.globalAlpha = rng.float(0.35, 0.85);
        ctx.fillRect(x + 6 + col * 15, top + 10 + row * 22, 5, 7);
        ctx.globalAlpha = 1;
      }
    }
    if (rng.chance(0.35)) {
      // water tank on stilts
      const tx = x + width * 0.5;
      ctx.fillStyle = '#2a1f3c';
      ctx.fillRect(tx - 9, top - 20, 18, 14);
      line(ctx, tx - 6, top - 6, tx - 6, top, '#2a1f3c', 2);
      line(ctx, tx + 6, top - 6, tx + 6, top, '#2a1f3c', 2);
    }
    x += width + rng.float(2, 12);
  }
  // haze where the alley meets the skyline
  verticalGradient(ctx, 0, 190, W, 90, [
    [0, 'rgba(90, 46, 80, 0)'],
    [1, 'rgba(120, 62, 92, 0.35)'],
  ]);
}

/** The near facades that frame the alley on both sides. */
function drawAlleyWalls(ctx, rng) {
  // left wall
  ctx.fillStyle = '#241a2e';
  ctx.fillRect(0, 96, 96, 260);
  drawBricks(ctx, rng, { x: 0, y: 96, w: 96, h: 260, rows: 14, columns: 5, colour: '#33223a', mortar: '#1b1322' });
  // right wall
  ctx.fillStyle = '#20182b';
  ctx.fillRect(496, 84, 92, 272);
  drawBricks(ctx, rng, { x: 496, y: 84, w: 92, h: 272, rows: 15, columns: 5, colour: '#2f2036', mortar: '#191221' });

  for (let row = 0; row < 4; row += 1) {
    for (let col = 0; col < 2; col += 1) {
      const lx = 14 + col * 44;
      const ly = 120 + row * 58;
      if (rng.chance(0.6)) {
        ctx.fillStyle = '#2b1f35';
        ctx.fillRect(lx, ly, 26, 32);
        ctx.fillStyle = rng.chance(0.5) ? alpha('#ffc97a', 0.5) : alpha('#6a4a7a', 0.4);
        ctx.fillRect(lx + 3, ly + 3, 20, 26);
        ctx.fillStyle = '#1d1426';
        ctx.fillRect(lx + 12, ly + 3, 2, 26);
      }
    }
  }
  for (let row = 0; row < 4; row += 1) {
    for (let col = 0; col < 2; col += 1) {
      const lx = 512 + col * 38;
      const ly = 108 + row * 60;
      if (rng.chance(0.55)) {
        ctx.fillStyle = '#291d31';
        ctx.fillRect(lx, ly, 24, 30);
        ctx.fillStyle = rng.chance(0.5) ? alpha('#ffb877', 0.45) : alpha('#5d4470', 0.4);
        ctx.fillRect(lx + 3, ly + 3, 18, 24);
      }
    }
  }
  // drainpipe on the right wall
  line(ctx, 574, 90, 574, 352, '#3a2a44', 5);
  line(ctx, 576, 90, 576, 352, alpha('#8b7397', 0.35), 1.4);
  // hanging cloth banner on the left
  polygon(ctx, [[0, 200], [34, 208], [30, 300], [0, 292]], '#4a2340', alpha('#ff9f6e', 0.5), 1.5);
  drawRuneWord(ctx, [4, 0], 16, 244, 22, alpha('#ffc9a0', 0.75), { lineWidth: 2 });
}

/** Two sagging strings of bulbs plus the fixed row of paper lanterns under them. */
function drawHangingLights(ctx, rng) {
  drawStringLights(ctx, rng, { x1: -10, y1: 66, x2: W + 10, y2: 44, sag: 48, count: 17 });
  drawStringLights(ctx, rng, { x1: -10, y1: 146, x2: W + 10, y2: 128, sag: 40, count: 15, colours: ['#ffd166', '#9ae6ff', '#ff8fa3'] });

  const lanterns = [
    { x: 44, y: 104, s: 1.15, c: '#ff7a4d' },
    { x: 196, y: 96, s: 0.95, c: '#ffb347' },
    { x: 256, y: 170, s: 0.85, c: '#ff6f91' },
    { x: 352, y: 100, s: 1.1, c: '#ffb347' },
    { x: 420, y: 162, s: 0.9, c: '#ff8a5c' },
    { x: 540, y: 122, s: 1.2, c: '#ff6f91' },
    { x: 500, y: 196, s: 0.8, c: '#ffd166' },
    { x: 88, y: 204, s: 0.9, c: '#ff7a4d' },
  ];
  for (const lantern of lanterns) {
    drawLantern(ctx, lantern.x, lantern.y, { scale: lantern.s, colour: lantern.c, cord: 30, glow: '#ffb066' });
  }
  // the extra lantern: only the variant panel hangs it
  applyDifferenceVariant(
    variantPanel,
    () => {},
    () => {
      drawLantern(ctx, DIFF.extraLantern.x, DIFF.extraLantern.y, { scale: 0.92, colour: '#8be9fd', cord: 34, glow: '#8be9fd' });
    },
  );
}

/** Left stall: striped awning, hanging skewers, jars on the counter, a chalkboard of runes. */
function drawLeftStall(ctx, rng) {
  const x = 8;
  const y = 236;
  const w = 190;
  // posts
  ctx.fillStyle = '#3b2a22';
  ctx.fillRect(x + 8, y + 26, 7, 112);
  ctx.fillRect(x + w - 12, y + 26, 7, 112);
  drawAwning(ctx, x, y, w, 30, 'stripes', ['#c0392b', '#f6e7c1']);
  // counter
  ctx.fillStyle = '#5a3a26';
  ctx.fillRect(x + 2, 300, w - 4, 12);
  ctx.fillStyle = '#3f2819';
  ctx.fillRect(x + 2, 312, w - 4, 32);
  line(ctx, x + 4, 322, x + w - 6, 322, alpha('#000000', 0.35), 2);
  // jars and bowls
  for (let i = 0; i < 7; i += 1) {
    const jx = x + 18 + i * 24;
    const jy = 292;
    const tall = rng.float(10, 20);
    fillRounded(ctx, jx - 7, jy - tall, 14, tall, 4, alpha(rng.pick(['#e8b04b', '#d1603d', '#7ec8a1', '#c9d6e3']), 0.85));
    fillRounded(ctx, jx - 8, jy - tall - 4, 16, 5, 2, '#2c1c14');
    ctx.globalAlpha = 0.35;
    ctx.fillStyle = '#ffffff';
    ctx.fillRect(jx - 4, jy - tall + 3, 2, tall - 6);
    ctx.globalAlpha = 1;
  }
  // hanging skewers
  for (let i = 0; i < 5; i += 1) {
    const sx = x + 26 + i * 34;
    line(ctx, sx, 268, sx, 286, '#d9c7a8', 1.4);
    for (let k = 0; k < 3; k += 1) {
      disc(ctx, sx, 286 + k * 5, 3.4, '#a8432f');
    }
  }
  // chalkboard sign
  ctx.save();
  ctx.translate(x + 20, 356);
  ctx.rotate(-0.03);
  fillRounded(ctx, 0, 0, 54, 42, 3, '#1d2a24');
  ctx.strokeStyle = '#6b4a2f';
  ctx.lineWidth = 3;
  ctx.strokeRect(1.5, 1.5, 51, 39);
  drawRuneWord(ctx, [2, 6, 3], 27, 16, 12, '#e6f0dc', { lineWidth: 1.4 });
  drawRuneWord(ctx, [1, 0], 27, 31, 9, alpha('#e6f0dc', 0.7), { lineWidth: 1.1 });
  ctx.restore();
}

/** Right stall: the awning whose pattern is a planted difference, jars, a hanging scale. */
function drawRightStall(ctx, rng) {
  const x = 400;
  const y = 210;
  const w = 178;
  ctx.fillStyle = '#3a2724';
  ctx.fillRect(x + 6, y + 34, 8, 130);
  ctx.fillRect(x + w - 14, y + 34, 8, 130);
  applyDifferenceVariant(
    variantPanel,
    () => drawAwning(ctx, x, y, w, 34, 'stripes', ['#2e8b8b', '#f2e2c4']),
    () => drawAwning(ctx, x, y, w, 34, 'dots', ['#2e8b8b', '#f2e2c4']),
  );
  // counter
  ctx.fillStyle = '#5c3c28';
  ctx.fillRect(x + 2, 292, w - 4, 12);
  ctx.fillStyle = '#3c2719';
  ctx.fillRect(x + 2, 304, w - 4, 38);
  for (let i = 0; i < 6; i += 1) {
    const jx = x + 22 + i * 26;
    const tone = rng.pick(['#c9553f', '#e0a83f', '#6fb28a', '#b9c6d4']);
    fillRounded(ctx, jx - 8, 274, 16, 18, 5, alpha(tone, 0.9));
    fillRounded(ctx, jx - 9, 270, 18, 5, 2, '#2c1c14');
  }
  // hanging scale
  line(ctx, x + 60, y + 34, x + 60, y + 74, '#2b2118', 2);
  disc(ctx, x + 60, y + 78, 11, alpha('#c8b48a', 0.9), '#2b2118', 1.5);
  line(ctx, x + 60, y + 78, x + 44, y + 96, '#2b2118', 1.4);
  line(ctx, x + 60, y + 78, x + 76, y + 92, '#2b2118', 1.4);
  polygon(ctx, [[x + 36, y + 96], [x + 52, y + 96], [x + 48, y + 106], [x + 40, y + 106]], '#8f7a52');
}

/** The food cart in the middle: pot, bowls, ladle, wheels and the steam above it. */
function drawFoodCart(ctx, rng) {
  const cx = 252;
  contactShadow(ctx, cx, 436, 52, 8, 0.45);
  // cart body
  fillRounded(ctx, cx - 42, 386, 84, 44, 6, '#6b3f28');
  fillRounded(ctx, cx - 42, 386, 84, 10, 5, '#8a5636');
  line(ctx, cx - 40, 404, cx + 40, 404, alpha('#2a170e', 0.6), 2);
  // wheels
  for (const wx of [cx - 28, cx + 28]) {
    disc(ctx, wx, 434, 11, '#2a1d18', '#171010', 2);
    disc(ctx, wx, 434, 3.4, '#8f7a52');
    for (let spoke = 0; spoke < 4; spoke += 1) {
      const angle = (spoke * Math.PI) / 4;
      line(ctx, wx - Math.cos(angle) * 9, 434 - Math.sin(angle) * 9, wx + Math.cos(angle) * 9, 434 + Math.sin(angle) * 9, alpha('#c9b48a', 0.5), 1);
    }
  }
  // stove plate
  fillRounded(ctx, cx - 30, 378, 60, 9, 3, '#3a2a24');
  // the pot: size is a planted difference
  const potR = variantPanel ? 13 : 21;
  const potH = variantPanel ? 17 : 26;
  ellipse(ctx, DIFF.pot.x, DIFF.pot.y + potH * 0.42, potR * 1.05, 4, alpha('#000000', 0.35));
  fillRounded(ctx, DIFF.pot.x - potR, DIFF.pot.y - potH * 0.4, potR * 2, potH, potR * 0.5, '#8e9aa6');
  fillRounded(ctx, DIFF.pot.x - potR, DIFF.pot.y - potH * 0.4, potR * 2, 5, 3, '#b9c4cf');
  disc(ctx, DIFF.pot.x - potR * 0.35, DIFF.pot.y - potH * 0.1, potR * 0.32, alpha('#e8f0f6', 0.5));
  // ladle and bowls
  line(ctx, cx + 34, 372, cx + 48, 356, '#b9a06a', 2.2);
  ellipse(ctx, cx + 50, 354, 6, 4, '#c9b48a');
  for (let i = 0; i < 3; i += 1) {
    ellipse(ctx, cx + 30 + i * 9, 384 - i * 2, 5, 2.6, '#e8e2d4');
  }
  // steam
  drawSteam(ctx, rng, DIFF.pot.x + 2, DIFF.pot.y - potH * 0.6, 6, '#e8f2f8');
}

/** Left crate stack: the count is a planted difference (three crates vs four). */
function drawCrateStack(ctx) {
  const base = DIFF.crates;
  const size = 27;
  contactShadow(ctx, base.x, base.y + 24, 42, 7, 0.45);
  drawCrate(ctx, base.x - 14, base.y + 10, size, '#8a5a34');
  drawCrate(ctx, base.x + 14, base.y + 10, size, '#7d5030');
  drawCrate(ctx, base.x, base.y - 15, size, '#946038');
  applyDifferenceVariant(
    variantPanel,
    () => {},
    () => drawCrate(ctx, base.x - 14, base.y + 37, size, '#75482a'),
  );
  // sack leaning on the stack
  ellipse(ctx, base.x + 38, base.y + 20, 13, 16, '#b09268');
  ellipse(ctx, base.x + 38, base.y + 8, 8, 5, '#c9ab7c');
  line(ctx, base.x + 30, base.y + 26, base.x + 46, base.y + 26, alpha('#5a452c', 0.5), 1.4);
}

/** The alley cat on its crate; the whole animal is a planted missing-object difference. */
function drawCat(ctx) {
  applyDifferenceVariant(
    variantPanel,
    () => {},
    () => {
      const { x, y } = DIFF.cat;
      contactShadow(ctx, x, y + 30, 22, 5, 0.4);
      // crate the cat sits on
      drawCrate(ctx, x, y + 30, 38, '#7d5030');
      // tail
      ctx.beginPath();
      ctx.moveTo(x + 14, y + 18);
      ctx.quadraticCurveTo(x + 34, y + 10, x + 26, y - 4);
      ctx.strokeStyle = '#2b2b34';
      ctx.lineWidth = 6;
      ctx.lineCap = 'round';
      ctx.stroke();
      // body
      ellipse(ctx, x, y + 8, 17, 20, '#33333f');
      ellipse(ctx, x + 4, y + 12, 10, 13, alpha('#4a4a58', 0.8));
      // head
      disc(ctx, x - 2, y - 14, 12, '#3a3a48');
      polygon(ctx, [[x - 12, y - 22], [x - 8, y - 32], [x - 3, y - 23]], '#3a3a48');
      polygon(ctx, [[x + 3, y - 23], [x + 8, y - 32], [x + 12, y - 21]], '#3a3a48');
      disc(ctx, x - 6, y - 15, 2, '#c6ff7a');
      disc(ctx, x + 3, y - 15, 2, '#c6ff7a');
      line(ctx, x - 2, y - 10, x - 2, y - 7, alpha('#ffffff', 0.6), 1);
      // paws
      ellipse(ctx, x - 8, y + 26, 5, 3, '#33333f');
      ellipse(ctx, x + 7, y + 26, 5, 3, '#33333f');
    },
  );
}

/** Wet cobbles, puddles and the lantern light smeared across them. */
function drawWetGround(ctx, rng) {
  verticalGradient(ctx, 0, 336, W, 176, [
    [0, '#241a2b'],
    [1, '#171019'],
  ]);
  const stones = drawCobbles(ctx, rng, { x: -10, y: 340, w: W + 20, h: 172, rows: 8, columns: 15 });
  // light spill from the stalls
  ctx.save();
  ctx.globalAlpha = 0.18;
  for (const stone of stones) {
    if (stone.x > 40 && stone.x < 210) ellipse(ctx, stone.x, stone.y, stone.rx * 0.8, stone.ry * 0.6, '#ffb066');
    if (stone.x > 400 && stone.x < 580) ellipse(ctx, stone.x, stone.y, stone.rx * 0.8, stone.ry * 0.6, '#6fd6c8');
  }
  ctx.restore();
  // puddles
  const puddles = [
    { x: 330, y: 462, rx: 78, ry: 17 },
    { x: 74, y: 486, rx: 52, ry: 12 },
    { x: 500, y: 470, rx: 44, ry: 10 },
  ];
  for (const puddle of puddles) {
    ellipse(ctx, puddle.x, puddle.y, puddle.rx, puddle.ry, '#2b2440');
    ellipse(ctx, puddle.x, puddle.y, puddle.rx * 0.96, puddle.ry * 0.8, alpha('#3d3560', 0.7));
    ctx.save();
    ctx.globalAlpha = 0.5;
    for (let i = 0; i < 6; i += 1) {
      const sx = puddle.x - puddle.rx * 0.7 + i * (puddle.rx * 0.26);
      ellipse(ctx, sx, puddle.y - 2 + (i % 2) * 3, 3.4, 8.5, i % 2 === 0 ? '#ffb066' : '#ff7a9c');
    }
    ctx.restore();
    ellipse(ctx, puddle.x - puddle.rx * 0.3, puddle.y - puddle.ry * 0.2, puddle.rx * 0.3, 2, alpha('#e8f2ff', 0.18));
  }
  speckle(ctx, rng, { x: 0, y: 340, w: W, h: 172, count: 90, colour: '#ffd9a0', size: 1.2, alpha: 0.12 });
}

/** Late customers: dark silhouettes along the bottom edge, rim-lit by the lanterns. */
function drawCrowd(ctx, rng) {
  for (let i = 0; i < 11; i += 1) {
    const x = rng.float(-6, W + 6);
    const baseY = 508 + rng.float(-4, 4);
    const height = rng.float(34, 58);
    const sway = rng.float(-3, 3);
    const tone = i % 2 === 0 ? '#0f0b16' : '#141020';
    ellipse(ctx, x, baseY - height + 6, 7.5, 8.5, tone);
    fillRounded(ctx, x - 10 + sway, baseY - height + 12, 20, height - 10, 8, tone);
    ctx.save();
    ctx.globalAlpha = 0.5;
    ctx.strokeStyle = '#ff9f6e';
    ctx.lineWidth = 1.2;
    ctx.beginPath();
    ctx.arc(x, baseY - height + 6, 8.4, Math.PI * 1.15, Math.PI * 1.75);
    ctx.stroke();
    ctx.restore();
  }
}

/** A hanging shop sign with painted runes; the variant mirrors the glyphs. */
function drawHangingSign(ctx) {
  const { x, y } = DIFF.sign;
  line(ctx, x - 26, y - 60, x - 26, y - 22, '#2b2118', 2);
  line(ctx, x + 26, y - 60, x + 26, y - 22, '#2b2118', 2);
  fillRounded(ctx, x - 40, y - 24, 80, 46, 5, '#241a1a');
  strokeSignBoard(ctx, x, y);
  const mirrored = variantPanel;
  drawRuneWord(ctx, [1, 4, 2], x, y - 4, 16, '#ffd479', { lineWidth: 2, mirrored });
  drawRuneWord(ctx, [5, 6], x, y + 12, 10, alpha('#ffd479', 0.75), { lineWidth: 1.4, mirrored });
}

function strokeSignBoard(ctx, x, y) {
  ctx.strokeStyle = alpha('#ffb066', 0.55);
  ctx.lineWidth = 2;
  ctx.strokeRect(x - 37, y - 21, 74, 40);
  ctx.strokeStyle = alpha('#ffb066', 0.22);
  ctx.lineWidth = 1;
  ctx.strokeRect(x - 33, y - 17, 66, 32);
}

/** The whole alley, in painting order. `variant` true paints the right panel's changes. */
export function drawScene(ctx, rng, variant = false) {
  ctx.save();
  // The variant flag is read by the many small helpers, so it lives at module scope rather than being
  // threaded through every call; it is cleared before returning.
  variantPanel = variant === true;

  drawNightSky(ctx, rng);
  drawDistantCity(ctx, rng);
  drawAlleyWalls(ctx, rng);
  drawHangingLights(ctx, rng);

  // stall back walls
  ctx.fillStyle = alpha('#3a2130', 0.9);
  ctx.fillRect(6, 266, 194, 74);
  ctx.fillStyle = alpha('#2f2438', 0.9);
  ctx.fillRect(398, 244, 182, 62);

  drawLeftStall(ctx, rng);
  drawRightStall(ctx, rng);
  drawWetGround(ctx, rng);
  drawFoodCart(ctx, rng);
  drawCrateStack(ctx);
  drawCat(ctx);

  // wall lamp on the left facade: lit or dark is a planted difference
  drawWallLamp(ctx, DIFF.lamp.x, DIFF.lamp.y, { lit: !variantPanel, scale: 1.1 });

  drawHangingSign(ctx);
  drawCrowd(ctx, rng);

  // foreground detail: hanging beads, a bicycle wheel, scattered paper
  for (let i = 0; i < 7; i += 1) {
    const bx = 6 + i * 6;
    disc(ctx, bx, 96 + i * 5, 2.2, alpha('#ffd479', 0.7));
  }
  ctx.save();
  ctx.globalAlpha = 0.5;
  ctx.strokeStyle = '#6b5a7a';
  ctx.lineWidth = 1.6;
  ctx.beginPath();
  ctx.arc(560, 470, 16, 0, TAU);
  ctx.stroke();
  for (let spoke = 0; spoke < 8; spoke += 1) {
    const angle = (spoke * TAU) / 8;
    line(ctx, 560, 470, 560 + Math.cos(angle) * 15, 470 + Math.sin(angle) * 15, '#6b5a7a', 0.9);
  }
  ctx.restore();
  for (let i = 0; i < 5; i += 1) {
    polygon(ctx, [[212 + i * 7, 470 + (i % 3) * 6], [220 + i * 7, 468 + (i % 3) * 6], [218 + i * 7, 475 + (i % 3) * 6]], alpha('#e8dcc0', 0.35));
  }

  vignette(ctx, W, H, 0.5);
  ctx.restore();
  variantPanel = false;
}

/** Thumbnail for the title screen: the same picture at a smaller size. */
export function drawThumbnail(ctx, rng, width, height) {
  ctx.save();
  ctx.scale(width / W, height / H);
  drawScene(ctx, rng, false);
  ctx.restore();
}

export const size = { width: W, height: H };
export const palette = { sky: '#120b20', accent: '#ffb347' };
export const diff = DIFF;
export const draw = drawScene;
