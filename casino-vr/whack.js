// WHACK-A-FREAK: a lightsaber-hammer whack-a-mole in the Wookiee & Whistle, where the pool table used to be (pool.js is kept, just not loaded).
// A slab of Sooke Potholes rock: Freak Raiders and Darth Sanchez pop up out of the pools. The ghost dogs pop up too. Do NOT bonk the dogs.
import { THREE, rnd, pick, sfx, PICK, station, onFrame, renderer, pulse, toast, addChips, VRS, saveVR, mkCanvas, canvasTex, rr, SANS, confetti, pop, KEYS, RIG, box, tex, scene } from './core.js';
import { SABER, setSaber, saberShow, saberColor } from './saber.js';

const AX = -300, AZ = 300; // the pub's origin (same as pub.js)
const st = station('whack', 'WHACK-A-FREAK (THE PUB)', AX - .1, AZ + .95, 0, 'pub', { place: 'Rooms', noSign: true }); const T = st.grp;
st.desk = [new THREE.Vector3(0, 1.95, .55), new THREE.Vector3(0, 1.15, -.95)]; // relative to the player's rig, 1.15 m in front of the station origin

const lam = c => new THREE.MeshLambertMaterial({ color: c });
const wood = lam('#3d2413'), rock = lam('#77705f'), stone = lam('#8d8672');
// the table: two rock steps on a wooden base (solid, so whatever is "down a hole" is hidden inside)
box(T, 1.8, .8, .42, rock, 0, .4, .4); box(T, 1.8, .95, .42, rock, 0, .475, -.02); box(T, 1.86, .1, .9, wood, 0, .05, .19);
for (let i = 0; i < 22; i++) { const m = new THREE.Mesh(new THREE.DodecahedronGeometry(rnd(.04, .09), 0), stone), sx = i % 2 ? 1 : -1; m.position.set(sx * rnd(.86, .95), rnd(.1, .85), rnd(-.2, .6)); m.rotation.set(rnd(0, 3), rnd(0, 3), 0); T.add(m); }

// ---- who pops up ----
const art = (img, rx, ry, ox, oy, w, h) => { const t = tex('img/' + img + '.webp'); t.repeat.set(rx, ry); t.offset.set(ox, oy); const m = new THREE.Mesh(new THREE.PlaneGeometry(w, h), new THREE.MeshBasicMaterial({ map: t, transparent: true, alphaTest: .25, side: THREE.DoubleSide })); m.position.y = h / 2; return m; };
function raiderBust() {
  const g = new THREE.Group(), armour = new THREE.MeshPhongMaterial({ color: '#56604c', shininess: 40, specular: '#444444' }), dark = lam('#16171a');
  const add = (geo, m, x, y, z) => { const o = new THREE.Mesh(geo, m); o.position.set(x, y, z); g.add(o); return o; };
  add(new THREE.CylinderGeometry(.13, .16, .17, 18), armour, 0, .09, 0).scale.z = .7;
  for (const sx of [-1, 1]) add(new THREE.SphereGeometry(.07, 14, 8, 0, Math.PI * 2, 0, Math.PI / 2), armour, sx * .15, .14, 0);
  add(new THREE.CylinderGeometry(.06, .06, .05, 12), dark, 0, .2, 0);
  add(new THREE.LatheGeometry([[.13, .21], [.112, .25], [.115, .32], [.095, .39], [.05, .42], [.001, .43]].map(([r, y]) => new THREE.Vector2(r, y)), 22), armour, 0, 0, 0);
  add(new THREE.CylinderGeometry(.119, .119, .035, 22, 1, true, -1.2, 2.4), new THREE.MeshBasicMaterial({ color: '#ff3b2a' }), 0, .325, 0);
  add(new THREE.BoxGeometry(.07, .05, .04), dark, 0, .255, .11); add(new THREE.BoxGeometry(.02, .03, .18), dark, 0, .43, -.01);
  return g;
}
const KIND = {
  raider: { pts: 1, h: .43, make: raiderBust },
  sanchez: { pts: 3, h: .5, make: () => art('ryan', .9, .55, .05, .45, .57, .5) },
  sabian: { pts: -3, h: .46, name: 'Sabian', make: () => art('sabiang', 1, 1, 0, 0, .35, .46) },
  darby: { pts: -3, h: .46, name: 'Darby', make: () => art('darbyg', 1, 1, 0, 0, .3, .46) },
  nootka: { pts: -3, h: .46, name: 'Nootka', make: () => art('nootkag', 1, 1, 0, 0, .37, .46) },
};

// ---- the six pools ----
const HOLES = [];
for (const [z, top, xs] of [[-.02, .95, [-.6, 0, .6]], [.4, .8, [-.55, 0, .55]]]) for (const x of xs) {
  const disc = new THREE.Mesh(new THREE.CircleGeometry(.19, 28), new THREE.MeshBasicMaterial({ color: '#0b2b33' })); disc.rotation.x = -Math.PI / 2; disc.position.set(x, top + .002, z); disc.scale.y = .75; T.add(disc);
  const ring = new THREE.Mesh(new THREE.TorusGeometry(.19, .016, 8, 32), lam('#4fb3bf')); ring.rotation.x = -Math.PI / 2; ring.position.set(x, top + .008, z); ring.scale.y = .75; T.add(ring);
  const up = new THREE.Group(); up.position.set(x, top, z); T.add(up);
  const h = { x, z, top, up, kind: null, t: 0, hold: 0, ph: 'empty', y: 0, parts: {} };
  for (const k in KIND) { const m = KIND[k].make(), g = new THREE.Group(); g.add(m); g.visible = false; up.add(g); h.parts[k] = g; }
  const hit = new THREE.Mesh(new THREE.BoxGeometry(.4, .5, .25), new THREE.MeshBasicMaterial({ visible: false })); hit.position.set(x, top + .24, z); hit.userData.invisiblePick = true; hit.userData.click = () => { if (!renderer.xr.isPresenting) bonk(h); }; T.add(hit); PICK.push(hit); h.box = hit;
  HOLES.push(h);
}

// ---- scoreboard and the start button ----
const [bc, bg] = mkCanvas(1024, 420), bt = canvasTex(bc);
const board = new THREE.Mesh(new THREE.PlaneGeometry(1.5, .615), new THREE.MeshBasicMaterial({ map: bt, transparent: true })); board.position.set(0, 1.74, -.3); T.add(board);
for (const sx of [-.78, .78]) box(T, .04, 2.2, .04, wood, sx, 1.1, -.32);
const G = { on: false, left: 0, score: 0, next: 0, streak: 0 };
function draw() {
  const g = bg; g.clearRect(0, 0, 1024, 420); g.fillStyle = 'rgba(22,8,14,.94)'; rr(g, 4, 4, 1016, 412, 40); g.fill(); g.lineWidth = 8; g.strokeStyle = '#ffd54a'; rr(g, 8, 8, 1008, 404, 36); g.stroke();
  g.textAlign = 'center'; g.textBaseline = 'middle'; g.fillStyle = '#ffd54a'; g.font = `900 104px ${SANS}`; g.fillText('WHACK-A-FREAK', 512, 82);
  g.fillStyle = '#fff'; g.font = `800 76px ${SANS}`; g.fillText(G.on ? `TIME ${Math.ceil(G.left)}    SCORE ${G.score}` : G.score ? `LAST SCORE ${G.score}` : 'PRESS START', 512, 180);
  g.fillStyle = '#ffd54a'; g.font = `800 54px ${SANS}`; g.fillText(`HIGH SCORE ${Math.max(VRS.whackBest || 0, G.on ? G.score : 0)}`, 512, 250);
  g.fillStyle = '#9fe0ff'; g.font = `600 46px ${SANS}`; g.fillText('Hammer the Raiders (1) and Darth Sanchez (3)', 512, 318); g.fillStyle = '#ff9a8a'; g.fillText("Swing down on them. Spare the dogs! (-3)", 512, 372); bt.needsUpdate = true;
}
const [sc, sg] = mkCanvas(384, 128); sg.fillStyle = '#c3202c'; rr(sg, 2, 2, 380, 124, 40); sg.fill(); sg.fillStyle = '#fff'; sg.font = `900 70px ${SANS}`; sg.textAlign = 'center'; sg.textBaseline = 'middle'; sg.fillText('START', 192, 68);
const startBtn = new THREE.Mesh(new THREE.PlaneGeometry(.36, .12), new THREE.MeshBasicMaterial({ map: canvasTex(sc), transparent: true })); startBtn.position.set(0, .62, .615); T.add(startBtn); startBtn.userData.click = () => start(); PICK.push(startBtn);

const clear = () => { for (const h of HOLES) { h.ph = 'empty'; h.y = 0; h.kind = null; for (const k in h.parts) h.parts[k].visible = false; } };
function start() { if (G.on) return; clear(); startBtn.visible = false; Object.assign(G, { on: true, left: 45, score: 0, next: .6, streak: 0 }); sfx('ding'); draw(); }
function finish() {
  G.on = false; clear(); startBtn.visible = true; const best = G.score > (VRS.whackBest || 0); if (best) { VRS.whackBest = G.score; saveVR(); }
  const chips = Math.max(0, G.score) * 3; if (chips) addChips(chips); sfx(best ? 'big' : 'win'); if (best) { confetti(T.localToWorld(new THREE.Vector3(0, 1.6, .1)), 90); pop(T, 'NEW HIGH SCORE!', 0, 1.3, .1, 1.3, 3); }
  toast((best ? 'New high score: ' : 'Score ') + G.score + (chips ? '  ·  +' + chips + ' chips' : ''), 5); draw();
}
function popUp() {
  const free = HOLES.filter(h => h.ph === 'empty'); if (!free.length) return; const h = pick(free), r = Math.random();
  h.kind = r < .12 ? 'sanchez' : r < .34 ? pick(['sabian', 'darby', 'nootka']) : 'raider'; h.ph = 'rise'; h.y = 0; h.t = 0;
  const speed = 1 - G.left / 45; h.hold = (h.kind === 'sanchez' ? 1.0 : 1.5) - speed * .55; for (const k in h.parts) h.parts[k].visible = k === h.kind;
}
function bonk(h, H) {
  if (!G.on || !h.kind || h.ph === 'hit' || h.y < .35) return; const k = KIND[h.kind]; h.ph = 'hit'; h.t = 0;
  G.score += k.pts; sfx('knock'); if (H && H.src) pulse(H, 1, 90);
  const x = h.x, y = h.top + k.h + .1;
  if (k.pts < 0) { G.streak = 0; sfx('lose'); pop(T, 'NOT ' + k.name.toUpperCase() + '!  -3', x, y, h.z, .8, 1.1, '#ff6a5a'); }
  else { G.streak++; const bonus = G.streak % 5 === 0 ? 2 : 0; G.score += bonus; pop(T, (h.kind === 'sanchez' ? 'SANCHEZ! +3' : '+1') + (bonus ? '  STREAK +2' : ''), x, y, h.z, .7, .9); confetti(T.localToWorld(new THREE.Vector3(x, y - .2, h.z)), h.kind === 'sanchez' ? 40 : 12); }
  draw();
}

// the lightsaber hammer: a saber hilt with a glowing block for a head. Only the head counts, and only on a downward swing,
// so a hand resting near a pool (or a dog) never scores a hit.
const HAM = new THREE.Group(); HAM.visible = false; scene.add(HAM);
{ const hm = c => new THREE.MeshBasicMaterial(Object.assign({ color: c }, c === '#4aff6a' ? { transparent: true, opacity: .5, blending: THREE.AdditiveBlending, depthWrite: false } : {}));
  const hilt = new THREE.Mesh(new THREE.CylinderGeometry(.018, .02, .24, 14), new THREE.MeshPhongMaterial({ color: '#b9bcc4', shininess: 120 })); hilt.position.y = -.08; HAM.add(hilt);
  const shaft = new THREE.Mesh(new THREE.CylinderGeometry(.012, .012, .36, 10), hm('#f2fbff')); shaft.position.y = .2; HAM.add(shaft);
  const sg = new THREE.Mesh(new THREE.CylinderGeometry(.03, .03, .36, 12), hm('#4aff6a')); sg.position.y = .2; HAM.add(sg);
  const head = new THREE.Mesh(new THREE.BoxGeometry(.24, .13, .13), new THREE.MeshBasicMaterial({ color: '#eafff0' })); head.position.y = .42; HAM.add(head);
  const hg = new THREE.Mesh(new THREE.BoxGeometry(.28, .17, .17), hm('#4aff6a')); hg.position.y = .42; HAM.add(hg); }
const HEAD = .42, Yax = new THREE.Vector3(0, 1, 0), prevH = new THREE.Vector3(); let hasPrev = false;
const a = new THREE.Vector3(), b = new THREE.Vector3(), lo = new THREE.Vector3(), hi = new THREE.Vector3(), hv = new THREE.Vector3();
let mine = false, shown = -1;
KEYS.push(e => { if (mine && (e.code === 'Space' || e.code === 'Enter')) { e.preventDefault(); start(); } });
onFrame((dt) => {
  const here = RIG.area === 'pub' && RIG.at === 'whack';
  if (here !== mine) { mine = here; if (here) { saberColor('#4aff6a'); setSaber(true); saberShow(false); hasPrev = false; draw(); } else { setSaber(false); HAM.visible = false; if (G.on) { G.on = false; clear(); startBtn.visible = true; draw(); } } }
  for (const h of HOLES) h.box.position.y = h.kind ? h.top + .24 : -9; // an empty pool must not block a click on the one behind
  if (!mine) return;
  const xr = renderer.xr.isPresenting;
  if (SABER.on) { saberShow(false); HAM.visible = true; HAM.position.copy(SABER.base); HAM.quaternion.setFromUnitVectors(Yax, SABER.dir);
    if (xr) { a.copy(SABER.base).addScaledVector(SABER.dir, HEAD); T.worldToLocal(a); // the head, in the table's space
      if (hasPrev) { hv.copy(a).sub(prevH).divideScalar(Math.max(dt, .001)); const down = hv.y < -1.3 && hv.length() > 1.8;
        if (down) { for (const h of HOLES) { if (!h.kind) continue; const k = KIND[h.kind]; if (Math.abs(a.x - h.x) < .17 && Math.abs(a.z - h.z) < .15 && a.y > h.top - .02 && a.y < h.top + k.h * h.y + .14) { bonk(h, SABER.H); break; } }
          if (!G.on && Math.abs(a.x) < .2 && Math.abs(a.z - .615) < .14 && a.y > .5 && a.y < .76) start(); } }
      prevH.copy(a); hasPrev = true; } }
  if (!G.on) return;
  G.left -= dt; if (G.left <= 0) return finish();
  if (Math.ceil(G.left) !== shown) { shown = Math.ceil(G.left); draw(); }
  G.next -= dt; if (G.next <= 0) { popUp(); G.next = rnd(.45, .9) - (1 - G.left / 45) * .25; }
  for (const h of HOLES) { if (h.ph === 'empty') continue; h.t += dt;
    if (h.ph === 'rise') { h.y = Math.min(1, h.t / .14); if (h.y >= 1) { h.ph = 'up'; h.t = 0; } }
    else if (h.ph === 'up') { if (h.t > h.hold) { if (KIND[h.kind].pts > 0) G.streak = 0; h.ph = 'sink'; h.t = 0; } }
    else { h.y = Math.max(0, h.y - dt / (h.ph === 'hit' ? .12 : .18)); if (h.y <= 0) { h.parts[h.kind].visible = false; h.kind = null; h.ph = 'empty'; continue; } }
    const g = h.parts[h.kind]; g.position.y = -(1 - h.y) * KIND[h.kind].h; g.scale.y = h.ph === 'hit' ? .6 + .4 * h.y : 1; }
});
draw();
if (/debug/.test(location.search)) window.DBG = Object.assign(window.DBG || {}, { WHACK: { G, HOLES, start, bonk, popUp } });
