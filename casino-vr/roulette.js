// Roulette with the TRAPPER HAT pocket. Same bets and payouts as the 2D game. Flick the wheel to spin it.
import { THREE, rnd, clamp, pick, SANS, SAVE, addChips, toast, UI, refillIfBroke, sfx, say, mkCanvas, canvasTex, rr, MAT, box, standee, station, PICK, GRABS, confetti, pop, pulseAll, pulsePattern, onFrame, KEYS, BUTTONS, RIG, me } from './core.js';
import { makeBoard, railButton, btnText, chipButton, chipStack, DEN, BOARDS, LEAVERS, BTNS, redraw, hoverMarks } from './craps.js';
import { crowd } from './family.js';
import { send, onNet } from './net.js';

const st = station('roulette', 'ROULETTE', -4.6, .6, Math.PI / 2); const T = st.grp;
const FY = .76, RY = .86, HX = 1.6, HZ = .55, RAILW = .12;
box(T, 2 * HX + 2 * RAILW, FY - .02, 2 * HZ + 2 * RAILW, MAT.wood, 0, (FY - .02) / 2, 0);
box(T, 2 * HX + 2 * RAILW + .02, RY - FY, RAILW, MAT.leather, 0, (FY + RY) / 2, HZ + RAILW / 2); box(T, 2 * HX + 2 * RAILW + .02, RY - FY, RAILW, MAT.wood, 0, (FY + RY) / 2, -HZ - RAILW / 2);
box(T, RAILW, RY - FY, 2 * HZ, MAT.wood, -HX - RAILW / 2, (FY + RY) / 2, 0); box(T, RAILW, RY - FY, 2 * HZ, MAT.wood, HX + RAILW / 2, (FY + RY) / 2, 0);
box(T, 2 * HX, .012, .012, MAT.gold, 0, RY + .002, HZ + .004);
const lamp = new THREE.PointLight('#ffe2a8', 4, 5, 1.4); lamp.position.set(0, 2.5, 0); T.add(lamp);

// ---- rules (from the 2D game) ----
const REDS = new Set([1, 3, 5, 7, 9, 12, 14, 16, 18, 19, 21, 23, 25, 27, 30, 32, 34, 36]);
const WHEEL = [0, 32, 15, 19, 4, 21, 2, 25, 17, 34, 6, 27, 13, 36, 11, 30, 8, 23, 10, 'H', 5, 24, 16, 33, 1, 20, 14, 31, 9, 22, 18, 29, 7, 28, 12, 35, 3, 26];
const GMULT = { sp: 18, st: 12, tr: 12, co: 9, sl: 6 };
const gParse = k => { const [t, l] = k.slice(1).split(':'); return { t, nums: l.split('-').map(Number) }; };
function betWins(k, p) {
  if (k === 'hat') return p === 'H' ? 51 : 0; if (k[0] === 'g') { const g = gParse(k); return g.nums.includes(p) ? GMULT[g.t] : 0; } if (k[0] === 'n') return +k.slice(1) === p ? 36 : 0;
  if (p === 0 || p === 'H') return 0; if (k === 'red') return REDS.has(p) ? 2 : 0; if (k === 'black') return !REDS.has(p) ? 2 : 0;
  if (k === 'odd') return p % 2 ? 2 : 0; if (k === 'even') return p % 2 ? 0 : 2; if (k === 'low') return p <= 18 ? 2 : 0; if (k === 'high') return p >= 19 ? 2 : 0;
  if (k[0] === 'd') return Math.ceil(p / 12) === +k[1] ? 3 : 0; if (k.startsWith('col')) return (p % 3 || 3) === +k[3] ? 3 : 0; return 0; }
const RO = { bets: {}, denom: 25, busy: false, take: false, hist: [], msg: '', staked: 0, last: {}, fam: [] };
const betTotal = () => Object.values(RO.bets).reduce((a, b) => a + b, 0);

// ---- layout (canvas) ----
const CW = 2048, CH = 940, LX0 = -HX + .78; // layout covers local x from LX0 to HX
const LW = HX - LX0; const [fc, FG] = mkCanvas(CW, CH); const ft = canvasTex(fc);
const felt = new THREE.Mesh(new THREE.PlaneGeometry(LW, 2 * HZ), new THREE.MeshLambertMaterial({ map: ft })); felt.rotation.x = -Math.PI / 2; felt.position.set(LX0 + LW / 2, FY, 0); T.add(felt); PICK.push(felt);
const felt2 = new THREE.Mesh(new THREE.PlaneGeometry(.78, 2 * HZ), new THREE.MeshLambertMaterial({ color: '#0d6a36' })); felt2.rotation.x = -Math.PI / 2; felt2.position.set(-HX + .39, FY - .001, 0); T.add(felt2);
const toLocal = (px, py) => new THREE.Vector3(LX0 + px / CW * LW, FY, py / CH * 2 * HZ - HZ);
const toCanvas = v => [(v.x - LX0) / LW * CW, (v.z + HZ) / (2 * HZ) * CH];
const BX = 260, BY = 60, CWc = 130, CHc = 140;
const REG = {}; // key -> [x,y,w,h]
for (let c = 0; c < 12; c++) for (let r = 0; r < 3; r++) REG['n' + (c * 3 + 3 - r)] = [BX + c * CWc, BY + r * CHc, CWc, CHc];
REG.n0 = [120, BY, 140, 3 * CHc]; for (let r = 0; r < 3; r++) REG['col' + (3 - r)] = [BX + 12 * CWc, BY + r * CHc, 140, CHc];
for (let d = 1; d <= 3; d++) REG['d' + d] = [BX + (d - 1) * 4 * CWc, BY + 3 * CHc, 4 * CWc, 120];
['low', 'even', 'red', 'black', 'odd', 'high'].forEach((k, i) => REG[k] = [BX + i * 2 * CWc, BY + 3 * CHc + 120, 2 * CWc, 120]);
REG.hat = [BX, BY + 3 * CHc + 250, 6 * CWc, 150];
const HOT = []; { const add = (t, nums, x, y, w, h) => HOT.push({ k: 'g' + t + ':' + nums.slice().sort((a, b) => a - b).join('-'), x: x - w / 2, y: y - h / 2, w, h, cx: x, cy: y });
  for (let c = 0; c < 12; c++) { const n = c * 3 + 3; add('st', [n, n - 1, n - 2], BX + c * CWc + CWc / 2, BY, 60, 36); if (c < 11) add('sl', [n, n - 1, n - 2, n + 3, n + 2, n + 1], BX + (c + 1) * CWc, BY, 36, 36);
    for (let r = 0; r < 3; r++) { const m = n - r; if (r < 2) add('sp', [m, m - 1], BX + c * CWc + CWc / 2, BY + (r + 1) * CHc, 60, 36); if (c < 11) add('sp', [m, m + 3], BX + (c + 1) * CWc, BY + r * CHc + CHc / 2, 36, 60); if (c < 11 && r < 2) add('co', [m, m - 1, m + 3, m + 2], BX + (c + 1) * CWc, BY + (r + 1) * CHc, 36, 36); } }
  add('sp', [0, 3], BX, BY + CHc / 2, 32, 56); add('sp', [0, 2], BX, BY + CHc * 1.25, 32, 50); add('tr', [0, 2, 3], BX, BY + CHc, 32, 32); }
function keyAt(px, py) { for (const h of HOT) if (px >= h.x && px <= h.x + h.w && py >= h.y && py <= h.y + h.h) return h.k; for (const k in REG) { const [x, y, w, h] = REG[k]; if (px >= x && px <= x + w && py >= y && py <= y + h) return k; } return null; }
function spot(k) { const h = HOT.find(o => o.k === k); if (h) return [h.cx, h.cy]; const [x, y, w, hh] = REG[k]; return [x + w / 2, y + hh / 2]; }
const keyOfHit = hit => keyAt(...toCanvas(T.worldToLocal(hit.point.clone())));
const HOVER = {}; let dirtyFelt = true, dirtyChips = true;
const HL = hoverMarks(T, FY + .002);
function showHL(src) { const k = HOVER[src]; if (!k || RO.busy) return HL(src, null); const h = HOT.find(o => o.k === k);
  const [x, y, w, hh] = h ? [h.cx - 30, h.cy - 30, 60, 60] : REG[k], a = toLocal(x, y), b = toLocal(x + w, y + hh); HL(src, [a.x, a.z, b.x, b.z]); }
felt.userData.hover = (hit, src) => { const k = hit ? keyOfHit(hit) : null; if (HOVER[src] !== k) { HOVER[src] = k; showHL(src); } };
felt.userData.click = hit => bet(keyOfHit(hit));
const label = k => k === 'hat' ? 'Trapper Hat' : k[0] === 'n' ? k.slice(1) : k;
function bet(k) { if (!k) return; if (RO.busy) { toast('No more bets! Wait for the ball.'); sfx('back'); return; }
  if (RO.take) { if (!RO.bets[k]) { toast('No chips there to take back'); return; } const v = Math.min(RO.denom, RO.bets[k]); RO.bets[k] -= v; if (!RO.bets[k]) delete RO.bets[k]; addChips(v); }
  else { if (SAVE.chips < RO.denom) { if (!refillIfBroke()) toast('Not enough chips for that chip. Pick a smaller one.'); return; } addChips(-RO.denom); RO.bets[k] = (RO.bets[k] || 0) + RO.denom; RO.msg = ''; dolly.visible = false; }
  sfx('chip'); pulseAll(.15, 15); dirtyChips = dirtyFelt = true; UI.dirty = true; }
function drawFelt() { dirtyFelt = false; const g = FG, hov = new Set();
  g.fillStyle = '#0f6a37'; g.fillRect(0, 0, CW, CH); g.textAlign = 'center'; g.textBaseline = 'middle';
  const cell = (k, fill, txt, size = 58, col = '#fff') => { const [x, y, w, h] = REG[k]; g.fillStyle = fill; g.fillRect(x, y, w, h); if (hov.has(k)) { g.fillStyle = 'rgba(255,213,74,.35)'; g.fillRect(x, y, w, h); } g.strokeStyle = '#fff'; g.lineWidth = 4; g.strokeRect(x, y, w, h); g.fillStyle = col; g.font = `900 ${size}px ${SANS}`; g.fillText(txt, x + w / 2, y + h / 2 + 3); };
  for (let n = 1; n <= 36; n++) cell('n' + n, REDS.has(n) ? '#b81d2a' : '#151515', String(n));
  cell('n0', '#1a8a3a', '0', 70); for (let k = 1; k <= 3; k++) cell('col' + k, 'rgba(0,0,0,.15)', '2 to 1', 34);
  cell('d1', 'rgba(0,0,0,.12)', '1st 12', 46); cell('d2', 'rgba(0,0,0,.12)', '2nd 12', 46); cell('d3', 'rgba(0,0,0,.12)', '3rd 12', 46);
  cell('low', 'rgba(0,0,0,.12)', '1-18', 44); cell('even', 'rgba(0,0,0,.12)', 'EVEN', 44); cell('red', '#b81d2a', '◆ RED', 44); cell('black', '#151515', '◆ BLACK', 44); cell('odd', 'rgba(0,0,0,.12)', 'ODD', 44); cell('high', 'rgba(0,0,0,.12)', '19-36', 44);
  cell('hat', '#7a4a26', 'TRAPPER HAT  ·  pays 50 to 1', 50, '#ffe08a');
  for (const h of HOT) if (hov.has(h.k)) { g.fillStyle = 'rgba(255,213,74,.85)'; g.beginPath(); g.arc(h.cx, h.cy, 20, 0, 7); g.fill(); }
  g.fillStyle = '#e8c35a'; g.font = `900 44px ${SANS}`; g.fillText('flick the wheel to spin', 1450, 760); g.font = `700 30px ${SANS}`; g.fillText('or press SPIN', 1450, 805);
  ft.needsUpdate = true; }
const CHIPS = new THREE.Group(); T.add(CHIPS);
// the dolly: the dealer's marker on the winning number
const dolly = new THREE.Group(); { const b = new THREE.Mesh(new THREE.CylinderGeometry(.018, .022, .05, 16), MAT.gold); b.position.y = .025; dolly.add(b); const t = new THREE.Mesh(new THREE.SphereGeometry(.022, 16, 12), new THREE.MeshPhongMaterial({ color: '#fff', shininess: 90 })); t.position.y = .06; dolly.add(t); }
dolly.visible = false; T.add(dolly);
// family bets with their own coloured roulette chips (like a real table: every player has a colour)
const FAMC = { leanne: '#8b3fd9', jamie: '#19a7a0' }, famGeo = new THREE.CylinderGeometry(.026, .026, .006, 20), FAMCH = new THREE.Group(); T.add(FAMCH);
const famMat = {}; for (const c in FAMC) famMat[c] = new THREE.MeshPhongMaterial({ color: FAMC[c], shininess: 50 });
const FAMBETS = { leanne: () => pick([['n17', 2], ['red', 4], ['n17', 2], ['d2', 3], ['gsp:17-20', 2]]), jamie: () => pick([['hat', 2], ['black', 4], ['d1', 3], ['n9', 2], ['odd', 3]]) };
function famBet() { RO.fam = []; while (FAMCH.children.length) FAMCH.remove(FAMCH.children[0]);
  for (const p of CROWD.people) { const f = FAMBETS[p.c]; if (!f) continue; const [k, n] = f(); RO.fam.push({ c: p.c, k, n, p }); const [px, py] = spot(k), at = toLocal(px + (p.c === 'leanne' ? -22 : 22), py - 22);
    for (let i = 0; i < n; i++) { const m = new THREE.Mesh(famGeo, famMat[p.c]); m.position.set(at.x, FY + .003 + i * .0062, at.z); FAMCH.add(m); } } }
// the marquee: last results down a lit tower, with hot and cold numbers, like the real ones
const [mqC, MQ] = mkCanvas(512, 1024), mqT = canvasTex(mqC);
{ const m = new THREE.Mesh(new THREE.PlaneGeometry(.42, .84), new THREE.MeshBasicMaterial({ map: mqT })); m.position.set(-.35, 1.72, -.92); T.add(m);
  const fr = new THREE.Mesh(new THREE.BoxGeometry(.46, .88, .05), MAT.gold); fr.position.z = -.03; m.add(fr); const pole = new THREE.Mesh(new THREE.CylinderGeometry(.025, .025, .5), MAT.gold); pole.position.set(0, -.6, -.05); m.add(pole); }
const ALL = []; // longer history for hot and cold
function drawMarquee() { const g = MQ; g.fillStyle = '#12060c'; g.fillRect(0, 0, 512, 1024); g.textAlign = 'center'; g.textBaseline = 'middle';
  g.fillStyle = '#ffd54a'; g.font = `900 52px ${SANS}`; g.fillText('LAST 12', 256, 50);
  RO.hist.slice(0, 12).forEach((p, i) => { const col = p === 'H' ? '#c98a3a' : p === 0 ? '#1fae4a' : REDS.has(p) ? '#e0303e' : '#eee'; const x = p === 'H' || p === 0 ? 256 : REDS.has(p) ? 150 : 362, y = 115 + i * 58;
    if (i === 0) { g.fillStyle = 'rgba(255,213,74,.2)'; g.fillRect(20, y - 27, 472, 54); } g.fillStyle = col; g.font = `900 ${i === 0 ? 54 : 46}px ${SANS}`; g.fillText(p === 'H' ? 'HAT' : String(p), x, y); });
  const cnt = {}; for (const p of ALL) cnt[p] = (cnt[p] || 0) + 1; const hot = Object.keys(cnt).sort((a, b) => cnt[b] - cnt[a]).slice(0, 3), cold = [...Array(37).keys()].filter(n => !cnt[n]).slice(0, 3);
  g.fillStyle = '#ff7a3a'; g.font = `800 36px ${SANS}`; g.fillText('HOT  ' + (hot.length ? hot.map(h => h === 'H' ? 'HAT' : h).join(' · ') : '-'), 256, 845);
  g.fillStyle = '#7fd3ff'; g.fillText('COLD  ' + (ALL.length ? cold.join(' · ') : '-'), 256, 905); g.fillStyle = '#bba'; g.font = `600 26px ${SANS}`; g.fillText(`last ${ALL.length} spins`, 256, 965); mqT.needsUpdate = true; }
drawMarquee();
function rebuildChips() { dirtyChips = false; while (CHIPS.children.length) CHIPS.remove(CHIPS.children[0]); for (const k in RO.bets) chipStack(CHIPS, RO.bets[k], toLocal(...spot(k))); }

// ---- the wheel ----
const WC = new THREE.Vector3(-HX + .4, FY, -.02); const POCKET_R = .245, TRACK_R = .335, STEP = Math.PI * 2 / 38;
const bowl = new THREE.Mesh(new THREE.CylinderGeometry(.4, .37, .09, 48, 1, true), new THREE.MeshPhongMaterial({ color: '#5a2a10', side: THREE.DoubleSide })); bowl.position.copy(WC).setY(FY + .045); T.add(bowl);
const rim = new THREE.Mesh(new THREE.TorusGeometry(.4, .012, 8, 64), MAT.gold); rim.rotation.x = Math.PI / 2; rim.position.copy(WC).setY(FY + .09); T.add(rim);
const track = new THREE.Mesh(new THREE.RingGeometry(.3, .4, 64), new THREE.MeshPhongMaterial({ color: '#3a1a08' })); track.rotation.x = -Math.PI / 2; track.position.copy(WC).setY(FY + .05); T.add(track);
const wheel = new THREE.Group(); wheel.position.copy(WC).setY(FY + .04); T.add(wheel);
{ const [c, g] = mkCanvas(1024, 1024); const C = 512; g.fillStyle = '#5a2a10'; g.fillRect(0, 0, 1024, 1024);
  WHEEL.forEach((p, i) => { const a0 = i * STEP - STEP / 2, a1 = i * STEP + STEP / 2; g.beginPath(); g.moveTo(C, C); g.arc(C, C, 505, -a1, -a0); g.closePath(); g.fillStyle = p === 0 ? '#1a8a3a' : p === 'H' ? '#8a5a2a' : REDS.has(p) ? '#c41d2a' : '#151515'; g.fill(); g.strokeStyle = '#d9a93e'; g.lineWidth = 3; g.stroke();
    g.save(); g.translate(C + Math.cos(i * STEP) * 450, C - Math.sin(i * STEP) * 450); g.rotate(-i * STEP + Math.PI / 2); g.fillStyle = '#fff'; g.font = `900 ${p === 'H' ? 30 : 40}px ${SANS}`; g.textAlign = 'center'; g.textBaseline = 'middle'; g.fillText(p === 'H' ? 'HAT' : String(p), 0, 0); g.restore(); });
  g.fillStyle = '#c99a3a'; g.beginPath(); g.arc(C, C, 330, 0, 7); g.fill(); g.strokeStyle = '#7a4a10'; g.lineWidth = 6; for (let i = 0; i < 8; i++) { g.beginPath(); g.moveTo(C, C); g.lineTo(C + Math.cos(i * Math.PI / 4) * 330, C + Math.sin(i * Math.PI / 4) * 330); g.stroke(); }
  g.fillStyle = '#ffe08a'; g.beginPath(); g.arc(C, C, 90, 0, 7); g.fill();
  const head = new THREE.Mesh(new THREE.CircleGeometry(.3, 64), new THREE.MeshPhongMaterial({ map: canvasTex(c), shininess: 70 })); head.rotation.x = -Math.PI / 2; wheel.add(head);
  const turret = new THREE.Mesh(new THREE.ConeGeometry(.05, .08, 16), MAT.gold); turret.position.y = .04; wheel.add(turret);
  const bar = new THREE.Mesh(new THREE.BoxGeometry(.18, .012, .012), MAT.gold); bar.position.y = .07; wheel.add(bar); const bar2 = bar.clone(); bar2.rotation.y = Math.PI / 2; wheel.add(bar2); }
const ball = new THREE.Mesh(new THREE.SphereGeometry(.011, 14, 10), new THREE.MeshPhongMaterial({ color: '#fff', shininess: 100 })); T.add(ball);
const W = { a: 0, w: 0, spin: null, ballPhi: 1, held: null };
const wheelPick = new THREE.Mesh(new THREE.CylinderGeometry(.42, .42, .14, 24), new THREE.MeshBasicMaterial({ visible: false })); wheelPick.userData.invisiblePick = true; wheelPick.position.copy(WC).setY(FY + .06); T.add(wheelPick); PICK.push(wheelPick);
wheelPick.userData.click = () => {};
function ballPos(phi, r, y) { ball.position.set(WC.x + Math.cos(phi) * r, y, WC.z - Math.sin(phi) * r); }
function startSpin(w0, res, rel0, T0, remote) {
  const tot = betTotal(); RO.staked = tot; RO.last = { ...RO.bets }; dolly.visible = false; famBet(); RO.busy = true; for (const k in HOVER) showHL(k); RO.take = false; dirtyFelt = true; BTNS.forEach(redraw);
  const idx = WHEEL.indexOf(res); const Tt = T0; const turns = Math.max(3, Math.round(Tt * 1.1));
  let target = idx * STEP; const dir = w0 > 0 ? -1 : 1; let S = target - rel0; S = ((S % (2 * Math.PI)) + 2 * Math.PI) % (2 * Math.PI); if (dir < 0) S -= 2 * Math.PI; S += dir * turns * 2 * Math.PI;
  W.spin = { t: 0, T: Tt, a0: W.a, w0, rel0, S, res, idx, lastTick: 0 }; W.w = 0; sfx('whoosh'); say('croup_nomore', 'Croupier Bot', 'No more bets!', { now: true }); pulseAll(.5, 60);
  if (!remote) send({ t: 'ro_spin', w0, res, rel0, T: Tt }); }
function spin(w0) { if (RO.busy || W.spin) return; if (!betTotal()) { toast('Place a bet first: a number, a colour or the trapper hat'); sfx('back'); return; }
  const res = WHEEL[Math.floor(Math.random() * WHEEL.length)], rel0 = rnd(0, Math.PI * 2), Tt = clamp(5 + Math.abs(w0) * .3, 5.5, 9); startSpin(w0, res, rel0, Tt, false); }
onNet('ro_spin', m => { if (W.spin) return; startSpin(m.w0, m.res, m.rel0, m.T, true); });
function finish() { const p = W.spin.res, tot = RO.staked; let ret = 0; for (const k in RO.bets) ret += RO.bets[k] * betWins(k, p);
  RO.hist.unshift(p); if (RO.hist.length > 12) RO.hist.pop(); ALL.unshift(p); if (ALL.length > 60) ALL.pop(); drawMarquee();
  { const k = p === 'H' ? 'hat' : 'n' + p, [px, py] = spot(k); dolly.position.copy(toLocal(px, py)); dolly.visible = true; }
  famResult(p); const name = p === 'H' ? 'TRAPPER HAT' : p === 0 ? '0 GREEN' : `${p} ${REDS.has(p) ? 'RED' : 'BLACK'}`;
  if (p === 'H') { if (RO.bets.hat) { say('croup_hatwin', 'Croupier Bot', 'Trapper hat! Big, big winner!', { now: true }); pop(T, 'TRAPPER HAT!', 0, 1.4, -.2, 1.9, 3); } else { say('croup_hat', 'Croupier Bot', 'Trapper hat! The house wins!', { now: true }); if (me() === 'stef') say('stef_hat', 'Stef', 'Is everything on this planet a trapper hat?'); } }
  else if (p === 0) say('croup_zero', 'Croupier Bot', 'Zero! Green!', { now: true }); else say(REDS.has(p) ? 'croup_red' : 'croup_black', 'Croupier Bot', REDS.has(p) ? 'Red!' : 'Black!', { now: true });
  pop(T, p === 'H' ? 'HAT' : String(p), WC.x, 1.25, WC.z, .5, 2.4, p === 'H' ? '#ffe08a' : p === 0 ? '#5aff8a' : REDS.has(p) ? '#ff6b6b' : '#ffffff');
  if (ret > 0) { addChips(ret); sfx(ret >= tot * 5 ? 'big' : 'win'); if (p !== 'H') say('croup_win', 'Croupier Bot', 'We have a winner!'); RO.msg = `${name}  ·  You win ${ret} chips!`; pulsePattern([[.5, 60, 0], [.8, 80, 130], [1, 120, 280]]); CROWD.cheer(ret >= tot * 5); confetti(T.localToWorld(new THREE.Vector3(.3, 1.1, 0)), 80); }
  else if (tot) { sfx('lose'); if (p !== 'H' && Math.random() < .5) say('croup_lose', 'Croupier Bot', 'Better luck next spin!'); RO.msg = `${name}  ·  No win this time`; CROWD.groan(); } else RO.msg = name;
  RO.bets = {}; RO.busy = false; dirtyChips = dirtyFelt = true; UI.dirty = true; if (!betTotal()) refillIfBroke(); }
const FAMWIN = { leanne: ['ro_leanne_win', 'Leanne', 'Get in! I won, love!'], jamie: ['ro_jamie_win', 'Jamie', 'Woo hoo! I won!'] }, FAMLOSE = { leanne: ['ro_leanne_lose', 'Leanne', 'Oh, go on then.'], jamie: ['ro_jamie_lose', 'Jamie', 'Next time!'] };
function famResult(p) { let i = 0; for (const f of RO.fam) { const w = betWins(f.k, p) > 0; setTimeout(() => { const L = (w ? FAMWIN : FAMLOSE)[f.c]; if (w) { f.p.hop = 1.6; say(L[0], L[1], L[2]); } else { f.p.slump = 1.2; if (Math.random() < .3) say(L[0], L[1], L[2], { ifQuiet: true }); } }, 1600 + 900 * i++); }
  setTimeout(() => { while (FAMCH.children.length) FAMCH.remove(FAMCH.children[0]); }, 4500); }
function repeatBets() { if (RO.busy) return; const need = Object.values(RO.last).reduce((a, b) => a + b, 0); if (!need) { toast('No bets from last spin to repeat'); return; }
  if (SAVE.chips < need) { toast(`Repeat needs ${need} chips`); sfx('back'); return; } addChips(-need); for (const k in RO.last) RO.bets[k] = (RO.bets[k] || 0) + RO.last[k]; dolly.visible = false; sfx('chip'); dirtyChips = true; UI.dirty = true; }
function doubleBets() { if (RO.busy) return; const b = betTotal(); if (!b) { toast('Place some bets first'); return; } if (SAVE.chips < b) { toast(`Doubling needs ${b} more chips`); sfx('back'); return; }
  addChips(-b); for (const k in RO.bets) RO.bets[k] *= 2; sfx('chip'); dirtyChips = true; UI.dirty = true; }
// flick it: grab the wheel near its rim and swipe
GRABS.push({ mesh: wheelPick, near: pW => { const l = T.worldToLocal(pW.clone()); return Math.hypot(l.x - WC.x, l.z - WC.z) < .42 && Math.abs(l.y - FY - .05) < .14; },
  can: () => !W.spin, why: () => toast('The ball is rolling!'),
  grab(src) { W.held = { src, hist: [] }; sfx('tick'); },
  hold(src, pW, t) { const l = T.worldToLocal(pW.clone()); const phi = Math.atan2(-(l.z - WC.z), l.x - WC.x); const h = W.held; if (!h) return;
    if (h.hist.length) { let d = phi - h.hist[h.hist.length - 1].phi; d = Math.atan2(Math.sin(d), Math.cos(d)); W.a += d; } h.hist.push({ phi, t }); if (h.hist.length > 10) h.hist.shift(); },
  release() { const h = W.held; W.held = null; if (!h || h.hist.length < 2) return; const a = h.hist[Math.max(0, h.hist.length - 5)], b = h.hist[h.hist.length - 1]; let d = 0; for (let i = h.hist.indexOf(a) + 1; i <= h.hist.indexOf(b); i++) { const x = h.hist[i].phi - h.hist[i - 1].phi; d += Math.atan2(Math.sin(x), Math.cos(x)); }
    const w = b.t > a.t ? d / (b.t - a.t) : 0; if (Math.abs(w) > 1.5) { if (betTotal()) spin(clamp(w, -12, 12)); else { W.w = clamp(w, -12, 12); toast('Nice flick! Place a bet first to play.'); } } },
  mousePlane: () => new THREE.Plane(new THREE.Vector3(0, 1, 0), -(FY + .05)) });
onFrame((dt, t) => {
  const s = W.spin;
  if (s) { s.t += dt; const tau = 4.5; W.a = s.a0 + s.w0 * tau * (1 - Math.exp(-s.t / tau)); const u = Math.min(1, s.t / s.T), rel = s.rel0 + s.S * (1 - Math.pow(1 - u, 2.2));
    let r = TRACK_R, y = FY + .065; if (u > .62) { const k = (u - .62) / .38; r = TRACK_R + (POCKET_R - TRACK_R) * Math.min(1, k * 1.4) + Math.abs(Math.sin(k * 18)) * .03 * (1 - k); y = FY + .065 - .025 * Math.min(1, k * 1.4); if (Math.sin(k * 18) * Math.sin((k - dt / s.T / .38) * 18) < 0) sfx('ball', 1 - k); }
    W.ballPhi = W.a + rel; ballPos(W.ballPhi, r, y);
    if (s.t - s.lastTick > .12 && u < .62) { s.lastTick = s.t; sfx('ball', .6); }
    if (u >= 1 && !s.done) { s.done = true; finish(); }
    if (s.done && s.t > s.T + 2.5) { W.spin = null; W.w = s.w0 * Math.exp(-s.t / tau); } }
  else { if (!W.held) { W.a += W.w * dt; W.w *= Math.max(0, 1 - dt * .35); } ballPos(W.a + WHEEL.indexOf(RO.hist[0] ?? 0) * STEP, RO.hist.length ? POCKET_R : TRACK_R, FY + (RO.hist.length ? .04 : .065)); }
  wheel.rotation.y = W.a;
  if (dirtyChips) rebuildChips(); if (dirtyFelt) drawFelt();
});

// ---- people, board, buttons ----
standee(T, 'croupier', 1.1, WC.x, -.8, { y: .5 });
const CROWD = crowd(st, [[HX + .35, -.3], [1.0, 1.35]], { who: ['leanne', 'jamie'], hfX: .6, hfZ: .85 });
BOARDS.push(makeBoard(T, .95, 1.45, -.95, -.15, 'TRAPPER HAT ROULETTE', () => ({ right: RO.hist.length ? 'Last: ' + (RO.hist[0] === 'H' ? 'HAT' : RO.hist[0]) : '', sub: 'History: ' + RO.hist.slice(0, 8).map(p => p === 'H' ? 'HAT' : p).join(' · '), subR: `Bets: ${betTotal()}`,
  msg: W.spin ? 'No more bets! Watch the ball...' : RO.take ? 'Take back: point at a bet to take chips off' : RO.msg || 'Place bets on the layout, then flick the wheel (or press SPIN)' })));
const RY2 = RY + .045, RZ = HZ + RAILW / 2 + .005;
DEN.forEach((d, i) => chipButton(T, d, -.55 + i * .11, RY2, RZ, () => RO.denom, v => { RO.denom = v; }));
railButton(T, .2, -.02, RY2, RZ, btnText('SPIN', 'for me'), () => spin(rnd(5, 8) * (Math.random() < .5 ? 1 : -1)));
railButton(T, .2, .73, RY2, RZ, btnText('REPEAT', 'last bets'), repeatBets); railButton(T, .2, .95, RY2, RZ, btnText('x2', 'double bets'), doubleBets);
railButton(T, .2, .2, RY2, RZ, btnText(() => RO.take ? 'DONE' : 'TAKE', () => RO.take ? 'taking back' : 'back'), () => { if (RO.busy) return; RO.take = !RO.take; dirtyFelt = true; });
railButton(T, .2, .42, RY2, RZ, btnText('CLEAR', 'all bets'), () => { if (RO.busy) return; const b = betTotal(); if (b) addChips(b); RO.bets = {}; dirtyChips = true; });
railButton(T, .3, -.88, RY2, RZ, btnText(() => SAVE.chips.toLocaleString(), 'Freak Chips', '#fff'), () => {});
LEAVERS.push(() => { if (!RO.busy) { const b = betTotal(); if (b) addChips(b); RO.bets = {}; } });
st.onEnter = () => say('croup_bets', 'Croupier Bot', 'Place your bets, please!', { ifQuiet: true });
KEYS.push(e => { if (RIG.at !== 'roulette') return; if (e.code === 'Space' || e.code === 'Enter') { e.preventDefault(); spin(rnd(5, 8)); } else if (/^Digit[1-4]$/.test(e.code)) { RO.denom = DEN[+e.code.slice(5) - 1]; BTNS.forEach(redraw); } });
BUTTONS.push(k => { if (RIG.at !== 'roulette') return; if (k === 'a') spin(rnd(5, 8)); else { RO.take = !RO.take; dirtyFelt = true; BTNS.forEach(redraw); } });
if (/debug/.test(location.search)) window.DBG = Object.assign(window.DBG || {}, { RO, W, bet, spin });
