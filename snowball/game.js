// Snowball Fight, couch edition: up to four players on one screen with PlayStation (or any standard) controllers,
// computer players fill the two teams of three. First team to two rounds wins.
import * as THREE from 'three';

const ART = '../casino-vr/img/', VO = '../casino-vr/vo/';
const CAST = ['stef', 'dylan', 'ross', 'joe', 'leanne', 'ryan', 'kaylee', 'kane', 'cayden', 'quin', 'jamie', 'imogen', 'tawni', 'danni'];
const NAME = c => c[0].toUpperCase() + c.slice(1);
const hOf = c => ({ kaylee: 1.3, kane: 1.3, cayden: 1.55, quin: 1.65 })[c] || 1.8;
const rnd = (a, b) => a + Math.random() * (b - a), clamp = (v, a, b) => Math.max(a, Math.min(b, v)), pick = a => a[Math.floor(Math.random() * a.length)];
const $ = s => document.querySelector(s);
const G = 9.8, ELEV = .34, V0 = 6.5, V1 = 17, HEARTS = 3;
const LEVELS = [{ name: 'EASY', err: .2, wait: 1.5 }, { name: 'NORMAL', err: .11, wait: 1 }, { name: 'HARD', err: .055, wait: .7 }];

// ---------------- sound (a browser only allows it after a click or a key press) ----------------
let AC = null; const BUF = {};
function unlock() { if (!AC) AC = new (window.AudioContext || window.webkitAudioContext)(); if (AC.state === 'suspended') AC.resume(); drawScreen(); }
addEventListener('pointerdown', unlock); addEventListener('keydown', unlock);
const soundOn = () => AC && AC.state === 'running';
function clip(id) { if (!soundOn()) return; (BUF[id] || (BUF[id] = fetch(VO + id + '.mp3').then(r => r.arrayBuffer()).then(a => AC.decodeAudioData(a)).catch(() => null))).then(b => { if (!b) return; const s = AC.createBufferSource(); s.buffer = b; s.connect(AC.destination); s.start(); }); }
let spoke = 0;
function say(c, k, now) { const t = performance.now(); if (!now && t < spoke) return; spoke = t + 2200; clip('sn_' + c + '_' + k); }
function blip(f, d = .08, type = 'triangle', g = .12) { if (!soundOn()) return; const o = AC.createOscillator(), v = AC.createGain(); o.type = type; o.frequency.value = f; v.gain.setValueAtTime(g, AC.currentTime); v.gain.exponentialRampToValueAtTime(.001, AC.currentTime + d); o.connect(v); v.connect(AC.destination); o.start(); o.stop(AC.currentTime + d); }

// ---------------- the yard ----------------
const renderer = new THREE.WebGLRenderer({ antialias: true }); renderer.setPixelRatio(Math.min(devicePixelRatio, 1.25)); document.body.prepend(renderer.domElement);
const scene = new THREE.Scene(); scene.background = new THREE.Color('#a9cbea'); scene.fog = new THREE.Fog('#a9cbea', 28, 70);
scene.add(new THREE.HemisphereLight('#ffffff', '#7f9ac0', 2.1)); const sun = new THREE.DirectionalLight('#fff4e0', 1); sun.position.set(5, 10, 4); scene.add(sun);
const lam = (color, o = {}) => new THREE.MeshLambertMaterial(Object.assign({ color }, o));
const SNOW = lam('#ffffff', { emissive: '#4a5a70' }), SNOW2 = lam('#dcebfa', { emissive: '#384a68' }), BARK = lam('#5a3b24'), PINE = lam('#1f4a34'), WOOD = lam('#8a5a30');
const add = (geo, mat, x, y, z, parent = scene) => { const m = new THREE.Mesh(geo, mat); m.position.set(x, y, z); parent.add(m); return m; };
add(new THREE.CircleGeometry(45, 48), lam('#eef5fd', { emissive: '#56657c' }), 0, 0, 0).rotation.x = -Math.PI / 2;
add(new THREE.PlaneGeometry(17, .12), lam('#8fb4e0'), 0, .005, 0).rotation.x = -Math.PI / 2;
for (let i = 0; i < 50; i++) { const a = i / 50 * Math.PI * 2, r = rnd(17, 26), t = new THREE.Group(); t.position.set(Math.cos(a) * r * .8, 0, Math.sin(a) * r); t.scale.setScalar(rnd(.9, 1.7)); scene.add(t);
  add(new THREE.CylinderGeometry(.16, .22, 1, 7), BARK, 0, .5, 0, t); for (let k = 0; k < 3; k++) add(new THREE.ConeGeometry(1.2 - k * .26, 1.9 - k * .4, 8), PINE, 0, 1.6 + k * .85, 0, t); }
for (const [x, z] of [[-9.6, -5], [9.6, 4], [-9.4, 8], [9.5, -9]]) { for (const [r, y] of [[.55, .5], [.4, 1.25], [.27, 1.8]]) add(new THREE.SphereGeometry(r, 14, 10), SNOW, x, y, z); }
const COVERS = []; // { x, z, hw, hd, h }
function cover(x, z, w, h, mat) { COVERS.push({ x, z, hw: w / 2, hd: .28, h }); const n = Math.round(w / .42), rows = Math.round(h / .29);
  for (let r = 0; r < rows; r++) for (let i = 0; i < n; i++) add(new THREE.BoxGeometry(w / n - .015, h / rows - .012, .55), (r + i) % 2 ? mat : (mat === SNOW ? SNOW2 : BARK), x - w / 2 + (i + .5) * w / n, (r + .5) * h / rows, z); }
for (const s of [1, -1]) { cover(0, 6.8 * s, 1.9, 1.16, SNOW); cover(-4.3, 5.4 * s, 1.7, 1.16, SNOW); cover(4.3, 5.4 * s, 1.7, 1.16, SNOW); cover(-2.2, 2.6 * s, 1.7, 1.1, WOOD); cover(2.8, 2.2 * s, 1.3, 1.1, SNOW); }
const inCover = p => COVERS.some(c => Math.abs(p.x - c.x) < c.hw + .07 && Math.abs(p.z - c.z) < c.hd + .07 && p.y < c.h + .05);

// ---------------- people ----------------
const loader = new THREE.TextureLoader(), TEX = {};
const tex = c => TEX[c] || (TEX[c] = loader.load(ART + c + '.webp', t => { t.colorSpace = THREE.SRGBColorSpace; }));
function label(text, col) { const c = document.createElement('canvas'); c.width = 256; c.height = 96; const t = new THREE.CanvasTexture(c); t.colorSpace = THREE.SRGBColorSpace;
  const sp = new THREE.Sprite(new THREE.SpriteMaterial({ map: t, transparent: true, depthWrite: false })); sp.scale.set(1.05, .39, 1); scene.add(sp);
  sp.userData.draw = hearts => { const g = c.getContext('2d'); g.clearRect(0, 0, 256, 96); g.textAlign = 'center'; g.textBaseline = 'middle'; g.lineWidth = 8; g.strokeStyle = '#10182c';
    for (const [s, y, f] of [[text, 28, col], [hearts, 70, '#ff5566']]) { g.font = '900 38px system-ui,sans-serif'; g.strokeText(s, 128, y); g.fillStyle = f; g.fillText(s, 128, y); } t.needsUpdate = true; };
  return sp; }
function person(c, team, spot, human) {
  const mesh = new THREE.Mesh(new THREE.PlaneGeometry(1, 1), new THREE.MeshBasicMaterial({ map: tex(c), alphaTest: .5, side: THREE.DoubleSide })), grp = new THREE.Group(); grp.add(mesh); scene.add(grp);
  const shadow = add(new THREE.CircleGeometry(.38, 20), new THREE.MeshBasicMaterial({ color: team ? '#d8484a' : '#3a7fe0', transparent: true, opacity: .5 }), 0, .012, 0, grp); shadow.rotation.x = -Math.PI / 2;
  const x = [0, -4.3, 4.3][spot], z = (spot ? 6.3 : 7.8) * (team ? -1 : 1);
  const p = { c, team, human, h: hOf(c), x, z, hp: HEARTS, duck: 0, charge: -1, yaw: 0, cool: 0, flinch: 0, hits: 0, mesh, grp, shadow, tag: label(human ? 'P' + (human.n + 1) + ' ' + NAME(c) : NAME(c), team ? '#ff9a9a' : '#9ad4ff'), st: 'go', t: 0, gx: x, gz: z };
  p.tag.userData.draw('♥'.repeat(p.hp));
  if (human) { p.dots = []; for (let i = 0; i < 22; i++) p.dots.push(add(new THREE.SphereGeometry(.045, 8, 6), new THREE.MeshBasicMaterial({ color: '#ffd54a' }), 0, 0, 0));
    p.ring = add(new THREE.RingGeometry(.3, .42, 28), new THREE.MeshBasicMaterial({ color: '#ffd54a', side: THREE.DoubleSide, transparent: true, depthWrite: false }), 0, .03, 0); p.ring.rotation.x = -Math.PI / 2;
    p.cam = new THREE.PerspectiveCamera(60, 1, .1, 120); }
  return p; }
function drop(p) { for (const o of [p.grp, p.tag, p.ring, ...(p.dots || [])]) if (o) scene.remove(o); }
const fwd = p => p.team ? 1 : -1; // which way this team faces along z
const dirOf = (p, yaw) => ({ x: Math.sin(yaw) * -fwd(p), z: Math.cos(yaw) * fwd(p) }); // yaw > 0 is to the player's right

// ---------------- snowballs ----------------
const BGEO = new THREE.SphereGeometry(.12, 12, 8), bitGeo = new THREE.SphereGeometry(.05, 6, 4), BALLS = [], BITS = [];
function splat(p, n = 12) { for (let i = 0; i < n; i++) BITS.push({ m: add(bitGeo, SNOW, p.x, p.y, p.z), v: new THREE.Vector3(rnd(-1.6, 1.6), rnd(.2, 2.6), rnd(-1.6, 1.6)), t: rnd(.3, .6) }); }
function muzzle(p, yaw) { const d = dirOf(p, yaw); return { pos: new THREE.Vector3(p.x + d.x * .25, Math.max(1.3, p.h * .9), p.z + d.z * .25), d }; }
const velocity = (d, v) => new THREE.Vector3(d.x * v * Math.cos(ELEV), v * Math.sin(ELEV), d.z * v * Math.cos(ELEV));
function throwBall(p, yaw, v) { const { pos, d } = muzzle(p, yaw); BALLS.push({ m: add(BGEO, SNOW, pos.x, pos.y, pos.z), v: velocity(d, v), by: p, t: 0 }); p.cool = .55; blip(260, .12, 'sine', .1); }
const speedOf = charge => V0 + (V1 - V0) * charge;
// the throw speed that lands a ball on a target at this distance and height
function speedFor(from, dist, ty) { const k = from - ty + dist * Math.tan(ELEV); return k <= 0 ? V1 : clamp(Math.sqrt(G * dist * dist / (2 * Math.cos(ELEV) ** 2 * k)), V0, V1); }
const top = p => p.h * .97 - p.duck * p.h * .45; // how much of them sticks up
const angleTo = (p, q) => { const dx = q.x - p.x, dz = q.z - p.z; return Math.atan2(dx * -fwd(p), dz * fwd(p)); };
// a gentle help: if you are nearly on someone who is showing, the throw leans towards them (your power is left alone)
function assisted(p) { let best = null, ba = .12; for (const q of R.people) if (q.team !== p.team && q.hp > 0 && q.duck < .5) { const a = angleTo(p, q) - p.yaw; if (Math.abs(a) < ba) { ba = Math.abs(a); best = a; } } return p.yaw + (best === null ? 0 : best * .7); }

// ---------------- the shark: hit it to win a heart back ----------------
const shark = new THREE.Mesh(new THREE.PlaneGeometry(1.5, 1.9), new THREE.MeshBasicMaterial({ map: tex('shark'), alphaTest: .5, side: THREE.DoubleSide })); shark.visible = false; scene.add(shark);
const SH = { t: 0, wait: 14 };
function sharkTick(dt) { if (!shark.visible) { SH.wait -= dt; if (SH.wait <= 0) { shark.visible = true; SH.t = 0; shark.position.set(rnd(-4, 4), -1, rnd(-.6, .6)); splat(new THREE.Vector3(shark.position.x, .2, shark.position.z), 30); clip('shark_bark'); } return; }
  SH.t += dt; shark.position.y = SH.t < 3.5 ? Math.min(.95, -1 + SH.t * 5) + Math.abs(Math.sin(SH.t * 8)) * .12 : .95 - (SH.t - 3.5) * 4; if (SH.t > 4) sharkGone(); }
function sharkGone() { shark.visible = false; SH.wait = rnd(20, 35); }

// ---------------- controllers ----------------
// buttons: 0 ✕, 1 ○, 2 □, 3 △, 6 L2, 7 R2, 9 OPTIONS, 12-15 d-pad
const PLAYERS = []; // { n, pad, c, team, prev, note, noteT }  pad -1 = keyboard
const keys = {}; addEventListener('keydown', e => { keys[e.code] = true; if (e.code === 'Space' || e.code.startsWith('Arrow')) e.preventDefault(); if (e.code === 'KeyF' && !document.fullscreenElement) document.documentElement.requestFullscreen().catch(() => {}); }); addEventListener('keyup', e => { keys[e.code] = false; }); addEventListener('blur', () => { for (const k in keys) keys[k] = false; });
const dead = v => Math.abs(v) < .18 ? 0 : v;
function read(pad) {
  if (pad < 0) { const k = c => keys[c] ? 1 : 0; return { lx: k('KeyD') - k('KeyA'), ly: k('KeyS') - k('KeyW'), rx: k('ArrowRight') - k('ArrowLeft'), r2: k('Space'), l2: k('ShiftLeft') || k('KeyC'), a: k('Space'), b: k('Backspace'), y: k('KeyT'), start: k('Enter'), l: k('KeyA'), r: k('KeyD'), u: k('KeyW'), d: k('KeyS') }; }
  const g = (navigator.getGamepads ? navigator.getGamepads() : [])[pad]; if (!g) return null;
  const v = i => g.buttons[i] ? g.buttons[i].value || +g.buttons[i].pressed : 0, on = i => v(i) > .5 ? 1 : 0, lx = dead(g.axes[0] || 0), ly = dead(g.axes[1] || 0);
  return { lx, ly, rx: dead(g.axes[2] || 0), r2: v(7), l2: on(6), a: on(0), b: on(1), y: on(3), start: on(9), l: on(14) || lx < -.6 ? 1 : 0, r: on(15) || lx > .6 ? 1 : 0, u: on(12) || ly < -.6 ? 1 : 0, d: on(13) || ly > .6 ? 1 : 0 };
}
function rumble(pl, strong, ms) { try { const g = pl && pl.pad >= 0 && navigator.getGamepads()[pl.pad]; if (g && g.vibrationActuator) g.vibrationActuator.playEffect('dual-rumble', { duration: ms, strongMagnitude: strong, weakMagnitude: strong }); } catch (e) {} }

// ---------------- the match ----------------
const R = { state: 'lobby', people: [], score: [0, 0], round: 0, wait: 0, banner: '', bannerT: 0, level: 1 };
const banner = (s, t = 2.5) => { R.banner = s; R.bannerT = t; $('#banner').textContent = s; };
const teamCount = t => PLAYERS.filter(p => p.team === t).length;
function join(pad) { if (PLAYERS.length >= 4 || PLAYERS.some(p => p.pad === pad)) return; let n = 0; while (PLAYERS.some(p => p.n === n)) n++;
  const c = CAST.find(c => !PLAYERS.some(p => p.c === c)); PLAYERS.push({ n, pad, c, team: teamCount(0) <= teamCount(1) ? 0 : 1, prev: read(pad) || {}, note: '', noteT: 0 }); PLAYERS.sort((a, b) => a.n - b.n); blip(660); drawScreen(); }
function nextChar(pl, d) { let i = CAST.indexOf(pl.c); do i = (i + d + CAST.length) % CAST.length; while (PLAYERS.some(p => p !== pl && p.c === CAST[i])); pl.c = CAST[i]; blip(500, .05); drawScreen(); }
function start() { if (!PLAYERS.length) return; R.score = [0, 0]; R.round = 0; R.state = 'play'; newRound(); clip('sn_start'); drawScreen(); layout(); }
function newRound() { R.round++; R.wait = 0; for (const p of R.people) drop(p); for (const b of BALLS) scene.remove(b.m); BALLS.length = 0;
  const free = CAST.filter(c => !PLAYERS.some(p => p.c === c)).sort(() => Math.random() - .5);
  if (R.round === 1) R.bots = free.slice(0, 6);
  let k = 0; R.people = [];
  for (const team of [0, 1]) { const hs = PLAYERS.filter(p => p.team === team); for (let spot = 0; spot < 3; spot++) { const pl = hs[spot]; R.people.push(person(pl ? pl.c : R.bots[k++], team, spot, pl || null)); } }
  shark.visible = false; SH.wait = rnd(10, 18); banner('ROUND ' + R.round, 1.8); blip(880, .25); }
function lobby() { R.state = 'lobby'; for (const p of R.people) drop(p); R.people = []; for (const b of BALLS) scene.remove(b.m); BALLS.length = 0; shark.visible = false; banner('', 0); drawScreen(); layout(); }
function note(p, s) { if (p.human) { p.human.note = s; p.human.noteT = 2; } }
function struck(victim, by) {
  victim.hp--; victim.flinch = .5; victim.charge = -1; victim.tag.userData.draw(victim.hp > 0 ? '♥'.repeat(victim.hp) : 'OUT'); blip(150, .15, 'square', .14);
  rumble(victim.human, 1, 300); rumble(by.human, .4, 100); by.hits++;
  note(victim, victim.hp > 0 ? 'You got hit!' : 'You are OUT! Cheer your team on.'); note(by, victim.hp > 0 ? 'HIT!' : NAME(victim.c) + ' IS OUT!');
  if (victim.human) say(by.c, 'got'); else say(victim.c, 'hit');
  const left = t => R.people.some(p => p.team === t && p.hp > 0);
  if (R.wait > 0 || left(0) && left(1)) return;
  const win = left(0) ? 0 : 1; R.score[win]++; R.wait = 4; const name = win ? 'RED' : 'BLUE';
  if (R.score[win] >= 2) { R.state = 'over'; banner(name + ' TEAM WINS!', 99); say(pick(R.people.filter(p => p.team === win)).c, 'cheer', true); drawScreen(); }
  else { banner(name + ' TAKES THE ROUND', 3.5); blip(660, .4); }
}

// ---------------- moving about ----------------
function walk(p, dx, dz) {
  p.x = clamp(p.x + dx, -8, 8); p.z = p.team ? clamp(p.z + dz, -10.5, -1.3) : clamp(p.z + dz, 1.3, 10.5);
  for (const c of COVERS) { const ox = c.hw + .3 - Math.abs(p.x - c.x), oz = c.hd + .24 - Math.abs(p.z - c.z); if (ox > 0 && oz > 0) { if (ox < oz) p.x += p.x < c.x ? -ox : ox; else p.z += p.z < c.z ? -oz : oz; } }
}
function humanTick(p, i, dt) {
  const throwing = i.r2 > .25; p.duck += ((i.l2 && !throwing ? 1 : 0) - p.duck) * Math.min(1, dt * 12);
  p.yaw = clamp(p.yaw + i.rx * Math.abs(i.rx) * 1.7 * dt, -1.35, 1.35);
  const sp = (p.duck > .5 ? 1.8 : p.charge >= 0 ? 2.4 : 4.2) * dt; // stick: right is your right, up is towards the other team
  walk(p, i.lx * -fwd(p) * sp, i.ly * -fwd(p) * sp);
  if (throwing && p.cool <= 0) p.charge = Math.min(1, Math.max(0, p.charge) + dt * .9);
  else if (!throwing && p.charge >= 0) { throwBall(p, assisted(p), speedOf(p.charge)); p.charge = -1; rumble(p.human, .25, 60); }
}
function newSpot(p) { const c = pick(COVERS.filter(c => (c.z > 0) === !p.team)); p.gx = c.x + rnd(-c.hw, c.hw); p.gz = c.z - fwd(p) * .75; p.st = 'go'; p.t = 3; }
function botTick(p, dt) {
  const L = LEVELS[R.level]; p.t -= dt;
  if (p.st === 'go') { p.duck = Math.max(0, p.duck - dt * 5); const dx = p.gx - p.x, dz = p.gz - p.z, d = Math.hypot(dx, dz), m = Math.min(d, 3 * dt); if (d > .1 && p.t > 0) walk(p, dx / d * m, dz / d * m); else { p.st = 'hide'; p.t = rnd(.4, 1.8) * L.wait; } }
  else if (p.st === 'hide') { p.duck = Math.min(1, p.duck + dt * 6); if (p.t <= 0) { const foes = R.people.filter(q => q.team !== p.team && q.hp > 0); if (!foes.length) return; const up = foes.filter(q => q.duck < .5); p.aim = pick(up.length ? up : foes); p.st = 'aim'; p.t = rnd(.5, 1) * L.wait; } }
  else { p.duck = Math.max(0, p.duck - dt * 5); p.yaw = clamp(angleTo(p, p.aim), -1.35, 1.35); p.charge = .5;
    if (p.t <= 0) { const yaw = p.yaw + rnd(-L.err, L.err), m = muzzle(p, yaw).pos, v = speedFor(m.y, Math.hypot(p.aim.x - m.x, p.aim.z - m.z), p.aim.h * .6); throwBall(p, yaw, clamp(v * (1 + rnd(-L.err, L.err) * .5), V0, V1)); p.charge = -1; if (Math.random() < .5) newSpot(p); else { p.st = 'hide'; p.t = rnd(1, 2.6) * L.wait; } } }
}
function ballTick(dt) {
  for (let i = BALLS.length - 1; i >= 0; i--) { const q = BALLS[i], p = q.m.position; q.t += dt; let gone = false;
    for (let k = 0; k < 6 && !gone; k++) { const d = dt / 6; q.v.y -= G * d; p.addScaledVector(q.v, d);
      if (p.y < .08 || inCover(p)) { gone = true; splat(p, 9); break; }
      if (R.state !== 'play' || R.wait > 0) continue;
      if (shark.visible && Math.hypot(p.x - shark.position.x, p.z - shark.position.z) < .6 && p.y < shark.position.y + 1) { gone = true; splat(p, 24); sharkGone(); clip('shark_bark'); const b = q.by; if (b.hp > 0 && b.hp < HEARTS) { b.hp++; b.tag.userData.draw('♥'.repeat(b.hp)); } note(b, 'SHARK BARK!  +1 heart'); break; }
      const hit = R.people.find(o => o.team !== q.by.team && o.hp > 0 && Math.hypot(p.x - o.x, p.z - o.z) < .42 && p.y < top(o));
      if (hit) { gone = true; splat(p, 22); struck(hit, q.by); } }
    if (gone || q.t > 4) { scene.remove(q.m); BALLS.splice(i, 1); } }
  for (let i = BITS.length - 1; i >= 0; i--) { const b = BITS[i]; b.t -= dt; b.v.y -= 6 * dt; b.m.position.addScaledVector(b.v, dt); if (b.t <= 0) { scene.remove(b.m); BITS.splice(i, 1); } }
}
function preview(p) { // the dotted line and the ring where your throw will land
  const show = p.hp > 0; p.ring.visible = show; p.dots.forEach(d => d.visible = false); if (!show) return;
  const { pos, d } = muzzle(p, assisted(p)), v = velocity(d, speedOf(p.charge < 0 ? .45 : p.charge)), q = pos.clone(); let n = 0;
  for (let i = 1; i < 200; i++) { v.y -= G * .016; q.addScaledVector(v, .016); if (q.y < .08 || inCover(q)) break; if (i % 4 === 0 && n < p.dots.length) { p.dots[n].position.copy(q); p.dots[n].visible = true; n++; } }
  p.ring.position.set(q.x, Math.max(.03, q.y), q.z); p.ring.material.opacity = p.charge < 0 ? .45 : 1;
}

// ---------------- screens ----------------
// how to get a PlayStation controller talking to this computer; shrinks to one line once the browser sees one
function padHelp(full) { const n = [...(navigator.getGamepads ? navigator.getGamepads() : [])].filter(Boolean).length;
  if (n && !full) return `<div class="pads ok">✔ ${n} controller${n > 1 ? 's' : ''} connected · press <b>✕</b> to join</div>`;
  return `<div class="pads"><b>🎮 How to connect your PlayStation controller</b>
    <ol><li><b>Easiest:</b> plug it into the computer with its USB cable, then skip to step 3.</li>
    <li><b>Wireless:</b> with the controller off, hold <b>PS</b> + <b>Create</b> (PS5) or <b>PS</b> + <b>Share</b> (PS4) until its light flashes. On the computer open Bluetooth settings (Windows: <i>Settings › Bluetooth &amp; devices › Add device</i>; Mac: <i>System Settings › Bluetooth</i>) and pick <i>DualSense</i> or <i>Wireless Controller</i>.</li>
    <li>Come back here and press <b>✕</b> on the controller. Do the same for each player, up to four.</li></ol>
    <small><b>Also use it on a PS5 or PS4?</b> Wireless pairing here can take it off your console. To get it back, plug it into the console with the USB cable and press <b>PS</b>. A newer updated PS5 controller can remember both: pair this computer with <b>PS</b> + a spare face button (✕ ○ □ △) held until it flashes, instead of PS + Create.</small><br>
    <small>Nothing happens? Click this page once, press ✕ again, or reload. Chrome and Edge work best.</small></div>`; }
for (const ev of ['gamepadconnected', 'gamepaddisconnected']) addEventListener(ev, () => { if (R.state === 'lobby' || R.state === 'paused') drawScreen(); });
function drawScreen() {
  const s = $('#screen'); s.style.display = R.state === 'play' ? 'none' : 'flex';
  const sound = soundOn() ? '' : '<div id="sound">For sound, click the screen or press a key once.</div>';
  if (R.state === 'paused') s.innerHTML = '<h1>Paused</h1><div class="help"><b>OPTIONS</b> to carry on · <b>○</b> to go back to the start<br>Another player wants in? Press <b>○</b>, then have them connect and press <b>✕</b></div>' + padHelp(true) + sound;
  else if (R.state === 'over') { s.style.background = '#0b143066'; s.innerHTML = `<h1 style="margin-top:34vh">${R.score[0]} - ${R.score[1]}</h1><div class="help" style="background:#0e1834e6;border-radius:12px;padding:8px 18px;color:#fff">${R.people.filter(p => p.human).map(p => `P${p.human.n + 1} ${NAME(p.c)}: ${p.hits} hits`).join(' · ')}<br><b>✕</b> rematch · <b>○</b> change players</div>`; return; }
  else if (R.state === 'lobby') s.innerHTML = `<h1>Snowball Fight<small>Couch Edition</small></h1>
    ${padHelp()}
    <div class="slots">${[0, 1, 2, 3].map(n => { const p = PLAYERS.find(p => p.n === n); return p ? `<div class="slot t${p.team}"><b>P${n + 1}${p.pad < 0 ? ' (keys)' : ''}</b><img src="${ART + p.c}.webp" alt=""><b>◀ ${NAME(p.c)} ▶</b><span class="${p.team ? 'red' : 'blue'}">${p.team ? 'RED' : 'BLUE'} TEAM</span></div>` : `<div class="slot"><b>P${n + 1}</b><span class="help">Press <b>✕</b><br>to join</span><span></span></div>`; }).join('')}</div>
    <div class="help">Left / right: pick who you are · Up / down: change team · <b>△</b> computer players: <b>${LEVELS[R.level].name}</b> · <b>OPTIONS</b> start<br>
    In the fight: <b>left stick</b> move · <b>right stick</b> aim · hold <b>R2</b> for power, let go to throw · <b>L2</b> duck<br>
    No controller? <b>Space</b> joins: WASD move, arrows aim, hold Space to throw, Shift ducks, T level, Enter starts. <b>F</b> full screen.</div>${sound}<a href="../">← Phantom Disturbance Universe</a>`;
  s.style.background = '#0b1430cc';
}
const humans = () => R.people.filter(p => p.human).sort((a, b) => a.human.n - b.human.n);
function layout() {
  renderer.setSize(innerWidth, innerHeight); const hs = R.state === 'lobby' ? [] : humans(), n = hs.length, W = innerWidth, H = innerHeight;
  const rects = n < 2 ? [[0, 0, W, H]] : n === 2 ? [[0, 0, W / 2, H], [W / 2, 0, W / 2, H]] : [[0, 0, W / 2, H / 2], [W / 2, 0, W / 2, H / 2], [0, H / 2, W / 2, H / 2], [W / 2, H / 2, W / 2, H / 2]];
  R.rects = rects; $('#panes').innerHTML = hs.map((p, i) => { const [x, y, w, h] = rects[i]; return `<div class="pane" style="left:${x}px;top:${y}px;width:${w}px;height:${h}px"><div class="tag ${p.team ? 'red' : 'blue'}" ${y === 0 ? '' : 'style="top:6px"'}></div><div class="note"></div><div class="pw"><b></b></div></div>`; }).join('');
  $('#score').hidden = R.state === 'lobby'; if (n > 2) $('#score').style.top = 'calc(50% - 20px)'; else $('#score').style.top = '6px';
}
addEventListener('resize', layout);
const over = new THREE.PerspectiveCamera(55, 1, .1, 120), title = new THREE.PerspectiveCamera(60, 1, .1, 120);

function view(cam, [x, y, w, h], me) {
  renderer.setViewport(x, innerHeight - y - h, w, h); renderer.setScissor(x, innerHeight - y - h, w, h);
  cam.aspect = w / h; cam.fov = cam.aspect < 1 ? 70 : 58; cam.updateProjectionMatrix();
  for (const p of R.people) { p.grp.rotation.y = Math.atan2(cam.position.x - p.x, cam.position.z - p.z); if (p.human) { p.dots.forEach(d => d.layers.set(p === me ? 0 : 1)); p.ring.layers.set(p === me ? 0 : 1); } if (p === me) p.tag.visible = false; else p.tag.visible = true; p.mesh.material.opacity = p === me ? .6 : 1; p.mesh.material.transparent = p === me; }
  shark.rotation.y = Math.atan2(cam.position.x - shark.position.x, cam.position.z - shark.position.z);
  renderer.render(scene, cam);
}

// ---------------- every frame ----------------
let last = performance.now(), clock = 0;
function step(dt) {
  clock += dt;
  if (navigator.getGamepads) for (const g of navigator.getGamepads()) if (g && !PLAYERS.some(p => p.pad === g.index) && g.buttons[0] && g.buttons[0].pressed && R.state === 'lobby') join(g.index);
  if (keys.Space && R.state === 'lobby') join(-1);
  const input = new Map();
  for (const pl of PLAYERS) { const i = read(pl.pad); if (!i) { if (R.state === 'play') { R.state = 'paused'; drawScreen(); } continue; } input.set(pl, i);
    const hit = k => i[k] && !pl.prev[k];
    if (R.state === 'lobby') { if (hit('l')) nextChar(pl, -1); if (hit('r')) nextChar(pl, 1); if ((hit('u') || hit('d')) && teamCount(1 - pl.team) < 3) { pl.team = 1 - pl.team; drawScreen(); } if (hit('y')) { R.level = (R.level + 1) % 3; drawScreen(); } if (hit('b')) { PLAYERS.splice(PLAYERS.indexOf(pl), 1); drawScreen(); } else if (hit('start')) start(); }
    else if (R.state === 'play') { if (hit('start')) { R.state = 'paused'; drawScreen(); } }
    else if (R.state === 'paused') { if (hit('start')) { R.state = 'play'; drawScreen(); } else if (hit('b')) lobby(); }
    else if (R.state === 'over' && R.wait <= 2.5) { if (hit('a') || hit('start')) start(); else if (hit('b')) lobby(); }
    pl.prev = i; }
  if (R.state === 'play' || R.state === 'over') {
    if (R.wait > 0) { R.wait -= dt; if (R.wait <= 0 && R.state === 'play') newRound(); }
    for (const p of R.people) { p.cool = Math.max(0, p.cool - dt); p.flinch = Math.max(0, p.flinch - dt);
      if (p.hp > 0 && R.state === 'play') { if (p.human) { const i = input.get(p.human); if (i) humanTick(p, i, dt); } else botTick(p, dt); }
      const out = p.hp <= 0, h = p.h * (1 - p.duck * .42) * (out ? .45 : 1), img = p.mesh.material.map.image, w = p.h * (img ? img.width / img.height : .45);
      p.mesh.scale.set(w, h, 1); p.mesh.position.y = h / 2 + (R.state === 'over' && !out ? Math.abs(Math.sin(clock * 8 + p.x)) * .2 : 0); p.mesh.rotation.z = p.flinch > 0 ? Math.sin(p.flinch * 30) * .18 : 0;
      p.grp.position.set(p.x, 0, p.z); p.tag.position.set(p.x, h + .32, p.z); }
    ballTick(dt); if (R.state === 'play') sharkTick(dt);
  }
  if (R.bannerT > 0) { R.bannerT -= dt; if (R.bannerT <= 0) $('#banner').textContent = ''; }
}
function draw(dt) {
  renderer.setScissorTest(true);
  const hs = humans();
  if (R.state === 'lobby' || !hs.length) { title.position.set(Math.sin(clock * .12) * 14, 6, Math.cos(clock * .12) * 14); title.lookAt(0, .5, 0); view(title, [0, 0, innerWidth, innerHeight]); return; }
  $('#score').innerHTML = `<span class="blue">BLUE ${R.score[0]}</span> &nbsp;-&nbsp; <span class="red">${R.score[1]} RED</span>`;
  hs.forEach(p => preview(p));
  const panes = document.querySelectorAll('.pane');
  hs.forEach((p, i) => { const a = p.yaw * .75, d = dirOf(p, a), cam = p.cam, k = Math.min(1, dt * 12);
    const want = new THREE.Vector3(p.x - d.x * 4.2, 3.1, p.z - d.z * 4.2); if (!cam.userData.set) { cam.position.copy(want); cam.userData.set = true; } else cam.position.lerp(want, k);
    cam.lookAt(p.x + d.x * 5, .7, p.z + d.z * 5); view(cam, R.rects[i], p);
    const el = panes[i]; if (!el) return; const pl = p.human; pl.noteT -= dt;
    el.children[0].innerHTML = `P${pl.n + 1} ${NAME(p.c)}<i>${p.hp > 0 ? '♥'.repeat(p.hp) : 'OUT'}</i>`; el.children[1].textContent = pl.noteT > 0 && R.state !== 'over' ? pl.note : ''; el.children[2].hidden = R.state === 'over'; el.children[2].firstChild.style.width = Math.max(0, p.charge) * 100 + '%'; });
  if (hs.length === 3) { over.position.set(0, 17, 13); over.lookAt(0, 0, 0); hs.forEach(p => { p.dots.forEach(d => d.layers.set(1)); p.ring.layers.set(1); }); view(over, R.rects[3]); }
}
function frame(now) { const dt = Math.min(.05, (now - last) / 1000); last = now; step(dt); draw(dt); requestAnimationFrame(frame); }
drawScreen(); layout(); requestAnimationFrame(frame);
if (/debug/.test(location.search)) window.DBG = { R, PLAYERS, BALLS, COVERS, SH, step, draw, throwBall, struck };
