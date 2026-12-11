/* Christmas 2026: a snow globe of home.
   A terraced, laser-cut topo hill with a cottage, a tree, Cheeto and Teeto,
   inside a glass globe you can turn, flick and shake. Plain 2D canvas, no libraries. */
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
// Seven stacked contour layers, each one a slice of the hill, like a laser-cut topo model.
const N = 7, M = 96, FLOOR = -0.56, DH = 0.06;
const BASE = [0.70, 0.62, 0.545, 0.475, 0.415, 0.36, 0.31];
const ph = [R() * TAU, R() * TAU, R() * TAU];
const layers = BASE.map((b, k) => {
  const r = new Float32Array(M);
  for (let i = 0; i < M; i++) {
    const a = i / M * TAU;
    r[i] = b * (1 + 0.085 * Math.sin(2 * a + ph[0] + k * 0.4) + 0.055 * Math.sin(3 * a + ph[1] - k * 0.55) + 0.035 * Math.sin(5 * a + ph[2] + k * 0.9));
  }
  return { k, cx: -0.022 * k, cz: -0.03 * k, r, y0: FLOOR + k * DH, y1: FLOOR + (k + 1) * DH };
});
function radiusAt(L, a) {
  let f = (((a % TAU) + TAU) % TAU) / TAU * M;
  const i = Math.floor(f) % M; f -= Math.floor(f);
  return L.r[i] * (1 - f) + L.r[(i + 1) % M] * f;
}
function inside(L, x, z, margin = 0) {
  const dx = x - L.cx, dz = z - L.cz;
  return Math.hypot(dx, dz) < radiusAt(L, Math.atan2(dz, dx)) - margin;
}
// keep every layer inside the one below it, with a ledge at least 0.03 wide
for (let k = 1; k < N; k++) {
  const L = layers[k], P = layers[k - 1];
  for (let i = 0; i < M; i++) {
    const a = i / M * TAU;
    for (let it = 0; it < 30; it++) {
      if (inside(P, L.cx + Math.cos(a) * L.r[i], L.cz + Math.sin(a) * L.r[i], 0.03)) break;
      L.r[i] *= 0.965;
    }
  }
}
// spread each dent out into a smooth bay, so the cut edges stay clean
for (let k = 1; k < N; k++) {
  const L = layers[k], base = BASE[k], f = new Float32Array(M), orig = new Float32Array(M);
  for (let i = 0; i < M; i++) {
    const a = i / M * TAU;
    orig[i] = base * (1 + 0.085 * Math.sin(2 * a + ph[0] + k * 0.4) + 0.055 * Math.sin(3 * a + ph[1] - k * 0.55) + 0.035 * Math.sin(5 * a + ph[2] + k * 0.9));
    f[i] = L.r[i] / orig[i];
  }
  for (let i = 0; i < M; i++) {
    let m = 1;
    for (let d = -9; d <= 9; d++) { const j = (i + d + M) % M, t = d / 9; m = Math.min(m, f[j] + (1 - f[j]) * t * t); }
    L.r[i] = orig[i] * m;
  }
}
// local outline points and outward edge normals, worked out once
for (const L of layers) {
  L.px = new Float32Array(M); L.pz = new Float32Array(M);
  L.nx = new Float32Array(M); L.nz = new Float32Array(M);
  for (let i = 0; i < M; i++) { const a = i / M * TAU; L.px[i] = L.cx + Math.cos(a) * L.r[i]; L.pz[i] = L.cz + Math.sin(a) * L.r[i]; }
  for (let i = 0; i < M; i++) {
    const j = (i + 1) % M, ex = L.px[j] - L.px[i], ez = L.pz[j] - L.pz[i], l = Math.hypot(ex, ez) || 1;
    L.nx[i] = ez / l; L.nz[i] = -ex / l;
  }
}
function ground(x, z) { for (let k = N - 1; k >= 0; k--) if (inside(layers[k], x, z)) return k; return -1; }
const heightOf = k => k < 0 ? FLOOR : layers[k].y1;
const FLOOR_R = Math.sqrt(1 - FLOOR * FLOOR) - 0.01;

// a point on top of a layer, given an angle from that layer's centre and a fraction of its radius
function onLayer(k, a, f) { const L = layers[k], r = radiusAt(L, a) * f; return [L.cx + Math.cos(a) * r, L.cz + Math.sin(a) * r]; }

const TOP = N - 1;
const treeAt = onLayer(TOP, -2.35, 0.42);
const houseAt = onLayer(TOP, 0.75, 0.38);
const catsAt = onLayer(TOP, 2.05, 0.6);
const HOUSE_YAW = -0.6;

/* the long way home: a path that winds up the ledges to the front door */
const route = [];
{
  const steps = 230, a0 = 1.25, turns = 1.25;
  for (let s = 0; s <= steps; s++) {
    const t = s / steps;
    const k = Math.min(N - 2, Math.floor(t * (N - 1)));
    const a = a0 - t * TAU * turns;
    const In = layers[k + 1], Out = layers[k];
    const d1 = radiusAt(In, a);
    let d2 = d1;
    while (d2 < 1 && inside(Out, In.cx + Math.cos(a) * d2, In.cz + Math.sin(a) * d2)) d2 += 0.004;
    const d = (d1 + d2) / 2;
    const x = In.cx + Math.cos(a) * d, z = In.cz + Math.sin(a) * d;
    route.push({ x, z, k: ground(x, z) });
  }
  // up the last steps and along to the door
  const last = route[route.length - 1];
  const c = Math.cos(HOUSE_YAW), sn = Math.sin(HOUSE_YAW);
  const door = [houseAt[0] + 0.07 * sn, houseAt[1] + 0.07 * c];
  for (let s = 1; s <= 24; s++) {
    const t = s / 24, x = last.x + (door[0] - last.x) * t, z = last.z + (door[1] - last.z) * t;
    route.push({ x, z, k: ground(x, z) });
  }
}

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
const FLAKES = OG ? 300 : 280;
const flakes = [];
for (let i = 0; i < FLAKES; i++) {
  const a = R() * TAU, d = Math.sqrt(R()) * (FLOOR_R - 0.02);
  const x = Math.cos(a) * d, z = Math.sin(a) * d, k = ground(x, z);
  flakes.push({ x, y: heightOf(k), z, vx: 0, vy: 0, vz: 0, k, air: false, r: 0.0055 + R() * 0.008, ph: R() * TAU });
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
function shade(h, f) { const [r, g, b] = hexRgb(h); return `rgb(${Math.round(r * f)},${Math.round(g * f)},${Math.round(b * f)})`; }
function setPalette() {
  const dark = root.dataset.theme === 'dark';
  pal = dark ? {
    dark, in1: '#22365A', in2: '#0D1829', face: '#DCE5F1', contour: '#9A8257', wall: '#8A7350', floor: '#CDD8E6',
    route: '#FF4F8B', routeCase: '#0F1A2B', base1: '#1A2742', base2: '#060C17', collar: '#2A3A5A', gold: '#E8C277',
    rim: 'rgba(230,236,245,.42)', flake: '#FFFFFF', flakeEdge: 'rgba(15,26,43,.35)', smoke: '169,182,201',
    wallHouse: '#B23A3A', roof: '#E4EBF4', roofEdge: '#9AA6B8', chimney: '#7A3A2E', chimneyTop: '#2A2020', window: '#FFD36B', door: '#4A2A1A',
    tree: '#2E7D4F', tree2: '#226640', trunk: '#6A4628', star: '#F2C14E', shadow: 'rgba(0,0,0,.45)', glow: 1
  } : {
    dark, in1: '#EEF3F7', in2: '#C6D5E2', face: '#FBFCF8', contour: '#A88C5A', wall: '#C9A570', floor: '#F2F5EF',
    route: '#C0185C', routeCase: '#FBFCF8', base1: '#2A3E63', base2: '#0F1C35', collar: '#3A4F77', gold: '#E2BC6C',
    rim: 'rgba(22,41,74,.32)', flake: '#FFFFFF', flakeEdge: 'rgba(22,41,74,.45)', smoke: '95,107,126',
    wallHouse: '#B23A3A', roof: '#F7F9F4', roofEdge: '#B9C2CC', chimney: '#8A3E30', chimneyTop: '#3A2A26', window: '#FFC94D', door: '#5A3420',
    tree: '#2E7D4F', tree2: '#226640', trunk: '#7A5230', star: '#E8B23A', shadow: 'rgba(22,41,74,.22)', glow: 0.55
  };
  pal.wallShades = [0.62, 0.72, 0.82, 0.92, 1.02, 1.1].map(f => shade(pal.wall, Math.min(1.18, f)));
}

/* ---------------------------------------------------------------- drawing helpers */
function polyPath(pts) { ctx.beginPath(); ctx.moveTo(pts[0][0], pts[0][1]); for (let i = 1; i < pts.length; i++) ctx.lineTo(pts[i][0], pts[i][1]); ctx.closePath(); }

function drawLayer(L) {
  const top = new Array(M), bot = new Array(M);
  for (let i = 0; i < M; i++) { top[i] = proj(L.px[i], L.y1, L.pz[i]); bot[i] = proj(L.px[i], L.y0, L.pz[i]); }
  // the cut edge of the plywood: a dark base, then front-facing strips shaded by the light
  ctx.fillStyle = pal.wallShades[0];
  polyPath(bot); ctx.fill();
  const buckets = [[], [], [], [], [], []];
  for (let i = 0; i < M; i++) {
    const nX = L.nx[i] * rc + L.nz[i] * rs, nZ = -L.nx[i] * rs + L.nz[i] * rc;
    if (nZ < -0.05) continue;
    const lam = nX * LIGHT[0] - nZ * st * LIGHT[1] + nZ * ct * LIGHT[2];
    buckets[Math.max(0, Math.min(5, Math.floor((lam + 0.6) / 1.4 * 6)))].push(i);
  }
  for (let b = 0; b < 6; b++) {
    if (!buckets[b].length) continue;
    ctx.fillStyle = pal.wallShades[b];
    ctx.beginPath();
    for (const i of buckets[b]) {
      const j = (i + 1) % M;
      ctx.moveTo(bot[i][0], bot[i][1]); ctx.lineTo(bot[j][0], bot[j][1]); ctx.lineTo(top[j][0], top[j][1]); ctx.lineTo(top[i][0], top[i][1]); ctx.closePath();
    }
    ctx.fill();
  }
  // the snowy top, outlined like a contour line
  ctx.fillStyle = pal.face;
  polyPath(top); ctx.fill();
  ctx.strokeStyle = pal.contour;
  ctx.lineWidth = (L.k % 3 === 2 ? 1.9 : 1.1) * dpr;
  ctx.stroke();
}

function drawFloor() {
  const c = proj(0, FLOOR, 0);
  ctx.beginPath();
  ctx.ellipse(c[0], c[1], FLOOR_R * S, FLOOR_R * st * S, 0, 0, TAU);
  ctx.fillStyle = pal.floor; ctx.fill();
}

function star(x, y, r) {
  ctx.beginPath();
  for (let i = 0; i < 10; i++) { const a = -Math.PI / 2 + i * Math.PI / 5, rr = i % 2 ? r * 0.45 : r; ctx.lineTo(x + Math.cos(a) * rr, y + Math.sin(a) * rr); }
  ctx.closePath();
}

const LIGHTS = [[-0.3, 0.30], [0.25, 0.36], [0.0, 0.48], [-0.42, 0.62], [0.36, 0.66], [-0.12, 0.74], [0.18, 0.84], [-0.48, 0.9], [0.5, 0.92], [0.02, 0.97]];
const BULBS = ['#E23B54', '#FFD36B', '#FFF4D6', '#5FA4D6'];
function drawTree(x, z) {
  const k = TOP, [px, py] = proj(x, heightOf(k), z);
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
    // a dusting of snow along each tier
    ctx.strokeStyle = pal.face; ctx.lineWidth = 0.008 * S; ctx.lineCap = 'round';
    ctx.beginPath(); ctx.moveTo(px - w / 2 * s * 0.85, py - h * b - 0.004 * S); ctx.quadraticCurveTo(px, py - h * b + 0.012 * S, px + w / 2 * s * 0.85, py - h * b - 0.004 * S); ctx.stroke();
  });
  LIGHTS.forEach(([lx, ly], i) => {
    const tw = reduce ? 0.85 : 0.55 + 0.45 * Math.sin(time * 2.6 + i * 1.9);
    const bx = px + lx * w * (1.05 - ly) * 0.95, by = py - h * (0.1 + ly * 0.82);
    ctx.globalAlpha = 0.35 * tw * pal.glow;
    ctx.fillStyle = BULBS[i % 4];
    ctx.beginPath(); ctx.arc(bx, by, 0.016 * S, 0, TAU); ctx.fill();
    ctx.globalAlpha = 0.5 + 0.5 * tw;
    ctx.beginPath(); ctx.arc(bx, by, 0.0065 * S, 0, TAU); ctx.fill();
    ctx.globalAlpha = 1;
  });
  ctx.globalAlpha = 0.3 * pal.glow + 0.15;
  ctx.fillStyle = pal.star;
  ctx.beginPath(); ctx.arc(px, py - h, 0.03 * S, 0, TAU); ctx.fill();
  ctx.globalAlpha = 1;
  star(px, py - h, 0.024 * S); ctx.fill();
}

function drawHouse(x, z) {
  const y = heightOf(TOP), yaw = HOUSE_YAW + 0, c = Math.cos(yaw), s = Math.sin(yaw);
  const pts = house.v.map(([vx, vy, vz]) => { vx *= HS; vy *= HS; vz *= HS; return proj(x + vx * c + vz * s, y + vy, z - vx * s + vz * c); });
  const faces = [];
  const ta = yaw, cc = Math.cos(ta), ss = Math.sin(ta);
  for (const f of house.f) {
    const [nx, ny, nz] = f.n;
    const wx = nx * cc + nz * ss, wz = -nx * ss + nz * cc;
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
    const col = pal[f.c];
    if (f.c === 'window') {
      ctx.fillStyle = col; ctx.fill();
      continue;
    }
    ctx.fillStyle = f.c === 'door' ? col : shade(col, 0.62 + 0.45 * lam);
    ctx.fill();
    if (f.c === 'roof') { ctx.strokeStyle = shade(pal.roofEdge, 0.9 + 0.2 * lam); ctx.lineWidth = 0.8 * dpr; ctx.stroke(); }
  }
  // a warm glow from the windows after dark
  if (pal.dark) {
    const [gx, gy] = proj(x, y + 0.035, z);
    const g = ctx.createRadialGradient(gx, gy, 0, gx, gy, 0.16 * S);
    g.addColorStop(0, 'rgba(255,201,77,.22)'); g.addColorStop(1, 'rgba(255,201,77,0)');
    ctx.fillStyle = g; ctx.beginPath(); ctx.arc(gx, gy, 0.16 * S, 0, TAU); ctx.fill();
  }
}

function drawCat(cat, x, z, sizeY, flip) {
  const [px, py] = proj(x, heightOf(TOP), z);
  const sc = sizeY * ct * S / 102;
  ctx.save();
  ctx.translate(px, py);
  ctx.scale(flip ? -sc : sc, sc);
  ctx.translate(-cat.w / 2, -86);
  ctx.lineCap = 'round';
  for (const part of cat.parts) {
    if (part.s) { ctx.strokeStyle = part.c; ctx.lineWidth = part.lw; ctx.stroke(part.s); }
    else { ctx.fillStyle = part.c; ctx.fill(part.p); }
  }
  ctx.restore();
}

function drawSmoke() {
  for (const p of smoke) {
    const [x, y] = proj(p.x, p.y, p.z), a = 1 - p.age / p.life;
    ctx.fillStyle = `rgba(${pal.smoke},${(0.38 * a * Math.min(1, p.age * 3)).toFixed(3)})`;
    ctx.beginPath(); ctx.arc(x, y, (0.008 + p.age * 0.009) * S, 0, TAU); ctx.fill();
  }
}

/* which layer slot something on ledge k should be drawn after, so higher ledges hide it only when they are in front of it */
function slotFor(k, x, z) {
  if (k >= TOP) return TOP;
  const L = layers[k + 1];
  return (-x * rs + z * rc) > (-L.cx * rs + L.cz * rc) ? TOP : k;
}

function drawRouteSlot(slot) {
  ctx.lineCap = 'round'; ctx.lineJoin = 'round';
  for (let pass = 0; pass < 2; pass++) {
    ctx.beginPath();
    let open = false;
    for (let i = 1; i < route.length; i++) {
      const a = route[i - 1], b = route[i];
      const k = Math.min(a.k, b.k);
      if (slotFor(k, (a.x + b.x) / 2, (a.z + b.z) / 2) !== slot) { open = false; continue; }
      const pa = proj(a.x, heightOf(a.k) + 0.002, a.z), pb = proj(b.x, heightOf(b.k) + 0.002, b.z);
      if (!open) { ctx.moveTo(pa[0], pa[1]); open = true; }
      ctx.lineTo(pb[0], pb[1]);
    }
    ctx.strokeStyle = pass ? pal.route : pal.routeCase;
    ctx.lineWidth = (pass ? 0.011 : 0.02) * S;
    ctx.stroke();
  }
  // the start of the path, a pin at the bottom of the hill
  const s0 = route[0];
  if (slotFor(s0.k, s0.x, s0.z) === slot) {
    const [x, y] = proj(s0.x, heightOf(s0.k), s0.z);
    ctx.fillStyle = pal.route; ctx.beginPath(); ctx.arc(x, y - 0.025 * S, 0.02 * S, 0, TAU); ctx.fill();
    ctx.beginPath(); ctx.moveTo(x - 0.014 * S, y - 0.018 * S); ctx.lineTo(x, y); ctx.lineTo(x + 0.014 * S, y - 0.018 * S); ctx.fill();
    ctx.fillStyle = pal.routeCase; ctx.beginPath(); ctx.arc(x, y - 0.025 * S, 0.008 * S, 0, TAU); ctx.fill();
  }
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
  ctx.setTransform(1, 0, 0, 1, 0, 0);
  ctx.clearRect(0, 0, W, H);

  // the base: a collar the glass sits in, and a flared plinth
  const ecy = CY + 0.66 * ct * S, erx = 0.765 * S, ery = 0.765 * st * S;
  const bcy = CY + 1.17 * S, brx = 0.93 * S, bry = 0.93 * st * S;

  // shadow on the paper
  const sh = ctx.createRadialGradient(CX, bcy + bry * 0.75, 0, CX, bcy + bry * 0.75, 1.15 * S);
  sh.addColorStop(0, pal.shadow); sh.addColorStop(1, 'rgba(0,0,0,0)');
  ctx.save(); ctx.translate(CX, bcy + bry * 0.75); ctx.scale(1, 0.24); ctx.translate(-CX, -(bcy + bry * 0.75));
  ctx.fillStyle = sh; ctx.beginPath(); ctx.arc(CX, bcy + bry * 0.75, 1.15 * S, 0, TAU); ctx.fill(); ctx.restore();

  // the whole globe rocks on its base when shaken
  ctx.translate(CX, bcy + bry); ctx.rotate(wob); ctx.translate(-CX, -(bcy + bry));

  ctx.fillStyle = pal.collar;
  ctx.beginPath(); ctx.ellipse(CX, ecy, erx, ery, 0, 0, TAU); ctx.fill();

  // inside the glass
  ctx.save();
  ctx.beginPath(); ctx.arc(CX, CY, S, 0, TAU); ctx.clip();
  const bg = ctx.createRadialGradient(CX - 0.35 * S, CY - 0.45 * S, 0.1 * S, CX, CY, 1.05 * S);
  bg.addColorStop(0, pal.in1); bg.addColorStop(1, pal.in2);
  ctx.fillStyle = bg; ctx.fillRect(CX - S, CY - S, 2 * S, 2 * S);

  const back = [], front = [], settled = new Map();
  for (const f of flakes) {
    if (f.air) (depthOf(f.x, f.y, f.z) < 0 ? back : front).push(f);
    else { const s = slotFor(f.k, f.x, f.z); if (!settled.has(s)) settled.set(s, []); settled.get(s).push(f); }
  }
  flakeDots(back, false);
  drawFloor();
  flakeDots(settled.get(-1) || [], true);
  drawRouteSlot(-1);
  for (let k = 0; k < N; k++) {
    drawLayer(layers[k]);
    flakeDots(settled.get(k) || [], true);
    drawRouteSlot(k);
  }
  // things on the top ledge, back to front
  const things = [
    { d: depthOf(treeAt[0], 0, treeAt[1]), draw: () => drawTree(treeAt[0], treeAt[1]) },
    { d: depthOf(houseAt[0], 0, houseAt[1]), draw: () => { drawHouse(houseAt[0], houseAt[1]); } },
    { d: depthOf(catsAt[0], 0, catsAt[1]), draw: () => drawCats() },
    { d: 99, draw: drawSmoke }
  ].sort((a, b) => a.d - b.d);
  for (const t of things) t.draw();
  flakeDots(front, false);

  // a little shading at the edge of the glass
  const edge = ctx.createRadialGradient(CX, CY, 0.72 * S, CX, CY, S);
  edge.addColorStop(0, 'rgba(255,255,255,0)'); edge.addColorStop(1, pal.dark ? 'rgba(160,190,230,.16)' : 'rgba(22,41,74,.10)');
  ctx.fillStyle = edge; ctx.fillRect(CX - S, CY - S, 2 * S, 2 * S);
  ctx.restore();

  // the glass
  ctx.lineWidth = 0.012 * S; ctx.strokeStyle = pal.rim;
  ctx.beginPath(); ctx.arc(CX, CY, S, 0, TAU); ctx.stroke();
  ctx.lineCap = 'round';
  ctx.strokeStyle = 'rgba(255,255,255,.55)'; ctx.lineWidth = 0.045 * S;
  ctx.beginPath(); ctx.arc(CX, CY, 0.87 * S, 3.62, 4.3); ctx.stroke();
  ctx.lineWidth = 0.03 * S; ctx.strokeStyle = 'rgba(255,255,255,.4)';
  ctx.beginPath(); ctx.arc(CX, CY, 0.87 * S, 4.42, 4.55); ctx.stroke();
  ctx.lineWidth = 0.018 * S; ctx.strokeStyle = 'rgba(255,255,255,.22)';
  ctx.beginPath(); ctx.arc(CX, CY, 0.9 * S, 0.25, 0.75); ctx.stroke();

  // the plinth, in front of the bottom of the glass
  ctx.beginPath();
  ctx.ellipse(CX, ecy, erx, ery, 0, Math.PI, 0, true);
  ctx.lineTo(CX + brx, bcy);
  ctx.ellipse(CX, bcy, brx, bry, 0, 0, Math.PI, false);
  ctx.closePath();
  const pg = ctx.createLinearGradient(CX - brx, 0, CX + brx, 0);
  pg.addColorStop(0, pal.base2); pg.addColorStop(0.32, pal.base1); pg.addColorStop(0.55, pal.base1); pg.addColorStop(1, pal.base2);
  ctx.fillStyle = pg; ctx.fill();
  // gold trim where the glass meets the wood
  ctx.strokeStyle = pal.gold; ctx.lineWidth = 0.012 * S;
  ctx.beginPath(); ctx.ellipse(CX, ecy, erx, ery, 0, Math.PI, 0, true); ctx.stroke();
  ctx.globalAlpha = 0.5; ctx.lineWidth = 0.006 * S;
  ctx.beginPath(); ctx.ellipse(CX, bcy, brx, bry, 0, 0, Math.PI, false); ctx.stroke();
  ctx.globalAlpha = 1;
  drawEngraving((ecy + ery + bcy + bry) / 2 + 0.01 * S, 1.42 * S);
}

function drawCats() {
  // side by side, looking out over the valley
  const [x, z] = catsAt;
  const ox = 0.05, a = rot;
  // keep the pair side by side on screen as the globe turns
  const dx = Math.cos(-a) * ox, dz = -Math.sin(-a) * ox;
  const first = [x - dx, z - dz], second = [x + dx, z + dz];
  const d1 = depthOf(first[0], 0, first[1]), d2 = depthOf(second[0], 0, second[1]);
  const order = d1 < d2 ? [[cats[0], first], [cats[1], second]] : [[cats[1], second], [cats[0], first]];
  for (const [cat, p] of order) drawCat(cat, p[0], p[1], cat === cats[1] ? 0.135 : 0.125, false);
}

/* ---------------------------------------------------------------- physics */
const G = 0.62, DRAG = 3.6, GLASS = 0.955;
let lastShake = 0;

function shake(power) {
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
  wake();
}

function step(dt) {
  time += dt;
  // turning
  if (!drag) {
    const target = reduce || OG ? 0 : 0.14;
    rotVel += (target - rotVel) * (1 - Math.exp(-1.6 * dt));
    rot += rotVel * dt;
  }
  // rocking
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
    if (f.y <= FLOOR + 0.12) {
      const k = ground(f.x, f.z), h = heightOf(k);
      if (f.y <= h) { f.y = h; f.k = k; f.air = false; f.vx = f.vy = f.vz = 0; }
    }
  }

  // chimney smoke
  smokeClock -= dt;
  if (smokeClock <= 0 && !reduce) {
    smokeClock = 0.32;
    const c = Math.cos(HOUSE_YAW), s = Math.sin(HOUSE_YAW), [hx, hz] = houseAt;
    smoke.push({ x: hx + (chimneyTop[0] * c + chimneyTop[2] * s) * HS, y: heightOf(TOP) + chimneyTop[1] * HS, z: hz + (-chimneyTop[0] * s + chimneyTop[2] * c) * HS, age: 0, life: 3.2 + R(), dx: (R() - 0.5) * 0.02 });
  }
  for (let i = smoke.length - 1; i >= 0; i--) {
    const p = smoke[i];
    p.age += dt; p.y += 0.055 * dt; p.x += (p.dx + 0.012 * Math.sin(time + i)) * dt;
    if (p.age > p.life) smoke.splice(i, 1);
  }
}

/* ---------------------------------------------------------------- loop */
let raf = 0, last = 0, visible = true, running = false;
function frame(t) {
  raf = 0;
  const dt = Math.min(0.05, (t - (last || t)) / 1000);
  last = t;
  let rest = dt;
  while (rest > 1e-4) { const h = Math.min(1 / 60, rest); step(h); rest -= h; }
  render();
  const busy = flakes.some(f => f.air) || Math.abs(wob) > 1e-4 || Math.abs(wobV) > 1e-3 || Math.abs(rotVel) > 1e-3 || drag || smoke.length;
  if (visible && !document.hidden && (busy || !reduce)) raf = requestAnimationFrame(frame);
  else { running = false; last = 0; }
}
function wake() { if (!raf && visible && !document.hidden && !OG) { running = true; raf = requestAnimationFrame(frame); } }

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
  const speed = Math.hypot(drag.vx, drag.vy) / w; // globe widths per second
  if (speed > 3 && now - lastShake > 280) shake(Math.min(1.3, speed / 6));
});
function endDrag(e) {
  if (!drag || (e && e.pointerId !== drag.id)) return;
  const moved = Math.hypot(drag.x - drag.x0, drag.y - drag.y0), quick = performance.now() - drag.t0 < 320;
  drag = null;
  rotVel = Math.max(-5, Math.min(5, rotVel));
  if (moved < 6 && quick) shake(0.45);
  wake();
}
cv.addEventListener('pointerup', endDrag);
cv.addEventListener('pointercancel', endDrag);
cv.addEventListener('keydown', e => {
  if (e.key === 'ArrowLeft' || e.key === 'ArrowRight') {
    const d = e.key === 'ArrowLeft' ? -0.3 : 0.3; rot += d; swirl(d); e.preventDefault(); wake();
  } else if (e.key === ' ' || e.key === 'Enter') { shake(0.9); e.preventDefault(); }
});

// water in a turning globe lags behind the glass, so loose snow swirls the other way
function swirl(d) {
  const a = -d * 0.6, c = Math.cos(a), s = Math.sin(a);
  for (const f of flakes) {
    if (!f.air) continue;
    const x = f.x * c - f.z * s, z = f.x * s + f.z * c;
    f.x = x; f.z = z;
  }
}

$('#shakeBtn').addEventListener('click', () => shake(1.05));

// shaking the phone shakes the globe
let lastAcc = null;
function onMotion(e) {
  const a = e.accelerationIncludingGravity || e.acceleration;
  if (!a || a.x == null) return;
  const v = [a.x || 0, a.y || 0, a.z || 0];
  if (lastAcc) {
    const j = Math.hypot(v[0] - lastAcc[0], v[1] - lastAcc[1], v[2] - lastAcc[2]);
    if (j > 13 && performance.now() - lastShake > 320) shake(Math.min(1.4, j / 22));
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
  hint.textContent = 'Drag the globe to turn it, or shake your phone to stir up the snow.';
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
  // a still frame with the snow mid-fall, for the link preview
  rot = 0.55; shake(1.1);
  for (let i = 0; i < 130; i++) step(1 / 60);
  render();
  root.classList.add('og-ready');
} else if (reduce) {
  render();
} else {
  render();
  wake();
  setTimeout(() => shake(1.0), 700);
}
})();
