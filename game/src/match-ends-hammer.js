// Match structure: ends, the hammer (last stone), alternating delivery,
// house counting and the scoreboard. Real curling scoring: only the team
// with the closest stone scores, one point per stone closer than the
// opponent's best. A blank end keeps the hammer where it is.

import { SHEET, distanceToButton, isInHouse } from './sheet-layout-ice.js';

export const STONES_PER_END = 8;

export function createMatch(totalEnds) {
  return {
    totalEnds,
    end: 1,
    hammer: 0,              // Senja (the player) starts with the hammer
    delivered: [0, 0],      // stones delivered this end, per team
    turnTeam: 1,            // non-hammer delivers first
    endScores: [],          // [{ senja: n, samudra: n, blank: bool }]
    totals: [0, 0],
    finished: false,
    winner: -1,
  };
}

export function stonesRemaining(match, team) {
  return STONES_PER_END - match.delivered[team];
}

export function isLastStoneOfEnd(match) {
  return match.delivered[0] + match.delivered[1] === STONES_PER_END * 2 - 1;
}

export function isEndComplete(match) {
  return match.delivered[0] >= STONES_PER_END && match.delivered[1] >= STONES_PER_END;
}

// After a delivery the turn passes; the hammer team always throws last.
export function advanceTurn(match) {
  match.turnTeam = 1 - match.turnTeam;
}

// Rank the stones in the house by distance to the button and count the end.
export function countTheHouse(stones) {
  const counting = stones
    .filter((s) => !s.removed && isInHouse(s))
    .map((s) => ({ stone: s, dist: distanceToButton(s) }))
    .sort((a, b) => a.dist - b.dist);
  if (counting.length === 0) {
    return { scoringTeam: -1, points: 0, counting, shotStone: null };
  }
  const scoringTeam = counting[0].stone.team;
  let points = 0;
  for (const entry of counting) {
    if (entry.stone.team !== scoringTeam) break;
    points++;
  }
  return { scoringTeam, points, counting, shotStone: counting[0].stone };
}

// Who is lying shot right now (for HUD + AI), and by how much.
export function shotStoneNow(stones) {
  const { shotStone, counting } = countTheHouse(stones);
  if (!shotStone) return null;
  return { stone: shotStone, dist: counting[0].dist, counters: counting };
}

// Settle a finished end: record the score, move the hammer to the team that
// did not score (blank end: hammer stays), and open the next end or finish.
export function settleEnd(match, stones) {
  const result = countTheHouse(stones);
  const line = { senja: 0, samudra: 0, blank: result.scoringTeam === -1 };
  if (result.scoringTeam === 0) line.senja = result.points;
  if (result.scoringTeam === 1) line.samudra = result.points;
  match.endScores.push(line);
  match.totals[0] += line.senja;
  match.totals[1] += line.samudra;
  if (result.scoringTeam !== -1) match.hammer = 1 - result.scoringTeam;
  const settled = { ...result, line, hammerNext: match.hammer };
  if (match.end >= match.totalEnds) {
    match.finished = true;
    match.winner = match.totals[0] === match.totals[1] ? -1
      : (match.totals[0] > match.totals[1] ? 0 : 1);
  } else {
    match.end += 1;
    match.delivered = [0, 0];
    match.turnTeam = 1 - match.hammer;
  }
  return settled;
}

// Simplified rules, stated honestly in-game: a delivered stone that stops
// short of the far hog line without touching another stone is removed.
// The free-guard zone is simplified away — guards may be taken out at any
// time, which keeps takeouts live from the first stone.
export function applyHogLineRule(stone) {
  if (stone.delivered && !stone.hitSomething && !stone.removed
      && stone.x + SHEET.stoneR < SHEET.farHogX) {
    stone.removed = true;
    return true;
  }
  return false;
}
