// Five hidden things to stumble on. No map dots and no hints on screen: the kids get to find them.
import * as THREE from 'three';
import { lam, add, canvas, standee } from './tracks.js';
import { pay, shared, saveCareer } from './extras.js';
import { rumble } from './rides.js';

export const EGGS = 5;
const CODE = 'uuddlrlr'; // on the big map, with the d-pad or arrow keys
const CREW = ['stef', 'dylan', 'ross', 'joe', 'leanne', 'ryan', 'kaylee'];
const LINES = ["You found my secret spot, innit!", "Don't tell Dylan where I hide the crisps, innit.", "Lovely and quiet up here, innit? Well, it WAS.", "If the Jedi ask, you never saw me, innit."];

// where the hidden things go, worked out before the forest is planted so it can leave room
export function eggSpots({ at, EDGES, roadDist, inWater }) {
  // somewhere dry, roughly this far from the road, near a map point
  function off(px, pz, far) { const p = at([px, pz]); let best;
    for (let k = 0; k < 48; k++) { const a = k / 48 * Math.PI * 2; for (const d of [far, far + 8, far + 16]) { const x = p.x + Math.cos(a) * d, z = p.z + Math.sin(a) * d, room = Math.min(roadDist(x, z), far); if (inWater(x, z)) continue; if (!best || room > best.room) best = { room, x, z }; } }
    return best; }
  return { driveIn: off(1010, 570, 30), leanne: off(1259, 100, 14) };
}

export function makeEggs({ scene, P, height, spots, inWater, cars, note, blip, audio, shark, boom, refit, sign, fire }) {
  const found = () => shared().eggs || (shared().eggs = []);
  function find(id, c, text) { const got = found(); if (got.includes(id)) return; got.push(id);
    for (const o of cars()) { pay(o.c, 100); o.earned += 100; }
    let extra = ''; if (got.length === EGGS) { for (const o of cars()) { pay(o.c, 1000); o.earned += 1000; } extra = '  ALL OF THEM! +$1000'; boom(c.x, c.z, 8); }
    saveCareer(); blip(523, .15); blip(784, .25); blip(1046, .4);
    for (const o of cars()) { note(o, 'EASTER EGG ' + got.length + '/' + EGGS + ': ' + text + '  +$100' + extra, 5); rumble(o.pl, .6, 300); } }
  const near = (c, s, r) => Math.hypot(c.x - s.x, c.z - s.z) < r;
  // a spot written in Jeff's own yard: x to the side, z toward the road
  const villa = (lx, lz) => { const l = P.cowichan.lot, p = P.cowichan, a = Math.atan2(p.x - l.x, p.z - l.z); return { x: l.x + lx * Math.cos(a) + lz * Math.sin(a), z: l.z - lx * Math.sin(a) + lz * Math.cos(a) }; };

  // ---------------- 1. the secret code: everyone drives a rubber duck ----------------
  let typed = '', ducks = false;
  function code(k, c) { typed = (typed + k).slice(-CODE.length); if (typed !== CODE) return false; typed = ''; ducks = !ducks;
    if (ducks) { find('ducks', c, 'RUBBER DUCK MODE!'); for (const o of cars()) note(o, 'QUACK! RUBBER DUCK MODE', 3); } else for (const o of cars()) note(o, 'Ducks away.', 2);
    for (let i = 0; i < 3; i++) blip(300 - i * 40, .12 + i * .05, 'square', .12); return true; }
  const yellow = lam('#ffd21a', { emissive: '#4a3800' }), orange = lam('#ff7a10'), black = lam('#141414');
  function duck(c) { const body = c.body; body.userData.duck = true; for (const m of body.children) if (m !== c.who) m.visible = false;
    const ball = (r, m, x, y, z, sx = 1, sy = 1, sz = 1) => { const b = add(new THREE.SphereGeometry(r, 18, 14), m, x, y, z, body); b.scale.set(sx, sy, sz); return b; };
    ball(1.3, yellow, 0, .9, -.2, 1, .72, 1.35); ball(.75, yellow, 0, 2, 1.15); ball(.34, orange, 0, 1.85, 1.9, 1.2, .45, 1.1); ball(.45, yellow, 0, 1.4, -1.9, .8, .8, 1.3);
    for (const x of [-.34, .34]) ball(.12, black, x, 2.25, 1.75); for (const x of [-1.2, 1.2]) ball(.6, yellow, x, 1.1, -.35, .35, .65, 1.5);
    c.who.position.set(0, 2.3, -.75); }

  // ---------------- 2. the drive-in, playing bits of the movie ----------------
  const d = spots.driveIn, screen = new THREE.Group(); screen.position.set(d.x, height(d.x, d.z), d.z);
  { let best; for (let k = 0; k < 2000; k++) { const a = k / 2000 * 6.283, x = d.x + Math.cos(a) * 30, z = d.z + Math.sin(a) * 30; if (!best || Math.hypot(x - P.boneyard.x, z - P.boneyard.z) < best.d) best = { a, d: Math.hypot(x - P.boneyard.x, z - P.boneyard.z) }; }
    screen.rotation.y = Math.atan2(Math.cos(best.a), Math.sin(best.a)); }
  scene.add(screen);
  const idle = canvas(640, 360, g => { g.fillStyle = '#e8e4d8'; g.fillRect(0, 0, 640, 360); g.fillStyle = '#10182c'; g.textAlign = 'center'; g.font = '900 56px system-ui'; g.fillText('PHANTOM DISTURBANCE', 320, 170, 600); g.font = '700 34px system-ui'; g.fillText('pull up and watch', 320, 230); });
  const face = new THREE.Mesh(new THREE.PlaneGeometry(14, 7.9), new THREE.MeshBasicMaterial({ map: idle, side: THREE.DoubleSide, fog: false })); face.position.y = 6.2; screen.add(face);
  for (const x of [-6.5, 6.5]) add(new THREE.BoxGeometry(.4, 2.6, .4), lam('#5a3b24'), x, 1.3, -.2, screen);
  sign(screen, 'BONEYARD DRIVE-IN', '#2a2018', '#ffd54a', 10, 0, 11.6, 0);
  const CLIPS = ['../casino-vr/video/casino.mp4', '../casino-vr/video/london.mp4'];
  let video = null, film = null, reel = 0, rolling = false;
  function roll() { if (!video) { video = document.createElement('video'); video.playsInline = true; video.src = CLIPS[0]; video.addEventListener('ended', () => { video.src = CLIPS[++reel % CLIPS.length]; video.play().catch(() => {}); }); film = new THREE.VideoTexture(video); film.colorSpace = THREE.SRGBColorSpace; }
    face.material.map = film; face.material.needsUpdate = true; video.play().catch(() => { video.muted = true; video.play().catch(() => {}); }); rolling = true; }
  function hush() { if (video) video.pause(); face.material.map = idle; face.material.needsUpdate = true; rolling = false; }
  function driveInTick() { let close = 1e9, who = null; for (const c of cars()) { const q = Math.hypot(c.x - d.x, c.z - d.z); if (q < close) { close = q; who = c; } }
    if (close < 34) { if (!rolling) roll(); video.volume = Math.max(.1, Math.min(1, 1.3 - close / 34)); if (close < 24) find('drivein', who, 'THE SECRET DRIVE-IN!'); }
    else if (rolling && close > 46) hush(); }

  // ---------------- 3. something big in Cowichan Lake ----------------
  const beach = villa(-8, -9);
  let deep = villa(-6, -26); for (let z = -24; !inWater(deep.x, deep.z) && z > -60; z -= 3) deep = villa(-6, z);
  let lurk = 0, breach = null, rest = 0;
  function lakeTick(dt) { rest -= dt;
    if (breach) { breach.t += dt; const u = breach.t / 2.6, s = breach.s; s.m.position.y = s.m.userData.h / 2 - 9 + Math.sin(Math.min(1, u) * Math.PI) * 11; if (u >= 1) { shark.drop(s); breach = null; } return; }
    const c = cars().find(c => near(c, beach, 9) && Math.abs(c.v) < 1); lurk = c ? lurk + dt : 0;
    if (lurk < 3 || rest > 0) return; lurk = 0; rest = 30; breach = { t: 0, s: shark.stand(deep.x, deep.z, 9) }; breach.s.holder.position.y = 0; for (const t of [0, .5, 1.1]) shark.bark(t); find('lake', c, 'THE COWICHAN LAKE MONSTER!'); note(c, 'SOMETHING BIG IN THE LAKE!', 3); }

  // ---------------- 4. everybody in the hot tub ----------------
  const tub = villa(5, 2.8); let soak = 0, party = null;
  function tubTick(dt) {
    if (party) { party.t -= dt; party.who.forEach((s, n) => s.m.position.y = 1.55 + Math.sin(party.t * 4 + n * 1.7) * .09); if (party.t <= 0) { for (const s of party.who) shark.drop(s); party = null; soak = -20; } return; }
    const all = cars(), ready = all.length && all.every(c => c.foot && near(c, tub, 15)); soak = ready ? soak + dt : Math.min(0, soak + dt);
    if (soak < 2) return;
    party = { t: 18, who: CREW.map((name, n) => { const a = n / CREW.length * 6.283, s = shark.stand(tub.x + Math.cos(a) * .8, tub.z + Math.sin(a) * .8, 1.7, name); s.holder.position.y = height(tub.x, tub.z); return s; }) };
    find('tub', all[0], 'HOT TUB PARTY AT THE VILLA!'); for (const c of all) note(c, 'Jeff: "Sure, everybody in. Mind the steam!"', 5); }

  // ---------------- 5. Leanne's hiding place, at the very end of the logging road ----------------
  const l = spots.leanne; fire(l.x + 2.4, l.z + 1, .5); shark.stand(l.x, l.z, 2.4, 'leanne'); let line = 0, chat = 0;
  function leanneTick(dt) { chat -= dt; const c = cars().find(c => near(c, l, 7)); if (!c || chat > 0) return; chat = 12; find('leanne', c, "LEANNE'S SECRET SPOT!"); note(c, 'Leanne: "' + LINES[line++ % LINES.length] + '"', 4); }

  return {
    code, places: { driveIn: d, leanne: l, beach, deep, tub },
    get ducks() { return ducks; },
    tick(dt) { if (!cars().length) return; for (const c of cars()) if (ducks && !c.body.userData.duck) duck(c); else if (!ducks && c.body.userData.duck) refit(c);
      driveInTick(); lakeTick(dt); tubTick(dt); leanneTick(dt); },
    meter: () => `🥚 ${found().length}/${EGGS}`,
    pause() { if (rolling) hush(); },
    reset() { hush(); ducks = false; typed = ''; if (party) { for (const s of party.who) shark.drop(s); party = null; } if (breach) { shark.drop(breach.s); breach = null; } },
  };
}
