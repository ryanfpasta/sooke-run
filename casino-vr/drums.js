// Art Farm drums: a real drum kit you hit with your hands (or sticks on your controllers). The dogs bob along.
import { THREE, rnd, pick, clamp, standee, hOf, me, say, sfx, PICK, station, area, door, onFrame, renderer, pulse, HANDS, handPos, handRay, joint, mkCanvas, canvasTex, rr, MAT, box, tex, RIG, SANS, goStation, KEYS, BUTTONS, AC, audio, VRS, saveVR, toast, UI, confetti, pop, scene, addChips } from './core.js';
import { person, DOGS } from './life.js';
import { makeBoard, railButton, btnText, BOARDS } from './craps.js';
let strikeHook = null;

const AX = 0, AZ = -300;
const A = area('artfarm', AX, AZ, { r: 4, bg: '#1a120c', fog: [12, 30], floorCol: '#6b4a2e', musMul: 0 }); const G = A.grp;
// the studio: the real Art Farm studio picture as the back wall, wood floor, walls
const back = new THREE.Mesh(new THREE.PlaneGeometry(10.6, 5.96), new THREE.MeshBasicMaterial({ map: tex('img/pl_studio.webp') })); back.position.set(0, 2.6, -4.6); G.add(back);
for (const sx of [-1, 1]) { const w = new THREE.Mesh(new THREE.PlaneGeometry(9, 5), new THREE.MeshLambertMaterial({ color: '#3a2a20' })); w.position.set(sx * 5.3, 2.5, 0); w.rotation.y = -sx * Math.PI / 2; G.add(w); }
const rug = new THREE.Mesh(new THREE.CircleGeometry(1.6, 32), new THREE.MeshLambertMaterial({ color: '#7a1020' })); rug.rotation.x = -Math.PI / 2; rug.position.set(0, .01, -.4); G.add(rug);
const st = station('artfarm', 'ART FARM DRUMS', AX, AZ - 1.0, 0, 'artfarm', { place: 'Rooms', noSign: true }); const T = st.grp;
st.desk = [new THREE.Vector3(0, 1.8, 1.65), new THREE.Vector3(0, 1.05, -1.1)];
// ---- synth drums ----
function env(g, t, a, d) { g.gain.setValueAtTime(a, t); g.gain.exponentialRampToValueAtTime(.001, t + d); }
function nz(d) { const n = Math.floor(AC.sampleRate * d), b = AC.createBuffer(1, n, AC.sampleRate), a = b.getChannelData(0); for (let i = 0; i < n; i++) a[i] = Math.random() * 2 - 1; const s = AC.createBufferSource(); s.buffer = b; return s; }
let out = null;
function hit(kind, v = 1) { if (!audio()) return; if (!out) { out = AC.createGain(); out.gain.value = .9; out.connect(AC.destination); } const t = AC.currentTime; v = clamp(v, .25, 1.2);
  const tone = (f0, f1, d, g, type = 'sine') => { const o = AC.createOscillator(), gg = AC.createGain(); o.type = type; o.frequency.setValueAtTime(f0, t); o.frequency.exponentialRampToValueAtTime(f1, t + d); env(gg, t, g * v, d); o.connect(gg); gg.connect(out); o.start(t); o.stop(t + d + .05); };
  const noise = (d, g, type, f) => { const s = nz(d), fl = AC.createBiquadFilter(); fl.type = type; fl.frequency.value = f; const gg = AC.createGain(); env(gg, t, g * v, d); s.connect(fl); fl.connect(gg); gg.connect(out); s.start(t); };
  if (kind === 'kick') { tone(150, 42, .35, 1.0); noise(.03, .3, 'lowpass', 1500); }
  else if (kind === 'snare') { tone(220, 150, .12, .45, 'triangle'); noise(.22, .55, 'highpass', 1400); }
  else if (kind === 'hat') noise(.06, .35, 'highpass', 7500);
  else if (kind === 'tom1') tone(260, 150, .3, .7); else if (kind === 'tom2') tone(190, 110, .35, .7); else if (kind === 'floor') tone(130, 70, .45, .8);
  else if (kind === 'crash') { noise(1.4, .45, 'highpass', 3500); noise(.6, .2, 'bandpass', 6000); }
  else if (kind === 'ride') { tone(1850, 1800, .8, .12, 'square'); noise(.5, .12, 'highpass', 6000); }
}
// ---- the kit ----
const chrome = new THREE.MeshPhongMaterial({ color: '#d8dbe2', shininess: 120 }), shell = new THREE.MeshPhongMaterial({ color: '#8a1020', shininess: 70 }), head = new THREE.MeshLambertMaterial({ color: '#f2ede0' }), brass = new THREE.MeshPhongMaterial({ color: '#d6a640', shininess: 100, side: THREE.DoubleSide });
const PADS = [];
function drum(kind, x, y, z, r, depth, tilt = .25, key) {
  const g = new THREE.Group(); g.position.set(x, y, z); g.rotation.x = tilt; T.add(g);
  const s = new THREE.Mesh(new THREE.CylinderGeometry(r, r, depth, 28, 1, true), shell); s.position.y = -depth / 2; g.add(s);
  const h = new THREE.Mesh(new THREE.CircleGeometry(r, 28), head); h.rotation.x = -Math.PI / 2; g.add(h);
  const rim = new THREE.Mesh(new THREE.TorusGeometry(r, .008, 6, 28), chrome); rim.rotation.x = Math.PI / 2; g.add(rim);
  const stand = new THREE.Mesh(new THREE.CylinderGeometry(.012, .012, y), chrome); stand.position.set(x, y / 2, z); T.add(stand);
  return pad(kind, g, h, r, key);
}
function cymbal(kind, x, y, z, r, tilt, key) { const g = new THREE.Group(); g.position.set(x, y, z); g.rotation.x = tilt; T.add(g);
  const c = new THREE.Mesh(new THREE.ConeGeometry(r, .04, 32, 1, true), brass); c.position.y = .0; g.add(c);
  const stand = new THREE.Mesh(new THREE.CylinderGeometry(.01, .01, y), chrome); stand.position.set(x, y / 2, z); T.add(stand); return pad(kind, g, c, r, key); }
function pad(kind, g, m, r, key) { const p = { kind, g, m, r, key, wob: 0, lock: {} }; m.userData.click = (hit, src) => strike(p, .9, src); PICK.push(m); PADS.push(p); return p; }
drum('snare', -.32, .72, .5, .18, .14, .3, 'KeyS'); drum('tom1', -.16, .95, .18, .15, .16, .5, 'KeyD'); drum('tom2', .2, .95, .18, .16, .17, .5, 'KeyF'); drum('floor', .48, .62, .55, .21, .4, .15, 'KeyJ');
cymbal('hat', -.62, .95, .45, .17, .2, 'KeyA'); cymbal('crash', -.55, 1.38, .05, .24, .45, 'KeyK'); cymbal('ride', .62, 1.25, .15, .26, .4, 'KeyL');
// kick drum on its side, and a KICK pad you can hit by hand
const kick = new THREE.Mesh(new THREE.CylinderGeometry(.3, .3, .4, 32), shell); kick.rotation.x = Math.PI / 2; kick.position.set(0, .3, -.1); T.add(kick);
const kf = new THREE.Mesh(new THREE.CircleGeometry(.29, 32), new THREE.MeshBasicMaterial({ map: (() => { const [c, g] = mkCanvas(256, 256); g.fillStyle = '#f2ede0'; g.beginPath(); g.arc(128, 128, 126, 0, 7); g.fill(); g.fillStyle = '#7a1020'; g.font = `900 44px ${SANS}`; g.textAlign = 'center'; g.fillText('ART', 128, 112); g.fillText('FARM', 128, 160); return canvasTex(c); })() })); kf.position.set(0, .3, .101); T.add(kf);
const kp = drum('kick', .02, .62, .72, .12, .06, .9, 'Space');
const label = (p, txt) => { const [c, g] = mkCanvas(256, 64); g.fillStyle = '#ffd54a'; g.font = `800 40px ${SANS}`; g.textAlign = 'center'; g.fillText(txt, 128, 46); const m = new THREE.Mesh(new THREE.PlaneGeometry(.16, .04), new THREE.MeshBasicMaterial({ map: canvasTex(c), transparent: true, depthWrite: false })); m.position.set(0, .02, p.r + .03); m.rotation.x = -Math.PI / 2; p.g.add(m); };
label(kp, 'KICK');
// the people
const stef = standee(G, me() === 'stef' ? 'dylan' : 'stef', 1.8, -2.2, -1.6); person(stef, me() === 'stef' ? 'dylan' : 'stef');
const kane = me() === 'kane' ? null : standee(G, 'kane', 1.3, 2.1, -1.4); if (kane) person(kane, 'kane', { onTouch: () => say('s_kane_drums', 'Kane', "I'm really getting my four four drum beat!", { now: true }) });
door(G, '◀ CASINO', 'neon', 4.2, 1.6, -Math.PI / 2 - .4, () => goStation('back_artfarm'));
// hits
const DR = { hits: 0, combo: 0, last: 0, best: VRS.drumBest, shout: 0 };
function strike(p, v, H) { hit(p.kind, v); p.wob = .25; if (strikeHook) strikeHook(p); if (JAM.st === 'play') { for (const d of DOGS) d.p.hop = Math.max(d.p.hop, .35); return; } if (H && H.src) pulse(H, clamp(v, .2, 1), 30);
  const now = performance.now() / 1000; DR.combo = now - DR.last < .7 ? DR.combo + 1 : 1; DR.last = now; DR.hits++; if (DR.combo > DR.best) { DR.best = DR.combo; VRS.drumBest = DR.best; saveVR(); }
  for (const d of DOGS) d.p.hop = Math.max(d.p.hop, .35);
  if (DR.combo === 32 && DR.shout < 1) { DR.shout = 1; say('s_stef_drums_end', 'Stef', "Now that's how you rock the Art Farm!", { now: true }); confetti(T.localToWorld(new THREE.Vector3(0, 1.6, 0)), 80); }
  if (DR.combo === 64 && DR.shout < 2) { DR.shout = 2; say('s_kane_drums', 'Kane', "I'm really getting my four four drum beat!", { now: true }); }
  if (DR.combo % 16 === 0) pop(T, DR.combo + ' combo!', 0, 1.7, 0, .9, 1, '#ffd54a'); }
// stick or fingertip hits: a downward move through the drum head
const _tip = new THREE.Vector3(), _loc = new THREE.Vector3();
const STICK = []; for (let i = 0; i < 2; i++) { const s = new THREE.Mesh(new THREE.CylinderGeometry(.007, .01, .4, 8), new THREE.MeshPhongMaterial({ color: '#e8c890' })); s.visible = false; scene.add(s); STICK.push(s); }
onFrame((dt, t) => {
  for (const p of PADS) { if (p.wob > 0) { p.wob -= dt; p.g.position.y += Math.sin(p.wob * 60) * .002; } }
  if (RIG.area !== 'artfarm') { STICK.forEach(s => s.visible = false); return; }
  for (const d of DOGS) if (performance.now() / 1000 - DR.last < 1.2) d.s.tilt = Math.sin(t * 10 + d.side) * .08; // dogs bob to the drums
  if (!renderer.xr.isPresenting) return;
  HANDS.forEach((H, i) => { const S = STICK[i]; if (!H.src) { S.visible = false; return; }
    if (H.isHand) { const b = joint(H, 'index-finger-tip'); if (!b) return; _tip.copy(b); S.visible = false; }
    else { const [o, dir] = handRay(H); const base = handPos(H); _tip.copy(base).addScaledVector(dir, .38); S.visible = true; S.position.copy(base).addScaledVector(dir, .19); S.quaternion.setFromUnitVectors(new THREE.Vector3(0, 1, 0), dir); }
    const prev = H.drumPrev || _tip.clone(); const vel = _tip.clone().sub(prev).divideScalar(Math.max(dt, .001)); H.drumPrev = _tip.clone();
    for (const p of PADS) { p.g.worldToLocal(_loc.copy(_tip)); const inside = Math.hypot(_loc.x, _loc.z) < p.r + .02 && _loc.y < .02 && _loc.y > -.12;
      if (inside && !p.lock[i] && vel.y < -.3) { p.lock[i] = true; strike(p, -vel.y / 3, H); } else if (!inside || _loc.y > .04) p.lock[i] = false; } });
});
KEYS.push(e => { if (RIG.area !== 'artfarm') return; const p = PADS.find(p => p.key === e.code); if (p) { e.preventDefault(); strike(p, .9); } });
BUTTONS.push(k => { if (RIG.area === 'artfarm' && k === 'a') strike(kp, 1); });
st.onEnter = () => { say('s_stef_drums', 'Stef', 'Welcome to the Art Farm! Grab the sticks and keep the beat.', { ifQuiet: true }); if (!renderer.xr.isPresenting) toast('Pick a song on the right. Keys: K = crash (yellow), S = snare (blue), Space = kick (pink)', 7); };

// =====================================================================================================
// ART FARM JAM VR: a Guitar Hero-style highway floats past the kit. Notes scroll down three coloured lanes
// (CRASH = any cymbal, SNARE = snare or toms, KICK = the kick pad) and you hit the real drums as they cross
// the line. Charts are made by listening to the song (same method as the desktop Art Farm Jam), so any song
// you add works. Everything runs off the audio clock so the notes stay locked to the music.
// =====================================================================================================
const LANES = [{ name: 'CRASH', col: '#ffd54a' }, { name: 'SNARE', col: '#4fc3ff' }, { name: 'KICK', col: '#ff5fd0' }];
const laneOf = k => k === 'crash' || k === 'hat' || k === 'ride' ? 0 : k === 'kick' ? 2 : 1;
const DIFF = [
  { name: 'EASY', gap: .58, min: .55, chords: false, lead: 2.3, good: .15, perfect: .07 },
  { name: 'NORMAL', gap: .24, min: .32, chords: false, lead: 1.9, good: .13, perfect: .06 },
  { name: 'HARD', gap: .13, min: .16, chords: true, lead: 1.55, good: .12, perfect: .055 },
];
const BUNDLED = [
  { id: 'b:hepcats', title: 'Hep Cats', artist: 'Kevin MacLeod', url: 'vo/music_hepcats.mp3' },
  { id: 'b:sockhop', title: 'Sock Hop', artist: 'Kevin MacLeod', url: 'vo/music_sockhop.mp3' },
  { id: 'b:rollin', title: 'Rollin at 5', artist: 'Kevin MacLeod', url: 'vo/music_rollin.mp3' },
  { id: 'classic', title: 'Art Farm Classic', artist: 'just you and the kit' },
];
// your own songs live only in this browser (IndexedDB on the headset or computer), never on the web
const IDB = { db: null,
  open() { if (this.db) return Promise.resolve(this.db); return new Promise((res, rej) => { try { const r = indexedDB.open('pdVRSongs', 1); r.onupgradeneeded = () => { r.result.createObjectStore('songs', { keyPath: 'id' }); r.result.createObjectStore('charts', { keyPath: 'id' }); }; r.onsuccess = () => res(this.db = r.result); r.onerror = () => rej(r.error); } catch (e) { rej(e); } }); },
  async tx(store, mode, fn) { const db = await this.open(); return new Promise((res, rej) => { const t = db.transaction(store, mode), s = t.objectStore(store); const out = fn(s); t.oncomplete = () => res(out && out.result); t.onerror = () => rej(t.error); }); },
  list() { return this.tx('songs', 'readonly', s => s.getAll()).then(a => (a || []).map(r => ({ id: r.id, name: r.name, added: r.added }))); },
  async read(id) { const r = await this.tx('songs', 'readonly', s => s.get(id)); return r ? r.blob.arrayBuffer() : null; },
  add(file) { const id = 'u:' + file.name + ':' + file.size; return this.tx('songs', 'readwrite', s => s.put({ id, name: file.name, blob: file, added: Date.now() })).then(() => id); },
  remove(id) { return Promise.all([this.tx('songs', 'readwrite', s => s.delete(id)), this.tx('charts', 'readwrite', s => s.delete(id))]); },
  getChart(id) { return this.tx('charts', 'readonly', s => s.get(id)).catch(() => null); },
  putChart(id, an) { return this.tx('charts', 'readwrite', s => s.put({ id, an })).catch(() => {}); },
};
const splitName = name => { const base = name.replace(/\.[a-z0-9]{2,5}$/i, '').replace(/_/g, ' ').replace(/^\d{1,3}[\s.\-]+/, '').trim(); const m = base.split(/\s+-\s+/); return m.length >= 2 ? { artist: m[0], title: m.slice(1).join(' - ') } : { artist: 'your song', title: base }; };
let OWN = [];
async function refreshOwn() { try { OWN = (await IDB.list()).sort((a, b) => a.added - b.added).map(r => ({ id: r.id, ...splitName(r.name), own: true })); } catch (e) { OWN = []; } JAM.page = Math.min(JAM.page, Math.max(0, Math.ceil(allSongs().length / 5) - 1)); jamDirty(); }
const allSongs = () => [...BUNDLED, ...OWN];

// ---- listening to a song: three frequency bands, onset peaks per band (port of the desktop chart maker) ----
async function analyze(buf, prog) {
  const SR = 22050, HOP = 256, dt = HOP / SR, len = Math.ceil(buf.duration * SR);
  const oc = new (window.OfflineAudioContext || window.webkitOfflineAudioContext)(3, len, SR); const src = oc.createBufferSource(); src.buffer = buf; const mg = oc.createChannelMerger(3);
  const mk = (type, f, q) => { const b = oc.createBiquadFilter(); b.type = type; b.frequency.value = f; b.Q.value = q; return b; };
  const chain = (list, ch) => { let n = src; for (const b of list) { n.connect(b); n = b; } n.connect(mg, 0, ch); };
  chain([mk('lowpass', 140, .7), mk('lowpass', 140, .7)], 0); chain([mk('highpass', 180, .7), mk('lowpass', 4000, .7), mk('peaking', 1800, 1)], 1); chain([mk('highpass', 6500, .7), mk('highpass', 6500, .7)], 2);
  mg.connect(oc.destination); src.start(); prog('Listening to the drums...'); const r = await oc.startRendering(); prog('Finding the beat...'); await new Promise(res => setTimeout(res, 0));
  const n = Math.floor(len / HOP), peaks = [], flux = [];
  for (let ch = 0; ch < 3; ch++) { const x = r.getChannelData(ch), env = new Float32Array(n); let mx = 1e-9;
    for (let i = 0; i < n; i++) { let s = 0; const o = i * HOP; for (let j = 0; j < HOP; j++) { const v = x[o + j] || 0; s += v * v; } env[i] = Math.sqrt(s / HOP); if (env[i] > mx) mx = env[i]; }
    const L = new Float32Array(n); for (let i = 0; i < n; i++) L[i] = Math.log1p(env[i] / mx * 200);
    const d = new Float32Array(n); for (let i = 2; i < n; i++) d[i] = Math.max(0, L[i] - Math.max(L[i - 1] * .5 + L[i - 2] * .5, L[i - 2]));
    let mean = 0; for (let i = 0; i < n; i++) mean += d[i]; mean /= n; let sd = 0; for (let i = 0; i < n; i++) sd += (d[i] - mean) ** 2; sd = Math.sqrt(sd / n) || 1;
    const Wn = 30, cs = new Float64Array(n + 1); for (let i = 0; i < n; i++) cs[i + 1] = cs[i] + d[i]; const bp = []; let lastI = -99;
    for (let i = 3; i < n - 3; i++) { const a = Math.max(0, i - Wn), b = Math.min(n, i + Wn + 1), loc = (cs[b] - cs[a]) / (b - a), thr = loc * 1.45 + mean * .35 + sd * .25; if (d[i] <= thr) continue;
      let ok = true; for (let k = -4; k <= 4; k++) if (k && d[i + k] > d[i]) { ok = false; break; } if (!ok || i - lastI < 8) continue; lastI = i; bp.push({ t: i * dt - dt * .5, s: (d[i] - thr) / sd, i }); }
    const nd = new Float32Array(n); for (let i = 0; i < n; i++) nd[i] = d[i] / sd; flux[ch] = nd;
    const ss = bp.map(p => p.s).sort((a, b) => a - b), p90 = ss[Math.floor(ss.length * .9)] || 1, bw = [1.05, 1, .7][ch]; for (const p of bp) { p.s = Math.min(2, p.s / p90) * bw; peaks.push(p); } }
  peaks.sort((a, b) => a.t - b.t);
  for (const p of peaks) { p.v = [0, 0, 0]; for (let ch = 0; ch < 3; ch++) { let m = 0; for (let k = -2; k <= 2; k++) m = Math.max(m, flux[ch][p.i + k] || 0); p.v[ch] = m; } }
  return { peaks: peaks.map(p => ({ t: +p.t.toFixed(4), s: +p.s.toFixed(3), v: p.v.map(v => +v.toFixed(2)) })), duration: buf.duration };
}
function chartFrom(an, diff) { const D = DIFF[diff], moments = [];
  for (const p of an.peaks) { const m = moments[moments.length - 1]; if (m && p.t - m.t < .04) { m.list.push(p); m.s = Math.max(m.s, p.s); } else moments.push({ t: p.t, s: p.s, list: [p] }); }
  for (const m of moments) { const v = [0, 0, 0]; for (const p of m.list) for (let k = 0; k < 3; k++) v[k] = Math.max(v[k], p.v[k]);
    if (v[0] >= 3.2 && v[0] >= .8 * Math.max(v[1], v[2])) m.lane = 2; else if (v[1] >= 2.8 && v[1] >= .6 * v[2]) m.lane = 1; else if (v[0] >= 2.5 && v[0] >= v[1]) m.lane = 2; else { m.lane = 0; m.s *= .55; }
    m.crash = m.lane !== 0 && v[2] >= 6 && v[2] >= v[1]; }
  const cand = moments.filter(m => m.s >= D.min && m.t > 1.0 && m.t < an.duration - .3), slot = .01, occ = new Uint8Array(Math.ceil(an.duration / slot) + 10), g = Math.round(D.gap / slot), keep = [];
  for (const m of [...cand].sort((a, b) => b.s - a.s)) { const c = Math.round(m.t / slot); let free = true; for (let k = Math.max(0, c - g + 1); k < c + g; k++) if (occ[k]) { free = false; break; } if (!free) continue; occ[c] = 1; keep.push(m); }
  keep.sort((a, b) => a.t - b.t); const notes = []; let lastLane = -1, run = 0, sinceCrash = 99;
  for (const m of keep) { let lane = m.lane; sinceCrash++; if (m.crash && !D.chords && sinceCrash > 6) lane = 0; if (lane === lastLane) run++; else run = 0;
    if (!D.chords && run >= 7 && lane !== 0) { lane = lane === 2 ? 1 : 2; run = 0; } lastLane = lane; if (lane === 0) sinceCrash = 0;
    notes.push({ t: m.t, lane }); if (D.chords && m.crash && lane !== 0) notes.push({ t: m.t, lane: 0 }); }
  return notes; }
// the original Art Farm beat (96 BPM, from The Sooke Run), played with a light backing click
function classicChart(diff) { const n = [], beat = 60 / 96, add = (b, lane) => n.push({ t: 2 + b * beat, lane });
  for (let bar = 0; bar < 30; bar++) { const b0 = bar * 4, sec = Math.floor(bar / 6);
    if (sec === 0) { add(b0, 2); add(b0 + 2, 1); if (diff) { add(b0 + 1, 2); add(b0 + 3, 1); } }
    else if (sec === 1) { add(b0, 2); add(b0 + 1, 1); add(b0 + 2, 2); add(b0 + 3, 1); if (bar % 2 === 0) add(b0, 0); }
    else if (sec === 2) { add(b0, 2); add(b0 + 1, 1); if (diff) add(b0 + 1.5, 2); add(b0 + 2, 2); add(b0 + 3, 1); if (bar % 2 === 0) add(b0, 0); }
    else if (sec === 3) { add(b0, 2); add(b0 + 1, 1); add(b0 + 2, 2); if (diff) add(b0 + 2.5, 2); add(b0 + 3, 1); if (bar % 2 && diff) add(b0 + 3.5, 1); if (bar % 4 === 0) add(b0, 0); }
    else { add(b0, 2); add(b0 + 1, 1); add(b0 + 2, 2); add(b0 + 3, 1); if (diff === 2) { add(b0 + .5, 1); add(b0 + 2.5, 2); add(b0 + 3.5, 1); } if (bar === 29) add(b0 + 4, 0); } }
  const out = []; for (const x of n.sort((a, b) => a.t - b.t)) { const p = out[out.length - 1]; if (p && Math.abs(p.t - x.t) < .01 && diff < 2) { if (x.lane === 0) p.lane = 0; continue; } out.push(x); }
  return { notes: diff === 0 ? out.filter((x, i) => i % 2 === 0 || x.lane === 0) : out, duration: 2 + 120 * beat + 2, beat }; }

// ---- the highway ----
const HW = new THREE.Group(); HW.position.set(0, 1.12, -.42); HW.rotation.x = .3; T.add(HW);
const HL = 3.0, HWW = 1.0, LX = [-.33, 0, .33];
const [hwC, hwG] = mkCanvas(256, 1024); { hwG.fillStyle = '#0a0610'; hwG.fillRect(0, 0, 256, 1024); for (let i = 0; i < 3; i++) { hwG.fillStyle = LANES[i].col + '22'; hwG.fillRect(i * 85 + 4, 0, 77, 1024); }
  hwG.fillStyle = '#ffffff30'; for (let y = 0; y < 1024; y += 128) hwG.fillRect(0, y, 256, 4); hwG.fillStyle = '#ffd54a'; hwG.fillRect(0, 0, 4, 1024); hwG.fillRect(252, 0, 4, 1024); }
const hwT = canvasTex(hwC); hwT.wrapT = THREE.RepeatWrapping; hwT.repeat.set(1, 3);
const hwMesh = new THREE.Mesh(new THREE.PlaneGeometry(HWW, HL), new THREE.MeshBasicMaterial({ map: hwT, transparent: true, opacity: .88, depthWrite: false })); hwMesh.rotation.x = -Math.PI / 2; hwMesh.position.z = -HL / 2; HW.add(hwMesh);
// the strike line with three coloured targets
const TGT = LANES.map((L, i) => { const m = new THREE.Mesh(new THREE.BoxGeometry(.29, .02, .06), new THREE.MeshBasicMaterial({ color: L.col, transparent: true, opacity: .55 })); m.position.set(LX[i], .01, 0); HW.add(m);
  const [c, g] = mkCanvas(256, 64); g.fillStyle = L.col; g.font = `900 44px ${SANS}`; g.textAlign = 'center'; g.textBaseline = 'middle'; g.fillText(L.name, 128, 34);
  const lab = new THREE.Mesh(new THREE.PlaneGeometry(.22, .055), new THREE.MeshBasicMaterial({ map: canvasTex(c), transparent: true, depthWrite: false })); lab.position.set(LX[i], .01, .075); lab.rotation.x = -Math.PI / 2; HW.add(lab); return { m, flash: 0 }; });
box(HW, HWW + .04, .012, .012, new THREE.MeshBasicMaterial({ color: '#ffffff' }), 0, .012, -.035);
// notes: one instanced mesh, so hundreds of notes cost one draw call
const MAXN = 80, gemGeo = new THREE.BoxGeometry(.27, .035, .075), gemMat = new THREE.MeshBasicMaterial({ color: '#fff' });
const GEMS = new THREE.InstancedMesh(gemGeo, gemMat, MAXN); GEMS.instanceMatrix.setUsage(THREE.DynamicDrawUsage); GEMS.frustumCulled = false; HW.add(GEMS);
const LCOL = LANES.map(L => new THREE.Color(L.col)), GOLD = new THREE.Color('#fff6c0'), _m4 = new THREE.Matrix4(), _q4 = new THREE.Quaternion(), _s4 = new THREE.Vector3(), _p4 = new THREE.Vector3();
for (let i = 0; i < MAXN; i++) GEMS.setColorAt(i, LCOL[0]); GEMS.count = 0;
// glowing rings on the real drums, in the lane colours, that flash as a note reaches the line
const RINGS = PADS.map(p => { const L = laneOf(p.kind); const r = new THREE.Mesh(new THREE.TorusGeometry(p.r + .015, .01, 6, 32), new THREE.MeshBasicMaterial({ color: LANES[L].col, transparent: true, opacity: 0 })); r.rotation.x = Math.PI / 2; r.position.y = .012; p.g.add(r); return { r, L, cue: 0 }; });
// hit sparks: a small pool, no allocation while playing
const SPK = Array.from({ length: 24 }, () => { const m = new THREE.Mesh(new THREE.PlaneGeometry(.06, .06), new THREE.MeshBasicMaterial({ color: '#fff', transparent: true, depthWrite: false, blending: THREE.AdditiveBlending })); m.visible = false; HW.add(m); return { m, t: 1, vx: 0, vy: 0 }; });
let spkI = 0; function spark(lane, perfect) { for (let k = 0; k < (perfect ? 6 : 3); k++) { const s = SPK[spkI++ % SPK.length]; s.t = 0; s.vx = rnd(-.6, .6); s.vy = rnd(.4, 1.1); s.m.position.set(LX[lane], .03, 0); s.m.material.color.set(LANES[lane].col); s.m.visible = true; } }

// ---- game state ----
const JAM = { st: 'menu', diff: 1, page: 0, song: null, notes: [], idx: 0, score: 0, combo: 0, maxCombo: 0, mult: 1, hits: 0, perfect: 0, miss: 0, start: 0, dur: 0, src: null, gain: null, msg: '', prog: '', hype: 0, last: null };
VRS.drumScores = VRS.drumScores || {};
const BUF = {};
const songT = () => AC ? AC.currentTime - JAM.start - (AC.outputLatency || AC.baseLatency || 0) : 0;
async function loadSong(s) { if (BUF[s.id]) return BUF[s.id]; const ab = s.own ? await IDB.read(s.id) : await (await fetch(s.url)).arrayBuffer(); if (!ab) throw new Error('missing');
  return BUF[s.id] = await new Promise((res, rej) => AC.decodeAudioData(ab, res, rej)); }
const AN = {};
async function startSong(s) { if (JAM.st === 'loading') return; if (!audio()) return; stopSong(true); JAM.song = s; JAM.st = 'loading'; JAM.prog = 'Loading ' + s.title + '...'; jamDirty();
  try { let notes, dur, buf = null;
    if (s.id === 'classic') { const c = classicChart(JAM.diff); notes = c.notes; dur = c.duration; JAM.beat = c.beat; }
    else { buf = await loadSong(s); let an = AN[s.id]; if (!an && s.own) { const c = await IDB.getChart(s.id); if (c) an = c.an; }
      if (!an) { an = await analyze(buf, m => { JAM.prog = m; jamDirty(); }); AN[s.id] = an; if (s.own) IDB.putChart(s.id, an); } AN[s.id] = an; notes = chartFrom(an, JAM.diff); dur = buf.duration; }
    if (JAM.song !== s) return;
    JAM.notes = notes.map(n => ({ t: n.t, lane: n.lane, hit: false, miss: false })); JAM.idx = 0; JAM.score = JAM.combo = JAM.maxCombo = JAM.hits = JAM.perfect = JAM.miss = 0; JAM.mult = 1; JAM.dur = dur; JAM.hype = 0;
    const D = DIFF[JAM.diff]; JAM.start = AC.currentTime + D.lead + .3;
    if (buf) { const src = AC.createBufferSource(); src.buffer = buf; const g = AC.createGain(); g.gain.value = .85; src.connect(g); g.connect(AC.destination); src.start(JAM.start); JAM.src = src; JAM.gain = g; }
    else { JAM.clickNext = 0; }
    JAM.st = 'play'; JAM.msg = ''; say('s_stef_drums', 'Stef', 'Welcome to the Art Farm! Grab the sticks and keep the beat.', { ifQuiet: true });
  } catch (e) { JAM.st = 'menu'; JAM.msg = "Couldn't play that song" + (s.own ? ' (some iTunes files are copy-protected)' : ''); }
  jamDirty(); }
function stopSong(quiet) { if (JAM.src) { try { JAM.src.stop(); } catch (e) {} JAM.src = null; } if (JAM.st === 'play' && !quiet) { JAM.st = 'menu'; JAM.msg = 'Stopped'; } GEMS.count = 0; jamDirty(); }
function finishSong() { stopSong(true); JAM.st = 'done'; const tot = JAM.notes.length || 1, acc = (JAM.hits / tot) * 100; JAM.acc = acc; JAM.stars = acc >= 95 ? 5 : acc >= 85 ? 4 : acc >= 70 ? 3 : acc >= 50 ? 2 : 1;
  const key = JAM.song.id + ':' + JAM.diff, best = VRS.drumScores[key] || 0; JAM.newBest = JAM.score > best; if (JAM.newBest) { VRS.drumScores[key] = JAM.score; saveVR(); }
  const bonus = Math.round(acc * 2); addChips(bonus); JAM.bonus = bonus;
  confetti(T.localToWorld(new THREE.Vector3(0, 1.8, -.5)), JAM.stars * 40); say(JAM.stars >= 4 ? 's_stef_drums_end' : 's_kane_drums', JAM.stars >= 4 ? 'Stef' : 'Kane', JAM.stars >= 4 ? "Now that's how you rock the Art Farm!" : "I'm really getting my four four drum beat!", { now: true }); jamDirty(); }
function judge(lane) { if (JAM.st !== 'play') return; const t = songT(), D = DIFF[JAM.diff]; let best = null, bd = 9;
  for (let i = JAM.idx; i < JAM.notes.length; i++) { const n = JAM.notes[i]; if (n.t - t > D.good) break; if (n.hit || n.miss || n.lane !== lane) continue; const d = Math.abs(n.t - t); if (d <= D.good && d < bd) { bd = d; best = n; } }
  if (!best) return; best.hit = true; const perfect = bd <= D.perfect; JAM.hits++; if (perfect) JAM.perfect++; JAM.combo++; JAM.maxCombo = Math.max(JAM.maxCombo, JAM.combo); JAM.mult = Math.min(4, 1 + Math.floor(JAM.combo / 10));
  JAM.score += (perfect ? 100 : 60) * JAM.mult; TGT[lane].flash = 1; spark(lane, perfect); JAM.last = perfect ? 'PERFECT' : 'GOOD'; JAM.lastT = .5;
  if (JAM.combo && JAM.combo % 50 === 0) { pop(T, JAM.combo + ' NOTE STREAK!', 0, 2.1, -.6, 1.1, 1.6, LANES[lane].col); for (const d of DOGS) d.p.hop = 1.2; } jamDirty(); }
// hook the kit: every hit also counts for the song
strikeHook = p => judge(laneOf(p.kind));

// ---- song menu: a lit panel on your right, plus the scoreboard above the highway ----
const PANEL = new THREE.Group(); PANEL.position.set(1.05, 0, .55); PANEL.rotation.y = -1.0; T.add(PANEL);
box(PANEL, .05, 1.0, .05, MAT.gold, 0, .5, -.05); box(PANEL, .62, .03, .62, MAT.wood, 0, 1.0, .02);
const PB = []; let pbDirty = true; function jamDirty() { pbDirty = true; UI.dirty = true; }
function pbtn(w, x, z, draw, onClick) { const b = railButton(PANEL, w, x, 1.03, z, draw, () => { onClick(); jamDirty(); }, .55); PB.push(b); return b; }
const songAt = i => allSongs()[JAM.page * 5 + i];
for (let i = 0; i < 5; i++) pbtn(.56, 0, -.22 + i * .085, (g, W, H) => { const s = songAt(i); if (!s) { g.fillStyle = '#5a4a3a'; g.font = `700 54px ${SANS}`; g.fillText('-', W / 2, H / 2); return; }
  const on = JAM.song === s && (JAM.st === 'play' || JAM.st === 'loading'); g.fillStyle = on ? '#7dff9a' : s.own ? '#7fd3ff' : '#ffd54a'; g.font = `900 64px ${SANS}`; g.fillText((on ? '♪ ' : '▶ ') + s.title.slice(0, 26), W / 2, 74);
  g.font = `700 40px ${SANS}`; g.fillStyle = '#f3d9b0'; const best = VRS.drumScores[s.id + ':' + JAM.diff]; g.fillText(s.artist.slice(0, 30) + (best ? '  ·  best ' + best.toLocaleString() : ''), W / 2, 140); }, () => { const s = songAt(i); if (s) startSong(s); });
pbtn(.17, -.19, .21, btnText('◀', 'songs'), () => { JAM.page = Math.max(0, JAM.page - 1); });
pbtn(.17, .0, .21, btnText(() => DIFF[JAM.diff].name, 'difficulty'), () => { if (JAM.st !== 'play') JAM.diff = (JAM.diff + 1) % 3; });
pbtn(.17, .19, .21, btnText('▶', 'songs'), () => { if ((JAM.page + 1) * 5 < allSongs().length) JAM.page++; });
pbtn(.27, -.14, .3, btnText(() => JAM.st === 'play' ? '■ STOP' : '+ ADD SONG', () => JAM.st === 'play' ? 'end the song' : 'mp3 or m4a'), () => { if (JAM.st === 'play') stopSong(); else addSongs(); });
pbtn(.27, .14, .3, btnText(() => OWN.length ? 'REMOVE' : 'SONGS', () => OWN.length ? 'your last song' : 'stay on this device'), () => { if (OWN.length && JAM.st !== 'play') { const s = OWN[OWN.length - 1]; IDB.remove(s.id).then(refreshOwn); toast('Removed ' + s.title); } });
const SB = makeBoard(T, -1.15, 1.75, -.45, .75, 'ART FARM JAM', () => {
  const D = DIFF[JAM.diff];
  if (JAM.st === 'loading') return { right: D.name, sub: JAM.song ? JAM.song.title : '', msg: JAM.prog };
  if (JAM.st === 'play') { const tot = JAM.notes.length, done = JAM.hits + JAM.miss; return { right: 'Score ' + JAM.score.toLocaleString(), rightCol: '#7dff9a', sub: `${JAM.song.title} · ${D.name}`, subR: `x${JAM.mult}  ·  streak ${JAM.combo}`,
    msg: done ? `Hit ${Math.round(JAM.hits / done * 100)}%  ·  ${JAM.perfect} perfect  ·  ${Math.max(0, Math.ceil(JAM.dur - songT()))}s left` : `${tot} notes coming. Hit the drums as they cross the line!` }; }
  if (JAM.st === 'done') return { right: '★'.repeat(JAM.stars) + '☆'.repeat(5 - JAM.stars), rightCol: '#ffd54a', sub: `${JAM.song.title} · ${D.name}`, subR: `Score ${JAM.score.toLocaleString()}${JAM.newBest ? ' NEW BEST!' : ''}`,
    msg: `Hit ${Math.round(JAM.acc)}%  ·  best streak ${JAM.maxCombo}  ·  +${JAM.bonus} Freak Chips. Pick another song on the panel to your right.` };
  return { right: D.name, sub: 'Pick a song on the panel to your right', subR: OWN.length ? OWN.length + ' of your songs' : '', msg: JAM.msg || 'Yellow = any cymbal · Blue = snare or toms · Pink = the KICK pad. Add your own songs with + ADD SONG.' }; });
BOARDS.push(SB);
// adding songs: a file picker on a flat screen; in the headset the picker only works outside VR
const fileIn = document.createElement('input'); fileIn.type = 'file'; fileIn.accept = 'audio/*,.mp3,.m4a,.aac,.wav,.ogg'; fileIn.multiple = true; fileIn.style.display = 'none'; document.body.appendChild(fileIn);
fileIn.onchange = async () => { const files = [...fileIn.files]; fileIn.value = ''; let n = 0; for (const f of files) { try { await IDB.add(f); n++; } catch (e) {} } await refreshOwn(); if (n) { toast(`${n} song${n > 1 ? 's' : ''} added. They stay on this device only.`, 5); JAM.page = Math.max(0, Math.ceil(allSongs().length / 5) - 1); jamDirty(); } };
export function addSongs() { if (renderer.xr.isPresenting) { const s = renderer.xr.getSession(); JAM.msg = 'Pick your songs on the page, then press Enter VR again.'; jamDirty(); if (s) s.end().then(() => showSongButton(true)); return; } fileIn.click(); }
function showSongButton(on) { const b = document.getElementById('songBtn'); if (b) { b.style.display = on ? '' : 'none'; if (on) b.classList.add('pulse'); } }
refreshOwn();

onFrame((dt, t) => {
  if (RIG.area !== 'artfarm') { if (JAM.st === 'play') stopSong(); return; }
  const D = DIFF[JAM.diff]; for (const x of TGT) { x.flash = Math.max(0, x.flash - dt * 4); x.m.material.opacity = .45 + x.flash * .55; x.m.scale.set(1 + x.flash * .25, 1, 1 + x.flash * .8); }
  for (const s of SPK) if (s.t < 1) { s.t += dt * 2.2; s.m.position.x += s.vx * dt * .5; s.m.position.y += s.vy * dt * .5; s.m.material.opacity = 1 - s.t; s.m.visible = s.t < 1; }
  for (const R of RINGS) { R.cue = Math.max(0, R.cue - dt * 3); R.r.material.opacity = JAM.st === 'play' ? .25 + R.cue * .75 : 0; }
  if (JAM.st !== 'play') { hwT.offset.y = (hwT.offset.y + dt * .05) % 1; return; }
  const st2 = songT(), speed = HL / D.lead; hwT.offset.y = (st2 * speed / HL * 3) % 1;
  // classic beat: a soft hi-hat click to play along to
  if (JAM.beat !== undefined && !JAM.src) { while (JAM.clickNext * JAM.beat + 2 <= st2 + .05) { if (JAM.clickNext * JAM.beat + 2 >= st2 - .05) hit('hat', .35); JAM.clickNext++; } }
  // misses, and move the window
  let missed = false; while (JAM.idx < JAM.notes.length) { const n = JAM.notes[JAM.idx]; if (n.hit) { JAM.idx++; continue; } if (st2 - n.t > D.good) { n.miss = true; JAM.miss++; JAM.idx++; missed = true; continue; } break; }
  if (missed) { if (JAM.combo >= 20) say('kane_dropped', 'Kane', 'You dropped something!!', { ifQuiet: true }); JAM.combo = 0; JAM.mult = 1; jamDirty(); }
  // place the visible notes
  let k = 0; for (let i = JAM.idx; i < JAM.notes.length && k < MAXN; i++) { const n = JAM.notes[i], u = (n.t - st2) * speed; if (u > HL) break; if (n.hit || n.miss) continue;
    const z = -u, sc = u < 0 ? Math.max(0, 1 + u * 6) : 1; _p4.set(LX[n.lane], .025, z); _s4.set(sc, 1, sc); _m4.compose(_p4, _q4, _s4); GEMS.setMatrixAt(k, _m4); GEMS.setColorAt(k, LCOL[n.lane]); k++;
    if (u < .25 && u > -.05) for (const R of RINGS) if (R.L === n.lane) R.cue = Math.max(R.cue, 1 - u * 4); }
  GEMS.count = k; GEMS.instanceMatrix.needsUpdate = true; if (GEMS.instanceColor) GEMS.instanceColor.needsUpdate = true;
  if (Math.floor(st2 * 4) !== Math.floor((st2 - dt) * 4)) UI.dirty = true;
  if (st2 > JAM.dur + .5) finishSong();
  for (const d of DOGS) d.s.tilt = Math.sin(t * 10 + d.side) * .08;
});
KEYS.push(e => { if (RIG.area !== 'artfarm') return; if (e.code === 'Escape' && JAM.st === 'play') stopSong(); });
if (/debug/.test(location.search)) window.DBG = Object.assign(window.DBG || {}, { JAM, startSong, allSongs, judge, songT, chartFrom, AN });
