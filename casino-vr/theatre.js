// Freakinator Cinema: a little movie theatre playing Phantom Disturbance scenes, with the family in the seats.
import { THREE, standee, hOf, me, say, sfx, PICK, station, area, door, onFrame, renderer, mkCanvas, canvasTex, rr, MAT, box, tex, RIG, SANS, goStation, KEYS, BUTTONS, toast, toggleMusic, SAVE, AREAS } from './core.js';
import { person } from './life.js';

const AX = 0, AZ = 300;
const A = area('theatre', AX, AZ, { r: 4.5, bg: '#050307', fog: null, floorCol: '#2a0a14', noDogs: false }); const G = A.grp;
const wall = new THREE.Mesh(new THREE.CylinderGeometry(6.5, 6.5, 5, 40, 1, true), new THREE.MeshLambertMaterial({ color: '#2a0810', side: THREE.BackSide })); wall.position.y = 2.5; G.add(wall);
const ceil = new THREE.Mesh(new THREE.CircleGeometry(6.5, 40), new THREE.MeshBasicMaterial({ color: '#0c0306' })); ceil.rotation.x = Math.PI / 2; ceil.position.y = 5; G.add(ceil);
// stars in the ceiling
for (let i = 0; i < 60; i++) { const s = new THREE.Mesh(new THREE.SphereGeometry(.015, 4, 3), new THREE.MeshBasicMaterial({ color: '#ffe9a8' })); const a = Math.random() * 7, r = Math.random() * 6; s.position.set(Math.sin(a) * r, 4.95, Math.cos(a) * r); G.add(s); }
// the screen
const video = document.createElement('video'); video.crossOrigin = 'anonymous'; video.playsInline = true; video.preload = 'none';
const vt = new THREE.VideoTexture(video); vt.colorSpace = THREE.SRGBColorSpace;
const [pc, pg] = mkCanvas(1024, 576); pg.fillStyle = '#000'; pg.fillRect(0, 0, 1024, 576); pg.fillStyle = '#ffd54a'; pg.font = `900 70px ${SANS}`; pg.textAlign = 'center'; pg.fillText('FREAKINATOR CINEMA', 512, 250); pg.font = `700 40px ${SANS}`; pg.fillStyle = '#fff'; pg.fillText('Pick a movie below', 512, 340);
const posterTex = canvasTex(pc);
const screen = new THREE.Mesh(new THREE.PlaneGeometry(6.4, 3.6), new THREE.MeshBasicMaterial({ map: posterTex, toneMapped: false })); screen.position.set(0, 2.6, -5.2); G.add(screen);
box(G, 6.8, .12, .12, MAT.gold, 0, .74, -5.22); box(G, 6.8, .12, .12, MAT.gold, 0, 4.46, -5.22);
for (const sx of [-1, 1]) { const cur = new THREE.Mesh(new THREE.PlaneGeometry(1.2, 4.3), new THREE.MeshLambertMaterial({ color: '#8a1020' })); cur.position.set(sx * 3.75, 2.4, -5.1); G.add(cur); }
const stage = box(G, 7.4, .5, 1.0, MAT.wood, 0, .25, -5.0);
// seats with the family
const seatMat = new THREE.MeshLambertMaterial({ color: '#7a1020' });
const ROWS = [[-1.2, 3], [.4, 4], [2.0, 5]], seated = [];
const FAM = ['stef', 'leanne', 'joe', 'jamie', 'dylan', 'danni', 'kaylee', 'kane', 'cayden', 'quin', 'ross', 'imogen', 'tawni', 'mom'].filter(c => c !== me());
let fi = 0;
for (const [z, n] of ROWS) for (let i = 0; i < n; i++) { const x = (i - (n - 1) / 2) * .85; const seat = new THREE.Group(); seat.position.set(x, z * .12, z); G.add(seat); box(seat, .6, .45, .55, seatMat, 0, .22, 0); box(seat, .6, .65, .12, seatMat, 0, .6, .27);
  if (z === .4 && i === 1) continue; // your seat
  if (fi < FAM.length && Math.random() < .85) { const c = FAM[fi++]; const s = standee(seat, c, hOf(c) * .72, 0, .05, { y: .25 }); s.face = false; s.grp.rotation.y = Math.PI; seated.push(s); person(s, c, { r: 1.2 }); } }
// riser steps
for (const [z] of ROWS) box(G, 4.6, z * .12 + .01, .9, new THREE.MeshLambertMaterial({ color: '#1a0508' }), 0, (z * .12) / 2, z);
// movie picker
const MOVIES = [['casino', 'Casino Freakinator', 'video/casino.mp4'], ['london', 'VR London', 'video/london.mp4']];
const st = station('theatre', 'CINEMA', AX - .42, AZ + .4 - 1.15, 0, 'theatre', { place: 'Rooms', noSign: true });
st.desk = [new THREE.Vector3(0, 1.45, 1.15), new THREE.Vector3(0, 1.9, -4)];
const BTN = MOVIES.map(([k, label, src], i) => { const [c, g] = mkCanvas(512, 120); const m = new THREE.Mesh(new THREE.PlaneGeometry(.6, .14), new THREE.MeshBasicMaterial({ map: canvasTex(c), transparent: true }));
  m.position.set(-.35 + i * .7, .95, .45); m.rotation.x = -.6; st.grp.add(m); PICK.push(m);
  const draw = (on) => { g.clearRect(0, 0, 512, 120); g.fillStyle = on ? '#7a1020' : '#24120a'; rr(g, 4, 4, 504, 112, 22); g.fill(); g.lineWidth = 6; g.strokeStyle = '#ffd54a'; rr(g, 4, 4, 504, 112, 22); g.stroke(); g.fillStyle = '#fff'; g.font = `800 44px ${SANS}`; g.textAlign = 'center'; g.textBaseline = 'middle'; g.fillText((on ? '❚❚ ' : '▶ ') + label, 256, 62); m.material.map.needsUpdate = true; };
  draw(false); m.userData.click = () => play(k, src); return { k, draw }; });
let now = null, musicWas = 0;
function play(k, src) {
  if (now === k) { if (video.paused) video.play(); else video.pause(); BTN.forEach(b => b.draw(b.k === now && !video.paused)); return; }
  now = k; video.src = src; video.currentTime = 0; video.play().catch(() => toast('Tap again to start the movie')); screen.material.map = vt; screen.material.needsUpdate = true;
  if (SAVE.music) { musicWas = 1; toggleMusic(); } BTN.forEach(b => b.draw(b.k === now)); sfx('click');
}
function stop() { video.pause(); now = null; screen.material.map = posterTex; screen.material.needsUpdate = true; BTN.forEach(b => b.draw(false)); if (musicWas && !SAVE.music) toggleMusic(); musicWas = 0; }
A.onExit = stop;
door(G, '◀ CASINO', 'neon', 4.6, 2.6, -Math.PI / 2 - .5, () => goStation('back_theatre'));
const usher = standee(G, 'lounge', 1.6, -3.6, 2.8); person(usher, 'usher', { r: 2.5, onGreet: () => say('usher_hi', 'Usher Bot', 'Welcome to the Freakinator Cinema. Please silence your lightsabers.', { ifQuiet: true }), onTouch: () => say('lounge_ty', 'Usher Bot', 'Thank you. Thank you very much.', { now: true }) });
st.onEnter = () => say('usher_hi', 'Usher Bot', 'Welcome to the Freakinator Cinema. Please silence your lightsabers.', { ifQuiet: true });
KEYS.push(e => { if (RIG.area !== 'theatre') return; if (e.code === 'Digit1') play(...MOVIES[0].slice(0, 1), MOVIES[0][2]); if (e.code === 'Digit2') play(MOVIES[1][0], MOVIES[1][2]); if (e.code === 'Space') { e.preventDefault(); if (now) play(now); else play(MOVIES[0][0], MOVIES[0][2]); } });
BUTTONS.push(k => { if (RIG.area === 'theatre' && k === 'a') { if (now) play(now); else play(MOVIES[0][0], MOVIES[0][2]); } });
// screen light flicker on the seats
onFrame((dt, t) => { if (RIG.area !== 'theatre') return; const k = now && !video.paused ? .7 + Math.sin(t * 7) * .1 + Math.sin(t * 2.3) * .1 : .35; seatMat.color.setRGB(.48 * k + .1, .06 * k, .12 * k); });
