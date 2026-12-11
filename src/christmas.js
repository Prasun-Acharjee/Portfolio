// Christmas page: the portfolio's topo map on a snowy, moonlit night.
// Source for christmas/app.js. Build: npx esbuild src/christmas.js --bundle --format=esm --minify --outfile=christmas/app.js
import {
  WebGLRenderer, Scene, PerspectiveCamera, Color, FogExp2, CanvasTexture, SRGBColorSpace, PlaneGeometry, Mesh,
  MeshStandardMaterial, HemisphereLight, DirectionalLight, BufferGeometry, BufferAttribute, LineSegments, LineBasicMaterial,
  Line, Vector2, Vector3, Raycaster, CatmullRomCurve3, TubeGeometry, MeshBasicMaterial, ConeGeometry, InstancedMesh,
  Object3D, Points, ShaderMaterial, AdditiveBlending, Sprite, SpriteMaterial, ACESFilmicToneMapping, MathUtils
} from 'three';
import { mergeGeometries } from 'three/examples/jsm/utils/BufferGeometryUtils.js';
import { EffectComposer } from 'three/examples/jsm/postprocessing/EffectComposer.js';
import { RenderPass } from 'three/examples/jsm/postprocessing/RenderPass.js';
import { UnrealBloomPass } from 'three/examples/jsm/postprocessing/UnrealBloomPass.js';
import { OutputPass } from 'three/examples/jsm/postprocessing/OutputPass.js';

const root = document.documentElement;
const params = new URLSearchParams(location.search);
const OG = params.has('og');
if (OG) root.classList.add('og');
const reduce = matchMedia('(prefers-reduced-motion: reduce)').matches && !OG;
const mobile = Math.min(innerWidth, innerHeight) < 700 || matchMedia('(pointer: coarse)').matches;
const $ = (id) => document.getElementById(id);

/* ---------------- dates: which Christmas is this ---------------- */
const SEASONS = [
  { main: '2026-12-25', end: '2027-01-01', label: 'Friday, 25 December 2026' },
  { main: '2027-12-25', end: '2028-01-01', label: 'Saturday, 25 December 2027' },
  { main: '2028-12-25', end: '2029-01-01', label: 'Monday, 25 December 2028' },
];
(function setWhen() {
  const d = new Date(); const today = new Date(d.getFullYear(), d.getMonth(), d.getDate());
  const at = (s) => { const [y, m, dd] = s.split('-').map(Number); return new Date(y, m - 1, dd); };
  const s = SEASONS.find((x) => today <= at(x.end));
  const el = $('when');
  if (!s) { el.textContent = 'Christmas falls on 25 December, every year.'; return; }
  const n = Math.round((at(s.main) - today) / 864e5);
  el.textContent = n > 1 ? `Christmas falls on ${s.label}. ${n} days to go.`
    : n === 1 ? `Tonight is Christmas Eve. Christmas is tomorrow, ${s.label}.`
    : n === 0 ? `Today is Christmas, ${s.label}.`
    : `Christmas was on ${s.label}. The lights stay on here a little longer.`;
})();

/* ---------------- renderer and scene ---------------- */
const canvas = $('scene');
const renderer = new WebGLRenderer({ canvas, antialias: !mobile, powerPreference: 'high-performance', preserveDrawingBuffer: OG });
renderer.setPixelRatio(Math.min(devicePixelRatio, mobile ? 1.5 : 2));
renderer.toneMapping = ACESFilmicToneMapping;
renderer.toneMappingExposure = 1.0;
const scene = new Scene();
const camera = new PerspectiveCamera(42, innerWidth / innerHeight, 0.1, 500);

// sky: deep winter blue overhead, a cold glow of moonlight near the horizon
const sky = document.createElement('canvas'); sky.width = 4; sky.height = 512;
{ const g = sky.getContext('2d'), gr = g.createLinearGradient(0, 0, 0, 512);
  gr.addColorStop(0, '#040A1C'); gr.addColorStop(0.45, '#0B1638'); gr.addColorStop(0.72, '#15244C'); gr.addColorStop(0.86, '#24365F'); gr.addColorStop(1, '#16224A');
  g.fillStyle = gr; g.fillRect(0, 0, 4, 512); }
const skyTex = new CanvasTexture(sky); skyTex.colorSpace = SRGBColorSpace;
scene.background = skyTex;
scene.fog = new FogExp2(0x1a2850, 0.013);
scene.add(new HemisphereLight(0x8aa2e0, 0x141c38, 0.7));
const moonlight = new DirectionalLight(0xc9d8ff, 0.55); moonlight.position.set(-30, 40, -40); scene.add(moonlight);

// the moon
{
  const c = document.createElement('canvas'); c.width = c.height = 256; const g = c.getContext('2d');
  const gr = g.createRadialGradient(128, 128, 0, 128, 128, 128);
  gr.addColorStop(0, 'rgba(255,252,240,1)'); gr.addColorStop(0.26, 'rgba(246,244,232,1)'); gr.addColorStop(0.3, 'rgba(200,215,255,.35)'); gr.addColorStop(1, 'rgba(160,180,255,0)');
  g.fillStyle = gr; g.fillRect(0, 0, 256, 256);
  g.fillStyle = 'rgba(190,195,210,.35)';
  for (const [x, y, r] of [[112, 116, 9], [142, 134, 6], [122, 146, 5], [140, 110, 4]]) { g.beginPath(); g.arc(x, y, r, 0, 6.283); g.fill(); }
  const t = new CanvasTexture(c); t.colorSpace = SRGBColorSpace;
  const moon = new Sprite(new SpriteMaterial({ map: t, transparent: true, depthWrite: false, fog: false }));
  moon.scale.set(34, 34, 1); moon.position.set(-58, 52, -150); scene.add(moon);
}

/* ---------------- terrain, under snow ---------------- */
const HILLS = [[-16, -12, 3.4, 7], [19, -15, 2.7, 6], [-32, 8, 2.4, 8], [28, 12, 2.1, 6.5], [6, 24, 1.5, 7], [-6, -30, 2.6, 9], [38, -30, 3, 8], [-40, -26, 2.2, 7], [-24, 30, 1.8, 7]];
function H(x, z) {
  let h = 0;
  for (const [hx, hz, a, s] of HILLS) h += a * Math.exp(-((x - hx) ** 2 + (z - hz) ** 2) / (2 * s * s));
  h += 0.22 * Math.sin(x * 0.21 + z * 0.13) * Math.cos(z * 0.17 - x * 0.07);
  return Math.max(0, h);
}
const W = 170, D = 120;
let ground;
{
  const g = new PlaneGeometry(W, D, mobile ? 120 : 200, mobile ? 84 : 140); g.rotateX(-Math.PI / 2);
  const p = g.attributes.position;
  for (let i = 0; i < p.count; i++) p.setY(i, H(p.getX(i), p.getZ(i)));
  g.computeVertexNormals();
  const snowMat = new MeshStandardMaterial({ color: 0x8c9cc4, roughness: 0.95, metalness: 0 });
  ground = new Mesh(g, snowMat); scene.add(ground);
  const outer = new PlaneGeometry(1200, 1200); outer.rotateX(-Math.PI / 2); outer.translate(0, -0.02, 0);
  scene.add(new Mesh(outer, snowMat));
}

// contour lines, marching squares over the height field
{
  const step = mobile ? 0.6 : 0.42, x0 = -W / 2, z0 = -D / 2, nx = Math.floor(W / step), nz = Math.floor(D / step);
  const f = new Float32Array((nx + 1) * (nz + 1));
  for (let j = 0; j <= nz; j++) for (let i = 0; i <= nx; i++) f[j * (nx + 1) + i] = H(x0 + i * step, z0 + j * step);
  const minor = [], major = [];
  const LV = 0.32;
  for (let k = 1; k * LV < 4.2; k++) {
    const L = k * LV, out = k % 4 === 0 ? major : minor;
    for (let j = 0; j < nz; j++) for (let i = 0; i < nx; i++) {
      const a = f[j * (nx + 1) + i], b = f[j * (nx + 1) + i + 1], c = f[(j + 1) * (nx + 1) + i + 1], d = f[(j + 1) * (nx + 1) + i];
      const idx = (a > L) | ((b > L) << 1) | ((c > L) << 2) | ((d > L) << 3);
      if (idx === 0 || idx === 15) continue;
      const X = x0 + i * step, Z = z0 + j * step;
      const e = [
        [X + step * (L - a) / (b - a), Z], [X + step, Z + step * (L - b) / (c - b)],
        [X + step * (L - d) / (c - d), Z + step], [X, Z + step * (L - a) / (d - a)],
      ];
      const T = { 1: [[3, 0]], 2: [[0, 1]], 3: [[3, 1]], 4: [[1, 2]], 5: [[3, 0], [1, 2]], 6: [[0, 2]], 7: [[3, 2]], 8: [[2, 3]], 9: [[0, 2]], 10: [[0, 1], [2, 3]], 11: [[1, 2]], 12: [[1, 3]], 13: [[0, 1]], 14: [[0, 3]] }[idx];
      for (const [u, v] of T) out.push(e[u][0], L + 0.03, e[u][1], e[v][0], L + 0.03, e[v][1]);
    }
  }
  const mk = (arr, op) => { const g = new BufferGeometry(); g.setAttribute('position', new BufferAttribute(new Float32Array(arr), 3));
    return new LineSegments(g, new LineBasicMaterial({ color: 0xd9b45e, transparent: true, opacity: op })); };
  scene.add(mk(minor, 0.3)); scene.add(mk(major, 0.6));
}
// the river from the portfolio hero, frozen over
{
  const pts = []; for (let x = -W / 2; x <= W / 2; x += 1) { const z = 34 + 5 * Math.sin(x * 0.07) + 2 * Math.sin(x * 0.19); pts.push(new Vector3(x, H(x, z) + 0.05, z)); }
  scene.add(new Line(new BufferGeometry().setFromPoints(pts), new LineBasicMaterial({ color: 0xa8dcff, transparent: true, opacity: 0.8 })));
}

/* ---------------- stars ---------------- */
const starMat = new ShaderMaterial({
  uniforms: { uTime: { value: 0 }, uPixel: { value: renderer.getPixelRatio() } }, transparent: true, depthWrite: false, fog: false,
  vertexShader: `uniform float uTime;uniform float uPixel;attribute float aSeed;varying float vA;
    void main(){vec4 mv=modelViewMatrix*vec4(position,1.0);gl_Position=projectionMatrix*mv;
    vA=.4+.6*sin(uTime*(.6+aSeed*1.7)+aSeed*40.0);gl_PointSize=(1.0+aSeed*1.5)*uPixel;}`,
  fragmentShader: `varying float vA;void main(){float d=length(gl_PointCoord-.5);if(d>.5)discard;gl_FragColor=vec4(vec3(.88,.9,1.0),vA*(1.0-d*2.0));}`,
});
{
  const N = mobile ? 500 : 1000, p = new Float32Array(N * 3), s = new Float32Array(N);
  for (let i = 0; i < N; i++) {
    const th = Math.random() * Math.PI * 2, ph = Math.random() * 1.25 + 0.12, r = 220;
    p[i * 3] = r * Math.cos(th) * Math.cos(ph); p[i * 3 + 1] = r * Math.sin(ph) - 10; p[i * 3 + 2] = r * Math.sin(th) * Math.cos(ph); s[i] = Math.random();
  }
  const g = new BufferGeometry(); g.setAttribute('position', new BufferAttribute(p, 3)); g.setAttribute('aSeed', new BufferAttribute(s, 1));
  scene.add(new Points(g, starMat));
}

/* ---------------- the route ---------------- */
const svgNS = 'http://www.w3.org/2000/svg';
const routeEl = document.createElementNS(svgNS, 'path');
routeEl.setAttribute('d', 'M610 110 C570 220 490 280 420 330 S300 420 300 520 C300 610 160 620 132 520 C108 432 150 330 205 292');
const toWorld = (px, py) => { const x = (px - 380) / 760 * 46, z = (py - 340) / 680 * 40; return new Vector3(x, H(x, z) + 0.14, z); };
const routeLen = routeEl.getTotalLength();
const routePts = []; for (let i = 0; i <= 160; i++) { const q = routeEl.getPointAtLength(routeLen * i / 160); routePts.push(toWorld(q.x, q.y)); }
const curve = new CatmullRomCurve3(routePts);
const tube = new TubeGeometry(curve, 400, mobile ? 0.11 : 0.09, 6, false);
const routeMesh = new Mesh(tube, new MeshBasicMaterial({ color: 0xd6264f }));
scene.add(routeMesh);
const tubeIdx = tube.index.count;
const STOPS = [toWorld(610, 110), toWorld(300, 520), toWorld(205, 292)];

/* ---------------- fairy lights ---------------- */
const LIGHTS = [0xff3b4e, 0x3dff8a, 0xffc94a, 0x5ab8ff, 0xff7ad9, 0xfff1d6];
const WARM = 0xffd9a0, GOLD = 0xffd36b;
const MAXB = mobile ? 2600 : 4400;
const bPos = new Float32Array(MAXB * 3), bCol = new Float32Array(MAXB * 3), bSeed = new Float32Array(MAXB), bBorn = new Float32Array(MAXB).fill(-100), bSize = new Float32Array(MAXB);
const bGeo = new BufferGeometry();
bGeo.setAttribute('position', new BufferAttribute(bPos, 3)); bGeo.setAttribute('color', new BufferAttribute(bCol, 3));
bGeo.setAttribute('aSeed', new BufferAttribute(bSeed, 1)); bGeo.setAttribute('aBorn', new BufferAttribute(bBorn, 1)); bGeo.setAttribute('aSize', new BufferAttribute(bSize, 1));
bGeo.setDrawRange(0, 0);
const bulbUniforms = { uTime: { value: 0 }, uPixel: { value: renderer.getPixelRatio() }, uStill: { value: reduce ? 1 : 0 } };
const bulbVS = (scale) => `uniform float uTime;uniform float uPixel;uniform float uStill;attribute float aSeed;attribute float aBorn;attribute float aSize;varying float vA;varying vec3 vC;
  void main(){float on=aBorn<-50.0?0.0:smoothstep(0.0,0.5,uTime-aBorn);
  float tw=uStill>0.5?1.0:(.72+.28*sin(uTime*(1.2+aSeed*2.4)+aSeed*40.0));
  vec4 mv=modelViewMatrix*vec4(position,1.0);gl_Position=projectionMatrix*mv;
  gl_PointSize=aSize*${scale}*on*uPixel*(${mobile ? '340.0' : '300.0'}/-mv.z);vA=on*tw;vC=color;}`;
const bulbs = new Points(bGeo, new ShaderMaterial({
  uniforms: bulbUniforms, transparent: true, depthWrite: false, blending: AdditiveBlending, vertexColors: true,
  vertexShader: bulbVS('1.0'),
  fragmentShader: `varying float vA;varying vec3 vC;void main(){float d=length(gl_PointCoord-.5)*2.0;float a=pow(clamp(1.0-d,0.0,1.0),1.3);if(a<=0.0)discard;
    vec3 c=mix(vC,vec3(1.0),pow(a,3.0)*.55);gl_FragColor=vec4(c*1.7,a*vA);}`,
}));
const bulbHalos = new Points(bGeo, new ShaderMaterial({
  uniforms: bulbUniforms, transparent: true, depthWrite: false, blending: AdditiveBlending, vertexColors: true,
  vertexShader: bulbVS('4.0'),
  fragmentShader: `varying float vA;varying vec3 vC;void main(){float d=length(gl_PointCoord-.5)*2.0;float a=pow(clamp(1.0-d,0.0,1.0),2.2);gl_FragColor=vec4(vC,a*.17*vA);}`,
}));
bulbs.frustumCulled = bulbHalos.frustumCulled = false;
scene.add(bulbHalos); scene.add(bulbs);
let nB = 0, firstUserB = -1;
const col = new Color();
function addBulb(x, y, z, hex, born, size = 1) {
  let i = nB;
  if (nB >= MAXB) { if (firstUserB < 0) return; i = firstUserB + ((nB - firstUserB) % (MAXB - firstUserB)); }
  nB++;
  col.setHex(hex);
  bPos.set([x, y, z], i * 3); bCol.set([col.r, col.g, col.b], i * 3); bSeed[i] = Math.random(); bBorn[i] = born; bSize[i] = (mobile ? 0.62 : 0.52) * size;
  for (const k of ['position', 'color', 'aSeed', 'aBorn', 'aSize']) bGeo.attributes[k].needsUpdate = true;
  bGeo.setDrawRange(0, Math.min(nB, MAXB));
}

/* ---------------- trees ---------------- */
const MAXT = mobile ? 420 : 640;
const treeGeo = mergeGeometries([
  new ConeGeometry(0.56, 0.8, 9).translate(0, 0.52, 0),
  new ConeGeometry(0.44, 0.7, 9).translate(0, 0.92, 0),
  new ConeGeometry(0.3, 0.58, 9).translate(0, 1.28, 0),
]);
const trees = new InstancedMesh(treeGeo, new MeshStandardMaterial({ color: 0x1d5a3c, roughness: 0.9, emissive: 0x06281a, emissiveIntensity: 0.9, flatShading: true }), MAXT);
trees.count = 0; scene.add(trees);
let nT = 0, firstUserT = -1;
const tmp = new Object3D(), growing = [];
function placeTree(i, x, y, z, s, rot) {
  tmp.position.set(x, y, z); tmp.rotation.set(0, rot, 0); tmp.scale.setScalar(Math.max(0.001, s)); tmp.updateMatrix();
  trees.setMatrixAt(i, tmp.matrix); trees.instanceMatrix.needsUpdate = true;
}
function addTree(x, z, size, lit, born, grow) {
  let i = nT;
  if (nT >= MAXT) { if (firstUserT < 0) return; i = firstUserT + ((nT - firstUserT) % (MAXT - firstUserT)); }
  nT++; trees.count = Math.min(nT, MAXT);
  const y = H(x, z), s = size * (0.85 + Math.random() * 0.3), rot = Math.random() * 6.28;
  if (grow && !reduce) { placeTree(i, x, y, z, 0, rot); growing.push({ i, x, y, z, s, rot, t0: born }); } else placeTree(i, x, y, z, s, rot);
  if (!lit) return;
  addBulb(x, y + 1.62 * s, z, GOLD, born + 0.5, 1.9 * Math.max(1, s));
  const off = Math.random() * 6.28;
  for (let k = 0; k < 9; k++) {
    const t = k / 9, h = 0.3 + t * 1.12, r = (0.56 - t * 0.43) * s + 0.02;
    const a = off + t * Math.PI * 2 * 1.8;
    addBulb(x + Math.cos(a) * r, y + h * s, z + Math.sin(a) * r, LIGHTS[(k + (Math.random() * 6 | 0)) % LIGHTS.length], born + 0.15 + k * 0.05, 1.05);
  }
}

/* ---------------- sparkles and wishes (shooting stars) ---------------- */
const MAXF = mobile ? 2000 : 3600;
const fPos = new Float32Array(MAXF * 3), fCol = new Float32Array(MAXF * 3), fLife = new Float32Array(MAXF), fSize = new Float32Array(MAXF);
const fVel = new Float32Array(MAXF * 3), fDecay = new Float32Array(MAXF), fDrag = new Float32Array(MAXF), fGrav = new Float32Array(MAXF);
const fGeo = new BufferGeometry();
fGeo.setAttribute('position', new BufferAttribute(fPos, 3)); fGeo.setAttribute('color', new BufferAttribute(fCol, 3));
fGeo.setAttribute('aLife', new BufferAttribute(fLife, 1)); fGeo.setAttribute('aSize', new BufferAttribute(fSize, 1));
const sparkles = new Points(fGeo, new ShaderMaterial({
  uniforms: { uPixel: bulbUniforms.uPixel }, transparent: true, depthWrite: false, blending: AdditiveBlending, vertexColors: true,
  vertexShader: `uniform float uPixel;attribute float aLife;attribute float aSize;varying vec3 vC;varying float vL;
    void main(){vec4 mv=modelViewMatrix*vec4(position,1.0);gl_Position=projectionMatrix*mv;vC=color;vL=aLife;gl_PointSize=aSize*uPixel*(0.4+0.6*aLife)*(260.0/-mv.z);}`,
  fragmentShader: `varying vec3 vC;varying float vL;void main(){if(vL<=0.0)discard;float d=length(gl_PointCoord-.5)*2.0;float a=pow(clamp(1.0-d,0.0,1.0),1.6)*vL;gl_FragColor=vec4(vC*2.0,a);}`,
}));
sparkles.frustumCulled = false; scene.add(sparkles);
let fi = 0;
function spark(x, y, z, vx, vy, vz, c, size, decay, drag, grav) {
  const i = fi; fi = (fi + 1) % MAXF;
  fPos[i * 3] = x; fPos[i * 3 + 1] = y; fPos[i * 3 + 2] = z; fVel[i * 3] = vx; fVel[i * 3 + 1] = vy; fVel[i * 3 + 2] = vz;
  fCol[i * 3] = c.r; fCol[i * 3 + 1] = c.g; fCol[i * 3 + 2] = c.b; fLife[i] = 1; fSize[i] = size; fDecay[i] = decay; fDrag[i] = drag; fGrav[i] = grav;
}
const WHITE = new Color(1, 0.97, 0.9), GOLDC = new Color(GOLD), ICE = new Color(0xbfe2ff);
const comets = [];
function wish(target) {
  const dir = Math.random() < 0.5 ? -1 : 1;
  const from = target.clone().add(new Vector3(dir * (9 + Math.random() * 7), 4 + Math.random() * 3, -3 - Math.random() * 4));
  comets.push({ from, to: target.clone(), t: 0, dur: 0.75 + Math.random() * 0.35 });
}
function twinkleBurst(p) {
  const n = mobile ? 40 : 60;
  for (let k = 0; k < n; k++) {
    const v = new Vector3().randomDirection().multiplyScalar(1.2 + Math.random() * 2.4);
    spark(p.x, p.y, p.z, v.x, v.y, v.z, Math.random() < 0.5 ? GOLDC : (Math.random() < 0.5 ? WHITE : ICE), 1.1, 0.6 + Math.random() * 0.4, 0.35, 0.6);
  }
  spark(p.x, p.y, p.z, 0, 0, 0, WHITE, 6, 3.5, 1, 0);
}

/* ---------------- snow ---------------- */
const MAXS = mobile ? 1600 : 3000, BASE_S = mobile ? 650 : 1200;
const SX = 50, SZ0 = -45, SZ1 = 40, STOP = 30;
const sPos = new Float32Array(MAXS * 3), sSeed = new Float32Array(MAXS);
for (let i = 0; i < MAXS; i++) { sPos[i * 3] = (Math.random() - 0.5) * 2 * SX; sPos[i * 3 + 1] = Math.random() * STOP; sPos[i * 3 + 2] = SZ0 + Math.random() * (SZ1 - SZ0); sSeed[i] = Math.random(); }
const sGeo = new BufferGeometry();
sGeo.setAttribute('position', new BufferAttribute(sPos, 3)); sGeo.setAttribute('aSeed', new BufferAttribute(sSeed, 1));
sGeo.setDrawRange(0, BASE_S);
const snow = new Points(sGeo, new ShaderMaterial({
  uniforms: { uPixel: bulbUniforms.uPixel }, transparent: true, depthWrite: false,
  vertexShader: `uniform float uPixel;attribute float aSeed;varying float vA;
    void main(){vec4 mv=modelViewMatrix*vec4(position,1.0);gl_Position=projectionMatrix*mv;
    gl_PointSize=(0.6+aSeed*0.9)*uPixel*(${mobile ? '120.0' : '100.0'}/-mv.z);vA=.55+.45*aSeed;}`,
  fragmentShader: `varying float vA;void main(){float d=length(gl_PointCoord-.5)*2.0;float a=pow(clamp(1.0-d,0.0,1.0),1.5)*vA;if(a<=0.0)discard;gl_FragColor=vec4(vec3(.95,.97,1.0),a);}`,
}));
snow.frustumCulled = false; scene.add(snow);
let snowCount = BASE_S, flurryUntil = -1;
function letItSnow() { flurryUntil = now() + 9; }

/* ---------------- post-processing ---------------- */
const composer = new EffectComposer(renderer);
composer.addPass(new RenderPass(scene, camera));
const bloom = new UnrealBloomPass(new Vector2(innerWidth / 2, innerHeight / 2), mobile ? 0.7 : 0.8, 0.5, 0.5);
composer.addPass(bloom);
composer.addPass(new OutputPass());
function resize() {
  renderer.setSize(innerWidth, innerHeight, false); composer.setSize(innerWidth, innerHeight);
  bloom.resolution.set(innerWidth / 2, innerHeight / 2);
  camera.aspect = innerWidth / innerHeight; camera.fov = camera.aspect < 0.8 ? 58 : 42; camera.updateProjectionMatrix();
}
addEventListener('resize', resize); resize();

/* ---------------- camera follows the page ---------------- */
const KEYS = [
  { at: 0.0, pos: [2, 24, 44], look: [-1, 0, -3] },
  { at: 0.22, pos: [12, 13, 22], look: [-2, 0, -2] },
  { at: 0.48, pos: [-6, 9, 30], look: [2, 3, -6] },
  { at: 0.72, pos: [0, 5, 34], look: [0, 13, -20] },
  { at: 1.0, pos: [0, 5.5, 36], look: [0, 15, -20] },
];
const camPos = new Vector3(...KEYS[0].pos), camLook = new Vector3(...KEYS[0].look), wantPos = new Vector3(), wantLook = new Vector3();
let mx = 0, my = 0;
addEventListener('pointermove', (e) => { mx = e.clientX / innerWidth - 0.5; my = e.clientY / innerHeight - 0.5; }, { passive: true });
function sectionKeys() {
  const max = Math.max(1, document.documentElement.scrollHeight - innerHeight);
  const at = (id) => Math.min(1, Math.max(0, $(id).offsetTop / max));
  KEYS[1].at = at('route') * 0.9; KEYS[2].at = at('flakeSec'); KEYS[3].at = at('roof') * 0.97;
}
addEventListener('resize', sectionKeys); addEventListener('load', sectionKeys); sectionKeys();
function camTarget() {
  const max = Math.max(1, document.documentElement.scrollHeight - innerHeight), p = OG ? 0 : Math.min(1, scrollY / max);
  let a = KEYS[0], b = KEYS[KEYS.length - 1];
  for (let i = 0; i < KEYS.length - 1; i++) if (p >= KEYS[i].at && p <= KEYS[i + 1].at) { a = KEYS[i]; b = KEYS[i + 1]; break; }
  const t = MathUtils.smootherstep(p, a.at, b.at);
  const narrow = camera.aspect < 0.8 ? 1.25 : 1;
  wantPos.set(...a.pos).lerp(new Vector3(...b.pos), t).multiplyScalar(narrow);
  wantLook.set(...a.look).lerp(new Vector3(...b.look), t);
  if (!reduce && !mobile) { wantPos.x += mx * 3; wantPos.y -= my * 1.5; }
}

/* ---------------- opening: the route lights up ---------------- */
const clock0 = performance.now() / 1000;
const now = () => performance.now() / 1000 - clock0;
const INTRO = reduce || OG ? 0 : 3.6;
const T0 = reduce || OG ? -10 : 0.6;
// a string of fairy lights along the route, in order
for (let k = 0; k <= 90; k++) {
  const u = k / 90, p = curve.getPointAt(u);
  const side = new Vector3().crossVectors(curve.getTangentAt(u), new Vector3(0, 1, 0)).normalize().multiplyScalar(k % 2 ? 0.42 : -0.42);
  addBulb(p.x + side.x, p.y + 0.14, p.z + side.z, LIGHTS[k % LIGHTS.length], T0 + u * INTRO, 1.1);
}
// a decorated tree at each stop, with a few smaller ones around it
STOPS.forEach((s, j) => {
  const t = T0 + INTRO * [0, 0.55, 1][j];
  addTree(s.x + 1.3, s.z - 1.0, 1.35, true, t, false);
  for (let k = 0; k < 5; k++) { const a = k / 5 * 6.28 + 0.4, r = 2.6 + (k % 2) * 0.9; addTree(s.x + Math.cos(a) * r, s.z + Math.sin(a) * r, 0.7, k % 2 === 0, t + 0.2 + 0.12 * k, false); }
});
// pine woods on the hills and warm windows in the villages, after the route
{
  const N = mobile ? 130 : 220;
  for (let k = 0; k < N; k++) {
    const h = HILLS[k % HILLS.length], a = Math.random() * 6.28, r = Math.random() ** 0.6 * h[3] * 1.5;
    const x = h[0] + Math.cos(a) * r, z = h[1] + Math.sin(a) * r;
    if (Math.abs(x) > W / 2 - 2 || Math.abs(z) > D / 2 - 2) continue;
    addTree(x, z, 0.55 + Math.random() * 0.5, Math.random() < 0.08, T0 + INTRO + 0.3 + Math.random() * (reduce || OG ? 0 : 4), false);
  }
  const V = mobile ? 140 : 240;
  for (let k = 0; k < V; k++) {
    let x, z;
    if (k < V * 0.45) { const c = STOPS[k % 3], a = Math.random() * 6.28, r = 2 + Math.random() ** 0.7 * 9; x = c.x + Math.cos(a) * r; z = c.z + Math.sin(a) * r; }
    else { x = (Math.random() - 0.5) * W * 0.75; z = (Math.random() - 0.5) * D * 0.6 - 4; }
    addBulb(x, H(x, z) + 0.18, z, WARM, T0 + INTRO + 0.3 + Math.random() * (reduce || OG ? 0 : 5), 1.2);
  }
}
firstUserB = nB; firstUserT = nT;
if (!reduce) setTimeout(() => document.body.classList.add('lit'), (T0 + 0.1) * 1000); else document.body.classList.add('lit');

/* ---------------- interaction ---------------- */
const ray = new Raycaster(), ndc = new Vector2();
let userTrees = 0; try { userTrees = +localStorage.getItem('treesPlanted') || 0; } catch (e) {}
const countEl = $('count');
/* shared counters across everyone: totals from /api/christmas-counts, plus this visitor's not-yet-sent taps */
const API = '/api/christmas-counts/';
const FIELDS = ['trees', 'wishes', 'snowflakes'];
const fmt = new Intl.NumberFormat('en-IN');
let shared = null; const pending = { trees: 0, wishes: 0, snowflakes: 0 };
const plural = (n, one, many) => `${fmt.format(n)} ${n === 1 ? one : many}`;
const anyPending = () => FIELDS.some((f) => pending[f]);
function showCount() {
  if (!shared) { countEl.textContent = userTrees ? `You've planted ${plural(userTrees, 'tree', 'trees')}` : ''; return; }
  const t = (f) => shared[f] + pending[f];
  countEl.innerHTML = `<span>Everyone so far:</span> <span>${plural(t('trees'), 'tree', 'trees')} ·</span> <span>${plural(t('wishes'), 'wish', 'wishes')} ·</span> <span>${plural(t('snowflakes'), 'snowflake', 'snowflakes')}</span>`;
  countEl.title = userTrees ? `You've planted ${plural(userTrees, 'tree', 'trees')}` : '';
}
showCount();
const takeTotals = (j) => { if (j && typeof j.trees === 'number') { shared = j; showCount(); } };
async function pull() {
  if (OG || document.hidden) return;
  try { const r = await fetch(API, { cache: 'no-store' }); if (r.ok) takeTotals(await r.json()); } catch (e) {}
}
let flushT = 0, flushing = false;
async function flush() {
  flushT = 0;
  if (flushing || !anyPending()) return;
  const sent = { ...pending }; flushing = true;
  try {
    const r = await fetch(API, { method: 'POST', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify(sent), keepalive: true });
    if (r.ok) { for (const f in sent) pending[f] -= sent[f]; takeTotals(await r.json()); }
  } catch (e) {} finally { flushing = false; }
}
function tally(f) { pending[f]++; showCount(); if (!flushT) flushT = setTimeout(flush, 2500); }
if (!OG) {
  pull(); setInterval(pull, 20000);
  addEventListener('pagehide', () => {
    if (!anyPending()) return;
    try { navigator.sendBeacon(API, new Blob([JSON.stringify(pending)], { type: 'application/json' })); } catch (e) {}
  });
}
const toastEl = $('toast'); let toastT;
function toast(t) { toastEl.textContent = t; toastEl.classList.add('on'); clearTimeout(toastT); toastT = setTimeout(() => toastEl.classList.remove('on'), 1800); }
function planted() { userTrees++; try { localStorage.setItem('treesPlanted', userTrees); } catch (e) {} tally('trees'); }
function skyPoint(dir, origin) {
  const ty = 13 + Math.random() * 7;
  if (dir.y > 0.05) { const t = (ty - origin.y) / dir.y; if (t > 0 && t < 160) return origin.clone().addScaledVector(dir, t); }
  return origin.clone().addScaledVector(dir, 45).setY(ty);
}
canvas.addEventListener('click', (e) => {
  ndc.set(e.clientX / innerWidth * 2 - 1, -(e.clientY / innerHeight) * 2 + 1);
  ray.setFromCamera(ndc, camera);
  const hit = ray.intersectObject(ground, false)[0];
  if (hit && hit.distance < 90) { addTree(hit.point.x, hit.point.z, 0.9, true, now(), true); planted(); }
  else { wish(skyPoint(ray.ray.direction, ray.ray.origin)); tally('wishes'); }
});
$('plantBtn').addEventListener('click', () => {
  // plant one somewhere in view near the middle of the screen
  ray.setFromCamera(new Vector2((Math.random() - 0.5) * 0.8, -0.35 + Math.random() * 0.3), camera);
  const hit = ray.intersectObject(ground, false)[0];
  const p = hit ? hit.point : new Vector3((Math.random() - 0.5) * 20, 0, (Math.random() - 0.5) * 10);
  addTree(p.x, p.z, 0.9, true, now(), true); planted();
});
$('wishBtn').addEventListener('click', () => {
  ray.setFromCamera(new Vector2((Math.random() - 0.5) * 1.0, 0.35 + Math.random() * 0.35), camera);
  wish(skyPoint(ray.ray.direction, ray.ray.origin)); tally('wishes');
});
$('snowBtn').addEventListener('click', () => { letItSnow(); toast('Let it snow'); });
$('shareBtn').addEventListener('click', async () => {
  const url = location.origin + location.pathname;
  const data = { title: 'Merry Christmas', text: 'Plant a tree on my map. Merry Christmas from Prasun, Cheeto and Teeto.', url };
  try { if (navigator.share) { await navigator.share(data); return; } await navigator.clipboard.writeText(url); toast('Link copied'); }
  catch (e) { if (e && e.name !== 'AbortError') toast('Copy the address from the bar to share it'); }
});

/* ---------------- fairy lights along the rooftop ---------------- */
{
  const g = $('ledgeLights'); let wire = 'M0 206', html = '';
  const step = 40;
  for (let x = 0; x < 1200; x += step) wire += ` Q${x + step / 2} 220 ${x + step} 206`;
  html += `<path d="${wire}" fill="none" stroke="#0A1026" stroke-width="2"/>`;
  const cols = ['#FF3B4E', '#3DFF8A', '#FFC94A', '#5AB8FF', '#FF7AD9', '#FFF1D6'];
  for (let k = 0; k < 1200 / step; k++) {
    const x = k * step + step / 2, c = cols[k % cols.length];
    html += `<g transform="translate(${x} 214)"><circle r="12" fill="${c}" opacity=".16"/><ellipse class="fl" cx="0" cy="3" rx="3.6" ry="5" fill="${c}" style="animation-delay:${((k * 0.53) % 2.4).toFixed(2)}s"/></g>`;
  }
  g.innerHTML = html;
  if (!reduce) { const st = document.createElement('style'); st.textContent = '.fl{animation:tw 2.4s ease-in-out infinite}@keyframes tw{50%{opacity:.35}}'; document.head.appendChild(st); }
}

/* ---------------- snowflakes ---------------- */
const fc = $('flake'), fg = fc.getContext('2d');
let flakeSeed = 11, flakeRun = 0;
function rng(seed) { return () => { seed |= 0; seed = (seed + 0x6D2B79F5) | 0; let t = Math.imul(seed ^ (seed >>> 15), 1 | seed); t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t; return ((t ^ (t >>> 14)) >>> 0) / 4294967296; }; }
function buildFlake(seed) {
  const R = rng(seed), groups = [];
  const rot = (pts, a) => pts.map(([x, y]) => [x * Math.cos(a) - y * Math.sin(a), x * Math.sin(a) + y * Math.cos(a)]);
  const mirror = (pts) => pts.map(([x, y]) => [-x, y]);
  // six arms, each motif mirrored across its arm
  const six = (motifs) => { const out = []; for (let k = 0; k < 6; k++) for (const m of motifs) { out.push(rot(m, k * Math.PI / 3)); out.push(rot(mirror(m), k * Math.PI / 3)); } return out; };
  const hex = (r, off = 0) => { const p = []; for (let k = 0; k <= 6; k++) { const a = k * Math.PI / 3 + off; p.push([Math.cos(a) * r, Math.sin(a) * r]); } return p; };
  const ARM = 0.88 + R() * 0.06;
  // centre plate
  const plate = 0.08 + R() * 0.06;
  groups.push({ lines: [hex(plate, Math.PI / 6)] });
  if (R() < 0.6) groups.push({ lines: [hex(plate * 0.5, Math.PI / 6)] });
  // the six main arms
  groups.push({ lines: six([[[0, plate * 0.86], [0, ARM]]]).filter((_, i) => i % 2 === 0) });
  // side branches, inner to outer, each at sixty degrees off the arm
  const nb = 3 + (R() * 3 | 0);
  let at = 0.2 + R() * 0.08;
  for (let b = 0; b < nb && at < ARM - 0.12; b++) {
    const L = (ARM - at) * (0.32 + R() * 0.38), ang = Math.PI / 3 * (0.8 + R() * 0.35);
    const tip = [Math.sin(ang) * L, at + Math.cos(ang) * L];
    const motifs = [[[0, at], tip]];
    // little twigs on the bigger branches
    if (L > 0.14 && R() < 0.75) {
      const u = 0.45 + R() * 0.25, bx = tip[0] * u, by = at + (tip[1] - at) * u, l2 = L * (0.3 + R() * 0.2);
      motifs.push([[bx, by], [bx + Math.sin(ang - Math.PI / 3) * l2, by + Math.cos(ang - Math.PI / 3) * l2]]);
    }
    groups.push({ lines: six(motifs) });
    at += 0.1 + R() * 0.12;
  }
  // tips: a little hexagon or a fork at the end of each arm
  if (R() < 0.5) { const r = 0.035 + R() * 0.02, t = []; for (let k = 0; k < 6; k++) t.push(hex(r).map(([x, y]) => [x, y + ARM]).map((p) => rot([p], k * Math.PI / 3)[0])); groups.push({ lines: t }); }
  else { const fl = 0.07 + R() * 0.04; groups.push({ lines: six([[[0, ARM - 0.06], [Math.sin(Math.PI / 4) * fl, ARM - 0.06 + Math.cos(Math.PI / 4) * fl]]]) }); }
  // a ring of frost around it
  const n = 36, dots = []; for (let k = 0; k < n; k++) { const a = k / n * Math.PI * 2; dots.push([Math.cos(a) * 0.98, Math.sin(a) * 0.98, k % 3 ? 0.006 : 0.011]); }
  groups.push({ dots });
  return groups;
}
const FCOLS = ['#FFFFFF', '#D6ECFF', '#A8DCFF', '#FFFFFF', '#E8F4FF', '#FFD36B'];
function lenOf(p) { let L = 0; for (let k = 1; k < p.length; k++) L += Math.hypot(p[k][0] - p[k - 1][0], p[k][1] - p[k - 1][1]); return L; }
function drawFlake(seed, instant) {
  const run = ++flakeRun, dpr = Math.min(devicePixelRatio, 2), S = fc.clientWidth * dpr;
  fc.width = fc.height = S;
  const groups = buildFlake(seed), c = S / 2, sc = S * 0.47;
  fg.lineCap = fg.lineJoin = 'round';
  const DUR = 560, start = performance.now();
  function paint(t) {
    if (run !== flakeRun) return;
    fg.fillStyle = '#0F3B2E'; fg.fillRect(0, 0, S, S);
    fg.shadowBlur = 8 * dpr;
    const el = instant ? 1e9 : t - start;
    groups.forEach((g, gi) => {
      const p = Math.max(0, Math.min(1, (el - gi * DUR * 0.6) / DUR)); if (p <= 0) return;
      const cl = g.dots ? FCOLS[5] : FCOLS[gi % 5]; fg.fillStyle = fg.strokeStyle = cl; fg.shadowColor = cl + '88';
      if (g.dots) { g.dots.forEach(([x, y, s]) => { fg.beginPath(); fg.arc(c + x * sc, c + y * sc, s * sc * Math.min(1, p * 1.4), 0, 6.283); fg.fill(); }); return; }
      fg.lineWidth = S * (gi < 3 ? 0.009 : 0.0065);
      g.lines.forEach((pts) => {
        const L = lenOf(pts), stop = L * MathUtils.smootherstep(p, 0, 1); let acc = 0;
        fg.beginPath(); fg.moveTo(c + pts[0][0] * sc, c - pts[0][1] * sc);
        for (let k = 1; k < pts.length; k++) {
          const seg = Math.hypot(pts[k][0] - pts[k - 1][0], pts[k][1] - pts[k - 1][1]);
          if (acc + seg > stop) { const f = (stop - acc) / seg; fg.lineTo(c + (pts[k - 1][0] + (pts[k][0] - pts[k - 1][0]) * f) * sc, c - (pts[k - 1][1] + (pts[k][1] - pts[k - 1][1]) * f) * sc); break; }
          acc += seg; fg.lineTo(c + pts[k][0] * sc, c - pts[k][1] * sc);
        }
        fg.stroke();
      });
    });
    if (!instant && el < groups.length * DUR * 0.6 + DUR) requestAnimationFrame(paint);
  }
  instant ? paint(0) : requestAnimationFrame(paint);
}
let flakeStarted = false;
new IntersectionObserver((es) => es.forEach((e) => { if (e.isIntersecting && !flakeStarted) { flakeStarted = true; drawFlake(flakeSeed, reduce); } }), { threshold: 0.35 }).observe(fc);
const nextFlake = () => { flakeSeed = (Math.random() * 1e9) | 0; drawFlake(flakeSeed, reduce); tally('snowflakes'); };
$('flakeBtn').addEventListener('click', nextFlake);
fc.addEventListener('click', nextFlake);
addEventListener('resize', () => { if (flakeStarted) drawFlake(flakeSeed, true); });

/* ---------------- loop ---------------- */
let last = performance.now() / 1000, nextAuto = 3, running = true;
function inHeroOrRoof() { const y = scrollY + innerHeight * 0.5; const r = $('roof'); return scrollY < innerHeight * 0.7 || (y > r.offsetTop && y < r.offsetTop + r.offsetHeight + innerHeight); }
function frame() {
  if (!running) return;
  const tNow = performance.now() / 1000, dt = Math.min(0.05, tNow - last); last = tNow;
  const t = now();
  bulbUniforms.uTime.value = reduce ? 100 : t; starMat.uniforms.uTime.value = reduce ? 0 : t;
  // the route draws itself during the opening
  const rp = INTRO ? Math.min(1, Math.max(0, (t - T0) / INTRO)) : 1;
  tube.setDrawRange(0, Math.floor(tubeIdx * MathUtils.smootherstep(rp, 0, 1) / 3) * 3);
  // a shooting star now and then over the hero and the rooftop
  if (!reduce && !OG && t > nextAuto && inHeroOrRoof()) {
    nextAuto = t + 6 + Math.random() * 6;
    wish(new Vector3(camLook.x + (Math.random() - 0.5) * 40, 17 + Math.random() * 7, camLook.z - 18 - Math.random() * 20));
  }
  // trees pop up where they're planted
  for (let k = growing.length - 1; k >= 0; k--) {
    const g = growing[k], u = Math.min(1, Math.max(0, (t - g.t0) / 0.45));
    const back = 1 + 2.2 * (u - 1) ** 3 + 1.2 * (u - 1) ** 2;
    placeTree(g.i, g.x, g.y, g.z, g.s * back, g.rot);
    if (u >= 1) growing.splice(k, 1);
  }
  // shooting stars and their sparkles
  for (let k = comets.length - 1; k >= 0; k--) {
    const c = comets[k]; c.t += dt / c.dur; const e = Math.min(1, c.t) ** 1.4;
    const x = MathUtils.lerp(c.from.x, c.to.x, e), y = MathUtils.lerp(c.from.y, c.to.y, e), z = MathUtils.lerp(c.from.z, c.to.z, e);
    for (let s = 0; s < 3; s++) spark(x, y, z, (Math.random() - 0.5) * 0.3, (Math.random() - 0.5) * 0.3, (Math.random() - 0.5) * 0.3, s ? GOLDC : WHITE, 1.2, 1.6, 0.5, 0.2);
    if (c.t >= 1) { twinkleBurst(c.to); comets.splice(k, 1); }
  }
  for (let i = 0; i < MAXF; i++) {
    if (fLife[i] <= 0) continue;
    const dr = Math.pow(fDrag[i], dt);
    fVel[i * 3] *= dr; fVel[i * 3 + 1] = fVel[i * 3 + 1] * dr - fGrav[i] * dt; fVel[i * 3 + 2] *= dr;
    fPos[i * 3] += fVel[i * 3] * dt; fPos[i * 3 + 1] += fVel[i * 3 + 1] * dt; fPos[i * 3 + 2] += fVel[i * 3 + 2] * dt;
    fLife[i] = Math.max(0, fLife[i] - fDecay[i] * dt);
  }
  fGeo.attributes.position.needsUpdate = fGeo.attributes.aLife.needsUpdate = fGeo.attributes.color.needsUpdate = fGeo.attributes.aSize.needsUpdate = true;
  // snow: falls, sways, and starts again at the top; a flurry thickens it for a while
  const flurry = t < flurryUntil ? 1 : 0;
  snowCount += ((flurry ? MAXS : BASE_S) - snowCount) * (1 - Math.pow(0.25, dt));
  sGeo.setDrawRange(0, Math.round(snowCount));
  if (!reduce) {
    const speed = 1 + 0.8 * Math.min(1, Math.max(0, (snowCount - BASE_S) / (MAXS - BASE_S))), wind = 0.35 * Math.sin(t * 0.13);
    for (let i = 0, n = Math.ceil(snowCount); i < n; i++) {
      const sd = sSeed[i];
      sPos[i * 3 + 1] -= (0.9 + sd * 1.1) * speed * dt;
      sPos[i * 3] += (Math.sin(t * (0.6 + sd) + sd * 30) * 0.45 + wind) * dt;
      sPos[i * 3 + 2] += Math.cos(t * (0.5 + sd) + sd * 20) * 0.25 * dt;
      const x = sPos[i * 3], z = sPos[i * 3 + 2];
      if (sPos[i * 3 + 1] < H(x, z) || Math.abs(x) > SX) {
        sPos[i * 3] = (Math.random() - 0.5) * 2 * SX; sPos[i * 3 + 1] = STOP - Math.random() * 3; sPos[i * 3 + 2] = SZ0 + Math.random() * (SZ1 - SZ0);
      }
    }
    sGeo.attributes.position.needsUpdate = true;
  }
  // camera
  camTarget();
  const k = reduce || OG ? 1 : 1 - Math.pow(0.02, dt);
  camPos.lerp(wantPos, k); camLook.lerp(wantLook, k);
  camera.position.copy(camPos); camera.lookAt(camLook);
  composer.render(dt);
  requestAnimationFrame(frame);
}
document.addEventListener('visibilitychange', () => {
  if (document.hidden) running = false;
  else if (!running) { running = true; last = performance.now() / 1000; requestAnimationFrame(frame); }
});
camTarget(); camPos.copy(wantPos); camLook.copy(wantLook);
requestAnimationFrame(frame);
if (OG) {
  // a fixed pair of wishes for the social card
  [[-12, 19, -16], [14, 21, -20]].forEach(([x, y, z]) => twinkleBurst(new Vector3(x, y, z)));
  window.__ogReady = true;
}
