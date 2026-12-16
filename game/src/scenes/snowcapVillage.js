// Set 3 — Snowcap Village: dawn over a mountain hamlet. Layered peaks, log cabins with smoking
// chimneys, pines, a snowman, a sled and the first snowfall. Eleven planted differences; the right
// panel is the variant.

import { differenceById, applyDifferenceVariant } from '../differences.js';
import {
  TAU,
  alpha,
  contactShadow,
  disc,
  drawBricks,
  drawFlake,
  drawPine,
  drawRuneWord,
  drawWindow,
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

export const id = 'snowcapVillage';
export const title = 'Snowcap Village';
export const tagline = 'Dawn over the pass';

const W = 588;
const H = 512;

let variantPanel = false;

const DIFF = {
  smoke: differenceById(id, 'sv-smoke-count'),
  window: differenceById(id, 'sv-window-pattern'),
  scarf: differenceById(id, 'sv-scarf-color'),
  arm: differenceById(id, 'sv-snowman-arm'),
  sled: differenceById(id, 'sv-sled'),
  sign: differenceById(id, 'sv-sign-glyph'),
  lamp: differenceById(id, 'sv-lamp-lit'),
  pine: differenceById(id, 'sv-pine-size'),
  door: differenceById(id, 'sv-door-open'),
  birds: differenceById(id, 'sv-bird-count'),
  fence: differenceById(id, 'sv-extra-fence'),
};

/** Dawn: peach horizon under a violet sky, one low sun and a few early clouds. */
function drawDawnSky(ctx, rng) {
  verticalGradient(ctx, 0, 0, W, 330, [
    [0, '#2b2452'],
    [0.3, '#5b3f6b'],
    [0.58, '#a5636b'],
    [0.8, '#e39a72'],
    [1, '#ffd9a8'],
  ]);
  radialGlow(ctx, 470, 150, 170, 'rgba(255, 214, 150, 0.45)', 'rgba(255, 214, 150, 0)');
  disc(ctx, 470, 150, 34, '#fff0c4');
  starField(ctx, rng, { x: 0, y: 0, w: W, h: 130, count: 34, colour: '#ffffff', maxRadius: 1.2 });
  // thin clouds
  ctx.save();
  for (let i = 0; i < 5; i += 1) {
    const cx = rng.float(0, W);
    const cy = rng.float(40, 180);
    ctx.globalAlpha = rng.float(0.08, 0.2);
    ellipse(ctx, cx, cy, rng.float(40, 96), rng.float(5, 11), '#ffd9c0');
  }
  ctx.restore();
}

/** Three ranges of peaks, each paler and further away, all capped with snow. */
function drawMountains(ctx, rng) {
  const ranges = [
    { y: 300, colour: '#4b4a72', cap: '#b9b6d8', height: 150, step: 120 },
    { y: 320, colour: '#3d3d63', cap: '#cfd4ee', height: 120, step: 96 },
    { y: 340, colour: '#2f3354', cap: '#e8eeff', height: 86, step: 74 },
  ];
  for (const range of ranges) {
    let x = -40;
    while (x < W + 60) {
      const peakX = x + rng.float(-14, 14);
      const peakY = range.y - range.height * rng.float(0.65, 1.15);
      const half = range.step * rng.float(0.6, 0.95);
      polygon(ctx, [[x - half, range.y], [peakX, peakY], [x + half, range.y]], range.colour);
      // snow cap: the top third of the peak
      polygon(ctx, [
        [peakX, peakY],
        [peakX + half * 0.34, peakY + range.height * 0.26],
        [peakX + half * 0.12, peakY + range.height * 0.2],
        [peakX - half * 0.08, peakY + range.height * 0.3],
        [peakX - half * 0.3, peakY + range.height * 0.22],
      ], range.cap);
      x += range.step * rng.float(0.8, 1.15);
    }
    ctx.fillStyle = alpha(range.colour, 0.55);
    ctx.fillRect(0, range.y - 4, W, 12);
  }
  // haze at the foot of the ranges
  verticalGradient(ctx, 0, 320, W, 40, [
    [0, 'rgba(255, 214, 178, 0.35)'],
    [1, 'rgba(255, 214, 178, 0)'],
  ]);
}

/** The snow field: rolling drifts, a path, footprints and glitter. */
function drawSnowField(ctx, rng) {
  verticalGradient(ctx, 0, 336, W, 176, [
    [0, '#dce6f7'],
    [0.4, '#e8f0ff'],
    [1, '#c3d2ea'],
  ]);
  // drifts
  for (let i = 0; i < 7; i += 1) {
    const dx = rng.float(-20, W);
    const dy = 360 + i * 22 + rng.float(-8, 8);
    ellipse(ctx, dx, dy, rng.float(50, 110), rng.float(9, 18), alpha('#ffffff', rng.float(0.3, 0.6)));
  }
  // a trodden path curving to the door
  ctx.save();
  ctx.strokeStyle = alpha('#a9bcd8', 0.5);
  ctx.lineWidth = 26;
  ctx.lineCap = 'round';
  ctx.beginPath();
  ctx.moveTo(40, 512);
  ctx.quadraticCurveTo(150, 430, 200, 350);
  ctx.stroke();
  ctx.strokeStyle = alpha('#f6faff', 0.35);
  ctx.lineWidth = 14;
  ctx.stroke();
  ctx.restore();
  // footprints along the path
  for (let i = 0; i < 12; i += 1) {
    const t = i / 11;
    const px = 44 + t * 150 + Math.sin(t * 3) * 8;
    const py = 508 - t * 156;
    ellipse(ctx, px + (i % 2 === 0 ? -5 : 5), py, 3.4, 2.2, alpha('#9fb3d1', 0.55));
  }
  speckle(ctx, rng, { x: 0, y: 340, w: W, h: 172, count: 130, colour: '#ffffff', size: 1.6, alpha: 0.55 });
}

/** A log cabin: walls, snow-loaded roof, window, door, chimney. */
function drawCabin(ctx, rng, { x, y, w, h, logColour = '#7a4a2e', roofColour = '#4a2f26', windowPattern = 'cross', doorOpen = false, chimney = true, glow = true }) {
  const roofHeight = h * 0.52;
  contactShadow(ctx, x + w / 2, y + h + 2, w * 0.56, 9, 0.25);
  // walls
  ctx.fillStyle = logColour;
  ctx.fillRect(x, y, w, h);
  for (let row = 0; row < Math.floor(h / 13); row += 1) {
    const ly = y + row * 13;
    ctx.fillStyle = alpha('#3a2014', 0.35);
    ctx.fillRect(x, ly, w, 1.6);
    ctx.fillStyle = alpha('#c98a56', 0.18);
    ctx.fillRect(x, ly + 2, w, 1.4);
  }
  // gable
  polygon(ctx, [[x - 4, y], [x + w / 2, y - roofHeight * 0.55], [x + w + 4, y]], logColour);
  // roof
  polygon(ctx, [[x - 12, y], [x + w / 2, y - roofHeight], [x + w + 12, y]], roofColour);
  // snow on the roof
  polygon(ctx, [
    [x - 16, y - 2],
    [x + w / 2, y - roofHeight - 8],
    [x + w + 16, y - 2],
    [x + w + 8, y + 4],
    [x + w / 2, y - roofHeight + 6],
    [x - 8, y + 4],
  ], '#f4f8ff');
  polygon(ctx, [[x - 8, y + 2], [x + w / 2, y - roofHeight + 4], [x + w + 8, y + 2], [x + w + 2, y + 6], [x + w / 2, y - roofHeight + 10], [x - 2, y + 6]], alpha('#c3d2ea', 0.5));
  // chimney
  if (chimney) {
    const cx = x + w * 0.43;
    const chimneyTop = y - roofHeight * 0.78;
    ctx.fillStyle = '#6b4a3a';
    ctx.fillRect(cx - 9, chimneyTop, 18, roofHeight * 0.8);
    drawBricks(ctx, rng, { x: cx - 9, y: chimneyTop, w: 18, h: roofHeight * 0.8, rows: 6, columns: 3, colour: '#7a5544', mortar: '#4a2f26' });
    ctx.fillStyle = '#f4f8ff';
    ctx.fillRect(cx - 11, chimneyTop - 5, 22, 6);
  }
  // window
  const wx = x + w * 0.3;
  const wy = y + h * 0.22;
  drawWindow(ctx, wx, wy, w * 0.22, h * 0.26, { pattern: windowPattern, glass: glow ? '#ffcf7a' : '#6b7a92' });
  // door
  const dx = x + w * 0.6;
  const dw = w * 0.2;
  const dh = h * 0.44;
  if (doorOpen) {
    ctx.fillStyle = '#2a1a12';
    ctx.fillRect(dx, y + h - dh, dw, dh);
    ctx.fillStyle = '#ffcf7a';
    ctx.fillRect(dx + 3, y + h - dh + 3, dw - 6, dh - 6);
    polygon(ctx, [[dx, y + h - dh], [dx - dw * 0.7, y + h - dh * 0.86], [dx - dw * 0.7, y + h - 4], [dx, y + h]], '#8a5636');
    line(ctx, dx - dw * 0.62, y + h - dh * 0.6, dx - dw * 0.1, y + h - dh * 0.66, alpha('#3a2014', 0.5), 1.2);
  } else {
    ctx.fillStyle = '#5a3524';
    ctx.fillRect(dx, y + h - dh, dw, dh);
    ctx.fillStyle = alpha('#2a1a12', 0.5);
    ctx.fillRect(dx + dw * 0.18, y + h - dh + 4, dw * 0.6, dh - 8);
    disc(ctx, dx + dw * 0.78, y + h - dh * 0.5, 2, '#e8c878');
  }
  // snow drift against the wall
  ellipse(ctx, x + w * 0.2, y + h + 2, w * 0.3, 8, alpha('#ffffff', 0.7));
}

/** A snowman: three balls, coal eyes, carrot nose, twig arms, scarf and hat. */
function drawSnowman(ctx) {
  const cx = 402;
  const baseY = 396;
  contactShadow(ctx, cx, baseY, 32, 7, 0.2);
  disc(ctx, cx, baseY - 28, 30, '#f2f7ff');
  disc(ctx, cx, baseY - 66, 22, '#f8fbff');
  disc(ctx, cx, baseY - 94, 16, '#fbfdff');
  // shading
  ctx.save();
  ctx.globalAlpha = 0.35;
  ellipse(ctx, cx + 12, baseY - 24, 14, 20, '#b8c9e0');
  ellipse(ctx, cx + 9, baseY - 62, 10, 14, '#b8c9e0');
  ctx.restore();
  // eyes, nose, smile
  disc(ctx, cx - 6, baseY - 98, 2, '#2a2a34');
  disc(ctx, cx + 5, baseY - 98, 2, '#2a2a34');
  polygon(ctx, [[cx, baseY - 93], [cx + 14, baseY - 90], [cx, baseY - 87]], '#f08a3c');
  for (let i = 0; i < 4; i += 1) disc(ctx, cx - 6 + i * 4, baseY - 82 + (i % 2), 1.2, '#2a2a34');
  // buttons
  for (let i = 0; i < 3; i += 1) disc(ctx, cx, baseY - 62 + i * 9, 1.8, '#3a3a48');
  // scarf: red in the base panel, green in the variant
  const scarf = variantPanel ? '#3f9a63' : '#c0392b';
  fillRounded(ctx, cx - 18, baseY - 80, 36, 8, 4, scarf);
  polygon(ctx, [[cx + 10, baseY - 76], [cx + 20, baseY - 52], [cx + 10, baseY - 50], [cx + 4, baseY - 74]], scarf);
  // twig arm: present in the base panel, missing in the variant
  applyDifferenceVariant(
    variantPanel,
    () => {},
    () => {
      line(ctx, cx + 18, baseY - 68, cx + 44, baseY - 82, '#4a3220', 3);
      line(ctx, cx + 34, baseY - 76, cx + 40, baseY - 88, '#4a3220', 2.2);
    },
  );
  line(ctx, cx - 18, baseY - 68, cx - 38, baseY - 78, '#4a3220', 3);
  line(ctx, cx - 32, baseY - 74, cx - 36, baseY - 86, '#4a3220', 2.2);
  // hat
  fillRounded(ctx, cx - 16, baseY - 112, 32, 5, 2, '#2f2f3c');
  fillRounded(ctx, cx - 10, baseY - 126, 20, 15, 3, '#2f2f3c');
}

/** A wooden sled with runners; absent from the variant panel (a planted missing object). */
function drawSled(ctx) {
  applyDifferenceVariant(
    variantPanel,
    () => {},
    () => {
      const { x, y } = DIFF.sled;
      contactShadow(ctx, x, y + 16, 34, 6, 0.25);
      // runners
      ctx.strokeStyle = '#8f6a44';
      ctx.lineWidth = 3.4;
      ctx.beginPath();
      ctx.moveTo(x - 34, y + 14);
      ctx.quadraticCurveTo(x - 42, y - 2, x - 30, y - 4);
      ctx.stroke();
      ctx.beginPath();
      ctx.moveTo(x - 30, y + 10);
      ctx.lineTo(x + 32, y + 10);
      ctx.stroke();
      // slats
      for (let i = 0; i < 5; i += 1) {
        fillRounded(ctx, x - 26 + i * 12, y - 6, 9, 14, 2, i % 2 === 0 ? '#a87848' : '#96683c');
      }
      line(ctx, x - 26, y + 4, x + 26, y + 4, alpha('#4a3220', 0.5), 1.4);
      // rope
      ctx.strokeStyle = '#d9c7a8';
      ctx.lineWidth = 1.6;
      ctx.beginPath();
      ctx.moveTo(x + 30, y + 6);
      ctx.quadraticCurveTo(x + 44, y + 10, x + 48, y + 2);
      ctx.stroke();
    },
  );
}

/** A village signpost with runes; the variant mirrors the glyphs. */
function drawSignpost(ctx) {
  const { x, y } = DIFF.sign;
  contactShadow(ctx, x, 300, 22, 6, 0.25);
  ctx.fillStyle = '#6b4a32';
  ctx.fillRect(x - 4, y + 6, 8, 300 - y);
  fillRounded(ctx, x - 44, y - 20, 88, 40, 4, '#7a5538');
  ctx.strokeStyle = alpha('#3a2214', 0.7);
  ctx.lineWidth = 2;
  ctx.strokeRect(x - 41, y - 17, 82, 34);
  drawRuneWord(ctx, [4, 2, 6], x, y - 2, 14, '#ffe9b0', { lineWidth: 1.8, mirrored: variantPanel });
  drawRuneWord(ctx, [1, 0], x, y + 12, 9, alpha('#ffe9b0', 0.75), { lineWidth: 1.2, mirrored: variantPanel });
  // snow on the board
  fillRounded(ctx, x - 44, y - 22, 88, 6, 3, '#f4f8ff');
}

/** A lamp post: lit in the base panel, dark in the variant. */
function drawLampPost(ctx) {
  const { x, y } = DIFF.lamp;
  contactShadow(ctx, x, y + 78, 14, 5, 0.25);
  ctx.fillStyle = '#3a3a48';
  ctx.fillRect(x - 3, y - 6, 6, 84);
  fillRounded(ctx, x - 10, y + 70, 20, 7, 3, '#2a2a36');
  if (!variantPanel) {
    radialGlow(ctx, x, y, 62, 'rgba(255, 214, 120, 0.5)', 'rgba(255, 214, 120, 0)');
  }
  fillRounded(ctx, x - 12, y - 30, 24, 26, 4, variantPanel ? '#5a5a68' : '#ffd479');
  fillRounded(ctx, x - 14, y - 34, 28, 6, 3, '#2a2a36');
  polygon(ctx, [[x - 14, y - 30], [x + 14, y - 30], [x, y - 44]], '#2a2a36');
}

/** A rail fence; one extra post appears in the variant. */
function drawFence(ctx) {
  const x = 20;
  const y = 372;
  ctx.fillStyle = '#6b4a32';
  for (let i = 0; i < 4; i += 1) {
    ctx.fillRect(x + i * 22, y - 26, 5, 30);
    ctx.fillStyle = '#f4f8ff';
    ctx.fillRect(x + i * 22 - 1, y - 29, 7, 4);
    ctx.fillStyle = '#6b4a32';
  }
  line(ctx, x - 2, y - 18, x + 70, y - 18, '#7a5538', 3);
  line(ctx, x - 2, y - 6, x + 70, y - 6, '#7a5538', 3);
  applyDifferenceVariant(
    variantPanel,
    () => {},
    () => {
      const { x: fx, y: fy } = DIFF.fence;
      ctx.fillStyle = '#6b4a32';
      ctx.fillRect(fx - 2, fy - 8, 5, 30);
      ctx.fillStyle = '#f4f8ff';
      ctx.fillRect(fx - 3, fy - 11, 7, 4);
      line(ctx, fx - 10, fy + 4, fx + 10, fy + 4, '#7a5538', 2.4);
    },
  );
}

/** Two birds in the base panel, three in the variant. */
const BIRDS = [
  { x: -26, y: 6, size: 7 },
  { x: 14, y: -8, size: 5.5 },
  { x: 34, y: 12, size: 6 },
];

function drawBirds(ctx) {
  const { x, y } = DIFF.birds;
  const count = variantPanel ? BIRDS.length : BIRDS.length - 1;
  ctx.strokeStyle = alpha('#2b2452', 0.85);
  ctx.lineCap = 'round';
  for (let i = 0; i < count; i += 1) {
    const bird = BIRDS[i];
    ctx.lineWidth = 1.8;
    ctx.beginPath();
    ctx.moveTo(x + bird.x - bird.size, y + bird.y);
    ctx.quadraticCurveTo(x + bird.x - bird.size * 0.4, y + bird.y - bird.size * 0.7, x + bird.x, y + bird.y);
    ctx.quadraticCurveTo(x + bird.x + bird.size * 0.4, y + bird.y - bird.size * 0.7, x + bird.x + bird.size, y + bird.y);
    ctx.stroke();
  }
}

/** Chimney smoke: four puffs in the base panel, five in the variant. */
const SMOKE = [
  { x: -4, y: 0, r: 7 },
  { x: 6, y: -16, r: 9 },
  { x: -6, y: -34, r: 11 },
  { x: 4, y: -54, r: 13 },
  { x: -8, y: -76, r: 15 },
];

function drawChimneySmoke(ctx) {
  const { x, y } = DIFF.smoke;
  const count = variantPanel ? SMOKE.length : SMOKE.length - 1;
  ctx.save();
  for (let i = 0; i < count; i += 1) {
    const puff = SMOKE[i];
    ctx.globalAlpha = 0.3 - i * 0.035;
    disc(ctx, x + puff.x, y + puff.y, puff.r, '#e8eef8');
  }
  ctx.restore();
}

/** Pines standing in the snow, including the one whose height is a planted difference. */
function drawPines(ctx, rng) {
  const fixed = [
    { x: 24, y: 402, h: 74 },
    { x: 62, y: 392, h: 56 },
    { x: 470, y: 404, h: 66 },
    { x: 552, y: 416, h: 88 },
    { x: 344, y: 360, h: 54 },
    { x: 300, y: 348, h: 42 },
  ];
  for (const pine of fixed) drawPine(ctx, pine.x, pine.y, pine.h);
  // the planted size change
  drawPine(ctx, DIFF.pine.x, 414, variantPanel ? 96 : 58);
  // a scatter of small pines along the back
  for (let i = 0; i < 9; i += 1) {
    const px = rng.float(0, W);
    const py = 356 + rng.float(-4, 18);
    drawPine(ctx, px, py, rng.float(18, 32));
  }
}

/** The whole village, in painting order. */
export function drawScene(ctx, rng, variant = false) {
  ctx.save();
  variantPanel = variant === true;

  drawDawnSky(ctx, rng);
  drawMountains(ctx, rng);
  drawBirds(ctx);
  drawSnowField(ctx, rng);
  drawPines(ctx, rng);

  drawCabin(ctx, rng, { x: 82, y: 236, w: 158, h: 96, windowPattern: 'cross', chimney: true, doorOpen: variantPanel });
  drawCabin(ctx, rng, {
    x: 218,
    y: 226,
    w: 104,
    h: 104,
    logColour: '#6b4228',
    windowPattern: variantPanel ? 'grid' : 'cross',
  });
  drawCabin(ctx, rng, { x: 400, y: 232, w: 112, h: 84, logColour: '#84502f', chimney: false, glow: true });

  drawChimneySmoke(ctx);
  drawFence(ctx);
  drawSignpost(ctx);
  drawLampPost(ctx);
  drawSnowman(ctx);
  drawSled(ctx);

  // falling snow: fixed flake field so both panels match exactly
  for (let i = 0; i < 90; i += 1) {
    const fx = rng.float(0, W);
    const fy = rng.float(0, H);
    const size = rng.float(0.9, 2.6);
    drawFlake(ctx, fx, fy, size, '#ffffff', rng.float(0.25, 0.8));
  }
  speckle(ctx, rng, { x: 0, y: 340, w: W, h: 172, count: 80, colour: '#ffffff', size: 1.5, alpha: 0.4 });

  // foreground snow bank
  polygon(ctx, [[-10, 512], [-10, 492], [90, 476], [220, 494], [360, 478], [500, 492], [W + 10, 480], [W + 10, 512]], '#eef4ff');
  polygon(ctx, [[-10, 512], [-10, 500], [120, 488], [280, 502], [430, 488], [W + 10, 496], [W + 10, 512]], '#ffffff');

  vignette(ctx, W, H, 0.45);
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
export const palette = { sky: '#2b2452', accent: '#9ec7ff' };
export const diff = DIFF;
export const draw = drawScene;
