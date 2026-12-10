import { person } from './life.js';
// Nanna's Slots: pull the lever with your hand. Same symbols and pays as the 2D game (3 ducks = jackpot + duck rain).
import { THREE, rnd, pick, clamp, SANS, SAVE, save, addChips, toast, UI, refillIfBroke, sfx, say, mkCanvas, canvasTex, rr, MAT, box, standee, station, PICK, GRABS, onFrame, KEYS, BUTTONS, RIG, pop, pulseAll, pulsePattern, confetti, me, STANDEES, WORLD } from './core.js';
import { makeBoard, railButton, btnText, BOARDS, BTNS, redraw } from './craps.js';

const st = station('slots', "NANNA'S SLOTS", 0, 5.2, Math.PI); const T = st.grp;
st.desk = [new THREE.Vector3(0, 1.55, .45), new THREE.Vector3(0, 1.15, -1.15)];
const SYMS = ['duck', 'hat', 'cake', 'art', 'saber', 'treat'], SYMW = { duck: 2, hat: 3, cake: 4, art: 4, saber: 5, treat: 6 };
const PAY3 = { duck: 150, hat: 40, cake: 20, art: 15, saber: 10, treat: 6 }, SYMNAME = { duck: 'Rubber Duck', hat: 'Trapper Hat', cake: "Jamie's Cake", art: 'Art Farm', saber: 'Lightsaber', treat: 'Dog Treat' };
const STRIP = (() => { const a = []; for (const s of SYMS) for (let i = 0; i < SYMW[s]; i++) a.push(s); for (let i = a.length - 1; i > 0; i--) { const j = Math.floor(Math.random() * (i + 1)); [a[i], a[j]] = [a[j], a[i]]; } return a; })();
const N = STRIP.length;
function slotPay(res, bet) { const [a, b, c] = res; if (a === b && b === c) return bet * PAY3[a]; const d = res.filter(x => x === 'duck').length; if (d === 2) return bet * 5; if (a === b) return bet * 2; if (d === 1) return bet; return 0; }
const BETS = [5, 10, 25, 50, 100]; const SL = { bet: 10, busy: false, t: 0, result: null, msg: '', lever: 0 };

// ---- cabinet ----
const red = new THREE.MeshPhongMaterial({ color: '#8a1428', shininess: 60 });
box(T, .82, 1.0, .55, red, 0, .5, 0); box(T, .86, .04, .6, MAT.gold, 0, 1.0, 0);
box(T, .82, .62, .66, red, 0, 1.33, -.2); box(T, .86, .04, .7, MAT.gold, 0, 1.66, -.2);
for (const y of [1.3 - .175, 1.3 + .175]) box(T, .76, .07, .07, MAT.dark, 0, y, .165); for (const x of [-.36, -.108, .108, .36]) box(T, Math.abs(x) > .2 ? .04 : .012, .36, .07, MAT.dark, x, 1.3, .165);
const shelf = box(T, .82, .05, .25, MAT.gold, 0, 1.0, .35); void shelf;
{ const [c, g] = mkCanvas(1024, 300); g.fillStyle = '#1a0610'; rr(g, 0, 0, 1024, 300, 40); g.fill(); g.lineWidth = 14; g.strokeStyle = '#ffd54a'; rr(g, 8, 8, 1008, 284, 34); g.stroke(); for (let i = 0; i < 28; i++) { g.fillStyle = i % 2 ? '#ffd54a' : '#ff4fa3'; g.beginPath(); g.arc(30 + i * 35.6, 20, 9, 0, 7); g.fill(); g.beginPath(); g.arc(30 + i * 35.6, 280, 9, 0, 7); g.fill(); }
  g.fillStyle = '#ff9fd6'; g.font = `900 120px ${SANS}`; g.textAlign = 'center'; g.textBaseline = 'middle'; g.fillText("NANNA'S SLOTS", 512, 120); g.font = `700 52px ${SANS}`; g.fillStyle = '#ffe08a'; g.fillText('3 ducks = JACKPOT (150x)', 512, 220);
  const top = new THREE.Mesh(new THREE.PlaneGeometry(.95, .28), new THREE.MeshBasicMaterial({ map: canvasTex(c), transparent: true })); top.position.set(0, 1.86, .05); T.add(top); }
// pay table on the lower door
{ const [c, g] = mkCanvas(700, 560); g.fillStyle = '#2a0a14'; g.fillRect(0, 0, 700, 560); g.strokeStyle = '#ffd54a'; g.lineWidth = 8; g.strokeRect(6, 6, 688, 548); g.fillStyle = '#ffe08a'; g.font = `900 46px ${SANS}`; g.textAlign = 'center'; g.fillText('PAYS (x your bet)', 350, 60);
  g.font = `700 36px ${SANS}`; g.textAlign = 'left'; let y = 120; for (const s of SYMS) { g.fillStyle = '#fff'; g.fillText(`3 × ${SYMNAME[s]}`, 40, y); g.textAlign = 'right'; g.fillStyle = '#ffd54a'; g.fillText(PAY3[s] + 'x', 660, y); g.textAlign = 'left'; y += 52; }
  g.fillStyle = '#cfe8d6'; g.font = `700 30px ${SANS}`; g.fillText('2 ducks 5x · first two match 2x · 1 duck 1x', 40, y + 20);
  const p = new THREE.Mesh(new THREE.PlaneGeometry(.66, .53), new THREE.MeshBasicMaterial({ map: canvasTex(c) })); p.position.set(0, .55, .277); T.add(p); }

// ---- reels ----
const IMG = {}; const load = n => new Promise(r => { const i = new Image(); i.onload = () => r(IMG[n] = i); i.onerror = () => r(null); i.src = 'img/' + n + '.webp'; });
const [stripC, SG] = mkCanvas(N * 160, 410); const stripT = canvasTex(stripC); stripT.wrapS = THREE.RepeatWrapping;
function drawSym(x, id, s) { x.save();
  if (id === 'duck' && IMG.duck) x.drawImage(IMG.duck, -s * .42, -s * .34, s * .84, s * .66);
  else if (id === 'hat' && IMG.hat) x.drawImage(IMG.hat, -s * .4, -s * .32, s * .8, s * .62);
  else if (id === 'art' && IMG.artfarm) { x.fillStyle = '#fff6e0'; x.beginPath(); x.arc(0, 0, s * .44, 0, 7); x.fill(); x.drawImage(IMG.artfarm, -s * .3, -s * .33, s * .6, s * .65); }
  else if (id === 'cake') { const u = s / 100; x.lineWidth = 3 * u; x.strokeStyle = '#2a140a'; x.beginPath(); x.moveTo(-40 * u, 30 * u); x.lineTo(42 * u, 30 * u); x.lineTo(42 * u, -22 * u); x.lineTo(-40 * u, 6 * u); x.closePath(); x.fillStyle = '#5a2e17'; x.fill(); x.stroke();
    for (const y of [14, 40]) { x.fillStyle = '#d9a35a'; x.fillRect(-38 * u, (24 - y * .9) * u, 78 * u, 6 * u); } x.fillStyle = '#3a1a0a'; x.beginPath(); x.moveTo(-40 * u, 6 * u); x.lineTo(42 * u, -22 * u); x.lineTo(42 * u, -30 * u); x.lineTo(-40 * u, -2 * u); x.closePath(); x.fill(); }
  else if (id === 'saber') { x.rotate(-.75); x.shadowColor = '#4fc3ff'; x.shadowBlur = s * .2; x.strokeStyle = '#4fc3ff'; x.lineCap = 'round'; x.lineWidth = s * .13; x.beginPath(); x.moveTo(-s * .05, 0); x.lineTo(s * .45, 0); x.stroke(); x.shadowBlur = 0; x.strokeStyle = '#fff'; x.lineWidth = s * .05; x.stroke(); x.fillStyle = '#c3c8d2'; x.fillRect(-s * .38, -s * .07, s * .34, s * .14); }
  else if (id === 'treat') { const u = s / 100; x.rotate(-.4); x.fillStyle = '#d9a35a'; x.strokeStyle = '#6b4320'; x.lineWidth = 3 * u; for (const a of [-30, 30]) for (const b of [-11, 11]) { x.beginPath(); x.arc(a * u, b * u, 13 * u, 0, 7); x.fill(); x.stroke(); } x.fillRect(-30 * u, -9 * u, 60 * u, 18 * u); }
  x.restore(); }
function drawStrip() { SG.fillStyle = '#fffaf0'; SG.fillRect(0, 0, N * 160, 410); STRIP.forEach((s, k) => { SG.save(); SG.translate(k * 160 + 80, 205); SG.rotate(-Math.PI / 2); drawSym(SG, s, 155); SG.restore(); SG.fillStyle = '#e8d8b8'; SG.fillRect(k * 160, 0, 3, 410); }); stripT.needsUpdate = true; }
drawStrip(); Promise.all(['duck', 'hat', 'artfarm'].map(load)).then(drawStrip);
const reelGeo = new THREE.CylinderGeometry(.3, .3, .2, 96, 1, true); reelGeo.rotateZ(Math.PI / 2);
const reelMat = new THREE.MeshPhongMaterial({ map: stripT, shininess: 40 });
const REELS = [-.215, 0, .215].map(x => { const m = new THREE.Mesh(reelGeo, reelMat); m.position.set(x, 1.3, -.12); T.add(m); return { m, a: 0, spin: false, from: 0, to: 0, st: 0 }; });
const symAngle = k => 2 * Math.PI * (k + .5) / N;
const glass = new THREE.Mesh(new THREE.PlaneGeometry(.64, .24), new THREE.MeshPhongMaterial({ color: '#ffffff', transparent: true, opacity: .12, shininess: 120 })); glass.position.set(0, 1.3, .19); T.add(glass);
const payline = box(T, .64, .006, .004, new THREE.MeshBasicMaterial({ color: '#ff3b3b' }), 0, 1.3, .19); void payline;

// ---- the lever (grab the ball and pull it down) ----
const pivot = new THREE.Group(); pivot.position.set(.47, 1.15, .05); T.add(pivot);
const arm = new THREE.Mesh(new THREE.CylinderGeometry(.015, .015, .38), MAT.gold); arm.position.y = .19; pivot.add(arm);
const knob = new THREE.Mesh(new THREE.SphereGeometry(.05, 18, 14), new THREE.MeshPhongMaterial({ color: '#e8343f', shininess: 90 })); knob.position.y = .4; pivot.add(knob); PICK.push(knob);
box(T, .05, .12, .12, MAT.gold, .44, 1.15, .05);
let leverPull = null; knob.userData.click = () => { if (!leverPull) { SL.lever = 1; pull(); } };
GRABS.push({ mesh: knob, near: pW => knob.getWorldPosition(new THREE.Vector3()).distanceTo(pW) < .12, can: () => !SL.busy, why: () => toast('The reels are still spinning!'),
  grab(src) { leverPull = { y0: T.worldToLocal(src.id === 'mouse' ? knob.getWorldPosition(new THREE.Vector3()) : src.hist.length ? src.hist[src.hist.length - 1].p.clone() : knob.getWorldPosition(new THREE.Vector3())).y }; sfx('tick'); },
  hold(src, pW) { if (!leverPull) return; const y = T.worldToLocal(pW.clone()).y; SL.lever = clamp((leverPull.y0 - y) / .3, 0, 1); if (SL.lever > .85 && !SL.busy) { pulseAll(.8, 60); pull(); } },
  release() { leverPull = null; if (!SL.busy && SL.lever > .5) pull(); },
  mousePlane: () => { const n = new THREE.Vector3(0, 0, 1).applyQuaternion(T.getWorldQuaternion(new THREE.Quaternion())); return new THREE.Plane().setFromNormalAndCoplanarPoint(n, knob.getWorldPosition(new THREE.Vector3())); } });

// ---- Nanna ----
const NAN = standee(T, 'mom', 1.45, -.85, .35, { y: .2 }); person(NAN, 'mom');
function pickResult() { const r = () => STRIP[Math.floor(Math.random() * N)]; let res = [r(), r(), r()]; if ((SAVE.sinceJack || 0) > 70 && Math.random() < .04) res = ['duck', 'duck', 'duck']; return res; }
function pull() { if (SL.busy) return;
  if (SAVE.chips < SL.bet) { if (!refillIfBroke()) { SL.bet = BETS.filter(b => b <= SAVE.chips).pop() || 5; toast('Bet lowered to ' + SL.bet); BTNS.forEach(redraw); } return; }
  addChips(-SL.bet); SL.busy = true; SL.t = 0; SL.result = pickResult(); SL.msg = ''; SAVE.spins = (SAVE.spins || 0) + 1; SAVE.sinceJack = (SAVE.sinceJack || 0) + 1; save(); sfx('stop');
  for (const r of REELS) { r.spin = true; r.st = 0; }
  const roll = Math.random(); if (SAVE.spins === 1) say('slot_spin', 'Slot Bot', 'Spin me, Nanna! Spin me!', { ifQuiet: true }); else if (roll < .12) say('mom_lucky', 'Nanna', 'Come on, ducks! Mama needs a jackpot!', { ifQuiet: true }); else if (roll < .2) say('mom_spin', 'Nanna', 'Just one more spin, dears. I can feel it!', { ifQuiet: true });
  UI.dirty = true; }
const DUCKS = [];
function duckRain(n) { for (let i = 0; i < n; i++) { const s = standee(WORLD, 'duck', rnd(.15, .3), 0, 0, { flat: true }); const p = T.localToWorld(new THREE.Vector3(rnd(-2.5, 2.5), rnd(3, 6), rnd(-1, 2.5))); WORLD.worldToLocal(p); s.grp.position.copy(p); DUCKS.push({ s, vy: rnd(-1.5, -.5), spin: rnd(-3, 3) }); } }
function settle() { SL.busy = false; const res = SL.result, win = slotPay(res, SL.bet); SL.msg = res.map(s => SYMNAME[s]).join(' · ');
  if (res.every(s => s === 'duck')) { SAVE.jackpots = (SAVE.jackpots || 0) + 1; SAVE.sinceJack = 0; save(); say('slot_jackpot', 'Slot Bot', 'Jackpot! Jackpot!', { now: true }); say('mom_winner', 'Nanna', 'Winner, winner! Ducks for everybody!'); pop(T, 'JACKPOT!', 0, 2.25, .3, 1.6, 4); duckRain(40); sfx('big'); pulsePattern([[1, 200, 0], [1, 200, 300], [1, 400, 600]]); }
  else if (win) { say('slot_win', 'Slot Bot', 'Winner! Winner!', { ifQuiet: true }); sfx(win >= SL.bet * 10 ? 'big' : 'win'); pulsePattern([[.5, 60, 0], [.8, 80, 130]]); if (win >= SL.bet * 10) confetti(T.localToWorld(new THREE.Vector3(0, 1.8, .3)), 100); }
  else if (Math.random() < .3) say('slot_again', 'Slot Bot', 'So close! Spin me again!', { ifQuiet: true });
  if (win) { addChips(win); SL.msg += `  ·  WIN ${win}!`; } else refillIfBroke(); UI.dirty = true; }
onFrame((dt, t) => {
  if (!leverPull) SL.lever = Math.max(0, SL.lever - dt * 2.5); pivot.rotation.x = SL.lever * 1.25;
  if (SL.busy) { SL.t += dt; let allDone = true;
    REELS.forEach((r, i) => { const stopAt = .9 + i * .45;
      if (r.spin) { r.a += dt * 14; if (Math.floor(r.a / (2 * Math.PI / N)) !== Math.floor((r.a - dt * 14) / (2 * Math.PI / N))) sfx('tick');
        if (SL.t > stopAt) { const idxs = STRIP.map((s, j) => s === SL.result[i] ? j : -1).filter(j => j >= 0), k = pick(idxs); let to = symAngle(k); while (to < r.a + Math.PI) to += 2 * Math.PI; r.spin = false; r.from = r.a; r.to = to; r.st = 0; } allDone = false; }
      else if (r.st < 1) { r.st = Math.min(1, r.st + dt * 2.2); const u = 1 - Math.pow(1 - r.st, 3); r.a = r.from + (r.to - r.from) * u + Math.sin(r.st * Math.PI) * .04; if (r.st >= 1) { r.a = r.to; sfx('stop'); pulseAll(.4, 30); } else allDone = false; } });
    if (allDone) settle(); }
  REELS.forEach(r => { r.m.rotation.x = r.a; });
  NAN.grp.position.y = .2 + Math.sin(t * 1.3) * .04;
  for (let i = DUCKS.length - 1; i >= 0; i--) { const d = DUCKS[i]; d.vy -= 2 * dt; d.s.grp.position.y += d.vy * dt; d.s.mesh.rotation.z += d.spin * dt; if (d.s.grp.position.y < 0) { if (Math.random() < .3) sfx('quack'); d.s.grp.parent.remove(d.s.grp); STANDEES.splice(STANDEES.indexOf(d.s), 1); DUCKS.splice(i, 1); } }
});

// ---- bet buttons on the shelf + board ----
BETS.forEach((b, i) => railButton(T, .1, -.28 + i * .14, 1.04, .38, (x, Wc, Hc) => { const s = SL.bet === b; x.fillStyle = s ? '#ffd54a' : '#f3d9b0'; x.font = `900 ${b >= 100 ? 66 : 80}px ${SANS}`; x.fillText(String(b), Wc / 2, Hc / 2 + 4); if (s) { x.strokeStyle = '#ffd54a'; x.lineWidth = 14; x.strokeRect(8, 8, Wc - 16, Hc - 16); } }, () => { if (!SL.busy) { SL.bet = b; BTNS.forEach(redraw); UI.dirty = true; } }, .35));
railButton(T, .3, 0, .9, .45, btnText('SPIN', 'or pull the lever'), () => pull(), .35);
BOARDS.push(makeBoard(T, -1.15, 1.45, -.3, .5, "NANNA'S SLOTS", () => ({ right: 'Bet: ' + SL.bet, sub: `Jackpots: ${SAVE.jackpots || 0}`, subR: '', msg: SL.busy ? 'Spinning...' : SL.msg || 'Pick a bet, then pull the lever!' })));
st.onEnter = () => say('mom_lever', 'Nanna', 'Pull the lever, dear! Mama needs a jackpot!', { ifQuiet: true });
KEYS.push(e => { if (RIG.at !== 'slots') return; if (e.code === 'Space' || e.code === 'Enter') { e.preventDefault(); SL.lever = 1; pull(); } });
BUTTONS.push(k => { if (RIG.at !== 'slots') return; if (k === 'a') { SL.lever = 1; pull(); } });
if (/debug/.test(location.search)) window.DBG = Object.assign(window.DBG || {}, { SL, pull, REELS, STRIP, forceSlots: r => { SL.result = r; } });
void me;
