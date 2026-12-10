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
const [pc, pg] = mkCanvas(1024, 576); pg.fillStyle = '#000'; pg.fillRect(0, 0, 1024, 576); pg.fillStyle = '#ffd54a'; pg.font = `900 70px ${SANS}`; pg.textAlign = 'center'; pg.fillText('FREAKINATOR CINEMA', 512, 250); pg.font = `700 40px ${SANS}`; pg.fillStyle = '#fff'; pg.fillText('The movie starts in a moment...', 512, 340); pg.font = `600 32px ${SANS}`; pg.fillStyle = '#ffe9a8'; pg.fillText('or press a big PLAY button in front of you', 512, 410);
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
st.desk = [new THREE.Vector3(0, 1.55, 1.25), new THREE.Vector3(0, 1.45, -4)];
// the remote: a big lit control stand right in front of your seat (and the screen itself is a button too)
const stand = new THREE.Group(); stand.position.set(0, 0, -.55); st.grp.add(stand);
box(stand, .06, 1.0, .06, MAT.gold, 0, .5, .05); box(stand, 1.5, .05, .42, MAT.wood, 0, 1.02, 0);
const BTN = []; let now = null, musicWas = 0;
function bigButton(w, h, x, z, draw, onClick) { const [c, g] = mkCanvas(Math.round(1024 * w / 1.5), Math.round(1024 * h / 1.5)); const t = canvasTex(c);
  const m = new THREE.Mesh(new THREE.BoxGeometry(w, .03, h), [MAT.wood, MAT.wood, new THREE.MeshBasicMaterial({ map: t }), MAT.wood, MAT.gold, MAT.wood]); m.position.set(x, 1.06, z); stand.add(m); PICK.push(m);
  const b = { m, hov: false, redraw() { g.clearRect(0, 0, c.width, c.height); g.fillStyle = b.hov ? '#7a1020' : '#24120a'; rr(g, 0, 0, c.width, c.height, 26); g.fill(); g.lineWidth = 10; g.strokeStyle = b.hov ? '#fff' : '#ffd54a'; rr(g, 5, 5, c.width - 10, c.height - 10, 22); g.stroke();
    g.textAlign = 'center'; g.textBaseline = 'middle'; draw(g, c.width, c.height); t.needsUpdate = true; } };
  m.userData.click = () => { onClick(); sfx('click'); BTN.forEach(x => x.redraw()); }; m.userData.hover = h => { b.hov = !!h; b.redraw(); }; BTN.push(b); b.redraw(); return b; }
stand.rotation.x = .5; stand.position.y = -.05;
MOVIES.forEach(([k, label, src], i) => bigButton(.7, .17, -.37 + i * .74, -.1, (g, W, H) => { const on = now === k; g.fillStyle = on ? '#7dff9a' : '#ffd54a'; g.font = `900 ${Math.round(H * .34)}px ${SANS}`; g.fillText((on ? (video.paused ? '▶ ' : '♪ ') : '▶ ') + label, W / 2, H * .42);
  g.font = `700 ${Math.round(H * .2)}px ${SANS}`; g.fillStyle = '#f3d9b0'; g.fillText(on ? (video.paused ? 'paused' : 'now playing') : 'play this movie', W / 2, H * .78); }, () => play(k, src)));
bigButton(.7, .14, -.37, .08, (g, W, H) => { g.fillStyle = '#fff'; g.font = `900 ${Math.round(H * .42)}px ${SANS}`; g.fillText(!now ? '▶ PLAY' : video.muted ? '🔊 SOUND ON' : video.paused ? '▶ RESUME' : '❚❚ PAUSE', W / 2, H * .52); }, () => { if (!now) play(...MOVIES[0].slice(0, 1), MOVIES[0][2]); else play(now); });
bigButton(.7, .14, .37, .08, (g, W, H) => { g.fillStyle = '#fff'; g.font = `900 ${Math.round(H * .42)}px ${SANS}`; g.fillText('↺ START OVER', W / 2, H * .52); }, () => { if (now) { video.currentTime = 0; video.play().catch(() => {}); } });
// progress bar under the screen
const bar = new THREE.Mesh(new THREE.PlaneGeometry(6.4, .05), new THREE.MeshBasicMaterial({ color: '#ffd54a' })); bar.position.set(0, .76, -5.15); G.add(bar); bar.visible = false;
screen.userData.click = () => { if (!now) play(...MOVIES[0].slice(0, 1), MOVIES[0][2]); else play(now); }; PICK.push(screen);
const redrawAll = () => BTN.forEach(b => b.redraw());
video.addEventListener('play', redrawAll); video.addEventListener('pause', redrawAll); video.addEventListener('ended', () => { const i = MOVIES.findIndex(m => m[0] === now); const n = MOVIES[(i + 1) % MOVIES.length]; play(n[0], n[2]); });
function play(k, src) {
  if (now === k) { if (video.muted) { video.muted = false; video.play().catch(() => {}); } else if (video.paused) video.play().catch(() => {}); else video.pause(); redrawAll(); return; }
  now = k; video.muted = false; video.src = src; video.currentTime = 0; screen.material.map = vt; screen.material.needsUpdate = true;
  // browsers only allow sound after a tap: if they refuse, start it silently and offer SOUND ON
  video.play().catch(() => { video.muted = true; video.play().catch(() => {}); toast('Movie playing with no sound: press SOUND ON (or tap the screen)', 5); redrawAll(); });
  if (SAVE.music) { musicWas = 1; toggleMusic(); } redrawAll(); sfx('click');
}
function stop() { video.pause(); now = null; screen.material.map = posterTex; screen.material.needsUpdate = true; bar.visible = false; if (musicWas && !SAVE.music) toggleMusic(); musicWas = 0; redrawAll(); }
A.onExit = stop;
door(G, '◀ CASINO', 'neon', 4.6, 2.6, -Math.PI / 2 - .5, () => goStation('back_theatre'));
const usher = standee(G, 'lounge', 1.6, -3.6, 2.8); person(usher, 'usher', { r: 2.5, onGreet: () => say('usher_hi', 'Usher Bot', 'Welcome to the Freakinator Cinema. Please silence your lightsabers.', { ifQuiet: true }), onTouch: () => say('lounge_ty', 'Usher Bot', 'Thank you. Thank you very much.', { now: true }) });
st.onEnter = () => { say('usher_hi', 'Usher Bot', 'Welcome to the Freakinator Cinema. Please silence your lightsabers.', { now: true }); setTimeout(() => { if (RIG.area === 'theatre' && !now) play(MOVIES[0][0], MOVIES[0][2]); }, 3500); };
KEYS.push(e => { if (RIG.area !== 'theatre') return; if (e.code === 'Digit1') play(...MOVIES[0].slice(0, 1), MOVIES[0][2]); if (e.code === 'Digit2') play(MOVIES[1][0], MOVIES[1][2]); if (e.code === 'Space') { e.preventDefault(); if (now) play(now); else play(MOVIES[0][0], MOVIES[0][2]); } });
BUTTONS.push(k => { if (RIG.area === 'theatre' && k === 'a') { if (now) play(now); else play(MOVIES[0][0], MOVIES[0][2]); } });
// screen light flicker on the seats
onFrame((dt, t) => { if (RIG.area !== 'theatre') return; if (now && video.duration) { bar.visible = true; const u = video.currentTime / video.duration; bar.scale.x = Math.max(.001, u); bar.position.x = -3.2 + 3.2 * u; } const k = now && !video.paused ? .7 + Math.sin(t * 7) * .1 + Math.sin(t * 2.3) * .1 : .35; seatMat.color.setRGB(.48 * k + .1, .06 * k, .12 * k); });
