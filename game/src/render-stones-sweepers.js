// Stones and people: granite stones with a running band, coloured handles
// and real shadows; the deliverer sliding out of the hack; sweepers working
// their brushes; the skip holding the broom in the house.

import { SHEET, TEAMS } from './sheet-layout-ice.js';
import { sweeperPositions } from './sweeping-brushbend.js';

export function drawStone(ctx, stone, opts = {}) {
  const r = SHEET.stoneR;
  const team = TEAMS[stone.team];
  ctx.save();
  ctx.translate(stone.x, stone.y);
  // Contact shadow + soft reflection on the ice.
  ctx.fillStyle = 'rgba(10,35,70,0.30)';
  ctx.beginPath(); ctx.ellipse(3, r * 0.62, r * 1.02, r * 0.42, 0, 0, Math.PI * 2); ctx.fill();
  ctx.fillStyle = 'rgba(255,255,255,0.18)';
  ctx.beginPath(); ctx.ellipse(-2, r * 0.95, r * 0.8, r * 0.22, 0, 0, Math.PI * 2); ctx.fill();

  if (opts.glow) {
    ctx.fillStyle = team.glow;
    ctx.beginPath(); ctx.arc(0, 0, r + 9 + Math.sin(opts.time * 6) * 2, 0, Math.PI * 2); ctx.fill();
  }
  // Granite body with radial shading.
  const body = ctx.createRadialGradient(-r * 0.4, -r * 0.45, r * 0.2, 0, 0, r);
  body.addColorStop(0, '#8d99a8');
  body.addColorStop(0.55, '#5d6a7a');
  body.addColorStop(1, '#39434f');
  ctx.fillStyle = body;
  ctx.beginPath(); ctx.arc(0, 0, r, 0, Math.PI * 2); ctx.fill();
  // Running band (the polished ring that touches the ice).
  ctx.strokeStyle = 'rgba(230,240,250,0.85)';
  ctx.lineWidth = 2.4;
  ctx.beginPath(); ctx.arc(0, 0, r - 2.2, 0, Math.PI * 2); ctx.stroke();
  // Top plate.
  const top = ctx.createRadialGradient(-4, -5, 2, 0, 0, r * 0.72);
  top.addColorStop(0, '#c7d2de');
  top.addColorStop(1, '#7e8b9b');
  ctx.fillStyle = top;
  ctx.beginPath(); ctx.arc(0, 0, r * 0.72, 0, Math.PI * 2); ctx.fill();
  // Handle: team colour, rotated by the stone's spin angle.
  ctx.rotate(stone.angle || 0);
  ctx.strokeStyle = team.handleDark;
  ctx.lineWidth = 7;
  ctx.lineCap = 'round';
  ctx.beginPath(); ctx.moveTo(-r * 0.52, 0); ctx.lineTo(r * 0.52, 0); ctx.stroke();
  ctx.strokeStyle = team.handle;
  ctx.lineWidth = 5;
  ctx.beginPath(); ctx.moveTo(-r * 0.52, -1); ctx.lineTo(r * 0.52, -1); ctx.stroke();
  ctx.fillStyle = team.handleDark;
  ctx.beginPath(); ctx.arc(0, 0, 4.6, 0, Math.PI * 2); ctx.fill();
  ctx.fillStyle = 'rgba(255,255,255,0.85)';
  ctx.beginPath(); ctx.arc(-1.4, -1.6, 1.6, 0, Math.PI * 2); ctx.fill();
  ctx.restore();

  if (opts.shotRing) {
    ctx.save();
    ctx.strokeStyle = 'rgba(245,185,33,0.95)';
    ctx.lineWidth = 3;
    ctx.setLineDash([7, 6]);
    ctx.lineDashOffset = -opts.time * 26;
    ctx.beginPath(); ctx.arc(stone.x, stone.y, r + 7, 0, Math.PI * 2); ctx.stroke();
    ctx.restore();
  }
}

export function drawAllStones(ctx, stones, shotStone, time) {
  const sorted = [...stones].filter((s) => !s.removed).sort((a, b) => a.y - b.y);
  for (const stone of sorted) {
    drawStone(ctx, stone, {
      glow: stone.moving,
      shotRing: shotStone && stone.id === shotStone.id && !stone.moving,
      time,
    });
  }
}

// A little curler seen from above: head, shoulders, legs in stride, brush.
export function drawCurler(ctx, x, y, facing, teamId, opts = {}) {
  const team = TEAMS[teamId];
  ctx.save();
  ctx.translate(x, y);
  ctx.rotate(facing);
  ctx.fillStyle = 'rgba(10,35,70,0.28)';
  ctx.beginPath(); ctx.ellipse(2, 10, 15, 7, 0, 0, Math.PI * 2); ctx.fill();
  // Legs.
  ctx.strokeStyle = '#26303e';
  ctx.lineWidth = 6; ctx.lineCap = 'round';
  const stride = opts.stride || 0;
  ctx.beginPath(); ctx.moveTo(-2, 4); ctx.lineTo(-12 - stride, 10); ctx.stroke();
  ctx.beginPath(); ctx.moveTo(-2, -4); ctx.lineTo(-12 + stride, -10); ctx.stroke();
  // Body / team jacket.
  const jacket = ctx.createRadialGradient(-3, -3, 2, 0, 0, 15);
  jacket.addColorStop(0, team.handle);
  jacket.addColorStop(1, team.handleDark);
  ctx.fillStyle = jacket;
  ctx.beginPath(); ctx.ellipse(0, 0, 14, 11, 0, 0, Math.PI * 2); ctx.fill();
  ctx.fillStyle = 'rgba(255,255,255,0.9)';
  ctx.fillRect(-13, -2.2, 26, 4.4);
  // Head with cap.
  ctx.fillStyle = '#e8b184';
  ctx.beginPath(); ctx.arc(6, 0, 6.4, 0, Math.PI * 2); ctx.fill();
  ctx.fillStyle = team.handleDark;
  ctx.beginPath(); ctx.arc(6, 0, 6.4, Math.PI * 0.55, Math.PI * 1.45); ctx.fill();
  ctx.restore();
}

export function drawBrush(ctx, handX, handY, brushX, brushY, teamId) {
  ctx.save();
  ctx.strokeStyle = '#6b4a2a';
  ctx.lineWidth = 4; ctx.lineCap = 'round';
  ctx.beginPath(); ctx.moveTo(handX, handY); ctx.lineTo(brushX, brushY); ctx.stroke();
  // Brush head with bristles.
  const ang = Math.atan2(brushY - handY, brushX - handX) + Math.PI / 2;
  ctx.translate(brushX, brushY);
  ctx.rotate(ang);
  ctx.fillStyle = TEAMS[teamId].handleDark;
  ctx.fillRect(-17, -5, 34, 10);
  ctx.strokeStyle = 'rgba(245,220,160,0.95)';
  ctx.lineWidth = 2;
  for (let i = -15; i <= 15; i += 5) {
    ctx.beginPath(); ctx.moveTo(i, 5); ctx.lineTo(i, 11); ctx.stroke();
  }
  ctx.restore();
}

// Two sweepers working a running stone (the BRUSHBEND moment).
export function drawSweepers(ctx, stone, time, bendDirection) {
  const spots = sweeperPositions(stone, time, bendDirection);
  for (const spot of spots) {
    drawBrush(ctx, spot.x, spot.y, spot.brushX, spot.brushY, stone.team);
    drawCurler(ctx, spot.x, spot.y, spot.lean, stone.team, { stride: spot.stride });
  }
}

// The deliverer: crouched in the hack while aiming, sliding out on release.
export function drawDeliverer(ctx, teamId, slideOut, time) {
  const x = SHEET.hackX - 44 + slideOut * 130;
  const y = SHEET.centerY + 30 - slideOut * 12;
  drawCurler(ctx, x, y, 0.12, teamId, { stride: slideOut > 0.05 ? 9 : Math.sin(time * 2) * 1.5 });
  // Trailing leg stretched behind, classic delivery pose.
  ctx.save();
  ctx.strokeStyle = '#26303e';
  ctx.lineWidth = 6; ctx.lineCap = 'round';
  ctx.beginPath();
  ctx.moveTo(x - 8, y + 6);
  ctx.lineTo(x - 44 - slideOut * 26, y + 20);
  ctx.stroke();
  ctx.restore();
}

// The skip stands in the house holding the broom on the target line.
export function drawSkipInHouse(ctx, teamId, targetY, time) {
  const x = SHEET.teeX + 96;
  const y = Math.max(SHEET.top + 40, Math.min(SHEET.bottom - 40, targetY));
  drawBrush(ctx, x - 8, y, x - 34, y + Math.sin(time * 2) * 2, teamId);
  drawCurler(ctx, x, y, Math.PI, teamId, {});
}

// Impact starburst + ring when stones collide.
export function drawImpactBursts(ctx, bursts) {
  for (const burst of bursts) {
    const t = 1 - burst.life / burst.maxLife;
    ctx.save();
    ctx.globalAlpha = 1 - t;
    ctx.strokeStyle = '#ffd94d';
    ctx.lineWidth = 3.5 * (1 - t) + 1;
    ctx.beginPath();
    ctx.arc(burst.x, burst.y, 14 + t * 46, 0, Math.PI * 2);
    ctx.stroke();
    ctx.fillStyle = '#fff3b0';
    for (let i = 0; i < 8; i++) {
      const a = (i / 8) * Math.PI * 2 + burst.seed;
      const r0 = 16 + t * 30, r1 = r0 + 14 * (1 - t);
      ctx.beginPath();
      ctx.arc(burst.x + Math.cos(a) * r1, burst.y + Math.sin(a) * r1, 3 * (1 - t) + 1, 0, Math.PI * 2);
      ctx.fill();
    }
    ctx.restore();
  }
}
