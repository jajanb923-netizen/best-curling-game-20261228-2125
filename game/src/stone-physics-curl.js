// Stone physics: friction, spin-driven curl, and elastic stone-on-stone
// collisions with momentum transfer. Stones rest exactly where this says —
// there is no scripted stopping, so weight and line are honest skills.

import { SHEET, isOutOfPlay } from './sheet-layout-ice.js';

export const ICE_FRICTION = 58;        // px/s^2 deceleration on pebbled ice
export const SWEPT_FRICTION = 24;      // sweeping melts a film: stone runs far
export const CURL_ACCEL = 17;          // lateral accel at full curl, px/s^2
export const BRUSHBEND_ACCEL = 30;     // sweeping bends the line toward the brush
export const RESTITUTION = 0.93;       // granite-on-granite liveliness
export const STOP_SPEED = 4;           // below this a stone is at rest

let nextStoneId = 1;

export function createStone(team, x, y) {
  return {
    id: nextStoneId++, team, x, y, vx: 0, vy: 0,
    spin: 0, angle: 0, moving: false, delivered: false, removed: false,
    hitSomething: false, bornAt: 0,
  };
}

export function stoneSpeed(stone) {
  return Math.hypot(stone.vx, stone.vy);
}

// Launch a delivered stone: power 0..100 maps to release speed so that a
// draw to the button sits near 57 and a firm takeout near 88.
export function releaseStone(stone, aimAngle, power, spin) {
  const speed = 90 + (power / 100) * 380;
  stone.vx = Math.cos(aimAngle) * speed;
  stone.vy = Math.sin(aimAngle) * speed;
  stone.spin = spin;
  stone.moving = true;
  stone.delivered = true;
  stone.hitSomething = false;
  return speed;
}

// One physics step for every stone. `sweep` is null or
// { stoneId, bendDirection } for the stone currently being swept.
export function stepStonePhysics(stones, dt, sweep, events) {
  const sub = 3;
  const h = dt / sub;
  for (let s = 0; s < sub; s++) {
    for (const stone of stones) {
      if (stone.removed || !stone.moving) continue;
      const speed = stoneSpeed(stone);
      if (speed <= STOP_SPEED) { stone.vx = 0; stone.vy = 0; stone.moving = false; continue; }
      const ux = stone.vx / speed, uy = stone.vy / speed;
      const swept = sweep && sweep.stoneId === stone.id;
      const friction = swept ? SWEPT_FRICTION : ICE_FRICTION;
      // Curl grows as the stone slows — the classic late break.
      const curlFactor = Math.max(0, 1 - speed / 620);
      const curl = stone.spin * CURL_ACCEL * (0.35 + 0.85 * curlFactor);
      // Brushbend: hard sweeping pulls the line toward the brush side.
      const bend = swept ? sweep.bendDirection * BRUSHBEND_ACCEL : 0;
      // Lateral direction is perpendicular to travel.
      const lx = -uy, ly = ux;
      stone.vx += (lx * (curl + bend) - ux * friction) * h;
      stone.vy += (ly * (curl + bend) - uy * friction) * h;
      stone.x += stone.vx * h;
      stone.y += stone.vy * h;
      stone.angle += stone.spin * h * 1.6;
      if (stoneSpeed(stone) <= STOP_SPEED) { stone.vx = 0; stone.vy = 0; stone.moving = false; }
    }
    resolveStoneCollisions(stones, events);
  }
  for (const stone of stones) {
    if (!stone.removed && stone.delivered && isOutOfPlay(stone)) {
      stone.removed = true;
      stone.moving = false;
      if (events) events.push({ type: 'out', stone });
    }
  }
}

// Equal-mass elastic collisions: exchange the normal component of velocity
// (scaled by restitution), keep the tangential component — so a thin hit
// rolls the shooter sideways and a nose hit drives straight through.
export function resolveStoneCollisions(stones, events) {
  const minDist = SHEET.stoneR * 2;
  for (let i = 0; i < stones.length; i++) {
    const a = stones[i];
    if (a.removed) continue;
    for (let j = i + 1; j < stones.length; j++) {
      const b = stones[j];
      if (b.removed) continue;
      const dx = b.x - a.x, dy = b.y - a.y;
      const d2 = dx * dx + dy * dy;
      if (d2 >= minDist * minDist || d2 === 0) continue;
      const d = Math.sqrt(d2);
      const nx = dx / d, ny = dy / d;
      const overlap = (minDist - d) / 2;
      a.x -= nx * overlap; a.y -= ny * overlap;
      b.x += nx * overlap; b.y += ny * overlap;
      const relNormal = (a.vx - b.vx) * nx + (a.vy - b.vy) * ny;
      if (relNormal <= 0) continue;
      const impulse = ((1 + RESTITUTION) / 2) * relNormal;
      a.vx -= impulse * nx; a.vy -= impulse * ny;
      b.vx += impulse * nx; b.vy += impulse * ny;
      a.moving = stoneSpeed(a) > STOP_SPEED;
      b.moving = true;
      a.hitSomething = true; b.hitSomething = true;
      // A struck stone picks up a little rotation from the contact.
      b.spin = Math.max(-1, Math.min(1, b.spin + (nx * a.vy - ny * a.vx) * 0.0012));
      if (events) events.push({ type: 'hit', a, b, strength: relNormal });
    }
  }
}

export function anyStoneMoving(stones) {
  return stones.some((s) => !s.removed && s.moving);
}

// Simulate a delivery with no collisions to draw the predicted curl arc and
// the resting marker. Uses the same constants as the real step, so the arc
// the player reads is the line the stone will actually take unswept.
export function predictCurlArc(aimAngle, power, spin) {
  const ghost = createStone(0, SHEET.hackX, SHEET.centerY);
  releaseStone(ghost, aimAngle, power, spin);
  const points = [{ x: ghost.x, y: ghost.y }];
  const dt = 1 / 60;
  for (let i = 0; i < 60 * 9 && ghost.moving; i++) {
    stepStonePhysics([ghost], dt, null, null);
    if (i % 4 === 0) points.push({ x: ghost.x, y: ghost.y });
    if (ghost.removed) break;
  }
  points.push({ x: ghost.x, y: ghost.y });
  return { points, restX: ghost.x, restY: ghost.y, removed: ghost.removed };
}

// Power that rests a straight draw at a given x — used by the AI and by the
// tutorial weight guide. Inverts v^2 = 2 * friction * distance.
export function powerForRestX(targetX) {
  const dist = Math.max(10, targetX - SHEET.hackX);
  const speed = Math.sqrt(2 * ICE_FRICTION * dist);
  return Math.max(5, Math.min(100, ((speed - 90) / 380) * 100));
}
