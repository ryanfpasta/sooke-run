// Art Farm drums: two drums, two sticks. Notes roll down two lanes, one into each drum; hit the drum
// as the note arrives. Charts are made by listening to the song, so your own songs work too.
import { THREE, rnd, pick, clamp, standee, me, say, sfx, PICK, station, area, door, onFrame, renderer, camera, pulse, HANDS, handPos, handRay, joint, pick3, mkCanvas, canvasTex, rr, tex, RIG, SANS, goStation, KEYS, AC, audio, VRS, saveVR, toast, confetti, pop, addChips } from './core.js';
import { person, DOGS } from './life.js';

const AX = 0, AZ = -300;
const A = area('artfarm', AX, AZ, { r: 4, bg: '#1a120c', fog: [12, 30], floorCol: '#6b4a2e', musMul: 0 }); const G = A.grp;
// the studio: the real Art Farm studio picture as the back wall, wood floor, walls
const back = new THREE.Mesh(new THREE.PlaneGeometry(10.6, 5.96), new THREE.MeshBasicMaterial({ map: tex('img/pl_studio.webp') })); back.position.set(0, 2.6, -4.6); G.add(back);
for (const sx of [-1, 1]) { const w = new THREE.Mesh(new THREE.PlaneGeometry(9, 5), new THREE.MeshLambertMaterial({ color: '#3a2a20' })); w.position.set(sx * 5.3, 2.5, 0); w.rotation.y = -sx * Math.PI / 2; G.add(w); }
const rug = new THREE.Mesh(new THREE.CircleGeometry(1.6, 32), new THREE.MeshLambertMaterial({ color: '#7a1020' })); rug.rotation.x = -Math.PI / 2; rug.position.set(0, .01, .2); G.add(rug);
const st = station('artfarm', 'ART FARM DRUMS', AX, AZ - 1.0, 0, 'artfarm', { place: 'Rooms', noSign: true }); const T = st.grp;
st.desk = [new THREE.Vector3(0, 1.75, 1.45), new THREE.Vector3(0, 1.28, 0)];
// ---- drum sounds (the noise is made once and reused, so a hit never stalls the headset) ----
let out = null, noiseBuf = null;
function hit(kind, v = 1) { if (!audio()) return; if (!out) { out = AC.createGain(); out.gain.value = .9; out.connect(AC.destination); noiseBuf = AC.createBuffer(1, AC.sampleRate * 2, AC.sampleRate); const a = noiseBuf.getChannelData(0); for (let i = 0; i < a.length; i++) a[i] = Math.random() * 2 - 1; }
  const t = AC.currentTime; v = clamp(v, .4, 1.2);
  const fade = (g, lvl, d) => { g.gain.setValueAtTime(lvl * v, t); g.gain.exponentialRampToValueAtTime(.001, t + d); };
  const tone = (f0, f1, d, g, type = 'sine') => { const o = AC.createOscillator(), gg = AC.createGain(); o.type = type; o.frequency.setValueAtTime(f0, t); o.frequency.exponentialRampToValueAtTime(f1, t + d); fade(gg, g, d); o.connect(gg); gg.connect(out); o.start(t); o.stop(t + d + .05); };
  const noise = (d, g, type, f) => { const s = AC.createBufferSource(); s.buffer = noiseBuf; const fl = AC.createBiquadFilter(); fl.type = type; fl.frequency.value = f; const gg = AC.createGain(); fade(gg, g, d); s.connect(fl); fl.connect(gg); gg.connect(out); s.start(t, Math.random() * .4, d + .02); };
  if (kind === 'low') { tone(160, 48, .3, 1.0); noise(.03, .3, 'lowpass', 1500); }
  else if (kind === 'snare') { tone(220, 150, .12, .45, 'triangle'); noise(.2, .55, 'highpass', 1400); }
  else if (kind === 'hat') noise(.06, .3, 'highpass', 7500);
  else if (kind === 'crash') { noise(1.3, .4, 'highpass', 3500); }
}

// ---- the two drums ----
const LANES = [{ name: 'LEFT', col: '#4fc3ff', sound: 'low', key: ['KeyF', 'KeyA'] }, { name: 'RIGHT', col: '#ff5fd0', sound: 'snare', key: ['KeyJ', 'KeyL'] }];
const R_DRUM = .23, LX = [-.28, .28], DZ = .66;
const KIT = new THREE.Group(); KIT.position.y = .9; T.add(KIT); // its height follows your height
const chrome = new THREE.MeshPhongMaterial({ color: '#d8dbe2', shininess: 120 }), head = new THREE.MeshLambertMaterial({ color: '#f2ede0' });
const DRUMS = LANES.map((L, i) => { const g = new THREE.Group(); g.position.set(LX[i], 0, DZ); g.rotation.x = .16; KIT.add(g);
  const shell = new THREE.Mesh(new THREE.CylinderGeometry(R_DRUM, R_DRUM, .16, 32, 1, true), new THREE.MeshPhongMaterial({ color: L.col, shininess: 70, emissive: L.col, emissiveIntensity: .12 })); shell.position.y = -.08; g.add(shell);
  const top = new THREE.Mesh(new THREE.CircleGeometry(R_DRUM, 32), head.clone()); top.rotation.x = -Math.PI / 2; g.add(top);
  const rim = new THREE.Mesh(new THREE.TorusGeometry(R_DRUM, .014, 8, 36), chrome); rim.rotation.x = Math.PI / 2; g.add(rim);
  const glow = new THREE.Mesh(new THREE.TorusGeometry(R_DRUM + .03, .016, 8, 36), new THREE.MeshBasicMaterial({ color: L.col, transparent: true, opacity: 0, depthWrite: false })); glow.rotation.x = Math.PI / 2; g.add(glow);
  const leg = new THREE.Mesh(new THREE.CylinderGeometry(.02, .02, 1.1, 10), chrome); leg.position.set(0, -.7, 0); g.add(leg);
  const d = { i, g, top, glow, flash: 0, cue: 0 }; top.userData.click = (h, src) => strike(i, .9, src); PICK.push(top); return d; });

// the people
const stef = standee(G, me() === 'stef' ? 'dylan' : 'stef', 1.8, -2.2, -1.6); person(stef, me() === 'stef' ? 'dylan' : 'stef');
const kane = me() === 'kane' ? null : standee(G, 'kane', 1.3, 2.1, -1.4); if (kane) person(kane, 'kane', { onTouch: () => say('s_kane_drums', 'Kane', "I'm really getting my four four drum beat!", { now: true }) });
door(G, '◀ CASINO', 'neon', 4.2, 1.6, -Math.PI / 2 - .4, () => goStation('back_artfarm'));

const BUNDLED = [
  { id: 'b:hepcats', title: 'Hep Cats', artist: 'Kevin MacLeod', url: 'vo/music_hepcats.mp3' },
  { id: 'b:sockhop', title: 'Sock Hop', artist: 'Kevin MacLeod', url: 'vo/music_sockhop.mp3' },
  { id: 'b:rollin', title: 'Rollin at 5', artist: 'Kevin MacLeod', url: 'vo/music_rollin.mp3' },
  { id: 'classic', title: 'Art Farm Classic', artist: 'just you and the drums' },
];
const DIFF = [
  { name: 'EASY', gap: .55, min: .55, chords: false, lead: 2.2, good: .2, perfect: .09 },
  { name: 'HARD', gap: .22, min: .3, chords: true, lead: 1.8, good: .16, perfect: .07 },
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
async function refreshOwn() { try { OWN = (await IDB.list()).sort((a, b) => a.added - b.added).map(r => ({ id: r.id, ...splitName(r.name), own: true })); } catch (e) { OWN = []; } JAM.page = Math.min(JAM.page, Math.max(0, Math.ceil(allSongs().length / PER) - 1)); redraw(); }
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
// find the song's tempo and where the beats fall: onset times are folded on each candidate beat length, the one they line up on best wins
const GRID = {};
function beatGrid(id, an) { if (id in GRID) return GRID[id]; const P = an.peaks.filter(p => p.s >= .5); let best = null;
  if (P.length >= 12) for (let bpm = 70; bpm <= 180; bpm += .25) { const b = 60 / bpm; let cx = 0, sx = 0, w = 0; for (const p of P) { const a = 2 * Math.PI * p.t / b; cx += p.s * Math.cos(a); sx += p.s * Math.sin(a); w += p.s; } const R = Math.hypot(cx, sx) / w, sc = R * (1 - Math.abs(Math.log2(bpm / 110)) * .12); if (!best || sc > best.sc) best = { bpm, sc, R, t0: ((Math.atan2(sx, cx) / (2 * Math.PI)) * b + b) % b }; }
  return GRID[id] = best && best.R > .3 ? { bpm: best.bpm, beat: 60 / best.bpm, t0: best.t0, R: best.R } : null; }
function chartFrom(an, diff, grid) { const D = DIFF[diff], moments = [];
  for (const p of an.peaks) { const m = moments[moments.length - 1]; if (m && p.t - m.t < .04) { m.list.push(p); m.s = Math.max(m.s, p.s); } else moments.push({ t: p.t, s: p.s, list: [p] }); }
  if (grid) for (const m of moments) { const e = grid.beat / 2, k = Math.round((m.t - grid.t0) / e), tg = grid.t0 + k * e, dev = Math.abs(m.t - tg); if (dev < .05) { m.t = tg; m.s *= (k % 2 === 0 ? 1.4 : 1.15); } else m.s *= .75; } // notes follow the beat: snap close onsets to the grid, favour the beats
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

// two drums: low sounds go left, snare and cymbals go right; never more than four in a row on one hand
function twoLanes(notes) { const out = []; let last = -1, run = 0;
  for (const n of notes) { let lane = n.lane === 2 ? 0 : 1; const prev = out[out.length - 1];
    if (prev && Math.abs(prev.t - n.t) < .02) { if (DIFF[JAM.diff].chords && prev.lane === lane) lane = 1 - lane; if (!DIFF[JAM.diff].chords || prev.lane === lane) continue; }
    else { run = lane === last ? run + 1 : 1; if (run > 4) { lane = 1 - lane; run = 1; } last = lane; }
    out.push({ t: n.t, lane, hit: false, miss: false }); }
  return out; }

// ---- the two lanes, each running into its drum ----
const HW = new THREE.Group(); HW.position.set(0, .03, DZ - .2); HW.rotation.x = .2; KIT.add(HW);
const HL = 2.8;
const TRACKS = LANES.map((L, i) => { const m = new THREE.Mesh(new THREE.PlaneGeometry(.34, HL), new THREE.MeshBasicMaterial({ color: L.col, transparent: true, opacity: .16, depthWrite: false })); m.rotation.x = -Math.PI / 2; m.position.set(LX[i], 0, -HL / 2); HW.add(m);
  const line = new THREE.Mesh(new THREE.BoxGeometry(.36, .012, .03), new THREE.MeshBasicMaterial({ color: '#fff' })); line.position.set(LX[i], .006, 0); HW.add(line); return m; });
const MAXN = 60, GEMS = new THREE.InstancedMesh(new THREE.CylinderGeometry(.11, .11, .04, 24), new THREE.MeshBasicMaterial({ color: '#fff' }), MAXN); GEMS.instanceMatrix.setUsage(THREE.DynamicDrawUsage); GEMS.frustumCulled = false; HW.add(GEMS);
const LCOL = LANES.map(L => new THREE.Color(L.col)), _m4 = new THREE.Matrix4(), _q4 = new THREE.Quaternion(), _s4 = new THREE.Vector3(1, 1, 1), _p4 = new THREE.Vector3();
for (let i = 0; i < MAXN; i++) GEMS.setColorAt(i, LCOL[0]); GEMS.count = 0;

function beatPulse() { const g = JAM.grid; if (!g || JAM.st !== 'play') return 0; let b = g.beat; while (60 / b > 140) b *= 2; const ph = (((songT() - g.t0) / b) % 1 + 1) % 1; return Math.max(0, 1 - ph * 3.2); }
// ---- game state ----
const JAM = { st: 'menu', diff: 0, page: 0, song: null, notes: [], idx: 0, score: 0, combo: 0, maxCombo: 0, hits: 0, perfect: 0, miss: 0, start: 0, dur: 0, src: null, msg: '', last: '', lastT: 0 };
VRS.drumScores = VRS.drumScores || {};
const BUF = {}, AN = {};
const songT = () => AC ? AC.currentTime - JAM.start - (AC.outputLatency || AC.baseLatency || 0) : 0;
async function loadSong(s) { if (BUF[s.id]) return BUF[s.id]; const ab = s.own ? await IDB.read(s.id) : await (await fetch(s.url)).arrayBuffer(); if (!ab) throw new Error('missing');
  return BUF[s.id] = await new Promise((res, rej) => AC.decodeAudioData(ab, res, rej)); }
async function startSong(s) { if (JAM.st === 'loading') return; if (!audio()) return; stopSong(); JAM.song = s; JAM.st = 'loading'; JAM.msg = 'Loading ' + s.title + '...'; redraw();
  try { let notes, dur, buf = null; JAM.beat = undefined;
    if (s.id === 'classic') { const c = classicChart(JAM.diff); notes = c.notes; dur = c.duration; JAM.beat = c.beat; JAM.grid = { beat: c.beat, t0: 2 }; }
    else { buf = await loadSong(s); let an = AN[s.id]; if (!an && s.own) { const c = await IDB.getChart(s.id); if (c) an = c.an; }
      if (!an) { an = await analyze(buf, m => { JAM.msg = m; redraw(); }); if (s.own) IDB.putChart(s.id, an); } AN[s.id] = an; JAM.grid = beatGrid(s.id, an); notes = chartFrom(an, JAM.diff ? 2 : 0, JAM.grid); dur = buf.duration; }
    if (JAM.song !== s || JAM.st !== 'loading') return; if (RIG.area !== 'artfarm') { JAM.st = 'menu'; return; }
    JAM.notes = twoLanes(notes); Object.assign(JAM, { idx: 0, score: 0, combo: 0, maxCombo: 0, hits: 0, perfect: 0, miss: 0, dur, last: '', lastT: 0 });
    JAM.start = AC.currentTime + DIFF[JAM.diff].lead + .5;
    if (buf) { const src = AC.createBufferSource(); src.buffer = buf; const g = AC.createGain(); g.gain.value = .85; src.connect(g); g.connect(AC.destination); src.start(JAM.start); JAM.src = src; } else JAM.clickNext = 0;
    JAM.st = 'play'; JAM.msg = '';
  } catch (e) { JAM.st = 'menu'; JAM.msg = "Couldn't play that song" + (s.own ? ' (copy-protected iTunes files will not play)' : ''); }
  redraw(); }
function stopSong() { if (JAM.src) { try { JAM.src.stop(); } catch (e) {} JAM.src = null; } if (JAM.st === 'play') JAM.st = 'menu'; GEMS.count = 0; }
function finishSong() { stopSong(); JAM.st = 'menu'; const acc = JAM.hits / (JAM.notes.length || 1) * 100, stars = acc >= 95 ? 5 : acc >= 85 ? 4 : acc >= 70 ? 3 : acc >= 50 ? 2 : 1;
  const key = '2:' + JAM.song.id + ':' + JAM.diff, best = VRS.drumScores[key] || 0; if (JAM.score > best) { VRS.drumScores[key] = JAM.score; saveVR(); }
  const bonus = Math.round(acc * 2); addChips(bonus);
  JAM.msg = `${'★'.repeat(stars)}${'☆'.repeat(5 - stars)}  ${JAM.score.toLocaleString()}${JAM.score > best ? '  NEW BEST!' : ''}  ·  hit ${Math.round(acc)}%  ·  +${bonus} chips`;
  confetti(T.localToWorld(new THREE.Vector3(0, 1.8, 0)), stars * 40); say(stars >= 4 ? 's_stef_drums_end' : 's_kane_drums', stars >= 4 ? 'Stef' : 'Kane', stars >= 4 ? "Now that's how you rock the Art Farm!" : "I'm really getting my four four drum beat!", { now: true }); redraw(); }
function strike(i, v, H) { const d = DRUMS[i]; hit(LANES[i].sound, v); d.flash = 1; if (H && H.src) pulse(H, clamp(v, .35, 1), 35); for (const dog of DOGS) dog.p.hop = Math.max(dog.p.hop, .35); JAM.lastHit = performance.now();
  if (JAM.st !== 'play') return; const t = songT(), D = DIFF[JAM.diff]; let best = null, bd = 9;
  for (let k = JAM.idx; k < JAM.notes.length; k++) { const n = JAM.notes[k]; if (n.t - t > D.good) break; if (n.hit || n.miss || n.lane !== i) continue; const off = Math.abs(n.t - t); if (off <= D.good && off < bd) { bd = off; best = n; } }
  if (!best) return; best.hit = true; const perfect = bd <= D.perfect; JAM.hits++; if (perfect) JAM.perfect++; JAM.combo++; JAM.maxCombo = Math.max(JAM.maxCombo, JAM.combo);
  JAM.score += (perfect ? 100 : 60) * Math.min(4, 1 + Math.floor(JAM.combo / 10)); JAM.last = perfect ? 'PERFECT!' : 'GOOD'; JAM.lastT = .5;
  if (JAM.combo % 25 === 0) { hit('crash', .8); pop(T, JAM.combo + ' IN A ROW!', 0, 2.0, -.4, 1.1, 1.4, LANES[i].col); } redraw(); }

// ---- the cassette library and the cassette player ----
function panel(w, h, x, y, z, parent) { const [c, g] = mkCanvas(Math.round(w * 800), Math.round(h * 800)); const t = canvasTex(c); const m = new THREE.Mesh(new THREE.PlaneGeometry(w, h), new THREE.MeshBasicMaterial({ map: t, transparent: true })); m.position.set(x, y, z); parent.add(m); return { m, c, g, t, sig: '' }; }
function box2(g, W, H, fill, edge) { g.clearRect(0, 0, W, H); g.fillStyle = fill; rr(g, 3, 3, W - 6, H - 6, 24); g.fill(); g.lineWidth = 6; g.strokeStyle = edge; rr(g, 5, 5, W - 10, H - 10, 22); g.stroke(); g.textAlign = 'center'; g.textBaseline = 'middle'; }
const MENU = new THREE.Group(); MENU.position.set(0, .68, -.1); MENU.scale.setScalar(1.3); KIT.add(MENU); // the library: hidden while a song plays
const title = panel(1.2, .2, 0, .32, 0, MENU);
const HAND = '"Segoe Print","Comic Sans MS",' + SANS;
const SHELL = ['#c41d2a', '#1546c4', '#2f8f4a', '#d9791e', '#7a3fd9', '#0f8a8a', '#c43f8a', '#4a4a52'];
const TW = .27, TH = .17, PER = 8;
// one cassette drawn like a real one: coloured shell, paper label, window with the tape, screws
function drawTape(p, s, i, best) { const sig = s ? [s.title, s.artist, i, best].join('|') : 'empty'; if (sig === p.sig) return; p.sig = sig; const g = p.g, W = p.c.width, H = p.c.height; g.clearRect(0, 0, W, H); g.textAlign = 'center'; g.textBaseline = 'middle';
  if (!s) { p.t.needsUpdate = true; return; }
  g.fillStyle = s.own ? '#111318' : SHELL[i % SHELL.length]; rr(g, 2, 2, W - 4, H - 4, 14); g.fill(); g.lineWidth = 3; g.strokeStyle = 'rgba(255,255,255,.55)'; rr(g, 3, 3, W - 6, H - 6, 13); g.stroke();
  g.fillStyle = '#f4eedc'; rr(g, 14, 10, W - 28, H * .62, 8); g.fill(); g.fillStyle = s.own ? '#7fd3ff' : '#ffd54a'; g.fillRect(14, 10, W - 28, 9);
  g.fillStyle = '#1a1a22'; g.font = `700 ${s.title.length > 16 ? 19 : 24}px ${HAND}`; g.fillText(s.title.slice(0, 24), W / 2, 36, W - 40);
  g.fillStyle = '#25252c'; rr(g, W * .2, 52, W * .6, 30, 14); g.fill(); g.fillStyle = '#6b4a2e'; g.fillRect(W * .36, 58, W * .28, 18);
  for (const x of [W * .29, W * .71]) { g.fillStyle = '#fff'; g.beginPath(); g.arc(x, 67, 11, 0, 7); g.fill(); g.fillStyle = '#25252c'; g.beginPath(); g.arc(x, 67, 4, 0, 7); g.fill(); }
  g.fillStyle = '#fff'; g.font = `700 14px ${SANS}`; g.fillText((best ? 'best ' + best.toLocaleString() : s.artist).slice(0, 30), W / 2, H - 25, W - 30);
  g.fillStyle = 'rgba(0,0,0,.5)'; for (const x of [13, W - 13]) { g.beginPath(); g.arc(x, H - 13, 4, 0, 7); g.fill(); } p.t.needsUpdate = true; }
const tapeSide = new THREE.MeshPhongMaterial({ color: '#2a2a30', shininess: 60 });
const songAt = i => allSongs()[JAM.page * PER + i];
const slotPos = i => new THREE.Vector3((i % 4 - 1.5) * (TW + .025), .1 - Math.floor(i / 4) * (TH + .025), 0);
const shelfMat = new THREE.MeshPhongMaterial({ color: '#5a3418', shininess: 40 });
for (const y of [.005, -.19]) { const sh = new THREE.Mesh(new THREE.BoxGeometry(1.22, .016, .07), shelfMat); sh.position.set(0, y, -.02); MENU.add(sh); }
const hoverOn = (m, apply) => { const hov = {}; m.userData.hover = (h, src) => { hov[src] = !!h; apply(Object.values(hov).some(Boolean)); }; };
const SLOTS = Array.from({ length: PER }, (_, i) => { const p = panel(TW, TH, 0, 0, .016, MENU); p.g.canvas.width = 216; p.g.canvas.height = 136;
  const home = slotPos(i); p.m.position.set(home.x, home.y, .016); const body = new THREE.Mesh(new THREE.BoxGeometry(TW - .006, TH - .006, .028), tapeSide); body.position.z = -.016; p.m.add(body);
  PICK.push(p.m); hoverOn(p.m, on => { p.m.position.z = on ? .05 : .016; p.m.scale.setScalar(on ? 1.07 : 1); });
  p.m.userData.click = () => { const s = songAt(i); if (s && MENU.visible && RIG.area === 'artfarm') load(s, i); }; return p; });

// the player: speakers either side, the tape window in the middle, piano keys underneath
const DECK = new THREE.Group(); DECK.scale.setScalar(1.25); KIT.add(DECK);
const DECK_MENU = new THREE.Vector3(0, .3, -.08), DECK_PLAY = new THREE.Vector3(.86, .2, .25);
DECK.position.copy(DECK_MENU);
const silver = new THREE.MeshPhongMaterial({ color: '#b9c0cb', shininess: 120, specular: '#ffffff' }), black = new THREE.MeshPhongMaterial({ color: '#17171c', shininess: 40 });
const part = (geo, m, x, y, z) => { const o = new THREE.Mesh(geo, m); o.position.set(x, y, z); DECK.add(o); return o; };
part(new THREE.BoxGeometry(.84, .34, .1), silver, 0, 0, -.055); part(new THREE.BoxGeometry(.8, .3, .012), black, 0, 0, 0);
part(new THREE.TorusGeometry(.13, .014, 8, 24, Math.PI), silver, 0, .17, -.06);
const cones = [-.29, .29].map(x => { part(new THREE.TorusGeometry(.085, .01, 8, 28), silver, x, .035, .01); const c = part(new THREE.CircleGeometry(.08, 28), new THREE.MeshPhongMaterial({ color: '#2b2b33', shininess: 20 }), x, .035, .008); part(new THREE.CircleGeometry(.026, 20), silver, x, .035, .01); return c; });
part(new THREE.PlaneGeometry(.3, .19), new THREE.MeshBasicMaterial({ color: '#07070a' }), 0, .035, .008);
const loaded = panel(TW, TH, 0, .035, .012, DECK); loaded.g.canvas.width = 216; loaded.g.canvas.height = 136; loaded.m.visible = false;
const reelTex = (() => { const [c, g] = mkCanvas(64, 64); g.fillStyle = '#fff'; g.beginPath(); g.arc(32, 32, 30, 0, 7); g.fill(); g.fillStyle = '#25252c'; g.beginPath(); g.arc(32, 32, 14, 0, 7); g.fill(); g.strokeStyle = '#25252c'; g.lineWidth = 7; for (let k = 0; k < 3; k++) { const a = k * 2.094; g.beginPath(); g.moveTo(32, 32); g.lineTo(32 + Math.cos(a) * 30, 32 + Math.sin(a) * 30); g.stroke(); } return canvasTex(c); })();
const REELS = [-.21, .21].map(f => part(new THREE.CircleGeometry(.016, 20), new THREE.MeshBasicMaterial({ map: reelTex, transparent: true }), f * TW, .035 + .006, .016));
const KEYB = [];
function key(w, x, label, onClick, col) { const p = panel(w, .062, x, -.112, .012, DECK); PICK.push(p.m);
  p.paint = () => { const a = label(), sig = a + '|' + !!p.hov; if (sig === p.sig) return; p.sig = sig; const g = p.g, W = p.c.width, H = p.c.height; box2(g, W, H, p.hov ? '#f4f6fa' : '#c3cad5', '#6b7280'); g.fillStyle = col || '#17171c'; g.font = `900 ${H * .46}px ${SANS}`; g.fillText(a, W / 2, H / 2 + 2, W - 14); p.t.needsUpdate = true; };
  hoverOn(p.m, on => { p.hov = on; p.paint(); }); p.m.userData.click = () => { if (RIG.area !== 'artfarm') return; sfx('click'); p.m.position.z = .004; p.down = .15; onClick(); redraw(); }; KEYB.push(p); return p; }
key(.08, -.345, () => '◀', () => { if (JAM.st !== 'play') JAM.page = Math.max(0, JAM.page - 1); });
key(.15, -.22, () => JAM.st === 'play' ? '■ EJECT' : '▶ PLAY', () => { if (JAM.st === 'play') { stopSong(); JAM.msg = 'Stopped. Pick another tape.'; } else if (JAM.song) startSong(JAM.song); else JAM.msg = 'Pick a tape first'; }, '#8a1020');
key(.13, -.07, () => DIFF[JAM.diff].name, () => { if (JAM.st !== 'play') JAM.diff = 1 - JAM.diff; });
key(.19, .1, () => '+ MY SONGS', () => { if (JAM.st !== 'play') addSongs(); }, '#0b4f8a');
const removeK = key(.11, .26, () => 'ERASE', () => { const s = OWN[OWN.length - 1]; if (s && JAM.st !== 'play') { if (JAM.song && JAM.song.id === s.id) { JAM.song = null; loaded.m.visible = false; } IDB.remove(s.id).then(refreshOwn); JAM.msg = 'Removed ' + s.title; } });
key(.08, .365, () => '▶▶', () => { if (JAM.st !== 'play' && (JAM.page + 1) * PER < allSongs().length) JAM.page++; });

// picking a tape: it flies from the shelf into the player, then the song starts
const fly = panel(TW, TH, 0, 0, 0, KIT); fly.g.canvas.width = 216; fly.g.canvas.height = 136; fly.m.visible = false; fly.m.renderOrder = 6;
let flight = null;
function load(s, i) { if (flight || JAM.st === 'loading') return; audio(); sfx('click'); const k = JAM.page * PER + i; drawTape(fly, s, k, 0); drawTape(loaded, s, k, 0); loaded.m.visible = false; JAM.song = s; JAM.st = 'insert'; JAM.msg = 'Loading ' + s.title + '...';
  fly.m.position.copy(slotPos(i)).multiplyScalar(MENU.scale.x).add(MENU.position); fly.m.visible = true; flight = { s, u: 0, from: fly.m.position.clone(), to: loaded.m.position.clone().multiplyScalar(DECK.scale.x).add(DECK.position) }; redraw(); }

// score sign high above the lanes
const HUD = panel(.9, .22, 0, .8, -.6, KIT);
function redraw() { const play = JAM.st === 'play'; MENU.visible = !play; HUD.m.visible = play;
  SLOTS.forEach((p, i) => { const s = songAt(i), k = JAM.page * PER + i; drawTape(p, s, k, s ? VRS.drumScores['2:' + s.id + ':' + JAM.diff] || 0 : 0); p.m.visible = !!s && !(JAM.song && s.id === JAM.song.id); });
  removeK.m.visible = OWN.length > 0; KEYB.forEach(p => p.paint());
  const t = JAM.msg || (renderer.xr.isPresenting ? 'Point at a tape and pull the trigger' : 'Click a tape. Play with F and J, or click the drums');
  if (t !== title.sig) { title.sig = t; const g = title.g, W = title.c.width, H = title.c.height; box2(g, W, H, 'rgba(16,8,6,.92)', '#c89b3c'); g.fillStyle = '#ffd54a'; g.font = `900 56px ${SANS}`; g.fillText('ART FARM TAPES', W / 2, H * .34); g.fillStyle = '#fff'; g.font = `700 32px ${SANS}`; g.fillText(t, W / 2, H * .74, W - 30); title.t.needsUpdate = true; }
  if (!play) return; const sig = [JAM.score, JAM.combo, JAM.lastT > 0 ? JAM.last : ''].join('|'); if (sig === HUD.sig) return; HUD.sig = sig; const g = HUD.g, W = HUD.c.width, H = HUD.c.height; box2(g, W, H, 'rgba(10,6,16,.85)', '#c89b3c');
  g.fillStyle = '#7dff9a'; g.font = `900 72px ${SANS}`; g.fillText(JAM.score.toLocaleString(), W / 2, H * .38); g.fillStyle = '#ffe9a8'; g.font = `800 34px ${SANS}`; g.fillText(JAM.lastT > 0 ? JAM.last : JAM.combo > 1 ? JAM.combo + ' in a row' : JAM.song.title, W / 2, H * .78, W - 30); HUD.t.needsUpdate = true; }
// the tape flying in, the reels turning, the speakers thumping and the player sliding out of your way
function deckTick(dt, t) {
  if (flight) { flight.u = Math.min(1, flight.u + dt / .7); const u = flight.u * flight.u * (3 - 2 * flight.u); fly.m.position.lerpVectors(flight.from, flight.to, u); fly.m.position.z += Math.sin(u * Math.PI) * .18; fly.m.scale.setScalar(MENU.scale.x + (DECK.scale.x - MENU.scale.x) * u + Math.sin(u * Math.PI) * .25);
    if (flight.u >= 1) { const s = flight.s; flight = null; fly.m.visible = false; loaded.m.visible = true; sfx('knock'); JAM.st = 'menu'; startSong(s); } }
  const play = JAM.st === 'play'; DECK.position.lerp(play ? DECK_PLAY : DECK_MENU, Math.min(1, dt * 5)); DECK.rotation.y += ((play ? -.7 : 0) - DECK.rotation.y) * Math.min(1, dt * 5);
  for (const r of REELS) { r.visible = loaded.m.visible; if (play) r.rotation.z -= dt * 3; }
  const beat = play ? 1 + beatPulse() * .1 : 1; for (const c of cones) c.scale.setScalar(beat); TRACKS.forEach(m => { m.material.opacity = .16 + (play ? beatPulse() * .22 : 0); });
  for (const p of KEYB) if (p.down > 0) { p.down -= dt; if (p.down <= 0) p.m.position.z = .012; } }
const resetDeck = () => { flight = null; fly.m.visible = false; if (JAM.st === 'insert') JAM.st = 'menu'; };

// adding songs: a file picker on a flat screen; in the headset the picker only works outside VR
const fileIn = document.createElement('input'); fileIn.type = 'file'; fileIn.accept = 'audio/*,.mp3,.m4a,.aac,.wav,.ogg'; fileIn.multiple = true; fileIn.style.display = 'none'; document.body.appendChild(fileIn);
fileIn.onchange = async () => { const files = [...fileIn.files]; fileIn.value = ''; let n = 0; for (const f of files) { try { await IDB.add(f); n++; } catch (e) {} } await refreshOwn(); if (n) { JAM.msg = `${n} song${n > 1 ? 's' : ''} added. They stay on this device only.`; toast(JAM.msg, 5); JAM.page = Math.max(0, Math.ceil(allSongs().length / PER) - 1); redraw(); } };
export function addSongs() { if (renderer.xr.isPresenting) { const s = renderer.xr.getSession(); JAM.msg = 'Pick your songs on the page, then press Enter VR again.'; redraw(); if (s) s.end().then(() => showSongButton(true)); return; } fileIn.click(); }
function showSongButton(on) { const b = document.getElementById('songBtn'); if (b) { b.style.display = on ? '' : 'none'; if (on) b.classList.add('pulse'); } }

// ---- the two sticks ----
const wood = new THREE.MeshPhongMaterial({ color: '#f0d09a', emissive: '#3a2a10' }), UP = new THREE.Vector3(0, 1, 0);
const STICK = [0, 1].map(i => { const g = new THREE.Group(); const s = new THREE.Mesh(new THREE.CylinderGeometry(.008, .013, .5, 10), wood); s.position.y = .06; g.add(s); const tip = new THREE.Mesh(new THREE.SphereGeometry(.02, 12, 10), new THREE.MeshBasicMaterial({ color: '#fff' })); tip.position.y = .31; g.add(tip); g.visible = false; T.parent.parent.add(g); return { g, tip, prev: new THREE.Vector3(), prevT: 0, has: false, armed: [true, true], dir: new THREE.Vector3(0, -1, -1).normalize(), vel: 0, kick: 0 }; });
const _tip = new THREE.Vector3(), _a = new THREE.Vector3(), _b = new THREE.Vector3(), _v = new THREE.Vector3(), _w = new THREE.Vector3(), _base = new THREE.Vector3();
const TIP_LEN = .34, HEAD_UP = .03; // the tip registers just above the head, so the hit lands as you meet it instead of after you push through
// a hit is the stick tip passing down through (just above) a drum head between two frames, however fast you swing; a swing that lands just outside a head snaps to the nearest drum
function sticks(dt) { HANDS.forEach((H, i) => { const S = STICK[i]; if (!S) return; if (!H.src) { S.g.visible = false; S.has = false; return; }
    if (H.isHand) { const b = joint(H, 'index-finger-tip'), w = joint(H, 'wrist'); if (!b) { S.has = false; return; } _base.copy(b); if (w) _v.copy(b).sub(w).normalize(); else _v.set(0, -.5, -1).normalize(); _v.y -= .35; _v.normalize(); }
    else { const [, dir] = handRay(H); _base.copy(handPos(H)); _v.copy(dir); _v.y -= .45; _v.normalize(); }
    S.dir.lerp(_v, 1 - Math.exp(-dt * 40)).normalize(); // a touch of smoothing takes the jitter out without adding lag
    _tip.copy(_base).addScaledVector(S.dir, TIP_LEN); S.g.visible = true; S.g.position.copy(_base).addScaledVector(S.dir, .06); S.g.quaternion.setFromUnitVectors(UP, S.dir); S.kick = Math.max(0, S.kick - dt * 6); S.g.position.addScaledVector(S.dir, -S.kick * .03);
    // the pointer beam only shows when you aim at a button
    const [o, d] = handRay(H), h = pick3(o, d), onButton = h && h.object.userData.click && !DRUMS.some(x => x.top === h.object); H.line.visible = !!onButton; H.dot.visible = !!onButton;
    if (S.has) { const vy = (S.prev.y - _tip.y) / Math.max(dt, .001); S.vel = vy;
      for (const D of DRUMS) { D.g.updateMatrixWorld(); D.g.worldToLocal(_a.copy(S.prev)); D.g.worldToLocal(_b.copy(_tip)); if (_b.y > HEAD_UP + .04) S.armed[D.i] = true; }
      for (const D of DRUMS) { D.g.worldToLocal(_a.copy(S.prev)); D.g.worldToLocal(_b.copy(_tip)); if (!S.armed[D.i] || !(_a.y > HEAD_UP && _b.y <= HEAD_UP)) continue; const u = (_a.y - HEAD_UP) / (_a.y - _b.y), x = _a.x + (_b.x - _a.x) * u, z = _a.z + (_b.z - _a.z) * u;
        const target = Math.hypot(x, z) < R_DRUM + .1 ? D : null; // a hand's width of forgiveness round the rim
        if (target) { S.armed[D.i] = false; S.kick = 1; strike(D.i, clamp(vy / 2.2, .45, 1.2), H); } }
    }
    S.prev.copy(_tip); S.has = true; }); }
let fitT = 0;
onFrame((dt, t) => {
  if (RIG.area !== 'artfarm') { if (JAM.st === 'play' || JAM.st === 'insert') { stopSong(); resetDeck(); redraw(); } STICK.forEach(s => { s.g.visible = false; s.has = false; }); fitT = 0; return; }
  deckTick(dt, t);
  // set the drums to your height (standing or sitting)
  if (renderer.xr.isPresenting) { if (fitT < 1) { fitT += dt; const y = renderer.xr.getCamera().position.y; if (fitT > .6 && y > .6) { KIT.position.y = clamp(y - .72, .55, 1.15); fitT = 1; } } sticks(dt); }
  else { fitT = 0; KIT.position.y = .9; STICK.forEach(s => { s.g.visible = false; s.has = false; }); }
  if (performance.now() - (JAM.lastHit || 0) < 1200) for (const d of DOGS) d.s.tilt = Math.sin(t * 10 + d.side) * .08;
  for (const D of DRUMS) { D.flash = Math.max(0, D.flash - dt * 5); D.cue = Math.max(0, D.cue - dt * 4); D.g.scale.y = 1 - D.flash * .12; D.top.material.emissive.set(LANES[D.i].col).multiplyScalar(D.flash * .8); D.glow.material.opacity = D.cue; D.glow.scale.setScalar(1 + (1 - D.cue) * .12); }
  if (JAM.lastT > 0) { JAM.lastT -= dt; if (JAM.lastT <= 0) redraw(); }
  if (JAM.st !== 'play') return;
  const s = songT(), D = DIFF[JAM.diff], speed = HL / D.lead;
  if (JAM.beat !== undefined) while (JAM.clickNext * JAM.beat + 2 <= s + .05) { if (JAM.clickNext * JAM.beat + 2 >= s - .05) hit('hat', .5); JAM.clickNext++; }
  let missed = false; while (JAM.idx < JAM.notes.length) { const n = JAM.notes[JAM.idx]; if (n.hit) { JAM.idx++; continue; } if (s - n.t > D.good) { n.miss = true; JAM.miss++; JAM.idx++; missed = true; continue; } break; }
  if (missed && JAM.combo) { JAM.combo = 0; redraw(); }
  let k = 0; for (let i = JAM.idx; i < JAM.notes.length && k < MAXN; i++) { const n = JAM.notes[i], u = (n.t - s) * speed; if (u > HL) break; if (n.hit || n.miss) continue;
    _p4.set(LX[n.lane], .025, Math.min(0, -u)); _m4.compose(_p4, _q4, _s4); GEMS.setMatrixAt(k, _m4); GEMS.setColorAt(k, LCOL[n.lane]); k++;
    if (n.t - s < .2) DRUMS[n.lane].cue = Math.max(DRUMS[n.lane].cue, 1 - Math.abs(n.t - s) * 3); }
  GEMS.count = k; GEMS.instanceMatrix.needsUpdate = true; if (GEMS.instanceColor) GEMS.instanceColor.needsUpdate = true;
  if (s > JAM.dur + .5) finishSong();
});
KEYS.push(e => { if (RIG.area !== 'artfarm') return; const i = LANES.findIndex(L => L.key.includes(e.code)); if (i >= 0) { e.preventDefault(); if (!e.repeat) strike(i, .9); } else if (e.code === 'Escape' && JAM.st === 'play') { stopSong(); JAM.msg = 'Stopped'; redraw(); } });
st.onEnter = () => { JAM.msg = ''; redraw(); say('s_stef_drums', 'Stef', 'Welcome to the Art Farm! Grab the sticks and keep the beat.', { ifQuiet: true }); };
refreshOwn();
if (/debug/.test(location.search)) window.DBG = Object.assign(window.DBG || {}, { JAM, SLOTS, load, DRUMS, KIT, sticks, HANDS, STICK, startSong, allSongs: () => allSongs(), strike, songT, twoLanes });
