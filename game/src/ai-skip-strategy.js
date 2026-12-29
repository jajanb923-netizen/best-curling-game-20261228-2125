// The Samudra skip: reads the house like a real skip and calls a shot —
// draw to the button, guard the shot stone, freeze, or takeout — then
// delivers it with human-like error and sweeps it home.

import { SHEET, distanceToButton, isInHouse } from './sheet-layout-ice.js';
import { powerForRestX } from './stone-physics-curl.js';
import { countTheHouse, stonesRemaining, isLastStoneOfEnd } from './match-ends-hammer.js';

export const AI_TEAM = 1;
export const PLAYER_TEAM = 0;

// Decide the shot. Returns { kind, label, targetX, targetY, power, spin,
// aimAngle, sweepBend } — the delivery the main loop will animate.
export function planAiShot(match, stones, rand) {
  const live = stones.filter((s) => !s.removed);
  const { scoringTeam, points, counting } = countTheHouse(live);
  const myStonesLeft = stonesRemaining(match, AI_TEAM);
  const lastStone = isLastStoneOfEnd(match) && match.hammer === AI_TEAM;
  const playerShot = scoringTeam === PLAYER_TEAM ? counting[0].stone : null;
  const myShot = scoringTeam === AI_TEAM ? counting[0].stone : null;
  const guards = live.filter((s) => s.x > SHEET.farHogX && s.x < SHEET.teeX - SHEET.houseOuterR
    && Math.abs(s.y - SHEET.centerY) < 120);

  let kind = 'draw';
  let targetX = SHEET.teeX, targetY = SHEET.centerY;

  if (playerShot && (points >= 2 || lastStone || myStonesLeft <= 2 || rand() < 0.72)) {
    // Takeout: hit the shot stone on the nose with firm weight.
    kind = 'takeout';
    targetX = playerShot.x; targetY = playerShot.y;
  } else if (myShot && guards.filter((g) => g.team === AI_TEAM).length === 0 && myStonesLeft > 2 && rand() < 0.65) {
    // Guard our shot stone: park one in front of the house.
    kind = 'guard';
    targetX = SHEET.teeX - SHEET.houseOuterR - 78;
    targetY = myShot.y + (rand() - 0.5) * 26;
  } else if (playerShot && rand() < 0.5) {
    // Freeze / draw around: come in beside the shot stone.
    kind = 'freeze';
    targetX = playerShot.x - 6;
    targetY = playerShot.y + (playerShot.y < SHEET.centerY ? 44 : -44);
  } else {
    // Draw: button, or the open side of the house if the centre is busy.
    kind = 'draw';
    const busy = live.filter((s) => isInHouse(s)).length;
    targetX = SHEET.teeX + (rand() - 0.5) * 36;
    targetY = SHEET.centerY + (busy > 3 ? (rand() > 0.5 ? 78 : -78) : (rand() - 0.5) * 44);
  }

  // Aim: allow for curl by starting the line wide of the target, opposite
  // the chosen turn. In-turn/out-turn picked to curl around guards.
  const spin = targetY >= SHEET.centerY ? 1 : -1;
  const curlAllowance = kind === 'takeout' ? 26 : 52;
  const aimY = targetY - spin * curlAllowance;
  const aimAngle = Math.atan2(aimY - SHEET.centerY, targetX - SHEET.hackX);

  let power;
  if (kind === 'takeout') power = 86 + rand() * 9;
  else if (kind === 'guard') power = powerForRestX(targetX) + 1.5;
  else power = powerForRestX(targetX) + 2.2; // a touch heavy; sweeping trims it

  // Human error: tighter when it matters most.
  const nerves = lastStone ? 0.55 : 1;
  const angleError = (rand() + rand() - 1) * 0.0062 * nerves;
  const powerError = (rand() + rand() - 1) * 2.6 * nerves;

  const labels = {
    draw: 'SAMUDRA CALLS: DRAW TO THE BUTTON',
    guard: 'SAMUDRA CALLS: GUARD THE SHOT STONE',
    takeout: 'SAMUDRA CALLS: TAKEOUT!',
    freeze: 'SAMUDRA CALLS: FREEZE ON SHOT',
  };
  return {
    kind, label: labels[kind], targetX, targetY,
    aimAngle: aimAngle + angleError,
    power: Math.max(8, Math.min(99, power + powerError)),
    spin,
    // AI sweeps to hold the line: bend back against the curl.
    sweepBend: -spin,
    sweepWhen: kind === 'takeout' ? 0.25 : 0.8,
  };
}

// Should the AI sweepers be working on this stone right now?
export function aiWantsSweep(plan, stone) {
  if (!plan || !stone.moving) return false;
  const speed = Math.hypot(stone.vx, stone.vy);
  if (speed < 30) return false;
  // Sweep only when the stone looks light for its target — sweeping cuts
  // friction by more than half, so eager sweeping runs it through the house.
  const distLeft = Math.hypot(plan.targetX - stone.x, plan.targetY - stone.y);
  const stoppingDist = (speed * speed) / (2 * 58);
  if (plan.kind === 'takeout') return stone.x < SHEET.farHogX && stoppingDist < distLeft * 1.15;
  return stoppingDist < distLeft * 0.94;
}

export function describeHouseForHud(stones) {
  const live = stones.filter((s) => !s.removed);
  const { scoringTeam, points } = countTheHouse(live);
  if (scoringTeam === -1) return 'HOUSE EMPTY — FIRST STONE SETS THE END';
  const name = scoringTeam === 0 ? 'SENJA' : 'SAMUDRA';
  return `${name} LYING ${points} — CLOSEST TO THE BUTTON SCORES`;
}

export { distanceToButton };
