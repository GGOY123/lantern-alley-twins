// Entry point for `node --test tests/`: it loads every test file in this folder so one command runs
// the whole suite (this Node release takes the directory as a path to a test entry, not a search root).
// Running `node --test` on its own discovers the *.test.js files directly.

import './differences.test.js';
import './hitTest.test.js';
import './gameState.test.js';
import './seededRandom.test.js';
import './sceneRender.test.js';
