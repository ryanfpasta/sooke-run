// The shark. Every so often he pops up by the road and does the Shark Bark (Ryan's own recording);
// pull up to him for a few dollars. His buddies also turn up in the Shark Bark Choir job.
import * as THREE from 'three';
import { standee } from './tracks.js';
import { pay } from './extras.js';
import { rumble } from './rides.js';

export function makeShark({ scene, RINGS, height, HALF, audio, cars, note }) {
  let clip = null;
  // a slightly different pitch each time, so a group sounds like different sharks
  function bark(after = 0) { const AC = audio(); if (!AC || AC.state !== 'running') return;
    clip = clip || fetch('../casino-vr/vo/shark_bark.mp3').then(r => r.arrayBuffer()).then(a => AC.decodeAudioData(a)).catch(() => null);
    clip.then(b => { if (!b) return; const s = AC.createBufferSource(); s.buffer = b; s.playbackRate.value = 2 ** ((Math.random() * 6 - 3) / 12); s.connect(AC.destination); s.start(AC.currentTime + after); }); }
  function stand(x, z, h, who = 'shark') { const holder = new THREE.Group(); holder.position.set(x, height(x, z), z); scene.add(holder); const m = standee(who, h, holder); m.userData.face = holder; RINGS.push(m); return { holder, m }; }
  function drop(s) { scene.remove(s.holder); const i = RINGS.indexOf(s.m); if (i >= 0) RINGS.splice(i, 1); }

  let wait = 20, up = null, t = 0;
  function reset() { if (up) drop(up); up = null; wait = 20; }
  function pop(c) { if (up) drop(up); const side = Math.random() < .5 ? -1 : 1, fx = Math.sin(c.head), fz = Math.cos(c.head);
    up = stand(c.x + fx * 30 - fz * side * HALF, c.z + fz * 30 + fx * side * HALF, 3.2); t = 0; bark(); note(c, 'SHARK!  pull up to him', 2); }
  function tick(dt) {
    const out = cars().filter(c => !c.shop && !c.duel && !(c.remember > 0) && !(c.jam > 0));
    if (!up) { wait -= dt; if (wait <= 0 && out.length) { pop(out[Math.floor(Math.random() * out.length)]); wait = 40 + Math.random() * 40; } return; }
    t += dt; up.m.position.y = up.m.userData.h / 2 - Math.max(0, 1 - t * 2.5) * 3.2 + Math.abs(Math.sin(t * 5)) * .35;
    const got = out.find(c => Math.hypot(c.x - up.holder.position.x, c.z - up.holder.position.z) < 4.5);
    if (got) { pay(got.c, 25); got.earned += 25; bark(); rumble(got.pl, .5, 300); note(got, 'M ũ!  +$25', 2.5); drop(up); up = null; }
    else if (t > 12) { drop(up); up = null; }
  }
  return { tick, bark, pop, reset, stand, drop, get up() { return up; } };
}
