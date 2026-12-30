// The townspeople. They stroll about, jump clear of cars, and on foot you can chat to them, give them a
// shove with the Force or cross lightsabers. Cartoon rules: they bounce, get up and complain.
import * as THREE from 'three';
import { add, canvas } from './tracks.js';
import { rumble } from './rides.js';
import { pay } from './extras.js';

const pick = a => a[Math.floor(Math.random() * a.length)];
const TOWNS = [['village', 9], ['timmys', 5], ['buffys', 4], ['castle', 3], ['megamart', 9], ['barn', 5], ['victoria', 12], ['duncan', 9], ['millbay', 5], ['jordan', 6], ['banners', 3], ['artfarm', 3]];
const SAYS = ['Lovely night for it.', 'Heard there is a bonfire at the Boneyard!', 'Is that your truck? Nice.', 'I saw something HUGE in Cowichan Lake.', 'Constable Sutherland gave me a ticket for singing.', 'May the Force be with you, bud.', 'Timmy\'s line is out the door again.', 'They say there is a drive-in hidden in the woods...', 'A shark asked me for directions. True story.', 'You are not the droids I was looking for.', 'Somebody hides up the end of the logging road, you know.', 'Jeff has the best hot tub on the island.', 'Up, up, down, down... ever tried that on your map?', 'Watch out for potholes.'];
const OW = ['WHOAAA!', 'HEY! Not cool!', 'My coffee!', 'I can see my house from here!', 'Again! Again!', 'Right, that is going on the community page.'];
const WOW = ['Is that REAL?!', 'Ooh, shiny.', 'Careful where you wave that!', 'Can I hold it? No? Okay.'];
const BLADES = ['#3aa8ff', '#5dff6a', '#c060ff', '#ffe04a'];

// a few dozen looks, drawn rather than photographed
function look() { const skin = pick(['#e8b894', '#c98c64', '#8a5a3c', '#f0c8a8']), shirt = pick(['#a8262a', '#2a5a8a', '#3f6a4a', '#d8a020', '#6a3a8a', '#e86a9a', '#33363e', '#e8e4d8']), legs = pick(['#2c3e57', '#3a3a3a', '#6a5a40']), hair = pick(['#2a1a10', '#8a5a20', '#d8c070', '#b8321a', '#d8d8d8']), hat = Math.random() < .4 && pick(['#e0701a', '#1f5a5a', '#8a1a1a', '#222a44']), long = Math.random() < .45;
  return canvas(128, 256, c => { const r = (col, x, y, w, h) => { c.fillStyle = col; c.fillRect(x, y, w, h); }, dot = (col, x, y, rad) => { c.fillStyle = col; c.beginPath(); c.arc(x, y, rad, 0, 7); c.fill(); };
    r(legs, 42, 158, 19, 80); r(legs, 67, 158, 19, 80); r('#1c1412', 36, 234, 27, 16); r('#1c1412', 65, 234, 27, 16); if (long) { dot(hair, 40, 70, 18); dot(hair, 88, 70, 18); r(hair, 30, 50, 68, 26); }
    r(shirt, 34, 80, 60, 82); r(shirt, 18, 84, 18, 62); r(shirt, 92, 84, 18, 62); dot(skin, 27, 150, 10); dot(skin, 101, 150, 10); r(skin, 56, 70, 16, 14); dot(skin, 64, 50, 27); dot('#222', 55, 48, 3.5); dot('#222', 73, 48, 3.5); r('#7a2a20', 56, 62, 16, 4);
    dot(hair, 64, 29, 20); r(hair, 40, 26, 48, 9); if (hat) { dot(hat, 64, 26, 24); r(hat, 36, 28, 56, 8); } }); }

export function makeFolk({ scene, P, EDGES, HALF, height, inWater, roadDist, RINGS, TRAFFIC, COPS, cars, note, blip, audio, addStar }) {
  const PEOPLE = [], RIPPLES = [];
  const mats = Array.from({ length: 28 }, () => new THREE.MeshBasicMaterial({ map: look(), alphaTest: .5, side: THREE.DoubleSide }));
  const spare = EDGES.flatMap(e => e.pts.map((p, i) => ({ p, q: e.pts[i + 1] || e.pts[i - 1] })));
  for (const [id, n] of TOWNS) { const near = spare.filter(o => Math.hypot(o.p.x - P[id].x, o.p.z - P[id].z) < 70);
    for (let k = 0, tries = 0; k < n && tries < 200 && near.length; tries++) { const { p, q } = pick(near), d = Math.hypot(q.x - p.x, q.z - p.z) || 1, side = Math.random() < .5 ? -1 : 1, off = HALF + 1.5 + Math.random() * 4,
      x = p.x - (q.z - p.z) / d * side * off, z = p.z + (q.x - p.x) / d * side * off;
      if (inWater(x, z) || roadDist(x, z) < HALF + 1 || Math.hypot(x - P[id].x, z - P[id].z) < 8) continue; k++;
      const holder = new THREE.Group(); holder.position.set(x, height(x, z), z); scene.add(holder);
      const m = new THREE.Mesh(new THREE.PlaneGeometry(1, 1), mats[PEOPLE.length % mats.length]), h = 1.7 + Math.random() * .3; m.scale.set(h * .5, h, 1); m.position.y = h / 2; m.userData = { h, face: holder }; holder.add(m); RINGS.push(m);
      PEOPLE.push({ holder, m, h, hx: x, hz: z, x, z, tx: x, tz: z, wait: Math.random() * 4, fly: null, dizzy: 0, spar: null }); } }

  // ---------------- noises ----------------
  function swoosh(from, to, len, vol, type = 'sawtooth') { const AC = audio(); if (!AC || AC.state !== 'running') return; const o = AC.createOscillator(), g = AC.createGain(), now = AC.currentTime; o.type = type; o.frequency.setValueAtTime(from, now); o.frequency.exponentialRampToValueAtTime(to, now + len); g.gain.setValueAtTime(vol, now); g.gain.exponentialRampToValueAtTime(.001, now + len); o.connect(g); g.connect(AC.destination); o.start(); o.stop(now + len); }

  // ---------------- lightsabers ----------------
  function blade(colour) { const g = new THREE.Group(), core = new THREE.MeshBasicMaterial({ color: '#ffffff' }), glow = new THREE.MeshBasicMaterial({ color: colour, transparent: true, opacity: .55, depthWrite: false });
    add(new THREE.CylinderGeometry(.045, .045, 1.25, 8), core, 0, .85, 0, g); add(new THREE.CylinderGeometry(.12, .12, 1.35, 10), glow, 0, .87, 0, g); add(new THREE.CylinderGeometry(.06, .06, .3, 8), new THREE.MeshBasicMaterial({ color: '#8a8d92' }), 0, .08, 0, g); return g; }

  const heading = (from, to) => Math.atan2(to.x - from.x, to.z - from.z);
  const off = (a, b) => Math.abs(Math.atan2(Math.sin(a - b), Math.cos(a - b)));
  const closest = (c, r) => { let best = null; for (const f of PEOPLE) { if (f.fly) continue; const d = Math.hypot(f.x - c.x, f.z - c.z); if (d < r && (!best || d < best.d)) best = { d, f }; } return best && best.f; };
  function fling(f, from, power) { const a = heading(from, f); f.fly = { t: 0, vx: Math.sin(a) * power, vz: Math.cos(a) * power, spin: (Math.random() < .5 ? -1 : 1) * 9 }; endSpar(f); }

  // ---------------- what a walker can do ----------------
  function force(c) { if (c.forced > 0) return; c.forced = 1.2; swoosh(90, 520, .45, .16, 'sine'); swoosh(60, 200, .5, .1); rumble(c.pl, .7, 260);
    const ring = add(new THREE.RingGeometry(.8, 1.1, 32), new THREE.MeshBasicMaterial({ color: '#8fd0ff', side: THREE.DoubleSide, transparent: true }), c.x + Math.sin(c.head) * 1.5, height(c.x, c.z) + 1, c.z + Math.cos(c.head) * 1.5, scene); ring.rotation.y = c.head; RIPPLES.push({ ring, t: 0, head: c.head });
    let hit = 0;
    for (const f of PEOPLE) { const d = Math.hypot(f.x - c.x, f.z - c.z); if (!f.fly && d < 10 && (d < 2 || off(heading(c, f), c.head) < .8)) { fling(f, c, 13 - d * .5); hit++; } }
    for (const t of TRAFFIC) { const d = Math.hypot(t.x - c.x, t.z - c.z); if (d < 14 && off(heading(c, t), c.head) < .6) { t.stun = 3; hit++; note(c, 'You stopped that car with your MIND', 2); } }
    if (!hit) return note(c, 'FORCE PUSH!', 1);
    note(c, 'FORCE PUSH!  ' + pick(OW), 2); c.mischief = (c.mischief || 0) + 1;
    if (COPS.some(k => Math.hypot(k.x - c.x, k.z - c.z) < 40)) addStar(c, 'THE RCMP SAW THAT!'); else if (c.mischief % 4 === 0) addStar(c, 'SOMEBODY CALLED THE COPS!'); }
  function endSpar(f) { if (!f.spar) return; f.spar.red.removeFromParent(); f.spar = null; }
  function saber(c) {
    if (!c.saber) { c.saber = blade(BLADES[c.pl.n % 4]); c.g.add(c.saber); c.saber.visible = false; }
    if (!c.saber.visible) { c.saber.visible = true; swoosh(60, 260, .5, .14); note(c, 'LIGHTSABER ON', 1.2); return; }
    if (c.swing > 0) return; c.swing = .35; swoosh(300, 90, .25, .14); rumble(c.pl, .25, 90);
    const f = closest(c, 3.6); if (!f) return;
    if (!f.spar) { if (Math.random() < .5) { f.spar = { left: 3, time: 6, red: blade('#ff3040'), by: c }; f.spar.red.position.set(.4, .8, .1); f.holder.add(f.spar.red); note(c, '"A Jedi! En garde!"  Swing 3 more times', 2.5); } else note(c, '"' + pick(WOW) + '"', 2); return; }
    swoosh(900, 200, .15, .12, 'square'); f.spar.red.rotation.z = (Math.random() - .5) * 2;
    if (--f.spar.left > 0) return note(c, 'CLASH!  ' + f.spar.left + ' more', 1);
    pay(c.c, 30); c.earned += 30; note(c, '"You fought well, young one."  +$30', 3); blip(660, .15); blip(990, .3); fling(f, c, 5); }

  // every frame, for one player: chatting takes the ○ press before the job code sees it
  function play(c, dt, i, was) {
    c.forced = Math.max(0, (c.forced || 0) - dt); c.swing = Math.max(0, (c.swing || 0) - dt);
    if (c.foot && !(c.stun > 0)) { if (i.force && !was.force) force(c); if (i.saber && !was.saber) saber(c);
      if (c.ok && !c.offer) { const f = closest(c, 3.5); if (f) { c.ok = false; f.wait = 4; note(c, '"' + pick(SAYS) + '"', 3.5); blip(520, .1); } } }
    if (c.saber) { c.saber.visible = c.saber.visible && c.foot; const k = c.swing / .35; c.saber.position.set(.36, .72, .15); c.saber.rotation.set(.25 + k * 1.6, 0, -.35 + k * 1.1); } }

  function tick(dt) {
    const all = cars();
    for (const f of PEOPLE) {
      f.holder.visible = all.some(c => Math.abs(c.x - f.x) < 220 && Math.abs(c.z - f.z) < 220); if (!f.holder.visible && !f.fly) continue;
      if (f.fly) { const q = f.fly; q.t += dt; f.x += q.vx * dt; f.z += q.vz * dt; const up = Math.max(0, q.t * 8 - q.t * q.t * 7); f.m.rotation.z += q.spin * dt; f.m.position.y = f.h / 2 + up;
        if (q.t > 1.15) { f.fly = null; f.dizzy = 1.8; if (inWater(f.x, f.z)) { f.x = f.hx; f.z = f.hz; } f.m.rotation.z = 1.45; f.m.position.y = f.h / 4; blip(130, .15, 'square', .1); } }
      else if (f.dizzy > 0) { f.dizzy -= dt; if (f.dizzy <= 0) { f.m.rotation.z = 0; f.m.position.y = f.h / 2; f.tx = f.hx; f.tz = f.hz; f.wait = 0; } }
      else if (f.spar) { f.spar.time -= dt; if (f.spar.time <= 0 || Math.hypot(f.spar.by.x - f.x, f.spar.by.z - f.z) > 6 || !f.spar.by.foot) endSpar(f); }
      else { const car = all.find(c => !c.foot && Math.abs(c.v) > 5 && Math.hypot(c.x - f.x, c.z - f.z) < 4);
        if (car) { fling(f, car, 7); note(car, '"HEY! WATCH IT!"', 1.5); rumble(car.pl, .4, 150); continue; }
        if ((f.wait -= dt) <= 0) { const d = Math.hypot(f.tx - f.x, f.tz - f.z); if (d < .3) { f.wait = 1 + Math.random() * 4; const a = Math.random() * 7, r = 2 + Math.random() * 5, x = f.hx + Math.cos(a) * r, z = f.hz + Math.sin(a) * r; if (!inWater(x, z) && roadDist(x, z) > HALF + .5) { f.tx = x; f.tz = z; } f.m.position.y = f.h / 2; }
          else { f.x += (f.tx - f.x) / d * dt * 1.6; f.z += (f.tz - f.z) / d * dt * 1.6; f.m.position.y = f.h / 2 + Math.abs(Math.sin(d * 5)) * .1; } } }
      f.holder.position.set(f.x, height(f.x, f.z), f.z); }
    for (let i = RIPPLES.length - 1; i >= 0; i--) { const q = RIPPLES[i]; q.t += dt; q.ring.position.x += Math.sin(q.head) * 18 * dt; q.ring.position.z += Math.cos(q.head) * 18 * dt; q.ring.scale.setScalar(1 + q.t * 8); q.ring.material.opacity = Math.max(0, 1 - q.t * 2); if (q.t > .5) { scene.remove(q.ring); RIPPLES.splice(i, 1); } } }

  return { play, tick, closest, PEOPLE };
}
