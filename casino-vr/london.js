// Virtual London ride (Scene 18 style): pedal through a twilight London with the family and the Jedi and Sith bot riders.
// Pedal by pumping your arms or holding a trigger (W / Up / mouse button on a flat screen).
import { THREE, rnd, pick, clamp, standee, hOf, me, say, sfx, PICK, station, area, onFrame, renderer, pulse, pulseAll, HANDS, handPos, mkCanvas, canvasTex, rr, MAT, box, tex, RIG, SANS, goStation, KEYS, BUTTONS, setRig, VRS, saveVR, toast, UI, confetti, pop, scene } from './core.js';
import { makeBoard, railButton, btnText, BOARDS, BTNS, redraw } from './craps.js';

const AX = 600, AZ = 0;
const A = area('london', AX, AZ, { r: 3, bg: '#232a52', fog: [35, 170], floor: false, noDogs: true, music: 'vo/music_rollin.mp3', musMul: 1.1 }); const G = A.grp;
const st = station('london', 'VR LONDON RIDE', AX, AZ - 1.15, 0, 'london', { place: 'Rooms', noSign: true }); st.grp.visible = false;
// the road (moves with you, its stripes scroll)
const roadC = mkCanvas(256, 512), roadT = canvasTex(roadC[0]); { const g = roadC[1]; g.fillStyle = '#3a3d48'; g.fillRect(0, 0, 256, 512); for (let i = 0; i < 400; i++) { g.fillStyle = `rgba(255,255,255,${rnd(0, .05)})`; g.fillRect(rnd(0, 256), rnd(0, 512), 2, 2); } g.fillStyle = '#e8e8e8'; g.fillRect(124, 0, 8, 220); g.fillStyle = '#e0c23a'; g.fillRect(10, 0, 6, 512); g.fillRect(240, 0, 6, 512); }
roadT.wrapS = roadT.wrapT = THREE.RepeatWrapping; roadT.repeat.set(1, 40); roadT.needsUpdate = true;
const road = new THREE.Mesh(new THREE.PlaneGeometry(12, 400), new THREE.MeshLambertMaterial({ map: roadT })); road.rotation.x = -Math.PI / 2; G.add(road);
const walkC = new THREE.MeshLambertMaterial({ color: '#8a8478' });
const walks = [-1, 1].map(s => { const m = new THREE.Mesh(new THREE.BoxGeometry(4, .15, 400), walkC); m.position.set(s * 8, .07, 0); G.add(m); return m; });
const lookRight = (() => { const [c, g] = mkCanvas(512, 128); g.fillStyle = '#fff'; g.font = `900 80px ${SANS}`; g.textAlign = 'center'; g.fillText('LOOK RIGHT →', 256, 95); const m = new THREE.Mesh(new THREE.PlaneGeometry(3, .75), new THREE.MeshBasicMaterial({ map: canvasTex(c), transparent: true, depthWrite: false })); m.rotation.x = -Math.PI / 2; m.position.set(-2.5, .02, -30); G.add(m); return m; })();
// terraces: Georgian fronts with lit windows and shopfronts
function facade(seed) { const [c, g] = mkCanvas(256, 512); const base = pick(['#c9b79a', '#a8836a', '#d8d0c0', '#8a5a48', '#e6e0d2']); g.fillStyle = base; g.fillRect(0, 0, 256, 512);
  for (let r = 0; r < 4; r++) for (let k = 0; k < 3; k++) { g.fillStyle = Math.random() < .55 ? '#ffd98a' : '#2a3050'; g.fillRect(28 + k * 76, 40 + r * 92, 46, 64); g.strokeStyle = '#f4f0e6'; g.lineWidth = 4; g.strokeRect(28 + k * 76, 40 + r * 92, 46, 64); }
  g.fillStyle = pick(['#14365a', '#7a1020', '#1f4a30', '#222']); g.fillRect(0, 410, 256, 102); g.fillStyle = '#ffe9a8'; g.font = `800 28px ${SANS}`; g.textAlign = 'center'; g.fillText(pick(['TEA ROOM', 'FISH & CHIPS', 'BOOKS', 'PUB', 'NEWSAGENT', 'BAKERY', 'THE DUCK']), 128, 445); g.fillStyle = '#ffd98a'; g.fillRect(30, 462, 196, 40); return canvasTex(c); }
const TEX = Array.from({ length: 8 }, facade);
const BLD = [];
for (let s of [-1, 1]) for (let i = 0; i < 22; i++) { const h = rnd(9, 15), w = 8; const m = new THREE.Mesh(new THREE.BoxGeometry(6, h, w), [new THREE.MeshLambertMaterial({ map: pick(TEX) }), new THREE.MeshLambertMaterial({ map: pick(TEX) }), new THREE.MeshLambertMaterial({ color: '#4a4440' }), walkC, walkC, walkC]);
  m.position.set(s * 13, h / 2, -i * 8); G.add(m); BLD.push(m); }
// phone boxes, lamps, guards
const red = new THREE.MeshPhongMaterial({ color: '#c41a1a', shininess: 60 });
const PROPS = [];
for (let i = 0; i < 10; i++) { const s = i % 2 ? 1 : -1, g = new THREE.Group(); g.position.set(s * 7, .15, -i * 18 - 6); G.add(g);
  if (i % 3 === 0) { box(g, .9, 2.4, .9, red, 0, 1.2, 0); } else { box(g, .12, 4, .12, MAT.dark, 0, 2, 0); const lamp = new THREE.Mesh(new THREE.SphereGeometry(.22, 10, 8), new THREE.MeshBasicMaterial({ color: '#ffe9a8' })); lamp.position.y = 4.1; g.add(lamp); }
  PROPS.push(g); }
const guardTex = (() => { const [c, g] = mkCanvas(128, 384); g.fillStyle = '#111'; g.beginPath(); g.ellipse(64, 70, 38, 66, 0, 0, 7); g.fill(); g.fillStyle = '#e8c3a0'; g.fillRect(46, 112, 36, 40); g.fillStyle = '#c41a1a'; g.fillRect(30, 150, 68, 120); g.fillStyle = '#d6a640'; for (let i = 0; i < 5; i++) g.fillRect(60, 160 + i * 22, 8, 8); g.fillStyle = '#111'; g.fillRect(36, 268, 24, 110); g.fillRect(68, 268, 24, 110); g.fillStyle = '#fff'; g.fillRect(28, 262, 72, 8); return canvasTex(c); })();
const GUARDS = [0, 1].map(i => { const m = new THREE.Mesh(new THREE.PlaneGeometry(.75, 2.25), new THREE.MeshLambertMaterial({ map: guardTex, transparent: true, alphaTest: .3, side: THREE.DoubleSide })); m.position.set(i ? 6.4 : -6.4, 1.28, -60 - i * 90); m.rotation.y = i ? -Math.PI / 2 : Math.PI / 2; G.add(m); return m; });
// landmarks: the clock tower and the big wheel
const tower = new THREE.Group(); G.add(tower); { const stone = new THREE.MeshLambertMaterial({ color: '#b89a64' }); box(tower, 8, 55, 8, stone, 0, 27.5, 0); box(tower, 9, 10, 9, stone, 0, 60, 0);
  const cone = new THREE.Mesh(new THREE.ConeGeometry(5.5, 16, 4), new THREE.MeshLambertMaterial({ color: '#3a4a3a' })); cone.position.y = 73; cone.rotation.y = Math.PI / 4; tower.add(cone);
  const [c, g] = mkCanvas(256, 256); g.fillStyle = '#f6efd8'; g.beginPath(); g.arc(128, 128, 120, 0, 7); g.fill(); g.strokeStyle = '#222'; g.lineWidth = 6; g.stroke(); for (let i = 0; i < 12; i++) { const a = i / 12 * 7; g.fillStyle = '#222'; g.fillRect(124 + Math.sin(a) * 100, 124 - Math.cos(a) * 100, 8, 8); } g.lineWidth = 8; g.beginPath(); g.moveTo(128, 128); g.lineTo(128, 50); g.moveTo(128, 128); g.lineTo(180, 128); g.stroke();
  const face = new THREE.Mesh(new THREE.CircleGeometry(3.6, 32), new THREE.MeshBasicMaterial({ map: canvasTex(c) })); face.position.set(0, 60, 4.55); tower.add(face); const f2 = face.clone(); f2.position.set(4.55, 60, 0); f2.rotation.y = Math.PI / 2; tower.add(f2); }
tower.position.set(-34, 0, -260);
const eye = new THREE.Group(); G.add(eye); { const rim = new THREE.Mesh(new THREE.TorusGeometry(30, .6, 8, 64), new THREE.MeshBasicMaterial({ color: '#cfe6ff' })); eye.add(rim); for (let i = 0; i < 16; i++) { const sp = new THREE.Mesh(new THREE.BoxGeometry(.2, 60, .2), new THREE.MeshBasicMaterial({ color: '#9ab' })); sp.rotation.z = i / 16 * Math.PI; eye.add(sp); const pod = new THREE.Mesh(new THREE.SphereGeometry(1, 8, 6), new THREE.MeshBasicMaterial({ color: pick(['#7fd3ff', '#ffd54a', '#ff7fc8']) })); const a = i / 16 * Math.PI * 2; pod.position.set(Math.cos(a) * 30, Math.sin(a) * 30, 0); eye.add(pod); } }
eye.position.set(55, 33, -470); eye.rotation.y = -1.2;
// neon grid sky
const sky = new THREE.Mesh(new THREE.SphereGeometry(300, 24, 12, 0, Math.PI * 2, 0, Math.PI / 2), new THREE.MeshBasicMaterial({ color: '#2b2f6a', side: THREE.BackSide, wireframe: true, transparent: true, opacity: .35, fog: false })); G.add(sky);
// traffic: buses and cabs coming the other way
function bus() { const g = new THREE.Group(); box(g, 2.5, 4.2, 10, red, 0, 2.4, 0); const win = new THREE.MeshBasicMaterial({ color: '#ffe9a8' }); box(g, 2.55, .7, 8.6, win, 0, 2.2, 0); box(g, 2.55, .7, 8.6, win, 0, 3.8, 0); return g; }
function cab() { const g = new THREE.Group(); box(g, 1.8, 1.2, 4.2, new THREE.MeshPhongMaterial({ color: '#111', shininess: 90 }), 0, .9, 0); box(g, 1.6, .7, 2.2, new THREE.MeshPhongMaterial({ color: '#222' }), 0, 1.75, .2); return g; }
const CARS = [bus(), cab(), cab(), bus()].map((m, i) => { m.position.set(3.2, 0, -60 - i * 70); G.add(m); return m; });
// riders: family on bikes plus Jedi and Sith bots
function bike(col) { const g = new THREE.Group(); const tm = new THREE.MeshPhongMaterial({ color: col, shininess: 80 }); for (const z of [-.55, .55]) { const w = new THREE.Mesh(new THREE.TorusGeometry(.34, .03, 8, 24), MAT.dark); w.rotation.y = Math.PI / 2; w.position.set(0, .35, z); g.add(w); }
  const f1 = box(g, .05, .05, 1.1, tm, 0, .65, 0); const f2 = box(g, .05, .6, .05, tm, 0, .5, .25); f2.rotation.x = -.3; const hb = box(g, .5, .04, .04, MAT.dark, 0, 1.0, -.5); return g; }
const RIDERS = [];
const RCAST = ['leanne', 'joe', 'danni', 'cayden', 'mom', 'stef'].filter(c => c !== me());
RCAST.forEach((c, i) => { const g = bike(pick(['#7fd3ff', '#ff7fc8', '#ffd54a', '#9fffb0'])); const s = standee(g, c, hOf(c) * .82, 0, .15, { y: .45 }); s.face = true; g.position.set(rnd(-4.2, 4.2) * .5 - 1.2, 0, -rnd(4, 40)); G.add(g); RIDERS.push({ g, s, c, v: rnd(5.5, 8), lane: rnd(-4.5, -.8) }); });
for (let i = 0; i < 4; i++) { const sith = i % 2; const g = bike(sith ? '#ff2a3a' : '#3aa8ff'); const s = standee(g, 'bot', .9, 0, .1, { y: .7 }); g.position.set(-3, 0, -rnd(10, 80)); G.add(g); RIDERS.push({ g, s, c: sith ? 'sith' : 'jedi', v: rnd(6, 9.5), lane: rnd(-4.5, -1) }); }
// your bike and dashboard
const ME = bike('#ffd54a'); G.add(ME); ME.children.forEach(o => { if (o.position.z > .3) o.visible = false; });
const LR = { v: 0, d: 0, pow: 0, key: false, ann: {}, guardCool: 0, rideOn: 0 };
const dashBoard = makeBoard(ME, -.55, 1.25, -.7, .5, 'VR LONDON', () => ({ right: `${(LR.v * 3.6).toFixed(0)} km/h`, sub: `Distance ${(LR.d / 1000).toFixed(2)} km`, subR: `Total ${(VRS.londonKm).toFixed(1)} km`,
  msg: renderer.xr.isPresenting ? 'Pump your arms (or hold a trigger) to pedal!' : 'Hold W, Up or the mouse button to pedal' }));
dashBoard.draw(); const dbMesh = ME.children[ME.children.length - 1]; dbMesh.scale.setScalar(.45);
BOARDS.push(dashBoard);
const bExit = railButton(ME, .22, .35, 1.0, -.55, btnText('EXIT', 'to casino'), () => goStation('back_london'), .7);
// input
const keys = {}; addEventListener('keydown', e => { if (RIG.area === 'london' && ['KeyW', 'ArrowUp', 'Space'].includes(e.code)) { keys[e.code] = true; e.preventDefault(); } }); addEventListener('keyup', e => { keys[e.code] = false; });
let mouseDown = false; renderer.domElement.addEventListener('pointerdown', () => mouseDown = true); addEventListener('pointerup', () => mouseDown = false);
const _hp = [new THREE.Vector3(), new THREE.Vector3()];
onFrame((dt, t) => {
  if (RIG.area !== 'london') return;
  // pedal power
  let pw = 0;
  if (renderer.xr.isPresenting) { HANDS.forEach((H, i) => { if (!H.src) return; const p = handPos(H); const vy = (p.y - _hp[i].y) / Math.max(dt, .001); _hp[i].copy(p); pw += Math.min(1.5, Math.abs(vy)) * .5; const gp = H.src.gamepad; if (gp && gp.buttons[0] && gp.buttons[0].value > .3) pw += gp.buttons[0].value * .9; }); }
  if (keys.KeyW || keys.ArrowUp || keys.Space || mouseDown) pw += 1;
  LR.pow += (clamp(pw, 0, 1.4) - LR.pow) * Math.min(1, dt * 2.5);
  const target = LR.pow * 11; LR.v += (target - LR.v) * dt * (target > LR.v ? .7 : .35); LR.d += LR.v * dt; VRS.londonKm += LR.v * dt / 1000;
  if (Math.floor(t) !== Math.floor(t - dt)) { UI.dirty = true; saveVR(); }
  const z = -LR.d; ME.position.set(-1.8, 0, z + .1); setRig(AX - 1.8, AZ + z, 0); RIG.y = 0;
  // pedal bob
  ME.children[0].rotation.x -= LR.v * dt / .34; ME.children[1].rotation.x -= LR.v * dt / .34;
  // move the world strips with you
  road.position.z = z - 120; roadT.offset.y = LR.d / 10 % 1; walks.forEach(w => w.position.z = z - 120); sky.position.z = z;
  for (const b of BLD) if (b.position.z > z + 15) b.position.z -= 176;
  for (const p of PROPS) if (p.position.z > z + 10) p.position.z -= 180;
  if (lookRight.position.z > z + 5) lookRight.position.z -= 220;
  for (const g of GUARDS) if (g.position.z > z + 8) g.position.z -= rnd(150, 260);
  if (tower.position.z > z + 40) tower.position.z -= 520; if (eye.position.z > z + 60) eye.position.z -= 600;
  for (const c of CARS) { c.position.z += 9 * dt; if (c.position.z > z + 20) c.position.z = z - rnd(140, 220); }
  for (const r of RIDERS) { r.g.position.z -= r.v * dt; r.g.position.x += (r.lane - r.g.position.x) * dt * .5; if (r.g.position.z > z + 12) r.g.position.z = z - rnd(30, 60); if (r.g.position.z < z - 70) r.g.position.z = z + 10; r.v = clamp(r.v + rnd(-.5, .5) * dt + (LR.v - r.v) * dt * .05, 4.5, 10);
    r.s.liftY = Math.abs(Math.sin(t * 6 + r.v)) * .02; }
  // things people say along the way
  LR.guardCool -= dt; for (const g of GUARDS) if (Math.abs(g.position.z - z) < 6 && LR.guardCool <= 0) { LR.guardCool = 25; say(pick(['l_guard_ayup', 'l_guard_duck']), 'Royal Guard Bot', 'Ay up, me duck.'); }
  const once = (k, d, id, who, txt) => { if (!LR.ann[k] && LR.d > d) { LR.ann[k] = 1; say(id, who, txt); } };
  once('bb', 120, me() === 'leanne' ? 'l_joe_bigben' : 'l_leanne_bigben', me() === 'leanne' ? 'Joe' : 'Leanne', me() === 'leanne' ? "Big Ben? He doesn't look that big." : 'On your right, Big Ben and the Houses of Parliament.');
  once('bus', 260, 'l_kane_bus', 'Kane', 'That bus has two floors!'); once('dan', 420, 'l_danni_go', 'Danni', 'Go, Dylan, go! Pedal, babe!'); once('jedi', 600, 'l_jedi_rideon', 'Jedi Bot', 'Ride on, Jedi family!');
  once('tea', 800, 'l_mom_tea', 'Nanna', 'Ooh, can we stop for a nice cup of tea, dears?'); once('spr', 1000, 'l_ann_sprint', 'Announcer', 'Sprint ahead! Five hundred metres!');
  if (LR.d > 1500 && !LR.ann.fin) { LR.ann.fin = 1; say('l_ann_finish', 'Announcer', 'Finish line ahead!'); setTimeout(() => { confetti(ME.localToWorld(new THREE.Vector3(0, 1.6, -1.5)), 120); pulseAll(.7, 200); toast('1.5 km ridden! Keep going as long as you like.', 5); }, 4000); }
});
A.onEnter = () => { RIG.lock = true; LR.d = 0; LR.v = 0; LR.ann = {}; say('l_ann_welcome', 'Announcer', 'Welcome, riders. Loading world. London.', { now: true }); setTimeout(() => say('ann_pedal', 'Announcer', 'Pedal to ride! Pump your arms, or hold the trigger.'), 3500); };
A.onExit = () => { saveVR(); };
st.desk = [new THREE.Vector3(0, 1.75, .9), new THREE.Vector3(0, 1.0, -6)];
