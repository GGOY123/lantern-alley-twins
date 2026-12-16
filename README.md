# Lantern Alley Twins

[![make.fun · best-spot-the-difference-game-20261216-0400](https://make.fun/badge/best-spot-the-difference-game-20261216-0400.svg)](https://make.fun/bounty/best-spot-the-difference-game-20261216-0400?utm_source=github&utm_medium=readme&utm_campaign=best-spot-the-difference-game-20261216-0400)
[![rank](https://make.fun/badge/best-spot-the-difference-game-20261216-0400/GGOY123/lantern-alley-twins/rank.svg)](https://make.fun/bounty/best-spot-the-difference-game-20261216-0400?utm_source=github&utm_medium=readme&utm_campaign=best-spot-the-difference-game-20261216-0400)
[![reward](https://make.fun/badge/best-spot-the-difference-game-20261216-0400/GGOY123/lantern-alley-twins/reward.svg)](https://make.fun/bounty/best-spot-the-difference-game-20261216-0400?utm_source=github&utm_medium=readme&utm_campaign=best-spot-the-difference-game-20261216-0400)

A spot-the-difference picture hunt drawn entirely with canvas: two near-identical panels side by
side, forty differences hidden across four hand-built illustrated sets.

MIT licensed · Built for make.fun · Canvas 2D · No dependencies · No network · No asset files

## How to play

Open `game/index.html` through any static file server (the page is plain ES modules, so
`file://` will not load them). Click a difference on **either** panel. A find turns gold on both
panels, pops sparks, plays a chime and grows your streak; a miss paints a red X, resets the streak
and costs five seconds.

- **Hint (H or the HINT button)** — pulses a ring over the quadrant that holds a difference, costs
  150 points and goes on a 20 second cooldown.
- **Magnifier** — a 2x lens follows the pointer over either panel, drawn from the same scene render.
- **Keyboard** — arrows or WASD move the crosshair, Enter or Space marks it, H buys a hint,
  P pauses, R restarts the current set.
- **Score** — points rise with the clock you have left and the streak you are on. Clearing a set
  banks four points per remaining second.
- **Timer** — the bar is green, turns amber under a minute and red under twenty seconds. Running out
  offers a retry of the same picture.

## The four sets

| # | Set | Differences | Time |
|---|-----|-------------|------|
| 1 | Lantern Alley — neon night market | 7 | 2:30 |
| 2 | Coral Post Office — underwater reef | 9 | 2:45 |
| 3 | Snowcap Village — winter dawn | 11 | 3:00 |
| 4 | Orbital Greenhouse — space station | 13 | 3:15 |

Every set mixes missing and extra objects, colour swaps, count and pattern changes, mirrored sign
glyphs, size and position shifts, lit or unlit lamps and open or closed props. The scenes are drawn
procedurally from a seed, so a run looks the same each time you open it while every prop still has
hundreds of pieces of texture, light and clutter.

## Screenshot states

`shots.json` lists the four deterministic frames used for the store shots. Append a query string to
the page to reproduce one, for example `?shot=cover&seed=7`:

- `cover` — set 1 mid-play, 4 LEFT, three rings, lens on the right panel.
- `reef` — set 2, 5 LEFT, lens on the left panel.
- `snow` — set 3, 6 LEFT, amber clock.
- `complete` — set 4 cleared, summary card, confetti and all thirteen rings.

The page raises `window.__shotReady = true` once the frame has been drawn, which is what a screenshot
runner waits on.

## Run and test

```sh
mkdir -p out && MAKEFUN_OUTPUT_DIR=out node main.ts   # copies game/ and screenshots/, writes dossier.json
node --test tests/                                     # difference data, hit tests, rules, seeded scenes
```

`main.ts` needs Node 22 or newer and no packages. It copies the static game beside the output and
hands it to the vendored make.fun dossier library. While `screenshots/` is still empty it copies
`game/`, says so, and defers `dossier.json` instead of inventing a placeholder image.

## Layout

```
main.ts                  entry point: copy game/, build dossier.json
vendor/makefun-game.ts   byte-identical make.fun dossier library
game/index.html          canvas, live status line, module entry
game/src/main.js         boot, resize, render loop, screenshot states
game/src/state.js        phases, clock, score, streak, hints
game/src/input.js        pointer, lens, crosshair, shortcut keys
game/src/hud.js          counter, timer, hint, streak, strips, cards
game/src/markers.js      rings, particles, ripples, confetti, lens
game/src/audio.js        generated WebAudio chimes
game/src/differences.js  difference data, hit testing, variant dispatch
game/src/seededRandom.js deterministic random and scene seeds
game/src/scenes/         the four pictures plus shared drawing helpers
tests/                   node:test suite for the rules and the data
```
