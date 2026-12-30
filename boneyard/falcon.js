// Every so often the Falcon roars over somebody's head.
import * as THREE from 'three';
import { tex } from './tracks.js';

export function makeFalcon({ scene, height, audio, cars, note }) {
  const holder = new THREE.Group(), ship = new THREE.Mesh(new THREE.PlaneGeometry(9, 13), new THREE.MeshBasicMaterial({ map: tex('falcon_top'), alphaTest: .5, side: THREE.DoubleSide, fog: false }));
  ship.rotation.set(-Math.PI / 2 + .45, 0, Math.PI / 2); holder.add(ship); holder.visible = false; scene.add(holder);
  let wait = 8, t = 0;
  // a rising and falling roar, made from noise
  function whoosh() { const AC = audio(); if (!AC || AC.state !== 'running') return; const n = AC.sampleRate * 4, b = AC.createBuffer(1, n, AC.sampleRate), d = b.getChannelData(0); for (let i = 0; i < n; i++) d[i] = Math.random() * 2 - 1;
    const s = AC.createBufferSource(), f = AC.createBiquadFilter(), g = AC.createGain(), now = AC.currentTime; s.buffer = b; f.type = 'bandpass'; f.Q.value = 1.2; f.frequency.setValueAtTime(90, now); f.frequency.exponentialRampToValueAtTime(900, now + 1.4); f.frequency.exponentialRampToValueAtTime(120, now + 3.8);
    g.gain.setValueAtTime(.001, now); g.gain.exponentialRampToValueAtTime(.5, now + 1.4); g.gain.exponentialRampToValueAtTime(.001, now + 3.9); s.connect(f); f.connect(g); g.connect(AC.destination); s.start(); }
  function fly(c) { const fx = Math.sin(c.head), fz = Math.cos(c.head); holder.position.set(c.x - fx * 25, height(c.x, c.z) + 11, c.z - fz * 25); holder.rotation.y = c.head + Math.PI; holder.userData.v = { x: fx * 32, z: fz * 32 }; holder.visible = true; t = 0; whoosh(); note(c, 'THE FALCON!', 1.5); }
  function tick(dt) {
    if (!holder.visible) { wait -= dt; const out = cars().filter(c => !c.shop && !c.duel && !(c.remember > 0) && !(c.jam > 0)); if (wait <= 0 && out.length) { fly(out[Math.floor(Math.random() * out.length)]); wait = 35 + Math.random() * 35; } return; }
    t += dt; holder.position.x += holder.userData.v.x * dt; holder.position.z += holder.userData.v.z * dt; holder.position.y += dt * .8; holder.rotation.z = Math.sin(t * 1.6) * .18;
    if (t > 5) holder.visible = false;
  }
  return { tick, fly, roar: whoosh, reset() { holder.visible = false; wait = 8; } };
}
