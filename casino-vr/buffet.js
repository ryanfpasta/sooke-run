// Crab-Leg Buffet: the chef bot tosses crab legs and lobsters at you. Catch them with your hands (or the plate on a flat screen).
// Dog treats go to Garry and Mezzi. Chocolate never goes to the dogs: let it drop.
import { THREE, rnd, pick, clamp, standee, say, sfx, PICK, station, onFrame, renderer, camera, HANDS, handPos, pulse, pulseAll, confetti, pop, addChips, toast, UI, mkCanvas, canvasTex, MAT, box, tex, VRS, saveVR, KEYS, BUTTONS, RIG, me, SANS } from './core.js';
import { makeBoard, railButton, btnText, BOARDS, BTNS, redraw } from './craps.js';
import { person } from './life.js';

const st = station('buffet', 'CRAB-LEG BUFFET', -4.3, -4.7, Math.atan2(-4.3, -4.7) + Math.PI); const T = st.grp;
// counter, food, sneeze guard
const front = new THREE.Mesh(new THREE.PlaneGeometry(2.6, 1.0), new THREE.MeshLambertMaterial({ map: tex('img/buffet.webp'), transparent: true, alphaTest: .3 })); front.position.set(0, .5, -.25); T.add(front);
box(T, 2.5, .85, .55, MAT.wood, 0, .42, -.55); box(T, 2.6, .05, .62, MAT.gold, 0, .87, -.55);
const glass = new THREE.Mesh(new THREE.PlaneGeometry(2.4, .35), new THREE.MeshPhongMaterial({ color: '#cfefff', transparent: true, opacity: .18, shininess: 120 })); glass.position.set(0, 1.15, -.3); glass.rotation.x = -.35; T.add(glass);
for (let i = 0; i < 3; i++) { const tw = standee(T, 'tower', .45, -.8 + i * .8, -.6, { y: .88, flat: true }); tw.face = false; }
const CHEF = standee(T, 'chef', 1.25, .3, -1.35, { y: .25 }); person(CHEF, 'chef', { quiet: true, onTouch: () => say('chef_crab', 'Chef Bot', 'All you can eat! Crab legs! Forever!', { now: true }) });
st.desk = [new THREE.Vector3(0, 1.75, 1.7), new THREE.Vector3(0, 1.1, -.7)];

// items: drawn emoji/legs on little cards that spin through the air
function emojiTex(e, filter) { const [c, g] = mkCanvas(128, 128); g.font = '104px serif'; g.textAlign = 'center'; g.textBaseline = 'middle'; if (filter) g.filter = filter; g.fillText(e, 64, 72); return canvasTex(c); }
const KINDS = {
  leg: { tex: tex('img/legs.webp'), w: .3, h: .07, pts: 10, label: '+10 crab leg' },
  lobster: { tex: emojiTex('🦞'), w: .2, h: .2, pts: 25, label: '+25 lobster' },
  gold: { tex: emojiTex('🦞', 'sepia(1) saturate(6) brightness(1.25)'), w: .24, h: .24, pts: 100, label: '+100 GOLDEN LOBSTER!' },
  treat: { tex: emojiTex('🦴'), w: .16, h: .16, pts: 5, label: '+5 treat for the dogs' },
  choc: { tex: emojiTex('🍫'), w: .16, h: .16, pts: 0, label: 'Chocolate! Let it drop' },
};
const ITEMS = []; const G = -6;
const BF = { on: false, t: 0, score: 0, caught: 0, next: 0, combo: 0 };
const ROUND = 45;
function spawn() {
  const r = Math.random(), kind = r < .04 ? 'gold' : r < .2 ? 'lobster' : r < .32 ? 'treat' : r < .42 ? 'choc' : 'leg', K = KINDS[kind];
  const m = new THREE.Mesh(new THREE.PlaneGeometry(K.w, K.h), new THREE.MeshBasicMaterial({ map: K.tex, transparent: true, alphaTest: .2, side: THREE.DoubleSide })); T.add(m);
  const p0 = new THREE.Vector3(.3 + rnd(-.2, .2), 1.55, -1.2), tgt = new THREE.Vector3(rnd(-.55, .55), rnd(.95, 1.45), 1.0), Tt = rnd(1.05, 1.5);
  const v = tgt.clone().sub(p0).divideScalar(Tt); v.y -= .5 * G * Tt; m.position.copy(p0);
  ITEMS.push({ m, v, kind, spin: rnd(-6, 6), t: 0 }); CHEF.wave = .5; sfx('whoosh');
  if (kind === 'gold') say('chef_gold', 'Chef Bot', 'Golden lobster! Worth a hundred!', { now: true });
}
function caught(it, H) {
  const K = KINDS[it.kind]; T.remove(it.m); ITEMS.splice(ITEMS.indexOf(it), 1);
  if (it.kind === 'choc') { say('s_stef_nochoc', 'Stef', 'No chocolate for the dogs!', { now: true }); sfx('back'); BF.combo = 0; pop(T, 'NO CHOCOLATE!', it.m.position.x, it.m.position.y + .2, it.m.position.z, 1, 1.4, '#ff9f9f'); return; }
  BF.combo++; const pts = K.pts + (BF.combo >= 5 ? 5 : 0); BF.score += pts; BF.caught++; addChips(pts); sfx(it.kind === 'gold' ? 'big' : 'chip'); if (H) pulse(H, it.kind === 'gold' ? 1 : .5, it.kind === 'gold' ? 200 : 50);
  pop(T, K.label + (BF.combo >= 5 ? ' combo!' : ''), it.m.position.x, it.m.position.y + .2, it.m.position.z, 1.1, 1.2, it.kind === 'gold' ? '#ffd54a' : '#fff');
  if (it.kind === 'treat') { say('garry_treat', 'Garry', 'Treat! Treat! Treat!', { ifQuiet: true }); VRS.treats++; }
  if (it.kind === 'gold') confetti(T.localToWorld(it.m.position.clone()), 80);
  UI.dirty = true;
}
function start() { if (BF.on) return; BF.on = true; BF.t = 0; BF.score = 0; BF.caught = 0; BF.combo = 0; BF.next = 1.5; say('chef_go', 'Chef Bot', 'Here they come! Catch them before they hit the floor!', { now: true }); UI.dirty = true; BTNS.forEach(redraw); }
function finish() { BF.on = false; for (const it of ITEMS) T.remove(it.m); ITEMS.length = 0; const best = BF.score > VRS.buffetBest; if (best) VRS.buffetBest = BF.score; saveVR();
  say('chef_end', 'Chef Bot', "Time's up! Bon appetit!", { now: true }); if (BF.score >= 150) { pulseAll(.7, 150); confetti(T.localToWorld(new THREE.Vector3(0, 1.5, 0)), 120); }
  toast(`Buffet: ${BF.caught} caught, +${BF.score} chips${best ? ' · NEW BEST!' : ''}`, 6); UI.dirty = true; BTNS.forEach(redraw); }
const BOARD = makeBoard(T, -1.45, 1.6, -.9, .45, 'CRAB-LEG BUFFET', () => ({ right: BF.on ? `⏱ ${Math.ceil(ROUND - BF.t)}s` : 'Best: ' + VRS.buffetBest, sub: BF.on ? `Score ${BF.score} · caught ${BF.caught}` : 'Crab leg 10 · lobster 25 · gold 100', subR: 'treats → dogs · 🍫 let it drop',
  msg: BF.on ? (renderer.xr.isPresenting ? 'Catch with your hands!' : 'Move the plate with the mouse!') : 'Press START, then catch the food the chef throws you!' }));
BOARDS.push(BOARD);
box(T, .3, .85, .2, MAT.wood, 0, .42, .62); railButton(T, .4, 0, .88, .62, btnText(() => BF.on ? 'GO!' : 'START', () => BF.on ? 'catch!' : '45 seconds'), () => start(), .5);

// flat screen: a plate that follows the mouse
const plate = new THREE.Mesh(new THREE.CylinderGeometry(.16, .12, .025, 24), new THREE.MeshPhongMaterial({ color: '#f4f4f4', shininess: 80 })); plate.position.set(0, 1.15, .9); plate.visible = false; T.add(plate);
const _ray = new THREE.Raycaster(), _pl = new THREE.Plane(), _v = new THREE.Vector3(), _ms = new THREE.Vector2();
renderer.domElement.addEventListener('pointermove', e => { if (renderer.xr.isPresenting || RIG.at !== 'buffet' || !BF.on) return; const r = renderer.domElement.getBoundingClientRect(); _ms.set((e.clientX - r.left) / r.width * 2 - 1, -(e.clientY - r.top) / r.height * 2 + 1); _ray.setFromCamera(_ms, camera);
  const n = new THREE.Vector3(0, 0, 1).transformDirection(T.matrixWorld), p = T.localToWorld(new THREE.Vector3(0, 0, .9)); _pl.setFromNormalAndCoplanarPoint(n, p);
  if (_ray.ray.intersectPlane(_pl, _v)) { T.worldToLocal(_v); plate.position.set(clamp(_v.x, -.8, .8), clamp(_v.y, .7, 1.7), .9); } });
const _hp = new THREE.Vector3();
onFrame((dt, t) => {
  plate.visible = BF.on && !renderer.xr.isPresenting;
  if (!BF.on) return; BF.t += dt; BF.next -= dt; if (Math.floor(BF.t * 2) !== Math.floor((BF.t - dt) * 2)) UI.dirty = true;
  if (BF.next <= 0 && BF.t < ROUND - 1.5) { spawn(); BF.next = Math.max(.45, 1.25 - BF.t * .016) * rnd(.7, 1.2); }
  for (let i = ITEMS.length - 1; i >= 0; i--) { const it = ITEMS[i]; it.t += dt; it.v.y += G * dt; it.m.position.addScaledVector(it.v, dt); it.m.rotation.z += it.spin * dt; it.m.rotation.y += dt * 2;
    let got = null;
    if (renderer.xr.isPresenting) { for (const H of HANDS) { if (!H.src) continue; T.worldToLocal(_hp.copy(handPos(H))); if (_hp.distanceTo(it.m.position) < .17) { got = H; break; } } }
    else if (plate.visible && it.m.position.distanceTo(plate.position) < .2) got = 'plate';
    if (got) { caught(it, got === 'plate' ? null : got); continue; }
    if (it.m.position.y < 0 || it.m.position.z > 2.2) { T.remove(it.m); ITEMS.splice(i, 1); if (it.kind !== 'choc') BF.combo = 0; else pop(T, 'Good! No choc for dogs', it.m.position.x, .4, 1.3, .9, 1, '#9fffb0'); }
  }
  if (BF.t >= ROUND) finish();
});
st.onEnter = () => { if (me() !== 'ross' && Math.random() < .5) say('ross_buffet', 'Ross', 'Is that... a crab leg buffet?', { ifQuiet: true }); else say('chef_game', 'Chef Bot', 'Catch the crab legs! Treats go to the doggies! Zero chocolate!', { ifQuiet: true }); };
st.onLeave = () => { if (BF.on) finish(); };
KEYS.push(e => { if (RIG.at !== 'buffet') return; if (e.code === 'Space' || e.code === 'Enter') { e.preventDefault(); start(); } });
BUTTONS.push(k => { if (RIG.at === 'buffet' && k === 'a') start(); });
