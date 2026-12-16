// Painted textures for the London duck shoot: sky, skyline, Thames, wall, railings, the ducks themselves, wood and the striped awning.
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

// ---- London landmarks, drawn small helpers (1 px = 19 cm on the ring, so nothing is stretched) ----
const tower = (g, x, base, w, h, col, topStyle = 'spire') => { g.fillStyle = col; g.fillRect(x - w / 2, base - h, w, h); if (topStyle === 'spire') { g.beginPath(); g.moveTo(x - w / 2 - 2, base - h); g.lineTo(x, base - h - w * 1.6); g.lineTo(x + w / 2 + 2, base - h); g.fill(); } };
function bigBen(g, x, base, col, lit) { const w = 22; g.fillStyle = col; g.fillRect(x - w / 2, base - 140, w, 140); g.fillRect(x - w / 2 - 3, base - 118, w + 6, 8); g.fillRect(x - w / 2 - 2, base - 104, w + 4, 62); // belfry and clock stage
  g.beginPath(); g.moveTo(x - w / 2 - 3, base - 150); g.lineTo(x, base - 196); g.lineTo(x + w / 2 + 3, base - 150); g.fill(); g.fillRect(x - w / 2 - 3, base - 152, w + 6, 36); for (const dx of [-w / 2 - 3, w / 2 + 3]) { g.beginPath(); g.moveTo(x + dx - 2, base - 116); g.lineTo(x + dx, base - 134); g.lineTo(x + dx + 2, base - 116); g.fill(); }
  g.fillStyle = lit ? '#fff4c0' : '#f4ecd8'; g.beginPath(); g.arc(x, base - 76, 8.5, 0, 7); g.fill(); g.strokeStyle = '#222'; g.lineWidth = 1.5; g.beginPath(); g.moveTo(x, base - 76); g.lineTo(x, base - 82); g.moveTo(x, base - 76); g.lineTo(x + 4, base - 74); g.stroke(); }
function parliament(g, x0, x1, base, col) { g.fillStyle = col; g.fillRect(x0, base - 52, x1 - x0, 52); for (let x = x0 + 8; x < x1 - 6; x += 16) { g.beginPath(); g.moveTo(x - 5, base - 52); g.lineTo(x, base - 74 - ((x * 7) % 12)); g.lineTo(x + 5, base - 52); g.fill(); g.fillRect(x - 4, base - 62, 8, 12); }
  g.fillStyle = 'rgba(255,225,150,.75)'; for (let x = x0 + 4; x < x1 - 4; x += 9) for (const y of [base - 40, base - 24, base - 10]) g.fillRect(x, y, 3, 5); }
function eye(g, x, base, col) { const r = 74, cy = base - r - 4; g.strokeStyle = col; g.lineWidth = 4; g.beginPath(); g.arc(x, cy, r, 0, 7); g.stroke(); g.beginPath(); g.arc(x, cy, r - 7, 0, 7); g.stroke(); g.lineWidth = 1.2; for (let i = 0; i < 24; i++) { const a = i * Math.PI / 12; g.beginPath(); g.moveTo(x, cy); g.lineTo(x + Math.cos(a) * r, cy + Math.sin(a) * r); g.stroke(); }
  g.lineWidth = 6; g.beginPath(); g.moveTo(x, cy); g.lineTo(x - 26, base); g.moveTo(x, cy); g.lineTo(x + 26, base); g.stroke(); g.fillStyle = '#fff'; for (let i = 0; i < 24; i++) { const a = i * Math.PI / 12; g.fillRect(x + Math.cos(a) * r - 3, cy + Math.sin(a) * r - 3, 6, 6); } }
function towerBridge(g, x, base, col) { const gap = 150; for (const sx of [-1, 1]) { const tx = x + sx * gap / 2; g.fillStyle = col; g.fillRect(tx - 17, base - 96, 34, 96); for (const dx of [-17, 17]) { g.beginPath(); g.moveTo(tx + dx - 5, base - 96); g.lineTo(tx + dx, base - 118); g.lineTo(tx + dx + 5, base - 96); g.fill(); } g.beginPath(); g.moveTo(tx - 14, base - 96); g.lineTo(tx, base - 136); g.lineTo(tx + 14, base - 96); g.fill(); }
  g.fillStyle = '#2e63b8'; g.fillRect(x - gap / 2, base - 70, gap, 7); g.fillRect(x - gap / 2, base - 20, gap, 10); g.strokeStyle = '#2e63b8'; g.lineWidth = 3; for (const sx of [-1, 1]) { g.beginPath(); g.moveTo(x + sx * gap / 2, base - 60); g.quadraticCurveTo(x + sx * (gap / 2 + 70), base - 20, x + sx * (gap / 2 + 130), base - 14); g.stroke(); }
  g.fillStyle = '#2e63b8'; g.fillRect(x + gap / 2 + 17, base - 14, 140, 8); g.fillRect(x - gap / 2 - 157, base - 14, 140, 8); g.fillStyle = 'rgba(255,225,150,.8)'; for (const sx of [-1, 1]) for (const yy of [-84, -64, -44]) g.fillRect(x + sx * gap / 2 - 3, base + yy, 6, 9); }
export const skylineTex = (() => { const [c, g] = mkCanvas(2048, 256); g.clearRect(0, 0, 2048, 256); const FR = 1024;
  const rowOf = (col, a, b, n) => { g.fillStyle = col; for (let x = 0; x < 2048; x += R(a, b)) { const w = R(a, b * 1.6), h = R(n * .4, n); g.fillRect(x, 256 - h, w, h); } };
  rowOf('#b6a7bd', 18, 40, 62); rowOf('#8e86a4', 16, 36, 48);
  for (const [x, col] of [[330, '#7f7a9a'], [1600, '#7f7a9a'], [1900, '#7f7a9a']]) { g.fillStyle = col; g.beginPath(); g.moveTo(x - 16, 256); g.lineTo(x, 256 - 150); g.lineTo(x + 16, 256); g.fill(); g.fillRect(x - 3, 256 - 160, 6, 14); } // the Shard (three of them, spread round)
  g.fillStyle = '#7f7a9a'; g.beginPath(); g.ellipse(1700, 256 - 54, 18, 54, 0, 0, 7); g.fill(); // the Gherkin
  g.fillStyle = '#7a7596'; g.beginPath(); g.arc(560, 256 - 60, 34, Math.PI, 0); g.fill(); g.fillRect(526, 256 - 60, 68, 60); g.fillRect(558, 256 - 112, 4, 24); tower(g, 530, 256, 14, 88, '#7a7596'); tower(g, 590, 256, 14, 88, '#7a7596'); // St Paul's
  eye(g, FR - 220, 256, '#5a5878'); parliament(g, FR - 40, FR + 160, 256, '#5e5a7c'); bigBen(g, FR - 52, 256, '#55516f', true); towerBridge(g, FR + 450, 256, '#4a4768');
  bigBen(g, 1880, 256, '#55516f', true); parliament(g, 1900, 2048, 256, '#5e5a7c'); eye(g, 130, 256, '#5a5878'); towerBridge(g, 1330 + 380, 256, '#4a4768');
  g.fillStyle = '#4a4768'; g.fillRect(0, 240, 2048, 16); const t = tex(c); t.wrapS = THREE.RepeatWrapping; return t; })();

// the Thames: murky green-grey with pale ripples that the scene scrolls
export const waterTex = (() => { const [c, g] = mkCanvas(512, 512), gr = g.createLinearGradient(0, 0, 0, 512); gr.addColorStop(0, '#5d7a78'); gr.addColorStop(1, '#43615f'); g.fillStyle = gr; g.fillRect(0, 0, 512, 512);
  for (let i = 0; i < 160; i++) { g.globalAlpha = R(.08, .28); g.strokeStyle = Math.random() < .5 ? '#e9eef0' : '#ffe0b0'; g.lineWidth = R(1.5, 4); const x = R(0, 512), y = R(0, 512), w = R(20, 90); g.beginPath(); g.moveTo(x, y); g.lineTo(x + w, y); g.stroke(); }
  g.globalAlpha = 1; return tex(c, [18, 18]); })();

// the Embankment wall in front of the river (the ducks pop up from behind it): stone blocks, coping on top, a few flower boxes
export const wallTex = (() => { const [c, g] = mkCanvas(1024, 256); g.clearRect(0, 0, 1024, 256); g.fillStyle = '#8a8478'; g.fillRect(0, 40, 1024, 216);
  for (let y = 0; y < 5; y++) for (let x = -1; x < 9; x++) { g.fillStyle = ['#9a9486', '#8a8478', '#a39d8f', '#7f796d'][(x + y * 2 + 8) % 4]; const ox = y % 2 ? 64 : 0; g.fillRect(x * 128 + ox + 3, 48 + y * 42 + 3, 122, 36); }
  for (let i = 0; i < 400; i++) { g.fillStyle = `rgba(0,0,0,${R(.03, .12)})`; g.fillRect(R(0, 1024), R(40, 256), R(2, 14), R(2, 6)); } g.fillStyle = '#b8b2a2'; g.fillRect(0, 22, 1024, 28); g.fillStyle = 'rgba(0,0,0,.25)'; g.fillRect(0, 48, 1024, 4);
  for (const x of [120, 560, 900]) { g.fillStyle = '#5a3418'; g.fillRect(x - 60, 6, 120, 22); for (let k = 0; k < 14; k++) { g.fillStyle = ['#e63b5a', '#ffd23f', '#ffffff', '#c0a0ff'][k % 4]; g.beginPath(); g.arc(x - 55 + k * 8.5, 4 + R(-4, 4), R(4, 7), 0, 7); g.fill(); g.fillStyle = '#2f7a35'; g.fillRect(x - 56 + k * 8.5, 8, 4, 10); } }
  return tex(c); })();

// black iron railings with gold spear tips
export const railTex = (() => { const [c, g] = mkCanvas(256, 256); g.clearRect(0, 0, 256, 256); g.fillStyle = '#15151a'; g.fillRect(0, 60, 256, 8); g.fillRect(0, 196, 256, 10); for (let i = 0; i < 12; i++) { const x = 10 + i * 21; g.fillRect(x - 3, 40, 6, 216); g.beginPath(); g.moveTo(x - 7, 40); g.lineTo(x, 8); g.lineTo(x + 7, 40); g.fill(); g.fillStyle = '#d9a93e'; g.beginPath(); g.moveTo(x - 3, 22); g.lineTo(x, 8); g.lineTo(x + 3, 22); g.fill(); g.fillStyle = '#15151a'; } return tex(c); })();
// a Victorian lamp post and a red telephone box, as flat standees round the edge
export const lampTex = (() => { const [c, g] = mkCanvas(128, 512); g.clearRect(0, 0, 128, 512); const gl = g.createRadialGradient(64, 70, 4, 64, 70, 60); gl.addColorStop(0, 'rgba(255,230,160,.95)'); gl.addColorStop(1, 'rgba(255,200,100,0)'); g.fillStyle = gl; g.fillRect(0, 0, 128, 150);
  g.fillStyle = '#10261c'; g.fillRect(58, 130, 12, 382); g.fillRect(50, 460, 28, 52); g.fillRect(54, 120, 20, 14); g.fillStyle = '#fff2b0'; g.beginPath(); g.moveTo(46, 52); g.lineTo(82, 52); g.lineTo(74, 112); g.lineTo(54, 112); g.fill(); g.strokeStyle = '#10261c'; g.lineWidth = 5; g.stroke(); g.fillStyle = '#10261c'; g.beginPath(); g.moveTo(40, 54); g.lineTo(64, 28); g.lineTo(88, 54); g.fill(); return tex(c); })();
export const phoneTex = (() => { const [c, g] = mkCanvas(192, 320); g.fillStyle = '#c4161c'; g.fillRect(8, 30, 176, 290); g.beginPath(); g.moveTo(8, 30); g.quadraticCurveTo(96, -14, 184, 30); g.fill(); g.fillStyle = '#ffe9a8'; for (let r = 0; r < 3; r++) for (let k = 0; k < 2; k++) g.fillRect(24 + k * 76, 62 + r * 72, 64, 58); g.fillStyle = '#7a0d12'; g.fillRect(8, 30, 176, 10); g.fillStyle = '#fff'; g.font = `900 22px ${SANS}`; g.textAlign = 'center'; g.textBaseline = 'middle'; g.fillText('TELEPHONE', 96, 52); return tex(c); })();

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

export const bannerTex = (() => { const [c, g] = mkCanvas(1024, 256); g.fillStyle = '#1b2f7a'; g.fillRect(0, 0, 1024, 256); g.strokeStyle = '#c8102e'; g.lineWidth = 14; g.strokeRect(12, 12, 1000, 232); g.strokeStyle = '#fff'; g.lineWidth = 5; g.strokeRect(24, 24, 976, 208);
  g.fillStyle = '#ffd54a'; g.textAlign = 'center'; g.textBaseline = 'middle'; g.font = `900 104px ${SANS}`; g.fillText('AY UP ME DUCK!', 512, 84); g.fillStyle = '#fff'; g.font = `900 80px ${SANS}`; g.fillText('LONDON DUCK SHOOT', 512, 188); return tex(c); })();

// the picture on the casino door
export const duckDoorPic = (() => { const [c, g] = mkCanvas(512, 860), gr = g.createLinearGradient(0, 0, 0, 860); gr.addColorStop(0, '#2a3f86'); gr.addColorStop(.5, '#f0a46a'); gr.addColorStop(.7, '#ffd9a0'); gr.addColorStop(1, '#43615f'); g.fillStyle = gr; g.fillRect(0, 0, 512, 860);
  g.fillStyle = '#5a5470'; g.fillRect(0, 560, 512, 80); g.fillStyle = '#43615f'; g.fillRect(0, 640, 512, 220);
  g.save(); g.translate(120, 640); g.scale(1.9, 1.9); bigBen(g, 0, 0, '#3a3652', true); g.restore();
  g.save(); g.translate(340, 640); g.scale(1.1, 1.1); parliament(g, 0, 150, 0, '#443f60'); g.restore();
  for (const [x, y, s2] of [[170, 270, 1], [350, 360, 1.2], [250, 470, .8]]) { g.save(); g.translate(x, y); g.scale(s2, s2); g.fillStyle = '#1b1b1f'; g.beginPath(); g.ellipse(0, 0, 46, 24, -.2, 0, 7); g.fill(); g.beginPath(); g.arc(44, -14, 15, 0, 7); g.fill(); g.beginPath(); g.moveTo(-10, -6); g.lineTo(-50, -52); g.lineTo(-62, -14); g.fill(); g.fillRect(30, -44, 28, 20); g.restore(); }
  g.strokeStyle = '#ff3b3b'; g.lineWidth = 6; g.beginPath(); g.arc(256, 400, 62, 0, 7); g.moveTo(256, 316); g.lineTo(256, 484); g.moveTo(172, 400); g.lineTo(340, 400); g.stroke();
  g.fillStyle = '#fff'; g.font = `900 66px ${SANS}`; g.textAlign = 'center'; g.fillText('DUCK', 256, 90); g.fillText('SHOOT', 256, 160); g.fillStyle = '#ffd54a'; g.font = `900 46px ${SANS}`; g.fillText('AY UP ME DUCK!', 256, 810); return canvasTex(c); })();

// ---- the ducks: five poses each (three flaps, hit, falling) in four kinds ----
const KINDS = {
  mallard: { head: '#1f8a45', body: '#1f2c52', breast: '#2c3d70', wing: '#26356a', wing2: '#17223f', beak: '#f2c21b', ring: '#ffffff', suit: 'bobby' }, // London bobby
  redhead: { head: '#b23a1f', body: '#b3201f', breast: '#d63a2c', wing: '#9a1c1c', wing2: '#6f1010', beak: '#e6dfa0', ring: '#f6f6f0', suit: 'beefeater' }, // Beefeater
  blue: { head: '#1d3f9a', body: '#c4161c', breast: '#d82a2a', wing: '#a81216', wing2: '#780d10', beak: '#f0a020', ring: '#c4d6ff', suit: 'guard' }, // King's Guard
  robin: { head: '#8a5a32', body: '#2f7a35', breast: '#3d9440', wing: '#27682d', wing2: '#1c4d20', beak: '#e6a020', ring: '#ffffff', suit: 'robin' }, // Robin Hood (for Leanne, from Nottingham)
  pearly: { head: '#6b4a2a', body: '#1b1b22', breast: '#2a2a33', wing: '#2a2a33', wing2: '#14141a', beak: '#f2c21b', ring: '#ffffff', suit: 'pearly' }, // Pearly King (Cockney)
  punk: { head: '#c23a8a', body: '#16161a', breast: '#26262c', wing: '#2c2c34', wing2: '#101014', beak: '#ffd23f', ring: '#ffffff', suit: 'punk' }, // King's Road punk
  gold: { head: '#f0b21a', body: '#7a2a9a', breast: '#f3efe6', wing: '#8a3aaa', wing2: '#5c1c78', beak: '#ff7a00', ring: '#ffffff', suit: 'royal' }, // the royal duck
};
function costume(g, K, part) { const hx = 60, hy = -50; const S = K.suit;
  if (part === 'body') { g.lineWidth = 3; g.strokeStyle = '#17120f';
    if (S === 'bobby') { g.fillStyle = '#c0c8d8'; for (const y of [-12, 0, 12]) { g.beginPath(); g.arc(30, y + 8, 3.5, 0, 7); g.fill(); } }
    if (S === 'beefeater') { g.fillStyle = '#e8c04a'; g.fillRect(-30, -4, 72, 6); g.fillRect(-30, 20, 72, 6); g.fillStyle = '#fff'; g.font = '900 16px sans-serif'; g.textAlign = 'center'; g.fillText('ER', 8, 18); }
    if (S === 'guard') { g.fillStyle = '#f2f0e8'; g.fillRect(-24, 16, 68, 8); g.fillStyle = '#e8c04a'; for (const x of [-10, 6, 22]) { g.beginPath(); g.arc(x, -4, 3.5, 0, 7); g.fill(); } }
    if (S === 'robin') { g.fillStyle = '#6a3c1c'; g.fillRect(-34, 8, 76, 9); g.fillStyle = '#ffd23f'; g.fillRect(2, 6, 12, 13); g.fillStyle = '#3d9440'; g.beginPath(); g.moveTo(-34, 26); for (let x = -34; x <= 42; x += 12) { g.lineTo(x + 6, 36); g.lineTo(x + 12, 26); } g.fill(); g.strokeStyle = '#6a3c1c'; g.lineWidth = 5; g.beginPath(); g.moveTo(-58, -34); g.lineTo(-40, 6); g.stroke(); g.strokeStyle = '#e8dcc0'; g.lineWidth = 2; for (const dx of [-3, 2, 7]) { g.beginPath(); g.moveTo(-58 + dx, -40); g.lineTo(-58 + dx, -34); g.stroke(); } }
    if (S === 'pearly') { g.fillStyle = '#f6f2e8'; for (const [x, y] of [[-18, -10], [-6, -18], [8, -8], [22, -14], [-12, 6], [4, 10], [18, 4], [30, 12], [-22, 18], [12, 22]]) { g.beginPath(); g.arc(x, y, 3.4, 0, 7); g.fill(); } g.strokeStyle = '#f6f2e8'; g.lineWidth = 2; g.beginPath(); g.moveTo(-30, 22); g.quadraticCurveTo(8, 34, 44, 22); g.stroke(); }
    if (S === 'punk') { g.fillStyle = '#c8ccd6'; for (const [x, y] of [[-20, -6], [-6, 4], [10, -10], [24, 2], [0, 16], [30, 16]]) { g.beginPath(); g.arc(x, y, 3, 0, 7); g.fill(); } g.strokeStyle = '#ff4aa0'; g.lineWidth = 3; g.beginPath(); g.moveTo(-30, 14); g.lineTo(-10, 22); g.lineTo(10, 14); g.lineTo(30, 22); g.lineTo(44, 14); g.stroke(); }
    if (S === 'royal') { g.fillStyle = '#f3efe6'; g.beginPath(); g.ellipse(40, 4, 22, 34, .2, 0, 7); g.fill(); g.fillStyle = '#17120f'; for (const [x, y] of [[34, -12], [46, 0], [36, 14], [48, 20]]) { g.beginPath(); g.ellipse(x, y, 2.6, 5, 0, 0, 7); g.fill(); } } }
  if (part === 'neck' && S === 'beefeater') { g.fillStyle = '#fff'; g.strokeStyle = '#17120f'; g.lineWidth = 3; g.beginPath(); for (let i = 0; i <= 12; i++) { const a = Math.PI * (i / 12); g.lineTo(hx + 4 + Math.cos(a) * 30, -26 + Math.sin(a) * 11 + (i % 2 ? 4 : 0)); } g.closePath(); g.fill(); g.stroke(); }
  if (part === 'hat') { g.lineWidth = 4; g.strokeStyle = '#17120f'; g.lineJoin = 'round';
    if (S === 'bobby') { g.fillStyle = '#18213f'; g.beginPath(); g.ellipse(hx + 2, -66, 31, 7, 0, 0, 7); g.fill(); g.stroke(); g.beginPath(); g.moveTo(hx - 24, -66); g.quadraticCurveTo(hx - 26, -112, hx + 4, -116); g.quadraticCurveTo(hx + 30, -112, hx + 28, -66); g.closePath(); g.fill(); g.stroke(); g.fillStyle = '#18213f'; g.beginPath(); g.arc(hx + 3, -120, 6, 0, 7); g.fill(); g.stroke(); g.fillStyle = '#e8e8ee'; g.beginPath(); g.arc(hx + 4, -88, 8, 0, 7); g.fill(); g.stroke(); }
    if (S === 'beefeater') { g.fillStyle = '#a81216'; g.beginPath(); g.moveTo(hx - 24, -66); g.lineTo(hx - 30, -100); g.lineTo(hx + 36, -100); g.lineTo(hx + 30, -66); g.closePath(); g.fill(); g.stroke(); g.beginPath(); g.ellipse(hx + 3, -100, 33, 8, 0, 0, 7); g.fill(); g.stroke(); g.fillStyle = '#1b2f7a'; g.fillRect(hx - 27, -78, 60, 9); g.fillStyle = '#fff'; g.beginPath(); g.arc(hx + 3, -74, 5, 0, 7); g.fill(); g.fillStyle = '#c8102e'; g.beginPath(); g.arc(hx + 3, -74, 2.5, 0, 7); g.fill(); }
    if (S === 'guard') { g.fillStyle = '#1b1b1f'; g.beginPath(); g.moveTo(hx - 24, -64); g.quadraticCurveTo(hx - 34, -112, hx - 20, -136); g.quadraticCurveTo(hx + 4, -150, hx + 28, -136); g.quadraticCurveTo(hx + 38, -112, hx + 28, -64); g.closePath(); g.fill(); g.stroke(); g.strokeStyle = '#3a3a42'; g.lineWidth = 2; for (let i = 0; i < 16; i++) { const x = hx - 22 + i * 3.2, y = -70 - (i % 5) * 13; g.beginPath(); g.moveTo(x, y); g.lineTo(x - 3, y - 8); g.stroke(); } g.fillStyle = '#d82a2a'; g.strokeStyle = '#17120f'; g.lineWidth = 3; g.fillRect(hx + 22, -138, 8, 26); g.strokeRect(hx + 22, -138, 8, 26); g.strokeStyle = '#e8c04a'; g.lineWidth = 4; g.beginPath(); g.moveTo(hx - 22, -68); g.quadraticCurveTo(hx + 4, -40, hx + 28, -68); g.stroke(); }
    if (S === 'robin') { g.fillStyle = '#2f7a35'; g.beginPath(); g.ellipse(hx + 2, -66, 30, 7, 0, 0, 7); g.fill(); g.stroke(); g.beginPath(); g.moveTo(hx - 22, -66); g.quadraticCurveTo(hx - 20, -100, hx + 14, -112); g.quadraticCurveTo(hx + 4, -98, hx + 30, -66); g.closePath(); g.fill(); g.stroke(); g.fillStyle = '#d8202f'; g.beginPath(); g.moveTo(hx + 6, -90); g.quadraticCurveTo(hx - 12, -128, hx - 34, -122); g.quadraticCurveTo(hx - 14, -110, hx + 6, -82); g.closePath(); g.fill(); g.stroke(); }
    if (S === 'pearly') { g.fillStyle = '#8b8a82'; g.beginPath(); g.moveTo(hx - 26, -64); g.quadraticCurveTo(hx - 22, -98, hx + 8, -98); g.quadraticCurveTo(hx + 34, -96, hx + 34, -64); g.closePath(); g.fill(); g.stroke(); g.fillStyle = '#6f6e66'; g.beginPath(); g.ellipse(hx + 30, -66, 14, 5, 0, 0, 7); g.fill(); g.stroke(); g.fillStyle = '#f6f2e8'; g.beginPath(); g.arc(hx + 4, -82, 4.5, 0, 7); g.fill(); }
    if (S === 'punk') { g.fillStyle = '#ff4aa0'; g.beginPath(); g.moveTo(hx - 22, -66); for (let i = 0; i < 6; i++) { const x = hx - 22 + i * 9; g.lineTo(x + 2, -124 + (i % 2) * 8); g.lineTo(x + 8, -70); } g.lineTo(hx + 28, -66); g.closePath(); g.fill(); g.stroke(); }
    if (S === 'royal') { g.fillStyle = '#ffd23f'; g.beginPath(); g.moveTo(hx - 22, -66); g.lineTo(hx - 26, -100); g.lineTo(hx - 12, -86); g.lineTo(hx + 2, -106); g.lineTo(hx + 16, -86); g.lineTo(hx + 30, -100); g.lineTo(hx + 26, -66); g.closePath(); g.fill(); g.stroke(); g.fillStyle = '#d8202f'; for (const [x, y] of [[hx - 26, -102], [hx + 2, -108], [hx + 30, -102]]) { g.beginPath(); g.arc(x, y, 4, 0, 7); g.fill(); } g.fillStyle = '#2e63b8'; g.beginPath(); g.arc(hx + 2, -76, 4.5, 0, 7); g.fill(); } } }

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
  g.fillStyle = K.ring; g.fillRect(48, -30, 24, 9); costume(g, K, 'body'); costume(g, K, 'neck');
  g.fillStyle = K.head; g.beginPath(); g.ellipse(60, -50, 26, 24, 0, 0, 7); g.fill(); g.stroke();
  g.fillStyle = K.beak; g.beginPath(); if (pose === 3) { g.moveTo(80, -58); g.lineTo(122, -66); g.lineTo(116, -52); g.lineTo(122, -44); g.lineTo(80, -40); } else { g.moveTo(80, -54); g.lineTo(120, -50); g.lineTo(116, -40); g.lineTo(80, -40); } g.closePath(); g.fill(); g.stroke();
  g.fillStyle = '#fff'; g.beginPath(); g.arc(66, -58, 9, 0, 7); g.fill(); g.lineWidth = 3; g.stroke(); g.fillStyle = '#111'; g.beginPath(); g.arc(69, -58, 4.2, 0, 7); g.fill();
  if (pose === 3 || pose === 4) { g.strokeStyle = '#111'; g.lineWidth = 4; g.beginPath(); g.moveTo(60, -65); g.lineTo(74, -51); g.moveTo(74, -65); g.lineTo(60, -51); g.stroke(); } // dizzy X eye
  costume(g, K, 'hat');
  g.lineWidth = 6; g.strokeStyle = '#17120f'; g.fillStyle = K.wing; wingPath(g, pose === 4 ? 2 : pose, false); g.fill(); g.stroke();
  if (K === KINDS.gold) { g.fillStyle = 'rgba(255,255,255,.9)'; for (const [x, y] of [[-70, -70], [96, -90], [-96, 40], [90, 30]]) { g.beginPath(); g.moveTo(x, y - 14); g.lineTo(x + 4, y - 4); g.lineTo(x + 14, y); g.lineTo(x + 4, y + 4); g.lineTo(x, y + 14); g.lineTo(x - 4, y + 4); g.lineTo(x - 14, y); g.lineTo(x - 4, y - 4); g.fill(); } }
  g.restore(); }
export const DUCK = {}; for (const k in KINDS) { DUCK[k] = [0, 1, 2, 3, 4].map(p => { const [c, g] = mkCanvas(256, 256); drawDuck(g, KINDS[k], p); return canvasTex(c); }); }
export const DUCK_KINDS = Object.keys(KINDS);
