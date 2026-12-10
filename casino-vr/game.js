// Casino Freakinator VR Craps: a WebXR craps table for the Meta Quest browser, with a flat-screen fallback.
// Rules match the 2D Casino Freakinator craps (Pass Line, Come, Odds 3-4-5x, Place 4/5/6/8/9/10, Field, Take back).
// Pretend Freak Chips only, shared with the 2D casino through localStorage 'pdCasino'.
import * as THREE from './lib/three.module.js';

const $ = id => document.getElementById(id);
const rnd = (a, b) => a + Math.random() * (b - a), clamp = (v, a, b) => Math.max(a, Math.min(b, v)), pick = a => a[Math.floor(Math.random() * a.length)];

// ---------------- save (shared with the 2D casino) ----------------
const DEF = { chips: 1000, char: 'stef', bestChips: 1000, streakBest: 0, music: 1, voices: 1 };
let SAVE = Object.assign({}, DEF); try { Object.assign(SAVE, JSON.parse(localStorage.getItem('pdCasino') || '{}')); } catch (e) {}
function save() { try { const cur = JSON.parse(localStorage.getItem('pdCasino') || '{}'); Object.assign(cur, { chips: SAVE.chips, bestChips: SAVE.bestChips, streakBest: SAVE.streakBest, music: SAVE.music }); localStorage.setItem('pdCasino', JSON.stringify(cur)); } catch (e) {} }
const me = () => SAVE.char || 'stef';
function addChips(n) { SAVE.chips = Math.max(0, Math.round(SAVE.chips + n)); SAVE.bestChips = Math.max(SAVE.bestChips || 0, SAVE.chips); save(); dirtyBoard = true; dirtyConsole = true; }

// ---------------- audio ----------------
let AC = null, sfxBus = null, voiceBus = null, MUS = null;
function audio() {
  if (AC) { if (AC.state === 'suspended') AC.resume(); return AC; }
  try { AC = new (window.AudioContext || window.webkitAudioContext)(); } catch (e) { return null; }
  sfxBus = AC.createGain(); sfxBus.gain.value = .9; sfxBus.connect(AC.destination);
  voiceBus = AC.createGain(); voiceBus.gain.value = 1; voiceBus.connect(AC.destination);
  return AC;
}
function tone(f, d, type = 'sine', g = .2, when = 0, slide = 0) {
  if (!AC) return; const t = AC.currentTime + when, o = AC.createOscillator(), gg = AC.createGain(); o.type = type; o.frequency.setValueAtTime(f, t); if (slide) o.frequency.exponentialRampToValueAtTime(Math.max(30, f + slide), t + d);
  gg.gain.setValueAtTime(g, t); gg.gain.exponentialRampToValueAtTime(.001, t + d); o.connect(gg); gg.connect(sfxBus); o.start(t); o.stop(t + d + .02);
}
function noise(d, g = .2, when = 0, hp = 1500) {
  if (!AC) return; const t = AC.currentTime + when, n = Math.floor(AC.sampleRate * d), b = AC.createBuffer(1, n, AC.sampleRate), a = b.getChannelData(0);
  for (let i = 0; i < n; i++) a[i] = (Math.random() * 2 - 1) * (1 - i / n);
  const s = AC.createBufferSource(); s.buffer = b; const f = AC.createBiquadFilter(); f.type = 'highpass'; f.frequency.value = hp; const gg = AC.createGain(); gg.gain.value = g;
  s.connect(f); f.connect(gg); gg.connect(sfxBus); s.start(t);
}
function sfx(k, g = 1) {
  if (!audio()) return;
  if (k === 'chip') { tone(3000, .04, 'square', .04 * g); noise(.03, .07 * g, 0, 4000); }
  else if (k === 'click') { tone(880, .06, 'triangle', .1); }
  else if (k === 'win') { [523, 659, 784, 1047].forEach((f, i) => tone(f, .16, 'triangle', .14, i * .08)); }
  else if (k === 'big') { [523, 659, 784, 1047, 784, 1047, 1319].forEach((f, i) => tone(f, .2, 'triangle', .16, i * .09)); }
  else if (k === 'lose') { tone(330, .18, 'triangle', .1); tone(247, .3, 'triangle', .1, .16); }
  else if (k === 'rattle') { for (let i = 0; i < 4; i++) noise(.025, .2, i * .045 + Math.random() * .02, 1800); }
  else if (k === 'tap') { noise(.03, clamp(.08 + .25 * g, 0, .4), 0, 1200); tone(260, .03, 'square', .03 * g); }
  else if (k === 'knock') { noise(.05, .35, 0, 700); tone(150, .06, 'square', .07); }
  else if (k === 'back') tone(440, .08, 'triangle', .1, 0, -120);
}
const BUF = {};
function getBuf(id) { if (BUF[id]) return BUF[id]; if (!audio()) return Promise.resolve(null);
  return BUF[id] = fetch('vo/' + id + '.mp3').then(r => r.arrayBuffer()).then(a => new Promise(res => AC.decodeAudioData(a, res, () => res(null)))).catch(() => null); }
const VOICES = ['pit_subaru', 'pit_shake', 'pit_refill', 'craps_natural', 'craps_eleven', 'craps_craps', 'craps_point', 'craps_made', 'craps_out', 'joe_roll', 'joe_blow', 'joe_hot', 'you_know', 'stef_subaru', 'leanne_happens', 'kane_dropped', 'fam_cheer', 'fam_gasp'];
const WHO = { pit: 'Pit Boss Bot', joe: 'Joe', stef: 'Stef', leanne: 'Leanne', kane: 'Kane', fam: 'Family', ross: 'Ross' };
const VQ = []; let speaking = null, caption = '', captionT = 0;
function say(id, who, text, opt = {}) {
  if (opt.ifQuiet && (speaking || VQ.length)) return;
  if (opt.now) VQ.length = 0;
  VQ.push({ id, who, text, opt });
}
function voiceTick(dt) {
  if (captionT > 0) { captionT -= dt; if (captionT <= 0) { caption = ''; dirtyBoard = true; } }
  if (speaking) { if ((AC ? AC.currentTime : performance.now() / 1000) < speaking.end) return; speaking = null; }
  const v = VQ.shift(); if (!v) return;
  const now = AC ? AC.currentTime : performance.now() / 1000;
  speaking = { end: now + 1 + v.text.length * .05 }; caption = (WHO[v.who] || v.who) + ': ' + v.text; captionT = 3 + v.text.length * .04; dirtyBoard = true;
  if (!SAVE.voices) return;
  const me = speaking;
  getBuf(v.id).then(b => { if (!b || !AC) return; const s = AC.createBufferSource(); s.buffer = b; const g = AC.createGain(); g.gain.value = v.opt.gain || 1.1; s.connect(g); g.connect(voiceBus); s.start(); me.end = AC.currentTime + b.duration + .15; captionT = Math.max(captionT, b.duration + .8); });
}
function startMusic() {
  if (MUS) return; MUS = new Audio('vo/music_hepcats.mp3'); MUS.loop = true; MUS.volume = 0; if (SAVE.music) MUS.play().catch(() => {});
}
function musicTick(dt) { if (!MUS) return; const want = SAVE.music ? (speaking ? .1 : .3) : 0; MUS.volume = clamp(MUS.volume + (want - MUS.volume) * Math.min(1, dt * 4), 0, 1); }
function toggleMusic() { SAVE.music = SAVE.music ? 0 : 1; save(); if (MUS) { if (SAVE.music) MUS.play().catch(() => {}); else MUS.pause(); } dirtyConsole = true; }

// ---------------- renderer / scene ----------------
const renderer = new THREE.WebGLRenderer({ antialias: true });
renderer.setPixelRatio(Math.min(2, devicePixelRatio)); renderer.setSize(innerWidth, innerHeight);
renderer.outputColorSpace = THREE.SRGBColorSpace; renderer.xr.enabled = true; renderer.xr.setReferenceSpaceType('local-floor');
try { renderer.xr.setFoveation(.5); } catch (e) {}
document.body.appendChild(renderer.domElement);
const scene = new THREE.Scene(); scene.background = new THREE.Color('#14060c'); scene.fog = new THREE.Fog('#14060c', 9, 22);
const camera = new THREE.PerspectiveCamera(66, innerWidth / innerHeight, .02, 60);
const DESK_EYE = new THREE.Vector3(0, 1.9, .35), DESK_LOOK = new THREE.Vector3(0, .5, -1.5);
camera.position.copy(DESK_EYE); camera.lookAt(DESK_LOOK); scene.add(camera);
addEventListener('resize', () => { camera.aspect = innerWidth / innerHeight; camera.updateProjectionMatrix(); renderer.setSize(innerWidth, innerHeight); fitDesk(); });
function fitDesk() { // portrait screens: step back so the whole table fits
  const a = innerWidth / innerHeight, k = a < 1.3 ? 1.3 - a : 0;
  camera.position.set(DESK_EYE.x, DESK_EYE.y + k * 1.6, DESK_EYE.z + k * 1.0); camera.lookAt(DESK_LOOK);
  camera.fov = a < 1.3 ? Math.max(66, 2 * Math.atan(Math.tan(.55) / a) * 180 / Math.PI) : 66; camera.updateProjectionMatrix();
}
fitDesk();
const ANISO = renderer.capabilities.getMaxAnisotropy();

scene.add(new THREE.HemisphereLight('#ffe7c4', '#3a1020', 1.4));
const sun = new THREE.DirectionalLight('#fff2d8', 1.6); sun.position.set(1, 5, 2); scene.add(sun);
const tableLamp = new THREE.PointLight('#ffe2a8', 6, 6, 1.4); tableLamp.position.set(0, 2.6, -1.15); scene.add(tableLamp);

const loader = new THREE.TextureLoader();
function tex(url, rep) { const t = loader.load(url); t.colorSpace = THREE.SRGBColorSpace; t.anisotropy = ANISO; if (rep) { t.wrapS = t.wrapT = THREE.RepeatWrapping; t.repeat.set(rep[0], rep[1]); } return t; }
function canvasTex(c) { const t = new THREE.CanvasTexture(c); t.colorSpace = THREE.SRGBColorSpace; t.anisotropy = ANISO; return t; }
function mkCanvas(w, h) { const c = document.createElement('canvas'); c.width = w; c.height = h; return [c, c.getContext('2d')]; }
function rr(g, x, y, w, h, r) { g.beginPath(); g.moveTo(x + r, y); g.arcTo(x + w, y, x + w, y + h, r); g.arcTo(x + w, y + h, x, y + h, r); g.arcTo(x, y + h, x, y, r); g.arcTo(x, y, x + w, y, r); g.closePath(); }
const SANS = 'system-ui,"Segoe UI",Roboto,Arial,sans-serif';
let STAR = SANS; // Starjout once loaded
const fontReady = new FontFace('Starjout', 'url(../img/starjout.ttf)').load().then(f => { document.fonts.add(f); STAR = 'Starjout,' + SANS; }).catch(() => {});

// ---------------- room ----------------
{ // carpet
  const [c, g] = mkCanvas(512, 512); g.fillStyle = '#5a0f1c'; g.fillRect(0, 0, 512, 512);
  for (let i = 0; i < 4; i++) for (let j = 0; j < 4; j++) { const x = i * 128 + 64, y = j * 128 + 64;
    g.strokeStyle = '#c9962f'; g.lineWidth = 5; g.beginPath(); g.arc(x, y, 34, 0, 7); g.stroke();
    g.fillStyle = '#1f7a7a'; g.beginPath(); g.arc(x, y, 14, 0, 7); g.fill();
    g.strokeStyle = '#8a1f33'; g.lineWidth = 9; g.beginPath(); g.moveTo(x - 64, y - 64); g.lineTo(x + 64, y + 64); g.moveTo(x + 64, y - 64); g.lineTo(x - 64, y + 64); g.stroke();
    g.fillStyle = '#e0b34a'; g.beginPath(); g.arc(x - 64, y - 64, 6, 0, 7); g.fill(); }
  const t = canvasTex(c); t.wrapS = t.wrapT = THREE.RepeatWrapping; t.repeat.set(18, 18);
  const floor = new THREE.Mesh(new THREE.CircleGeometry(8, 48), new THREE.MeshLambertMaterial({ map: t })); floor.rotation.x = -Math.PI / 2; scene.add(floor);
  const wall = new THREE.Mesh(new THREE.CylinderGeometry(7.6, 7.6, 3.6, 64, 1, true), new THREE.MeshBasicMaterial({ map: tex('img/wall.webp', [2, 1]), side: THREE.BackSide }));
  wall.position.y = 1.8; scene.add(wall);
  const ceil = new THREE.Mesh(new THREE.CircleGeometry(7.6, 48), new THREE.MeshBasicMaterial({ color: '#1c0811' })); ceil.rotation.x = Math.PI / 2; ceil.position.y = 3.6; scene.add(ceil);
  const ringM = new THREE.MeshBasicMaterial({ color: '#d7a640' });
  for (const r of [2.2, 4.4]) { const ring = new THREE.Mesh(new THREE.TorusGeometry(r, .04, 6, 64), ringM); ring.rotation.x = Math.PI / 2; ring.position.set(0, 3.55, -1.15); scene.add(ring); }
  const neon = new THREE.Mesh(new THREE.PlaneGeometry(4.6, .75), new THREE.MeshBasicMaterial({ map: tex('img/neon.webp'), transparent: true }));
  neon.position.set(0, 2.85, -7.3); scene.add(neon);
}
// standees: flat cast cutouts that turn to face you
const STANDEES = [];
function standee(img, h, x, z, opt = {}) {
  const t = tex('img/' + img + '.webp');
  const m = new THREE.Mesh(new THREE.PlaneGeometry(1, 1), new THREE.MeshLambertMaterial({ map: t, transparent: true, alphaTest: .4, side: THREE.DoubleSide }));
  const grp = new THREE.Group(); grp.add(m); grp.position.set(x, opt.y || 0, z); scene.add(grp);
  t.onUpdate = null; const fit = () => { const im = t.image; if (!im || !im.width) return; const w = h * im.width / im.height; m.scale.set(w, h, 1); m.position.y = h / 2; };
  if (t.image && t.image.width) fit(); else { const i = new Image(); i.onload = () => { const w = h * i.width / i.height; m.scale.set(w, h, 1); m.position.y = h / 2; }; i.src = 'img/' + img + '.webp'; }
  const s = { grp, mesh: m, face: opt.face !== false, baseY: opt.y || 0, x, z, h }; STANDEES.push(s); return s;
}
// slot machine rows and casino life in the background
for (let i = 0; i < 9; i++) { const a = -1.15 + i * .29, r = 5.6; const s = standee('slot', 1.55, Math.sin(a) * r, -1.15 - Math.cos(a) * r, { face: false }); s.grp.rotation.y = -a; }
for (let i = 0; i < 6; i++) { const a = 1.9 + i * .3, r = 5.4; const s = standee('slot', 1.55, Math.sin(a) * r, -1.15 - Math.cos(a) * r, { face: false }); s.grp.rotation.y = -a; }
const NANNA = standee('mom', 1.45, 3.3, -3.6, { y: .18 }); // Nanna hovering at the slots, of course
const SHOW = standee('showgirl', 1.8, -3, -4.5), BOT = standee('bot', 1.0, 3.4, -1.6);
for (const [x, z] of [[0, -1.15], [-3.2, -3.4], [3.2, -3.4], [-3, 1.2], [3, 1.2]]) standee('chand', 1.0, x, z, { y: 2.55 });

// ---------------- the craps table ----------------
const TABLE = new THREE.Group(); TABLE.position.set(0, 0, -1.15); scene.add(TABLE);
const FY = .76, RY = .89, HX = 1.5, HZ = .8, RAILW = .14, BACKH = RY + .12; // felt top, rail top, felt half sizes
const woodM = new THREE.MeshPhongMaterial({ color: '#4a2610', shininess: 40 }), leatherM = new THREE.MeshPhongMaterial({ color: '#3a0c16', shininess: 60 }), goldM = new THREE.MeshPhongMaterial({ color: '#d9a93e', shininess: 90, specular: '#fff1c0' });
const box = (w, h, d, m, x, y, z, parent = TABLE) => { const b = new THREE.Mesh(new THREE.BoxGeometry(w, h, d), m); b.position.set(x, y, z); parent.add(b); return b; };
box(2 * HX + 2 * RAILW, FY - .02, 2 * HZ + 2 * RAILW, woodM, 0, (FY - .02) / 2, 0);
box(2 * HX + 2 * RAILW + .06, .05, 2 * HZ + 2 * RAILW + .06, goldM, 0, .03, 0);
// rails: near, sides, and a taller back wall
box(2 * HX + 2 * RAILW, RY - FY, RAILW, woodM, 0, (FY + RY) / 2, HZ + RAILW / 2);
box(RAILW, RY - FY, 2 * HZ, woodM, -HX - RAILW / 2, (FY + RY) / 2, 0); box(RAILW, RY - FY, 2 * HZ, woodM, HX + RAILW / 2, (FY + RY) / 2, 0);
box(2 * HX + 2 * RAILW, BACKH - FY, RAILW, woodM, 0, (FY + BACKH) / 2, -HZ - RAILW / 2);
box(2 * HX + 2 * RAILW + .02, .035, RAILW + .05, leatherM, 0, RY + .0175, HZ + RAILW / 2);
box(RAILW + .05, .035, 2 * HZ, leatherM, -HX - RAILW / 2, RY + .0175, 0); box(RAILW + .05, .035, 2 * HZ, leatherM, HX + RAILW / 2, RY + .0175, 0);
box(2 * HX + 2 * RAILW + .02, .035, RAILW + .05, leatherM, 0, BACKH + .0175, -HZ - RAILW / 2);
box(2 * HX, .012, .012, goldM, 0, RY - .004, HZ + .004); box(.012, .012, 2 * HZ, goldM, -HX - .004, RY - .004, 0); box(.012, .012, 2 * HZ, goldM, HX + .004, RY - .004, 0);
{ // diamond pyramid rubber on the back wall, the dice must hit it
  const [c, g] = mkCanvas(512, 64); g.fillStyle = '#16161a'; g.fillRect(0, 0, 512, 64);
  for (let x = 0; x < 512; x += 32) for (let y = 0; y < 64; y += 32) { g.fillStyle = '#3a3a44'; g.beginPath(); g.moveTo(x + 16, y); g.lineTo(x + 32, y + 16); g.lineTo(x + 16, y + 32); g.fill(); g.fillStyle = '#0a0a0e'; g.beginPath(); g.moveTo(x + 16, y); g.lineTo(x, y + 16); g.lineTo(x + 16, y + 32); g.fill(); }
  const t = canvasTex(c); t.wrapS = THREE.RepeatWrapping; t.repeat.set(6, 1);
  const p = new THREE.Mesh(new THREE.PlaneGeometry(2 * HX, BACKH - FY - .01), new THREE.MeshLambertMaterial({ map: t })); p.position.set(0, (FY + BACKH) / 2, -HZ + .002); TABLE.add(p);
}

// ---- felt layout (canvas) ----
const CW = 2048, CH = 1092;
const [feltC, FG] = mkCanvas(CW, CH); const feltT = canvasTex(feltC);
const felt = new THREE.Mesh(new THREE.PlaneGeometry(2 * HX, 2 * HZ), new THREE.MeshLambertMaterial({ map: feltT }));
felt.rotation.x = -Math.PI / 2; felt.position.y = FY; TABLE.add(felt);
const toLocal = (px, py) => new THREE.Vector3(px / CW * 2 * HX - HX, FY, py / CH * 2 * HZ - HZ);
const toCanvas = v => [(v.x + HX) / (2 * HX) * CW, (v.z + HZ) / (2 * HZ) * CH];
const NUMS = [4, 5, 6, 8, 9, 10], BX0 = 200, BW = (1848 - 200) / 6;
const REG = { come: [200, 540, 1648, 140], field: [200, 690, 1648, 140], pass: [200, 840, 1300, 150], odds: [1520, 840, 328, 150] };
NUMS.forEach((n, i) => REG['pl' + n] = [BX0 + i * BW, 330, BW, 200]);
function regionAt(px, py) { for (const k in REG) { const [x, y, w, h] = REG[k]; if (px >= x && px <= x + w && py >= y && py <= y + h) return k; } return null; }

// ---------------- craps rules (same as the 2D game) ----------------
const ODDS_PAY = { 4: [2, 1], 10: [2, 1], 5: [3, 2], 9: [3, 2], 6: [6, 5], 8: [6, 5] }, ODDS_MAX = { 4: 3, 10: 3, 5: 4, 9: 4, 6: 5, 8: 5 };
const PLACE_PAY = { 4: [9, 5], 10: [9, 5], 5: [7, 5], 9: [7, 5], 6: [7, 6], 8: [7, 6] };
const DEN = [5, 25, 100, 500], CHIPCOL = { 5: '#e8343f', 10: '#2f7bff', 25: '#1fa85a', 50: '#ff8a1f', 100: '#222', 500: '#8b3fd9' };
const CR = { phase: 'come', point: 0, pass: 0, field: 0, come: 0, odds: 0, cp: { 4: 0, 5: 0, 6: 0, 8: 0, 9: 0, 10: 0 }, pl: { 4: 0, 5: 0, 6: 0, 8: 0, 9: 0, 10: 0 }, denom: 25, streak: 0, msg: '', rolls: 0, take: false, last: null };
const crCP = () => Object.values(CR.cp).reduce((a, b) => a + b, 0), crPL = () => Object.values(CR.pl).reduce((a, b) => a + b, 0);
const onTable = () => CR.pass + CR.field + CR.come + CR.odds + crCP() + crPL();
let toastS = '', toastT = 0; function toast(s, d = 3) { toastS = s; toastT = d; dirtyBoard = true; }
const busy = () => DICE.state !== 'rest' && DICE.state !== 'held';
function canClick(k) {
  if (!k || busy()) return false;
  const canPass = CR.phase === 'come';
  if (k === 'pass') return CR.take ? !!(CR.pass && canPass) : canPass;
  if (k === 'come') return CR.take ? !!CR.come : CR.phase === 'point';
  if (k === 'field') return CR.take ? !!CR.field : true;
  if (k === 'odds') { const oMax = CR.point ? CR.pass * ODDS_MAX[CR.point] : 0; return CR.take ? !!CR.odds : !!(CR.phase === 'point' && CR.pass && CR.odds < oMax); }
  if (k.startsWith('pl')) return CR.take ? !!CR.pl[+k.slice(2)] : true;
  return false;
}
function why(k) { // explain a box that cannot take chips right now
  if (busy()) return 'Wait for the dice to stop';
  if (CR.take) return 'No chips there to take back';
  if (k === 'pass') return 'The Pass Line is locked while the point is on. Try Odds, Come or Place bets.';
  if (k === 'come') return 'The Come box opens once the point is on';
  if (k === 'odds') return CR.point ? (CR.pass ? `Odds are at the ${ODDS_MAX[CR.point]}x max` : 'Odds need a Pass Line bet') : 'Odds open once the point is on';
  return '';
}
function placeBet(k) {
  if (!canClick(k)) { const w = why(k); if (w) toast(w); sfx('back'); return false; }
  const take = (obj, key) => { const v = Math.min(CR.denom, obj[key]); obj[key] -= v; addChips(v); };
  const need = a => { if (SAVE.chips >= a) return true; toast('Not enough chips for that chip. Pick a smaller one.'); sfx('back'); return false; };
  if (k.startsWith('pl')) { const n = +k.slice(2); if (CR.take) take(CR.pl, n); else { if (!need(CR.denom)) return false; addChips(-CR.denom); CR.pl[n] += CR.denom; if (CR.phase === 'come') toast('Place bets are off on the come-out roll. They work once the point is on.'); } }
  else if (k === 'odds') { if (CR.take) take(CR, 'odds'); else { const oMax = CR.pass * ODDS_MAX[CR.point], amt = Math.min(CR.denom, oMax - CR.odds); if (!need(amt)) return false; addChips(-amt); CR.odds += amt; } }
  else { if (CR.take) take(CR, k); else { if (!need(CR.denom)) return false; addChips(-CR.denom); CR[k] += CR.denom; } }
  sfx('chip'); dirtyChips = true; dirtyFelt = true; if (CR.take && !canTakeAny()) CR.take = false; return true;
}
const canTakeAny = () => !!(CR.field || CR.come || CR.odds || crPL() || (CR.pass && CR.phase === 'come'));
function resolve(d) {
  const s = d[0] + d[1]; let ret = 0, lost = 0; const notes = []; CR.last = d;
  if (CR.field) { if ([3, 4, 9, 10, 11].includes(s)) { ret += CR.field * 2; notes.push('Field wins'); } else if (s === 2 || s === 12) { ret += CR.field * 3; notes.push('Field pays double'); } else { lost += CR.field; notes.push('Field loses'); } CR.field = 0; }
  for (const n in CR.cp) { const v = CR.cp[n]; if (!v) continue;
    if (s === +n) { ret += v * 2; CR.cp[n] = 0; notes.push(`Come ${n} wins`); }
    else if (s === 7) { lost += v; CR.cp[n] = 0; notes.push(`Come ${n} loses`); } }
  if (CR.come) { const v = CR.come; CR.come = 0;
    if (s === 7 || s === 11) { ret += v * 2; notes.push('Come wins'); }
    else if (s === 2 || s === 3 || s === 12) { lost += v; notes.push('Come loses'); }
    else { CR.cp[s] += v; notes.push(`Come bet moves to ${s}`); } }
  if (CR.odds && CR.phase === 'point') { const [a, b] = ODDS_PAY[CR.point];
    if (s === CR.point) { const w = Math.floor(CR.odds * a / b); ret += CR.odds + w; notes.push(`Odds pay ${a} to ${b}`); CR.odds = 0; }
    else if (s === 7) { lost += CR.odds; CR.odds = 0; } }
  if (CR.phase === 'point' && crPL()) {
    if (CR.pl[s]) { const [a, b] = PLACE_PAY[s], w = Math.floor(CR.pl[s] * a / b); ret += w; notes.push(`Place ${s} wins ${w}`); }
    else if (s === 7) { lost += crPL(); for (const n in CR.pl) CR.pl[n] = 0; notes.push('Place bets lose'); } }
  let passWin = false;
  if (CR.phase === 'come') {
    if (s === 7 || s === 11) { if (CR.pass) { ret += CR.pass; passWin = true; } say(s === 7 ? 'craps_natural' : 'craps_eleven', 'pit', s === 7 ? 'Seven! Winner on the pass line!' : 'Yo eleven! Winner!', { now: true }); }
    else if (s === 2 || s === 3 || s === 12) { if (CR.pass) { lost += CR.pass; CR.pass = 0; CR.streak = 0; } say('craps_craps', 'pit', 'Craps! Line away.', { now: true }); }
    else { CR.phase = 'point'; CR.point = s; say('craps_point', 'pit', 'The point is on!', { now: true }); notes.push(`Point is ${s}`); }
  } else {
    if (s === CR.point) { if (CR.pass) { ret += CR.pass; passWin = true; } CR.phase = 'come'; CR.point = 0; say('craps_made', 'pit', 'Winner! Point made!', { now: true }); }
    else if (s === 7) { if (CR.pass) { lost += CR.pass; CR.pass = 0; } CR.streak = 0; CR.phase = 'come'; CR.point = 0; say('craps_out', 'pit', 'Seven out! Line away.', { now: true }); }
  }
  if (passWin) { CR.streak++; notes.push('Pass Line wins, your bet rides'); SAVE.streakBest = Math.max(SAVE.streakBest || 0, CR.streak); save();
    if (CR.streak % 3 === 0) setTimeout(hotStreak, 900); else joeHop(.6); }
  if (ret) { addChips(ret); sfx(ret >= 200 ? 'big' : 'win'); confetti(toLocal(1000, 640).add(TABLE.position).setY(1.1), ret >= 200 ? 160 : 60); }
  else if (lost) sfx('lose');
  CR.msg = `Rolled ${s}` + (notes.length ? '  ·  ' + notes.join(' · ') : '') + (ret ? `  ·  +${ret}` : '');
  dirtyChips = dirtyFelt = dirtyBoard = true; popNumber(s);
}
function hotStreak() { // Joe's ORIGINAL "You know" from Scene 1, held ~4.4 s
  say('you_know', 'joe', 'You know!', { now: true }); if (me() !== 'joe') say('joe_hot', 'joe', 'The dice are hot tonight!');
  showYouKnow(); joeHop(4.4); addChips(100); toast('Hot streak! +100 bonus Freak Chips', 4.4); sfx('big');
  confetti(new THREE.Vector3(0, 1.7, -1.4), 260);
}

// ---------------- chips on the felt ----------------
const chipGeo = new THREE.CylinderGeometry(.03, .03, .006, 28);
const CHIPMAT = {};
for (const d of [5, 25, 100, 500]) {
  const [c, g] = mkCanvas(128, 128); g.fillStyle = CHIPCOL[d]; g.beginPath(); g.arc(64, 64, 64, 0, 7); g.fill();
  g.strokeStyle = '#fff'; g.lineWidth = 14; g.setLineDash([18, 22]); g.beginPath(); g.arc(64, 64, 56, 0, 7); g.stroke(); g.setLineDash([]);
  g.fillStyle = '#fff'; g.beginPath(); g.arc(64, 64, 34, 0, 7); g.fill(); g.fillStyle = '#222'; g.font = `900 ${d >= 100 ? 30 : 36}px ${SANS}`; g.textAlign = 'center'; g.textBaseline = 'middle'; g.fillText(String(d), 64, 66);
  const side = new THREE.MeshPhongMaterial({ color: CHIPCOL[d], shininess: 50 }), top = new THREE.MeshPhongMaterial({ map: canvasTex(c), shininess: 50 });
  CHIPMAT[d] = [side, top, top];
}
const CHIPS3D = new THREE.Group(); TABLE.add(CHIPS3D);
function stack(amount, px, py, parent = CHIPS3D, off = false) {
  const p = toLocal(px, py); let a = amount, n = 0; const g = new THREE.Group(); g.position.copy(p); parent.add(g);
  for (const d of [500, 100, 25, 5]) while (a >= d && n < 26) { const c = new THREE.Mesh(chipGeo, CHIPMAT[d]); c.position.set(rnd(-.0012, .0012), .003 + n * .0062, rnd(-.0015, .0015)); c.rotation.y = rnd(0, 6); g.add(c); a -= d; n++; }
  if (off) { const m = new THREE.Mesh(new THREE.CylinderGeometry(.018, .018, .004, 20), [new THREE.MeshBasicMaterial({ color: '#111' }), PUCK_OFF_TOP, PUCK_OFF_TOP]); m.position.y = .003 + n * .0062 + .004; g.add(m); }
  return g;
}
function puckTop(on) { const [c, g] = mkCanvas(128, 128); g.fillStyle = on ? '#fff' : '#111'; g.beginPath(); g.arc(64, 64, 64, 0, 7); g.fill(); g.lineWidth = 8; g.strokeStyle = on ? '#111' : '#fff'; g.beginPath(); g.arc(64, 64, 56, 0, 7); g.stroke();
  g.fillStyle = on ? '#111' : '#fff'; g.font = `900 46px ${SANS}`; g.textAlign = 'center'; g.textBaseline = 'middle'; g.fillText(on ? 'ON' : 'OFF', 64, 68); return new THREE.MeshBasicMaterial({ map: canvasTex(c) }); }
const PUCK_ON_TOP = puckTop(true), PUCK_OFF_TOP = puckTop(false);
const puck = new THREE.Mesh(new THREE.CylinderGeometry(.04, .04, .014, 32), [new THREE.MeshPhongMaterial({ color: '#ddd' }), PUCK_OFF_TOP, PUCK_OFF_TOP]); TABLE.add(puck);
const puckOff = toLocal(110, 430); puck.position.copy(puckOff).setY(FY + .007);
let dirtyChips = true;
function rebuildChips() {
  dirtyChips = false; while (CHIPS3D.children.length) CHIPS3D.remove(CHIPS3D.children[0]);
  if (CR.pass) stack(CR.pass, 1380, 915); if (CR.odds) stack(CR.odds, 1684, 920); if (CR.field) stack(CR.field, 1740, 760); if (CR.come) stack(CR.come, 1740, 610);
  NUMS.forEach((n, i) => { const bx = BX0 + i * BW; if (CR.pl[n]) stack(CR.pl[n], bx + BW * .72, 475, CHIPS3D, CR.phase === 'come'); if (CR.cp[n]) stack(CR.cp[n], bx + BW * .28, 475); });
  puck.material[1] = puck.material[2] = CR.point ? PUCK_ON_TOP : PUCK_OFF_TOP; puck.material[0].color.set(CR.point ? '#eee' : '#222');
}
function puckTick(dt) { const i = NUMS.indexOf(CR.point); const want = i >= 0 ? toLocal(BX0 + i * BW + BW / 2, 370) : puckOff; puck.position.x += (want.x - puck.position.x) * Math.min(1, dt * 6); puck.position.z += (want.z - puck.position.z) * Math.min(1, dt * 6); }

// ---- draw the felt ----
let dirtyFelt = true; const HOVER = new Set();
function drawFelt() {
  dirtyFelt = false; const g = FG;
  const grd = g.createRadialGradient(CW / 2, CH * .55, 100, CW / 2, CH * .55, CW * .7); grd.addColorStop(0, '#148a47'); grd.addColorStop(1, '#0b5a2e'); g.fillStyle = grd; g.fillRect(0, 0, CW, CH);
  g.textAlign = 'center'; g.textBaseline = 'middle';
  // landing zone logo
  g.save(); g.globalAlpha = .9; g.font = `900 96px ${SANS}`; g.lineWidth = 10; g.strokeStyle = '#0a3d1f'; g.strokeText('CASINO FREAKINATOR', CW / 2, 130); g.fillStyle = '#e8c35a'; g.fillText('CASINO FREAKINATOR', CW / 2, 130);
  g.font = `700 34px ${SANS}`; g.fillStyle = '#bfe3c9'; g.fillText('dice must hit the back wall · pretend Freak Chips only', CW / 2, 215); g.restore();
  g.strokeStyle = '#e8c35a'; g.lineWidth = 6; rr(g, 40, 24, CW - 80, 280, 40); g.stroke();
  const boxS = (k, fn, red) => { const [x, y, w, h] = REG[k]; const hov = HOVER.has(k), takeHint = CR.take && canClick(k);
    g.fillStyle = hov ? 'rgba(255,213,74,.22)' : takeHint ? 'rgba(255,213,74,.1)' : 'rgba(0,0,0,.08)'; rr(g, x + 4, y + 4, w - 8, h - 8, 18); g.fill();
    g.lineWidth = hov ? 10 : 5; g.strokeStyle = hov ? '#ffd54a' : '#fff'; if (takeHint && !hov) { g.setLineDash([22, 14]); g.strokeStyle = '#ffd54a'; } g.stroke(); g.setLineDash([]); fn(x, y, w, h); };
  NUMS.forEach(n => boxS('pl' + n, (x, y, w, h) => { const p = PLACE_PAY[n]; g.fillStyle = '#fff'; g.font = `900 ${n === 6 || n === 9 ? 64 : 86}px ${SANS}`; g.fillText(n === 6 ? 'SIX' : n === 9 ? 'NINE' : String(n), x + w / 2, y + 95); g.font = `700 30px ${SANS}`; g.fillStyle = '#cfe8d6'; g.fillText(`place pays ${p[0]} to ${p[1]}`, x + w / 2, y + 168); }));
  const pc = CR.phase === 'point';
  boxS('come', (x, y, w, h) => { g.fillStyle = '#e8343f'; g.font = `900 92px ${SANS}`; g.fillText('COME', x + w / 2 - 200, y + h / 2 + 4); g.font = `700 30px ${SANS}`; g.fillStyle = '#cfe8d6'; g.textAlign = 'left'; g.fillText(pc ? '7 or 11 wins · 2, 3, 12 lose' : 'opens once the point is on', x + w / 2 + 40, y + 50); g.fillText(pc ? 'other numbers move to their box' : '', x + w / 2 + 40, y + 95); g.textAlign = 'center'; });
  boxS('field', (x, y, w, h) => { g.fillStyle = '#ffe08a'; g.font = `900 70px ${SANS}`; g.fillText('FIELD', x + 220, y + h / 2 + 4); g.fillStyle = '#fff'; g.font = `800 60px ${SANS}`; g.fillText('2 · 3 · 4 · 9 · 10 · 11 · 12', x + w / 2 + 160, y + 58); g.font = `700 28px ${SANS}`; g.fillStyle = '#cfe8d6'; g.fillText('2 and 12 pay double · one roll', x + w / 2 + 160, y + 112); });
  boxS('pass', (x, y, w, h) => { g.fillStyle = '#fff'; g.font = `900 84px ${SANS}`; g.fillText('PASS LINE', x + 420, y + h / 2 + 4); g.font = `700 28px ${SANS}`; g.fillStyle = '#cfe8d6'; g.textAlign = 'left'; g.fillText(CR.phase === 'come' ? '7 or 11 wins now' : 'Point is on:', x + 760, y + 55); g.fillText(CR.phase === 'come' ? 'then hit the point before a 7' : 'roll it again before a 7!', x + 760, y + 100); g.textAlign = 'center'; });
  boxS('odds', (x, y, w, h) => { g.fillStyle = '#ffe08a'; g.font = `900 60px ${SANS}`; g.fillText('ODDS', x + w / 2, y + 55); g.font = `700 26px ${SANS}`; g.fillStyle = '#cfe8d6'; const p = CR.point ? ODDS_PAY[CR.point] : null; g.fillText(p ? `pays ${p[0]} to ${p[1]} · max ${ODDS_MAX[CR.point]}x` : 'after the point', x + w / 2, y + 112); });
  // side decorations: duck and trapper hat doodles
  g.save(); g.font = `90px ${SANS}`; g.fillText('🦆', 105, 640); g.fillText('🦆', 1948, 600); g.restore();
  g.font = `700 26px ${SANS}`; g.fillStyle = '#e8c35a'; g.fillText('puck', 110, 490);
  feltT.needsUpdate = true;
}
fontReady.then(() => { dirtyFelt = true; dirtyBoard = true; });

// ---------------- people ----------------
const BUDDY = me() === 'joe' ? 'ross' : 'joe';
const JOE = standee(BUDDY, 1.8, -1.88, -1.6), PIT = standee('pit', 1.62, -.75, -2.3);
let joeHopT = 0; function joeHop(d) { joeHopT = Math.max(joeHopT, d); }

// ---------------- scoreboard + console ----------------
const [boardC, BG] = mkCanvas(1024, 440); const boardT = canvasTex(boardC);
const board = new THREE.Mesh(new THREE.PlaneGeometry(1.55, 1.55 * 440 / 1024), new THREE.MeshBasicMaterial({ map: boardT, transparent: true }));
board.position.set(1.0, 1.5, -2.55); board.rotation.y = -.2; scene.add(board);
{ const frame = new THREE.Mesh(new THREE.BoxGeometry(1.62, 1.62 * 440 / 1024 + .05, .04), goldM); frame.position.set(0, 0, -.025); board.add(frame);
  const pole = new THREE.Mesh(new THREE.CylinderGeometry(.025, .025, 1.4), goldM); pole.position.set(0, -1.0, -.05); board.add(pole); }
let dirtyBoard = true, boardTimer = 0;
function drawBoard() {
  dirtyBoard = false; const g = BG, W = 1024, H = 440; g.clearRect(0, 0, W, H);
  g.fillStyle = 'rgba(22,8,14,.96)'; rr(g, 0, 0, W, H, 34); g.fill(); g.lineWidth = 8; g.strokeStyle = '#c89b3c'; rr(g, 6, 6, W - 12, H - 12, 30); g.stroke();
  g.textAlign = 'center'; g.textBaseline = 'middle';
  g.font = `900 54px ${SANS}`; g.fillStyle = '#ffd54a'; g.fillText('FREAKINATOR CRAPS', W / 2, 58);
  g.textAlign = 'left'; g.font = `800 40px ${SANS}`; g.fillStyle = '#fff'; g.fillText('Freak Chips: ' + SAVE.chips.toLocaleString(), 44, 128);
  g.textAlign = 'right'; g.fillStyle = CR.point ? '#fff' : '#ffb3b3'; g.fillText(CR.point ? 'Point: ' + CR.point : 'Point: OFF', W - 44, 128);
  g.textAlign = 'left'; g.font = `700 30px ${SANS}`; g.fillStyle = '#ffe9a8'; g.fillText(`Streak ${CR.streak % 3} of 3 · 3 Pass wins = YOU KNOW!`, 44, 182);
  g.textAlign = 'right'; g.fillText(`On the table: ${onTable()}`, W - 44, 182);
  g.textAlign = 'center'; g.font = `800 32px ${SANS}`; g.fillStyle = toastT > 0 ? '#ffd54a' : '#ffe9a8';
  const msg = toastT > 0 ? toastS : CR.take ? 'Take back: point at a bet to take chips off' : CR.msg || (CR.phase === 'come' ? 'Come-out roll: bet the Pass Line, then grab the dice and throw!' : `Point is ${CR.point}. Roll a ${CR.point} before a 7!`);
  wrap(g, msg, W / 2, 248, W - 80, 40, 2);
  if (caption) { g.font = `italic 700 30px ${SANS}`; g.fillStyle = '#ff9fd6'; wrap(g, caption, W / 2, 360, W - 80, 36, 2); }
  boardT.needsUpdate = true;
}
function wrap(g, s, x, y, maxW, lh, maxLines) { const words = s.split(' '), lines = []; let cur = '';
  for (const w of words) { const t = cur ? cur + ' ' + w : w; if (g.measureText(t).width > maxW && cur) { lines.push(cur); cur = w; } else cur = t; } if (cur) lines.push(cur);
  lines.slice(0, maxLines).forEach((l, i) => g.fillText(l, x, y + (i - (Math.min(lines.length, maxLines) - 1) / 2) * lh)); }

// buttons on the near rail (tilted toward you)
const BTNS = []; let dirtyConsole = true;
function railButton(key, w, x, draw, onClick) {
  const [c, g] = mkCanvas(Math.round(512 * w / .2), 192); const t = canvasTex(c);
  const m = new THREE.Mesh(new THREE.BoxGeometry(w, .016, .075), [woodM, woodM, new THREE.MeshBasicMaterial({ map: t }), woodM, goldM, woodM]);
  m.position.set(x, RY + .045, HZ + RAILW / 2 + .005); m.rotation.x = .55; TABLE.add(m);
  const b = { key, mesh: m, c, g, t, draw, onClick, hov: false, w }; m.userData.btn = b; BTNS.push(b); return b;
}
function drawBtn(b) { const g = b.g, W = b.c.width, H = b.c.height; g.clearRect(0, 0, W, H); g.fillStyle = b.hov ? '#5a3410' : '#24120a'; g.fillRect(0, 0, W, H); g.lineWidth = 12; g.strokeStyle = b.hov ? '#fff' : '#d9a93e'; g.strokeRect(6, 6, W - 12, H - 12); g.textAlign = 'center'; g.textBaseline = 'middle'; b.draw(g, W, H); b.t.needsUpdate = true; }
const btnText = (s, sub, col = '#ffd54a') => (g, W, H) => { g.fillStyle = col; g.font = `900 ${sub ? 64 : 72}px ${SANS}`; g.fillText(typeof s === 'function' ? s() : s, W / 2, sub ? 72 : 98); if (sub) { g.font = `700 38px ${SANS}`; g.fillStyle = '#f3d9b0'; g.fillText(typeof sub === 'function' ? sub() : sub, W / 2, 140); } };
railButton('arcade', .2, -1.22, btnText('◀ Arcade'), () => leave());
railButton('chips', .3, -.92, btnText(() => SAVE.chips.toLocaleString(), 'Freak Chips', '#fff'), () => {});
DEN.forEach((d, i) => railButton('den' + d, .1, -.66 + i * .11, (g, W, H) => { const sel = CR.denom === d; g.fillStyle = CHIPCOL[d]; g.beginPath(); g.arc(W / 2, H / 2, 74, 0, 7); g.fill(); g.lineWidth = 12; g.strokeStyle = sel ? '#ffd54a' : '#fff'; g.setLineDash(sel ? [] : [16, 14]); g.beginPath(); g.arc(W / 2, H / 2, 68, 0, 7); g.stroke(); g.setLineDash([]);
  g.fillStyle = '#fff'; g.beginPath(); g.arc(W / 2, H / 2, 40, 0, 7); g.fill(); g.fillStyle = '#222'; g.font = `900 40px ${SANS}`; g.fillText(String(d), W / 2, H / 2 + 2); if (sel) { g.strokeStyle = '#ffd54a'; g.lineWidth = 10; g.strokeRect(5, 5, W - 10, H - 10); } }, () => { CR.denom = d; sfx('chip'); dirtyConsole = true; dirtyBoard = true; }));
railButton('roll', .22, .3, btnText('ROLL', 'for me'), () => autoRoll());
railButton('take', .22, .54, btnText(() => CR.take ? 'DONE' : 'TAKE', () => CR.take ? 'taking back' : 'back'), () => toggleTake());
railButton('music', .18, .76, btnText('♪', () => SAVE.music ? 'music on' : 'music off'), () => toggleMusic());
function toggleTake() { if (busy()) return; if (!CR.take && !canTakeAny()) { toast('Nothing you can take back right now'); return; } CR.take = !CR.take; sfx('click'); dirtyConsole = dirtyFelt = dirtyBoard = true; }

// ---------------- dice ----------------
const DS = .038, DH = DS / 2;
function dieFace(v) { const [c, g] = mkCanvas(128, 128); g.fillStyle = '#d8202f'; g.fillRect(0, 0, 128, 128); g.fillStyle = '#ff5c68'; g.fillRect(0, 0, 128, 8); g.fillStyle = '#fff';
  const P = { 1: [[0, 0]], 2: [[-1, -1], [1, 1]], 3: [[-1, -1], [0, 0], [1, 1]], 4: [[-1, -1], [1, -1], [-1, 1], [1, 1]], 5: [[-1, -1], [1, -1], [0, 0], [-1, 1], [1, 1]], 6: [[-1, -1], [1, -1], [-1, 0], [1, 0], [-1, 1], [1, 1]] }[v];
  for (const [a, b] of P) { g.beginPath(); g.arc(64 + a * 34, 64 + b * 34, 12, 0, 7); g.fill(); } return new THREE.MeshPhongMaterial({ map: canvasTex(c), shininess: 60, specular: '#333333' }); }
const FACEV = [3, 4, 1, 6, 2, 5]; // +x -x +y -y +z -z (opposite sides add to 7)
const AXES = [new THREE.Vector3(1, 0, 0), new THREE.Vector3(-1, 0, 0), new THREE.Vector3(0, 1, 0), new THREE.Vector3(0, -1, 0), new THREE.Vector3(0, 0, 1), new THREE.Vector3(0, 0, -1)];
const dieMats = FACEV.map(dieFace), dieGeo = new THREE.BoxGeometry(DS, DS, DS);
const DIE = [0, 1].map(() => { const m = new THREE.Mesh(dieGeo, dieMats); TABLE.add(m);
  const sh = new THREE.Mesh(new THREE.CircleGeometry(DS * .8, 16), new THREE.MeshBasicMaterial({ color: '#000', transparent: true, opacity: .35, depthWrite: false })); sh.rotation.x = -Math.PI / 2; TABLE.add(sh);
  return { m, sh, v: new THREE.Vector3(), w: new THREE.Vector3(), ground: false, settle: 0, done: false, off: false }; });
const REST = [new THREE.Vector3(-.025, RY + .035 + DH, HZ + RAILW / 2 - .01), new THREE.Vector3(.025, RY + .035 + DH, HZ + RAILW / 2 - .015)];
const DICE = { state: 'rest', t: 0, hitBack: false, hand: null, from: [], ret: 0 };
function restDice() { DIE.forEach((d, i) => { d.m.position.copy(REST[i]); d.m.quaternion.setFromEuler(new THREE.Euler(0, i * .4, 0)); }); DICE.state = 'rest'; dirtyFelt = true; }
restDice();
function topFace(d) { let best = -2, bi = 0; const t = new THREE.Vector3(); AXES.forEach((a, i) => { t.copy(a).applyQuaternion(d.m.quaternion); if (t.y > best) { best = t.y; bi = i; } }); return bi; }
function canShoot() { if (CR.phase === 'come' && !onTable()) { toast('Put chips on the Pass Line (or the Field) first'); sfx('back'); return false; } return true; }
function onGrab() { CR.take = false; dirtyConsole = true; sfx('rattle'); if (!CR.rolls) say('pit_shake', 'pit', "Shake 'em up and let 'em fly!", { ifQuiet: true }); else if (BUDDY === 'joe' && Math.random() < .14) say('joe_blow', 'joe', 'Give them a blow for luck.', { ifQuiet: true }); }
function launch(p0, v, spread = .035) {
  DICE.state = 'fly'; DICE.t = 0; DICE.hitBack = false; CR.rolls++; CR.msg = ''; dirtyBoard = true;
  DIE.forEach((d, i) => { d.m.position.copy(p0).add(new THREE.Vector3((i ? 1 : -1) * spread / 2, 0, rnd(-.01, .01)));
    d.v.copy(v).add(new THREE.Vector3(rnd(-.15, .15), rnd(-.1, .1), rnd(-.15, .15))); d.w.set(rnd(-25, 25), rnd(-25, 25), rnd(-25, 25)); d.ground = false; d.settle = 0; d.done = false; d.off = false; d.target = null; });
}
function autoRoll() {
  if (DICE.state === 'held') return; if (DICE.state !== 'rest') return; if (!canShoot()) return; onGrab();
  launch(new THREE.Vector3(rnd(-.3, .3), RY + .1, HZ - .05), new THREE.Vector3(rnd(-.35, .35), rnd(.2, .45), -rnd(3.6, 4.4)));
}
function throwDice(v, p) {
  if (v.length() < .75 || v.z > -.3) { // a weak flop is not a throw
    DIE.forEach(d => { d.m.position.y = Math.max(d.m.position.y, FY + DH); });
    say('kane_dropped', 'kane', 'You dropped something!!', { now: true }); sfx('tap', .8); toast('Throw them toward the back wall!'); DICE.state = 'return'; DICE.ret = 0; DICE.from = DIE.map(d => d.m.position.clone()); return; }
  if (v.length() > 7) v.setLength(7);
  launch(p, v, .04);
}
const tmpQ = new THREE.Quaternion(), tmpV = new THREE.Vector3(), UP = new THREE.Vector3(0, 1, 0);
function stepDie(d, dt) {
  if (d.done) return;
  const p = d.m.position;
  if (d.target) { d.m.quaternion.slerp(d.target, Math.min(1, dt * 14)); d.settle += dt; if (d.settle > .3) { d.m.quaternion.copy(d.target); d.done = true; } return; }
  d.v.y -= 9.8 * dt; p.addScaledVector(d.v, dt);
  const wl = d.w.length(); if (wl > 1e-4) { tmpQ.setFromAxisAngle(tmpV.copy(d.w).divideScalar(wl), wl * dt); d.m.quaternion.premultiply(tmpQ); }
  if (p.y < BACKH && p.z < -HZ + DH && Math.abs(p.x) < HX && p.z > -HZ - .1 && p.y > FY) { p.z = -HZ + DH; d.v.z = Math.abs(d.v.z) * .42 + .1; d.v.x += rnd(-.5, .5); d.v.y += rnd(0, .6); d.w.set(rnd(-40, 40), rnd(-40, 40), rnd(-40, 40)); if (!DICE.hitBack) sfx('knock'); DICE.hitBack = true; }
  const inside = Math.abs(p.x) < HX + .005 && Math.abs(p.z) < HZ + .005;
  if (p.y < RY && inside) {
    if (p.x > HX - DH) { p.x = HX - DH; d.v.x = -Math.abs(d.v.x) * .5; d.w.y += rnd(-10, 10); sfx('tap', .4); }
    if (p.x < -HX + DH) { p.x = -HX + DH; d.v.x = Math.abs(d.v.x) * .5; d.w.y += rnd(-10, 10); sfx('tap', .4); }
    if (p.z > HZ - DH) { p.z = HZ - DH; d.v.z = -Math.abs(d.v.z) * .5; sfx('tap', .4); }
    d.ground = false;
    if (p.y < FY + DH) { p.y = FY + DH; const vy = -d.v.y;
      if (vy > .3) { d.v.y = vy * .33; d.w.x += rnd(-12, 12); d.w.z += rnd(-12, 12); sfx('tap', clamp(vy / 3, .1, 1)); } else d.v.y = 0;
      d.ground = true; const f = Math.max(0, 1 - 2.2 * dt); d.v.x *= f; d.v.z *= f;
      const roll = tmpV.set(d.v.z, 0, -d.v.x).divideScalar(DH * 2.2); d.w.lerp(roll, Math.min(1, dt * 6)); d.w.multiplyScalar(Math.max(0, 1 - 2.5 * dt)); }
  } else if (p.y < RY - .01 && !inside) { d.off = true; d.done = true; return; }
  if (p.y < .02) { d.off = true; d.done = true; return; }
  if ((d.ground && d.v.length() < .07) || DICE.t > 5) { // settle flat on the nearest face
    if (!d.ground) p.y = FY + DH; if (!inside) { d.off = true; d.done = true; return; }
    const up = AXES[topFace(d)].clone().applyQuaternion(d.m.quaternion); d.target = new THREE.Quaternion().setFromUnitVectors(up, UP).multiply(d.m.quaternion); d.v.set(0, 0, 0); d.w.set(0, 0, 0); d.settle = 0; }
}
function diceTick(dt) {
  if (DICE.state === 'fly') {
    DICE.t += dt; const n = 6; for (let s = 0; s < n; s++) { for (const d of DIE) stepDie(d, dt / n);
      const [a, b] = DIE; if (!a.done && !b.done && !a.target && !b.target) { const dd = tmpV.subVectors(a.m.position, b.m.position), L = dd.length(); if (L < DS * 1.1 && L > 1e-5) { dd.divideScalar(L); const push = (DS * 1.1 - L) / 2; a.m.position.addScaledVector(dd, push); b.m.position.addScaledVector(dd, -push);
        const rel = a.v.dot(dd) - b.v.dot(dd); if (rel < 0) { a.v.addScaledVector(dd, -rel * .8); b.v.addScaledVector(dd, rel * .8); } } } }
    if (DIE.every(d => d.done)) finishRoll();
  } else if (DICE.state === 'show') { DICE.t += dt; if (DICE.t > 2.2) { DICE.state = 'return'; DICE.ret = 0; DICE.from = DIE.map(d => d.m.position.clone()); } }
  else if (DICE.state === 'return') { DICE.ret += dt / .7; const u = Math.min(1, DICE.ret), e = u * u * (3 - 2 * u);
    DIE.forEach((d, i) => { d.m.position.lerpVectors(DICE.from[i], REST[i], e); d.m.position.y += Math.sin(u * Math.PI) * .12; }); if (u >= 1) { restDice(); afterRoll(); } }
  for (const d of DIE) { const p = d.m.position, onT = Math.abs(p.x) < HX && Math.abs(p.z) < HZ; d.sh.visible = onT && DICE.state !== 'rest' && DICE.state !== 'held'; if (d.sh.visible) { d.sh.position.set(p.x, FY + .001, p.z); const s = clamp(1 - (p.y - FY) * 2, .3, 1); d.sh.scale.setScalar(s); } }
}
function finishRoll() {
  if (DIE.some(d => d.off)) { noRoll('Dice off the table! No roll.'); return; }
  if (!DICE.hitBack) { noRoll('Too short! The dice have to hit the back wall. No roll.'); return; }
  const v = DIE.map(d => FACEV[topFace(d)]); DICE.state = 'show'; DICE.t = 0; resolve(v);
}
function noRoll(s) { CR.rolls = Math.max(0, CR.rolls - 1); toast(s, 3.5); sfx('back'); DICE.state = 'show'; DICE.t = 1.2; }
function afterRoll() { if (SAVE.chips < 5 && !onTable()) { addChips(500 - SAVE.chips); say('pit_refill', 'pit', "Out of chips? Here, have some more. They're pretend anyway."); } }

// ---------------- pops: rolled number + YOU KNOW! ----------------
function textPlane(s, w, h, font, col, edge) { const [c, g] = mkCanvas(1024, Math.round(1024 * h / w)); const m = new THREE.Mesh(new THREE.PlaneGeometry(w, h), new THREE.MeshBasicMaterial({ map: canvasTex(c), transparent: true, depthWrite: false }));
  m.userData.draw = (txt) => { g.clearRect(0, 0, c.width, c.height); g.textAlign = 'center'; g.textBaseline = 'middle'; g.font = font(); g.lineWidth = 22; g.strokeStyle = edge; g.lineJoin = 'round'; g.strokeText(txt, c.width / 2, c.height / 2); g.fillStyle = col; g.fillText(txt, c.width / 2, c.height / 2); m.material.map.needsUpdate = true; };
  m.userData.draw(s); m.visible = false; scene.add(m); return m; }
const NUMPOP = textPlane('7', .5, .25, () => `900 220px ${SANS}`, '#ffe08a', '#3a1d0c'); let numT = 0;
function popNumber(s) { NUMPOP.userData.draw(String(s)); NUMPOP.visible = true; numT = 0; }
const YK = textPlane('YOU KNOW!', 1.9, .5, () => `900 200px ${SANS}`, '#ffd54a', '#5a0f1c'); let ykT = -1;
function showYouKnow() { YK.userData.draw('YOU KNOW!'); YK.visible = true; ykT = 0; }
// confetti
const CONF_N = 400, confPos = new Float32Array(CONF_N * 3), confCol = new Float32Array(CONF_N * 3), confVel = [], confLife = new Float32Array(CONF_N);
const confGeo = new THREE.BufferGeometry(); confGeo.setAttribute('position', new THREE.BufferAttribute(confPos, 3)); confGeo.setAttribute('color', new THREE.BufferAttribute(confCol, 3));
const conf = new THREE.Points(confGeo, new THREE.PointsMaterial({ size: .025, vertexColors: true })); conf.frustumCulled = false; scene.add(conf);
for (let i = 0; i < CONF_N; i++) { confVel.push(new THREE.Vector3()); confPos[i * 3 + 1] = -10; }
let confI = 0; const CC = ['#ffd54a', '#ffffff', '#ff4fa3', '#7fd3ff'].map(c => new THREE.Color(c));
function confetti(at, n) { for (let k = 0; k < n; k++) { const i = confI++ % CONF_N; confPos.set([at.x, at.y, at.z], i * 3); const c = pick(CC); confCol.set([c.r, c.g, c.b], i * 3);
  confVel[i].set(rnd(-1.4, 1.4), rnd(.8, 3), rnd(-1.4, 1.4)); confLife[i] = rnd(1.4, 2.6); } confGeo.attributes.color.needsUpdate = true; }
function confTick(dt) { for (let i = 0; i < CONF_N; i++) { if (confLife[i] <= 0) continue; confLife[i] -= dt; const v = confVel[i]; v.y -= 3.5 * dt; v.multiplyScalar(1 - dt * 1.2);
  confPos[i * 3] += v.x * dt; confPos[i * 3 + 1] += v.y * dt; confPos[i * 3 + 2] += v.z * dt; if (confLife[i] <= 0 || confPos[i * 3 + 1] < 0) { confPos[i * 3 + 1] = -10; confLife[i] = 0; } } confGeo.attributes.position.needsUpdate = true; }

// ---------------- pointing (VR rays + mouse) ----------------
const diceGrab = new THREE.Mesh(new THREE.BoxGeometry(.17, .09, .12), new THREE.MeshBasicMaterial({ visible: false })); diceGrab.position.copy(REST[0]).add(REST[1]).multiplyScalar(.5); TABLE.add(diceGrab);
const ray = new THREE.Raycaster(); const PICKABLE = [felt, ...BTNS.map(b => b.mesh), ...DIE.map(d => d.m), diceGrab];
function pick3(origin, dir) { ray.set(origin, dir); ray.far = 8; const hit = ray.intersectObjects(PICKABLE, false)[0]; if (!hit) return null;
  if (hit.object === felt) { const [px, py] = toCanvas(TABLE.worldToLocal(hit.point.clone())); return { kind: 'felt', key: regionAt(px, py), point: hit.point, dist: hit.distance }; }
  if (hit.object.userData.btn) return { kind: 'btn', btn: hit.object.userData.btn, point: hit.point, dist: hit.distance };
  if (hit.object === diceGrab && DICE.state !== 'rest') return null;
  return { kind: 'dice', point: hit.point, dist: hit.distance }; }
const hoverBy = {}; // source -> hit
function setHover(src, h) { hoverBy[src] = h; }
function applyHover() {
  const keys = new Set(), btns = new Set(); for (const s in hoverBy) { const h = hoverBy[s]; if (!h) continue; if (h.kind === 'felt' && h.key && canClick(h.key)) keys.add(h.key); if (h.kind === 'btn') btns.add(h.btn); }
  if (keys.size !== HOVER.size || [...keys].some(k => !HOVER.has(k))) { HOVER.clear(); keys.forEach(k => HOVER.add(k)); dirtyFelt = true; }
  for (const b of BTNS) { const hv = btns.has(b); if (hv !== b.hov) { b.hov = hv; drawBtn(b); } }
}
function click(h) { if (!h) return false; audio();
  if (h.kind === 'felt' && h.key) { placeBet(h.key); return true; }
  if (h.kind === 'btn') { h.btn.onClick(); dirtyConsole = true; return true; } return false; }

// ---- desktop / phone mouse ----
const mouse = new THREE.Vector2(); let drag = null;
const cv = renderer.domElement;
function mouseRay(e) { const r = cv.getBoundingClientRect(); mouse.set((e.clientX - r.left) / r.width * 2 - 1, -(e.clientY - r.top) / r.height * 2 + 1); ray.setFromCamera(mouse, camera); return ray.ray; }
const holdPlane = new THREE.Plane(new THREE.Vector3(0, 1, 0), -(RY + .14));
cv.addEventListener('pointermove', e => { if (renderer.xr.isPresenting) return; const r = mouseRay(e);
  if (drag) { const p = new THREE.Vector3(); if (r.intersectPlane(holdPlane, p)) { const l = TABLE.worldToLocal(p); l.z = clamp(l.z, -.6, HZ + .25); l.x = clamp(l.x, -HX + .05, HX - .05); drag.hist.push({ t: performance.now() / 1000, p: l.clone() }); while (drag.hist.length > 12) drag.hist.shift(); holdAt(l); } return; }
  setHover('mouse', pick3(r.origin, r.direction)); cv.style.cursor = hoverBy.mouse && (hoverBy.mouse.kind !== 'felt' || hoverBy.mouse.key) ? 'pointer' : 'default'; });
cv.addEventListener('pointerdown', e => { if (renderer.xr.isPresenting) return; audio(); const r = mouseRay(e); const h = pick3(r.origin, r.direction);
  if (h && h.kind === 'dice' && DICE.state === 'rest') { if (!canShoot()) return; DICE.state = 'held'; DICE.hand = 'mouse'; onGrab(); drag = { hist: [] }; cv.setPointerCapture(e.pointerId); return; }
  click(h); });
cv.addEventListener('pointerup', e => { if (!drag) return; const hs = drag.hist; drag = null; if (DICE.state !== 'held') return;
  let v = new THREE.Vector3(); if (hs.length > 2) { const b = hs[hs.length - 1]; let a = hs.find(x => b.t - x.t < .2) || hs[0]; if (a === b) a = hs[hs.length - 2]; if (b.t > a.t) v.subVectors(b.p, a.p).divideScalar(b.t - a.t); }
  if (v.z < -.4) { v.z = Math.min(v.z * 1.3, -2.8); v.x *= .6; v.y = rnd(.2, .5); } else v.set(0, 0, 0);
  const p = DIE[0].m.position.clone().add(DIE[1].m.position).multiplyScalar(.5); throwDice(v, p); });
function holdAt(l) { DIE.forEach((d, i) => { d.m.position.set(l.x + (i ? .02 : -.02), l.y + Math.sin(performance.now() / 60 + i) * .004, l.z); d.m.rotation.set(performance.now() / 300 + i, performance.now() / 410, i); }); }
addEventListener('keydown', e => { if (started === false) return; audio();
  if (e.code === 'Space' || e.code === 'Enter' || e.code === 'KeyR') { e.preventDefault(); autoRoll(); }
  else if (e.code === 'KeyT' || e.code === 'Backspace') { e.preventDefault(); toggleTake(); }
  else if (e.code === 'KeyM') toggleMusic();
  else if (/^Digit[1-4]$/.test(e.code)) { CR.denom = DEN[+e.code.slice(5) - 1]; dirtyConsole = dirtyBoard = true; sfx('chip'); } });

// ---- VR controllers ----
const HANDS = [0, 1].map(i => {
  const ctl = renderer.xr.getController(i), grip = renderer.xr.getControllerGrip(i); scene.add(ctl); scene.add(grip);
  const lineGeo = new THREE.BufferGeometry().setFromPoints([new THREE.Vector3(0, 0, 0), new THREE.Vector3(0, 0, -1)]);
  const line = new THREE.Line(lineGeo, new THREE.LineBasicMaterial({ color: '#ffd54a', transparent: true, opacity: .8 })); ctl.add(line);
  const dot = new THREE.Mesh(new THREE.SphereGeometry(.008, 10, 8), new THREE.MeshBasicMaterial({ color: '#fff' })); scene.add(dot); dot.visible = false;
  const body = new THREE.Group(); grip.add(body);
  const handle = new THREE.Mesh(new THREE.CylinderGeometry(.017, .02, .1, 14), new THREE.MeshPhongMaterial({ color: '#222' })); handle.rotation.x = -1.1; handle.position.set(0, -.015, .03); body.add(handle);
  const ring = new THREE.Mesh(new THREE.TorusGeometry(.035, .006, 8, 24), goldM); ring.position.set(0, .01, -.03); ring.rotation.x = .5; body.add(ring);
  const H = { i, ctl, grip, line, dot, body, src: null, hist: [], btnPrev: [], hold: null, rattleT: 0 };
  ctl.addEventListener('connected', e => { H.src = e.data; body.visible = !e.data.hand; });
  ctl.addEventListener('disconnected', () => { H.src = null; });
  ctl.addEventListener('selectstart', () => press(H, 'select')); ctl.addEventListener('selectend', () => release(H, 'select'));
  ctl.addEventListener('squeezestart', () => press(H, 'squeeze')); ctl.addEventListener('squeezeend', () => release(H, 'squeeze'));
  return H;
});
const tmpO = new THREE.Vector3(), tmpD = new THREE.Vector3(), tmpM = new THREE.Matrix4();
function handRay(H) { H.ctl.updateMatrixWorld(); tmpM.identity().extractRotation(H.ctl.matrixWorld); tmpO.setFromMatrixPosition(H.ctl.matrixWorld); tmpD.set(0, 0, -1).applyMatrix4(tmpM); return [tmpO.clone(), tmpD.clone()]; }
function handPos(H) { const o = H.src && H.src.gripSpace ? H.grip : H.ctl; o.updateMatrixWorld(); return new THREE.Vector3().setFromMatrixPosition(o.matrixWorld); }
function pulse(H, a = .4, ms = 40) { try { const ha = H.src && H.src.gamepad && H.src.gamepad.hapticActuators; if (ha && ha[0]) ha[0].pulse(a, ms); } catch (e) {} }
function press(H, kind) { audio();
  if (DICE.state === 'rest') { const hp = TABLE.worldToLocal(handPos(H)); const near = hp.distanceTo(REST[0]) < .2 || hp.distanceTo(REST[1]) < .2;
    const [o, d] = handRay(H); const h = pick3(o, d); const pointed = kind === 'select' && h && h.kind === 'dice';
    if (near || pointed) { if (!canShoot()) return; DICE.state = 'held'; DICE.hand = H; H.hold = kind; H.hist.length = 0; onGrab(); pulse(H, .6, 60); return; } }
  if (kind !== 'select') return; const [o, d] = handRay(H); if (click(pick3(o, d))) pulse(H, .3, 30);
}
function release(H, kind) { if (DICE.state !== 'held' || DICE.hand !== H || H.hold !== kind) return; H.hold = null;
  const hs = H.hist; let v = new THREE.Vector3(); if (hs.length > 2) { const b = hs[hs.length - 1]; let a = hs.find(x => b.t - x.t < .09) || hs[0]; if (a === b) a = hs[hs.length - 2]; if (b.t > a.t) v.subVectors(b.p, a.p).divideScalar(b.t - a.t); }
  v.multiplyScalar(1.15); const p = DIE[0].m.position.clone().add(DIE[1].m.position).multiplyScalar(.5); throwDice(v, p); pulse(H, .2, 30); }
function vrTick(dt, t) {
  for (const H of HANDS) {
    const live = !!H.src; H.line.visible = live && !(DICE.state === 'held' && DICE.hand === H); H.dot.visible = false; if (!live) { setHover('h' + H.i, null); continue; }
    const hp = TABLE.worldToLocal(handPos(H)); H.hist.push({ t, p: hp.clone() }); while (H.hist.length > 14) H.hist.shift();
    if (DICE.state === 'held' && DICE.hand === H) { DIE.forEach((d, i) => { d.m.position.set(hp.x + (i ? .019 : -.019), hp.y - .01, hp.z - .03); d.m.rotation.set(t * 3 + i, t * 2.3, i); });
      const n = H.hist.length; if (n > 3) { const sp = H.hist[n - 1].p.distanceTo(H.hist[n - 3].p) / Math.max(.001, H.hist[n - 1].t - H.hist[n - 3].t); H.rattleT -= dt; if (sp > 1.2 && H.rattleT <= 0) { sfx('rattle'); pulse(H, .25, 20); H.rattleT = .22; } }
      setHover('h' + H.i, null); }
    else { const [o, d] = handRay(H); const h = pick3(o, d); setHover('h' + H.i, h); H.line.scale.z = h ? h.dist : 1.5; if (h) { H.dot.visible = true; H.dot.position.copy(h.point); } }
    // A/X = roll for me, B/Y = take back
    const gp = H.src.gamepad; if (gp) { const b4 = !!(gp.buttons[4] && gp.buttons[4].pressed), b5 = !!(gp.buttons[5] && gp.buttons[5].pressed);
      if (b4 && !H.btnPrev[4]) autoRoll(); if (b5 && !H.btnPrev[5]) toggleTake(); H.btnPrev[4] = b4; H.btnPrev[5] = b5; }
  }
}

// ---------------- start / VR button ----------------
let started = false;
function begin() { if (started) return; started = true; audio(); startMusic(); for (const v of VOICES) getBuf(v);
  say('pit_subaru', 'pit', 'Well, well, well. Welcome back, Subaru!', { now: true });
  if (me() === 'stef') say('stef_subaru', 'stef', 'Subaru?'); else if (me() === 'leanne') say('leanne_happens', 'leanne', 'What happens in Vegas...');
  if (BUDDY === 'joe') say('joe_roll', 'joe', "Let's roll."); afterRoll(); }
const bVR = $('bVR'), bFlat = $('bFlat');
bFlat.onclick = () => { $('start').style.display = 'none'; begin(); };
let xrSession = null;
async function enterVR() {
  try { audio(); startMusic(); const s = await navigator.xr.requestSession('immersive-vr', { optionalFeatures: ['local-floor', 'bounded-floor', 'hand-tracking'] });
    xrSession = s; s.addEventListener('end', () => { xrSession = null; camera.position.copy(DESK_EYE); fitDesk(); }); await renderer.xr.setSession(s); $('start').style.display = 'none'; begin();
  } catch (e) { $('vrnote').textContent = 'Could not start VR: ' + (e && e.message || e); }
}
if (navigator.xr && navigator.xr.isSessionSupported) navigator.xr.isSessionSupported('immersive-vr').then(ok => { if (ok) { bVR.disabled = false; bVR.textContent = 'Enter VR'; bVR.onclick = enterVR; bVR.focus(); } else { bVR.textContent = 'VR not available here'; $('vrnote').textContent = 'No VR headset found on this device. Play on this screen, or open this page in the Meta Quest browser.'; } }).catch(() => { bVR.textContent = 'VR not available here'; });
else { bVR.textContent = 'VR not available here'; $('vrnote').textContent = location.protocol === 'https:' || location.hostname === 'localhost' ? 'This browser has no WebXR. Play on this screen, or open this page in the Meta Quest browser.' : 'VR needs an https:// link.'; }

function leave() { const back = onTable(); if (back) { addChips(back); } CR.pass = CR.field = CR.come = CR.odds = 0; for (const n in CR.cp) CR.cp[n] = 0; for (const n in CR.pl) CR.pl[n] = 0; save();
  if (xrSession) xrSession.end().catch(() => {}); setTimeout(() => { location.href = '../'; }, 150); }
addEventListener('pagehide', () => { const back = onTable(); if (back) { SAVE.chips += back; CR.pass = CR.field = CR.come = CR.odds = 0; for (const n in CR.cp) CR.cp[n] = 0; for (const n in CR.pl) CR.pl[n] = 0; save(); } });
$('home').onclick = e => { e.preventDefault(); leave(); };

// ---------------- main loop ----------------
const clock = new THREE.Timer(); const camW = new THREE.Vector3();
renderer.setAnimationLoop(() => {
  clock.update(); const dt = Math.min(.05, clock.getDelta()), t = clock.getElapsed();
  if (renderer.xr.isPresenting) vrTick(dt, t); else if (DICE.state === 'held' && DICE.hand === 'mouse' && !drag) DICE.state = 'rest';
  applyHover(); diceTick(dt); puckTick(dt); confTick(dt); voiceTick(dt); musicTick(dt);
  if (toastT > 0) { toastT -= dt; if (toastT <= 0) dirtyBoard = true; }
  if (dirtyChips) rebuildChips(); if (dirtyFelt) drawFelt();
  boardTimer -= dt; if (dirtyBoard && boardTimer <= 0) { drawBoard(); boardTimer = .1; }
  if (dirtyConsole) { dirtyConsole = false; BTNS.forEach(drawBtn); }
  // standees face you; Joe hops on wins; the pit boss sways; Nanna hovers; casino life wanders
  (renderer.xr.isPresenting ? renderer.xr.getCamera() : camera).getWorldPosition(camW);
  for (const s of STANDEES) if (s.face) s.grp.rotation.y = Math.atan2(camW.x - s.grp.position.x, camW.z - s.grp.position.z);
  if (joeHopT > 0) joeHopT -= dt; JOE.grp.position.y = joeHopT > 0 ? Math.abs(Math.sin(t * 9)) * .12 : Math.sin(t * 1.7) * .006;
  PIT.grp.position.y = Math.sin(t * 2.1) * .01; NANNA.grp.position.y = .18 + Math.sin(t * 1.3) * .04;
  SHOW.grp.position.set(-3 + Math.sin(t * .12) * 1.6, 0, -4.6 + Math.cos(t * .12) * .5); BOT.grp.position.set(3.4 + Math.sin(t * .2) * .5, Math.abs(Math.sin(t * 3)) * .03, -1.6 + Math.cos(t * .2) * 1.2);
  if (NUMPOP.visible) { numT += dt; NUMPOP.position.set(0, 1.12 + numT * .08, -1.75); NUMPOP.lookAt(camW); NUMPOP.material.opacity = clamp(2.2 - numT, 0, 1); if (numT > 2.2) NUMPOP.visible = false; }
  if (YK.visible) { ykT += dt; const s = ykT < .3 ? ykT / .3 * 1.15 : 1 + Math.sin(ykT * 6) * .04; YK.scale.setScalar(s); YK.position.set(0, 1.42, -1.25); YK.lookAt(camW); YK.material.opacity = clamp(4.4 - ykT, 0, 1); if (ykT > 4.4) YK.visible = false; }
  renderer.render(scene, camera);
});

// test hooks (?debug)
if (/debug/.test(location.search + location.hash)) window.DBG = { CR, SAVE, DICE, DIE, placeBet, autoRoll, resolve, hotStreak, begin, throwDice, THREE, camera, TABLE };
