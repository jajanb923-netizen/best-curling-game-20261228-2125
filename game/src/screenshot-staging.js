// Deterministic screenshot staging (?shot=cover|sweep|takeout|scoreboard).
// Each shot freezes a rich, honest game state — real stones placed by the
// same physics objects, a real brush trail, the real HUD — so the cover
// shows complete curling at a glance: sheet from above, house, both teams'
// stones, brush trail, end, hammer and score.

import { SHEET, makeSeededRandom } from './sheet-layout-ice.js';
import { createStone } from './stone-physics-curl.js';
import { layBrushTrail } from './sweeping-brushbend.js';

function placedStone(team, x, y, angle) {
  const stone = createStone(team, x, y);
  stone.delivered = true;
  stone.angle = angle;
  return stone;
}

// Lay a bending brush trail behind a running stone, as if swept hard.
function sweptTrailBehind(G, stone, bendDirection, rand) {
  const ghost = createStone(stone.team, stone.x - 330, stone.y - bendDirection * 86);
  ghost.vx = 300; ghost.vy = bendDirection * 26;
  for (let i = 0; i < 46; i++) {
    ghost.x += 7.4;
    ghost.y += bendDirection * (1.1 + i * 0.045);
    ghost.vy = bendDirection * (14 + i * 1.1);
    layBrushTrail(G.trail, ghost, bendDirection, rand);
  }
  // Fresh spray around the live stone.
  layBrushTrail(G.trail, stone, bendDirection, rand);
  layBrushTrail(G.trail, stone, bendDirection, rand);
}

function baseMatch(G, end, totals, hammer, delivered, endScores) {
  G.match.end = end;
  G.match.totals = totals;
  G.match.hammer = hammer;
  G.match.delivered = delivered;
  G.match.endScores = endScores;
  G.match.turnTeam = 0;
}

export function stageScreenshot(G, shot) {
  const rand = makeSeededRandom(987654);
  G.rand = rand;
  G.frozen = true;
  G.time = 12.4;
  G.phase = 'slide';
  G.stones = [];
  G.bursts = [];

  if (shot === 'cover') {
    baseMatch(G, 3, [4, 3], 0, [5, 6], [
      { senja: 2, samudra: 0, blank: false },
      { senja: 2, samudra: 3, blank: false },
    ]);
    // A live end: guards, counters in the house, shot stone blue on button.
    G.stones.push(
      placedStone(1, 862, 300, 0.7),    // centre guard
      placedStone(0, 884, 448, 2.1),    // corner guard
      placedStone(1, 972, 352, 1.2),    // Samudra shot stone
      placedStone(0, 1018, 402, 2.8),   // Senja counter
      placedStone(0, 936, 428, 0.4),
      placedStone(1, 1052, 318, 1.9),
      placedStone(0, 1088, 392, 2.4),
      placedStone(1, 918, 272, 0.9),
    );
    // The hero stone: Senja draw bending in under hard sweeping.
    const hero = placedStone(0, 724, 268, 0.5);
    hero.vx = 268; hero.vy = 58; hero.spin = 1; hero.moving = true;
    G.stones.push(hero);
    G.activeStone = hero;
    G.sweepingNow = true;
    G.sweepBend = 1;
    sweptTrailBehind(G, hero, 1, rand);
    G.banner = { text: 'BRUSHBEND!', sub: 'SWEEPING BENDS THE LINE INTO THE HOUSE', bornAt: G.time - 0.4, life: 99, color: '#ffd94d' };
    G.phaseLabel = 'SENJA TO PLAY — HAMMER STONE COMING';
  } else if (shot === 'sweep') {
    baseMatch(G, 2, [2, 1], 1, [4, 4], [{ senja: 2, samudra: 0, blank: false }]);
    G.stones.push(
      placedStone(0, 978, 366, 1.1),
      placedStone(1, 1026, 330, 2.2),
      placedStone(1, 852, 412, 0.3),
      placedStone(0, 1064, 414, 2.9),
      placedStone(1, 940, 452, 1.6),
    );
    const runner = placedStone(0, 806, 452, 0.8);
    runner.vx = 240; runner.vy = -64; runner.spin = -1; runner.moving = true;
    G.stones.push(runner);
    G.activeStone = runner;
    G.sweepingNow = true;
    G.sweepBend = -1;
    sweptTrailBehind(G, runner, -1, rand);
    G.banner = { text: 'SWEEP! SWEEP!', sub: 'HOLD + MOVE THE MOUSE TO BEND IT', bornAt: G.time - 0.4, life: 99, color: '#7ab5ff' };
    G.phaseLabel = 'DRAW COMING AROUND THE GUARD';
  } else if (shot === 'takeout') {
    baseMatch(G, 4, [5, 5], 0, [7, 8], [
      { senja: 2, samudra: 0, blank: false },
      { senja: 0, samudra: 3, blank: false },
      { senja: 3, samudra: 2, blank: false },
    ]);
    const victim = placedStone(1, 986, 356, 1.4);
    victim.vx = 190; victim.vy = 26; victim.moving = true;
    const shooter = placedStone(0, 948, 348, 0.2);
    shooter.vx = 74; shooter.vy = -58; shooter.spin = 1; shooter.moving = true;
    G.stones.push(
      placedStone(0, 1040, 420, 2.6),
      placedStone(1, 1078, 322, 0.6),
      placedStone(0, 922, 442, 1.8),
      placedStone(1, 868, 296, 2.3),
      victim, shooter,
    );
    G.activeStone = shooter;
    G.sweepingNow = false;
    G.bursts.push({ x: 968, y: 352, life: 0.42, maxLife: 0.55, seed: 0.7 });
    G.banner = { text: 'TAKEOUT!', sub: 'HAMMER STONE CLEARS THE BUTTON', bornAt: G.time - 0.3, life: 99, color: '#ff8a70' };
    G.phaseLabel = 'LAST STONE OF THE END';
  } else if (shot === 'scoreboard') {
    baseMatch(G, 4, [7, 5], 1, [8, 8], [
      { senja: 2, samudra: 0, blank: false },
      { senja: 0, samudra: 3, blank: false },
      { senja: 3, samudra: 2, blank: false },
      { senja: 2, samudra: 0, blank: false },
    ]);
    G.match.finished = true;
    G.match.winner = 0;
    // Full house at the count: Senja lying two closest.
    G.stones.push(
      placedStone(0, 976, 354, 0.9),
      placedStone(0, 1012, 388, 2.0),
      placedStone(1, 1046, 330, 1.3),
      placedStone(1, 934, 424, 2.7),
      placedStone(0, 1082, 402, 0.5),
      placedStone(1, 900, 300, 1.7),
      placedStone(0, 856, 380, 2.4),   // guard
      placedStone(1, 1108, 348, 0.2),
    );
    G.activeStone = null;
    G.sweepingNow = false;
    G.banner = { text: 'SENJA SCORES 2 — WINS 7–5!', sub: 'CLOSEST STONE TO THE BUTTON SCORES', bornAt: G.time - 0.4, life: 99, color: '#ffd94d' };
    G.phaseLabel = 'FINAL COUNT — END 4 OF 4';
  } else {
    return false;
  }
  G.aim.power = shot === 'takeout' ? 91 : 64;
  G.aim.spin = 1;
  return true;
}

export { SHEET };
