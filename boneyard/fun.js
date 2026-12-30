// The extras that keep a session going: a way out when you're stuck, a horn, golden dog treats to find,
// races and shark tag between players, and a party at the bonfire once the family has done enough.
import * as THREE from 'three';
import { add, standee, fitted } from './tracks.js';
import { career, pay, shared, saveCareer } from './extras.js';
import { rumble } from './rides.js';

export const PARTY = 5, TREATS = 20;
const NAME = c => c[0].toUpperCase() + c.slice(1);
const CHEERS = ['danni', 'dylan', 'imogen', 'jamie', 'leanne', 'ross', 'stef', 'tawni'];

export function makeFun({ scene, P, EDGES, HALF, height, inWater, cars, note, blip, audio, shark, falcon, hold }) {
  // ---------------- back on the road ----------------
  function unstick(c) {
    if (c.unstuck > 0 || c.shop || c.duel || c.remember > 0 || c.jam > 0) return;
    let best; for (const e of EDGES) e.pts.forEach((p, i) => { const d = (p.x - c.x) ** 2 + (p.z - c.z) ** 2; if (!best || d < best.d) best = { d, e, i }; });
    const { e, i } = best, p = e.pts[i], a = e.pts[Math.max(0, i - 1)], b = e.pts[Math.min(e.pts.length - 1, i + 1)];
    let head = Math.atan2(b.x - a.x, b.z - a.z); if (Math.cos(head - c.head) < 0) head += Math.PI;
    Object.assign(c, { x: p.x, z: p.z, head, camHead: head, v: 0, stun: 0, unstuck: 4 }); note(c, 'BACK ON THE ROAD', 1.5); blip(520, .12);
  }

  // ---------------- the horn: every press is the next noise you have ----------------
  const clips = new Map();
  function play(path) { const AC = audio(); if (!AC || AC.state !== 'running') return;
    if (!clips.has(path)) clips.set(path, fetch('../casino-vr/vo/' + path + '.mp3').then(r => r.arrayBuffer()).then(a => AC.decodeAudioData(a)).catch(() => null));
    clips.get(path).then(b => { if (!b) return; const s = AC.createBufferSource(); s.buffer = b; s.connect(AC.destination); s.start(); }); }
  const HORNS = [
    { name: 'BEEP BEEP!', need: 0, go: () => { for (const f of [392, 494]) blip(f, .45, 'square', .08); } },
    { name: 'WOOF!', need: 0, go: () => play('bark' + (1 + Math.floor(Math.random() * 3))) },
    { name: 'SHARK BARK!', need: 0, go: () => shark.bark() },
    { name: 'FALCON ROAR!', need: 5, go: () => falcon.roar() },
    { name: 'CHEER!', need: 10, go: c => play('cheer_' + (CHEERS.includes(c.c) ? c.c : 'stef')) },
  ];
  function honk(c) { if (c.honked > 0) return; const mine = HORNS.filter(h => shared().treats.length >= h.need), h = mine[(c.horn || 0) % mine.length];
    c.horn = (c.horn || 0) + 1; c.honked = .6; h.go(c); note(c, h.name, 1); }

  // ---------------- golden dog treats, tucked along the shoulders all over the map ----------------
  const spots = [];
  { const all = []; for (const e of EDGES) e.pts.forEach((p, i) => { if (i < 4 || i > e.pts.length - 5) return; all.push({ p, q: e.pts[i + 1] }); });
    const every = all.length / TREATS;
    for (let n = 0; n < TREATS; n++) for (let k = 0; k < every; k++) { const { p, q } = all[Math.floor(n * every + (every / 2 + k) % every)], d = Math.hypot(q.x - p.x, q.z - p.z) || 1, side = n % 2 ? 1 : -1,
      x = p.x - (q.z - p.z) / d * side * (HALF + .8), z = p.z + (q.x - p.x) / d * side * (HALF + .8);
      if (inWater(x, z) || Object.values(P).some(s => Math.hypot(s.x - x, s.z - z) < 24)) continue; spots.push({ x, z }); break; } }
  const gold = new THREE.MeshBasicMaterial({ color: '#ffd54a' });
  for (const s of spots) { const m = new THREE.Group(); add(new THREE.CylinderGeometry(.22, .22, 1.3, 8), gold, 0, 0, 0, m).rotation.z = Math.PI / 2;
    for (const x of [-.7, .7]) for (const y of [-.2, .2]) add(new THREE.SphereGeometry(.28, 8, 6), gold, x, y, 0, m);
    m.position.set(s.x, height(s.x, s.z) + 1.2, s.z); scene.add(m); s.m = m; }
  function sniff(c) { const got = shared().treats;
    spots.forEach((s, n) => { if (got.includes(n) || Math.hypot(c.x - s.x, c.z - s.z) > 3.2) return; got.push(n); pay(c.c, 50); c.earned += 50; blip(880, .15); blip(1320, .3); rumble(c.pl, .4, 200);
      const horn = HORNS.find(h => h.need === got.length);
      let extra = horn ? '  NEW HORN: ' + horn.name : '';
      if (got.length === spots.length) { for (const o of cars()) { pay(o.c, 1000); o.earned += 1000; } extra = '  ALL FOUND! Everyone +$1000'; boom(c.x, c.z, 8); }
      note(c, 'GOLDEN TREAT ' + got.length + '/' + spots.length + '  +$50' + extra, horn ? 4 : 2.5); }); }

  // ---------------- fireworks ----------------
  const SPARKS = [];
  const dot = document.createElement('canvas'); dot.width = dot.height = 32; { const g = dot.getContext('2d'); g.fillStyle = '#fff'; g.beginPath(); g.arc(16, 16, 15, 0, 7); g.fill(); }
  const round = new THREE.CanvasTexture(dot);
  function boom(x, z, n = 1) { for (let k = 0; k < n; k++) { const col = ['#ff4040', '#ffd54a', '#40c8ff', '#8fe07a', '#ff6ad0'][Math.floor(Math.random() * 5)], g = new THREE.BufferGeometry(), v = [], pos = new Float32Array(90 * 3);
    for (let i = 0; i < 90; i++) { const a = Math.random() * 7, u = Math.random() * 2 - 1, r = Math.sqrt(1 - u * u); v.push([Math.cos(a) * r, u, Math.sin(a) * r]); }
    g.setAttribute('position', new THREE.BufferAttribute(pos, 3)); const m = new THREE.Points(g, new THREE.PointsMaterial({ color: col, map: round, size: .8, fog: false, transparent: true, depthWrite: false })); m.frustumCulled = false;
    m.position.set(x + Math.random() * 24 - 12, height(x, z) + 9 + Math.random() * 6, z + Math.random() * 24 - 12); m.visible = false; scene.add(m); SPARKS.push({ m, v, t: -k * .45 }); } }
  function sparkTick(dt) { for (let i = SPARKS.length - 1; i >= 0; i--) { const q = SPARKS[i], was = q.t; q.t += dt; if (q.t < 0) continue; if (was < 0 || (was === 0 && q.t > 0)) { q.m.visible = true; blip(120 + Math.random() * 90, .35, 'sawtooth', .09); }
    const a = q.m.geometry.attributes.position, r = 9 * (1 - (1 - Math.min(1, q.t / 1.2)) ** 2); q.v.forEach((d, j) => a.setXYZ(j, d[0] * r, d[1] * r - q.t * q.t * 1.4, d[2] * r)); a.needsUpdate = true; q.m.material.opacity = Math.max(0, 1 - q.t / 1.8);
    if (q.t > 1.8) { scene.remove(q.m); q.m.geometry.dispose(); q.m.material.dispose(); SPARKS.splice(i, 1); } } }

  // ---------------- the party: enough good deeds and everyone meets at the fire ----------------
  let due = shared().meter >= PARTY, show = 0;
  function cheer() { const s = shared(); if (due || show > 0) return; s.meter++; saveCareer();
    if (s.meter >= PARTY) { due = true; for (const c of cars()) note(c, 'PARTY TIME! EVERYONE TO THE BONEYARD', 5); blip(660, .2); blip(880, .4); } }
  function partyTick(dt) {
    const fire = P.boneyard;
    if (show > 0) { show -= dt; if (Math.random() < dt * 2.5) boom(fire.x, fire.z); return; }
    const all = cars(); if (!due || vs || hold() || !all.length || !all.every(c => Math.hypot(c.x - fire.x, c.z - fire.z) < 18)) return;
    due = false; show = 14; shared().meter = 0; saveCareer(); boom(fire.x, fire.z, 8); falcon.fly(all[0]);
    for (const t of [0, .4, .8, 1.4, 2.2]) shark.bark(t);
    for (const c of all) { pay(c.c, 500); c.earned += 500; note(c, "THE GANG'S ALL HERE!  +$500", 8); rumble(c.pl, .8, 900); } }

  // ---------------- player against player ----------------
  let vs = null;
  const release = c => { c.shop = null; c.jam = 0; c.remember = 0; };
  // line everyone up on the road behind whoever called it
  function lineUp(boss) { unstick(Object.assign(boss, { unstuck: 0, shop: null, duel: null, jam: 0, remember: 0 })); const fx = Math.sin(boss.head), fz = Math.cos(boss.head);
    cars().filter(c => c !== boss).forEach((c, k) => { release(c); if (c.duel) return; const back = 5 * (k + 1); Object.assign(c, { x: boss.x - fx * back, z: boss.z - fz * back, head: boss.head, camHead: boss.head, v: 0 }); }); }
  function race(boss) { if (vs) return;
    const far = Object.values(P).map(p => ({ p, d: Math.hypot(p.x - boss.x, p.z - boss.z) })).filter(o => o.d > 200).sort((a, b) => a.d - b.d).slice(0, 5);
    const to = far[Math.floor(Math.random() * far.length)];
    lineUp(boss); vs = { kind: 'race', to: to.p, count: 3.5, left: Math.round(to.d / 13 + 25) };
    for (const c of cars()) note(c, 'RACE TO ' + to.p.name.toUpperCase() + '!', 2); }
  function tag(boss) { if (vs) return; if (cars().length < 2) return note(boss, 'SHARK TAG needs 2 players or more', 3);
    lineUp(boss); const it = cars()[Math.floor(Math.random() * cars().length)];
    vs = { kind: 'tag', count: 3.5, left: 90, it: null, safe: 0, time: new Map(cars().map(c => [c, 0])) }; become(it); }
  function become(c) { if (vs.fin) vs.fin.removeFromParent(); vs.it = c; vs.safe = 2.5; vs.fin = standee('shark', 2.4, c.g); vs.fin.position.set(0, 3, -1.2); shark.bark(); note(c, "YOU'RE THE SHARK! Catch somebody", 2.5); rumble(c.pl, 1, 400); }
  function end(winner, why, cash) { if (vs.fin) vs.fin.removeFromParent(); vs = null;
    for (const c of cars()) note(c, why, 5);
    if (winner) { pay(winner.c, cash); winner.earned += cash; const k = career(winner.c); k.wins = (k.wins || 0) + 1; saveCareer(); boom(winner.x, winner.z, 4); blip(880, .5); cheer(); } }
  function versusTick(dt) { if (!vs) return;
    if (vs.fin) fitted(vs.fin);
    if (vs.count > 0) { const was = Math.ceil(vs.count - .5); vs.count -= dt; const now = Math.ceil(vs.count - .5); for (const c of cars()) { c.v = 0; c.stun = Math.max(c.stun, .05); if (now !== was) note(c, now > 0 ? String(now) : 'GO!', 1); } if (now !== was) blip(now > 0 ? 440 : 880, .2); return; }
    vs.left -= dt;
    if (vs.kind === 'race') { const w = cars().find(c => Math.hypot(c.x - vs.to.x, c.z - vs.to.z) < 8);
      if (w) return end(w, NAME(w.c) + ' WINS THE RACE!  +$200', 200);
      if (vs.left <= 0) return end(null, 'RACE OVER: nobody made it'); return; }
    vs.safe = Math.max(0, vs.safe - dt); vs.time.set(vs.it, vs.time.get(vs.it) + dt);
    if (!vs.safe) { const hit = cars().find(c => c !== vs.it && Math.hypot(c.x - vs.it.x, c.z - vs.it.z) < 3.4); if (hit) become(hit); }
    if (vs.left <= 0) { const w = [...vs.time].sort((a, b) => a[1] - b[1])[0][0]; end(w, NAME(w.c) + ' was the shark the least and WINS!  +$300', 300); } }

  let clock = 0;
  return {
    unstick, honk, cheer, race, tag, boom, sparks: sparkTick,
    get versus() { return vs; }, get due() { return due; }, spots,
    tick(dt) { clock += dt;
      for (const c of cars()) { c.unstuck = Math.max(0, (c.unstuck || 0) - dt); c.honked = Math.max(0, (c.honked || 0) - dt); sniff(c); }
      versusTick(dt); partyTick(dt); sparkTick(dt);
      const got = shared().treats; spots.forEach((s, n) => { s.m.visible = !got.includes(n); s.m.rotation.y = clock * 2.5; }); },
    // where the arrow should point instead, if anywhere
    target(c) { if (vs && vs.kind === 'race') return vs.to; if (vs && vs.kind === 'tag') { const o = c === vs.it ? cars().filter(o => o !== c).sort((a, b) => Math.hypot(a.x - c.x, a.z - c.z) - Math.hypot(b.x - c.x, b.z - c.z))[0] : vs.it; return o && { x: o.x, z: o.z, name: c === vs.it ? 'Catch ' + NAME(o.c) : 'The shark!' }; }
      return due && !c.job ? { ...P.boneyard, name: 'PARTY! Boneyard' } : null; },
    // the text list at the top left while a game is on
    list(c) { if (!vs) return null; const secs = Math.ceil(vs.left) + ' seconds';
      if (vs.kind === 'race') return `<div><b>Race to ${vs.to.name}</b></div><div>${secs}</div>`;
      return `<div><b>Shark tag</b> · ${secs}</div>` + cars().map(o => `<div>${o === vs.it ? '🦈 ' : ''}${NAME(o.c)}: ${Math.floor(vs.time.get(o) || 0)}s as shark</div>`).join(''); },
    meter: () => `🎉 ${Math.min(shared().meter, PARTY)}/${PARTY}  🦴 ${shared().treats.length}/${spots.length}`,
    dots(g, X, Z, u) { const got = shared().treats; g.fillStyle = '#ffd54a'; g.strokeStyle = '#000'; g.lineWidth = 2 * u; spots.forEach((s, n) => { if (got.includes(n)) return; g.beginPath(); g.arc(X(s.x), Z(s.z), 6 * u, 0, 7); g.fill(); g.stroke(); }); },
    reset() { if (vs && vs.fin) vs.fin.removeFromParent(); vs = null; show = 0; for (const q of SPARKS) scene.remove(q.m); SPARKS.length = 0; },
  };
}
