// The open-town freedoms: get out and walk, borrow whatever is on the road, and the wanted stars that
// follow. Cartoon rules: nobody gets hurt, people just get cross.
import * as THREE from 'three';
import { RIDES, ride, rumble } from './rides.js';
import { PAINTS, ESCAPE, career, pay } from './extras.js';

const pick = a => a[Math.floor(Math.random() * a.length)];
const BORROW = ['#c8ccd4', '#3a6ea8', '#5d7a3a', '#a83a30', '#e8e0c8', '#2a2c34', '#c8902a'];
const seatIn = (who, r, mods) => who.position.set(0, (r.id === 'quad' ? 1.35 : 1.15) + (mods.lift ? .28 : 0), r.id === 'quad' ? -.2 : -.35);

export function makeOnFoot({ scene, P, EDGES, TRAFFIC, COPS, seat, collide, note, blip, goHome, cars }) {
  const PARKED = [];
  // why you can't step out right now, or nothing
  const stuck = c => { const s = c.job && c.job.m.steps[c.job.step]; return c.jam > 0 ? 'jam' : s && (s.cargo || s.race || s.chase || s.knocks) ? 'Finish the job first' : Math.abs(c.v) > 4 ? 'Stop the car first' : ''; };
  function addStar(c, why) { if (c.starCool > 0) return; c.starCool = 4; c.stars = Math.min(5, (c.stars || 0) + 1); c.cold = 0; note(c, why + '  WANTED ' + '★'.repeat(c.stars), 2.5); blip(300, .35, 'sawtooth', .12); }
  function clearStars(c) { c.stars = 0; c.cold = 0; for (const k of COPS) if (k.target === c && !k.hot) goHome(k); }

  function getOut(c) { const why = stuck(c); if (why) { if (why !== 'jam') note(c, why, 1.5); return; }
    const park = new THREE.Group(); park.add(c.body); scene.add(park); seat(park, c.x, c.z, c.head); c.body.rotation.y = 0;
    PARKED.push({ g: park, body: c.body, x: c.x, z: c.z, head: c.head, r: c.r, mods: c.mods || {}, owner: c });
    c.body = new THREE.Group(); c.g.add(c.body); c.body.add(c.who); c.who.position.set(0, .875, 0); c.foot = true; c.v = 0; c.boost = 0;
    const ox = c.x, oz = c.z; c.x += Math.cos(c.head) * 2.2; c.z -= Math.sin(c.head) * 2.2; collide(c, ox, oz); blip(440, .08); }
  function climbIn(c, body, r, mods, x, z, head) { c.mods = mods; c.g.remove(c.body); c.body = body; c.g.add(body); body.add(c.who); seatIn(c.who, r, mods); Object.assign(c, { r, x, z, head, camHead: head, v: 0, foot: false }); blip(660, .1); }
  // the nearest thing you could get into: your own parked ride, or someone else's
  function near(c) { let best = null; for (const p of PARKED) { const d = Math.hypot(p.x - c.x, p.z - c.z); if (d < 4.5 && (!best || d < best.d)) best = { d, p }; }
    for (const t of TRAFFIC) { const d = Math.hypot(t.x - c.x, t.z - c.z); if (d < 5 && (!best || d < best.d)) best = { d, t }; } return best; }
  function getIn(c) { const n = near(c); if (!n) return note(c, 'Nothing to get into here', 1.2);
    if (n.p) { const p = n.p; PARKED.splice(PARKED.indexOf(p), 1); p.g.remove(p.body); scene.remove(p.g); climbIn(c, p.body, p.r, p.mods, p.x, p.z, p.head); return; }
    const t = n.t, r = RIDES[Math.floor(Math.random() * 3)], body = ride(r, pick(BORROW)); climbIn(c, body, r, {}, t.x, t.z, t.head); c.shield = Math.max(c.shield, 1.5);
    moveAway(t); addStar(c, '"HEY! MY CAR!"'); }
  // the driver you borrowed from turns up somewhere else with another one
  function moveAway(t) { const roads = EDGES.map((e, n) => ({ e, n })).filter(o => !o.e.gravel && !o.e.quiet); for (let k = 0; k < 20; k++) { const o = pick(roads), i = Math.floor(Math.random() * (o.e.pts.length - 1)), q = o.e.pts[i];
      if (cars().every(c => Math.hypot(c.x - q.x, c.z - q.z) > 160) || k === 19) { Object.assign(t, { e: o.n, s: i, x: q.x, z: q.z, v: 0 }); return; } } }
  // walking: turn on the spot, run forward, step back
  function walk(c, dt, steer, gas, brake) { if (c.stun > 0) { c.stun -= dt; c.v = 0; return; } c.head -= steer * 3 * dt; c.v = gas > .05 ? 8 * gas : brake > .2 ? -3 : 0;
    const ox = c.x, oz = c.z; c.x += Math.sin(c.head) * c.v * dt; c.z += Math.cos(c.head) * c.v * dt; collide(c, ox, oz); c.step = (c.step || 0) + Math.abs(c.v) * dt; c.body.position.y = c.v ? Math.abs(Math.sin(c.step * 1.6)) * .14 : 0; }

  // every frame, for one player: the police keep coming while there are stars, and a clean getaway cools them off
  function tick(c, dt) { c.starCool = Math.max(0, (c.starCool || 0) - dt); if (!c.stars) return;
    if (!c.foot && Math.hypot(c.x - P.banners.x, c.z - P.banners.z) < 6.5) { const paint = pick(PAINTS.slice(1))[1], old = c.body, mods = c.mods || career(c.c).mods || {}; clearStars(c); c.body = ride(c.r, paint, mods); c.g.remove(old); c.g.add(c.body); c.body.add(c.who); c.col = paint; pay(c.c, -100); c.earned -= 100; note(c, "BANNER'S RESPRAY!  New paint, no stars  -$100", 3); blip(880, .4); return; }
    const mine = COPS.filter(k => k.target === c); c.send = Math.max(0, (c.send || 0) - dt);
    if (mine.length < Math.min(3, c.stars) && c.send <= 0) { const k = COPS.find(k => !k.target && !k.hot); if (k) { c.send = 5; const side = (mine.length - 1) * 4; Object.assign(k, { target: c, t: 0, v: 8, stun: 1, head: c.head, x: c.x - Math.sin(c.head) * 45 + Math.cos(c.head) * side, z: c.z - Math.cos(c.head) * 45 - Math.sin(c.head) * side }); } }
    const close = mine.some(k => Math.hypot(k.x - c.x, k.z - c.z) < 55); c.cold = close ? 0 : c.cold + dt;
    if (c.cold > 9) { c.cold = 0; c.send = 9; if (--c.stars <= 0) { clearStars(c); pay(c.c, ESCAPE); c.earned += ESCAPE; note(c, "YOU LOST 'EM!  +$" + ESCAPE, 2.5); blip(880, .3); } else note(c, 'Cooling off  ' + '★'.repeat(c.stars), 2); } }
  function reset() { for (const p of PARKED) scene.remove(p.g); PARKED.length = 0; }
  return { getOut, getIn, walk, tick, near, addStar, clearStars, reset, PARKED };
}
