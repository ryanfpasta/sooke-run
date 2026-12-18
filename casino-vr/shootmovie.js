// The movie inside Blaster Run: ghost dogs rush in to help, Dad catches you when you fall, Uncle Jingles' keys to family open
// the locked doors, and the duel with Darth Sanchez ends the way the film does: with the family calling Freakshow home.
import { THREE, camera, say as voice, toast, tex, me, confetti, MAT } from './core.js';

const DOGS = [['sabiang', 'SABIAN', 'gd_sabian', "Hello, old friend. I'm still right here."], ['darbyg', 'DARBY', 'gd_darby', "I missed you! Let's run!"], ['nootkag', 'NOOTKA', 'gd_nootka', 'I am always with you all.']];
const PERSONAL = { stef: ['dad_stef', 'Stefano. I am always right beside you.'], dylan: ['dad_dylan', "Dylan. I couldn't be prouder of you."], kaylee: ['dad_kaylee', 'Kaylee, my beloved princess.'],
  kane: ['dad_kane', 'Kane. You always make me laugh.'], cayden: ['dad_cayden', 'Cayden, you are an absolute treasure.'], quin: ['dad_quin', 'Quin, I miss our lazy summer days on the deck.'], tawni: ['dad_tawni', "Tawni. I'm so proud of you."] };
let E = null, dogs = [], kills = 0, dogNo = 0, heard = {}, ghosts = [], timers = [], captives = [], saved = [];
const P = new THREE.Vector3(), C = new THREE.Vector3();

function sprite(img, h) {
  const m = new THREE.Mesh(new THREE.PlaneGeometry(1, 1), new THREE.MeshBasicMaterial({ map: tex('img/' + img + '.webp'), transparent: true, opacity: .9, depthWrite: false, side: THREE.DoubleSide, fog: false }));
  const i = new Image(); i.onload = () => m.scale.set(h * i.width / i.height, h, 1); i.src = 'img/' + img + '.webp'; m.scale.set(h, h, 1); m.userData.h = h; E.L.root.add(m); return m;
}
const remove = o => { if (o.parent) o.parent.remove(o); };
const face = m => { camera.getWorldPosition(C); m.parent.getWorldPosition(P); m.lookAt(C.x, m.position.y + P.y, C.z); };
function forward(d) { camera.getWorldPosition(C); const a = E.L.root.worldToLocal(C.clone()); camera.getWorldDirection(P); const b = E.L.root.worldToLocal(C.clone().add(P)).sub(a); b.y = 0; b.normalize(); const me0 = E.playerL(); return { x: me0.x + b.x * d, z: me0.z + b.z * d }; }

// a ghost stands a moment, then fades
function ghost(img, h, x, z, secs) { const m = sprite(img, h); m.position.set(x, h / 2 + .1, z); ghosts.push({ m, t: 0, secs }); return m; }

function sendDog() {
  const from = E.playerL(); let best = null, bd = 18;
  for (const e of E.ENEMIES) { if (e.dead || e.type === 'boss' || e.state === 'idle') continue; const d = Math.hypot(e.x - from.x, e.z - from.z); if (d < bd) { bd = d; best = e; } }
  if (!best) return false; const [img, name, id, line] = DOGS[dogNo++ % DOGS.length], s = forward(.9), m = sprite(img, .85); m.position.set(s.x, .5, s.z);
  dogs.push({ m, e: best, t: 0, name }); toast(name + ' TO THE RESCUE!', 2.2); if (!heard[id]) { heard[id] = 1; voice(id, name[0] + name.slice(1).toLowerCase(), line); }
  return true;
}

// ---- family held in containment fields: shoot the panel beside one to set them free. RY-4N is Ryan, stuck in the gold droid. ----
const RESCUE = {
  kaylee: { name: 'KAYLEE', img: 'kaylee', h: 1.3, vo: 'rescue_kaylee', line: "You came for me! Let's go find Uncle Ryan." },
  dylan: { name: 'DYLAN', img: 'dylan', h: 1.85, vo: 'rescue_dylan', line: "About time! Now let's go get Freakshow back." },
  leanne: { name: 'LEANNE', img: 'leanne', h: 1.75, vo: 'rescue_leanne', line: 'Oh, thank goodness. Now please, bring my Nibs home.' },
  ry4n: { name: 'RY-4N', img: 'ry4n', h: 1.6, vo: 'ry4n_hello', line: 'Greetings! I am RY-4N. Human, AI relations.' } };
export function captive(key, x, z, px, pz, yaw) {
  const r = RESCUE[key], m = sprite(r.img, r.h); m.position.set(x, r.h / 2, z); m.material.opacity = 1;
  const mat = new THREE.MeshBasicMaterial({ color: '#ff3b30', wireframe: true, transparent: true, opacity: .45, blending: THREE.AdditiveBlending, depthWrite: false });
  const cage = new THREE.Mesh(new THREE.CylinderGeometry(.55, .55, 2.1, 14, 6, true), mat); cage.position.set(x, 1.05, z); E.L.root.add(cage);
  const c = { key, m, cage, x, z, free: false }; captives.push(c);
  E.addPanel(px, pz, yaw, () => release(c), 1.25);
  E.addTrigger(x, z, 7, () => { if (!c.free) E.hint('SHOOT THE PANEL TO FREE ' + r.name, 4); });
}
function release(c) {
  if (c.free) return; c.free = true; const r = RESCUE[c.key]; remove(c.cage); saved.push(c.key); E.GS.score += 500;
  toast(r.name + ' RESCUED!  +500', 3); voice(r.vo, r.name === 'RY-4N' ? 'RY-4N' : r.name[0] + r.name.slice(1).toLowerCase(), r.line, { now: true }); E.say('', r.name + ': ' + r.line, 4500);
  confetti(E.L.root.localToWorld(new THREE.Vector3(c.x, 2, c.z)), 60);
  E.addPickup('health', c.x - .8, c.z + (c.z % 4 > 2 ? -.6 : .6)); E.addPickup('ammo', c.x + .8, c.z + (c.z % 4 > 2 ? -.6 : .6));
}

// call before the level places anything
export function setup(api, idx) {
  E = api; dogs = []; ghosts = []; captives = []; if (idx === 0) saved = []; kills = 0; heard = {}; timers.forEach(clearTimeout); timers = [];
  E.hook((ev, e) => { if (ev === 'kill' && e.type !== 'boss') { kills++; if (kills >= 4 && sendDog()) kills = 0; } });
  const later = (ms, f) => timers.push(setTimeout(() => { if (E.GS.active && E.GS.idx === idx) f(); }, ms));
  if (idx === 0) later(5200, () => E.say('', 'STEF: Darth Sanchez has Freakshow. We are bringing him home.', 5000));
}
export function keysModel() {
  const g = new THREE.Group(); const ring = new THREE.Mesh(new THREE.TorusGeometry(.13, .018, 8, 24), MAT.gold); g.add(ring);
  for (let i = 0; i < 3; i++) { const k = new THREE.Group(); const sh = new THREE.Mesh(new THREE.BoxGeometry(.035, .2, .012), MAT.gold); sh.position.y = -.14; const bit = new THREE.Mesh(new THREE.BoxGeometry(.06, .035, .012), MAT.gold); bit.position.set(.02, -.22, 0); k.add(sh, bit); k.position.y = -.1; k.rotation.z = (i - 1) * .45; g.add(k); }
  const glow = new THREE.Mesh(new THREE.SphereGeometry(.3, 12, 8), new THREE.MeshBasicMaterial({ color: '#ffd54a', transparent: true, opacity: .18, blending: THREE.AdditiveBlending, depthWrite: false })); g.add(glow); return g;
}
export function gotKeys() { const s = forward(2.2); ghost('jinglesghost', 1.9, s.x, s.z, 4.5); voice('s_jingles_end', 'Uncle Jingles', 'Ha ha ha ha! Here, catch! The keys to family!', { now: true }); toast('🔑 THE KEYS TO FAMILY', 3.5); }
export function down() { const s = forward(1.9); ghost('dadghost', 1.9, s.x, s.z, 6); const [id, line] = PERSONAL[me()] || ['dad_thanks', 'Thank you for looking after my family.']; voice(id, 'Dad', line, { now: true }); E.say('', 'DAD: ' + line, 5000); }
export const bossStart = () => voice('ryan_aiproject', 'Darth Sanchez', 'Right! Have you seen my latest AI project? It rules!', { now: true });
// the ending: Stef calls him home, Dad welcomes him. Takes about ten seconds.
export function finale(x, z) {
  const idx = E.GS.idx, later = (ms, f) => timers.push(setTimeout(() => { if (E.GS.active && E.GS.idx === idx) f(); }, ms));
  later(1500, () => { const s = forward(2.6); ghost('stef', 1.85, s.x - .1, s.z - .9, 30); voice('fam_stef_comehome', 'Stef', 'Freakshow... come home.', { now: true }); E.say('', 'STEF: Freakshow... come home.', 3500); });
  // whoever was rescued along the way comes to see him home
  later(3200, () => { const a = forward(2), b = forward(3), dx = b.x - a.x, dz = b.z - a.z; [...new Set(saved)].forEach((k, i) => { const r = RESCUE[k], side = (i % 2 ? 1 : -1) * (1.5 + Math.floor(i / 2) * .8), p = forward(3.3); ghost(r.img, r.h, p.x - dz * side, p.z + dx * side, 28); }); if (saved.includes('ry4n')) later(4200, () => voice('ry4n_love', 'RY-4N', 'Hello, love.')); });
  later(5000, () => { const s = forward(2.9); ghost('ryanj', 1.85, s.x, s.z + .1, 26); ghost('dadghost', 1.95, s.x + .1, s.z + 1.0, 26); ghost('jinglesghost', 1.95, s.x + .2, s.z - 1.8, 26); voice('s_pops_end', 'Dad', 'Welcome home, son.'); E.say('', 'DAD: Welcome home, son.', 4000); for (let k = 0; k < 3; k++) confetti(E.L.root.localToWorld(new THREE.Vector3(s.x, 2.2, s.z)), 50); });
}

export function update(dt, t) {
  if (!E || !E.GS.active) return;
  for (const c of captives) { face(c.m); c.m.position.y = c.m.userData.h / 2 + (c.free ? Math.abs(Math.sin(t * 3)) * .06 : 0); if (!c.free) { c.cage.rotation.y = t * .6; c.cage.material.opacity = .35 + Math.sin(t * 5 + c.x) * .12; } }
  for (let i = ghosts.length - 1; i >= 0; i--) { const g = ghosts[i]; g.t += dt; g.m.material.opacity = Math.max(0, Math.min(.92, g.t * 1.6, (g.secs - g.t) * 1.2)); g.m.position.y = g.m.userData.h / 2 + .08 + Math.sin(t * 1.4 + i) * .03; face(g.m); if (g.t > g.secs) { remove(g.m); ghosts.splice(i, 1); } }
  for (let i = dogs.length - 1; i >= 0; i--) { const d = dogs[i]; d.t += dt; const dx = d.e.x - d.m.position.x, dz = d.e.z - d.m.position.z, dist = Math.hypot(dx, dz), step = 9 * dt;
    if (d.e.dead || d.t > 4) { remove(d.m); dogs.splice(i, 1); continue; }
    if (dist > .6) { d.m.position.x += dx / dist * step; d.m.position.z += dz / dist * step; d.m.position.y = .5 + Math.abs(Math.sin(d.t * 12)) * .28; face(d.m); }
    else { confetti(E.L.root.localToWorld(new THREE.Vector3(d.e.x, 1, d.e.z)), 30); E.damage(d.e, d.e.type === 'walker' ? 150 : 999, 'body', false); remove(d.m); dogs.splice(i, 1); } }
}
