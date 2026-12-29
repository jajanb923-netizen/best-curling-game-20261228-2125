// Sheet geometry and the pebbled-ice texture: one place that knows where
// every line of the rink lives, in logical 1280x720 canvas coordinates.
// Delivery runs left (hack) to right (house), so the whole sheet, the house
// and both teams read at a glance in a single screenshot.

export const VIEW_W = 1280;
export const VIEW_H = 720;

export const SHEET = {
  left: 70, right: 1210, top: 118, bottom: 602,
  centerY: 360,
  hackX: 168,          // delivery point
  nearHogX: 330,       // release must happen before here (visual)
  farHogX: 792,        // a stone that stops short of here is removed
  teeX: 982, teeY: 360,
  backX: 1148,         // stones fully past here are out
  houseOuterR: 152,    // 12-foot ring
  houseMidR: 102,      // 8-foot ring
  houseInnerR: 56,     // 4-foot ring
  buttonR: 20,
  stoneR: 19,
};

export const TEAMS = [
  { id: 0, name: 'SENJA', short: 'SEN', handle: '#e63b2e', handleDark: '#9c1f14', glow: 'rgba(255,92,64,0.55)' },
  { id: 1, name: 'SAMUDRA', short: 'SAM', handle: '#1f6fe0', handleDark: '#0f3f86', glow: 'rgba(64,150,255,0.55)' },
];

// Deterministic RNG so staged screenshots and the ice pebble are identical
// on every load (mulberry32).
export function makeSeededRandom(seed) {
  let a = seed >>> 0;
  return function nextRandom() {
    a |= 0; a = (a + 0x6D2B79F5) | 0;
    let t = Math.imul(a ^ (a >>> 15), 1 | a);
    t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}

// Pre-render the pebbled ice once to an offscreen canvas: base gradient,
// thousands of pebble speckles, skate scuffs and a soft centre sheen.
export function buildPebbledIceCanvas() {
  const c = document.createElement('canvas');
  c.width = VIEW_W; c.height = VIEW_H;
  const g = c.getContext('2d');
  const rand = makeSeededRandom(20261228);

  const base = g.createLinearGradient(0, SHEET.top, 0, SHEET.bottom);
  base.addColorStop(0, '#dceefb');
  base.addColorStop(0.45, '#c4e2f6');
  base.addColorStop(1, '#a9d2f0');
  g.fillStyle = base;
  g.fillRect(SHEET.left, SHEET.top, SHEET.right - SHEET.left, SHEET.bottom - SHEET.top);

  // Long frozen streaks along the slide direction.
  for (let i = 0; i < 90; i++) {
    const y = SHEET.top + rand() * (SHEET.bottom - SHEET.top);
    const x = SHEET.left + rand() * 700;
    const len = 140 + rand() * 420;
    g.strokeStyle = rand() > 0.5 ? 'rgba(255,255,255,0.10)' : 'rgba(90,150,205,0.10)';
    g.lineWidth = 1 + rand() * 3;
    g.beginPath(); g.moveTo(x, y); g.lineTo(x + len, y + (rand() - 0.5) * 8); g.stroke();
  }
  // Pebble: the frozen droplets real curling ice is sprayed with.
  for (let i = 0; i < 5200; i++) {
    const x = SHEET.left + rand() * (SHEET.right - SHEET.left);
    const y = SHEET.top + rand() * (SHEET.bottom - SHEET.top);
    const r = 0.6 + rand() * 1.5;
    g.fillStyle = rand() > 0.45 ? 'rgba(255,255,255,0.5)' : 'rgba(110,170,220,0.35)';
    g.beginPath(); g.arc(x, y, r, 0, Math.PI * 2); g.fill();
  }
  // Scuff arcs near the house where stones have been swept home.
  for (let i = 0; i < 46; i++) {
    const a = rand() * Math.PI * 2;
    const rr = 40 + rand() * 190;
    g.strokeStyle = 'rgba(255,255,255,0.16)';
    g.lineWidth = 1 + rand() * 2;
    g.beginPath();
    g.arc(SHEET.teeX, SHEET.teeY, rr, a, a + 0.4 + rand() * 0.8);
    g.stroke();
  }
  // Soft sheen down the middle.
  const sheen = g.createRadialGradient(640, 360, 60, 640, 360, 720);
  sheen.addColorStop(0, 'rgba(255,255,255,0.20)');
  sheen.addColorStop(1, 'rgba(255,255,255,0)');
  g.fillStyle = sheen;
  g.fillRect(SHEET.left, SHEET.top, SHEET.right - SHEET.left, SHEET.bottom - SHEET.top);
  return c;
}

export function distanceToButton(stone) {
  return Math.hypot(stone.x - SHEET.teeX, stone.y - SHEET.teeY);
}

export function isInHouse(stone) {
  return distanceToButton(stone) <= SHEET.houseOuterR + SHEET.stoneR * 0.4;
}

// A stone is out of play past the back line, off the side, or back past the hack.
export function isOutOfPlay(stone) {
  return stone.x - SHEET.stoneR > SHEET.backX
    || stone.y - SHEET.stoneR < SHEET.top
    || stone.y + SHEET.stoneR > SHEET.bottom
    || stone.x + SHEET.stoneR < SHEET.left + 10;
}
