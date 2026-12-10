// Speeder race (Scene 4 style): race Cayden, Kane and Kaylee down the forest road to the DQ sign.
// Steer with the left stick, by tilting your hands like handlebars, or A/D and the arrow keys.
import { THREE, rnd, pick, clamp, standee, hOf, me, say, sfx, PICK, station, area, onFrame, renderer, pulse, pulseAll, HANDS, handPos, mkCanvas, canvasTex, rr, MAT, box, tex, RIG, SANS, goStation, KEYS, BUTTONS, setRig, VRS, saveVR, toast, UI, confetti, pop, audio, AC } from './core.js';
import { makeBoard, railButton, btnText, BOARDS, BTNS, redraw } from './craps.js';

const AX = 0, AZ = 600;
const A = area('speeder', AX, AZ, { r: 3, bg: '#a9cfe8', fog: [60, 260], floor: false, noDogs: true }); const G = A.grp;
const st = station('speeder', 'SPEEDER RACE', AX, AZ - 1.15, 0, 'speeder', { place: 'Rooms', noSign: true }); st.grp.visible = false;
// the track: a winding forest road
const PTS = [[0, 0], [0, -80], [30, -170], [90, -230], [110, -330], [60, -420], [-20, -470], [-90, -540], [-80, -650], [-10, -720], [70, -800], [80, -900], [30, -980]].map(([x, z]) => new THREE.Vector3(x, 0, z));
const TRACK = new THREE.CatmullRomCurve3(PTS); const LEN = TRACK.getLength(); const W = 7;
const SEG = 400, P = [], Nn = [], Tn = []; for (let i = 0; i <= SEG; i++) { const u = i / SEG, p = TRACK.getPointAt(u), tg = TRACK.getTangentAt(u); P.push(p); Tn.push(tg); Nn.push(new THREE.Vector3(-tg.z, 0, tg.x)); }
function frameAt(s) { const u = clamp(s / LEN, 0, 1) * SEG, i = Math.min(SEG - 1, Math.floor(u)), f = u - i; return { p: P[i].clone().lerp(P[i + 1], f), t: Tn[i].clone().lerp(Tn[i + 1], f).normalize(), n: Nn[i].clone().lerp(Nn[i + 1], f).normalize() }; }
// ribbon mesh
{ const pos = [], uv = [], idx = []; for (let i = 0; i <= SEG; i++) { const a = P[i].clone().addScaledVector(Nn[i], -W), b = P[i].clone().addScaledVector(Nn[i], W); pos.push(a.x, .02, a.z, b.x, .02, b.z); uv.push(0, i * LEN / SEG / 8, 1, i * LEN / SEG / 8); if (i < SEG) { const k = i * 2; idx.push(k, k + 1, k + 2, k + 1, k + 3, k + 2); } }
  const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3)); g.setAttribute('uv', new THREE.Float32BufferAttribute(uv, 2)); g.setIndex(idx); g.computeVertexNormals();
  const [c, gg] = mkCanvas(128, 256); gg.fillStyle = '#5b4a38'; gg.fillRect(0, 0, 128, 256); for (let i = 0; i < 500; i++) { gg.fillStyle = `rgba(${rnd(60, 120)},${rnd(50, 90)},40,.5)`; gg.fillRect(rnd(0, 128), rnd(0, 256), 3, 3); } gg.fillStyle = '#e8e2c8'; gg.fillRect(62, 0, 4, 120);
  const t = canvasTex(c); t.wrapS = t.wrapT = THREE.RepeatWrapping; const road = new THREE.Mesh(g, new THREE.MeshLambertMaterial({ map: t, side: THREE.DoubleSide })); G.add(road); }
const grass = new THREE.Mesh(new THREE.PlaneGeometry(1400, 1400), new THREE.MeshLambertMaterial({ color: '#3d6a32' })); grass.rotation.x = -Math.PI / 2; grass.position.set(0, -.02, -500); G.add(grass);
// trees along both sides
const tg = new THREE.ConeGeometry(1.8, 10, 7); tg.translate(0, 5, 0); const NT = 700; const trees = new THREE.InstancedMesh(tg, new THREE.MeshLambertMaterial({ color: '#1f4a24' }), NT); const _m = new THREE.Matrix4();
for (let i = 0; i < NT; i++) { const s = rnd(0, LEN), f = frameAt(s), side = Math.random() < .5 ? -1 : 1, off = W + rnd(3, 30), sc = rnd(.7, 1.7); const p = f.p.clone().addScaledVector(f.n, side * off); _m.compose(p, new THREE.Quaternion(), new THREE.Vector3(sc, sc, sc)); trees.setMatrixAt(i, _m); }
G.add(trees);
// banners, the DQ sign at the finish
function banner(s, text, col) { const f = frameAt(s); const g = new THREE.Group(); g.position.copy(f.p); g.rotation.y = Math.atan2(-f.t.x, -f.t.z); G.add(g); for (const sx of [-1, 1]) box(g, .3, 5, .3, MAT.dark, sx * (W + .5), 2.5, 0);
  const [c, gg] = mkCanvas(1024, 160); gg.fillStyle = col; gg.fillRect(0, 0, 1024, 160); gg.fillStyle = '#fff'; gg.font = `900 100px ${SANS}`; gg.textAlign = 'center'; gg.fillText(text, 512, 118); const b = new THREE.Mesh(new THREE.PlaneGeometry(2 * W + 1, 1.4), new THREE.MeshBasicMaterial({ map: canvasTex(c), side: THREE.DoubleSide })); b.position.y = 4.6; g.add(b); return g; }
banner(4, 'START', '#7a1020'); const FIN = LEN - 30; banner(FIN, 'FINISH · DQ', '#c41a1a');
{ const f = frameAt(FIN + 8); const g = new THREE.Group(); g.position.copy(f.p).addScaledVector(f.n, W + 4); G.add(g); box(g, .35, 6, .35, MAT.dark, 0, 3, 0);
  const [c, gg] = mkCanvas(512, 300); gg.fillStyle = '#c41a1a'; gg.beginPath(); gg.ellipse(256, 150, 250, 145, 0, 0, 7); gg.fill(); gg.fillStyle = '#fff'; gg.font = `900 190px ${SANS}`; gg.textAlign = 'center'; gg.fillText('DQ', 256, 215);
  const s = new THREE.Mesh(new THREE.PlaneGeometry(4, 2.4), new THREE.MeshBasicMaterial({ map: canvasTex(c), transparent: true, side: THREE.DoubleSide })); s.position.y = 6.5; s.rotation.y = Math.atan2(-f.t.x, -f.t.z); g.add(s); }
// boost rings and logs on the road
const BOOST = [], LOGS = [];
for (let s = 140; s < FIN - 60; s += rnd(70, 120)) { const f = frameAt(s), lat = rnd(-W + 2, W - 2); const r = new THREE.Mesh(new THREE.TorusGeometry(1.2, .1, 8, 24), new THREE.MeshBasicMaterial({ color: '#7fd3ff' })); r.position.copy(f.p).addScaledVector(f.n, lat); r.position.y = 1.1; r.rotation.y = Math.atan2(-f.t.x, -f.t.z); G.add(r); BOOST.push({ s, lat, r }); }
for (let s = 200; s < FIN - 60; s += rnd(90, 150)) { const f = frameAt(s), lat = rnd(-W + 2.5, W - 2.5); const l = new THREE.Mesh(new THREE.CylinderGeometry(.35, .35, 3.4, 10), new THREE.MeshLambertMaterial({ color: '#6b4a2e' })); l.rotation.z = Math.PI / 2; l.rotation.y = Math.atan2(-f.t.x, -f.t.z); l.position.copy(f.p).addScaledVector(f.n, lat); l.position.y = .35; G.add(l); LOGS.push({ s, lat, l }); }
// speeders
function speeder(col) { const g = new THREE.Group(); const m = new THREE.MeshPhongMaterial({ color: col, shininess: 90 }); const body = new THREE.Mesh(new THREE.CapsuleGeometry(.28, 1.6, 6, 12), m); body.rotation.x = Math.PI / 2; body.position.y = .75; g.add(body);
  for (const sx of [-1, 1]) { const v = box(g, .05, .5, .9, MAT.dark, sx * .4, .9, -1.1); } box(g, .7, .05, .05, MAT.dark, 0, 1.15, -.55); const glow = new THREE.Mesh(new THREE.CircleGeometry(.22, 16), new THREE.MeshBasicMaterial({ color: '#ff9f40' })); glow.position.set(0, .75, 1.1); g.add(glow); return g; }
const ME = speeder('#d8dbe2'); G.add(ME);
const RIVALS = ['cayden', 'kane', 'kaylee', 'quin'].filter(c => c !== me()).slice(0, 3).map((c, i) => { const g = speeder(['#3aa8ff', '#9fffb0', '#ff7fc8'][i]); const s = standee(g, c, hOf(c) * .8, 0, .2, { y: .55 }); G.add(g); return { c, g, s, d: 0, lat: [-3, 3, 0][i], v: 0, top: [26, 24.5, 25.5][i] }; });
// race state + board
const R = { ph: 'grid', t: 0, d: 0, lat: 0, v: 0, slow: 0, boost: 0, place: 0, count: 0 };
const board = makeBoard(ME, 0, 1.55, -1.3, 0, 'SPEEDER RACE', () => ({ right: R.ph === 'race' ? `${(R.v * 3.6).toFixed(0)} km/h` : 'Best: ' + (VRS.raceBest ? VRS.raceBest.toFixed(1) + 's' : '—'), sub: R.ph === 'race' ? `Time ${R.t.toFixed(1)}s · ${(Math.max(0, FIN - R.d)).toFixed(0)} m to the DQ` : 'Race to the DQ sign!', subR: R.ph === 'race' ? `Place ${place()}/4` : '',
  msg: renderer.xr.isPresenting ? 'Steer: left stick, or tilt your hands like handlebars. Fly through the blue rings, dodge the logs!' : 'Steer with A/D or the arrows. Blue rings = boost, logs slow you down.' }));
BOARDS.push(board); const bm = ME.children[ME.children.length - 1]; bm.scale.setScalar(.5);
railButton(ME, .3, -.35, 1.05, -.75, btnText(() => R.ph === 'race' ? 'GO!' : 'RACE', 'start'), () => start(), .8);
railButton(ME, .24, .35, 1.05, -.75, btnText('EXIT', 'to casino'), () => goStation('back_speeder'), .8);
function place() { return 1 + RIVALS.filter(r => r.d > R.d).length; }
function start() { if (R.ph === 'race' || R.ph === 'count') return; Object.assign(R, { ph: 'count', count: 3.2, t: 0, d: 0, lat: 0, v: 0, slow: 0, boost: 0 }); RIVALS.forEach(r => { r.d = 0; r.v = 0; }); say('race_go', 'Cayden', 'Three, two, one, go!', { now: true }); BTNS.forEach(redraw); }
function finish() { R.ph = 'done'; const won = place() === 1; if (won) { addBest(); say('race_win', 'Cayden', 'No way! You beat me!', { now: true }); confetti(ME.localToWorld(new THREE.Vector3(0, 2, -2)), 150); pulseAll(.9, 300); }
  else say('race_lose', 'Cayden', "Ha! I win! Ice cream's on you!", { now: true }); toast(`Finished ${['1st', '2nd', '3rd', '4th'][place() - 1]} in ${R.t.toFixed(1)}s`, 6); UI.dirty = true; BTNS.forEach(redraw); }
function addBest() { if (!VRS.raceBest || R.t < VRS.raceBest) { VRS.raceBest = R.t; saveVR(); } }
const keys = {}; addEventListener('keydown', e => { if (RIG.area === 'speeder') { keys[e.code] = true; if (e.code === 'Space' || e.code === 'Enter') { e.preventDefault(); start(); } } }); addEventListener('keyup', e => keys[e.code] = false);
BUTTONS.push(k => { if (RIG.area === 'speeder' && k === 'a') start(); });
let engine = null;
function engineOn(on) { try { audio(); if (on && !engine) { const o = AC.createOscillator(), g = AC.createGain(), f = AC.createBiquadFilter(); o.type = 'sawtooth'; f.type = 'lowpass'; f.frequency.value = 600; g.gain.value = .03; o.connect(f); f.connect(g); g.connect(AC.destination); o.start(); engine = { o, g }; } else if (!on && engine) { engine.o.stop(); engine = null; } } catch (e) {} }
onFrame((dt, t) => {
  if (RIG.area !== 'speeder') { if (engine) engineOn(false); return; }
  // steering input
  let steer = 0; if (keys.KeyA || keys.ArrowLeft) steer -= 1; if (keys.KeyD || keys.ArrowRight) steer += 1;
  if (renderer.xr.isPresenting) { let L = null, Rh = null; for (const H of HANDS) { if (!H.src) continue; const gp = H.src.gamepad; if (gp && gp.axes && Math.abs(gp.axes[2] || 0) > .15) steer += gp.axes[2]; if (H.src.handedness === 'left') L = handPos(H); else Rh = handPos(H); }
    if (L && Rh) { const tilt = (Rh.y - L.y) / Math.max(.2, Math.hypot(Rh.x - L.x, Rh.z - L.z)); if (Math.abs(tilt) > .12) steer += clamp(-tilt * 1.6, -1, 1); } }
  steer = clamp(steer, -1, 1);
  if (R.ph === 'count') { R.count -= dt; if (R.count <= 0) { R.ph = 'race'; sfx('big'); engineOn(true); } }
  if (R.ph === 'race') { R.t += dt; R.slow = Math.max(0, R.slow - dt); R.boost = Math.max(0, R.boost - dt); const top = R.boost > 0 ? 36 : R.slow > 0 ? 10 : 27; R.v += (top - R.v) * dt * (R.slow > 0 ? 3 : .55); R.d += R.v * dt; R.lat = clamp(R.lat + steer * dt * 7, -W + 1, W - 1);
    for (const b of BOOST) if (!b.hit && Math.abs(b.s - R.d) < 1.2 && Math.abs(b.lat - R.lat) < 1.4) { b.hit = 1; R.boost = 2; sfx('ding'); pulseAll(.5, 120); setTimeout(() => b.hit = 0, 4000); }
    for (const l of LOGS) if (!l.hit && Math.abs(l.s - R.d) < 1 && Math.abs(l.lat - R.lat) < 1.9) { l.hit = 1; R.slow = 1.2; sfx('knock'); pulseAll(1, 200); setTimeout(() => l.hit = 0, 4000); }
    for (const r of RIVALS) { r.v += (r.top + Math.sin(t * .3 + r.top) * 1.2 - r.v) * dt * .5; r.d += r.v * dt; }
    if (Math.floor(R.t * 2) !== Math.floor((R.t - dt) * 2)) UI.dirty = true;
    if (R.d >= FIN) finish(); }
  else if (R.ph === 'done' || R.ph === 'grid') { R.v *= 1 - dt; if (R.ph === 'done') { R.d = Math.min(LEN - 5, R.d + R.v * dt); for (const r of RIVALS) { r.d = Math.min(LEN - 8, r.d + r.v * dt); r.v *= 1 - dt * .8; } } engineOn(false); }
  if (engine) engine.o.frequency.value = 60 + R.v * 4;
  // place everything
  const f = frameAt(R.d), yaw = Math.atan2(-f.t.x, -f.t.z), p = f.p.clone().addScaledVector(f.n, R.lat);
  ME.position.copy(p); ME.rotation.y = yaw; ME.rotation.z = -steer * .15; ME.position.y = Math.sin(t * 6) * .03 + .2; RIG.y = .25 + Math.sin(t * 6) * .03; setRig(AX + p.x, AZ + p.z, yaw);
  RIVALS.forEach((r, i) => { const fr = frameAt(r.d); r.g.position.copy(fr.p).addScaledVector(fr.n, r.lat + Math.sin(t * .7 + i) * 1.5); r.g.position.y = .2 + Math.sin(t * 5 + i) * .04; r.g.rotation.y = Math.atan2(-fr.t.x, -fr.t.z); });
});
A.onEnter = () => { RIG.lock = true; R.ph = 'grid'; R.d = 0; R.lat = 0; R.v = 0; RIVALS.forEach(r => { r.d = 0; r.v = 0; }); say('s_cayden_ride', 'Cayden', 'Speeders, let\'s ride!', { ifQuiet: true }); };
A.onExit = () => { RIG.y = 0; engineOn(false); };
st.desk = [new THREE.Vector3(0, 2.1, 2.3), new THREE.Vector3(0, 1.2, -6)];
