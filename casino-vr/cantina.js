// The Mos Eisley Cantina: a dim sandstone dome with alcoves, a ceiling fan, a band in the corner and a crowd of odd (original, cartoon) customers.
// The Freak Bar and its talking Bartender Bot now live here (bar.js), and Han Solo and Chewbacca sit in their booth (han.js).
import { THREE, area, station, door, goStation, onFrame, camW, RIG, MAT, box, mkCanvas, canvasTex, rr, SANS, say, audio, PICK, WORLD, standee, addChips, VRS, saveVR, toast, confetti, pop } from './core.js';
import * as C from './core.js';

export const AX = 0, AZ = -900, WALL = 7.2, WALL_H = 3.7;
const A = area('cantina', AX, AZ, { r: 6.2, bg: '#1b0f08', fog: [9, 24], floorCol: '#7a5b3b', noDogs: true }); export const G = A.grp;
export const CANTINA = A;

// ---- shared little helpers ----
const mats = {};
export const M = (c, o = {}) => mats[c + JSON.stringify(o)] || (mats[c + JSON.stringify(o)] = new THREE.MeshLambertMaterial(Object.assign({ color: c }, o)));
export const sph = (g, r, m, x, y, z, sx = 1, sy = 1, sz = 1) => { const o = new THREE.Mesh(new THREE.SphereGeometry(r, 16, 12), m); o.position.set(x, y, z); o.scale.set(sx, sy, sz); g.add(o); return o; };
export const cyl = (g, r1, r2, h, m, x, y, z, seg = 14) => { const o = new THREE.Mesh(new THREE.CylinderGeometry(r1, r2, h, seg), m); o.position.set(x, y, z); g.add(o); return o; };
export const cone = (g, r, h, m, x, y, z, seg = 12) => { const o = new THREE.Mesh(new THREE.ConeGeometry(r, h, seg), m); o.position.set(x, y, z); g.add(o); return o; };
export const eye = (g, x, y, z, r = .028, pupil = '#111') => { sph(g, r, M('#fff'), x, y, z); sph(g, r * .55, M(pupil), x, y, z + r * .75); };

// ---- the room: plastered walls with arched alcoves, a shallow dome, floor rug, ceiling fan ----
const wallTex = (() => { const [c, g] = mkCanvas(2048, 512); const gr = g.createLinearGradient(0, 0, 0, 512); gr.addColorStop(0, '#6e5236'); gr.addColorStop(.55, '#a68660'); gr.addColorStop(1, '#4a3622'); g.fillStyle = gr; g.fillRect(0, 0, 2048, 512);
  for (let i = 0; i < 1500; i++) { g.fillStyle = `rgba(${Math.random() < .5 ? '255,235,200' : '40,24,10'},${Math.random() * .06})`; g.fillRect(Math.random() * 2048, Math.random() * 512, 3 + Math.random() * 30, 2 + Math.random() * 8); }
  const N = 8; for (let i = 0; i < N; i++) { const x = (i + .5) * 2048 / N, w = 150, top = 120;
    const glow = g.createRadialGradient(x, 330, 10, x, 330, 230); glow.addColorStop(0, 'rgba(255,170,70,.55)'); glow.addColorStop(1, 'rgba(255,170,70,0)'); g.fillStyle = glow; g.fillRect(x - 250, 90, 500, 420);
    g.fillStyle = '#20120a'; g.beginPath(); g.moveTo(x - w / 2, 512); g.lineTo(x - w / 2, top + w / 2); g.arc(x, top + w / 2, w / 2, Math.PI, 0); g.lineTo(x + w / 2, 512); g.closePath(); g.fill();
    g.lineWidth = 10; g.strokeStyle = '#c9a56e'; g.stroke(); g.fillStyle = 'rgba(255,190,100,.28)'; g.fillRect(x - w / 2 + 14, 300, w - 28, 212); }
  const t = canvasTex(c); t.wrapS = THREE.RepeatWrapping; return t; })();
const wall = new THREE.Mesh(new THREE.CylinderGeometry(WALL, WALL, WALL_H, 48, 1, true), new THREE.MeshBasicMaterial({ map: wallTex, side: THREE.BackSide })); wall.position.y = WALL_H / 2; G.add(wall);
const dome = new THREE.Mesh(new THREE.SphereGeometry(WALL, 40, 12, 0, Math.PI * 2, 0, Math.PI / 2), new THREE.MeshBasicMaterial({ color: '#4a3220', side: THREE.BackSide })); dome.position.y = WALL_H; dome.scale.y = .5; G.add(dome);
for (let i = 0; i < 8; i++) { const rib = new THREE.Mesh(new THREE.TorusGeometry(WALL * .995, .07, 6, 40, Math.PI), new THREE.MeshBasicMaterial({ color: '#2a1a0e' })); rib.scale.y = .5 * 1; rib.position.y = WALL_H; rib.rotation.y = i * Math.PI / 8; G.add(rib); }
const rug = new THREE.Mesh(new THREE.CircleGeometry(3.2, 48), new THREE.MeshLambertMaterial({ color: '#5a2a1e' })); rug.rotation.x = -Math.PI / 2; rug.position.set(0, .01, .3); G.add(rug);
const rug2 = new THREE.Mesh(new THREE.RingGeometry(2.7, 3.0, 48), new THREE.MeshLambertMaterial({ color: '#c9a56e' })); rug2.rotation.x = -Math.PI / 2; rug2.position.set(0, .012, .3); G.add(rug2);
// ceiling fan (the slow, ominous one)
const fan = new THREE.Group(); fan.position.set(0, WALL_H + .75, -.5); G.add(fan); cyl(fan, .05, .05, .6, MAT.dark, 0, .3, 0);
for (let i = 0; i < 4; i++) { const b = new THREE.Group(); b.rotation.y = i * Math.PI / 2; fan.add(b); box(b, 1.5, .03, .22, M('#2a1a10'), .85, 0, 0); }
// warm lights
for (const [x, y, z, i] of [[0, 3.2, -1, 3.2], [-3.6, 2.4, 0, 2.2], [3.6, 2.4, -2, 2.2]]) { const l = new THREE.PointLight('#ffb05a', i, 9, 1.6); l.position.set(x, y, z); G.add(l); }
// hanging lamps with a glow
const glowTex = (() => { const [c, g] = mkCanvas(64, 64); const r = g.createRadialGradient(32, 32, 0, 32, 32, 32); r.addColorStop(0, 'rgba(255,200,120,1)'); r.addColorStop(1, 'rgba(255,170,70,0)'); g.fillStyle = r; g.fillRect(0, 0, 64, 64); return canvasTex(c); })();
export const lamp = (x, y, z, s = .8) => { const sp = new THREE.Sprite(new THREE.SpriteMaterial({ map: glowTex, blending: THREE.AdditiveBlending, depthWrite: false, transparent: true })); sp.position.set(x, y, z); sp.scale.set(s, s, 1); G.add(sp); cyl(G, .012, .012, WALL_H - y + .2, MAT.dark, x, (WALL_H + y) / 2 + .1, z, 4); sph(G, .06, M('#ffd9a0', { emissive: '#ffb050' }), x, y, z); };
[[-2.2, 2.7, 1.6], [2.4, 2.8, 1.2], [-4.5, 2.6, -2.2], [4.6, 2.7, -3.4], [0, 2.6, -2.8]].forEach(p => lamp(...p));

// ---- the way back to the casino ----
const casinoDoor = door(G, '◀ CASINO', 'neon', 0, 5.7, Math.PI, () => goStation('back_cantina'));
export const entry = station('cantina', 'MOS EISLEY CANTINA', AX, AZ + 1.3, 0, 'cantina', { place: 'Rooms', noSign: true }); entry.desk = [new THREE.Vector3(0, 1.85, 1.2), new THREE.Vector3(0, 1.1, -3.5)];
entry.onEnter = () => say('cant_hello', 'Cantina', 'The Mos Eisley Cantina. Watch your step, and keep your drink out of the Wookiee\'s reach.', { ifQuiet: true });

// ---- little alien noises (made on the spot, no sound files) ----
export function chirp(kind = 0) { const ac = audio(); if (!ac) return; const t = ac.currentTime, o = ac.createOscillator(), g = ac.createGain(), l = ac.createOscillator(), lg = ac.createGain();
  o.type = ['sawtooth', 'triangle', 'square'][kind % 3]; const f = [260, 520, 180, 340][kind % 4]; o.frequency.setValueAtTime(f, t); o.frequency.exponentialRampToValueAtTime(f * (kind % 2 ? .5 : 1.8), t + .5);
  l.frequency.value = 14 + kind * 3; lg.gain.value = f * .25; l.connect(lg); lg.connect(o.frequency); g.gain.setValueAtTime(.0001, t); g.gain.exponentialRampToValueAtTime(.09, t + .05); g.gain.exponentialRampToValueAtTime(.0001, t + .6);
  o.connect(g); g.connect(ac.destination); o.start(t); l.start(t); o.stop(t + .65); l.stop(t + .65); }

// ---- customers: made of spheres and cones, none of them real film creatures ----
export const FIGS = [];
function alien(kind, col, standing) {
  const g = new THREE.Group(), body = new THREE.Group(), head = new THREE.Group(); g.add(body); body.add(head);
  const skin = M(col), dark = M('#1a1208'), cloth = M(['#3a4a6a', '#6a3a3a', '#4a5a3a', '#5a4a2a'][kind % 4]); const sitY = standing ? 0 : .5;
  if (standing) for (const s of [-1, 1]) cyl(g, .06, .05, .75, skin, s * .09, .38, 0); else { cyl(g, .22, .22, .5, M('#3a2a1a'), 0, .25, 0, 10); }
  const ty = sitY + (standing ? .75 : 0);
  if (kind === 2) { sph(body, .38, skin, 0, sitY + .2, 0, 1, .75, 1); head.position.set(0, sitY + .42, 0); for (const [x, z, h] of [[-.14, 0, .34], [0, .06, .42], [.14, 0, .3]]) { cyl(head, .012, .012, h, skin, x, h / 2, z, 5); eye(head, x, h + .02, z, .045); } }
  else { cyl(body, .17, .21, .5, cloth, 0, ty + .27, 0, 12); head.position.set(0, ty + .66, 0); sph(head, .16, skin, 0, 0, 0, 1, 1.05, 1);
    if (kind === 0) { for (const s of [-1, 1]) { const t = cone(head, .06, .62, skin, s * .13, -.25, -.1); t.rotation.z = s * .12; t.rotation.x = Math.PI + .25; } eye(head, -.06, .02, .14); eye(head, .06, .02, .14); }
    if (kind === 1) { const sn = cone(head, .07, .22, M('#d9a0a0'), 0, -.02, .2); sn.rotation.x = Math.PI / 2; for (const s of [-1, 1]) { const tk = cone(head, .018, .1, M('#f3ecd8'), s * .06, -.1, .21); tk.rotation.x = Math.PI * .6; const ear = sph(head, .06, skin, s * .17, .06, 0, .4, 1, 1); ear.rotation.z = s * .3; eye(head, s * .075, .06, .13); } }
    if (kind === 3) { box(head, .56, .1, .12, skin, 0, .02, 0); for (const s of [-1, 1]) eye(head, s * .26, .04, .05, .035); }
    if (kind === 4) { sph(head, .19, M('#c97a2a', { flatShading: true }), 0, 0, 0, 1, 1, 1); for (const [x, y] of [[-.07, .06], [.07, .06], [0, -.03], [-.1, -.05], [.1, -.05]]) eye(head, x, y, .16, .026); }
    if (kind === 5) { eye(head, 0, .02, .15, .07, '#d1262b'); cone(head, .04, .2, M('#e8e0c8'), 0, .2, 0); }
    for (const s of [-1, 1]) { const arm = cyl(body, .04, .035, .42, skin, s * .22, ty + .3, .08); arm.rotation.x = -.6; arm.rotation.z = -s * .15; } }
  if (!standing) { const glass = cyl(body, .03, .026, .1, M('#cfe8ff', { transparent: true, opacity: .6 }), .22, ty + .1, .32, 10); void glass; }
  return { g, head, body };
}
const TABLES = [[3.4, -1.2], [4.3, 1.4], [-1.7, -1.5]];
for (const [x, z] of TABLES) { cyl(G, .55, .55, .05, M('#4a2e1a'), x, .78, z, 24); cyl(G, .06, .1, .78, M('#2a1a10'), x, .39, z, 10); const glow = new THREE.Mesh(new THREE.CylinderGeometry(.58, .58, .02, 24), new THREE.MeshBasicMaterial({ color: '#c9a56e' })); glow.position.set(x, .8, z); G.add(glow); cyl(G, .03, .03, .1, M('#ffe9b0', { emissive: '#ffb050' }), x, .87, z, 8); }
const NAMES = [['Blip Snorf', 'Bleeeep-bloop? That means hello. Probably.', 'I heard the Freak Bar mixes a drink with a rubber duck in it.', 'Do not play darts with the Landlord. He cheats. Politely.', 'Grrrnk. The ceiling fan has been broken since before I was born.'],
  ['Mox the Grey', 'Hrmmph. Buy your own.', 'They say a Duck Shoot streak of eight triples your points.', 'I lost my lunch money to Nanna slots. Worth it.', 'The speeder track has a secret inside line. Drift into the bends.'],
  ['Zib Wibbit', 'Wiiib wiiib wib! Ahem. Welcome.', 'A bonus balloon floats over the ducks now and then. Shoot it!', 'Try every drink at the Freak Bar. The bot gets emotional.', 'Chewie snores. Han pretends he does not hear.'],
  ['Orla Vex', 'Zzzt-klak-klak! Mind the tail.', 'The troopers in Blaster Run chain up if you kill them fast.', 'Never block a Splitblade. Hit him when he is resting.', 'My cousin got an S rank. He will not shut up about it.'],
  ['Gruk', 'Mmmnarrf? Oh. A visitor.', 'The Falcon squadrons fly in a V. Shoot the leader first.', 'Bombers are slow but they hurt. Keep moving.', 'I only come for the band. Click them. They love it.'],
  ['Tilda Quill', 'Bloop. Lovely evening for a drink.', 'Round the table, three Freak Bar tabs and a quiz win make a regular.', 'The landlord relaxes when he is ahead. Stay close.', 'Kind of sticky in here. Do not ask.'],
  ['Pim', 'Zzzt! Careful, I am on duty.', 'Everyone in here is made up. Even me.', 'The dome used to be a bus station.', 'Dancing is allowed. Mostly.'],
  ['Madame Ruuu', 'Wiiib. Come closer, little one.', 'I see chips in your future. Many chips.', 'Also a drink. Blue, with an umbrella.', 'The stars look different from the back of the bar.']];
const MET = new Set(Object.keys(VRS.cantMet || {}));
function meet(id, nm) { VRS.cantMet = VRS.cantMet || {}; if (VRS.cantMet[nm]) return; VRS.cantMet[nm] = 1; MET.add(nm); saveVR(); addChips(5); toast(`Met ${nm}  (${MET.size}/${NAMES.length} regulars)  +5 chips`, 3.5);
  if (MET.size >= NAMES.length) { addChips(100); toast('You know everyone in the Cantina!  +100 chips', 5); pop(G, 'REGULAR!', AX * 0, 2.2, AZ * 0 - 1, 1.8, 2.6, '#ffd54a'); confetti(new THREE.Vector3(AX, 2, AZ), 140); say('cant_regular', 'Cantina', 'Everyone in the Cantina knows you now. You are officially a regular.', { now: true }); } }
const CROWD = [[0, '#3fa0a0', 3.4 + .8, -1.2, 3.4, -1.2], [1, '#a0a0b0', 3.4 - .8, -1.2, 3.4, -1.2], [2, '#8a4ac0', 4.3, 1.4 + .85, 4.3, 1.4], [4, '#c97a2a', 4.3 + .85, 1.4, 4.3, 1.4],
  [3, '#6aa04a', -1.7 - .8, -1.5, -1.7, -1.5], [5, '#4a7ad0', -1.7 + .8, -1.5, -1.7, -1.5], [1, '#d09a6a', 1.9, -2.7, .4, -3.4, true], [0, '#c0507a', -2.1, -2.8, -.4, -3.4, true]];
for (const [kind, col, x, z, fx, fz, standing] of CROWD) { const f = alien(kind, col, !!standing); f.g.position.set(x, 0, z); f.g.rotation.y = Math.atan2(fx - x, fz - z); G.add(f.g);
  const hb = new THREE.Mesh(new THREE.BoxGeometry(.6, 1.3, .6), new THREE.MeshBasicMaterial({ visible: false })); hb.position.set(0, .65, 0); hb.userData.invisiblePick = true; f.g.add(hb); PICK.push(hb);
  const fig = { g: f.g, head: f.head, body: f.body, ph: Math.random() * 7, base: f.g.rotation.y, kind }; FIGS.push(fig);
  const id = FIGS.length - 1, who = NAMES[id % NAMES.length]; fig.name = who[0];
  hb.userData.click = () => { chirp(kind); const n = (fig.n = (fig.n || 0) + 1) - 1, k = who[0] === 'Mox the Grey' && n % 4 === 3 ? 1 : n % 4; say('cant_a' + id + '_' + k, who[0], who[1 + k], { now: true }); // (k skips Mox's line about the closed speeder track) fig.perk = 1; meet(id, who[0]);
    if (Math.random() < .14) { addChips(10); toast(who[0] + ' slips you a tip  +10 chips', 3); } }; }
// the band in the corner
const stage = new THREE.Group(); stage.position.set(4.4, 0, -4.2); G.add(stage); cyl(stage, 1.2, 1.2, .2, M('#3a2616'), 0, .1, 0, 24);
export const BAND = []; let soloT = 0, soloK = 0, soloN = 0;
// a short swingy riff, made up for this game (pentatonic, no sound files)
const RIFFS = [[0, 3, 5, 7, 5, 3, 0, -2, 0, 3, 5, 3], [7, 7, 5, 3, 5, 0, 3, 0, -2, 0], [12, 10, 7, 5, 7, 3, 5, 0]];
function solo(k) { if (soloT > 0) return; const ac = audio(); soloT = 3.4; soloK = k; soloN++; const r = RIFFS[k % RIFFS.length], t0 = ac ? ac.currentTime + .05 : 0;
  if (ac) r.forEach((n, i) => { const t = t0 + i * (i % 2 ? .22 : .16) + Math.floor(i / 2) * .05, o = ac.createOscillator(), g = ac.createGain(); o.type = k === 1 ? 'square' : k === 2 ? 'sawtooth' : 'triangle'; o.frequency.value = 220 * Math.pow(2, n / 12); g.gain.setValueAtTime(0, t); g.gain.linearRampToValueAtTime(.12, t + .02); g.gain.exponentialRampToValueAtTime(.001, t + .24); o.connect(g); g.connect(ac.destination); o.start(t); o.stop(t + .26); });
  toast(['Sax solo!', 'Bass line!', 'Drum break!'][k % 3], 2); if (soloN === 3) { addChips(10); toast('Band loves you  +10 chips', 3); } }
[[-.55, 0, '#5ab0b0', 0], [0, -.15, '#b05ab0', 1], [.55, 0, '#b0a05a', 2]].forEach(([x, z, col, k]) => { const f = alien(k % 2 === 0 ? 3 : 1, col, true); f.g.scale.setScalar(.95); f.g.position.set(x, .2, z); f.g.rotation.y = Math.atan2(-4.4, 4.2 + 0); stage.add(f.g); BAND.push({ f, ph: k * 1.3 }); { const hb = new THREE.Mesh(new THREE.BoxGeometry(.7, 1.5, .7), new THREE.MeshBasicMaterial({ visible: false })); hb.position.set(0, .75, 0); hb.userData.invisiblePick = true; f.g.add(hb); PICK.push(hb); hb.userData.click = () => solo(k); }
  if (k === 0) { const h = cyl(f.body, .03, .1, .5, M('#d9a93a', { emissive: '#664400' }), .15, .95, .3); h.rotation.x = 1.1; } if (k === 1) box(f.body, .5, .06, .22, M('#222'), 0, .85, .32); if (k === 2) cyl(f.body, .16, .16, .12, M('#c41d2a'), 0, .6, .38, 14); });

const spot = new THREE.PointLight('#ff8040', 1.6, 6, 1.6); G.add(spot);
onFrame((dt, t) => {
  if (RIG.area !== 'cantina') return;
  fan.rotation.y = -t * .7;
  for (const f of FIGS) { f.perk = Math.max(0, (f.perk || 0) - dt * 1.5); const b = Math.sin(t * 1.6 + f.ph);
    f.body.position.y = b * .006 + f.perk * Math.sin(t * 24) * .015; f.g.updateWorldMatrix(true, false); const lp = f.g.worldToLocal(camW.clone()); const want = Math.max(-.9, Math.min(.9, Math.atan2(lp.x, lp.z) - 0)); f.head.rotation.y += (want - f.head.rotation.y) * Math.min(1, dt * 1.6); }
  soloT = Math.max(0, soloT - dt);
  BAND.forEach((b, i) => { const hot = soloT > 0 && i === soloK, k = Math.sin(t * (hot ? 9 : 5.2) + b.ph); b.f.body.position.y = Math.abs(k) * (hot ? .09 : .03); b.f.body.rotation.z = k * (hot ? .18 : .05); b.f.head.rotation.x = k * (hot ? .2 : .08); });
  for (const f of FIGS) if (soloT > 0) f.body.position.y += Math.abs(Math.sin(t * 6 + f.ph)) * .02;
  spot.position.set(4.4 + Math.cos(t * .6) * 1.5, 3.1, -4.2 + Math.sin(t * .8) * 1.1); spot.color.setHSL((t * .05 + (soloT > 0 ? .5 : 0)) % 1, .8, .55); spot.intensity = 1.6 + (soloT > 0 ? 1.4 + Math.sin(t * 14) * .6 : 0);
});
void WORLD; void standee; void rr; void SANS; void C;

if (/debug/.test(location.search)) window.DBG = Object.assign(window.DBG || {}, { CANT: { FIGS, BAND, NAMES, solo, MET, get soloT() { return soloT; } } });
