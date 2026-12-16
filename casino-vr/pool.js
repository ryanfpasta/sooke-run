// POOL: an 8-ball table in the Wookiee & Whistle pub, played against the Landlord.
// Own top-down physics (ball-ball collisions, cushions, rolling friction, pockets, follow/draw spin), a flat-screen mouse cue and a VR ray cue.
import { THREE, rnd, pick, clamp, say, station, onFrame, renderer, camera, HANDS, handRay, pulse, toast, addChips, VRS, saveVR, mkCanvas, canvasTex, rr, SANS, audio, confetti, pop, KEYS, RIG, box } from './core.js';
import { M, cyl } from './cantina.js';

const AX = -300, AZ = 300; // the pub's origin (same as pub.js)
const st = station('pool', 'POOL (THE PUB)', AX - .1, AZ + 2.45, 0, 'pub', { place: 'Rooms' }); const T = st.grp;
st.desk = [new THREE.Vector3(0, 2.0, -1.75), new THREE.Vector3(0, .8, -2.65)]; // relative to the player's rig, which stands 1.15 m behind the station origin
const CZ = -1.3, TY = .8; // table centre (station-local z) and felt height

// ---- dimensions (metres, playfield only) ----
const L = 2.0, W = 1.0, R = .03, HX = L / 2, HZ = W / 2, XS = HX - R, ZS = HZ - R;
const POCKETS = [[-HX, -HZ, .075], [HX, -HZ, .075], [-HX, HZ, .075], [HX, HZ, .075], [0, -HZ - .012, .064], [0, HZ + .012, .064]];
const FR = .42, DR = .09, CE = .72, BE = .95; // rolling friction (m/s^2), drag (1/s), cushion and ball restitution
const SPOT_HEAD = [-L / 4, 0], SPOT_FOOT = [L / 4, 0];

// ---- the table ----
const felt = new THREE.Mesh(new THREE.PlaneGeometry(L + .12, W + .12), new THREE.MeshLambertMaterial({ color: '#1f7a46' })); felt.rotation.x = -Math.PI / 2; felt.position.set(0, TY, CZ); T.add(felt);
const wood = M('#4a2a14'), woodL = M('#6a3d1c'), cush = M('#17603a');
box(T, L + .52, .1, W + .52, wood, 0, TY - .06, CZ);
for (const [x, z, w, d] of [[0, -HZ - .13, L + .52, .2], [0, HZ + .13, L + .52, .2], [-HX - .13, 0, .2, W + .06], [HX + .13, 0, .2, W + .06]]) box(T, w, .1, d, woodL, x, TY + .04, CZ + z);
for (const [x, z, w, d] of [[0, -HZ - .03, L - .22, .06], [0, HZ + .03, L - .22, .06], [-HX - .03, 0, .06, W - .22], [HX + .03, 0, .06, W - .22]]) { const c = box(T, w, .045, d, cush, x, TY + .0225, CZ + z); void c; }
// the cushions are split at the side pockets
for (const z of [-HZ - .03, HZ + .03]) { for (const sx of [-1, 1]) box(T, L / 2 - .2, .045, .06, cush, sx * (L / 4 + .02), TY + .0225, CZ + z); }
for (const [x, z] of POCKETS) { const p = new THREE.Mesh(new THREE.CircleGeometry(x === 0 ? .055 : .062, 20), new THREE.MeshBasicMaterial({ color: '#050505' })); p.rotation.x = -Math.PI / 2; p.position.set(x * 1.0, TY + .003, CZ + z * (x === 0 ? 1.04 : 1)); T.add(p); }
for (const sx of [-1, 1]) for (const sz of [-1, 1]) cyl(T, .06, .07, TY - .1, wood, sx * HX * .85, (TY - .1) / 2, CZ + sz * (HZ + .1), 10);
for (let i = 1; i < 8; i++) for (const sz of [-1, 1]) { if (i === 4) continue; const d = new THREE.Mesh(new THREE.SphereGeometry(.007, 6, 6), new THREE.MeshBasicMaterial({ color: '#e8d8a8' })); d.position.set(-HX + i * L / 8, TY + .047, CZ + sz * (HZ + .122)); T.add(d); }
// markers on the felt
for (const [x, z] of [SPOT_HEAD, SPOT_FOOT]) { const m = new THREE.Mesh(new THREE.CircleGeometry(.006, 10), new THREE.MeshBasicMaterial({ color: '#ffffff', transparent: true, opacity: .5 })); m.rotation.x = -Math.PI / 2; m.position.set(x, TY + .002, CZ + z); T.add(m); }
const lamp = new THREE.PointLight('#fff0d0', 4.5, 5, 1.4); lamp.position.set(0, TY + 1.15, CZ); T.add(lamp);
{ const sh = new THREE.Mesh(new THREE.BoxGeometry(1.5, .12, .45), new THREE.MeshLambertMaterial({ color: '#1f5a3c' })); sh.position.set(0, TY + 1.35, CZ); T.add(sh); const g = new THREE.Mesh(new THREE.PlaneGeometry(1.4, .38), new THREE.MeshBasicMaterial({ color: '#fff4d0' })); g.rotation.x = Math.PI / 2; g.position.set(0, TY + 1.285, CZ); T.add(g); box(T, .02, 1.0, .02, M('#222'), -.5, TY + 1.8, CZ); }

// ---- balls ----
const COLS = ['#f4f1e6', '#f2c200', '#1c4fd0', '#d1232a', '#5b2a86', '#f07a14', '#1d7a3a', '#7a1f1f', '#111111'];
const colOf = n => COLS[n > 8 ? n - 8 : n];
function ballTex(n) { const [c, g] = mkCanvas(256, 128); const stripe = n > 8; g.fillStyle = n === 0 || stripe ? '#f4f1e6' : colOf(n); g.fillRect(0, 0, 256, 128); if (stripe) { g.fillStyle = colOf(n); g.fillRect(0, 30, 256, 68); }
  if (n > 0) for (const cx of [64, 192]) { g.fillStyle = '#f4f1e6'; g.beginPath(); g.arc(cx, 64, 21, 0, 7); g.fill(); g.fillStyle = '#111'; g.font = `800 28px ${SANS}`; g.textAlign = 'center'; g.textBaseline = 'middle'; g.fillText(String(n), cx, 66); }
  else { g.fillStyle = '#c4161c'; g.beginPath(); g.arc(64, 64, 5, 0, 7); g.fill(); g.beginPath(); g.arc(192, 64, 5, 0, 7); g.fill(); } return canvasTex(c); }
const BALLGEO = new THREE.SphereGeometry(R, 24, 16);
const B = []; for (let n = 0; n < 16; n++) { const m = new THREE.Mesh(BALLGEO, new THREE.MeshPhongMaterial({ map: ballTex(n), shininess: 90, specular: '#888888' })); T.add(m); B.push({ n, x: 0, z: 0, vx: 0, vz: 0, on: true, m, drop: 0, px: 0, pz: 0 }); }
const live = () => B.filter(b => b.on);
const cue = B[0];
const syncMesh = b => { b.m.position.set(b.x, TY + R - (b.drop > 0 ? (1 - b.drop / .45) * .09 : 0), CZ + b.z); };

// ---- game state ----
const G = { phase: 'idle', turn: 'you', groups: { you: null, him: null }, brk: true, msg: 'Click to break. Hold to charge, release to shoot.', power: 0, charging: false, spin: 0, shot: null, aiT: 0, ai: null, wins: 0, potsYou: 0, potsHim: 0, inHand: false, aim: { x: 1, z: 0 }, lastFoul: '', placeOK: true, foulBy: null };
const typeOf = n => n === 8 ? 'eight' : n < 8 ? 'solid' : 'stripe';
const remain = t => B.filter(b => b.on && b.n > 0 && b.n !== 8 && typeOf(b.n) === t).length;
function rack() {
  const nums = [1, 2, 3, 4, 5, 6, 7, 9, 10, 11, 12, 13, 14, 15]; for (let i = nums.length - 1; i > 0; i--) { const j = Math.floor(Math.random() * (i + 1)); [nums[i], nums[j]] = [nums[j], nums[i]]; }
  const rows = [[0], [0, 0], [0, 0, 0], [0, 0, 0, 0], [0, 0, 0, 0, 0]]; const slots = []; rows.forEach((r, ri) => r.forEach((_, ci) => slots.push([ri, ci]))); // 15 slots
  const order = nums.slice(); const eightIdx = 4; // 8 ball in the middle of the third row (slot index 4)
  const corner = [10, 14]; // back-row corners must be one solid and one stripe
  const solids = order.filter(n => n < 8), stripes = order.filter(n => n > 8); const place = new Array(15);
  place[eightIdx] = 8; place[10] = solids.pop(); place[14] = stripes.pop(); void corner;
  const rest = solids.concat(stripes); for (let i = rest.length - 1; i > 0; i--) { const j = Math.floor(Math.random() * (i + 1)); [rest[i], rest[j]] = [rest[j], rest[i]]; }
  for (let i = 0; i < 15; i++) if (!place[i]) place[i] = rest.pop();
  const d = 2 * R * 1.002; slots.forEach(([ri, ci], i) => { const b = B[place[i]]; b.x = SPOT_FOOT[0] + ri * d * .866; b.z = (ci - ri / 2) * d; b.vx = b.vz = 0; b.on = true; b.drop = 0; b.m.visible = true; b.m.quaternion.identity(); syncMesh(b); });
  cue.x = SPOT_HEAD[0]; cue.z = 0; cue.vx = cue.vz = 0; cue.on = true; cue.drop = 0; cue.m.visible = true; syncMesh(cue); }
function newGame() { rack(); Object.assign(G, { phase: 'aim', turn: 'you', groups: { you: null, him: null }, brk: true, power: 0, charging: false, spin: 0, shot: null, inHand: false, potsYou: 0, potsHim: 0, msg: 'You break! Hold the mouse to charge, release to shoot.', lastFoul: '' }); say('pool_start', 'Landlord', pick(["Rack 'em up, then. You break.", 'Fancy a frame? You break, love.']), { ifQuiet: true }); }
rack();

// ---- sounds (synthesised) ----
const AC = () => audio();
function tone(f, d, type = 'sine', g = .1, f2) { const ac = AC(); if (!ac) return; const t = ac.currentTime, o = ac.createOscillator(), a = ac.createGain(); o.type = type; o.frequency.setValueAtTime(f, t); if (f2) o.frequency.exponentialRampToValueAtTime(f2, t + d); a.gain.setValueAtTime(g, t); a.gain.exponentialRampToValueAtTime(.0008, t + d); o.connect(a); a.connect(ac.destination); o.start(t); o.stop(t + d + .02); }
function noise(d, g, hp = 1500) { const ac = AC(); if (!ac) return; const n = Math.floor(ac.sampleRate * d), buf = ac.createBuffer(1, n, ac.sampleRate), ch = buf.getChannelData(0); for (let i = 0; i < n; i++) ch[i] = (Math.random() * 2 - 1) * (1 - i / n); const s = ac.createBufferSource(), f = ac.createBiquadFilter(), a = ac.createGain(); f.type = 'highpass'; f.frequency.value = hp; a.gain.value = g; s.buffer = buf; s.connect(f); f.connect(a); a.connect(ac.destination); s.start(); }
let lastClack = 0;
const SND = { clack(v) { const t = performance.now(); if (t - lastClack < 25) return; lastClack = t; const g = clamp(v / 4, .04, .3); tone(1900 + rnd(-200, 200), .05, 'triangle', g); noise(.03, g * .5, 3000); },
  rail(v) { tone(150, .09, 'sine', clamp(v / 5, .03, .16), 90); }, pot() { tone(110, .22, 'sine', .22, 55); noise(.1, .08, 500); setTimeout(() => tone(260, .07, 'triangle', .05), 150); }, cue(p) { tone(900, .04, 'square', .05 + p * .1); noise(.04, .1 + p * .1, 2500); },
  ding() { tone(880, .18, 'triangle', .12); setTimeout(() => tone(1320, .25, 'triangle', .12), 120); }, buzz() { tone(160, .3, 'sawtooth', .1, 100); }, win() { [523, 659, 784, 1047].forEach((f, i) => setTimeout(() => tone(f, .3, 'triangle', .13), i * 130)); }, lose() { [392, 330, 262].forEach((f, i) => setTimeout(() => tone(f, .35, 'sawtooth', .08), i * 180)); } };

// ---- physics ----
function startShot(who, ax, az, speed, spin) {
  const l = Math.hypot(ax, az) || 1; cue.vx = ax / l * speed; cue.vz = az / l * speed; cue.sp = spin; cue.dir = [ax / l, az / l];
  G.shot = { who, firstHit: null, potted: [], rail: false, cueIn: false, wasOpen: G.groups[who] === null, mine: G.groups[who], leftBefore: G.groups[who] ? remain(G.groups[who]) : 99, brk: G.brk, t: 0 }; G.phase = 'roll'; G.charging = false; SND.cue(speed / 6); G.cueKick = .25; }
function stepPhysics(dt) {
  const S = G.shot; let moving = false;
  for (const b of B) { if (!b.on) continue;
    b.x += b.vx * dt; b.z += b.vz * dt; const sp = Math.hypot(b.vx, b.vz);
    if (sp > 0) { moving = true; const nd = Math.max(0, sp - (FR + DR * sp) * dt); if (nd < .012) { b.vx = b.vz = 0; } else { const k = nd / sp; b.vx *= k; b.vz *= k; } }
    // pockets first, so a ball on the lip drops instead of bouncing
    for (const [px, pz, pr] of POCKETS) if (Math.hypot(b.x - px, b.z - pz) < pr) { b.on = false; b.drop = .45; b.vx = b.vz = 0; b.x = px; b.z = pz * .98; if (S) { if (b === cue) S.cueIn = true; else S.potted.push(b.n); } SND.pot(); break; }
    if (!b.on) continue;
    if (b.x > XS && b.vx > 0) { SND.rail(b.vx); b.vx = -b.vx * CE; b.vz *= .96; b.x = XS; if (S && S.firstHit !== null) S.rail = true; } else if (b.x < -XS && b.vx < 0) { SND.rail(-b.vx); b.vx = -b.vx * CE; b.vz *= .96; b.x = -XS; if (S && S.firstHit !== null) S.rail = true; }
    if (b.z > ZS && b.vz > 0) { SND.rail(b.vz); b.vz = -b.vz * CE; b.vx *= .96; b.z = ZS; if (S && S.firstHit !== null) S.rail = true; } else if (b.z < -ZS && b.vz < 0) { SND.rail(-b.vz); b.vz = -b.vz * CE; b.vx *= .96; b.z = -ZS; if (S && S.firstHit !== null) S.rail = true; } }
  const lv = B.filter(b => b.on);
  for (let pass = 0; pass < 4; pass++) for (let i = 0; i < lv.length; i++) for (let j = i + 1; j < lv.length; j++) { const a = lv[i], b = lv[j]; const dx = b.x - a.x, dz = b.z - a.z, d2 = dx * dx + dz * dz; if (d2 >= 4 * R * R || d2 === 0) continue;
    const d = Math.sqrt(d2), nx = dx / d, nz = dz / d, ov = 2 * R - d; a.x -= nx * ov / 2; a.z -= nz * ov / 2; b.x += nx * ov / 2; b.z += nz * ov / 2;
    const rel = (a.vx - b.vx) * nx + (a.vz - b.vz) * nz; if (rel <= 0) continue; const imp = (1 + BE) * rel / 2;
    const pre = Math.hypot(a.vx, a.vz); a.vx -= imp * nx; a.vz -= imp * nz; b.vx += imp * nx; b.vz += imp * nz; SND.clack(rel); moving = true;
    const cb = a === cue ? a : b === cue ? b : null; if (cb && S && S.firstHit === null) { S.firstHit = (a === cue ? b : a).n; if (cb.sp && cb.dir) { const along = cb === a ? nx * cb.dir[0] + nz * cb.dir[1] : -(nx * cb.dir[0] + nz * cb.dir[1]); const boost = cb.sp * .55 * rel * Math.max(.25, along); cb.vx += cb.dir[0] * boost; cb.vz += cb.dir[1] * boost; cb.sp = 0; } }
    else if (cb && S && S.firstHit !== null) cb.sp = 0; void pre; }
  return moving; }

// ---- rules ----
function opp(w) { return w === 'you' ? 'him' : 'you'; }
function endShot() {
  const S = G.shot; G.shot = null; const w = S.who, o = opp(w); const potted = S.potted, objPotted = potted.filter(n => n !== 8), eight = potted.includes(8); const name = w === 'you' ? 'You' : 'The Landlord';
  let foul = '', win = null;
  const myGroup = G.groups[w]; const needEight = myGroup && S.leftBefore === 0;
  if (S.firstHit === null) foul = 'no ball hit';
  else if (S.firstHit === 8 && !needEight) foul = 'hit the 8 ball too early';
  else if (myGroup && !needEight && typeOf(S.firstHit) !== myGroup && S.firstHit !== 8) foul = 'hit the wrong group first';
  else if (myGroup && needEight && S.firstHit !== 8) foul = 'had to hit the 8 ball first';
  else if (!S.rail && objPotted.length === 0 && !eight) foul = 'no ball reached a rail';
  if (S.cueIn) foul = foul ? foul : 'scratched';
  if (S.cueIn && !foul.includes('scratch')) foul += ' and scratched';
  // the 8 ball
  if (eight) { if (S.brk && !S.cueIn) { respot8(); } else if (foul || !(needEight || (myGroup && S.leftBefore === 0))) win = o; else win = w; }
  if (win === null && !eight) { /* nothing */ }
  // assign groups
  if (!foul && !win && S.wasOpen && !S.brk && objPotted.length) { const g = typeOf(objPotted[0]); G.groups[w] = g; G.groups[o] = g === 'solid' ? 'stripe' : 'solid'; toast(`${name === 'You' ? 'You are' : 'The Landlord is'} ${g === 'solid' ? 'SOLIDS' : 'STRIPES'}`, 3); }
  const mine = potted.filter(n => n !== 8 && (G.groups[w] ? typeOf(n) === G.groups[w] : true)).length;
  if (w === 'you') G.potsYou += objPotted.length; else G.potsHim += objPotted.length;
  if (w === 'you' && objPotted.length) { addChips(2 * objPotted.length); if (S.brk && objPotted.length >= 2) { addChips(10); toast('Big break! +10 chips', 2.5); } }
  G.brk = false;
  if (win) return gameOver(win, foul ? `${name} ${foul}` : '');
  if (foul) { G.lastFoul = `${name} ${foul}`; G.turn = o; G.inHand = true; G.msg = `FOUL: ${name} ${foul}. ${o === 'you' ? 'You get' : 'Landlord gets'} ball in hand.`; SND.buzz(); toast(G.msg, 4); if (S.cueIn) respotCue(); if (w === 'him') say('pool_foul' + Math.floor(Math.random() * 2), 'Landlord', pick(['Blast. A foul.', 'Oh, bother.']), { ifQuiet: true }); }
  else if (mine > 0) { G.turn = w; G.inHand = false; G.msg = w === 'you' ? 'Nice pot! Shoot again.' : 'The Landlord potted one and carries on.'; SND.ding(); if (w === 'him') say('pool_pot' + Math.floor(Math.random() * 2), 'Landlord', pick(['Ha! In it goes.', 'Cheers, pockets.']), { ifQuiet: true }); }
  else { G.turn = o; G.inHand = false; G.msg = w === 'you' ? "No luck. Landlord's turn." : 'Your turn!'; }
  nextTurn(); }
function respot8() { const b = B[8]; b.on = true; b.drop = 0; b.m.visible = true; b.x = SPOT_FOOT[0]; b.z = 0; b.vx = b.vz = 0; syncMesh(b); toast('8 ball spotted again', 2.5); }
function respotCue() { cue.on = true; cue.drop = 0; cue.m.visible = true; cue.vx = cue.vz = 0; cue.x = SPOT_HEAD[0]; cue.z = 0; syncMesh(cue); }
function gameOver(winner, why) { G.phase = 'over'; G.charging = false; const win = winner === 'you'; G.msg = win ? 'YOU WIN! ' + (why ? '(' + why + ') ' : '') + 'Click to rack again.' : 'LANDLORD WINS' + (why ? ' (' + why + ')' : '') + '. Click to rack again.';
  if (win) { G.wins++; VRS.poolWins = (VRS.poolWins || 0) + 1; addChips(100); toast('You won the pool game!  +100 chips', 5); SND.win(); confetti(T.localToWorld(new THREE.Vector3(0, 1.8, CZ)), 180); say('pool_win', 'Landlord', pick(["Well played. You've been practising.", 'You beat me fair and square. Next round is on me. Pretend.']), { now: true }); }
  else { SND.lose(); say('pool_lose', 'Landlord', pick(['Better luck next time, love.', 'Years of practice, that.']), { now: true }); }
  saveVR(); }
function nextTurn() { if (G.turn === 'you') { G.phase = G.inHand ? 'place' : 'aim'; if (G.inHand) G.msg += ' Click on the table to place the cue ball.'; } else { G.phase = 'ai'; G.aiT = 1.1; G.ai = null; } }

// ---- the Landlord's shot choice ----
function clearLine(x0, z0, x1, z1, skip) { const dx = x1 - x0, dz = z1 - z0, l2 = dx * dx + dz * dz || 1; for (const b of B) { if (!b.on || skip.includes(b.n)) continue; const t = clamp(((b.x - x0) * dx + (b.z - z0) * dz) / l2, 0, 1), cx = x0 + dx * t, cz = z0 + dz * t; if (Math.hypot(b.x - cx, b.z - cz) < 2 * R * .98) return false; } return true; }
function aiChoose() {
  const grp = G.groups.him; let targets = B.filter(b => b.on && b.n > 0 && (grp ? (remain(grp) === 0 ? b.n === 8 : typeOf(b.n) === grp) : b.n !== 8)); if (!targets.length) targets = B.filter(b => b.on && b.n > 0);
  let best = null; for (const t of targets) for (const [px, pz] of POCKETS) { const tx = px * .97, tz = pz * .97; const dx = tx - t.x, dz = tz - t.z, dl = Math.hypot(dx, dz) || 1; const gx = t.x - dx / dl * 2 * R, gz = t.z - dz / dl * 2 * R; if (Math.abs(gx) > XS + .01 || Math.abs(gz) > ZS + .01) continue;
    const cx = gx - cue.x, cz = gz - cue.z, cl = Math.hypot(cx, cz) || 1; const cos = (cx * dx + cz * dz) / (cl * dl); if (cos < .3) continue; if (!clearLine(cue.x, cue.z, gx, gz, [0, t.n]) || !clearLine(t.x, t.z, tx, tz, [0, t.n])) continue;
    const score = cos * 2 - (cl + dl) * .5 + rnd(-.25, .25); if (!best || score > best.score) best = { score, t, gx, gz, cl, dl, cos }; }
  if (best) { const lead = G.potsHim - G.potsYou, sig = .022 - clamp(lead, -3, 3) * .002 + best.dl * .01; const ang = Math.atan2(best.gz - cue.z, best.gx - cue.x) + (Math.random() + Math.random() - 1) * sig * 1.7; return { ang, speed: clamp(1.35 + (best.cl + best.dl) * 1.35, 1.6, 5.4), spin: best.cos > .85 ? .25 : 0, target: best.t.n }; }
  const t = targets.reduce((a, b) => Math.hypot(a.x - cue.x, a.z - cue.z) < Math.hypot(b.x - cue.x, b.z - cue.z) ? a : b, targets[0]); return { ang: Math.atan2(t.z - cue.z, t.x - cue.x) + rnd(-.03, .03), speed: clamp(1.4 + Math.hypot(t.x - cue.x, t.z - cue.z) * 1.1, 1.6, 3.4), spin: 0, target: t.n }; }

// ---- cue stick and aim guides ----
const cueG = new THREE.Group(); T.add(cueG); { const s = new THREE.Mesh(new THREE.CylinderGeometry(.007, .0135, 1.05, 10), new THREE.MeshLambertMaterial({ color: '#d8b070' })); s.rotation.z = Math.PI / 2; s.position.x = -.525; cueG.add(s); const tip = new THREE.Mesh(new THREE.CylinderGeometry(.0072, .0072, .012, 8), new THREE.MeshLambertMaterial({ color: '#5aa0d0' })); tip.rotation.z = Math.PI / 2; tip.position.x = -.006; cueG.add(tip); const bt = new THREE.Mesh(new THREE.CylinderGeometry(.0145, .0145, .28, 10), new THREE.MeshLambertMaterial({ color: '#2a1a10' })); bt.rotation.z = Math.PI / 2; bt.position.x = -1.0; cueG.add(bt); }
const stripMat = new THREE.MeshBasicMaterial({ color: '#ffffff', transparent: true, opacity: .55, depthWrite: false, side: THREE.DoubleSide });
const strip = () => { const m = new THREE.Mesh(new THREE.PlaneGeometry(1, .006), stripMat.clone()); m.rotation.x = -Math.PI / 2; m.visible = false; T.add(m); return m; };
const lineA = strip(), lineB = strip(), lineC = strip();
const ghost = new THREE.Mesh(new THREE.RingGeometry(R * .88, R, 24), new THREE.MeshBasicMaterial({ color: '#ffffff', transparent: true, opacity: .6, depthWrite: false, side: THREE.DoubleSide })); ghost.rotation.x = -Math.PI / 2; ghost.visible = false; T.add(ghost);
function setStrip(m, x0, z0, x1, z1) { const l = Math.hypot(x1 - x0, z1 - z0); if (l < .004) { m.visible = false; return; } m.visible = true; m.scale.x = l; m.position.set((x0 + x1) / 2, TY + .004, CZ + (z0 + z1) / 2); const ang = Math.atan2(z1 - z0, x1 - x0); m.quaternion.setFromAxisAngle(new THREE.Vector3(0, 1, 0), -ang).multiply(new THREE.Quaternion().setFromEuler(new THREE.Euler(-Math.PI / 2, 0, 0))); }
function sweep(ox, oz, ax, az) { // first thing the cue ball would touch going from (ox,oz) along unit (ax,az)
  let bestT = 9, hit = null; for (const b of B) { if (!b.on || b === cue) continue; const fx = ox - b.x, fz = oz - b.z, bq = fx * ax + fz * az, c = fx * fx + fz * fz - 4 * R * R, disc = bq * bq - c; if (disc < 0) continue; const t = -bq - Math.sqrt(disc); if (t > 0 && t < bestT) { bestT = t; hit = b; } }
  for (const [lim, o, a] of [[XS, ox, ax], [-XS, ox, ax], [ZS, oz, az], [-ZS, oz, az]]) { if (Math.abs(a) < 1e-6) continue; const t = (lim - o) / a; if (t > 0 && t < bestT) { bestT = t; hit = null; } } return { t: bestT, hit }; }
function updateGuides(show, dt) {
  const a = G.aim, l = Math.hypot(a.x, a.z) || 1, ax = a.x / l, az = a.z / l;
  if (!show) { lineA.visible = lineB.visible = lineC.visible = ghost.visible = false; }
  else { const s = sweep(cue.x, cue.z, ax, az), gx = cue.x + ax * s.t, gz = cue.z + az * s.t; setStrip(lineA, cue.x + ax * R, cue.z + az * R, gx, gz); ghost.visible = true; ghost.position.set(gx, TY + .004, CZ + gz);
    if (s.hit) { const nx = s.hit.x - gx, nz = s.hit.z - gz, nl = Math.hypot(nx, nz) || 1; setStrip(lineB, s.hit.x, s.hit.z, s.hit.x + nx / nl * .32, s.hit.z + nz / nl * .32); const dot = ax * nx / nl + az * nz / nl, tx = ax - dot * nx / nl, tz = az - dot * nz / nl, tl = Math.hypot(tx, tz); if (tl > .02) setStrip(lineC, gx, gz, gx + tx / tl * .18 * (1 - Math.abs(dot) * .3), gz + tz / tl * .18 * (1 - Math.abs(dot) * .3)); else lineC.visible = false; } else { lineB.visible = lineC.visible = false; } }
  // the cue itself
  const showCue = (G.phase === 'aim' || G.phase === 'ai' || G.phase === 'roll') && cue.on; cueG.visible = showCue;
  if (showCue) { let pull = .03 + G.power * .26; if (G.phase === 'ai' && G.ai) pull = .03 + G.ai.pull * .26; if (G.phase === 'roll') { G.cueKick = Math.max(0, (G.cueKick || 0) - dt * 2.2); pull = -.02 * G.cueKick; if (G.cueKick <= 0) cueG.visible = false; } const ang = Math.atan2(az, ax); cueG.position.set(cue.x - ax * (R + .004 + pull), TY + R + .015 + pull * .12, CZ + cue.z - az * (R + .004 + pull)); cueG.rotation.set(0, -ang, -.06); } }

// ---- HUD board ----
const [hc, hg] = mkCanvas(1024, 320); const hudT = canvasTex(hc); const hud = new THREE.Mesh(new THREE.PlaneGeometry(1.5, 1.5 * 320 / 1024), new THREE.MeshBasicMaterial({ map: hudT, transparent: true })); hud.position.set(0, TY + .2, CZ - .93); hud.rotation.x = -.55; T.add(hud); box(hud, 1.56, 1.5 * 320 / 1024 + .05, .03, M('#4a2a14'), 0, 0, -.02);
let hudSig = '';
function drawHud() { const g = hg, sig = [G.phase, G.turn, G.groups.you, G.groups.him, G.msg, Math.round(G.power * 20), G.spin, B.map(b => b.on ? 1 : 0).join(''), VRS.poolWins].join('|'); if (sig === hudSig) return; hudSig = sig;
  g.fillStyle = '#151f1a'; g.fillRect(0, 0, 1024, 320); g.strokeStyle = '#d9a93e'; g.lineWidth = 8; g.strokeRect(6, 6, 1012, 308); g.textBaseline = 'middle';
  g.fillStyle = '#ffe08a'; g.font = `900 40px ${SANS}`; g.textAlign = 'left'; g.fillText('8-BALL POOL', 30, 44); g.textAlign = 'right'; g.fillStyle = '#9fb8a8'; g.font = `700 26px ${SANS}`; g.fillText(`Wins: ${VRS.poolWins || 0}   ·   R = draw  F = follow  C = centre`, 994, 44);
  const row = (y, label, who) => { g.textAlign = 'left'; g.fillStyle = G.turn === who && G.phase !== 'over' && G.phase !== 'idle' ? '#ffd54a' : '#f5f2e8'; g.font = `800 34px ${SANS}`; const grp = G.groups[who]; g.fillText(label + (grp ? (grp === 'solid' ? ' · SOLIDS' : ' · STRIPES') : ''), 30, y);
    const list = grp ? B.filter(b => b.n > 0 && b.n !== 8 && typeOf(b.n) === grp) : []; list.forEach((b, i) => { const cx = 430 + i * 74, cy = y; g.fillStyle = b.on ? '#f4f1e6' : '#26362e'; g.beginPath(); g.arc(cx, cy, 25, 0, 7); g.fill(); if (b.on) { g.fillStyle = colOf(b.n); if (b.n > 8) g.fillRect(cx - 25, cy - 10, 50, 20); else { g.beginPath(); g.arc(cx, cy, 25, 0, 7); g.fill(); } g.fillStyle = '#f4f1e6'; g.beginPath(); g.arc(cx, cy, 13, 0, 7); g.fill(); g.fillStyle = '#111'; g.font = `800 17px ${SANS}`; g.textAlign = 'center'; g.fillText(String(b.n), cx, cy + 1); } }); };
  row(104, 'YOU', 'you'); row(168, 'LANDLORD', 'him');
  g.textAlign = 'left'; g.fillStyle = '#f5f2e8'; g.font = `700 30px ${SANS}`; const wrapT = (t, x, y, w) => { const ws = t.split(' '); let l = ''; for (const wd of ws) { if (g.measureText(l + wd).width > w && l) { g.fillText(l, x, y); y += 36; l = ''; } l += wd + ' '; } g.fillText(l, x, y); }; wrapT(G.msg, 30, 236, 740);
  // power and spin
  g.fillStyle = '#2a3a30'; rr(g, 800, 120, 190, 26, 10); g.fill(); g.fillStyle = G.power > .8 ? '#ff5a3a' : '#ffd54a'; rr(g, 800, 120, 190 * G.power, 26, 10); g.fill(); g.fillStyle = '#9fb8a8'; g.font = `700 22px ${SANS}`; g.textAlign = 'center'; g.fillText('POWER', 895, 164);
  g.fillText('SPIN: ' + (G.spin > .1 ? 'follow' : G.spin < -.1 ? 'draw' : 'centre'), 895, 204); hudT.needsUpdate = true; }

// ---- input ----
const mouse = new THREE.Vector2(.3, -.2), caster = new THREE.Raycaster(); let mouseSeen = false, vrHand = null, vrWas = new Map();
const _inv = new THREE.Matrix4();
function toPlane(o, d) { // world ray -> table plane point (station-local x, z relative to the table centre)
  const lo = T.worldToLocal(o.clone()); _inv.copy(T.matrixWorld).invert(); const ld = d.clone().transformDirection(_inv); if (ld.y > -.02) return null; const u = (TY + R - lo.y) / ld.y; return { x: lo.x + ld.x * u, z: lo.z + ld.z * u - CZ }; }
function aimPoint() { if (renderer.xr.isPresenting) { const H = vrHand || HANDS.find(h => h.ctl && h.src && !h.isHand) || HANDS[0]; if (!H || !H.ctl) return null; const [o, d] = handRay(H); return toPlane(o, d); } caster.setFromCamera(mouse, camera); return toPlane(caster.ray.origin, caster.ray.direction); }
function isMine() { return RIG.at === 'pool'; }
function down() {
  if (G.phase === 'idle' || G.phase === 'over') { audio(); newGame(); return; }
  if (G.turn !== 'you') return;
  if (G.phase === 'place') { if (G.placeOK) { G.phase = 'aim'; G.inHand = false; G.msg = 'Cue ball placed. Line up your shot.'; SND.ding(); } else toast('Too close to another ball', 1.5); return; }
  if (G.phase === 'aim') { audio(); G.charging = true; G.power = 0; } }
function up() { if (G.phase === 'aim' && G.charging) { const p = G.power; G.charging = false; if (p < .04) { G.power = 0; return; } const sp = .6 + Math.pow(p, 1.15) * 8.2; startShot('you', G.aim.x, G.aim.z, sp, G.spin); G.power = 0; } }
renderer.domElement.addEventListener('pointermove', e => { const r = renderer.domElement.getBoundingClientRect(); mouse.set((e.clientX - r.left) / r.width * 2 - 1, -(e.clientY - r.top) / r.height * 2 + 1); mouseSeen = true; });
renderer.domElement.addEventListener('pointerdown', e => { if (e.button !== 0 || renderer.xr.isPresenting || !isMine()) return; const r = renderer.domElement.getBoundingClientRect(); mouse.set((e.clientX - r.left) / r.width * 2 - 1, -(e.clientY - r.top) / r.height * 2 + 1); down(); });
addEventListener('pointerup', e => { if (e.button === 0 && !renderer.xr.isPresenting && isMine()) up(); });
renderer.domElement.addEventListener('contextmenu', e => { if (isMine() && G.charging) { e.preventDefault(); G.charging = false; G.power = 0; } });
KEYS.push(e => { if (!isMine()) return; if (e.code === 'KeyF') { G.spin = clamp(G.spin + .5, -1, 1); } else if (e.code === 'KeyR') { G.spin = clamp(G.spin - .5, -1, 1); } else if (e.code === 'KeyC') G.spin = 0; else if (e.code === 'Space') { e.preventDefault(); if (G.phase === 'aim') { if (!G.charging) down(); } } });
addEventListener('keyup', e => { if (isMine() && e.code === 'Space') up(); });
function pollVR() { if (!renderer.xr.isPresenting) return; for (const H of HANDS) { const gp = H.src && H.src.gamepad, pr = !!(gp && gp.buttons[0] && gp.buttons[0].pressed), was = vrWas.get(H) || false; if (pr && !was) { vrHand = H; down(); } else if (!pr && was) { up(); } vrWas.set(H, pr); } }

// ---- frame ----
let acc = 0;
onFrame((dt, t) => {
  if (RIG.area !== 'pub') return; const near = RIG.at === 'pool'; hud.visible = true; drawHud();
  if (G.phase === 'roll' || G.phase === 'idle' || G.phase === 'over' || G.phase === 'ai' || G.phase === 'aim' || G.phase === 'place') { /* physics runs whenever something moves */ }
  // physics at fixed substeps
  acc = Math.min(acc + dt, .1); let moving = false; const h = 1 / 240; while (acc >= h) { moving = stepPhysics(h) || moving; acc -= h; if (G.shot) G.shot.t += h; }
  for (const b of B) { if (b.drop > 0) { b.drop -= dt; if (b.drop <= 0) { b.m.visible = false; } } if (b.m.visible) { syncMesh(b); const dx = b.x - b.px, dz = b.z - b.pz; if (b.on && (dx || dz)) { const dl = Math.hypot(dx, dz); const q = new THREE.Quaternion().setFromAxisAngle(new THREE.Vector3(dz, 0, -dx).normalize(), dl / R); b.m.quaternion.premultiply(q); } b.px = b.x; b.pz = b.z; } }
  if (G.phase === 'roll') { const anyMove = B.some(b => b.on && (b.vx || b.vz)); if (!anyMove && G.shot && G.shot.t > .3) { endShot(); } else if (G.shot && G.shot.t > 25) { for (const b of B) { b.vx = b.vz = 0; } } }
  if (near || G.phase === 'ai') { pollVR(); }
  // aiming
  if ((G.phase === 'aim' || G.phase === 'place') && G.turn === 'you' && near) { const p = aimPoint(); if (G.phase === 'place' && p) { const x = clamp(p.x, -XS, XS), z = clamp(p.z, -ZS, ZS); cue.x = x; cue.z = z; cue.vx = cue.vz = 0; G.placeOK = !B.some(b => b.on && b !== cue && Math.hypot(b.x - x, b.z - z) < 2 * R * 1.02) && (!G.brk || x < -L / 4 + .05); syncMesh(cue); G.msg = G.placeOK ? 'Place the cue ball and click.' : 'Too close to another ball.'; }
    else if (p) { const dx = p.x - cue.x, dz = p.z - cue.z; if (Math.hypot(dx, dz) > .03) { G.aim.x = dx; G.aim.z = dz; } }
    if (G.charging) { G.power = Math.min(1, G.power + dt * .8); if (G.power >= 1) G.power = 1; } }
  // the Landlord
  if (G.phase === 'ai') { G.aiT -= dt;
    if (G.inHand && G.aiT < .6 && cue.on) { G.inHand = false; let px = -L / 4, pz = rnd(-.15, .15); for (let k = 0; k < 20 && B.some(b => b.on && b !== cue && Math.hypot(b.x - px, b.z - pz) < 2.2 * R); k++) { px = rnd(-HX * .8, -.1); pz = rnd(-HZ * .7, HZ * .7); } cue.x = px; cue.z = pz; syncMesh(cue); }
    if (!G.ai && G.aiT <= 0) { const c = aiChoose(); G.ai = { ang: c.ang, speed: c.speed, spin: c.spin, t: 0, pull: 0, fired: false }; G.aim.x = Math.cos(c.ang); G.aim.z = Math.sin(c.ang); G.msg = 'The Landlord lines up a shot...'; }
    if (G.ai && !G.ai.fired) { const a = G.ai; a.t += dt; const pp = clamp((a.speed - .6) / 8.2, 0, 1); a.pull = Math.min(pp, a.t * .9) * (a.t < 1.1 ? 1 : 1); if (a.t > .9 + pp * .5) { a.fired = true; startShot('him', Math.cos(a.ang), Math.sin(a.ang), a.speed, a.spin); G.power = 0; } } }
  const showGuides = G.turn === 'you' && (G.phase === 'aim') && near; updateGuides(showGuides, dt);
  if (G.phase === 'ai' && G.ai && !G.ai.fired) { lineA.visible = lineB.visible = lineC.visible = ghost.visible = false; }
  if (G.phase === 'idle' && B[1].on) { /* waiting for the first click */ }
  void t; void moving; });

if (/debug/.test(location.search)) window.DBG = Object.assign(window.DBG || {}, { POOL: { G, B, newGame, startShot, stepPhysics, endShot, aiChoose, down, up, sweep, rack, get cue() { return cue; } } });
