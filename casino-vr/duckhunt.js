// London Duck Shoot (Ay up me duck!): a carnival booth on the Thames Embankment. Pick up the Freak Zapper, three shots a wave, ducks in English costumes burst out from behind the wall,
// Garry fetches what you hit (and laughs at what you miss). VR: aim with the controller (use your other hand on the barrel to steady it).
// Flat screen: mouse to aim, click or Space to fire.
import { THREE, rnd, pick, clamp, standee, say, sfx, PICK, station, area, door, onFrame, renderer, camera, camW, pulse, HANDS, handPos, handRay, pop, addChips, toast, UI, mkCanvas, canvasTex, rr, MAT, box, VRS, saveVR, KEYS, RIG, SANS, goStation, scene, WORLD, audio, playClip, confetti, CNAME, me } from './core.js';
import { send, onNet, NET } from './net.js';
import { skyTex, skylineTex, waterTex, wallTex, railTex, lampTex, phoneTex, woodTex, awningTex, valanceTex, bannerTex, DUCK, DUCK_KINDS } from './duckart.js';
export { duckDoorPic } from './duckart.js';

const AX = 300, AZ = -300;
const A = area('duckhunt', AX, AZ, { r: 10, floorR: 10.6, bg: '#a9dcff', fog: [70, 150], floorCol: '#4d8f37', music: 'vo/music_hepcats.mp3', musMul: .35, noDogs: true });
const G = A.grp;
if (A.floor) { const i = PICK.indexOf(A.floor); if (i >= 0) PICK.splice(i, 1); } // shooting at the ground must never teleport you

// ---------------- the fairground: sky, hills, pond, reeds, hedge ----------------
const bm = (map, o = {}) => new THREE.MeshBasicMaterial(Object.assign({ map, fog: false }, o));
const sky = new THREE.Mesh(new THREE.SphereGeometry(68, 40, 20), bm(skyTex, { side: THREE.BackSide })); sky.position.y = 1.7; sky.rotation.y = 2.4; G.add(sky);
const hills = new THREE.Mesh(new THREE.CylinderGeometry(62, 62, 48.8, 64, 1, true), bm(skylineTex, { side: THREE.BackSide, transparent: true, depthWrite: false })); hills.position.y = 24.4 - .03; G.add(hills); // the London skyline ring
const water = new THREE.Mesh(new THREE.CircleGeometry(66, 48), bm(waterTex)); water.rotation.x = -Math.PI / 2; water.position.y = -.03; G.add(water);
function planeAt(parent, tex, w, h, x, y, z, ry = 0, opt = {}) { const m = new THREE.Mesh(new THREE.PlaneGeometry(w, h), new THREE.MeshLambertMaterial(Object.assign({ map: tex, transparent: true, alphaTest: .35, side: THREE.DoubleSide }, opt))); m.position.set(x, y, z); m.rotation.y = ry; parent.add(m); return m; }

const st = station('duckhunt', 'DUCK SHOOT', AX, AZ + 1.0, 0, 'duckhunt', { place: 'Rooms', noSign: true });
const T = st.grp;
st.desk = [new THREE.Vector3(0, 1.78, 1.45), new THREE.Vector3(0, 2.7, -6)];
// stone wall: a long curve that hides the launch spot; ducks rise from behind it
for (const [x, z, ry] of [[0, -3.8, 0], [-5.9, -2.9, .8], [5.9, -2.9, -.8], [-9.5, -.2, 1.35], [9.5, -.2, -1.35]]) { planeAt(T, wallTex, 9, 1.6, x, .72, z, ry); }
// black iron railings round the edge, with Victorian lamp posts and red phone boxes
for (let i = 0; i < 14; i++) { const a = -Math.PI / 2 + (i / 13 - .5) * 2.9, Rr = 9.7, px = Math.cos(a) * Rr, pz = Math.sin(a) * Rr - 1.0; planeAt(G, railTex, 2.3, 1.3, px, .65, pz, Math.atan2(-px, 2 - pz)); }
for (const a of [-1.15, -.55, .1, .75]) { const px = Math.cos(-Math.PI / 2 + a) * 9.3, pz = Math.sin(-Math.PI / 2 + a) * 9.3 - 1.0; planeAt(G, lampTex, .9, 3.6, px, 1.8, pz, Math.atan2(-px, 2 - pz)); }
for (const a of [-1.4, 1.0]) { const px = Math.cos(-Math.PI / 2 + a) * 9.0, pz = Math.sin(-Math.PI / 2 + a) * 9.0 - 1.0; planeAt(G, phoneTex, 1.1, 1.85, px, .93, pz, Math.atan2(-px, 2 - pz)); }

// ---------------- the booth: counter, awning, posts, bunting ----------------
const wood = new THREE.MeshLambertMaterial({ map: woodTex });
const dk = new THREE.MeshLambertMaterial({ color: '#4a2610' });
box(T, 3.4, .92, .62, wood, 0, .46, .22);               // counter body
box(T, 3.56, .07, .78, wood, 0, .96, .2);               // counter top
box(T, 3.6, .08, .1, MAT.gold, 0, 1.01, .6);            // brass front rail
box(T, 3.7, .06, .9, dk, 0, .03, .22);                  // base
for (const sx of [-1.78, 1.78]) { box(T, .12, 3.1, .12, wood, sx, 1.55, .5); box(T, .12, 3.1, .12, wood, sx, 1.55, -.5); }
const awn = new THREE.Mesh(new THREE.PlaneGeometry(4.2, 1.5), new THREE.MeshBasicMaterial({ map: awningTex, side: THREE.DoubleSide })); awn.position.set(0, 3.17, .97); awn.rotation.x = Math.PI / 2 - .26; T.add(awn); // front high edge at z 1.7, back lower at z -.4
const val = new THREE.Mesh(new THREE.PlaneGeometry(4.2, .52), new THREE.MeshBasicMaterial({ map: valanceTex, transparent: true, alphaTest: .3, side: THREE.DoubleSide })); val.position.set(0, 3.1, 1.7); T.add(val);
const sign = new THREE.Mesh(new THREE.PlaneGeometry(2.4, .6), bm(bannerTex, { side: THREE.DoubleSide })); sign.position.set(0, 3.95, 1.1); sign.rotation.x = -.3; T.add(sign);
for (const sx of [-1.4, 1.4]) box(T, .05, .6, .05, dk, sx, 3.6, 1.1);
// string lights along the valance
const bulbs = []; for (let i = 0; i < 17; i++) { const b = new THREE.Mesh(new THREE.SphereGeometry(.045, 10, 8), new THREE.MeshBasicMaterial({ color: ['#fff2b0', '#ff9a9a', '#9ad8ff', '#a8ffb0'][i % 4] })); b.position.set(-2.0 + i * .25, 2.84 - Math.abs(Math.sin(i * .9)) * .05, 1.74); T.add(b); bulbs.push(b); }
// bunting
{ const [fc, fg] = mkCanvas(64, 64); fg.fillStyle = '#fff'; fg.beginPath(); fg.moveTo(2, 2); fg.lineTo(62, 2); fg.lineTo(32, 62); fg.fill(); const flagT = canvasTex(fc);
  for (let row = 0; row < 2; row++) for (let i = 0; i < 18; i++) { const u = i / 17, m = new THREE.Mesh(new THREE.PlaneGeometry(.17, .19), new THREE.MeshBasicMaterial({ color: ['#e63946', '#ffd23f', '#2a9d8f', '#4361ee', '#ff7a00'][(i + row) % 5], side: THREE.DoubleSide, alphaTest: .5, map: flagT })); m.position.set(-1.78 + u * 3.56, 3.04 - Math.sin(u * Math.PI) * .14, row ? -.5 : .5); T.add(m); } }
// a shelf of prize toy ducks and Freak Chips at the side
{ const sh = new THREE.Group(); sh.position.set(2.7, 0, .1); sh.rotation.y = -.5; T.add(sh); box(sh, .9, .05, .35, wood, 0, 1.0, 0); box(sh, .9, .05, .35, wood, 0, 1.55, 0); box(sh, .05, 1.6, .05, wood, -.44, .8, 0); box(sh, .05, 1.6, .05, wood, .44, .8, 0);
  for (let i = 0; i < 5; i++) for (const y of [1.03, 1.58]) { const d = new THREE.Group(); d.position.set(-.34 + i * .17, y + .06, 0); sh.add(d); const col = ['#ffd23f', '#ff7a00', '#ffe27a', '#f5c518', '#ffcf40'][i];
    const body = new THREE.Mesh(new THREE.SphereGeometry(.065, 12, 10), new THREE.MeshPhongMaterial({ color: col })); body.scale.set(1.2, .9, 1); d.add(body); const head = new THREE.Mesh(new THREE.SphereGeometry(.04, 10, 8), new THREE.MeshPhongMaterial({ color: col })); head.position.set(.06, .07, 0); d.add(head);
    const beak = new THREE.Mesh(new THREE.ConeGeometry(.015, .04, 8), new THREE.MeshPhongMaterial({ color: '#ff6a00' })); beak.rotation.z = -Math.PI / 2; beak.position.set(.105, .07, 0); d.add(beak); } }

door(G, '◀ CASINO', 'neon', 0, 5.6, Math.PI, () => goStation('back_duckhunt'), { glow: '#ffd54a' });

// ---------------- score panel (on the counter) ----------------
const D = { on: false, ph: 'idle', t: 0, round: 1, score: 0, hits: 0, tally: [], wave: 0, per: 1, shots: 4, need: 6, ducks: [], banner: '', best: VRS.duckBest || 0, lastFire: -9, startedAt: -9, waveHits: 0, speedMul: 1, flash: 0, combo: 0,
  mirror: false, peers: {}, lastPeer: -9, shots0: 4, slow: 0, sid: 0, goldHr: false, flock: false, waveWho: {}, benT: -1, idc: 0, snapT: 0, lastSnap: 0, streak: 0, bestStreak: 0, sShots: 0, sHits: 0 };
// ---- co-op helpers: popups go to everyone, the host owns the ducks, guests mirror them ----
function P(txt, x, y, z, a, b, col) { pop(T, txt, x, y, z, a, b, col); if (NET.on && NET.host && !D.mirror) send({ t: 'dk_pop', a: [txt, x, y, z, a, b, col] }); }
const peerCount = () => Object.keys(D.peers).length;
const nameOf = who => { if (who === 'me') return CNAME[me()] || 'You'; const c = NET.names[who]; return CNAME[c] || c || 'Friend'; };
function allOut() { if (D.shots > 0) return false; for (const k in D.peers) if (D.peers[k] > 0) return false; return true; }
const [hc, hg] = mkCanvas(1536, 384), hudT = canvasTex(hc);
const hud = new THREE.Mesh(new THREE.PlaneGeometry(1.9, 1.9 * 384 / 1536), new THREE.MeshBasicMaterial({ map: hudT })); hud.position.set(0, 1.05, .08); hud.rotation.x = -1.08; T.add(hud);
let hudSig = '';
function drawHUD() {
  const sig = [D.score, D.round, D.shots, D.shots0, D.tally.join(''), D.on, D.ph, D.best, D.banner, D.streak].join('|'); if (sig === hudSig) return; hudSig = sig; const g = hg, W = 1536, H = 384;
  g.clearRect(0, 0, W, H); g.fillStyle = '#17090d'; rr(g, 0, 0, W, H, 40); g.fill(); g.lineWidth = 10; g.strokeStyle = '#d9a93e'; rr(g, 8, 8, W - 16, H - 16, 34); g.stroke();
  g.textBaseline = 'middle'; g.textAlign = 'left'; g.fillStyle = '#ffd54a'; g.font = `900 44px ${SANS}`; g.fillText('SCORE', 50, 66); g.fillStyle = '#fff'; g.font = `900 112px ${SANS}`; g.fillText(String(D.score).padStart(6, '0'), 46, 168);
  g.fillStyle = '#ffd54a'; g.font = `800 38px ${SANS}`; g.fillText('BEST ' + String(D.best).padStart(6, '0'), 50, 252); g.fillStyle = '#ffe9a8'; g.font = `800 36px ${SANS}`; g.fillText(D.on ? 'ROUND ' + D.round : 'SOOKE FAIR', 50, 318);
  // duck tracker: ten little badges
  for (let i = 0; i < 10; i++) { const x = 620 + i * 88, cur = D.on && D.ph === 'fly' && i >= D.wave * D.per && i < (D.wave + 1) * D.per, v = D.tally[i] || 0; g.beginPath(); g.arc(x, 150, 34, 0, 7); g.fillStyle = v === 1 ? '#e63946' : v === 2 ? '#555' : '#f4f4f4'; g.fill(); g.lineWidth = cur ? 8 : 4; g.strokeStyle = cur ? '#ffd54a' : '#222'; g.stroke();
    g.font = '36px system-ui'; g.textAlign = 'center'; g.fillStyle = '#000'; g.fillText('🦆', x, 154); }
  g.textAlign = 'center'; g.fillStyle = '#ffe9a8'; g.font = `800 34px ${SANS}`; g.fillText(D.on ? `HIT ${D.need} OF 10 TO ADVANCE` : 'POINT. PULL THE TRIGGER. 3 SHOTS A WAVE.', 1060, 250);
  // shots
  g.textAlign = 'left'; g.fillStyle = '#ffd54a'; g.font = `900 44px ${SANS}`; g.fillText('SHOTS LEFT', 1250, 66); { const n = Math.max(D.shots0, D.shots, 4), w = Math.min(54, (250 - (n - 1) * 8) / n), step = w + 8; g.fillStyle = D.shots > 0 ? '#ffd54a' : '#ff6a5a'; g.font = `900 84px ${SANS}`; g.textAlign = 'right'; g.fillText(String(D.shots), 1500, 70); g.textAlign = 'left'; for (let i = 0; i < n; i++) { g.beginPath(); g.roundRect ? g.roundRect(1250 + i * step, 104, w, 120, 12) : g.rect(1250 + i * step, 104, w, 120); g.fillStyle = i < D.shots ? '#ffcf3a' : '#3a2a1a'; g.fill(); g.lineWidth = 5; g.strokeStyle = '#d9a93e'; g.stroke(); } }
  g.fillStyle = '#fff'; g.font = `700 30px ${SANS}`; g.textAlign = 'center'; g.fillText(D.on ? (D.ph === 'over' ? 'GAME OVER' : '') : 'PRESS START', 1342, 316);
  if (D.on && D.streak >= 2) { g.fillStyle = '#ff9a3a'; g.font = `900 42px ${SANS}`; g.fillText('STREAK ' + D.streak + (streakMul() > 1 ? '  x' + streakMul() : ''), 1060, 312); }
  hudT.needsUpdate = true; }
// START button on the counter
const [bc, bg] = mkCanvas(512, 256), btT = canvasTex(bc); let btSig = '';
const btn = new THREE.Mesh(new THREE.PlaneGeometry(.62, .31), new THREE.MeshBasicMaterial({ map: btT, transparent: true })); btn.position.set(1.18, 1.0, .28); btn.rotation.x = -1.25; T.add(btn); PICK.push(btn);
function drawBtn(hover) { const label = D.on ? 'PLAYING' : (D.ph === 'over' || D.score ? 'PLAY AGAIN' : 'START'), sig = label + hover; if (sig === btSig) return; btSig = sig; const g = bg; g.clearRect(0, 0, 512, 256); g.fillStyle = D.on ? '#5a1a1a' : hover ? '#ff5a3c' : '#e5322d'; rr(g, 6, 6, 500, 244, 50); g.fill(); g.lineWidth = 12; g.strokeStyle = '#ffd54a'; rr(g, 10, 10, 492, 236, 46); g.stroke();
  g.fillStyle = '#fff'; g.textAlign = 'center'; g.textBaseline = 'middle'; g.font = `900 ${label.length > 7 ? 74 : 104}px ${SANS}`; g.fillText(label, 256, 134); btT.needsUpdate = true; }
btn.userData.click = () => { if (D.on) return; if (NET.on && !NET.host) { send({ t: 'dk_ask' }); toast('Asked the host to start the duck shoot...', 3); return; } startGame(); }; btn.userData.hover = h => { drawBtn(!!h); btn.scale.setScalar(h ? 1.06 : 1); };

// ---------------- sound (all made here) ----------------
const out = () => { const ac = audio(); return ac; };
function tone(f, d, type = 'sine', gain = .2, when = 0, slide = 0) { const ac = out(); if (!ac) return; const t = ac.currentTime + when, o = ac.createOscillator(), g = ac.createGain(); o.type = type; o.frequency.setValueAtTime(f, t); if (slide) o.frequency.exponentialRampToValueAtTime(Math.max(30, f + slide), t + d);
  g.gain.setValueAtTime(gain, t); g.gain.exponentialRampToValueAtTime(.0001, t + d); o.connect(g); g.connect(ac.destination); o.start(t); o.stop(t + d + .02); }
function noise(d, gain = .2, when = 0, hp = 800, lp = 0) { const ac = out(); if (!ac) return; const t = ac.currentTime + when, n = Math.floor(ac.sampleRate * d), b = ac.createBuffer(1, n, ac.sampleRate), a = b.getChannelData(0); for (let i = 0; i < n; i++) a[i] = (Math.random() * 2 - 1) * Math.pow(1 - i / n, 2);
  const s = ac.createBufferSource(); s.buffer = b; const f = ac.createBiquadFilter(); f.type = 'highpass'; f.frequency.value = hp; s.connect(f); let node = f; if (lp) { const l = ac.createBiquadFilter(); l.type = 'lowpass'; l.frequency.value = lp; node.connect(l); node = l; } const g = ac.createGain(); g.gain.value = gain; node.connect(g); g.connect(ac.destination); s.start(t); }
const SND = {
  shot() { tone(2600, .012, 'square', .09); noise(.05, .75, .004, 1200); noise(.55, .3, .008, 100, 1900); tone(190, .22, 'sine', .7, .004, -140); tone(62, .34, 'sine', .5, .004, -20); noise(.9, .07, .1, 200, 700); // the shot
    noise(.35, .14, .3, 160, 1300); tone(110, .3, 'sine', .08, .3, -50); // slap-back echo off the hills
    tone(520, .03, 'square', .05, .2); tone(340, .04, 'square', .05, .24); },
  dry() { tone(1900, .02, 'square', .12); tone(800, .04, 'square', .09, .03); noise(.02, .12, 0, 3000); },
  mark() { tone(1900, .05, 'square', .09); tone(2600, .08, 'sine', .1, .04); },
  rack() { noise(.03, .12, 0, 2500); tone(420, .05, 'square', .05, .02); noise(.03, .12, .11, 2200); tone(300, .06, 'square', .05, .13); },
  hit() { noise(.12, .3, 0, 600, 3000); tone(260, .18, 'triangle', .22, 0, -140); sfx('quack', .8); },
  fall() { tone(1000, .9, 'sine', .07, .1, -800); },
  thud() { noise(.15, .25, 0, 60, 400); tone(90, .15, 'sine', .3, 0, -40); },
  laugh() { for (let i = 0; i < 6; i++) { tone(520 + (i % 2) * 90, .09, 'square', .09, i * .11, -40); } },
  yip() { tone(900, .12, 'triangle', .18, 0, 500); },
  clear() { [523, 659, 784, 1047, 1319].forEach((f, i) => tone(f, .22, 'triangle', .16, i * .1)); },
  perfect() { [523, 659, 784, 1047, 784, 1047, 1319, 1568].forEach((f, i) => tone(f, .2, 'triangle', .17, i * .09)); },
  over() { [392, 330, 262, 196].forEach((f, i) => tone(f, .32, 'sawtooth', .1, i * .26, -20)); },
  bell() { [329.6, 246.9, 277.2, 185].forEach((f, i) => tone(f, 1.4, 'sine', .2, i * .5)); tone(92, 2.4, 'sine', .25); },
  streak() { [784, 988, 1175, 1568].forEach((f, i) => tone(f, .14, 'triangle', .14, i * .06)); },
  gold() { [1568, 1975, 2349, 3136].forEach((f, i) => tone(f, .12, 'sine', .12, i * .06)); },
};

// ---------------- bonus balloon: a striped hot-air balloon drifts across the sky, pop it for chips ----------------
const BAL = { on: false, t: 0, x: 0, y: 5, dir: 1, m: new THREE.Group() };
{ const [bc2, bg2] = mkCanvas(256, 128); const cols = ['#ff6fae', '#fff2b8', '#7fd6ff', '#fff2b8']; for (let i = 0; i < 8; i++) { bg2.fillStyle = cols[i % 4]; bg2.fillRect(i * 32, 0, 32, 128); } bg2.fillStyle = 'rgba(255,255,255,.18)'; bg2.fillRect(0, 0, 256, 40);
  const env = new THREE.Mesh(new THREE.SphereGeometry(.95, 22, 16), new THREE.MeshBasicMaterial({ map: canvasTex(bc2) })); env.scale.y = 1.18; env.position.y = 0;
  const basket = new THREE.Mesh(new THREE.BoxGeometry(.36, .26, .36), new THREE.MeshLambertMaterial({ color: '#8a5a2b' })); basket.position.y = -1.6;
  for (const sx of [-1, 1]) { const rope = new THREE.Mesh(new THREE.CylinderGeometry(.012, .012, .8, 5), new THREE.MeshBasicMaterial({ color: '#3a2a14' })); rope.position.set(sx * .14, -1.2, 0); rope.rotation.z = sx * .22; BAL.m.add(rope); }
  const [bc3, bg3] = mkCanvas(128, 128); [[64, '#d8202f'], [50, '#ffffff'], [36, '#d8202f'], [22, '#ffffff'], [10, '#ffd23a']].forEach(([r, c]) => { bg3.fillStyle = c; bg3.beginPath(); bg3.arc(64, 64, r, 0, 7); bg3.fill(); }); // a bullseye to aim at
  const star = new THREE.Mesh(new THREE.CircleGeometry(.5, 40), new THREE.MeshBasicMaterial({ map: canvasTex(bc3), transparent: true, side: THREE.DoubleSide })); star.position.set(0, .1, .97);
  BAL.m.add(env, basket, star); BAL.m.visible = false; T.add(BAL.m); }
function balloonStart() { if (BAL.on) return; BAL.on = true; BAL.t = 0; BAL.dir = Math.random() < .5 ? 1 : -1; BAL.x = -BAL.dir * 9; BAL.y = rnd(4.3, 5.4); BAL.m.visible = true; BAL.m.position.set(BAL.x, BAL.y, -8.8); P('BONUS BALLOON!', 0, 4.6, -7, 3.2, 1.5, '#ffb3d9'); SND.gold(); }
// Shark pops up behind the wall now and then and goes "M u" (Ryan's own Shark Bark recording). Shoot him for a bonus.
const SHK = { s: standee(T, 'shark', 1.5, 0, -3.35, { face: false }), ph: 'hidden', t: 0, wait: -1 }; SHK.s.grp.visible = false; SHK.s.alive = false;
function sharkUp() { if (SHK.ph !== 'hidden') return; SHK.s.grp.position.x = rnd(-3.2, 3.2) * (Math.random() < .5 ? 1 : -1) * .9; SHK.s.grp.position.y = -1.6; SHK.s.grp.visible = true; SHK.ph = 'up'; SHK.t = 0; playClip('shark_bark', .9); }
function sharkShot() { if (SHK.ph === 'hidden' || SHK.ph === 'down') return; SHK.ph = 'down'; SHK.t = 0; D.score += 500; addChips(10); SND.gold(); playClip('shark_bark', 1); P('M ũ!  +500', SHK.s.grp.position.x, 1.8, -3, 2.6, 1.3, '#9ad8ff'); }
function balloonPop(bull) { if (!BAL.on) return; const p = BAL.m.position.clone(); BAL.on = false; BAL.m.visible = false; D.score += bull ? 5000 : 2000; addChips(bull ? 80 : 40); SND.gold(); SND.clear(); confetti(T.localToWorld(p.clone()), 110); P(bull ? 'BULLSEYE!  +5000  ·  +80 chips' : 'BALLOON!  +2000  ·  +40 chips', p.x, p.y + 1.2, p.z + 1.4, 3.4, 1.5, '#ffb3d9'); for (const H of HANDS) pulse(H, .8, 120); drawHUD(); }

// ---------------- ducks, feathers, Garry ----------------
const PTS = { mallard: 500, redhead: 800, blue: 1000, pearly: 1200, punk: 900, robin: 1500, gold: 3000 };
const duckGeo = new THREE.PlaneGeometry(1.3, 1.3);
function makeDuck(kind) { const mat = new THREE.MeshBasicMaterial({ map: DUCK[kind][0], transparent: true, alphaTest: .4, side: THREE.DoubleSide }); const m = new THREE.Mesh(duckGeo, mat); m.renderOrder = 3; m.visible = false; T.add(m); return { m, mat, kind }; }
const POOL = {}; for (const k of DUCK_KINDS) POOL[k] = [makeDuck(k), makeDuck(k), makeDuck(k)];
const FEATH = []; { const fm = c => new THREE.MeshBasicMaterial({ color: c, side: THREE.DoubleSide, transparent: true }); for (let i = 0; i < 40; i++) { const m = new THREE.Mesh(new THREE.PlaneGeometry(.08, .03), fm('#fff')); m.visible = false; T.add(m); FEATH.push({ m, v: new THREE.Vector3(), life: 0, spin: 0 }); } }
let fi = 0;
function feathers(p, kind) { const cols = { mallard: ['#fff', '#8a8a82', '#1f8a45'], redhead: ['#fff', '#b23a1f', '#8f8f8a'], blue: ['#fff', '#3d4f86', '#9fb4ff'], robin: ['#fff', '#2f7a35', '#d8202f'], gold: ['#fff7c0', '#ffd447', '#ffffff'], pearly: ['#fff', '#f6f2e8', '#6b4a2a'], punk: ['#ff4aa0', '#26262c', '#c8ccd6'] }[kind];
  for (let k = 0; k < 14; k++) { const f = FEATH[fi++ % FEATH.length]; f.m.material.color.set(pick(cols)); f.m.position.copy(p); f.v.set(rnd(-2, 2), rnd(.2, 2.6), rnd(-1, 1)); f.life = rnd(.9, 1.6); f.spin = rnd(-9, 9); f.m.visible = true; f.m.material.opacity = 1; } }
// the two retrievers: Garry and Mezzi pop up from behind the hedge. Doubles: one each. Singles: they take turns. Misses: both laugh.
const mkDog = (img, h, name) => { const s = standee(T, img, h, 0, -3.35, { face: false }); s.grp.visible = false; s.grp.position.y = -1.0; s.alive = false;
  const held = new THREE.Mesh(duckGeo, new THREE.MeshBasicMaterial({ map: DUCK.mallard[3], transparent: true, alphaTest: .4, side: THREE.DoubleSide })); held.scale.setScalar(.62); held.visible = false; s.grp.add(held); return { s, held, name, on: false }; };
const PUPS = [mkDog('garry', 1.0, 'Garry'), mkDog('mezzi', 1.05, 'Mezzi')];
const dog = { ph: 'hidden', t: 0, x: 0, laugh: false, n: 0, next: 0 };
function dogPop(x, hitKinds) { dog.ph = 'up'; dog.t = 0; dog.x = clamp(x, -4, 4); dog.laugh = !hitKinds.length; dog.n = hitKinds.length;
  const who = dog.laugh || hitKinds.length > 1 ? [0, 1] : [dog.next]; if (!dog.laugh && hitKinds.length === 1) dog.next = 1 - dog.next;
  PUPS.forEach((p, k) => { p.on = who.includes(k); p.s.grp.visible = p.on; if (!p.on) return; const dx = who.length === 2 ? (k ? .75 : -.75) : 0; p.s.grp.position.set(clamp(dog.x + dx, -4.6, 4.6), -1.0, -3.35 + k * .02);
    const kind = hitKinds.length > 1 ? hitKinds[k] : hitKinds[0]; p.held.visible = !dog.laugh && !!kind; if (p.held.visible) { p.held.material.map = DUCK[kind][3]; p.held.position.set(k ? -.34 : .34, 1.0, .06); p.held.scale.x = k ? -.62 : .62; } });
  const who1 = PUPS[who[0]].name;
  if (dog.laugh) { SND.laugh(); setTimeout(() => playClip('bark' + (1 + Math.floor(Math.random() * 3)), .6), 250); setTimeout(() => playClip('bark' + (1 + Math.floor(Math.random() * 3)), .5), 520); say('duck_laugh' + Math.floor(Math.random() * 3), pick(['Garry', 'Mezzi']), pick(['Ha ha ha! You missed!', 'Better luck next one!', 'Even I could not miss that one!']), { now: true }); }
  else { SND.yip(); say('duck_fetch', who1, pick(['Got it! Got it!', 'Fetched!', 'Ay up me duck, good shot!', 'Good shot!']), { now: true }); } }

// ---------------- the Freak Zapper (gun model) ----------------
const GUN = new THREE.Group(); GUN.visible = false; scene.add(GUN);
const gun = new THREE.Group(); GUN.add(gun); // gun: the visible model; GUN: where the hand is
{ const orange = new THREE.MeshPhongMaterial({ color: '#ff6a1a', shininess: 80, specular: '#ffd0a0' }), steel = new THREE.MeshPhongMaterial({ color: '#b7bcc7', shininess: 120, specular: '#fff' }), black = new THREE.MeshPhongMaterial({ color: '#26282e', shininess: 40 });
  const grip = new THREE.Mesh(new THREE.BoxGeometry(.034, .105, .05), black); grip.position.set(0, -.045, .02); grip.rotation.x = -.18; gun.add(grip);
  const body = new THREE.Mesh(new THREE.BoxGeometry(.04, .052, .17), orange); body.position.set(0, .018, -.05); gun.add(body);
  const top = new THREE.Mesh(new THREE.BoxGeometry(.03, .016, .12), black); top.position.set(0, .05, -.06); gun.add(top);
  const barrel = new THREE.Mesh(new THREE.CylinderGeometry(.012, .012, .17, 14), steel); barrel.rotation.x = Math.PI / 2; barrel.position.set(0, .024, -.2); gun.add(barrel);
  const tip = new THREE.Mesh(new THREE.CylinderGeometry(.015, .015, .028, 14), orange); tip.rotation.x = Math.PI / 2; tip.position.set(0, .024, -.294); gun.add(tip);
  const sightF = new THREE.Mesh(new THREE.BoxGeometry(.006, .014, .008), new THREE.MeshBasicMaterial({ color: '#ff3b3b' })); sightF.position.set(0, .064, -.27); gun.add(sightF);
  for (const sx of [-.011, .011]) { const sr = new THREE.Mesh(new THREE.BoxGeometry(.006, .014, .008), black); sr.position.set(sx, .064, -.02); gun.add(sr); }
  const trig = new THREE.Mesh(new THREE.BoxGeometry(.008, .028, .01), steel); trig.position.set(0, -.012, -.01); trig.rotation.x = .3; trig.name = 'trig'; gun.add(trig); gun.userData.trig = trig;
  const guard = new THREE.Mesh(new THREE.TorusGeometry(.018, .003, 6, 14, Math.PI), black); guard.rotation.set(0, Math.PI / 2, 0); guard.position.set(0, -.012, -.02); gun.add(guard);
  gun.userData.leds = [-.018, -.006, .006, .018].map((z, i) => { const l = new THREE.Mesh(new THREE.BoxGeometry(.006, .006, .008), new THREE.MeshBasicMaterial({ color: '#ffd23a' })); l.position.set(.021, .034, -.1 + z * 1.6); gun.add(l); return l; });
  const fl = new THREE.Group(); fl.position.set(0, .024, -.31); fl.visible = false; fl.scale.setScalar(1.5); gun.add(fl); gun.userData.flash = fl;
  const fmat = new THREE.MeshBasicMaterial({ color: '#ffd27a', transparent: true, blending: THREE.AdditiveBlending, depthWrite: false, side: THREE.DoubleSide, fog: false });
  for (let i = 0; i < 2; i++) { const p = new THREE.Mesh(new THREE.PlaneGeometry(.2, .2), fmat); p.rotation.z = i * Math.PI / 2 + .4; fl.add(p); }
  const core = new THREE.Mesh(new THREE.SphereGeometry(.03, 10, 8), new THREE.MeshBasicMaterial({ color: '#fff', transparent: true, blending: THREE.AdditiveBlending, depthWrite: false })); fl.add(core); }
const tracer = new THREE.Line(new THREE.BufferGeometry().setFromPoints([new THREE.Vector3(), new THREE.Vector3(0, 0, -1)]), new THREE.LineBasicMaterial({ color: '#fff0b0', transparent: true, opacity: 0, blending: THREE.AdditiveBlending, depthWrite: false })); tracer.frustumCulled = false; scene.add(tracer);
const spark = new THREE.Mesh(new THREE.RingGeometry(.05, .09, 20), new THREE.MeshBasicMaterial({ color: '#ffe9a0', transparent: true, opacity: 0, side: THREE.DoubleSide, depthTest: false, fog: false })); spark.renderOrder = 9; scene.add(spark);
const dot = new THREE.Mesh(new THREE.CircleGeometry(.5, 20), new THREE.MeshBasicMaterial({ color: '#ff3030', transparent: true, opacity: .75, depthTest: false, fog: false })); dot.renderOrder = 10; dot.visible = false; scene.add(dot);

// ---------------- aiming and firing ----------------
const mouse = new THREE.Vector2(.0, .25), caster = new THREE.Raycaster();
renderer.domElement.addEventListener('pointermove', e => { const r = renderer.domElement.getBoundingClientRect(); mouse.set((e.clientX - r.left) / r.width * 2 - 1, -(e.clientY - r.top) / r.height * 2 + 1); });
renderer.domElement.addEventListener('pointerdown', e => { if (e.button !== 0 || renderer.xr.isPresenting || RIG.at !== 'duckhunt') return; const r = renderer.domElement.getBoundingClientRect(); mouse.set((e.clientX - r.left) / r.width * 2 - 1, -(e.clientY - r.top) / r.height * 2 + 1); pull(null); });
KEYS.push(e => { if (RIG.at === 'duckhunt' && e.code === 'Space' && !renderer.xr.isPresenting) { e.preventDefault(); pull(null); } });
let gunHand = null, lastPullAt = 0;
const trigDown = H => { if (RIG.at !== 'duckhunt') return; const n = performance.now(); if (n - lastPullAt < 70) return; lastPullAt = n; if (D.on || gunHand === null || !gunHand.src) gunHand = H; pull(H); };
for (const H of HANDS) { H.ctl.addEventListener('selectstart', () => trigDown(H)); H.dtrig = false; } // 'select' also comes from a pinch with tracked hands
const aim = new THREE.Vector3(0, 0, -1), muzzleW = new THREE.Vector3(), _q = new THREE.Quaternion(), _q2 = new THREE.Quaternion(), _v = new THREE.Vector3(), _v2 = new THREE.Vector3(), _o = new THREE.Vector3(), _d = new THREE.Vector3();
let recoil = 0, recoilV = 0, flashT = 0, tracerT = 0, sparkT = 0, twoHand = false, trigT = 0;
function rayFor() { // origin + direction used to hit-test (VR: out of the barrel; flat screen: through the crosshair)
  if (renderer.xr.isPresenting) { _o.copy(muzzleW); _d.copy(aim); } else { caster.setFromCamera(mouse, camera); _o.copy(caster.ray.origin); _d.copy(caster.ray.direction); } return [_o, _d]; }
const kick = (H, big) => { // recoil felt in the controller: a hard snap, then a decaying thump
  if (!H) return; pulse(H, 1, 40); [[.8, 35, 45], [.55, 35, 95], [.35, 40, 150], [.18, 50, 210]].forEach(([a, ms, at]) => setTimeout(() => pulse(H, a * (big ? 1 : .7), ms), at)); };
function pull(H) { // the trigger was pulled: always answer with sound, a kick and a visible shot
  const now = performance.now() / 1000, playing = D.on && D.ph === 'fly', hh = H || gunHand;
  if (now - D.lastFire < .13) return;
  if (playing && D.shots <= 0) { D.lastFire = now; trigT = .1; recoilV = 1.4; SND.dry(); if (hh) pulse(hh, .45, 22); return; } // out of shots: a dry click
  if (playing && now - D.startedAt < .3) return;
  D.lastFire = now; bang(hh, playing); }
function bang(hh, playing) {
  if (NET.on && D.on) send({ t: 'dk_shot', n: playing ? D.shots - 1 : null });
  if (playing) { D.shots--; D.sShots++; drawHUD(); gun.userData.leds.forEach((l, i) => { l.material.color.set(i < D.shots ? '#ffd23a' : '#3a2a14'); }); }
  recoilV = 8; flashT = .07; tracerT = .09; trigT = .12; SND.shot(); smoke(); screenFlash();
  if (hh) { kick(hh, true); if (twoHand) for (const o of HANDS) if (o !== hh) kick(o, false); }
  const [o, d] = rayFor(); let best = null, bt = 1e9, bestMiss = 1; const r0 = renderer.xr.isPresenting ? .55 : .5;
  if (playing) for (const dk of D.ducks) { if (dk.state !== 'fly' && dk.state !== 'away') continue; dk.m.getWorldPosition(_v); if (dk.m.position.y < 1.35) continue; _v2.subVectors(_v, o); const t = _v2.dot(d); if (t < 0) continue; const miss = _v2.addScaledVector(d, -t).length(); if (miss < r0 && t < bt) { bt = t; best = dk; bestMiss = miss; } }
  let shkHit = false; if (playing && (SHK.ph === 'up' || SHK.ph === 'stay')) { SHK.s.grp.getWorldPosition(_v); _v.y += SHK.s.grp.parent.getWorldScale(_v2).y * .7; _v2.subVectors(_v, o); const t = _v2.dot(d); if (t > 0 && t < bt && _v2.addScaledVector(d, -t).length() < .6) { shkHit = true; best = null; bt = t; } }
  let balHit = false, balBull = false; if (playing && BAL.on) { BAL.m.getWorldPosition(_v); _v2.subVectors(_v, o); const t = _v2.dot(d); if (t > 0 && t < bt && _v2.addScaledVector(d, -t).length() < 1.0) { balHit = true; best = null; bt = t; BAL.m.localToWorld(_v.set(0, .1, .97)); _v2.subVectors(_v, o); balBull = _v2.addScaledVector(d, -_v2.dot(d)).length() < .3; } } // anywhere on the balloon pops it; the bullseye pays more
  const far = bt < 1e8 ? bt : 22; _v.copy(o).addScaledVector(d, far); tracer.userData.to = _v.clone(); sparkAt(_v, !!best);
  if (shkHit) sharkShot(); else if (balHit) balloonPop(balBull); else if (best) { D.sHits++; if (D.mirror) send({ t: 'dk_hit', id: best.id }); else hitDuck(best, 'me', { bull: bestMiss < r0 * .4, clutch: playing && D.shots === 0 && !D.flock }); }
  else if (playing && !D.mirror && D.streak > 0) { if (D.streak >= 4) P('STREAK LOST', 0, 3.4, -7, 2.6, 1.3, '#ff8a8a'); D.streak = 0; drawHUD(); } }
// gunsmoke and a flash of light on a flat screen
const SMOKE = []; { const [sc, sg] = mkCanvas(64, 64), gr = sg.createRadialGradient(32, 32, 2, 32, 32, 30); gr.addColorStop(0, 'rgba(235,235,235,.85)'); gr.addColorStop(1, 'rgba(235,235,235,0)'); sg.fillStyle = gr; sg.fillRect(0, 0, 64, 64); const st2 = canvasTex(sc);
  for (let i = 0; i < 8; i++) { const m = new THREE.Mesh(new THREE.PlaneGeometry(1, 1), new THREE.MeshBasicMaterial({ map: st2, transparent: true, depthWrite: false, opacity: 0, fog: false })); m.visible = false; scene.add(m); SMOKE.push({ m, life: 0, v: new THREE.Vector3(), s: 0 }); } }
let smi = 0; function smoke() { for (let k = 0; k < 3; k++) { const p = SMOKE[smi++ % SMOKE.length]; p.m.position.copy(muzzleW).addScaledVector(aim, .03 * k); p.v.set(rnd(-.05, .05), rnd(.12, .22), rnd(-.05, .05)).addScaledVector(aim, rnd(.05, .3)); p.s = rnd(.05, .09); p.life = rnd(.7, 1.1); p.m.visible = true; } }
const flashEl = document.createElement('div'); Object.assign(flashEl.style, { position: 'fixed', inset: '0', pointerEvents: 'none', zIndex: 3, opacity: 0, background: 'radial-gradient(ellipse at 60% 80%, rgba(255,210,120,.55), rgba(255,160,60,0) 60%)', transition: 'opacity .25s ease-out' }); document.body.appendChild(flashEl);
function screenFlash() { if (renderer.xr.isPresenting) return; flashEl.style.transition = 'none'; flashEl.style.opacity = '1'; requestAnimationFrame(() => requestAnimationFrame(() => { flashEl.style.transition = 'opacity .22s ease-out'; flashEl.style.opacity = '0'; })); }
function sparkAt(p, hit) { spark.position.copy(p); spark.scale.setScalar(Math.max(.5, p.distanceTo(camW) * .22)); spark.material.color.set(hit ? '#ff5a3c' : '#ffe9a0'); spark.userData.hit = hit; sparkT = hit ? .16 : .22; }
const streakMul = () => Math.min(3, 1 + Math.floor(D.streak / 4) * .5);
function hitDuck(dk, who = 'me', o = {}) {
  dk.state = 'hit'; dk.t = 0; dk.mat.map = DUCK[dk.kind][3]; D.streak++; D.bestStreak = Math.max(D.bestStreak, D.streak); const mul = streakMul(), pts = Math.round(PTS[dk.kind] * (D.goldHr ? 2 : 1) * mul * (o.bull ? 1.25 : 1)) + (o.clutch ? 300 : 0), ex = (o.bull ? 'BULLSEYE! ' : '') + (o.clutch ? 'CLUTCH! ' : '') + (mul > 1 ? 'x' + mul + ' ' : ''); D.score += pts;
  if (D.streak % 4 === 0) { SND.streak(); P('STREAK ' + D.streak + '!  x' + streakMul() + ' POINTS', 0, 3.4, -7, 3.2, 1.5, '#ff9a3a'); } D.hits++; D.waveHits++; D.waveWho[who] = 1; if (dk.idx < 10) D.tally[dk.idx] = 1; const tg = peerCount() ? nameOf(who) + '  ' : '';
  SND.hit(); SND.mark(); if (dk.kind === 'gold') SND.gold(); feathers(dk.m.position, dk.kind); if (dk.kind === 'robin' && !dk.said) { dk.said = 1; say('duck_robin', 'Garry', 'Robin Hood duck! Pride of Nottingham, and that one is for Leanne!', { now: true }); }
  P(tg + ex + (dk.kind === 'gold' ? 'AY UP ME DUCK! +' : dk.kind === 'robin' ? 'NOTTINGHAM! +' : '+') + pts, dk.m.position.x, dk.m.position.y + .55, dk.m.position.z, 1.3, 1.3, dk.kind === 'gold' ? '#ffe45c' : dk.kind === 'robin' ? '#9affb5' : '#fff');
  for (const H of HANDS) { pulse(H, .9, 50); setTimeout(() => pulse(H, .5, 40), 70); } drawHUD(); }

// ---------------- the game ----------------
function perWave() { return D.round >= 5 ? 2 : 1; }
function startGame() { audio(); if (NET.on && NET.host) send({ t: 'dk_start' }); Object.assign(D, { on: true, mirror: false, waveWho: {}, goldHr: false, slow: 0, round: 1, score: 0, streak: 0, bestStreak: 0, sShots: 0, sHits: 0, startedAt: performance.now() / 1000 }); sfx('click'); startRound(); say('duck_start', 'Garry', pick(["Ay up me duck! Let's go, the ducks are out!", "Ay up! Ducks are out, me duck!"]), { now: true }); UI.dirty = true; drawBtn(false); }
function startRound() { D.tally = Array(10).fill(0); D.wave = 0; D.hits = 0; D.per = Math.max(perWave(), peerCount() ? 2 : 1); D.need = Math.min(8, 5 + Math.floor((D.round + 1) / 2)); D.speedMul = Math.min(1.7, 1 + (D.round - 1) * .06); D.ph = 'banner'; D.t = 2.4; D.banner = 'ROUND ' + D.round; hideDucks();
  P('ROUND ' + D.round, 0, 4.2, -7, 3.6, 2.2, '#ffe45c'); SND.rack(); drawHUD(); }
function hideDucks() { SHK.ph = 'hidden'; SHK.s.grp.visible = false; SHK.wait = -1; for (const dk of D.ducks) dk.m.visible = false; D.ducks = []; BAL.on = false; BAL.m.visible = false; }
function spawnWave() { hideDucks(); D.waveHits = 0; D.waveWho = {}; D.sid++; D.goldHr = false; D.flock = false; D.slow = 0; D.benT = -1; D.ph = 'fly'; D.t = 0; D.startedAt = performance.now() / 1000; SND.rack(); if (!D.mirror && D.round >= 2 && Math.random() < .17) balloonStart(); gun.userData.leds.forEach(l => l.material.color.set('#ffd23a'));
  const n = D.per, base = 3.0 + Math.min(D.round, 12) * .22, picked = [];
  { const roll = Math.random(); if (D.round >= 2 && roll < .13) D.benT = rnd(1.2, 2.2); else if (D.round >= 3 && roll < .25) D.goldHr = true; else if (D.round >= 3 && D.wave >= 1 && roll < .35) D.flock = true; }
  const extra = D.flock ? 3 : 0; D.shots0 = D.flock ? 8 : 4; SHK.wait = !D.mirror && Math.random() < .4 ? rnd(1.5, 4) : -1; D.shots = D.shots0; for (const k in D.peers) D.peers[k] = D.shots0;
  if (D.goldHr) P('GOLDEN HOUR!  DOUBLE POINTS', 0, 4.2, -7, 3.6, 1.8, '#ffd54a'); if (D.flock) P('DUCK FLOCK!  +4 SHOTS', 0, 4.2, -7, 3.6, 1.8, '#9affb5');
  for (let i = 0; i < n + extra; i++) { const gold = Math.random() < .08 + D.round * .01, robin = !gold && D.round >= 2 && Math.random() < .12, pearly = !gold && !robin && D.round >= 3 && Math.random() < .1, punk = !gold && !robin && !pearly && D.round >= 5 && Math.random() < .1, kind = gold ? 'gold' : robin ? 'robin' : pearly ? 'pearly' : punk ? 'punk' : D.round < 2 ? 'mallard' : pick(D.round < 5 ? ['mallard', 'mallard', 'redhead'] : D.round < 8 ? ['mallard', 'redhead', 'redhead'] : ['mallard', 'redhead', 'blue']);
    const slot = POOL[kind].find(x => !x.m.visible && !picked.includes(x)) || makeDuck(kind); picked.push(slot); if (!POOL[kind].includes(slot)) POOL[kind].push(slot);
    const x0 = rnd(-4, 4) + (i ? (i % 2 ? 2 : -2) : 0), ang = (rnd(.9, 1.2)) * (Math.random() < .5 ? 1 : -1) * 1 + (Math.random() < .5 ? 0 : 0);
    const dir = Math.PI / 2 + rnd(-.7, .7); slot.state = 'fly'; slot.got = false; slot.said = 0; slot.t = 0; slot.idx = i >= n ? 90 + i : D.wave * n + i; slot.id = ++D.idc; slot.mat.color.set(D.goldHr ? '#ffd24a' : '#ffffff'); slot.m.visible = true; slot.m.position.set(x0, .5, rnd(-7.4, -5.2)); slot.m.rotation.set(0, 0, 0); slot.m.scale.set(1, 1, 1); slot.mat.map = DUCK[kind][0];
    slot.sp = base * (gold ? 1.7 : kind === 'blue' ? 1.25 : kind === 'punk' ? 1.35 : 1) * D.speedMul; slot.th = dir; slot.turn = rnd(.6, 1.3); slot.life = Math.max(4.4, 6.6 - D.round * .15); slot.flap = rnd(0, 3); slot.vx = Math.cos(dir) * slot.sp; slot.vy = Math.sin(dir) * slot.sp; slot.vz = 0; D.ducks.push(slot); void ang; }
  if (n === 2) D.ducks.forEach((d, i) => { d.vx = Math.abs(d.vx) * (i ? 1 : -1); }); }
function endWave() { const kinds = D.ducks.filter(d => d.state === 'done' && d.got).map(d => d.kind); let x = 0; const g = D.ducks.filter(d => d.got); if (g.length) x = g[0].m.position.x;
  else if (D.ducks.length) x = D.ducks[0].m.position.x; D.ducks.filter(d => !d.got && d.state === 'gone').forEach(d => { if (d.idx < 10) { D.tally[d.idx] = 2; D.streak = 0; } });
  if (Object.keys(D.waveWho).length >= 2) { D.score += 500; P('TEAMWORK!  +500', 0, 3.4, -7, 3, 1.6, '#8fd3ff'); }
  if (D.waveHits >= 2 && D.per === 2 && !D.flock) { D.score += 1000; P('DOUBLE! +1000', 0, 4.2, -7, 3.4, 1.6, '#ffe45c'); }
  dogPop(x, kinds); if (NET.on && NET.host) send({ t: 'dk_dog', x, k: kinds }); D.ph = 'dog'; D.t = 2.3; D.wave++; drawHUD(); }
function endRound() { hideDucks(); if (D.hits >= D.need) { const perfect = D.hits >= 10, bonus = perfect ? 10000 : D.hits * 100; D.score += bonus; const chips = D.hits * 8 + (perfect ? 150 : 0); addChips(chips); if (NET.on && NET.host) send({ t: 'dk_chips', n: chips }); fireworks(); D.ph = 'cleared'; D.t = 3.2;
      P(perfect ? 'PERFECT!' : 'ROUND CLEARED', 0, 4.4, -7, perfect ? 3.4 : 4.4, 2.8, perfect ? '#ff9ad0' : '#8dffa0'); P(`+${bonus}  ·  +${chips} chips`, 0, 3.5, -7, 3, 2.8, '#ffe45c'); (perfect ? SND.perfect : SND.clear)(); if (perfect) confetti(T.localToWorld(new THREE.Vector3(0, 4, -6)), 160); for (const H of HANDS) pulse(H, .7, 200);
      say('duck_round', 'Garry', perfect ? 'Perfect! Every single one!' : 'Round cleared! On to the next!', { now: true }); }
  else gameOver(); drawHUD(); }
function gameOver() { if (NET.on && NET.host) send({ t: 'dk_over', s: D.score }); D.ph = 'over'; D.on = false; hideDucks(); SND.over(); const chips = Math.floor(D.score / 120); if (chips) addChips(chips);
  const high = D.score > D.best; if (high) { D.best = D.score; VRS.duckBest = D.best; saveVR(); }
  P(high ? 'NEW HIGH SCORE!' : 'GAME OVER', 0, 4.2, -7, 4.4, 3.2, high ? '#ffe45c' : '#ff8a8a'); toast(`Duck shoot: ${D.score} points${chips ? ' · +' + chips + ' Freak Chips' : ''}${high ? ' · new best!' : ''}`, 5);
  P(`Accuracy ${D.sShots ? Math.round(D.sHits / D.sShots * 100) : 0}%  ·  Best streak ${D.bestStreak}`, 0, 3.3, -7, 3.8, 1.5, '#ffe9a8'); dogPop(0, []); drawBtn(false); say('duck_over', 'Garry', high ? 'New best! Ay up me duck, not bad at all!' : 'Good game, me duck! Want another go?', { now: true }); }

// ---------------- co-op: friends at the booth shoot the same ducks ----------------
function fireworks() { for (let i = 0; i < 5; i++) setTimeout(() => { if (RIG.area !== 'duckhunt') return; confetti(T.localToWorld(new THREE.Vector3(rnd(-6, 6), rnd(5, 8), rnd(-9, -6))), 60); tone(rnd(300, 700), .25, 'sawtooth', .05, 0, -200); noise(.4, .18, 0, 300, 2500); }, 250 + i * 380); }
const GM = {}; // guest side: the host's ducks by id
function releaseMirror() { for (const id in GM) { GM[id].m.visible = false; GM[id].busy = false; delete GM[id]; } D.ducks = []; }
function enterMirror() { if (D.mirror) return; hideDucks(); Object.assign(D, { on: true, mirror: true, round: 1, score: 0, sid: -1, shots: 4, lastSnap: performance.now() }); drawBtn(false); send({ t: 'dk_hello' }); }
function endMirror() { releaseMirror(); D.mirror = false; D.on = false; drawBtn(false); }
function mirrorApply(m) {
  D.lastSnap = performance.now(); const prev = D.ph; D.round = m.r; D.wave = m.w; D.score = m.sc; D.hits = m.h; D.tally = m.ty.split('').map(Number); D.banner = m.bn; D.need = m.nd; D.per = m.pr; D.goldHr = !!m.gh;
  if (m.sid !== D.sid) { D.sid = m.sid; D.shots = m.s0; gun.userData.leds.forEach(l => l.material.color.set('#ffd23a')); if (m.ph === 'fly') SND.rack(); }
  if (m.ph !== prev) { if (m.ph === 'cleared') { SND.clear(); fireworks(); } else if (m.ph === 'banner') SND.rack(); }
  D.ph = m.ph; if (m.sl && !D.slow) SND.bell(); D.slow = m.sl ? 1 : 0;
  const seen = {};
  for (const [id, kind, x, y, z, st, sx] of m.d) { seen[id] = 1; let s = GM[id];
    if (!s) { s = POOL[kind].find(q => !q.m.visible && !q.busy); if (!s) { s = makeDuck(kind); POOL[kind].push(s); } GM[id] = s; s.busy = true; s.id = id; s.state = 'fly'; s.m.visible = true; s.m.position.set(x, y, z); s.m.rotation.set(0, 0, 0); s.m.scale.set(1, 1, 1); s.flap = rnd(0, 3); s.kind = kind; }
    s.tx = x; s.ty = y; s.m.position.z = z; s.sgn = sx; s.mat.color.set(m.gh ? '#ffd24a' : '#ffffff');
    if (s.state !== st) { s.state = st; if (st === 'hit') { SND.hit(); SND.mark(); if (kind === 'gold') SND.gold(); feathers(s.m.position, kind); } else if (st === 'fall') { s.mat.map = DUCK[kind][4]; SND.fall(); } else if (st === 'done') { SND.thud(); s.m.visible = false; } else if (st === 'gone') s.m.visible = false; } }
  for (const id in GM) if (!seen[id]) { GM[id].m.visible = false; GM[id].busy = false; delete GM[id]; }
  D.ducks = Object.values(GM); drawHUD(); }
function mirrorTick(dt) {
  if (performance.now() - D.lastSnap > 4000) { endMirror(); return; }
  for (const s of D.ducks) { const m = s.m, k = Math.min(1, dt * 16); if (s.tx !== undefined) { m.position.x += (s.tx - m.position.x) * k; m.position.y += (s.ty - m.position.y) * k; }
    if (s.state === 'fly' || s.state === 'away') { s.flap += dt * 11; s.mat.map = DUCK[s.kind][[0, 1, 2, 1][Math.floor(s.flap) % 4]]; m.scale.x = s.sgn >= 0 ? 1 : -1; }
    else if (s.state === 'hit') { s.mat.map = DUCK[s.kind][3]; m.position.x += Math.sin(performance.now() * .07) * .006; } else if (s.state === 'fall') { m.rotation.z += dt * 3 * m.scale.x; } } }
onNet('dk_start', m => { if (NET.host) return; enterMirror(); D.score = 0; });
onNet('dk_snap', m => { if (NET.host || D.ph === 'over' && !D.mirror && performance.now() - D.lastSnap < 1500) return; if (!D.mirror) enterMirror(); mirrorApply(m); });
onNet('dk_pop', m => { if (!NET.host) pop(T, ...m.a); });
onNet('dk_dog', m => { if (!NET.host) dogPop(m.x, m.k); });
onNet('dk_chips', m => { if (!NET.host) { addChips(m.n); toast('+' + m.n + ' chips for the team', 3); } });
onNet('dk_over', m => { if (NET.host || !D.mirror) return; const sc = m.s; endMirror(); D.score = sc; D.ph = 'over'; SND.over(); const chips = Math.floor(sc / 120); if (chips) addChips(chips); const high = sc > D.best; if (high) { D.best = sc; VRS.duckBest = sc; saveVR(); } toast(`Duck shoot: ${sc} points${chips ? ' · +' + chips + ' Freak Chips' : ''}${high ? ' · new best!' : ''}`, 5); dogPop(0, []); drawHUD(); D.lastSnap = performance.now(); });
onNet('dk_hello', m => { if (NET.host && D.on && !D.mirror) { D.peers[m.from] = D.shots0; toast(nameOf(m.from) + ' joined the duck shoot!', 3); } });
onNet('dk_ask', m => { if (NET.host && !D.on) startGame(); });
onNet('dk_hit', m => { if (!NET.host || D.mirror || D.ph !== 'fly') return; const dk = D.ducks.find(d => d.id === m.id && (d.state === 'fly' || d.state === 'away')); if (dk) hitDuck(dk, m.from); });
onNet('dk_shot', m => { D.lastPeer = performance.now() / 1000; if (NET.host && m.n != null && D.peers[m.from] !== undefined) D.peers[m.from] = Math.max(0, m.n); if (RIG.at === 'duckhunt') SND.shot(); });
onNet('bye', m => { delete D.peers[m.from]; });

// ---------------- per-frame ----------------
const _p = new THREE.Vector3(), _wp = new THREE.Vector3(), UP = new THREE.Vector3(0, 1, 0), FWD = new THREE.Vector3(0, 0, -1);
function updateDucks(dt) {
  let live = 0;
  for (const dk of D.ducks) {
    const m = dk.m; dk.t += dt;
    if (dk.state === 'fly' || dk.state === 'away') {
      if (dk.state === 'fly') { dk.turn -= dt; if (dk.turn <= 0 && dk.t > .9) { dk.turn = rnd(.5, 1.3) * (dk.kind === 'punk' ? .5 : 1); dk.th += rnd(-1.0, 1.0) * (dk.kind === 'punk' ? 1.7 : 1); if (m.position.y < 2.4) dk.th = Math.PI / 2 + (Math.cos(dk.th) > 0 ? -.5 : .5); if (m.position.y > 5.6) dk.th = -Math.PI / 2 + rnd(-.6, .6) + Math.PI; dk.vx = Math.cos(dk.th) * dk.sp; dk.vy = Math.sin(dk.th) * dk.sp * .8; }
        if (m.position.x > 7 && dk.vx > 0) dk.vx = -dk.vx; if (m.position.x < -7 && dk.vx < 0) dk.vx = -dk.vx; if (m.position.y > 6.4 && dk.vy > 0) dk.vy = -dk.vy; if (m.position.y < 1.9 && dk.t > 1 && dk.vy < 0) dk.vy = -dk.vy;
        if (dk.t > dk.life || (allOut() && performance.now() / 1000 - Math.max(D.lastFire, D.lastPeer) > .75 && !D.ducks.some(x => x.state === 'hit'))) { dk.state = 'away'; dk.vx *= .35; dk.vy = 8.5; dk.t = 0; } }
      else { dk.vy = Math.min(11, dk.vy + dt * 6); if (m.position.y > 10.5) { dk.state = 'gone'; m.visible = false; } }
      m.position.x += dk.vx * dt; m.position.y += dk.vy * dt; dk.flap += dt * (9 + dk.sp * .9); const f = Math.floor(dk.flap) % 4; dk.mat.map = DUCK[dk.kind][[0, 1, 2, 1][f]];
      m.scale.x = dk.vx >= 0 ? 1 : -1; m.rotation.z = clamp(Math.atan2(dk.vy, Math.abs(dk.vx)) * .45, -.5, .7) * (dk.vx >= 0 ? 1 : -1); if (dk.state === 'fly' || (dk.state === 'away' && m.visible)) live++;
    } else if (dk.state === 'hit') { // frozen a moment, shaking
      m.position.x += Math.sin(dk.t * 70) * .006; if (dk.t > .28) { dk.state = 'fall'; dk.t = 0; dk.vy = 0; dk.mat.map = DUCK[dk.kind][4]; SND.fall(); }
    } else if (dk.state === 'fall') { dk.vy -= dt * 13; m.position.y += dk.vy * dt; m.rotation.z += dt * 3 * (m.scale.x); m.position.x += Math.sin(dk.t * 9) * .01;
      if (m.position.y < .6) { dk.state = 'done'; dk.got = true; m.visible = false; SND.thud(); }
    }
  }
  return live;
}
onFrame((dt, t) => {
  const here = RIG.area === 'duckhunt';
  if (here) { water.material.map.offset.set(t * .004, t * .002); sky.rotation.y = 2.4 + t * .0006; bulbs.forEach((b, i) => { b.material.color.setHSL(((i * .17 + Math.floor(t * 1.5) * .05) % 1), .55, .72 + Math.sin(t * 3 + i) * .06); }); }
  if (!here) { GUN.visible = false; tracer.material.opacity = 0; spark.material.opacity = 0; dot.visible = false; return; }
  const at = RIG.at === 'duckhunt'; drawHUD(); drawBtn(false); renderer.domElement.style.cursor = at && !renderer.xr.isPresenting ? 'crosshair' : '';
  // the dogs
  if (dog.ph !== 'hidden') { dog.t += dt; const y = dog.ph === 'up' ? Math.min(.52, -1.0 + dog.t * 4.2) : dog.ph === 'stay' ? .52 : .52 - Math.min(1.6, dog.t * 4.2);
    if (dog.ph === 'up' && dog.t > .38) { dog.ph = 'stay'; dog.t = 0; } else if (dog.ph === 'stay' && dog.t > 1.5) { dog.ph = 'down'; dog.t = 0; } else if (dog.ph === 'down' && y < -1.0) { dog.ph = 'hidden'; PUPS.forEach(p => { p.s.grp.visible = false; }); }
    PUPS.forEach((p, k) => { if (!p.on) return; const s2 = p.s; s2.grp.position.y = dog.ph === 'stay' ? .52 + (dog.laugh ? Math.abs(Math.sin(t * 20 + k * 1.7)) * .05 : 0) : y; s2.tilt = dog.laugh ? Math.sin(t * 34 + k) * .12 : Math.sin(t * 9 + k) * .05; s2.mesh.rotation.z = s2.tilt; s2.mesh.position.y = s2.h / 2; }); }
  if (D.on && D.ph === 'fly' && SHK.wait > 0) { SHK.wait -= dt; if (SHK.wait <= 0) sharkUp(); }
  if (SHK.ph !== 'hidden') { SHK.t += dt; const g = SHK.s.grp; if (SHK.ph === 'up') { g.position.y = Math.min(.1, -1.6 + SHK.t * 5); if (g.position.y >= .1) { SHK.ph = 'stay'; SHK.t = 0; } } else if (SHK.ph === 'stay') { g.position.y = .1 + Math.sin(SHK.t * 9) * .03; SHK.s.mesh.rotation.z = Math.sin(SHK.t * 7) * .08; if (SHK.t > 2.6) { SHK.ph = 'down'; SHK.t = 0; } } else { g.position.y -= dt * 4.5; if (g.position.y < -1.7) { SHK.ph = 'hidden'; g.visible = false; } } }
  if (BAL.on) { BAL.t += dt; BAL.x += BAL.dir * 1.3 * dt; BAL.m.position.set(BAL.x, BAL.y + Math.sin(BAL.t * 1.3) * .12, -8.8); BAL.m.rotation.z = Math.sin(BAL.t * 1.1) * .06; if (Math.abs(BAL.x) > 9.5) { BAL.on = false; BAL.m.visible = false; } }
  // feathers
  for (const f of FEATH) if (f.life > 0) { f.life -= dt; f.v.y -= dt * 2.8; f.v.x *= .98; f.m.position.addScaledVector(f.v, dt); f.m.rotation.x += f.spin * dt; f.m.rotation.z += f.spin * dt * .6; f.m.material.opacity = clamp(f.life * 1.4, 0, 1); if (f.life <= 0) f.m.visible = false; }
  // state machine
  if ((D.on || D.ph === 'over') && !D.mirror) {
    if (D.ph === 'banner') { D.t -= dt; if (D.t <= 0) spawnWave(); }
    else if (D.ph === 'fly') { if (D.benT > 0) { D.benT -= dt; if (D.benT <= 0) { D.slow = 2.6; SND.bell(); P('BIG BEN STRIKES!  SLOW-MO', 0, 4.2, -7, 3.6, 1.8, '#9fd0ff'); } } if (D.slow > 0) D.slow -= dt; const live = updateDucks(dt * (D.slow > 0 ? .3 : 1)); if (!D.ducks.some(d => d.state === 'hit' || d.state === 'fall' || d.state === 'fly' || (d.state === 'away' && d.m.visible))) endWave(); void live; }
    else if (D.ph === 'dog') { updateDucks(dt); D.t -= dt; if (D.t <= 0) { if (D.wave * D.per >= 10) endRound(); else spawnWave(); } }
    else if (D.ph === 'cleared') { D.t -= dt; if (D.t <= 0) { D.round++; startRound(); } }
  }
  if (D.ph === 'fly' || D.ph === 'dog') D.ducks.forEach(d => { if (d.state === 'gone') d.m.visible = false; });
  if (NET.on && NET.host && D.on && !D.mirror) { D.snapT -= dt; if (D.snapT <= 0) { D.snapT = 1 / 12; send({ t: 'dk_snap', ph: D.ph, r: D.round, w: D.wave, sc: D.score, h: D.hits, ty: D.tally.slice(0, 10).join(''), bn: D.banner, nd: D.need, pr: D.per, sid: D.sid, s0: D.shots0, gh: D.goldHr ? 1 : 0, sl: D.slow > 0 ? 1 : 0,
    d: D.ducks.map(d => [d.id, d.kind, +d.m.position.x.toFixed(2), +d.m.position.y.toFixed(2), +d.m.position.z.toFixed(2), d.state, d.vx >= 0 ? 1 : -1]) }); } }
  if (D.mirror) mirrorTick(dt);
  // ---- the gun ----
  const vr = renderer.xr.isPresenting; GUN.visible = at;
  if (!at) { tracer.material.opacity = 0; spark.material.opacity = 0; dot.visible = false; return; }
  if (vr) {
    const H = gunHand && gunHand.src ? gunHand : (HANDS.find(h => h.src && h.src.handedness === 'right' && !h.isHand) || HANDS.find(h => h.src && !h.isHand)); if (!H) { GUN.visible = false; return; }
    const [o, d] = handRay(H); const base = handPos(H); H.ctl.getWorldQuaternion(_q);
    const O = HANDS.find(h => h !== H && h.src), opos = O ? handPos(O) : null, mid = _p.copy(base).addScaledVector(d, .14);
    twoHand = !!(opos && opos.distanceTo(mid) < .2 && opos.distanceTo(base) > .1);
    _v.copy(d); if (twoHand) _v.lerp(_v2.subVectors(opos, base).normalize(), .65).normalize();
    aim.lerp(_v, 1 - Math.exp(-dt * (twoHand ? 16 : 45))).normalize(); // a little smoothing, more when you steady it with two hands
    GUN.position.copy(base); _q2.setFromUnitVectors(d, aim); GUN.quaternion.copy(_q2).multiply(_q); gun.position.set(0, 0, .02); if (D.on) HANDS.forEach(h => { h.line.visible = false; });
  } else {
    twoHand = false; caster.setFromCamera(mouse, camera); const tgt = caster.ray.origin.clone().addScaledVector(caster.ray.direction, 16);
    camera.updateMatrixWorld(); _p.set(.24, -.29, -.62).applyMatrix4(camera.matrixWorld); GUN.position.copy(_p); aim.subVectors(tgt, _p).normalize(); GUN.quaternion.setFromUnitVectors(FWD, aim); gun.position.set(0, 0, 0);
    GUN.scale.setScalar(.95);
  }
  if (vr) GUN.scale.setScalar(1);
  // recoil spring: kicks back and up, then settles
  recoilV += (-recoil * 420 - recoilV * 22) * dt; recoil += recoilV * dt; recoil = clamp(recoil, -.2, .4); gun.position.z += recoil * .3; gun.rotation.x = recoil * 1.7; gun.position.y += recoil * .015;
  trigT = Math.max(0, trigT - dt); gun.userData.trig.rotation.x = .3 - (trigT > 0 ? .55 : 0);
  flashT -= dt; gun.userData.flash.visible = flashT > 0; if (flashT > 0) gun.userData.flash.rotation.z = Math.random() * 6;
  GUN.updateMatrixWorld(true); _v.set(0, .024, -.31).applyMatrix4(gun.matrixWorld); muzzleW.copy(_v);
  for (const p of SMOKE) if (p.life > 0) { p.life -= dt; p.m.position.addScaledVector(p.v, dt); p.v.multiplyScalar(1 - dt * 1.4); p.s += dt * .22; p.m.scale.setScalar(p.s); p.m.lookAt(camW); p.m.material.opacity = clamp(p.life, 0, 1) * .55; if (p.life <= 0) p.m.visible = false; }
  if (vr) for (const H of HANDS) { const b = H.src && H.src.gamepad && H.src.gamepad.buttons && H.src.gamepad.buttons[0], dn = !!(b && b.pressed); if (dn && !H.dtrig) trigDown(H); H.dtrig = dn; } // backup if a headset does not send select events
  // tracer and impact spark
  if (tracerT > 0 && tracer.userData.to) { tracerT -= dt; const pos = tracer.geometry.attributes.position; pos.setXYZ(0, muzzleW.x, muzzleW.y, muzzleW.z); pos.setXYZ(1, tracer.userData.to.x, tracer.userData.to.y, tracer.userData.to.z); pos.needsUpdate = true; tracer.material.opacity = clamp(tracerT / .08, 0, 1) * .7; } else tracer.material.opacity = 0;
  if (sparkT > 0) { sparkT -= dt; spark.material.opacity = clamp(sparkT / .2, 0, 1); spark.lookAt(camW); spark.scale.multiplyScalar(1 + dt * 5); } else spark.material.opacity = 0;
  // a small red sight dot where you are pointing (long-range aim on a headset is hard without it)
  if (D.on) { const [o, d] = rayFor(); _v.copy(o).addScaledVector(d, 10); dot.position.copy(_v); dot.scale.setScalar(renderer.xr.isPresenting ? .13 : .1); dot.lookAt(camW); dot.visible = true; } else dot.visible = false;
});
KEYS.push(() => {}); void WORLD; void UI;
// the NOTES say what this is; keep a handle for testing
if (/debug/.test(location.search)) window.DBG = Object.assign(window.DBG || {}, { DUCK: { SHK, sharkUp, BAL, balloonStart, balloonPop, D, GM, NET, mirrorApply, spawnWave, endWave, fireworks, dogPop, startGame, fire: pull, mouse, dog, hitDuck, SND, GUN, aim } });
