// Boneyard Derby: kart-style racing round the old logging roads, up to four players on one screen
// with PlayStation (or any standard) controllers, computer racers filling the field of six.
import * as THREE from 'three';
import { ART, TRACKS, build, destroy, standee, fitted, lam, add } from './tracks.js';
import { makeCity } from './city.js';
import { WEAPONS, UPGRADES, PRIZE, ERRAND, FINE, ESCAPE, KIDS, DEAL_PRICE, LUCK, GOODS, POP, PAINTS, MODS, SHOP, career, level, saveCareer, buy, pay } from './extras.js';
const CAST = ['stef', 'dylan', 'ross', 'joe', 'leanne', 'ryan', 'kaylee', 'kane', 'cayden', 'quin', 'jamie', 'imogen', 'tawni', 'danni'];
const NAME = c => c[0].toUpperCase() + c.slice(1);
const rnd = (a, b) => a + Math.random() * (b - a), clamp = (v, a, b) => Math.max(a, Math.min(b, v));
const wrapA = a => Math.atan2(Math.sin(a), Math.cos(a));
const $ = s => document.querySelector(s);
const LAPS = 3, FIELD = 6;
const RIDES = [
  { id: 'pickup', name: 'Old Pickup', col: '#b23a2a', top: 25, acc: 12, turn: 1.9 },
  { id: 'beater', name: 'Beater Sedan', col: '#3a6ea8', top: 26.5, acc: 10.5, turn: 2.0 },
  { id: 'wagon', name: 'Wood-side Wagon', col: '#5d7a3a', top: 24.5, acc: 11.5, turn: 2.1 },
  { id: 'quad', name: 'Quad', col: '#e0a020', top: 23.5, acc: 15, turn: 2.45 },
];
const LEVELS = [{ name: 'EASY', pace: .78 }, { name: 'NORMAL', pace: .88 }, { name: 'HARD', pace: .97 }];

// ---------------- sound (a browser only allows it after a click or a key press) ----------------
let AC = null;
function unlock() { if (!AC) AC = new (window.AudioContext || window.webkitAudioContext)(); if (AC.state === 'suspended') AC.resume(); setTimeout(drawScreen, 50); }
addEventListener('pointerdown', unlock); addEventListener('keydown', unlock);
const soundOn = () => AC && AC.state === 'running';
function blip(f, d = .1, type = 'triangle', g = .12) { if (!soundOn()) return; const o = AC.createOscillator(), v = AC.createGain(); o.type = type; o.frequency.value = f; v.gain.setValueAtTime(g, AC.currentTime); v.gain.exponentialRampToValueAtTime(.001, AC.currentTime + d); o.connect(v); v.connect(AC.destination); o.start(); o.stop(AC.currentTime + d); }
function engine(car) { if (!soundOn()) return; if (!car.eng) { const o = AC.createOscillator(), f = AC.createBiquadFilter(), g = AC.createGain(); o.type = 'sawtooth'; f.type = 'lowpass'; f.frequency.value = 420; g.gain.value = 0; o.connect(f); f.connect(g); g.connect(AC.destination); o.start(); car.eng = { o, g }; }
  car.eng.o.frequency.setTargetAtTime(45 + Math.abs(car.v) * 4.2 + car.human.n * 3, AC.currentTime, .06); car.eng.g.gain.setTargetAtTime(R.state === 'race' || R.state === 'count' ? .035 : 0, AC.currentTime, .1); }
function hush() { for (const c of R.cars) if (c.eng) c.eng.g.gain.value = 0; }

// ---------------- the scene and the track ----------------
const renderer = new THREE.WebGLRenderer({ antialias: true }); renderer.setPixelRatio(Math.min(devicePixelRatio, 1.25)); document.body.prepend(renderer.domElement);
const scene = new THREE.Scene(); scene.add(new THREE.HemisphereLight('#ffe8c8', '#5a4632', 2.2)); const sun = new THREE.DirectionalLight('#ffc27a', 1.4); sun.position.set(-8, 6, 3); scene.add(sun);
let T = null, CITY = null, trackIx = 0;
const laps = () => T.def.laps || LAPS;
function setTrack(k) { trackIx = (k + TRACKS.length) % TRACKS.length; if (T) destroy(scene, T); if (CITY) CITY.dispose(); T = build(scene, TRACKS[trackIx].id); CITY = makeCity(scene, T); }
// ---------------- the rides ----------------
function canvas(w, h, draw) { const c = document.createElement('canvas'); c.width = w; c.height = h; draw(c.getContext('2d'), w, h); const t = new THREE.CanvasTexture(c); t.colorSpace = THREE.SRGBColorSpace; return t; }
const TYRE = lam('#161616'), GLASS = lam('#9fc4d8', { transparent: true, opacity: .55 }), CHROME = lam('#c8c8c8'), RUST = lam('#7a4a2a'), LAMP = new THREE.MeshBasicMaterial({ color: '#fff2b0' }), TAIL = new THREE.MeshBasicMaterial({ color: '#ff2a1a' });
function ride(r, col, mods = {}) { const g = new THREE.Group(), lift = mods.lift ? .28 : 0, paint = lam(col), box = (w, h, d, m, x, y, z) => add(new THREE.BoxGeometry(w, h, d), m, x, y + lift, z, g);
  const wheel = (x, z, r0) => { const rad = mods.lift ? r0 * 1.4 : r0; const w = add(new THREE.CylinderGeometry(rad, rad, .34, 14), TYRE, x, rad, z, g); w.rotation.z = Math.PI / 2; add(new THREE.CylinderGeometry(rad * .45, rad * .45, .36, 8), CHROME, 0, 0, 0, w); };
  if (r.id === 'quad') { box(.8, .4, 1.4, paint, 0, .65, 0); box(.5, .2, .7, TYRE, 0, .93, -.15); box(.9, .08, .1, CHROME, 0, 1.25, .5); box(.1, .5, .1, CHROME, 0, 1.0, .5); for (const x of [-.62, .62]) { for (const z of [-.62, .62]) { wheel(x, z, .42); box(.5, .1, .7, paint, x * .95, .9, z); } } }
  else { for (const x of [-.98, .98]) for (const z of [-1.15, 1.15]) wheel(x, z, r.id === 'pickup' ? .48 : .4);
    box(1.85, .55, 3.5, paint, 0, .75, 0); box(1.9, .14, .12, CHROME, 0, .6, 1.8); box(1.9, .14, .12, CHROME, 0, .6, -1.8);
    for (const x of [-.6, .6]) { box(.28, .18, .05, LAMP, x, .86, 1.76); box(.24, .16, .05, TAIL, x * 1.2, .86, -1.76); }
    if (r.id === 'pickup') { box(1.7, .7, .08, GLASS, 0, 1.38, .68); box(1.8, .1, .9, paint, 0, 1.76, .25); for (const x of [-.86, .86]) box(.14, .34, 1.7, paint, x, 1.18, -.9); box(1.85, .34, .12, RUST, 0, 1.18, -1.72); }
    else { box(1.6, .08, .06, CHROME, 0, 1.45, .75); box(1.65, .45, .05, GLASS, 0, 1.22, .76); const back = r.id === 'wagon' ? -1.55 : -.9; for (const x of [-.88, .88]) box(.1, .3, .75 - back, paint, x, 1.16, (.75 + back) / 2); if (r.id === 'wagon') { for (const x of [-.95, .95]) box(.04, .3, 2.6, lam('#9a6a34'), x, .76, -.1); box(1.8, .3, .1, paint, 0, 1.16, -1.62); } else box(1.8, .2, .8, paint, 0, 1.1, -1.3); box(.5, .05, .7, RUST, .45, 1.04, 1.25); } }
  const quad = r.id === 'quad';
  if (mods.flames) for (const sx of [-1, 1]) { const x = sx * (quad ? .41 : .935); [['#ff3a0a', 1.5, .34, 0], ['#ffa01a', 1.1, .24, .006], ['#ffe04a', .7, .14, .012]].forEach(([c, len, h, out]) => { for (let k = 0; k < 3; k++) { const f = add(new THREE.ConeGeometry(h / 2, len * (1 - k * .2), 3), new THREE.MeshBasicMaterial({ color: c }), x + sx * out, (quad ? .65 : .66 + k * .13) + lift, (quad ? .2 : 1.0) - k * .12 - len / 2, g); f.rotation.x = -Math.PI / 2; f.scale.set(.12, 1, .7); } }); }
  if (mods.lamps) { const y = quad ? 1.33 : r.id === 'pickup' ? 1.9 : 1.55, z = quad ? .5 : r.id === 'pickup' ? .55 : .72; box(quad ? .8 : 1.5, .07, .1, TYRE, 0, y, z); for (let k = 0; k < 4; k++) box(quad ? .16 : .26, .2, .14, LAMP, (k - 1.5) * (quad ? .22 : .4), y + .13, z); }
  return g; }
function makeCar(c, rideIx, human, slot, col) {
  const r = RIDES[rideIx], mods = human ? career(c).mods || {} : {}; col = PAINTS[mods.paint || 0][1] || col; const g = new THREE.Group(), body = ride(r, col, mods); g.add(body); scene.add(g);
  const who = standee(c, 1.75, body); who.position.set(0, (r.id === 'quad' ? 1.35 : 1.15) + (mods.lift ? .28 : 0), r.id === 'quad' ? -.2 : -.35);
  const i = (T.N - 6 - Math.floor(slot / 2) * 6) % T.N, p = T.at(i, slot % 2 ? 2.4 : -2.4), head = Math.atan2(T.DIR[i].x, T.DIR[i].z);
  const car = { c, r, human, g, body, who, x: p.x, z: p.z, head, move: head, v: 0, i, prog: i - T.N, lap: 0, up: id => human ? level(c, id) : 0, reload: 4, stun: 0, slow: 0, blind: 0, shield: 0, got: new Set(), tcool: 0, offered: new Set(), offer: null, fx: null, spent: 0, fines: 0, escapes: 0, drift: 0, boost: 0, bounce: 0, bounceV: 0, spin: 0, hole: null, done: 0, rank: slot + 1, col, line: rnd(-2.6, 2.6), skill: rnd(.95, 1.03), wrong: 0 };
  car.bubble = add(new THREE.SphereGeometry(2.4, 16, 12), new THREE.MeshBasicMaterial({ color: '#7fd8ff', transparent: true, opacity: .25, depthWrite: false }), 0, 1, 0, g); car.bubble.visible = false;
  if (human) { car.cam = new THREE.PerspectiveCamera(65, 1, .3, 420); car.camHead = head; }
  place(car); return car; }
function place(c) { c.g.position.set(c.x, c.bounce, c.z); c.g.rotation.y = c.head; c.body.rotation.z = c.spin; c.body.rotation.y = c.stun > 0 ? c.stun * 11 : 0; c.bubble.visible = c.shield > 0; }

// ---------------- controllers ----------------
// buttons: 0 ✕, 1 ○, 3 △, 6 L2, 7 R2, 9 OPTIONS, 12-15 d-pad
const PLAYERS = [];
const keys = {}; addEventListener('keydown', e => { keys[e.code] = true; if (e.code === 'Space' || e.code.startsWith('Arrow')) e.preventDefault(); if (e.code === 'KeyF' && !document.fullscreenElement) document.documentElement.requestFullscreen().catch(() => {}); }); addEventListener('keyup', e => { keys[e.code] = false; }); addEventListener('blur', () => { for (const k in keys) keys[k] = false; });
const dead = v => Math.abs(v) < .12 ? 0 : v;
function read(pad) {
  if (pad < 0) { const k = (...c) => c.some(c => keys[c]) ? 1 : 0, l = k('KeyA', 'ArrowLeft'), r = k('KeyD', 'ArrowRight'), u = k('KeyW', 'ArrowUp'), d = k('KeyS', 'ArrowDown'); return { steer: r - l, gas: u, brake: d, a: k('Space'), b: k('Backspace'), y: k('KeyT'), start: k('Enter'), l, r, u, d, fire: k('Space'), sq: k('KeyG'), prev: k('KeyQ'), next: k('KeyE'), buy: k('KeyB') }; }
  const g = (navigator.getGamepads ? navigator.getGamepads() : [])[pad]; if (!g) return null;
  const v = i => g.buttons[i] ? g.buttons[i].value || +g.buttons[i].pressed : 0, on = i => v(i) > .5 ? 1 : 0, lx = dead(g.axes[0] || 0), ly = dead(g.axes[1] || 0);
  return { steer: clamp(lx + on(15) - on(14), -1, 1), gas: Math.max(v(7), on(0)), brake: v(6), a: on(0), fire: on(2) || on(5), sq: on(2), prev: on(4), next: on(5), buy: on(3), b: on(1), y: on(3), start: on(9), l: on(14) || lx < -.6 ? 1 : 0, r: on(15) || lx > .6 ? 1 : 0, u: on(12) || ly < -.6 ? 1 : 0, d: on(13) || ly > .6 ? 1 : 0 };
}
function rumble(pl, strong, ms) { try { const g = pl && pl.pad >= 0 && navigator.getGamepads()[pl.pad]; if (g && g.vibrationActuator) g.vibrationActuator.playEffect('dual-rumble', { duration: ms, strongMagnitude: strong, weakMagnitude: strong }); } catch (e) {} }

// ---------------- the race ----------------
const R = { state: 'lobby', cars: [], count: 0, time: 0, level: 1, after: 0, bannerT: 0, finished: 0 };
const banner = (s, t = 1.5) => { R.bannerT = t; $('#banner').textContent = s; };
function join(pad) { if (PLAYERS.length >= 4 || PLAYERS.some(p => p.pad === pad)) return; let n = 0; while (PLAYERS.some(p => p.n === n)) n++;
  const c = CAST.find(c => !PLAYERS.some(p => p.c === c)); PLAYERS.push({ n, pad, c, garage: false, pick: 0, ride: n % RIDES.length, prev: read(pad) || {}, note: '', noteT: 0 }); PLAYERS.sort((a, b) => a.n - b.n); blip(660); drawScreen(); }
function nextChar(pl, d) { let i = CAST.indexOf(pl.c); do i = (i + d + CAST.length) % CAST.length; while (PLAYERS.some(p => p !== pl && p.c === CAST[i])); pl.c = CAST[i]; blip(500, .05); drawScreen(); }
function clearCars() { hush(); for (const c of R.cars) { scene.remove(c.g); if (c.eng) c.eng.o.stop(); } R.cars = []; }
function start() { if (!PLAYERS.length) return; clearCars(); clearStuff(); setTrack(trackIx); PLAYERS.forEach(p => p.garage = false);
  const free = CAST.filter(c => !PLAYERS.some(p => p.c === c)).sort(() => Math.random() - .5), bots = FIELD - PLAYERS.length;
  for (let k = 0; k < bots; k++) R.cars.push(makeCar(free[k], k % RIDES.length, null, k, ['#777c84', '#a86a9a', '#2f8f88', '#c9c2ae', '#6a4a8a', '#8a3030'][k]));
  PLAYERS.forEach((pl, k) => R.cars.push(makeCar(pl.c, pl.ride, pl, bots + k, RIDES[pl.ride].col)));
  Object.assign(R, { state: 'count', count: 3.5, time: 0, after: 0, finished: 0 }); makeCops(); drawScreen(); layout(); }
function lobby() { R.state = 'lobby'; clearCars(); clearStuff(); banner('', 0); drawScreen(); layout(); }
function note(car, s, t = 1.2) { if (car.human) { car.human.note = s; car.human.noteT = t; } }

// ---------------- weapons ----------------
let SHOTS = [], DROPS = [], RINGS = [], COPS = [];
function clearStuff() { for (const o of [...SHOTS, ...DROPS, ...RINGS, ...COPS]) scene.remove(o.m); SHOTS = []; DROPS = []; RINGS = []; COPS = []; siren(false); }
function hurt(c, fx, by) {
  if (c.shield > 0 || c.done) return; const k = 1 - .2 * c.up('bumper');
  if (fx === 'spin') { c.stun = 1.1 * k; c.v *= .35; } else if (fx === 'slow') { c.slow = 3 * k; c.v *= .5; } else { c.blind = 3 * k; c.slow = 1.2 * k; }
  c.drift = 0; c.boost = 0; rumble(c.human, 1, 350); note(c, by ? NAME(by.c) + ' GOT YOU!' : 'OUCH!'); if (by) note(by, 'GOT ' + NAME(c.c).toUpperCase() + '!'); blip(120, .25, 'square', .14);
}
function dropMesh(shape) { const g = new THREE.Group();
  if (shape === 'oil') add(new THREE.CircleGeometry(1.7, 18), lam('#0c0c10', { emissive: '#181828' }), 0, .05, 0, g).rotation.x = -Math.PI / 2;
  else if (shape === 'log') add(new THREE.CylinderGeometry(.42, .42, 3.4, 10), lam('#5a3b24'), 0, .42, 0, g).rotation.z = Math.PI / 2;
  else { const fur = lam('#8a5a30'), dark = lam('#3a2414'), box = (w, h, d, m, x, y, z) => add(new THREE.BoxGeometry(w, h, d), m, x, y, z, g); box(.6, .55, 1.2, fur, 0, .65, 0); box(.5, .5, .5, fur, 0, 1.1, .65); box(.26, .2, .25, dark, 0, 1.0, .98); for (const x of [-.2, .2]) { box(.14, .3, .1, dark, x * 1.2, 1.45, .6); for (const z of [-.4, .4]) box(.16, .45, .16, fur, x, .22, z); } box(.12, .5, .12, fur, 0, 1.05, -.65); }
  return g; }
function fire(c) {
  if (c.reload > 0 || c.stun > 0 || c.done) return; const w = WEAPONS[c.c]; c.reload = 9 * (1 - .18 * c.up('weapon')); note(c, w.call || w.name.toUpperCase() + '!'); if (c.human) blip(420, .15, 'sawtooth', .1); if (w.clip && soundOn()) clip(w.clip);
  const fx = Math.sin(c.head), fz = Math.cos(c.head);
  if (w.kind === 'boost') { c.boost = 2.2; }
  else if (w.kind === 'shield') { c.shield = 6; }
  else if (w.kind === 'drop') { const m = dropMesh(w.shape); m.position.set(c.x - fx * 3.4, 0, c.z - fz * 3.4); m.rotation.y = c.head; scene.add(m); DROPS.push({ m, by: c, fx: w.fx, t: 20 }); }
  else if (w.kind === 'blast') { for (const o of R.cars) if (o !== c && Math.hypot(o.x - c.x, o.z - c.z) < 12) hurt(o, w.fx, c); const m = add(new THREE.RingGeometry(.8, 1, 32), new THREE.MeshBasicMaterial({ color: w.col, side: THREE.DoubleSide, transparent: true }), c.x, .6, c.z, scene); m.rotation.x = -Math.PI / 2; RINGS.push({ m, t: 0 }); }
  else { const m = add(w.shape === 'dice' ? new THREE.BoxGeometry(.7, .7, .7) : new THREE.SphereGeometry(.45, 12, 8), new THREE.MeshBasicMaterial({ color: w.col }), c.x + fx * 2.2, 1, c.z + fz * 2.2, scene); SHOTS.push({ m, by: c, fx: w.fx, head: c.head, v: Math.max(0, c.v) + 30, t: 2.2 }); }
}
function weaponTick(dt) {
  for (let i = SHOTS.length - 1; i >= 0; i--) { const q = SHOTS[i], p = q.m.position; q.t -= dt;
    let best = null, bd = 30; for (const o of R.cars) { if (o === q.by || o.done) continue; const d = Math.hypot(o.x - p.x, o.z - p.z); if (d < bd && Math.abs(wrapA(Math.atan2(o.x - p.x, o.z - p.z) - q.head)) < .6) { bd = d; best = o; } } // it leans towards whoever is ahead
    if (best) q.head += clamp(wrapA(Math.atan2(best.x - p.x, best.z - p.z) - q.head), -2.5 * dt, 2.5 * dt);
    p.x += Math.sin(q.head) * q.v * dt; p.z += Math.cos(q.head) * q.v * dt; q.m.rotation.x += dt * 9; q.m.rotation.y += dt * 7;
    const hit = R.cars.find(o => o !== q.by && Math.hypot(o.x - p.x, o.z - p.z) < 1.8);
    if (hit) hurt(hit, q.fx, q.by); if (hit || q.t <= 0) { scene.remove(q.m); SHOTS.splice(i, 1); } }
  for (let i = DROPS.length - 1; i >= 0; i--) { const q = DROPS[i], p = q.m.position; q.t -= dt; const hit = R.cars.find(o => Math.hypot(o.x - p.x, o.z - p.z) < 1.8 && (o !== q.by || q.t < 18)); if (hit) hurt(hit, q.fx, hit === q.by ? null : q.by); if (hit || q.t <= 0) { scene.remove(q.m); DROPS.splice(i, 1); } }
  for (let i = RINGS.length - 1; i >= 0; i--) { const q = RINGS[i]; q.t += dt; q.m.scale.setScalar(1 + q.t * 22); q.m.material.opacity = 1 - q.t * 2; if (q.t > .5) { scene.remove(q.m); RINGS.splice(i, 1); } }
}

// ---------------- the RCMP: speed past one and it comes after you ----------------
const RED = new THREE.MeshBasicMaterial({ color: '#ff2020' }), BLUE = new THREE.MeshBasicMaterial({ color: '#2060ff' });
function makeCops() { for (const i of T.COPS) { const p = T.at(i, T.HALF + 1.6), m = ride(RIDES[1], '#e8e8ee'), sign = canvas(256, 64, g => { g.fillStyle = '#10182c'; g.fillRect(0, 0, 256, 64); g.fillStyle = '#fff'; g.font = '900 46px system-ui'; g.textAlign = 'center'; g.textBaseline = 'middle'; g.fillText('RCMP', 128, 34); });
  for (const sx of [-.94, .94]) { const d = add(new THREE.PlaneGeometry(1.2, .3), new THREE.MeshBasicMaterial({ map: sign }), sx, .8, -.2, m); d.rotation.y = sx > 0 ? Math.PI / 2 : -Math.PI / 2; }
  const back = add(new THREE.PlaneGeometry(.9, .24), new THREE.MeshBasicMaterial({ map: sign }), 0, .8, -1.77, m); back.rotation.y = Math.PI;
  const lights = [-.35, .35].map((x, k) => add(new THREE.BoxGeometry(.55, .22, .35), k ? BLUE : RED, x, 1.95, -.2, m)); scene.add(m);
  const cop = { m, lights, home: i, x: p.x, z: p.z, i, head: Math.atan2(T.DIR[i].x, T.DIR[i].z), target: null, t: 0, rest: 8, v: 0 }; m.position.set(p.x, 0, p.z); m.rotation.y = cop.head; COPS.push(cop); } }
function copTick(dt) {
  for (const k of COPS) {
    k.rest -= dt; const on = !!k.target; k.lights.forEach((l, n) => l.visible = !on || (Math.floor(clock * 8) + n) % 2 === 0);
    if (!k.target) { if (k.rest <= 0) { const c = humans().find(c => !c.done && R.time > 6 && c.v > 20 && !(c.heat > R.time) && Math.hypot(c.x - k.x, c.z - k.z) < 14 && !COPS.some(o => o.target === c)); if (c) { k.target = c; c.heat = R.time + 30; k.t = 0; k.v = c.v * .6; k.i = T.nearest(k.x, k.z, k.i, 40).i; note(c, 'RCMP! GET OUT OF HERE!', 2.5); } } continue; }
    const c = k.target; k.t += dt; const d = Math.hypot(c.x - k.x, c.z - k.z);
    k.i = T.nearest(k.x, k.z, k.i, 8).i; const aim = d < 14 ? { x: c.x, z: c.z } : T.at(k.i + 8, 0);
    k.head += clamp(wrapA(Math.atan2(aim.x - k.x, aim.z - k.z) - k.head), -3 * dt, 3 * dt); k.v = Math.min(c.r.top * .9, k.v + 9 * dt); k.x += Math.sin(k.head) * k.v * dt; k.z += Math.cos(k.head) * k.v * dt;
    if (d < 2.8 && c.shield <= 0) { c.fines++; pay(c.c, -FINE); c.stun = 2.2; c.v = 0; note(c, 'BUSTED!  -$' + FINE, 2.5); blip(160, .5, 'square', .15); rumble(c.human, 1, 600); copHome(k); }
    else if (k.t > 14 || d > 45 || c.done) { c.escapes++; pay(c.c, ESCAPE); note(c, "YOU LOST 'EM!  +$" + ESCAPE, 2); blip(880, .3); copHome(k); }
    else { k.m.position.set(k.x, 0, k.z); k.m.rotation.y = k.head; }
  }
  siren(COPS.some(k => k.target));
}
function copHome(k) { const p = T.at(k.home, T.HALF + 1.6); Object.assign(k, { target: null, rest: 22, x: p.x, z: p.z, i: k.home, v: 0, head: Math.atan2(T.DIR[k.home].x, T.DIR[k.home].z) }); k.m.position.set(p.x, 0, p.z); k.m.rotation.y = k.head; }
let SIREN = null;
function siren(on) { if (!soundOn()) return; if (!SIREN) { if (!on) return; const o = AC.createOscillator(), g = AC.createGain(), l = AC.createOscillator(), a = AC.createGain(); o.type = 'square'; o.frequency.value = 760; l.frequency.value = 1.6; a.gain.value = 190; l.connect(a); a.connect(o.frequency); g.gain.value = 0; o.connect(g); g.connect(AC.destination); o.start(); l.start(); SIREN = g; } SIREN.gain.value = on ? .025 : 0; }
let CLIPS = {};
function clip(id) { (CLIPS[id] || (CLIPS[id] = fetch('../casino-vr/vo/' + id + '.mp3').then(r => r.arrayBuffer()).then(a => AC.decodeAudioData(a)).catch(() => null))).then(b => { if (!b) return; const s = AC.createBufferSource(); s.buffer = b; s.connect(AC.destination); s.start(); }); }

// ---------------- the street: other traffic, red lights, crosswalks ----------------
function ticket(c, amount, why) { if (!c.human || c.done) return; c.fines += amount / FINE; pay(c.c, -amount); note(c, why + '  -$' + amount, 2); blip(200, .3, 'square', .12); }
const STREET = {
  bump(c, q) { if (c.shield > 0 || c.tcool > R.time) return; c.tcool = R.time + 1; const head = q.dir < 0; c.v *= head ? .15 : .55; if (head) c.stun = Math.max(c.stun, .8); c.boost = 0; rumble(c.human, 1, 300); if (c.human) { note(c, head ? 'HEAD ON!' : 'WATCH IT!', 1.2); blip(110, .25, 'square', .18); } },
  red(c) { ticket(c, 25, 'RAN A RED!'); },
  ped(c) { c.v *= .4; ticket(c, 50, 'WATCH THE CROSSWALK!'); },
};

// ---------------- errands: beer, pizza and chips for the party ----------------
function errands() { for (const s of T.STOPS) for (const c of R.cars) if (c.human && !c.done && !c.got.has(s) && Math.hypot(c.x - s.x, c.z - s.z) < 4.5) { c.got.add(s); const kid = KIDS.includes(c.c); note(c, (s.item !== 'beer' ? 'PIZZA + CHIPS!' : kid ? 'POP + CHIPS!' : 'BEER LOADED!') + '  +$' + ERRAND, 2); blip(990, .2); }
  // Barry makes a pitch once per stop: pop for the kids, the rest for grown-ups
  for (const s of T.STOPS) if (s.kind !== 'village') for (const c of R.cars) if (c.human && !c.done && !c.offered.has(s) && Math.hypot(c.x - s.x, c.z - s.z) < 9) { c.offered.add(s); c.offer = { g: KIDS.includes(c.c) ? POP : GOODS[Math.floor(Math.random() * GOODS.length)], t: 6 }; blip(240, .3, 'sine', .15); } }
function deal(c, luck = Math.random()) {
  if (!c.offer || c.done) return; const g = c.offer.g, good = luck < LUCK; c.offer = null; c.spent += g.price || DEAL_PRICE;
  c.fx = { id: g.id, good, t: g.secs }; note(c, good ? g.good : g.bad, 3); rumble(c.human, good ? .4 : 1, 400); blip(good ? 880 : 110, .5, good ? 'triangle' : 'square', .15);
  if (g.id === 'pop' && !good) c.blind = 2;
  if (g.id === 'nitro') { if (good) { c.boost = 3.5; c.reload = 0; } else { c.stun = .9; c.v *= .3; } }
}

function drive(c, dt, steer, gas, brake) {
  c.reload = Math.max(0, c.reload - dt); c.shield = Math.max(0, c.shield - dt); c.slow = Math.max(0, c.slow - dt); c.blind = Math.max(0, c.blind - dt);
  if (c.stun > 0) { c.stun -= dt; gas = 0; brake = 0; steer = 0; }
  if (c.offer && (c.offer.t -= dt) <= 0) c.offer = null;
  if (c.fx && (c.fx.t -= dt) <= 0) c.fx = null;
  const has = (id, good) => c.fx && c.fx.id === id && c.fx.good === good;
  if (has('baggie', false)) steer = clamp(steer + Math.sin(clock * 3.1) * .7, -1, 1);
  if (has('tyres', false) && c.stun <= 0 && Math.abs(c.v) > 3) steer = clamp(steer + .35, -1, 1);
  const pace = has('baggie', true) ? 1.14 : has('pop', true) ? 1.12 : has('baggie', false) || has('nitro', false) ? .72 : 1;
  let inMud = T.MUD.some(m => Math.hypot(c.x - m.x, c.z - m.z) < m.r);
  const near = T.nearest(c.x, c.z, c.i, 14), off = near.d > T.HALF + .3 && !T.STOPS.some(s => Math.hypot(c.x - s.x, c.z - s.z) < 5.5);
  const top = c.r.top * (1 + .04 * c.up('engine')) * (off ? .55 + .06 * c.up('tyres') : 1) * (inMud ? .5 : 1) * (c.slow > 0 ? .55 : 1) * pace + (c.boost > 0 ? 7 : 0);
  if (brake > .2 && c.v > 9 && gas > .2 && Math.abs(steer) > .35) { if (!c.drift) c.driftDir = Math.sign(steer); c.drift += dt; } // hold both and steer to slide round
  else { if (c.drift > .8 && brake <= .2) { c.boost = Math.min(1.4, c.drift * .7); note(c, 'BOOST!'); blip(520, .25, 'sawtooth', .08); } c.drift = 0; }
  if (gas > .05 && c.v < top) c.v += c.r.acc * (1 + .06 * c.up('engine')) * gas * dt * (c.v < 0 ? 2 : 1);
  if (brake > .2 && !c.drift) c.v -= (c.v > 0 ? 24 : 7) * brake * dt;
  if (c.boost > 0) { c.boost -= dt; c.v = Math.min(top, c.v + 14 * dt); }
  if (c.v > top) c.v -= Math.min(c.v - top, 18 * dt);
  if (gas <= .05 && brake <= .2) c.v -= Math.sign(c.v) * Math.min(Math.abs(c.v), 5 * dt);
  c.v = Math.max(c.v, -7);
  const grip = clamp(Math.abs(c.v) / 7, 0, 1) * (c.v < 0 ? -1 : 1);
  c.head -= steer * c.r.turn * (has('baggie', true) || has('tyres', true) ? 1.2 : 1) * (1 + .06 * c.up('tyres')) * (c.drift ? 1.35 : 1) * grip * (1 - clamp((Math.abs(c.v) - 14) / 40, 0, .3)) * dt;
  c.move += wrapA(c.head - c.move) * Math.min(1, dt * (c.drift ? 2.6 : 8)); // on gravel the back end swings out
  c.x += Math.sin(c.move) * c.v * dt; c.z += Math.cos(c.move) * c.v * dt;
  // too far into the slash: you are stopped at the edge of it
  const n2 = T.nearest(c.x, c.z, near.i, 6); if (n2.d > T.EDGE) { const p = T.PTS[n2.i], k = T.EDGE / n2.d; c.x = p.x + (c.x - p.x) * k; c.z = p.z + (c.z - p.z) * k; c.v *= Math.pow(.2, dt); }
  // potholes
  const h = T.HOLES.find(h => Math.hypot(c.x - h.x, c.z - h.z) < h.r + .35);
  if (h && h !== c.hole && Math.abs(c.v) > 6 && c.shield <= 0 && !has('tyres', true)) { c.v *= .62 + .09 * c.up('shocks'); c.bounceV = 3 + Math.abs(c.v) * .1; c.spin = rnd(-.18, .18); c.drift = 0; c.boost = 0; note(c, 'POTHOLE!'); rumble(c.human, .9, 220); if (c.human) blip(90, .18, 'square', .18); }
  c.hole = h || null;
  c.bounceV -= 16 * dt; c.bounce = Math.max(0, c.bounce + c.bounceV * dt); if (c.bounce === 0) c.bounceV = 0; c.spin *= Math.pow(.02, dt);
  // where are you round the lap
  const n3 = T.nearest(c.x, c.z, near.i, 6); let d = n3.i - c.i; if (d > T.N / 2) d -= T.N; if (d < -T.N / 2) d += T.N; c.i = n3.i; c.prog += d;
  c.wrong = c.v > 4 && Math.cos(c.move - Math.atan2(T.DIR[c.i].x, T.DIR[c.i].z)) < -.4 ? c.wrong + dt : 0;
  const lap = Math.floor(c.prog / T.N) + 1;
  if (lap > c.lap && !c.done) { c.lap = lap; if (lap > laps()) { c.done = ++R.finished; if (c.human) { note(c, ordinal(c.done) + ' place!', 99); blip(880, .5); } } else if (lap > 1) { note(c, lap === laps() ? 'LAST LAP!' : 'LAP ' + lap, 2); if (c.human) blip(700, .2); } }
}
function botDrive(c, dt) {
  const look = 9 + Math.round(Math.abs(c.v) * .35); let off = c.line;
  for (const h of T.HOLES) { const ahead = (h.i - c.i + T.N) % T.N; if (ahead > 2 && ahead < 18) { const s = T.side(h.i), o = (h.x - T.PTS[h.i].x) * s.x + (h.z - T.PTS[h.i].z) * s.z; if (Math.abs(o - off) < h.r + 1.2 && c.skill > .97) off = o > 0 ? o - h.r - 1.7 : o + h.r + 1.7; break; } }
  for (const q of CITY.traffic) { const ahead = ((q.s - c.i) % T.N + T.N) % T.N; if (ahead > 1 && ahead < (q.dir > 0 ? 24 : 45) && Math.abs(q.off - off) < 2.8) { off = q.off + (q.off > 0 ? -3.4 : 3.4); break; } }
  const t = T.at(c.i + look, clamp(off, -T.HALF + .8, T.HALF - .8)), want = Math.atan2(t.x - c.x, t.z - c.z), err = wrapA(want - c.head);
  // hang back a little when well ahead of the people, push on when behind
  const lead = R.cars.filter(o => o.human).reduce((m, o) => Math.max(m, o.prog), -1e9), rubber = clamp(1 - (c.prog - lead) / 1500, .9, 1.08);
  const target = c.r.top * LEVELS[R.level].pace * c.skill * rubber * (1 - clamp(Math.abs(err) - .15, 0, .45));
  const red = CITY.redAhead(c.i, 1, 2, 8 + c.v * c.v / 40);
  drive(c, dt, clamp(-err * 2.4, -1, 1), !red && c.v < target ? 1 : 0, red && c.v > .5 ? 1 : c.v > target + 4 ? .6 : 0);
  if (Math.random() < dt * .25) c.line = rnd(-2.8, 2.8);
  if (c.reload <= 0 && !c.done && Math.random() < dt * (.2 + R.level * .2)) { const w = WEAPONS[c.c], near = R.cars.some(o => { if (o === c || o.done) return false; const dx = o.x - c.x, dz = o.z - c.z, d = Math.hypot(dx, dz), ahead = dx * Math.sin(c.head) + dz * Math.cos(c.head); return w.kind === 'blast' ? d < 10 : w.kind === 'drop' ? d < 16 && ahead < 0 : d < 26 && ahead > d * .85; }); if (near || w.kind === 'boost' || w.kind === 'shield') fire(c); }
}
function bumps() { for (let a = 0; a < R.cars.length; a++) for (let b = a + 1; b < R.cars.length; b++) { const p = R.cars[a], q = R.cars[b], dx = q.x - p.x, dz = q.z - p.z, d = Math.hypot(dx, dz); if (d > 2.4 || d < .001) continue;
  const push = (2.4 - d) / 2, nx = dx / d, nz = dz / d; p.x -= nx * push; p.z -= nz * push; q.x += nx * push; q.z += nz * push;
  if (Math.abs(p.v - q.v) > 4) { const m = (p.v + q.v) / 2; p.v += (m - p.v) * .6; q.v += (m - q.v) * .6; rumble(p.human, .6, 120); rumble(q.human, .6, 120); if (p.human || q.human) blip(140, .1, 'square', .1); } } }
function rank() { [...R.cars].sort((a, b) => (a.done || 99) - (b.done || 99) || b.prog - a.prog).forEach((c, k) => c.rank = k + 1); }
const ordinal = n => n + (['st', 'nd', 'rd'][n - 1] || 'th');

// ---------------- screens ----------------
function drawScreen() {
  const s = $('#screen'); s.style.display = R.state === 'race' || R.state === 'count' ? 'none' : 'flex';
  const sound = soundOn() ? '' : '<div class="help" style="color:#ffb347"><b>For sound, click the screen or press a key once.</b></div>';
  if (R.state === 'paused') s.innerHTML = '<h1>Paused</h1><div class="help"><b>OPTIONS</b> to carry on · <b>○</b> to go back to the start</div>' + sound;
  else if (R.state === 'over') s.innerHTML = `<h1>Party time!</h1><div class="help">${T.def.name}</div><table>${[...R.cars].sort((a, b) => a.rank - b.rank).map(c => `<tr><td>${ordinal(c.rank)}</td><td>${c.human ? 'P' + (c.human.n + 1) + ' ' : ''}${NAME(c.c)}</td><td>${WEAPONS[c.c].name}</td><td>${c.human ? (c.won < 0 ? '-$' + -c.won : '+$' + c.won) + (c.deals ? ' (Barry $' + c.deals * DEAL_PRICE + ')' : '') + (c.fines ? ' (fined $' + Math.round(c.fines * FINE) + ')' : '') : ''}</td></tr>`).join('')}</table><div class="help"><b>✕</b> race again · <b>○</b> change racers</div>`;
  else if (R.state === 'lobby') s.innerHTML = `<h1>Boneyard Derby<small>Old logging roads, anything with wheels, and a pallet fire at the end</small></h1>
    <div class="tracks">${TRACKS.map((t, k) => `<div class="${k === trackIx ? 'on' : ''}"><b>${t.name}</b><span>${t.blurb}</span></div>`).join('')}</div>
    <div class="slots">${[0, 1, 2, 3].map(n => { const p = PLAYERS.find(p => p.n === n); return p ? (p.garage ? `<div class="slot auto" style="border-color:#ffd54a"><b>Banner's Auto Shop</b><span>${NAME(p.c)} · <b style="color:#8fe07a">$${career(p.c).cash}</b></span><div class="shop">${UPGRADES.map((u, k) => { const l = level(p.c, u.id); return `<div class="${k === p.pick ? 'on' : ''}">${u.name} ${'★'.repeat(l)}${'☆'.repeat(3 - l)}<em>${l < 3 ? '$' + u.price[l] : 'MAX'}</em></div>`; }).join('')}${MODS.map((m, k) => { const have = (career(p.c).mods || {})[m.id]; return `<div class="${k + UPGRADES.length === p.pick ? 'on' : ''}">${m.id === 'paint' ? 'Paint: ' + PAINTS[have || 0][0] : m.name}<em>${m.id === 'paint' || have === undefined ? '$' + m.price : have ? 'ON' : 'OFF'}</em></div>`; }).join('')}</div><span>${p.pick < UPGRADES.length ? UPGRADES[p.pick].what : 'looks only'} · <b>✕</b> buy</span></div>`
      : `<div class="slot" style="border-color:${RIDES[p.ride].col}"><b>P${n + 1}${p.pad < 0 ? ' (keys)' : ''} · <span style="color:#8fe07a">$${career(p.c).cash}</span></b><img src="${ART + p.c}.webp" alt=""><b>◀ ${NAME(p.c)} ▶</b><span>▲ ${RIDES[p.ride].name} ▼</span><span style="color:#ffd54a">${WEAPONS[p.c].name}</span></div>`) : `<div class="slot"><b>P${n + 1}</b><span class="help">Press <b>✕</b><br>to join</span><span></span></div>`; }).join('')}</div>
    <div class="help"><b>L1 / R1</b> track · Left / right: who you are · Up / down: your ride · <b>□</b> Banner's Auto Shop · <b>△</b> computer racers: <b>${LEVELS[R.level].name}</b> · <b>OPTIONS</b> start<br>
    Racing: <b>left stick</b> steer · <b>R2</b> (or ✕) gas · <b>□</b> or <b>R1</b> weapon · <b>L2</b> brake and reverse · gas + L2 + steer to <b>slide</b>, let go of L2 for a boost · <b>△</b> buy from Barry the Burnout<br>
    No controller? <b>Space</b> joins: WASD or arrows to pick and drive, Space weapon, Q/E track, G auto shop, T level, Enter starts. <b>F</b> full screen.</div>${sound}<a href="../">← Phantom Disturbance Universe</a>`;
}
const humans = () => R.cars.filter(c => c.human).sort((a, b) => a.human.n - b.human.n);
function layout() {
  renderer.setSize(innerWidth, innerHeight); const hs = R.state === 'lobby' ? [] : humans(), n = hs.length, W = innerWidth, H = innerHeight;
  const rects = n < 2 ? [[0, 0, W, H]] : n === 2 ? [[0, 0, W / 2, H], [W / 2, 0, W / 2, H]] : [[0, 0, W / 2, H / 2], [W / 2, 0, W / 2, H / 2], [0, H / 2, W / 2, H / 2], [W / 2, H / 2, W / 2, H / 2]];
  R.rects = rects; $('#panes').innerHTML = hs.map((p, i) => { const [x, y, w, h] = rects[i]; return `<div class="pane" style="left:${x}px;top:${y}px;width:${w}px;height:${h}px"><div class="who"></div><div class="lap"></div><div class="note"></div><div class="pos"></div><div class="spd"></div><div class="arm"></div><div class="splat"></div><div class="offer"></div><div class="woozy"></div></div>`; }).join('');
  const map = $('#map'); map.hidden = R.state === 'lobby'; map.style.top = n > 2 ? `calc(50% - ${map.offsetWidth / 2}px)` : '6px'; if (n === 3) { const [x, y, w, h] = rects[3]; Object.assign(map.style, { left: x + w / 2 + 'px', top: y + h / 2 - map.offsetWidth / 2 + 'px' }); } else map.style.left = '50%';
}
addEventListener('resize', layout);
function drawMap() { const box = T.box, PTS = T.PTS, g = $('#map').getContext('2d'), k = 210 / Math.max(box.x1 - box.x0, box.z1 - box.z0), X = x => 120 + (x - (box.x0 + box.x1) / 2) * k, Z = z => 120 + (z - (box.z0 + box.z1) / 2) * k;
  g.clearRect(0, 0, 240, 240); g.lineJoin = 'round'; g.beginPath(); PTS.forEach((p, i) => i ? g.lineTo(X(p.x), Z(p.z)) : g.moveTo(X(p.x), Z(p.z))); g.closePath(); g.lineWidth = 14; g.strokeStyle = '#1a1410cc'; g.stroke(); g.lineWidth = 6; g.strokeStyle = '#d8c8aa'; g.stroke();
  for (const c of R.cars) { g.beginPath(); g.arc(X(c.x), Z(c.z), c.human ? 8 : 5, 0, 7); g.fillStyle = c.col; g.fill(); if (c.human) { g.lineWidth = 3; g.strokeStyle = '#fff'; g.stroke(); g.fillStyle = '#fff'; g.font = '900 11px system-ui'; g.textAlign = 'center'; g.textBaseline = 'middle'; g.fillText(c.human.n + 1, X(c.x), Z(c.z)); } }
  for (const l of CITY.lights) { const p = PTS[l.i]; g.fillStyle = l.state === 'red' ? '#ff4030' : l.state === 'amber' ? '#ffb020' : '#30e060'; g.fillRect(X(p.x) - 3, Z(p.z) - 3, 6, 6); }
  for (const s of T.STOPS) { g.fillStyle = '#ffd54a'; g.fillRect(X(s.x) - 5, Z(s.z) - 5, 10, 10); }
  for (const k of COPS) { g.beginPath(); g.arc(X(k.x), Z(k.z), 6, 0, 7); g.fillStyle = k.target && Math.floor(clock * 8) % 2 ? '#ff3030' : '#3070ff'; g.fill(); } }

// ---------------- every frame ----------------
const title = new THREE.PerspectiveCamera(60, 1, .3, 420);
function view(cam, [x, y, w, h]) {
  renderer.setViewport(x, innerHeight - y - h, w, h); renderer.setScissor(x, innerHeight - y - h, w, h);
  cam.aspect = w / h; cam.fov = cam.aspect < 1 ? 75 : 62; cam.updateProjectionMatrix();
  for (const g of T.GUESTS) g.m.rotation.y = Math.atan2(cam.position.x - g.m.position.x, cam.position.z - g.m.position.z);
  for (const c of R.cars) { c.who.rotation.y = wrapA(Math.atan2(cam.position.x - c.x, cam.position.z - c.z) - c.head); }
  renderer.render(scene, cam);
}
let last = performance.now(), clock = 0;
function step(dt) {
  clock += dt;
  if (navigator.getGamepads) for (const g of navigator.getGamepads()) if (g && !PLAYERS.some(p => p.pad === g.index) && g.buttons[0] && g.buttons[0].pressed && R.state === 'lobby') join(g.index);
  if (keys.Space && R.state === 'lobby') join(-1);
  const input = new Map();
  for (const pl of PLAYERS) { const i = read(pl.pad); if (!i) { if (R.state === 'race') { R.state = 'paused'; hush(); drawScreen(); } continue; } input.set(pl, i);
    const hit = k => i[k] && !pl.prev[k];
    if (R.state === 'lobby' && hit('sq')) { pl.garage = !pl.garage; pl.pick = 0; blip(330, .08); drawScreen(); }
    else if (R.state === 'lobby' && pl.garage) { if (hit('u')) { pl.pick = (pl.pick + SHOP - 1) % SHOP; drawScreen(); } if (hit('d')) { pl.pick = (pl.pick + 1) % SHOP; drawScreen(); } if (hit('a')) { if (buy(pl.c, pl.pick)) blip(880, .25); else blip(110, .2, 'square'); drawScreen(); } if (hit('b')) { pl.garage = false; drawScreen(); } else if (hit('start')) start(); }
    else if (R.state === 'lobby') { if (hit('prev') || hit('next')) { setTrack(trackIx + (hit('next') ? 1 : -1)); blip(550, .08); drawScreen(); } if (hit('l')) nextChar(pl, -1); if (hit('r')) nextChar(pl, 1); if (hit('u') || hit('d')) { pl.ride = (pl.ride + (hit('u') ? 1 : RIDES.length - 1)) % RIDES.length; blip(440, .05); drawScreen(); } if (hit('y')) { R.level = (R.level + 1) % 3; drawScreen(); } if (hit('b')) { PLAYERS.splice(PLAYERS.indexOf(pl), 1); drawScreen(); } else if (hit('start')) start(); }
    else if (R.state === 'race' || R.state === 'count') { if (hit('start')) { R.was = R.state; R.state = 'paused'; hush(); drawScreen(); } }
    else if (R.state === 'paused') { if (hit('start')) { R.state = R.was || 'race'; drawScreen(); } else if (hit('b')) lobby(); }
    else if (R.state === 'over' && R.after > 1) { if (hit('a') || hit('start')) start(); else if (hit('b')) lobby(); }
    pl.prev = i; }
  if (R.state === 'count') { const was = Math.ceil(R.count); R.count -= dt; const now = Math.ceil(R.count); if (R.count <= 0) { R.state = 'race'; banner('GO!', 1); blip(880, .5); } else if (now !== was && now <= 3) { banner(String(now), 1); blip(440, .2); } }
  if (R.state === 'race' || R.state === 'over') { R.time += dt;
    for (const c of R.cars) { if (c.done) botDrive(c, dt); else if (c.human) { const i = input.get(c.human) || { steer: 0, gas: 0, brake: 0 }; if (i.fire) fire(c); if (i.buy) deal(c); drive(c, dt, i.steer, i.gas, i.brake); } else botDrive(c, dt); }
    weaponTick(dt); copTick(dt); errands(); CITY.tick(dt, R.cars, STREET);
    bumps(); rank(); for (const c of R.cars) place(c);
    // the race ends once every person is home (or a minute after the first of them)
    if (R.state === 'race') { const hs = humans(), done = hs.filter(c => c.done); if (done.length) R.after += dt; if (done.length === hs.length || R.after > 60) { R.state = 'over'; R.after = 0; siren(false);
      for (const c of hs) { const k = career(c.c); c.won = (c.done ? PRIZE[c.rank - 1] : 50) + (c.done ? c.got.size * ERRAND : 0) - c.spent; k.races++; if (c.rank === 1) k.wins++; pay(c.c, c.won); } setTimeout(() => { if (R.state === 'over') drawScreen(); }, 1200); } }
    else R.after += dt; }
  for (const c of R.cars) if (c.human) engine(c);
  for (const s of T.STOPS) { s.icon.rotation.y = clock * 2; s.icon.position.y = 1.6 + Math.sin(clock * 3) * .2; }
  for (const f of T.FLAMES) { f.scale.y = .8 + Math.sin(clock * 11 + f.userData.ph) * .25 + Math.sin(clock * 23 + f.userData.ph * 2) * .1; f.position.y = 1 + f.scale.y * .9; }
  for (const g of T.GUESTS) { fitted(g.m); g.m.position.y = .9 + Math.abs(Math.sin(clock * 3 + g.ph)) * .08; if (g.scrap) { const k = Math.sin(clock * 6); g.m.position.x = g.x + g.scrap * Math.max(0, k) * .28; g.m.rotation.z = -g.scrap * Math.max(0, -k) * .3; } }
  for (const c of R.cars) fitted(c.who);
  if (R.bannerT > 0) { R.bannerT -= dt; if (R.bannerT <= 0) $('#banner').textContent = ''; }
}
function draw(dt) {
  renderer.setScissorTest(true);
  const hs = humans();
  if (R.state === 'lobby' || !hs.length) { const c = T.STOPS[0] ? T.STOPS[0].building : T.at(14, -12); title.position.set(c.x + Math.sin(clock * .1) * 22, 9, c.z + Math.cos(clock * .1) * 22); title.lookAt(c.x, 2, c.z); view(title, [0, 0, innerWidth, innerHeight]); return; }
  const panes = document.querySelectorAll('.pane');
  hs.forEach((c, i) => { c.camHead += wrapA(c.move - c.camHead) * Math.min(1, dt * 5); if (c.v < 1) c.camHead += wrapA(c.head - c.camHead) * Math.min(1, dt * 5);
    c.cam.position.set(c.x - Math.sin(c.camHead) * 7.5, 3.9, c.z - Math.cos(c.camHead) * 7.5); c.cam.lookAt(c.x + Math.sin(c.camHead) * 6, 1.1, c.z + Math.cos(c.camHead) * 6); view(c.cam, R.rects[i]);
    const el = panes[i]; if (!el) return; const pl = c.human; pl.noteT -= dt;
    el.children[0].textContent = `P${pl.n + 1} ${NAME(c.c)}`; el.children[1].textContent = `LAP ${clamp(c.lap, 1, laps())}/${laps()}`; el.children[2].textContent = c.wrong > 1 ? 'WRONG WAY!' : pl.noteT > 0 ? pl.note : ''; el.children[3].textContent = ordinal(c.done || c.rank); el.children[4].textContent = Math.round(Math.abs(c.v) * 3.6) + ' km/h'; el.children[5].textContent = WEAPONS[c.c].name + (c.reload > 0 ? '  ' + Math.ceil(c.reload) : '  READY'); el.children[5].style.color = c.reload > 0 ? '#aaa' : '#8fe07a'; el.children[6].style.opacity = Math.min(1, c.blind);
    el.children[7].style.display = c.offer ? 'block' : 'none'; if (c.offer) el.children[7].innerHTML = `<small>Barry the Burnout:</small><br>"${c.offer.g.name.replace(/"/g, '')}, $${c.offer.g.price || DEAL_PRICE}?"<br><small><b>△</b> buy &nbsp; or drive on</small>`;
    el.children[8].style.opacity = c.fx && c.fx.id === 'baggie' && !c.fx.good ? .55 + Math.sin(clock * 4) * .25 : 0; });
  if (hs.length === 3) { const [x, y, w, h] = R.rects[3]; renderer.setViewport(x, innerHeight - y - h, w, h); renderer.setScissor(x, innerHeight - y - h, w, h); renderer.setClearColor('#1a1410'); renderer.clear(); }
  drawMap();
}
function frame(now) { const dt = Math.min(.05, (now - last) / 1000); last = now; step(dt); draw(dt); requestAnimationFrame(frame); }
setTrack(0); drawScreen(); layout(); requestAnimationFrame(frame);
if (/debug/.test(location.search)) window.DBG = { R, PLAYERS, get CITY() { return CITY; }, step, draw, start, wrapA, setTrack, fire, deal, TRACKS, get T() { return T; }, get COPS() { return COPS; }, at: (i, o) => T.at(i, o) };
