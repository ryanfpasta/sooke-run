// Falcon quest: sit in the gunner's seat with the family and fight off the Freak Raiders over Sooke.
// Three waves and a mothership. Aim with a controller (or your hand, mouse or gamepad) and hold fire.
import { THREE, rnd, pick, clamp, standee, hOf, me, say, sfx, PICK, AC, audio, pulse, HANDS, handRay, pick3, camera, VRS, saveVR, addChips, pop, textPlane, COMFORT, NAV, station, area, door, onFrame, renderer, pulseAll, mkCanvas, canvasTex, rr, MAT, box, tex, RIG, SANS, goStation, KEYS, BUTTONS, setRig, applyRig, WORLD, scene, UI, confetti, toast } from './core.js';
import { railButton, btnText, BTNS, redraw } from './craps.js';

const AX = -300, AZ = 0;
const A = area('falcon', AX, AZ, { r: 1.5, bg: '#9cc8f0', fog: [80, 420], floor: false, noDogs: true }); const G = A.grp;
// ---- Sooke from above: forest, the basin, roads, the property, the town ----
const ground = (() => { const N = 2048, [c, g] = mkCanvas(N, N); g.fillStyle = '#2f5a2a'; g.fillRect(0, 0, N, N);
  for (let i = 0; i < 9000; i++) { g.fillStyle = `hsl(${rnd(95, 135)},${rnd(25, 45)}%,${rnd(14, 30)}%)`; g.beginPath(); g.arc(rnd(0, N), rnd(0, N), rnd(4, 18), 0, 7); g.fill(); }
  g.fillStyle = '#2f6f9a'; g.beginPath(); g.moveTo(0, N * .72); g.bezierCurveTo(N * .3, N * .64, N * .55, N * .82, N, N * .7); g.lineTo(N, N); g.lineTo(0, N); g.fill(); // the strait
  g.fillStyle = '#3d86ad'; g.beginPath(); g.ellipse(N * .38, N * .66, 260, 70, -.1, 0, 7); g.fill(); // Sooke basin
  g.strokeStyle = '#3a8fb8'; g.lineWidth = 14; g.beginPath(); g.moveTo(N * .62, 0); g.bezierCurveTo(N * .55, N * .3, N * .7, N * .45, N * .58, N * .66); g.stroke(); // Sooke river
  g.strokeStyle = '#9a9a92'; g.lineWidth = 10; g.beginPath(); g.moveTo(0, N * .6); g.bezierCurveTo(N * .3, N * .55, N * .6, N * .62, N, N * .55); g.stroke(); g.beginPath(); g.moveTo(N * .45, N * .6); g.lineTo(N * .5, N * .1); g.stroke();
  for (let i = 0; i < 60; i++) { g.fillStyle = pick(['#c9c2b5', '#b05a4a', '#e0ddd4', '#7a7a80']); g.fillRect(N * .36 + rnd(-90, 90), N * .56 + rnd(-40, 40), rnd(10, 22), rnd(10, 22)); } // town
  const t = canvasTex(c); const im = new Image(); im.onload = () => { g.drawImage(im, N / 2 - 160, N / 2 - 90, 320, 180); t.needsUpdate = true; }; im.src = 'img/aerial.webp'; return t; })();
const gm = new THREE.Mesh(new THREE.PlaneGeometry(900, 900), new THREE.MeshLambertMaterial({ map: ground })); gm.rotation.x = -Math.PI / 2; gm.position.y = -.5; G.add(gm);
// trees and hills
const treeGeo = new THREE.ConeGeometry(2.2, 9, 6); treeGeo.translate(0, 4.5, 0); const trees = new THREE.InstancedMesh(treeGeo, new THREE.MeshLambertMaterial({ color: '#1f4a24' }), 900); const _m = new THREE.Matrix4();
for (let i = 0; i < 900; i++) { let x, z; do { x = rnd(-420, 420); z = rnd(-420, 420); } while (z > 180 * (900 / 900) && z > 90 + x * .05 || Math.hypot(x, z) < 30); const s = rnd(.7, 1.6); _m.compose(new THREE.Vector3(x, -.5, z), new THREE.Quaternion(), new THREE.Vector3(s, s, s)); trees.setMatrixAt(i, _m); }
G.add(trees);
for (let i = 0; i < 10; i++) { const a = i / 10 * Math.PI * 2 + .3, h = rnd(60, 140); const m = new THREE.Mesh(new THREE.ConeGeometry(rnd(80, 140), h, 7), new THREE.MeshLambertMaterial({ color: '#3d5c46' })); m.position.set(Math.sin(a) * 430, h / 2 - .5, Math.cos(a) * 430 - 80); if (Math.cos(a) > .5) continue; G.add(m); }
// a landing pad
const pad = new THREE.Mesh(new THREE.CircleGeometry(9, 40), new THREE.MeshLambertMaterial({ color: '#6b6b70' })); pad.rotation.x = -Math.PI / 2; pad.position.y = -.45; G.add(pad);
// ---- the cockpit (moves; you sit in it) ----
const CP = new THREE.Group(); G.add(CP);
const hull = new THREE.MeshPhongMaterial({ color: '#c9c9c4', shininess: 30 }), dark = new THREE.MeshPhongMaterial({ color: '#2a2a2e' });
box(CP, 2.6, .1, 3.2, dark, 0, -.05, .2); // floor
const dashC = mkCanvas(1024, 256), dashT = canvasTex(dashC[0]);
const dashMat = new THREE.MeshBasicMaterial({ map: dashT }); const dash = new THREE.Mesh(new THREE.BoxGeometry(2.2, .5, .5), [hull, hull, dashMat, hull, dashMat, hull]); dash.position.set(0, .85, -.95); dash.rotation.x = -.5; CP.add(dash);
function drawDash(t, party) { const g = dashC[1]; g.fillStyle = '#16161a'; g.fillRect(0, 0, 1024, 256); for (let i = 0; i < 40; i++) { const on = Math.sin(t * (2 + i % 5) + i) > 0; g.fillStyle = party ? `hsl(${(i * 37 + t * 300) % 360},90%,60%)` : on ? pick(['#ff4040', '#40ff70', '#ffd54a', '#7fd3ff']) : '#333'; g.fillRect(30 + (i % 20) * 48, 40 + Math.floor(i / 20) * 70, 30, 30); }
  g.fillStyle = '#7fd3ff'; g.font = `800 44px ${SANS}`; g.textAlign = 'center'; g.fillText(party ? '★ PARTY BOMB ★' : 'MILLENNIUM FALCON', 512, 225); dashT.needsUpdate = true; }
// window frame: struts around the canopy
for (const i of [-3, -2, 2, 3]) { const s = box(CP, .05, 1.6, .05, hull, i * .38, 1.5, -1.25); s.rotation.x = .45; }
for (const y of [.95, 2.25]) box(CP, 2.4, .06, .06, hull, 0, y, -1.15 - (y - 1) * .3);
box(CP, .12, 2.2, 3, hull, -1.3, 1.1, .3); box(CP, .12, 2.2, 3, hull, 1.3, 1.1, .3); box(CP, 2.6, .1, 3, hull, 0, 2.45, .5);
const seat = (x, z) => { box(CP, .55, .45, .5, new THREE.MeshLambertMaterial({ color: '#4a3a30' }), x, .22, z); box(CP, .55, .7, .1, new THREE.MeshLambertMaterial({ color: '#4a3a30' }), x, .7, z + .25); };
seat(1.0, .35); seat(-.75, .9); seat(.75, .9);
const crew = []; const PIL = me() === 'dylan' ? 'stef' : 'dylan'; crew.push(standee(CP, PIL, hOf(PIL) * .7, 1.0, .3, { y: .3 }));
for (const [c, x, z] of [['kane', -.75, .85], ['kaylee', .75, .85]]) if (c !== me()) crew.push(standee(CP, c, hOf(c) * .7, x, z, { y: .3 }));
crew.forEach(s => s.face = false);
// ---- buttons ----
const st = station('falcon', 'FALCON RIDE', AX, AZ, 0, 'falcon', { place: 'Rooms', noSign: true }); st.grp.visible = false;
const btnGrp = new THREE.Group(); CP.add(btnGrp);
const Q = { on: false, t: 0, u: 0, wave: 0, score: 0, shields: 100, bomb: 1, left: 0, next: 0, pause: 0, boss: null, shots: 0, hits: 0, party: 0, end: 0, cool: 0, msg: 'Press START QUEST', flash: 0 };
const EYE = new THREE.Vector3(0, 1.45, .3);
railButton(btnGrp, .44, -.55, .92, -.6, btnText(() => !Q.on ? 'START' : Q.bomb ? 'BOMB' : 'FIRE!', () => !Q.on ? 'begin the quest' : Q.bomb ? 'Party Bomb: 1 left' : 'bomb used'), () => Q.on ? bomb() : start(), .55);
railButton(btnGrp, .3, .55, .92, -.6, btnText('EXIT', 'to casino'), () => goStation('back_falcon'), .55);

// ---- your seat, the gun stick and the two cannons ----
seat(0, .35);
const metal = new THREE.MeshPhongMaterial({ color: '#8d939c', shininess: 100 }), grip = new THREE.MeshPhongMaterial({ color: '#c41d2a', shininess: 60 });
const STICK = new THREE.Group(); STICK.position.set(0, .6, -.32); CP.add(STICK);
const sm = (geo, m, x, y, z) => { const o = new THREE.Mesh(geo, m); o.position.set(x, y, z); STICK.add(o); return o; };
sm(new THREE.CylinderGeometry(.025, .035, .26, 12), metal, 0, .13, 0); sm(new THREE.BoxGeometry(.3, .045, .045), dark, 0, .27, 0);
for (const x of [-.15, .15]) { sm(new THREE.CylinderGeometry(.028, .028, .12, 12), grip, x, .3, 0); sm(new THREE.SphereGeometry(.018, 10, 8), new THREE.MeshBasicMaterial({ color: '#ffd54a' }), x, .37, 0); }
const CANNON = [-1, 1].map(s => new THREE.Vector3(s * 1.05, .9, -1.7));
for (const c of CANNON) { const b = new THREE.Mesh(new THREE.CylinderGeometry(.05, .08, 1.1, 10), metal); b.rotation.x = Math.PI / 2; b.position.copy(c); CP.add(b); }

// ---- the Freak Raiders (our own ships) ----
const phong = (c, e = .35) => new THREE.MeshPhongMaterial({ color: c, emissive: c, emissiveIntensity: e, shininess: 80 });
const M = { scout: phong('#8b3fd9'), ace: phong('#ff6a1f'), boss: phong('#5a2a7a', .25), trim: phong('#2b2b33', .1), lime: new THREE.MeshBasicMaterial({ color: '#8dff5a' }), pink: new THREE.MeshBasicMaterial({ color: '#ff3d9a' }), fire: new THREE.MeshBasicMaterial({ color: '#ffb340' }) };
const GEO = { nose: new THREE.ConeGeometry(.75, 2.2, 5).rotateX(Math.PI / 2), dome: new THREE.SphereGeometry(.42, 14, 10), fin: new THREE.BoxGeometry(1.5, .12, .7), tip: new THREE.ConeGeometry(.16, 1.3, 6).rotateX(Math.PI / 2), jet: new THREE.SphereGeometry(.28, 10, 8),
  disc: new THREE.CylinderGeometry(5.5, 4, 1.4, 24), ring: new THREE.TorusGeometry(6.2, .35, 8, 40).rotateX(Math.PI / 2), core: new THREE.SphereGeometry(1.7, 18, 14), spike: new THREE.ConeGeometry(.5, 2.4, 6) };
const put = (g, geo, m, x, y, z) => { const o = new THREE.Mesh(geo, m); o.position.set(x, y, z); g.add(o); return o; };
function raider(kind) { const g = new THREE.Group(), body = kind === 'ace' ? M.ace : M.scout;
  put(g, GEO.nose, body, 0, 0, .2); put(g, GEO.dome, M.lime, 0, .35, 0); put(g, GEO.jet, M.fire, 0, 0, -1);
  for (const s of [-1, 1]) for (const up of kind === 'ace' ? [1, -1] : [1]) { const f = put(g, GEO.fin, body, s * .95, (kind === 'ace' ? up * .35 : 0), -.35); f.rotation.set(0, s * .45, s * up * .3); put(g, GEO.tip, M.trim, s * 1.65, (kind === 'ace' ? up * .57 : .22), -.2); }
  g.scale.setScalar(kind === 'ace' ? 2.5 : 2.1); return g; }
function mothership() { const g = new THREE.Group(); put(g, GEO.disc, M.boss, 0, 0, 0); put(g, GEO.ring, M.trim, 0, 0, 0); const core = put(g, GEO.core, M.pink, 0, .2, 4.2); g.userData.core = core;
  for (let i = 0; i < 8; i++) { const a = i / 8 * Math.PI * 2; put(g, GEO.spike, M.ace, Math.cos(a) * 4.6, 1.5, Math.sin(a) * 4.6); put(g, GEO.jet, M.lime, Math.cos(a) * 6.2, 0, Math.sin(a) * 6.2); }
  g.rotation.x = .25; g.scale.setScalar(1.5); return g; }
const SHIPS = new THREE.Group(); CP.add(SHIPS); const EN = [];
function addShip(kind, speed) { const boss = kind === 'boss', g = boss ? mothership() : raider(kind); SHIPS.add(g);
  const e = { kind, g, boss, hp: boss ? 70 : kind === 'ace' ? 4 : 2, max: boss ? 70 : kind === 'ace' ? 4 : 2, r: boss ? 8 : kind === 'ace' ? 3.3 : 2.7, speed, t: 0, ph: rnd(0, 7), fire: boss ? 3 : 0, spawn: 5, x0: rnd(-24, 24), y0: rnd(0, 16), tx: rnd(-6, 6), ty: rnd(2.6, 6), peel: null };
  g.position.set(boss ? 0 : e.x0, boss ? 7 : e.y0, boss ? -120 : -85); EN.push(e); return e; }

// ---- lasers, enemy bolts, explosions, aim ----
const zap = new THREE.BoxGeometry(.035, .035, 1.6); zap.translate(0, 0, .8);
const LAS = []; for (let i = 0; i < 16; i++) { const m = new THREE.Mesh(zap, new THREE.MeshBasicMaterial({ color: '#7dff6a' })); m.visible = false; CP.add(m); LAS.push({ m, t: 1, a: new THREE.Vector3(), b: new THREE.Vector3() }); } let lasI = 0;
const boltGeo = new THREE.SphereGeometry(.3, 10, 8), BOLTS = [];
const boomGeo = new THREE.SphereGeometry(1, 14, 10), BOOMS = []; for (let i = 0; i < 10; i++) { const m = new THREE.Mesh(boomGeo, new THREE.MeshBasicMaterial({ color: '#ffb340', transparent: true, opacity: 0, blending: THREE.AdditiveBlending, depthWrite: false })); m.visible = false; CP.add(m); BOOMS.push({ m, t: 1, s: 1 }); } let boomI = 0;
function boom(p, size) { const b = BOOMS[boomI++ % BOOMS.length]; b.t = 0; b.s = size; b.m.position.copy(p); b.m.visible = true; }
const RET = (() => { const [c, g] = mkCanvas(128, 128); g.strokeStyle = '#7dff6a'; g.lineWidth = 9; g.beginPath(); g.arc(64, 64, 40, 0, 7); g.stroke(); for (const [a, b, d, e] of [[64, 4, 64, 36], [64, 92, 64, 124], [4, 64, 36, 64], [92, 64, 124, 64]]) { g.beginPath(); g.moveTo(a, b); g.lineTo(d, e); g.stroke(); } g.fillStyle = '#fff'; g.beginPath(); g.arc(64, 64, 6, 0, 7); g.fill();
  const m = new THREE.Mesh(new THREE.PlaneGeometry(1, 1), new THREE.MeshBasicMaterial({ map: canvasTex(c), transparent: true, depthTest: false, depthWrite: false })); m.renderOrder = 18; CP.add(m); return m; })();
const hurtM = new THREE.Mesh(new THREE.PlaneGeometry(2.5, 1.4), new THREE.MeshBasicMaterial({ color: '#ff2030', transparent: true, opacity: 0, depthWrite: false })); hurtM.position.set(0, 1.6, -1.45); hurtM.renderOrder = 10; CP.add(hurtM);
function zapSound(f = 900, g = .07) { if (!audio()) return; const t = AC.currentTime, o = AC.createOscillator(), v = AC.createGain(); o.type = 'square'; o.frequency.setValueAtTime(f, t); o.frequency.exponentialRampToValueAtTime(120, t + .14); v.gain.setValueAtTime(g, t); v.gain.exponentialRampToValueAtTime(.001, t + .15); o.connect(v); v.connect(AC.destination); o.start(t); o.stop(t + .17); }

// ---- score display ----
const [hudC, hudG] = mkCanvas(1024, 200), hudT = canvasTex(hudC);
const HUD = new THREE.Mesh(new THREE.PlaneGeometry(1.3, 1.3 * 200 / 1024), new THREE.MeshBasicMaterial({ map: hudT, transparent: true, depthTest: false })); HUD.position.set(0, 2.14, -1.05); HUD.rotation.x = .3; HUD.renderOrder = 15; CP.add(HUD);
let hudSig = '';
function drawHud() { const sig = [Q.score, Q.wave, Math.round(Q.shields), Q.msg, VRS.falconBest || 0, Q.boss ? Q.boss.hp : ''].join('|'); if (sig === hudSig) return; hudSig = sig; const g = hudG;
  g.clearRect(0, 0, 1024, 200); g.fillStyle = 'rgba(8,10,20,.86)'; rr(g, 2, 2, 1020, 196, 30); g.fill(); g.lineWidth = 6; g.strokeStyle = '#ffd54a'; rr(g, 5, 5, 1014, 190, 26); g.stroke(); g.textBaseline = 'middle';
  g.textAlign = 'left'; g.fillStyle = '#ffd54a'; g.font = `900 76px ${SANS}`; g.fillText('SCORE ' + Q.score.toLocaleString(), 34, 66);
  g.textAlign = 'right'; g.font = `800 36px ${SANS}`; g.fillStyle = '#fff'; g.fillText(Q.wave > 3 ? 'MOTHERSHIP' : Q.wave ? `WAVE ${Q.wave} of 3` : 'FALCON QUEST', 990, 46); g.fillStyle = '#9fd6ff'; g.font = `700 28px ${SANS}`; g.fillText('Best ' + (VRS.falconBest || 0).toLocaleString(), 990, 90);
  g.textAlign = 'left'; g.fillStyle = '#fff'; g.font = `800 28px ${SANS}`; g.fillText('SHIELDS', 34, 130); g.fillStyle = '#333'; g.fillRect(176, 114, 300, 32); g.fillStyle = Q.shields > 50 ? '#3ddc6a' : Q.shields > 25 ? '#ffb340' : '#ff4040'; g.fillRect(176, 114, 3 * Q.shields, 32);
  if (Q.boss) { g.fillStyle = '#fff'; g.fillText('BOSS', 510, 130); g.fillStyle = '#333'; g.fillRect(600, 114, 390, 32); g.fillStyle = '#ff3d9a'; g.fillRect(600, 114, 390 * Math.max(0, Q.boss.hp) / Q.boss.max, 32); }
  g.textAlign = 'center'; g.fillStyle = '#ffe9a8'; g.font = `700 30px ${SANS}`; g.fillText(Q.msg, 512, 173); hudT.needsUpdate = true; }
const BANNER = textPlane(CP, 2.2, .42, `900 130px ${SANS}`, '#7ff0ff', '#10103a'); BANNER.position.set(0, 1.78, -2.1); BANNER.material.depthTest = false; BANNER.renderOrder = 16; let bannerT = 0;
function banner(s, d = 2.5) { BANNER.userData.draw(s); BANNER.visible = true; bannerT = d; }

// ---- the quest ----
const WAVES = [{ n: 12, every: 1.3, speed: 12, ace: .15, name: 'RAIDERS!' }, { n: 16, every: 1.05, speed: 14, ace: .35, name: 'WAVE 2' }, { n: 20, every: .9, speed: 16, ace: .5, name: 'WAVE 3' }];
function clearShips() { for (const e of EN) SHIPS.remove(e.g); EN.length = 0; for (const b of BOLTS) SHIPS.remove(b.m); BOLTS.length = 0; Q.boss = null; }
function start() { if (Q.on) return; clearShips(); Object.assign(Q, { on: true, t: 0, u: 0, wave: 0, score: 0, shields: 100, bomb: 1, left: 0, next: 0, pause: 4, shots: 0, hits: 0, party: 0, end: 0, msg: 'Aim and hold fire. Blast the raiders!' });
  say('falcon_board', 'Stef', 'Everybody in! Next stop, Sooke!', { now: true }); say('q_dylan_start', 'Dylan', "Raiders dead ahead! Grab the gun and blast 'em!"); sfx('whoosh'); BTNS.forEach(redraw); }
function nextWave() { Q.wave++; if (Q.wave <= 3) { const w = WAVES[Q.wave - 1]; Q.left = w.n; Q.next = 0; banner(w.name); if (Q.wave > 1) { Q.shields = Math.min(100, Q.shields + 12); say('q_stef_wave', 'Stef', 'More of them! Keep shooting!'); } }
  else { Q.boss = addShip('boss', 14); Q.shields = Math.min(100, Q.shields + 20); Q.msg = 'Shoot the glowing pink core!'; banner('THE MOTHERSHIP!', 3); say('q_dylan_boss', 'Dylan', "Uh oh. That's the mothership. Give it everything!", { now: true }); } }
function finish(won) { Q.on = false; const bonus = won ? Math.round(Q.shields) * 10 : 0; Q.score += bonus; const best = Q.score > (VRS.falconBest || 0); if (best) { VRS.falconBest = Q.score; saveVR(); }
  const chips = Math.round(Q.score / 20); if (chips) addChips(chips); clearShips(); Q.end = 7;
  Q.msg = `${won ? 'Quest complete!' : 'Shields gone.'} +${chips} chips${best ? ' · NEW BEST!' : ''}`; banner(won ? 'SOOKE IS SAVED!' : 'TRY AGAIN!', 6);
  if (won) { say('q_stef_win', 'Stef', 'You did it! Sooke is saved!', { now: true }); confetti(CP.localToWorld(new THREE.Vector3(0, 2, -1.5)), 250); pulseAll(.9, 500); sfx('big'); }
  else say('q_dylan_lose', 'Dylan', 'Shields are gone! Limping home. Want another go?', { now: true }); BTNS.forEach(redraw); }
function bomb() { if (!Q.on || !Q.bomb) return; Q.bomb = 0; Q.party = 3; say('s_party_drive', 'Dylan', 'Engage Party Drive!', { now: true }); sfx('big'); pulseAll(1, 500); streaks.visible = true;
  for (const e of EN.slice()) if (e.boss) damage(e, 8); else damage(e, 9); for (const b of BOLTS) SHIPS.remove(b.m); BOLTS.length = 0; BTNS.forEach(redraw); }
function damage(e, n) { e.hp -= n; const p = e.boss ? e.g.userData.core.getWorldPosition(new THREE.Vector3()) : e.g.getWorldPosition(new THREE.Vector3()); const local = CP.worldToLocal(p.clone());
  if (e.boss) Q.score += 25 * Math.min(n, e.hp + n); if (e.hp > 0) { boom(local, e.boss ? 1.4 : 1); sfx('knock'); return; }
  const pts = e.boss ? 5000 : e.kind === 'ace' ? 400 : 150; Q.score += pts; EN.splice(EN.indexOf(e), 1); SHIPS.remove(e.g); boom(local, e.boss ? 13 : 4.2); confetti(p, e.boss ? 200 : 40); sfx('knock'); zapSound(260, .12);
  pop(CP, '+' + pts, local.x, local.y + 1.5, local.z, e.boss ? 8 : 4, 1, '#ffd54a'); pulseAll(.5, 60);
  if (!e.boss && Math.random() < .09 && me() !== 'kane') say('q_kane_shot', 'Kane', 'Nice shot!', { ifQuiet: true });
  if (e.boss) { Q.boss = null; for (let i = 0; i < 5; i++) boom(local.clone().add(new THREE.Vector3(rnd(-5, 5), rnd(-2, 3), rnd(-2, 3))), rnd(2, 5)); finish(true); } }
function hurt(n) { Q.shields = Math.max(0, Q.shields - n); Q.flash = 1; sfx('slap'); pulseAll(.9, 150); if (Q.shields <= 50 && Q.shields + n > 50 && me() !== 'kaylee') say('q_kaylee_hit', 'Kaylee', "We're getting hit!", { ifQuiet: true }); if (Q.shields <= 0) finish(false); }

// ---- aiming ----
const AIM = { o: new THREE.Vector3(), d: new THREE.Vector3(0, 0, -1), yaw: 0, pitch: .06, H: null, mouse: false, down: false };
const mray = new THREE.Raycaster(), mv = new THREE.Vector2(), keys = {}; const cvs = document.querySelector('canvas');
function mouseAim(e) { const r = cvs.getBoundingClientRect(); mv.set((e.clientX - r.left) / r.width * 2 - 1, -(e.clientY - r.top) / r.height * 2 + 1); AIM.mouse = true; }
addEventListener('pointermove', e => { if (RIG.area === 'falcon' && e.target.tagName === 'CANVAS') mouseAim(e); });
addEventListener('pointerdown', e => { if (RIG.area !== 'falcon' || e.target.tagName !== 'CANVAS' || renderer.xr.isPresenting) return; mouseAim(e); mray.setFromCamera(mv, camera); const h = pick3(mray.ray.origin, mray.ray.direction); if (!(h && h.object.userData.click)) { AIM.down = true; toLocal(mray.ray.origin, mray.ray.direction); fire(); } });
addEventListener('pointerup', () => AIM.down = false);
addEventListener('keydown', e => { if (RIG.area === 'falcon') keys[e.code] = true; }); addEventListener('keyup', e => keys[e.code] = false);
const _a = new THREE.Vector3(), _b = new THREE.Vector3();
function toLocal(o, d) { CP.updateMatrixWorld(true); AIM.o.copy(o); CP.worldToLocal(AIM.o); AIM.d.copy(o).add(d); CP.worldToLocal(AIM.d).sub(AIM.o).normalize(); }
function updateAim(dt) { let trigger = false;
  if (renderer.xr.isPresenting) { // the controller that pulled the trigger last does the aiming (right hand to start)
    const list = HANDS.filter(H => H.src); for (const H of list) { const gp = H.src.gamepad, on = H.isHand ? H.pinch : !!(gp && gp.buttons[0] && gp.buttons[0].pressed); if (on) { if (!AIM.H || !AIM.H.on) AIM.H = H; } H.on = on; }
    const H = AIM.H && AIM.H.src ? AIM.H : list.find(h => h.src.handedness === 'right') || list[0]; if (H) { const [o, d] = handRay(H); toLocal(o, d); const h = pick3(o, d); trigger = !!H.on && !(h && h.object.userData.click); AIM.H = H; } }
  else { const pads = navigator.getGamepads ? [...navigator.getGamepads()].filter(Boolean) : [], gp = pads[0];
    let ax = (keys.ArrowRight || keys.KeyD ? 1 : 0) - (keys.ArrowLeft || keys.KeyA ? 1 : 0), ay = (keys.ArrowUp || keys.KeyW ? 1 : 0) - (keys.ArrowDown || keys.KeyS ? 1 : 0);
    if (gp) { if (Math.abs(gp.axes[0]) > .15) ax += gp.axes[0]; if (Math.abs(gp.axes[1]) > .15) ay -= gp.axes[1]; const b = i => !!(gp.buttons[i] && gp.buttons[i].pressed); if (b(0) || b(7)) trigger = true;
      if ((b(9) || b(3)) && !AIM.padStart) Q.on ? bomb() : start(); AIM.padStart = b(9) || b(3); if (b(0) && !Q.on && Q.end <= 4 && !AIM.padA) start(); AIM.padA = b(0); }
    if (ax || ay) AIM.mouse = false;
    if (AIM.mouse) { mray.setFromCamera(mv, camera); toLocal(mray.ray.origin, mray.ray.direction); }
    else { AIM.yaw = clamp(AIM.yaw + ax * dt * .9, -.6, .6); AIM.pitch = clamp(AIM.pitch + ay * dt * .7, -.12, .42); AIM.o.copy(EYE); AIM.d.set(Math.sin(AIM.yaw), Math.sin(AIM.pitch), -Math.cos(AIM.yaw)).normalize(); }
    if (AIM.down || keys.Space) trigger = true; }
  return trigger; }
// what the sights are on: a little aim help so it feels good
function target() { let best = null, bd = 1e9; for (const e of EN) { const c = e.boss ? e.g.userData.core.getWorldPosition(_a) : e.g.getWorldPosition(_a); CP.worldToLocal(c); _b.subVectors(c, AIM.o); const along = _b.dot(AIM.d); if (along < 2) continue;
    const off = _b.addScaledVector(AIM.d, -along).length(); if (off < (e.boss ? 3 : e.r) + along * .012 && along < bd) { bd = along; best = e; } }
  return [best, best ? bd : 30]; }
function fire() { if (!Q.on || Q.cool > 0) return; Q.cool = .2; const [e, dist] = target(), end = AIM.o.clone().addScaledVector(AIM.d, e ? dist : 70);
  for (const c of CANNON) { const L = LAS[lasI++ % LAS.length]; L.a.copy(c); L.b.copy(end); L.t = 0; L.m.visible = true; }
  Q.shots++; zapSound(); if (AIM.H) pulse(AIM.H, .35, 25); if (e) { Q.hits++; damage(e, 1); } }

// hyperspace streaks for the party bomb
const SN = 300, sp = new Float32Array(SN * 6); const sGeo = new THREE.BufferGeometry(); sGeo.setAttribute('position', new THREE.BufferAttribute(sp, 3));
const streaks = new THREE.LineSegments(sGeo, new THREE.LineBasicMaterial({ color: '#dff3ff', transparent: true, opacity: .8 })); streaks.visible = false; streaks.frustumCulled = false; CP.add(streaks);
const SZ = []; for (let i = 0; i < SN; i++) SZ.push({ x: rnd(-8, 8), y: rnd(-5, 7), z: rnd(-60, -3) });

// the loop over Sooke
const PATH = new THREE.CatmullRomCurve3([[0, 0, 0], [0, 14, -40], [20, 40, -140], [150, 60, -200], [260, 55, -40], [220, 50, 140], [40, 40, 230], [-140, 55, 120], [-180, 45, -60], [-70, 30, -50], [-15, 14, -10]].map(p => new THREE.Vector3(...p)), true);
const FLY_T = 110; const _p = new THREE.Vector3(), _tn = new THREE.Vector3(); const seatOff = { x: 0, y: 0, z: 0, ok: false, t: 0 };
NAV.push(n => { if (n === 'falcon') seatOff.ok = false; });
function sit(dt) { // put your head in the gunner's seat, whether you are standing or sitting
  if (renderer.xr.isPresenting) { if (!seatOff.ok) { seatOff.t += dt; const h = renderer.xr.getCamera().position; if (seatOff.t > .25 && h.y > .3) { Object.assign(seatOff, { x: h.x - EYE.x, z: h.z - EYE.z, y: EYE.y - h.y - (COMFORT.seated ? .5 : 0), ok: true, t: 0 }); } } }
  else Object.assign(seatOff, { x: 0, y: 0, z: 0, ok: false, t: 0 });
  const yaw = CP.rotation.y, c = Math.cos(yaw), s = Math.sin(yaw); RIG.y = CP.position.y + seatOff.y; setRig(AX + CP.position.x - (c * seatOff.x + s * seatOff.z), AZ + CP.position.z - (-s * seatOff.x + c * seatOff.z), yaw); }

onFrame((dt, t) => {
  if (RIG.area !== 'falcon') return;
  drawDash(t, Q.party > 0);
  if (Q.on || Q.end > 0) { // fly the loop while the fight is on
    Q.u = (Q.u + dt / FLY_T) % 1; PATH.getPointAt(Q.u, _p); PATH.getTangentAt(Q.u, _tn); CP.position.copy(_p); const yaw = Math.atan2(-_tn.x, -_tn.z); let dy = yaw - CP.rotation.y; dy = Math.atan2(Math.sin(dy), Math.cos(dy)); CP.rotation.y += dy * Math.min(1, dt * .8); }
  if (!Q.on && Q.end > 0) { Q.end -= dt; if (Q.end <= 0) { CP.position.set(0, 0, 0); CP.rotation.y = 0; Q.msg = 'Press START to fly again'; say('falcon_land', 'Dylan', 'Bringing her back to the casino. Hold on to your ducks!'); } }
  sit(dt);
  const trigger = updateAim(dt); Q.cool = Math.max(0, Q.cool - dt); if (trigger) fire();
  const [on, dist] = target(); RET.position.copy(AIM.o).addScaledVector(AIM.d, Math.min(dist, 30)); RET.scale.setScalar(Math.min(dist, 30) * (on ? .055 : .042)); RET.quaternion.setFromUnitVectors(_a.set(0, 0, 1), _b.copy(AIM.d).negate()); RET.material.color.set(on ? '#ff5050' : '#ffffff'); RET.visible = Q.on;
  STICK.rotation.set(clamp(AIM.d.y, -.4, .4), clamp(-AIM.d.x, -.5, .5), clamp(-AIM.d.x * .6, -.35, .35));
  if (Q.on) {
    Q.t += dt;
    if (Q.pause > 0) { Q.pause -= dt; if (Q.pause <= 0) nextWave(); }
    else if (Q.wave <= 3) { const w = WAVES[Q.wave - 1]; if (Q.left > 0) { Q.next -= dt; if (Q.next <= 0) { Q.next = w.every * rnd(.7, 1.3); Q.left--; addShip(Math.random() < w.ace ? 'ace' : 'scout', w.speed * rnd(.85, 1.15)); } } else if (!EN.length && !BOLTS.length) Q.pause = 2.2; }
  }
  for (let i = EN.length - 1; i >= 0; i--) { const e = EN[i]; if (!e) continue; e.t += dt; const p = e.g.position;
    if (e.boss) { p.z = Math.min(-46, p.z + dt * e.speed); p.x = Math.sin(e.t * .45) * 13; p.y = 7 + Math.sin(e.t * .8) * 3; e.g.rotation.y = Math.sin(e.t * .45) * .2; e.g.userData.core.scale.setScalar(1 + Math.sin(t * 7) * .12);
      e.fire -= dt; if (e.fire <= 0 && p.z > -60) { e.fire = 1.2; shoot(e, 6); shoot(e, 6); } e.spawn -= dt; if (e.spawn <= 0) { e.spawn = 3.2; addShip(Math.random() < .35 ? 'ace' : 'scout', 15); } continue; }
    if (!e.peel) { const u = clamp((p.z + 85) / 73, 0, 1); p.z += e.speed * dt; p.x = e.x0 + (e.tx - e.x0) * u + Math.sin(e.t * 1.7 + e.ph) * 5 * (1 - u * .6); p.y = e.y0 + (e.ty - e.y0) * u + Math.cos(e.t * 1.3 + e.ph) * 1.5; e.g.rotation.z = -Math.cos(e.t * 1.7 + e.ph) * .6;
      const shots = e.kind === 'ace' ? [-60, -40, -22] : [-48, -24]; if (e.fire < shots.length && p.z > shots[e.fire]) { e.fire++; shoot(e, 6); }
      if (p.z > -18) e.peel = new THREE.Vector3(p.x > 0 ? 22 : -22, 14, 6); }
    else { p.addScaledVector(e.peel, dt); e.g.rotation.z += dt * 3; if (Math.abs(p.x) > 30 || p.y > 28) { SHIPS.remove(e.g); EN.splice(i, 1); } } }
  for (let i = BOLTS.length - 1; i >= 0; i--) { const b = BOLTS[i]; if (!b) continue; b.t += dt / b.d; b.m.position.lerpVectors(b.a, b.b, b.t); b.m.scale.setScalar(1 + Math.sin(t * 30) * .25); if (b.t >= 1) { SHIPS.remove(b.m); BOLTS.splice(i, 1); if (Q.on) hurt(b.n); } }
  for (const L of LAS) { if (!L.m.visible) continue; L.t += dt / .13; if (L.t >= 1) { L.m.visible = false; continue; } L.m.position.lerpVectors(L.a, L.b, L.t); L.m.lookAt(CP.localToWorld(_a.copy(L.b))); }
  for (const b of BOOMS) { if (!b.m.visible) continue; b.t += dt / .5; if (b.t >= 1) { b.m.visible = false; continue; } b.m.scale.setScalar(b.s * (.3 + b.t)); b.m.material.opacity = 1 - b.t; }
  Q.flash = Math.max(0, Q.flash - dt * 2.5); hurtM.material.opacity = Q.flash * .35; hurtM.visible = Q.flash > 0;
  if (bannerT > 0) { bannerT -= dt; if (bannerT <= 0) BANNER.visible = false; }
  if (Q.party > 0) { Q.party -= dt; if (Q.party <= 0) streaks.visible = false; }
  if (streaks.visible) { for (let i = 0; i < SN; i++) { const s = SZ[i]; s.z += dt * 90; if (s.z > 0) { s.z = rnd(-60, -30); s.x = rnd(-8, 8); s.y = rnd(-5, 7); } sp.set([s.x, s.y, s.z, s.x, s.y, s.z - 3], i * 6); } sGeo.attributes.position.needsUpdate = true; }
  drawHud();
  crew.forEach((s, i) => s.liftY = Q.party > 0 || Q.end > 0 ? Math.abs(Math.sin(t * 10 + i)) * .06 : Q.on ? Math.sin(t * 3 + i) * .01 : 0);
});
function shoot(e, n) { const m = new THREE.Mesh(boltGeo, M.pink); SHIPS.add(m); const a = e.boss ? CP.worldToLocal(e.g.userData.core.getWorldPosition(new THREE.Vector3())) : e.g.position.clone(); const b = new THREE.Vector3(rnd(-.8, .8), rnd(1.1, 1.9), -1.4); m.position.copy(a); BOLTS.push({ m, a, b, t: 0, d: a.distanceTo(b) / 36, n }); }
A.onEnter = () => { RIG.lock = true; CP.position.set(0, 0, 0); CP.rotation.y = 0; seatOff.ok = false; seatOff.t = 0; Q.msg = 'Press START to begin the quest'; };
A.onExit = () => { RIG.y = 0; Q.on = false; Q.end = 0; clearShips(); streaks.visible = false; BANNER.visible = false; BTNS.forEach(redraw); };
KEYS.push(e => { if (RIG.area !== 'falcon') return; if (e.code === 'Enter') { e.preventDefault(); Q.on ? bomb() : start(); } else if (e.code === 'Space') { e.preventDefault(); if (!Q.on) start(); } else if (e.code === 'KeyB') bomb(); });
BUTTONS.push(k => { if (RIG.area === 'falcon' && k === 'a') Q.on ? bomb() : start(); });
st.desk = [new THREE.Vector3(0, 1.45, .6), new THREE.Vector3(0, 1.45, -3)];
if (/debug/.test(location.search)) window.DBG = Object.assign(window.DBG || {}, { FQ: { Q, EN, AIM, start, bomb, fire, finish, autoAim() { const e = EN.find(x => x.g.position.z > -70); if (!e) return false; const c = e.boss ? e.g.userData.core.getWorldPosition(new THREE.Vector3()) : e.g.getWorldPosition(new THREE.Vector3()); CP.worldToLocal(c); AIM.mouse = false; AIM.yaw = Math.atan2(c.x - EYE.x, -(c.z - EYE.z)); AIM.pitch = Math.asin((c.y - EYE.y) / c.distanceTo(EYE)); AIM.o.copy(EYE); AIM.d.subVectors(c, EYE).normalize(); return e; } } });
