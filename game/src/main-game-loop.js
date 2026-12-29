// Senja Sweep — Brushbend Curling. Main loop and game state: title, aim,
// charge, delivery, sweeping, the Samudra AI turn, end counting, match end.
// A tropical sunset rink, serious curling underneath: draw, guard, freeze,
// takeout, hammer and blank ends all play by the real scoring rules
// (free-guard zone simplified: guards may be removed at any time).

import { SHEET, VIEW_W, VIEW_H, TEAMS, buildPebbledIceCanvas, makeSeededRandom } from './sheet-layout-ice.js';
import { createStone, releaseStone, stepStonePhysics, anyStoneMoving, stoneSpeed } from './stone-physics-curl.js';
import { createBrushTrail, layBrushTrail, ageBrushTrail, drawBrushTrail } from './sweeping-brushbend.js';
import { createMatch, advanceTurn, settleEnd, applyHogLineRule, isEndComplete, isLastStoneOfEnd, shotStoneNow } from './match-ends-hammer.js';
import { planAiShot, aiWantsSweep, describeHouseForHud, AI_TEAM, PLAYER_TEAM } from './ai-skip-strategy.js';
import { drawArenaBackdrop, drawCrowdAndBoards, drawSheetAndHouse } from './render-sheet-house.js';
import { drawAllStones, drawStone, drawSweepers, drawDeliverer, drawSkipInHouse, drawImpactBursts } from './render-stones-sweepers.js';
import { drawTopScoreboard, drawEndByEndStrip, drawPowerMeter, drawBanner, drawTutorialStrip, drawTitleScreen, drawEndScorePanel } from './hud-scoreboard.js';
import { createAimState, attachInput, updateCharging, drawPredictedArc, aimAngleFromState } from './input-aim-power.js';
import { createRinkAudio } from './procedural-audio.js';
import { stageScreenshot } from './screenshot-staging.js';

const canvas = document.getElementById('game');
const ctx = canvas.getContext('2d');
const statusEl = document.getElementById('status');
const iceCanvas = buildPebbledIceCanvas();
const audio = createRinkAudio();

const G = {
  match: createMatch(4),
  stones: [],
  trail: createBrushTrail(),
  bursts: [],
  banner: null,
  phase: 'title',           // title | aim | slide | aiThink | endPanel
  paused: false,
  aim: createAimState(),
  time: 0,
  activeStone: null,
  sweepingNow: false,
  sweepBend: 0,
  aiPlan: null,
  aiTimer: 0,
  deliverSlide: 0,
  deliverTeam: PLAYER_TEAM,
  settled: null,
  phaseLabel: '',
  frozen: false,
  rand: Math.random,
  swishTimer: 0,
  shotBefore: null,
};

function showBanner(text, sub, color) {
  G.banner = { text, sub, color: color || '#ffd94d', bornAt: G.time, life: 2.3 };
  audio.bannerSting();
}

function announce(text) {
  if (statusEl) statusEl.textContent = text;
}

function resetMatch(totalEnds) {
  G.match = createMatch(totalEnds);
  G.stones = [];
  G.trail = createBrushTrail();
  G.bursts = [];
  G.banner = null;
  G.settled = null;
  G.activeStone = null;
  beginTurn();
}

function beginTurn() {
  G.deliverSlide = 0;
  G.sweepingNow = false;
  G.shotBefore = shotStoneNow(G.stones);
  if (G.match.turnTeam === PLAYER_TEAM) {
    G.phase = 'aim';
    G.aim.charging = false;
    G.aim.power = 57;
    G.phaseLabel = isLastStoneOfEnd(G.match) && G.match.hammer === PLAYER_TEAM
      ? 'HAMMER STONE — LAST OF THE END, MAKE IT COUNT'
      : describeHouseForHud(G.stones);
    announce('Your stone. Aim with the mouse, hold to charge, release to deliver.');
  } else {
    G.phase = 'aiThink';
    G.aiPlan = planAiShot(G.match, G.stones, G.rand);
    G.aiTimer = 1.15;
    G.phaseLabel = G.aiPlan.label;
    announce(G.aiPlan.label);
  }
}

// Deliver the current team's stone with the given shot parameters.
function deliverStone(team, aimAngle, power, spin) {
  const stone = createStone(team, SHEET.hackX, SHEET.centerY);
  stone.angle = spin > 0 ? 0.6 : -0.6;
  releaseStone(stone, aimAngle, power, spin);
  G.stones.push(stone);
  G.activeStone = stone;
  G.deliverTeam = team;
  G.deliverSlide = 0.001;
  G.match.delivered[team] += 1;
  G.phase = 'slide';
  G.phaseLabel = team === PLAYER_TEAM
    ? 'SWEEP! HOLD + MOVE MOUSE TO BEND IT'
    : 'SAMUDRA STONE RUNNING…';
  audio.releaseWhoosh();
  return stone;
}

function playerDeliver() {
  if (G.phase !== 'aim') return;
  G.aim.charging = false;
  deliverStone(PLAYER_TEAM, aimAngleFromState(G.aim), G.aim.power, G.aim.spin);
}

// A stone has come to rest: hog rule, moment banners, then next turn / end.
function finishDelivery() {
  const stone = G.activeStone;
  G.activeStone = null;
  G.sweepingNow = false;
  audio.setSlideRumble(0, false);
  if (stone && applyHogLineRule(stone)) {
    showBanner('HOGGED!', 'SHORT OF THE HOG LINE — STONE REMOVED', '#ff8a70');
  } else if (stone) {
    celebrateMoment(stone);
  }
  advanceTurn(G.match);
  if (isEndComplete(G.match)) {
    G.settled = settleEnd(G.match, G.stones);
    const s = G.settled;
    if (s.scoringTeam === -1) showBanner('BLANK END', 'NO SCORE — HAMMER STAYS', '#cccccc');
    else showBanner(
      `${TEAMS[s.scoringTeam].name} SCORES ${s.points}!`,
      s.scoringTeam === PLAYER_TEAM ? 'CLOSEST TO THE BUTTON — YOUR END' : 'SAMUDRA TAKES THE END',
      s.scoringTeam === PLAYER_TEAM ? '#ffd94d' : '#7ab5ff',
    );
    audio.scoreChime(Math.max(1, s.points), s.scoringTeam === PLAYER_TEAM);
    G.phase = 'endPanel';
    G.phaseLabel = '';
    announce(`End complete. Score Senja ${G.match.totals[0]}, Samudra ${G.match.totals[1]}.`);
  } else {
    beginTurn();
  }
}

// Name the moment: takeout, draw to button, guard, freeze.
function celebrateMoment(stone) {
  const before = G.shotBefore;
  const now = shotStoneNow(G.stones);
  const dist = Math.hypot(stone.x - SHEET.teeX, stone.y - SHEET.teeY);
  if (stone.hitSomething && before && before.stone.team !== stone.team
      && (before.stone.removed || !now || now.stone.team === stone.team)) {
    showBanner('TAKEOUT!', `${TEAMS[stone.team].name} CLEARS THE SHOT STONE`, '#ff8a70');
  } else if (!stone.removed && dist <= SHEET.buttonR + SHEET.stoneR) {
    showBanner('DRAW TO THE BUTTON!', `${TEAMS[stone.team].name} IS LYING SHOT`, '#ffd94d');
  } else if (!stone.removed && stone.x > SHEET.farHogX
      && stone.x < SHEET.teeX - SHEET.houseOuterR && Math.abs(stone.y - SHEET.centerY) < 90
      && now && now.stone.team === stone.team) {
    showBanner('GUARD UP!', 'PROTECTING THE SHOT STONE', '#9fe8b0');
  }
}

function continueFromEndPanel() {
  if (G.match.finished) {
    resetMatch(G.match.totalEnds);
    showBanner('NEW MATCH', `${G.match.totalEnds} ENDS — YOU HOLD THE HAMMER`, '#ffd94d');
  } else {
    G.stones = [];
    G.trail = createBrushTrail();
    G.settled = null;
    beginTurn();
    showBanner(`END ${G.match.end}`, `HAMMER: ${TEAMS[G.match.hammer].name}`, '#ffd94d');
  }
}

// ---- per-frame update -------------------------------------------------

function update(dt) {
  if (G.paused || G.frozen) return;
  G.time += dt;
  ageBrushTrail(G.trail, dt);
  for (const burst of G.bursts) burst.life -= dt;
  G.bursts = G.bursts.filter((b) => b.life > 0);
  if (G.deliverSlide > 0 && G.deliverSlide < 1) G.deliverSlide = Math.min(1, G.deliverSlide + dt * 1.6);

  if (G.phase === 'aim') updateCharging(G.aim, dt);

  if (G.phase === 'aiThink') {
    G.aiTimer -= dt;
    if (G.aiTimer <= 0) {
      const plan = G.aiPlan;
      deliverStone(AI_TEAM, plan.aimAngle, plan.power, plan.spin);
    }
  }

  if (G.phase === 'slide') {
    const stone = G.activeStone;
    // Who is sweeping, and which way does the brush bend the stone?
    let sweep = null;
    G.sweepingNow = false;
    if (stone && stone.moving) {
      if (stone.team === PLAYER_TEAM && G.aim.sweeping) {
        G.sweepBend = G.aim.mouseY >= stone.y ? 1 : -1;
        sweep = { stoneId: stone.id, bendDirection: G.sweepBend };
        G.sweepingNow = true;
      } else if (stone.team === AI_TEAM && aiWantsSweep(G.aiPlan, stone)) {
        G.sweepBend = G.aiPlan.sweepBend;
        sweep = { stoneId: stone.id, bendDirection: G.sweepBend };
        G.sweepingNow = true;
      }
      if (G.sweepingNow) {
        layBrushTrail(G.trail, stone, G.sweepBend, G.rand);
        G.swishTimer -= dt;
        if (G.swishTimer <= 0) { audio.sweepSwish(); G.swishTimer = 0.42; }
      }
    }
    const events = [];
    stepStonePhysics(G.stones, dt, sweep, events);
    for (const event of events) {
      if (event.type === 'hit') {
        audio.stoneClick(event.strength);
        G.bursts.push({
          x: (event.a.x + event.b.x) / 2, y: (event.a.y + event.b.y) / 2,
          life: 0.5, maxLife: 0.5, seed: G.rand() * 3,
        });
      }
    }
    const fastest = Math.max(0, ...G.stones.filter((s) => !s.removed).map(stoneSpeed));
    audio.setSlideRumble(fastest, G.sweepingNow);
    if (!anyStoneMoving(G.stones)) finishDelivery();
  }
}

// ---- rendering ----------------------------------------------------------

function render() {
  ctx.setTransform(canvas.width / VIEW_W, 0, 0, canvas.height / VIEW_H, 0, 0);
  drawArenaBackdrop(ctx, G.time);
  drawCrowdAndBoards(ctx, G.time);
  drawSheetAndHouse(ctx, iceCanvas);
  drawBrushTrail(ctx, G.trail);

  const shot = shotStoneNow(G.stones);
  drawAllStones(ctx, G.stones, shot ? shot.stone : null, G.time);
  drawImpactBursts(ctx, G.bursts);

  if (G.phase === 'aim') {
    // Stone waiting in the hack + predicted curl arc + skip's broom.
    const waiting = createStone(PLAYER_TEAM, SHEET.hackX, SHEET.centerY);
    waiting.angle = G.aim.spin > 0 ? 0.6 : -0.6;
    drawStone(ctx, waiting, { glow: true, time: G.time });
    drawPredictedArc(ctx, G.aim, G.time);
    drawSkipInHouse(ctx, PLAYER_TEAM, G.aim.aimY, G.time);
    drawDeliverer(ctx, PLAYER_TEAM, 0, G.time);
  }
  if (G.phase === 'aiThink') {
    const waiting = createStone(AI_TEAM, SHEET.hackX, SHEET.centerY);
    waiting.angle = G.aiPlan.spin > 0 ? 0.6 : -0.6;
    drawStone(ctx, waiting, { glow: true, time: G.time });
    drawSkipInHouse(ctx, AI_TEAM, G.aiPlan.targetY, G.time);
    drawDeliverer(ctx, AI_TEAM, 0, G.time);
  }
  if (G.phase === 'slide' && G.activeStone) {
    drawDeliverer(ctx, G.deliverTeam, G.deliverSlide, G.time);
    if (G.sweepingNow && G.activeStone.moving) {
      drawSweepers(ctx, G.activeStone, G.time, G.sweepBend);
    }
  }

  drawTopScoreboard(ctx, G.match, G.phaseLabel);
  drawEndByEndStrip(ctx, G.match);
  if (G.phase === 'aim' || G.frozen) {
    drawPowerMeter(ctx, G.aim.power, G.aim.charging, G.aim.spin);
  }
  drawBanner(ctx, G.banner, G.time);
  drawTutorialStrip(ctx, tutorialLine());
  if (G.phase === 'title') drawTitleScreen(ctx, G.time, G.match.totalEnds);
  if (G.phase === 'endPanel') drawEndScorePanel(ctx, G.match, G.settled);
  if (G.paused) {
    ctx.fillStyle = 'rgba(18,6,38,0.6)';
    ctx.fillRect(0, 0, VIEW_W, VIEW_H);
    ctx.fillStyle = '#ffffff';
    ctx.font = '900 44px system-ui, sans-serif';
    ctx.textAlign = 'center';
    ctx.fillText('PAUSED — P to resume', VIEW_W / 2, VIEW_H / 2);
  }
}

function tutorialLine() {
  if (G.phase === 'aim') return 'MOUSE aim · HOLD click/SPACE charge weight · RELEASE deliver · Q/E turn · ←→ aim ↑↓ weight ENTER deliver';
  if (G.phase === 'slide' && G.activeStone && G.activeStone.team === PLAYER_TEAM) {
    return 'SWEEP: HOLD click/SPACE + move mouse — brush side BENDS the stone (BRUSHBEND) and it runs farther';
  }
  if (G.phase === 'aiThink' || G.phase === 'slide') return 'Samudra skip is reading the house… P pause · M mute';
  return 'Closest stone to the button scores · hammer throws last · blank end keeps the hammer · P pause · M mute';
}

// ---- input wiring ---------------------------------------------------------

attachInput(canvas, G.aim, {
  onAnyGesture: () => audio.ensureContext(true),
  onMouseMove: (p) => {
    if (G.phase === 'aim') {
      // Aim line follows the mouse height at the house.
      G.aim.aimY = Math.max(SHEET.top + 24, Math.min(SHEET.bottom - 24, p.y));
    }
  },
  onPress: () => {
    if (G.frozen) return;
    if (G.phase === 'title') { resetMatch(G.match.totalEnds); showBanner('END 1', 'YOU HOLD THE HAMMER — SAMUDRA THROWS FIRST', '#ffd94d'); return; }
    if (G.phase === 'endPanel') { continueFromEndPanel(); return; }
    if (G.phase === 'aim') {
      G.aim.charging = true;
      G.aim.chargeDirection = 1;
      G.aim.power = 8;
    } else if (G.phase === 'slide') {
      G.aim.sweeping = true;
    }
  },
  onRelease: () => {
    if (G.aim.charging && G.phase === 'aim') playerDeliver();
    G.aim.sweeping = false;
  },
  onKey: (code, down) => {
    if (!down) {
      if (code === 'Space') {
        if (G.aim.charging && G.phase === 'aim') playerDeliver();
        G.aim.sweeping = false;
      }
      return;
    }
    if (code === 'KeyM') { showBanner(audio.toggleMute() ? 'MUTED' : 'SOUND ON', '', '#cccccc'); return; }
    if (code === 'KeyP' && G.phase !== 'title') { G.paused = !G.paused; return; }
    if (G.phase === 'title') {
      if (code === 'Digit2') G.match.totalEnds = 2;
      if (code === 'Digit4') G.match.totalEnds = 4;
      if (code === 'Digit8') G.match.totalEnds = 8;
      if (code === 'Space' || code === 'Enter') {
        resetMatch(G.match.totalEnds);
        showBanner('END 1', 'YOU HOLD THE HAMMER — SAMUDRA THROWS FIRST', '#ffd94d');
      }
      return;
    }
    if (G.phase === 'endPanel' && (code === 'Space' || code === 'Enter')) { continueFromEndPanel(); return; }
    if (G.phase === 'aim') {
      if (code === 'ArrowLeft') G.aim.aimY = Math.max(SHEET.top + 24, G.aim.aimY - 7);
      if (code === 'ArrowRight') G.aim.aimY = Math.min(SHEET.bottom - 24, G.aim.aimY + 7);
      if (code === 'ArrowUp') G.aim.power = Math.min(100, G.aim.power + 2);
      if (code === 'ArrowDown') G.aim.power = Math.max(5, G.aim.power - 2);
      if (code === 'KeyQ') G.aim.spin = -1;
      if (code === 'KeyE') G.aim.spin = 1;
      if (code === 'Enter') playerDeliver();
      if (code === 'Space' && !G.aim.charging) {
        G.aim.charging = true; G.aim.chargeDirection = 1; G.aim.power = 8;
      }
    } else if (G.phase === 'slide' && code === 'Space') {
      G.aim.sweeping = true;
    }
  },
});

// ---- boot, resize, staging, debug hook -----------------------------------

function resizeCanvas() {
  const dpr = Math.min(2, window.devicePixelRatio || 1);
  canvas.width = Math.floor(window.innerWidth * dpr);
  canvas.height = Math.floor(window.innerHeight * dpr);
}
window.addEventListener('resize', resizeCanvas);
resizeCanvas();

const params = new URLSearchParams(window.location.search);
const shot = params.get('shot');
if (shot && stageScreenshot(G, shot)) {
  // Frozen staged state for screenshots; render loop still paints it.
} else if (params.get('seed')) {
  G.rand = makeSeededRandom(Number(params.get('seed')) || 1);
}

// Debug/playtest hook: lets a headless test deliver stones and finish an
// end without synthetic mouse choreography. Harmless in normal play.
window.__senja = {
  game: G,
  startMatch: (ends) => { resetMatch(ends || 4); return G.phase; },
  deliverPlayer: (power, aimY, spin) => {
    if (G.phase !== 'aim') return `phase=${G.phase}`;
    G.aim.power = power; G.aim.aimY = aimY; G.aim.spin = spin;
    playerDeliver();
    return 'delivered';
  },
  fastForward: (seconds) => {
    const wasFrozen = G.frozen;
    G.frozen = false;
    for (let t = 0; t < seconds; t += 1 / 60) update(1 / 60);
    G.frozen = wasFrozen;
    return { phase: G.phase, totals: G.match.totals, end: G.match.end, stones: G.stones.filter((s) => !s.removed).length };
  },
};

let lastTimestamp = performance.now();
function frame(now) {
  const dt = Math.min(0.05, (now - lastTimestamp) / 1000);
  lastTimestamp = now;
  update(dt);
  render();
  requestAnimationFrame(frame);
}
requestAnimationFrame(frame);
