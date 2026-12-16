// Textures for the pub (The Wookiee & Whistle), all drawn with the canvas.
import { THREE, mkCanvas, canvasTex, SANS, rr } from './core.js';

const seeded = (() => { let s = 11; return () => (s = (s * 16807) % 2147483647) / 2147483647; })();
const R = (a, b) => a + seeded() * (b - a);
const rep = (t, x, y) => { t.wrapS = t.wrapT = THREE.RepeatWrapping; t.repeat.set(x, y); return t; };

// dark green flock wallpaper above a panelled wooden dado
export const wallTex = (() => { const [c, g] = mkCanvas(1024, 512); g.fillStyle = '#1f4a34'; g.fillRect(0, 0, 1024, 512);
  for (let y = 0; y < 330; y += 64) for (let x = 0; x < 1024; x += 64) { g.fillStyle = 'rgba(214,180,90,.16)'; const ox = (y / 64) % 2 ? 32 : 0; g.beginPath(); g.moveTo(x + ox + 32, y + 8); g.quadraticCurveTo(x + ox + 50, y + 28, x + ox + 32, y + 52); g.quadraticCurveTo(x + ox + 14, y + 28, x + ox + 32, y + 8); g.fill(); g.fillRect(x + ox + 28, y + 30, 8, 22); }
  g.fillStyle = '#4a2a14'; g.fillRect(0, 330, 1024, 182); g.fillStyle = '#6a3c1c'; g.fillRect(0, 322, 1024, 14); g.fillStyle = '#c8a05a'; g.fillRect(0, 318, 1024, 5);
  for (let x = 0; x < 1024; x += 128) { g.fillStyle = '#5a3418'; rr(g, x + 10, 354, 108, 136, 6); g.fill(); g.strokeStyle = '#2e170a'; g.lineWidth = 4; g.stroke(); g.fillStyle = 'rgba(255,200,120,.08)'; g.fillRect(x + 16, 360, 96, 40); }
  for (let i = 0; i < 400; i++) { g.fillStyle = `rgba(0,0,0,${R(.02, .07)})`; g.fillRect(R(0, 1024), R(0, 512), R(2, 26), R(1, 3)); }
  return rep(canvasTex(c), 3, 1); })();

export const floorTex = (() => { const [c, g] = mkCanvas(512, 512); for (let i = 0; i < 8; i++) { const base = ['#6e4524', '#7a4d28', '#64401f', '#7d5230'][i % 4]; g.fillStyle = base; g.fillRect(0, i * 64, 512, 62); g.fillStyle = 'rgba(25,12,3,.55)'; g.fillRect(0, i * 64 + 62, 512, 2);
    for (let k = 0; k < 14; k++) { g.strokeStyle = `rgba(40,20,6,${R(.08, .2)})`; g.lineWidth = R(1, 2); const y = i * 64 + R(4, 58), x = R(0, 512); g.beginPath(); g.moveTo(x, y); g.lineTo(x + R(40, 200), y + R(-1, 1)); g.stroke(); }
    g.fillStyle = 'rgba(25,12,3,.5)'; g.fillRect(((i * 197) % 512), i * 64, 2, 62); }
  return rep(canvasTex(c), 4, 4); })();

export const ceilTex = (() => { const [c, g] = mkCanvas(256, 256); g.fillStyle = '#d6c7a4'; g.fillRect(0, 0, 256, 256); for (let i = 0; i < 300; i++) { g.fillStyle = `rgba(120,90,40,${R(.03, .1)})`; g.fillRect(R(0, 256), R(0, 256), R(2, 18), R(1, 4)); } return rep(canvasTex(c), 3, 3); })();
export const beamTex = (() => { const [c, g] = mkCanvas(256, 64); g.fillStyle = '#3a200f'; g.fillRect(0, 0, 256, 64); for (let i = 0; i < 40; i++) { g.strokeStyle = `rgba(0,0,0,${R(.1, .35)})`; g.lineWidth = R(1, 3); const y = R(0, 64), x = R(0, 256); g.beginPath(); g.moveTo(x, y); g.lineTo(x + R(30, 140), y); g.stroke(); } return canvasTex(c); })();

// polished bar wood
export const barTex = (() => { const [c, g] = mkCanvas(512, 128); g.fillStyle = '#5b2f14'; g.fillRect(0, 0, 512, 128); for (let i = 0; i < 70; i++) { g.strokeStyle = `rgba(20,8,2,${R(.12, .35)})`; g.lineWidth = R(1, 3); const y = R(0, 128), x = R(0, 512); g.beginPath(); g.moveTo(x, y); g.lineTo(x + R(60, 260), y + R(-3, 3)); g.stroke(); }
  g.fillStyle = 'rgba(255,200,130,.12)'; g.fillRect(0, 0, 512, 26); return rep(canvasTex(c), 2, 1); })();

export const brickTex = (() => { const [c, g] = mkCanvas(512, 512); g.fillStyle = '#3a2418'; g.fillRect(0, 0, 512, 512); for (let y = 0; y < 8; y++) for (let x = -1; x < 8; x++) { g.fillStyle = ['#8a4a34', '#7a3f2c', '#95553c', '#6e3828'][(x + y * 3 + 8) % 4]; const ox = y % 2 ? 32 : 0; g.fillRect(x * 64 + ox + 3, y * 64 + 3, 58, 58); }
  for (let i = 0; i < 500; i++) { g.fillStyle = `rgba(0,0,0,${R(.04, .14)})`; g.fillRect(R(0, 512), R(0, 512), R(2, 12), R(2, 8)); } return canvasTex(c); })();

// Union Jack
export const flagTex = (() => { const [c, g] = mkCanvas(512, 256); g.fillStyle = '#1b2f7a'; g.fillRect(0, 0, 512, 256); g.strokeStyle = '#fff'; g.lineWidth = 50; g.beginPath(); g.moveTo(0, 0); g.lineTo(512, 256); g.moveTo(512, 0); g.lineTo(0, 256); g.stroke();
  g.strokeStyle = '#c8102e'; g.lineWidth = 16; g.beginPath(); g.moveTo(0, 0); g.lineTo(512, 256); g.moveTo(512, 0); g.lineTo(0, 256); g.stroke(); g.fillStyle = '#fff'; g.fillRect(0, 88, 512, 80); g.fillRect(216, 0, 80, 256); g.fillStyle = '#c8102e'; g.fillRect(0, 106, 512, 44); g.fillRect(234, 0, 44, 256);
  const t = canvasTex(c); return t; })();

// the painted pub sign
export const signTex = (() => { const [c, g] = mkCanvas(1024, 400); g.fillStyle = '#10261c'; rr(g, 0, 0, 1024, 400, 40); g.fill(); g.lineWidth = 14; g.strokeStyle = '#d9a93e'; rr(g, 10, 10, 1004, 380, 34); g.stroke();
  g.fillStyle = '#d9a93e'; g.textAlign = 'center'; g.textBaseline = 'middle'; g.font = `900 100px ${SANS}`; g.fillText('THE WOOKIEE', 512, 120); g.fillStyle = '#fff'; g.font = `800 70px ${SANS}`; g.fillText('& WHISTLE', 512, 220); g.fillStyle = '#ffe9a8'; g.font = `italic 700 42px ${SANS}`; g.fillText('Est. a long time ago · Ales, darts & a good natter', 512, 320); return canvasTex(c); })();

// the dartboard: standard order, black and cream segments, red and green doubles and trebles, wire, numbers
export const ORDER = [20, 1, 18, 4, 13, 6, 10, 15, 2, 17, 3, 19, 7, 16, 8, 11, 14, 9, 12, 5];
export const boardTex = (() => { const S = 1024, [c, g] = mkCanvas(S, S), cx = S / 2, k = S / 2 / 226; // 226 mm = number ring edge
  g.fillStyle = '#111'; g.beginPath(); g.arc(cx, cx, cx, 0, 7); g.fill();
  const seg = Math.PI / 10;
  for (let i = 0; i < 20; i++) { const a0 = -Math.PI / 2 - seg / 2 + i * seg, a1 = a0 + seg, dark = i % 2 === 0; const ring = (r0, r1, col) => { g.fillStyle = col; g.beginPath(); g.arc(cx, cx, r1 * k, a0, a1); g.arc(cx, cx, r0 * k, a1, a0, true); g.closePath(); g.fill(); };
    ring(15.9, 99, dark ? '#16130f' : '#efe2b6'); ring(99, 107, dark ? '#c4161c' : '#0c8a3c'); ring(107, 162, dark ? '#16130f' : '#efe2b6'); ring(162, 170, dark ? '#c4161c' : '#0c8a3c'); }
  g.fillStyle = '#0c8a3c'; g.beginPath(); g.arc(cx, cx, 15.9 * k, 0, 7); g.fill(); g.fillStyle = '#c4161c'; g.beginPath(); g.arc(cx, cx, 6.35 * k, 0, 7); g.fill();
  g.strokeStyle = 'rgba(200,205,215,.85)'; g.lineWidth = 2.4; for (const r of [6.35, 15.9, 99, 107, 162, 170]) { g.beginPath(); g.arc(cx, cx, r * k, 0, 7); g.stroke(); }
  for (let i = 0; i < 20; i++) { const a = -Math.PI / 2 - seg / 2 + i * seg; g.beginPath(); g.moveTo(cx + Math.cos(a) * 15.9 * k, cx + Math.sin(a) * 15.9 * k); g.lineTo(cx + Math.cos(a) * 170 * k, cx + Math.sin(a) * 170 * k); g.stroke(); }
  g.fillStyle = '#fff'; g.textAlign = 'center'; g.textBaseline = 'middle'; g.font = `900 ${Math.round(S * .058)}px ${SANS}`; for (let i = 0; i < 20; i++) { const a = -Math.PI / 2 + i * seg; g.fillText(String(ORDER[i]), cx + Math.cos(a) * 198 * k, cx + Math.sin(a) * 198 * k + 2); }
  return canvasTex(c); })();

// the picture on the casino door: the pub front at dusk
export const pubDoorPic = (() => { const [c, g] = mkCanvas(512, 860), gr = g.createLinearGradient(0, 0, 0, 860); gr.addColorStop(0, '#1b2b5a'); gr.addColorStop(.6, '#e89a5a'); gr.addColorStop(1, '#3a2a20'); g.fillStyle = gr; g.fillRect(0, 0, 512, 860);
  g.fillStyle = '#6a2a1c'; g.fillRect(40, 300, 432, 480); g.fillStyle = '#3a1a10'; g.beginPath(); g.moveTo(20, 310); g.lineTo(256, 190); g.lineTo(492, 310); g.fill();
  g.fillStyle = '#ffd36a'; for (const x of [80, 350]) { g.fillRect(x, 420, 90, 120); } g.fillStyle = '#4a2a14'; g.fillRect(205, 520, 100, 260); g.fillStyle = '#ffd54a'; g.beginPath(); g.arc(290, 660, 8, 0, 7); g.fill();
  g.fillStyle = '#10261c'; g.fillRect(140, 330, 232, 64); g.fillStyle = '#d9a93e'; g.font = `900 34px ${SANS}`; g.textAlign = 'center'; g.textBaseline = 'middle'; g.fillText('WOOKIEE & WHISTLE', 256, 362);
  g.strokeStyle = '#c8102e'; g.lineWidth = 8; g.beginPath(); g.arc(256, 130, 60, 0, 7); g.stroke(); g.beginPath(); g.arc(256, 130, 36, 0, 7); g.stroke(); g.fillStyle = '#c8102e'; g.beginPath(); g.arc(256, 130, 12, 0, 7); g.fill();
  g.fillStyle = '#fff'; g.font = `900 64px ${SANS}`; g.fillText('PUB', 256, 60); g.fillText('& DARTS', 256, 830); return canvasTex(c); })();
