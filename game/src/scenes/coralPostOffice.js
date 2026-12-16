// Set 2 — Coral Post Office: an underwater reef branch office. Coral towers, a shell mailbox, a net of
// parcels, a treasure chest, a diver's helmet on a plinth, fish schools and rising bubbles. Nine
// planted differences; the right panel is the variant.

import { differenceById, applyDifferenceVariant } from '../differences.js';
import {
  TAU,
  alpha,
  contactShadow,
  disc,
  drawBubble,
  drawBubbleColumn,
  drawFish,
  drawRuneWord,
  drawStarShape,
  ellipse,
  fillRounded,
  line,
  polygon,
  radialGlow,
  speckle,
  verticalGradient,
  vignette,
} from './sceneKit.js';

export const id = 'coralPostOffice';
export const title = 'Coral Post Office';
export const tagline = 'Underwater reef';

const W = 588;
const H = 512;

let variantPanel = false;

const DIFF = {
  fish: differenceById(id, 'cp-fish-count'),
  coral: differenceById(id, 'cp-coral-color'),
  chest: differenceById(id, 'cp-chest-open'),
  helmet: differenceById(id, 'cp-helmet'),
  flag: differenceById(id, 'cp-flag-shift'),
  kelp: differenceById(id, 'cp-extra-kelp'),
  shell: differenceById(id, 'cp-shell-pattern'),
  sign: differenceById(id, 'cp-sign-glyph'),
  starfish: differenceById(id, 'cp-starfish-size'),
};

/** Open water: a teal column of light with darker edges and drifting motes. */
function drawWater(ctx, rng) {
  verticalGradient(ctx, 0, 0, W, H, [
    [0, '#0b4a5a'],
    [0.32, '#0e6272'],
    [0.66, '#0a4152'],
    [1, '#06222f'],
  ]);
  // sun shafts from the surface
  ctx.save();
  ctx.globalCompositeOperation = 'lighter';
  for (let i = 0; i < 7; i += 1) {
    const topX = 40 + i * 82 + rng.float(-16, 16);
    const width = rng.float(18, 46);
    const gradient = ctx.createLinearGradient(topX, 0, topX + 60, H);
    gradient.addColorStop(0, alpha('#a8f4ff', 0.16));
    gradient.addColorStop(0.55, alpha('#7fe3f5', 0.05));
    gradient.addColorStop(1, alpha('#7fe3f5', 0));
    ctx.fillStyle = gradient;
    ctx.beginPath();
    ctx.moveTo(topX, 0);
    ctx.lineTo(topX + width, 0);
    ctx.lineTo(topX + width + 96, H);
    ctx.lineTo(topX + 34, H);
    ctx.closePath();
    ctx.fill();
  }
  ctx.restore();
  speckle(ctx, rng, { x: 0, y: 0, w: W, h: H, count: 150, colour: '#bff4ff', size: 1.5, alpha: 0.16 });
}

/** Far reef: hazy coral shapes and the sand shelf behind everything. */
function drawDistantReef(ctx, rng) {
  ctx.save();
  ctx.globalAlpha = 0.35;
  for (let i = 0; i < 9; i += 1) {
    const x = rng.float(0, W);
    const height = rng.float(40, 130);
    polygon(ctx, [[x - 26, 392], [x - 12, 392 - height], [x, 392 - height * 0.7], [x + 14, 392 - height], [x + 30, 392]], '#0d5364');
  }
  ctx.restore();
  verticalGradient(ctx, 0, 330, W, 70, [
    [0, 'rgba(6, 60, 74, 0)'],
    [1, 'rgba(10, 74, 88, 0.55)'],
  ]);
}

/** Sand floor with ripples, pebbles and a scatter of shell grit. */
function drawSand(ctx, rng) {
  verticalGradient(ctx, 0, 396, W, 116, [
    [0, '#c9a97a'],
    [0.25, '#b8976a'],
    [1, '#8d7048'],
  ]);
  ctx.save();
  for (let i = 0; i < 16; i += 1) {
    const y = 402 + i * 7;
    ctx.globalAlpha = 0.16;
    ctx.strokeStyle = i % 2 === 0 ? '#fff2d0' : '#5a4326';
    ctx.lineWidth = 1.4;
    ctx.beginPath();
    for (let x = -10; x <= W + 10; x += 24) {
      ctx.lineTo(x, y + Math.sin((x + i * 13) * 0.05) * 2.6);
    }
    ctx.stroke();
  }
  ctx.restore();
  speckle(ctx, rng, { x: 0, y: 400, w: W, h: 108, count: 110, colour: '#fff0cc', size: 1.5, alpha: 0.3 });
  speckle(ctx, rng, { x: 0, y: 400, w: W, h: 108, count: 70, colour: '#4a3520', size: 1.6, alpha: 0.25 });
}

/** One branching coral: a trunk that splits into rounded arms. */
function drawCoralBranch(ctx, x, y, height, spread, colour, tipColour) {
  contactShadow(ctx, x, y + 2, spread * 0.8, 5, 0.3);
  ctx.save();
  ctx.strokeStyle = colour;
  ctx.lineCap = 'round';
  ctx.lineWidth = Math.max(5, spread * 0.18);
  ctx.beginPath();
  ctx.moveTo(x, y);
  ctx.quadraticCurveTo(x - spread * 0.2, y - height * 0.45, x - spread * 0.1, y - height);
  ctx.stroke();
  for (let i = 0; i < 5; i += 1) {
    const t = 0.2 + i * 0.16;
    const sx = x - spread * 0.12 * (1 - t);
    const sy = y - height * t;
    const dir = i % 2 === 0 ? -1 : 1;
    ctx.strokeStyle = colour;
    ctx.lineWidth = Math.max(3, spread * 0.1);
    ctx.beginPath();
    ctx.moveTo(sx, sy);
    ctx.quadraticCurveTo(sx + dir * spread * 0.5, sy - height * 0.1, sx + dir * spread * 0.72, sy - height * 0.24);
    ctx.stroke();
    disc(ctx, sx + dir * spread * 0.74, sy - height * 0.25, Math.max(3, spread * 0.1), tipColour);
  }
  disc(ctx, x - spread * 0.1, y - height - 2, Math.max(4, spread * 0.13), tipColour);
  ctx.restore();
}

/** A kelp strand: a wavy ribbon with leaves, `lean` bends it one way. */
function drawKelp(ctx, x, baseY, height, lean, colour = '#2f7a4f') {
  ctx.save();
  ctx.strokeStyle = colour;
  ctx.lineWidth = 4;
  ctx.lineCap = 'round';
  ctx.beginPath();
  ctx.moveTo(x, baseY);
  for (let i = 1; i <= 6; i += 1) {
    const t = i / 6;
    ctx.lineTo(x + Math.sin(t * 2.4) * lean * t, baseY - height * t);
  }
  ctx.stroke();
  for (let i = 1; i <= 5; i += 1) {
    const t = i / 6;
    const lx = x + Math.sin(t * 2.4) * lean * t;
    const ly = baseY - height * t;
    const side = i % 2 === 0 ? 1 : -1;
    ellipse(ctx, lx + side * 7, ly, 9, 4, alpha(colour, 0.9), side * 0.4);
  }
  ctx.restore();
}

/** A sea anemone: a dome of wavy tentacles. */
function drawAnemone(ctx, rng, x, y, size, colour) {
  disc(ctx, x, y, size * 0.4, alpha(colour, 0.9));
  for (let i = 0; i < 12; i += 1) {
    const angle = -Math.PI + (i / 11) * Math.PI;
    const length = size * rng.float(0.6, 1.1);
    ctx.beginPath();
    ctx.moveTo(x + Math.cos(angle) * size * 0.3, y + Math.sin(angle) * size * 0.2);
    ctx.quadraticCurveTo(
      x + Math.cos(angle) * size * 0.7,
      y + Math.sin(angle) * length * 0.8,
      x + Math.cos(angle) * size * 0.9 + rng.float(-2, 2),
      y + Math.sin(angle) * length,
    );
    ctx.strokeStyle = alpha(colour, 0.85);
    ctx.lineWidth = 2;
    ctx.lineCap = 'round';
    ctx.stroke();
  }
}

/** A scallop shell; `pattern` 'stripes' or 'dots' is a planted difference. */
function drawScallopShell(ctx, x, y, size, pattern, base = '#f0c9a8') {
  contactShadow(ctx, x, y + size * 0.32, size * 0.8, 4, 0.25);
  ctx.save();
  ctx.beginPath();
  ctx.moveTo(x - size, y + size * 0.26);
  ctx.quadraticCurveTo(x - size * 0.9, y - size * 0.62, x, y - size * 0.5);
  ctx.quadraticCurveTo(x + size * 0.9, y - size * 0.62, x + size, y + size * 0.26);
  ctx.quadraticCurveTo(x, y + size * 0.62, x - size, y + size * 0.26);
  ctx.closePath();
  ctx.fillStyle = base;
  ctx.fill();
  ctx.save();
  ctx.clip();
  if (pattern === 'dots') {
    for (let row = 0; row < 2; row += 1) {
      for (let col = 0; col < 5; col += 1) {
        disc(ctx, x - size * 0.6 + col * size * 0.3, y - size * 0.1 + row * size * 0.26, size * 0.09, alpha('#c96a52', 0.85));
      }
    }
  } else {
    for (let i = 0; i < 6; i += 1) {
      const px = x - size * 0.75 + i * size * 0.3;
      ctx.beginPath();
      ctx.moveTo(px, y + size * 0.6);
      ctx.quadraticCurveTo(px + size * 0.06, y - size * 0.1, px + size * 0.16, y - size * 0.5);
      ctx.strokeStyle = alpha('#c96a52', 0.8);
      ctx.lineWidth = size * 0.08;
      ctx.stroke();
    }
  }
  ctx.restore();
  ctx.strokeStyle = alpha('#8a4a38', 0.6);
  ctx.lineWidth = 1.6;
  ctx.stroke();
  ctx.restore();
}

/** The reef post office: coral arch, tiled roof, counter, parcels and the hanging sign. */
function drawPostOffice(ctx, rng) {
  // coral arch behind the booth
  drawCoralBranch(ctx, 226, 380, 120, 46, '#c9635f', '#f0a08a');
  drawCoralBranch(ctx, 402, 380, 140, 50, '#b8556f', '#f08fa8');
  // booth body
  fillRounded(ctx, 248, 176, 148, 200, 10, '#1f5f6b');
  fillRounded(ctx, 248, 176, 148, 200, 10, null);
  ctx.strokeStyle = alpha('#8fe6f2', 0.35);
  ctx.lineWidth = 2;
  ctx.strokeRect(252, 180, 140, 192);
  // roof: layered tiles
  for (let row = 0; row < 4; row += 1) {
    const y = 158 - row * 9;
    const inset = row * 7;
    polygon(ctx, [[238 + inset, y], [406 - inset, y], [398 - inset, y - 12], [246 + inset, y - 12]], row % 2 === 0 ? '#2d7f8c' : '#276e7a');
  }
  // windows and counter
  fillRounded(ctx, 266, 196, 46, 52, 5, '#0d3c47');
  fillRounded(ctx, 266, 196, 46, 52, 5, null);
  ctx.strokeStyle = alpha('#a8f0ff', 0.4);
  ctx.lineWidth = 1.4;
  ctx.strokeRect(266, 196, 46, 52);
  line(ctx, 289, 196, 289, 248, alpha('#a8f0ff', 0.3), 1.2);
  line(ctx, 266, 222, 312, 222, alpha('#a8f0ff', 0.3), 1.2);
  fillRounded(ctx, 332, 200, 44, 34, 4, '#0f4652');
  drawRuneWord(ctx, [3, 6], 354, 217, 13, alpha('#ffe9a8', 0.7), { lineWidth: 1.4 });
  // counter
  fillRounded(ctx, 240, 300, 164, 16, 4, '#3d8b93');
  fillRounded(ctx, 240, 316, 164, 62, 4, '#22646f');
  line(ctx, 244, 330, 400, 330, alpha('#8fe6f2', 0.25), 1.6);
  // parcels on the counter
  for (let i = 0; i < 4; i += 1) {
    const px = 254 + i * 34;
    const py = 292 - (i % 2) * 6;
    fillRounded(ctx, px, py, 26, 18, 2, i % 2 === 0 ? '#d9b98a' : '#c9a878');
    line(ctx, px + 13, py, px + 13, py + 18, alpha('#6b4a2a', 0.7), 1.6);
    line(ctx, px, py + 9, px + 26, py + 9, alpha('#6b4a2a', 0.5), 1.2);
  }
  // parcel net hanging from the roof
  line(ctx, 386, 168, 424, 196, alpha('#c9b48a', 0.8), 1.4);
  for (let i = 0; i < 3; i += 1) {
    const nx = 400 + (i % 2) * 18;
    const ny = 210 + i * 16;
    fillRounded(ctx, nx, ny, 24, 20, 2, '#cfae7c');
    line(ctx, nx + 12, ny, nx + 12, ny + 20, alpha('#7a5a34', 0.6), 1.2);
  }
  // sign above the roof; mirrored glyphs are a planted difference
  const { x, y } = DIFF.sign;
  fillRounded(ctx, x - 56, y - 18, 112, 36, 6, '#123f4a');
  ctx.strokeStyle = alpha('#8fe6f2', 0.55);
  ctx.lineWidth = 2;
  ctx.strokeRect(x - 53, y - 15, 106, 30);
  drawRuneWord(ctx, [1, 4, 2, 6], x, y, 15, '#ffe9a8', { lineWidth: 2, mirrored: variantPanel });
  // starfish stuck to the booth
  drawStarShape(ctx, 272, 268, 11, 0.46, 5, '#e2705a', -Math.PI / 2 + 0.3);
  speckle(ctx, rng, { x: 248, y: 176, w: 148, h: 200, count: 40, colour: '#bff4ff', size: 1.2, alpha: 0.18 });
}

/** The shell mailbox on its stalk; the little flag's height is a planted difference. */
function drawMailbox(ctx) {
  const bx = 330;
  const by = 330;
  contactShadow(ctx, bx, 402, 30, 6, 0.3);
  // stalk
  fillRounded(ctx, bx - 6, by + 10, 12, 62, 4, '#2f6b74');
  // shell box
  ctx.save();
  ctx.beginPath();
  ctx.moveTo(bx - 30, by + 12);
  ctx.quadraticCurveTo(bx - 34, by - 22, bx, by - 24);
  ctx.quadraticCurveTo(bx + 34, by - 22, bx + 30, by + 12);
  ctx.quadraticCurveTo(bx, by + 24, bx - 30, by + 12);
  ctx.closePath();
  ctx.fillStyle = '#e8b9a0';
  ctx.fill();
  ctx.strokeStyle = '#a5654f';
  ctx.lineWidth = 2;
  ctx.stroke();
  for (let i = 0; i < 5; i += 1) {
    ctx.beginPath();
    ctx.moveTo(bx - 22 + i * 11, by + 14);
    ctx.quadraticCurveTo(bx - 14 + i * 11, by - 12, bx - 8 + i * 11, by - 20);
    ctx.strokeStyle = alpha('#a5654f', 0.5);
    ctx.lineWidth = 1.2;
    ctx.stroke();
  }
  // slot
  fillRounded(ctx, bx - 16, by - 6, 32, 5, 2, '#5a3226');
  ctx.restore();
  // flag: down in the base picture, raised in the variant
  const flagY = variantPanel ? 268 : 292;
  line(ctx, bx + 24, by + 6, bx + 24, flagY, '#3a2a22', 2.4);
  polygon(ctx, [[bx + 24, flagY], [bx + 42, flagY + 6], [bx + 24, flagY + 12]], '#e2705a');
}

/** Diver helmet on a plinth; the helmet itself is a planted missing object. */
function drawDiverHelmet(ctx) {
  const { x, y } = DIFF.helmet;
  // plinth always present
  fillRounded(ctx, x - 24, y + 26, 48, 34, 4, '#2f6b74');
  fillRounded(ctx, x - 28, y + 22, 56, 9, 3, '#3d8b93');
  line(ctx, x - 20, y + 40, x + 20, y + 40, alpha('#a8f0ff', 0.3), 1.2);
  applyDifferenceVariant(
    variantPanel,
    () => {},
    () => {
      contactShadow(ctx, x, y + 24, 20, 5, 0.3);
      disc(ctx, x, y, 21, '#b8c9a8');
      disc(ctx, x, y, 21, null);
      ctx.beginPath();
      ctx.arc(x, y, 21, 0, TAU);
      ctx.strokeStyle = '#6b7a5f';
      ctx.lineWidth = 3;
      ctx.stroke();
      // viewport
      disc(ctx, x, y - 1, 13, '#0d3c47', '#8f9f7f', 2.4);
      disc(ctx, x - 4, y - 4, 4, alpha('#a8f0ff', 0.5));
      // bolts
      for (let i = 0; i < 8; i += 1) {
        const angle = (i * TAU) / 8;
        disc(ctx, x + Math.cos(angle) * 17, y + Math.sin(angle) * 17, 2, '#e8f0d8');
      }
      // collar
      fillRounded(ctx, x - 16, y + 16, 32, 8, 3, '#8f9f7f');
    },
  );
}

/** The treasure chest: lid closed in the base picture, thrown open with a glow in the variant. */
function drawChest(ctx) {
  const { x, y } = DIFF.chest;
  contactShadow(ctx, x, y + 22, 36, 7, 0.35);
  // body
  fillRounded(ctx, x - 30, y - 4, 60, 28, 4, '#8a5a34');
  fillRounded(ctx, x - 30, y + 16, 60, 8, 3, '#6b4426');
  line(ctx, x - 26, y + 2, x + 26, y + 2, alpha('#3a2210', 0.6), 1.4);
  // metal bands and lock
  fillRounded(ctx, x - 22, y - 4, 5, 28, 1, '#c9b06a');
  fillRounded(ctx, x + 17, y - 4, 5, 28, 1, '#c9b06a');
  fillRounded(ctx, x - 5, y + 6, 10, 9, 2, '#e0c878');
  applyDifferenceVariant(
    variantPanel,
    () => {
      // closed lid
      ctx.beginPath();
      ctx.moveTo(x - 30, y - 4);
      ctx.quadraticCurveTo(x - 28, y - 24, x, y - 24);
      ctx.quadraticCurveTo(x + 28, y - 24, x + 30, y - 4);
      ctx.closePath();
      ctx.fillStyle = '#9a6a40';
      ctx.fill();
      ctx.strokeStyle = '#5a3a20';
      ctx.lineWidth = 2;
      ctx.stroke();
    },
    () => {
      // open lid tipped back, gold spilling out
      radialGlow(ctx, x, y - 10, 44, 'rgba(255, 224, 130, 0.55)', 'rgba(255, 224, 130, 0)');
      polygon(ctx, [[x - 30, y - 4], [x - 34, y - 30], [x + 20, y - 36], [x + 30, y - 4]], '#9a6a40', '#5a3a20', 2);
      for (let i = 0; i < 9; i += 1) {
        disc(ctx, x - 20 + (i * 37) % 44, y - 2 - (i % 3) * 5, 3.4, i % 2 === 0 ? '#ffe08a' : '#ffcf5a');
      }
      disc(ctx, x - 8, y - 12, 5, '#fff2b0');
    },
  );
}

/** Eight fish in the base panel, nine in the variant: one extra fish in the school. */
const SCHOOL = [
  { x: -34, y: -14, size: 11, flip: false },
  { x: -6, y: -26, size: 9, flip: true },
  { x: 22, y: -8, size: 12, flip: false },
  { x: -20, y: 14, size: 10, flip: true },
  { x: 10, y: 20, size: 8, flip: false },
  { x: 34, y: 12, size: 9, flip: true },
  { x: -2, y: 2, size: 7, flip: false },
  { x: 26, y: -28, size: 8, flip: true },
  { x: -36, y: 22, size: 9, flip: false },
];

function drawFishSchool(ctx) {
  const { x, y } = DIFF.fish;
  const count = variantPanel ? SCHOOL.length : SCHOOL.length - 1;
  const colours = ['#ffd166', '#ff9f6e', '#8ef0d0', '#ffe9a8', '#ff8fa3'];
  for (let i = 0; i < count; i += 1) {
    const fish = SCHOOL[i];
    drawFish(ctx, x + fish.x, y + fish.y, fish.size, colours[i % colours.length], alpha(colours[i % colours.length], 0.65), fish.flip);
  }
}

/** Coral towers, kelp and anemones that fill the corners. */
function drawReefFrame(ctx, rng) {
  // left coral cluster
  drawCoralBranch(ctx, 34, 430, 96, 40, '#c9635f', '#f0a08a');
  drawCoralBranch(ctx, 78, 424, 64, 28, '#b8556f', '#f08fa8');
  // right coral cluster; this one's colour is a planted difference
  applyDifferenceVariant(
    variantPanel,
    () => drawCoralBranch(ctx, DIFF.coral.x, DIFF.coral.y + 96, 150, 54, '#b8556f', '#f08fa8'),
    () => drawCoralBranch(ctx, DIFF.coral.x, DIFF.coral.y + 96, 150, 54, '#e0913f', '#ffd08a'),
  );
  drawCoralBranch(ctx, 556, 430, 92, 34, '#c9635f', '#f0a08a');
  // kelp forest along both edges
  const kelp = [
    [16, 470, 130, 12],
    [40, 466, 96, -10],
    [560, 470, 120, -14],
    [536, 468, 84, 10],
  ];
  for (const [x, baseY, height, lean] of kelp) drawKelp(ctx, x, baseY, height, lean);
  // extra kelp strand: only the variant panel has it
  applyDifferenceVariant(
    variantPanel,
    () => {},
    () => drawKelp(ctx, DIFF.kelp.x, 340, 96, 16, '#3f9a63'),
  );
  // anemones and urchins
  drawAnemone(ctx, rng, 190, 462, 20, '#d9788f');
  drawAnemone(ctx, rng, 430, 470, 17, '#ffb347');
  for (let i = 0; i < 3; i += 1) {
    const ux = 300 + i * 26;
    const uy = 472 + (i % 2) * 8;
    disc(ctx, ux, uy, 9, '#3a2a44');
    for (let s = 0; s < 10; s += 1) {
      const angle = (s * TAU) / 10;
      line(ctx, ux, uy, ux + Math.cos(angle) * 13, uy + Math.sin(angle) * 9, '#2a1d33', 1.4);
    }
  }
}

/** The whole reef, in painting order. */
export function drawScene(ctx, rng, variant = false) {
  ctx.save();
  variantPanel = variant === true;

  drawWater(ctx, rng);
  drawDistantReef(ctx, rng);
  drawSand(ctx, rng);
  drawReefFrame(ctx, rng);
  drawPostOffice(ctx, rng);
  drawChest(ctx);
  drawMailbox(ctx);
  drawDiverHelmet(ctx);
  drawFishSchool(ctx);

  // shells on the sand: the big one's pattern is a planted difference
  drawScallopShell(ctx, DIFF.shell.x, DIFF.shell.y, 22, variantPanel ? 'dots' : 'stripes');
  drawScallopShell(ctx, 168, 486, 13, 'stripes', '#e8d0b8');
  drawScallopShell(ctx, 372, 492, 11, 'dots', '#f0d8c0');
  drawScallopShell(ctx, 520, 480, 9, 'stripes', '#e0c8b0');

  // starfish: small in the base panel, large in the variant
  const starRadius = variantPanel ? 24 : 13;
  drawStarShape(ctx, DIFF.starfish.x, DIFF.starfish.y, starRadius, 0.46, 5, '#e2705a', -Math.PI / 2 + 0.4);
  drawStarShape(ctx, 208, 492, 9, 0.46, 5, '#f0a08a', -Math.PI / 2 + 0.9);

  // bubbles: fixed columns so both panels match
  drawBubbleColumn(ctx, rng, { x: 210, y: 430, count: 9, spread: 16, rise: 130 });
  drawBubbleColumn(ctx, rng, { x: 452, y: 402, count: 7, spread: 12, rise: 110 });
  drawBubbleColumn(ctx, rng, { x: 96, y: 380, count: 6, spread: 10, rise: 90 });
  for (let i = 0; i < 14; i += 1) {
    drawBubble(ctx, rng.float(0, W), rng.float(20, 380), rng.float(1.2, 3.6));
  }

  // small background fish and drifting motes
  for (let i = 0; i < 9; i += 1) {
    const fx = rng.float(20, W - 20);
    const fy = rng.float(60, 330);
    drawFish(ctx, fx, fy, rng.float(4, 6.5), alpha('#bff4ff', 0.5), alpha('#8fe6f2', 0.4), rng.chance(0.5));
  }
  speckle(ctx, rng, { x: 0, y: 0, w: W, h: H, count: 120, colour: '#e8ffff', size: 1.3, alpha: 0.14 });

  vignette(ctx, W, H, 0.55);
  ctx.restore();
  variantPanel = false;
}

/** Thumbnail for the title screen. */
export function drawThumbnail(ctx, rng, width, height) {
  ctx.save();
  ctx.scale(width / W, height / H);
  drawScene(ctx, rng, false);
  ctx.restore();
}

export const size = { width: W, height: H };
export const palette = { water: '#0b4a5a', accent: '#4fd6c8' };
export const diff = DIFF;
export const draw = drawScene;
