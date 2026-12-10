// Falcon ride: sit in the cockpit with the family, take off and fly over Sooke. Hit ENGAGE PARTY DRIVE!
import { THREE, rnd, pick, clamp, standee, hOf, me, say, sfx, PICK, station, area, door, onFrame, renderer, pulseAll, mkCanvas, canvasTex, rr, MAT, box, tex, RIG, SANS, goStation, KEYS, BUTTONS, setRig, applyRig, WORLD, scene, UI, confetti, toast } from './core.js';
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
  g.fillStyle = '#7fd3ff'; g.font = `800 44px ${SANS}`; g.textAlign = 'center'; g.fillText(party ? '★ PARTY DRIVE ★' : 'MILLENNIUM FALCON', 512, 225); dashT.needsUpdate = true; }
// window frame: struts around the canopy
for (let i = -3; i <= 3; i++) { const s = box(CP, .05, 1.6, .05, hull, i * .38, 1.5, -1.25); s.rotation.x = .45; }
for (const y of [.95, 2.25]) box(CP, 2.4, .06, .06, hull, 0, y, -1.15 - (y - 1) * .3);
box(CP, .12, 2.2, 3, hull, -1.3, 1.1, .3); box(CP, .12, 2.2, 3, hull, 1.3, 1.1, .3); box(CP, 2.6, .1, 3, hull, 0, 2.45, .5);
const seat = (x, z) => { box(CP, .55, .45, .5, new THREE.MeshLambertMaterial({ color: '#4a3a30' }), x, .22, z); box(CP, .55, .7, .1, new THREE.MeshLambertMaterial({ color: '#4a3a30' }), x, .7, z + .25); };
seat(.75, -.2); seat(-.75, .9); seat(.75, .9);
const crew = []; const PIL = me() === 'dylan' ? 'stef' : 'dylan'; crew.push(standee(CP, PIL, hOf(PIL) * .75, .75, -.25, { y: .3 }));
for (const [c, x, z] of [['kane', -.75, .85], ['kaylee', .75, .85]]) if (c !== me()) crew.push(standee(CP, c, hOf(c) * .7, x, z, { y: .3 }));
crew.forEach(s => s.face = false);
// buttons
const st = station('falcon', 'FALCON RIDE', AX, AZ + 1.15 - 1.15, 0, 'falcon', { place: 'Rooms', noSign: true }); st.grp.visible = false;
const btnGrp = new THREE.Group(); CP.add(btnGrp);
const FL = { on: false, t: 0, party: 0, u: 0 };
const bGo = railButton(btnGrp, .44, -.35, .78, -.62, btnText(() => FL.on ? (FL.party > 0 ? 'PARTY!' : 'ENGAGE') : 'TAKE OFF', () => FL.on ? 'PARTY DRIVE!' : 'fly over Sooke'), () => FL.on ? party() : takeoff(), .55);
const bOut = railButton(btnGrp, .3, .35, .78, -.62, btnText('EXIT', 'to casino'), () => goStation('back_falcon'), .55);
// path over Sooke
const PATH = new THREE.CatmullRomCurve3([[0, 0, 0], [0, 6, -40], [20, 35, -140], [150, 60, -200], [260, 55, -40], [220, 50, 140], [40, 40, 230], [-140, 55, 120], [-180, 45, -60], [-70, 25, -50], [-15, 6, -10], [0, 0, 0]].map(p => new THREE.Vector3(...p)));
const FLY_T = 80;
function takeoff() { if (FL.on) return; FL.on = true; FL.t = 0; FL.u = 0; FL.party = 0; FL.partied = false; say('falcon_board', 'Stef', 'Everybody in! Next stop, Sooke!', { now: true }); sfx('whoosh'); BTNS.forEach(redraw); }
function party() { if (FL.party > 0) return; FL.party = 5; FL.partied = true; say('s_party_drive', 'Dylan', 'Engage Party Drive!', { now: true }); setTimeout(() => say('kane_whee', 'Kane', 'Wheeee! Again!'), 3000); sfx('big'); pulseAll(.8, 400); BTNS.forEach(redraw); streaks.visible = true; }
// hyperspace streaks
const SN = 300, sp = new Float32Array(SN * 6); const sGeo = new THREE.BufferGeometry(); sGeo.setAttribute('position', new THREE.BufferAttribute(sp, 3));
const streaks = new THREE.LineSegments(sGeo, new THREE.LineBasicMaterial({ color: '#dff3ff', transparent: true, opacity: .8 })); streaks.visible = false; streaks.frustumCulled = false; CP.add(streaks);
const SZ = []; for (let i = 0; i < SN; i++) SZ.push({ x: rnd(-8, 8), y: rnd(-5, 7), z: rnd(-60, -3) });
const _p = new THREE.Vector3(), _tn = new THREE.Vector3();
let engine = null;
onFrame((dt, t) => {
  if (RIG.area !== 'falcon') return;
  drawDash(t, FL.party > 0);
  if (FL.on) {
    const boost = FL.party > 0 ? 2.6 : 1; FL.t += dt; FL.u = clamp(FL.u + dt * boost / FLY_T, 0, 1); if (FL.party > 0) { FL.party -= dt; if (FL.party <= 0) { streaks.visible = false; BTNS.forEach(redraw); } }
    if (FL.t > 22 && !FL.partied) party();
    const u = FL.u; PATH.getPointAt(u, _p); PATH.getTangentAt(Math.min(.999, u + .002), _tn);
    CP.position.copy(_p); const yaw = Math.atan2(-_tn.x, -_tn.z); let dy = yaw - CP.rotation.y; dy = Math.atan2(Math.sin(dy), Math.cos(dy)); CP.rotation.y += dy * Math.min(1, dt * 1.5);
    if (FL.u >= 1) { FL.on = false; CP.position.set(0, 0, 0); CP.rotation.y = 0; say('falcon_land', 'Dylan', 'Bringing her back to the casino. Hold on to your ducks!'); BTNS.forEach(redraw); }
  }
  if (streaks.visible) { for (let i = 0; i < SN; i++) { const s = SZ[i]; s.z += dt * 90; if (s.z > 0) { s.z = rnd(-60, -30); s.x = rnd(-8, 8); s.y = rnd(-5, 7); } sp.set([s.x, s.y, s.z, s.x, s.y, s.z - 3], i * 6); } sGeo.attributes.position.needsUpdate = true; }
  // you ride in the cockpit: your rig follows it
  RIG.y = CP.position.y; setRig(AX + CP.position.x, AZ + CP.position.z, CP.rotation.y);
  // dashboard light party
  crew.forEach((s, i) => s.liftY = FL.party > 0 ? Math.abs(Math.sin(t * 10 + i)) * .06 : FL.on ? Math.sin(t * 3 + i) * .01 : 0);
});
A.onEnter = () => { RIG.lock = true; CP.position.set(0, 0, 0); CP.rotation.y = 0; };
A.onExit = () => { RIG.y = 0; FL.on = false; streaks.visible = false; };
KEYS.push(e => { if (RIG.area !== 'falcon') return; if (e.code === 'Space' || e.code === 'Enter') { e.preventDefault(); FL.on ? party() : takeoff(); } });
BUTTONS.push(k => { if (RIG.area === 'falcon' && k === 'a') FL.on ? party() : takeoff(); });
st.desk = [new THREE.Vector3(0, 1.45, .6), new THREE.Vector3(0, 1.35, -3)];
