// The illustration layer, exercised without a browser: a recording 2D context proves each scene
// paints hundreds of elements, that the seeded render is repeatable, and that the variant panel really
// differs from the base panel.

import assert from 'node:assert/strict';
import test from 'node:test';

import { createRandom, sceneSeed } from '../game/src/seededRandom.js';
import * as lanternAlley from '../game/src/scenes/lanternAlley.js';
import * as coralPostOffice from '../game/src/scenes/coralPostOffice.js';
import * as snowcapVillage from '../game/src/scenes/snowcapVillage.js';
import * as orbitalGreenhouse from '../game/src/scenes/orbitalGreenhouse.js';

const SCENES = [lanternAlley, coralPostOffice, snowcapVillage, orbitalGreenhouse];

/** A canvas 2D context that records every call and accepts every property the scenes set. */
function createRecordingContext() {
  const calls = [];
  const context = { calls };
  const methods = [
    'save', 'restore', 'beginPath', 'closePath', 'moveTo', 'lineTo', 'quadraticCurveTo', 'bezierCurveTo',
    'arc', 'arcTo', 'ellipse', 'rect', 'roundRect', 'fill', 'stroke', 'clip', 'fillRect', 'strokeRect',
    'clearRect', 'fillText', 'strokeText', 'translate', 'scale', 'rotate', 'setTransform', 'setLineDash',
    'drawImage', 'createPattern',
  ];
  for (const name of methods) {
    context[name] = (...args) => {
      calls.push([name, ...args]);
    };
  }
  const gradient = () => ({ addColorStop() {} });
  context.createLinearGradient = gradient;
  context.createRadialGradient = gradient;
  context.measureText = (text) => ({ width: String(text).length * 9 });
  return context;
}

function paint(scene, seed, variant) {
  const context = createRecordingContext();
  scene.drawScene(context, createRandom(sceneSeed(seed, 0)), variant);
  return context.calls;
}

test('every scene paints a dense picture, not a few flat shapes', () => {
  for (const scene of SCENES) {
    const calls = paint(scene, 7, false);
    assert.ok(calls.length > 400, `${scene.title} only made ${calls.length} drawing calls`);
    const fills = calls.filter(([name]) => name === 'fill' || name === 'fillRect').length;
    const strokes = calls.filter(([name]) => name === 'stroke' || name === 'strokeRect').length;
    assert.ok(fills > 120, `${scene.title} has only ${fills} filled shapes`);
    assert.ok(strokes > 60, `${scene.title} has only ${strokes} strokes`);
  }
});

test('the same seed paints exactly the same panel twice', () => {
  for (const scene of SCENES) {
    assert.deepEqual(paint(scene, 7, false), paint(scene, 7, false));
    assert.deepEqual(paint(scene, 11, true), paint(scene, 11, true));
  }
});

test('a different seed changes the scenery', () => {
  for (const scene of SCENES) {
    assert.notDeepEqual(paint(scene, 7, false), paint(scene, 8, false));
  }
});

test('the variant panel differs from the base panel', () => {
  for (const scene of SCENES) {
    const base = paint(scene, 7, false);
    const variant = paint(scene, 7, true);
    assert.notDeepEqual(base, variant, `${scene.title} paints the same picture on both panels`);
    // and the difference is a small part of a big picture, not a wholly different scene
    const sharedPrefix = base.findIndex((call, index) => JSON.stringify(call) !== JSON.stringify(variant[index]));
    assert.ok(sharedPrefix > 40, `${scene.title} diverges after only ${sharedPrefix} calls`);
  }
});

test('each scene exports the metadata and difference list the game uses', () => {
  for (const scene of SCENES) {
    assert.equal(typeof scene.id, 'string');
    assert.equal(typeof scene.title, 'string');
    assert.equal(typeof scene.tagline, 'string');
    assert.equal(scene.size.width, 588);
    assert.equal(scene.size.height, 512);
    assert.ok(scene.diff && Object.keys(scene.diff).length > 0, `${scene.id} exposes its difference coordinates`);
    for (const difference of Object.values(scene.diff)) {
      assert.ok(Number.isFinite(difference.x) && Number.isFinite(difference.y));
    }
  }
});

test('title thumbnails paint without a browser', () => {
  for (const scene of SCENES) {
    const context = createRecordingContext();
    scene.drawThumbnail(context, createRandom(sceneSeed(7, 0)), 264, 198);
    assert.ok(context.calls.length > 300);
    assert.ok(
      context.calls.some(([name, a, b]) => name === 'scale' && a === 264 / 588 && b === 198 / 512),
      'the thumbnail is the same picture scaled down',
    );
  }
});
