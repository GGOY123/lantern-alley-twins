// Set 4 — Orbital Greenhouse: a glass-domed station ring where the last garden grows. Earth through
// the porthole, plant racks, a robot arm, watering drones, control lights and drifting dust. Thirteen
// planted differences; the right panel is the variant.

import { differenceById, applyDifferenceVariant } from '../differences.js';
import {
  TAU,
  alpha,
  contactShadow,
  disc,
  drawLeaf,
  drawRuneWord,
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

export const id = 'orbitalGreenhouse';
export const title = 'Orbital Greenhouse';
export const tagline = 'Space station ring';

const W = 588;
const H = 512;

let variantPanel = false;

const DIFF = {
  plants: differenceById(id, 'og-plant-count'),
  flower: differenceById(id, 'og-flower-color'),
  drone: differenceById(id, 'og-extra-drone'),
  panel: differenceById(id, 'og-panel-light'),
  sign: differenceById(id, 'og-sign-glyph'),
  pot: differenceById(id, 'og-pot-pattern'),
  arm: differenceById(id, 'og-arm-size'),
  earth: differenceById(id, 'og-earth-shift'),
  vent: differenceById(id, 'og-vent-open'),
  leaf: differenceById(id, 'og-leaf-missing'),
  pod: differenceById(id, 'og-extra-pod'),
  pipe: differenceById(id, 'og-pipe-color'),
  lamp: differenceById(id, 'og-lamp-lit'),
};

/** Deep space behind the glass: stars, a soft nebula and the station's own faint haze. */
function drawSpace(ctx, rng) {
  verticalGradient(ctx, 0, 0, W, H, [
    [0, '#04050d'],
    [0.45, '#0a1024'],
    [1, '#070a15'],
  ]);
  starField(ctx, rng, { x: 0, y: 0, w: W, h: 330, count: 140, colour: '#e8f0ff', maxRadius: 1.6 });
  ctx.save();
  ctx.globalCompositeOperation = 'lighter';
  for (let i = 0; i < 4; i += 1) {
    const nx = rng.float(60, 520);
    const ny = rng.float(20, 240);
    const gradient = ctx.createRadialGradient(nx, ny, 0, nx, ny, rng.float(70, 150));
    gradient.addColorStop(0, alpha(i % 2 === 0 ? '#5b3fa8' : '#1f7f9a', 0.16));
    gradient.addColorStop(1, alpha('#0a1024', 0));
    ctx.fillStyle = gradient;
    ctx.fillRect(nx - 170, ny - 170, 340, 340);
  }
  ctx.restore();
}

/** Earth seen through the round porthole; its position is a planted difference. */
function drawEarthWindow(ctx, rng) {
  const baseX = DIFF.earth.x;
  const baseY = DIFF.earth.y;
  const cx = variantPanel ? baseX + 16 : baseX;
  const cy = variantPanel ? baseY + 9 : baseY;
  // frame
  disc(ctx, baseX, baseY, 52, '#1a2436', '#4a5f7a', 3);
  for (let i = 0; i < 12; i += 1) {
    const angle = (i * TAU) / 12;
    disc(ctx, baseX + Math.cos(angle) * 46, baseY + Math.sin(angle) * 46, 2.2, '#8fa8c4');
  }
  // glass
  disc(ctx, baseX, baseY, 44, '#050810');
  // the planet
  radialGlow(ctx, cx, cy, 40, alpha('#6fc4ff', 0.35), alpha('#6fc4ff', 0));
  disc(ctx, cx, cy, 32, '#1c5fa8');
  ctx.save();
  ctx.beginPath();
  ctx.arc(cx, cy, 32, 0, TAU);
  ctx.clip();
  ellipse(ctx, cx - 8, cy - 12, 17, 11, '#3f8f5a');
  ellipse(ctx, cx + 12, cy + 8, 13, 9, '#4f9f5f');
  ellipse(ctx, cx + 4, cy - 18, 9, 6, '#5faf6a');
  ellipse(ctx, cx - 14, cy + 14, 10, 6, '#357f4a');
  ctx.globalAlpha = 0.35;
  for (let i = 0; i < 4; i += 1) {
    ellipse(ctx, cx - 20 + i * 12, cy - 6 + i * 5, 16, 3.4, '#ffffff', 0.3);
  }
  ctx.restore();
  // atmosphere rim
  ctx.beginPath();
  ctx.arc(cx, cy, 32, 0, TAU);
  ctx.strokeStyle = alpha('#9fe4ff', 0.6);
  ctx.lineWidth = 2;
  ctx.stroke();
  // glass highlight
  ctx.save();
  ctx.globalAlpha = 0.12;
  polygon(ctx, [[baseX - 38, baseY - 10], [baseX - 10, baseY - 40], [baseX + 6, baseY - 38], [baseX - 26, baseY - 2]], '#ffffff');
  ctx.restore();
  // a couple of far stars inside the porthole
  speckle(ctx, rng, { x: baseX - 44, y: baseY - 44, w: 88, h: 88, count: 18, colour: '#ffffff', size: 1.1, alpha: 0.5 });
}

/** The glass dome: ribs, a tinted pane and the ring beam it stands on. */
function drawDome(ctx) {
  ctx.save();
  // glass tint
  const gradient = ctx.createLinearGradient(0, 0, 0, 300);
  gradient.addColorStop(0, 'rgba(150, 230, 255, 0.10)');
  gradient.addColorStop(1, 'rgba(120, 200, 255, 0.02)');
  ctx.fillStyle = gradient;
  ctx.fillRect(0, 0, W, 300);
  // ribs
  for (let i = 0; i < 7; i += 1) {
    const x = -20 + i * 105;
    ctx.beginPath();
    ctx.moveTo(x, 300);
    ctx.quadraticCurveTo(x + 30, 60, x + 120, 6);
    ctx.strokeStyle = 'rgba(120, 180, 220, 0.28)';
    ctx.lineWidth = 5;
    ctx.stroke();
    ctx.strokeStyle = 'rgba(200, 240, 255, 0.18)';
    ctx.lineWidth = 1.4;
    ctx.stroke();
  }
  // horizontal band
  ctx.beginPath();
  ctx.moveTo(0, 300);
  ctx.quadraticCurveTo(W / 2, 214, W, 300);
  ctx.strokeStyle = 'rgba(150, 200, 235, 0.3)';
  ctx.lineWidth = 4;
  ctx.stroke();
  // ring beam
  fillRounded(ctx, 0, 296, W, 14, 3, '#1b2636');
  fillRounded(ctx, 0, 296, W, 5, 2, '#2f4258');
  for (let i = 0; i < 16; i += 1) {
    disc(ctx, 16 + i * 37, 303, 2.6, '#4f6a88');
  }
  ctx.restore();
}

/** Hanging work lamps along the beam; one of them is lit in the base panel only. */
function drawCeilingLamps(ctx) {
  const lamps = [
    { x: 90, y: 40, cord: 44 },
    { x: 230, y: 26, cord: 52 },
    { x: 380, y: 34, cord: 46 },
    { x: 500, y: 30, cord: 40 },
  ];
  for (const lamp of lamps) {
    line(ctx, lamp.x, lamp.y - lamp.cord, lamp.x, lamp.y, '#33475e', 2);
    polygon(ctx, [[lamp.x - 13, lamp.y], [lamp.x + 13, lamp.y], [lamp.x + 8, lamp.y + 9], [lamp.x - 8, lamp.y + 9]], '#3a4f68');
    radialGlow(ctx, lamp.x, lamp.y + 12, 46, 'rgba(180, 255, 210, 0.18)', 'rgba(180, 255, 210, 0)');
  }
  // the planted lamp: lit in the base picture, dead in the variant
  const { x, y } = DIFF.lamp;
  line(ctx, x, 12, x, y - 12, '#33475e', 2);
  if (!variantPanel) radialGlow(ctx, x, y, 52, 'rgba(200, 255, 220, 0.35)', 'rgba(200, 255, 220, 0)');
  polygon(ctx, [[x - 14, y - 12], [x + 14, y - 12], [x + 9, y], [x - 9, y]], variantPanel ? '#2f3b4a' : '#c8ffd8');
  fillRounded(ctx, x - 6, y - 15, 12, 4, 2, '#33475e');
}

/** Station wall panels and the big coolant pipe; the pipe's colour is a planted difference. */
function drawWalls(ctx, rng) {
  // left wall
  fillRounded(ctx, 0, 300, 74, 212, 4, '#111a28');
  ctx.strokeStyle = alpha('#5b7a99', 0.25);
  ctx.lineWidth = 1.4;
  for (let i = 0; i < 5; i += 1) ctx.strokeRect(6, 316 + i * 40, 62, 30);
  // coolant pipe
  const pipeColour = variantPanel ? '#d98a3a' : '#3a8f9a';
  fillRounded(ctx, DIFF.pipe.x - 9, 300, 18, 150, 8, pipeColour);
  fillRounded(ctx, DIFF.pipe.x - 9, 300, 7, 150, 4, alpha('#ffffff', 0.18));
  fillRounded(ctx, DIFF.pipe.x - 13, 352, 26, 9, 3, '#2a3648');
  disc(ctx, DIFF.pipe.x, 356, 4.4, '#8fa8c4');
  fillRounded(ctx, DIFF.pipe.x - 13, 408, 26, 9, 3, '#2a3648');
  // right wall
  fillRounded(ctx, 514, 300, 74, 212, 4, '#111a28');
  ctx.strokeStyle = alpha('#5b7a99', 0.25);
  for (let i = 0; i < 4; i += 1) ctx.strokeRect(520, 316 + i * 44, 62, 34);
  speckle(ctx, rng, { x: 0, y: 300, w: W, h: 212, count: 40, colour: '#8fe6f2', size: 1.2, alpha: 0.12 });
}

/** Floor: metal deck plates with seams and a scatter of soil. */
function drawDeck(ctx, rng) {
  verticalGradient(ctx, 0, 402, W, 110, [
    [0, '#1a2634'],
    [1, '#0d141e'],
  ]);
  ctx.save();
  ctx.strokeStyle = alpha('#6b8aa8', 0.22);
  ctx.lineWidth = 1.4;
  for (let i = 0; i <= 8; i += 1) {
    const y = 404 + i * 13.5;
    line(ctx, 0, y, W, y, alpha('#6b8aa8', 0.16), 1.2);
  }
  for (let i = 0; i <= 10; i += 1) {
    const x = i * 60;
    line(ctx, x, 404, x + 6, 512, alpha('#6b8aa8', 0.12), 1.2);
  }
  ctx.restore();
  // rubber mats under the beds
  fillRounded(ctx, 84, 424, 210, 22, 4, '#151f2b');
  fillRounded(ctx, 330, 430, 150, 18, 4, '#151f2b');
  speckle(ctx, rng, { x: 0, y: 400, w: W, h: 112, count: 70, colour: '#c8d8e8', size: 1.2, alpha: 0.12 });
}

/** A sprout: stem, two leaves and a bud. */
function drawSprout(ctx, x, y, size, tint) {
  line(ctx, x, y, x, y - size, '#3f8f5a', 2);
  drawLeaf(ctx, x, y - size * 0.55, size * 0.7, -0.7, tint);
  drawLeaf(ctx, x, y - size * 0.75, size * 0.6, Math.PI + 0.7, alpha(tint, 0.9));
  disc(ctx, x, y - size - 2, size * 0.16, '#8ef0a8');
}

/** Left plant rack; the number of sprouts in its top row is a planted difference. */
function drawPlantRack(ctx, rng) {
  const rackX = 92;
  const rackY = 300;
  const rackW = 132;
  // frame and shelves
  fillRounded(ctx, rackX, rackY, rackW, 8, 2, '#2a3a4d');
  fillRounded(ctx, rackX + 2, rackY + 8, 6, 112, 2, '#22303f');
  fillRounded(ctx, rackX + rackW - 8, rackY + 8, 6, 112, 2, '#22303f');
  fillRounded(ctx, rackX, 368, rackW, 6, 2, '#2a3a4d');
  fillRounded(ctx, rackX, 412, rackW, 8, 2, '#2a3a4d');
  // grow-light bars over both shelves
  for (const barY of [310, 376]) {
    fillRounded(ctx, rackX + 8, barY, rackW - 16, 5, 2, '#7fd0a0');
    radialGlow(ctx, rackX + rackW / 2, barY + 14, 66, 'rgba(140, 255, 180, 0.12)', 'rgba(140, 255, 180, 0)');
  }
  // lower shelf: six established plants
  for (let i = 0; i < 5; i += 1) {
    const px = rackX + 20 + i * 24;
    fillRounded(ctx, px - 8, 396, 16, 13, 3, '#7a4a30');
    drawSprout(ctx, px, 396, 13 + (i % 3) * 3, '#5fbf72');
  }
  // top row: five seedlings in the base picture, six in the variant
  const positions = [108, 124, 140, 156, 172, 188];
  const count = variantPanel ? positions.length : positions.length - 1;
  for (let i = 0; i < count; i += 1) {
    const px = positions[i];
    fillRounded(ctx, px - 8, 350, 16, 12, 3, '#8a5636');
    drawSprout(ctx, px, 350, 15 + (i % 2) * 3, '#6fd08a');
  }
  // trailing vines
  for (let i = 0; i < 2; i += 1) {
    const vx = rackX + 30 + i * 66;
    ctx.beginPath();
    ctx.moveTo(vx, rackY + 8);
    ctx.quadraticCurveTo(vx + 10, rackY + 24, vx + 2, rackY + 40);
    ctx.strokeStyle = '#3f8f5a';
    ctx.lineWidth = 1.6;
    ctx.stroke();
    drawLeaf(ctx, vx + 3, rackY + 34, 8, 0.6, '#4faf68');
  }
  // the planted row marker: a faint halo exactly where the sprout count changes
  radialGlow(ctx, DIFF.plants.x, DIFF.plants.y, 46, 'rgba(140, 255, 180, 0.10)', 'rgba(140, 255, 180, 0)');
  speckle(ctx, rng, { x: rackX, y: rackY, w: rackW, h: 120, count: 26, colour: '#c8ffd8', size: 1.1, alpha: 0.14 });
}

/** The big flowering plant; its bloom colour is a planted difference. */
function drawFlowerBed(ctx) {
  const { x, y } = DIFF.flower;
  contactShadow(ctx, x, y + 62, 30, 6, 0.3);
  fillRounded(ctx, x - 24, y + 34, 48, 28, 5, '#8a5636');
  fillRounded(ctx, x - 27, y + 30, 54, 8, 3, '#a06a44');
  line(ctx, x, y + 32, x, y + 4, '#3f8f5a', 3);
  drawLeaf(ctx, x, y + 22, 16, -0.9, '#4faf68');
  drawLeaf(ctx, x, y + 12, 14, Math.PI + 0.9, '#4faf68');
  const petal = variantPanel ? '#ffd166' : '#c77dff';
  for (let i = 0; i < 8; i += 1) {
    const angle = (i * TAU) / 8;
    ellipse(ctx, x + Math.cos(angle) * 11, y + Math.sin(angle) * 11, 8, 5.4, petal, angle);
  }
  disc(ctx, x, y, 7, '#ffb347');
  disc(ctx, x - 2, y - 2, 2.4, '#ffe9a8');
}

/** Pot with a planted surface pattern, plus a small tag. */
function drawPatternPot(ctx) {
  const { x, y } = DIFF.pot;
  contactShadow(ctx, x, y + 26, 22, 5, 0.3);
  ctx.save();
  fillRounded(ctx, x - 20, y - 16, 40, 42, 5, '#b8763f');
  ctx.save();
  roundedClip(ctx, x - 20, y - 16, 40, 42, 5);
  if (variantPanel) {
    for (let row = 0; row < 3; row += 1) {
      for (let col = 0; col < 4; col += 1) {
        disc(ctx, x - 14 + col * 10 + (row % 2) * 5, y - 8 + row * 12, 2.6, alpha('#5a3320', 0.75));
      }
    }
  } else {
    for (let col = 0; col < 5; col += 1) {
      ctx.fillStyle = alpha('#5a3320', 0.7);
      ctx.fillRect(x - 16 + col * 8, y - 16, 3, 42);
    }
  }
  ctx.restore();
  fillRounded(ctx, x - 23, y - 19, 46, 7, 3, '#c98a4f');
  ctx.restore();
  drawSprout(ctx, x, y - 16, 20, '#6fd08a');
}

function roundedClip(ctx, x, y, w, h, r) {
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
  ctx.clip();
}

/** A big leaf in the bed; missing from the variant panel. */
function drawBigLeaf(ctx) {
  applyDifferenceVariant(
    variantPanel,
    () => {},
    () => {
      const { x, y } = DIFF.leaf;
      contactShadow(ctx, x, y + 22, 24, 5, 0.25);
      drawLeaf(ctx, x - 26, y + 18, 44, -0.5, '#4faf68');
      drawLeaf(ctx, x - 20, y + 20, 34, 0.5, '#3f8f5a');
      line(ctx, x - 24, y + 20, x - 24, y + 30, '#3f8f5a', 2.4);
    },
  );
}

/** The robot arm; its claw is a planted size difference. */
function drawRobotArm(ctx) {
  const { x, y } = DIFF.arm;
  // base and mast
  fillRounded(ctx, x - 34, 372, 30, 34, 4, '#2f4258');
  fillRounded(ctx, x - 36, 366, 34, 9, 3, '#405a76');
  line(ctx, x - 19, 366, x - 4, y + 14, '#7a8fa8', 7);
  disc(ctx, x - 4, y + 14, 6, '#405a76');
  line(ctx, x - 4, y + 14, x - 2, y, '#7a8fa8', 6);
  // claw: bigger in the variant
  const claw = variantPanel ? 13 : 7;
  polygon(ctx, [[x - 8, y - 2], [x - 2, y - 6], [x + 6, y - 2], [x + 2, y + 6], [x - 6, y + 6]], '#c8d8e8', '#5b7a99', 1.4);
  line(ctx, x + 2, y - 4, x + claw, y - 10, '#c8d8e8', 3);
  line(ctx, x + 4, y + 2, x + claw + 2, y + 8, '#c8d8e8', 3);
  disc(ctx, x - 1, y + 1, 2.2, '#8ef0a8');
  // cable
  ctx.beginPath();
  ctx.moveTo(x - 34, 372);
  ctx.quadraticCurveTo(x - 60, 330, x - 40, 306);
  ctx.strokeStyle = alpha('#5b7a99', 0.7);
  ctx.lineWidth = 2;
  ctx.stroke();
}

/** Control panel with indicator lights; one lamp is a planted difference. */
function drawControlPanel(ctx) {
  const px = 466;
  const py = 356;
  fillRounded(ctx, px, py, 96, 68, 5, '#1b2636');
  fillRounded(ctx, px + 5, py + 5, 86, 34, 3, '#0c1420');
  // readout bars
  for (let i = 0; i < 8; i += 1) {
    const barHeight = 6 + ((i * 7) % 18);
    ctx.fillStyle = alpha(i % 3 === 0 ? '#8ef0a8' : '#5fd0e0', 0.75);
    ctx.fillRect(px + 10 + i * 10, py + 34 - barHeight, 5, barHeight);
  }
  for (let i = 0; i < 6; i += 1) {
    disc(ctx, px + 14 + i * 13, py + 50, 4, '#2a3a4d');
  }
  // knobs
  for (let i = 0; i < 3; i += 1) {
    disc(ctx, px + 22 + i * 26, py + 62, 6, '#405a76');
    line(ctx, px + 22 + i * 26, py + 62, px + 22 + i * 26 + 4, py + 58, '#c8d8e8', 1.6);
  }
  // the planted indicator: lit in the base picture, dark in the variant
  const { x, y } = DIFF.panel;
  if (!variantPanel) radialGlow(ctx, x, y, 26, 'rgba(255, 120, 120, 0.5)', 'rgba(255, 120, 120, 0)');
  disc(ctx, x, y, 6, variantPanel ? '#3a2a2a' : '#ff7a7a', '#0c1420', 1.4);
  disc(ctx, x - 1.6, y - 1.6, 1.8, alpha('#ffffff', variantPanel ? 0.15 : 0.7));
}

/** Floor vent: louvred shut in the base picture, flap open with a draft in the variant. */
function drawVent(ctx) {
  const { x, y } = DIFF.vent;
  fillRounded(ctx, x - 18, y - 14, 36, 28, 3, '#1b2636');
  ctx.strokeStyle = alpha('#8fa8c4', 0.5);
  ctx.lineWidth = 1.4;
  ctx.strokeRect(x - 16, y - 12, 32, 24);
  applyDifferenceVariant(
    variantPanel,
    () => {
      for (let i = 0; i < 4; i += 1) {
        line(ctx, x - 14, y - 8 + i * 6, x + 14, y - 8 + i * 6, alpha('#8fa8c4', 0.55), 2.2);
      }
    },
    () => {
      fillRounded(ctx, x - 15, y - 11, 30, 22, 2, '#070c14');
      polygon(ctx, [[x - 15, y + 10], [x - 15, y - 12], [x + 14, y - 12], [x + 6, y + 2]], '#5b7a99', '#8fa8c4', 1.2);
      ctx.save();
      ctx.globalAlpha = 0.35;
      for (let i = 0; i < 3; i += 1) {
        line(ctx, x - 4 + i * 6, y + 12, x - 12 + i * 8, y + 34, alpha('#bfe9ff', 0.7), 2);
      }
      ctx.restore();
    },
  );
}

/** Two drones in the variant panel, one in the base: the extra drone is a planted object. */
const DRONES = [
  { x: 0, y: 0, size: 1 },
  { x: 18, y: 16, size: 0.8 },
];

function drawDrone(ctx, x, y, size) {
  ctx.save();
  ctx.translate(x, y);
  ctx.scale(size, size);
  // rotors
  for (const side of [-1, 1]) {
    line(ctx, side * 8, -4, side * 18, -10, '#5b7a99', 2);
    ctx.beginPath();
    ctx.ellipse(side * 19, -11, 7, 2, 0, 0, TAU);
    ctx.strokeStyle = alpha('#c8d8e8', 0.7);
    ctx.lineWidth = 1.4;
    ctx.stroke();
  }
  fillRounded(ctx, -9, -6, 18, 12, 4, '#405a76');
  disc(ctx, 0, 0, 3.4, '#8ef0a8');
  // little water tank
  fillRounded(ctx, -5, 6, 10, 7, 2, '#5fd0e0');
  ctx.restore();
}

function drawDrones(ctx) {
  const { x, y } = DIFF.drone;
  const count = variantPanel ? DRONES.length : DRONES.length - 1;
  for (let i = 0; i < count; i += 1) {
    drawDrone(ctx, x + DRONES[i].x, y + DRONES[i].y, DRONES[i].size);
  }
}

/** A floating seed pod; only the variant panel has one drifting by. */
function drawSeedPod(ctx) {
  applyDifferenceVariant(
    variantPanel,
    () => {},
    () => {
      const { x, y } = DIFF.pod;
      radialGlow(ctx, x, y, 26, 'rgba(200, 255, 180, 0.18)', 'rgba(200, 255, 180, 0)');
      ellipse(ctx, x, y, 11, 8, '#c8e8a8', -0.4);
      line(ctx, x - 8, y + 4, x - 14, y + 12, alpha('#8ef0a8', 0.8), 1.4);
      drawLeaf(ctx, x + 4, y - 6, 10, -1.2, '#8ef0a8');
    },
  );
}

/** Wall plate with station runes; the variant mirrors them. */
function drawWallSign(ctx) {
  const { x, y } = DIFF.sign;
  fillRounded(ctx, x - 42, y - 18, 84, 36, 4, '#111a28');
  ctx.strokeStyle = alpha('#8fe6f2', 0.45);
  ctx.lineWidth = 1.6;
  ctx.strokeRect(x - 39, y - 15, 78, 30);
  drawRuneWord(ctx, [3, 0, 5, 2], x, y, 14, '#9fe4ff', { lineWidth: 1.8, mirrored: variantPanel });
  for (let i = 0; i < 2; i += 1) {
    disc(ctx, x - 44 + i * 88, y, 2.2, '#405a76');
  }
}

/** The whole greenhouse, in painting order. */
export function drawScene(ctx, rng, variant = false) {
  ctx.save();
  variantPanel = variant === true;

  drawSpace(ctx, rng);
  drawEarthWindow(ctx, rng);
  drawDome(ctx);
  drawCeilingLamps(ctx);
  drawWalls(ctx, rng);
  drawDeck(ctx, rng);

  // back trellis of vines
  for (let i = 0; i < 8; i += 1) {
    const vx = 100 + i * 58;
    ctx.beginPath();
    ctx.moveTo(vx, 296);
    ctx.quadraticCurveTo(vx + 14, 250, vx + 4, 214);
    ctx.strokeStyle = alpha('#3f8f5a', 0.5);
    ctx.lineWidth = 1.8;
    ctx.stroke();
    for (let k = 0; k < 3; k += 1) {
      drawLeaf(ctx, vx + 6, 226 + k * 22, 9, k % 2 === 0 ? 0.7 : -0.7, alpha('#4faf68', 0.6));
    }
  }

  drawPlantRack(ctx, rng);
  drawFlowerBed(ctx);
  drawPatternPot(ctx);
  drawBigLeaf(ctx);
  drawRobotArm(ctx);
  drawControlPanel(ctx);
  drawVent(ctx);
  drawDrones(ctx);
  drawSeedPod(ctx);
  drawWallSign(ctx);

  // foreground planting bed
  fillRounded(ctx, 320, 436, 168, 26, 6, '#2a2018');
  fillRounded(ctx, 320, 436, 168, 8, 3, '#3a2a1e');
  for (let i = 0; i < 7; i += 1) {
    drawSprout(ctx, 336 + i * 22, 440, 13 + (i % 3) * 2, '#6fd08a');
  }
  // watering line
  line(ctx, 100, 430, 300, 434, alpha('#5fd0e0', 0.5), 2);
  for (let i = 0; i < 6; i += 1) {
    disc(ctx, 112 + i * 32, 432 + i, 1.8, alpha('#bfe9ff', 0.7));
  }

  // drifting dust motes
  for (let i = 0; i < 26; i += 1) {
    const dx = rng.float(0, W);
    const dy = rng.float(120, 440);
    ctx.save();
    ctx.globalAlpha = rng.float(0.1, 0.4);
    disc(ctx, dx, dy, rng.float(0.6, 1.8), '#dff8ff');
    ctx.restore();
  }
  speckle(ctx, rng, { x: 0, y: 0, w: W, h: H, count: 70, colour: '#bff4ff', size: 1.1, alpha: 0.1 });

  vignette(ctx, W, H, 0.5);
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
export const palette = { space: '#04050d', accent: '#8ef0a8' };
export const diff = DIFF;
export const draw = drawScene;
