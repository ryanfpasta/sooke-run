// Virtual London ride (Scene 18 style): pedal through a twilight London with the family and the Jedi and Sith bot riders.
// Pedal by pumping your arms or holding a trigger (W / Up / mouse button on a flat screen).
import { THREE, rnd, pick, clamp, standee, hOf, me, say, sfx, PICK, station, area, onFrame, renderer, pulse, pulseAll, HANDS, handPos, mkCanvas, canvasTex, rr, MAT, box, tex, RIG, SANS, goStation, KEYS, BUTTONS, setRig, VRS, saveVR, toast, UI, confetti, pop, scene } from './core.js';
import { makeBoard, railButton, btnText, BOARDS, BTNS, redraw } from './craps.js';
import { addChips } from './core.js';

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
const RNAME = { leanne: 'Leanne', joe: 'Joe', danni: 'Danni', cayden: 'Cayden', mom: 'Nanna', stef: 'Stef', dylan: 'Dylan', jedi: 'Jedi Bot', sith: 'Sith Bot' };
function nameTag(g, txt, col) { const [c, x] = mkCanvas(256, 64); x.fillStyle = 'rgba(10,10,30,.75)'; rr(x, 2, 2, 252, 60, 26); x.fill(); x.fillStyle = col; x.font = `800 36px ${SANS}`; x.textAlign = 'center'; x.textBaseline = 'middle'; x.fillText(txt, 128, 34);
  const m = new THREE.Mesh(new THREE.PlaneGeometry(.7, .175), new THREE.MeshBasicMaterial({ map: canvasTex(c), transparent: true, depthWrite: false })); m.position.y = 2.25; g.add(m); return m; }
const RCAST = ['leanne', 'joe', 'danni', 'cayden', 'mom', 'stef'].filter(c => c !== me());
RCAST.forEach((c, i) => { const g = bike(pick(['#7fd3ff', '#ff7fc8', '#ffd54a', '#9fffb0'])); const s = standee(g, c, hOf(c) * .82, 0, .15, { y: .45 }); s.face = true; g.position.set(rnd(-4.2, 4.2) * .5 - 1.2, 0, -rnd(4, 40)); G.add(g); RIDERS.push({ g, s, c, v: rnd(5.5, 8), lane: rnd(-4.5, -.8), name: RNAME[c] || c }); });
for (let i = 0; i < 4; i++) { const sith = i % 2; const g = bike(sith ? '#ff2a3a' : '#3aa8ff'); const s = standee(g, 'bot', .9, 0, .1, { y: .7 }); g.position.set(-3, 0, -rnd(10, 80)); G.add(g); RIDERS.push({ g, s, c: sith ? 'sith' : 'jedi', v: rnd(6, 9.5), lane: rnd(-4.5, -1), name: (sith ? 'Sith Bot ' : 'Jedi Bot ') + (i + 1) }); }
RIDERS.forEach(r => { r.tag = nameTag(r.g, r.name, r.c === 'sith' ? '#ff6b6b' : r.c === 'jedi' ? '#7fd3ff' : '#ffd54a'); });
// your bike and dashboard
const ME = bike('#ffd54a'); G.add(ME); ME.children.forEach(o => { if (o.position.z > .3) o.visible = false; });
const LR = { v: 0, d: 0, pow: 0, key: false, ann: {}, guardCool: 0, rideOn: 0, race: 'free', t: 0, count: 0, x: -1.8, boost: 0, draft: false, place: 0, best: VRS.londonBest || 0 };
const GD = { on: false, ph: 'off', t: 0, you: 0, him: 0, hearts: 3, next: 420, n: 0, open: 0, high: 0, side: 0, x: 0, dz: -6, hitCool: 0, target: new THREE.Vector3(), off: new THREE.Vector3(), click: 0 };
const RACE_D = 2000; // metres from the start to the finish line under the clock tower
const ord = n => n + (n % 10 === 1 && n !== 11 ? 'st' : n % 10 === 2 && n !== 12 ? 'nd' : n % 10 === 3 && n !== 13 ? 'rd' : 'th');
function placeNow() { return 1 + RIDERS.filter(r => r.d > LR.d).length; }
const dashBoard = makeBoard(ME, -.55, 1.25, -.7, .5, 'LONDON GRAND PRIX', () => {
  if (GD.on && GD.ph !== 'leave') return { right: '♥'.repeat(Math.max(0, GD.hearts)) + '♡'.repeat(3 - Math.max(0, GD.hearts)), rightCol: '#ff6b6b', sub: `SABER DUEL · hits on the guard ${GD.you}/3`, subR: LR.race === 'race' ? `${ord(LR.place)} · ${Math.max(0, (RACE_D - LR.d) / 1000).toFixed(2)} km` : '', msg: GD.open > 0 ? 'He glows: STRIKE HIM NOW!' : GD.ph === 'wind' || GD.ph === 'strike' ? 'BLOCK: put your blade on the red ring!' : 'Keep pedalling. Watch for the red ring...' };
  if (LR.race === 'count') return { right: `${(LR.v * 3.6).toFixed(0)} km/h`, sub: 'Race to Big Ben: 2 km', msg: 'Get ready... ' + Math.max(1, Math.ceil(LR.count)) };
  if (LR.race === 'race') { const ahead = RIDERS.filter(r => r.d > LR.d).sort((a, b) => a.d - b.d)[0]; return { right: `${ord(LR.place)} of ${RIDERS.length + 1}`, rightCol: LR.place === 1 ? '#7dff9a' : '#fff',
    sub: `${(LR.v * 3.6).toFixed(0)} km/h · ${Math.max(0, (RACE_D - LR.d) / 1000).toFixed(2)} km to go`, subR: LR.boost > 0 ? 'PARTY DRIVE!' : LR.draft ? 'DRAFTING +' : fmt(LR.t),
    msg: ahead ? `Catch ${ahead.name}: ${Math.round(ahead.d - LR.d)} m ahead. Grab the gold rings for a boost!` : "You're in the lead! Hold them off!" }; }
  if (LR.race === 'done') return { right: `${ord(LR.final)} place`, rightCol: LR.final <= 3 ? '#ffd54a' : '#fff', sub: `Time ${fmt(LR.finT)}${LR.newBest ? ' NEW BEST!' : ''}`, subR: LR.best ? 'Best ' + fmt(LR.best) : '', msg: `+${LR.prize} Freak Chips. Keep riding, or press RACE AGAIN.` };
  return { right: `${(LR.v * 3.6).toFixed(0)} km/h`, sub: `Distance ${(LR.d / 1000).toFixed(2)} km`, subR: `Total ${(VRS.londonKm).toFixed(1)} km`, msg: 'Press RACE to race the family and the bots to Big Ben!' }; });
const fmt = s => `${Math.floor(s / 60)}:${String(Math.floor(s % 60)).padStart(2, '0')}`;
dashBoard.draw(); const dbMesh = ME.children[ME.children.length - 1]; dbMesh.scale.setScalar(.45);
BOARDS.push(dashBoard);
const bExit = railButton(ME, .22, .35, 1.0, -.55, btnText('EXIT', 'to casino'), () => goStation('back_london'), .7);
railButton(ME, .22, .1, 1.0, -.55, btnText(() => LR.race === 'race' || LR.race === 'count' ? 'RACING' : LR.race === 'done' ? 'RACE AGAIN' : 'RACE', 'to Big Ben'), () => { if (LR.race !== 'race' && LR.race !== 'count') startRace(); }, .7);
// the finish: an arch over the road and the clock tower right behind it
const FIN = new THREE.Group(); G.add(FIN); FIN.position.set(0, 0, -RACE_D);
{ const pole = new THREE.MeshPhongMaterial({ color: '#d9a93e', shininess: 80 }); box(FIN, .4, 6, .4, pole, -5.8, 3, 0); box(FIN, .4, 6, .4, pole, 5.8, 3, 0);
  const [c, g] = mkCanvas(1024, 160); for (let i = 0; i < 32; i++) for (let j = 0; j < 5; j++) { g.fillStyle = (i + j) % 2 ? '#111' : '#fff'; g.fillRect(i * 32, j * 32, 32, 32); } g.fillStyle = '#c41a1a'; g.fillRect(250, 20, 524, 120); g.fillStyle = '#fff'; g.font = `900 96px ${SANS}`; g.textAlign = 'center'; g.textBaseline = 'middle'; g.fillText('FINISH', 512, 84);
  const ban = new THREE.Mesh(new THREE.PlaneGeometry(12, 1.9), new THREE.MeshBasicMaterial({ map: canvasTex(c), side: THREE.DoubleSide })); ban.position.y = 5.6; FIN.add(ban);
  const line = new THREE.Mesh(new THREE.PlaneGeometry(12, .6), new THREE.MeshBasicMaterial({ map: canvasTex(c) })); line.rotation.x = -Math.PI / 2; line.position.y = .02; FIN.add(line); }
const tower2 = tower.clone(); tower2.position.set(-24, 0, -RACE_D - 40); G.add(tower2);
// gold boost rings on the road (Party Drive!)
const ringMat = new THREE.MeshBasicMaterial({ color: '#ffd54a', transparent: true, opacity: .9 });
const RINGS = Array.from({ length: 16 }, (_, i) => { const m = new THREE.Mesh(new THREE.TorusGeometry(.5, .07, 8, 24), ringMat); m.position.set(rnd(-4.2, -.8), 1.0, -(140 + i * 115)); G.add(m); return m; });
function startRace() { GD.next = 380; LR.race = 'count'; LR.count = 3.5; LR.d = 0; LR.v = 0; LR.t = 0; LR.boost = 0; LR.x = -1.8; LR.ann = {}; LR.lastPlace = 0;
  RIDERS.forEach((r, i) => { r.d = 9 - i * 1.7 + rnd(-.4, .4); r.lane = -4.2 + (i % 5) * .8; r.g.position.x = r.lane; r.base = r.c === 'sith' ? rnd(9.4, 10.4) : r.c === 'jedi' ? rnd(8.8, 9.8) : rnd(7.6, 9.2); r.v = 0; r.surge = 0; r.tag.visible = true; });
  RINGS.forEach((m, i) => { m.visible = true; m.position.set(rnd(-4.2, -.8), 1.0, -(140 + i * 115)); });
  say('race_ready', 'Announcer', 'Riders, take your marks! The London Grand Prix. First to Big Ben wins!', { now: true }); UI.dirty = true; }
function finishRace() { LR.race = 'done'; LR.final = LR.place; LR.finT = LR.t; LR.prize = [300, 150, 75][LR.final - 1] || 25; addChips(LR.prize);
  LR.newBest = !LR.best || LR.t < LR.best; if (LR.newBest) { LR.best = LR.t; VRS.londonBest = LR.t; saveVR(); }
  if (LR.final === 1) { say('race_win', 'Announcer', 'Winner! First across the line at Big Ben!', { now: true }); setTimeout(() => say('s_party_drive', 'Dylan', 'Engage Party Drive!'), 2500); }
  else say('race_fin', 'Announcer', 'Across the line! Nice ride!', { now: true });
  pop(ME, ord(LR.final).toUpperCase() + '!', 0, 2.0, -2.2, 1.6, 4); confetti(ME.localToWorld(new THREE.Vector3(0, 1.8, -2)), LR.final <= 3 ? 220 : 80); pulseAll(.8, 300); UI.dirty = true; }
// input
const keys = {}; addEventListener('keydown', e => { if (RIG.area === 'london' && ['KeyW', 'ArrowUp', 'Space', 'KeyA', 'KeyD', 'ArrowLeft', 'ArrowRight'].includes(e.code)) { keys[e.code] = true; e.preventDefault(); } }); addEventListener('keyup', e => { keys[e.code] = false; });
let mouseDown = false; renderer.domElement.addEventListener('pointerdown', () => mouseDown = true); addEventListener('pointerup', () => mouseDown = false);
const _hp = [new THREE.Vector3(), new THREE.Vector3()];
onFrame((dt, t) => {
  if (RIG.area !== 'london') return;
  // pedal power
  let pw = 0;
  if (renderer.xr.isPresenting) { HANDS.forEach((H, i) => { if (!H.src) return; const p = handPos(H); const vy = (p.y - _hp[i].y) / Math.max(dt, .001); _hp[i].copy(p); pw += Math.min(1.5, Math.abs(vy)) * .5; const gp = H.src.gamepad; if (gp && gp.buttons[0] && gp.buttons[0].value > .3) pw += gp.buttons[0].value * .9; }); }
  if (keys.KeyW || keys.ArrowUp || keys.Space || mouseDown) pw += 1;
  LR.pow += (clamp(pw, 0, 1.4) - LR.pow) * Math.min(1, dt * 2.5);
  // steer: left/right keys, A/D, or either thumbstick
  let steer = (keys.KeyA || keys.ArrowLeft ? -1 : 0) + (keys.KeyD || keys.ArrowRight ? 1 : 0);
  if (renderer.xr.isPresenting) HANDS.forEach(H => { const gp = H.src && H.src.gamepad; if (gp && gp.axes && gp.axes.length >= 4 && Math.abs(gp.axes[2]) > .2) steer += gp.axes[2]; });
  LR.x = clamp(LR.x + clamp(steer, -1, 1) * 3 * dt, -4.4, -.5);
  const racing = LR.race === 'race';
  if (LR.race === 'count') { const c0 = Math.ceil(LR.count); LR.count -= dt; if (Math.ceil(LR.count) !== c0 && c0 <= 3 && c0 >= 1) { pop(ME, String(c0), 0, 1.9, -2.2, .9, .9); sfx('tick'); }
    if (LR.count <= 0) { LR.race = 'race'; pop(ME, 'GO!', 0, 1.9, -2.2, 1.2, 1.2, '#7dff9a'); say('race_go', 'Announcer', 'Go! Race to Big Ben!', { now: true }); pulseAll(.6, 150); } }
  // drafting: tuck in right behind another rider for a free speed bump
  LR.draft = racing && RIDERS.some(r => r.d - LR.d > .6 && r.d - LR.d < 4.5 && Math.abs(r.g.position.x - LR.x) < .8);
  if (LR.boost > 0) LR.boost -= dt;
  const target = LR.pow * 11 * (LR.boost > 0 ? 1.4 : 1) * (LR.draft ? 1.12 : 1); LR.v += (target - LR.v) * dt * (target > LR.v ? .7 : .35); LR.d += LR.v * dt; VRS.londonKm += LR.v * dt / 1000;
  if (racing) { LR.t += dt; for (const m of RINGS) if (m.visible && Math.abs(m.position.z + LR.d) < 1.2 && Math.abs(m.position.x - LR.x) < 1.0) { m.visible = false; LR.boost = 4; sfx('ding'); pulseAll(.7, 120); confetti(ME.localToWorld(new THREE.Vector3(0, 1.2, -1.2)), 30); if (!LR.ann.boost) { LR.ann.boost = 1; say('s_party_drive', 'Dylan', 'Engage Party Drive!', { now: true }); } }
    for (const r of RIDERS) { const toGo = RACE_D - r.d; r.surge = toGo < 350 ? 1.08 : 1; // everyone sprints for the line
      const rubber = clamp((LR.d - r.d) / 50, -.15, .15); // keep the pack close, so the race stays a race
      r.v += (r.base * r.surge * (1 + rubber) + Math.sin(LR.t * .3 + r.base * 7) * .4 - r.v) * dt * .6; r.d += r.v * dt; }
    LR.place = placeNow(); if (LR.lastPlace && LR.place < LR.lastPlace && LR.place <= 3 && !LR.ann['p' + LR.place]) { LR.ann['p' + LR.place] = 1; if (LR.place === 1) say('race_lead', 'Announcer', "You're in the lead!", { now: true }); }
    LR.lastPlace = LR.place; if (LR.d >= RACE_D) finishRace(); }
  if (LR.race === 'count') { LR.v = 0; LR.d = 0; } // hold on the grid
  if (Math.floor(t) !== Math.floor(t - dt)) { UI.dirty = true; saveVR(); }
  const z = -LR.d; ME.position.set(LR.x, 0, z + .1); ME.rotation.z = -clamp(steer, -1, 1) * .08; setRig(AX + LR.x, AZ + z, 0); RIG.y = 0;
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
  const raceMode = LR.race === 'race' || LR.race === 'count';
  for (const m of RINGS) if (m.visible) m.rotation.y += dt * 2;
  for (const r of RIDERS) { if (raceMode) { r.g.position.z = -r.d; r.g.position.x += (r.lane - r.g.position.x) * dt * .5; if (Math.random() < dt * .1) r.lane = clamp(r.lane + rnd(-1, 1), -4.4, -.6); r.s.liftY = Math.abs(Math.sin(t * 6 + r.v)) * .02; continue; }
    r.g.position.z -= r.v * dt; r.g.position.x += (r.lane - r.g.position.x) * dt * .5; if (r.g.position.z > z + 12) r.g.position.z = z - rnd(30, 60); if (r.g.position.z < z - 70) r.g.position.z = z + 10; r.v = clamp(r.v + rnd(-.5, .5) * dt + (LR.v - r.v) * dt * .05, 4.5, 10);
    r.s.liftY = Math.abs(Math.sin(t * 6 + r.v)) * .02; }
  // things people say along the way
  LR.guardCool -= dt; for (const g of GUARDS) if (Math.abs(g.position.z - z) < 6 && LR.guardCool <= 0) { LR.guardCool = 25; say(pick(['l_guard_ayup', 'l_guard_duck']), 'Royal Guard Bot', 'Ay up, me duck.'); }
  const once = (k, d, id, who, txt) => { if (!LR.ann[k] && LR.d > d) { LR.ann[k] = 1; say(id, who, txt); } };
  once('bb', 120, me() === 'leanne' ? 'l_joe_bigben' : 'l_leanne_bigben', me() === 'leanne' ? 'Joe' : 'Leanne', me() === 'leanne' ? "Big Ben? He doesn't look that big." : 'On your right, Big Ben and the Houses of Parliament.');
  once('bus', 260, 'l_kane_bus', 'Kane', 'That bus has two floors!'); once('dan', 420, 'l_danni_go', 'Danni', 'Go, Dylan, go! Pedal, babe!'); once('jedi', 600, 'l_jedi_rideon', 'Jedi Bot', 'Ride on, Jedi family!');
  once('tea', 800, 'l_mom_tea', 'Nanna', 'Ooh, can we stop for a nice cup of tea, dears?'); if (LR.race === 'free') once('spr', 1000, 'l_ann_sprint', 'Announcer', 'Sprint ahead! Five hundred metres!');
  if (LR.race === 'race' && LR.d > RACE_D - 300 && !LR.ann.fin) { LR.ann.fin = 1; say('l_ann_finish', 'Announcer', 'Finish line ahead!'); }
  if (LR.race === 'free' && LR.d > 1500 && !LR.ann.fin) { LR.ann.fin = 1; say('l_ann_finish', 'Announcer', 'Finish line ahead!'); setTimeout(() => { confetti(ME.localToWorld(new THREE.Vector3(0, 1.6, -1.5)), 120); pulseAll(.7, 200); toast('1.5 km ridden! Keep going as long as you like.', 5); }, 4000); }
});
A.onEnter = () => { GD.next = 380; RIG.lock = true; LR.d = 0; LR.v = 0; LR.ann = {}; LR.x = -1.8; setTimeout(() => { if (RIG.area === 'london' && LR.race === 'free') startRace(); }, 7000); LR.race = 'free'; RIDERS.forEach(r => r.d = 0); say('l_ann_welcome', 'Announcer', 'Welcome, riders. Loading world. London.', { now: true }); setTimeout(() => say('ann_pedal', 'Announcer', 'Pedal to ride! Pump your arms, or hold the trigger.'), 3500); };
A.onExit = () => { saveVR(); };
st.desk = [new THREE.Vector3(0, 1.75, .9), new THREE.Vector3(0, 1.0, -6)];

// =====================================================================================================
// ROYAL GUARD SABER DUELS: now and then a Royal Guard bot pedals up on your right with a red saber.
// Block his swings by putting your blade on the red ring, then strike him while he glows. Three hits
// knock him off his bike (Party Drive boost + chips); three hits on you and he rides off laughing.
// =====================================================================================================
import { SABER, setSaber, saberColor } from './saber.js';
import { camW, camera } from './core.js';
const GB = bike('#c41a1a'); GB.visible = false; G.add(GB);
const gMan = new THREE.Mesh(new THREE.PlaneGeometry(.62, 1.85), new THREE.MeshLambertMaterial({ map: guardTex, alphaTest: .3, side: THREE.DoubleSide })); gMan.position.set(0, 1.35, .1); GB.add(gMan);
const gTag = nameTag(GB, 'Royal Guard', '#ff6b6b');
const gGlow = new THREE.Mesh(new THREE.PlaneGeometry(.8, 2.0), new THREE.MeshBasicMaterial({ color: '#ffd54a', transparent: true, opacity: 0, blending: THREE.AdditiveBlending, depthWrite: false, side: THREE.DoubleSide })); gGlow.position.set(0, 1.35, .08); GB.add(gGlow);
const gSab = new THREE.Group(); G.add(gSab); gSab.visible = false;
{ const c = new THREE.Mesh(new THREE.CylinderGeometry(.009, .009, .9, 8), new THREE.MeshBasicMaterial({ color: '#fff0f0' })); c.position.y = .45; gSab.add(c);
  const gl = new THREE.Mesh(new THREE.CylinderGeometry(.028, .028, .92, 10), new THREE.MeshBasicMaterial({ color: '#ff2030', transparent: true, opacity: .55, blending: THREE.AdditiveBlending, depthWrite: false })); gl.position.y = .45; gSab.add(gl);
  const h = new THREE.Mesh(new THREE.CylinderGeometry(.02, .02, .22, 10), MAT.dark); h.position.y = -.08; gSab.add(h); }
const ring = new THREE.Mesh(new THREE.RingGeometry(.11, .16, 28), new THREE.MeshBasicMaterial({ color: '#ff4040', transparent: true, opacity: 0, side: THREE.DoubleSide, depthWrite: false })); G.add(ring);
const flash = new THREE.Mesh(new THREE.PlaneGeometry(2, 2), new THREE.MeshBasicMaterial({ color: '#ff2030', transparent: true, opacity: 0, depthTest: false, depthWrite: false })); flash.renderOrder = 99; flash.frustumCulled = false; scene.add(flash);
VRS.guardWins = VRS.guardWins || 0;
const Y1 = new THREE.Vector3(0, 1, 0), _h = new THREE.Vector3(), _d = new THREE.Vector3(), _b0 = new THREE.Vector3(), _b1 = new THREE.Vector3(), _hd = new THREE.Vector3();
function segPoint(a, b, p) { const ab = _d.subVectors(b, a), t = clamp(_hd.subVectors(p, a).dot(ab) / Math.max(1e-6, ab.lengthSq()), 0, 1); return a.clone().addScaledVector(ab, t).distanceTo(p); }
function guardStart() { Object.assign(GD, { on: true, ph: 'arrive', t: 0, you: 0, him: 0, hearts: 3, open: 0, dz: -9 }); GB.visible = true; gSab.visible = true; setSaber(true); saberColor('#3aa8ff');
  say(pick(['l_guard_ayup', 'l_guard_duck']), 'Royal Guard Bot', 'Ay up, me duck.', { now: true }); setTimeout(() => say('guard_duel', 'Royal Guard Bot', 'Draw your saber, cyclist. En garde!'), 1800);
  toast(renderer.xr.isPresenting ? 'A Royal Guard wants a duel! Your saber is in your right hand: block the red ring, then hit him when he glows.' : 'Saber duel! Point the mouse at the red ring to block, then click the guard when he glows.', 6); UI.dirty = true; }
function guardEnd(won) { GD.ph = 'leave'; GD.t = 0; ring.material.opacity = 0; gGlow.material.opacity = 0; setTimeout(() => { if (!GD.on || GD.ph === 'leave') setSaber(false); }, 1200);
  if (won) { VRS.guardWins++; saveVR(); addChips(50); LR.boost = 4; say('guard_lose', 'Royal Guard Bot', 'Hmph. Jolly good show. Off you pop!', { now: true }); pop(ME, 'GUARD DEFEATED!', 0, 2.0, -2.2, 1.5, 2.5, '#7dff9a'); confetti(ME.localToWorld(new THREE.Vector3(1.2, 1.5, -.6)), 90); pulseAll(.8, 200); toast('Guard knocked off his bike! +50 chips and a Party Drive boost', 4); }
  else { say('guard_win', 'Royal Guard Bot', "Ha! Tally ho! Better luck next time, me duck!", { now: true }); toast('The guard got you three times. He rides off laughing.', 4); }
  GD.next = LR.d + (LR.race === 'race' ? 520 : 450); UI.dirty = true; }
function guardTick(dt, t) {
  if (!GD.on) { if (LR.d > GD.next && LR.v > 3 && LR.race !== 'count' && !(LR.race === 'race' && RACE_D - LR.d < 250)) guardStart(); return; }
  GD.t += dt; GD.hitCool = Math.max(0, GD.hitCool - dt); flash.material.opacity = Math.max(0, flash.material.opacity - dt * 2);
  if (flash.material.opacity > 0) { flash.position.copy(camW); (renderer.xr.isPresenting ? renderer.xr.getCamera() : camera).getWorldDirection(_d); flash.position.addScaledVector(_d, .3); flash.lookAt(camW); }
  // ride alongside on your right
  const wantDz = GD.ph === 'leave' ? (GD.won ? 12 : -25) : (renderer.xr.isPresenting ? -.35 : -1.6); GD.dz += (wantDz - GD.dz) * dt * (GD.ph === 'leave' ? .6 : 1.4);
  GB.position.set(LR.x + 1.25, 0, -LR.d + GD.dz); GB.children[0].rotation.x -= LR.v * dt / .34; GB.children[1].rotation.x -= LR.v * dt / .34; gMan.position.y = 1.35 + Math.sin(t * 6) * .015;
  if (GD.ph === 'leave') { GB.rotation.z = GD.won ? Math.min(1.3, GB.rotation.z + dt * 1.5) : 0; gSab.visible = false; if (GD.t > 4) { GD.on = false; GB.visible = false; GB.rotation.z = 0; } return; }
  // where you are (in this room's coordinates)
  const head = G.worldToLocal(camW.clone()); const sb = G.worldToLocal(SABER.base.clone()), st2 = G.worldToLocal(SABER.tip.clone());
  const hand = _h.set(GB.position.x - .22, 1.3, GB.position.z + .05);
  if (GD.ph === 'arrive') { gSab.position.copy(hand); gSab.quaternion.setFromUnitVectors(Y1, _d.set(-.2, 1, .1).normalize()); if (GD.t > 3) { GD.ph = 'idle'; GD.t = 0; } return; }
  if (GD.ph === 'idle') { gSab.position.copy(hand); gSab.quaternion.setFromUnitVectors(Y1, _d.set(-.3, 1, .15).normalize());
    if (GD.t > (GD.open > 0 ? 1.3 : .7)) { GD.ph = 'wind'; GD.t = 0; GD.high = Math.random() < .5 ? 1 : 0; { const vr = renderer.xr.isPresenting; GD.off.set(head.x - LR.x + (vr ? rnd(.05, .3) : rnd(.1, .45)), head.y - (vr ? (GD.high ? .1 : .45) : (GD.high ? .05 : .3)), head.z + LR.d - (vr ? .45 : 1.1)); } ring.material.opacity = 0; } }
  if (GD.ph === 'wind' || GD.ph === 'strike') { GD.target.set(LR.x + GD.off.x, GD.off.y, -LR.d + GD.off.z); ring.position.copy(GD.target); ring.lookAt(camW); }
  if (GD.ph === 'wind') { const u = Math.min(1, GD.t / .9); ring.material.opacity = u * .9; ring.scale.setScalar(1.6 - u * .6);
    gSab.position.copy(hand).add(_b0.set(.05, .15, 0)); gSab.quaternion.setFromUnitVectors(Y1, _d.set(.1, 1, -.4).normalize()); if (GD.t > .9) { GD.ph = 'strike'; GD.t = 0; sfx('whoosh'); } }
  if (GD.ph === 'strike') { const u = Math.min(1, GD.t / .35); const dir = _d.subVectors(GD.target, hand).normalize(); const up = _b0.set(.1, 1, -.4).normalize(); dir.lerp(up, 1 - u).normalize();
    gSab.position.copy(hand); gSab.quaternion.setFromUnitVectors(Y1, dir);
    // blocked? your blade crosses the red ring
    if (SABER.on && segPoint(sb, st2, GD.target) < .16) { GD.ph = 'block'; GD.t = 0; ring.material.opacity = 0; sfx('knock', 1.2); sfx('slap', .6); if (SABER.H) pulse(SABER.H, 1, 80); confetti(G.localToWorld(GD.target.clone()), 25); GD.open = 1.4; say('guard_block', 'Royal Guard Bot', 'Blimey! Well blocked!', { ifQuiet: true }); }
    else if (u >= 1) { GD.hearts--; GD.him++; ring.material.opacity = 0; flash.material.opacity = .45; sfx('lose'); pulseAll(.9, 160); LR.v *= .7; GD.ph = 'idle'; GD.t = 0; if (GD.hearts <= 0) { GD.won = false; guardEnd(false); } UI.dirty = true; } }
  if (GD.ph === 'block') { gSab.position.copy(hand); gSab.quaternion.setFromUnitVectors(Y1, _d.set(.4, 1, .3).normalize()); if (GD.t > .25) { GD.ph = 'idle'; GD.t = 0; } }
  // your strike: while he glows, slash his body
  GD.open = Math.max(0, GD.open - dt); gGlow.material.opacity = GD.open > 0 ? .25 + Math.sin(t * 18) * .12 : 0;
  if (GD.open > 0 && GD.hitCool === 0 && SABER.on) { _b0.set(GB.position.x, .8, GB.position.z); _b1.set(GB.position.x, 2.0, GB.position.z);
    const near = Math.min(segPoint(_b0, _b1, st2), segPoint(_b0, _b1, sb.clone().lerp(st2, .6)));
    const hitIt = renderer.xr.isPresenting ? (near < .22 && SABER.speed > 1.2) : (GD.click === 1 || near < .5); GD.click = 0;
    if (hitIt) { GD.you++; GD.open = 0; GD.hitCool = .6; sfx('slap', 1.2); sfx('crowd', .5); if (SABER.H) pulse(SABER.H, 1, 120); gMan.rotation.z = .3; setTimeout(() => gMan.rotation.z = 0, 300);
      pop(ME, 'HIT ' + GD.you + '/3', .9, 2.0, -1.2, .7, 1.2, '#7dff9a'); UI.dirty = true; if (GD.you >= 3) { GD.won = true; guardEnd(true); } } }
}
onFrame((dt, t) => { if (RIG.area !== 'london') { if (GD.on) { GD.on = false; GB.visible = false; gSab.visible = false; ring.material.opacity = 0; setSaber(false); } return; } guardTick(dt, t); });
// desktop: swipe with the mouse button held to strike while he glows
const _rc = new THREE.Raycaster(), _m2 = new THREE.Vector2();
renderer.domElement.addEventListener('pointerdown', e => { if (RIG.area !== 'london' || !GD.on || GD.open <= 0 || renderer.xr.isPresenting) return; const r = renderer.domElement.getBoundingClientRect(); _m2.set((e.clientX - r.left) / r.width * 2 - 1, -(e.clientY - r.top) / r.height * 2 + 1); _rc.setFromCamera(_m2, camera); if (_rc.intersectObjects([gMan, gGlow], false).length) GD.click = 1; });
if (location.search.includes('debug')) setTimeout(() => { if (window.DBG) Object.assign(window.DBG, { GD, guardStart, LR, GB, ring, GRP: G, camW }); }, 500);
