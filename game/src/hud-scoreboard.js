// HUD and scoreboard: end, hammer, score and stones remaining are always
// on screen, big enough to read in the cover screenshot. Plus the power /
// weight meter, spin indicator, banners and the title / help panels.

import { VIEW_W, TEAMS } from './sheet-layout-ice.js';
import { roundRect } from './render-sheet-house.js';
import { stonesRemaining, STONES_PER_END } from './match-ends-hammer.js';

const FONT = 'system-ui, "Segoe UI", sans-serif';

export function drawTopScoreboard(ctx, match, phaseLabel) {
  ctx.save();
  // Panel.
  ctx.fillStyle = 'rgba(16,8,36,0.82)';
  roundRect(ctx, 238, 8, 804, 62, 14); ctx.fill();
  ctx.strokeStyle = 'rgba(255,200,120,0.65)';
  ctx.lineWidth = 2;
  roundRect(ctx, 238, 8, 804, 62, 14); ctx.stroke();

  drawTeamScore(ctx, 262, match, 0);
  drawTeamScore(ctx, 806, match, 1);

  // Centre: end + hammer.
  ctx.textAlign = 'center'; ctx.textBaseline = 'middle';
  ctx.fillStyle = '#ffd98f';
  ctx.font = `900 25px ${FONT}`;
  ctx.fillText(`END ${Math.min(match.end, match.totalEnds)} / ${match.totalEnds}`, 640, 28);
  ctx.font = `700 14px ${FONT}`;
  ctx.fillStyle = '#ffffff';
  const hammerName = TEAMS[match.hammer].name;
  ctx.fillText(`🔨 HAMMER: ${hammerName} (LAST STONE)`, 640, 54);
  if (phaseLabel) {
    ctx.font = `700 13px ${FONT}`;
    ctx.fillStyle = 'rgba(255,255,255,0.85)';
    ctx.fillText(phaseLabel, 640, 86);
  }
  ctx.restore();
}

function drawTeamScore(ctx, x, match, teamId) {
  const team = TEAMS[teamId];
  ctx.save();
  ctx.fillStyle = team.handle;
  roundRect(ctx, x, 16, 212, 46, 10); ctx.fill();
  ctx.fillStyle = 'rgba(0,0,0,0.25)';
  roundRect(ctx, x, 44, 212, 18, 8); ctx.fill();
  ctx.textBaseline = 'middle';
  ctx.textAlign = 'left';
  ctx.fillStyle = '#ffffff';
  ctx.font = `900 19px ${FONT}`;
  ctx.fillText(team.name + (teamId === 0 ? ' · YOU' : ' · CPU'), x + 12, 30);
  ctx.textAlign = 'right';
  ctx.font = `900 34px ${FONT}`;
  ctx.fillText(String(match.totals[teamId]), x + 200, 38);
  // Stones remaining as little granite dots.
  const left = stonesRemaining(match, teamId);
  for (let i = 0; i < STONES_PER_END; i++) {
    const dx = x + 16 + i * 17;
    ctx.beginPath(); ctx.arc(dx, 53, 6, 0, Math.PI * 2);
    if (i < left) {
      ctx.fillStyle = '#e8eef5'; ctx.fill();
      ctx.strokeStyle = team.handleDark; ctx.lineWidth = 2.4; ctx.stroke();
    } else {
      ctx.fillStyle = 'rgba(255,255,255,0.22)'; ctx.fill();
    }
  }
  ctx.restore();
}

// Per-end score strip under the sheet (sporting scoreboard spirit).
export function drawEndByEndStrip(ctx, match) {
  ctx.save();
  const w = 560, x = (VIEW_W - w) / 2, y = 668;
  ctx.fillStyle = 'rgba(16,8,36,0.78)';
  roundRect(ctx, x, y, w, 42, 10); ctx.fill();
  ctx.strokeStyle = 'rgba(255,200,120,0.5)';
  ctx.lineWidth = 1.5;
  roundRect(ctx, x, y, w, 42, 10); ctx.stroke();
  const cols = match.totalEnds + 2;
  const cw = w / cols;
  ctx.textAlign = 'center'; ctx.textBaseline = 'middle';
  ctx.font = `800 13px ${FONT}`;
  ctx.fillStyle = '#ffd98f';
  ctx.fillText('END', x + cw / 2, y + 21);
  for (let e = 0; e < match.totalEnds; e++) {
    const cx = x + cw * (e + 1) + cw / 2;
    ctx.fillStyle = e + 1 === match.end && !match.finished ? '#ffffff' : 'rgba(255,255,255,0.6)';
    ctx.fillText(String(e + 1), cx, y + 12);
    const line = match.endScores[e];
    ctx.font = `900 15px ${FONT}`;
    if (line) {
      ctx.fillStyle = line.senja > 0 ? '#ff8a70' : (line.samudra > 0 ? '#7ab5ff' : '#cccccc');
      ctx.fillText(line.blank ? '0–0' : `${line.senja}–${line.samudra}`, cx, y + 30);
    } else {
      ctx.fillStyle = 'rgba(255,255,255,0.35)';
      ctx.fillText('·', cx, y + 30);
    }
    ctx.font = `800 13px ${FONT}`;
  }
  ctx.fillStyle = '#ffd98f';
  ctx.font = `900 15px ${FONT}`;
  ctx.fillText(`${match.totals[0]}–${match.totals[1]}`, x + cw * (match.totalEnds + 1) + cw / 2, y + 21);
  ctx.restore();
}

// Weight meter: draw / takeout zones marked, so weight is a readable skill.
export function drawPowerMeter(ctx, power, charging, spin) {
  ctx.save();
  const x = 44, y = 196, w = 30, h = 330;
  ctx.fillStyle = 'rgba(16,8,36,0.80)';
  roundRect(ctx, x - 12, y - 44, w + 76, h + 96, 14); ctx.fill();
  ctx.strokeStyle = 'rgba(255,200,120,0.55)'; ctx.lineWidth = 1.6;
  roundRect(ctx, x - 12, y - 44, w + 76, h + 96, 14); ctx.stroke();
  ctx.textAlign = 'center';
  ctx.fillStyle = '#ffd98f';
  ctx.font = `900 15px ${FONT}`;
  ctx.fillText('WEIGHT', x + w / 2 + 12, y - 26);
  // Track with zones: guard (low), draw (mid), takeout (high).
  const zones = [
    [0, 48, '#3d7ac2', 'GUARD'],
    [48, 70, '#2ea86a', 'DRAW'],
    [70, 100, '#e63b2e', 'TAKEOUT'],
  ];
  for (const [lo, hi, color, label] of zones) {
    const zy = y + h - (hi / 100) * h;
    const zh = ((hi - lo) / 100) * h;
    ctx.fillStyle = color;
    ctx.globalAlpha = 0.55;
    ctx.fillRect(x, zy, w, zh);
    ctx.globalAlpha = 1;
    ctx.fillStyle = '#ffffff';
    ctx.font = `800 10px ${FONT}`;
    ctx.textAlign = 'left';
    ctx.fillText(label, x + w + 5, zy + zh / 2 + 3);
  }
  // Fill up to current power.
  const fillH = (power / 100) * h;
  const grad = ctx.createLinearGradient(0, y + h, 0, y);
  grad.addColorStop(0, '#ffd94d');
  grad.addColorStop(1, '#ff5c40');
  ctx.fillStyle = grad;
  ctx.fillRect(x + 3, y + h - fillH, w - 6, fillH);
  ctx.strokeStyle = '#ffffff'; ctx.lineWidth = 2;
  ctx.strokeRect(x, y, w, h);
  ctx.fillStyle = '#ffffff';
  ctx.font = `900 19px ${FONT}`;
  ctx.textAlign = 'center';
  ctx.fillText(String(Math.round(power)), x + w / 2 + 12, y + h + 24);
  // Spin indicator.
  ctx.font = `800 12px ${FONT}`;
  ctx.fillStyle = spin === 0 ? '#cccccc' : '#ffd94d';
  const spinLabel = spin > 0 ? '↷ IN-TURN' : (spin < 0 ? '↶ OUT-TURN' : 'NO TURN');
  ctx.fillText(spinLabel, x + w / 2 + 12, y + h + 44);
  if (charging) {
    ctx.fillStyle = '#ffd94d';
    ctx.font = `900 12px ${FONT}`;
    ctx.fillText('RELEASE!', x + w / 2 + 12, y - 8);
  }
  ctx.restore();
}

export function drawBanner(ctx, banner, time) {
  if (!banner) return;
  const age = time - banner.bornAt;
  const life = banner.life || 2.2;
  if (age > life) return;
  const pop = age < 0.18 ? age / 0.18 : 1;
  const fade = age > life - 0.4 ? (life - age) / 0.4 : 1;
  ctx.save();
  ctx.globalAlpha = Math.max(0, fade);
  ctx.translate(VIEW_W / 2, 168);
  ctx.scale(0.7 + 0.3 * pop, 0.7 + 0.3 * pop);
  ctx.fillStyle = 'rgba(16,8,36,0.85)';
  ctx.font = `900 38px ${FONT}`;
  const titleW = ctx.measureText(banner.text).width;
  ctx.font = `700 16px ${FONT}`;
  const subW = banner.sub ? ctx.measureText(banner.sub).width : 0;
  const w = Math.max(340, titleW + 80, subW + 64);
  roundRect(ctx, -w / 2, -34, w, 68, 16); ctx.fill();
  ctx.strokeStyle = banner.color || '#ffd94d';
  ctx.lineWidth = 3;
  roundRect(ctx, -w / 2, -34, w, 68, 16); ctx.stroke();
  ctx.textAlign = 'center'; ctx.textBaseline = 'middle';
  ctx.fillStyle = banner.color || '#ffd94d';
  ctx.font = `900 38px ${FONT}`;
  ctx.fillText(banner.text, 0, banner.sub ? -10 : 2);
  if (banner.sub) {
    ctx.fillStyle = '#ffffff';
    ctx.font = `700 16px ${FONT}`;
    ctx.fillText(banner.sub, 0, 20);
  }
  ctx.restore();
}

export function drawTutorialStrip(ctx, lines) {
  ctx.save();
  ctx.fillStyle = 'rgba(16,8,36,0.82)';
  roundRect(ctx, 150, 640, 980, 24, 8); ctx.fill();
  ctx.fillStyle = '#ffffff';
  ctx.font = `700 14.5px ${FONT}`;
  ctx.textAlign = 'center'; ctx.textBaseline = 'middle';
  ctx.fillText(lines, VIEW_W / 2, 652);
  ctx.restore();
}

export function drawTitleScreen(ctx, time, totalEnds) {
  ctx.save();
  ctx.fillStyle = 'rgba(18,6,38,0.62)';
  ctx.fillRect(0, 0, VIEW_W, 720);
  ctx.textAlign = 'center';
  ctx.fillStyle = '#ffd98f';
  ctx.font = `900 84px ${FONT}`;
  ctx.shadowColor = 'rgba(255,120,60,0.8)';
  ctx.shadowBlur = 34;
  ctx.fillText('SENJA SWEEP', VIEW_W / 2, 210);
  ctx.shadowBlur = 0;
  ctx.fillStyle = '#ffffff';
  ctx.font = `900 34px ${FONT}`;
  ctx.fillText('— BRUSHBEND CURLING —', VIEW_W / 2, 262);
  ctx.font = `600 20px ${FONT}`;
  ctx.fillStyle = 'rgba(255,255,255,0.92)';
  const lines = [
    'Draw to the button, guard your shot stone, smash the takeout —',
    'then sweep hard: BRUSHBEND bends a running stone toward your brush.',
    '',
    'MOUSE aim · HOLD click / SPACE to charge weight · RELEASE to deliver',
    'Q / E choose turn (curl) · ← → aim · ↑ ↓ weight · ENTER deliver',
    'While it slides: HOLD + move mouse to sweep & bend · P pause · M mute',
    '',
    `Match: ${totalEnds} ends · 8 stones each · hammer throws last · closest stone scores`,
    'Press 2 / 4 / 8 for ends, then CLICK or SPACE to start',
  ];
  lines.forEach((text, i) => ctx.fillText(text, VIEW_W / 2, 330 + i * 30));
  const pulse = 0.75 + 0.25 * Math.sin(time * 4);
  ctx.globalAlpha = pulse;
  ctx.fillStyle = '#ffd94d';
  ctx.font = `900 26px ${FONT}`;
  ctx.fillText('▶  CLICK TO SLIDE OUT OF THE HACK', VIEW_W / 2, 640);
  ctx.restore();
}

export function drawEndScorePanel(ctx, match, settled) {
  ctx.save();
  ctx.fillStyle = 'rgba(18,6,38,0.55)';
  ctx.fillRect(0, 0, VIEW_W, 720);
  const w = 620, h = 300, x = (VIEW_W - w) / 2, y = 210;
  ctx.fillStyle = 'rgba(16,8,36,0.94)';
  roundRect(ctx, x, y, w, h, 20); ctx.fill();
  ctx.strokeStyle = '#ffd94d'; ctx.lineWidth = 3;
  roundRect(ctx, x, y, w, h, 20); ctx.stroke();
  ctx.textAlign = 'center';
  ctx.fillStyle = '#ffd98f';
  ctx.font = `900 40px ${FONT}`;
  const title = match.finished
    ? (match.winner === -1 ? 'MATCH DRAWN!' : `${TEAMS[match.winner].name} WINS THE MATCH!`)
    : `END ${match.endScores.length} COMPLETE`;
  ctx.fillText(title, VIEW_W / 2, y + 58);
  ctx.fillStyle = '#ffffff';
  ctx.font = `700 22px ${FONT}`;
  let detail;
  if (settled) {
    if (settled.scoringTeam === -1) detail = 'Blank end — no score, hammer stays put.';
    else detail = `${TEAMS[settled.scoringTeam].name} scores ${settled.points} — closest to the button.`;
  } else detail = '';
  ctx.fillText(detail, VIEW_W / 2, y + 100);
  ctx.font = `900 54px ${FONT}`;
  ctx.fillStyle = '#ff8a70';
  ctx.fillText(`SENJA ${match.totals[0]}`, VIEW_W / 2 - 160, y + 176);
  ctx.fillStyle = '#7ab5ff';
  ctx.fillText(`${match.totals[1]} SAMUDRA`, VIEW_W / 2 + 160, y + 176);
  ctx.fillStyle = 'rgba(255,255,255,0.9)';
  ctx.font = `700 19px ${FONT}`;
  ctx.fillText(match.finished
    ? 'CLICK / SPACE — play again'
    : `Hammer next end: ${TEAMS[match.hammer].name} · CLICK / SPACE to continue`, VIEW_W / 2, y + 240);
  ctx.restore();
}
