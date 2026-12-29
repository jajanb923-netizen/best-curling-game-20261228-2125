// Rendering the rink: tropical sunset arena around a serious curling sheet —
// pebbled ice, painted lines, the house rings, boards, lamps, flags and a
// crowd. The sheet stays readable first; the character lives at the edges.

import { SHEET, VIEW_W, VIEW_H, makeSeededRandom } from './sheet-layout-ice.js';

export function drawArenaBackdrop(ctx, time) {
  // Sunset sky over the open-air Senja rink.
  const sky = ctx.createLinearGradient(0, 0, 0, VIEW_H);
  sky.addColorStop(0, '#2a1450');
  sky.addColorStop(0.42, '#6d2358');
  sky.addColorStop(0.72, '#c94b4b');
  sky.addColorStop(1, '#f08a3c');
  ctx.fillStyle = sky;
  ctx.fillRect(0, 0, VIEW_W, VIEW_H);

  // Low sun disc behind the house end.
  const sun = ctx.createRadialGradient(1080, 96, 8, 1080, 96, 190);
  sun.addColorStop(0, 'rgba(255,214,140,0.95)');
  sun.addColorStop(0.35, 'rgba(255,160,90,0.45)');
  sun.addColorStop(1, 'rgba(255,140,80,0)');
  ctx.fillStyle = sun;
  ctx.fillRect(830, 0, 450, 330);
  ctx.fillStyle = '#ffd98f';
  ctx.beginPath(); ctx.arc(1080, 96, 34, 0, Math.PI * 2); ctx.fill();

  // Palm silhouettes framing the rink (original shapes, drawn from arcs).
  drawPalmSilhouette(ctx, 36, 720, 1.15, -1);
  drawPalmSilhouette(ctx, 1252, 720, 1.3, 1);
  drawPalmSilhouette(ctx, 118, 720, 0.7, -1);

  // String lights sagging over the sheet.
  const rand = makeSeededRandom(77);
  for (let row = 0; row < 2; row++) {
    const y0 = 26 + row * 30;
    ctx.strokeStyle = 'rgba(20,8,30,0.55)';
    ctx.lineWidth = 1.6;
    ctx.beginPath();
    for (let x = 0; x <= VIEW_W; x += 16) {
      const sag = Math.sin((x / VIEW_W) * Math.PI * 4 + row) * 10;
      if (x === 0) ctx.moveTo(x, y0 + sag); else ctx.lineTo(x, y0 + sag);
    }
    ctx.stroke();
    for (let i = 0; i < 34; i++) {
      const x = 20 + i * 37 + rand() * 8;
      const sag = Math.sin((x / VIEW_W) * Math.PI * 4 + row) * 10;
      const twinkle = 0.65 + 0.35 * Math.sin(time * 2.4 + i * 1.7 + row * 3);
      ctx.fillStyle = `rgba(255,${190 + Math.floor(rand() * 40)},110,${twinkle})`;
      ctx.beginPath(); ctx.arc(x, y0 + sag + 6, 3.2, 0, Math.PI * 2); ctx.fill();
      ctx.fillStyle = `rgba(255,180,90,${0.16 * twinkle})`;
      ctx.beginPath(); ctx.arc(x, y0 + sag + 6, 9, 0, Math.PI * 2); ctx.fill();
    }
  }
}

function drawPalmSilhouette(ctx, baseX, baseY, scale, flip) {
  ctx.save();
  ctx.translate(baseX, baseY);
  ctx.scale(flip * scale, scale);
  ctx.strokeStyle = 'rgba(24,8,34,0.92)';
  ctx.fillStyle = 'rgba(24,8,34,0.92)';
  ctx.lineWidth = 13;
  ctx.lineCap = 'round';
  ctx.beginPath();
  ctx.moveTo(0, 0);
  ctx.quadraticCurveTo(26, -190, 74, -330);
  ctx.stroke();
  ctx.lineWidth = 7;
  for (let i = 0; i < 8; i++) {
    const a = -0.25 - i * 0.42;
    const len = 128 - Math.abs(i - 3) * 12;
    ctx.beginPath();
    ctx.moveTo(74, -330);
    ctx.quadraticCurveTo(
      74 + Math.cos(a) * len * 0.6, -330 + Math.sin(a) * len * 0.6 - 26,
      74 + Math.cos(a) * len, -330 + Math.sin(a) * len + 34,
    );
    ctx.stroke();
  }
  ctx.restore();
}

// Crowd dots + banners along the far boards, flags on the near side.
export function drawCrowdAndBoards(ctx, time) {
  const rand = makeSeededRandom(4242);
  // Far stand.
  ctx.fillStyle = 'rgba(26,10,44,0.88)';
  ctx.fillRect(SHEET.left - 26, 78, SHEET.right - SHEET.left + 52, 34);
  const skin = ['#f2c79b', '#d99a63', '#a96b3f', '#7c4a2d'];
  const shirts = ['#e63b2e', '#1f6fe0', '#f5b921', '#2ea86a', '#f2f2f2', '#ff7ab0'];
  for (let i = 0; i < 150; i++) {
    const x = SHEET.left - 14 + rand() * (SHEET.right - SHEET.left + 28);
    const y = 86 + rand() * 20 + Math.sin(time * 3 + i) * 0.8;
    ctx.fillStyle = shirts[Math.floor(rand() * shirts.length)];
    ctx.beginPath(); ctx.arc(x, y + 5, 4.6, Math.PI, 0); ctx.fill();
    ctx.fillStyle = skin[Math.floor(rand() * skin.length)];
    ctx.beginPath(); ctx.arc(x, y, 3.4, 0, Math.PI * 2); ctx.fill();
  }
  // Advertising boards with original rink slogans.
  const boards = [
    ['SENJA SWEEP', '#7c1d4e'], ['BRUSHBEND!', '#0f3f86'], ['ES TEH ARENA', '#14663c'],
    ['SAMUDRA CURLING CLUB', '#123a6e'], ['WARUNG SENJA', '#8a4b12'], ['SWEEP HARD', '#5b1e8a'],
  ];
  const bw = (SHEET.right - SHEET.left + 52) / boards.length;
  boards.forEach(([label, color], i) => {
    const x = SHEET.left - 26 + i * bw;
    ctx.fillStyle = color;
    ctx.fillRect(x, SHEET.bottom + 6, bw - 3, 30);
    ctx.fillStyle = 'rgba(255,255,255,0.92)';
    ctx.font = 'bold 15px system-ui, sans-serif';
    ctx.textAlign = 'center'; ctx.textBaseline = 'middle';
    ctx.fillText(label, x + bw / 2, SHEET.bottom + 21);
  });
  // Red-white pennant flags fluttering over the near boards.
  for (let i = 0; i < 22; i++) {
    const x = SHEET.left + 12 + i * 52;
    const wave = Math.sin(time * 5 + i * 1.3) * 3;
    ctx.fillStyle = i % 2 ? '#f4f4f4' : '#d92b2b';
    ctx.beginPath();
    ctx.moveTo(x, SHEET.bottom + 44);
    ctx.lineTo(x + 24, SHEET.bottom + 50 + wave);
    ctx.lineTo(x, SHEET.bottom + 58);
    ctx.closePath(); ctx.fill();
  }
}

export function drawSheetAndHouse(ctx, iceCanvas) {
  // Apron + boards shadow.
  ctx.fillStyle = '#123a5e';
  roundRect(ctx, SHEET.left - 14, SHEET.top - 12, SHEET.right - SHEET.left + 28, SHEET.bottom - SHEET.top + 24, 18);
  ctx.fill();
  ctx.drawImage(iceCanvas, 0, 0);

  ctx.save();
  ctx.beginPath();
  ctx.rect(SHEET.left, SHEET.top, SHEET.right - SHEET.left, SHEET.bottom - SHEET.top);
  ctx.clip();

  // House rings: blue 12ft, white 8ft, red 4ft, white button — painted
  // under the ice with a slight sheen.
  ring(ctx, SHEET.houseOuterR, '#1c63c8');
  ring(ctx, SHEET.houseMidR, '#f4f9ff');
  ring(ctx, SHEET.houseInnerR, '#d92b2b');
  ring(ctx, SHEET.buttonR, '#f4f9ff');
  ctx.strokeStyle = 'rgba(10,40,90,0.35)';
  ctx.lineWidth = 2;
  [SHEET.houseOuterR, SHEET.houseMidR, SHEET.houseInnerR, SHEET.buttonR].forEach((r) => {
    ctx.beginPath(); ctx.arc(SHEET.teeX, SHEET.teeY, r, 0, Math.PI * 2); ctx.stroke();
  });

  // Lines: centre, tee, hog lines, back line, hack.
  ctx.strokeStyle = 'rgba(28,99,200,0.55)';
  ctx.lineWidth = 3;
  line(ctx, SHEET.left, SHEET.centerY, SHEET.right, SHEET.centerY);
  line(ctx, SHEET.teeX, SHEET.top, SHEET.teeX, SHEET.bottom);
  ctx.strokeStyle = 'rgba(217,43,43,0.85)';
  ctx.lineWidth = 7;
  line(ctx, SHEET.farHogX, SHEET.top, SHEET.farHogX, SHEET.bottom);
  line(ctx, SHEET.nearHogX, SHEET.top, SHEET.nearHogX, SHEET.bottom);
  ctx.strokeStyle = 'rgba(20,60,120,0.8)';
  ctx.lineWidth = 4;
  line(ctx, SHEET.backX, SHEET.top, SHEET.backX, SHEET.bottom);
  // Sidelines.
  ctx.strokeStyle = 'rgba(255,255,255,0.9)';
  ctx.lineWidth = 4;
  ctx.strokeRect(SHEET.left + 2, SHEET.top + 2, SHEET.right - SHEET.left - 4, SHEET.bottom - SHEET.top - 4);

  // Hack (delivery foothold) and skip's broom target marker.
  ctx.fillStyle = '#243447';
  roundRect(ctx, SHEET.hackX - 26, SHEET.centerY - 14, 34, 28, 6); ctx.fill();
  ctx.fillStyle = '#f5b921';
  ctx.beginPath(); ctx.arc(SHEET.hackX, SHEET.centerY, 5, 0, Math.PI * 2); ctx.fill();

  // Labels a curling fan reads instantly.
  ctx.fillStyle = 'rgba(15,55,105,0.75)';
  ctx.font = 'bold 13px system-ui, sans-serif';
  ctx.textAlign = 'center';
  ctx.fillText('HOG LINE', SHEET.farHogX, SHEET.top + 20);
  ctx.fillText('TEE LINE', SHEET.teeX, SHEET.top + 20);
  ctx.fillText('BACK LINE', SHEET.backX, SHEET.top + 20);
  ctx.fillText('HACK', SHEET.hackX, SHEET.centerY + 46);
  ctx.fillText('THE HOUSE', SHEET.teeX, SHEET.teeY + SHEET.houseOuterR + 26);
  ctx.restore();
}

function ring(ctx, r, color) {
  ctx.fillStyle = color;
  ctx.beginPath(); ctx.arc(SHEET.teeX, SHEET.teeY, r, 0, Math.PI * 2); ctx.fill();
}

function line(ctx, x1, y1, x2, y2) {
  ctx.beginPath(); ctx.moveTo(x1, y1); ctx.lineTo(x2, y2); ctx.stroke();
}

export function roundRect(ctx, x, y, w, h, r) {
  ctx.beginPath();
  ctx.moveTo(x + r, y);
  ctx.arcTo(x + w, y, x + w, y + h, r);
  ctx.arcTo(x + w, y + h, x, y + h, r);
  ctx.arcTo(x, y + h, x, y, r);
  ctx.arcTo(x, y, x + w, y, r);
  ctx.closePath();
}
