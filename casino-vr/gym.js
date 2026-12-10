// Darth Sanchez's gym lair: a silly saber duel with Ryan (water breaks, heart-rate checks) and saber training with a remote droid.
import { THREE, rnd, pick, clamp, standee, say, sfx, PICK, station, area, door, onFrame, renderer, pulse, pulseAll, confetti, pop, addChips, toast, UI, mkCanvas, canvasTex, rr, MAT, box, tex, VRS, saveVR, KEYS, BUTTONS, RIG, SANS, me, goStation, camW, scene, WORLD } from './core.js';
import { makeBoard, railButton, btnText, BOARDS, BTNS, redraw } from './craps.js';
import { SABER, setSaber, segDist, saberColor } from './saber.js';
import { person } from './life.js';

const AX = 300, AZ = 0;
const A = area('gym', AX, AZ, { r: 5.2, bg: '#0a0a12', fog: [9, 22], floorCol: '#1c1c24', noDogs: false });
const G = A.grp;
// walls with red neon, equipment, bots on treadmills
const wallTex = (() => { const [c, g] = mkCanvas(2048, 512); g.fillStyle = '#121219'; g.fillRect(0, 0, 2048, 512); for (let i = 0; i < 8; i++) { g.fillStyle = i % 2 ? '#1a1a24' : '#15151d'; g.fillRect(i * 256, 0, 256, 512); }
  g.strokeStyle = '#ff2a3a'; g.lineWidth = 10; g.shadowColor = '#ff2a3a'; g.shadowBlur = 30; g.beginPath(); g.moveTo(0, 120); g.lineTo(2048, 120); g.moveTo(0, 440); g.lineTo(2048, 440); g.stroke();
  g.font = `900 120px ${SANS}`; g.fillStyle = '#ff4a5a'; g.textAlign = 'center'; g.fillText('FREAKINATOR GYM', 512, 300); g.fillText('98% OPTIMIZED', 1536, 300); return canvasTex(c); })();
wallTex.wrapS = THREE.RepeatWrapping; wallTex.repeat.set(-2, 1);
const wall = new THREE.Mesh(new THREE.CylinderGeometry(6.5, 6.5, 4, 48, 1, true), new THREE.MeshBasicMaterial({ map: wallTex, side: THREE.BackSide })); wall.position.y = 2; G.add(wall);
const RUN = [];
const rubber = new THREE.MeshLambertMaterial({ color: '#26262e' }), steel = new THREE.MeshPhongMaterial({ color: '#8a8f99', shininess: 90 });
for (const [x, z, ry] of [[-4.2, -2.2, .6], [-4.8, .4, 1.4], [4.4, -2, -.6]]) { const t = new THREE.Group(); t.position.set(x, 0, z); t.rotation.y = ry; G.add(t); box(t, .8, .18, 1.8, rubber, 0, .09, 0); box(t, .06, 1.1, .06, steel, -.36, .6, -.8); box(t, .06, 1.1, .06, steel, .36, .6, -.8); box(t, .8, .25, .1, MAT.dark, 0, 1.15, -.8);
  const b = standee(t, 'bot', .9, 0, .1, { y: .18 }); b.face = false; RUN.push(b); }
for (let i = 0; i < 5; i++) { const db = new THREE.Mesh(new THREE.CylinderGeometry(.06, .06, .35, 12), MAT.dark); db.rotation.z = Math.PI / 2; db.position.set(3.2 + (i % 2) * .3, .3 + Math.floor(i / 2) * .3, 2.6); G.add(db); }
const bag = new THREE.Mesh(new THREE.CylinderGeometry(.22, .22, 1.1, 16), new THREE.MeshPhongMaterial({ color: '#7a1020' })); bag.position.set(-3.4, 1.4, 2.4); G.add(bag);
const coach = standee(G, 'bot', 1.1, 2.4, -3.6); person(coach, 'coach', { r: 2.2, onGreet: () => say('g_coach_rep', 'Coach Bot', 'One more rep!', { ifQuiet: true }), onTouch: () => say('g_coach_more', 'Coach Bot', 'Then do one more!', { now: true }) });
// heart-rate screen
const hrC = mkCanvas(512, 256), hrT = canvasTex(hrC[0]); const hr = new THREE.Mesh(new THREE.PlaneGeometry(1.4, .7), new THREE.MeshBasicMaterial({ map: hrT })); hr.position.set(0, 3.0, -5.6); G.add(hr);
let HR = 98; function drawHR() { const g = hrC[1]; g.fillStyle = '#05050a'; g.fillRect(0, 0, 512, 256); g.strokeStyle = '#ff2a3a'; g.lineWidth = 6; g.strokeRect(4, 4, 504, 248); g.fillStyle = '#ff4a5a'; g.font = `900 120px ${SANS}`; g.textAlign = 'center'; g.fillText('♥ ' + Math.round(HR), 256, 150); g.font = `700 34px ${SANS}`; g.fillStyle = '#fff'; g.fillText("DARTH SANCHEZ'S HEART RATE", 256, 220); hrT.needsUpdate = true; } drawHR();
door(G, '◀ CASINO', 'neon', 0, 5.6, Math.PI, () => goStation('back_gym'), { glow: '#ff4a5a' });

// ---------------- the duel ----------------
const st = station('gym', 'GYM DUEL', AX, AZ + 1.0, 0, 'gym', { place: 'Rooms', noSign: true }); const T = st.grp;
st.desk = [new THREE.Vector3(0, 1.65, 1.3), new THREE.Vector3(0, 1.25, -.8)];
const RY = standee(T, me() === 'ryan' || me() === 'nibs' ? 'nibs' : 'ryan', 1.85, 0, -.6); RY.face = true;
const rb = new THREE.Group(); T.add(rb); // Ryan's red saber
const rcore = new THREE.Mesh(new THREE.CylinderGeometry(.009, .009, .9, 8), new THREE.MeshBasicMaterial({ color: '#fff0f0' })); rcore.position.y = .45; rb.add(rcore);
const rglow = new THREE.Mesh(new THREE.CylinderGeometry(.028, .028, .92, 10), new THREE.MeshBasicMaterial({ color: '#ff2030', transparent: true, opacity: .55, blending: THREE.AdditiveBlending, depthWrite: false })); rglow.position.y = .45; rb.add(rglow);
const rhilt = new THREE.Mesh(new THREE.CylinderGeometry(.02, .02, .22, 10), MAT.dark); rhilt.position.y = -.08; rb.add(rhilt);
const bottle = new THREE.Mesh(new THREE.CylinderGeometry(.035, .035, .2, 12), new THREE.MeshPhongMaterial({ color: '#3ab0ff', transparent: true, opacity: .8 })); bottle.visible = false; T.add(bottle);
const telegraph = new THREE.Mesh(new THREE.RingGeometry(.12, .16, 24), new THREE.MeshBasicMaterial({ color: '#ff4040', transparent: true, opacity: .0, side: THREE.DoubleSide, depthWrite: false })); T.add(telegraph);
const D = { on: false, ph: 'idle', t: 0, you: 0, him: 0, side: 1, high: 0, open: 0, hitCool: 0, breaks: 0 };
const WIN = 5;
const BOARD = makeBoard(T, 1.35, 1.75, -.9, -.45, "DARTH SANCHEZ'S DUEL", () => ({ right: D.on ? `You ${D.you} · Ryan ${D.him}` : 'Wins: ' + VRS.duelWins, sub: 'Block his red saber · hit him when he glows', subR: 'first to 5',
  msg: D.on ? (D.ph === 'break' ? 'Water break! (He insists.)' : D.ph === 'hr' ? 'Heart-rate check...' : 'Watch the red ring: put your blade there to block!') : (renderer.xr.isPresenting ? 'Your saber is in your right hand. Press DUEL!' : 'Your saber follows the mouse. Press DUEL (or Space)!') }));
BOARDS.push(BOARD);
railButton(T, .36, -.75, 1.0, .35, btnText(() => D.on ? 'DUELING' : 'DUEL!', 'first to 5'), () => startDuel(), .5); box(T, .5, .95, .3, MAT.dark, -.75, .47, .38);
function startDuel() { if (D.on) return; Object.assign(D, { on: true, ph: 'idle', t: 1.5, you: 0, him: 0, breaks: 0, open: 0 }); say('g_ryan_duel', 'Ryan', 'Okay. But only if you can beat me... in a duel!', { now: true }); UI.dirty = true; BTNS.forEach(redraw); }
function endDuel(won) { D.on = false; D.ph = 'idle'; telegraph.material.opacity = 0; UI.dirty = true; BTNS.forEach(redraw);
  if (won) { VRS.duelWins++; saveVR(); addChips(200); say('gym_lose', 'Ryan', 'Okay, okay! You win! Same time next week?', { now: true }); confetti(T.localToWorld(new THREE.Vector3(0, 1.6, -.4)), 120); pulseAll(.8, 300); toast('You beat Darth Sanchez! +200 Freak Chips', 5); }
  else say('gym_win', 'Ryan', 'Got you! Rest interval, then rematch!', { now: true }); }
// Ryan's saber pose: hand point + blade direction, in station space
const hand = new THREE.Vector3(), bdir = new THREE.Vector3();
function pose(kind, u) { // kind: idle | wind | strike
  const body = RY.grp.position; const sd = D.side;
  if (kind === 'idle') { hand.set(body.x + .28, 1.05, body.z + .15); bdir.set(.25, 1, .2).normalize(); }
  else if (kind === 'wind') { hand.set(body.x + .35 * sd, 1.25 + D.high * .3, body.z + .1); bdir.set(.7 * sd, .8, -.2).normalize(); }
  else { const a = u; hand.set(body.x + (.35 - .7 * a) * sd, 1.25 + D.high * .3 - a * .3, body.z + .25 + a * .25); bdir.set((.7 - 1.6 * a) * sd, .8 - a * 1.1 + D.high * .3, .6 + a * .3).normalize(); }
  rb.position.copy(hand); rb.quaternion.setFromUnitVectors(new THREE.Vector3(0, 1, 0), bdir);
}
const _a = new THREE.Vector3(), _b = new THREE.Vector3(), _bodyA = new THREE.Vector3(), _bodyB = new THREE.Vector3();
onFrame((dt, t) => {
  for (const b of RUN) b.liftY = Math.abs(Math.sin(t * 9 + b.ph)) * .05;
  HR += ((D.on ? 150 + D.you * 8 : 98) - HR) * dt * .3; if (Math.floor(t * 2) !== Math.floor((t - dt) * 2) && RIG.area === 'gym') drawHR();
  if (RIG.area !== 'gym') return;
  if (!D.on) { pose('idle'); RY.grp.position.z = -.6 + Math.sin(t * 1.2) * .03; return; }
  D.t -= dt; D.hitCool = Math.max(0, D.hitCool - dt); D.open = Math.max(0, D.open - dt);
  RY.mesh.material.emissive = RY.mesh.material.emissive || new THREE.Color(); RY.mesh.material.emissive.setRGB(D.open > 0 ? .35 + Math.sin(t * 20) * .15 : 0, D.open > 0 ? .3 : 0, 0);
  // your blade, in station space
  if (SABER.on) { _a.copy(SABER.base); _b.copy(SABER.tip); T.worldToLocal(_a); T.worldToLocal(_b); }
  // hitting Ryan's body (only when he's open)
  _bodyA.set(RY.grp.position.x, .7, RY.grp.position.z); _bodyB.set(RY.grp.position.x, 1.7, RY.grp.position.z);
  if (SABER.on && D.open > 0 && D.hitCool === 0) { const [dd] = segDist(_a, _b, _bodyA, _bodyB); if (dd < .2) { D.you++; D.open = 0; D.hitCool = .8; sfx('slap'); sfx('crowd', .6); pulse(SABER.H, 1, 120); RY.wave = 1; pop(T, 'HIT! ' + D.you + '/' + WIN, 0, 2.15, -.6, 1, 1.2, '#7fd3ff'); UI.dirty = true;
      if (D.you >= WIN) return endDuel(true);
      if (D.you === 2 && D.breaks === 0) { D.breaks = 1; D.ph = 'break'; D.t = 4.5; say('g_ryan_water', 'Ryan', 'Hold on! Hold on! Water break!', { now: true }); return; }
      if (D.you === 4 && D.breaks === 1) { D.breaks = 2; D.ph = 'hr'; D.t = 5; say('g_ryan_check', 'Ryan', 'Hang on, everybody. Heart rate check.', { now: true }); setTimeout(() => say('g_ryan_142', 'Ryan', 'One forty two... Nice.'), 2400); return; }
      say(pick(['gym_ow', 'g_ryan_planned', 'g_ryan_ooh']), 'Ryan', 'Ow!', { ifQuiet: true }); D.ph = 'idle'; D.t = 1.2; return; } }
  if (D.ph === 'break') { pose('idle'); bottle.visible = true; bottle.position.set(RY.grp.position.x - .15, 1.45 + Math.sin(t * 3) * .03, RY.grp.position.z + .2); bottle.rotation.z = .8; if (D.t <= 0) { bottle.visible = false; D.ph = 'idle'; D.t = 1; say('gym_again', 'Ryan', 'Ready for round two?', { ifQuiet: true }); } return; }
  if (D.ph === 'hr') { pose('idle'); RY.tilt = Math.sin(t * 2) * .05; if (D.t <= 0) { RY.tilt = 0; D.ph = 'idle'; D.t = 1; } return; }
  if (D.ph === 'idle') { pose('idle'); RY.grp.position.z += (-.6 - RY.grp.position.z) * dt * 3; if (D.t <= 0) { D.ph = 'wind'; D.side = Math.random() < .5 ? -1 : 1; D.high = Math.random() < .35 ? 1 : 0; D.t = clamp(1.0 - D.you * .08, .55, 1); sfx('whoosh'); } }
  else if (D.ph === 'wind') { pose('wind'); const zone = new THREE.Vector3(.18 * D.side, 1.2 + D.high * .25, .55); telegraph.position.copy(zone); telegraph.lookAt(T.worldToLocal(camW.clone())); telegraph.material.opacity = .5 + Math.sin(t * 25) * .3; telegraph.scale.setScalar(1 + (1 - D.t) * .4);
    RY.grp.position.z += (-.25 - RY.grp.position.z) * dt * 3; if (D.t <= 0) { D.ph = 'strike'; D.t = .38; D.blocked = false; } }
  else if (D.ph === 'strike') { const u = 1 - D.t / .38; pose('strike', u); telegraph.material.opacity = .2;
    _bodyA.copy(hand); _bodyB.copy(hand).addScaledVector(bdir, .92);
    if (SABER.on && !D.blocked) { const [dd, at] = segDist(_a, _b, _bodyA, _bodyB); if (dd < .09) { D.blocked = true; sfx('knock'); sfx('stop'); pulse(SABER.H, 1, 90); confetti(T.localToWorld(at.clone()), 30); D.ph = 'stun'; D.t = 1.5; D.open = 1.5; if (Math.random() < .4) say('gym_block', 'Ryan', 'Ha! Blocked!', { ifQuiet: true }); } }
    if (D.t <= 0 && D.ph === 'strike') { D.him++; telegraph.material.opacity = 0; sfx('lose'); pulseAll(.6, 150); pop(T, 'Ryan scores ' + D.him, 0, 2.15, -.6, 1, 1.2, '#ff8080'); UI.dirty = true; if (D.him >= WIN) return endDuel(false); D.ph = 'idle'; D.t = rnd(.8, 1.4); } }
  else if (D.ph === 'stun') { pose('idle'); telegraph.material.opacity = 0; RY.tilt = Math.sin(t * 14) * .04; if (D.t <= 0) { RY.tilt = 0; D.ph = 'idle'; D.t = rnd(.6, 1.1); } }
});
RUN.forEach(b => b.ph = Math.random() * 6);
A.onEnter = () => setSaber(true); A.onExit = () => { setSaber(false); if (D.on) { D.on = false; telegraph.material.opacity = 0; } TR.on = false; for (const b of BOLTS) TT.remove(b.m); BOLTS.length = 0; };
st.onEnter = () => { saberColor('#3aa8ff'); say('gym_hi', 'Ryan', "Welcome to my gym! Grab a saber. Let's duel!", { ifQuiet: true }); };
KEYS.push(e => { if (RIG.at === 'gym' && (e.code === 'Space' || e.code === 'Enter')) { e.preventDefault(); startDuel(); } if (RIG.at === 'train' && (e.code === 'Space' || e.code === 'Enter')) { e.preventDefault(); startTrain(); } });
BUTTONS.push(k => { if (k !== 'a') return; if (RIG.at === 'gym') startDuel(); if (RIG.at === 'train') startTrain(); });

// ---------------- saber training: block the remote's bolts ----------------
const tr = station('train', 'SABER TRAINING', AX - 2.6, AZ - 2.2, .9, 'gym', { place: 'Rooms', noSign: true }); const TT = tr.grp;
tr.desk = [new THREE.Vector3(0, 1.65, 1.3), new THREE.Vector3(0, 1.35, -1.2)];
const droid = new THREE.Group(); TT.add(droid); const dm = new THREE.Mesh(new THREE.SphereGeometry(.11, 20, 14), new THREE.MeshPhongMaterial({ color: '#c9ccd4', shininess: 120 })); droid.add(dm);
for (let i = 0; i < 6; i++) { const e = new THREE.Mesh(new THREE.SphereGeometry(.022, 8, 6), new THREE.MeshBasicMaterial({ color: '#ff4040' })); const a = i / 6 * Math.PI * 2; e.position.set(Math.sin(a) * .1, 0, Math.cos(a) * .1); droid.add(e); }
const TR = { on: false, t: 0, n: 0, blocked: 0, next: 0 }; const BOLTS = [];
const TB = makeBoard(TT, -1.0, 1.75, -.9, .45, 'SABER TRAINING', () => ({ right: TR.on ? `Blocked ${TR.blocked}/${TR.n}` : 'Best: ' + VRS.trainBest, sub: 'The remote fires 20 bolts', subR: 'block them!', msg: TR.on ? 'Swing your blade into the red bolts!' : 'Press TRAIN (or Space) to start.' })); BOARDS.push(TB);
railButton(TT, .36, .55, 1.0, .35, btnText(() => TR.on ? 'GO!' : 'TRAIN', '20 bolts'), () => startTrain(), .5); box(TT, .5, .95, .3, MAT.dark, .55, .47, .38);
function startTrain() { if (TR.on) return; Object.assign(TR, { on: true, t: 0, n: 0, blocked: 0, next: 1.5 }); say('train_go', 'Training Remote', 'Training remote online! Block the bolts with your saber!', { now: true }); UI.dirty = true; BTNS.forEach(redraw); }
const boltGeo = new THREE.CapsuleGeometry(.018, .16, 4, 8), boltMat = new THREE.MeshBasicMaterial({ color: '#ff3030' });
onFrame((dt, t) => {
  if (RIG.area !== 'gym') return;
  droid.position.set(Math.sin(t * .7) * .9, 1.55 + Math.sin(t * 1.3) * .25, -1.3 + Math.cos(t * .5) * .2); droid.rotation.y += dt * 2;
  if (SABER.on) { _a.copy(SABER.base); _b.copy(SABER.tip); TT.worldToLocal(_a); TT.worldToLocal(_b); }
  if (TR.on) { TR.next -= dt; if (TR.next <= 0 && TR.n < 20) { TR.n++; TR.next = Math.max(.7, 1.6 - TR.n * .04); const m = new THREE.Mesh(boltGeo, boltMat); m.position.copy(droid.position); TT.add(m);
      const tgt = new THREE.Vector3(rnd(-.3, .3), rnd(1.0, 1.55), 1.15); const v = tgt.sub(m.position).normalize().multiplyScalar(3.2 + TR.n * .06); m.quaternion.setFromUnitVectors(new THREE.Vector3(0, 1, 0), v.clone().normalize()); BOLTS.push({ m, v, back: false }); sfx('tick'); UI.dirty = true; }
    if (TR.n >= 20 && !BOLTS.length) { TR.on = false; if (TR.blocked > VRS.trainBest) VRS.trainBest = TR.blocked; saveVR(); addChips(TR.blocked * 5); say('train_done', 'Training Remote', 'Training complete! Excellent reflexes, Jedi!'); toast(`Blocked ${TR.blocked} of 20 · +${TR.blocked * 5} chips`, 5); UI.dirty = true; BTNS.forEach(redraw); } }
  for (let i = BOLTS.length - 1; i >= 0; i--) { const b = BOLTS[i]; const p0 = b.m.position.clone(); b.m.position.addScaledVector(b.v, dt);
    if (!b.back && SABER.on) { const [dd] = segDist(_a, _b, p0, b.m.position); if (dd < .07) { b.back = true; b.v.multiplyScalar(-1.2); b.v.x += rnd(-1, 1); TR.blocked++; sfx('knock'); pulse(SABER.H, .9, 60); UI.dirty = true; } }
    if (!b.back && b.m.position.z > 1.25) { TT.remove(b.m); BOLTS.splice(i, 1); sfx('lose'); pulseAll(.4, 80); continue; }
    if (b.m.position.length() > 8) { TT.remove(b.m); BOLTS.splice(i, 1); } }
});
tr.onEnter = () => saberColor('#4aff6a');
