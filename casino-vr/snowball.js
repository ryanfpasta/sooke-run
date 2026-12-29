// Snowball Fight: three against three with the family. You and two teammates against three others, everyone behind cover.
// Look round your fort, throw, and when the call comes move up to the next cover, closer every time. Two hits and a player is out
// (you get three). First team to two rounds wins. VR: hold the trigger or grip to make a snowball, swing and let go; duck and lean
// for real. Flat screen: A / D lean, S duck, click to throw, W to move up.
import { THREE, rnd, pick, clamp, standee, hOf, me, CNAME, CAST, say, sfx, PICK, GRABS, station, area, door, onFrame, renderer, pulse, pulseAll, HANDS, handPos, handRay, pick3, camera, camW, VRS, saveVR, addChips, playClip, pop, toast, confetti, UI, mkCanvas, canvasTex, rr, MAT, box, SANS, goStation, KEYS, RIG, applyRig, WORLD, NAV, COMFORT } from './core.js';
import { railButton, btnText, BTNS, redraw } from './craps.js';

export const snowDoorPic = (() => { const [c, g] = mkCanvas(512, 860), gr = g.createLinearGradient(0, 0, 0, 860); gr.addColorStop(0, '#2b5590'); gr.addColorStop(.6, '#b9dcf5'); gr.addColorStop(.61, '#f4f9ff'); gr.addColorStop(1, '#cfe0f2'); g.fillStyle = gr; g.fillRect(0, 0, 512, 860);
  g.fillStyle = '#1f4a34'; for (const [x, y, s] of [[70, 520, 1.3], [440, 510, 1.1], [360, 530, .8]]) for (let i = 0; i < 3; i++) { g.beginPath(); g.moveTo(x, y - 190 * s + i * 55 * s); g.lineTo(x - (50 + i * 18) * s, y - 80 * s + i * 55 * s); g.lineTo(x + (50 + i * 18) * s, y - 80 * s + i * 55 * s); g.fill(); }
  g.fillStyle = '#ffffff'; g.strokeStyle = '#9fbbd8'; g.lineWidth = 5; for (const [x, y, r] of [[256, 260, 62], [150, 390, 40], [370, 350, 30]]) { g.beginPath(); g.arc(x, y, r, 0, 7); g.fill(); g.stroke(); }
  for (let r = 0; r < 3; r++) for (let i = 0; i < 5; i++) { rr(g, 40 + i * 88 + (r % 2) * 40, 640 + r * 66, 84, 60, 14); g.fill(); g.stroke(); }
  for (let i = 0; i < 90; i++) { g.beginPath(); g.arc(rnd(0, 512), rnd(0, 600), rnd(2, 5), 0, 7); g.fill(); }
  g.fillStyle = '#c41d2a'; g.font = `900 100px ${SANS}`; g.textAlign = 'center'; g.fillText('3 v 3', 256, 110); return canvasTex(c); })();

const AX = 300, AZ = 300;
const A = area('snow', AX, AZ, { r: 40, floorR: 30, bg: '#a9cbea', fog: [26, 75], floorCol: '#eef5fd', noDogs: true }); const G = A.grp;
if (A.floor) { const i = PICK.indexOf(A.floor); if (i >= 0) PICK.splice(i, 1); } // you move by taking cover, not by clicking the ground
const lam = (color, o = {}) => new THREE.MeshLambertMaterial(Object.assign({ color }, o));
const SNOW = lam('#ffffff', { emissive: '#66788f' }), SNOW2 = lam('#e4f0fc', { emissive: '#4e6284' }), BARK = lam('#5a3b24'), PINE = lam('#1f4a34'), WOOD = lam('#8a5a30'), RED = lam('#c41d2a'), BLUE = lam('#2456c4'), COAL = lam('#1c1c20'), CARROT = lam('#ff7a1a');

// ---------------- the yard: pines, hills, snowmen, string lights, falling snow ----------------
{ const trunk = new THREE.CylinderGeometry(.16, .22, 1, 7), cone = new THREE.ConeGeometry(1.2, 1.9, 8), cap = new THREE.ConeGeometry(.55, .7, 8);
  for (let i = 0; i < 46; i++) { const a = i / 46 * Math.PI * 2 + rnd(-.05, .05), r = rnd(17, 25), s = rnd(.9, 1.7), t = new THREE.Group(); t.position.set(Math.cos(a) * r * .8, 0, Math.sin(a) * r); t.scale.setScalar(s); G.add(t);
    const tr = new THREE.Mesh(trunk, BARK); tr.position.y = .5; t.add(tr); for (let k = 0; k < 3; k++) { const c = new THREE.Mesh(cone, PINE); c.position.y = 1.6 + k * .85; c.scale.setScalar(1 - k * .22); t.add(c); } const c2 = new THREE.Mesh(cap, SNOW); c2.position.y = 3.95; t.add(c2); }
  const hill = new THREE.SphereGeometry(1, 20, 10, 0, Math.PI * 2, 0, Math.PI / 2); for (let i = 0; i < 9; i++) { const a = i / 9 * Math.PI * 2 + .3, m = new THREE.Mesh(hill, SNOW2); m.position.set(Math.cos(a) * 34, -.5, Math.sin(a) * 34); m.scale.set(rnd(9, 15), rnd(4, 9), rnd(9, 15)); G.add(m); } }
const ball = (p, m, r, x, y, z) => { const o = new THREE.Mesh(new THREE.SphereGeometry(r, 14, 10), m); o.position.set(x, y, z); p.add(o); return o; };
for (const [x, z] of [[-7.2, -3], [7.4, 2.5], [-6.8, 8], [6.9, -9.5]]) { const s = new THREE.Group(); s.position.set(x, 0, z); s.lookAt(new THREE.Vector3(0, 0, 0)); s.rotation.set(0, Math.atan2(-x, -z), 0); G.add(s);
  ball(s, SNOW, .5, 0, .45, 0); ball(s, SNOW, .36, 0, 1.15, 0); ball(s, SNOW, .25, 0, 1.65, 0); for (const e of [-.09, .09]) ball(s, COAL, .03, e, 1.72, .22); const n = new THREE.Mesh(new THREE.ConeGeometry(.045, .28, 8), CARROT); n.rotation.x = Math.PI / 2; n.position.set(0, 1.64, .36); s.add(n); const sc = new THREE.Mesh(new THREE.TorusGeometry(.24, .05, 8, 20), RED); sc.rotation.x = Math.PI / 2; sc.position.y = 1.43; s.add(sc); }
const BULBS = []; for (const x of [-6.2, 6.2]) { for (const z of [-9, -3, 3, 9]) box(G, .08, 2.8, .08, BARK, x, 1.4, z); for (let i = 0; i <= 36; i++) { const z = -9 + i * .5, m = new THREE.Mesh(new THREE.SphereGeometry(.05, 8, 6), new THREE.MeshBasicMaterial({ color: ['#ffd54a', '#ff6a6a', '#6ad0ff', '#7dff9a'][i % 4] })); m.position.set(x, 2.75 - Math.abs(Math.sin(i / 12 * Math.PI)) * .28, z); G.add(m); BULBS.push(m); } }
const FN = 500, fpos = new Float32Array(FN * 3); for (let i = 0; i < FN; i++) fpos.set([rnd(-12, 12), rnd(0, 7), rnd(-14, 14)], i * 3);
const fgeo = new THREE.BufferGeometry(); fgeo.setAttribute('position', new THREE.BufferAttribute(fpos, 3)); const flakes = new THREE.Points(fgeo, new THREE.PointsMaterial({ color: '#ffffff', size: .045, transparent: true, opacity: .85 })); flakes.frustumCulled = false; G.add(flakes);

{ const [c, g] = mkCanvas(512, 512); g.fillStyle = '#eef6ff'; g.fillRect(0, 0, 512, 512); for (let i = 0; i < 1400; i++) { g.fillStyle = pick(['#ffffff', '#dce9f8', '#cfe0f4']); g.beginPath(); g.arc(rnd(0, 512), rnd(0, 512), rnd(1, 4), 0, 7); g.fill(); } const t = canvasTex(c); t.wrapS = t.wrapT = THREE.RepeatWrapping; t.repeat.set(12, 12);
  const m = new THREE.Mesh(new THREE.CircleGeometry(30, 48), new THREE.MeshBasicMaterial({ map: t })); m.rotation.x = -Math.PI / 2; m.position.y = .004; G.add(m); }

// ---------------- cover ----------------
// three lanes, three rows a side; every row is closer to the middle than the last
const LANE = [0, -3.4, 3.4], ROWZ = [6.5, 4.3, 2.3];
const COVERS = []; // axis-aligned blocks: { x, z, hw, hd, h }
function cover(x, z, kind) { const g = new THREE.Group(); g.position.set(x, 0, z); G.add(g); let w, h;
  if (kind === 'fort') { w = 1.02; h = 1.55; for (let i = 0; i < 4; i++) ball(g, SNOW, .1, -.37 + i * .25, 1.5, 0).scale.y = .7; for (let r = 0; r < 5; r++) for (let i = 0; i < 3; i++) box(g, .33, .3, .42, (r + i) % 2 ? SNOW : SNOW2, -.34 + i * .34, .155 + r * .31, 0); }
  else if (kind === 'wall') { w = 1.7; h = 1.16; for (let r = 0; r < 4; r++) for (let i = 0; i < 4; i++) box(g, .42, .28, .5, (r + i) % 2 ? SNOW : SNOW2, -.64 + i * .425, .145 + r * .29, 0); }
  else if (kind === 'logs') { w = 1.7; h = 1.1; for (let r = 0; r < 3; r++) { const l = new THREE.Mesh(new THREE.CylinderGeometry(.19, .19, 1.7, 12), r % 2 ? WOOD : BARK); l.rotation.z = Math.PI / 2; l.position.y = .19 + r * .36; g.add(l); } box(g, 1.6, .07, .3, SNOW, 0, 1.1, 0); }
  else { w = 1.3; h = 1.08; for (const [dx, m] of [[-.34, RED], [.34, BLUE]]) { const b = new THREE.Mesh(new THREE.CylinderGeometry(.32, .32, 1, 16), m); b.position.set(dx, .5, 0); g.add(b); ball(g, SNOW, .3, dx, .96, 0).scale.y = .4; } }
  const c = { x, z, hw: w / 2, hd: .26, h }; COVERS.push(c); return c; }
// side 0 is your team (+z), side 1 the other team (-z)
const KIND = [['fort', 'wall', 'logs'], ['wall', 'logs', 'barrels'], ['logs', 'barrels', 'wall']];
const COV = [0, 1].map(side => LANE.map((x, lane) => ROWZ.map((z, row) => cover(x, side ? -z : z, side ? (row === 2 ? 'barrels' : row === 1 ? 'logs' : 'wall') : KIND[lane][row]))));

// ---------------- the people ----------------
const DEF_US = ['dylan', 'kaylee', 'stef', 'cayden', 'leanne'], DEF_THEM = ['ryan', 'ross', 'joe', 'kane', 'jamie'];
let TEAM = null;
function defaults() { const us = DEF_US.filter(c => c !== me()).slice(0, 2), them = DEF_THEM.filter(c => c !== me() && !us.includes(c)).slice(0, 3); return { us, them }; }
function shuffle() { if (S.on) return; const pool = CAST.filter(c => c !== me() && c !== 'nibs'); for (let i = pool.length - 1; i > 0; i--) { const j = Math.floor(Math.random() * (i + 1)); [pool[i], pool[j]] = [pool[j], pool[i]]; } TEAM = { us: pool.slice(0, 2), them: pool.slice(2, 5) }; lineUp(); S.msg = 'New teams!'; sfx('card'); }
const CACHE = {};
const short = c => c === 'ryan' ? 'Ryan' : CNAME[c].split(' (')[0];
function actor(c) { if (CACHE[c]) return CACHE[c]; const s = standee(G, c, hOf(c), 0, 0, { alive: true });
  const [cv, g] = mkCanvas(256, 96), t = canvasTex(cv); const tag = new THREE.Sprite(new THREE.SpriteMaterial({ map: t, transparent: true, depthWrite: false })); tag.scale.set(.8, .3, 1); G.add(tag);
  const held = new THREE.Mesh(new THREE.SphereGeometry(.11, 10, 8), SNOW); held.visible = false; G.add(held);
  return (CACHE[c] = { c, s, tag, cv, g, t, held, sig: '' }); }
function drawTag(b) { const sig = b.c + b.hp + b.side; if (sig === b.a.sig) return; b.a.sig = sig; const g = b.a.g; g.clearRect(0, 0, 256, 96); g.textAlign = 'center'; g.textBaseline = 'middle'; g.font = `900 40px ${SANS}`; g.lineWidth = 8; g.strokeStyle = '#10182c'; g.strokeText(short(b.c), 128, 28); g.fillStyle = b.side ? '#ff8a8a' : '#8fd0ff'; g.fillText(short(b.c), 128, 28);
  g.font = `900 38px ${SANS}`; const hearts = b.hp > 0 ? '♥'.repeat(b.hp) : 'OUT'; g.strokeText(hearts, 128, 72); g.fillStyle = b.hp > 0 ? '#ff5566' : '#cccccc'; g.fillText(hearts, 128, 72); b.a.t.needsUpdate = true; }
let BOTS = [];
function lineUp() { if (!TEAM) TEAM = defaults(); for (const k in CACHE) { const a = CACHE[k]; a.s.grp.visible = false; a.tag.visible = false; a.held.visible = false; }
  BOTS = []; [...TEAM.us.map((c, i) => [c, 0, i + 1]), ...TEAM.them.map((c, i) => [c, 1, i])].forEach(([c, side, lane]) => { const a = actor(c), b = { a, c, side, lane, row: 0, hp: 2, h: hOf(c), st: 'hide', t: rnd(.6, 2.6), x: 0, y: 0, z: 0, fx: 0, fz: 0, tx: 0, ty: 0, tz: 0, dir: 1, flinch: 0 };
    a.s.grp.visible = true; a.tag.visible = true; a.held.visible = false; const p = hidePos(b); b.x = p.x; b.y = p.y; b.z = p.z; a.s.grp.position.set(b.x, b.y, b.z); a.s.tilt = 0; BOTS.push(b); drawTag(b); }); }
const coverOf = b => COV[b.side][b.lane][b.row];
const back = side => side ? -1 : 1; // which way is "behind your cover"
function hidePos(b) { const cv = coverOf(b); return { x: cv.x, y: Math.min(0, cv.h - b.h - .12), z: cv.z + back(b.side) * .55 }; }
function peekPos(b) { const cv = coverOf(b), z = cv.z + back(b.side) * .55; return b.h >= 1.6 && Math.random() < .6 ? { x: cv.x + rnd(-.3, .3), y: Math.min(0, cv.h + .62 - b.h), z } : { x: cv.x + b.dir * (cv.hw + .34), y: 0, z }; }

// ---------------- you ----------------
const PL = { row: 0, hp: 3, lean: 0, leanWant: 0, duck: 0, duckWant: 0, cool: 0, auto: 0 };
const S = { on: false, over: 0, round: 0, us: 0, them: 0, t: 0, msg: 'Press START', hits: 0, up: false, upT: 0, wait: 0, hurt: 0 };
const LV = [{ name: 'EASY', err: .95, fly: 1.15, rest: 1.25 }, { name: 'NORMAL', err: .55, fly: .95, rest: 1 }, { name: 'HARD', err: .3, fly: .78, rest: .72 }];
const lvl = () => LV[clamp(VRS.snowLvl === undefined ? 1 : VRS.snowLvl, 0, 2)];
const spotZ = row => ROWZ[row] + 1.25;
const st = station('snow', 'SNOWBALL FIGHT', AX, AZ + spotZ(0) - 1.15, 0, 'snow', { place: 'Rooms', noSign: true });
st.desk = [new THREE.Vector3(0, 1.65, 0), new THREE.Vector3(0, 1.3, -8)];
const off = { x: 0, z: 0, t: 0 }; // where your head is compared with the middle of your play space (VR)
const at = { x: 0, z: spotZ(0) }; // your spot; it slides when you move up
function place() { const c = Math.cos(RIG.yaw), s = Math.sin(RIG.yaw), flat = !renderer.xr.isPresenting; RIG.x = AX + at.x + (flat ? PL.lean : 0) - (c * off.x + s * off.z); RIG.z = AZ + at.z - (-s * off.x + c * off.z); RIG.y = flat ? -PL.duck : 0; applyRig(); }
function seatMe() { if (renderer.xr.isPresenting) { const h = renderer.xr.getCamera().position; off.x = h.x; off.z = h.z; } else off.x = off.z = 0; place(); }
st.onEnter = () => { at.z = spotZ(PL.row); off.t = .3; seatMe(); };
const headL = () => G.worldToLocal(camW.clone());

// ---------------- snowballs ----------------
const GRAV = 9.8, BGEO = new THREE.SphereGeometry(.09, 10, 8), BALLS = [], BITS = [];
const bitGeo = new THREE.SphereGeometry(.045, 6, 4);
function splat(p, n = 14) { for (let i = 0; i < n; i++) { const m = new THREE.Mesh(bitGeo, SNOW); m.position.copy(p); G.add(m); BITS.push({ m, v: new THREE.Vector3(rnd(-1.6, 1.6), rnd(.2, 2.6), rnd(-1.6, 1.6)), t: rnd(.3, .65) }); } }
const poof = () => sfx('tap', .9);
function launch(from, vel, owner, side) { const m = new THREE.Mesh(BGEO, SNOW); m.position.copy(from); G.add(m); BALLS.push({ m, v: vel.clone(), owner, side, t: 0 }); }
// the speed that carries a ball from a to b in T seconds
const aimAt = (a, b, T) => new THREE.Vector3((b.x - a.x) / T, (b.y - a.y) / T + GRAV * T / 2, (b.z - a.z) / T);
const inCover = p => COVERS.find(c => Math.abs(p.x - c.x) < c.hw + .06 && Math.abs(p.z - c.z) < c.hd + .06 && p.y < c.h + .05);
function struck(p, side) { // who on the OTHER side does this ball touch
  for (const b of BOTS) if (b.side !== side && b.hp > 0 && Math.hypot(p.x - b.x, p.z - b.z) < .36 && p.y > Math.max(0, b.y) && p.y < b.y + b.h * .98) return b;
  if (side === 1 && PL.hp > 0) { const h = headL(); if (p.distanceTo(h) < .27 || Math.hypot(p.x - h.x, p.z - h.z) < .26 && p.y > .25 && p.y < h.y - .15) return 'you'; }
  return null; }
function ballTick(dt) { for (let i = BALLS.length - 1; i >= 0; i--) { const q = BALLS[i], p = q.m.position; q.t += dt; let dead = false;
    for (let k = 0; k < 5 && !dead; k++) { const d = dt / 5; q.v.y -= GRAV * d; p.addScaledVector(q.v, d);
      if (inCover(p) || p.y < .05) { dead = true; splat(p); if (Math.abs(p.z - at.z) < 2.5) poof(); break; }
      if (!S.on) continue; if (q.owner === 'you' && sharkHit(p)) { dead = true; splat(p, 24); sharkShot(); break; } const h = struck(p, q.side); if (h) { dead = true; splat(p, 24); hitSomeone(h, q.owner); } }
    if (dead || q.t > 4) { G.remove(q.m); BALLS.splice(i, 1); } }
  for (let i = BITS.length - 1; i >= 0; i--) { const b = BITS[i]; b.t -= dt; b.v.y -= 6 * dt; b.m.position.addScaledVector(b.v, dt); if (b.t <= 0) { G.remove(b.m); BITS.splice(i, 1); } } }

// ---------------- the shark ----------------
// Once in a while a shark bursts up through the snow between the two teams and does the Shark Bark. Hit him for a bonus.
const SHK = { s: standee(G, 'shark', 1.9, 0, 0, { alive: false }), ph: 'hidden', t: 0, wait: 10 }; SHK.s.grp.visible = false;
function sharkUp() { if (SHK.ph !== 'hidden') return; const g = SHK.s.grp; g.position.set((Math.random() < .5 ? -1.4 : 1.4) + rnd(-.2, .2), -2, rnd(.4, 1.4)); g.visible = true; SHK.ph = 'up'; SHK.t = 0; splat(new THREE.Vector3(g.position.x, .15, g.position.z), 30); playClip('shark_bark', 1); }
function sharkDown() { SHK.ph = 'down'; SHK.t = 0; }
const sharkHit = p => (SHK.ph === 'up' || SHK.ph === 'stay') && Math.hypot(p.x - SHK.s.grp.position.x, p.z - SHK.s.grp.position.z) < .5 && p.y > .05 && p.y < SHK.s.grp.position.y + 1.85;
function sharkShot() { const g = SHK.s.grp; addChips(25); sfx('ding'); playClip('shark_bark', 1); pop(G, 'SHARK BARK!  +25', g.position.x, 2.3, g.position.z, 2.4, 1.6, '#9ad8ff'); sharkDown(); }
function sharkTick(dt) { if (SHK.ph === 'hidden') { if (S.on && S.wait <= 0) { SHK.wait -= dt; if (SHK.wait <= 0) sharkUp(); } return; }
  const g = SHK.s.grp; SHK.t += dt;
  if (SHK.ph === 'up') { g.position.y = Math.min(0, -2 + SHK.t * 5); if (g.position.y >= 0) { SHK.ph = 'stay'; SHK.t = 0; } }
  else if (SHK.ph === 'stay') { g.position.y = Math.abs(Math.sin(SHK.t * 8)) * .14; if (SHK.t > 3.5) sharkDown(); } // he hops as he barks
  else { g.position.y = -SHK.t * 3; if (g.position.y < -2) sharkHide(); } }
function sharkHide() { SHK.ph = 'hidden'; SHK.s.grp.visible = false; SHK.wait = rnd(18, 35); }

// ---------------- hits, moving up, rounds ----------------
const VOICED = { got: 'Got you!', hit: 'Hey! Right in the face!', move: 'Move up! Move up!', cheer: 'We win! Hot chocolate is on them!', gloat: 'Too cold for you? Rematch any time!' };
const LEANNE = { got: 'Got you, innit!', hit: 'Oi! Right in the face, innit!', move: 'Move up, move up, innit!', cheer: 'We won, innit! Hot chocolate is on them!', gloat: 'Bit cold for you, innit? Rematch any time!' };
function call(c, k, opt = { ifQuiet: true }) { say('sn_' + c + '_' + k, short(c), (c === 'leanne' ? LEANNE : VOICED)[k], opt); }
function hitSomeone(who, owner) { sfx('slap'); if (who === 'you') { PL.hp--; S.hurt = .7; pulseAll(.9, 200); toast(PL.hp > 0 ? 'You got hit!  ' + '♥'.repeat(PL.hp) + ' left' : 'You are OUT! Cheer your team on.', 2.5); if (owner && owner.c) call(owner.c, 'got'); }
  else { who.hp--; who.flinch = .8; drawTag(who); if (owner === 'you') { S.hits++; addChips(5); sfx('ding'); pulseAll(.4, 80); pop(G, who.hp > 0 ? 'HIT!' : short(who.c) + ' IS OUT!', who.x, Math.max(1.5, who.y + who.h) + .45, who.z, who.hp > 0 ? 1.1 : 2, 1.4, who.side ? '#ffd54a' : '#ff8a8a'); } else call(who.c, 'hit');
    if (who.hp <= 0) { who.st = 'out'; who.a.held.visible = false; who.tx = (who.lane === 1 ? -5.4 : who.lane === 2 ? 5.4 : who.a.s.grp.position.x < 0 ? -5.4 : 5.4); who.tz = back(who.side) * (6 + who.lane); if (S.upT > 5) S.upT = 5; } }
  checkRound(); }
const alive = side => BOTS.filter(b => b.side === side && b.hp > 0);
function checkRound() { if (!S.on || S.wait > 0) return; const theyOut = !alive(1).length, weOut = !alive(0).length && PL.hp <= 0; if (!theyOut && !weOut) return;
  if (theyOut) S.us++; else S.them++; const done = S.us >= 2 || S.them >= 2; S.msg = theyOut ? 'Your team takes the round!' : 'The other team takes the round.'; toast(S.msg + `  ${S.us} - ${S.them}`, 3.5); sfx(theyOut ? 'big' : 'lose'); if (theyOut) confetti(G.localToWorld(new THREE.Vector3(0, 2.6, at.z - 2)), 180);
  S.up = false; ring.visible = false; if (done) finish(S.us > S.them); else S.wait = 4; }
function newRound() { S.round++; S.wait = 0; S.upT = 9; S.up = false; ring.visible = false; PL.row = 0; PL.hp = 3; PL.lean = PL.leanWant = 0; PL.duck = PL.duckWant = 0; at.z = spotZ(0); seatMe(); for (const q of BALLS) G.remove(q.m); BALLS.length = 0; lineUp(); S.msg = 'Round ' + S.round + ': look round your fort and throw!'; pop(G, 'ROUND ' + S.round, 0, 2.7, 3, 2.2, 1.8, '#ffffff'); sfx('ding'); }
function start() { if (S.on) return; showButtons(false); sharkHide(); SHK.wait = rnd(8, 14); Object.assign(S, { on: true, over: 0, round: 0, us: 0, them: 0, t: 0, hits: 0, hurt: 0 }); newRound(); BTNS.forEach(redraw); say('sn_start', 'Stef', 'Snowball fight! Get behind something!', { now: true }); }
function finish(won) { showButtons(true); S.on = false; S.over = 6; ring.visible = false; if (won) { VRS.snowWins = (VRS.snowWins || 0) + 1; saveVR(); addChips(150); confetti(G.localToWorld(new THREE.Vector3(0, 3, at.z - 3)), 260); }
  S.msg = won ? `YOU WIN ${S.us}-${S.them}!  +150 chips, ${S.hits} hits` : `They win ${S.them}-${S.us}. ${S.hits} hits. Rematch?`; toast(S.msg, 5); call(pick(won ? TEAM.us : TEAM.them), won ? 'cheer' : 'gloat', { now: true }); BTNS.forEach(redraw); UI.dirty = true; }
// move up: the glowing ring behind your next cover
const ring = new THREE.Group(); G.add(ring); ring.visible = false;
{ const r = new THREE.Mesh(new THREE.RingGeometry(.42, .58, 32), new THREE.MeshBasicMaterial({ color: '#ffd54a', side: THREE.DoubleSide, depthTest: false, transparent: true })); r.rotation.x = -Math.PI / 2; r.position.y = .03; r.renderOrder = 8; ring.add(r);
  const [c, g] = mkCanvas(512, 160); g.fillStyle = 'rgba(20,30,60,.92)'; rr(g, 4, 4, 504, 152, 34); g.fill(); g.lineWidth = 8; g.strokeStyle = '#ffd54a'; rr(g, 8, 8, 496, 144, 30); g.stroke(); g.fillStyle = '#ffd54a'; g.font = `900 74px ${SANS}`; g.textAlign = 'center'; g.textBaseline = 'middle'; g.fillText('MOVE UP ▲', 256, 84);
  const sg = new THREE.Mesh(new THREE.PlaneGeometry(.95, .3), new THREE.MeshBasicMaterial({ map: canvasTex(c), transparent: true, depthTest: false, side: THREE.DoubleSide })); sg.position.y = 2.15; sg.renderOrder = 9; ring.add(sg);
  const hb = new THREE.Mesh(new THREE.BoxGeometry(.95, .34, .12), new THREE.MeshBasicMaterial({ visible: false })); hb.position.y = 2.15; hb.userData.invisiblePick = true; hb.userData.click = () => moveUp(); ring.add(hb); PICK.push(hb); ring.userData.hb = hb; }
function call_up() { S.upT = 10; let moved = false; for (const b of BOTS) if (b.hp > 0 && b.row < 2) { b.row++; b.st = 'run'; b.a.held.visible = false; moved = true; }
  if (PL.hp > 0 && PL.row < 2) { S.up = true; ring.visible = true; ring.position.set(0, 0, spotZ(PL.row + 1)); toast('Move up! Click the gold marker (or press W).', 3); }
  if (moved) { const a = alive(0)[0]; if (a) call(a.c, 'move'); sfx('whoosh'); } }
function moveUp() { if (!S.on || !S.up || PL.hp <= 0) return; S.up = false; ring.visible = false; PL.row++; PL.leanWant = 0; sfx('whoosh'); S.msg = PL.row === 2 ? 'Point blank! Duck and throw!' : 'Closer. Keep your head down.'; }

// ---------------- the other five think ----------------
function botTick(b, dt) { const a = b.a, s = a.s; b.flinch = Math.max(0, b.flinch - dt);
  const ease = (p, v) => { const d = Math.hypot(p.x - b.x, p.y - b.y, p.z - b.z), m = v * dt; if (d <= m) { b.x = p.x; b.y = p.y; b.z = p.z; return true; } b.x += (p.x - b.x) * m / d; b.y += (p.y - b.y) * m / d; b.z += (p.z - b.z) * m / d; return false; };
  let walking = 0;
  if (b.st === 'out') { if (!ease({ x: b.tx, y: 0, z: b.tz }, 2.6)) walking = 1; }
  else if (!S.on || S.wait > 0) ease(hidePos(b), 2);
  else if (b.st === 'run') { if (ease(hidePos(b), 3.2)) { b.st = 'hide'; b.t = rnd(.3, 1.6); } else walking = 1; }
  else if (b.st === 'hide') { ease(hidePos(b), 3); b.t -= dt; if (b.t <= 0) { b.dir = Math.random() < .5 ? -1 : 1; const p = peekPos(b); b.tx = p.x; b.ty = p.y; b.tz = p.z; b.st = 'peek'; } }
  else if (b.st === 'peek') { if (ease({ x: b.tx, y: b.ty, z: b.tz }, 3.4)) { b.st = 'aim'; b.t = rnd(.55, .95) * (b.side ? lvl().rest : 1.1); a.held.visible = true; } }
  else if (b.st === 'aim') { b.t -= dt; if (b.t <= 0) { a.held.visible = false; botThrow(b); b.st = 'linger'; b.t = rnd(.3, .6); } }
  else if (b.st === 'linger') { b.t -= dt; if (b.t <= 0) { b.st = 'hide'; b.t = rnd(1.5, 3.8) * (b.side ? lvl().rest : 1.15); } }
  s.grp.position.set(b.x, b.y, b.z); s.walkY = walking ? Math.abs(Math.sin(S.t * 11 + b.lane)) * .07 : 0; s.tilt = b.st === 'out' ? .1 : b.flinch > 0 ? Math.sin(b.flinch * 30) * .16 : 0; s.hopY = S.over > 0 && b.hp > 0 ? Math.abs(Math.sin(S.over * 9 + b.lane)) * .18 : 0;
  if (a.held.visible) a.held.position.set(b.x + .28, b.y + b.h * .93, b.z); a.tag.position.set(b.x, Math.max(1.35, b.y + b.h + .22), b.z); }
function botThrow(b) { let target = null;
  if (b.side === 1) { const mates = alive(0); if (PL.hp > 0 && (!mates.length || Math.random() < .36)) target = headL().add(new THREE.Vector3(0, -.08, 0)); else if (mates.length) { const m = pick(mates); target = new THREE.Vector3(m.x, Math.max(.9, m.y + m.h * .7), m.z); } }
  else { const foes = alive(1); if (foes.length) { const up = foes.filter(f => f.st === 'aim' || f.st === 'peek' || f.st === 'linger'), f = pick(up.length ? up : foes); target = new THREE.Vector3(f.x, Math.max(1.3, f.y + f.h * .75), f.z); } }
  if (!target) return; const e = b.side ? lvl().err : .95; target.x += rnd(-e, e); target.y += rnd(-e, e) * .5; const from = new THREE.Vector3(b.x + .28, b.y + b.h * .93, b.z), d = from.distanceTo(target);
  launch(from, aimAt(from, target, clamp(d / 15, .45, 1.2) * (b.side ? lvl().fly : 1)), b, b.side); if (b.side === 1) sfx('whoosh'); }

// ---------------- your throws: VR ----------------
const inHand = new Map(); // src -> the snowball it is holding
const usingButton = H => { const [o, d] = handRay(H), hit = pick3(o, d); return !!(hit && hit.object.userData.click); };
GRABS.push({ near: pos => { if (RIG.area !== 'snow' || !S.on || PL.hp <= 0) return false; const H = HANDS.find(h => h.src && handPos(h).distanceTo(pos) < .01); return !H || !usingButton(H); }, // a hand aimed at a button presses it instead
  grab: H => { const m = new THREE.Mesh(BGEO, SNOW); G.add(m); inHand.set(H, m); sfx('tick'); },
  hold: (H, pos) => { const m = inHand.get(H); if (m) m.position.copy(G.worldToLocal(pos.clone())); },
  release: (H, end) => { const vel = swing(H.hist, end); const m = inHand.get(H); if (!m) return; inHand.delete(H); const from = m.position.clone(); G.remove(m); if (!S.on || PL.hp <= 0) return;
    const q = WORLD.getWorldQuaternion(new THREE.Quaternion()).invert(), v = vel.clone().applyQuaternion(q); let sp = v.length();
    if (sp < 1.4) { const [o, d] = handRay(H); v.copy(d).applyQuaternion(q).multiplyScalar(13); v.y += 1.6; sp = v.length(); } // a gentle let-go throws where you point
    else v.multiplyScalar(clamp(sp * 2.4, 9, 19) / sp);
    launch(from, assist(from, v), 'you', 0); sfx('whoosh'); pulse(H, .35, 40); } });
// the trigger usually comes up as the arm is already slowing, so take the fastest moment of the last bit of the swing
function swing(hs, end) { let best = end; const last = hs.length && hs[hs.length - 1].t;
  for (let i = 3; i < hs.length; i++) { const a = hs[i - 3], b = hs[i]; if (last - b.t > .16 || b.t <= a.t) continue; const v = b.p.clone().sub(a.p).divideScalar(b.t - a.t); if (v.length() > best.length()) best = v; }
  return best; }
// a little help: if the throw is close to someone showing, bend it towards them
function assist(from, v) { let best = null, ba = .24; const flatV = new THREE.Vector3(v.x, 0, v.z).normalize();
  for (const b of BOTS) { if (b.side !== 1 || b.hp <= 0 || b.st === 'hide') continue; const t = new THREE.Vector3(b.x, Math.max(1.3, b.y + b.h * .7), b.z), f = new THREE.Vector3(t.x - from.x, 0, t.z - from.z).normalize(), ang = Math.acos(clamp(f.dot(flatV), -1, 1)); if (ang < ba) { ba = ang; best = t; } }
  if (!best) return v; const d = from.distanceTo(best); return v.lerp(aimAt(from, best, clamp(d / clamp(v.length(), 9, 18), .35, 1.2)), .8); }

// ---------------- your throws: flat screen ----------------
const mray = new THREE.Raycaster(), mv = new THREE.Vector2(); const cvs = document.querySelector('canvas');
function mousePoint() { mray.setFromCamera(mv, camera); const o = G.worldToLocal(mray.ray.origin.clone()), d = G.worldToLocal(mray.ray.origin.clone().add(mray.ray.direction)).sub(o).normalize();
  let best = 40, hitP = null; const v = new THREE.Vector3();
  for (const b of BOTS) { if (b.side !== 1 || b.hp <= 0) continue; const along = v.set(b.x - o.x, b.y + b.h * .72 - o.y, b.z - o.z).dot(d); if (along < 1 || along > best) continue; const p = o.clone().addScaledVector(d, along); if (Math.hypot(p.x - b.x, p.z - b.z) < .6 && p.y > b.y + .5 && p.y < b.y + b.h + .35) { best = along; hitP = p.set(p.x, clamp(p.y, Math.max(.3, b.y + b.h * .4), b.y + b.h * .9), b.z); } }
  if (hitP) return hitP;
  if (SHK.ph === 'up' || SHK.ph === 'stay') { const q = SHK.s.grp.position, along = v.set(q.x - o.x, q.y + .7 - o.y, q.z - o.z).dot(d), p = o.clone().addScaledVector(d, along); if (along > 1 && Math.hypot(p.x - q.x, p.z - q.z) < .7 && p.y > 0 && p.y < q.y + 1.5) return p.set(q.x, q.y + .7, q.z); }
  for (let t = .5; t < 30; t += .12) { const p = o.clone().addScaledVector(d, t); const c = p.y >= .06 && inCover(p); if (p.y < .06 || c && c.z < 0) return p; }
  return o.addScaledVector(d, 18); }
function throwAt(target) { if (!S.on || PL.hp <= 0 || PL.cool > 0) return false; PL.cool = .65; const h = headL(), from = new THREE.Vector3(h.x + (target.x >= h.x ? .3 : -.3), Math.max(h.y - .1, coverOf({ side: 0, lane: 0, row: PL.row }).h + .15), h.z - .3), d = from.distanceTo(target); launch(from, aimAt(from, target, clamp(d / 15, .3, 1.15)), 'you', 0); sfx('whoosh'); return true; }
addEventListener('pointerdown', e => { if (RIG.area !== 'snow' || e.target.tagName !== 'CANVAS' || renderer.xr.isPresenting || !S.on) return; const r = cvs.getBoundingClientRect(); mv.set((e.clientX - r.left) / r.width * 2 - 1, -(e.clientY - r.top) / r.height * 2 + 1); mray.setFromCamera(mv, camera);
  const h = pick3(mray.ray.origin, mray.ray.direction); if (h && h.object.userData.click) return;
  const t = mousePoint(); if (e.pointerType === 'touch') { PL.leanWant = t.x < 0 ? -1.05 : 1.05; PL.lean = PL.leanWant; PL.auto = 1.1; place(); } throwAt(t); });
addEventListener('pointermove', e => { if (RIG.area !== 'snow') return; const r = cvs.getBoundingClientRect(); mv.set((e.clientX - r.left) / r.width * 2 - 1, -(e.clientY - r.top) / r.height * 2 + 1); });
const down = {};
addEventListener('keydown', e => { down[e.code] = true; }); addEventListener('keyup', e => { down[e.code] = false; });
KEYS.push(e => { if (RIG.area !== 'snow') return; if (e.code === 'Enter') { e.preventDefault(); start(); } else if (e.code === 'KeyW') moveUp(); else if (e.code === 'Space') { e.preventDefault(); if (S.on) throwAt(mousePoint()); else start(); } });

// ---------------- boards and buttons ----------------
const [bc, bg] = mkCanvas(1024, 300), bt = canvasTex(bc); let bsig = '';
const board = new THREE.Mesh(new THREE.PlaneGeometry(5.2, 1.52), new THREE.MeshBasicMaterial({ map: bt, transparent: true })); board.position.set(0, 3.6, -9.5); G.add(board);
function drawBoard() { const sig = [S.on, S.us, S.them, PL.hp, S.msg, VRS.snowWins || 0, TEAM && TEAM.us.join() + TEAM.them.join()].join('|'); if (sig === bsig) return; bsig = sig; const g = bg; g.clearRect(0, 0, 1024, 300); g.fillStyle = 'rgba(14,24,52,.9)'; rr(g, 4, 4, 1016, 292, 40); g.fill(); g.lineWidth = 8; g.strokeStyle = '#ffd54a'; rr(g, 8, 8, 1008, 284, 36); g.stroke();
  g.textAlign = 'center'; g.textBaseline = 'middle'; g.fillStyle = '#fff'; g.font = `900 70px ${SANS}`; g.fillText(`SNOWBALL FIGHT   ${S.us} - ${S.them}`, 512, 66);
  if (TEAM) { g.font = `800 36px ${SANS}`; g.fillStyle = '#8fd0ff'; g.fillText('You, ' + TEAM.us.map(short).join(', '), 265, 134); g.fillStyle = '#ff8a8a'; g.fillText(TEAM.them.map(short).join(', '), 760, 134); g.fillStyle = '#ffd54a'; g.fillText('vs', 512, 134); }
  g.fillStyle = '#ff5566'; g.font = `900 44px ${SANS}`; g.fillText(S.on ? '♥'.repeat(Math.max(0, PL.hp)) || 'OUT' : 'Matches won: ' + (VRS.snowWins || 0), 512, 188); g.fillStyle = '#ffe9a8'; g.font = `700 36px ${SANS}`; g.fillText(S.msg, 512, 250); bt.needsUpdate = true; }
// buttons on the inside of your fort (put away while you play, so a throw never presses one)
const btn = new THREE.Group(); btn.position.set(0, -.08, ROWZ[0] + .29); G.add(btn); const UP = Math.PI / 2;
railButton(btn, .3, -.17, 1.3, 0, btnText('START', '3 against 3'), () => start(), UP);
railButton(btn, .3, .17, 1.3, 0, btnText(() => lvl().name, 'difficulty'), () => { VRS.snowLvl = ((VRS.snowLvl === undefined ? 1 : VRS.snowLvl) + 1) % 3; saveVR(); BTNS.forEach(redraw); }, UP);
railButton(btn, .3, -.17, 1.15, 0, btnText('TEAMS', 'shuffle'), () => { shuffle(); }, UP);
railButton(btn, .3, .17, 1.15, 0, btnText('EXIT', 'to casino'), () => goStation('back_snow'), UP);
for (const m of btn.children) m.scale.set(1, 1, 1.55);
const showButtons = on => { btn.visible = on; for (const m of btn.children) { const i = PICK.indexOf(m); if (on && i < 0) PICK.push(m); else if (!on && i >= 0) PICK.splice(i, 1); } };
door(G, '◀ CASINO', 'neon', 0, 11, Math.PI, () => goStation('back_snow'), { glow: '#bfe6ff' });
// a red flash when you are hit
const hurtM = new THREE.Mesh(new THREE.SphereGeometry(.4, 16, 10), new THREE.MeshBasicMaterial({ color: '#ffffff', side: THREE.BackSide, transparent: true, opacity: 0, depthTest: false, depthWrite: false })); hurtM.renderOrder = 30; hurtM.visible = false; G.add(hurtM);

A.onEnter = () => { RIG.lock = true; PL.row = 0; PL.hp = 3; PL.lean = PL.leanWant = PL.duck = PL.duckWant = 0; at.z = spotZ(0); TEAM = defaults(); lineUp(); S.on = false; S.us = S.them = S.over = 0; S.msg = 'Press START. Lean round your fort to see them.'; BTNS.forEach(redraw);
  toast(renderer.xr.isPresenting ? 'Hold trigger or grip for a snowball, swing and let go. Duck and lean for real!' : 'A / D lean · S duck · click to throw · W move up', 5); };
A.onExit = () => { sharkHide(); showButtons(true); RIG.y = 0; S.on = false; ring.visible = false; for (const q of BALLS) G.remove(q.m); BALLS.length = 0; for (const b of BITS) G.remove(b.m); BITS.length = 0; for (const m of inHand.values()) G.remove(m); inHand.clear(); BTNS.forEach(redraw); };
NAV.push(n => { if (n === 'snow') off.t = .3; });

onFrame((dt, t) => {
  if (RIG.area !== 'snow') return;
  for (let i = 0; i < FN; i++) { let y = fpos[i * 3 + 1] - dt * (.5 + (i % 5) * .08); if (y < 0) y += 7; fpos[i * 3 + 1] = y; fpos[i * 3] += Math.sin(t + i) * dt * .12; } fgeo.attributes.position.needsUpdate = true;
  BULBS.forEach((b, i) => b.scale.setScalar(1 + Math.max(0, Math.sin(t * 3 + i)) * .35));
  if (off.t > 0) { off.t -= dt; if (off.t <= 0) seatMe(); }
  S.t += dt; PL.cool = Math.max(0, PL.cool - dt);
  // lean and duck on a flat screen (in VR you do them yourself)
  if (!renderer.xr.isPresenting) { if (PL.auto > 0) { PL.auto -= dt; if (PL.auto <= 0) PL.leanWant = 0; } else PL.leanWant = down.KeyA ? -1.1 : down.KeyD ? 1.1 : 0; PL.duckWant = down.KeyS || down.KeyC ? .65 : 0; }
  const k = Math.min(1, dt * 10), want = spotZ(PL.row), sliding = Math.abs(at.z - want) > .001, moving = sliding || Math.abs(PL.lean - PL.leanWant) > .002 || Math.abs(PL.duck - PL.duckWant) > .002;
  if (sliding) { at.z += clamp(want - at.z, -4.5 * dt, 4.5 * dt); COMFORT.move = 1; }
  if (moving) { PL.lean += (PL.leanWant - PL.lean) * k; PL.duck += (PL.duckWant - PL.duck) * k; if (Math.abs(PL.lean - PL.leanWant) <= .002) PL.lean = PL.leanWant; if (Math.abs(PL.duck - PL.duckWant) <= .002) PL.duck = PL.duckWant; place(); }
  for (const b of BOTS) botTick(b, dt);
  ballTick(dt); sharkTick(dt);
  if (S.on) { if (S.wait > 0) { S.wait -= dt; if (S.wait <= 0) newRound(); } else { S.upT -= dt; if (S.upT <= 0) call_up(); } }
  else if (S.over > 0) S.over -= dt;
  if (ring.visible) { ring.children[0].scale.setScalar(1 + Math.sin(t * 6) * .1); ring.children[1].position.y = 2.15 + Math.sin(t * 3) * .06; }
  S.hurt = Math.max(0, S.hurt - dt); hurtM.visible = S.hurt > 0; if (hurtM.visible) { hurtM.position.copy(headL()); hurtM.material.opacity = S.hurt * .7; }
  drawBoard();
});
if (/debug/.test(location.search)) window.DBG = Object.assign(window.DBG || {}, { SNOW: { S, PL, COV, at, get BOTS() { return BOTS; }, BALLS, SHK, sharkUp, start, throwAt, moveUp, call_up, shuffle, V: (x, y, z) => new THREE.Vector3(x, y, z), G } });
