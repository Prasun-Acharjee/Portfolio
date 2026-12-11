/* Christmas 2026: a snow globe to play with.
   A snowy hill with a cottage, a tree and its presents, a snowman, and Cheeto and Teeto,
   inside a glass globe you can turn, shake and poke. Plain 2D canvas, no libraries. */
(() => {
'use strict';

const TAU = Math.PI * 2;
const $ = s => document.querySelector(s);
const root = document.documentElement;
const reduce = matchMedia('(prefers-reduced-motion: reduce)').matches;
const params = new URLSearchParams(location.search);
const OG = root.classList.contains('og');

function rng(seed) {
  return () => {
    seed = seed + 0x6D2B79F5 | 0;
    let t = Math.imul(seed ^ seed >>> 15, 1 | seed);
    t = t + Math.imul(t ^ t >>> 7, 61 | t) ^ t;
    return ((t ^ t >>> 14) >>> 0) / 4294967296;
  };
}
const R = rng(20261225);

/* ---------------------------------------------------------------- names */
function cleanName(s) {
  return String(s || '').replace(/[^\p{L}\p{N} '\-.&]/gu, '').replace(/\s+/g, ' ').trim().slice(0, 24);
}
const toName = cleanName(params.get('to'));
const upper = s => s.toLocaleUpperCase();
let engraving = [toName ? `MERRY CHRISTMAS, ${upper(toName)}` : 'MERRY CHRISTMAS', 'FROM PRASUN, CHEETO AND TEETO'];

if (toName && !OG) {
  const line = $('#toLine');
  line.textContent = toName;
  line.hidden = false;
  $('#kicker').textContent = `A snow globe for ${toName}`;
  document.title = `Merry Christmas, ${toName}`;
  $('#sendTitle').textContent = 'Send one on';
}

/* ---------------------------------------------------------------- countdown */
function countdown() {
  const now = new Date();
  const today = new Date(now.getFullYear(), now.getMonth(), now.getDate());
  const after = 'Christmas has been and gone, but the snow is still falling. Happy New Year from all three of us.';
  if (now.getMonth() === 0 && now.getDate() <= 6) return after;
  const days = Math.round((new Date(now.getFullYear(), 11, 25) - today) / 864e5);
  if (days > 1) return `<strong>${days} sleeps</strong> to Christmas. Until then, the snow is on us.`;
  if (days === 1) return '<strong>One more sleep</strong> to Christmas.';
  if (days === 0) return '<strong>It’s Christmas today.</strong> Shake the globe once for luck.';
  return after;
}
$('#when').innerHTML = countdown();

/* ---------------------------------------------------------------- the hill */
// One smooth, snowy hill: a slice of a big sphere sitting on the floor of the globe.
const FLOOR = -0.56, MA = 0.8, MH = 0.32;
const MR = (MA * MA + MH * MH) / (2 * MH), MCY = FLOOR + MH - MR;
const FLOOR_R = Math.sqrt(1 - FLOOR * FLOOR) - 0.01;
function surface(x, z) {
  const r2 = x * x + z * z;
  return r2 < MA * MA ? Math.max(FLOOR, MCY + Math.sqrt(MR * MR - r2)) : FLOOR;
}
function normalAt(x, z) {
  if (x * x + z * z >= MA * MA) return [0, 1, 0];
  const y = surface(x, z);
  return [x / MR, (y - MCY) / MR, z / MR];
}

const treeAt = [0.03, -0.24];
const houseAt = [-0.4, -0.04];
const snowmanAt = [0.36, 0.08];
const catsAt = [-0.1, 0.3];
const HOUSE_YAW = -0.6;
const gifts = [
  { at: [treeAt[0] + 0.14, treeAt[1] + 0.08], box: '#D6264F', ribbon: '#F2C14E', item: 'fish', w: 0.072, line: 'A fish. Teeto has already claimed it.' },
  { at: [treeAt[0] - 0.13, treeAt[1] + 0.09], box: '#3D6FB6', ribbon: '#FFFFFF', item: 'star', w: 0.064, line: 'A spare star, just in case.' },
  { at: [treeAt[0] + 0.01, treeAt[1] + 0.15], box: '#E8B23A', ribbon: '#D6264F', item: 'heart', w: 0.058, line: 'A little love from all three of us.' }
].map(g => ({ ...g, t: -1 }));

/* ---------------------------------------------------------------- the cottage */
function box(x0, x1, y0, y1, z0, z1) {
  return [[x0, y0, z0], [x1, y0, z0], [x1, y0, z1], [x0, y0, z1], [x0, y1, z0], [x1, y1, z0], [x1, y1, z1], [x0, y1, z1]];
}
const HS = 1.25, HW = 0.055, HD = 0.04, HH = 0.06, RH = 0.05;
const house = { v: [...box(-HW, HW, 0, HH, -HD, HD), [-HW, HH + RH, 0], [HW, HH + RH, 0]], f: [] };
// the roof overhangs the walls a little: eave corners 10 to 13, ridge ends 14 and 15
house.v.push([-HW - 0.008, HH - 0.006, HD + 0.012], [HW + 0.008, HH - 0.006, HD + 0.012], [HW + 0.008, HH - 0.006, -HD - 0.012], [-HW - 0.008, HH - 0.006, -HD - 0.012]);
house.v.push([-HW - 0.008, HH + RH, 0], [HW + 0.008, HH + RH, 0]);
house.f.push(
  { i: [3, 2, 6, 7], c: 'wallHouse' }, { i: [1, 0, 4, 5], c: 'wallHouse' },
  { i: [2, 1, 5, 9, 6], c: 'wallHouse' }, { i: [0, 3, 7, 8, 4], c: 'wallHouse' },
  { i: [10, 11, 15, 14], c: 'roof' }, { i: [12, 13, 14, 15], c: 'roof' }
);
// chimney on the back slope
{
  const b = house.v.length;
  house.v.push(...box(0.018, 0.036, HH + 0.012, HH + RH + 0.03, -0.03, -0.012));
  const q = (a, b2, c, d) => [a, b2, c, d].map(n => n + b), o = [0.027, HH + 0.04, -0.021];
  house.f.push({ i: q(3, 2, 6, 7), c: 'chimney', o }, { i: q(1, 0, 4, 5), c: 'chimney', o }, { i: q(2, 1, 5, 6), c: 'chimney', o }, { i: q(0, 3, 7, 4), c: 'chimney', o }, { i: q(4, 7, 6, 5), c: 'chimneyTop', o });
}
// windows and a door, a hair proud of the walls
function pane(x0, x1, y0, y1, z, c) { const b = house.v.length; house.v.push([x0, y0, z], [x1, y0, z], [x1, y1, z], [x0, y1, z]); house.f.push({ i: [b, b + 1, b + 2, b + 3], c, flat: true }); }
pane(-0.042, -0.018, 0.024, 0.046, HD + 0.002, 'window');
pane(0.018, 0.042, 0.024, 0.046, HD + 0.002, 'window');
pane(-0.009, 0.009, 0, 0.04, HD + 0.002, 'door');
{ // a window on each gable end
  const b = house.v.length;
  house.v.push([HW + 0.002, 0.022, 0.012], [HW + 0.002, 0.022, -0.012], [HW + 0.002, 0.044, -0.012], [HW + 0.002, 0.044, 0.012]);
  house.f.push({ i: [b, b + 1, b + 2, b + 3], c: 'window', flat: true });
  house.v.push([-HW - 0.002, 0.022, -0.012], [-HW - 0.002, 0.022, 0.012], [-HW - 0.002, 0.044, 0.012], [-HW - 0.002, 0.044, -0.012]);
  house.f.push({ i: [b + 4, b + 5, b + 6, b + 7], c: 'window', flat: true });
}
// face normals, turned to point outwards
{
  for (const f of house.f) {
    const cen = f.o || [0, HH / 2, 0];
    const p = f.i.map(n => house.v[n]);
    const u = [p[1][0] - p[0][0], p[1][1] - p[0][1], p[1][2] - p[0][2]];
    const w = [p[2][0] - p[0][0], p[2][1] - p[0][1], p[2][2] - p[0][2]];
    let n = [u[1] * w[2] - u[2] * w[1], u[2] * w[0] - u[0] * w[2], u[0] * w[1] - u[1] * w[0]];
    const l = Math.hypot(...n) || 1; n = n.map(v => v / l);
    const m = p.reduce((s, q) => [s[0] + q[0] / p.length, s[1] + q[1] / p.length, s[2] + q[2] / p.length], [0, 0, 0]);
    if ((m[0] - cen[0]) * n[0] + (m[1] - cen[1]) * n[1] + (m[2] - cen[2]) * n[2] < 0) n = n.map(v => -v);
    f.n = n;
  }
}
const chimneyTop = [0.027, HH + RH + 0.03, -0.021];

/* ---------------------------------------------------------------- Cheeto and Teeto */
const P2 = d => new Path2D(d);
const cats = [
  { // Cheeto: white and orange
    w: 80, parts: [
      { s: P2('M58 78 C92 82 100 60 90 46'), c: '#E08A3C', lw: 9 },
      { p: P2('M14 82 C8 46 22 26 40 26 C58 26 72 46 66 82Z'), c: '#F4EEE4' },
      { p: P2('M18 70 C22 50 34 40 44 40 C40 56 32 70 18 70Z'), c: '#E08A3C' },
      { p: P2('M24 14 L22 -4 L36 8Z M56 14 L58 -4 L44 8Z'), c: '#E08A3C' },
      { p: P2('M57 18 A17 17 0 1 1 23 18 A17 17 0 1 1 57 18Z'), c: '#F4EEE4' },
      { p: P2('M26 10 C30 2 40 0 44 6 C38 10 32 16 26 18Z'), c: '#E08A3C' },
      { p: P2('M25 5 C30 -8 46 -16 66 -14 C58 -10 56 -2 55 5Z'), c: '#D6264F' },
      { p: P2('M25.5 2 H54.5 A3.5 3.5 0 0 1 54.5 9 H25.5 A3.5 3.5 0 0 1 25.5 2Z'), c: '#F4EEE4' },
      { p: P2('M70.5 -14 A4.5 4.5 0 1 1 61.5 -14 A4.5 4.5 0 1 1 70.5 -14Z'), c: '#F4EEE4' }
    ]
  },
  { // Teeto: ginger stripes
    w: 84, parts: [
      { s: P2('M62 82 C100 86 106 60 94 44'), c: '#D9792B', lw: 12 },
      { p: P2('M12 86 C6 46 22 26 42 26 C62 26 78 46 72 86Z'), c: '#D9792B' },
      { s: P2('M24 50 Q42 58 60 50 M22 62 Q42 70 62 62'), c: '#A9541A', lw: 4 },
      { p: P2('M24 14 L22 -6 L37 8Z M60 14 L62 -6 L47 8Z'), c: '#D9792B' },
      { p: P2('M60 18 A18 18 0 1 1 24 18 A18 18 0 1 1 60 18Z'), c: '#D9792B' },
      { s: P2('M32 6 Q42 12 52 6'), c: '#A9541A', lw: 3 },
      { p: P2('M59 4 C54 -9 38 -17 18 -16 C26 -11 28 -3 29 4Z'), c: '#D6264F' },
      { p: P2('M27.5 1 H58.5 A3.5 3.5 0 0 1 58.5 8 H27.5 A3.5 3.5 0 0 1 27.5 1Z'), c: '#F4EEE4' },
      { p: P2('M22.5 -16 A4.5 4.5 0 1 1 13.5 -16 A4.5 4.5 0 1 1 22.5 -16Z'), c: '#F4EEE4' }
    ]
  }
];

/* ---------------------------------------------------------------- snow */
const FLAKES = 300;
const flakes = [];
for (let i = 0; i < FLAKES; i++) {
  const a = R() * TAU, d = Math.sqrt(R()) * (FLOOR_R - 0.02);
  const x = Math.cos(a) * d, z = Math.sin(a) * d;
  flakes.push({ x, y: surface(x, z), z, vx: 0, vy: 0, vz: 0, air: false, r: 0.0055 + R() * 0.008, ph: R() * TAU });
}
const smoke = [];
let smokeClock = 0;

/* ---------------------------------------------------------------- canvas */
const cv = $('#globe');
const ctx = cv.getContext('2d');
const TILT = 0.42, ct = Math.cos(TILT), st = Math.sin(TILT);
const LIGHT = (() => { const v = [-0.45, 0.75, 0.5], l = Math.hypot(...v); return v.map(x => x / l); })();
let W = 0, H = 0, S = 1, CX = 0, CY = 0, dpr = 1;
let rot = 0.35, rc = 1, rs = 0, rotVel = reduce ? 0 : 0.14;
let wob = 0, wobV = 0, time = 0;

function resize() {
  dpr = Math.min(2, window.devicePixelRatio || 1);
  const w = cv.clientWidth, h = cv.clientHeight;
  if (!w || !h) return;
  W = cv.width = Math.round(w * dpr); H = cv.height = Math.round(h * dpr);
  S = Math.min(W / 2.2, H / 2.62);
  CX = W / 2; CY = H / 2 - 0.28 * S;
}

// local (x, y, z) inside the globe to screen; z points at the viewer, y is up
function proj(x, y, z) {
  const X = x * rc + z * rs, Z = -x * rs + z * rc;
  return [CX + X * S, CY + (Z * st - y * ct) * S, Z * ct + y * st];
}
const depthOf = (x, y, z) => (-x * rs + z * rc) * ct + y * st;

/* ---------------------------------------------------------------- colours */
let pal;
function hexRgb(h) { const n = parseInt(h.slice(1), 16); return [n >> 16 & 255, n >> 8 & 255, n & 255]; }
function shade(h, f) { const [r, g, b] = hexRgb(h); return `rgb(${Math.round(Math.min(255, r * f))},${Math.round(Math.min(255, g * f))},${Math.round(Math.min(255, b * f))})`; }
function setPalette() {
  const dark = root.dataset.theme === 'dark';
  pal = dark ? {
    dark, in1: '#22365A', in2: '#0D1829', snow1: '#EEF3FA', snow2: '#93A6BF', floor: '#B9C7D9', ink: '#0F1A2B',
    base1: '#1A2742', base2: '#060C17', collar: '#2A3A5A', gold: '#E8C277',
    rim: 'rgba(230,236,245,.42)', flake: '#FFFFFF', flakeEdge: 'rgba(15,26,43,.35)', smoke: '169,182,201',
    wallHouse: '#B23A3A', roof: '#E4EBF4', roofEdge: '#9AA6B8', chimney: '#7A3A2E', chimneyTop: '#2A2020', window: '#FFD36B', windowOff: '#2B3445', door: '#4A2A1A',
    tree: '#2E7D4F', tree2: '#226640', trunk: '#6A4628', star: '#F2C14E', shadow: 'rgba(0,0,0,.45)', glow: 1,
    bubble: '#F7F9F4', bubbleInk: '#16294A', deer: '#8A5A36', sleigh: '#D6264F'
  } : {
    dark, in1: '#EEF3F7', in2: '#C6D5E2', snow1: '#FFFFFF', snow2: '#C9D6E3', floor: '#E6ECF2', ink: '#16294A',
    base1: '#2A3E63', base2: '#0F1C35', collar: '#3A4F77', gold: '#E2BC6C',
    rim: 'rgba(22,41,74,.32)', flake: '#FFFFFF', flakeEdge: 'rgba(22,41,74,.45)', smoke: '95,107,126',
    wallHouse: '#B23A3A', roof: '#F7F9F4', roofEdge: '#B9C2CC', chimney: '#8A3E30', chimneyTop: '#3A2A26', window: '#FFC94D', windowOff: '#6B7585', door: '#5A3420',
    tree: '#2E7D4F', tree2: '#226640', trunk: '#7A5230', star: '#E8B23A', shadow: 'rgba(22,41,74,.22)', glow: 0.55,
    bubble: '#FFFFFF', bubbleInk: '#16294A', deer: '#8A5A36', sleigh: '#D6264F'
  };
}

/* ---------------------------------------------------------------- what's going on */
const play = {
  treeMode: 0, sparks: [], hatT: -1, armT: -1, catT: -1, houseOn: true,
  sleighT: -1, lastSleigh: -99, shakes: 0, bubble: null, lines: { snowman: 0, cats: 0 }
};
let hits = [];

/* ---------------------------------------------------------------- drawing helpers */
function polyPath(pts) { ctx.beginPath(); ctx.moveTo(pts[0][0], pts[0][1]); for (let i = 1; i < pts.length; i++) ctx.lineTo(pts[i][0], pts[i][1]); ctx.closePath(); }
function hit(id, x0, y0, x1, y1, extra) { hits.push({ id, x0, y0, x1, y1, ...extra }); }

function star(x, y, r) {
  ctx.beginPath();
  for (let i = 0; i < 10; i++) { const a = -Math.PI / 2 + i * Math.PI / 5, rr = i % 2 ? r * 0.45 : r; ctx.lineTo(x + Math.cos(a) * rr, y + Math.sin(a) * rr); }
  ctx.closePath();
}

function hull(pts) {
  pts.sort((a, b) => a[0] - b[0] || a[1] - b[1]);
  const cross = (o, a, b) => (a[0] - o[0]) * (b[1] - o[1]) - (a[1] - o[1]) * (b[0] - o[0]);
  const lo = [], up = [];
  for (const p of pts) { while (lo.length > 1 && cross(lo[lo.length - 2], lo[lo.length - 1], p) <= 0) lo.pop(); lo.push(p); }
  for (let i = pts.length - 1; i >= 0; i--) { const p = pts[i]; while (up.length > 1 && cross(up[up.length - 2], up[up.length - 1], p) <= 0) up.pop(); up.push(p); }
  return lo.slice(0, -1).concat(up.slice(0, -1));
}

function drawFloor() {
  const c = proj(0, FLOOR, 0);
  ctx.beginPath();
  ctx.ellipse(c[0], c[1], FLOOR_R * S, FLOOR_R * st * S, 0, 0, TAU);
  ctx.fillStyle = pal.floor; ctx.fill();
}

function drawHill() {
  // the hill looks the same from every side, so its outline doesn't turn with the globe
  const pts = [];
  const flat = (x, y, z) => [CX + x * S, CY + (z * st - y * ct) * S];
  for (let i = 0; i < 72; i++) { const a = i / 72 * TAU; pts.push(flat(Math.cos(a) * MA, FLOOR, Math.sin(a) * MA)); }
  for (let i = 0; i <= 72; i++) {
    const p = i / 72 * Math.PI, x = Math.cos(p) * MR, y = MCY + Math.sin(p) * MR * ct, z = -Math.sin(p) * MR * st;
    if (y >= FLOOR) pts.push(flat(x, y, z));
  }
  polyPath(hull(pts));
  const top = proj(0, FLOOR + MH, 0);
  const g = ctx.createRadialGradient(top[0] - 0.25 * S, top[1] - 0.05 * S, 0.05 * S, top[0], top[1] + 0.2 * S, 0.95 * S);
  g.addColorStop(0, pal.snow1); g.addColorStop(0.55, pal.snow1); g.addColorStop(1, pal.snow2);
  ctx.fillStyle = g; ctx.fill();
}

const LIGHTS = [[-0.3, 0.30], [0.25, 0.36], [0.0, 0.48], [-0.42, 0.62], [0.36, 0.66], [-0.12, 0.74], [0.18, 0.84], [-0.48, 0.9], [0.5, 0.92], [0.02, 0.97]];
const BULBS = ['#E23B54', '#FFD36B', '#FFF4D6', '#5FA4D6'];
function bulb(i) {
  if (play.treeMode === 1) return ['#FFD36B', reduce ? 0.9 : 0.7 + 0.3 * Math.sin(time * 1.5 + i)];
  if (play.treeMode === 2) return [`hsl(${(time * 220 + i * 36) % 360} 90% 62%)`, reduce ? 1 : (Math.sin(time * 9 + i * 2.1) > -0.2 ? 1 : 0.25)];
  return [BULBS[i % 4], reduce ? 0.85 : 0.55 + 0.45 * Math.sin(time * 2.6 + i * 1.9)];
}
function drawTree(x, z) {
  const [px, py] = proj(x, surface(x, z), z);
  const h = 0.3 * ct * S, w = 0.17 * S;
  ctx.fillStyle = pal.trunk;
  ctx.fillRect(px - 0.012 * S, py - 0.035 * S, 0.024 * S, 0.035 * S);
  const tiers = [[0.1, 0.5, 1], [0.38, 0.75, 0.78], [0.62, 1, 0.55]];
  tiers.forEach(([b, t, s], i) => {
    ctx.beginPath();
    ctx.moveTo(px - w / 2 * s, py - h * b);
    ctx.lineTo(px, py - h * t);
    ctx.lineTo(px + w / 2 * s, py - h * b);
    ctx.quadraticCurveTo(px, py - h * b + 0.02 * S, px - w / 2 * s, py - h * b);
    ctx.fillStyle = i % 2 ? pal.tree2 : pal.tree; ctx.fill();
    ctx.strokeStyle = pal.snow1; ctx.lineWidth = 0.008 * S; ctx.lineCap = 'round';
    ctx.beginPath(); ctx.moveTo(px - w / 2 * s * 0.85, py - h * b - 0.004 * S); ctx.quadraticCurveTo(px, py - h * b + 0.012 * S, px + w / 2 * s * 0.85, py - h * b - 0.004 * S); ctx.stroke();
  });
  LIGHTS.forEach(([lx, ly], i) => {
    const [col, tw] = bulb(i);
    const bx = px + lx * w * (1.05 - ly) * 0.95, by = py - h * (0.1 + ly * 0.82);
    ctx.fillStyle = col;
    ctx.globalAlpha = 0.35 * tw * (play.treeMode === 2 ? 1 : pal.glow);
    ctx.beginPath(); ctx.arc(bx, by, (play.treeMode === 2 ? 0.02 : 0.016) * S, 0, TAU); ctx.fill();
    ctx.globalAlpha = 0.5 + 0.5 * tw;
    ctx.beginPath(); ctx.arc(bx, by, 0.0065 * S, 0, TAU); ctx.fill();
    ctx.globalAlpha = 1;
  });
  ctx.globalAlpha = 0.3 * pal.glow + 0.15;
  ctx.fillStyle = pal.star;
  ctx.beginPath(); ctx.arc(px, py - h, 0.03 * S, 0, TAU); ctx.fill();
  ctx.globalAlpha = 1;
  star(px, py - h, 0.024 * S); ctx.fill();
  hit('tree', px - w / 2, py - h - 0.03 * S, px + w / 2, py, { ax: px, ay: py - h - 0.03 * S });
}

function drawHouse(x, z) {
  const y = surface(x, z) - 0.004, yaw = HOUSE_YAW, c = Math.cos(yaw), s = Math.sin(yaw);
  const pts = house.v.map(([vx, vy, vz]) => { vx *= HS; vy *= HS; vz *= HS; return proj(x + vx * c + vz * s, y + vy, z - vx * s + vz * c); });
  const faces = [];
  for (const f of house.f) {
    const [nx, ny, nz] = f.n;
    const wx = nx * c + nz * s, wz = -nx * s + nz * c;
    const X = wx * rc + wz * rs, Z = -wx * rs + wz * rc;
    const toward = Z * ct + ny * st;
    if (toward <= 0.002) continue;
    const up = ny * ct - Z * st;
    const lam = Math.max(0, X * LIGHT[0] + up * LIGHT[1] + toward * LIGHT[2]);
    let d = 0; for (const n of f.i) d += pts[n][2]; d /= f.i.length;
    faces.push({ f, d: d + (f.flat ? 0.02 : 0), lam });
  }
  faces.sort((a, b) => a.d - b.d);
  for (const { f, lam } of faces) {
    polyPath(f.i.map(n => pts[n]));
    if (f.c === 'window') { ctx.fillStyle = play.houseOn ? pal.window : pal.windowOff; ctx.fill(); continue; }
    const col = pal[f.c];
    ctx.fillStyle = f.c === 'door' ? col : shade(col, 0.62 + 0.45 * lam);
    ctx.fill();
    if (f.c === 'roof') { ctx.strokeStyle = shade(pal.roofEdge, 0.9 + 0.2 * lam); ctx.lineWidth = 0.8 * dpr; ctx.stroke(); }
  }
  if (pal.dark && play.houseOn) {
    const [gx, gy] = proj(x, y + 0.035, z);
    const g = ctx.createRadialGradient(gx, gy, 0, gx, gy, 0.16 * S);
    g.addColorStop(0, 'rgba(255,201,77,.22)'); g.addColorStop(1, 'rgba(255,201,77,0)');
    ctx.fillStyle = g; ctx.beginPath(); ctx.arc(gx, gy, 0.16 * S, 0, TAU); ctx.fill();
  }
  let x0 = Infinity, y0 = Infinity, x1 = -Infinity, y1 = -Infinity;
  for (const p of pts) { x0 = Math.min(x0, p[0]); x1 = Math.max(x1, p[0]); y0 = Math.min(y0, p[1]); y1 = Math.max(y1, p[1]); }
  hit('house', x0, y0, x1, y1, { ax: (x0 + x1) / 2, ay: y0 });
}

function drawCat(cat, x, z, sizeY, lift) {
  const [px, py] = proj(x, surface(x, z) + lift, z);
  const sc = sizeY * ct * S / 102;
  ctx.save();
  ctx.translate(px, py);
  ctx.scale(sc, sc);
  ctx.translate(-cat.w / 2, -86);
  ctx.lineCap = 'round';
  for (const part of cat.parts) {
    if (part.s) { ctx.strokeStyle = part.c; ctx.lineWidth = part.lw; ctx.stroke(part.s); }
    else { ctx.fillStyle = part.c; ctx.fill(part.p); }
  }
  ctx.restore();
  return [px - cat.w / 2 * sc, py - 100 * sc, px + cat.w / 2 * sc, py];
}
function catLift(i) {
  if (play.catT < 0) return 0;
  const t = play.catT - i * 0.12;
  return t > 0 && t < 0.42 ? 0.07 * Math.sin(Math.PI * t / 0.42) : 0;
}
function drawCats() {
  const [x, z] = catsAt;
  const ox = 0.05;
  const dx = Math.cos(-rot) * ox, dz = -Math.sin(-rot) * ox;
  const spots = [[cats[0], [x - dx, z - dz], 0.125, 0], [cats[1], [x + dx, z + dz], 0.135, 1]];
  spots.sort((a, b) => depthOf(a[1][0], 0, a[1][1]) - depthOf(b[1][0], 0, b[1][1]));
  let x0 = Infinity, y0 = Infinity, x1 = -Infinity, y1 = -Infinity;
  for (const [cat, p, size, i] of spots) {
    const b = drawCat(cat, p[0], p[1], size, catLift(i));
    x0 = Math.min(x0, b[0]); y0 = Math.min(y0, b[1]); x1 = Math.max(x1, b[2]); y1 = Math.max(y1, b[3]);
  }
  hit('cats', x0, y0, x1, y1, { ax: (x0 + x1) / 2, ay: y0 });
}

function drawSnowman(x, z) {
  const [px, py] = proj(x, surface(x, z), z);
  const r1 = 0.052 * S, r2 = 0.038 * S, r3 = 0.029 * S;
  const c1 = py - r1 * 0.92, c2 = c1 - r1 - r2 * 0.6, c3 = c2 - r2 - r3 * 0.62;
  // stick arms, waving when bothered
  const wave = play.armT >= 0 ? Math.sin(play.armT * 18) * 0.5 * Math.max(0, 1 - play.armT / 1.2) : 0;
  ctx.strokeStyle = pal.trunk; ctx.lineWidth = 0.007 * S; ctx.lineCap = 'round';
  for (const side of [-1, 1]) {
    const a = (side < 0 ? Math.PI + 0.5 : -0.5) + side * wave;
    const sx = px + side * r2 * 0.8, sy = c2 - r2 * 0.1, l = 0.07 * S;
    const ex = sx + Math.cos(a) * l * (side < 0 ? 1 : 1), ey = sy - Math.abs(Math.sin(a)) * l;
    ctx.beginPath(); ctx.moveTo(sx, sy); ctx.lineTo(ex, ey);
    ctx.moveTo(sx + (ex - sx) * 0.7, sy + (ey - sy) * 0.7); ctx.lineTo(ex + side * 0.012 * S, sy + (ey - sy) * 0.7 - 0.014 * S);
    ctx.stroke();
  }
  for (const [cy, r] of [[c1, r1], [c2, r2], [c3, r3]]) {
    const g = ctx.createRadialGradient(px - r * 0.4, cy - r * 0.45, r * 0.1, px, cy, r);
    g.addColorStop(0, pal.snow1); g.addColorStop(1, pal.snow2);
    ctx.fillStyle = g; ctx.beginPath(); ctx.arc(px, cy, r, 0, TAU); ctx.fill();
  }
  // buttons, eyes, a carrot and a scarf
  ctx.fillStyle = '#1E2433';
  for (const k of [-0.35, 0.05, 0.45]) { ctx.beginPath(); ctx.arc(px, c2 + k * r2 * 0.9 + (k > 0.3 ? r2 * 0.35 : 0), 0.0045 * S, 0, TAU); ctx.fill(); }
  ctx.beginPath(); ctx.arc(px - r3 * 0.35, c3 - r3 * 0.2, 0.004 * S, 0, TAU); ctx.arc(px + r3 * 0.35, c3 - r3 * 0.2, 0.004 * S, 0, TAU); ctx.fill();
  ctx.fillStyle = '#F08A24';
  ctx.beginPath(); ctx.moveTo(px, c3 - 0.004 * S); ctx.lineTo(px + 0.034 * S, c3 + 0.004 * S); ctx.lineTo(px, c3 + 0.008 * S); ctx.closePath(); ctx.fill();
  ctx.fillStyle = '#D6264F';
  ctx.beginPath(); ctx.ellipse(px, c3 + r3 * 0.95, r3 * 1.05, 0.008 * S, 0, 0, TAU); ctx.fill();
  ctx.beginPath(); ctx.moveTo(px + r3 * 0.4, c3 + r3); ctx.lineTo(px + r3 * 0.75, c3 + r3 + 0.032 * S); ctx.lineTo(px + r3 * 0.25, c3 + r3 + 0.03 * S); ctx.closePath(); ctx.fill();
  // a top hat, which jumps and spins when you poke him
  let hop = 0, spin = 1;
  if (play.hatT >= 0 && play.hatT < 0.8) { const t = play.hatT / 0.8; hop = Math.sin(Math.PI * t) * 0.11 * S; spin = Math.cos(t * TAU * 2); }
  const hy = c3 - r3 * 0.78 - hop, bw = r3 * 1.25 * Math.max(0.08, Math.abs(spin)), cw = r3 * 0.78 * Math.max(0.08, Math.abs(spin)), chh = 0.04 * S;
  ctx.fillStyle = '#1E2433';
  ctx.beginPath(); ctx.ellipse(px, hy, bw, 0.007 * S, 0, 0, TAU); ctx.fill();
  ctx.fillRect(px - cw, hy - chh, cw * 2, chh);
  ctx.fillStyle = '#D6264F'; ctx.fillRect(px - cw, hy - 0.013 * S, cw * 2, 0.007 * S);
  hit('snowman', px - r1, hy - chh, px + r1, py, { ax: px, ay: hy - chh });
}

function drawGift(g) {
  const [px, py] = proj(g.at[0], surface(g.at[0], g.at[1]), g.at[1]);
  const w = g.w * S, h = w * 0.78, lidH = w * 0.2;
  let open = 0;
  if (g.t >= 0) open = g.t < 0.35 ? g.t / 0.35 : g.t < 5 ? 1 : Math.max(0, 1 - (g.t - 5) / 0.4);
  const ease = 1 - Math.pow(1 - open, 3);
  // what's inside, rising out of the box
  if (open > 0) {
    const iy = py - h - ease * 0.075 * S, sz = (0.5 + 0.5 * ease) * w * 0.42;
    ctx.save(); ctx.globalAlpha = Math.min(1, open * 1.4);
    if (g.item === 'fish') {
      ctx.fillStyle = '#5FA4D6';
      ctx.beginPath(); ctx.ellipse(px, iy, sz, sz * 0.5, 0, 0, TAU); ctx.fill();
      ctx.beginPath(); ctx.moveTo(px - sz * 0.8, iy); ctx.lineTo(px - sz * 1.5, iy - sz * 0.5); ctx.lineTo(px - sz * 1.5, iy + sz * 0.5); ctx.closePath(); ctx.fill();
      ctx.fillStyle = '#1E2433'; ctx.beginPath(); ctx.arc(px + sz * 0.5, iy - sz * 0.1, sz * 0.1, 0, TAU); ctx.fill();
    } else if (g.item === 'star') {
      ctx.fillStyle = '#F2C14E'; star(px, iy, sz * 1.1); ctx.fill();
    } else {
      ctx.fillStyle = '#FF5C7A';
      const r = sz * 0.55;
      ctx.beginPath(); ctx.moveTo(px, iy + sz * 0.9);
      ctx.bezierCurveTo(px - sz * 1.3, iy, px - r, iy - sz * 0.9, px, iy - sz * 0.3);
      ctx.bezierCurveTo(px + r, iy - sz * 0.9, px + sz * 1.3, iy, px, iy + sz * 0.9);
      ctx.fill();
    }
    ctx.restore();
  }
  // the box, a ribbon and a bow on the lid
  const bx = px - w / 2, by = py - h;
  ctx.fillStyle = g.box; ctx.fillRect(bx, by, w, h);
  ctx.fillStyle = 'rgba(0,0,0,.14)'; ctx.fillRect(bx + w * 0.62, by, w * 0.38, h);
  ctx.fillStyle = g.ribbon; ctx.fillRect(px - w * 0.08, by, w * 0.16, h);
  ctx.save();
  ctx.translate(px - w * 0.55, by);
  ctx.rotate(-ease * 0.55);
  ctx.translate(0, -ease * 0.03 * S);
  ctx.fillStyle = shade(g.box, 1.12); ctx.fillRect(-w * 0.0, -lidH, w * 1.1, lidH);
  ctx.fillStyle = g.ribbon; ctx.fillRect(w * 0.47, -lidH, w * 0.16, lidH);
  ctx.beginPath();
  ctx.ellipse(w * 0.41, -lidH - w * 0.1, w * 0.13, w * 0.08, -0.5, 0, TAU);
  ctx.ellipse(w * 0.69, -lidH - w * 0.1, w * 0.13, w * 0.08, 0.5, 0, TAU);
  ctx.fill();
  ctx.restore();
  hit('gift', bx - w * 0.1, by - lidH - w * 0.2, bx + w * 1.1, py, { gift: g, ax: px, ay: by - lidH - w * 0.2 - ease * 0.08 * S });
}

function drawSmoke() {
  for (const p of smoke) {
    const [x, y] = proj(p.x, p.y, p.z), a = 1 - p.age / p.life;
    ctx.fillStyle = `rgba(${pal.smoke},${(0.38 * a * Math.min(1, p.age * 3)).toFixed(3)})`;
    ctx.beginPath(); ctx.arc(x, y, (0.008 + p.age * 0.009) * S, 0, TAU); ctx.fill();
  }
}

function drawSparks() {
  for (const p of play.sparks) {
    const [x, y] = proj(p.x, p.y, p.z), a = 1 - p.age / p.life;
    ctx.globalAlpha = Math.max(0, a);
    ctx.fillStyle = p.c; star(x, y, (0.006 + 0.01 * a) * S); ctx.fill();
  }
  ctx.globalAlpha = 1;
}

// Santa and two reindeer, crossing the sky inside the glass
function drawSleigh() {
  if (play.sleighT < 0) return;
  const p = play.sleighT / SLEIGH_TIME;
  const u = 0.0105 * S;
  const sx = CX + (-1.35 + 2.7 * p) * S, sy = CY - 0.5 * S - 0.1 * S * Math.sin(Math.PI * p) + Math.sin(time * 7) * 0.008 * S;
  ctx.save();
  ctx.translate(sx, sy); ctx.scale(u, u); ctx.rotate(-0.06 + 0.05 * Math.cos(Math.PI * p));
  ctx.lineCap = 'round'; ctx.lineJoin = 'round';
  // a trail of sparkle
  for (let i = 1; i <= 7; i++) {
    ctx.globalAlpha = 0.7 * (1 - i / 8);
    ctx.fillStyle = pal.gold;
    star(-18 - i * 4.2, -3 + Math.sin(time * 9 + i) * 1.6, 1.4 - i * 0.12); ctx.fill();
  }
  ctx.globalAlpha = 1;
  // reins
  ctx.strokeStyle = pal.dark ? '#C9D3E0' : '#16294A'; ctx.lineWidth = 0.45;
  ctx.beginPath(); ctx.moveTo(-5, -12); ctx.quadraticCurveTo(8, -6, 27, -10); ctx.stroke();
  // two reindeer
  for (const [cx, lead] of [[13, false], [26, true]]) {
    const gal = Math.sin(time * 14 + cx);
    ctx.strokeStyle = pal.deer; ctx.lineWidth = 1.1;
    ctx.beginPath();
    ctx.moveTo(cx - 3, -5); ctx.lineTo(cx - 4 - gal * 2, 0);
    ctx.moveTo(cx - 1.5, -5); ctx.lineTo(cx - 1 + gal * 2, 0);
    ctx.moveTo(cx + 2, -5); ctx.lineTo(cx + 3 + gal * 2, -0.5);
    ctx.moveTo(cx + 3.5, -5); ctx.lineTo(cx + 5 - gal * 2, -1);
    ctx.stroke();
    ctx.fillStyle = pal.deer;
    ctx.beginPath(); ctx.ellipse(cx, -6.5, 5, 2.6, 0, 0, TAU); ctx.fill();
    ctx.beginPath(); ctx.moveTo(cx + 3, -7.5); ctx.lineTo(cx + 5.5, -11); ctx.lineTo(cx + 7, -10); ctx.lineTo(cx + 5, -6.5); ctx.fill();
    ctx.beginPath(); ctx.ellipse(cx + 6.6, -11, 2, 1.4, 0.3, 0, TAU); ctx.fill();
    ctx.strokeStyle = '#C9A570'; ctx.lineWidth = 0.6;
    ctx.beginPath(); ctx.moveTo(cx + 5.6, -12); ctx.lineTo(cx + 4.4, -15); ctx.lineTo(cx + 3, -16); ctx.moveTo(cx + 4.8, -14); ctx.lineTo(cx + 6, -15.6); ctx.stroke();
    ctx.fillStyle = pal.dark ? '#E6ECF5' : '#16294A';
    ctx.beginPath(); ctx.arc(cx + 6.8, -11.5, 0.4, 0, TAU); ctx.fill();
    if (lead) {
      ctx.globalAlpha = 0.4; ctx.fillStyle = '#FF3B3B'; ctx.beginPath(); ctx.arc(cx + 8.6, -10.6, 2.2, 0, TAU); ctx.fill();
      ctx.globalAlpha = 1; ctx.beginPath(); ctx.arc(cx + 8.6, -10.6, 1, 0, TAU); ctx.fill();
    }
  }
  // the sleigh, with a sack of presents and Santa
  ctx.fillStyle = '#C9A570'; ctx.beginPath(); ctx.arc(-12.5, -9.5, 3.6, 0, TAU); ctx.fill();
  ctx.fillStyle = '#D9C08A'; ctx.beginPath(); ctx.arc(-12.5, -12.6, 1.2, 0, TAU); ctx.fill();
  ctx.fillStyle = '#D6264F'; ctx.beginPath(); ctx.arc(-6.5, -10, 4, 0, TAU); ctx.fill();
  ctx.fillStyle = '#F2C9A5'; ctx.beginPath(); ctx.arc(-5.6, -15.2, 2.4, 0, TAU); ctx.fill();
  ctx.fillStyle = '#FFFFFF'; ctx.beginPath(); ctx.ellipse(-4.9, -13.6, 2.3, 2.1, 0, 0, TAU); ctx.fill();
  ctx.fillStyle = '#D6264F'; ctx.beginPath(); ctx.moveTo(-8.2, -16.2); ctx.lineTo(-3.2, -16.4); ctx.lineTo(-9.5, -21); ctx.closePath(); ctx.fill();
  ctx.fillStyle = '#FFFFFF'; ctx.fillRect(-8.4, -17, 5.4, 1.2); ctx.beginPath(); ctx.arc(-9.6, -21, 1, 0, TAU); ctx.fill();
  ctx.fillStyle = pal.sleigh;
  ctx.beginPath(); ctx.moveTo(-16, -9); ctx.lineTo(-15, -1); ctx.lineTo(-1, -1); ctx.quadraticCurveTo(3, -1, 3, -6); ctx.lineTo(-2, -6.5); ctx.lineTo(-10, -6.5); ctx.quadraticCurveTo(-13, -6.5, -16, -9); ctx.fill();
  ctx.strokeStyle = pal.gold; ctx.lineWidth = 0.8;
  ctx.beginPath(); ctx.moveTo(-17, 1.5); ctx.lineTo(3, 1.5); ctx.quadraticCurveTo(7, 1.5, 6.5, -2.5); ctx.stroke();
  ctx.beginPath(); ctx.moveTo(-12, -1); ctx.lineTo(-12, 1.5); ctx.moveTo(-3, -1); ctx.lineTo(-3, 1.5); ctx.stroke();
  ctx.restore();
}

function drawBubble() {
  const b = play.bubble;
  if (!b) return;
  const anchor = hits.find(h => h.id === b.id && (!b.gift || h.gift === b.gift)) || { ax: CX, ay: CY - 0.45 * S };
  const a = Math.min(1, b.t / 0.15, (b.life - b.t) / 0.35);
  if (a <= 0) return;
  const fs = 0.052 * S;
  ctx.font = `600 ${fs}px "Bricolage Grotesque", system-ui, sans-serif`;
  ctx.textAlign = 'center'; ctx.textBaseline = 'middle';
  const tw = ctx.measureText(b.text).width, pw = tw + fs * 1.1, ph = fs * 1.7;
  let x = anchor.ax, y = anchor.ay - 0.03 * S - ph / 2 - (1 - Math.min(1, b.t / 0.2)) * 0.02 * S;
  x = Math.max(CX - 0.82 * S + pw / 2, Math.min(CX + 0.82 * S - pw / 2, x));
  y = Math.max(CY - 0.8 * S + ph / 2, y);
  ctx.globalAlpha = a;
  ctx.fillStyle = 'rgba(0,0,0,.12)';
  roundRect(x - pw / 2, y - ph / 2 + 0.006 * S, pw, ph, ph / 2); ctx.fill();
  ctx.fillStyle = pal.bubble;
  roundRect(x - pw / 2, y - ph / 2, pw, ph, ph / 2); ctx.fill();
  const tx = Math.max(x - pw / 2 + ph / 2, Math.min(x + pw / 2 - ph / 2, anchor.ax));
  ctx.beginPath(); ctx.moveTo(tx - 0.012 * S, y + ph / 2 - 1); ctx.lineTo(tx, y + ph / 2 + 0.018 * S); ctx.lineTo(tx + 0.012 * S, y + ph / 2 - 1); ctx.fill();
  ctx.fillStyle = pal.bubbleInk; ctx.fillText(b.text, x, y + fs * 0.04);
  ctx.globalAlpha = 1;
}
function roundRect(x, y, w, h, r) {
  ctx.beginPath();
  ctx.moveTo(x + r, y); ctx.arcTo(x + w, y, x + w, y + h, r); ctx.arcTo(x + w, y + h, x, y + h, r);
  ctx.arcTo(x, y + h, x, y, r); ctx.arcTo(x, y, x + w, y, r); ctx.closePath();
}

function flakeDots(list, settled) {
  if (!list.length) return;
  ctx.beginPath();
  for (const f of list) {
    const [x, y] = proj(f.x, f.y, f.z);
    const r = Math.max(0.9 * dpr, f.r * S * (settled ? 0.8 : 1));
    ctx.moveTo(x + r, y); ctx.arc(x, y, r, 0, TAU);
  }
  ctx.fillStyle = pal.flake;
  ctx.fill();
  if (!settled) { ctx.strokeStyle = pal.flakeEdge; ctx.lineWidth = 0.6 * dpr; ctx.stroke(); }
  else { ctx.strokeStyle = pal.dark ? 'rgba(15,26,43,.18)' : 'rgba(22,41,74,.12)'; ctx.lineWidth = 0.5 * dpr; ctx.stroke(); }
}
// a settled flake shows when the slope it sits on faces us
function showsSettled(f) {
  const [nx, ny, nz] = normalAt(f.x, f.z);
  if (ny === 1 && (-f.x * rs + f.z * rc) < 0) return false;
  return (-nx * rs + nz * rc) * ct + ny * st > 0.05;
}

function drawEngraving(cy, maxW) {
  ctx.textAlign = 'center'; ctx.textBaseline = 'middle';
  const lines = [[engraving[0], 0.07, 700, 0.16], [engraving[1], 0.038, 600, 0.22]];
  let y = cy - 0.045 * S;
  for (const [text, size, weight, track] of lines) {
    let fs = size * S;
    const set = () => { ctx.font = `${weight} ${fs}px "Bricolage Grotesque", system-ui, sans-serif`; if ('letterSpacing' in ctx) ctx.letterSpacing = `${(fs * track).toFixed(1)}px`; };
    set();
    while (ctx.measureText(text).width > maxW && fs > 6) { fs *= 0.94; set(); }
    ctx.fillStyle = 'rgba(0,0,0,.55)'; ctx.fillText(text, CX, y + 0.004 * S);
    ctx.fillStyle = pal.gold; ctx.fillText(text, CX, y);
    y += 0.095 * S;
  }
  if ('letterSpacing' in ctx) ctx.letterSpacing = '0px';
}

/* ---------------------------------------------------------------- one frame */
function render() {
  if (!W) return;
  rc = Math.cos(rot); rs = Math.sin(rot);
  hits = [];
  ctx.setTransform(1, 0, 0, 1, 0, 0);
  ctx.clearRect(0, 0, W, H);

  const ecy = CY + 0.66 * ct * S, erx = 0.765 * S, ery = 0.765 * st * S;
  const bcy = CY + 1.17 * S, brx = 0.93 * S, bry = 0.93 * st * S;

  const sh = ctx.createRadialGradient(CX, bcy + bry * 0.75, 0, CX, bcy + bry * 0.75, 1.15 * S);
  sh.addColorStop(0, pal.shadow); sh.addColorStop(1, 'rgba(0,0,0,0)');
  ctx.save(); ctx.translate(CX, bcy + bry * 0.75); ctx.scale(1, 0.24); ctx.translate(-CX, -(bcy + bry * 0.75));
  ctx.fillStyle = sh; ctx.beginPath(); ctx.arc(CX, bcy + bry * 0.75, 1.15 * S, 0, TAU); ctx.fill(); ctx.restore();

  ctx.translate(CX, bcy + bry); ctx.rotate(wob); ctx.translate(-CX, -(bcy + bry));

  ctx.fillStyle = pal.collar;
  ctx.beginPath(); ctx.ellipse(CX, ecy, erx, ery, 0, 0, TAU); ctx.fill();

  ctx.save();
  ctx.beginPath(); ctx.arc(CX, CY, S, 0, TAU); ctx.clip();
  const bg = ctx.createRadialGradient(CX - 0.35 * S, CY - 0.45 * S, 0.1 * S, CX, CY, 1.05 * S);
  bg.addColorStop(0, pal.in1); bg.addColorStop(1, pal.in2);
  ctx.fillStyle = bg; ctx.fillRect(CX - S, CY - S, 2 * S, 2 * S);

  const back = [], front = [], settled = [];
  for (const f of flakes) {
    if (f.air) (depthOf(f.x, f.y, f.z) < 0 ? back : front).push(f);
    else if (showsSettled(f)) settled.push(f);
  }
  flakeDots(back, false);
  drawSleigh();
  drawFloor();
  drawHill();
  flakeDots(settled, true);

  const things = [
    { at: treeAt, draw: () => drawTree(treeAt[0], treeAt[1]) },
    { at: houseAt, draw: () => drawHouse(houseAt[0], houseAt[1]) },
    { at: snowmanAt, draw: () => drawSnowman(snowmanAt[0], snowmanAt[1]) },
    { at: catsAt, draw: drawCats },
    ...gifts.map(g => ({ at: g.at, draw: () => drawGift(g) }))
  ].map(t => ({ ...t, d: depthOf(t.at[0], 0, t.at[1]) })).sort((a, b) => a.d - b.d);
  for (const t of things) t.draw();
  drawSmoke();
  drawSparks();
  flakeDots(front, false);
  drawBubble();

  const edge = ctx.createRadialGradient(CX, CY, 0.72 * S, CX, CY, S);
  edge.addColorStop(0, 'rgba(255,255,255,0)'); edge.addColorStop(1, pal.dark ? 'rgba(160,190,230,.16)' : 'rgba(22,41,74,.10)');
  ctx.fillStyle = edge; ctx.fillRect(CX - S, CY - S, 2 * S, 2 * S);
  ctx.restore();

  ctx.lineWidth = 0.012 * S; ctx.strokeStyle = pal.rim;
  ctx.beginPath(); ctx.arc(CX, CY, S, 0, TAU); ctx.stroke();
  ctx.lineCap = 'round';
  ctx.strokeStyle = 'rgba(255,255,255,.55)'; ctx.lineWidth = 0.045 * S;
  ctx.beginPath(); ctx.arc(CX, CY, 0.87 * S, 3.62, 4.3); ctx.stroke();
  ctx.lineWidth = 0.03 * S; ctx.strokeStyle = 'rgba(255,255,255,.4)';
  ctx.beginPath(); ctx.arc(CX, CY, 0.87 * S, 4.42, 4.55); ctx.stroke();
  ctx.lineWidth = 0.018 * S; ctx.strokeStyle = 'rgba(255,255,255,.22)';
  ctx.beginPath(); ctx.arc(CX, CY, 0.9 * S, 0.25, 0.75); ctx.stroke();

  ctx.beginPath();
  ctx.ellipse(CX, ecy, erx, ery, 0, Math.PI, 0, true);
  ctx.lineTo(CX + brx, bcy);
  ctx.ellipse(CX, bcy, brx, bry, 0, 0, Math.PI, false);
  ctx.closePath();
  const pg = ctx.createLinearGradient(CX - brx, 0, CX + brx, 0);
  pg.addColorStop(0, pal.base2); pg.addColorStop(0.32, pal.base1); pg.addColorStop(0.55, pal.base1); pg.addColorStop(1, pal.base2);
  ctx.fillStyle = pg; ctx.fill();
  ctx.strokeStyle = pal.gold; ctx.lineWidth = 0.012 * S;
  ctx.beginPath(); ctx.ellipse(CX, ecy, erx, ery, 0, Math.PI, 0, true); ctx.stroke();
  ctx.globalAlpha = 0.5; ctx.lineWidth = 0.006 * S;
  ctx.beginPath(); ctx.ellipse(CX, bcy, brx, bry, 0, 0, Math.PI, false); ctx.stroke();
  ctx.globalAlpha = 1;
  drawEngraving((ecy + ery + bcy + bry) / 2 + 0.01 * S, 1.42 * S);
}

/* ---------------------------------------------------------------- things to do */
const SLEIGH_TIME = 4.4;
const sayEl = $('#say');
function say(id, text, extra) {
  play.bubble = { id, text, t: 0, life: 2.6, ...extra };
  if (sayEl) sayEl.textContent = text;
}
const done = new Set();
const ACTS = ['shake', 'tree', 'gift', 'snowman', 'cats', 'house', 'sleigh'];
function tick(act) {
  if (OG || done.has(act)) return;
  done.add(act);
  const b = document.querySelector(`.try [data-act="${act}"]`);
  if (b) b.setAttribute('aria-pressed', 'true');
  const tally = $('#tally');
  if (tally) tally.textContent = `${done.size} of ${ACTS.length}`;
  if (done.size === ACTS.length) {
    const d = $('#done'); if (d) d.hidden = false;
    setTimeout(() => { shake(1.3, false); launchSleigh(true); say('cats', 'Merry Christmas!'); }, 900);
  }
}

const TREE_LINES = ['Back to the classics.', 'All gold, very fancy.', 'Party mode.'];
function poke(id, gift) {
  if (id === 'tree') {
    play.treeMode = (play.treeMode + 1) % 3;
    const [px, py, pz] = [treeAt[0], surface(treeAt[0], treeAt[1]) + 0.3, treeAt[1]];
    for (let i = 0; i < 18; i++) {
      const a = R() * TAU, s = 0.15 + R() * 0.25;
      play.sparks.push({ x: px, y: py, z: pz, vx: Math.cos(a) * s, vy: 0.1 + R() * 0.3, vz: Math.sin(a) * s, age: 0, life: 0.9 + R() * 0.5, c: R() < 0.5 ? '#F2C14E' : '#FFF4D6' });
    }
    say('tree', TREE_LINES[play.treeMode]);
  } else if (id === 'snowman') {
    play.hatT = 0; play.armT = 0;
    const lines = ['Hat check.', 'Hey, that tickles.', 'Still cool, thanks.', 'Paws off my carrot, Cheeto.'];
    say('snowman', lines[play.lines.snowman++ % lines.length]);
  } else if (id === 'cats') {
    play.catT = 0;
    const lines = ['Mrrp!', 'Teeto wants the snow to sit still.', 'Cheeto says it’s dinner time.', 'Mrrrow.'];
    say('cats', lines[play.lines.cats++ % lines.length]);
  } else if (id === 'house') {
    play.houseOn = !play.houseOn;
    for (let i = 0; i < 6; i++) puff(i * 0.05);
    say('house', play.houseOn ? 'Lights back on.' : 'Lights off. Shh.');
  } else if (id === 'gift') {
    const g = gift || gifts.find(x => x.t < 0) || gifts[0];
    if (g.t >= 0 && g.t < 5) return;
    g.t = 0;
    say('gift', g.line, { gift: g });
    if (g.item === 'fish') setTimeout(() => { if (play.catT < 0 || play.catT > 0.6) play.catT = 0; }, 400);
  }
  tick(id);
  wake();
}

function launchSleigh(force) {
  if (play.sleighT >= 0 || (!force && time - play.lastSleigh < 9)) return;
  play.sleighT = 0; play.lastSleigh = time;
  setTimeout(() => say('sky', 'Was that Santa?'), 1300);
  tick('sleigh');
  wake();
}

/* ---------------------------------------------------------------- physics */
const G = 0.62, DRAG = 3.6, GLASS = 0.955;
let lastShake = 0;

function shake(power, user = true) {
  const now = performance.now();
  lastShake = now;
  const p = Math.max(0.2, Math.min(1.5, power));
  for (const f of flakes) {
    if (!f.air && R() > Math.min(1, 0.35 + p * 0.8)) continue;
    f.air = true;
    f.y += 0.006;
    f.vy += p * (0.7 + R() * 1.5);
    f.vx += p * ((R() - 0.5) * 1.6 - f.z * 0.9);
    f.vz += p * ((R() - 0.5) * 1.6 + f.x * 0.9);
  }
  wobV += (R() < 0.5 ? -1 : 1) * p * (reduce ? 0.12 : 0.45);
  if (play.catT < 0 && p > 0.6) play.catT = 0;
  if (user) {
    play.shakes++;
    tick('shake');
    if (p >= 1.25 || play.shakes % 4 === 0) launchSleigh(false);
  }
  wake();
}

function step(dt) {
  time += dt;
  if (!drag) {
    const target = reduce || OG ? 0 : 0.14;
    rotVel += (target - rotVel) * (1 - Math.exp(-1.6 * dt));
    rot += rotVel * dt;
  }
  wobV += (-70 * wob - 6.5 * wobV) * dt;
  wob += wobV * dt;

  const damp = Math.exp(-DRAG * dt);
  for (const f of flakes) {
    if (!f.air) continue;
    f.vy -= G * dt;
    f.vx += Math.sin(time * 1.1 + f.ph) * 0.03 * dt;
    f.vz += Math.cos(time * 0.9 + f.ph * 1.3) * 0.03 * dt;
    f.vx *= damp; f.vy *= damp; f.vz *= damp;
    f.x += f.vx * dt; f.y += f.vy * dt; f.z += f.vz * dt;
    const d = Math.hypot(f.x, f.y, f.z);
    if (d > GLASS) {
      const nx = f.x / d, ny = f.y / d, nz = f.z / d;
      f.x = nx * GLASS; f.y = ny * GLASS; f.z = nz * GLASS;
      const vn = f.vx * nx + f.vy * ny + f.vz * nz;
      if (vn > 0) { f.vx -= vn * nx * 1.3; f.vy -= vn * ny * 1.3; f.vz -= vn * nz * 1.3; }
    }
    if (f.y <= FLOOR + MH + 0.01) {
      const h = surface(f.x, f.z);
      if (f.y <= h) { f.y = h; f.air = false; f.vx = f.vy = f.vz = 0; }
    }
  }

  smokeClock -= dt;
  if (smokeClock <= 0 && !reduce && play.houseOn) { smokeClock = 0.32; puff(0); }
  for (let i = smoke.length - 1; i >= 0; i--) {
    const p = smoke[i];
    p.age += dt; p.y += 0.055 * dt; p.x += (p.dx + 0.012 * Math.sin(time + i)) * dt;
    if (p.age > p.life) smoke.splice(i, 1);
  }

  for (let i = play.sparks.length - 1; i >= 0; i--) {
    const p = play.sparks[i];
    p.age += dt; p.vy -= 0.5 * dt;
    p.x += p.vx * dt; p.y += p.vy * dt; p.z += p.vz * dt;
    if (p.age > p.life) play.sparks.splice(i, 1);
  }
  if (play.hatT >= 0) { play.hatT += dt; if (play.hatT > 0.8) play.hatT = -1; }
  if (play.armT >= 0) { play.armT += dt; if (play.armT > 1.2) play.armT = -1; }
  if (play.catT >= 0) { play.catT += dt; if (play.catT > 0.6) play.catT = -1; }
  for (const g of gifts) if (g.t >= 0) { g.t += dt; if (g.t > 5.4) g.t = -1; }
  if (play.sleighT >= 0) { play.sleighT += dt; if (play.sleighT > SLEIGH_TIME) play.sleighT = -1; }
  if (play.bubble) { play.bubble.t += dt; if (play.bubble.t > play.bubble.life) play.bubble = null; }
}

function puff(age) {
  const c = Math.cos(HOUSE_YAW), s = Math.sin(HOUSE_YAW), [hx, hz] = houseAt;
  smoke.push({ x: hx + (chimneyTop[0] * c + chimneyTop[2] * s) * HS, y: surface(hx, hz) + chimneyTop[1] * HS, z: hz + (-chimneyTop[0] * s + chimneyTop[2] * c) * HS, age, life: 3.2 + R(), dx: (R() - 0.5) * 0.02 });
}

const animating = () => play.sparks.length || play.hatT >= 0 || play.armT >= 0 || play.catT >= 0 || play.sleighT >= 0 || play.bubble || gifts.some(g => g.t >= 0);

/* ---------------------------------------------------------------- loop */
let raf = 0, last = 0, visible = true;
function frame(t) {
  raf = 0;
  const dt = Math.min(0.05, (t - (last || t)) / 1000);
  last = t;
  let rest = dt;
  while (rest > 1e-4) { const h = Math.min(1 / 60, rest); step(h); rest -= h; }
  render();
  const busy = flakes.some(f => f.air) || Math.abs(wob) > 1e-4 || Math.abs(wobV) > 1e-3 || Math.abs(rotVel) > 1e-3 || drag || smoke.length || animating();
  if (visible && !document.hidden && (busy || !reduce)) raf = requestAnimationFrame(frame);
  else last = 0;
}
function wake() { if (!raf && visible && !document.hidden && !OG) raf = requestAnimationFrame(frame); }

/* ---------------------------------------------------------------- input */
let drag = null;
cv.addEventListener('pointerdown', e => {
  drag = { id: e.pointerId, x: e.clientX, y: e.clientY, x0: e.clientX, y0: e.clientY, t: performance.now(), t0: performance.now(), vx: 0, vy: 0 };
  try { cv.setPointerCapture(e.pointerId); } catch (_) {}
  wake();
});
cv.addEventListener('pointermove', e => {
  if (!drag || e.pointerId !== drag.id) return;
  const now = performance.now(), dt = Math.max(8, now - drag.t) / 1000;
  const dx = e.clientX - drag.x, dy = e.clientY - drag.y, w = cv.clientWidth || 300;
  const dth = dx / (w * 0.5) * 1.4;
  rot += dth;
  swirl(dth);
  rotVel = rotVel * 0.5 + (dth / dt) * 0.5;
  drag.vx = drag.vx * 0.5 + (dx / dt) * 0.5;
  drag.vy = drag.vy * 0.5 + (dy / dt) * 0.5;
  drag.x = e.clientX; drag.y = e.clientY; drag.t = now;
  const speed = Math.hypot(drag.vx, drag.vy) / w;
  if (speed > 3 && now - lastShake > 280) shake(Math.min(1.4, speed / 5));
});
function endDrag(e) {
  if (!drag || (e && e.pointerId !== drag.id)) return;
  const moved = Math.hypot(drag.x - drag.x0, drag.y - drag.y0), quick = performance.now() - drag.t0 < 350;
  const x0 = drag.x0, y0 = drag.y0;
  drag = null;
  rotVel = Math.max(-5, Math.min(5, rotVel));
  if (moved < 8 && quick && e && e.type === 'pointerup') tap(x0, y0);
  wake();
}
function tap(clientX, clientY) {
  const r = cv.getBoundingClientRect();
  const x = (clientX - r.left) * dpr, y = (clientY - r.top) * dpr, pad = 6 * dpr;
  for (let i = hits.length - 1; i >= 0; i--) {
    const h = hits[i];
    if (x >= h.x0 - pad && x <= h.x1 + pad && y >= h.y0 - pad && y <= h.y1 + pad) { poke(h.id, h.gift); return; }
  }
  shake(0.45);
}
cv.addEventListener('pointerup', endDrag);
cv.addEventListener('pointercancel', endDrag);
cv.addEventListener('keydown', e => {
  if (e.key === 'ArrowLeft' || e.key === 'ArrowRight') {
    const d = e.key === 'ArrowLeft' ? -0.3 : 0.3; rot += d; swirl(d); e.preventDefault(); wake();
  } else if (e.key === ' ' || e.key === 'Enter') { shake(0.9); e.preventDefault(); }
});

function swirl(d) {
  const a = -d * 0.6, c = Math.cos(a), s = Math.sin(a);
  for (const f of flakes) {
    if (!f.air) continue;
    const x = f.x * c - f.z * s, z = f.x * s + f.z * c;
    f.x = x; f.z = z;
  }
}

$('#shakeBtn').addEventListener('click', () => shake(1.05));
for (const b of document.querySelectorAll('.try [data-act]')) {
  b.addEventListener('click', () => {
    const act = b.dataset.act;
    if (act === 'shake') shake(1.05);
    else if (act === 'sleigh') { shake(0.8, false); launchSleigh(true); }
    else poke(act);
  });
}

let lastAcc = null;
function onMotion(e) {
  const a = e.accelerationIncludingGravity || e.acceleration;
  if (!a || a.x == null) return;
  const v = [a.x || 0, a.y || 0, a.z || 0];
  if (lastAcc) {
    const j = Math.hypot(v[0] - lastAcc[0], v[1] - lastAcc[1], v[2] - lastAcc[2]);
    if (j > 13 && performance.now() - lastShake > 320) shake(Math.min(1.45, j / 20));
  }
  lastAcc = v;
}
const motionBtn = $('#motionBtn'), hint = $('#hint');
const coarse = matchMedia('(pointer: coarse)').matches;
if (coarse && typeof DeviceMotionEvent !== 'undefined' && typeof DeviceMotionEvent.requestPermission === 'function') {
  motionBtn.hidden = false;
  motionBtn.addEventListener('click', () => {
    DeviceMotionEvent.requestPermission().then(state => {
      if (state === 'granted') {
        addEventListener('devicemotion', onMotion);
        motionBtn.hidden = true;
        hint.textContent = 'Now shake your phone. Gently, please.';
      } else {
        hint.textContent = 'No problem. The Shake it button works just as well.';
      }
    }).catch(() => { hint.textContent = 'Your phone said no to motion, so the Shake it button will have to do.'; });
  });
} else if (coarse && 'ondevicemotion' in window) {
  addEventListener('devicemotion', onMotion);
  hint.textContent = 'Shake your phone to stir up the snow, and tap anything inside the globe.';
}

/* ---------------------------------------------------------------- theme */
const themeBtn = $('#themeBtn');
function syncTheme() {
  const d = root.dataset.theme === 'dark';
  themeBtn.setAttribute('aria-label', d ? 'Switch to light mode' : 'Switch to dark mode');
  themeBtn.setAttribute('aria-pressed', d);
  setPalette();
  render();
}
themeBtn.addEventListener('click', () => {
  root.dataset.theme = root.dataset.theme === 'dark' ? 'light' : 'dark';
  try { localStorage.setItem('theme', root.dataset.theme); } catch (_) {}
  syncTheme();
});

/* ---------------------------------------------------------------- send one */
const toInput = $('#toInput'), linkOut = $('#linkOut'), plate1 = $('#plate1'), status = $('#status');
function linkFor(n) {
  const u = new URL(location.pathname, location.origin);
  if (n) u.searchParams.set('to', n);
  return u.toString();
}
function syncSend() {
  const n = cleanName(toInput.value);
  plate1.textContent = n ? `MERRY CHRISTMAS, ${upper(n)}` : 'MERRY CHRISTMAS';
  linkOut.textContent = linkFor(n);
  status.textContent = '';
}
toInput.addEventListener('input', syncSend);
async function copy(text) {
  try { await navigator.clipboard.writeText(text); status.textContent = 'Link copied. Paste it anywhere.'; }
  catch (_) { status.textContent = 'I couldn’t copy it here, so select the link above and copy it.'; }
}
$('#copyBtn').addEventListener('click', () => copy(linkFor(cleanName(toInput.value))));
$('#shareBtn').addEventListener('click', async () => {
  const n = cleanName(toInput.value), url = linkFor(n);
  if (navigator.share) {
    try {
      await navigator.share({ title: n ? `A snow globe for ${n}` : 'A Christmas snow globe', text: 'Merry Christmas! Give it a shake.', url });
      status.textContent = 'Sent. Merry Christmas.';
    } catch (err) { if (err && err.name !== 'AbortError') copy(url); }
  } else copy(url);
});
syncSend();

/* ---------------------------------------------------------------- start */
setPalette();
syncTheme();
resize();
if ('ResizeObserver' in window) new ResizeObserver(() => { resize(); render(); }).observe(cv);
else addEventListener('resize', () => { resize(); render(); });
if ('IntersectionObserver' in window) {
  new IntersectionObserver(es => { visible = es[0].isIntersecting; if (visible) wake(); }).observe(cv);
}
document.addEventListener('visibilitychange', () => { if (!document.hidden) wake(); });
if (document.fonts && document.fonts.load) document.fonts.load('700 20px "Bricolage Grotesque"').then(() => render(), () => {});

if (OG) {
  // a still frame for the link preview: snow in the air, a present open, the sleigh going over
  rot = 0.55; shake(1.1, false);
  for (let i = 0; i < 130; i++) step(1 / 60);
  gifts[2].t = 1.5; play.treeMode = 0; play.sleighT = SLEIGH_TIME * 0.5;
  render();
  root.classList.add('og-ready');
} else if (reduce) {
  render();
} else {
  render();
  wake();
  setTimeout(() => shake(1.0, false), 700);
}
})();
