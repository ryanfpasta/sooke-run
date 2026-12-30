// Boneyard Adventures: an open map. Everyone gets a shopping list for the party, finds the places on the map,
// picks the things up and hauls them back to the bonfire, while the RCMP patrol the roads.
import * as THREE from 'three';
import { ART, lam, add, canvas, standee, fitted } from './tracks.js';
import { RIDES, ride, keys, read, rumble, dropMesh } from './rides.js';
import { ROADS, SEA, PLACES, BOUND, at } from './area.js';
import { KIDS, FINE, ESCAPE, PAINTS, WEAPONS, SHOP, career, level, saveCareer, buy, pay, shopRows, familyBest, starTotal } from './extras.js';
import { engineSound, engineOff } from './engine.js';
import { makeShark } from './shark.js';
import { makeFalcon } from './falcon.js';
import { makeFun } from './fun.js';
import { makeFolk } from './folk.js';
import { makeEggs, eggSpots } from './eggs.js';
import { makeFinale } from './finale.js';
import { jeffPlace } from './jeff.js';
import { memorialHtml } from './memorial.js';
import { newDuel, duelTick, duelHtml } from './duel.js';
import { danceTick, danceHtml, stopDance } from './dance.js';
import { makeMissions, MISSIONS, starsText, clockText } from './missions.js';
import { makeOnFoot } from './onfoot.js';
import { artFarm, stopJam, JAM } from './artfarm.js';
const CAST = ['stef', 'dylan', 'ross', 'joe', 'leanne', 'ryan', 'kaylee', 'kane', 'cayden', 'quin', 'jamie', 'imogen', 'tawni', 'danni'];
const NAME = c => c === 'mom' ? 'Nanna' : c[0].toUpperCase() + c.slice(1);
const rnd = (a, b) => a + Math.random() * (b - a), pick = a => a[Math.floor(Math.random() * a.length)], clamp = (v, a, b) => Math.max(a, Math.min(b, v));
const wrapA = a => Math.atan2(Math.sin(a), Math.cos(a)), $ = s => document.querySelector(s), basic = c => new THREE.MeshBasicMaterial({ color: c });
const HALF = 5.5, TOW = 120, GAS = 40;

// ---------------- the map, from area.js ----------------
const P = {}; for (const id in PLACES) P[id] = { ...PLACES[id], ...at(PLACES[id].p) };
const EDGES = ROADS.map(r => { const curve = new THREE.CatmullRomCurve3(r.pts.map(p => { const q = at(p); return new THREE.Vector3(q.x, 0, q.z); }), false, 'centripetal'), n = Math.ceil(curve.getLength() / 3);
  return { a: r.a, b: r.b, gravel: r.gravel, quiet: r.quiet, pts: curve.getSpacedPoints(n).map(v => ({ x: v.x, z: v.z })) }; });
const SHORES = SEA.map(poly => poly.map(at));
const inWater = (x, z) => SHORES.some(poly => { let inside = false; for (let i = 0, j = poly.length - 1; i < poly.length; j = i++) { const a = poly[i], b = poly[j]; if ((a.z > z) !== (b.z > z) && x < (b.x - a.x) * (z - a.z) / (b.z - a.z) + a.x) inside = !inside; } return inside; });
// the Malahat: a long climb from Goldstream to the summit, down again to Mill Bay, and a steep drop to the inlet
const SUMMIT = 38, ease = (a, b, v) => { const t = clamp((v - a) / (b - a), 0, 1); return t * t * (3 - 2 * t); };
const height = (x, z) => SUMMIT * ease(230, -30, z) * ease(-430, -100, z) * ease(120, 290, x) * (1 - ease(448, 488, x));
// everything near a spot is looked up in squares, so a big map stays quick
const CELL = 40, grid = () => ({ m: new Map(), add(o) { const k = Math.floor(o.x / CELL) + ',' + Math.floor(o.z / CELL); (this.m.get(k) || this.m.set(k, []).get(k)).push(o); },
  near(x, z, f) { const cx = Math.floor(x / CELL), cz = Math.floor(z / CELL); for (let i = -1; i <= 1; i++) for (let j = -1; j <= 1; j++) { const l = this.m.get((cx + i) + ',' + (cz + j)); if (l) for (const o of l) f(o); } } });
const RG = grid(); for (const e of EDGES) for (const p of e.pts) RG.add({ x: p.x, z: p.z, gravel: e.gravel });
const nearRoad = (x, z) => { let d = 1e9, gravel = 0; RG.near(x, z, p => { const q = (p.x - x) ** 2 + (p.z - z) ** 2; if (q < d) { d = q; gravel = p.gravel; } }); return { d: Math.sqrt(d), gravel }; };
const roadDist = (x, z) => nearRoad(x, z).d;

// what you might be sent for, and where it is sold. The further from the bonfire, the more it pays.
const ITEMS = [
  { id: 'beer', name: 'Beer', kid: 'Pop', at: ['castle', 'buffys'] },
  { id: 'pizza', name: 'Pizza and chips', at: ['village'] },
  { id: 'plugs', name: 'Spark plugs', at: ['banners'] },
  { id: 'pallets', name: 'Pallets to burn', at: ['barn'] },
  { id: 'ice', name: 'Cups and ice', at: ['megamart'] },
  { id: 'wood', name: 'Surf-beach driftwood', at: ['jordan'] },
  { id: 'fireworks', name: 'Fireworks', at: ['victoria'] },
  { id: 'dogs', name: 'Hot dogs', at: ['malahat'] },
  { id: 'corn', name: 'Corn to roast', at: ['millbay'] },
  { id: 'sweaters', name: 'Warm sweaters', at: ['duncan'] },
];
for (const it of ITEMS) it.pay = 40 + Math.round(Math.hypot(P[it.at[0]].x - P.boneyard.x, P[it.at[0]].z - P.boneyard.z) / 100) * 10;
const itemName = (it, c) => KIDS.includes(c.c) && it.kid ? it.kid : it.name;

// ---------------- sound ----------------
let AC = null;
function unlock() { if (!AC) AC = new (window.AudioContext || window.webkitAudioContext)(); if (AC.state === 'suspended') AC.resume(); if (R.state === 'lobby') setTimeout(drawScreen, 80); }
addEventListener('pointerdown', unlock); addEventListener('keydown', unlock);
function blip(f, d = .15, type = 'triangle', g = .12) { if (!AC || AC.state !== 'running') return; const o = AC.createOscillator(), v = AC.createGain(); o.type = type; o.frequency.value = f; v.gain.setValueAtTime(g, AC.currentTime); v.gain.exponentialRampToValueAtTime(.001, AC.currentTime + d); o.connect(v); v.connect(AC.destination); o.start(); o.stop(AC.currentTime + d); }

// ---------------- the world ----------------
const renderer = new THREE.WebGLRenderer({ antialias: true }); renderer.setPixelRatio(Math.min(devicePixelRatio, 1.25)); document.body.prepend(renderer.domElement);
const scene = new THREE.Scene(); scene.background = new THREE.Color('#9a5a74'); scene.fog = new THREE.Fog('#9a5a74', 80, 300);
const sky = new THREE.HemisphereLight('#e8c0e8', '#6a4030', 1.9); scene.add(sky); const sun = new THREE.DirectionalLight('#ff9a4a', 2.1); sun.position.set(-8, 6, 3); scene.add(sun);
const speckle = (base, cols, n) => (g, w, h) => { g.fillStyle = base; g.fillRect(0, 0, w, h); for (let i = 0; i < n; i++) { g.fillStyle = cols[i % cols.length]; g.beginPath(); g.arc(rnd(0, w), rnd(0, h), rnd(1, 5), 0, 7); g.fill(); } };
// the logo's evening: purple overhead, orange along the trees, long streaks of cloud. It travels with the camera.
const DOME = new THREE.Mesh(new THREE.SphereGeometry(450, 32, 16), new THREE.MeshBasicMaterial({ side: THREE.BackSide, fog: false, depthWrite: false, map: canvas(1024, 512, (g, w, h) => {
  const v = g.createLinearGradient(0, 0, 0, h * .52); for (const [at0, c] of [[0, '#251c44'], [.4, '#57316a'], [.68, '#a2476e'], [.85, '#e8704e'], [.94, '#ffad55'], [1, '#9a5a74']]) v.addColorStop(at0, c); g.fillStyle = v; g.fillRect(0, 0, w, h);
  g.fillStyle = '#9a5a74'; g.fillRect(0, h * .52, w, h);
  for (let i = 0; i < 70; i++) { const y = rnd(h * .2, h * .46), x = rnd(0, w), len = rnd(40, 190); g.fillStyle = ['#ff9a6a66', '#d8608866', '#3c255a77', '#ffc08055'][i % 4]; for (const dx of [-w, 0, w]) { g.beginPath(); g.ellipse(x + dx, y, len, rnd(2, 7), -.03, 0, 7); g.fill(); } } }) }));
DOME.renderOrder = -1; scene.add(DOME);
const flat = (geo, mat, x, y, z) => { const m = add(geo, mat, x, y, z, scene); m.rotation.x = -Math.PI / 2; return m; };
const grass = canvas(512, 512, speckle('#54503a', ['#43442f', '#6a5c3c', '#7a5438', '#384230'], 2600)); grass.repeat.set(260, 260);
// the ground: fine squares where the hills are, big ones everywhere else
{ const lines = (from, to) => [-2100, -1400, -800, ...Array.from({ length: Math.ceil((to - from) / 6) + 1 }, (_, i) => from + i * 6), 800, 1400, 2100].filter((v, i, a) => !i || v > a[i - 1]);
  const xs = lines(110, 500), zs = lines(-440, 240), pos = [], uv = [], idx = [], W = xs.length;
  for (const z of zs) for (const x of xs) { pos.push(x, height(x, z) - .08, z); uv.push(x / 4200, -z / 4200); }
  for (let j = 0; j < zs.length - 1; j++) for (let i = 0; i < W - 1; i++) { const a = j * W + i; idx.push(a, a + W, a + 1, a + 1, a + W, a + W + 1); }
  const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3)); g.setAttribute('uv', new THREE.Float32BufferAttribute(uv, 2)); g.setIndex(idx); g.computeVertexNormals(); add(g, lam('#ffffff', { map: grass }), 0, 0, 0, scene); }
const water = lam('#3a7290', { side: THREE.DoubleSide, emissive: '#0c2636' });
for (const poly of SHORES) flat(new THREE.ShapeGeometry(new THREE.Shape(poly.map(p => new THREE.Vector2(p.x, -p.z)))), water, 0, -.02, 0);
const gravel = lam('#ffffff', { map: canvas(256, 256, speckle('#a8805e', ['#8a6448', '#c49c74', '#6e5040'], 1400)), side: THREE.DoubleSide });
const paved = lam('#ffffff', { map: canvas(256, 256, (g, w, h) => { speckle('#4a4c52', ['#404248', '#55575e', '#3a3c42'], 1500)(g, w, h); g.fillStyle = '#f2c230'; g.fillRect(w / 2 - 4, 0, 8, h * .55); }), side: THREE.DoubleSide });
EDGES.forEach((e, n) => { const pos = [], uv = [], idx = [], y = .01 + n * .0015; let run = 0;
  e.pts.forEach((p, i) => { const a = e.pts[Math.max(0, i - 1)], b = e.pts[Math.min(e.pts.length - 1, i + 1)], d = Math.hypot(b.x - a.x, b.z - a.z), sx = -(b.z - a.z) / d * HALF, sz = (b.x - a.x) / d * HALF; if (i) run += Math.hypot(p.x - a.x, p.z - a.z);
    pos.push(p.x - sx, y + height(p.x - sx, p.z - sz), p.z - sz, p.x + sx, y + height(p.x + sx, p.z + sz), p.z + sz); uv.push(0, run / 9, 1, run / 9); if (i < e.pts.length - 1) { const k = i * 2; idx.push(k, k + 1, k + 2, k + 1, k + 3, k + 2); } });
  const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3)); g.setAttribute('uv', new THREE.Float32BufferAttribute(uv, 2)); g.setIndex(idx); g.computeVertexNormals(); add(g, e.gravel ? gravel : paved, 0, 0, 0, scene);
  for (const p of [e.pts[0], e.pts[e.pts.length - 1]]) flat(new THREE.CircleGeometry(HALF + .4, 20), lam(e.gravel ? '#a09282' : '#484a50'), p.x, y - .001, p.z); });

// ---------------- the places ----------------
const SOLID = grid(), FLAMES = [], RINGS = [], WAVES = [], SURFERS = [];
const box = (g, w, h, d, m, x, y, z) => add(new THREE.BoxGeometry(w, h, d), m, x, y, z, g);
function sign(g, text, bg, fg, w, x, y, z) { const t = canvas(1024, 256, c => { c.fillStyle = bg; c.fillRect(0, 0, 1024, 256); c.fillStyle = fg; c.textAlign = 'center'; c.textBaseline = 'middle'; c.font = '900 120px system-ui,sans-serif'; c.fillText(text, 512, 132, 980); }); return add(new THREE.PlaneGeometry(w, w / 4), new THREE.MeshBasicMaterial({ map: t, side: THREE.DoubleSide }), x, y, z, g); }
const GLOW = new THREE.SpriteMaterial({ map: canvas(128, 128, g => { const v = g.createRadialGradient(64, 64, 4, 64, 64, 64); v.addColorStop(0, '#ffd070cc'); v.addColorStop(.35, '#ff701866'); v.addColorStop(1, '#ff500000'); g.fillStyle = v; g.fillRect(0, 0, 128, 128); }), blending: THREE.AdditiveBlending, depthWrite: false, transparent: true });
function fire(x, z, k) { const g = new THREE.Group(); g.position.set(x, height(x, z), z); g.scale.setScalar(k); scene.add(g); for (let n = 0; n < 4; n++) box(g, 2.2, .18, 1.6, lam('#a8824e'), 0, .12 + n * .28, 0).rotation.y = n * .7;
  const glow = new THREE.Sprite(GLOW); glow.position.y = 1.6; glow.scale.setScalar(9); g.add(glow);
  for (let n = 0; n < 5; n++) { const f = add(new THREE.ConeGeometry(.5 - n * .05, 2, 7), basic(['#ff5a10', '#ffa020', '#ffd850'][n % 3]), rnd(-.5, .5), 2, rnd(-.5, .5), g); f.userData.ph = rnd(0, 6); FLAMES.push(f); } }
// a building goes on whichever side of the pull-in is clear of road and water
function lot(p) { let best = null; for (let k = 0; k < 24; k++) { const a = k / 24 * Math.PI * 2, x = p.x + Math.cos(a) * 22, z = p.z + Math.sin(a) * 22; let room = Math.min(roadDist(x, z), 30); for (const d of [-9, 9]) room = Math.min(room, roadDist(x + d, z), roadDist(x, z + d)); if (inWater(x, z)) room -= 40; if (!best || room > best.room) best = { room, x, z }; } return best; }
function person(who, x, z, h = 1.8, y = 0) { const holder = new THREE.Group(); holder.position.set(x, y, z); scene.add(holder); const m = standee(who, h, holder); m.userData.face = holder; RINGS.push(m); return holder; }
for (const id in P) { const p = P[id], l = id === 'nanna' ? { ...at([2200, 312]) } : id === 'whiffin' ? { ...at([1270, 764]) } : id === 'cowichan' ? { ...at([130, -1696]) } : lot(p), ux = (l.x - p.x) / 22, uz = (l.z - p.z) / 22, g = new THREE.Group(); p.lot = l;
  g.position.set(l.x, height(l.x, l.z), l.z); g.rotation.y = Math.atan2(-ux, -uz); scene.add(g); if (!['boneyard', 'jordan', 'whiffin'].includes(id)) SOLID.add({ x: l.x, z: l.z, r: 8 });
  flat(new THREE.CircleGeometry(8, 24), lam(id === 'jordan' || id === 'whiffin' ? '#cdbb90' : '#8a7a66'), p.x + ux * 6, height(p.x, p.z) + .04, p.z + uz * 6);
  if (id === 'boneyard') { fire(p.x + ux * 15, p.z + uz * 15, 1.5); for (const [n, who] of ['ross', 'leanne', 'joe', 'kane', 'danni', 'jamie'].entries()) { const a = n / 6 * Math.PI * 2; person(who, p.x + ux * 15 + Math.cos(a) * 4.5, p.z + uz * 15 + Math.sin(a) * 4.5); } sign(g, 'THE BONEYARD', '#2a2018', '#ff9a3a', 11, 0, 5, 0); for (const x of [-5, 5]) box(g, .4, 6, .4, lam('#5a3b24'), x, 3, -.1); }
  else if (id === 'whiffin') { // the light at the tip of the spit, and the sign everyone ignores
    add(new THREE.CylinderGeometry(.8, 1.2, 7, 10), lam('#f0ece0'), 0, 3.5, 0, g); add(new THREE.CylinderGeometry(1, 1, 1.2, 10), basic('#ffe890'), 0, 7.6, 0, g); add(new THREE.ConeGeometry(1.4, 1.2, 10), lam('#b8302a'), 0, 8.8, 0, g); sign(g, 'WHIFFIN SPIT', '#0c4a5a', '#ffffff', 9, 0, 11, 0); sign(g, 'NO OVERNIGHT PARKING', '#ffffff', '#b8201a', 6, 6.5, 2.2, 3); }
  else if (id === 'jordan') { sign(g, 'JORDAN RIVER', '#0c4a5a', '#ffffff', 11, 0, 5, 0); for (const x of [-5, 5]) box(g, .4, 6, .4, lam('#5a3b24'), x, 3, -.1);
    // surf vans with boards on the roof, and boards stuck in the sand
    const bright = ['#e8c020', '#e0503a', '#2aa0c8', '#e8e8e8', '#7ac040'].map(c => lam(c));
    for (let k = 0; k < 3; k++) { const x = (k - 1) * 6.5; box(g, 2.4, 1.9, 4.4, bright[k + 1], x, 1.4, 1); box(g, 2.45, .6, 1.4, lam('#9fc4d8'), x, 1.9, 2.6); box(g, .7, .16, 3.6, bright[k], x - .5, 2.5, .8); box(g, .7, .16, 3.4, bright[(k + 2) % 5], x + .5, 2.5, 1); for (const z of [-.6, 2.6]) for (const sx of [-1.2, 1.2]) box(g, .3, .8, .8, lam('#161616'), x + sx, .45, z); }
    for (let k = 0; k < 7; k++) { const b = add(new THREE.SphereGeometry(1, 10, 8), bright[k % 5], -10 + k * 3.3, 1.4, 6, g); b.scale.set(.42, 1.7, .1); b.rotation.z = rnd(-.2, .2); }
    // the big surf: rollers coming in, with people riding them
    for (let row = 0; row < 4; row++) for (let n = -3; n <= 3; n++) { const w = new THREE.Group(); scene.add(w); add(new THREE.CylinderGeometry(1.5, 1.5, 11, 10), lam('#2f8f9a', { emissive: '#0c3038' }), 0, 0, 0, w).rotation.z = Math.PI / 2; add(new THREE.CylinderGeometry(.42, .42, 10, 8), lam('#f4fbff', { emissive: '#788890' }), 0, 1.3, -.45, w).rotation.z = Math.PI / 2; WAVES.push({ m: w, x: p.x + n * 13 + rnd(-3, 3), row, ph: row / 4 + rnd(0, .08) }); }
    let shore = p.z + 6; while (!inWater(p.x, shore) && shore < p.z + 90) shore += 2; p.shore = shore;
    for (const [k, who] of ['dylan', 'kaylee', 'ryan', 'tawni'].entries()) { const holder = person(who, p.x - 15 + k * 10, shore + 9, 2.8); const b = add(new THREE.SphereGeometry(1, 10, 8), bright[k], 0, 0, 0, holder); b.scale.set(.55, .1, 1.6); SURFERS.push({ holder, z: shore + 11 + k * 2, ph: k * 1.7 }); } }
  else if (id === 'castle') { const stone = lam('#9a968c'); box(g, 10, 5, 6, stone, 0, 2.5, 0); for (const x of [-6, 6]) { add(new THREE.CylinderGeometry(1.7, 1.9, 8, 12), stone, x, 4, 0, g); add(new THREE.ConeGeometry(2.1, 2.4, 12), lam('#4a3a30'), x, 9.2, 0, g); } sign(g, 'THE CASTLE', '#2a2018', '#ffd54a', 8, 0, 3.8, 3.05); }
  else if (id === 'victoria') { const stone = lam('#b8b0a0'), copper = lam('#4a9a82'); box(g, 20, 7, 7, stone, 0, 3.5, 0); for (const x of [-9, 0, 9]) add(new THREE.SphereGeometry(x ? 2.4 : 4, 14, 10, 0, 7, 0, 1.6), copper, x, 7, 0, g); sign(g, 'VICTORIA', '#2a2a30', '#ffe6a0', 9, 0, 4.4, 3.55); }
  else if (id === 'malahat') { box(g, 14, .4, 6, lam('#8a8578'), 0, .2, 0); for (let x = -7; x <= 7; x += 1.4) box(g, .15, 1.1, .15, lam('#d8d8d8'), x, .9, -2.9); box(g, 14, .12, .15, lam('#d8d8d8'), 0, 1.45, -2.9); sign(g, 'MALAHAT SUMMIT', '#1f5a3a', '#ffffff', 11, 0, 4.4, 1); box(g, 3, 2.2, 2, lam('#c8352a'), -4, 1.5, 1.6); sign(g, 'HOT DOGS', '#ffd54a', '#7a1f18', 3, -4, 3, 2.65); }
  else if (id === 'home') { // our place, as drawn for the movie: grey-blue siding, dark gable to the road, raised porch, stairs up the middle
    const side = lam('#76808c'), seam = lam('#646e7a'), roof = lam('#34363e'), white = lam('#eeefe8'), shutter = lam('#3c4a5c'), skirt = lam('#574231'), deck = lam('#9a7248'), lit = lam('#ffcc80', { emissive: '#9a6a20' });
    box(g, 12, 3.4, 6, side, 0, 3.3, -2.5); for (let y = 1.9; y < 4.9; y += .32) box(g, 12.02, .04, 6.02, seam, 0, y, -2.5);
    const gable = new THREE.Shape([new THREE.Vector2(-6, 0), new THREE.Vector2(6, 0), new THREE.Vector2(0, 2.8)]); add(new THREE.ExtrudeGeometry(gable, { depth: 6, bevelEnabled: false }), side, 0, 5, -5.5, g);
    const pitch = Math.atan2(2.8, 6); for (const s of [-1, 1]) box(g, 7.3, .28, 7, roof, s * 3.25, 6.55, -2.2).rotation.z = -s * pitch;
    add(new THREE.CircleGeometry(.5, 18), lit, 0, 6, .52, g);
    box(g, 1.9, 2.9, .1, white, 0, 3.05, .55); box(g, 1.45, 2.6, .12, lit, 0, 2.9, .58);
    for (const x of [-4.4, -2.5, 2.5, 4.4]) { box(g, 1.15, 1.7, .1, white, x, 3.4, .55); box(g, .95, 1.5, .12, lit, x, 3.4, .57); box(g, .06, 1.5, .14, white, x, 3.4, .58); box(g, .95, .06, .14, white, x, 3.4, .58); for (const s of [-1, 1]) box(g, .28, 1.7, .1, shutter, x + s * .74, 3.4, .56); }
    for (const x of [-1.25, 1.25]) add(new THREE.SphereGeometry(.16, 10, 8), lit, x, 3.7, .65, g);
    // the porch up on its skirting, with a rail either side of the stairs
    box(g, 12.6, 1.4, 2.6, skirt, 0, .7, 1.8); box(g, 12.8, .2, 2.8, deck, 0, 1.5, 1.85);
    for (let k = 0; k < 7; k++) box(g, 2.2, .22, .34, k % 2 ? skirt : deck, 0, 1.39 - k * .214, 3.4 + k * .3);
    for (const x of [-6.3, -1.2, 1.2, 6.3]) box(g, .16, 3.5, .16, white, x, 3.3, 3.15);
    for (const s of [-1, 1]) { box(g, 5.1, .12, .1, white, s * 3.75, 2.55, 3.15); for (let x = 1.55; x < 6.2; x += .34) box(g, .06, .95, .06, white, s * x, 2.05, 3.15); box(g, .08, .08, 2.45, white, s * 1.2, 1.55, 4.3).rotation.x = .62; }
    for (const s of [-1, 1]) box(g, .1, 1, .1, white, s * 1.2, .9, 5.25);
    sign(g, 'HOME BASE', '#2a2018', '#ff8ac0', 7, 0, 9.3, .5); fire(l.x + uz * 10 - ux * 7, l.z - ux * 10 - uz * 7, .7); }
  else if (id === 'nanna') { // a low-rise condo with balconies, on the water side of Island Highway
    const wall = lam('#e6d8bc'), band = lam('#8a5a44'), glass = lam('#ffe6a8', { emissive: '#7a5a1c' }), rail = lam('#f4f2ea');
    box(g, 14, 8.4, 6, wall, 0, 4.2, -1); box(g, 14.6, .5, 6.6, band, 0, 8.6, -1);
    for (let f = 0; f < 3; f++) { box(g, 14.1, .14, 6.1, band, 0, f * 2.8 + .08, -1); for (const x of [-4.8, -1.6, 1.6, 4.8]) { if (!f && x === -1.6) continue; box(g, 1.7, 1.7, .1, glass, x, f * 2.8 + 1.35, 2.05); if (f) { box(g, 2.5, .15, 1, band, x, f * 2.8 + .3, 2.5); box(g, 2.5, .1, .08, rail, x, f * 2.8 + 1.2, 2.96); for (let r = -1.2; r <= 1.2; r += .4) box(g, .06, .9, .06, rail, x + r, f * 2.8 + .76, 2.96); } } }
    const plank = lam('#9a7248'); box(g, 2.2, .25, 9, plank, 9.5, .2, -8); for (const z of [-4, -8, -12]) for (const x of [8.6, 10.4]) box(g, .25, 1, .25, plank, x, .2, z); // the dock out back
    box(g, 1.6, 2.3, .12, band, -1.6, 1.15, 2.05); box(g, 1.2, 2, .14, glass, -1.6, 1, 2.07); sign(g, "NANNA'S CONDO", '#3a2a4a', '#f0d8ff', 9, 0, 10, 2); }
  else if (id === 'casino') { const wall = lam('#5a2030'), gold = lam('#e8b820', { emissive: '#7a5a00' }), lit = lam('#ffcc80', { emissive: '#b06a20' });
    box(g, 18, 5.5, 7, wall, 0, 2.75, -1); box(g, 18.4, .35, 7.4, gold, 0, 5.6, -1); box(g, 7, .4, 3.2, gold, 0, 3.4, 3.8); for (const x of [-3.2, 3.2]) box(g, .3, 3.2, .3, gold, x, 1.6, 5.1);
    box(g, 4, 2.8, .1, lit, 0, 1.4, 2.55); for (let x = -8; x <= 8; x += 1) add(new THREE.SphereGeometry(.2, 8, 6), lit, x, 5.1, 2.62, g); sign(g, 'CASINO', '#2a0a14', '#ffd54a', 10, 0, 7.6, 1); }
  else if (id === 'artfarm') artFarm(g, sign, person);
  else if (id === 'cowichan') jeffPlace(g, sign, scene, RINGS, (x, z) => roadDist(x, z) > 9 && !inWater(x, z) && !inWater(x, z - 4) && !inWater(x - 4, z), SOLID);
  else { const look = { buffys: ['#e8dcc0', "BUFFY'S PUB", '#7a1f18'], village: ['#f4ead8', 'VILLAGE PIZZA', '#1f5a3a'], banners: ['#8a8578', "BANNER'S AUTO SHOP", '#101c3a'], megamart: ['#c9c6bd', 'MEGA MART', '#1a4a90'], barn: ['#c9c6bd', 'BUILDER BARN', '#c06a10'], millbay: ['#e8e0d0', 'MILL BAY MARKET', '#4a2a6a'], duncan: ['#d8c8b0', 'DUNCAN', '#7a2a4a'], timmys: ['#e8dcc0', "TIMMY'S", '#8a1a1a'] }[id], big = id === 'megamart' || id === 'barn' ? 1.5 : 1;
    box(g, 11 * big, 4.5 * big, 6, lam(look[0]), 0, 2.25 * big, 0); box(g, 11.4 * big, .5, 6.4, lam(look[2]), 0, 4.6 * big, 0); box(g, 1.8, 2.4, .1, lam('#2a2018'), -3.4, 1.2, 3.05); sign(g, look[1], look[2], '#fff3d6', 9 * big, 0, 3.4 * big, 3.1); }
  // the yellow marker you drive into
  p.ring = add(new THREE.TorusGeometry(3.4, .3, 8, 32), basic('#ffd54a'), p.x, height(p.x, p.z) + .4, p.z, scene); p.ring.rotation.x = Math.PI / 2;
}

// room for the hidden things
const HIDE = eggSpots({ at, EDGES, roadDist, inWater });

// ---------------- the country: forest, towns, hills, slash ----------------
{ const TOWNS = [[P.village, 110], [P.megamart, 130], [P.barn, 110], [P.victoria, 170], [P.duncan, 110], [P.millbay, 60]];
  const town = (x, z) => TOWNS.some(([p, r]) => Math.hypot(x - p.x, z - p.z) < r), places = Object.values(P);
  const taken = (x, z) => inWater(x, z) || Math.hypot(x - P.home.lot.x, z - P.home.lot.z) < 30 || Math.hypot(x - HIDE.driveIn.x, z - HIDE.driveIn.z) < 40 || Math.hypot(x - HIDE.leanne.x, z - HIDE.leanne.z) < 8 || Math.hypot(x - P.cowichan.x, z - P.cowichan.z) < 48 || places.some(p => Math.hypot(x - p.x, z - p.z) < 16 || Math.hypot(x - p.lot.x, z - p.lot.z) < 18);
  const spot = (near, far) => { const e = pick(EDGES), p = pick(e.pts), a = rnd(0, 7), d = rnd(near, far); return [p.x + Math.cos(a) * d, p.z + Math.sin(a) * d]; };
  const trees = [], stumps = [], homes = [], hills = [], B = P.boneyard;
  for (let n = 0; n < 60000 && trees.length < 9000; n++) { const [x, z] = spot(9, 110); if (roadDist(x, z) < 9 || taken(x, z) || (town(x, z) && Math.random() < .93)) continue; if (Math.hypot(x - B.x, z - B.z) < 130) { if (stumps.length < 700) stumps.push([x, z]); } else trees.push([x, z]); }
  for (let n = 0; n < 6000 && homes.length < 420; n++) { const [p, r] = pick(TOWNS), a = rnd(0, 7), d = rnd(10, r), x = p.x + Math.cos(a) * d, z = p.z + Math.sin(a) * d; if (roadDist(x, z) < 13 || taken(x, z) || homes.some(h => Math.hypot(h[0] - x, h[1] - z) < 11)) continue; homes.push([x, z]); }
  for (let n = 0; n < 3000 && hills.length < 130; n++) { const [x, z] = spot(90, 170); if (roadDist(x, z) < 75 || inWater(x, z) || inWater(x + 50, z) || inWater(x - 50, z) || inWater(x, z + 50) || inWater(x, z - 50) || town(x, z) || Object.values(HIDE).some(h => Math.hypot(h.x - x, h.z - z) < 95)) continue; hills.push([x, z]); }
  const scatter = (geo, mat, list, y, lo, hi, tint) => { const m = new THREE.InstancedMesh(geo, mat, list.length), o = new THREE.Object3D(); list.forEach(([x, z], n) => { const k = rnd(lo, hi); o.position.set(x, y * k + height(x, z), z); o.rotation.y = rnd(0, 6.3); o.scale.setScalar(k); o.updateMatrix(); m.setMatrixAt(n, o.matrix); if (tint) m.setColorAt(n, new THREE.Color(pick(tint))); }); m.frustumCulled = false; scene.add(m); };
  { // firs: a bare trunk under three ragged skirts, dark against the sky
    const sizes = trees.map(() => rnd(.6, 1.35)), o = new THREE.Object3D(), tints = ['#ffffff', '#d8c8e8', '#e8e0c8', '#b8c8c0'].map(c => new THREE.Color(c)), shade = trees.map(() => pick(tints));
    for (const [geo, colour, y] of [[new THREE.CylinderGeometry(.22, .4, 3, 5), '#3a2420', 1.5], [new THREE.ConeGeometry(2.5, 4.6, 7), '#1e3230', 4.2], [new THREE.ConeGeometry(1.9, 4, 7), '#24393a', 6.4], [new THREE.ConeGeometry(1.2, 3.4, 7), '#2c4244', 8.5]]) {
      const m = new THREE.InstancedMesh(geo, lam(colour), trees.length); trees.forEach(([x, z], n) => { const k = sizes[n]; o.position.set(x, y * k + height(x, z), z); o.rotation.y = n * 1.7 + y; o.scale.setScalar(k); o.updateMatrix(); m.setMatrixAt(n, o.matrix); m.setColorAt(n, shade[n]); }); m.frustumCulled = false; scene.add(m); } } scatter(new THREE.CylinderGeometry(.6, .75, .9, 8), lam('#a8804e'), stumps, .45, .6, 1.3);
  scatter(new THREE.BoxGeometry(5, 3.4, 6), lam('#ffffff'), homes, 1.7, .8, 1.2, ['#d8cfc0', '#8aa0b8', '#c89078', '#9a5a48', '#7a8a6a', '#e8dcc0']);
  scatter(new THREE.ConeGeometry(48, 34, 9), lam('#35304e'), hills, 16, .7, 1.4);
  for (const [x, z] of trees) SOLID.add({ x, z, r: .7, tree: true }); for (const [x, z] of homes) SOLID.add({ x, z, r: 3, tree: true });
  for (let k = 0; k < 8; k++) { const [x, z] = spot(10, 15); if (roadDist(x, z) > 8 && !taken(x, z) && Math.hypot(x - B.x, z - B.z) < 400) fire(x, z, .6); } }
// highway signs
for (const [p, text] of [[[250, 455], 'HWY 14  SOOKE ›'], [[1018, 668], 'KEMP LAKE RD'], [[990, 712], 'OTTER POINT RD'], [[1006, 712], '‹ JORDAN RIVER'], [[1735, 408], 'SOOKE ROAD'], [[1812, 60], 'GOLDSTREAM PARK'], [[1800, -150], 'THE MALAHAT'], [[1700, -985], 'DUNCAN ›'], [[2140, 205], 'VICTORIA ›']]) {
  const q = at(p), l = lot(q), k = 9 / 22, g = new THREE.Group(); g.position.set(q.x + (l.x - q.x) * k, height(q.x + (l.x - q.x) * k, q.z + (l.z - q.z) * k), q.z + (l.z - q.z) * k); g.rotation.y = Math.atan2(q.x - l.x, q.z - l.z); scene.add(g); box(g, .3, 3.4, .3, lam('#8a8d90'), 0, 1.7, 0); sign(g, text, '#1f5a3a', '#ffffff', 7, 0, 3.9, .2); }

// ---------------- MarioKart bits: boxes on the road that reload your weapon and give a kick ----------------
const BOXES = [];
{ const mark = canvas(128, 128, g => { g.fillStyle = '#e8a020'; g.fillRect(0, 0, 128, 128); g.fillStyle = '#fff'; g.font = '900 96px system-ui'; g.textAlign = 'center'; g.textBaseline = 'middle'; g.fillText('?', 64, 70); }), mat = new THREE.MeshBasicMaterial({ map: mark, transparent: true, opacity: .9 });
  for (const e of EDGES) for (let i = 35; i < e.pts.length - 15; i += 55) { const p = e.pts[i]; BOXES.push({ x: p.x, z: p.z, back: 0, m: add(new THREE.BoxGeometry(1.3, 1.3, 1.3), mat, p.x, height(p.x, p.z) + 1.2, p.z, scene) }); } }

// a rail between the Malahat and the drop
{ const posts = []; for (const e of EDGES) e.pts.forEach((p, i) => { if (i % 2 || height(p.x, p.z) < 6) return; const q = e.pts[Math.min(i + 1, e.pts.length - 1)], d = Math.hypot(q.x - p.x, q.z - p.z) || 1; let nx = -(q.z - p.z) / d, nz = (q.x - p.x) / d; if (nx < 0) { nx = -nx; nz = -nz; } posts.push([p.x + nx * (HALF + .9), p.z + nz * (HALF + .9), Math.atan2(q.x - p.x, q.z - p.z)]); });
  const m = new THREE.InstancedMesh(new THREE.BoxGeometry(.18, .5, 6.2), lam('#c8ccd0'), posts.length), o = new THREE.Object3D(); posts.forEach(([x, z, a], n) => { o.position.set(x, height(x, z) + .75, z); o.rotation.set(-Math.atan((height(x + Math.sin(a), z + Math.cos(a)) - height(x, z))), a, 0, 'YXZ'); o.updateMatrix(); m.setMatrixAt(n, o.matrix); }); m.frustumCulled = false; scene.add(m); }

// ---------------- traffic: everyone else, keeping to the right on the paved roads ----------------
const TRAFFIC = [];
{ const G = { body: new THREE.BoxGeometry(1.9, .7, 3.8), cab: new THREE.BoxGeometry(1.7, .65, 1.9), axle: new THREE.BoxGeometry(2.1, .55, .6), lamps: new THREE.BoxGeometry(1.5, .18, .06) };
  const paints = ['#d8d8dc', '#2a2c34', '#7a8a9a', '#a83a30', '#2f5f8f', '#e8e0c8', '#3f6a4a'].map(c => lam(c)), glass = lam('#8fb0c4'), tyre = lam('#141414'), head = basic('#fff6c0'), tail = basic('#ff2a1a');
  EDGES.forEach((e, n) => { if (e.gravel || e.quiet) return; const count = Math.max(1, Math.round(e.pts.length * 3 / 110));
    for (let k = 0; k < count; k++) { const g = new THREE.Group(), paint = pick(paints); add(G.body, paint, 0, .75, 0, g); add(G.cab, glass, 0, 1.35, -.25, g); add(G.axle, tyre, 0, .35, 1.2, g); add(G.axle, tyre, 0, .35, -1.2, g); add(G.lamps, head, 0, .85, 1.91, g); add(G.lamps, tail, 0, .85, -1.91, g); scene.add(g);
      TRAFFIC.push({ g, civ: true, e: n, s: (k + .5) / count * (e.pts.length - 1), dir: k % 2 ? 1 : -1, v: 0, top: rnd(12, 18), x: 0, z: 0, head: 0, stun: 0, slow: 0, blind: 0, shield: 0 }); } }); }
function trafficTick(dt) {
  for (const t of TRAFFIC) { let e = EDGES[t.e];
    const blocked = TRAFFIC.some(o => o !== t && o.e === t.e && o.dir === t.dir && (o.s - t.s) * t.dir > 0 && (o.s - t.s) * t.dir < 3.5) || cars().some(c => { const dx = c.x - t.x, dz = c.z - t.z; return dx * dx + dz * dz < 49 && dx * Math.sin(t.head) + dz * Math.cos(t.head) > 3; });
    if (t.stun > 0) { t.stun -= dt; t.v = 0; } else t.v += ((blocked ? 0 : t.top * (t.slow > 0 ? .5 : 1)) - t.v) * Math.min(1, dt * (blocked ? 5 : 1.5));
    t.slow = Math.max(0, t.slow - dt); t.s += t.dir * t.v * dt / 3;
    const end = e.pts.length - 1;
    if (t.s > end || t.s < 0) { const node = t.s > end ? e.b : e.a, ways = EDGES.map((o, n) => ({ o, n })).filter(({ o, n }) => n !== t.e && !o.gravel && !o.quiet && (o.a === node || o.b === node));
      if (ways.length) { const w = pick(ways); t.e = w.n; e = w.o; t.dir = e.a === node ? 1 : -1; t.s = t.dir > 0 ? 0 : e.pts.length - 1; } else { t.s = clamp(t.s, 0, end); t.dir = -t.dir; } }
    const i = Math.min(Math.floor(t.s), e.pts.length - 2), f = t.s - i, a = e.pts[i], b = e.pts[i + 1];
    t.head = Math.atan2((b.x - a.x) * t.dir, (b.z - a.z) * t.dir);
    t.x = a.x + (b.x - a.x) * f - Math.cos(t.head) * HALF * .5; t.z = a.z + (b.z - a.z) * f + Math.sin(t.head) * HALF * .5;
    seat(t.g, t.x, t.z, t.head);
    for (const c of cars()) for (const end2 of [-1, 1]) { const dx = c.x - (t.x + Math.sin(t.head) * end2), dz = c.z - (t.z + Math.cos(t.head) * end2), d = Math.hypot(dx, dz); if (d < 2.1 && d > .001) { c.x += dx / d * (2.1 - d); c.z += dz / d * (2.1 - d); if (c.shield <= 0 && c.tcool <= R.time) { c.tcool = R.time + 1; const headOn = Math.cos(c.head - t.head) < 0; c.v *= headOn ? .15 : .55; if (headOn) c.stun = Math.max(c.stun, .8); c.boost = 0; note(c, headOn ? 'HEAD ON!' : 'WATCH IT!', 1.2); if (!c.foot && Math.abs(c.v) > 6) FOOT.addStar(c, 'CRUNCH!'); JOBS.knock(c); rumble(c.pl, 1, 300); blip(110, .25, 'square', .18); } } } }
}
// stand something on the ground, nose up or down with the slope
function seat(g, x, z, head) { const h = height(x, z); g.position.set(x, h, z); g.rotation.order = 'YXZ'; g.rotation.y = head; g.rotation.x = -Math.atan((height(x + Math.sin(head) * 1.5, z + Math.cos(head) * 1.5) - height(x - Math.sin(head) * 1.5, z - Math.cos(head) * 1.5)) / 3); }

// ---------------- the cars and the players ----------------
const PLAYERS = [], COPS = [];
const SHARK = makeShark({ scene, RINGS, height, HALF, audio: () => AC, cars: () => cars(), note: (...a) => note(...a) });
const FALCON = makeFalcon({ scene, height, audio: () => AC, cars: () => cars(), note: (...a) => note(...a) });
const JOBS = makeMissions({ audio: () => AC, falcon: FALCON, duel: (me, foe) => newDuel(me, foe, () => AC), shark: SHARK, scene, EDGES, P, HALF, height, seat, roadDist, note: (...a) => note(...a), blip, COPS, goHome: k => goHome(k), RINGS, BOXES, jackpot: c => FUN.boom(c.x, c.z, 8), done: (id, c) => { FUN.cheer(); if (id === 'home') { FUN.boom(c.x, c.z, 10); FALCON.fly(c); for (const t of [0, .5, 1, 1.7]) SHARK.bark(t); } } });
const FUN = makeFun({ scene, P, EDGES, HALF, height, inWater, cars: () => cars(), note: (...a) => note(...a), blip, audio: () => AC, shark: SHARK, falcon: FALCON, hold: () => FINALE.ready });
const EGG = makeEggs({ scene, P, height, spots: HIDE, inWater, cars: () => cars(), note: (...a) => note(...a), blip, audio: () => AC, shark: SHARK, boom: FUN.boom, refit: c => refit(c), sign, fire });
const FINALE = makeFinale({ scene, EDGES, P, height, seat, cars: () => cars(), note: (...a) => note(...a), blip, shark: SHARK, falcon: FALCON, boom: FUN.boom, night: d => paint(d),
  start: () => { R.state = 'finale'; EGG.pause(); stage(false); }, done: () => { R.state = 'drive'; paint(dark); stage(true); } });
// clear the stage for the finale: no HUD, no drivers, no patrol cars, nobody standing about with a job
function stage(on) { $('#panes').hidden = !on; for (const c of cars()) c.g.visible = on; for (const k of COPS) k.m.visible = on; for (const g of JOBS.givers) g.ring.visible = g.bang.visible = g.bang.parent.visible = on; if (!on) SHAUNA.m.visible = false; }
const R = { state: 'lobby', time: 0 };
const FOOT = makeOnFoot({ scene, P, EDGES, TRAFFIC, COPS, seat, collide: (c, ox, oz) => collide(c, ox, oz), note: (...a) => note(...a), blip, goHome: k => goHome(k), cars: () => cars() });
const FOLK = makeFolk({ scene, P, EDGES, HALF, height, inWater, roadDist, RINGS, TRAFFIC, COPS, cars: () => cars(), note: (...a) => note(...a), blip, audio: () => AC, addStar: (c, why) => FOOT.addStar(c, why) });
function join(pad) { if (PLAYERS.length >= 4 || PLAYERS.some(p => p.pad === pad)) return; let n = 0; while (PLAYERS.some(p => p.n === n)) n++;
  PLAYERS.push({ n, pad, c: CAST.find(c => !PLAYERS.some(p => p.c === c)), ride: n % RIDES.length, prev: read(pad) || {}, car: null }); PLAYERS.sort((a, b) => a.n - b.n); blip(660); drawScreen(); }
function nextList(c) { c.list = [...ITEMS].sort(() => Math.random() - .5).slice(0, 3).map(it => ({ it, got: false })); c.t = 0; }
function start() { if (!PLAYERS.length) return; const p = P.boneyard;
  PLAYERS.forEach((pl, k) => { const r = RIDES[pl.ride], mods = career(pl.c).mods || {}, col = PAINTS[mods.paint || 0][1] || r.col, g = new THREE.Group(), body = ride(r, col, mods); g.add(body); scene.add(g);
    const who = standee(pl.c, 1.75, body); who.position.set(0, (r.id === 'quad' ? 1.35 : 1.15) + (mods.lift ? .28 : 0), r.id === 'quad' ? -.2 : -.35);
    const road = EDGES.find(e => e.a === 'boneyard').pts, q = road[5 + k * 3], q2 = road[9 + k * 3], head = Math.atan2(q2.x - q.x, q2.z - q.z);
    const car = { c: pl.c, r, pl, g, body, who, col, mods, n: pl.n, x: q.x, z: q.z, head, camHead: head, v: 0, heat: 0, note: 'GO GET THE PARTY STUFF!', noteT: 3, earned: 0, tcool: 0, reload: 3, stun: 0, slow: 0, blind: 0, shield: 0, boost: 0, cam: new THREE.PerspectiveCamera(65, 1, .3, 500), up: id => level(pl.c, id) };
    nextList(car); pl.car = car; g.position.set(car.x, 0, car.z); g.rotation.y = head; car.bubble = add(new THREE.SphereGeometry(2.4, 16, 12), new THREE.MeshBasicMaterial({ color: '#7fd8ff', transparent: true, opacity: .25, depthWrite: false }), 0, 1, 0, g); car.bubble.visible = false; });
  for (const [n, e] of [1, 2, 3, 5, 5].entries()) { const m = ride(RIDES[1], '#e8e8ee'), lights = [-.35, .35].map((x, k) => add(new THREE.BoxGeometry(.55, .22, .35), basic(k ? '#2060ff' : '#ff2020'), x, 1.95, -.2, m)), at0 = Math.floor(EDGES[e].pts.length * (n === 4 ? .75 : .35)), p0 = EDGES[e].pts[at0];
    sign(m, 'RCMP', '#10182c', '#ffffff', 1.3, 0, .8, -1.77).rotation.y = Math.PI; const tag = new THREE.Group(); tag.visible = false; m.add(tag); for (const turn of [0, Math.PI]) { const face = sign(tag, 'CST. SUTHERLAND', '#ffd54a', '#10182c', 3.6, 0, 3.1, 0); face.rotation.y = turn; face.material.side = THREE.FrontSide; } scene.add(m); COPS.push({ tag, m, lights, e, k: at0, stun: 0, dir: 1, x: p0.x, z: p0.z, head: 0, v: 0, target: null, rest: 8 + n, t: 0 }); }
  R.state = 'drive'; R.time = 0; drawScreen(); layout(); }
function quit() { FINALE.reset(); stopDance(); $('#panes').hidden = false; EGG.reset(); FUN.reset(); SHARK.reset(); FALCON.reset(); for (const c of cars()) engineOff(c); FOOT.reset(); stopJam(); DINNER.car = null; DINNER.wait = 0; leave(); SHAUNA.wait = 30; for (const pl of PLAYERS) if (pl.car) { JOBS.clear(pl.car); scene.remove(pl.car.g); pl.car = null; } for (const k of COPS) scene.remove(k.m); COPS.length = 0; for (const q of [...SHOTS, ...DROPS, ...BLASTS]) scene.remove(q.m); SHOTS = []; DROPS = []; BLASTS = []; R.state = 'lobby'; wasNight = false; dark = 0; paint(0); $('#big').hidden = true; drawScreen(); layout(); }
const cars = () => PLAYERS.map(p => p.car).filter(Boolean);
function note(c, s, t = 2) { c.note = s; c.noteT = t; }

function collide(c, ox, oz) { SOLID.near(c.x, c.z, s => { const dx = c.x - s.x, dz = c.z - s.z, min = s.r + 1.3; if (Math.abs(dx) > min || Math.abs(dz) > min) return; const d = Math.hypot(dx, dz); if (d < min && d > .001) { c.x = s.x + dx / d * min; c.z = s.z + dz / d * min; if (Math.abs(c.v) > 8) { rumble(c.pl, .7, 160); blip(90, .15, 'square', .14); JOBS.knock(c); } c.v *= .6; } });
  c.x = clamp(c.x, BOUND.x0, BOUND.x1); c.z = clamp(c.z, BOUND.z0, BOUND.z1);
  if (inWater(c.x, c.z) && roadDist(c.x, c.z) > HALF + 3) { c.x = ox; c.z = oz; if (Math.abs(c.v) > 4) { note(c, 'SPLASH!', 1.5); rumble(c.pl, .8, 250); blip(140, .3, 'sine', .15); } c.v *= -.3; } }
function drive(c, dt, steer, gas, brake) {
  if (c.jam > 0) { // in the studio: parked until the song is over, ○ to head out early
    c.jam -= dt; if (c.ok && c.jam < JAM - 1) { c.jam = 0; c.ok = false; } c.v = 0; c.stun = Math.max(c.stun, .1); c.shield = Math.max(c.shield, .2); if (c.jam <= 0 && !cars().some(o => o.jam > 0)) stopJam(); }
  c.reload = Math.max(0, c.reload - dt); c.shield = Math.max(0, c.shield - dt); c.slow = Math.max(0, c.slow - dt); c.blind = Math.max(0, c.blind - dt);
  if (c.foot) return FOOT.walk(c, dt, steer, gas, brake);
  if (c.stun > 0) { c.stun -= dt; gas = 0; brake = 0; steer = 0; }
  const road = nearRoad(c.x, c.z), off = road.d > HALF + .5 && !Object.values(P).some(p => Math.hypot(c.x - p.x, c.z - p.z) < 14);
  // highways are where you open it up
  const top = c.r.top * (1 + .04 * c.up('engine')) * (off ? .55 + .06 * c.up('tyres') : road.gravel ? 1 : 1.45) * (c.slow > 0 ? .55 : 1) * (1 - clamp((height(c.x + Math.sin(c.head), c.z + Math.cos(c.head)) - height(c.x, c.z)) * (c.v < 0 ? -1 : 1), -.2, .2)) + (c.boost > 0 ? 9 : 0);
  if (gas > .05 && c.v < top) c.v += c.r.acc * (1 + .06 * c.up('engine') + .12 * c.up('turbo')) * gas * dt * (c.v < 0 ? 2 : 1);
  if (brake > .2) c.v -= (c.v > 0 ? 24 * (1 + .25 * c.up('brakes')) : 7) * brake * dt;
  if (c.boost > 0) { c.boost -= dt; c.v = Math.min(top, c.v + 16 * dt); }
  if (c.v > top) c.v -= Math.min(c.v - top, 18 * dt);
  if (gas <= .05 && brake <= .2) c.v -= Math.sign(c.v) * Math.min(Math.abs(c.v), 5 * dt);
  c.v = Math.max(c.v, -8);
  c.head -= steer * c.r.turn * (1 + .06 * c.up('tyres')) * clamp(Math.abs(c.v) / 7, 0, 1) * (c.v < 0 ? -1 : 1) * (1 - clamp((Math.abs(c.v) - 14) / 60, 0, .3)) * dt;
  const ox = c.x, oz = c.z; c.x += Math.sin(c.head) * c.v * dt; c.z += Math.cos(c.head) * c.v * dt; collide(c, ox, oz);
  // gravity: slower going up, faster coming down
  const slope = height(c.x + Math.sin(c.head), c.z + Math.cos(c.head)) - height(c.x, c.z);
  if (Math.abs(c.v) > .5 || gas > .05) c.v -= slope * 9 * dt;
  for (const b of BOXES) if (b.back <= 0 && Math.abs(c.x - b.x) < 2.6 && Math.abs(c.z - b.z) < 2.6) { b.back = 15; c.reload = 0; c.boost = Math.max(c.boost, 1.2 + .5 * c.up('nitro')); note(c, WEAPONS[c.c].name.toUpperCase() + ' LOADED!', 1.2); blip(740, .2); JOBS.box(c); }
}

// ---------------- Banner's Auto Shop: pull in, stop, press ○ ----------------
const atBanners = c => !c.foot && Math.abs(c.v) < 2 && Math.hypot(c.x - P.banners.x, c.z - P.banners.z) < 8;
// put the vehicle together again with whatever has been bought
function refit(c) { const mods = career(c.c).mods || {}, col = PAINTS[mods.paint || 0][1] || c.r.col, old = c.body; c.mods = mods; c.col = col; c.body = ride(c.r, col, mods); c.g.remove(old); c.g.add(c.body); c.body.add(c.who);
  c.who.position.set(0, (c.r.id === 'quad' ? 1.35 : 1.15) + (mods.lift ? .28 : 0), c.r.id === 'quad' ? -.2 : -.35); }
function shopTap(c, tap) { if (tap('u')) c.shop.pick = (c.shop.pick + SHOP - 1) % SHOP; else if (tap('d')) c.shop.pick = (c.shop.pick + 1) % SHOP;
  else if (tap('a')) { if (buy(c.c, c.shop.pick)) { refit(c); blip(880, .25); } else blip(110, .2, 'square'); } else if (tap('b') || tap('start')) { c.shop = null; blip(330, .08); } }

// ---------------- everyone's weapon, same as in the races ----------------
let SHOTS = [], DROPS = [], BLASTS = [];
function hurt(o, fx, by) {
  if (o.shield > 0) return; const k = o.up ? 1 - .2 * o.up('bumper') : 1.6;
  if (fx === 'spin') { o.stun = 1.1 * k; o.v *= .35; } else if (fx === 'slow') { o.slow = 3 * k; o.v *= .5; o.stun = Math.max(o.stun, o.up ? 0 : 2); } else { o.blind = 3 * k; o.slow = 1.2 * k; o.stun = Math.max(o.stun, o.up ? 0 : 2.5); }
  if (o.up) { JOBS.knock(o); note(o, NAME(by.c) + ' GOT YOU!'); rumble(o.pl, 1, 350); note(by, 'GOT ' + NAME(o.c).toUpperCase() + '!'); } else note(by, o.name ? 'GOT ' + o.name.toUpperCase() + '!' : o.civ ? 'OOPS, WRONG CAR!' : 'GOT THE RCMP!'); blip(120, .25, 'square', .14);
  if (o.lights) FOOT.addStar(by, 'YOU HIT THE RCMP!');
}
const victims = c => [...cars().filter(o => o !== c), ...COPS, ...TRAFFIC, ...cars().map(o => o.job && o.job.rival).filter(Boolean), ...(SHAUNA.target ? [SHAUNA] : [])];
function shoot(c) {
  if (c.reload > 0 || c.stun > 0 || c.foot) return; const w = WEAPONS[c.c]; c.reload = 9 * (1 - .18 * c.up('weapon')); note(c, w.call || w.name.toUpperCase() + '!'); blip(420, .15, 'sawtooth', .1);
  const fx = Math.sin(c.head), fz = Math.cos(c.head);
  if (w.kind === 'boost') c.boost = 2.5;
  else if (w.kind === 'shield') c.shield = 6;
  else if (w.kind === 'drop') { const m = dropMesh(w.shape); m.position.set(c.x - fx * 3.4, height(c.x - fx * 3.4, c.z - fz * 3.4), c.z - fz * 3.4); m.rotation.y = c.head; scene.add(m); DROPS.push({ m, by: c, fx: w.fx, t: 25 }); }
  else if (w.kind === 'blast') { for (const o of victims(c)) if (Math.hypot(o.x - c.x, o.z - c.z) < 14) hurt(o, w.fx, c); const m = add(new THREE.RingGeometry(.8, 1, 32), new THREE.MeshBasicMaterial({ color: w.col, side: THREE.DoubleSide, transparent: true }), c.x, height(c.x, c.z) + .6, c.z, scene); m.rotation.x = -Math.PI / 2; BLASTS.push({ m, t: 0 }); }
  else { const m = add(w.shape === 'dice' ? new THREE.BoxGeometry(.7, .7, .7) : new THREE.SphereGeometry(.45, 12, 8), basic(w.col), c.x + fx * 2.2, height(c.x, c.z) + 1, c.z + fz * 2.2, scene); SHOTS.push({ m, by: c, fx: w.fx, head: c.head, v: Math.max(0, c.v) + 30, t: 2.2 }); }
}
function weaponTick(dt) {
  for (let i = SHOTS.length - 1; i >= 0; i--) { const q = SHOTS[i], p = q.m.position; q.t -= dt;
    let best = null, bd = 34; for (const o of victims(q.by)) { const d = Math.hypot(o.x - p.x, o.z - p.z); if (d < bd && Math.abs(wrapA(Math.atan2(o.x - p.x, o.z - p.z) - q.head)) < .6) { bd = d; best = o; } }
    if (best) q.head += clamp(wrapA(Math.atan2(best.x - p.x, best.z - p.z) - q.head), -2.5 * dt, 2.5 * dt);
    p.x += Math.sin(q.head) * q.v * dt; p.z += Math.cos(q.head) * q.v * dt; p.y = height(p.x, p.z) + 1; q.m.rotation.x += dt * 9;
    const hit = victims(q.by).find(o => Math.hypot(o.x - p.x, o.z - p.z) < 2); if (hit) hurt(hit, q.fx, q.by); if (hit || q.t <= 0) { scene.remove(q.m); SHOTS.splice(i, 1); } }
  for (let i = DROPS.length - 1; i >= 0; i--) { const q = DROPS[i], p = q.m.position; q.t -= dt; const hit = victims(q.by).find(o => Math.hypot(o.x - p.x, o.z - p.z) < 2); if (hit) hurt(hit, q.fx, q.by); if (hit || q.t <= 0) { scene.remove(q.m); DROPS.splice(i, 1); } }
  for (let i = BLASTS.length - 1; i >= 0; i--) { const q = BLASTS[i]; q.t += dt; q.m.scale.setScalar(1 + q.t * 26); q.m.material.opacity = 1 - q.t * 2; if (q.t > .5) { scene.remove(q.m); BLASTS.splice(i, 1); } }
}

// where this driver still has to go: the things not yet picked up, or the bonfire once they have them all
const targets = c => { if (c.job) return c.job.go ? [c.job.go] : []; const left = c.list.filter(l => !l.got); return left.length ? left.flatMap(l => l.it.at) : ['boneyard']; };
// the score to beat, on a job's offer card
const bestLine = id => { const b = familyBest(id); if (!b) return ''; return `<br>${starsText(b.stars)} best: ${NAME(b.who)}${b.time && !['duel', 'dance'].includes(id) ? ' in ' + clockText(b.time) : ''}`; };
const nearestTarget = c => (FINALE.ready && !c.job && !FUN.versus ? [{ ...P.boneyard, name: 'GRAND FINALE! Boneyard' }] : FUN.target(c) ? [FUN.target(c)] : c.job ? [JOBS.point(c)] : targets(c).map(id => P[id])).map(p => ({ x: p.x, z: p.z, name: p.name, d: Math.hypot(p.x - c.x, p.z - c.z) })).sort((a, b) => a.d - b.d)[0];
function errands(c, dt) {
  if (c.job) return;
  c.t += dt;
  for (const l of c.list) if (!l.got && l.it.at.some(id => Math.hypot(c.x - P[id].x, c.z - P[id].z) < 5.5)) { l.got = true; note(c, 'GOT THE ' + itemName(l.it, c).toUpperCase() + '!'); blip(990, .2); if (c.list.every(l => l.got)) note(c, 'NOW GET BACK TO THE BONEYARD!', 3); }
  if (c.list.every(l => l.got) && Math.hypot(c.x - P.boneyard.x, c.z - P.boneyard.z) < 6) { const cash = c.list.reduce((s, l) => s + l.it.pay, 0) + Math.max(0, Math.round(300 - c.t)); const k = career(c.c); k.runs = (k.runs || 0) + 1; saveCareer(); pay(c.c, cash); c.earned += cash; note(c, 'PARTY DELIVERED!  +$' + cash, 3); FUN.cheer(); blip(880, .5); rumble(c.pl, .5, 400); nextList(c); }
}

// ---------------- the RCMP: cruise the roads, and come after anyone flying past ----------------
function cruise(k, dt) { let e = EDGES[k.e], next = e.pts[k.k + k.dir];
  if (!next) { const node = k.dir > 0 ? e.b : e.a, ways = EDGES.map((o, n) => ({ o, n })).filter(({ o, n }) => n !== k.e && (o.a === node || o.b === node)), w = ways.length ? pick(ways) : { o: e, n: k.e }; k.e = w.n; e = w.o; k.dir = e.a === node ? 1 : -1; k.k = k.dir > 0 ? 0 : e.pts.length - 1; next = e.pts[k.k + k.dir]; }
  const dx = next.x - k.x, dz = next.z - k.z, d = Math.hypot(dx, dz), step = 13 * dt; k.head += clamp(wrapA(Math.atan2(dx, dz) - k.head), -4 * dt, 4 * dt);
  if (d <= step + .8) k.k += k.dir; if (d > .001) { k.x += dx / d * Math.min(step, d); k.z += dz / d * Math.min(step, d); } }
function goHome(k) { let best = null; EDGES.forEach((e, n) => e.pts.forEach((p, i) => { const d = Math.hypot(p.x - k.x, p.z - k.z); if (!best || d < best.d) best = { d, n, i, p }; })); Object.assign(k, { target: null, rest: 30, e: best.n, k: best.i, x: best.p.x, z: best.p.z, v: 0 }); }
function copTick(dt) {
  for (const k of COPS) { k.rest -= dt; k.lights.forEach((l, n) => l.visible = !k.target || (Math.floor(R.time * 8) + n) % 2 === 0);
    const c = k.target; k.tag.visible = !!(k.hot && k.lead);
    if (k.stun > 0) k.stun -= dt;
    else if (!c) { cruise(k, dt); const sp = k.rest <= 0 && cars().find(c => c.v > 26 && R.time > c.heat && Math.hypot(c.x - k.x, c.z - k.z) < 18 && !COPS.some(o => o.target === c)); if (sp) { k.target = sp; k.t = 0; k.v = sp.v * .6; sp.heat = R.time + 30; FOOT.addStar(sp, 'SPEEDING!'); } }
    else { k.t += dt; k.head += clamp(wrapA(Math.atan2(c.x - k.x, c.z - k.z) - k.head), -3 * dt, 3 * dt); k.v = Math.min(c.r.top * (k.hot ? .82 : 1.05 + .07 * (c.stars || 0)), k.v + 10 * dt); k.x += Math.sin(k.head) * k.v * dt; k.z += Math.cos(k.head) * k.v * dt; SOLID.near(k.x, k.z, s => { if (s.tree) return; const d = Math.hypot(k.x - s.x, k.z - s.z); if (d < s.r + 1.3 && d > .001) { k.x = s.x + (k.x - s.x) / d * (s.r + 1.3); k.z = s.z + (k.z - s.z) / d * (s.r + 1.3); } });
      const d = Math.hypot(c.x - k.x, c.z - k.z);
      if (c.jam > 0 || c.duel || c.dance || c.remember > 0) goHome(k);
      else if (d < 2.8) { pay(c.c, -FINE); c.earned -= FINE; c.v = 0; const lost = c.job ? null : c.list.filter(l => l.got).pop(); if (lost) lost.got = false; note(c, 'BUSTED!  -$' + FINE + (lost ? '  and they took the ' + itemName(lost.it, c).toLowerCase() : ''), 3); blip(160, .5, 'square', .15); rumble(c.pl, 1, 600); JOBS.busted(c); goHome(k); FOOT.clearStars(c); }
      else if (k.hot && d > 70) { k.x = c.x - Math.sin(c.head) * 45; k.z = c.z - Math.cos(c.head) * 45; k.v = c.v * .6; }
      else if (c.stars && !k.hot && d > 90) goHome(k);
      else if (!c.stars && !k.hot && (k.t > 15 || d > 55)) { pay(c.c, ESCAPE); c.earned += ESCAPE; note(c, "YOU LOST 'EM!  +$" + ESCAPE); blip(880, .3); goHome(k); } }
    seat(k.m, k.x, k.z, k.head); }
}

// ---------------- night, and no overnight parking ----------------
// Night comes round every few minutes. Joe's car left standing at Whiffin Spit after dark gets towed.
const DAY = 150, NIGHT = 75, isNight = () => R.time % (DAY + NIGHT) >= DAY;
const DUSK = new THREE.Color('#9a5a74'), DARK = new THREE.Color('#1c2440'), WHITE = new THREE.Color('#ffffff'), NIGHTSKY = new THREE.Color('#3a4478'); let dark = 0, wasNight = false;
const towTruck = ride(RIDES[0], '#f0f0f0'); { for (const turn of [0, Math.PI]) { const face = sign(towTruck, 'SUTHERLAND TOWING', '#ffd54a', '#10182c', 4.4, 0, 3.2, 0); face.rotation.y = turn; face.material.side = THREE.FrontSide; } box(towTruck, .25, .25, 2.6, lam('#e0a020'), 0, 1.9, -2.4).rotation.x = -.5; } towTruck.visible = false; scene.add(towTruck);
function paint(d) { scene.background.copy(DUSK).lerp(DARK, d); scene.fog.color.copy(scene.background); sky.intensity = 1.9 - d * 1.0; sun.intensity = 2.1 - d * 1.8; DOME.material.color.copy(WHITE).lerp(NIGHTSKY, d); }
function nightTick(dt) {
  const night = isNight();
  if (night !== wasNight) { wasNight = night; for (const c of cars()) note(c, night ? (c.c === 'joe' ? "NIGHT! Don't leave it parked at Whiffin Spit" : 'NIGHT FALLS ON SOOKE') : 'MORNING', 3); }
  dark = clamp(dark + (night ? dt : -dt) / 4, 0, 1); paint(dark);
  let coming = null;
  for (const c of cars()) {
    const parked = night && c.c === 'joe' && !c.foot && !c.job && Math.abs(c.v) < 1 && Math.hypot(c.x - P.whiffin.x, c.z - P.whiffin.z) < 40;
    c.parked = parked ? (c.parked || 0) + dt : 0;
    if (c.parked <= 3) continue;
    const left = 10 - c.parked; coming = c;
    if (left > 0) { note(c, 'Constable Sutherland is coming to tow you!  ' + Math.ceil(left), .2); continue; }
    // hauled off to Banner's yard
    const lotSpot = EDGES.find(e => e.b === 'langford' && e.a === 'sooke').pts.reduce((a, p) => Math.hypot(p.x - P.banners.x, p.z - P.banners.z) < Math.hypot(a.x - P.banners.x, a.z - P.banners.z) ? p : a);
    Object.assign(c, { x: lotSpot.x, z: lotSpot.z, v: 0, parked: 0, stun: 3 }); pay(c.c, -TOW); c.earned -= TOW; note(c, 'SUTHERLAND TOWED YOUR CAR!  -$' + TOW + "  Collect it at Banner's", 4); blip(160, .6, 'square', .15); rumble(c.pl, 1, 600); coming = null;
  }
  towTruck.visible = !!coming;
  if (coming) { const k = clamp((coming.parked - 3) / 6, 0, 1), road = EDGES.find(e => e.b === 'spit').pts, i = Math.floor(road.length * .35 + k * road.length * .45), p = road[Math.min(i, road.length - 2)], q = road[Math.min(i + 1, road.length - 1)]; seat(towTruck, p.x, p.z, Math.atan2(q.x - p.x, q.z - p.z)); }
}

// ---------------- Shauna: Joe and Ross's crazy ex, who is not over either of them ----------------
const EX = ['joe', 'ross'], HOLLERS = { joe: ['JOE! YOU NEVER CALLED ME BACK!', 'JOE, WE NEED TO TALK!', 'WHO IS IN THAT TRUCK WITH YOU?!'], ross: ['ROSS! I STILL HAVE YOUR HOODIE!', 'ROSS, WE NEED TO TALK!', 'I SAW YOU AT BUFFY\'S, ROSS!'] };
const herFace = canvas(256, 512, g => { const oval = (x, y, rx, ry, fill) => { g.fillStyle = fill; g.beginPath(); g.ellipse(x, y, rx, ry, 0, 0, 7); g.fill(); };
  for (const [x, y, r] of [[128, 90, 80], [66, 130, 46], [190, 130, 46], [52, 190, 32], [206, 192, 32], [90, 46, 38], [172, 48, 38]]) oval(x, y, r, r, '#b8321a');
  g.fillStyle = '#7a2a9a'; g.beginPath(); g.moveTo(84, 196); g.lineTo(172, 196); g.lineTo(196, 360); g.lineTo(60, 360); g.fill(); g.fillStyle = '#2a3a5a'; g.fillRect(84, 356, 36, 140); g.fillRect(136, 356, 36, 140);
  g.strokeStyle = '#e8b090'; g.lineWidth = 24; g.lineCap = 'round'; g.beginPath(); g.moveTo(92, 222); g.lineTo(32, 250); g.lineTo(38, 164); g.moveTo(164, 222); g.lineTo(224, 250); g.lineTo(218, 164); g.stroke(); oval(38, 156, 18, 18, '#e8b090'); oval(218, 156, 18, 18, '#e8b090');
  oval(128, 132, 52, 62, '#e8b090'); oval(108, 120, 12, 14, '#fff'); oval(148, 120, 12, 14, '#fff'); oval(108, 122, 5, 6, '#111'); oval(148, 122, 5, 6, '#111');
  g.strokeStyle = '#4a1808'; g.lineWidth = 7; g.beginPath(); g.moveTo(88, 96); g.lineTo(120, 108); g.moveTo(168, 96); g.lineTo(136, 108); g.stroke(); oval(128, 162, 20, 17, '#5a1010'); });
const SHAUNA = { name: 'Shauna', x: 0, z: 0, head: 0, v: 0, stun: 0, slow: 0, blind: 0, shield: 0, target: null, t: 0, wait: 30, turn: 0, shout: 0 };
{ const m = ride(RIDES[1], '#e0509a'); const who = new THREE.Mesh(new THREE.PlaneGeometry(1.1, 2.2), new THREE.MeshBasicMaterial({ map: herFace, alphaTest: .5, side: THREE.DoubleSide })); who.position.set(0, 2, -.3); m.add(who);
  for (const turn of [0, Math.PI]) { const face = sign(m, 'SHAUNA', '#e0509a', '#ffffff', 2.4, 0, 3.7, 0); face.rotation.y = turn; face.material.side = THREE.FrontSide; } m.visible = false; scene.add(m); SHAUNA.m = m; SHAUNA.who = who; }
function leave(line) { if (SHAUNA.target && line) note(SHAUNA.target, line, 2.5); SHAUNA.target = null; SHAUNA.wait = 75; SHAUNA.m.visible = false; SHAUNA.x = SHAUNA.z = -9999; }
function exTick(dt) {
  const k = SHAUNA, c = k.target;
  if (DINNER.car) return;
  if (!c) { const men = cars().filter(o => EX.includes(o.c) && !o.job); if (!men.length || (k.wait -= dt) > 0) return; const o = men[k.turn++ % men.length];
    Object.assign(k, { target: o, t: 0, shout: 0, stun: 0, head: o.head, v: o.v * .5, x: o.x - Math.sin(o.head) * 30, z: o.z - Math.cos(o.head) * 30 }); k.m.visible = true; blip(330, .4, 'sawtooth', .14); return; }
  if (!cars().includes(c)) return leave();
  if (k.stun > 0) return leave('SHAUNA: "FINE! I am SO over you!"');
  k.t += dt; k.shout -= dt; if (k.shout <= 0) { k.shout = 3.5; note(c, 'SHAUNA: "' + pick(HOLLERS[c.c]) + '"', 2.2); blip(520, .2, 'square', .12); }
  k.head += clamp(wrapA(Math.atan2(c.x - k.x, c.z - k.z) - k.head), -3 * dt, 3 * dt); k.v = Math.min(c.r.top * (k.slow > 0 ? .4 : .9), k.v + 11 * dt); k.slow = Math.max(0, k.slow - dt); k.x += Math.sin(k.head) * k.v * dt; k.z += Math.cos(k.head) * k.v * dt;
  seat(k.m, k.x, k.z, k.head);
  const d = Math.hypot(c.x - k.x, c.z - k.z);
  if (d < 2.8 && c.shield <= 0) { c.stun = 1.2; c.v *= .3; pay(c.c, -GAS); c.earned -= GAS; rumble(c.pl, 1, 500); leave('SHAUNA CAUGHT YOU!  "You owe me gas money."  -$' + GAS); }
  else if (k.t > 16 || d > 90) leave('You lost Shauna... for now');
}

// ---------------- dinner at Joe's, on the spit: Shauna invites herself, cartoon style ----------------
// Pull up at Joe's table by day and watch. Nobody gets hurt worse than seeing stars.
const DINNER = { car: null, t: 0, wait: 0 };
{ const p = P.whiffin, l = p.lot, ux = (l.x - p.x) / Math.hypot(l.x - p.x, l.z - p.z), uz = (l.z - p.z) / Math.hypot(l.x - p.x, l.z - p.z), g = new THREE.Group(); DINNER.x = p.x + ux * 7.5; DINNER.z = p.z + uz * 7.5; DINNER.ux = ux; DINNER.uz = uz;
  g.position.set(DINNER.x, height(DINNER.x, DINNER.z), DINNER.z); g.rotation.y = Math.atan2(uz, -ux); scene.add(g); const wood = lam('#8a5a30'), white = lam('#f4f4f0');
  DINNER.table = new THREE.Group(); g.add(DINNER.table); box(DINNER.table, 2.6, .18, 1.4, lam('#c8352a'), 0, 1, 0); for (const x of [-1.1, 1.1]) for (const z of [-.5, .5]) box(DINNER.table, .14, 1, .14, wood, x, .5, z); for (const x of [-.7, .7]) add(new THREE.CylinderGeometry(.34, .34, .05, 14), white, x, 1.12, 0, DINNER.table); add(new THREE.CylinderGeometry(.3, .34, .28, 14), lam('#d8a040'), 0, 1.23, 0, DINNER.table);
  for (const turn of [0, Math.PI]) { const face = sign(g, "JOE'S PLACE", '#5a3b24', '#ffe6a0', 3.2, 0, 4.4, -1.4); face.rotation.y = turn; face.material.side = THREE.FrontSide; }
  DINNER.joe = new THREE.Group(); g.add(DINNER.joe); DINNER.joeFace = standee('joe', 2.4, DINNER.joe);
  DINNER.her = new THREE.Mesh(new THREE.PlaneGeometry(1.25, 2.5), new THREE.MeshBasicMaterial({ map: herFace, alphaTest: .5, side: THREE.DoubleSide })); g.add(DINNER.her);
  DINNER.cloud = new THREE.Group(); g.add(DINNER.cloud); for (let n = 0; n < 11; n++) add(new THREE.SphereGeometry(rnd(.5, .95), 9, 7), lam(n % 2 ? '#d8cab0' : '#efe6d2'), rnd(-1.3, 1.3), rnd(.3, 2.2), rnd(-.6, .6), DINNER.cloud);
  DINNER.stars = new THREE.Group(); g.add(DINNER.stars); for (let n = 0; n < 5; n++) add(new THREE.OctahedronGeometry(.22), basic('#ffe020'), Math.cos(n * 1.26) * .9, 0, Math.sin(n * 1.26) * .9, DINNER.stars);
  DINNER.plates = [0, 1, 2, 3].map(() => add(new THREE.CylinderGeometry(.34, .34, .05, 14), white, 0, 0, 0, g));
}
function dinnerPose() { const t = DINNER.car ? DINNER.t : -1, fight = t >= 4.5 && t < 7.5, done = t >= 7.5;
  DINNER.her.visible = t >= 2.2 && !fight; DINNER.her.position.set(done ? 1.7 : 6 - clamp((t - 2.2) / 1.6, 0, 1) * 4, 1.25 + (done ? Math.abs(Math.sin(t * 9)) * .25 : 0), .9);
  DINNER.joe.visible = !fight; DINNER.joe.position.set(done ? -1.8 : -.2, done ? .35 : 0, done ? 1.1 : -1.1); DINNER.joe.rotation.z = done ? 1.45 : 0;
  DINNER.table.rotation.z = done ? .5 : fight ? Math.sin(t * 25) * .3 : 0;
  DINNER.cloud.visible = fight; DINNER.cloud.position.set(0, .2, .2); if (fight) DINNER.cloud.children.forEach((m, n) => m.scale.setScalar(.7 + Math.abs(Math.sin(t * 13 + n)) * .7));
  DINNER.stars.visible = fight || done; DINNER.stars.position.set(done ? -2.6 : 0, done ? 1.6 : 3.1, done ? 1.1 : .2); DINNER.stars.rotation.y = t * 5;
  DINNER.plates.forEach((m, n) => { m.visible = fight; const k = ((t * 1.4 + n * .27) % 1), a = n * 1.7; m.position.set(Math.cos(a) * k * 4, 1.2 + Math.sin(k * Math.PI) * 2.6, Math.sin(a) * k * 2.5 + .3); m.rotation.set(t * 9 + n, 0, t * 7); }); }
const DINNER_LINES = [[0, 'JOE: "Dinner\'s ready!"'], [2.4, 'SHAUNA: "Set another plate, Joe. We need to TALK!"'], [4.5, 'POW!  BONK!  CLANG!'], [7.5, 'SHAUNA: "AND THAT\'S FOR NOT CALLING ME BACK!"']], DINNER_END = 10;
function dinnerTick(dt) {
  DINNER.wait -= dt; const c = DINNER.car;
  if (!c) { if (DINNER.wait > 0 || isNight()) return; const o = cars().find(o => !o.job && Math.abs(o.v) < 2 && Math.hypot(o.x - P.whiffin.x, o.z - P.whiffin.z) < 9); if (!o) return; leave(); DINNER.car = o; DINNER.t = 0; DINNER.line = -1; return; }
  if (!cars().includes(c)) { DINNER.car = null; return; }
  const was = DINNER.t; DINNER.t += dt; c.v = 0; c.stun = Math.max(c.stun, .1);
  const at0 = DINNER_LINES.filter(l => DINNER.t >= l[0]).length - 1; if (at0 !== DINNER.line) { DINNER.line = at0; note(c, DINNER_LINES[at0][1], 3); blip(at0 === 2 ? 110 : 520, .25, 'square', .14); }
  if (fightHit(was, DINNER.t)) { blip(rnd(80, 200), .12, 'square', .16); rumble(c.pl, 1, 160); }
  if (DINNER.t >= DINNER_END) { note(c, c.c === 'joe' ? 'You are seeing stars. Worth it for dinner?' : 'Best not to get involved.', 3); DINNER.car = null; DINNER.wait = 100; SHAUNA.wait = 75; }
}
const fightHit = (a, b) => b >= 4.5 && b < 7.5 && Math.floor(a * 4) !== Math.floor(b * 4);

// ---------------- the map ----------------
// around: a driver to keep in the middle (the little radar). Without one it draws the whole area.
function drawMap(cv, mine, around) { const g = cv.getContext('2d'), W = cv.width, H = cv.height, span = around ? 420 : BOUND.x1 - BOUND.x0, k = W / span;
  const cx = around ? around.x : (BOUND.x0 + BOUND.x1) / 2, cz = around ? around.z : (BOUND.z0 + BOUND.z1) / 2, X = x => W / 2 + (x - cx) * k, Z = z => H / 2 + (z - cz) * k, u = W / 1000 * (around ? 2.6 : 1);
  g.clearRect(0, 0, W, H); g.lineCap = g.lineJoin = 'round';
  const path = (pts, close) => { g.beginPath(); pts.forEach((p, i) => i ? g.lineTo(X(p.x), Z(p.z)) : g.moveTo(X(p.x), Z(p.z))); if (close) g.closePath(); };
  for (const poly of SHORES) { path(poly, true); g.fillStyle = '#2a5a78'; g.fill(); }
  for (const [wide, colour] of [[15, '#000000aa'], [8, null]]) for (const e of EDGES) { path(e.pts); g.lineWidth = wide * u; g.strokeStyle = colour || (e.gravel ? '#c8a878' : '#e8e4dc'); g.stroke(); }
  const need = mine.flatMap(targets), dot = (x, y, r, fill) => { g.beginPath(); g.arc(x, y, r * u, 0, 7); g.fillStyle = fill; g.fill(); };
  for (const id in P) { const p = P[id], hot = need.includes(id); let x = X(p.x), y = Z(p.z);
    // on the radar, somewhere you still need that is off the edge sits on the rim
    if (around && (x < 14 || x > W - 14 || y < 14 || y > H - 14)) { if (!hot) continue; x = clamp(x, 14, W - 14); y = clamp(y, 14, H - 14); }
    if (hot) dot(x, y, (around ? 24 : 17) + Math.sin(R.time * 6) * 4, '#ffd54a'); dot(x, y, around ? 15 : 10, p.col);
    if (!around) { g.font = '900 19px system-ui'; g.textAlign = 'center'; g.textBaseline = 'middle'; g.lineWidth = 5; g.strokeStyle = '#000'; const lx = x + p.lab[0], ly = y + p.lab[1]; g.strokeText(p.name, lx, ly); g.fillStyle = hot ? '#ffd54a' : '#fff'; g.fillText(p.name, lx, ly); } }
  if (mine.some(c => !c.job)) for (const j of JOBS.givers) { const x = X(j.x), y = Z(j.z), r = (around ? 17 : 11) * u; if (x < 0 || x > W || y < 0 || y > H) continue; g.beginPath(); g.moveTo(x, y - r); g.lineTo(x + r, y); g.lineTo(x, y + r); g.lineTo(x - r, y); g.closePath(); g.fillStyle = '#40c8ff'; g.fill(); g.lineWidth = 3 * u; g.strokeStyle = '#000'; g.stroke(); }
  for (const c of mine) if (c.job && c.job.rival) dot(X(c.job.rival.x), Z(c.job.rival.z), around ? 16 : 9, '#111111');
  if (SHAUNA.target) dot(X(SHAUNA.x), Z(SHAUNA.z), around ? 16 : 9, '#e0509a');
  for (const c of COPS) dot(X(c.x), Z(c.z), around ? 14 : 7, c.target && Math.floor(R.time * 8) % 2 ? '#ff3030' : '#3070ff');
  for (const c of cars()) { g.save(); g.translate(X(c.x), Z(c.z)); g.rotate(Math.PI - c.head); g.beginPath(); const s = (around ? 28 : 15) * u; g.moveTo(0, -s); g.lineTo(s * .7, s * .8); g.lineTo(-s * .7, s * .8); g.closePath(); g.fillStyle = c.col; g.fill(); g.lineWidth = 4 * u; g.strokeStyle = '#fff'; g.stroke(); g.restore(); }
  FUN.dots(g, X, Z, u);
  if (!around) { g.font = '700 24px system-ui'; g.textAlign = 'center'; g.fillStyle = '#000c'; g.fillRect(0, 0, W, 42); g.fillStyle = '#ffd54a'; g.fillText('□ (G) race everyone  ·  ✕ (Space) shark tag  ·  gold dots are dog treats', W / 2, 29);
    g.font = '600 15px system-ui'; g.textAlign = 'right'; g.fillStyle = '#d8c8aa'; g.fillText('Traced from © OpenStreetMap contributors', W - 12, H - 12); } }

// ---------------- screens ----------------
// how to get a PlayStation controller talking to this computer; shrinks to one line once the browser sees one
function padHelp() { const n = [...(navigator.getGamepads ? navigator.getGamepads() : [])].filter(Boolean).length;
  if (n) return `<div class="pads ok">✔ ${n} controller${n > 1 ? 's' : ''} connected · press <b>✕</b> to join</div>`;
  return `<div class="pads"><b>🎮 How to connect your PlayStation controller</b>
    <ol><li><b>Easiest:</b> plug it into the computer with its USB cable, then skip to step 3.</li>
    <li><b>Wireless:</b> with the controller off, hold <b>PS</b> + <b>Create</b> (PS5) or <b>PS</b> + <b>Share</b> (PS4) until its light flashes. On the computer open Bluetooth settings (Windows: <i>Settings › Bluetooth &amp; devices › Add device</i>; Mac: <i>System Settings › Bluetooth</i>) and pick <i>DualSense</i> or <i>Wireless Controller</i>.</li>
    <li>Come back here and press <b>✕</b> on the controller. Do the same for each player, up to four.</li></ol>
    <small><b>Also use it on a PS5 or PS4?</b> Wireless pairing here can take it off your console. To get it back, plug it into the console with the USB cable and press <b>PS</b>. A newer updated PS5 controller can remember both: pair this computer with <b>PS</b> + a spare face button (✕ ○ □ △) held until it flashes, instead of PS + Create.</small><br>
    <small>Nothing happens? Click this page once, press ✕ again, or reload. Chrome and Edge work best.</small></div>`; }
for (const ev of ['gamepadconnected', 'gamepaddisconnected']) addEventListener(ev, () => { if (R.state === 'lobby') drawScreen(); });
function drawScreen() { const s = $('#screen'); s.style.display = R.state === 'lobby' || R.state === 'paused' ? 'flex' : 'none';
  if (R.state === 'paused') { s.innerHTML = '<h1>Paused</h1><div class="help"><b>OPTIONS</b> to carry on · <b>○</b> to go back to the start</div>'; return; }
  s.innerHTML = `<h1><img class="logo" src="art/logo.webp" alt="Boneyard Adventures, a Phantom Disturbance game" onerror="this.replaceWith('Boneyard Adventures')"><small>Jordan River to Cowichan Lake: get the party stuff, get it back to the bonfire, don't get caught</small></h1>
    ${padHelp()}
    <div class="slots">${[0, 1, 2, 3].map(n => { const p = PLAYERS.find(p => p.n === n); return p ? `<div class="slot" style="border-color:${RIDES[p.ride].col}"><b>P${n + 1} · <span style="color:#8fe07a">$${career(p.c).cash}</span></b><img src="${ART + p.c}.webp" alt=""><b>◀ ${NAME(p.c)} ▶</b><span>▲ ${RIDES[p.ride].name} ▼</span></div>` : `<div class="slot"><b>P${n + 1}</b><span class="help">Press <b>✕</b><br>to join</span><span></span></div>`; }).join('')}</div>
    <div class="help">Left / right: who you are · Up / down: your ride · <b>OPTIONS</b> start · <b>○</b> leave<br>
    Driving: <b>left stick</b> steer · <b>R2</b> (or ✕) gas · <b>L2</b> brake and reverse · <b>□</b> or <b>R1</b> your weapon · drive through <b>?</b> boxes to reload · <b>△</b> big map · yellow circles on the map are where you need to go<br>
    <b>L1</b> (keyboard <b>E</b>) get out and walk, or borrow any car · cause trouble and you earn <b>★</b> · outrun the RCMP or get a respray at Banner's<br>
    On foot: <b>○</b> chat to people · <b>□</b> (Space) Force push · <b>R1</b> (X) lightsaber<br>
    Stop at <b>Banner's</b> and press <b>○</b> to upgrade your ride · engine sound starts once you click the page or press a key<br>
    D-pad <b>up</b> (keyboard H) horn · D-pad <b>down</b> (R) back on the road if you're stuck · on the <b>△</b> map: <b>□</b> starts a race, <b>✕</b> shark tag<br>
    Find the <b>golden dog treats</b> to unlock horns · finish <b>5</b> jobs, deliveries or games and there's a party at the Boneyard<br>
    Every job earns up to <b>★★★</b>: be quick and don't bump. Press <b>○</b> right after to play it again<br>
    Do <b>every family job</b> to set off the <b>grand finale</b> · five <b>easter eggs</b> are hidden out there<br>
    Money, upgrades and finished jobs <b>save by themselves</b> on this device<br>
    <b>Missions:</b> family members with blue rings have jobs for you · pull in and press <b>○</b><br>
    No controller? <b>Space</b> joins: WASD or arrows, Space weapon, Enter starts, T map.<br><small>Roads traced from © OpenStreetMap contributors · Music: "Sock Hop" by Kevin MacLeod (incompetech.com), CC BY 4.0</small></div><a href="./">← Back to the races</a>`; }
function layout() { renderer.setSize(innerWidth, innerHeight); const hs = R.state === 'lobby' ? [] : cars(), n = hs.length, W = innerWidth, H = innerHeight;
  R.rects = n < 2 ? [[0, 0, W, H]] : n === 2 ? [[0, 0, W / 2, H], [W / 2, 0, W / 2, H]] : [[0, 0, W / 2, H / 2], [W / 2, 0, W / 2, H / 2], [0, H / 2, W / 2, H / 2], [W / 2, H / 2, W / 2, H / 2]];
  $('#panes').innerHTML = hs.map((c, i) => { const [x, y, w, h] = R.rects[i]; return `<div class="pane${w < 800 ? ' small' : ''}" style="left:${x}px;top:${y}px;width:${w}px;height:${h}px"><div class="who"></div><div class="list"></div><div class="way"><span></span><i>▲</i></div><div class="note"></div><div class="offer job"></div><div class="pos"></div><div class="spd"></div><div class="arm"></div><div class="splat"></div><canvas class="radar" width="360" height="360"></canvas><div class="garage"></div><div class="memorial"></div><div class="duel"></div><div class="dance"></div><div class="jam"><img src="artfarm/jam.webp" alt="Jamming at Stef's Art Farm"><p></p></div></div>`; }).join(''); }
addEventListener('resize', layout);

// ---------------- every frame ----------------
const title = new THREE.PerspectiveCamera(60, 1, .3, 500);
function view(cam, [x, y, w, h]) { renderer.setViewport(x, innerHeight - y - h, w, h); renderer.setScissor(x, innerHeight - y - h, w, h); cam.aspect = w / h; cam.fov = cam.aspect < 1 ? 75 : 62; cam.updateProjectionMatrix();
  for (const m of RINGS) { m.rotation.y = Math.atan2(cam.position.x - m.userData.face.position.x, cam.position.z - m.userData.face.position.z); fitted(m); }
  for (const c of cars()) { c.who.rotation.y = wrapA(Math.atan2(cam.position.x - c.x, cam.position.z - c.z) - c.head); fitted(c.who);
    for (const r of c.riders || []) { r.rotation.y = c.who.rotation.y; r.visible = !c.foot; fitted(r); } }
  for (const c of cars()) { const r = c.job && c.job.rival; if (r) { r.who.rotation.y = wrapA(Math.atan2(cam.position.x - r.x, cam.position.z - r.z) - r.head); fitted(r.who); } }
  SHAUNA.who.rotation.y = wrapA(Math.atan2(cam.position.x - SHAUNA.x, cam.position.z - SHAUNA.z) - SHAUNA.head);
  for (const t of TRAFFIC) t.g.visible = Math.abs(t.x - cam.position.x) < 300 && Math.abs(t.z - cam.position.z) < 300;
  DOME.position.copy(cam.position); renderer.render(scene, cam); }
let clock = 0, last = performance.now();
function step(dt) {
  clock += dt;
  if (navigator.getGamepads) for (const g of navigator.getGamepads()) if (g && R.state === 'lobby' && !PLAYERS.some(p => p.pad === g.index) && g.buttons[0] && g.buttons[0].pressed) join(g.index);
  if (keys.Space && R.state === 'lobby') join(-1);
  const input = new Map();
  for (const pl of PLAYERS) { const i = read(pl.pad); if (!i) continue; input.set(pl, i); const was = pl.was || pl.prev; const tap = k => i[k] && !was[k]; pl.was = i;
    if (R.state === 'drive' && pl.car && !pl.car.shop && !pl.car.duel && !pl.car.dance) { if (tap('horn')) FUN.honk(pl.car); if (tap('stuck')) FUN.unstick(pl.car); }
    if (R.state === 'lobby') { if (tap('l') || tap('r')) { let n = CAST.indexOf(pl.c); do n = (n + (tap('r') ? 1 : -1) + CAST.length) % CAST.length; while (PLAYERS.some(p => p !== pl && p.c === CAST[n])); pl.c = CAST[n]; blip(500, .05); drawScreen(); } if (tap('u') || tap('d')) { pl.ride = (pl.ride + (tap('u') ? 1 : RIDES.length - 1)) % RIDES.length; drawScreen(); } if (tap('b')) { location.href = './'; } else if (tap('start')) start(); }
    else if (R.state === 'drive') { if (tap('start')) { R.state = 'paused'; drawScreen(); } else if (tap('y')) { R.state = 'map'; $('#big').hidden = false; } else if (pl.car && pl.car.remember > 0) { if (tap('b') && pl.car.remember < 12) pl.car.remember = 0; } else if (pl.car && (pl.car.duel || pl.car.dance)) pl.car.press = tap('l') ? 'l' : tap('r') ? 'r' : tap('u') ? 'u' : tap('d') && pl.car.dance ? 'd' : pl.car.press; else if (pl.car && pl.car.shop) shopTap(pl.car, tap); else if (tap('b') && pl.car && FINALE.seen && !pl.car.job && Math.hypot(pl.car.x - P.boneyard.x, pl.car.z - P.boneyard.z) < 7) FINALE.begin(); else if (tap('b') && pl.car && atBanners(pl.car)) { pl.car.shop = { pick: 0 }; pl.car.v = 0; blip(660, .1); } else if (tap('b') && pl.car) pl.car.ok = true; else if (pl.car && tap(pl.pad < 0 ? 'next' : 'prev')) FOOT[pl.car.foot ? 'getIn' : 'getOut'](pl.car); }
    else if (R.state === 'finale') { if (FINALE.t > 3 && (tap('b') || tap('start'))) FINALE.end(); }
    else if (R.state === 'map') { for (const k of ['u', 'd', 'l', 'r']) if (tap(k) && pl.car && EGG.code(k, pl.car)) { R.state = 'drive'; $('#big').hidden = true; }
      if (pl.car && (tap('sq') || tap('a'))) { R.state = 'drive'; $('#big').hidden = true; FUN[tap('sq') ? 'race' : 'tag'](pl.car); } else if (tap('y') || tap('b') || tap('start')) { R.state = 'drive'; $('#big').hidden = true; } }
    else if (R.state === 'paused') { if (tap('start')) { R.state = 'drive'; drawScreen(); } else if (tap('b')) quit(); } }
  if (R.state === 'drive') { R.time += dt;
    for (const c of cars()) { let i = input.get(c.pl) || { steer: 0, gas: 0, brake: 0 }; if (c.shop) { i = { steer: 0, gas: 0, brake: 0 }; c.v = 0; c.stun = Math.max(c.stun, .15); } if (c.remember > 0) { c.remember -= dt; i = { steer: 0, gas: 0, brake: 0 }; c.v = 0; c.stun = Math.max(c.stun, .15); c.shield = Math.max(c.shield, .2); } if (c.duel) { i = { steer: 0, gas: 0, brake: 0 }; c.v = 0; c.stun = Math.max(c.stun, .15); c.shield = Math.max(c.shield, .2); const won = duelTick(c.duel, dt, c.press, () => AC); c.press = null; if (won != null) JOBS.duelOver(c, won); } if (c.dance) { i = { steer: 0, gas: 0, brake: 0 }; c.v = 0; c.stun = Math.max(c.stun, .15); c.shield = Math.max(c.shield, .2); const won = danceTick(c.dance, dt, c.press, c.pl); c.press = null; if (won != null) JOBS.danceOver(c, won); } c.gas = i.gas; if (i.fire) shoot(c); drive(c, dt, i.steer, i.gas, i.brake); FOOT.tick(c, dt); FOLK.play(c, dt, i, c.was || {}); c.was = i; if (FUN.versus) c.offer = null; else { errands(c, dt); JOBS.tick(c, dt, c.ok); } c.ok = false; c.noteT -= dt; }
    const all = cars(); for (let a = 0; a < all.length; a++) for (let b = a + 1; b < all.length; b++) { const p = all[a], q = all[b], dx = q.x - p.x, dz = q.z - p.z, d = Math.hypot(dx, dz); if (d < 2.4 && d > .001) { const push = (2.4 - d) / 2; p.x -= dx / d * push; p.z -= dz / d * push; q.x += dx / d * push; q.z += dz / d * push; } }
    weaponTick(dt); trafficTick(dt); copTick(dt); for (const c of all) { seat(c.g, c.x, c.z, c.head); c.body.rotation.y = c.stun > 0 ? c.stun * 11 : 0; c.bubble.visible = c.shield > 0; }
    for (const b of BOXES) b.back -= dt; nightTick(dt); exTick(dt); dinnerTick(dt); FOLK.tick(dt); FUN.tick(dt); EGG.tick(dt); FINALE.check(); }
  if (R.state === 'drive') { SHARK.tick(dt); FALCON.tick(dt); }
  if (R.state === 'finale') { R.time += dt; FINALE.tick(dt); FALCON.tick(dt); FUN.sparks(dt); }
  for (const c of cars()) engineSound(AC, c, R.state === 'drive' && !c.foot && !c.shop && !c.duel && !c.dance && !(c.remember > 0) && !(c.jam > 0));
  for (const g of JOBS.givers) { g.bang.rotation.y = clock * 3; g.bang.position.y = 4.4 + Math.sin(clock * 3) * .3; if (g.m.id === 'dance') { const h = g.bang.parent; h.position.y = height(h.position.x, h.position.z) + Math.abs(Math.sin(clock * 6)) * .6; } }
  for (const b of BOXES) { b.m.visible = b.back <= 0 && R.state !== 'finale'; b.m.rotation.y = clock * 2; }
  const J = P.jordan;
  for (const w of WAVES) { const t = (w.ph + clock * .09) % 1, k = Math.sin(t * Math.PI); w.m.position.set(w.x, -.5 + k * 1.1, J.shore + 44 - t * 42); w.m.scale.set(k, 1, k); }
  for (const s of SURFERS) { s.holder.position.z = s.z + Math.sin(clock * .7 + s.ph) * 9; s.holder.position.y = .5 + Math.sin(clock * 2.2 + s.ph) * .45; }
  dinnerPose();
  for (const f of FLAMES) f.scale.y = .8 + Math.sin(clock * 11 + f.userData.ph) * .25;
}
function draw(dt) {
  renderer.setScissorTest(true); const hs = cars();
  if (R.state === 'finale') { view(FINALE.cam, [0, 0, innerWidth, innerHeight]); return; }
  if (!hs.length) { const p = P.boneyard.lot; title.position.set(p.x + Math.sin(clock * .1) * 34, 14, p.z + Math.cos(clock * .1) * 34); title.lookAt(p.x, 2, p.z); for (const id in P) P[id].ring.visible = false; view(title, [0, 0, innerWidth, innerHeight]); return; }
  const panes = document.querySelectorAll('.pane');
  hs.forEach((c, i) => { c.camHead += wrapA(c.head - c.camHead) * Math.min(1, dt * 5); const back = c.foot ? 5 : 7.5, bx = c.x - Math.sin(c.camHead) * back, bz = c.z - Math.cos(c.camHead) * back, ax = c.x + Math.sin(c.camHead) * 6, az = c.z + Math.cos(c.camHead) * 6; c.cam.position.set(bx, Math.max(height(bx, bz) + 2.2, height(c.x, c.z) + (c.foot ? 2.9 : 3.9)), bz); c.cam.lookAt(ax, height(ax, az) + 1.1, az);
    if (DINNER.car === c) { const h = height(DINNER.x, DINNER.z); c.cam.position.set(DINNER.x - DINNER.ux * 6 - DINNER.uz * 6, h + 3.6, DINNER.z - DINNER.uz * 6 + DINNER.ux * 6); c.cam.lookAt(DINNER.x, h + 1.6, DINNER.z); }
    const need = targets(c); for (const id in P) P[id].ring.visible = need.includes(id); for (const g of JOBS.givers) g.ring.visible = g.bang.visible = !c.job; view(c.cam, R.rects[i]);
    const el = panes[i]; if (!el) return; const t = nearestTarget(c), q = sel => el.querySelector(sel);
    q('.who').textContent = `P${c.pl.n + 1} ${NAME(c.c)} · $${career(c.c).cash}${c.stars ? '  ' + '★'.repeat(c.stars) : ''}`;
    const o = q('.offer'); o.style.display = c.offer && R.state === 'drive' ? 'block' : 'none'; if (c.offer) o.innerHTML = `${NAME(c.offer.who)}: "${c.offer.ask}"<small>${c.offer.title} · $${(career(c.c).jobs || {})[c.offer.id] ? Math.round(c.offer.pay / 2) : c.offer.pay} · press ○ to take the job${c.pl.pad < 0 ? ' (Backspace)' : ''}${bestLine(c.offer.id)}</small>`;
    q('.list').innerHTML = FUN.list(c) || (c.job ? JOBS.list(c) : c.list.map(l => `<div class="${l.got ? 'got' : ''}">${l.got ? '✔' : '○'} ${itemName(l.it, c)} <small>(${l.it.at.map(id => P[id].name).join(' or ')})</small></div>`).join('')) + `<div><small>${FUN.meter()}  ${EGG.meter()}<br>${FINALE.meter()}<br>★ ${starTotal(MISSIONS.map(m => m.id))} of ${MISSIONS.length * 3} stars</small></div>`;
    q('.way span').textContent = t.name + '  ' + Math.round(t.d) + ' m'; q('.way i').style.transform = `rotate(${-wrapA(Math.atan2(t.x - c.x, t.z - c.z) - c.camHead)}rad)`;
    q('.note').textContent = c.noteT > 0 ? c.note : ''; q('.spd').textContent = c.foot ? 'On foot' : Math.round(Math.abs(c.v) * 3.6) + ' km/h'; q('.arm').textContent = WEAPONS[c.c].name + (c.reload > 0 ? '  ' + Math.ceil(c.reload) : '  READY'); q('.arm').style.color = c.reload > 0 ? '#aaa' : '#8fe07a';
    if (c.foot) { const n = FOOT.near(c), kb = c.pl.pad < 0, key = kb ? 'E' : 'L1'; q('.arm').textContent = (FOLK.closest(c, 3.5) ? (kb ? 'Backspace' : '○') + ': chat · ' : '') + (kb ? 'Space' : '□') + ': Force · ' + (kb ? 'X' : 'R1') + ': lightsaber' + (n ? ' · ' + key + (n.p ? ': get back in' : ': borrow car') : ''); q('.arm').style.color = '#8fe07a'; } q('.splat').style.opacity = Math.min(1, c.blind);
    drawMap(q('.radar'), [c], c);
    const shop = q('.garage'), html = c.shop ? `<b>Banner's Auto Shop</b><span>$${career(c.c).cash}</span>${shopRows(c.c, c.shop.pick)}<small>▲ ▼ choose · ○${c.pl.pad < 0 ? ' (Backspace)' : ''} drive off</small>` : atBanners(c) ? `<b>Banner's Auto Shop</b><small>press ○${c.pl.pad < 0 ? ' (Backspace)' : ''} to shop for upgrades</small>` : '';
    shop.style.display = html && R.state === 'drive' ? 'flex' : 'none'; if (shop.innerHTML !== html) shop.innerHTML = html;
    const fight = q('.duel'), bout = c.duel ? duelHtml(c.duel, c.pl.pad < 0) : ''; fight.style.display = bout ? 'flex' : 'none'; if (fight.innerHTML !== bout) fight.innerHTML = bout;
    const floor = q('.dance'), moves = c.dance ? danceHtml(c.dance, c.pl.pad < 0) : ''; floor.style.display = moves ? 'flex' : 'none'; if (floor.dataset.html !== moves) { floor.innerHTML = moves; floor.dataset.html = moves; }
    const still = q('.memorial'), words = c.remember > 0 ? memorialHtml(c.pl.pad < 0) : ''; still.style.display = words ? 'flex' : 'none'; if (still.dataset.on !== String(!!words)) { still.innerHTML = words; still.dataset.on = String(!!words); }
    q('.jam').style.display = c.jam > 0 ? 'flex' : 'none'; if (c.jam > 0) q('.jam p').innerHTML = `Stef: "Welcome to the Art Farm! Grab the sticks and keep the beat."<small>+$${c.jamPay} · press ○ to head out${c.pl.pad < 0 ? ' (Backspace)' : ''}</small>`; });
  if (hs.length === 3) { const [x, y, w, h] = R.rects[3]; renderer.setViewport(x, innerHeight - y - h, w, h); renderer.setScissor(x, innerHeight - y - h, w, h); renderer.setClearColor('#1a1410'); renderer.clear(); }
  if (R.state === 'map') drawMap($('#big'), hs);
}
function frame(now) { const dt = Math.min(.05, (now - last) / 1000); last = now; step(dt); draw(dt); requestAnimationFrame(frame); }
drawScreen(); layout(); requestAnimationFrame(frame);
if (/debug/.test(location.search)) window.DBG = { FOLK, EGG, FINALE, refit, FUN, SHARK, FALCON, FOOT, DINNER, SHAUNA, JOBS, R, PLAYERS, COPS, TRAFFIC, height, P, EDGES, SOLID, BOXES, inWater, roadDist, shoot, step, draw, cars };
