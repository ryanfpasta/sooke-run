// Everyday life on the busy tracks: other people's cars, traffic lights and people at the crosswalks.
import * as THREE from 'three';
import { lam, add } from './tracks.js';
const rnd = (a, b) => a + Math.random() * (b - a), pick = a => a[Math.floor(Math.random() * a.length)];
const G = { body: new THREE.BoxGeometry(1.9, .7, 3.8), cab: new THREE.BoxGeometry(1.7, .65, 1.9), axle: new THREE.BoxGeometry(2.1, .55, .6), lamp: new THREE.BoxGeometry(.3, .18, .06),
  torso: new THREE.CylinderGeometry(.22, .3, 1.05, 8), head: new THREE.SphereGeometry(.22, 10, 8), pole: new THREE.CylinderGeometry(.12, .12, 6, 8), bulb: new THREE.SphereGeometry(.24, 10, 8) };
const PAINT = ['#d8d8dc', '#2a2c34', '#7a8a9a', '#a83a30', '#2f5f8f', '#e8e0c8', '#3f6a4a'].map(c => lam(c));
const GLASS = lam('#8fb0c4'), TYRE = lam('#141414'), SKIN = lam('#d8a888'), COATS = ['#c8352a', '#2a5ab0', '#e8b020', '#3a8a5a', '#7a3a8a', '#333338', '#e87a20'].map(c => lam(c));
const basic = c => new THREE.MeshBasicMaterial({ color: c });
const HEAD = basic('#fff6c0'), TAIL = basic('#ff2a1a'), DARK = basic('#202020'), ON = { red: basic('#ff2a1a'), amber: basic('#ffb020'), green: basic('#30e060') };

export function makeCity(scene, T) {
  const group = new THREE.Group(); scene.add(group);
  const N = T.N, half = T.HALF, traffic = [], lights = [], peds = [];
  const gap = (a, b) => ((b - a) % N + N) % N; // how far ahead b is of a
  // traffic keeps to the right: with us on the right hand lanes, coming at us on the left
  const lanes = half > 7 ? [-.75, -.25, .25, .75].map(k => k * half) : [-.5 * half, .5 * half];
  for (let k = 0; k < (T.def.traffic || 0); k++) { const off = lanes[k % lanes.length], dir = off > 0 ? 1 : -1, g = new THREE.Group(), paint = pick(PAINT);
    add(G.body, paint, 0, .75, 0, g); add(G.cab, GLASS, 0, 1.35, -.25, g); add(G.axle, TYRE, 0, .35, 1.2, g); add(G.axle, TYRE, 0, .35, -1.2, g);
    for (const x of [-.6, .6]) { add(G.lamp, HEAD, x, .85, 1.91, g); add(G.lamp, TAIL, x, .85, -1.91, g); }
    group.add(g); const s = 70 + (N - 130) * ((Math.floor(k / lanes.length) + (k % lanes.length) * .37) / Math.ceil(T.def.traffic / lanes.length)) % N;
    traffic.push({ g, off, dir, s: s % N, v: 0, top: rnd(8, 12), x: 0, z: 0 }); }
  (T.def.lights || []).forEach((f, k) => { const i = Math.floor(f * N), p = T.at(i, 0), g = new THREE.Group(); g.position.set(p.x, 0, p.z); g.rotation.y = Math.atan2(T.DIR[i].x, T.DIR[i].z); group.add(g);
    for (const x of [-half - 1, half + 1]) add(G.pole, DARK, x, 3, 0, g); add(new THREE.BoxGeometry(half * 2 + 2, .16, .16), DARK, 0, 5.9, 0, g);
    const bulbs = []; for (const x of [-half * .5, half * .5]) { add(new THREE.BoxGeometry(.7, 1.8, .4), DARK, x, 5, 0, g); bulbs.push(['red', 'amber', 'green'].map((c, n) => add(G.bulb, DARK, x, 5.55 - n * .55, -.2, g))); }
    for (let x = -half + .6; x < half; x += 1.3) add(new THREE.BoxGeometry(.65, .02, 2.2), basic('#e8e8e8'), x, .04, 2.6, g);
    add(new THREE.BoxGeometry(half * 2, .02, .35), basic('#ffffff'), 0, .04, -.2, g);
    lights.push({ i, bulbs, t: k * 4.3, state: 'green' });
    const cross = (i + 2) % N;
    for (let n = 0; n < 3 + k % 3; n++) { const m = new THREE.Group(); add(G.torso, pick(COATS), 0, .65, 0, m); add(G.head, SKIN, 0, 1.38, 0, m); group.add(m);
      const from = n % 2 ? half + 2 : -half - 2, p0 = T.at(cross, from); m.position.set(p0.x, 0, p0.z); peds.push({ m, l: lights[k], i: cross, from, off: from, to: -from, speed: rnd(3, 4.6), hop: 0, wait: n * .45, x: p0.x, z: p0.z }); } });

  const redAhead = (s, dir, near, far) => lights.some(l => { const d = dir > 0 ? gap(s, l.i) : gap(l.i, s); return l.state !== 'green' && d > near && d < far; });
  function tick(dt, cars, on) {
    for (const l of lights) { l.t += dt; const k = l.t % 13; const state = k < 7.5 ? 'green' : k < 9 ? 'amber' : 'red'; l.state = state; for (const b of l.bulbs) b.forEach((m, n) => { m.material = ['red', 'amber', 'green'][n] === state ? ON[state] : DARK; }); }
    for (const t of traffic) {
      let stop = redAhead(t.s, t.dir, 3, 13) || traffic.some(o => o !== t && o.off === t.off && (d => d > 0 && d < 9)(t.dir > 0 ? gap(t.s, o.s) : gap(o.s, t.s)));
      t.v += ((stop ? 0 : t.top) - t.v) * Math.min(1, dt * (stop ? 5 : 1.5)); t.s = (t.s + t.dir * t.v * dt / (T.LEN / N) + N) % N;
      const i = Math.floor(t.s), f = t.s - i, a = T.at(i, t.off), b = T.at(i + 1, t.off); t.x = a.x + (b.x - a.x) * f; t.z = a.z + (b.z - a.z) * f;
      t.g.position.set(t.x, 0, t.z); t.g.rotation.y = Math.atan2(T.DIR[i].x, T.DIR[i].z) + (t.dir < 0 ? Math.PI : 0);
      // the car is longer than it is wide, so test two points along it
      const hx = Math.sin(t.g.rotation.y), hz = Math.cos(t.g.rotation.y);
      for (const c of cars) for (const e of [-1, 1]) { const px = t.x + hx * e, pz = t.z + hz * e, dx = c.x - px, dz = c.z - pz, d = Math.hypot(dx, dz); if (d < 2.1 && d > .001) { const push = 2.1 - d; c.x += dx / d * push; c.z += dz / d * push; on.bump(c, t); } }
    }
    for (const p of peds) {
      if (p.l.state === 'red' && p.off === p.from) p.walking = p.l.t % 13 < 10.5;
      if (p.walking) { if (p.wait > 0 && p.off === p.from) p.wait -= dt; else { p.off += Math.sign(p.to - p.from) * p.speed * dt; if (Math.abs(p.off - p.from) >= Math.abs(p.to - p.from)) { p.off = p.from = p.to; p.to = -p.to; p.walking = false; p.wait = rnd(0, 1.2); } } }
      const q = T.at(p.i, p.off); p.hop = Math.max(0, p.hop - dt); p.x = q.x; p.z = q.z; p.m.position.set(q.x, p.hop > 0 ? Math.sin(p.hop / .8 * Math.PI) * 1.6 : p.walking ? Math.abs(Math.sin(p.off * 4)) * .1 : 0, q.z);
      if (p.walking && p.hop <= 0 && Math.abs(p.off) < half) for (const c of cars) if (Math.abs(c.v) > 3 && Math.hypot(c.x - q.x, c.z - q.z) < 2) { p.hop = .8; p.off += p.off > 0 ? 2.2 : -2.2; on.ped(c); break; } // they always jump clear
    }
    for (const c of cars) { if (c.lastI !== undefined) for (const l of lights) if (l.state === 'red' && gap(c.lastI, l.i) < 12 && gap(c.lastI, l.i) > 0 && gap(l.i, c.i) < 12) on.red(c); c.lastI = c.i; }
  }
  const dispose = () => { scene.remove(group); group.traverse(o => { if (o.geometry && !Object.values(G).includes(o.geometry)) o.geometry.dispose(); }); };
  return { traffic, lights, peds, tick, dispose, redAhead };
}
