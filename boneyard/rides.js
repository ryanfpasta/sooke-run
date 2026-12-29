// The vehicles and the controllers, shared by the races and the open town map.
import * as THREE from 'three';
import { lam, add } from './tracks.js';
const clamp = (v, a, b) => Math.max(a, Math.min(b, v));
export const RIDES = [
  { id: 'pickup', name: 'Old Pickup', col: '#b23a2a', top: 25, acc: 12, turn: 1.9 },
  { id: 'beater', name: 'Beater Sedan', col: '#3a6ea8', top: 26.5, acc: 10.5, turn: 2.0 },
  { id: 'wagon', name: 'Wood-side Wagon', col: '#5d7a3a', top: 24.5, acc: 11.5, turn: 2.1 },
  { id: 'quad', name: 'Quad', col: '#e0a020', top: 23.5, acc: 15, turn: 2.45 },
];
const TYRE = lam('#161616'), GLASS = lam('#9fc4d8', { transparent: true, opacity: .55 }), CHROME = lam('#c8c8c8'), RUST = lam('#7a4a2a'), LAMP = new THREE.MeshBasicMaterial({ color: '#fff2b0' }), TAIL = new THREE.MeshBasicMaterial({ color: '#ff2a1a' });
export function ride(r, col, mods = {}) { const g = new THREE.Group(), lift = mods.lift ? .28 : 0, paint = lam(col), box = (w, h, d, m, x, y, z) => add(new THREE.BoxGeometry(w, h, d), m, x, y + lift, z, g);
  const wheel = (x, z, r0) => { const rad = mods.lift ? r0 * 1.4 : r0; const w = add(new THREE.CylinderGeometry(rad, rad, .34, 14), TYRE, x, rad, z, g); w.rotation.z = Math.PI / 2; add(new THREE.CylinderGeometry(rad * .45, rad * .45, .36, 8), CHROME, 0, 0, 0, w); };
  if (r.id === 'quad') { box(.8, .4, 1.4, paint, 0, .65, 0); box(.5, .2, .7, TYRE, 0, .93, -.15); box(.9, .08, .1, CHROME, 0, 1.25, .5); box(.1, .5, .1, CHROME, 0, 1.0, .5); for (const x of [-.62, .62]) { for (const z of [-.62, .62]) { wheel(x, z, .42); box(.5, .1, .7, paint, x * .95, .9, z); } } }
  else { for (const x of [-.98, .98]) for (const z of [-1.15, 1.15]) wheel(x, z, r.id === 'pickup' ? .48 : .4);
    box(1.85, .55, 3.5, paint, 0, .75, 0); box(1.9, .14, .12, CHROME, 0, .6, 1.8); box(1.9, .14, .12, CHROME, 0, .6, -1.8);
    for (const x of [-.6, .6]) { box(.28, .18, .05, LAMP, x, .86, 1.76); box(.24, .16, .05, TAIL, x * 1.2, .86, -1.76); }
    if (r.id === 'pickup') { box(1.7, .7, .08, GLASS, 0, 1.38, .68); box(1.8, .1, .9, paint, 0, 1.76, .25); for (const x of [-.86, .86]) box(.14, .34, 1.7, paint, x, 1.18, -.9); box(1.85, .34, .12, RUST, 0, 1.18, -1.72); }
    else { box(1.6, .08, .06, CHROME, 0, 1.45, .75); box(1.65, .45, .05, GLASS, 0, 1.22, .76); const back = r.id === 'wagon' ? -1.55 : -.9; for (const x of [-.88, .88]) box(.1, .3, .75 - back, paint, x, 1.16, (.75 + back) / 2); if (r.id === 'wagon') { for (const x of [-.95, .95]) box(.04, .3, 2.6, lam('#9a6a34'), x, .76, -.1); box(1.8, .3, .1, paint, 0, 1.16, -1.62); } else box(1.8, .2, .8, paint, 0, 1.1, -1.3); box(.5, .05, .7, RUST, .45, 1.04, 1.25); } }
  const quad = r.id === 'quad';
  if (mods.flames) for (const sx of [-1, 1]) { const x = sx * (quad ? .41 : .935); [['#ff3a0a', 1.5, .34, 0], ['#ffa01a', 1.1, .24, .006], ['#ffe04a', .7, .14, .012]].forEach(([c, len, h, out]) => { for (let k = 0; k < 3; k++) { const f = add(new THREE.ConeGeometry(h / 2, len * (1 - k * .2), 3), new THREE.MeshBasicMaterial({ color: c }), x + sx * out, (quad ? .65 : .66 + k * .13) + lift, (quad ? .2 : 1.0) - k * .12 - len / 2, g); f.rotation.x = -Math.PI / 2; f.scale.set(.12, 1, .7); } }); }
  if (mods.lamps) { const y = quad ? 1.33 : r.id === 'pickup' ? 1.9 : 1.55, z = quad ? .5 : r.id === 'pickup' ? .55 : .72; box(quad ? .8 : 1.5, .07, .1, TYRE, 0, y, z); for (let k = 0; k < 4; k++) box(quad ? .16 : .26, .2, .14, LAMP, (k - 1.5) * (quad ? .22 : .4), y + .13, z); }
  return g; }
export const keys = {}; addEventListener('keydown', e => { keys[e.code] = true; if (e.code === 'Space' || e.code.startsWith('Arrow')) e.preventDefault(); if (e.code === 'KeyF' && !document.fullscreenElement) document.documentElement.requestFullscreen().catch(() => {}); }); addEventListener('keyup', e => { keys[e.code] = false; }); addEventListener('blur', () => { for (const k in keys) keys[k] = false; });
const dead = v => Math.abs(v) < .12 ? 0 : v;
export function read(pad) {
  if (pad < 0) { const k = (...c) => c.some(c => keys[c]) ? 1 : 0, l = k('KeyA', 'ArrowLeft'), r = k('KeyD', 'ArrowRight'), u = k('KeyW', 'ArrowUp'), d = k('KeyS', 'ArrowDown'); return { steer: r - l, gas: u, brake: d, a: k('Space'), b: k('Backspace'), y: k('KeyT'), start: k('Enter'), l, r, u, d, fire: k('Space'), sq: k('KeyG'), prev: k('KeyQ'), next: k('KeyE'), buy: k('KeyB') }; }
  const g = (navigator.getGamepads ? navigator.getGamepads() : [])[pad]; if (!g) return null;
  const v = i => g.buttons[i] ? g.buttons[i].value || +g.buttons[i].pressed : 0, on = i => v(i) > .5 ? 1 : 0, lx = dead(g.axes[0] || 0), ly = dead(g.axes[1] || 0);
  return { steer: clamp(lx + on(15) - on(14), -1, 1), gas: Math.max(v(7), on(0)), brake: v(6), a: on(0), fire: on(2) || on(5), sq: on(2), prev: on(4), next: on(5), buy: on(3), b: on(1), y: on(3), start: on(9), l: on(14) || lx < -.6 ? 1 : 0, r: on(15) || lx > .6 ? 1 : 0, u: on(12) || ly < -.6 ? 1 : 0, d: on(13) || ly > .6 ? 1 : 0 };
}
export function rumble(pl, strong, ms) { try { const g = pl && pl.pad >= 0 && navigator.getGamepads()[pl.pad]; if (g && g.vibrationActuator) g.vibrationActuator.playEffect('dual-rumble', { duration: ms, strongMagnitude: strong, weakMagnitude: strong }); } catch (e) {} }

// what gets dumped behind you
export function dropMesh(shape) { const g = new THREE.Group();
  if (shape === 'oil') add(new THREE.CircleGeometry(1.7, 18), lam('#0c0c10', { emissive: '#181828' }), 0, .05, 0, g).rotation.x = -Math.PI / 2;
  else if (shape === 'log') add(new THREE.CylinderGeometry(.42, .42, 3.4, 10), lam('#5a3b24'), 0, .42, 0, g).rotation.z = Math.PI / 2;
  else { const fur = lam('#8a5a30'), dark = lam('#3a2414'), box = (w, h, d, m, x, y, z) => add(new THREE.BoxGeometry(w, h, d), m, x, y, z, g); box(.6, .55, 1.2, fur, 0, .65, 0); box(.5, .5, .5, fur, 0, 1.1, .65); box(.26, .2, .25, dark, 0, 1.0, .98); for (const x of [-.2, .2]) { box(.14, .3, .1, dark, x * 1.2, 1.45, .6); for (const z of [-.4, .4]) box(.16, .45, .16, fur, x, .22, z); } box(.12, .5, .12, fur, 0, 1.05, -.65); }
  return g; }
