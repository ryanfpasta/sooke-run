// The grand finale, once every family job has been done: night falls, the crew parades into the Boneyard,
// the Falcon flies over, the sky goes off and the credits roll. After that, ○ at the Boneyard plays it again.
import * as THREE from 'three';
import { standee, fitted } from './tracks.js';
import { RIDES, ride } from './rides.js';
import { career, pay, shared, saveCareer, jobsDone, PAINTS } from './extras.js';
import { MISSIONS } from './missions.js';

const PARADE = ['ryan', 'stef', 'dylan', 'kaylee', 'cayden', 'quin', 'tawni', 'imogen'];
const ARRIVE = 13, ROLL = 14, END = 44, BONUS = 1000;
const NAMES = ['Stef', 'Dylan', 'Ross', 'Joe', 'Leanne', 'Ryan', 'Kaylee', 'Kane', 'Cayden', 'Quin', 'Jamie', 'Imogen', 'Tawni', 'Danni'];
const credits = `<h2>Boneyard Adventures</h2><p>a Phantom Disturbance game</p>
  <h3>The crew</h3>${NAMES.map(n => `<p>${n}</p>`).join('')}
  <h3>Also starring</h3><p>Jeff of The Villa</p><p>Shauna</p><p>Constable Sutherland</p><p>The Shark</p><p>The Falcon</p>
  <h3>Very good dogs</h3><p>Garry</p><p>Mezzi</p>
  <h3>Always with us</h3><p>Nootka · Sabian · Darby</p>
  <h3>Thanks for playing, innit!</h3><small>Music: "Sock Hop" by Kevin MacLeod (incompetech.com), CC BY 4.0</small>`;

export function makeFinale({ scene, EDGES, P, height, seat, cars, note, blip, shark, falcon, boom, night, start, done }) {
  const into = EDGES.find(e => e.b === 'boneyard'), before = EDGES.find(e => e.b === into.a), path = [...before.pts, ...into.pts], last = path.length - 1;
  const jobs = () => jobsDone(MISSIONS.map(m => m.id));
  const cam = new THREE.PerspectiveCamera(60, 1, .3, 500);
  let show = null, song = null;
  const el = document.querySelector('#finale');

  // where a point part way along the road is
  function along(s) { const i = Math.max(0, Math.min(last - 1, Math.floor(s))), f = Math.max(0, Math.min(1, s - i)), a = path[i], b = path[i + 1];
    return { x: a.x + (b.x - a.x) * f, z: a.z + (b.z - a.z) * f, head: Math.atan2(b.x - a.x, b.z - a.z) }; }

  function begin() {
    if (show) return;
    const rigs = PARADE.map((who, k) => { const r = RIDES[k % RIDES.length], mods = career(who).mods || {}, g = new THREE.Group(), body = ride(r, PAINTS[mods.paint || 0][1] || r.col, mods); g.add(body); scene.add(g);
      const faces = [standee(who, 1.75, body)]; faces[0].position.set(0, r.id === 'quad' ? 1.35 : 1.15, r.id === 'quad' ? -.2 : -.35);
      if (who === 'stef') for (const [dog, x] of [['garry', -.6], ['mezzi', .6]]) { const d = standee(dog, 1.2, body); d.position.set(x, 2, -1.35); faces.push(d); }
      return { g, faces, k }; });
    show = { t: 0, rigs, pop: 0, flown: false, paid: false };
    el.innerHTML = `<div class="title">THE GRAND FINALE</div><div class="roll"><div>${credits}</div></div><div class="end">THE END<small>+$${BONUS} each · press ○ to carry on</small></div><div class="skip">○ to skip</div>`;
    el.className = 'on';
    song = song || new Audio('../casino-vr/vo/music_sockhop.mp3'); song.currentTime = 0; song.play().catch(() => {});
    night(1); start(); tick(0);
  }

  function tick(dt) {
    if (!show) return; const s = show; s.t += dt;
    // the parade: eight rigs nose to tail up the logging road, easing to a stop short of the fire
    const lead = last - 3 - 36 * (1 - Math.min(1, s.t / ARRIVE));
    for (const { g, faces, k } of s.rigs) { const q = along(lead - k * 2.4), side = (k % 2 ? 1 : -1) * 1.4, x = q.x - Math.cos(q.head) * side, z = q.z + Math.sin(q.head) * side; seat(g, x, z, q.head);
      g.position.y += s.t > ARRIVE ? Math.abs(Math.sin(s.t * 5 + k)) * .25 : 0;
      for (const f of faces) { f.rotation.y = Math.atan2(cam.position.x - x, cam.position.z - z) - q.head; fitted(f); } }
    const end = along(last - 3), mid = along(last - 9);
    if (s.t < ARRIVE) { const q = along(lead - 4); cam.position.set(end.x + Math.cos(end.head) * 3, height(end.x, end.z) + 4.5, end.z - Math.sin(end.head) * 3); cam.lookAt(q.x, height(q.x, q.z) + 1.2, q.z); }
    else { const a = end.head + (s.t - ARRIVE) * .14; cam.position.set(mid.x + Math.sin(a) * 19, height(mid.x, mid.z) + 7.5, mid.z + Math.cos(a) * 19); cam.lookAt(mid.x, height(mid.x, mid.z) + 3.5, mid.z); }
    if (s.t >= ARRIVE - 1.5 && !s.flown) { s.flown = true; falcon.fly({ x: mid.x, z: mid.z, head: end.head }); for (const t of [1.5, 1.9, 2.3, 3.1]) shark.bark(t); }
    if (s.t > ARRIVE && (s.pop -= dt) <= 0) { s.pop = .7; boom(mid.x, mid.z, 1 + Math.floor(Math.random() * 2)); }
    el.classList.toggle('rolling', s.t > ROLL && s.t < END); el.classList.toggle('over', s.t >= END);
    if (s.t >= END && !s.paid) { s.paid = true; for (const c of cars()) { pay(c.c, BONUS); c.earned += BONUS; } shared().finale = (shared().finale || 0) + 1; saveCareer(); blip(880, .5); boom(mid.x, mid.z, 8); }
  }

  function stop() { if (!show) return; for (const r of show.rigs) scene.remove(r.g); show = null; el.className = ''; el.innerHTML = ''; if (song) song.pause(); falcon.reset(); }

  return {
    begin, tick, cam,
    get on() { return !!show; }, get t() { return show ? show.t : 0; }, get jobs() { return jobs(); },
    get ready() { return !shared().finale && jobs() >= MISSIONS.length; },
    get seen() { return !!shared().finale; },
    meter: () => `⭐ ${jobs()}/${MISSIONS.length} jobs`,
    // a skip counts as having seen it, so it does not start again the moment you carry on
    end() { if (!show) return; if (!show.paid) { show.t = END; tick(0); } stop(); for (const c of cars()) note(c, 'WHAT A NIGHT!  Press ○ at the Boneyard to see it again', 6); done(); },
    // everybody home: off it goes
    check() { if (show || !this.ready) return; const all = cars(), p = P.boneyard; if (all.length && all.every(c => Math.hypot(c.x - p.x, c.z - p.z) < 18)) begin(); },
    reset: stop,
  };
}
