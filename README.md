# Senja Sweep — Brushbend Curling

[![make.fun](https://make.fun/badge/best-curling-game-20261228-2125.svg)](https://make.fun/bounty/best-curling-game-20261228-2125)
[![rank](https://make.fun/badge/best-curling-game-20261228-2125/jajanb923-netizen/best-curling-game-20261228-2125/rank.svg)](https://make.fun/bounty/best-curling-game-20261228-2125)
[![reward](https://make.fun/badge/best-curling-game-20261228-2125/jajanb923-netizen/best-curling-game-20261228-2125/reward.svg)](https://make.fun/bounty/best-curling-game-20261228-2125)

A complete curling match on a tropical sunset rink: **Senja** (you, red) vs
**Samudra** (CPU skip, blue). The named hook is **BRUSHBEND** — sweeping does
not only make a stone run farther, it visibly bends the stone's line toward
your brush, leaving a polished brush trail on the ice.

## How to play

- **Mouse** aims the line at the house; the dotted arc predicts the curl and
  the marker shows where that weight rests, unswept.
- **Hold click / SPACE** to charge weight (guard / draw / takeout zones are
  marked on the meter), **release** to deliver.
- **Q / E** choose out-turn / in-turn (which way the stone curls);
  **← →** fine aim, **↑ ↓** preset weight, **ENTER** deliver at preset.
- While your stone runs: **hold click / SPACE and move the mouse** to sweep —
  the brush side bends the stone (Brushbend) and it carries farther.
- **2 / 4 / 8** on the title screen picks match length (ends). **P** pause,
  **M** mute.

## Rules as played

8 stones per team per end, alternating; the hammer (last stone) starts with
you, passes to the team that did not score, and stays on a blank end. Only
the team with the stone closest to the button scores — one point per stone
closer than the opponent's best. A stone stopping short of the far hog line
without touching another is removed; stones past the back line or off the
side are out. One simplification, stated honestly: the free-guard zone is
not enforced — guards may be taken out at any time, keeping takeouts live
from the first stone. The Samudra skip calls draws, guards, freezes and
takeouts from the state of the house and sweeps its own stones.

Physics is simulated, not scripted: ice friction, spin curl that breaks late
as the stone slows, equal-mass elastic collisions with momentum transfer —
stones rest exactly where the physics says.

## Structure

Static, offline, no libraries, no network requests. Canvas 2D, procedural
WebAudio (granite rumble, stone click, brush swish, score chime).

- `game/index.html` — page shell
- `game/src/sheet-layout-ice.js` — sheet geometry, teams, pebbled-ice texture
- `game/src/stone-physics-curl.js` — friction, curl, collisions, arc prediction
- `game/src/sweeping-brushbend.js` — sweeping, Brushbend, brush trail, sweepers
- `game/src/match-ends-hammer.js` — ends, hammer, house counting, hog rule
- `game/src/ai-skip-strategy.js` — Samudra skip shot-calling and sweeping
- `game/src/render-sheet-house.js` — sunset arena, crowd, boards, sheet, house
- `game/src/render-stones-sweepers.js` — granite stones, curlers, brushes, impacts
- `game/src/hud-scoreboard.js` — scoreboard, weight meter, banners, panels
- `game/src/input-aim-power.js` — mouse/keyboard input, predicted curl arc
- `game/src/procedural-audio.js` — all sound, synthesized
- `game/src/screenshot-staging.js` — deterministic `?shot=` states
- `game/src/main-game-loop.js` — state machine and frame loop
- `main.ts` — copies `game/` + `screenshots/` to the output dir and writes
  `dossier.json` via the vendored `vendor/makefun-game.ts`

Run locally: serve the folder (`python3 -m http.server`) and open
`game/index.html`, or stage a screenshot state with `game/index.html?shot=cover`.
