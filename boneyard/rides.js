// The vehicles and the controllers, shared by the races and the open town map.
import * as THREE from 'three';
import { lam, add, canvas } from './tracks.js';
const clamp = (v, a, b) => Math.max(a, Math.min(b, v));
export const RIDES = [
  { id: 'pickup', name: 'Old Pickup', col: '#b4552c', top: 25, acc: 12, turn: 1.9 },
  { id: 'beater', name: 'Beater Sedan', col: '#3a6ea8', top: 26.5, acc: 10.5, turn: 2.0 },
  { id: 'wagon', name: 'Wood-side Wagon', col: '#5d7a3a', top: 24.5, acc: 11.5, turn: 2.1 },
  { id: 'quad', name: 'Quad', col: '#e0a020', top: 23.5, acc: 15, turn: 2.45 },
];
// Drawn to match the logo: rusty 1970s iron, flat comic shading and a black ink line round everything.
const STEPS = (() => { const t = new THREE.DataTexture(new Uint8Array([90, 90, 90, 255, 175, 175, 175, 255, 255, 255, 255, 255]), 3, 1); t.minFilter = t.magFilter = THREE.NearestFilter; t.needsUpdate = true; return t; })();
const toon = (color, o = {}) => new THREE.MeshToonMaterial(Object.assign({ color, gradientMap: STEPS }, o)), basic = c => new THREE.MeshBasicMaterial({ color: c });
const INK = new THREE.MeshBasicMaterial({ color: '#140c10', side: THREE.BackSide });
const GOLD = toon('#ffc421'), BONE = toon('#efe6cc'), PIPE = toon('#b8bcc4'), GLOW = new THREE.MeshBasicMaterial({ color: '#b040ff', transparent: true, opacity: .55, depthWrite: false }), TYRE = toon('#1d1a1c'), RIM = toon('#d8c8a8'), GLASS = toon('#b8d8e8', { transparent: true, opacity: .38 }), CHROME = toon('#e4e0d8'), DARK = toon('#2a2224'), BED = toon('#5a3424'), WOOD = toon('#a8743a'), LAMP = basic('#fff2b0'), TAIL = basic('#ff2a1a');
// a shell a little bigger than the part, seen from the inside, reads as a drawn outline
function ink(m, t = .035) { const g = m.geometry; g.computeBoundingBox(); const size = g.boundingBox.getSize(new THREE.Vector3()), mid = g.boundingBox.getCenter(new THREE.Vector3()), k = new THREE.Vector3(1 + 2 * t / Math.max(size.x, .05), 1 + 2 * t / Math.max(size.y, .05), 1 + 2 * t / Math.max(size.z, .05));
  const o = new THREE.Mesh(g, INK); o.scale.copy(k); o.position.set(mid.x * (1 - k.x), mid.y * (1 - k.y), mid.z * (1 - k.z)); m.add(o); return m; }
const PAINTED = {};
// the paint, with the years on it: brown along the bottom, blotches, scratches
function paintFor(col, clean) { return PAINTED[col + clean] || (PAINTED[col + clean] = (() => { if (clean) return toon(col); let seed = 7; const r = (a, b) => a + (seed = seed * 16807 % 2147483647) / 2147483647 * (b - a);
  const t = canvas(256, 256, (g, w, h) => { g.fillStyle = col; g.fillRect(0, 0, w, h); const fade = g.createLinearGradient(0, 0, 0, h); fade.addColorStop(0, 'rgba(255,225,190,.18)'); fade.addColorStop(.55, 'rgba(0,0,0,0)'); fade.addColorStop(1, 'rgba(70,30,12,.6)'); g.fillStyle = fade; g.fillRect(0, 0, w, h);
    for (let i = 0; i < 90; i++) { const x = r(0, w), y = i % 3 ? r(h * .55, h) : r(0, h), n = r(3, 16); g.fillStyle = ['rgba(122,58,24,.75)', 'rgba(168,88,32,.6)', 'rgba(62,30,16,.6)'][i % 3]; for (let k = 0; k < 6; k++) { g.beginPath(); g.arc(x + r(-n, n), y + r(-n, n) * .6, r(1, n * .6), 0, 7); g.fill(); } }
    g.strokeStyle = 'rgba(30,14,8,.45)'; g.lineWidth = 1.5; for (let i = 0; i < 26; i++) { const x = r(0, w), y = r(0, h); g.beginPath(); g.moveTo(x, y); g.lineTo(x + r(-24, 24), y + r(-4, 14)); g.stroke(); } });
  return toon('#ffffff', { map: t }); })()); }
// a side view (z along the car, y up) pushed out to the car's width, edges rounded off
function slab(shape, w, m, parent, y = 0) { const geo = new THREE.ExtrudeGeometry(shape, { depth: w - .1, bevelEnabled: true, bevelSize: .05, bevelThickness: .05, bevelSegments: 2, curveSegments: 8 });
  geo.rotateY(-Math.PI / 2); geo.translate((w - .1) / 2, 0, 0);
  const p = geo.attributes.position, n = geo.attributes.normal, uv = geo.attributes.uv; for (let i = 0; i < p.count; i++) uv.setXY(i, (p.getZ(i) + p.getX(i) * .5 + 2) / 4, Math.abs(n.getY(i)) > .6 ? .72 + p.getX(i) * .24 : (p.getY(i) - .4) / 1.2); // one coat of paint over the whole side
  return ink(add(geo, m, 0, y, 0, parent)); }
const side = pts => { const s = new THREE.Shape(); pts.forEach(([z, y], i) => i ? s.lineTo(z, y) : s.moveTo(z, y)); return s; };
// the lower body, with the wheel wells cut out of the bottom edge
function hull(top, axles, well) { const s = new THREE.Shape(), low = .52; s.moveTo(-1.82, low);
  for (const z of axles) { s.lineTo(z - well, low); s.absarc(z, low, well, Math.PI, 0, true); }
  s.lineTo(1.78, low); for (const [z, y] of top) s.lineTo(z, y); s.lineTo(-1.82, low); return s; }
export function ride(r, col, mods = {}) { const g = new THREE.Group(), lift = mods.lift ? .28 : 0, paint = paintFor(col, col === '#e8e8ee'), up = new THREE.Group(); up.position.y = lift; g.add(up);
  const box = (w, h, d, m, x, y, z) => ink(add(new THREE.BoxGeometry(w, h, d), m, x, y, z, up)), bare = (w, h, d, m, x, y, z) => add(new THREE.BoxGeometry(w, h, d), m, x, y, z, up);
  const disc = (rad, deep, m, x, y, z, parent = up, n = 14) => { const c = add(new THREE.CylinderGeometry(rad, rad, deep, n), m, x, y, z, parent); c.rotation.x = Math.PI / 2; return c; };
  const rod = (w, a, b, m) => { const dz = b[0] - a[0], dy = b[1] - a[1], o = box(w, Math.hypot(dz, dy), w, m, a[2] || 0, (a[1] + b[1]) / 2, (a[0] + b[0]) / 2); o.rotation.x = Math.atan2(dz, dy); return o; };
  const wheel = (x, z, r0) => { const rad = mods.lift ? r0 * 1.4 : r0, w = new THREE.Group(); w.position.set(x, rad, z); w.rotation.z = Math.PI / 2; g.add(w);
    ink(add(new THREE.CylinderGeometry(rad, rad, .36, 18), TYRE, 0, 0, 0, w), .03); add(new THREE.CylinderGeometry(rad * .6, rad * .6, .38, 14), mods.rims ? GOLD : RIM, 0, 0, 0, w); add(new THREE.CylinderGeometry(rad * .26, rad * .3, .46, 10), CHROME, 0, 0, 0, w);
    for (let k = 0; k < 6; k++) { const a = k / 6 * Math.PI * 2; add(new THREE.CylinderGeometry(rad * .09, rad * .09, .39, 6), DARK, Math.cos(a) * rad * .43, 0, Math.sin(a) * rad * .43, w); } };
  const quad = r.id === 'quad', truck = r.id === 'pickup';
  if (quad) { box(.8, .4, 1.4, paint, 0, .65, 0); box(.5, .2, .7, DARK, 0, .93, -.15); box(.9, .08, .1, CHROME, 0, 1.25, .5); box(.1, .5, .1, CHROME, 0, 1.0, .5); disc(.13, .1, LAMP, 0, 1.0, .72);
    for (const x of [-.62, .62]) { for (const z of [-.62, .62]) wheel(x, z, .42); for (const z of [-.62, .62]) box(.5, .12, .66, paint, x * .95, .92, z); } }
  else { const rad = truck ? .48 : .42, axles = [-1.18, 1.18], well = (mods.lift ? rad * 1.4 : rad) + .08;
    const top = truck ? [[1.86, .72], [1.82, 1.08], [1.55, 1.2], [.78, 1.26], [.72, 1.14], [-1.82, 1.1]] : [[1.86, .72], [1.82, .98], [1.5, 1.08], [.8, 1.16], [.74, 1.08], [-1.2, 1.08], [-1.82, 1.02]];
    slab(hull(top, axles, well), 1.8, paint, up);
    for (const x of [-.98, .98]) for (const z of axles) { wheel(x, z, rad); // flared arches over the tyres
      const arch = new THREE.Shape(); arch.absarc(z, rad, rad + .2, Math.PI * .93, Math.PI * .07, true); arch.absarc(z, rad, rad + .07, Math.PI * .07, Math.PI * .93, false);
      const fender = slab(arch, .34, paint, up, mods.lift ? rad * .4 - lift : 0); fender.position.x = x * .93; }
    if (truck) { // the bed, open at the top, and a cab open at the back so you can see who's driving
      for (const x of [-.86, .86]) { slab(side([[-1.84, 1.1], [-.52, 1.1], [-.52, 1.4], [-1.84, 1.4]]), .16, paint, up).position.x = x; bare(.2, .06, 1.34, CHROME, x, 1.47, -1.18); }
      box(1.6, .3, .1, paint, 0, 1.25, -1.82); bare(1.56, .05, 1.3, BED, 0, 1.15, -1.18);
      slab(side([[-.18, 1.78], [.56, 1.78], [.42, 1.9], [-.14, 1.9]]), 1.76, paint, up);
      for (const x of [-.82, .82]) { rod(.09, [.8, 1.24, x], [.54, 1.8, x], paint); rod(.09, [-.16, 1.1, x], [-.16, 1.8, x], paint); }
      const glass = bare(1.55, .58, .04, GLASS, 0, 1.52, .67); glass.rotation.x = -.43; }
    else { const back = r.id === 'wagon' ? -1.6 : -.95;
      slab(side([[back, 1.72], [.45, 1.72], [.32, 1.83], [back + .1, 1.83]]), 1.66, paint, up);
      for (const x of [-.78, .78]) { rod(.08, [.8, 1.14, x], [.45, 1.74, x], paint); rod(.08, [back - (r.id === 'wagon' ? .08 : .25), 1.04, x], [back, 1.74, x], paint); }
      const glass = bare(1.5, .66, .04, GLASS, 0, 1.43, .62); glass.rotation.x = -.53;
      if (r.id === 'wagon') { for (const x of [-.91, .91]) { bare(.03, .34, 2.7, WOOD, x, .86, -.1); for (const y of [.69, 1.03]) bare(.05, .05, 2.75, BED, x, y, -.1); } } }
    for (const x of [-.99, .99]) { bare(.03, .03, .2, CHROME, x * .95, 1.3, .86); box(.1, .2, .12, CHROME, x * 1.04, 1.38, .84); bare(.04, .05, .2, CHROME, x * .93, 1.02, .18); }
    // the face: chrome surround, slats, round headlights, fat bumpers
    box(1.56, .4, .08, CHROME, 0, .84, 1.88); for (let k = 0; k < 4; k++) bare(.92, .035, .02, DARK, 0, .71 + k * .085, 1.93);
    for (const x of [-.62, .62]) { disc(.16, .07, CHROME, x, .86, 1.92); disc(.115, .08, LAMP, x, .86, 1.93); box(.2, .2, .05, TAIL, x * 1.2, .9, -1.88); }
    for (const z of [1.96, -1.92]) { box(1.92, .18, .16, CHROME, 0, .56, z); for (const x of [-.7, .7]) box(.1, .24, .08, CHROME, x, .58, z + Math.sign(z) * .08); }
    bare(.5, .16, .02, toon('#e8e4d8'), 0, .56, -2.01); bare(.12, .12, .3, DARK, .55, .46, -1.9); }
  if (mods.flames) for (const sx of [-1, 1]) { const x = sx * (quad ? .41 : .935); [['#ff3a0a', 1.5, .34, 0], ['#ffa01a', 1.1, .24, .006], ['#ffe04a', .7, .14, .012]].forEach(([c, len, h, out]) => { for (let k = 0; k < 3; k++) { const f = add(new THREE.ConeGeometry(h / 2, len * (1 - k * .2), 3), basic(c), x + sx * out, (quad ? .65 : .66 + k * .13), (quad ? .2 : 1.0) - k * .12 - len / 2, up); f.rotation.x = -Math.PI / 2; f.scale.set(.12, 1, .7); } }); }
  if (mods.lamps) { const y = quad ? 1.33 : truck ? 1.93 : 1.86, z = quad ? .5 : .2; box(quad ? .8 : 1.5, .07, .1, DARK, 0, y, z); for (let k = 0; k < 4; k++) box(quad ? .16 : .26, .2, .14, LAMP, (k - 1.5) * (quad ? .22 : .4), y + .13, z); }
  // the rest of Banner's catalogue
  if (mods.exhaust) for (const x of quad ? [.34] : [-.78, .78]) { const z = quad ? -.66 : truck ? -.42 : -1.7, h = quad ? .7 : truck ? 1.25 : .9; ink(add(new THREE.CylinderGeometry(.09, .09, h, 10), PIPE, x, (truck ? 1.55 : 1.2), z, up), .025); add(new THREE.CylinderGeometry(.07, .07, .03, 10), DARK, x, (truck ? 1.55 : 1.2) + h / 2 + .01, z, up); }
  if (mods.bullbar) { const z = quad ? .98 : 2.1, w = quad ? .9 : 1.7; for (const y of [.62, .98]) box(w, .08, .08, DARK, 0, y, z); for (const x of [-w * .3, w * .3]) box(.09, .62, .09, DARK, x, .76, z); }
  if (mods.spoiler) { const z = quad ? -.82 : -1.74, y = quad ? 1.22 : 1.66; for (const x of [-.6, .6]) box(.08, .36, .12, DARK, quad ? x * .5 : x, y - .2, z); box(quad ? .9 : 1.78, .07, .34, paint, 0, y, z); }
  if (mods.scoop) { const y = quad ? .9 : 1.27, z = quad ? .42 : 1.22; box(quad ? .4 : .62, .16, .5, paint, 0, y, z); bare(quad ? .3 : .48, .08, .03, DARK, 0, y + .01, z + .26); }
  if (mods.glow) { bare(quad ? 1.2 : 2.3, .02, quad ? 1.8 : 4, GLOW, 0, .06 - lift, 0); }
  if (mods.antlers) for (const sx of [-1, 1]) { const y = quad ? 1.3 : 1.35, z = quad ? .55 : 1.62; rod(.07, [z, y - .1, sx * .12], [z, y + .2, sx * .12], BONE); for (const [dx, dy] of [[.22, .16], [.4, .34], [.52, .2]]) { const t = box(.06, .3, .06, BONE, sx * (.12 + dx), y + dy, z); t.rotation.z = -sx * .7; } box(.4, .06, .06, BONE, sx * .32, y + .2, z); }
  if (mods.flag) { const x = quad ? -.3 : -.82, z = quad ? -.68 : -1.72; box(.04, 1.7, .04, PIPE, x, 2.1, z); bare(.03, .42, .62, DARK, x, 2.72, z - .33); bare(.04, .14, .14, BONE, x, 2.74, z - .33); }
  if (mods.rack) { const y = quad ? 1.02 : truck ? 1.96 : 1.9, z = quad ? -.6 : truck ? .2 : -.35; box(quad ? .7 : 1.6, .06, quad ? .4 : .7, DARK, 0, y, z); box(quad ? .5 : .66, .3, quad ? .34 : .44, toon('#2a78c8'), quad ? 0 : -.3, y + .19, z); box(quad ? .52 : .7, .08, quad ? .36 : .48, toon('#e8e8e8'), quad ? 0 : -.3, y + .38, z); }
  return g; }
export const keys = {}; addEventListener('keydown', e => { keys[e.code] = true; if (e.code === 'Space' || e.code.startsWith('Arrow')) e.preventDefault(); if (e.code === 'KeyF' && !document.fullscreenElement) document.documentElement.requestFullscreen().catch(() => {}); }); addEventListener('keyup', e => { keys[e.code] = false; }); addEventListener('blur', () => { for (const k in keys) keys[k] = false; });
const dead = v => Math.abs(v) < .12 ? 0 : v;
export function read(pad) {
  if (pad < 0) { const k = (...c) => c.some(c => keys[c]) ? 1 : 0, l = k('KeyA', 'ArrowLeft'), r = k('KeyD', 'ArrowRight'), u = k('KeyW', 'ArrowUp'), d = k('KeyS', 'ArrowDown'); return { steer: r - l, gas: u, brake: d, a: k('Space'), b: k('Backspace'), y: k('KeyT'), start: k('Enter'), l, r, u, d, fire: k('Space'), sq: k('KeyG'), prev: k('KeyQ'), next: k('KeyE'), buy: k('KeyB'), horn: k('KeyH'), stuck: k('KeyR'), force: k('Space'), saber: k('KeyX') }; }
  const g = (navigator.getGamepads ? navigator.getGamepads() : [])[pad]; if (!g) return null;
  const v = i => g.buttons[i] ? g.buttons[i].value || +g.buttons[i].pressed : 0, on = i => v(i) > .5 ? 1 : 0, lx = dead(g.axes[0] || 0), ly = dead(g.axes[1] || 0);
  return { steer: clamp(lx + on(15) - on(14), -1, 1), gas: Math.max(v(7), on(0)), brake: v(6), a: on(0), fire: on(2) || on(5), sq: on(2), prev: on(4), next: on(5), buy: on(3), b: on(1), y: on(3), start: on(9), horn: on(12), stuck: on(13), force: on(2), saber: on(5), l: on(14) || lx < -.6 ? 1 : 0, r: on(15) || lx > .6 ? 1 : 0, u: on(12) || ly < -.6 ? 1 : 0, d: on(13) || ly > .6 ? 1 : 0 };
}
export function rumble(pl, strong, ms) { try { const g = pl && pl.pad >= 0 && navigator.getGamepads()[pl.pad]; if (g && g.vibrationActuator) g.vibrationActuator.playEffect('dual-rumble', { duration: ms, strongMagnitude: strong, weakMagnitude: strong }); } catch (e) {} }

// what gets dumped behind you
export function dropMesh(shape) { const g = new THREE.Group();
  if (shape === 'oil') add(new THREE.CircleGeometry(1.7, 18), lam('#0c0c10', { emissive: '#181828' }), 0, .05, 0, g).rotation.x = -Math.PI / 2;
  else if (shape === 'log') add(new THREE.CylinderGeometry(.42, .42, 3.4, 10), lam('#5a3b24'), 0, .42, 0, g).rotation.z = Math.PI / 2;
  else { const fur = lam('#8a5a30'), dark = lam('#3a2414'), box = (w, h, d, m, x, y, z) => add(new THREE.BoxGeometry(w, h, d), m, x, y, z, g); box(.6, .55, 1.2, fur, 0, .65, 0); box(.5, .5, .5, fur, 0, 1.1, .65); box(.26, .2, .25, dark, 0, 1.0, .98); for (const x of [-.2, .2]) { box(.14, .3, .1, dark, x * 1.2, 1.45, .6); for (const z of [-.4, .4]) box(.16, .45, .16, fur, x, .22, z); } box(.12, .5, .12, fur, 0, 1.05, -.65); }
  return g; }
