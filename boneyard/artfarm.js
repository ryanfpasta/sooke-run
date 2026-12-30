// Stef's Art Farm studio (2920 Tillicum Road): the building on the map, the drum kit riding on your car
// while you haul it there, and the jam when you arrive. Art and sound are the Art Farm Jam's.
import * as THREE from 'three';
import { ART, lam, add, canvas, standee, tex } from './tracks.js';

const box = (g, w, h, d, m, x, y, z) => add(new THREE.BoxGeometry(w, h, d), m, x, y, z, g);
const drum = (g, r, h, x, y, z, col) => { add(new THREE.CylinderGeometry(r, r, h, 14), lam(col), x, y, z, g); add(new THREE.CylinderGeometry(r * 1.04, r * 1.04, .06, 14), lam('#f4f4f0'), x, y + h / 2, z, g); };

// the front of the studio. It faces +z, towards the pull-in. people: where the standees to turn to the camera go
export function artFarm(g, sign, person) {
  box(g, 14, 5.6, 6, lam('#8c2f28'), 0, 2.8, 0);
  const roof = add(new THREE.CylinderGeometry(3.6, 3.6, 14.4, 3), lam('#2a2624'), 0, 6.5, 0, g); roof.rotation.z = Math.PI / 2; roof.scale.x = .55;
  box(g, 2.4, 3, .1, lam('#2a2018'), -3.6, 1.5, 3.05);
  for (const x of [2.2, 5]) box(g, 2, 1.5, .1, lam('#ffe8a0', { emissive: '#806820' }), x, 2.2, 3.05);
  sign(g, "STEF'S ART FARM", '#f4ead8', '#8c1c18', 11, 0, 4.5, 3.12);
  const mark = canvas(256, 256, c => { c.fillStyle = '#f4ead8'; c.beginPath(); c.arc(128, 128, 124, 0, 7); c.fill(); });
  const badge = new THREE.Group(); badge.position.set(0, 8.9, .4); g.add(badge);
  add(new THREE.CircleGeometry(1.9, 28), new THREE.MeshBasicMaterial({ map: mark, transparent: true, side: THREE.DoubleSide }), 0, 0, 0, badge);
  add(new THREE.PlaneGeometry(2.6, 2.84), new THREE.MeshBasicMaterial({ map: tex('artfarm'), transparent: true, side: THREE.DoubleSide }), 0, 0, .03, badge);
  // a kit set up out front
  const kit = new THREE.Group(); kit.position.set(4.6, 0, 5); g.add(kit);
  const kick = add(new THREE.CylinderGeometry(.9, .9, .8, 18), lam('#a02420'), 0, .9, 0, kit); kick.rotation.x = Math.PI / 2;
  add(new THREE.CircleGeometry(.82, 18), new THREE.MeshBasicMaterial({ color: '#f4f4f0' }), 0, .9, .41, kit);
  add(new THREE.PlaneGeometry(.9, 1), new THREE.MeshBasicMaterial({ map: tex('artfarm'), transparent: true }), 0, .9, .43, kit);
  drum(kit, .45, .45, -.6, 2, 0, '#a02420'); drum(kit, .45, .45, .6, 2, 0, '#a02420'); drum(kit, .6, .8, 1.6, .7, 0, '#a02420');
  for (const x of [-1.7, 2.3]) { box(kit, .08, 2.4, .08, lam('#c8ccd0'), x, 1.2, 0); add(new THREE.CylinderGeometry(.6, .6, .05, 18), lam('#e0b030', { emissive: '#403008' }), x, 2.45, 0, kit).rotation.z = x < 0 ? .18 : -.18; }
  g.updateMatrixWorld(true);
  for (const [who, x, z, h] of [['stef', -1.4, 4.6, 2.6], ['garry', -6, 5.2, 1.5], ['mezzi', 1.4, 5.8, 1.5]]) { const p = g.localToWorld(new THREE.Vector3(x, 0, z)); person(who, p.x, p.z, h, p.y); }
}

// the kit strapped on behind the driver
export function cargo(car) { const g = new THREE.Group(); drum(g, .5, .5, 0, 1.2, -1.75, '#a02420'); drum(g, .36, .35, -.75, 1.15, -1.6, '#a02420'); drum(g, .32, .28, .75, 1.12, -1.6, '#c8ccd0');
  add(new THREE.CylinderGeometry(.55, .55, .05, 18), lam('#e0b030', { emissive: '#403008' }), .95, 1.55, -1.9, g).rotation.z = .4; g.position.y = .18; car.add(g); return g; }

// the jam: Stef says hello, then Sock Hop
export const JAM = 14;
let song = null, hello = null;
export function playJam() {
  song = song || new Audio(ART.replace('img/', 'vo/') + 'music_sockhop.mp3'); hello = hello || new Audio('artfarm/welcome.mp3');
  song.volume = .25; song.currentTime = 0; hello.currentTime = 0; hello.onended = () => { song.volume = .7; };
  hello.play().catch(() => { song.volume = .7; }); song.play().catch(() => {});
}
export function stopJam() { for (const a of [song, hello]) if (a) a.pause(); }
