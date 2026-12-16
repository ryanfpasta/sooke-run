// Painted textures for the Sooke Fair duck shoot: sky, hills, hedge, reeds, the ducks themselves, wood and the striped awning.
// Everything is drawn here with the canvas, so there are no picture files to download.
import { THREE, mkCanvas, canvasTex, SANS } from './core.js';

const seeded = (() => { let s = 7; return () => (s = (s * 16807) % 2147483647) / 2147483647; })();
const R = (a, b) => a + seeded() * (b - a);
const tex = (c, rep) => { const t = canvasTex(c); if (rep) { t.wrapS = t.wrapT = THREE.RepeatWrapping; t.repeat.set(rep[0], rep[1]); } return t; };

// late-afternoon sky: blue on top, peach at the horizon, soft clouds and a low sun
export const skyTex = (() => { const [c, g] = mkCanvas(2048, 1024), gr = g.createLinearGradient(0, 0, 0, 1024);
  gr.addColorStop(0, '#2a5db0'); gr.addColorStop(.30, '#5aa2e6'); gr.addColorStop(.46, '#a9dcff'); gr.addColorStop(.5, '#ffe7b8'); gr.addColorStop(.56, '#ffd39a'); gr.addColorStop(1, '#ffd39a');
  g.fillStyle = gr; g.fillRect(0, 0, 2048, 1024);
  const sun = g.createRadialGradient(1500, 470, 6, 1500, 470, 260); sun.addColorStop(0, 'rgba(255,250,220,1)'); sun.addColorStop(.12, 'rgba(255,236,170,.95)'); sun.addColorStop(.4, 'rgba(255,200,120,.35)'); sun.addColorStop(1, 'rgba(255,200,120,0)'); g.fillStyle = sun; g.fillRect(1100, 100, 800, 800);
  for (let i = 0; i < 46; i++) { const x = R(0, 2048), y = R(180, 470), s = R(.5, 1.6); g.globalAlpha = R(.35, .75); g.fillStyle = y > 400 ? '#ffe2c0' : '#ffffff';
    for (let k = 0; k < 7; k++) { g.beginPath(); g.ellipse(x + R(-80, 80) * s, y + R(-14, 14) * s, R(40, 95) * s, R(14, 30) * s, 0, 0, 7); g.fill(); } }
  g.globalAlpha = 1; return tex(c); })();

// layered hills with a few pine trees, painted as a ring that goes round the whole fair
export const hillsTex = (() => { const [c, g] = mkCanvas(2048, 256); g.clearRect(0, 0, 2048, 256);
  for (const [col, base, amp, pines] of [['#9fb7c9', 150, 46, 0], ['#7f9fb0', 180, 40, 0], ['#4e7f5a', 214, 30, 1], ['#35693f', 244, 22, 1]]) {
    g.fillStyle = col; g.beginPath(); g.moveTo(0, 256); const ph = R(0, 6), f1 = R(.004, .007), f2 = R(.011, .019);
    for (let x = 0; x <= 2048; x += 8) g.lineTo(x, base - amp * (.55 * Math.sin(x * f1 + ph) + .45 * Math.sin(x * f2 + ph * 2))); g.lineTo(2048, 256); g.fill();
    if (pines) for (let i = 0; i < 70; i++) { const x = R(0, 2048), y = base - amp * (.55 * Math.sin(x * .0055) + .45 * Math.sin(x * .015)) + 6, h = R(16, 34); g.fillStyle = pines === 1 ? '#1f4f2f' : '#17402a';
      g.beginPath(); g.moveTo(x, y - h); g.lineTo(x + h * .3, y); g.lineTo(x - h * .3, y); g.fill(); } }
  const t = tex(c); t.wrapS = THREE.RepeatWrapping; return t; })();

// pond: deep teal with long bright ripples that the scene scrolls
export const waterTex = (() => { const [c, g] = mkCanvas(512, 512), gr = g.createLinearGradient(0, 0, 0, 512); gr.addColorStop(0, '#2c8aa8'); gr.addColorStop(1, '#1d6f8c'); g.fillStyle = gr; g.fillRect(0, 0, 512, 512);
  for (let i = 0; i < 160; i++) { g.globalAlpha = R(.08, .3); g.strokeStyle = Math.random() < .5 ? '#ffffff' : '#ffe3b0'; g.lineWidth = R(1.5, 4); const x = R(0, 512), y = R(0, 512), w = R(20, 90); g.beginPath(); g.moveTo(x, y); g.lineTo(x + w, y); g.stroke(); }
  g.globalAlpha = 1; return tex(c, [18, 18]); })();

// hedge in front of the pond (the ducks pop up from behind it)
export const hedgeTex = (() => { const [c, g] = mkCanvas(1024, 256); g.clearRect(0, 0, 1024, 256);
  g.fillStyle = '#245a2a'; for (let x = -20; x < 1050; x += 18) { g.beginPath(); g.arc(x, 120 + R(-26, 8), R(54, 80), 0, 7); g.fill(); } g.fillRect(0, 130, 1024, 126);
  for (const [col, n, rad] of [['#2f7a35', 260, 26], ['#3d9440', 220, 20], ['#58b34d', 150, 13]]) { g.fillStyle = col; for (let i = 0; i < n; i++) { const x = R(0, 1024), y = R(40, 250); g.beginPath(); g.ellipse(x, y, rad, rad * .6, R(0, 3), 0, 7); g.fill(); } }
  for (let i = 0; i < 46; i++) { const x = R(10, 1010), y = R(60, 220); g.fillStyle = ['#ff5a7a', '#ffd23f', '#ffffff', '#ff9a3c'][i % 4]; g.beginPath(); g.arc(x, y, R(5, 8), 0, 7); g.fill(); g.fillStyle = '#ffe9a8'; g.beginPath(); g.arc(x, y, 2.4, 0, 7); g.fill(); }
  g.globalCompositeOperation = 'destination-in'; const m = g.createLinearGradient(0, 0, 0, 256); m.addColorStop(0, 'rgba(0,0,0,0)'); m.addColorStop(.12, 'rgba(0,0,0,1)'); g.fillStyle = m; g.fillRect(0, 0, 1024, 256); g.globalCompositeOperation = 'source-over';
  return tex(c); })();

// a clump of reeds with cattail heads
export const reedTex = (() => { const [c, g] = mkCanvas(256, 512); g.clearRect(0, 0, 256, 512);
  for (let i = 0; i < 26; i++) { const x = R(30, 226), h = R(260, 500), bend = R(-40, 40); g.strokeStyle = ['#5f8a2f', '#7aa63a', '#4a7326'][i % 3]; g.lineWidth = R(4, 8); g.lineCap = 'round'; g.beginPath(); g.moveTo(x, 512); g.quadraticCurveTo(x + bend * .3, 512 - h * .6, x + bend, 512 - h); g.stroke();
    if (i % 5 === 0) { g.strokeStyle = '#5a3a1e'; g.lineWidth = 15; g.beginPath(); g.moveTo(x + bend, 512 - h); g.lineTo(x + bend * 1.05, 512 - h - 46); g.stroke(); } }
  return tex(c); })();

export const woodTex = (() => { const [c, g] = mkCanvas(512, 256); g.fillStyle = '#8a4f24'; g.fillRect(0, 0, 512, 256);
  for (let i = 0; i < 8; i++) { g.fillStyle = i % 2 ? '#94582a' : '#7f471f'; g.fillRect(0, i * 32, 512, 30); g.fillStyle = 'rgba(40,20,5,.35)'; g.fillRect(0, i * 32 + 30, 512, 2); }
  for (let i = 0; i < 90; i++) { g.strokeStyle = `rgba(50,25,8,${R(.08, .22)})`; g.lineWidth = R(1, 2.2); const y = R(0, 256), x = R(0, 512); g.beginPath(); g.moveTo(x, y); g.lineTo(x + R(60, 220), y + R(-2, 2)); g.stroke(); }
  return tex(c, [3, 1]); })();

// red and white striped awning, with a scalloped front edge
export const awningTex = (() => { const [c, g] = mkCanvas(1024, 256); for (let i = 0; i < 16; i++) { g.fillStyle = i % 2 ? '#fff6e6' : '#d8202f'; g.fillRect(i * 64, 0, 64, 256); }
  g.fillStyle = 'rgba(0,0,0,.08)'; for (let i = 0; i < 16; i++) g.fillRect(i * 64 + 56, 0, 8, 256); return tex(c); })();
export const valanceTex = (() => { const [c, g] = mkCanvas(1024, 128); g.clearRect(0, 0, 1024, 128);
  for (let i = 0; i < 16; i++) { g.fillStyle = i % 2 ? '#fff6e6' : '#d8202f'; g.beginPath(); g.moveTo(i * 64, 0); g.lineTo(i * 64 + 64, 0); g.lineTo(i * 64 + 64, 70); g.arc(i * 64 + 32, 70, 32, 0, Math.PI); g.closePath(); g.fill(); }
  return tex(c); })();

export const bannerTex = (() => { const [c, g] = mkCanvas(1024, 256); g.fillStyle = '#1b6e3a'; g.fillRect(0, 0, 1024, 256); g.strokeStyle = '#ffd54a'; g.lineWidth = 10; g.strokeRect(10, 10, 1004, 236);
  g.fillStyle = '#ffd54a'; g.textAlign = 'center'; g.textBaseline = 'middle'; g.font = `900 110px ${SANS}`; g.fillText('SOOKE FAIR', 512, 84); g.fillStyle = '#fff'; g.font = `900 92px ${SANS}`; g.fillText('DUCK SHOOT', 512, 188); return tex(c); })();

// the picture on the casino door
export const duckDoorPic = (() => { const [c, g] = mkCanvas(512, 860), gr = g.createLinearGradient(0, 0, 0, 860); gr.addColorStop(0, '#3d7fd0'); gr.addColorStop(.55, '#ffe2a8'); gr.addColorStop(1, '#3a8a4a'); g.fillStyle = gr; g.fillRect(0, 0, 512, 860);
  g.fillStyle = '#2c8aa8'; g.fillRect(0, 560, 512, 300); g.fillStyle = '#23602c'; for (let i = 0; i < 14; i++) { g.beginPath(); g.arc(i * 40, 620, 50, 0, 7); g.fill(); }
  for (const [x, y, s] of [[140, 220, 1], [330, 330, 1.25], [230, 450, .8]]) { g.save(); g.translate(x, y); g.scale(s, s); g.fillStyle = '#1b1b1f'; g.beginPath(); g.ellipse(0, 0, 46, 24, -.2, 0, 7); g.fill(); g.beginPath(); g.arc(44, -14, 15, 0, 7); g.fill(); g.beginPath(); g.moveTo(-10, -6); g.lineTo(-50, -52); g.lineTo(-62, -14); g.fill(); g.restore(); }
  g.strokeStyle = '#ff3b3b'; g.lineWidth = 6; g.beginPath(); g.arc(256, 400, 62, 0, 7); g.moveTo(256, 316); g.lineTo(256, 484); g.moveTo(172, 400); g.lineTo(340, 400); g.stroke();
  g.fillStyle = '#fff'; g.font = `900 66px ${SANS}`; g.textAlign = 'center'; g.fillText('DUCK', 256, 90); g.fillText('SHOOT', 256, 160); return canvasTex(c); })();

// ---- the ducks: five poses each (three flaps, hit, falling) in four kinds ----
const KINDS = {
  mallard: { head: '#1f8a45', body: '#a3a39b', breast: '#8a4f2a', wing: '#6e5a46', wing2: '#4c3d30', beak: '#f2c21b', ring: '#ffffff' },
  redhead: { head: '#b23a1f', body: '#8f8f8a', breast: '#5d3a22', wing: '#5a544c', wing2: '#3c3832', beak: '#e6dfa0', ring: '#f6f6f0' },
  blue: { head: '#1d3f9a', body: '#3d4f86', breast: '#27336a', wing: '#2c3d78', wing2: '#1d2a58', beak: '#f0a020', ring: '#c4d6ff' },
  gold: { head: '#f0b21a', body: '#ffd447', breast: '#ffb800', wing: '#fff1a8', wing2: '#ffd447', beak: '#ff7a00', ring: '#ffffff' },
};
function wingPath(g, pose, back) { const o = back ? 8 : 0; g.beginPath();
  if (pose === 0) { g.moveTo(-8 + o, -14); g.lineTo(-24 + o, -104); g.lineTo(-62 + o, -66); g.lineTo(-52 + o, -8); }
  else if (pose === 1) { g.moveTo(-8 + o, -14); g.lineTo(-96 + o, -44); g.lineTo(-84 + o, 4); g.lineTo(-40 + o, 6); }
  else if (pose === 2) { g.moveTo(-8 + o, -10); g.lineTo(-62 + o, 52); g.lineTo(-96 + o, 18); g.lineTo(-50 + o, -4); }
  else { g.moveTo(-8 + o, -14); g.lineTo(-30 + o, -100); g.lineTo(-72 + o, -88); g.lineTo(-54 + o, -6); }
  g.closePath(); }
function drawDuck(g, K, pose) {
  g.clearRect(0, 0, 256, 256); g.save(); g.translate(122, 146); if (pose === 4) g.rotate(1.0);
  g.lineJoin = 'round'; g.lineWidth = 6; g.strokeStyle = '#17120f';
  g.fillStyle = K.wing2; wingPath(g, pose === 4 ? 3 : pose, true); g.fill(); g.stroke();
  g.fillStyle = K.wing; g.beginPath(); g.moveTo(-58, -4); g.lineTo(-104, -26); g.lineTo(-98, 12); g.closePath(); g.fill(); g.stroke(); // tail
  g.fillStyle = K.body; g.beginPath(); g.ellipse(-4, 6, 68, 38, 0, 0, 7); g.fill(); g.stroke();
  g.fillStyle = K.breast; g.beginPath(); g.ellipse(30, 14, 34, 26, 0, 0, 7); g.fill();
  g.fillStyle = K.ring; g.fillRect(48, -30, 24, 9);
  g.fillStyle = K.head; g.beginPath(); g.ellipse(60, -50, 26, 24, 0, 0, 7); g.fill(); g.stroke();
  g.fillStyle = K.beak; g.beginPath(); if (pose === 3) { g.moveTo(80, -58); g.lineTo(122, -66); g.lineTo(116, -52); g.lineTo(122, -44); g.lineTo(80, -40); } else { g.moveTo(80, -54); g.lineTo(120, -50); g.lineTo(116, -40); g.lineTo(80, -40); } g.closePath(); g.fill(); g.stroke();
  g.fillStyle = '#fff'; g.beginPath(); g.arc(66, -58, 9, 0, 7); g.fill(); g.lineWidth = 3; g.stroke(); g.fillStyle = '#111'; g.beginPath(); g.arc(69, -58, 4.2, 0, 7); g.fill();
  if (pose === 3 || pose === 4) { g.strokeStyle = '#111'; g.lineWidth = 4; g.beginPath(); g.moveTo(60, -65); g.lineTo(74, -51); g.moveTo(74, -65); g.lineTo(60, -51); g.stroke(); } // dizzy X eye
  g.lineWidth = 6; g.strokeStyle = '#17120f'; g.fillStyle = K.wing; wingPath(g, pose === 4 ? 2 : pose, false); g.fill(); g.stroke();
  if (K === KINDS.gold) { g.fillStyle = 'rgba(255,255,255,.9)'; for (const [x, y] of [[-70, -70], [96, -90], [-96, 40], [90, 30]]) { g.beginPath(); g.moveTo(x, y - 14); g.lineTo(x + 4, y - 4); g.lineTo(x + 14, y); g.lineTo(x + 4, y + 4); g.lineTo(x, y + 14); g.lineTo(x - 4, y + 4); g.lineTo(x - 14, y); g.lineTo(x - 4, y - 4); g.fill(); } }
  g.restore(); }
export const DUCK = {}; for (const k in KINDS) { DUCK[k] = [0, 1, 2, 3, 4].map(p => { const [c, g] = mkCanvas(256, 256); drawDuck(g, KINDS[k], p); return canvasTex(c); }); }
export const DUCK_KINDS = Object.keys(KINDS);
