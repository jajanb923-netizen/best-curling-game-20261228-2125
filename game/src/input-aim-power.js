// Input: mouse aim with a predicted curl arc, hold-to-charge weight,
// Q/E turn selection, keyboard aim/weight, and sweep control while a stone
// runs (hold + move the mouse: the brush side bends the stone).

import { SHEET, VIEW_W, VIEW_H } from './sheet-layout-ice.js';
import { predictCurlArc } from './stone-physics-curl.js';

export function createAimState() {
  return {
    aimY: SHEET.centerY,       // where the line is pointed at the house
    power: 57,                 // preset draw weight
    charging: false,
    chargeDirection: 1,
    spin: 1,                   // +1 in-turn (curls down-screen), -1 out-turn
    mouseX: 900, mouseY: SHEET.centerY,
    sweeping: false,
    sweepBend: 0,              // -1 brush above line, +1 brush below line
  };
}

export function aimAngleFromState(aim) {
  return Math.atan2(aim.aimY - SHEET.centerY, SHEET.teeX - SHEET.hackX);
}

// Attach listeners; callbacks: onPress, onRelease, onKey(code), onAnyGesture.
export function attachInput(canvas, aim, callbacks) {
  function toLogical(event) {
    const rect = canvas.getBoundingClientRect();
    return {
      x: ((event.clientX - rect.left) / rect.width) * VIEW_W,
      y: ((event.clientY - rect.top) / rect.height) * VIEW_H,
    };
  }
  canvas.addEventListener('pointermove', (event) => {
    const p = toLogical(event);
    aim.mouseX = p.x; aim.mouseY = p.y;
    callbacks.onMouseMove(p);
  });
  canvas.addEventListener('pointerdown', (event) => {
    const p = toLogical(event);
    aim.mouseX = p.x; aim.mouseY = p.y;
    callbacks.onAnyGesture();
    callbacks.onPress(p);
  });
  window.addEventListener('pointerup', () => callbacks.onRelease());
  window.addEventListener('keydown', (event) => {
    if (event.repeat && event.code !== 'ArrowLeft' && event.code !== 'ArrowRight'
      && event.code !== 'ArrowUp' && event.code !== 'ArrowDown') return;
    if (['Space', 'ArrowLeft', 'ArrowRight', 'ArrowUp', 'ArrowDown'].includes(event.code)) {
      event.preventDefault();
    }
    callbacks.onAnyGesture();
    callbacks.onKey(event.code, true);
  });
  window.addEventListener('keyup', (event) => callbacks.onKey(event.code, false));
}

// Charge weight while held: sweeps up and eases back down at the top, so a
// held button never sits pinned at maximum.
export function updateCharging(aim, dt) {
  if (!aim.charging) return;
  aim.power += aim.chargeDirection * dt * 62;
  if (aim.power >= 100) { aim.power = 100; aim.chargeDirection = -1; }
  if (aim.power <= 6) { aim.power = 6; aim.chargeDirection = 1; }
}

// Predicted curl arc: dotted line + resting marker + weight verdict.
export function drawPredictedArc(ctx, aim, time) {
  const angle = aimAngleFromState(aim);
  const arc = predictCurlArc(angle, aim.power, aim.spin);
  ctx.save();
  ctx.lineCap = 'round';
  for (let i = 1; i < arc.points.length; i++) {
    const a = arc.points[i - 1], b = arc.points[i];
    const t = i / arc.points.length;
    ctx.strokeStyle = `rgba(255,217,77,${0.25 + 0.65 * t})`;
    ctx.lineWidth = 3.4;
    ctx.setLineDash([2, 9]);
    ctx.lineDashOffset = -time * 40;
    ctx.beginPath(); ctx.moveTo(a.x, a.y); ctx.lineTo(b.x, b.y); ctx.stroke();
  }
  ctx.setLineDash([]);
  // Resting marker: where this weight stops, unswept.
  const pulse = 1 + Math.sin(time * 6) * 0.12;
  ctx.strokeStyle = arc.removed ? '#ff5c40' : '#ffd94d';
  ctx.lineWidth = 3;
  ctx.beginPath(); ctx.arc(arc.restX, arc.restY, SHEET.stoneR * pulse, 0, Math.PI * 2); ctx.stroke();
  ctx.beginPath();
  ctx.moveTo(arc.restX - 9, arc.restY); ctx.lineTo(arc.restX + 9, arc.restY);
  ctx.moveTo(arc.restX, arc.restY - 9); ctx.lineTo(arc.restX, arc.restY + 9);
  ctx.stroke();
  ctx.fillStyle = 'rgba(16,8,36,0.85)';
  const label = arc.removed ? 'THROUGH THE HOUSE!' : weightVerdict(arc.restX);
  ctx.font = '800 13px system-ui, sans-serif';
  const tw = ctx.measureText(label).width + 18;
  ctx.beginPath();
  ctx.roundRect(arc.restX - tw / 2, arc.restY - 52, tw, 22, 7);
  ctx.fill();
  ctx.fillStyle = '#ffd94d';
  ctx.textAlign = 'center'; ctx.textBaseline = 'middle';
  ctx.fillText(label, arc.restX, arc.restY - 40);
  // Skip's broom target at the aim point.
  ctx.strokeStyle = 'rgba(255,255,255,0.9)';
  ctx.lineWidth = 2.4;
  ctx.beginPath(); ctx.arc(SHEET.teeX, aim.aimY, 11, 0, Math.PI * 2); ctx.stroke();
  ctx.beginPath();
  ctx.moveTo(SHEET.teeX - 16, aim.aimY); ctx.lineTo(SHEET.teeX + 16, aim.aimY);
  ctx.moveTo(SHEET.teeX, aim.aimY - 16); ctx.lineTo(SHEET.teeX, aim.aimY + 16);
  ctx.stroke();
  ctx.restore();
  return arc;
}

function weightVerdict(restX) {
  if (restX < SHEET.farHogX) return 'SHORT OF HOG — REMOVED';
  if (restX < SHEET.teeX - SHEET.houseOuterR) return 'GUARD WEIGHT';
  if (restX < SHEET.teeX - 40) return 'DRAW — FRONT OF HOUSE';
  if (restX <= SHEET.teeX + 46) return 'DRAW — BUTTON WEIGHT';
  if (restX <= SHEET.backX) return 'HEAVY — TAKEOUT WEIGHT';
  return 'THROUGH THE HOUSE!';
}
