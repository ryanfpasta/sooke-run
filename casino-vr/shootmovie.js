// The movie inside Blaster Run: ghost dogs rush in to help, Dad catches you when you fall, Uncle Jingles' keys to family open
// the locked doors, and the duel with Darth Sanchez ends the way the film does: with the family calling Freakshow home.
import { THREE, camera, say as voice, toast, tex, me, confetti, MAT } from './core.js';

const DOGS = [['sabiang', 'SABIAN', 'gd_sabian', "Hello, old friend. I'm still right here."], ['darbyg', 'DARBY', 'gd_darby', "I missed you! Let's run!"], ['nootkag', 'NOOTKA', 'gd_nootka', 'I am always with you all.']];
const PERSONAL = { stef: ['dad_stef', 'Stefano. I am always right beside you.'], dylan: ['dad_dylan', "Dylan. I couldn't be prouder of you."], kaylee: ['dad_kaylee', 'Kaylee, my beloved princess.'],
  kane: ['dad_kane', 'Kane. You always make me laugh.'], cayden: ['dad_cayden', 'Cayden, you are an absolute treasure.'], quin: ['dad_quin', 'Quin, I miss our lazy summer days on the deck.'], tawni: ['dad_tawni', "Tawni. I'm so proud of you."] };
let E = null, dogs = [], kills = 0, dogNo = 0, heard = {}, ghosts = [], timers = [];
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

export function setup(api, idx) {
  E = api; dogs = []; ghosts = []; kills = 0; heard = {}; timers.forEach(clearTimeout); timers = [];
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
  later(5000, () => { const s = forward(2.9); ghost('ryanj', 1.85, s.x, s.z + .1, 26); ghost('dadghost', 1.95, s.x + .1, s.z + 1.0, 26); ghost('jinglesghost', 1.95, s.x + .2, s.z - 1.8, 26); voice('s_pops_end', 'Dad', 'Welcome home, son.'); E.say('', 'DAD: Welcome home, son.', 4000); for (let k = 0; k < 3; k++) confetti(E.L.root.localToWorld(new THREE.Vector3(s.x, 2.2, s.z)), 50); });
}

export function update(dt, t) {
  if (!E || !E.GS.active) return;
  for (let i = ghosts.length - 1; i >= 0; i--) { const g = ghosts[i]; g.t += dt; g.m.material.opacity = Math.max(0, Math.min(.92, g.t * 1.6, (g.secs - g.t) * 1.2)); g.m.position.y = g.m.userData.h / 2 + .08 + Math.sin(t * 1.4 + i) * .03; face(g.m); if (g.t > g.secs) { remove(g.m); ghosts.splice(i, 1); } }
  for (let i = dogs.length - 1; i >= 0; i--) { const d = dogs[i]; d.t += dt; const dx = d.e.x - d.m.position.x, dz = d.e.z - d.m.position.z, dist = Math.hypot(dx, dz), step = 9 * dt;
    if (d.e.dead || d.t > 4) { remove(d.m); dogs.splice(i, 1); continue; }
    if (dist > .6) { d.m.position.x += dx / dist * step; d.m.position.z += dz / dist * step; d.m.position.y = .5 + Math.abs(Math.sin(d.t * 12)) * .28; face(d.m); }
    else { confetti(E.L.root.localToWorld(new THREE.Vector3(d.e.x, 1, d.e.z)), 30); E.damage(d.e, d.e.type === 'walker' ? 150 : 999, 'body', false); remove(d.m); dogs.splice(i, 1); } }
}
