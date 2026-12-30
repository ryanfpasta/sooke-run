// Jeff's place up at Cowichan Lake: lots of land, a red barn, and heaps of parts that might be anything.
import * as THREE from 'three';
import { lam, add, canvas } from './tracks.js';

const box = (g, w, h, d, m, x, y, z) => add(new THREE.BoxGeometry(w, h, d), m, x, y, z, g);
// Jeff, drawn: toque, beard, plaid shirt
const figure = () => canvas(128, 256, c => { const r = (col, x, y, w, h) => { c.fillStyle = col; c.fillRect(x, y, w, h); }, dot = (col, x, y, rad) => { c.fillStyle = col; c.beginPath(); c.arc(x, y, rad, 0, 7); c.fill(); };
  r('#2c3e57', 40, 158, 20, 80); r('#2c3e57', 68, 158, 20, 80); r('#4a2e1c', 34, 232, 28, 18); r('#4a2e1c', 66, 232, 28, 18);
  r('#a8262a', 30, 80, 68, 84); r('#a8262a', 14, 84, 18, 66); r('#a8262a', 96, 84, 18, 66); for (let x = 36; x < 98; x += 18) r('#40101488', x, 80, 6, 84); for (let y = 94; y < 164; y += 20) r('#40101488', 30, y, 68, 6);
  dot('#e0a882', 23, 156, 10); dot('#e0a882', 105, 156, 10); dot('#e0a882', 64, 54, 26); dot('#6a4326', 64, 68, 20); r('#e0a882', 54, 56, 20, 9); dot('#222', 55, 48, 3); dot('#222', 73, 48, 3);
  dot('#e0701a', 64, 34, 24); r('#e0701a', 40, 30, 48, 12); r('#b85410', 38, 36, 52, 9); });

export function jeffPlace(g, sign, scene, RINGS, clear, SOLID) {
  const tin = lam('#8a9098'), rust = lam('#8a4a26'), dark = lam('#2a2624'), tyre = lam('#1d1a1c'), red = lam('#8c2a22');
  // a high-end trailer: long pearl-white body, charcoal trim, cedar panel, big lit windows, a slide-out and a deck
  const pearl = lam('#eceae4'), coal = lam('#2e3238'), cedar = lam('#a86a3a'), lit = lam('#ffe6a8', { emissive: '#8a6a20' }), steel = lam('#c8ccd0');
  box(g, 14, 3, 4.2, pearl, -2, 2.2, -1); box(g, 14.1, .7, 4.3, coal, -2, 1.05, -1); box(g, 14.3, .25, 4.5, coal, -2, 3.8, -1); box(g, 3, 2.95, .1, cedar, -.2, 2.23, 1.13);
  for (const [x, w] of [[-6.8, 2.6], [-3.6, 2.4], [2.9, 3]]) { box(g, w + .2, 1.3, .08, coal, x, 2.45, 1.13); box(g, w, 1.1, .1, lit, x, 2.45, 1.15); }
  box(g, 1.2, 2.3, .1, coal, -.2, 1.85, 1.2); box(g, .5, .7, .1, lit, -.2, 2.4, 1.24);
  box(g, 4.2, 2.4, 1.2, pearl, -5.2, 2.2, -3.6); box(g, 1.6, .5, 1.6, lam('#d8d8d8'), 2.4, 4.15, -1);
  for (const x of [-6.4, -5, 2.6]) add(new THREE.CylinderGeometry(.55, .55, .5, 14), tyre, x, .55, 1.0, g).rotation.x = Math.PI / 2;
  const awning = box(g, 5.9, .12, 2.4, lam('#1f5a5a'), .5, 3.5, 2.3); awning.rotation.x = .16; for (const x of [-2.3, 3.4]) box(g, .1, 3.2, .1, steel, x, 1.6, 3.35);
  box(g, 9, .35, 3.2, cedar, 2, .2, 2.7);
  // the hot tub, steaming away at the end of the deck
  add(new THREE.CylinderGeometry(1.35, 1.35, 1, 18), cedar, 5, .85, 2.8, g); add(new THREE.CylinderGeometry(1.4, 1.4, .14, 18), pearl, 5, 1.36, 2.8, g);
  add(new THREE.CircleGeometry(1.2, 18), lam('#48d0f0', { emissive: '#1a7a90' }), 5, 1.45, 2.8, g).rotation.x = -Math.PI / 2;
  const foam = lam('#ffffff', { emissive: '#8890a0' }), steam = new THREE.MeshBasicMaterial({ color: '#ffffff', transparent: true, opacity: .28, depthWrite: false });
  for (let k = 0; k < 9; k++) add(new THREE.SphereGeometry(.09 + k % 3 * .04, 8, 6), foam, 5 + Math.cos(k * 2.4) * (.3 + k % 4 * .2), 1.47, 2.8 + Math.sin(k * 2.4) * (.3 + k % 3 * .25), g);
  for (let k = 0; k < 5; k++) add(new THREE.SphereGeometry(.22 + k * .05, 8, 6), steam, 5 + Math.sin(k * 1.9) * .4, 1.9 + k * .38, 2.8 + Math.cos(k * 1.9) * .3, g);
  for (const x of [1.4, 2.7]) { box(g, .8, .12, .8, red, x, .9, 2.4); box(g, .8, .9, .12, red, x, 1.35, 2.0); }
  sign(g, "JEFF'S PLACE", '#f4ead8', '#1f5a3a', 4.4, -4.6, 4.55, 1.2);
  // the treasure: tyres, engine blocks, sheet tin and one dish off something that flew
  for (const [x, z, n] of [[7, 1, 4], [8.4, 2.6, 2], [-10, 2, 3]]) for (let k = 0; k < n; k++) add(new THREE.TorusGeometry(.7, .28, 8, 16), tyre, x, .3 + k * .5, z, g).rotation.x = Math.PI / 2;
  for (let k = 0; k < 14; k++) { const x = 6 + (k * 37 % 50) / 10, z = -2 + (k * 23 % 40) / 10; const m = box(g, .5 + k % 3 * .3, .4 + k % 2 * .4, .8, [rust, tin, dark][k % 3], x, .4 + (k % 4) * .25, z); m.rotation.set(k * .3, k, k * .2); }
  const dish = add(new THREE.SphereGeometry(1.8, 18, 8, 0, 7, 0, .9), lam('#c8ccd0', { side: THREE.DoubleSide }), 10, 2.6, 0, g); dish.rotation.x = -2.2; box(g, .2, 2, .2, dark, 10, 1, 0);
  // the lake front: a beach, a long dock out the back, a boat tied up and a canoe pulled ashore
  const wood = lam('#8a5a30'), white = lam('#f0ece0');
  box(g, 26, .06, 5, lam('#cdbb90'), 0, .03, -8.5);
  box(g, 2.6, .3, 17, wood, -13, .4, -14); for (let z = -9; z >= -22; z -= 3.2) for (const x of [-14.2, -11.8]) box(g, .3, 1.2, .3, dark, x, .4, z);
  box(g, 6, .3, 2.6, wood, -13, .4, -22);
  box(g, 2.2, .8, 5, white, -17.5, .45, -18); box(g, 2.25, .2, 5.05, red, -17.5, .75, -18); box(g, 1.6, .7, 1.4, lam('#9fc4d8'), -17.5, 1.2, -17);
  const canoe = add(new THREE.SphereGeometry(1, 12, 8), lam('#2a7a4a'), -9, .35, -9, g); canoe.scale.set(2.4, .35, .6); canoe.rotation.y = .4;
  // tall firs all round, with the road, the yard and the water left open
  const parts = [[new THREE.CylinderGeometry(.22, .4, 3, 5), '#3a2420', 1.5], [new THREE.ConeGeometry(2.5, 4.6, 7), '#1e3230', 4.2], [new THREE.ConeGeometry(1.9, 4, 7), '#24393a', 6.4], [new THREE.ConeGeometry(1.2, 3.4, 7), '#2c4244', 8.5]].map(([geo, c, y]) => [geo, lam(c), y]);
  g.updateMatrixWorld(true);
  for (let i = 0; i < 520; i++) { const x = ((i * 0.618034) % 1) * 96 - 48, z = ((i * 0.754877) % 1) * 56 - 12, k = .75 + (i * 7 % 10) / 14;
    if (Math.abs(x) < 15 && z < 26) continue; if (Math.abs(x + 13) < 7 && z < 0) continue;
    const w = g.localToWorld(new THREE.Vector3(x, 0, z)); if (!clear(w.x, w.z)) continue;
    for (const [geo, mat, y] of parts) add(geo, mat, x, y * k, z, g).scale.setScalar(k); SOLID.add({ x: w.x, z: w.z, r: .7, tree: true }); }
  // Jeff himself, by the trailer door
  g.updateMatrixWorld(true);
  const p = g.localToWorld(new THREE.Vector3(-1.6, 0, 4.5)), holder = new THREE.Group(); holder.position.copy(p); scene.add(holder);
  const m = new THREE.Mesh(new THREE.PlaneGeometry(1, 1), new THREE.MeshBasicMaterial({ map: figure(), alphaTest: .5, side: THREE.DoubleSide })); m.scale.set(1.5, 3, 1); m.position.y = 1.5; m.userData = { h: 3, face: holder }; holder.add(m); RINGS.push(m);
}

// the rare part, humming away in the back of your vehicle
export function falconPart(carGroup) { const g = new THREE.Group(), glow = new THREE.MeshBasicMaterial({ color: '#60d8ff' });
  add(new THREE.CylinderGeometry(.34, .34, .9, 12), lam('#b8bcc4'), 0, 0, 0, g).rotation.z = Math.PI / 2;
  for (const x of [-.3, 0, .3]) add(new THREE.TorusGeometry(.42, .07, 8, 18), glow, x, 0, 0, g).rotation.y = Math.PI / 2;
  g.position.set(0, 1.9, -1.35); carGroup.add(g); return g; }
