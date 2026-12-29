// Sweeping and the named hook mechanic: BRUSHBEND.
// Holding sweep in front of a running stone melts the pebble film, so the
// stone runs farther (less friction) AND its line bends toward the brush
// side. The brush leaves a visible polished trail with spray particles, so
// a good sweep is something you can see in a screenshot, not just feel.

import { SHEET } from './sheet-layout-ice.js';

export function createBrushTrail() {
  return { ribbons: [], spray: [] };
}

// Record one swept frame: a polished ribbon segment on the ice plus spray.
export function layBrushTrail(trail, stone, bendDirection, rand) {
  const speed = Math.hypot(stone.vx, stone.vy);
  if (speed < 8) return;
  const ux = stone.vx / speed, uy = stone.vy / speed;
  const lx = -uy, ly = ux;
  const frontX = stone.x + ux * (SHEET.stoneR + 16);
  const frontY = stone.y + uy * (SHEET.stoneR + 16);
  trail.ribbons.push({
    x: frontX, y: frontY, lx, ly, bend: bendDirection,
    life: 1, width: 30 + Math.min(22, speed * 0.05),
  });
  if (trail.ribbons.length > 260) trail.ribbons.splice(0, trail.ribbons.length - 260);
  for (let i = 0; i < 3; i++) {
    trail.spray.push({
      x: frontX + lx * (rand() - 0.5) * 34,
      y: frontY + ly * (rand() - 0.5) * 34,
      vx: -ux * (30 + rand() * 70) + lx * bendDirection * 26,
      vy: -uy * (30 + rand() * 70) + ly * bendDirection * 26,
      life: 0.55 + rand() * 0.4, r: 1.4 + rand() * 2.6,
    });
  }
  if (trail.spray.length > 340) trail.spray.splice(0, trail.spray.length - 340);
}

export function ageBrushTrail(trail, dt) {
  for (const seg of trail.ribbons) seg.life -= dt * 0.16;
  trail.ribbons = trail.ribbons.filter((s) => s.life > 0);
  for (const p of trail.spray) {
    p.life -= dt;
    p.x += p.vx * dt; p.y += p.vy * dt;
    p.vx *= 0.92; p.vy *= 0.92;
  }
  trail.spray = trail.spray.filter((p) => p.life > 0);
}

// The polished ribbon: a wide translucent band that brightens where the
// brush worked hardest, with darker brush-stroke edges.
export function drawBrushTrail(ctx, trail) {
  ctx.save();
  ctx.lineCap = 'round';
  for (let i = 1; i < trail.ribbons.length; i++) {
    const a = trail.ribbons[i - 1], b = trail.ribbons[i];
    if (Math.hypot(b.x - a.x, b.y - a.y) > 60) continue;
    ctx.strokeStyle = `rgba(255,255,255,${0.34 * b.life})`;
    ctx.lineWidth = b.width;
    ctx.beginPath(); ctx.moveTo(a.x, a.y); ctx.lineTo(b.x, b.y); ctx.stroke();
    ctx.strokeStyle = `rgba(140,205,250,${0.30 * b.life})`;
    ctx.lineWidth = b.width * 0.55;
    ctx.beginPath(); ctx.moveTo(a.x, a.y); ctx.lineTo(b.x, b.y); ctx.stroke();
  }
  // Brush stroke hatching across the ribbon.
  ctx.lineWidth = 2;
  for (let i = 0; i < trail.ribbons.length; i += 2) {
    const s = trail.ribbons[i];
    ctx.strokeStyle = `rgba(255,255,255,${0.5 * s.life})`;
    ctx.beginPath();
    ctx.moveTo(s.x - s.lx * s.width * 0.5, s.y - s.ly * s.width * 0.5);
    ctx.lineTo(s.x + s.lx * s.width * 0.5, s.y + s.ly * s.width * 0.5);
    ctx.stroke();
  }
  for (const p of trail.spray) {
    ctx.fillStyle = `rgba(255,255,255,${Math.min(0.9, p.life)})`;
    ctx.beginPath(); ctx.arc(p.x, p.y, p.r, 0, Math.PI * 2); ctx.fill();
  }
  ctx.restore();
}

// Where the two sweepers stand: either side of the running stone, brushes
// down in front of it, working hard. Returns positions for the renderer.
export function sweeperPositions(stone, time, bendDirection) {
  const speed = Math.hypot(stone.vx, stone.vy) || 1;
  const ux = stone.vx / speed, uy = stone.vy / speed;
  const lx = -uy, ly = ux;
  const bob = Math.sin(time * 16) * 5;
  return [1, -1].map((side, i) => ({
    x: stone.x + ux * 42 + lx * side * 40,
    y: stone.y + uy * 42 + ly * side * 40,
    brushX: stone.x + ux * (SHEET.stoneR + 15) + lx * (side * 9 + bendDirection * 7),
    brushY: stone.y + uy * (SHEET.stoneR + 15) + ly * (side * 9 + bendDirection * 7) + (i === 0 ? bob : -bob) * 0.4,
    side,
    lean: Math.atan2(uy, ux),
    stride: Math.sin(time * 13 + i * Math.PI) * 7,
  }));
}
