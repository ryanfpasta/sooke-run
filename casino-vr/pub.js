// The Wookiee & Whistle: a cosy English pub. Throw real darts against the landlord (best of five rounds, three darts each) and have a natter
// with him at the bar. VR: pick a dart off the stand (trigger or grip), throw it like a dart. Flat screen: aim with the mouse, click to throw.
import { THREE, rnd, pick, clamp, say, sfx, PICK, GRABS, station, area, door, onFrame, renderer, camera, camW, pulse, HANDS, handRay, pop, addChips, toast, UI, mkCanvas, canvasTex, rr, MAT, box, VRS, saveVR, KEYS, RIG, SANS, goStation, scene, audio, confetti, me, CNAME, isQuiet } from './core.js';
import { makeBoard, BOARDS } from './craps.js';
import { M, sph, cyl, cone, eye } from './cantina.js';
import * as TALK from './talk.js';
import { makeVoice } from './tts.js';
import { converse } from './converse.js';
import { LEVELS, qcat } from './quizq.js';
import { CLIPS } from './pubclips.js';
import { playClip, standee } from './core.js';
import { wallTex, floorTex, ceilTex, beamTex, barTex, brickTex, flagTex, signTex, boardTex, ORDER } from './pubart.js';

export const AX = -300, AZ = 300;
export const A = area('pub', AX, AZ, { r: 7, floorR: 6.5, bg: '#1a0f08', fog: [14, 30], floorMat: new THREE.MeshLambertMaterial({ map: floorTex, color: '#d8c6b0' }), music: 'vo/music_sockhop.mp3', musMul: .5, noDogs: false });
const G = A.grp; if (A.floor) { const i = PICK.indexOf(A.floor); if (i >= 0) PICK.splice(i, 1); }
export { pubDoorPic } from './pubart.js';

// ---------------- the room ----------------
const W = 4.6, ZB = -4.0, ZF = 3.6, H = 3.1;
const basic = (map, o = {}) => new THREE.MeshBasicMaterial(Object.assign({ map, color: '#e0d4c2' }, o));
const wall = (w, h, x, y, z, ry, m) => { const p = new THREE.Mesh(new THREE.PlaneGeometry(w, h), m); p.position.set(x, y, z); p.rotation.y = ry; G.add(p); return p; };
wall(2 * W, H, 0, H / 2, ZB, 0, basic(wallTex)); wall(2 * W, H, 0, H / 2, ZF, Math.PI, basic(wallTex));
wall(ZF - ZB, H, -W, H / 2, (ZF + ZB) / 2, Math.PI / 2, basic(wallTex)); wall(ZF - ZB, H, W, H / 2, (ZF + ZB) / 2, -Math.PI / 2, basic(wallTex));
const ceil = new THREE.Mesh(new THREE.PlaneGeometry(2 * W, ZF - ZB), basic(ceilTex)); ceil.rotation.x = Math.PI / 2; ceil.position.set(0, H, (ZF + ZB) / 2); G.add(ceil);
for (let z = ZB + .8; z < ZF; z += 1.55) box(G, 2 * W, .22, .2, new THREE.MeshBasicMaterial({ map: beamTex, color: '#cfc0aa' }), 0, H - .11, z);
for (const x of [-W + .1, W - .1]) for (const z of [ZB + .1, ZF - .1]) box(G, .2, H, .2, new THREE.MeshBasicMaterial({ map: beamTex, color: '#cfc0aa' }), x, H / 2, z);
const glowTex = (() => { const [c, g] = mkCanvas(128, 128), r = g.createRadialGradient(64, 64, 2, 64, 64, 62); r.addColorStop(0, 'rgba(255,220,150,1)'); r.addColorStop(.3, 'rgba(255,170,70,.5)'); r.addColorStop(1, 'rgba(255,150,40,0)'); g.fillStyle = r; g.fillRect(0, 0, 128, 128); return canvasTex(c); })();
const glow = (parent, x, y, z, s, op = .9) => { const sp = new THREE.Sprite(new THREE.SpriteMaterial({ map: glowTex, blending: THREE.AdditiveBlending, depthWrite: false, transparent: true, opacity: op })); sp.position.set(x, y, z); sp.scale.setScalar(s); parent.add(sp); return sp; };
const LAMPS = []; for (const [x, z] of [[-2.2, .6], [0, -1.6], [2.0, 1.6], [-2.2, -2.6]]) { const l = new THREE.Group(); l.position.set(x, H - .1, z); G.add(l); cyl(l, .01, .01, .7, M('#222'), 0, -.35, 0); { const sh = cone(l, .32, .26, new THREE.MeshBasicMaterial({ color: '#1f5a3c' }), 0, -.78, 0, 20); sh.rotation.x = Math.PI; } sph(l, .07, new THREE.MeshBasicMaterial({ color: '#fff1c0' }), 0, -.86, 0); LAMPS.push(glow(l, 0, -.88, 0, 1.5, .85)); }
door(G, '◀ CASINO', 'neon', -1.6, ZF - .12, Math.PI, () => goStation('back_darts'), { glow: '#ffb05a' });

// fireplace, mantel, flag, clock
{ const f = new THREE.Group(); f.position.set(-W + .3, 0, -1.3); f.rotation.y = Math.PI / 2; G.add(f);
  box(f, 2.0, 1.6, .5, new THREE.MeshLambertMaterial({ map: brickTex, color: '#d0b8a8' }), 0, .8, 0); box(f, .9, .85, .12, M('#120805'), 0, .55, .21); box(f, 2.3, .09, .62, M('#4a2a14'), 0, 1.65, .02);
  for (const s of [-.14, .14]) cyl(f, .06, .06, .5, M('#3a2412'), s, .2, .25).rotation.z = Math.PI / 2;
  const fire = glow(f, 0, .5, .28, 1.6, 1); const fire2 = glow(f, 0, .42, .27, .8, 1); f.userData.fire = [fire, fire2]; LAMPS.fire = [fire, fire2];
  const flag = new THREE.Mesh(new THREE.PlaneGeometry(1.2, .6), new THREE.MeshBasicMaterial({ map: flagTex, side: THREE.DoubleSide })); flag.position.set(0, 2.4, .26); f.add(flag); box(f, 1.28, .05, .03, M('#4a2a14'), 0, 2.72, .27);
  const clock = new THREE.Mesh(new THREE.CircleGeometry(.24, 28), basic((() => { const [c, g] = mkCanvas(256, 256); g.fillStyle = '#f4ecd8'; g.beginPath(); g.arc(128, 128, 126, 0, 7); g.fill(); g.lineWidth = 12; g.strokeStyle = '#4a2a14'; g.stroke(); g.fillStyle = '#222'; g.font = `800 26px ${SANS}`; g.textAlign = 'center'; g.textBaseline = 'middle'; for (let i = 1; i <= 12; i++) g.fillText(String(i), 128 + Math.sin(i * Math.PI / 6) * 96, 128 - Math.cos(i * Math.PI / 6) * 96); g.lineWidth = 8; g.strokeStyle = '#111'; g.beginPath(); g.moveTo(128, 128); g.lineTo(128, 52); g.moveTo(128, 128); g.lineTo(178, 150); g.stroke(); return canvasTex(c); })())); clock.position.set(.85, 2.05, .26); f.add(clock);
  // two armchairs
  for (const x of [-1.5, 1.5]) { const a = new THREE.Group(); a.position.set(x, 0, 1.25); a.rotation.y = x < 0 ? .5 : -.5; f.add(a); box(a, .8, .4, .75, M('#7a1f24'), 0, .3, 0); box(a, .8, .62, .18, M('#7a1f24'), 0, .6, -.33); for (const s of [-.45, .45]) box(a, .12, .5, .75, M('#6a1a1f'), s, .45, 0); } }
// tables and stools with pints
for (const [x, z] of [[-2.7, 1.3], [-2.6, -1.6]]) { const t = new THREE.Group(); t.position.set(x, 0, z); G.add(t); cyl(t, .5, .5, .05, M('#5a3418'), 0, 1.0, 0, 28); cyl(t, .06, .09, .98, M('#2a1a10'), 0, .5, 0); cyl(t, .32, .32, .04, M('#2a1a10'), 0, .02, 0, 20);
  for (let k = 0; k < 3; k++) { const a = k * 2.1 + x, s = new THREE.Group(); s.position.set(Math.sin(a) * .8, 0, Math.cos(a) * .8); t.add(s); cyl(s, .2, .2, .06, M('#7a1f24'), 0, .58, 0, 18); for (const q of [[-.12, -.12], [.12, -.12], [-.12, .12], [.12, .12]]) cyl(s, .02, .02, .58, M('#2a1a10'), q[0], .29, q[1], 6); }
  for (const [px, pz] of [[-.18, .1], [.2, -.12]]) { cyl(t, .045, .036, .14, new THREE.MeshPhongMaterial({ color: '#c88a1c', transparent: true, opacity: .9 }), px, 1.1, pz, 12); cyl(t, .046, .046, .03, M('#fff7e0'), px, 1.185, pz, 12); } }

// ---------------- the darts lane (station 1) ----------------
const st = station('darts', 'DARTS (THE PUB)', AX, AZ - 2.68, 0, 'pub', { place: 'Rooms', noSign: true }); const T = st.grp;
st.desk = [new THREE.Vector3(0, 1.72, .45), new THREE.Vector3(0, 1.74, -1.2)];
const BZ = -1.22, BY = 1.73, SC = 1.3; // the board plane (T-local) and its height; the board is drawn 30% bigger than a real one so it reads well
const BOARD_R = .226 * SC;
const cab = new THREE.Group(); cab.position.set(0, BY, BZ - .03); T.add(cab);
box(cab, 1.25, 1.25, .06, M('#1d0f07'), 0, 0, -.02);
for (const s of [-1, 1]) { const door1 = box(cab, .52, 1.2, .05, M('#4a2a14'), s * .88, 0, .0); door1.rotation.y = -s * .35; door1.position.x = s * .8; const inner = box(door1, .42, 1.1, .01, M('#2f1a0b'), 0, 0, .03); void inner; }
box(cab, 1.3, .06, .1, M('#4a2a14'), 0, .65, 0); box(cab, 1.3, .06, .1, M('#4a2a14'), 0, -.65, 0);
const boardMesh = new THREE.Mesh(new THREE.CircleGeometry(BOARD_R + .005, 72), new THREE.MeshBasicMaterial({ map: boardTex, color: '#e9e2d4' })); boardMesh.position.set(0, BY, BZ); T.add(boardMesh);
// oche line and a rubber mat, plus a sign on the wall
box(T, 1.1, .012, .26, M('#222'), 0, .006, 1.28); box(T, 1.1, .014, .035, M('#fff'), 0, .012, 1.16);
{ const [c, g] = mkCanvas(512, 128); g.fillStyle = '#1a1a1a'; rr(g, 0, 0, 512, 128, 20); g.fill(); g.fillStyle = '#ffd54a'; g.textAlign = 'center'; g.textBaseline = 'middle'; g.font = `900 70px ${SANS}`; g.fillText('2.37 m  ·  THE OCHE', 256, 66); const p = new THREE.Mesh(new THREE.PlaneGeometry(.5, .125), new THREE.MeshBasicMaterial({ map: canvasTex(c), transparent: true })); p.rotation.x = -Math.PI / 2; p.position.set(0, .02, 1.5); T.add(p); }
// the stand with the darts on it
const RACK = new THREE.Group(); RACK.position.set(.5, 1.1, .45); T.add(RACK); box(RACK, .46, .05, .2, M('#4a2a14'), 0, 0, 0); box(RACK, .06, 1.0, .06, M('#4a2a14'), 0, -.5, 0); box(RACK, .26, .02, .26, M('#222'), 0, -.99, 0);
{ const [lc, lg] = mkCanvas(512, 128); lg.fillStyle = '#c4161c'; rr(lg, 0, 0, 512, 128, 24); lg.fill(); lg.lineWidth = 8; lg.strokeStyle = '#ffd54a'; rr(lg, 6, 6, 500, 116, 20); lg.stroke(); lg.fillStyle = '#fff'; lg.textAlign = 'center'; lg.textBaseline = 'middle'; lg.font = `900 58px ${SANS}`; lg.fillText('GRAB A DART', 256, 68);
  const lab = new THREE.Mesh(new THREE.PlaneGeometry(.5, .125), new THREE.MeshBasicMaterial({ map: canvasTex(lc), transparent: true })); lab.position.set(0, .42, 0); lab.rotation.x = -.35; RACK.add(lab); RACK.userData.lab = lab; RACK.userData.gl = glow(RACK, 0, .1, .05, .9, .55); }
const rackHit = new THREE.Mesh(new THREE.BoxGeometry(.5, .3, .3), new THREE.MeshBasicMaterial({ visible: false })); rackHit.position.set(0, .08, 0); RACK.add(rackHit); PICK.push(rackHit);

// ---------------- darts ----------------
const brass = new THREE.MeshPhongMaterial({ color: '#d9b04a', shininess: 120, specular: '#fff' }), steel = new THREE.MeshPhongMaterial({ color: '#cfd3dc', shininess: 120, specular: '#fff' });
function makeDart(col) { const g = new THREE.Group(); const barrel = new THREE.Mesh(new THREE.CylinderGeometry(.0052, .0046, .05, 10), brass); barrel.rotation.x = Math.PI / 2; barrel.position.z = -.02; g.add(barrel);
  const tip = new THREE.Mesh(new THREE.ConeGeometry(.0028, .026, 8), steel); tip.rotation.x = -Math.PI / 2; tip.position.z = -.058; g.add(tip);
  const shaft = new THREE.Mesh(new THREE.CylinderGeometry(.0026, .0026, .04, 8), new THREE.MeshPhongMaterial({ color: col })); shaft.rotation.x = Math.PI / 2; shaft.position.z = .025; g.add(shaft);
  const fm = new THREE.MeshBasicMaterial({ color: col, side: THREE.DoubleSide }); for (let i = 0; i < 2; i++) { const f = new THREE.Mesh(new THREE.PlaneGeometry(.026, .044), fm); f.rotation.x = Math.PI / 2; f.rotation.z = i * Math.PI / 2; f.position.z = .062; g.add(f); }
  g.visible = false; T.add(g); return g; }
const TIP = .071; // pivot to tip distance
const DARTS = { you: [0, 1, 2, 3].map(() => ({ g: makeDart('#d42a2a'), st: 'off', v: new THREE.Vector3(), dir: new THREE.Vector3(0, 0, -1), who: 'you' })), him: [0, 1, 2].map(() => ({ g: makeDart('#2aa04a'), st: 'off', v: new THREE.Vector3(), dir: new THREE.Vector3(0, 0, -1), who: 'him' })) };
const stand = [0, 1, 2].map(i => { const g = makeDart('#d42a2a'); g.parent.remove(g); RACK.add(g); g.position.set(-.13 + i * .13, .1, 0); g.rotation.set(-Math.PI / 2 + .25, 0, 0); g.scale.setScalar(1.7); g.visible = false; return g; });
const refill0 = () => stand.forEach(s => { s.visible = true; });
const D = { turn: 'idle', round: 1, left: 3, you: 0, him: 0, ys: [], hs: [], held: null, last: '', t: 0, resolving: 0, best: VRS.dartBest || 0, banner: '', stT: 0, stB: 0, stBest: 0 };
const _q = new THREE.Quaternion(), _v = new THREE.Vector3(), _v2 = new THREE.Vector3(), NEG_Z = new THREE.Vector3(0, 0, -1);
const qInv = () => T.getWorldQuaternion(new THREE.Quaternion()).invert();

// ---------------- scoring ----------------
function score(dx, dy) { const r = Math.hypot(dx, dy) / SC * 1000; if (r > 170) return { pts: 0, txt: 'Off the board' }; if (r <= 6.35) return { pts: 50, txt: 'BULLSEYE', bull: 2 }; if (r <= 15.9) return { pts: 25, txt: 'Outer bull', bull: 1 };
  const ang = (Math.atan2(dx, dy) + Math.PI * 2 + Math.PI / 20) % (Math.PI * 2), n = ORDER[Math.floor(ang / (Math.PI / 10)) % 20];
  if (r >= 99 && r <= 107) return { pts: n * 3, txt: 'Treble ' + n, n, m: 3 }; if (r >= 162) return { pts: n * 2, txt: 'Double ' + n, n, m: 2 }; return { pts: n, txt: String(n), n, m: 1 }; }

// ---------------- sound ----------------
function tone(f, d, type = 'sine', gain = .2, when = 0, slide = 0) { const ac = audio(); if (!ac) return; const t = ac.currentTime + when, o = ac.createOscillator(), g = ac.createGain(); o.type = type; o.frequency.setValueAtTime(f, t); if (slide) o.frequency.exponentialRampToValueAtTime(Math.max(30, f + slide), t + d); g.gain.setValueAtTime(gain, t); g.gain.exponentialRampToValueAtTime(.0001, t + d); o.connect(g); g.connect(ac.destination); o.start(t); o.stop(t + d + .02); }
function noise(d, gain = .2, when = 0, hp = 800, lp = 0) { const ac = audio(); if (!ac) return; const t = ac.currentTime + when, n = Math.floor(ac.sampleRate * d), b = ac.createBuffer(1, n, ac.sampleRate), a = b.getChannelData(0); for (let i = 0; i < n; i++) a[i] = (Math.random() * 2 - 1) * Math.pow(1 - i / n, 2);
  const s = ac.createBufferSource(); s.buffer = b; const f = ac.createBiquadFilter(); f.type = 'highpass'; f.frequency.value = hp; s.connect(f); let node = f; if (lp) { const l = ac.createBiquadFilter(); l.type = 'lowpass'; l.frequency.value = lp; node.connect(l); node = l; } const g = ac.createGain(); g.gain.value = gain; node.connect(g); g.connect(ac.destination); s.start(t); }
const SND = {
  whoosh() { noise(.22, .14, 0, 900, 4200); }, thunk(p = 1) { noise(.05, .35 * p, 0, 500, 3000); tone(150, .12, 'sine', .45 * p, 0, -70); tone(900, .03, 'triangle', .12 * p); }, miss() { noise(.1, .2, 0, 200, 900); tone(120, .1, 'sine', .25, 0, -40); },
  pickup() { tone(660, .04, 'triangle', .1); tone(990, .05, 'triangle', .08, .04); }, tick() { tone(1300, .03, 'square', .06); },
  ding() { [880, 1320].forEach((f, i) => tone(f, .5, 'sine', .18, i * .03)); }, cheer() { noise(.9, .18, 0, 700, 3500); [392, 494, 587, 784].forEach((f, i) => tone(f, .18, 'triangle', .15, i * .09)); }, groan() { tone(196, .5, 'sawtooth', .1, 0, -60); tone(165, .5, 'sawtooth', .08, .25, -50); },
  win() { [523, 659, 784, 1047, 1319].forEach((f, i) => tone(f, .22, 'triangle', .16, i * .1)); }, lose() { [392, 330, 262, 196].forEach((f, i) => tone(f, .3, 'sawtooth', .09, i * .24, -20)); },
};
// a line with a recording plays it; anything else (AI chat replies) is spoken by the relay or the browser
const clipId = t => { let h = 0x811c9dc5; for (let i = 0; i < t.length; i++) h = Math.imul(h ^ t.charCodeAt(i), 0x01000193) >>> 0; return h.toString(16).padStart(8, '0'); };
function L(text, opt = { now: true }) { if (opt.ifQuiet && !isQuiet()) return; CONV.interrupt(); hv.stop(); const id = clipId(text); say('pl_' + id, 'Landlord', text, opt); if (!CLIPS.has(id)) hv.speak(text); }
const talking = () => hv.busy() || !isQuiet();

// ---------------- the chalkboard ----------------
const [cc, cg] = mkCanvas(1024, 640), chalkT = canvasTex(cc);
const chalk = new THREE.Mesh(new THREE.PlaneGeometry(1.15, 1.15 * 640 / 1024), new THREE.MeshBasicMaterial({ map: chalkT })); chalk.position.set(-1.5, 1.55, -.45); chalk.rotation.y = .55; T.add(chalk); box(chalk, 1.2, .74, .04, M('#4a2a14'), 0, 0, -.03);
let chalkSig = '';
function drawChalk() { const sig = [D.turn, D.round, D.left, D.you, D.him, D.ys.join(), D.hs.join(), D.last, D.best, D.banner].join('|'); if (sig === chalkSig) return; chalkSig = sig; const g = cg;
  g.fillStyle = '#1d2b24'; g.fillRect(0, 0, 1024, 640); g.strokeStyle = 'rgba(255,255,255,.12)'; g.lineWidth = 3; for (let i = 0; i < 12; i++) { g.beginPath(); g.moveTo(0, 40 + i * 52); g.lineTo(1024, 46 + i * 52); g.stroke(); }
  g.fillStyle = '#f5f2e8'; g.textAlign = 'center'; g.textBaseline = 'middle'; g.font = `900 70px ${SANS}`; g.fillText('DARTS · BEST OF 5 ROUNDS', 512, 56); g.fillStyle = '#ffe08a'; g.font = `800 42px ${SANS}`; g.fillText(D.turn === 'idle' ? 'Pick up a dart to start!' : D.turn === 'over' ? D.banner : `Round ${Math.min(D.round, 5)} of 5  ·  ${D.turn === 'you' ? 'YOUR throw (' + D.left + ' left)' : "LANDLORD'S throw"}`, 512, 122);
  g.textAlign = 'left'; g.font = `800 52px ${SANS}`; const row = (y, name, tot, arr, col) => { g.fillStyle = col; g.fillText(name, 40, y); g.textAlign = 'right'; g.font = `900 100px ${SANS}`; g.fillText(String(tot), 980, y + 6); g.textAlign = 'left'; g.font = `700 36px ${SANS}`; g.fillStyle = '#d8d4c4'; for (let i = 0; i < 5; i++) { g.fillText(arr[i] !== undefined ? String(arr[i]) : '·', 40 + i * 96, y + 62); } g.font = `800 52px ${SANS}`; };
  row(228, 'YOU', D.you, D.ys, '#ffb3b3'); row(414, 'LANDLORD', D.him, D.hs, '#b3ffc8');
  g.textAlign = 'center'; g.fillStyle = '#ffd54a'; g.font = `800 40px ${SANS}`; g.fillText(D.last || ' ', 512, 575); g.fillStyle = '#9fb8a8'; g.font = `700 28px ${SANS}`; g.fillText('Your best: ' + D.best, 512, 614); chalkT.needsUpdate = true; }

// ---------------- throwing ----------------
const boardPos = (p, d) => { // where a dart at p flying along d first crosses the board plane (T-local), or null
  return null; };
function launch(dart, pL, vL, who) { dart.st = 'fly'; dart.who = who; dart.g.position.copy(pL); dart.v.copy(vL); dart.dir.copy(vL).normalize(); dart.g.visible = true; dart.t = 0; SND.whoosh(); }
function assist(pL, vL, k = .45) { if (vL.z > -1.5) return; const t = (BZ - pL.z) / vL.z; if (t <= 0 || t > 1.6) return; const hx = pL.x + vL.x * t, hy = pL.y + vL.y * t - 4.9 * t * t, ex = 0 - hx, ey = BY - hy; if (Math.hypot(ex, ey) > .5) return; vL.x += k * ex / t; vL.y += k * ey / t; }
function solve(from, tx, ty, speed) { // a velocity that lands on (tx, ty) on the board plane
  const dz = from.z - BZ, t = Math.sqrt(dz * dz + (tx - from.x) ** 2 + (ty - from.y) ** 2) / speed; return new THREE.Vector3((tx - from.x) / t, (ty - from.y) / t + 4.9 * t, (BZ - from.z) / t); }
function pending() { return DARTS.you.some(d => d.st === 'fly') || DARTS.him.some(d => d.st === 'fly'); }
function stepDart(d, dt) {
  if (d.st !== 'fly') return; d.t += dt; if (d.t > 4) { d.st = 'off'; d.g.visible = false; resolved(d, { pts: 0, txt: 'Missed the lot' }); return; } const p = d.g.position; d.v.y -= 9.8 * dt; const tipPrev = _v.copy(p).addScaledVector(d.dir, TIP); p.addScaledVector(d.v, dt); d.dir.copy(d.v).normalize(); const tip = _v2.copy(p).addScaledVector(d.dir, TIP);
  d.g.quaternion.setFromUnitVectors(NEG_Z, d.dir);
  if (tip.z <= BZ && tipPrev.z > BZ) { const u = (tipPrev.z - BZ) / (tipPrev.z - tip.z), hx = tipPrev.x + (tip.x - tipPrev.x) * u, hy = tipPrev.y + (tip.y - tipPrev.y) * u; land(d, hx, hy); return; }
  if (p.y < .05) { d.st = 'off'; d.g.visible = false; SND.miss(); resolved(d, { pts: 0, txt: 'Missed the lot' }); } }
function land(d, hx, hy) { const dx = hx - 0, dy = hy - BY, inBoard = Math.hypot(dx, dy) < BOARD_R + .005, onWall = Math.abs(hx) < 4.2 && hy > .1 && hy < 3.0, s = inBoard ? score(dx, dy) : { pts: 0, txt: onWall ? 'In the wall' : 'Missed' };
  d.st = 'stuck'; const dir = d.dir.clone(); dir.z = Math.min(dir.z, -.55); dir.normalize(); d.g.quaternion.setFromUnitVectors(NEG_Z, dir); d.g.position.set(hx, hy, BZ).addScaledVector(dir, -(TIP - .014)); d.stuckAt = performance.now(); d.wob = 1; SND.thunk(inBoard ? 1 : .6);
  if (d.who === 'you') for (const H of HANDS) pulse(H, .5, 28); resolved(d, s); }
function resolved(d, s) { d.pts = s.pts; callout(d, s); if (s.pts > 0) hitFlash(s); if (d.who === 'you') { D.you += s.pts; D.rY += s.pts; D.dartsY.push(s); } else { D.him += s.pts; D.rH += s.pts; D.dartsH.push(s); } D.last = (d.who === 'you' ? 'You: ' : 'Landlord: ') + s.txt + (s.pts ? ' (' + s.pts + ')' : ''); D.resolving--; D.t = Math.max(D.t, .5); }
function callout(d, s) { const x = d.g.position.x, y = (d.g.position.y || BY) + .3;
  if (s.pts > 0) pop(T, s.pts >= 40 || s.bull === 2 ? s.txt.toUpperCase() + ' ' + s.pts : s.txt + ' · ' + s.pts, clamp(x, -.8, .8), clamp(y, 1.2, 2.5), BZ + .35, 1.2, 1.5, s.pts >= 40 ? '#ffe45c' : '#fff'); else pop(T, s.txt, clamp(x, -.8, .8), clamp(y, 1.2, 2.4), BZ + .35, 1.1, 1.3, '#ff8a8a');
  if (s.bull === 2) { SND.ding(); SND.cheer(); L(pick(['Bullseye! Get you!', 'Right in the middle!']), { now: true }); } else if (s.pts >= 40) { SND.ding(); } else if (s.pts === 0) { if (s.txt === 'In the wall') L(pick(['Oi! Mind me wallpaper!', 'That one is going on your tab.']), { ifQuiet: true }); } }

// the wedge you hit lights up for a moment
const FLASH = [];
function hitFlash(s) { const col = s.bull ? '#ff4a4a' : s.m === 3 ? '#ffd54a' : s.m === 2 ? '#7fe0ff' : '#ffffff'; let geo;
  if (s.bull) geo = new THREE.CircleGeometry((s.bull === 2 ? 6.35 : 15.9) * SC / 1000, 28);
  else { const i = ORDER.indexOf(s.n), th = Math.PI / 2 - i * Math.PI / 10, [r0, r1] = s.m === 3 ? [99, 107] : s.m === 2 ? [162, 170] : [15.9, 162]; geo = new THREE.RingGeometry(r0 * SC / 1000, r1 * SC / 1000, 10, 1, th - Math.PI / 20, Math.PI / 10); }
  const m = new THREE.Mesh(geo, new THREE.MeshBasicMaterial({ color: col, transparent: true, opacity: .8, blending: THREE.AdditiveBlending, depthWrite: false, side: THREE.DoubleSide })); m.position.set(0, BY, BZ + .004); T.add(m); FLASH.push({ m, t: 0 }); }
// ---------------- the game ----------------
function resetGame() { Object.assign(D, { stT: 0, stB: 0, stBest: 0, turn: 'you', round: 1, left: 3, you: 0, him: 0, ys: [], hs: [], rY: 0, rH: 0, dartsY: [], dartsH: [], last: '', banner: '', resolving: 0, t: 0, phase: 'throw' }); refill(); }
function refill() { stand.forEach((s, i) => { s.visible = i < D.left; }); }
refill0();
function clearBoard() { for (const d of [...DARTS.you, ...DARTS.him]) { d.st = 'off'; d.g.visible = false; } }
function afterYou() { D.ys.push(D.rY); const t3 = D.rY; const ds = D.dartsY.slice(); D.stT += ds.filter(s => s.m === 3).length; D.stB += ds.filter(s => s.bull === 2).length; D.stBest = Math.max(D.stBest, t3);
  const nt = s => s.m === 3 ? 'T' + s.n : s.m === 2 ? 'D' + s.n : s.bull ? (s.bull === 2 ? 'Bull' : '25') : String(s.pts); D.last = `Round ${D.round}: ${t3}  (${ds.map(nt).join(' ')})`;
  const key = s => s.n || (s.bull ? 'B' + s.bull : 0); if (ds.length === 3 && key(ds[0]) && ds.every(s => key(s) === key(ds[0]))) { addChips(15); toast('HAT TRICK! Three in the same spot  +15 chips', 4); SND.cheer(); } else if (t3 >= 100 && t3 < 180) { addChips(5); toast('TON! ' + t3 + '  +5 chips', 3); }
  clearBoard(); D.turn = 'him'; D.phase = 'wait'; D.t = 1.1; D.rH = 0; D.dartsH = []; D.hn = 0; L(t3 >= 100 ? 'Blimey! Not bad at all.' : t3 >= 45 ? pick(['Decent round, that.', 'Not bad. Not bad at all.']) : pick(['Hmm. Have you had a go before?', 'Ooh, unlucky.', 'Well, you did hit the pub.']), { now: true }); if (t3 === 180) { SND.cheer(); confetti(T.localToWorld(new THREE.Vector3(0, 2.2, BZ + .5)), 160); toast('ONE HUNDRED AND EIGHTY!', 4); } }
function landlordThrow() { const lead = D.you - D.him, sig = (.05 + D.round * .01) * (lead > 40 ? .78 : lead < -40 ? 1.2 : 1), tx = rnd(-.02, .02), ty = BY + rnd(-.03, .1); const dart = DARTS.him[D.hn++], from = new THREE.Vector3(.95 + rnd(-.04, .04), 1.52, .9);
  const aimx = tx + (Math.random() + Math.random() + Math.random() - 1.5) * sig * 1.6, aimy = ty + (Math.random() + Math.random() + Math.random() - 1.5) * sig * 1.6; D.resolving++; launch(dart, from, solve(from, aimx, aimy, 7.6), 'him'); }
function afterHim() { D.hs.push(D.rH); clearBoard(); const y = D.rY, h = D.rH; L(h > y ? pick(["Ha! That's how it's done!", 'Another pint for me, I think.']) : h < y ? pick(["Beginner's luck.", 'You are on form tonight.']) : 'All square, that round.', { now: true });
  D.round++; if (D.round > 5) return finish(); D.turn = 'you'; D.left = 3; D.rY = 0; D.dartsY = []; D.phase = 'throw'; refill(); }
function finish() { D.turn = 'over'; D.phase = 'over'; D.left = 3; refill0(); const win = D.you > D.him, draw = D.you === D.him; const chips = Math.max(10, Math.floor(D.you / 3)) + (win ? 120 : 0); addChips(chips);
  if (D.you > D.best) { D.best = D.you; VRS.dartBest = D.best; saveVR(); }
  D.banner = win ? `YOU WIN ${D.you}–${D.him}!` : draw ? `A DRAW ${D.you}–${D.him}!` : `LANDLORD WINS ${D.him}–${D.you}`; D.last = `+${chips} Freak Chips · grab a dart to play again`;
  if (win) { SND.win(); confetti(T.localToWorld(new THREE.Vector3(0, 2.2, BZ + .6)), 180); L(pick(['Fair play. The next round is on me. Pretend, mind.', 'You beat me! Do not tell the regulars.']), { now: true }); } else { SND.lose(); L(pick(['Better luck next time, love.', 'Years of practice, that. Have another go.']), { now: true }); }
  toast(D.banner + ` · +${chips} chips`, 5); setTimeout(() => toast(`Best round ${D.stBest} · Trebles ${D.stT} · Bulls ${D.stB}`, 5), 1800); }
function onThrow() { D.left--; D.resolving++; stand.forEach((s, i) => { s.visible = i < D.left; }); }

GRABS.push({ mesh: rackHit, near: p => D.turn !== 'him' && D.turn !== 'wait' && D.left > 0 && !D.held && RACK.getWorldPosition(_v).distanceTo(p) < .42, can: () => (D.turn === 'idle' || D.turn === 'over' || (D.turn === 'you' && D.left > 0)) && !D.held && RIG.at === 'darts',
  grab(src) { if (D.turn === 'idle' || D.turn === 'over') resetGame(); const d = DARTS.you.find(x => x.st === 'off'); if (!d) return; D.held = d; d.st = 'held'; d.g.visible = true; stand[D.left - 1].visible = false; SND.pickup(); },
  hold(src, pW) { const d = D.held; if (!d) return; const l = T.worldToLocal(pW.clone()); let dir = NEG_Z.clone(); if (src.ctl && src.src) { dir = handRay(src)[1].applyQuaternion(qInv()); } d.dir.copy(dir); d.g.position.copy(l).addScaledVector(dir, .0); d.g.quaternion.setFromUnitVectors(NEG_Z, dir); },
  release(src, vW) { const d = D.held; if (!d) return; D.held = null; const vL = vW.clone().applyQuaternion(qInv()), p = d.g.position.clone(), sp = vL.length(); if (sp < .9) { d.st = 'off'; d.g.visible = false; stand[D.left - 1].visible = true; SND.tick(); return; }
    // forgiving throw: take the direction you threw in, find where that line meets the board, pull it most of the way toward the bullseye
    // (people throw darts in an arc and gently), then give it enough speed to actually arrive. The further off line you throw, the further off the dart lands.
    const dir = vL.clone().normalize(), u = dir.z < -.15 ? (BZ - p.z) / dir.z : -1, hx = p.x + dir.x * u, hy = p.y + dir.y * u;
    if (u > 0 && u < 8 && Math.abs(hx) < 1.3 && Math.abs(hy - BY) < 1.5) vL.copy(solve(p, hx * .55, BY + (hy - BY) * .2, clamp(sp * 1.4, 4.8, 9))); else vL.setLength(clamp(sp * 1.5, 4.8, 10));
    onThrow(); launch(d, p, vL, 'you'); for (const H of HANDS) if (H.held === null) pulse(H, .3, 20); } });

// VR shortcut: point at the board and press the trigger to throw a dart along your ray (for when hand-throwing is fiddly)
function rayThrow(hit, src) { if (!hit || !src || RIG.at !== 'darts' || D.turn === 'him' || D.turn === 'wait' || pending() || (D.turn === 'you' && D.left <= 0) || D.held) return; audio(); if (D.turn === 'idle' || D.turn === 'over') resetGame(); const d = DARTS.you.find(x => x.st === 'off'); if (!d) return;
  const from = T.worldToLocal(handPos(src).clone()), tgt = T.worldToLocal(hit.point.clone()); const sw = .012; stand[Math.max(0, D.left - 1)].visible = false; onThrow(); launch(d, from, solve(from, tgt.x + rnd(-sw, sw), tgt.y + rnd(-sw, sw), 7.4), 'you'); pulse(src, .5, 30); }
boardMesh.userData.click = rayThrow; PICK.push(boardMesh); rackHit.userData.click = () => toast('Grab a dart with the trigger or grip and throw it, or point at the board and press the trigger', 4);
// flat screen: aim with the mouse (the sight sways a little, like a real arm), click to throw
const mouse = new THREE.Vector2(0, .1), caster = new THREE.Raycaster(); let sway = 0;
const sight = new THREE.Mesh(new THREE.RingGeometry(.012, .017, 24), new THREE.MeshBasicMaterial({ color: '#ff4040', transparent: true, opacity: .9, depthTest: false })); sight.renderOrder = 10; sight.visible = false; T.add(sight);
renderer.domElement.addEventListener('pointermove', e => { const r = renderer.domElement.getBoundingClientRect(); mouse.set((e.clientX - r.left) / r.width * 2 - 1, -(e.clientY - r.top) / r.height * 2 + 1); });
function aimPoint(t) { caster.setFromCamera(mouse, camera); const o = T.worldToLocal(caster.ray.origin.clone()), d = caster.ray.direction.clone().transformDirection(new THREE.Matrix4().copy(T.matrixWorld).invert()); if (d.z > -.01) return null; const u = (BZ - o.z) / d.z; const x = o.x + d.x * u, y = o.y + d.y * u; const s = .012 + .008 * Math.min(1, D.moveV || 0); return { x: x + Math.sin(t * 2.3) * s * 1.4 + Math.sin(t * 3.7) * s * .6, y: y + Math.cos(t * 1.9) * s + Math.sin(t * 4.1) * s * .5 }; }
renderer.domElement.addEventListener('pointerdown', e => { if (e.button !== 0 || renderer.xr.isPresenting || RIG.at !== 'darts') return; const r = renderer.domElement.getBoundingClientRect(); mouse.set((e.clientX - r.left) / r.width * 2 - 1, -(e.clientY - r.top) / r.height * 2 + 1);
  if (D.turn === 'him' || D.turn === 'wait' || pending() || (D.turn === 'you' && D.left <= 0)) return; audio(); if (D.turn === 'idle' || D.turn === 'over') resetGame(); const d = DARTS.you.find(x => x.st === 'off'), a = aimPoint(performance.now() / 1000); if (!d || !a) return;
  const from = new THREE.Vector3(.22, 1.5, .85); onThrow(); launch(d, from, solve(from, a.x + rnd(-.006, .006), a.y + rnd(-.006, .006), 7.4), 'you'); });
let lastMouse = new THREE.Vector2();

// ---------------- the bar and the landlord (station 2) ----------------
const st2 = station('publandlord', 'THE LANDLORD', AX + 3.15, AZ + .9, -Math.PI / 2, 'pub', { place: 'Rooms', noSign: true }); const BG = st2.grp;
st2.desk = [new THREE.Vector3(0, 1.72, 1.3), new THREE.Vector3(0, 1.3, -1.4)];
const barMat = new THREE.MeshLambertMaterial({ map: barTex, color: '#e8d4c0' });
box(BG, 3.4, 1.0, .8, barMat, 0, .5, -.4); box(BG, 3.6, .07, .95, new THREE.MeshPhongMaterial({ map: barTex, shininess: 70, color: '#f0dcc8' }), 0, 1.03, -.4); box(BG, 3.5, .05, .06, MAT.gold, 0, .22, .1);
for (const x of [-1.2, -.6, 0, .6, 1.2]) { const h = new THREE.Group(); h.position.set(x, 1.07, -.55); BG.add(h); cyl(h, .03, .03, .25, new THREE.MeshPhongMaterial({ color: '#c9a56e', shininess: 90 }), 0, .12, 0); const hand = cyl(h, .018, .02, .3, new THREE.MeshPhongMaterial({ color: '#2a1a10' }), 0, .38, 0); hand.rotation.x = .25; const badge = box(h, .08, .1, .015, new THREE.MeshBasicMaterial({ color: ['#c4161c', '#0c8a3c', '#d9a93e', '#1b2f7a', '#7a1f24'][Math.floor((x + 1.2) / .6)] }), 0, .2, .04); void badge; }
// back bar: shelves, bottles, mirror, the pub sign
box(BG, 3.6, 2.7, .2, M('#3a200f'), 0, 1.35, -2.55); for (const y of [1.2, 1.7, 2.2]) box(BG, 3.4, .04, .3, M('#5a3418'), 0, y, -2.4);
for (let r = 0; r < 3; r++) for (let i = 0; i < 16; i++) { const col = ['#2a6a3a', '#7a4a1c', '#a82a2a', '#d6c27a', '#3a4a8a', '#b0782a'][(i * 7 + r * 3) % 6]; const b = cyl(BG, .035, .035, .22, new THREE.MeshPhongMaterial({ color: col, transparent: true, opacity: .92, shininess: 90 }), -1.55 + i * .2, 1.33 + r * .5, -2.4, 10); cyl(b, .012, .016, .09, new THREE.MeshPhongMaterial({ color: col }), 0, .15, 0, 8); }
const sign = new THREE.Mesh(new THREE.PlaneGeometry(1.5, .6), new THREE.MeshBasicMaterial({ map: signTex })); sign.position.set(0, 2.58, -2.43); BG.add(sign);
for (const x of [-1.9, 1.9]) { const gl = glow(BG, x, 2.2, -2.2, 1.1, .8); void gl; }
// pints on the counter
for (const [x, z] of [[-.9, -.15], [.95, -.25], [1.25, -.1]]) { cyl(BG, .045, .036, .14, new THREE.MeshPhongMaterial({ color: '#c88a1c', transparent: true, opacity: .9 }), x, 1.14, z, 12); cyl(BG, .046, .046, .03, M('#fff7e0'), x, 1.225, z, 12); }
// the landlord himself
const LL = new THREE.Group(); LL.position.set(0, 0, -1.35); BG.add(LL);
const skin = M('#e8b08a'), vest = M('#6a1a24'), shirt = M('#f1ece0'), trou = M('#2a2a34'), capc = M('#3a4a5a');
cyl(LL, .3, .34, .85, vest, 0, .95, 0, 24); box(LL, .52, .42, .3, M('#fff8ec'), 0, 1.15, .14).scale.set(.9, .6, .3); cyl(LL, .08, .08, .06, M('#d9a93e'), 0, 1.25, .26, 12).rotation.x = Math.PI / 2;
cyl(LL, .16, .16, .55, trou, -.13, .28, 0, 12); cyl(LL, .16, .16, .55, trou, .13, .28, 0, 12);
const LH = new THREE.Group(); LH.position.set(0, 1.62, 0); LL.add(LH);
sph(LH, .21, skin, 0, .05, 0, 1, 1.05, 1); sph(LH, .035, M('#e08a7a'), 0, .03, .21, 1.2, 1, 1); eye(LH, -.075, .1, .185, .028); eye(LH, .075, .1, .185, .028); for (const s of [-1, 1]) { sph(LH, .05, M('#e69a8a'), s * .13, -.02, .17, 1, .7, .5); const br = box(LH, .08, .018, .02, M('#9a9a9a'), s * .075, .16, .2); br.rotation.z = s * -.2; }
sph(LH, .09, M('#bdbdbd'), -.07, -.06, .21, 1.5, .6, .6); sph(LH, .09, M('#bdbdbd'), .07, -.06, .21, 1.5, .6, .6); const mouth = box(LH, .08, .02, .01, M('#5a1a1a'), 0, -.12, .205);
sph(LH, .22, capc, 0, .2, -.01, 1, .45, 1); const brim = new THREE.Mesh(new THREE.CylinderGeometry(.16, .16, .02, 20, 1, false, -Math.PI / 2, Math.PI), capc); brim.position.set(0, .13, .15); brim.rotation.x = .15; LH.add(brim);
const ARM = [-1, 1].map(s => { const a = new THREE.Group(); a.position.set(s * .38, 1.42, 0); LL.add(a); cyl(a, .075, .07, .55, shirt, 0, -.25, 0, 12); sph(a, .07, skin, 0, -.56, 0); return a; });
const glass = new THREE.Group(); const gm = cyl(glass, .05, .04, .15, new THREE.MeshPhongMaterial({ color: '#cfe8ff', transparent: true, opacity: .55 }), 0, 0, 0, 12); void gm; glass.position.set(.25, 1.0, .3); LL.add(glass);
const hv = makeVoice({ kind: 'male', pitch: .9, rate: 1, npc: 'landlord' }); let busy = false, msg = 'Just talk to the landlord, or have a game of darts.', lt = 0;
const say2 = m => { msg = m; UI.dirty = true; };
BOARDS.push(makeBoard(BG, -1.05, 1.7, .05, .5, 'THE WOOKIEE & WHISTLE', () => ({ right: 'Pretend pints', sub: TALK.hasCode() ? 'Have a natter' : 'Family code needed', subR: 'darts by the fire', msg })));
const QUIPS = ['Welcome to the Wookiee and Whistle! What can I get you?', "Mind the dog hair. It's a pub, it comes with the place.", "Fancy a game of darts? I'll go easy on you. Probably.", 'Proper pint, that. Well, pretend proper.', "Oi oi! Look what the cat dragged in. What'll it be, then?", "Don't just stand there gawping like a lemon. Say something!", "Your round, is it? No? Typical.", 'Blimey, look at the state of you. Pull up a stool.'];
// Shark stands next to the landlord; click him for the bark (Ryan's own "Shark Bark" recording)
const SHARK = standee(BG, 'shark', 1.0, -.5, -.2, { y: 1.04 }); let sharkHop = 0;
const shit = new THREE.Mesh(new THREE.BoxGeometry(.6, 1.0, .4), new THREE.MeshBasicMaterial({ visible: false })); shit.position.set(-.5, 1.54, -.2); BG.add(shit); PICK.push(shit); shit.userData.click = () => { playClip('shark_bark', 1); sharkHop = .5; toast('Shark:  M ũ!', 2); };
onFrame(dt => { if (sharkHop > 0) { sharkHop -= dt; SHARK.grp.position.y = 1.04 + Math.abs(Math.sin(sharkHop * 12)) * .12; } else SHARK.grp.position.y = 1.04; });
const lhit = new THREE.Mesh(new THREE.BoxGeometry(.9, 1.9, .6), new THREE.MeshBasicMaterial({ visible: false })); lhit.position.set(0, .95, 0); LL.add(lhit); PICK.push(lhit); lhit.userData.click = () => { CONV.interrupt(); hv.stop(); lt = 2; L(pick(QUIPS)); sfx('click'); };
async function chat(text) { if (busy) return; if (RIG.at === 'publandlord' && qVoice(text)) return; CONV.interrupt(); busy = true; say2('You: ' + text); const r = await TALK.ask(CNAME[me()], text, 'landlord'); busy = false; if (RIG.area !== 'pub') return; if (r.error) { say2(r.error); return; } say2('Landlord: ' + r.reply.slice(0, 60) + (r.reply.length > 60 ? '...' : '')); lt = 2.5 + r.reply.length * .04; L(r.reply); }
const LABEL = { listening: '🎤 Listening... just talk', loading: '🎤 Getting ready...', thinking: '💭 Landlord is thinking...', wait: '💬 Landlord is talking...', paused: '🎤 Paused. Tap to talk', tap: '🎤 Tap, then just talk', off: '💬 Talk to the landlord', blocked: '🎤 Mic blocked', nomic: '🎤 No mic found', failed: '🎤 Voice not working' };
const NOTE = { listening: "I'm listening. Just talk to the landlord.", loading: 'Getting the microphone ready...', thinking: 'Landlord is thinking...', paused: 'Paused. Tap the button to talk again.', tap: 'Tap the button once, then just talk.', blocked: 'The mic is blocked. Allow it for this site, then reload.', nomic: 'No microphone found.', failed: 'Voice is not working.' };
const [tc, tg] = mkCanvas(1024, 200), talkT = canvasTex(tc); let talkLab = '';
function paintTalk(label, on) { const k = label + on; if (k === talkLab) return; talkLab = k; tg.clearRect(0, 0, 1024, 200); tg.fillStyle = on ? '#0f5a6a' : '#3a1a10'; rr(tg, 4, 4, 1016, 192, 40); tg.fill(); tg.lineWidth = 10; tg.strokeStyle = '#ffd54a'; rr(tg, 9, 9, 1006, 182, 36); tg.stroke(); tg.fillStyle = '#fff'; tg.textAlign = 'center'; tg.textBaseline = 'middle'; tg.font = `900 70px ${SANS}`; tg.fillText(label, 512, 104); talkT.needsUpdate = true; }
const talkBtn = new THREE.Mesh(new THREE.PlaneGeometry(.9, .175), new THREE.MeshBasicMaterial({ map: talkT, transparent: true })); talkBtn.position.set(.1, 1.08, -.02); talkBtn.rotation.x = -1.2; BG.add(talkBtn); PICK.push(talkBtn); paintTalk(LABEL.off, false);
const CONV = converse({ at: () => RIG.area === 'pub', enabled: () => TALK.ready && TALK.hasCode(), handle: chat, busy: () => busy || hv.busy(), onStatus: s => { paintTalk(LABEL[s] || LABEL.off, s === 'listening'); if (NOTE[s]) say2(NOTE[s]); if (RIG.at !== 'publandlord' && (s === 'listening' || s === 'tap' || s === 'blocked')) toast(s === 'listening' ? '🎤 The landlord is listening. Just talk.' : s === 'tap' ? 'Tap the talk button at the landlord once to turn on the mic' : NOTE[s], 3); } });
talkBtn.userData.click = () => { if (!TALK.hasCode()) { say2('Type the family code on the start page first, then reload.'); return; } CONV.toggle(); };
const box2 = document.createElement('input'); box2.type = 'text'; box2.placeholder = 'Type to the landlord and press Enter'; box2.maxLength = 200; box2.autocomplete = 'off';
Object.assign(box2.style, { position: 'fixed', left: '50%', bottom: '38px', transform: 'translateX(-50%)', width: 'min(560px,86vw)', font: '700 18px system-ui', padding: '10px 14px', borderRadius: '12px', border: '3px solid #ffd54a', background: '#12050bcc', color: '#fff', zIndex: 4, display: 'none' });
box2.addEventListener('keydown', e => { e.stopPropagation(); if (e.key === 'Enter' && box2.value.trim()) { const v = box2.value.trim(); box2.value = ''; if (!TALK.hasCode()) { say2('Type the family code on the start page first, then reload.'); return; } chat(v); } }); box2.addEventListener('keyup', e => e.stopPropagation()); document.body.appendChild(box2);
st2.onEnter = () => { hv.stop(); say2('Just talk to the landlord, touch the quiz board to start the pub quiz, or play darts.'); L('Ay up me duck! Pull up a stool. Fancy the pub quiz on the board there, a game of darts, or just a natter?', { ifQuiet: true }); };
st.onEnter = () => { L("Pick a dart off the stand and let's see what you've got. Best of five rounds!", { ifQuiet: true }); };


// ---------------- the pub quiz (at the landlord's bar) ----------------
const [qc, qg] = mkCanvas(1024, 640), quizT = canvasTex(qc);
const Q = { state: 'idle', n: 0, order: [], cur: null, right: 0, t: 0, pick: -1, wait: 0, msg: '', level: 1, pts: 0, streak: 0, bestS: 0, ll: true, gone: -1 };
const LVNAME = ['', 'EASY', 'HARDER', 'PROPER HARD'];
const seenOf = lv => { VRS.quizSeen = VRS.quizSeen || {}; return VRS.quizSeen[lv] = VRS.quizSeen[lv] || []; };
if (VRS.quizPts === undefined) VRS.quizPts = 0;
const qPanel = new THREE.Mesh(new THREE.PlaneGeometry(1.3, .8125), new THREE.MeshBasicMaterial({ map: quizT })); qPanel.position.set(1.15, 1.62, -.12); qPanel.rotation.y = -.3; BG.add(qPanel); box(qPanel, 1.36, .88, .04, M('#4a2a14'), 0, 0, -.03);
cyl(BG, .03, .03, .5, M('#4a2a14'), 1.15, 1.3, -.2);
const qHits = [], lvHits = [];
for (let i = 0; i < 4; i++) { const h = new THREE.Mesh(new THREE.PlaneGeometry(i === 3 ? .8 : 1.2, i === 3 ? .16 : .13), new THREE.MeshBasicMaterial({ visible: false })); const cy = i === 3 ? 450 : 304 + i * 100; h.position.set(0, (320 - cy) / 640 * .8125, i === 3 ? .02 : .01); qPanel.add(h); PICK.push(h); h.userData.click = () => qClick(i); qHits.push(h); }
let qSig = '';
const wrap = (g, t, x, y, w, lh) => { const ws = t.split(' '); let l = ''; for (const wd of ws) { if (g.measureText(l + wd).width > w && l) { g.fillText(l, x, y); y += lh; l = ''; } l += wd + ' '; } g.fillText(l, x, y); };
function drawQuiz() { const sig = [Q.state, Q.n, Q.pick, Q.right, Q.pts, Q.level, Math.ceil(Q.t), Q.state === 'ask' && talking(), Q.msg, VRS.quizPts, Q.streak, Q.gone, Q.ll].join('|'); if (sig === qSig) return; qSig = sig; const g = qg;
  { const h = qHits[3], ask = Q.state === 'ask' || Q.state === 'result'; h.position.y = ask ? ((320 - 578) / 640) * .8125 : -9; h.scale.set(.33, .3, 1); h.visible = true;
    lvHits.forEach((l, i) => { l.position.set(((175 + i * 337) - 512) / 1024 * 1.3, ask ? -9 : ((320 - 452) / 640) * .8125, .012); }); }
  g.fillStyle = '#1d2b24'; g.fillRect(0, 0, 1024, 640); g.textAlign = 'center'; g.textBaseline = 'middle'; g.fillStyle = '#ffe08a'; g.font = `900 ${Q.state === 'ask' || Q.state === 'result' ? 30 : 52}px ${SANS}`; g.fillText(Q.state === 'idle' ? 'PUB QUIZ' : (Q.state === 'ask' || Q.state === 'result' ? 'QUIZ · L' : 'PUB QUIZ · LEVEL ') + Q.level, 512, 46);
  if (Q.state === 'idle' || Q.state === 'over') { g.fillStyle = '#f5f2e8'; g.font = `800 46px ${SANS}`; wrap(g, Q.state === 'over' ? Q.msg : '8 questions, a fresh set every time. Pick your level and let\'s see what you know!', 512, 170, 900, 56); if (Q.state === 'idle') { g.fillStyle = '#ffe08a'; g.font = `800 34px ${SANS}`; g.fillText('Touch A, B or C on the board  ·  or just say it', 512, 322); g.fillStyle = '#c9d8cf'; g.font = `700 28px ${SANS}`; g.fillText('The clock starts once he has finished asking  ·  one 50/50 to remove a wrong answer', 512, 362); } g.fillStyle = '#9fb8a8'; g.font = `700 32px ${SANS}`; g.fillText('Best score: ' + (VRS.quizPts || 0), 512, 560); }
  else { g.fillStyle = '#9fb8a8'; g.font = `800 32px ${SANS}`; g.textAlign = 'left'; g.fillText(`Question ${Q.n + 1} of 8`, 40, 46); g.textAlign = 'right'; g.fillText(`Right: ${Q.right}  ·  ${Q.pts} pts`, 984, 46); if (Q.streak >= 2) { g.textAlign = 'center'; g.fillStyle = '#ff9a3c'; g.font = `900 28px ${SANS}`; g.fillText('STREAK x' + Q.streak, 512, 84); g.textAlign = 'right'; } g.textAlign = 'center'; g.fillStyle = '#f5f2e8'; g.font = `800 44px ${SANS}`; wrap(g, Q.cur[0], 512, 120, 920, 52);
    const L2 = ['A', 'B', 'C']; for (let i = 0; i < 3; i++) { const y = 262 + i * 100, ans = Q.state === 'result'; const good = ans && i === Q.cur[2], bad = ans && i === Q.pick && i !== Q.cur[2]; const out = Q.gone === i; g.fillStyle = good ? '#1f8a45' : bad ? '#a82a2a' : out ? '#1c2420' : '#2f4a3c'; rr(g, 30, y, 964, 84, 22); g.fill(); g.lineWidth = 4; g.strokeStyle = good ? '#9affb5' : '#d9a93e'; g.stroke(); g.fillStyle = out ? '#5a6a60' : '#fff'; g.textAlign = 'left'; g.font = `800 46px ${SANS}`; g.fillText(L2[i] + '   ' + Q.cur[1][i], 60, y + 44); if (out) { g.fillRect(60, y + 42, 700, 4); } }
    if (Q.state === 'ask') { g.fillStyle = Q.ll ? '#c4161c' : '#3a4a40'; rr(g, 380, 552, 264, 48, 14); g.fill(); g.fillStyle = Q.ll ? '#fff' : '#7a8a80'; g.textAlign = 'center'; g.font = `900 34px ${SANS}`; g.fillText(Q.ll ? '50 / 50' : 'USED', 512, 578); }
    if (Q.state === 'ask') { const wait = talking(), left = Math.max(0, Q.t), frac = left / (Q.tmax || 20), col = wait ? '#8aa0b0' : frac > .5 ? '#5ad17a' : frac > .25 ? '#ffd54a' : '#ff5a4a';
      g.fillStyle = '#10201a'; rr(g, 30, 616, 964, 20, 10); g.fill(); g.fillStyle = col; if (frac > 0) { rr(g, 30, 616, Math.max(20, 964 * frac), 20, 10); g.fill(); }
      g.textBaseline = 'middle'; g.textAlign = 'left'; g.fillStyle = wait ? '#c9d8cf' : '#fff'; g.font = `800 28px ${SANS}`; g.fillText(wait ? 'Listen first. The clock waits for him.' : 'TIME LEFT', 40, 580);
      g.textAlign = 'right'; g.fillStyle = col; g.font = `900 88px ${SANS}`; g.fillText(wait ? '--' : String(Math.ceil(left)), 984, 576); } }
  if (Q.state === 'idle' || Q.state === 'over') { for (let i = 0; i < 3; i++) { const x = 30 + i * 337, col = ['#1f8a45', '#c27a12', '#c4161c'][i]; g.fillStyle = col; rr(g, x, 397, 290, 110, 24); g.fill(); g.lineWidth = 4; g.strokeStyle = '#ffe08a'; g.stroke(); g.fillStyle = '#fff'; g.textAlign = 'center'; g.font = `800 28px ${SANS}`; g.fillText('LEVEL ' + (i + 1), x + 145, 428); g.font = `900 ${i === 2 ? 36 : 44}px ${SANS}`; g.fillText(['EASY', 'HARDER', 'PROPER HARD'][i], x + 145, 474); } }
  quizT.needsUpdate = true; }
const shuf = a => { for (let i = a.length - 1; i > 0; i--) { const j = Math.floor(Math.random() * (i + 1)); [a[i], a[j]] = [a[j], a[i]]; } return a; };
function rightSpots() { let p; do { const x = Math.floor(Math.random() * 3), y = (x + 1 + Math.floor(Math.random() * 2)) % 3; p = shuf([0, 1, 2, 0, 1, 2, x, y]); } while (p.some((v, i) => i > 1 && v === p[i - 1] && v === p[i - 2]) || p[0] === Q.lastFirst); Q.lastFirst = p[0]; return p; } // A, B and C come up about equally, never three in a row
function qAsk() { const q = LEVELS[Q.level - 1][Q.order[Q.n]], good = q[1][q[2]], at = Q.spots[Q.n], rest = shuf(q[1].filter((_, i) => i !== q[2])), opts = []; for (let i = 0, r = 0; i < 3; i++) opts.push(i === at ? good : rest[r++]); Q.cur = [q[0], opts, at]; Q.state = 'ask'; Q.tmax = Q.t = [0, 30, 25, 20][Q.level]; Q.pick = -1; Q.gone = -1; lt = 6; L(Q.cur[0]); if (!Q.told) { Q.told = 1; toast('Touch A, B or C on the board, or just say it', 4); } }
function qStart(lv) { if (Q.state === 'ask' || Q.state === 'result') return; Q.level = lv || Q.level || 1; Q.spots = rightSpots(); const bank = LEVELS[Q.level - 1], seen = seenOf(Q.level);
  if (seen.length >= bank.length - 8) seen.length = 0; let fresh = bank.map((_, i) => i); // questions you have not had yet come first (everything gets asked before any repeat), and the set is mixed by topic below
  for (let i = fresh.length - 1; i > 0; i--) { const j = Math.floor(Math.random() * (i + 1)); [fresh[i], fresh[j]] = [fresh[j], fresh[i]]; }
  fresh.sort((a, b) => seen.includes(a) - seen.includes(b)); const cnt = {}, pickd = []; for (const i of fresh) { const c = qcat(bank[i][0]); if ((cnt[c] || 0) < 2) { cnt[c] = (cnt[c] || 0) + 1; pickd.push(i); if (pickd.length === 8) break; } } for (const i of fresh) { if (pickd.length >= 8) break; if (!pickd.includes(i)) pickd.push(i); } shuf(pickd);
  Object.assign(Q, { order: pickd, n: 0, right: 0, pts: 0, msg: '', streak: 0, bestS: 0, ll: true, gone: -1 }); seen.push(...Q.order); saveVR(); CONV.interrupt(); qAsk(); }
function qAnswer(i) { if (Q.state !== 'ask' || i === Q.gone) return false; Q.pick = i; Q.state = 'result'; Q.wait = 3.2; const ok = i === Q.cur[2]; if (ok) { Q.right++; Q.pts += 100 * Q.level; SND.ding(); addChips(15 * Q.level); Q.streak++; Q.bestS = Math.max(Q.bestS, Q.streak); const qb = (Q.t > Q.tmax - 6 ? 50 : 0) + (Q.streak >= 3 ? 50 * (Q.streak - 2) : 0); if (qb) { Q.pts += qb; toast(`${Q.streak >= 3 ? Q.streak + ' IN A ROW  ' : ''}${Q.t > Q.tmax - 6 ? 'QUICK  ' : ''}+${qb} pts`, 2.5); } if (Q.streak >= 3) addChips(5); } else { Q.streak = 0; SND.groan(); }
  const line = ok ? pick(['Correct! Well done.', 'Spot on!', 'Right you are.', 'Get in! Not as daft as you look.']) : i < 0 ? 'Too slow! Fell asleep, did you?' : pick(['Not quite.', 'Wrong! Were you even listening, you muppet?', 'Oh dear. Have you been on the pretend pints?', 'Rubbish! Absolute rubbish.', 'Not even close, you plum.']); lt = 2; L(line); return true; }
function qEnd() { Q.state = 'over'; const r = Q.right; if (r === 8) addChips(80 * Q.level); const bonus = r === 8 ? 400 * Q.level : 0; Q.pts += bonus; const high = Q.pts > (VRS.quizPts || 0); if (high) { VRS.quizPts = Q.pts; } saveVR();
  const nxt = 'Pick a level to go again!';
  Q.msg = (r === 8 ? `PERFECT 8 out of 8! +${80 * Q.level} chips. ` : `${r} out of 8. `) + `${Q.pts} points${high ? ' - NEW BEST!' : ''}. ${nxt}` + (Q.bestS >= 3 ? ` Best streak ${Q.bestS}.` : ''); if (r === 8) { SND.win(); confetti(BG.localToWorld(new THREE.Vector3(1.1, 2.2, .6)), 160); } else (r >= 4 ? SND.cheer : SND.lose)();
  const line = r === 8 ? 'Eight out of eight! You should be on the telly.' : r >= 4 ? `${r} out of eight. A fine showing, that.` : `${r} out of eight. Have another go, love.`; lt = 3; L(line); toast(`Quiz: ${Q.pts} points${high ? ' - new best!' : ''}`, 5); }
function lifeline() { if (Q.state !== 'ask' || !Q.ll) return; Q.ll = false; const wrong = [0, 1, 2].filter(k => k !== Q.cur[2]); Q.gone = pick(wrong); SND.ding(); const t = 'Fifty-fifty. I have taken one wrong answer away.'; lt = 2; L(t); }
function qClick(i) { if (Q.state === 'idle' || Q.state === 'over') { if (i === 3) { audio(); qStart(); } } else if (i === 3) lifeline(); else qAnswer(i); }
for (let i = 0; i < 3; i++) { const h = new THREE.Mesh(new THREE.PlaneGeometry(290 / 1024 * 1.3, 110 / 640 * .8125), new THREE.MeshBasicMaterial({ visible: false })); qPanel.add(h); PICK.push(h); h.userData.click = () => { if (Q.state === 'idle' || Q.state === 'over') { audio(); qStart(i + 1); } }; lvHits.push(h); }
qHits.forEach((h, i) => { h.visible = true; });
function qVoice(text) { if (Q.state === 'idle' || Q.state === 'over') { if (/\bquiz\b|\b(easy|harder|hard|medium|level)\b|\b(one|two|three|1|2|3)\b/i.test(text)) { const s = text.toLowerCase(), lv = /proper|really hard|hardest|three|\b3\b|\bhard\b/.test(s) && !/harder/.test(s) ? 3 : /harder|medium|two|\b2\b/.test(s) ? 2 : /easy|one|\b1\b/.test(s) ? 1 : 0; if (lv) { qStart(lv); return true; } lt = 3; L('Which level? Easy, harder or proper hard?'); say2('Which level? Easy, harder or proper hard?'); return true; } return false; }
  if (Q.state !== 'ask') return true; const s = text.toLowerCase().replace(/[^a-z0-9 ]/g, ' '); let k = -1; if (/\b(a|ay|first|one)\b/.test(s)) k = 0; else if (/\b(b|bee|be|second|two)\b/.test(s)) k = 1; else if (/\b(c|see|sea|third|three)\b/.test(s)) k = 2;
  Q.cur[1].forEach((o, i) => { if (s.includes(o.toLowerCase().replace(/[^a-z0-9 ]/g, ''))) k = i; }); if (k >= 0) { say2('You: ' + text); qAnswer(k); return true; } say2("A, B or C?"); return true; }
function quizFrame(dt) { drawQuiz(); if (Q.state === 'ask') { if (!talking()) Q.t -= dt; if (Q.t <= 0) qAnswer(-1); } else if (Q.state === 'result') { Q.wait -= dt; if (Q.wait <= 0 && !talking()) { Q.n++; if (Q.n >= 8) qEnd(); else qAsk(); } } }

// ---------------- per frame ----------------
const _p = new THREE.Vector3(); let prevM = new THREE.Vector2();
onFrame((dt, t) => {
  if (RIG.area !== 'pub') { sight.visible = false; box2.style.display = 'none'; return; }
  box2.style.display = !renderer.xr.isPresenting && TALK.ready ? '' : 'none';
  for (let i = FLASH.length - 1; i >= 0; i--) { const f = FLASH[i]; f.t += dt; f.m.material.opacity = Math.max(0, .8 * (1 - f.t / .9)); if (f.t > .9) { T.remove(f.m); f.m.geometry.dispose(); f.m.material.dispose(); FLASH.splice(i, 1); } }
  // flicker the fire and the lamps
  if (LAMPS.fire) { LAMPS.fire[0].material.opacity = .75 + Math.sin(t * 9) * .12 + Math.sin(t * 23) * .08; LAMPS.fire[0].scale.setScalar(1.6 + Math.sin(t * 7) * .12); LAMPS.fire[1].scale.setScalar(.8 + Math.sin(t * 13) * .1); }
  // the landlord: head follows you, wipes a glass, mouth moves when he talks
  _p.copy(camW); const lp = LL.worldToLocal(_p); LH.rotation.y += (clamp(Math.atan2(lp.x, lp.z), -.9, .9) - LH.rotation.y) * Math.min(1, dt * 3); LH.rotation.x = Math.sin(t * .8) * .02 + (lt > 0 ? Math.sin(t * 9) * .05 : 0); lt = Math.max(0, lt - dt);
  const talking = lt > 0 || hv.busy(); mouth.scale.y = talking ? 1 + Math.abs(Math.sin(t * 14)) * 4 : 1; ARM[1].rotation.x = -.9 + Math.sin(t * 2.6) * .22; ARM[1].rotation.z = -.5 + Math.sin(t * 2.6) * .1; ARM[0].rotation.x = -.7; ARM[0].rotation.z = .5; glass.position.set(.25 + Math.sin(t * 2.6) * .05, 1.03 + Math.sin(t * 2.6) * .03, .32);
  
  // darts
  { const showHint = (D.turn === 'idle' || D.turn === 'over') && !D.held; RACK.userData.lab.visible = showHint; RACK.userData.gl.visible = showHint; } // the sign goes once you have a dart in hand
  quizFrame(dt); drawChalk(); for (const d of [...DARTS.you, ...DARTS.him]) { stepDart(d, dt); if (d.st === 'stuck' && d.wob > 0) { d.wob = Math.max(0, d.wob - dt * 3.2); d.g.rotation.z += Math.sin(t * 60) * d.wob * .012; } }
  if (D.turn === 'you' && D.left <= 0 && !pending() && D.resolving <= 0) { D.t -= dt; if (D.t <= 0) { D.turn = 'wait'; D.phase = 'toHim'; afterYou(); } }
  else if (D.turn === 'him' && D.phase === 'wait') { D.t -= dt; if (D.t <= 0) { D.phase = 'throwing'; D.hn = 0; D.t = .6; } }
  else if (D.turn === 'him' && D.phase === 'throwing') { D.t -= dt; if (D.hn < 3 && D.t <= 0) { landlordThrow(); D.t = 1.15; } else if (D.hn >= 3 && !pending() && D.resolving <= 0) { D.t -= dt; if (D.t <= -.3) { D.turn = 'wait'; D.phase = 'done'; D.t = 1.4; } } }
  else if (D.turn === 'wait' && D.phase === 'done') { D.t -= dt; if (D.t <= 0) afterHim(); }
  else if (D.turn === 'wait' && D.phase === 'toHim') { /* afterYou() already set turn to him */ }
  // flat screen sight
  const flat = !renderer.xr.isPresenting && RIG.at === 'darts'; if (flat) { const a = aimPoint(t); D.moveV = Math.min(1, mouse.distanceTo(prevM) * 40); prevM.copy(mouse); sight.visible = !!a && (D.turn === 'idle' || D.turn === 'over' || (D.turn === 'you' && D.left > 0)) && !pending(); if (a) { sight.position.set(a.x, a.y, BZ + .02); sight.scale.setScalar(1 + (D.moveV || 0) * 1.5); } renderer.domElement.style.cursor = 'crosshair'; } else { sight.visible = false; if (RIG.at !== 'darts') renderer.domElement.style.cursor = ''; }
});
void KEYS; void scene; void lastMouse; void boardPos; void cone; void rnd;
if (/debug/.test(location.search)) window.DBG = Object.assign(window.DBG || {}, { PUB: { qClick, lifeline, afterYou, finish, hitFlash, FLASH, Q, qStart, qAnswer, D, DARTS, score, resetGame, mouse, landlordThrow, chat, SND } });
