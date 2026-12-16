// Casino life: people who notice you (wave, say hi, react when you touch them), the kids roaming, Garry and Mezzi following you
// (treats, barking at wins, fetch), the glowing ghost dogs, Nanna's hover chair ride and the holocron hunt.
import { THREE, rnd, pick, clamp, standee, hOf, me, say, playClip, sfx, PICK, GRABS, WORLD, RIG, onFrame, camW, renderer, pulse, pulseAll, confetti, pop, CHIP_LISTENERS, SAVE, addChips, toast,
  playerW, playerFwdW, station, STATIONS, goStation, setRig, applyRig, mkCanvas, canvasTex, rr, SANS, MAT, box, tex, VRS, saveVR, HANDS, handPos, AREAS, STANDEES, CNAME } from './core.js';

const isRyan = () => me() === 'ryan' || me() === 'nibs';
const NM = { stef: 'Stef', leanne: 'Leanne', ross: 'Ross', dylan: 'Dylan', jamie: 'Jamie', imogen: 'Imogen', tawni: 'Tawni', danni: 'Danni', cayden: 'Cayden', kaylee: 'Kaylee', kane: 'Kane', quin: 'Quin', mom: 'Nanna', joe: 'Joe', garry: 'Garry', mezzi: 'Mezzi' };
// what each character says when you walk up to them, and when you poke them
const GREET = {
  stef: () => isRyan() ? ['g_stef_freak', 'Freakshow!'] : me() === 'mom' ? ['wave_stef', 'Over here!'] : ['gr_stef', 'Hey! Good to see you!'],
  leanne: () => isRyan() ? ['g_leanne_nibs', 'Nibs!'] : ['gr_leanne', 'Oh, hiya, love!'],
  joe: () => ['you_know', 'You know!'],
  ross: () => ['gr_ross', 'Is there a buffet in here somewhere?'], dylan: () => ['gr_dylan', 'Master Jedi Dilly Dad, reporting for duty!'],
  jamie: () => ['gr_jamie', 'Hey you! Want a slice of Chocolate You Know Cake?'], imogen: () => ['gr_imogen', 'Hiya! Have you seen Master Jedi Noodle?'],
  tawni: () => ['gr_tawni', 'Hey! Having fun?'], danni: () => ['gr_danni', 'Hey there! This place is amazing!'],
  cayden: () => ['gr_cayden', "Hey! Did you see the buffet? It's huge!"], kaylee: () => ['gr_kaylee', "Hi! Nanna's lost again!"],
  kane: () => ['gr_kane', 'Hi! Wanna see my lightsaber?'], quin: () => ['gr_quin', 'Hey! Nice hat!'], mom: () => ['gr_mom', 'Hello, dear! Have you seen my slot machine?'],
};
const TOUCH = { stef: ['tp_stef', 'Careful! I bruise like a banana.'], leanne: ['tp_leanne', 'Ooh, cheeky!'], ross: ['tp_ross', 'Hey! Watch the robes.'], dylan: ['tp_dylan', 'Ha! Good one.'],
  jamie: ['tp_jamie', 'Hee hee!'], imogen: ['tp_imogen', 'Oh! You scared me!'], tawni: ['tp_tawni', 'Ha! Stop it!'], danni: ['tp_danni', 'Oh! Hi!'], cayden: ['tp_cayden', "Tag! You're it!"],
  kaylee: ['tp_kaylee', 'Hee hee! That tickles!'], kane: ['kane_dropped', 'You dropped something!!'], quin: ['tp_quin', 'Got you!'], mom: ['tp_mom', 'Oh! You gave me a fright, dear.'], joe: ['tp_joe', 'Whoa, easy, easy!'] };

// ---------------- people who notice you ----------------
export const PEOPLE = [];
let globalCool = 0;
const hitGeo = new THREE.BoxGeometry(1, 1, 1), hitMat = new THREE.MeshBasicMaterial({ visible: false });
export function person(s, c, opt = {}) {
  const p = { s, c, cool: rnd(0, 8), near: false, opt, hop: 0 };
  const hb = new THREE.Mesh(hitGeo, hitMat); hb.scale.set(Math.max(.3, s.h * .28), s.h * .95, .3); hb.position.y = s.h * .5; hb.userData.invisiblePick = true; s.grp.add(hb);
  hb.userData.click = (hit, src) => touch(p, src); PICK.push(hb); p.hb = hb; PEOPLE.push(p); return p;
}
export function touch(p, src) {
  p.s.wave = 1; p.hop = .8; sfx('slap', .5); if (src && src.src) pulse(src, .5, 50);
  if (p.opt.onTouch) return p.opt.onTouch(p, src);
  const t = p.c === 'joe' ? ['you_know', 'You know!'] : TOUCH[p.c]; if (t) say(t[0], NM[p.c] || p.c, t[1], { now: true });
}
const HAPE = new Set(['stef', 'dylan', 'ross', 'danni', 'joe', 'leanne', 'jamie', 'imogen', 'tawni', 'mom', 'cayden', 'quin', 'kaylee', 'kane']);
function greet(p) {
  if (p.opt.onGreet) return p.opt.onGreet(p);
  const g = GREET[p.c]; if (!g) return; let [id, txt] = g(); if (HAPE.has(p.c) && Math.random() < .25) { id = 'hape_' + p.c; txt = 'Hape!'; } /* the family hello, now and then */ p.s.wave = 1.4; say(id, NM[p.c] || p.c, txt, { ifQuiet: true });
  const top = new THREE.Vector3(0, p.s.h + .25, 0); pop(p.s.grp, '👋', top.x, top.y, top.z, .5, 1.6, '#fff');
}
const _pp = new THREE.Vector3();
onFrame((dt, t) => {
  globalCool = Math.max(0, globalCool - dt);
  for (const p of PEOPLE) {
    p.cool = Math.max(0, p.cool - dt); if (p.hop > 0) { p.hop -= dt; p.s.hopY = Math.abs(Math.sin(t * 11)) * .08; } else p.s.hopY = 0;
    if (!visibleNow(p.s.grp)) { p.near = false; continue; }
    p.s.grp.getWorldPosition(_pp); const d = Math.hypot(_pp.x - camW.x, _pp.z - camW.z), near = d < (p.opt.r || 1.9);
    if (near && !p.near && p.cool === 0 && globalCool === 0 && !p.opt.quiet) { p.cool = 75; globalCool = 6; greet(p); }
    p.near = d < (p.opt.r || 1.9) + .5 ? (p.near || near) : false;
    // a real hand touching them
    if (renderer.xr.isPresenting && near) for (const H of HANDS) { if (!H.src) continue; const hp = handPos(H); if (Math.hypot(hp.x - _pp.x, hp.z - _pp.z) < .22 && hp.y > _pp.y + .3 && hp.y < _pp.y + p.s.h && (p.tcool = Math.max(0, (p.tcool || 0) - dt)) === 0) { p.tcool = 2.5; touch(p, H); } }
  }
});
export function visibleNow(o) { while (o) { if (!o.visible) return false; o = o.parent; } return true; }

// ---------------- kids roaming the floor (on a ring path, so they never walk through tables) ----------------
const RING = 7.4;
const kids = ['cayden', 'kaylee', 'kane', 'quin'].filter(c => c !== me());
const ROAM = kids.map((c, i) => { const a = i / kids.length * Math.PI * 2 + .3; const s = standee(WORLD, c, hOf(c), Math.sin(a) * RING, Math.cos(a) * RING); const p = person(s, c); return { s, p, a, ta: a, wait: rnd(1, 6) }; });
export const KIDS = ROAM;
onFrame((dt, t) => {
  for (const r of ROAM) {
    if (r.wait > 0) { r.wait -= dt; if (r.wait <= 0) r.ta = r.a + rnd(.5, 1.6) * (Math.random() < .5 ? -1 : 1); continue; }
    const d = r.ta - r.a, sp = (r.slow ? .1 : .16) * dt; if (Math.abs(d) < sp) { r.a = r.ta; r.wait = rnd(3, 9); r.s.walkY = 0; continue; }
    if (r.p.near) continue; // stop to chat when you're close
    r.a += Math.sign(d) * sp; r.s.grp.position.set(Math.sin(r.a) * RING, 0, Math.cos(r.a) * RING); r.s.walkY = Math.abs(Math.sin(t * (r.slow ? 6 : 9) + r.a * 5)) * .04;
  }
});

// ---------------- Garry and Mezzi follow you everywhere ----------------
export const FLAGS = { dogsAway: false };
export const DOGS = [['garry', .62, 1], ['mezzi', .68, -1]].map(([c, h, side]) => { const s = standee(WORLD, c, h, side, 1); s.grp.userData.area = '*'; const d = { c, s, side, vx: 0, vz: 0, beg: 0, mode: 'follow', run: 0 }; d.p = person(s, c, { quiet: true, r: 1.2, onTouch: (p, src) => petDog(d, src) }); return d; });
WORLD.children.forEach(o => { if (DOGS.some(d => d.s.grp === o)) o.userData.area = '*'; });
const NAME = { garry: 'Garry', mezzi: 'Mezzi' };
function petDog(d, src) {
  if (d.beg > 0) { d.beg = 0; d.p.hop = 1.6; VRS.treats++; saveVR(); sfx('crowd', .4); confetti(d.s.grp.getWorldPosition(new THREE.Vector3()).add(new THREE.Vector3(0, .6, 0)), 25); if (src && src.src) pulse(src, .8, 120);
    say(d.c + '_yum', NAME[d.c], d.c === 'garry' ? 'Best day ever!' : 'Mmm. Crunchy.', { now: true }); toast('🦴 Treat for ' + NAME[d.c] + '! (dog treats only, never chocolate)'); return; }
  d.p.hop = 1; playClip(pick(['bark1', 'bark2', 'bark3']), .8);
}
let begT = rnd(30, 50), lastChips = SAVE.chips;
CHIP_LISTENERS.push(() => { if (SAVE.chips > lastChips + 4) { const d = pick(DOGS); d.p.hop = 1.2; setTimeout(() => playClip(pick(['bark1', 'bark2', 'bark3']), .7), 300); } lastChips = SAVE.chips; });
const _f = new THREE.Vector3();
onFrame((dt, t) => {
  const hide = RIG.area !== 'casino' || RIG.lock || FLAGS.dogsAway; // dogs only on the main casino floor
  const pw = playerW(), fw = playerFwdW(), rt = new THREE.Vector3(-fw.z, 0, fw.x);
  begT -= dt; if (begT <= 0 && !hide) { begT = rnd(45, 80); const d = pick(DOGS); if (d.mode === 'follow') { d.beg = 14; say(d.c + '_beg', NAME[d.c], d.c === 'garry' ? 'Treat? Did someone say treat?' : "I'm a very good boy. Very good.", { ifQuiet: true }); } }
  for (const d of DOGS) {
    d.s.grp.visible = !hide; if (hide) continue;
    let tx, tz;
    if (d.mode === 'fetch' || d.mode === 'return') { tx = d.tx; tz = d.tz; }
    else if (d.beg > 0) { d.beg -= dt; const ah = renderer.xr.isPresenting ? .75 : 1.5; tx = pw.x + fw.x * ah + rt.x * d.side * .2; tz = pw.z + fw.z * ah + rt.z * d.side * .2; if (Math.random() < dt * .3) playClip('bark' + (1 + Math.floor(Math.random() * 3)), .4); }
    else { const ah = renderer.xr.isPresenting ? .35 : 1.6, sd = renderer.xr.isPresenting ? .85 : 1.0; tx = pw.x + rt.x * d.side * sd + fw.x * ah; tz = pw.z + rt.z * d.side * sd + fw.z * ah; }
    const g = d.s.grp.position, dx = tx - g.x, dz = tz - g.z, dist = Math.hypot(dx, dz);
    if (dist > 6 && d.mode === 'follow') { g.x = tx - dx / dist * 1.5; g.z = tz - dz / dist * 1.5; continue; } // catch up after a jump
    // settle down instead of shuffling every time you turn your head: only start walking once you are a step away
    if (d.mode === 'follow') { if (d.moving && dist < .2) d.moving = false; else if (!d.moving && dist > (d.beg > 0 ? .4 : .95)) d.moving = true; if (!d.moving) { d.s.walkY = 0; if (d.beg > 0) d.s.tilt = Math.sin(t * 9) * .06; else d.s.tilt = 0; continue; } }
    const sp = d.mode === 'fetch' ? 4.2 : d.mode === 'return' ? 3 : clamp(.6 + dist * 1.4, 0, 3);
    if (dist > .15) { g.x += dx / dist * Math.min(dist, sp * dt); g.z += dz / dist * Math.min(dist, sp * dt); d.s.walkY = sp > .3 ? Math.abs(Math.sin(t * 13 + d.side)) * .05 : 0; }
    else if (d.mode === 'fetch') fetchGot(d); else if (d.mode === 'return') fetchBack(d);
    d.s.tilt = d.beg > 0 ? Math.sin(t * 9) * .06 : 0;
  }
  fetchTick(dt, t, pw, fw);
});

// ---------------- fetch with Garry: grab the ball and throw it ----------------
const ball = new THREE.Mesh(new THREE.SphereGeometry(.045, 16, 12), new THREE.MeshPhongMaterial({ color: '#d7f23a', emissive: '#2a3300', shininess: 30 })); ball.userData.area = '*'; WORLD.add(ball);
const ballV = new THREE.Vector3(); let ballMode = 'offer', heldBy = null; const GARRY = DOGS[0];
ball.userData.click = (hit, src) => { if (!renderer.xr.isPresenting) throwBall(playerFwdW().multiplyScalar(rnd(5, 7)).add(new THREE.Vector3(0, 3, 0))); };
PICK.push(ball);
GRABS.push({ mesh: ball, near: p => ball.visible && ballMode !== 'fly' && ball.getWorldPosition(new THREE.Vector3()).distanceTo(p) < .4, can: () => ballMode === 'offer' || ballMode === 'floor',
  grab: H => { heldBy = H; ballMode = 'held'; }, hold: (H, posW) => { ball.position.copy(WORLD.worldToLocal(posW.clone())); },
  release: (H, velW) => { heldBy = null; const v = velW.clone().applyAxisAngle(new THREE.Vector3(0, 1, 0), RIG.yaw); if (v.length() < .8) { ballMode = 'ground'; ball.position.y = .045; ballV.set(0, 0, 0); GARRY.mode = 'fetch'; GARRY.tx = ball.position.x; GARRY.tz = ball.position.z; return; } /* dropped: Garry brings it back so you never bend down */ throwBall(v.multiplyScalar(1.6)); } });
function throwBall(v) { ballMode = 'fly'; ballV.copy(v); sfx('whoosh'); GARRY.mode = 'wait'; GARRY.p.hop = .6; playClip('bark1', .6); }
function fetchGot(d) { d.mode = 'return'; ballMode = 'carry'; sfx('tap', .5); }
function fetchBack(d) { d.mode = 'follow'; ballMode = 'offer'; VRS.fetches++; saveVR(); d.p.hop = 1.2; if (VRS.fetches % 3 === 1) say('garry_fetch', 'Garry', 'Again! Again! Throw it again!', { ifQuiet: true }); }
function fetchTick(dt, t, pw, fw) {
  const hide = RIG.area !== 'casino' || RIG.lock || FLAGS.dogsAway; // dogs only on the main casino floor ball.visible = !hide; if (hide) return;
  if (ballMode === 'fly') { ballV.y -= 9.8 * dt; ball.position.addScaledVector(ballV, dt); if (ball.position.y < .045) { ball.position.y = .045; ballV.y *= -.45; ballV.x *= .7; ballV.z *= .7; sfx('tap', .3);
      if (Math.abs(ballV.y) < .5) { ballMode = 'ground'; GARRY.mode = 'fetch'; GARRY.tx = ball.position.x; GARRY.tz = ball.position.z; say('garry_got', 'Garry', 'Got it! Got it!', { ifQuiet: true }); } }
    const A = AREAS[RIG.area], r = Math.hypot(ball.position.x - A.cx, ball.position.z - A.cz); if (r > A.r + .5) { ball.position.x = A.cx + (ball.position.x - A.cx) * (A.r + .5) / r; ball.position.z = A.cz + (ball.position.z - A.cz) * (A.r + .5) / r; ballV.x *= -.5; ballV.z *= -.5; } }
  else if (ballMode === 'carry') { const g = GARRY.s.grp.position; ball.position.set(g.x, .42, g.z); GARRY.tx = pw.x + fw.x * .6; GARRY.tz = pw.z + fw.z * .6; }
  else if (ballMode === 'offer') { const g = GARRY.s.grp.position; 
    const vr = renderer.xr.isPresenting, tgt = new THREE.Vector3(g.x + (vr ? .12 : .22), vr ? .8 : .045, g.z + .12); /* in VR Garry holds it up in his mouth */ if (ball.position.distanceTo(tgt) > 1) ball.position.copy(tgt); else ball.position.lerp(tgt, Math.min(1, dt * 6)); }
  else if (ballMode === 'floor') { ball.position.y = Math.max(.045, ball.position.y - dt * 2); if (pw.distanceTo(ball.position) > 3) { GARRY.mode = 'fetch'; GARRY.tx = ball.position.x; GARRY.tz = ball.position.z; ballMode = 'ground'; } }
}

export function ghostMat(s) { const map = s.mesh.material.map; s.mesh.material = new THREE.MeshBasicMaterial({ map, transparent: true, opacity: .8, blending: THREE.AdditiveBlending, depthWrite: false, side: THREE.DoubleSide }); }
// ---------------- ghost dogs: Sabian, Darby and Nootka glow and drift around the floor ----------------
const GHOSTS = [['sabiang', 'Sabian', 'gd_sabian', "Hello, old friend. I'm still right here."], ['darbyg', 'Darby', 'gd_darby', "I missed you! Let's run!"], ['nootkag', 'Nootka', 'gd_nootka', 'I am always with you all.']].map(([img, name, id, line], i) => {
  const s = standee(WORLD, img, .75, 0, 0, { y: .15, flat: true }); ghostMat(s); s.alive = false;
  const p = person(s, img, { r: 1.6, onGreet: () => { s.wave = 1; say(id, name, line, { ifQuiet: true }); sfx('ding'); }, onTouch: (pp, src) => { s.wave = 1; sfx('ding'); if (src && src.src) pulse(src, .3, 200); say(id, name, line, { now: true }); } });
  return { s, a: i * 2.1, r: 5.9 + i * .35, sp: .05 + i * .012 };
});
onFrame((dt, t) => { for (const g of GHOSTS) { if (!g.s.grp.visible) continue; g.a += g.sp * dt; g.s.grp.position.set(Math.sin(g.a) * g.r, .15 + Math.sin(t * 1.3 + g.a) * .08, Math.cos(g.a) * g.r); g.s.mesh.material.opacity = .7 + Math.sin(t * 2 + g.a) * .2; } });

// ---------------- Nanna's hover chair ride ----------------
function chairMesh(col) { const g = new THREE.Group(); const m = new THREE.MeshPhongMaterial({ color: col, shininess: 80 });
  box(g, .55, .1, .5, m, 0, .45, 0); box(g, .55, .55, .08, m, 0, .75, .25); box(g, .07, .22, .45, MAT.gold, -.3, .58, 0); box(g, .07, .22, .45, MAT.gold, .3, .58, 0);
  const base = new THREE.Mesh(new THREE.CylinderGeometry(.3, .22, .12, 24), MAT.gold); base.position.y = .32; g.add(base);
  const glow = new THREE.Mesh(new THREE.CircleGeometry(.35, 24), new THREE.MeshBasicMaterial({ color: '#7fd3ff', transparent: true, opacity: .7, blending: THREE.AdditiveBlending, depthWrite: false })); glow.rotation.x = -Math.PI / 2; glow.position.y = .2; g.add(glow); g.userData.glow = glow; return g; }
const hc = station('hover', "NANNA'S HOVER CHAIR", -2.9, 7.2, Math.PI * .85); const HC = hc.grp; hc.noNear = false;
const parked = chairMesh('#4b2a6a'); HC.add(parked); parked.position.set(0, 0, 0);
const hop = (() => { const [c, g] = mkCanvas(512, 160); g.fillStyle = '#4b2a6a'; rr(g, 4, 4, 504, 152, 30); g.fill(); g.lineWidth = 6; g.strokeStyle = '#ffd54a'; rr(g, 6, 6, 500, 148, 28); g.stroke(); g.fillStyle = '#fff'; g.font = `900 64px ${SANS}`; g.textAlign = 'center'; g.textBaseline = 'middle'; g.fillText('HOP IN!', 256, 82);
  const m = new THREE.Mesh(new THREE.PlaneGeometry(.6, .19), new THREE.MeshBasicMaterial({ map: canvasTex(c), transparent: true })); m.position.set(0, 1.25, .35); HC.add(m); m.userData.click = () => startRide(); PICK.push(m); return m; })();
const ride = { on: false, t: 0 }; let myChair = null, nanChair = null, nanS = null;
function startRide() { if (ride.on) return; ride.on = true; ride.t = 0; RIG.lock = true; parked.visible = false; hop.visible = false; say('mom_ride', 'Nanna', 'Hop in, dear! Hold on to your trapper hat!', { now: true }); sfx('whoosh');
  if (!myChair) { myChair = chairMesh('#4b2a6a'); WORLD.add(myChair); nanChair = chairMesh('#6a2a4b'); WORLD.add(nanChair); nanS = standee(nanChair, 'mom', 1.2, 0, .05, { y: .5 }); }
  myChair.visible = nanChair.visible = true; hiddenNan = PEOPLE.filter(p => p.c === 'mom' && p.s.grp.visible); hiddenNan.forEach(p => p.s.grp.visible = false); } // Nanna rides with you, so she leaves her slot machine
let hiddenNan = [];
const RIDE_T = 42;
onFrame((dt, t) => {
  if (myChair) myChair.userData.glow.material.opacity = .5 + Math.sin(t * 8) * .2;
  if (!ride.on) return; ride.t += dt; const u = ride.t / RIDE_T;
  const a0 = Math.atan2(HC.position.x, HC.position.z), a = a0 + u * Math.PI * 2, r = 7.6 - Math.sin(u * Math.PI) * 1.2, y = Math.sin(u * Math.PI) * 1.1 + Math.sin(ride.t * 1.7) * .06;
  const x = Math.sin(a) * r, z = Math.cos(a) * r, yaw = a + Math.PI / 2; // face along the loop
  RIG.y = y; setRig(x, z, yaw); myChair.position.set(x, y - .05, z); myChair.rotation.y = yaw;
  const na = a - .14; nanChair.position.set(Math.sin(na) * (r - .3), y + Math.sin(ride.t * 2) * .05, Math.cos(na) * (r - .3)); nanChair.rotation.y = yaw;
  if (ride.t > 8 && !ride.w1) { ride.w1 = 1; say('l_mom_whee', 'Nanna', 'Wheeeee!'); }
  if (ride.t > RIDE_T) { ride.on = false; ride.w1 = 0; RIG.y = 0; myChair.visible = nanChair.visible = false; parked.visible = hop.visible = true; hiddenNan.forEach(p => p.s.grp.visible = true); hiddenNan = []; say('mom_ride_end', 'Nanna', 'Now, where did I leave my slot machine?'); goStation('hover'); }
});
hc.onEnter = () => say('mom_ride', 'Nanna', 'Hop in, dear! Hold on to your trapper hat!', { ifQuiet: true });

// ---------------- holocron hunt: 8 hidden around the casino, each plays a family memory ----------------
const MEM = [
  ['st_church', 'you_know', 'Joe', 'You know!', 'Jedi Master FatBoy at the church'],
  ['st_ride', 'mem_cayden', 'Cayden', 'Race you to the DQ!', 'Speeders to the DQ'],
  ['st_drums', 's_stef_drums', 'Stef', 'Welcome to the Art Farm! Grab the sticks and keep the beat.', 'Drums at the Art Farm'],
  ['st_kitchen', 's_jamie_cake', 'Jamie', 'Here, have some Chocolate You Know Cake!', 'Jamie\'s Chocolate You Know Cake'],
  ['st_farm', 's_party_drive', 'Dylan', 'Engage Party Drive!', 'The Falcon lands at the property'],
  ['pl_field', 's_nootak_help', 'Nootka', 'I am always with you all.', 'Ghost dogs at the school field'],
  ['poster', 'mem_ross', 'Ross', 'Phantom Disturbance. The Reboot. Coming soon.', 'The poster'],
  ['st_pot', 's_pops_end', 'Dad', 'Welcome home, son.', 'The Potholes'],
];
const HOLO_AT = [[-1.6, .25, -2.3], [5.8, 2.7, -5.2], [-6.3, .9, 1.9], [3.1, 1.6, 7.9], [-7.6, .3, -3.6], [7.4, .3, 2.6], [0, 3.35, -9.9], [-3.6, 2.6, 6.6]];
const holoMat = new THREE.MeshPhongMaterial({ color: '#6fc8ff', emissive: '#1d6fa8', transparent: true, opacity: .85, shininess: 100 });
const HOLOS = HOLO_AT.map(([x, y, z], i) => { const m = new THREE.Mesh(new THREE.BoxGeometry(.13, .13, .13), holoMat); m.position.set(x, y, z); WORLD.add(m);
  const halo = new THREE.Mesh(new THREE.SphereGeometry(.15, 12, 8), new THREE.MeshBasicMaterial({ color: '#7fd3ff', transparent: true, opacity: .25, blending: THREE.AdditiveBlending, depthWrite: false })); m.add(halo);
  const h = { i, m, found: VRS.holo.includes(i) }; m.userData.click = (hit, src) => openHolo(h, src); PICK.push(m); if (h.found) m.material = holoMat.clone(), m.material.opacity = .35; return h; });
let polaroid = null;
function openHolo(h, src) {
  const [img, id, who, line, cap] = MEM[h.i]; sfx('ding'); if (src && src.src) pulse(src, .6, 150);
  if (!h.found) { h.found = true; VRS.holo.push(h.i); saveVR(); h.m.material = holoMat.clone(); h.m.material.opacity = .35; addChips(50); pop(WORLD, '+50  HOLOCRON ' + VRS.holo.length + '/8', h.m.position.x, h.m.position.y + .5, h.m.position.z, 1.6, 2.6, '#7fd3ff'); }
  if (polaroid) WORLD.remove(polaroid);
  const [c, g] = mkCanvas(640, 620); g.fillStyle = '#f7f2e6'; g.fillRect(0, 0, 640, 620); const im = new Image(); const t = canvasTex(c);
  im.onload = () => { const w = 600, hh = w * im.height / im.width; g.drawImage(im, 20, 20, w, Math.min(470, hh)); t.needsUpdate = true; }; im.src = 'img/' + img + '.webp';
  g.fillStyle = '#3a2a1a'; g.font = `600 38px "Segoe Print","Comic Sans MS",${SANS}`; g.textAlign = 'center'; g.fillText(cap, 320, 555);
  polaroid = new THREE.Mesh(new THREE.PlaneGeometry(.62, .6), new THREE.MeshBasicMaterial({ map: t, transparent: true, opacity: 0, side: THREE.DoubleSide })); WORLD.add(polaroid);
  const pw = playerW(), fw = playerFwdW(); polaroid.position.set(pw.x + fw.x * .9, Math.max(1.1, pw.y), pw.z + fw.z * .9); polaroid.lookAt(pw.x, polaroid.position.y, pw.z); polaroid.userData.t = 0;
  say(id, who, line, { now: true }); if (VRS.holo.length === 8 && !h.allDone) { h.allDone = true; setTimeout(() => { say('holo_all', 'Stef', "You found every holocron! Now that's a Jedi Master!"); pulseAll(.8, 200); }, 4000); }
}
onFrame((dt, t) => { for (const h of HOLOS) { h.m.rotation.y += dt * 1.2; h.m.rotation.x = Math.sin(t + h.i) * .3; h.m.children[0].material.opacity = h.found ? .08 : .2 + Math.sin(t * 3 + h.i) * .1; }
  if (polaroid) { const u = polaroid.userData.t += dt; polaroid.material.opacity = Math.min(1, u * 2, Math.max(0, 9 - u)); polaroid.position.y += Math.sin(u * 2) * .0006; if (u > 9) { WORLD.remove(polaroid); polaroid = null; } } });
export const holoCount = () => VRS.holo.length;
