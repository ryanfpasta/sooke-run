// Family missions for Boneyard Adventures. Someone stands by the road with a blue ring: pull in, press ○, and
// their job replaces your shopping list until it is done, failed or given up.
import * as THREE from 'three';
import { lam, add, standee } from './tracks.js';
import { RIDES, ride, rumble } from './rides.js';
import { career, saveCareer, pay, jobsDone, familyBest } from './extras.js';
import { JAM, cargo, playJam } from './artfarm.js';
import { falconPart } from './jeff.js';
import { newDance, endDance } from './dance.js';
import { LIVES } from './duel.js';
import { REMEMBER, dogsSpeak } from './memorial.js';

export const MISSIONS = [
  { id: 'pizza', who: 'leanne', at: 'village', title: 'Cold pizza', pay: 350,
    ask: "Pizza's going cold, innit! Get it out to Dylan at Jordan River.", win: 'Still warm. Lovely, innit!',
    steps: [{ go: 'jordan', say: 'Get the pizza to Jordan River', clock: 1 }] },
  { id: 'nootka', who: 'stef', at: 'jordan', title: 'Round up the dogs', pay: 550, // id kept so saved progress still counts
    ask: 'Garry and Mezzi took off up-island. Watch for a blue glow: the old pack will show you the way.', win: 'The whole pack. Good dogs, all of you.',
    steps: [{ go: ['barn', 'millbay', 'megamart'], say: 'Follow Nootka to Garry', dog: 'garry', guide: 'nootkag', seat: [-.55, -1.5] },
      { go: ['castle', 'buffys', 'village'], say: 'Follow Sabian to Mezzi', dog: 'mezzi', guide: 'sabiang', seat: [.55, -1.5] },
      { go: 'jordan', say: 'Take Garry and Mezzi home. Darby is waiting', guide: 'darbyg' }] },
  { id: 'fireworks', who: 'stef', at: 'castle', title: 'Handle with care', pay: 500,
    ask: 'Get the fireworks from Victoria to the fire. Three good knocks and they go off early.', win: "Not one singed eyebrow. Light 'em up!",
    steps: [{ go: 'victoria', say: 'Pick up the fireworks in Victoria', knocks: 3 }, { go: 'boneyard', say: 'Take them gently to the Boneyard', knocks: 3 }] },
  { id: 'jam', who: 'stef', at: 'boneyard', title: 'Jam at the Art Farm', pay: 550,
    ask: "Jam night at my Art Farm! Run the drum kit over to Tillicum Road for me. Three good knocks and it's firewood.", win: 'Welcome to the Art Farm!', jam: true,
    steps: [{ go: 'artfarm', say: 'Haul the drum kit to the Art Farm', knocks: 3, cargo: true, broke: 'CRASH! THAT WAS THE DRUM KIT' }] },
  { id: 'sharks', who: 'shark', at: 'buffys', title: 'Shark Bark Choir', pay: 500,
    ask: 'M ũ! (A choir needs three sharks. Fetch my two buddies and get us all to the bonfire.)', win: 'M ũ! M ũ! M ũ!',
    steps: [{ go: 'whiffin', say: 'Pick up a shark at Whiffin Spit', board: -.55 }, { go: 'jordan', say: 'Pick up a shark at Jordan River', board: .55 }, { go: 'boneyard', say: 'Take the choir to the bonfire' }] },
  { id: 'timmys', who: 'cayden', at: 'timmys', title: "Rush hour at Timmy's", pay: 500,
    ask: "I'm slammed on my shift at Timmy's! Can you run these double-doubles round before they go cold?", win: 'Not a drop spilled! Timbits are on me.',
    steps: [{ go: 'timmys', say: "Grab the tray from Cayden at Timmy's" },
      ...[['buffys', "Coffee for Buffy's"], ['castle', 'Coffee for the Castle'], ['boneyard', 'Last one, to the bonfire']].map(([go, say]) => ({ go, say, tray: true, clock: 1, knocks: 3, broke: 'SPLASH! COFFEE EVERYWHERE', late: 'THE COFFEE WENT COLD' }))] },
  { id: 'dance', who: 'kaylee', at: 'victoria', title: 'Dance-off', pay: 500,
    ask: 'I made up a new dance! Meet me at the bonfire and see if you can keep up.', win: "You've got MOVES!",
    steps: [{ go: 'boneyard', say: 'Dance with Kaylee at the bonfire', dance: true }] },
  { id: 'nanna', who: 'mom', at: 'nanna', title: "Nanna's lucky night", pay: 600,
    ask: "I'm feeling lucky tonight, dear. Run me down to the casino, and go gently with your Nanna!", win: 'What a night! Come by for tea any time.',
    steps: [{ go: 'casino', say: 'Drive Nanna to the casino', rider: 'mom', knocks: 3, broke: 'NANNA HAS HAD ENOUGH OF YOUR DRIVING' },
      { go: 'casino', say: 'Stop and press ○ to pull the lever', slots: true },
      { go: 'nanna', say: 'Take Nanna and her winnings home', knocks: 3, broke: 'THERE GO THE WINNINGS' }] },
  // the big one: it opens once every other job has been done
  { id: 'home', who: 'ryan', at: 'home', title: 'Everybody home', pay: 1500, last: true,
    ask: 'This is the big one. Round everybody up and bring them home to our place on Kemp Lake Road.', win: 'Everybody is home. That is what it is all about.',
    steps: [{ go: 'jordan', say: 'Pick up Dylan at Jordan River', dog: 'dylan', seat: [-.55, -1.5] },
      { go: 'timmys', say: "Pick up Cayden after the shift at Timmy's", dog: 'cayden', seat: [.55, -1.5] },
      { go: 'victoria', say: 'Pick up Kaylee from dance in Victoria', dog: 'kaylee', seat: [0, -1.75] },
      { go: 'home', say: 'Bring everybody home' },
      { go: 'home', say: 'Hide and seek! Get out and find all three', seek: ['dylan', 'cayden', 'kaylee'], shout: ['Dylan: "Found me! Behind the house, classic."', 'Cayden: "Aw, I was nearly asleep."', 'Kaylee: "You found me! I was practising."'] }] },
  { id: 'duel', who: 'cayden', at: 'banners', title: 'Duel at the bonfire', pay: 650,
    ask: "You? A Jedi? Prove it. Meet me at the Boneyard bonfire, and bring your lightsaber.", win: 'Okay… you are pretty good.',
    steps: [{ go: 'boneyard', say: 'Meet at the bonfire and duel', duel: true }] },
  { id: 'falcon', who: 'dylan', at: 'barn', title: 'A part for the Falcon', pay: 850,
    ask: "The Falcon's hyperdrive is shot. Only one person has that part: Jeff, out at The Villa on Cowichan Lake.", win: 'She flies! Punch it!',
    steps: [{ go: 'cowichan', say: 'See Jeff about the part, at The Villa' }, { go: 'boneyard', say: 'Get the part to the Boneyard. It is fragile!', part: true, knocks: 3, broke: 'CRUNCH! THAT PART WAS ONE OF A KIND' }] },
  { id: 'dogs', who: 'stef', at: 'artfarm', title: 'Always with us', pay: 300,
    ask: 'Nootka, Sabian and Darby. Light a lantern for each of them, then bring them home to the fire.', win: 'Good dogs. The best.',
    steps: [{ go: 'whiffin', say: 'Light a lantern for Nootka at Whiffin Spit', ghost: 'nootkag', seat: [-.65, -1.35] },
      { go: 'jordan', say: 'Light a lantern for Sabian at Jordan River', ghost: 'sabiang', seat: [.65, -1.35] },
      { go: 'castle', say: 'Light a lantern for Darby at the Castle', ghost: 'darbyg', seat: [0, -1.75] },
      { go: 'boneyard', say: 'Bring them home to the bonfire', remember: true }] },
  { id: 'heat', who: 'joe', at: 'whiffin', title: 'Just like old times', pay: 450,
    ask: "It's Constable Sutherland! Been after me since I was a kid. Get to the Boneyard, and whatever you do, don't stop!", win: 'HA! Still can\'t catch me, Sutherland!',
    steps: [{ go: 'boneyard', say: 'Outrun Constable Sutherland to the Boneyard', chase: true }] },
  { id: 'boxes', who: 'dylan', at: 'millbay', title: 'Box hunt', pay: 350,
    ask: "Bet you can't hit five of those ? boxes before I count to sixty.", win: "Alright, alright. You win.",
    steps: [{ boxes: 5, seconds: 60, say: 'Drive through ? boxes' }] },
  { id: 'race', who: 'ryan', at: 'megamart', title: 'Race to Duncan', pay: 600,
    ask: 'Over the Malahat, first one to Duncan. Weapons allowed. Think you can take me?', win: 'Rematch. That was the traffic.',
    steps: [{ go: 'duncan', say: 'Beat Ryan to Duncan', race: true }] },
];
const RING = '#40c8ff', NAME = c => c === 'mom' ? 'Nanna' : c[0].toUpperCase() + c.slice(1);
// three pulls of the lever; the last one always pays
const REELS = ['🍒 🔔 🍋   So close!', '7️⃣ 7️⃣ 🍋   Ooh, one more!', '7️⃣ 7️⃣ 7️⃣   JACKPOT!'];
// ---------------- stars: beat the clock, or for the duel and the dance, make few mistakes ----------------
export const starsText = n => '★'.repeat(n) + '☆'.repeat(3 - n);
export const clockText = t => Math.floor(t / 60) + ':' + String(Math.floor(t % 60)).padStart(2, '0');
const skill = m => m.steps.some(s => s.duel || s.dance);
export function starsFor(job) { if (skill(job.m)) return job.slips <= 1 ? 3 : job.slips <= 3 ? 2 : 1;
  const quick = job.time <= job.par ? 3 : job.time <= job.par * 1.35 ? 2 : 1; return Math.max(1, quick - (job.bumped ? 1 : 0)); }
const AGAIN = 10; // seconds to press ○ for another go
// how many jobs still stand between you and the last one
const before = () => { const ids = MISSIONS.filter(m => !m.last).map(m => m.id); return ids.length - jobsDone(ids); };
// a cardboard tray of red cups in the back
function tray(carGroup) { const g = new THREE.Group(); add(new THREE.BoxGeometry(1.3, .12, .9), lam('#8a6a44'), 0, 0, 0, g);
  for (const x of [-.4, .4]) for (const z of [-.22, .22]) { add(new THREE.CylinderGeometry(.19, .14, .5, 12), lam('#c8202a'), x, .3, z, g); add(new THREE.CylinderGeometry(.21, .21, .07, 12), lam('#f4ecd8'), x, .58, z, g); }
  g.position.set(0, 1.75, -1.35); carGroup.add(g); return g; }

export function makeMissions({ scene, EDGES, P, HALF, height, seat, roadDist, note, blip, COPS, goHome, RINGS, BOXES, shark, duel, falcon, audio, done, jackpot = () => {} }) {
  // ---------------- the roads as one web of points, for measuring trips and driving the rival ----------------
  const pts = [], nodes = {};
  for (const e of EDGES) e.pts.forEach((p, i) => { const q = { x: p.x, z: p.z, gravel: e.gravel, next: [] }; if (i) { q.next.push(pts[pts.length - 1]); pts[pts.length - 1].next.push(q); } pts.push(q);
    const node = i === 0 ? e.a : i === e.pts.length - 1 ? e.b : null; if (node) { if (nodes[node]) { nodes[node].next.push(q); q.next.push(nodes[node]); } else nodes[node] = q; } });
  const closest = (x, z) => pts.reduce((best, p) => Math.hypot(p.x - x, p.z - z) < Math.hypot(best.x - x, best.z - z) ? p : best);
  function route(from, to) { const a = closest(from.x, from.z), b = closest(to.x, to.z), dist = new Map([[b, 0]]), via = new Map(), open = new Set([b]);
    while (open.size) { let p = null; for (const q of open) if (!p || dist.get(q) < dist.get(p)) p = q; open.delete(p); if (p === a) break;
      for (const q of p.next) { const d = dist.get(p) + Math.hypot(q.x - p.x, q.z - p.z); if (!dist.has(q) || d < dist.get(q)) { dist.set(q, d); via.set(q, p); open.add(q); } } }
    const path = [a]; while (via.has(path[path.length - 1])) path.push(via.get(path[path.length - 1])); return { path, length: dist.get(a) || 0 }; }

  // ---------------- the people handing out jobs ----------------
  const givers = MISSIONS.map(m => { const home = P[m.at];
    // on the road a little way from the pickup marker, so the two never go off together
    let spot = null; for (const p of pts) { const d = Math.abs(Math.hypot(p.x - home.x, p.z - home.z) - 22); if (!spot || d < spot.d) spot = { d, p }; }
    const q = spot.p, n = q.next[0] || q, len = Math.hypot(n.x - q.x, n.z - q.z) || 1; let sx = -(n.z - q.z) / len, sz = (n.x - q.x) / len;
    if (Math.hypot(q.x + sx * 9 - home.x, q.z + sz * 9 - home.z) < Math.hypot(q.x - sx * 9 - home.x, q.z - sz * 9 - home.z)) { sx = -sx; sz = -sz; }
    const holder = new THREE.Group(); holder.position.set(q.x + sx * (HALF + 1.6), height(q.x, q.z), q.z + sz * (HALF + 1.6)); scene.add(holder);
    const who = standee(m.who, 3, holder); who.userData.face = holder; RINGS.push(who);
    const ring = add(new THREE.TorusGeometry(3.6, .35, 8, 32), new THREE.MeshBasicMaterial({ color: RING }), q.x, height(q.x, q.z) + .4, q.z, scene); ring.rotation.x = Math.PI / 2;
    const bang = add(new THREE.OctahedronGeometry(.8), new THREE.MeshBasicMaterial({ color: RING }), 0, 4.4, 0, holder);
    return { m, x: q.x, z: q.z, ring, bang }; });

  const goal = job => job.m.steps[job.step];
  const goalPlace = job => job.go && P[job.go];
  function begin(c, job) { const s = goal(job); job.go = Array.isArray(s.go) ? s.go[Math.floor(Math.random() * s.go.length)] : s.go; job.left = null; job.knocks = s.knocks || 0; job.count = 0;
    job.par += s.boxes ? 35 : s.slots ? 12 : s.seek ? 40 : job.go ? route(c, P[job.go]).length / 28 + 5 : 0;
    if (s.ghost) { const p = P[job.go]; job.waiting = shark.stand(p.x + 2.5, p.z + 2.5, 1.9, s.ghost); }
    // a dog who has passed glows beside the spot, showing the way
    if (s.guide) { const p = P[job.go]; job.guide = shark.stand(p.x - 2.5, p.z + 2.5, 2.2, s.guide); }
    if (s.cargo) job.prop = cargo(c.g);
    if (s.part) { job.prop = falconPart(c.g); note(c, 'Jeff: "Had it under the deck since forever. Go easy!"', 3.5); }
    if (s.tray) job.prop = tray(c.g);
    if (s.seek) { // everyone piles out and hides round the yard: behind the house and off either side
      for (const r of c.riders || []) r.removeFromParent(); c.riders = [];
      const p = P[job.go], l = p.lot, d = Math.hypot(l.x - p.x, l.z - p.z) || 1, ux = (l.x - p.x) / d, uz = (l.z - p.z) / d;
      job.hiding = [[11, 1], [3, 13], [9, -7]].map(([back, side], n) => { const x = l.x + ux * back - uz * side, z = l.z + uz * back + ux * side; return { n, x, z, s: shark.stand(x, z, 1.7, s.seek[n]) }; }); }
    if (s.board) { const p = P[job.go]; job.waiting = shark.stand(p.x + 2.5, p.z + 2.5, 2.6); }
    if (s.clock) job.left = Math.round(route(c, P[job.go]).length / 23 + 14);
    if (s.seconds) job.left = s.seconds;
    if (s.rider && !(c.riders && c.riders.length)) { const who = standee(s.rider, 1.9, c.g); who.position.set(0, 2.1, -1.35); c.riders = [who]; }
    if (s.dog) { const p = P[job.go]; job.waiting = shark.stand(p.x + 2.5, p.z + 2.5, 2, s.dog); }
    if (s.chase) { // peel out: point up the road, with the law coming from behind
      const way = route(c, P[job.go]).path, ahead = way[Math.min(6, way.length - 1)]; c.head = c.camHead = Math.atan2(ahead.x - c.x, ahead.z - c.z); c.v = 0;
      const fx = Math.sin(c.head), fz = Math.cos(c.head);
      job.cops = [...COPS].filter(k => !k.target).sort((a, b) => Math.hypot(a.x - c.x, a.z - c.z) - Math.hypot(b.x - c.x, b.z - c.z)).slice(0, 2);
      job.cops.forEach((k, n) => Object.assign(k, { target: c, hot: true, lead: n === 0, t: 0, v: 8, stun: 2.5 + n, head: c.head, x: c.x - fx * (22 + n * 9), z: c.z - fz * (22 + n * 9) })); }
    if (s.race) { const path = route(c, P[job.go]).path, g = new THREE.Group(); g.add(ride(RIDES[1], '#20242c', { flames: true })); const who = standee('ryan', 1.75, g.children[0]); who.position.set(0, 1.15, -.35); scene.add(g);
      job.rival = { g, who, path, at: 0, x: path[0].x, z: path[0].z, head: c.head, v: 0, stun: 3, slow: 0, blind: 0, shield: 0, name: 'Ryan' }; seat(g, job.rival.x, job.rival.z, c.head); } }
  function accept(c, g) { c.again = null; c.job = { m: g.m, giver: g, step: 0, quit: 0, time: 0, par: 0, slips: 0, bumped: false }; begin(c, c.job); note(c, g.m.title.toUpperCase() + '!', 2.5); blip(660, .15); blip(990, .3); }
  // sharks ride along in the back until the job is over
  function board(c, side) { const who = standee('shark', 1.6, c.g); who.position.set(side, 2.1, -1.35); (c.riders = c.riders || []).push(who); shark.bark(); }
  function clear(c) { const job = c.job; if (!job) return; for (const h of job.hiding || []) shark.drop(h.s); job.hiding = null; if (job.waiting) { shark.drop(job.waiting); job.waiting = null; } if (job.guide) { shark.drop(job.guide); job.guide = null; } for (const r of c.riders || []) r.removeFromParent(); c.riders = []; if (job.prop) job.prop.removeFromParent(); if (job.rival) scene.remove(job.rival.g);
    if (job.cops) for (const k of job.cops) if (k.hot) { k.hot = false; if (k.target === c) goHome(k); }
    if (c.dance) endDance(); c.job = null; c.duel = null; c.dance = null; }
  function fail(c, why) { const g = c.job.giver; clear(c); const gaveUp = why === 'YOU GAVE UP'; if (!gaveUp) c.again = { g, t: AGAIN }; note(c, 'JOB FAILED: ' + why + (gaveUp ? '' : '\n○ to try again'), gaveUp ? 3.5 : 8); blip(160, .5, 'square', .15); rumble(c.pl, 1, 500); c.cool = 4; }
  function finish(c) { const m = c.job.m, k = career(c.c); k.jobs = k.jobs || {}; const cash = k.jobs[m.id] ? Math.round(m.pay / 2) : m.pay; k.jobs[m.id] = true; saveCareer(); done(m.id, c); pay(c.c, cash); c.earned += cash;
    const stars = starsFor(c.job), time = Math.round(c.job.time), was = familyBest(m.id), timed = !skill(m);
    k.stars = k.stars || {}; k.best = k.best || {};
    if (stars > (k.stars[m.id] || 0) || (stars === k.stars[m.id] && time < k.best[m.id])) { k.stars[m.id] = stars; k.best[m.id] = time; saveCareer(); }
    const record = was && (stars > was.stars || (timed && stars === was.stars && time < was.time));
    const hint = stars === 3 ? '' : timed ? '  (★★★ under ' + clockText(c.job.par) + ', no bumps)' : '  (★★★ with 1 mistake or fewer)';
    const score = starsText(stars) + (timed ? '  ' + clockText(time) : '') + (record ? '  NEW FAMILY BEST!' : '') + hint;
    c.again = { g: c.job.giver, t: AGAIN }; clear(c);
    if (m.id === 'sharks') for (const t of [0, .35, .7, 1.3]) shark.bark(t);
    if (m.id === 'falcon') falcon.fly(c);
    if (m.id === 'dogs') { c.remember = REMEMBER; c.v = 0; dogsSpeak(audio()); }
    if (m.jam) { c.jam = JAM; c.jamPay = cash; c.v = 0; playJam(); }
    note(c, NAME(m.who) + ': "' + m.win + '"  +$' + cash + '\n' + score + '\n○ to play it again', 8); blip(880, .5); rumble(c.pl, .5, 500); c.cool = 4; }
  function advance(c) { const job = c.job; if (job.guide) { shark.drop(job.guide); job.guide = null; } if (job.waiting) { shark.drop(job.waiting); job.waiting = null; const s = goal(job); if (s.ghost || s.dog) { const who = standee(s.ghost || s.dog, 1.2, c.g); who.position.set(s.seat[0], 2, s.seat[1]); (c.riders = c.riders || []).push(who); blip(1320, .6); } else board(c, s.board); } if (job.prop) { job.prop.removeFromParent(); job.prop = null; } if (++job.step >= job.m.steps.length) return finish(c); begin(c, job); if (!goal(job).part) note(c, goal(job).say.toUpperCase() + '!', 2.5); blip(990, .2); }

  return {
    givers, route, accept,
    // a knock: fragile loads only put up with so many
    knock(c) { const job = c.job; if (!job || !goal(job).knocks || c.knocked > 0) return; c.knocked = 1.5; job.bumped = true; if (--job.knocks <= 0) fail(c, goal(job).broke || 'BANG! THE FIREWORKS WENT OFF'); else note(c, 'CAREFUL!  ' + job.knocks + ' knocks left', 1.5); },
    busted(c) { if (c.job && goal(c.job).chase) fail(c, 'SUTHERLAND GOT YOU'); },
    box(c) { const job = c.job; if (job && goal(job).boxes) { job.count++; blip(880, .2); if (job.count >= goal(job).boxes) advance(c); } },
    // one driver, one frame. ok: they just pressed the accept button
    tick(c, dt, ok) {
      c.cool = Math.max(0, (c.cool || 0) - dt); c.knocked = Math.max(0, (c.knocked || 0) - dt); c.offer = null;
      const job = c.job;
      if (!job) {
        // another go: straight back to the start of the job just played. Not while its ending is still on.
        const a = c.again; if (a && !(c.jam > 0) && !(c.remember > 0)) { a.t -= dt; const other = givers.find(o => o !== a.g && Math.hypot(c.x - o.x, c.z - o.z) < 6);
          if (a.t <= 0) c.again = null; else if (ok && !other && !c.foot && a.t < AGAIN - 1.5 && Math.abs(c.v) < 4) { c.x = a.g.x; c.z = a.g.z; c.v = 0; accept(c, a.g); return; } }
        if (c.cool > 0) return; const g = givers.find(g => Math.hypot(c.x - g.x, c.z - g.z) < 6); if (!g) return; const left = g.m.last ? before() : 0; c.offer = left ? { ...g.m, ask: 'Not yet! ' + left + ' more family ' + (left > 1 ? 'jobs' : 'job') + ' to do first, then come and see me.' } : g.m; if (ok && !left) { if (c.foot) note(c, 'Hop back in your ride to take a job', 2); else accept(c, g); } return; }
      job.time += dt;
      if (c.duel || c.dance) return;
      job.quit = Math.max(0, job.quit - dt);
      const lever = goal(job).slots && Math.abs(c.v) < 2 && Math.hypot(c.x - P[job.go].x, c.z - P[job.go].z) < 9;
      if (lever) { if (ok) { const n = job.count++; note(c, REELS[n], 2.5); blip(520 + n * 260, .25); if (n === REELS.length - 1) { jackpot(c); advance(c); } } return; }
      if (ok && Math.abs(c.v) < 2) { if (job.quit > 0) return fail(c, 'YOU GAVE UP'); job.quit = 2.5; note(c, 'Press ○ again to give up the job', 2); }
      const s = goal(job), r = job.rival;
      if (job.left != null) { job.left -= dt; if (job.left <= 0) return fail(c, s.boxes ? 'TIME IS UP' : s.late || 'THE PIZZA WENT COLD'); }
      if (r) { // Ryan follows the road, a touch slower flat out than you but never lost
        if (r.stun > 0) { r.stun -= dt; r.v = 0; } else r.v += ((r.path[r.at].gravel ? 20 : 29) * (r.slow > 0 ? .5 : 1) - r.v) * Math.min(1, dt * .8);
        r.slow = Math.max(0, r.slow - dt);
        let go = r.v * dt; while (go > 0 && r.at < r.path.length - 1) { const t = r.path[r.at + 1], d = Math.hypot(t.x - r.x, t.z - r.z); if (d <= go) { r.x = t.x; r.z = t.z; go -= d; r.at++; } else { r.head = Math.atan2(t.x - r.x, t.z - r.z); r.x += (t.x - r.x) / d * go; r.z += (t.z - r.z) / d * go; go = 0; } }
        seat(r.g, r.x, r.z, r.head);
        const dx = c.x - r.x, dz = c.z - r.z, d = Math.hypot(dx, dz); if (d < 2.4 && d > .001) { c.x += dx / d * (2.4 - d); c.z += dz / d * (2.4 - d); }
        if (r.at >= r.path.length - 1) return fail(c, 'RYAN GOT THERE FIRST'); }
      if (s.seek) { if (!c.foot) return; const i = job.hiding.findIndex(h => Math.hypot(c.x - h.x, c.z - h.z) < 3); if (i < 0) return;
        const [h] = job.hiding.splice(i, 1); shark.drop(h.s); blip(880, .15); blip(1320, .25); note(c, s.shout[h.n], 3); if (!job.hiding.length) advance(c); return; }
      if (s.slots) return; // only the lever finishes this one, however you roll in
      const to = goalPlace(job); if (to && Math.hypot(c.x - to.x, c.z - to.z) < 6.5) { if (s.duel) { c.v = 0; c.duel = duel(c.c, c.c === job.m.who ? 'ryan' : job.m.who); } else if (s.dance) { c.v = 0; c.dance = newDance(c.c); } else advance(c); }
    },
    // what the screen says while a job is on
    list(c) { const job = c.job, s = goal(job); let extra = '';
      if (job.left != null) extra = Math.ceil(job.left) + ' seconds';
      if (s.boxes) extra = job.count + ' of ' + s.boxes + ' · ' + extra;
      if (s.knocks) extra = '♥'.repeat(job.knocks);
      if (s.seek) extra = 'Found ' + (s.seek.length - job.hiding.length) + ' of ' + s.seek.length + (c.foot ? '' : ' · stop, then L1 (E) to get out');
      if (job.rival) { const mine = route(c, P[job.go]).length; let his = 0; for (let i = job.rival.at; i < job.rival.path.length - 1; i++) his += Math.hypot(job.rival.path[i + 1].x - job.rival.path[i].x, job.rival.path[i + 1].z - job.rival.path[i].z); extra = mine < his ? 'You are ahead' : 'Ryan is ' + Math.round(mine - his) + ' m ahead'; }
      const score = skill(job.m) ? '' : `<div><small>${clockText(job.time)} · ★★★ under ${clockText(job.par)}</small></div>`;
      return `<div><b>${NAME(job.m.who)}: ${job.m.title}</b></div>${score}<div>○ ${s.say}${job.go ? ` <small>(${P[job.go].name})</small>` : ''}</div>${extra ? `<div>${extra}</div>` : ''}<div><small>Stop and press ○ twice to give up</small></div>`; },
    // where the arrow points
    point(c) { const hide = c.foot && c.job.hiding && c.job.hiding[0]; if (hide) return { x: hide.x, z: hide.z, name: 'Somebody is hiding' };
      const to = goalPlace(c.job); if (to) return to; let best = null; for (const b of BOXES) if (b.back <= 0) { const d = Math.hypot(b.x - c.x, b.z - c.z); if (!best || d < best.d) best = { d, x: b.x, z: b.z, name: 'Next box' }; } return best || { x: c.x, z: c.z, name: 'Boxes' }; },
    clear,
    danceOver(c, won) { if (c.job && c.dance) c.job.slips = c.dance.n - c.dance.hits; c.dance = null; endDance(); if (won) advance(c); else fail(c, 'KAYLEE OUT-DANCED YOU. Try again!'); },
    duelOver(c, won) { if (c.job && c.duel) c.job.slips = LIVES - c.duel.lives; c.duel = null; if (won) advance(c); else fail(c, 'THE FORCE WAS NOT WITH YOU'); },
  };
}
