// Casino Freakinator VR: shared core (renderer, room, audio, chips, input for controllers, hands and mouse, walking).
import * as THREE from 'three';
import { XRHandModelFactory } from 'three/addons/webxr/XRHandModelFactory.js';
import { XRControllerModelFactory } from 'three/addons/webxr/XRControllerModelFactory.js';
import { makeCtlHand, poseCtlHand } from './ctlhand.js';
export { THREE };

export const rnd = (a, b) => a + Math.random() * (b - a), clamp = (v, a, b) => Math.max(a, Math.min(b, v)), pick = a => a[Math.floor(Math.random() * a.length)];
export const SANS = 'system-ui,"Segoe UI",Roboto,Arial,sans-serif';
export const CAST = ['stef', 'dylan', 'ross', 'joe', 'leanne', 'jamie', 'imogen', 'tawni', 'danni', 'cayden', 'quin', 'kaylee', 'kane', 'nibs', 'ryan'];
export const CNAME = { stef: 'Stef', dylan: 'Dylan', ross: 'Ross', joe: 'Joe', leanne: 'Leanne', jamie: 'Jamie', imogen: 'Imogen', tawni: 'Tawni', danni: 'Danni', cayden: 'Cayden', quin: 'Quin', kaylee: 'Kaylee', kane: 'Kane', nibs: 'Ryan (Jedi Nibs)', ryan: 'Ryan (Darth Sanchez)', mom: 'Nanna' };
export const HEIGHT = { kaylee: 1.3, kane: 1.3, cayden: 1.55, quin: 1.65, mom: 1.45 };
export const hOf = c => HEIGHT[c] || 1.8;

// ---------------- save (shared with the 2D casino) ----------------
export const SAVE = Object.assign({ chips: 1000, char: 'stef', bestChips: 1000, streakBest: 0, music: 1, voices: 1, spins: 0, sinceJack: 0, jackpots: 0 }, (() => { try { return JSON.parse(localStorage.getItem('pdCasino') || '{}'); } catch (e) { return {}; } })());
export function save() { try { const cur = JSON.parse(localStorage.getItem('pdCasino') || '{}'); for (const k of ['chips', 'bestChips', 'streakBest', 'music', 'char', 'spins', 'sinceJack', 'jackpots']) cur[k] = SAVE[k]; localStorage.setItem('pdCasino', JSON.stringify(cur)); } catch (e) {} }
export const me = () => SAVE.char || 'stef';
// VR-only progress (holocrons, photos, best scores), kept between visits
export const VRS = Object.assign({ holo: [], photos: 0, duelWins: 0, buffetBest: 0, raceBest: 0, drumBest: 0, londonKm: 0, fetches: 0, treats: 0, trainBest: 0, visits: 0 }, (() => { try { return JSON.parse(localStorage.getItem('pdVR') || '{}'); } catch (e) { return {}; } })());
export function saveVR() { try { localStorage.setItem('pdVR', JSON.stringify(VRS)); } catch (e) {} }
export const UI = { dirty: true }; // any station board redraw flag
export function addChips(n) { SAVE.chips = Math.max(0, Math.round(SAVE.chips + n)); SAVE.bestChips = Math.max(SAVE.bestChips || 0, SAVE.chips); save(); UI.dirty = true; for (const f of CHIP_LISTENERS) f(); }
export const CHIP_LISTENERS = [];
export function refillIfBroke() { if (SAVE.chips < 5) { addChips(500 - SAVE.chips); say('pit_refill', 'Pit Boss Bot', "Out of chips? Here, have some more. They're pretend anyway."); return true; } return false; }
let toastS = '', toastT = 0;
export function toast(s, d = 3) { toastS = s; toastT = d; UI.dirty = true; }
export const getToast = () => toastT > 0 ? toastS : '';

// ---------------- audio ----------------
export let AC = null; let sfxBus = null, voiceBus = null, MUS = null;
export function audio() {
  if (AC) { if (AC.state === 'suspended') AC.resume(); return AC; }
  try { AC = new (window.AudioContext || window.webkitAudioContext)(); } catch (e) { return null; }
  sfxBus = AC.createGain(); sfxBus.gain.value = .9; sfxBus.connect(AC.destination); voiceBus = AC.createGain(); voiceBus.connect(AC.destination); return AC;
}
function tone(f, d, type = 'sine', g = .2, when = 0, slide = 0) { if (!AC) return; const t = AC.currentTime + when, o = AC.createOscillator(), gg = AC.createGain(); o.type = type; o.frequency.setValueAtTime(f, t); if (slide) o.frequency.exponentialRampToValueAtTime(Math.max(30, f + slide), t + d); gg.gain.setValueAtTime(g, t); gg.gain.exponentialRampToValueAtTime(.001, t + d); o.connect(gg); gg.connect(sfxBus); o.start(t); o.stop(t + d + .02); }
function noise(d, g = .2, when = 0, hp = 1500, lp = 0) { if (!AC) return; const t = AC.currentTime + when, n = Math.floor(AC.sampleRate * d), b = AC.createBuffer(1, n, AC.sampleRate), a = b.getChannelData(0);
  for (let i = 0; i < n; i++) a[i] = (Math.random() * 2 - 1) * (1 - i / n);
  const s = AC.createBufferSource(); s.buffer = b; let node = s; const f = AC.createBiquadFilter(); f.type = 'highpass'; f.frequency.value = hp; node.connect(f); node = f;
  if (lp) { const l = AC.createBiquadFilter(); l.type = 'lowpass'; l.frequency.value = lp; node.connect(l); node = l; }
  const gg = AC.createGain(); gg.gain.value = g; node.connect(gg); gg.connect(sfxBus); s.start(t); }
export function sfx(k, g = 1) {
  if (!audio()) return;
  if (k === 'chip') { tone(3000, .04, 'square', .04 * g); noise(.03, .07 * g, 0, 4000); }
  else if (k === 'click') tone(880, .06, 'triangle', .1);
  else if (k === 'win') [523, 659, 784, 1047].forEach((f, i) => tone(f, .16, 'triangle', .14, i * .08));
  else if (k === 'big') [523, 659, 784, 1047, 784, 1047, 1319].forEach((f, i) => tone(f, .2, 'triangle', .16, i * .09));
  else if (k === 'lose') { tone(330, .18, 'triangle', .1); tone(247, .3, 'triangle', .1, .16); }
  else if (k === 'rattle') { for (let i = 0; i < 4; i++) noise(.025, .2, i * .045 + Math.random() * .02, 1800); }
  else if (k === 'tap') { noise(.03, clamp(.08 + .25 * g, 0, .4), 0, 1200); tone(260, .03, 'square', .03 * g); }
  else if (k === 'knock') { noise(.05, .35, 0, 700); tone(150, .06, 'square', .07); }
  else if (k === 'back') tone(440, .08, 'triangle', .1, 0, -120);
  else if (k === 'card') noise(.06, .25, 0, 2500);
  else if (k === 'tick') noise(.015, .12, 0, 3000);
  else if (k === 'stop') { tone(180, .08, 'square', .1); noise(.04, .1, 0, 800); }
  else if (k === 'slap') { noise(.08, .6, 0, 900); tone(320, .05, 'square', .08); }
  else if (k === 'crowd') { for (let i = 0; i < 14; i++) noise(rnd(.25, .6), .05 * g, rnd(0, .5), 500, 3000); for (let i = 0; i < 6; i++) tone(rnd(500, 900), .25, 'triangle', .025 * g, rnd(0, .5), rnd(80, 260)); }
  else if (k === 'groan') { for (let i = 0; i < 8; i++) noise(rnd(.4, .7), .045 * g, rnd(0, .3), 200, 900); for (let i = 0; i < 5; i++) tone(rnd(160, 260), .6, 'sawtooth', .012 * g, rnd(0, .25), -70); }
  else if (k === 'ball') noise(.02, .05 * g, 0, 5000);
  else if (k === 'whoosh') noise(.35, .12, 0, 600);
  else if (k === 'quack') { tone(520, .12, 'sawtooth', .07, 0, -180); tone(500, .12, 'sawtooth', .06, .14, -160); }
  else if (k === 'ding') { tone(1568, .4, 'sine', .14); tone(2093, .5, 'sine', .08, .05); }
  else if (k === 'step') noise(.05, .05, 0, 300, 1200);
}
const BUF = {};
export function getBuf(id) { if (BUF[id]) return BUF[id]; if (!audio()) return Promise.resolve(null);
  return BUF[id] = fetch('vo/' + id + '.mp3').then(r => r.ok ? r.arrayBuffer() : null).then(a => a && new Promise(res => AC.decodeAudioData(a, res, () => res(null)))).catch(() => null); }
const VQ = []; let speaking = null, hushed = false; export let caption = '', captionT = 0;
// quiet the talking while the microphone is listening
export function hush(on) { hushed = on; if (!on) return; VQ.length = 0; if (speaking && speaking.src) try { speaking.src.stop(); } catch (e) {} speaking = null; caption = ''; captionT = 0; UI.dirty = true; }
export function say(id, who, text, opt = {}) { if (hushed || opt.ifQuiet && (speaking || VQ.length)) return; if (opt.now) VQ.length = 0; VQ.push({ id, who, text, opt }); }
export const isQuiet = () => !speaking && !VQ.length;
export function playClip(id, gain = 1) { getBuf(id).then(b => { if (!b || !AC) return; const s = AC.createBufferSource(); s.buffer = b; const g = AC.createGain(); g.gain.value = gain; s.connect(g); g.connect(voiceBus); s.start(); }); }
// play sound bytes (a chat reply from the relay) through the game's own audio, which the headset has already unlocked
export function playBytes(bytes, onEnd) { const ac = audio(); if (!ac) return Promise.resolve(null);
  return new Promise(res => ac.decodeAudioData(bytes, res, () => res(null))).then(b => { if (!b) return null; const s = ac.createBufferSource(); s.buffer = b; const g = ac.createGain(); g.gain.value = 1.1; s.connect(g); g.connect(voiceBus); s.onended = onEnd; s.start(); return s; }); }
function voiceTick(dt) {
  if (captionT > 0) { captionT -= dt; if (captionT <= 0) { caption = ''; UI.dirty = true; } }
  const now = AC ? AC.currentTime : performance.now() / 1000;
  if (speaking) { if (now < speaking.end) return; speaking = null; }
  const v = VQ.shift(); if (!v) return;
  speaking = { end: now + 1 + v.text.length * .05 }; caption = v.who + ': ' + v.text; captionT = 3 + v.text.length * .04; UI.dirty = true;
  if (!SAVE.voices) return; const sp = speaking;
  getBuf(v.id).then(b => { if (!b || !AC) return; const s = AC.createBufferSource(); s.buffer = b; const g = AC.createGain(); g.gain.value = v.opt.gain || 1.1; s.connect(g); g.connect(voiceBus); s.start(); sp.src = s; sp.end = AC.currentTime + b.duration + .12; captionT = Math.max(captionT, b.duration + .8); });
}
export function startMusic() { if (MUS) return; MUS = new Audio(musSrc); MUS.loop = true; MUS.volume = 0; if (SAVE.music) MUS.play().catch(() => {}); }
let musSrc = 'vo/music_hepcats.mp3', musMul = 1;
export function setMusic(src, mul = 1) { musMul = mul; if (!src || src === musSrc) return; musSrc = src; if (!MUS) return; MUS.src = src; MUS.load(); if (SAVE.music) MUS.play().catch(() => {}); }
function musicTick(dt) { if (!MUS) return; const want = SAVE.music && !hushed ? (speaking ? .1 : .28) * musMul : 0; MUS.volume = clamp(MUS.volume + (want - MUS.volume) * Math.min(1, dt * 4), 0, 1); }
export function toggleMusic() { SAVE.music = SAVE.music ? 0 : 1; save(); if (MUS) { if (SAVE.music) MUS.play().catch(() => {}); else MUS.pause(); } UI.dirty = true; }

// ---------------- renderer / scene ----------------
export const renderer = new THREE.WebGLRenderer({ antialias: true });
renderer.setPixelRatio(Math.min(2, devicePixelRatio)); renderer.setSize(innerWidth, innerHeight);
renderer.outputColorSpace = THREE.SRGBColorSpace; renderer.xr.enabled = true; renderer.xr.setReferenceSpaceType('local-floor');
try { renderer.xr.setFoveation(1); } catch (e) {} // Quest: strongest fixed foveation = steadier frame rate
document.body.appendChild(renderer.domElement);
export const scene = new THREE.Scene(); scene.background = new THREE.Color('#14060c'); scene.fog = new THREE.Fog('#14060c', 12, 28);
export const camera = new THREE.PerspectiveCamera(66, innerWidth / innerHeight, .02, 80); scene.add(camera);
export const WORLD = new THREE.Group(); scene.add(WORLD); // the whole casino; moved around you when you walk or jump to a table
const DESK_EYE = new THREE.Vector3(0, 1.9, .35), DESK_LOOK = new THREE.Vector3(0, .5, -1.5);
export function fitDesk() { const a = innerWidth / innerHeight, k = a < 1.3 ? 1.3 - a : 0; const st = typeof STATIONS !== 'undefined' && STATIONS[RIG.at], E = (st && st.desk && st.desk[0]) || DESK_EYE, Lk = (st && st.desk && st.desk[1]) || DESK_LOOK;
  camera.position.set(E.x, E.y + k * 1.6, E.z + k * 1.0); camera.lookAt(Lk.x, Lk.y, Lk.z);
  camera.fov = a < 1.3 ? Math.max(66, 2 * Math.atan(Math.tan(.55) / a) * 180 / Math.PI) : 66; camera.updateProjectionMatrix(); }
addEventListener('resize', () => { camera.aspect = innerWidth / innerHeight; renderer.setSize(innerWidth, innerHeight); fitDesk(); });
export const ANISO = renderer.capabilities.getMaxAnisotropy();
scene.add(new THREE.HemisphereLight('#ffe7c4', '#3a1020', 1.4));
const sun = new THREE.DirectionalLight('#fff2d8', 1.6); sun.position.set(1, 5, 2); scene.add(sun);

const loader = new THREE.TextureLoader();
export function tex(url, rep) { const t = loader.load(url); t.colorSpace = THREE.SRGBColorSpace; t.anisotropy = ANISO; if (rep) { t.wrapS = t.wrapT = THREE.RepeatWrapping; t.repeat.set(rep[0], rep[1]); } return t; }
export function canvasTex(c) { const t = new THREE.CanvasTexture(c); t.colorSpace = THREE.SRGBColorSpace; t.anisotropy = ANISO; return t; }
export function mkCanvas(w, h) { const c = document.createElement('canvas'); c.width = w; c.height = h; return [c, c.getContext('2d')]; }
export function rr(g, x, y, w, h, r) { g.beginPath(); g.moveTo(x + r, y); g.arcTo(x + w, y, x + w, y + h, r); g.arcTo(x + w, y + h, x, y + h, r); g.arcTo(x, y + h, x, y, r); g.arcTo(x, y, x + w, y, r); g.closePath(); }
export function wrap(g, s, x, y, maxW, lh, maxLines) { const words = String(s).split(' '), lines = []; let cur = '';
  for (const w of words) { const t = cur ? cur + ' ' + w : w; if (g.measureText(t).width > maxW && cur) { lines.push(cur); cur = w; } else cur = t; } if (cur) lines.push(cur);
  const n = Math.min(lines.length, maxLines); lines.slice(0, maxLines).forEach((l, i) => g.fillText(l, x, y + (i - (n - 1) / 2) * lh)); }
export const MAT = {
  wood: new THREE.MeshPhongMaterial({ color: '#4a2610', shininess: 40 }), leather: new THREE.MeshPhongMaterial({ color: '#3a0c16', shininess: 60 }),
  gold: new THREE.MeshPhongMaterial({ color: '#d9a93e', shininess: 90, specular: '#fff1c0' }), dark: new THREE.MeshPhongMaterial({ color: '#222' }),
};
export const box = (parent, w, h, d, m, x, y, z) => { const b = new THREE.Mesh(new THREE.BoxGeometry(w, h, d), m); b.position.set(x, y, z); parent.add(b); return b; };

// ---- standees: cast cutouts with real thickness (stacked layers make a solid edge), a soft floor shadow, breathing, and they turn to face you ----
export const STANDEES = [];
const imgSize = {};
const LAYERS = 9;
const thickGeo = (() => { const pos = [], uv = [], col = [], idx = [];
  for (let k = 0; k < LAYERS; k++) { const z = .5 - k / (LAYERS - 1), c = k === 0 ? 1 : k === LAYERS - 1 ? .78 : .42 + .1 * Math.sin(k), o = pos.length / 3;
    pos.push(-.5, -.5, z, .5, -.5, z, .5, .5, z, -.5, .5, z); uv.push(0, 0, 1, 0, 1, 1, 0, 1); for (let i = 0; i < 4; i++) col.push(c, c * .97, c * .95); idx.push(o, o + 1, o + 2, o, o + 2, o + 3); }
  const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3)); g.setAttribute('uv', new THREE.Float32BufferAttribute(uv, 2)); g.setAttribute('color', new THREE.Float32BufferAttribute(col, 3)); g.setAttribute('normal', new THREE.Float32BufferAttribute(new Array(LAYERS * 4).fill([0, 0, 1]).flat(), 3)); g.setIndex(idx); return g; })();
const shadowTex = (() => { const c = document.createElement('canvas'); c.width = c.height = 128; const g = c.getContext('2d'); const r = g.createRadialGradient(64, 64, 4, 64, 64, 62); r.addColorStop(0, 'rgba(0,0,0,.55)'); r.addColorStop(1, 'rgba(0,0,0,0)'); g.fillStyle = r; g.fillRect(0, 0, 128, 128); return new THREE.CanvasTexture(c); })();
const shadowMat = new THREE.MeshBasicMaterial({ map: shadowTex, transparent: true, depthWrite: false }), shadowGeo = new THREE.PlaneGeometry(1, 1).rotateX(-Math.PI / 2);
export function standee(parent, img, h, x, z, opt = {}) {
  const t = tex('img/' + img + '.webp'), flat = !!opt.flat;
  const m = new THREE.Mesh(flat ? new THREE.PlaneGeometry(1, 1) : thickGeo, new THREE.MeshLambertMaterial({ map: t, alphaTest: .5, side: THREE.DoubleSide, vertexColors: !flat }));
  const grp = new THREE.Group(); grp.add(m); grp.position.set(x, opt.y || 0, z); parent.add(grp);
  let sh = null; if (!flat && !opt.y) { sh = new THREE.Mesh(shadowGeo, shadowMat); sh.position.y = .006; sh.renderOrder = -1; grp.add(sh); }
  const fit = (w0, h0) => { const w = h * w0 / h0; m.scale.set(w, h, flat ? 1 : Math.max(.025, Math.min(.09, h * .045))); m.position.y = h / 2; if (sh) sh.scale.set(w * .85, 1, Math.max(.35, w * .5)); };
  if (imgSize[img]) fit(...imgSize[img]); else { const i = new Image(); i.onload = () => { imgSize[img] = [i.width, i.height]; fit(i.width, i.height); }; i.src = 'img/' + img + '.webp'; }
  const s = { grp, mesh: m, shadow: sh, face: opt.face !== false, baseY: opt.y || 0, h, img, alive: !flat && opt.alive !== false, ph: Math.random() * 7, yaw: null, wave: 0 }; STANDEES.push(s); return s;
}
export function setStandeeImg(s, img) { if (s.img === img) return; s.img = img; s.mesh.material.map = tex('img/' + img + '.webp'); s.mesh.material.needsUpdate = true; const i = new Image(); i.onload = () => { s.mesh.scale.set(s.h * i.width / i.height, s.h, s.mesh.scale.z); s.mesh.position.y = s.h / 2; }; i.src = 'img/' + img + '.webp'; }
const _sp = new THREE.Vector3(), _q = new THREE.Quaternion(), _e = new THREE.Euler();
function standeeTick(dt, t) {
  for (const s of STANDEES) {
    // skip people in rooms you're not in (each room hangs off WORLD and is hidden as a whole)
    if (!s.top) { let o = s.grp; while (o.parent && o.parent !== WORLD && o.parent !== scene) o = o.parent; s.top = o; } if (!s.top.visible || !s.grp.visible) continue;
    if (s.face) { s.grp.getWorldPosition(_sp); const parentYaw = s.grp.parent ? _e.setFromQuaternion(s.grp.parent.getWorldQuaternion(_q), 'YXZ').y : 0; const want = Math.atan2(camW.x - _sp.x, camW.z - _sp.z) - parentYaw;
      if (s.yaw === null) s.yaw = want; let d = want - s.yaw; d = Math.atan2(Math.sin(d), Math.cos(d));
      // turn smoothly once you've moved a bit, then hold still (no shimmer from small head movements)
      if (!s.alive) s.yaw += d * Math.min(1, dt * 20); else { if (Math.abs(d) > .2) s.turning = true; else if (Math.abs(d) < .03) s.turning = false; if (s.turning) s.yaw += d * Math.min(1, dt * 3.5); } s.grp.rotation.y = s.yaw; }
    if (s.alive) { const br = Math.sin(t * 1.7 + s.ph); s.mesh.scale.y = s.h * (1 + br * .008); s.mesh.position.y = s.mesh.scale.y / 2 + (s.liftY || 0) + (s.hopY || 0) + (s.walkY || 0);
      let rz = Math.sin(t * .6 + s.ph) * .018 + (s.tilt || 0); if (s.wave > 0) { s.wave -= dt; rz += Math.sin(s.wave * 14) * .07; } s.mesh.rotation.z = rz; }
  }
}
// ---- text planes / pops ----
export function textPlane(parent, w, h, font, col, edge) { const [c, g] = mkCanvas(1024, Math.round(1024 * h / w)); const m = new THREE.Mesh(new THREE.PlaneGeometry(w, h), new THREE.MeshBasicMaterial({ map: canvasTex(c), transparent: true, depthWrite: false }));
  m.userData.draw = (txt) => { g.clearRect(0, 0, c.width, c.height); g.textAlign = 'center'; g.textBaseline = 'middle'; g.font = font; { const mw = g.measureText(txt).width, lim = c.width * .9; if (mw > lim) g.font = font.replace(/(\d+)px/, (m0, n) => Math.floor(n * lim / mw) + 'px'); } g.lineWidth = 22; g.strokeStyle = edge; g.lineJoin = 'round'; g.strokeText(txt, c.width / 2, c.height / 2); g.fillStyle = col; g.fillText(txt, c.width / 2, c.height / 2); m.material.map.needsUpdate = true; };
  m.visible = false; m.renderOrder = 5; parent.add(m); return m; }
const POPS = [];
export function pop(parent, txt, x, y, z, w = 1.9, dur = 2.4, col = '#ffd54a') { const m = textPlane(parent, w, w * .27, `900 200px ${SANS}`, col, '#5a0f1c'); m.userData.draw(txt); m.visible = true; m.position.set(x, y, z); POPS.push({ m, t: 0, dur }); }

// ---- confetti ----
const CONF_N = 500, confPos = new Float32Array(CONF_N * 3), confCol = new Float32Array(CONF_N * 3), confVel = [], confLife = new Float32Array(CONF_N);
const confGeo = new THREE.BufferGeometry(); confGeo.setAttribute('position', new THREE.BufferAttribute(confPos, 3)); confGeo.setAttribute('color', new THREE.BufferAttribute(confCol, 3));
const conf = new THREE.Points(confGeo, new THREE.PointsMaterial({ size: .025, vertexColors: true })); conf.frustumCulled = false; scene.add(conf);
for (let i = 0; i < CONF_N; i++) { confVel.push(new THREE.Vector3()); confPos[i * 3 + 1] = -10; }
let confI = 0; const CC = ['#ffd54a', '#ffffff', '#ff4fa3', '#7fd3ff'].map(c => new THREE.Color(c));
export function confetti(at, n) { for (let k = 0; k < n; k++) { const i = confI++ % CONF_N; confPos.set([at.x, at.y, at.z], i * 3); const c = pick(CC); confCol.set([c.r, c.g, c.b], i * 3); confVel[i].set(rnd(-1.4, 1.4), rnd(.8, 3), rnd(-1.4, 1.4)); confLife[i] = rnd(1.4, 2.6); } confGeo.attributes.color.needsUpdate = true; }
function confTick(dt) { for (let i = 0; i < CONF_N; i++) { if (confLife[i] <= 0) continue; confLife[i] -= dt; const v = confVel[i]; v.y -= 3.5 * dt; v.multiplyScalar(1 - dt * 1.2); confPos[i * 3] += v.x * dt; confPos[i * 3 + 1] += v.y * dt; confPos[i * 3 + 2] += v.z * dt; if (confLife[i] <= 0 || confPos[i * 3 + 1] < 0) { confPos[i * 3 + 1] = -10; confLife[i] = 0; } } confGeo.attributes.position.needsUpdate = true; }

// ---------------- room ----------------
export const FLOOR_R = 11;
export const floorMesh = (() => {
  const [c, g] = mkCanvas(512, 512); g.fillStyle = '#5a0f1c'; g.fillRect(0, 0, 512, 512);
  for (let i = 0; i < 4; i++) for (let j = 0; j < 4; j++) { const x = i * 128 + 64, y = j * 128 + 64; g.strokeStyle = '#c9962f'; g.lineWidth = 5; g.beginPath(); g.arc(x, y, 34, 0, 7); g.stroke(); g.fillStyle = '#1f7a7a'; g.beginPath(); g.arc(x, y, 14, 0, 7); g.fill();
    g.strokeStyle = '#8a1f33'; g.lineWidth = 9; g.beginPath(); g.moveTo(x - 64, y - 64); g.lineTo(x + 64, y + 64); g.moveTo(x + 64, y - 64); g.lineTo(x - 64, y + 64); g.stroke(); g.fillStyle = '#e0b34a'; g.beginPath(); g.arc(x - 64, y - 64, 6, 0, 7); g.fill(); }
  const t = canvasTex(c); t.wrapS = t.wrapT = THREE.RepeatWrapping; t.repeat.set(24, 24);
  const f = new THREE.Mesh(new THREE.CircleGeometry(FLOOR_R, 64), new THREE.MeshLambertMaterial({ map: t })); f.rotation.x = -Math.PI / 2; WORLD.add(f);
  const wall = new THREE.Mesh(new THREE.CylinderGeometry(FLOOR_R, FLOOR_R, 4, 80, 1, true), new THREE.MeshBasicMaterial({ map: tex('img/wall.webp', [3, 1]), side: THREE.BackSide })); wall.position.y = 2; WORLD.add(wall);
  const ceil = new THREE.Mesh(new THREE.CircleGeometry(FLOOR_R, 64), new THREE.MeshBasicMaterial({ color: '#1c0811' })); ceil.rotation.x = Math.PI / 2; ceil.position.y = 4; WORLD.add(ceil);
  for (const r of [2.4, 5, 8]) { const ring = new THREE.Mesh(new THREE.TorusGeometry(r, .05, 6, 80), new THREE.MeshBasicMaterial({ color: '#d7a640' })); ring.rotation.x = Math.PI / 2; ring.position.y = 3.95; WORLD.add(ring); }
  const neon = new THREE.Mesh(new THREE.PlaneGeometry(5.2, .85), new THREE.MeshBasicMaterial({ map: tex('img/neon.webp'), transparent: true })); neon.position.set(0, 3.1, -FLOOR_R + .2); WORLD.add(neon);
  return f;
})();
for (let i = 0; i < 26; i++) { const a = i / 26 * Math.PI * 2, r = FLOOR_R - .7; if (Math.abs(Math.sin(a / 2 - .0)) < .08) continue; const s = standee(WORLD, 'slot', 1.55, Math.sin(a) * r, Math.cos(a) * r, { face: false, flat: true }); s.grp.rotation.y = a + Math.PI; }
for (const [x, z] of [[0, -1.2], [-4.6, .6], [4.6, .6], [0, 5.2], [-5, -5], [5, -5], [-5, 5.5], [5, 5.5]]) standee(WORLD, 'chand', 1.0, x, z, { y: 2.95, flat: true });
const WANDER = [standee(WORLD, 'showgirl', 1.8, -3, -4.5), standee(WORLD, 'bot', 1.0, 3.4, -4)];

// ---------------- areas: the casino plus the rooms behind the doors (each far away inside WORLD) ----------------
export const AREAS = { casino: { name: 'casino', cx: 0, cz: 0, r: FLOOR_R - 1.2, bg: '#14060c', fog: [12, 28] } };
export const AREA_LISTENERS = [];
export function area(name, cx, cz, opt = {}) {
  const grp = new THREE.Group(); grp.position.set(cx, 0, cz); grp.userData.area = name; grp.visible = false; WORLD.add(grp);
  const A = Object.assign({ name, cx, cz, grp, r: 8, bg: '#10131c', fog: [14, 40] }, opt); AREAS[name] = A;
  if (opt.floor !== false) { const f = new THREE.Mesh(new THREE.CircleGeometry(opt.floorR || A.r + 1.5, 48), opt.floorMat || new THREE.MeshLambertMaterial({ color: opt.floorCol || '#333' })); f.rotation.x = -Math.PI / 2; f.position.y = .002; grp.add(f);
    f.userData.floor = true; f.userData.click = (hit) => { if (renderer.xr.isPresenting) teleportTo(WORLD.worldToLocal(hit.point.clone())); }; PICK.push(f); A.floor = f; }
  return A;
}
export function setArea(name) { if (RIG.area === name && AREAS[name].shown) return; const old = AREAS[RIG.area]; if (old && old.name !== name) { old.shown = false; if (old.onExit) old.onExit(); }
  RIG.area = name; const A = AREAS[name]; A.shown = true; RIG.lock = false;
  for (const c of WORLD.children) { const a = c.userData.area || 'casino'; c.visible = a === name || a === '*'; }
  setMusic(A.music || 'vo/music_hepcats.mp3', A.musMul === undefined ? 1 : A.musMul); scene.background = new THREE.Color(A.bg); scene.fog = A.fog ? new THREE.Fog(A.bg, A.fog[0], A.fog[1]) : null; if (A.onEnter) A.onEnter(); AREA_LISTENERS.forEach(f => f(name)); }
export function setRig(x, z, yaw) { RIG.x = x; RIG.z = z; if (yaw !== undefined) RIG.yaw = yaw; applyRig(); }
// a door: pillars, a glowing picture of the place behind it and a sign; walk through it or point and click
export function door(parent, label, img, x, z, yaw, target, opt = {}) {
  const g = new THREE.Group(); g.position.set(x, 0, z); g.rotation.y = yaw; parent.add(g);
  for (const sx of [-.75, .75]) box(g, .14, 2.5, .14, MAT.gold, sx, 1.25, 0); box(g, 1.7, .16, .18, MAT.gold, 0, 2.5, 0);
  const pic = new THREE.Mesh(new THREE.PlaneGeometry(1.36, 2.3), new THREE.MeshBasicMaterial({ map: img ? (img.isTexture ? img : tex('img/' + img + '.webp')) : null, color: img ? '#fff' : (opt.col || '#335'), transparent: true, opacity: .92 })); pic.position.set(0, 1.2, .01); g.add(pic);
  const glow = new THREE.Mesh(new THREE.PlaneGeometry(1.5, 2.45), new THREE.MeshBasicMaterial({ color: opt.glow || '#7fd3ff', transparent: true, opacity: .35, blending: THREE.AdditiveBlending, depthWrite: false })); glow.position.set(0, 1.22, -.01); g.add(glow);
  const [c, gg] = mkCanvas(1024, 220); gg.fillStyle = 'rgba(22,8,14,.94)'; rr(gg, 4, 4, 1016, 212, 40); gg.fill(); gg.lineWidth = 8; gg.strokeStyle = '#ffd54a'; rr(gg, 8, 8, 1008, 204, 36); gg.stroke();
  gg.fillStyle = '#ffd54a'; gg.textAlign = 'center'; gg.textBaseline = 'middle'; gg.font = `900 ${label.length > 16 ? 72 : 88}px ${SANS}`; gg.fillText(label, 512, 112);
  const sign = new THREE.Mesh(new THREE.PlaneGeometry(1.7, .37), new THREE.MeshBasicMaterial({ map: canvasTex(c), transparent: true, side: THREE.DoubleSide })); sign.position.set(0, 2.85, .02); g.add(sign);
  const go = () => { if (typeof target === 'function') target(); else goStation(target); };
  pic.userData.click = go; sign.userData.click = go; PICK.push(pic, sign);
  pic.userData.hover = (h) => { glow.material.opacity = h ? .8 : .35; };
  DOORS.push({ g, go, glow, t: Math.random() * 6 }); return g;
}
export const DOORS = [];
const _dp = new THREE.Vector3();
function doorTick(dt, t) { for (const d of DOORS) { if (!d.g.parent || !d.g.parent.visible && d.g.parent !== WORLD) continue; d.glow.material.opacity = Math.max(d.glow.material.opacity * .98, .3 + Math.sin(t * 2 + d.t) * .08);
  if (renderer.xr.isPresenting && (d.cool = Math.max(0, (d.cool || 0) - dt)) === 0) { d.g.getWorldPosition(_dp); if (Math.hypot(_dp.x - camW.x, _dp.z - camW.z) < .45 && isShown(d.g)) { d.cool = 3; d.go(); } } } }
function isShown(o) { while (o) { if (!o.visible) return false; o = o.parent; } return true; }

// ---------------- stations (tables) and walking ----------------
export const STATIONS = {};
export const RIG = { x: 0, z: 0, y: 0, yaw: 0, at: 'craps', area: 'casino', lock: false }; // where you stand in the casino
export function station(name, label, x, z, yaw, areaName = 'casino', opt = {}) {
  const grp = new THREE.Group(); grp.position.set(x, 0, z); grp.rotation.y = yaw; grp.userData.area = areaName; WORLD.add(grp);
  const st = { name, label, grp, yaw, area: areaName, onEnter: null, onFrame: null, onLeave: null, place: opt.place }; STATIONS[name] = st;
  // floating sign you can point at to jump to this table
  const [c, g] = mkCanvas(1024, 200); g.fillStyle = 'rgba(22,8,14,.92)'; rr(g, 4, 4, 1016, 192, 40); g.fill(); g.lineWidth = 8; g.strokeStyle = '#ffd54a'; rr(g, 8, 8, 1008, 184, 36); g.stroke();
  g.fillStyle = '#ffd54a'; g.font = `900 92px ${SANS}`; g.textAlign = 'center'; g.textBaseline = 'middle'; g.fillText(label, 512, 104);
  const sign = new THREE.Mesh(new THREE.PlaneGeometry(1.6, .31), new THREE.MeshBasicMaterial({ map: canvasTex(c), transparent: true, side: THREE.DoubleSide }));
  sign.position.set(0, 2.75, -.4); grp.add(sign); if (opt.noSign) sign.visible = false; sign.userData.click = () => goStation(name); sign.userData.sign = name; PICK.push(sign); st.sign = sign;
  return st;
}
export function applyRig() { // WORLD = inverse of your rig
  WORLD.rotation.y = -RIG.yaw; const c = Math.cos(-RIG.yaw), s = Math.sin(-RIG.yaw);
  WORLD.position.set(-(c * RIG.x + s * RIG.z), -(RIG.y || 0) - (renderer.xr.isPresenting ? (COMFORT.seated ? .5 : COMFORT.auto) + COMFORT.adj : 0), -(-s * RIG.x + c * RIG.z)); WORLD.updateMatrixWorld(true); }
// ---- comfort: seated mode (+50 cm view), recenter to the nearest table, vignette while moving ----
export const COMFORT = { seated: (() => { try { return localStorage.getItem('pdVRSeated') === '1'; } catch (e) { return false; } })(), move: 0, auto: 0, adj: (() => { try { return clamp(parseFloat(localStorage.getItem('pdVRAdj')) || 0, -.6, 1); } catch (e) { return 0; } })() };
// Tables are built for a standing adult (eyes about 1.7 m). If your head is lower (sitting on a couch, or shorter), the whole casino is lowered to match.
const FRAME = [], FRAMEH = FRAME; let calT = 0, calMax = 0;
let adjToast = 0;
// manual height: positive lowers the room (you stand taller in it), negative raises it. Right thumbstick up/down, or the Comfort menu.
export function adjustHeight(d, quiet) { COMFORT.adj = clamp(COMFORT.adj + d, -.6, 1); try { localStorage.setItem('pdVRAdj', String(COMFORT.adj)); localStorage.setItem('pdVRAdjUsed', '1'); } catch (e) {} applyRig(); const now = performance.now(); if (!quiet && now - adjToast > 700) { adjToast = now; toast('Height ' + (COMFORT.adj > 0 ? 'lowered the room ' : COMFORT.adj < 0 ? 'raised the room ' : 'back to normal ') + (COMFORT.adj ? Math.abs(Math.round(COMFORT.adj * 100)) + ' cm' : ''), 1.5); } }
export function resetHeight() { COMFORT.adj = 0; try { localStorage.setItem('pdVRAdj', '0'); } catch (e) {} applyRig(); toast('Height reset to automatic', 2.5); }
let calDone = false, calS = [];
export function calibrateHeight(force) { if (calDone && !force) return; calT = 3; calMax = 0; calS = []; } // measured once per visit (so crouching or sitting at some later table can't throw the height off); recenter re-measures
export function toggleSeated() { COMFORT.seated = !COMFORT.seated; try { localStorage.setItem('pdVRSeated', COMFORT.seated ? '1' : '0'); } catch (e) {} applyRig(); toast(COMFORT.seated ? 'Seated mode ON: view raised to standing height' : 'Seated mode OFF', 3); sfx('click'); }
export function recenter() { const n = RIG.area === 'casino' ? nearestStation() : RIG.at; if (n && STATIONS[n]) goStation(n, true); if (renderer.xr.isPresenting) calibrateHeight(true); toast('Recentered: facing ' + ((STATIONS[n] && STATIONS[n].label) || 'the table'), 2.5); }
// where you are, in casino (WORLD) coordinates
export function playerW() { return WORLD.worldToLocal(camW.clone()); }
export function playerFwdW() { const cam = renderer.xr.isPresenting ? renderer.xr.getCamera() : camera; const f = new THREE.Vector3(); cam.getWorldDirection(f); f.y = 0; f.normalize(); const a = RIG.yaw; return new THREE.Vector3(Math.cos(a) * f.x + Math.sin(a) * f.z, 0, -Math.sin(a) * f.x + Math.cos(a) * f.z).normalize(); }
export function goStation(name, quiet) { const st = STATIONS[name]; if (!st) return; const p = new THREE.Vector3(0, 0, 1.15).applyAxisAngle(new THREE.Vector3(0, 1, 0), st.yaw).add(st.grp.position);
  const head = headLocal(); const c = Math.cos(st.yaw), s = Math.sin(st.yaw);
  const prev = STATIONS[RIG.at]; if (prev && prev !== st && prev.onLeave) prev.onLeave();
  RIG.yaw = st.yaw; RIG.x = p.x; RIG.z = p.z; RIG.at = name; setArea(st.area); applyRig(); if (!renderer.xr.isPresenting) fitDesk(); if (!quiet) sfx('whoosh'); if (st.onEnter) st.onEnter(); UI.dirty = true; if (renderer.xr.isPresenting) { calibrateHeight(); heightHint(); } NAV.forEach(f => f(name)); }
let hintN = 0; // new players are told how to fix the height, for their first few stops, until they have used the control once
function heightHint() { try { if (localStorage.getItem('pdVRAdjUsed') || hintN >= 3) return; } catch (e) {} hintN++; setTimeout(() => toast('View too high or too low?  Push the RIGHT thumbstick up or down until it feels right.', 7), 4500); }
export const NAV = [];
export const calibrate = () => calibrateHeight(true);
FRAMEH.push(dt => { if (!renderer.xr.isPresenting) { calT = 0; return; } if (calT <= 0) return; const y = headLocal().y; calS.push(y); calT -= dt;
  if (calT <= 0) { calS.sort((p, q) => p - q); calMax = calS.length ? calS[Math.floor((calS.length - 1) * .85)] : 0; } // the 85th percentile of 3 s of head heights: standing height, ignoring one stretch up or a lean down
  if (calT <= 0 && calMax > 1.1) { calDone = true; const a = calMax >= 1.6 && calMax <= 1.85 ? 0 : clamp(Math.round((1.7 - calMax) * 20) / 20, -.3, .75); if (Math.abs(a - COMFORT.auto) >= .04) { COMFORT.auto = a; applyRig(); if (a !== 0 && !COMFORT.seated) toast('Room ' + (a > 0 ? 'lowered ' : 'raised ') + Math.abs(Math.round(a * 100)) + ' cm to suit your height. Push the right stick up or down to fine-tune, or press recenter to re-measure.', 5); } } });
function headLocal() { const v = new THREE.Vector3(); if (renderer.xr.isPresenting) renderer.xr.getCamera().getWorldPosition(v); else v.copy(camera.position); return v; }
export function nearestStation() { let best = null, bd = 1e9; const hp = WORLD.worldToLocal(headLocal()); for (const k in STATIONS) { if (STATIONS[k].area !== RIG.area || STATIONS[k].noNear) continue; const d = STATIONS[k].grp.position.distanceTo(new THREE.Vector3(hp.x, 0, hp.z)); if (d < bd) { bd = d; best = k; } } return best; }
export function teleportTo(pW) { if (RIG.lock) return; // pW in WORLD coords: put your head there
  const head = headLocal(); const c = Math.cos(RIG.yaw), s = Math.sin(RIG.yaw); RIG.x = pW.x - (c * head.x + s * head.z); RIG.z = pW.z - (-s * head.x + c * head.z);
  clampRig(); applyRig(); sfx('whoosh'); checkStation(); }
export function snapTurn(da) { const head = headLocal(); const c0 = Math.cos(RIG.yaw), s0 = Math.sin(RIG.yaw); const hx = RIG.x + c0 * head.x + s0 * head.z, hz = RIG.z - s0 * head.x + c0 * head.z;
  RIG.yaw += da; const c = Math.cos(RIG.yaw), s = Math.sin(RIG.yaw); RIG.x = hx - (c * head.x + s * head.z); RIG.z = hz - (-s * head.x + c * head.z); applyRig(); }
function walk(dx, dz) { if (RIG.lock) return; const A = AREAS[RIG.area]; if (A && A.walk) { const r = A.walk(dx, dz); dx = r[0]; dz = r[1]; } RIG.x += dx; RIG.z += dz; clampRig(); applyRig(); } // an area can supply its own collision (A.walk returns the allowed move)
function clampRig() { const A = AREAS[RIG.area] || AREAS.casino; const dx = RIG.x - A.cx, dz = RIG.z - A.cz, r = Math.hypot(dx, dz); if (r > A.r) { RIG.x = A.cx + dx * A.r / r; RIG.z = A.cz + dz * A.r / r; } }
function checkStation() { const n = nearestStation(); if (n !== RIG.at) { RIG.at = n; UI.dirty = true; NAV.forEach(f => f(n)); } }
floorMesh.userData.click = (hit) => { if (renderer.xr.isPresenting) teleportTo(WORLD.worldToLocal(hit.point.clone())); };
floorMesh.userData.floor = true;

// ---------------- pointing / grabbing (controllers, tracked hands, mouse) ----------------
export const PICK = [floorMesh]; // meshes with userData.click(hit, src) and optional userData.hover(hit|null, src)
export const GRABS = []; // { near(posW) -> bool, mesh?, can(), grab(src), hold(src, posW, t), release(src, velW), mousePlane() }
const ray = new THREE.Raycaster();
export function pick3(origin, dir, far = 12) { ray.set(origin, dir); ray.far = far; const hits = ray.intersectObjects(PICK, false);
  for (const h of hits) { if (!h.object.visible && !h.object.userData.invisiblePick) continue; let o = h.object, vis = true; while (o) { if (o.visible === false && !o.userData.invisiblePick) { vis = false; break; } o = o.parent; } if (vis) return h; } return null; }
const hoverState = {};
function setHover(src, hit) { const prev = hoverState[src]; const po = prev && prev.object, no = hit && hit.object;
  if (po && po !== no && po.userData.hover) po.userData.hover(null, src);
  if (no && no.userData.hover) no.userData.hover(hit, src); hoverState[src] = hit; }
function doClick(hit, src) { if (!hit || !hit.object.userData.click) return false; audio(); hit.object.userData.click(hit, src); return true; }
function grabAt(posW, hit) { for (const g of GRABS) { if ((hit && g.mesh && (hit.object === g.mesh || g.mesh.children.includes(hit.object))) || (posW && g.near(posW))) { if (g.can && !g.can()) { if (g.why) g.why(); continue; } return g; } } return null; }

// ---- haptics ----
export const HANDS = [];
export function pulse(H, a = .4, ms = 40) { try { const gp = H && H.src && H.src.gamepad; if (!gp) return; const ha = gp.hapticActuators; if (ha && ha[0] && ha[0].pulse) { ha[0].pulse(a, ms); return; }
  const va = gp.vibrationActuator; if (va && va.playEffect) va.playEffect('dual-rumble', { duration: ms, strongMagnitude: a, weakMagnitude: a }); } catch (e) {} }
export function pulseAll(a = .4, ms = 40) { for (const H of HANDS) pulse(H, a, ms); }
export function pulsePattern(list) { list.forEach(([a, ms, at]) => setTimeout(() => pulseAll(a, ms), at)); }

// ---- VR controllers + tracked hands ----
const JOINTS = ['wrist', 'thumb-tip', 'index-finger-tip', 'middle-finger-tip', 'ring-finger-tip', 'pinky-finger-tip', 'index-finger-metacarpal', 'pinky-finger-metacarpal'];
const jointGeo = new THREE.SphereGeometry(1, 10, 8), jointMat = new THREE.MeshPhongMaterial({ color: '#f1c9a5', emissive: '#3a2010' }), tipMat = new THREE.MeshBasicMaterial({ color: '#ffd54a' });
const HANDF = new XRHandModelFactory(); HANDF.setPath('lib/hands/'); const CTLF = new XRControllerModelFactory();
let HANDMESH = false; // true once a real hand mesh loaded
for (let i = 0; i < 2; i++) {
  const ctl = renderer.xr.getController(i), grip = renderer.xr.getControllerGrip(i), hand = renderer.xr.getHand(i); scene.add(ctl); scene.add(grip); scene.add(hand);
  const line = new THREE.Line(new THREE.BufferGeometry().setFromPoints([new THREE.Vector3(), new THREE.Vector3(0, 0, -1)]), new THREE.LineBasicMaterial({ color: '#ffd54a', transparent: true, opacity: .8 })); ctl.add(line);
  const dot = new THREE.Mesh(new THREE.SphereGeometry(.008, 10, 8), new THREE.MeshBasicMaterial({ color: '#fff' })); scene.add(dot); dot.visible = false;
  const body = new THREE.Group(); grip.add(body);
  
  const ring = new THREE.Mesh(new THREE.TorusGeometry(.035, .006, 8, 24), MAT.gold); ring.position.set(0, .01, -.03); ring.rotation.x = .5; body.add(ring);
  const tips = JOINTS.map(j => { const m = new THREE.Mesh(jointGeo, j === 'index-finger-tip' ? tipMat : jointMat); m.scale.setScalar(j === 'wrist' ? .02 : j.includes('metacarpal') ? .014 : j === 'index-finger-tip' ? .006 : .009); m.visible = false; scene.add(m); return m; });
  // real hand mesh (local copy of the WebXR generic hand) and the real controller model
  let handModel = null; try { handModel = HANDF.createHandModel(hand, 'mesh'); hand.add(handModel); } catch (e) {}
  let cm = null; try { cm = CTLF.createControllerModel(grip); grip.add(cm); } catch (e) {}
  const H = { i, id: 'h' + i, ctl, grip, cm, hand, line, dot, body, tips, handModel, src: null, isHand: false, hist: [], held: null, holdKind: null, prevBtn: [], pinch: false, pokeLock: null, turnLock: false };
  ctl.addEventListener('connected', e => { H.src = e.data; H.isHand = !!e.data.hand; body.visible = false; /* virtual hands instead of controller models (Ryan) */
    if (!H.isHand && (e.data.handedness === 'left' || e.data.handedness === 'right')) { if (!H.vh || H.vh.side !== e.data.handedness) { if (H.vh) grip.remove(H.vh.root); H.vh = makeCtlHand(e.data.handedness); H.vh.side = e.data.handedness; grip.add(H.vh.root); } H.vh.root.visible = true; if (cm) cm.visible = false; }
    else if (H.vh) H.vh.root.visible = false; });
  ctl.addEventListener('disconnected', () => { H.src = null; H.isHand = false; tips.forEach(t => t.visible = false); });
  ctl.addEventListener('selectstart', () => { if (!H.isHand) press(H, 'select'); }); ctl.addEventListener('selectend', () => { if (!H.isHand) release(H, 'select'); });
  ctl.addEventListener('squeezestart', () => { if (!H.isHand) press(H, 'squeeze'); }); ctl.addEventListener('squeezeend', () => { if (!H.isHand) release(H, 'squeeze'); });
  HANDS.push(H);
}
const _m = new THREE.Matrix4();
export function handRay(H) { H.ctl.updateMatrixWorld(); _m.identity().extractRotation(H.ctl.matrixWorld); return [new THREE.Vector3().setFromMatrixPosition(H.ctl.matrixWorld), new THREE.Vector3(0, 0, -1).applyMatrix4(_m)]; }
export function joint(H, name) { const j = H.hand.joints && H.hand.joints[name]; return j && j.visible !== false ? new THREE.Vector3().setFromMatrixPosition(j.matrixWorld) : null; }
export function handPos(H) { if (H.isHand) { const a = joint(H, 'thumb-tip'), b = joint(H, 'index-finger-tip'); if (a && b) return a.add(b).multiplyScalar(.5); }
  const o = H.src && H.src.gripSpace ? H.grip : H.ctl; o.updateMatrixWorld(); return new THREE.Vector3().setFromMatrixPosition(o.matrixWorld); }
function press(H, kind) { audio(); if (H.held) return;
  const pos = handPos(H), [o, d] = handRay(H), hit = pick3(o, d);
  const g = grabAt(pos, kind === 'select' ? hit : null);
  if (g) { H.held = g; H.holdKind = kind; H.hist.length = 0; g.grab(H); pulse(H, .6, 60); return; }
  if (kind === 'select' && doClick(hit, H)) pulse(H, .3, 30);
}
function release(H, kind) { if (!H.held || H.holdKind !== kind) return; const g = H.held; H.held = null; g.release(H, velOf(H.hist)); pulse(H, .2, 30); }
function velOf(hs) { const v = new THREE.Vector3(); if (hs.length < 2) return v; const b = hs[hs.length - 1]; let a = hs.find(x => b.t - x.t < .09) || hs[0]; if (a === b) a = hs[hs.length - 2]; if (b.t > a.t) v.subVectors(b.p, a.p).divideScalar(b.t - a.t); return v; }
const POKEPICK = new THREE.Raycaster();
function vrTick(dt, t) {
  for (const H of HANDS) {
    if (!H.src) { H.line.visible = false; H.dot.visible = false; setHover(H.id, null); continue; }
    const pos = handPos(H); H.hist.push({ t, p: pos.clone() }); while (H.hist.length > 16) H.hist.shift();
    if (H.isHand) { // joints, pinch and poke
      const meshOn = !!(H.handModel && H.handModel.motionController && H.handModel.motionController.bones && H.handModel.motionController.bones.length);
      JOINTS.forEach((j, k) => { const p = joint(H, j); H.tips[k].visible = !!p && (!meshOn || j === 'index-finger-tip'); if (p) H.tips[k].position.copy(p); });
      const a = joint(H, 'thumb-tip'), b = joint(H, 'index-finger-tip');
      if (a && b) { const d = a.distanceTo(b); if (!H.pinch && d < .025) { H.pinch = true; press(H, 'select'); } else if (H.pinch && d > .045) { H.pinch = false; release(H, 'select'); }
        if (!H.held && !H.pinch) { const tip = b; // poke: fingertip touches or pushes into a surface (felt, buttons, boards)
          POKEPICK.set(tip.clone().add(new THREE.Vector3(0, .07, 0)), new THREE.Vector3(0, -1, 0)); POKEPICK.far = .14;
          const hit = POKEPICK.intersectObjects(PICK, false).find(h => !h.object.userData.floor && h.object.visible !== false && h.object.userData.click);
          const above = hit ? hit.distance - .07 : 1; // tip height above the surface (negative = pushed through)
          if (H.pokeLock) { if (!hit || above > .04 || tip.distanceTo(H.pokeLock) > .08) H.pokeLock = null; }
          else if (hit && above < .025 && above > -.07) { H.pokeLock = tip.clone(); pulse(H, .3, 25); if (doClick(hit, H)) sfx('tick'); }
          // poke upright boards/buttons too: short ray along the finger
          if (!H.pokeLock) { const dir = b.clone().sub(joint(H, 'index-finger-metacarpal') || H.tips[0].position).normalize(); POKEPICK.set(tip.clone().addScaledVector(dir, -.05), dir); POKEPICK.far = .075;
            const h2 = POKEPICK.intersectObjects(PICK, false).find(h => !h.object.userData.floor && h.object.visible !== false && h.object.userData.click && h.distance > .035);
            if (h2 && Math.abs(dir.y) < .8) { H.pokeLock = tip.clone(); pulse(H, .3, 25); if (doClick(h2, H)) sfx('tick'); } } } }
    }
    const holding = !!H.held; H.line.visible = !holding && !H.pinch; H.dot.visible = false;
    if (holding) { H.held.hold(H, pos, t); const n = H.hist.length; if (n > 3 && H.held.shake) { const sp = H.hist[n - 1].p.distanceTo(H.hist[n - 3].p) / Math.max(.001, H.hist[n - 1].t - H.hist[n - 3].t); H.rattleT = (H.rattleT || 0) - dt; if (sp > 1.2 && H.rattleT <= 0) { H.held.shake(); pulse(H, .25, 20); H.rattleT = .22; } } setHover(H.id, null); }
    else { const [o, d] = handRay(H); const hit = pick3(o, d); setHover(H.id, hit && !hit.object.userData.floor ? hit : null); H.line.scale.z = hit ? hit.distance : 1.5; if (hit) { H.dot.visible = true; H.dot.position.copy(hit.point); } }
    const gp = H.src.gamepad; if (H.vh && !H.isHand) { poseCtlHand(H.vh, gp, dt); if (H.cm) H.cm.visible = false; } if (gp) {
      const b = i => !!(gp.buttons[i] && gp.buttons[i].pressed), ax = gp.axes || [], sx = ax[2] || 0, sy = ax[3] || 0, hand = H.src.handedness;
      for (const i of [4, 5]) { if (b(i) && !H.prevBtn[i]) BUTTONS.forEach(f => f(i === 4 ? 'a' : hand === 'left' ? 'menu' : 'b', H)); H.prevBtn[i] = b(i); }
      if (b(3) && !H.prevBtn[3]) { if (hand === 'left') toggleSeated(); else recenter(); pulse(H, .4, 40); } H.prevBtn[3] = b(3);
      if (hand === 'right') { if (Math.abs(sy) > .75 && Math.abs(sx) < .45) adjustHeight(-sy * .22 * dt); if (Math.abs(sx) > .7 && !H.turnLock) { H.turnLock = true; snapTurn(sx > 0 ? -Math.PI / 6 : Math.PI / 6); } else if (Math.abs(sx) < .3) H.turnLock = false; }
      else if (Math.hypot(sx, sy) > .2) { const cam = renderer.xr.getCamera(); const f = new THREE.Vector3(); cam.getWorldDirection(f); f.y = 0; f.normalize(); const r = new THREE.Vector3(-f.z, 0, f.x);
        const A0 = AREAS[RIG.area], fast = !!(A0 && A0.speed); let mv = f.multiplyScalar(-sy).add(r.multiplyScalar(sx)); if (fast) { const nowT = performance.now(); if (!H.mv || nowT - (H.mvT || 0) > 150) H.mv = new THREE.Vector3(); H.mvT = nowT; H.mv.lerp(mv, 1 - Math.exp(-dt * 9)); mv = H.mv.clone(); } mv.multiplyScalar((fast ? A0.speed : 1.7) * dt * (fast && Math.hypot(sx, sy) > .93 ? 1.35 : 1)); const c = Math.cos(RIG.yaw), s = Math.sin(RIG.yaw); walk(c * mv.x + s * mv.z, -s * mv.x + c * mv.z); COMFORT.move = 1; H.walkT = (H.walkT || 0) + dt; if (H.walkT > .45) { H.walkT = 0; sfx('step'); checkStation(); } }
    }
  }
}
export const BUTTONS = []; // f('a'|'b', H)

// ---- mouse / touch ----
const mouse = new THREE.Vector2(); let mdrag = null; const cv = renderer.domElement; const MOUSE = { id: 'mouse', hist: [], held: null, src: null };
function mouseRay(e) { const r = cv.getBoundingClientRect(); mouse.set((e.clientX - r.left) / r.width * 2 - 1, -(e.clientY - r.top) / r.height * 2 + 1); ray.setFromCamera(mouse, camera); return [ray.ray.origin.clone(), ray.ray.direction.clone()]; }
cv.addEventListener('pointermove', e => { if (renderer.xr.isPresenting) return; const [o, d] = mouseRay(e);
  if (mdrag) { const p = new THREE.Vector3(); const pl = mdrag.g.mousePlane ? mdrag.g.mousePlane() : null; if (pl && new THREE.Ray(o, d).intersectPlane(pl, p)) { MOUSE.hist.push({ t: performance.now() / 1000, p: p.clone() }); while (MOUSE.hist.length > 12) MOUSE.hist.shift(); mdrag.g.hold(MOUSE, p, performance.now() / 1000); } return; }
  const hit = pick3(o, d); setHover('mouse', hit && !hit.object.userData.floor ? hit : null); cv.style.cursor = hit && !hit.object.userData.floor && hit.object.userData.click ? 'pointer' : 'default'; });
cv.addEventListener('pointerdown', e => { if (renderer.xr.isPresenting) return; audio(); const [o, d] = mouseRay(e); const hit = pick3(o, d);
  const g = hit && grabAt(null, hit); if (g && g.mousePlane) { MOUSE.hist.length = 0; MOUSE.held = g; mdrag = { g }; g.grab(MOUSE); cv.setPointerCapture(e.pointerId); return; }
  if (hit && !hit.object.userData.floor) doClick(hit, MOUSE); });
cv.addEventListener('pointerup', () => { if (!mdrag) return; const g = mdrag.g; mdrag = null; MOUSE.held = null; g.release(MOUSE, velOf(MOUSE.hist)); });
export const KEYS = []; // f(e)
export let started = false; export function setStarted() { started = true; }
addEventListener('keydown', e => { if (!started) return; audio();
  if (['ArrowLeft', 'ArrowRight', 'KeyQ', 'KeyE'].includes(e.code)) { snapTurn(e.code === 'ArrowLeft' || e.code === 'KeyQ' ? Math.PI / 12 : -Math.PI / 12); checkStation(); e.preventDefault(); return; }
  if (!RIG.lock && ['ArrowUp', 'ArrowDown', 'KeyW', 'KeyS'].includes(e.code)) { const k = e.code === 'ArrowUp' || e.code === 'KeyW' ? -.35 : .35; walk(Math.sin(RIG.yaw) * k, Math.cos(RIG.yaw) * k); checkStation(); sfx('step'); e.preventDefault(); return; }
  if (e.code === 'KeyM') { toggleMusic(); return; }
  KEYS.forEach(f => f(e)); });

// ---------------- frame loop ----------------
export function onFrame(f) { FRAME.push(f); }
const timer = new THREE.Timer(); export const camW = new THREE.Vector3();
export function startLoop() {
const VIG = (() => { const c = document.createElement('canvas'); c.width = c.height = 256; const g = c.getContext('2d'); const r = g.createRadialGradient(128, 128, 40, 128, 128, 128); r.addColorStop(0, 'rgba(0,0,0,0)'); r.addColorStop(.55, 'rgba(0,0,0,0)'); r.addColorStop(1, 'rgba(0,0,0,1)'); g.fillStyle = r; g.fillRect(0, 0, 256, 256);
  const t = new THREE.CanvasTexture(c); const m = new THREE.Mesh(new THREE.PlaneGeometry(.62, .62), new THREE.MeshBasicMaterial({ map: t, transparent: true, opacity: 0, depthTest: false, depthWrite: false })); m.position.z = -.2; m.renderOrder = 999; m.frustumCulled = false; m.visible = false; camera.add(m); return m; })();
let wasXR = false;
function vigTick(dt) { const xr = renderer.xr.isPresenting; if (xr !== wasXR) { wasXR = xr; applyRig(); }
  const want = xr && COMFORT.move ? .9 : 0; COMFORT.move = 0; VIG.material.opacity += (want - VIG.material.opacity) * Math.min(1, dt * 8); VIG.visible = VIG.material.opacity > .02; }
  renderer.setAnimationLoop(() => {
    timer.update(); const dt = Math.min(.05, timer.getDelta()), t = timer.getElapsed();
    if (renderer.xr.isPresenting) vrTick(dt, t); else HANDS.forEach(H => { H.line.visible = false; });
    voiceTick(dt); musicTick(dt); confTick(dt); if (toastT > 0) { toastT -= dt; if (toastT <= 0) UI.dirty = true; }
    (renderer.xr.isPresenting ? renderer.xr.getCamera() : camera).getWorldPosition(camW);
    for (const f of FRAME) f(dt, t);
    vigTick(dt);
    standeeTick(dt, t); doorTick(dt, t);
    WANDER[0].grp.position.set(-3 + Math.sin(t * .12) * 2.2, 0, -6.5 + Math.cos(t * .12) * .8); WANDER[1].grp.position.set(3.4 + Math.sin(t * .2) * 1.5, Math.abs(Math.sin(t * 3)) * .03, -6 + Math.cos(t * .2) * 1.2);
    for (let i = POPS.length - 1; i >= 0; i--) { const p = POPS[i]; p.t += dt; const s = p.t < .3 ? p.t / .3 * 1.15 : 1 + Math.sin(p.t * 6) * .04; p.m.scale.setScalar(s); p.m.lookAt(camW); p.m.material.opacity = clamp(p.dur - p.t, 0, 1); if (p.t > p.dur) { p.m.parent.remove(p.m); POPS.splice(i, 1); } }
    renderer.render(scene, camera);
  });
}
