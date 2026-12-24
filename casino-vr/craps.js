import { person } from './life.js';
// Craps with Joe: same rules as the 2D Casino Freakinator craps (Pass Line, Come, Odds 3-4-5x, Place 4/5/6/8/9/10, Field, Take back).
import { THREE, rnd, clamp, pick, SANS, SAVE, save, me, addChips, toast, getToast, UI, refillIfBroke, sfx, say, caption, mkCanvas, canvasTex, rr, wrap, MAT, box, standee, station, PICK, GRABS, confetti, pop, pulse, pulseAll, pulsePattern, onFrame, KEYS, BUTTONS, RIG, playClip } from './core.js';
import { crowd } from './family.js';
import { send, onNet, NET } from './net.js';

const st = station('craps', 'CRAPS', 0, -1.15, 0); const T = st.grp;
const FY = .76, RY = .89, HX = 1.5, HZ = .8, RAILW = .14, BACKH = RY + .12;
const W = MAT.wood, L = MAT.leather, G = MAT.gold;
box(T, 2 * HX + 2 * RAILW, FY - .02, 2 * HZ + 2 * RAILW, W, 0, (FY - .02) / 2, 0); box(T, 2 * HX + 2 * RAILW + .06, .05, 2 * HZ + 2 * RAILW + .06, G, 0, .03, 0);
box(T, 2 * HX + 2 * RAILW, RY - FY, RAILW, W, 0, (FY + RY) / 2, HZ + RAILW / 2);
box(T, RAILW, RY - FY, 2 * HZ, W, -HX - RAILW / 2, (FY + RY) / 2, 0); box(T, RAILW, RY - FY, 2 * HZ, W, HX + RAILW / 2, (FY + RY) / 2, 0);
box(T, 2 * HX + 2 * RAILW, BACKH - FY, RAILW, W, 0, (FY + BACKH) / 2, -HZ - RAILW / 2);
box(T, 2 * HX + 2 * RAILW + .02, .035, RAILW + .05, L, 0, RY + .0175, HZ + RAILW / 2);
box(T, RAILW + .05, .035, 2 * HZ, L, -HX - RAILW / 2, RY + .0175, 0); box(T, RAILW + .05, .035, 2 * HZ, L, HX + RAILW / 2, RY + .0175, 0);
box(T, 2 * HX + 2 * RAILW + .02, .035, RAILW + .05, L, 0, BACKH + .0175, -HZ - RAILW / 2);
box(T, 2 * HX, .012, .012, G, 0, RY - .004, HZ + .004);
{ const [c, g] = mkCanvas(512, 64); g.fillStyle = '#16161a'; g.fillRect(0, 0, 512, 64);
  for (let x = 0; x < 512; x += 32) for (let y = 0; y < 64; y += 32) { g.fillStyle = '#3a3a44'; g.beginPath(); g.moveTo(x + 16, y); g.lineTo(x + 32, y + 16); g.lineTo(x + 16, y + 32); g.fill(); g.fillStyle = '#0a0a0e'; g.beginPath(); g.moveTo(x + 16, y); g.lineTo(x, y + 16); g.lineTo(x + 16, y + 32); g.fill(); }
  const t = canvasTex(c); t.wrapS = THREE.RepeatWrapping; t.repeat.set(6, 1);
  const p = new THREE.Mesh(new THREE.PlaneGeometry(2 * HX, BACKH - FY - .01), new THREE.MeshLambertMaterial({ map: t })); p.position.set(0, (FY + BACKH) / 2, -HZ + .002); T.add(p); }
const lamp = new THREE.PointLight('#ffe2a8', 5, 5, 1.4); lamp.position.set(0, 2.6, 0); T.add(lamp);

// ---- felt ----
const CW = 2048, CH = 1092; const [feltC, FG] = mkCanvas(CW, CH); const feltT = canvasTex(feltC);
const felt = new THREE.Mesh(new THREE.PlaneGeometry(2 * HX, 2 * HZ), new THREE.MeshLambertMaterial({ map: feltT })); felt.rotation.x = -Math.PI / 2; felt.position.y = FY; T.add(felt); PICK.push(felt);
const toLocal = (px, py) => new THREE.Vector3(px / CW * 2 * HX - HX, FY, py / CH * 2 * HZ - HZ);
const toCanvas = v => [(v.x + HX) / (2 * HX) * CW, (v.z + HZ) / (2 * HZ) * CH];
const NUMS = [4, 5, 6, 8, 9, 10], BX0 = 200, BW = (1848 - 200) / 6;
const REG = { come: [200, 540, 1050, 140], dc: [1260, 540, 588, 140], field: [200, 690, 1648, 140], pass: [200, 840, 900, 150], dp: [1110, 840, 400, 150], odds: [1520, 840, 328, 150] };
// center action along the top: hardways and one-roll proposition bets (stickman's bets)
const PROPS = [['h4', 'HARD 4', '7 to 1', 7], ['h6', 'HARD 6', '9 to 1', 9], ['h8', 'HARD 8', '9 to 1', 9], ['h10', 'HARD 10', '7 to 1', 7], ['any7', 'ANY 7', '4 to 1', 4],
  ['anyc', 'ANY CRAPS', '7 to 1', 7], ['p2', 'ACES 2', '30 to 1', 30], ['p3', 'ACE-DEUCE 3', '15 to 1', 15], ['p11', 'YO 11', '15 to 1', 15], ['p12', 'BOXCARS 12', '30 to 1', 30]];
const PROPPAY = Object.fromEntries(PROPS.map(p => [p[0], p[3]])), PW = (1848 - 200) / 5;
PROPS.forEach((p, i) => REG[p[0]] = [200 + (i % 5) * PW, 30 + Math.floor(i / 5) * 140, PW, 135]);
NUMS.forEach((n, i) => REG['pl' + n] = [BX0 + i * BW, 330, BW, 200]);
const regionAt = (px, py) => { for (const k in REG) { const [x, y, w, h] = REG[k]; if (px >= x && px <= x + w && py >= y && py <= y + h) return k; } return null; };
const keyOf = hit => regionAt(...toCanvas(T.worldToLocal(hit.point.clone())));
const HOVER = {}; let dirtyFelt = true;
felt.userData.click = (hit) => placeBet(keyOf(hit));
export function hoverMarks(parent, y) { const [c, g] = mkCanvas(256, 128); g.fillStyle = 'rgba(255,213,74,.22)'; rr(g, 6, 6, 244, 116, 22); g.fill(); g.lineWidth = 10; g.strokeStyle = '#ffd54a'; rr(g, 6, 6, 244, 116, 22); g.stroke();
  const mat = new THREE.MeshBasicMaterial({ map: canvasTex(c), transparent: true, depthWrite: false }), M = {};
  return (src, rect) => { let m = M[src]; if (!m) { m = M[src] = new THREE.Mesh(new THREE.PlaneGeometry(1, 1), mat); m.rotation.x = -Math.PI / 2; m.renderOrder = 2; parent.add(m); }
    m.visible = !!rect; if (rect) { const [x0, z0, x1, z1] = rect; m.position.set((x0 + x1) / 2, y, (z0 + z1) / 2); m.scale.set(Math.abs(x1 - x0), Math.abs(z1 - z0), 1); } }; }
const HL = hoverMarks(T, FY + .002);
felt.userData.hover = (hit, src) => { const k = hit ? keyOf(hit) : null; if (HOVER[src] !== k) { HOVER[src] = k; showHL(src); } };
function showHL(src) { const k = HOVER[src]; if (!k || !canClick(k)) return HL(src, null); const [x, y, w, h] = REG[k], a = toLocal(x, y), b = toLocal(x + w, y + h); HL(src, [a.x, a.z, b.x, b.z]); }

// ---- rules ----
const ODDS_PAY = { 4: [2, 1], 10: [2, 1], 5: [3, 2], 9: [3, 2], 6: [6, 5], 8: [6, 5] }, ODDS_MAX = { 4: 3, 10: 3, 5: 4, 9: 4, 6: 5, 8: 5 };
const PLACE_PAY = { 4: [9, 5], 10: [9, 5], 5: [7, 5], 9: [7, 5], 6: [7, 6], 8: [7, 6] };
export const DEN = [5, 25, 100, 500], CHIPCOL = { 5: '#e8343f', 10: '#2f7bff', 25: '#1fa85a', 50: '#ff8a1f', 100: '#222', 500: '#8b3fd9' };
const z6 = () => ({ 4: 0, 5: 0, 6: 0, 8: 0, 9: 0, 10: 0 });
const CR = { phase: 'come', point: 0, pass: 0, field: 0, come: 0, odds: 0, dp: 0, dc: 0, cp: z6(), dcp: z6(), pl: z6(), pr: Object.fromEntries(PROPS.map(p => [p[0], 0])), denom: 25, streak: 0, msg: '', rolls: 0, take: false, hist: [], run: 0 };
const sum = o => Object.values(o).reduce((a, b) => a + b, 0), crCP = () => sum(CR.cp), crPL = () => sum(CR.pl);
const onTable = () => CR.pass + CR.field + CR.come + CR.odds + CR.dp + CR.dc + crCP() + crPL() + sum(CR.dcp) + sum(CR.pr);
const busy = () => DICE.state !== 'rest' && DICE.state !== 'held';
function canClick(k) { if (!k || busy()) return false; const canPass = CR.phase === 'come';
  if (k === 'pass') return CR.take ? !!(CR.pass && canPass) : canPass; if (k === 'come') return CR.take ? !!CR.come : CR.phase === 'point'; if (k === 'field') return CR.take ? !!CR.field : true;
  if (k === 'odds') { const oMax = CR.point ? CR.pass * ODDS_MAX[CR.point] : 0; return CR.take ? !!CR.odds : !!(CR.phase === 'point' && CR.pass && CR.odds < oMax); }
  if (k === 'dp') return CR.take ? !!CR.dp : canPass; if (k === 'dc') return CR.take ? !!CR.dc : CR.phase === 'point';
  if (k in CR.pr) return CR.take ? !!CR.pr[k] : true;
  if (k.startsWith('pl')) return CR.take ? !!CR.pl[+k.slice(2)] : true; return false; }
function why(k) { if (busy()) return 'Wait for the dice to stop'; if (CR.take) return 'No chips there to take back';
  if (k === 'pass') return 'The Pass Line is locked while the point is on. Try Odds, Come or Place bets.'; if (k === 'come') return 'The Come box opens once the point is on';
  if (k === 'dp') return "Don't Pass bets go down before the come-out roll"; if (k === 'dc') return "The Don't Come box opens once the point is on";
  if (k === 'odds') return CR.point ? (CR.pass ? `Odds are at the ${ODDS_MAX[CR.point]}x max` : 'Odds need a Pass Line bet') : 'Odds open once the point is on'; return ''; }
const canTakeAny = () => !!(CR.field || CR.come || CR.odds || CR.dp || CR.dc || crPL() || sum(CR.pr) || (CR.pass && CR.phase === 'come'));
function placeBet(k) {
  if (!k) return; if (!canClick(k)) { const w = why(k); if (w) toast(w); sfx('back'); return; }
  const take = (o, key) => { const v = Math.min(CR.denom, o[key]); o[key] -= v; addChips(v); };
  const need = a => { if (SAVE.chips >= a) return true; toast('Not enough chips for that chip. Pick a smaller one.'); sfx('back'); return false; };
  if (k.startsWith('pl')) { const n = +k.slice(2); if (CR.take) take(CR.pl, n); else { if (!need(CR.denom)) return; addChips(-CR.denom); CR.pl[n] += CR.denom; if (CR.phase === 'come') toast('Place bets are off on the come-out roll. They work once the point is on.'); } }
  else if (k in CR.pr) { if (CR.take) take(CR.pr, k); else { if (!need(CR.denom)) return; addChips(-CR.denom); CR.pr[k] += CR.denom; if (k[0] === 'h' && CR.phase === 'come') toast('Hardways are off on the come-out roll. They work once the point is on.'); } }
  else if (k === 'odds') { if (CR.take) take(CR, 'odds'); else { const amt = Math.min(CR.denom, CR.pass * ODDS_MAX[CR.point] - CR.odds); if (!need(amt)) return; addChips(-amt); CR.odds += amt; } }
  else { if (CR.take) take(CR, k); else { if (!need(CR.denom)) return; addChips(-CR.denom); CR[k] += CR.denom; } }
  sfx('chip'); pulseAll(.15, 15); dirtyChips = dirtyFelt = true; if (CR.take && !canTakeAny()) CR.take = false; UI.dirty = true; for (const k in HOVER) showHL(k);
}
function stickCall(d) { const s = d[0] + d[1], hard = d[0] === d[1];
  const id = { 2: 'num_2', 3: 'num_3', 5: 'num_5', 7: 'num_7', 9: 'num_9', 11: 'num_11', 12: 'num_12' }[s] || `num_${s}${hard ? 'h' : 'e'}`;
  const txt = { num_2: 'Two! Craps! Aces!', num_3: 'Three, craps!', num_5: 'Five! Fever five!', num_7: 'Seven!', num_9: 'Nine, center field nine!', num_11: 'Yo eleven!', num_12: 'Twelve! Boxcars!' }[id] || (hard ? `${s}, the hard way!` : `Easy ${s}.`);
  say(id, 'Stickman Bot', txt, { now: true }); }
function resolve(d) {
  const s = d[0] + d[1]; let ret = 0, lost = 0; const notes = []; stickCall(d);
  const hard = d[0] === d[1];
  // one-roll props
  for (const k of ['any7', 'anyc', 'p2', 'p3', 'p11', 'p12']) { const v = CR.pr[k]; if (!v) continue; const w = k === 'any7' ? s === 7 : k === 'anyc' ? [2, 3, 12].includes(s) : s === +k.slice(1);
    if (w) { ret += v * (PROPPAY[k] + 1); notes.push(`${PROPS.find(p => p[0] === k)[1]} pays ${PROPPAY[k]} to 1!`); } else lost += v; CR.pr[k] = 0; }
  // hardways (off on the come-out): win on the hard number, lose on the easy way or a 7; a winning hardway stays up
  if (CR.phase === 'point') for (const n of [4, 6, 8, 10]) { const k = 'h' + n, v = CR.pr[k]; if (!v) continue;
    if (s === n && hard) { const w = v * PROPPAY[k]; ret += w; notes.push(`Hard ${n} pays ${w}!`); } else if (s === n || s === 7) { lost += v; CR.pr[k] = 0; notes.push(`Hard ${n} loses`); } }
  // don't come bets that already moved to a number: 7 wins, the number loses
  for (const n in CR.dcp) { const v = CR.dcp[n]; if (!v) continue; if (s === 7) { ret += v * 2; CR.dcp[n] = 0; notes.push(`Don't Come ${n} wins`); } else if (s === +n) { lost += v; CR.dcp[n] = 0; notes.push(`Don't Come ${n} loses`); } }
  if (CR.dc) { const v = CR.dc; CR.dc = 0; if (s === 2 || s === 3) { ret += v * 2; notes.push("Don't Come wins"); } else if (s === 12) { ret += v; notes.push("Don't Come pushes on 12"); } else if (s === 7 || s === 11) { lost += v; notes.push("Don't Come loses"); } else { CR.dcp[s] += v; notes.push(`Don't Come moves behind the ${s}`); } }
  if (CR.dp) { if (CR.phase === 'come') { if (s === 2 || s === 3) { ret += CR.dp; notes.push("Don't Pass wins"); } else if (s === 12) notes.push("Don't Pass pushes on 12"); else if (s === 7 || s === 11) { lost += CR.dp; CR.dp = 0; notes.push("Don't Pass loses"); } }
    else if (s === 7) { ret += CR.dp * 2; CR.dp = 0; notes.push("Don't Pass wins!"); } else if (s === CR.point) { lost += CR.dp; CR.dp = 0; notes.push("Don't Pass loses"); } }
  if (CR.field) { if ([3, 4, 9, 10, 11].includes(s)) { ret += CR.field * 2; notes.push('Field wins'); } else if (s === 2 || s === 12) { ret += CR.field * 3; notes.push('Field pays double'); } else { lost += CR.field; notes.push('Field loses'); } CR.field = 0; }
  for (const n in CR.cp) { const v = CR.cp[n]; if (!v) continue; if (s === +n) { ret += v * 2; CR.cp[n] = 0; notes.push(`Come ${n} wins`); } else if (s === 7) { lost += v; CR.cp[n] = 0; notes.push(`Come ${n} loses`); } }
  if (CR.come) { const v = CR.come; CR.come = 0; if (s === 7 || s === 11) { ret += v * 2; notes.push('Come wins'); } else if (s === 2 || s === 3 || s === 12) { lost += v; notes.push('Come loses'); } else { CR.cp[s] += v; notes.push(`Come bet moves to ${s}`); } }
  if (CR.odds && CR.phase === 'point') { const [a, b] = ODDS_PAY[CR.point]; if (s === CR.point) { const w = Math.floor(CR.odds * a / b); ret += CR.odds + w; notes.push(`Odds pay ${a} to ${b}`); CR.odds = 0; } else if (s === 7) { lost += CR.odds; CR.odds = 0; } }
  if (CR.phase === 'point' && crPL()) { if (CR.pl[s]) { const [a, b] = PLACE_PAY[s], w = Math.floor(CR.pl[s] * a / b); ret += w; notes.push(`Place ${s} wins ${w}`); } else if (s === 7) { lost += crPL(); for (const n in CR.pl) CR.pl[n] = 0; notes.push('Place bets lose'); } }
  let passWin = false, sevenOut = false, hadPass = CR.pass > 0;
  if (CR.phase === 'come') {
    if (s === 7 || s === 11) { if (CR.pass) { ret += CR.pass; passWin = true; } if (s === 7) say('craps_natural', 'Pit Boss Bot', 'Seven! Winner on the pass line!'); }
    else if (s === 2 || s === 3 || s === 12) { if (CR.pass) { lost += CR.pass; CR.pass = 0; CR.streak = 0; } say('craps_craps', 'Pit Boss Bot', 'Craps! Line away.'); }
    else { CR.phase = 'point'; CR.point = s; say('craps_point', 'Pit Boss Bot', 'The point is on!'); notes.push(`Point is ${s}`); }
  } else {
    if (s === CR.point) { if (CR.pass) { ret += CR.pass; passWin = true; } CR.phase = 'come'; CR.point = 0; say('craps_made', 'Pit Boss Bot', 'Winner! Point made!'); }
    else if (s === 7) { if (CR.pass) { lost += CR.pass; CR.pass = 0; } CR.streak = 0; CR.phase = 'come'; CR.point = 0; sevenOut = true; say('craps_out', 'Pit Boss Bot', 'Seven out! Line away.'); }
  }
  if (passWin) { CR.streak++; notes.push('Pass Line wins, your bet rides'); SAVE.streakBest = Math.max(SAVE.streakBest || 0, CR.streak); save(); if (CR.streak % 3 === 0) setTimeout(hotStreak, 900); else { joeHop(.8); CROWD.cheer(false); } }
  else if (sevenOut) { CROWD.groan(); pulsePattern([[.9, 200, 0], [.5, 300, 260]]); }
  else if (ret) CROWD.hop(.6);
  // roll history, the shooter's run (rolls since the last seven-out) and callouts for special rolls
  CR.hist = CR.hist.concat(s).slice(-10);
  if (sevenOut) { const r = CR.run; CR.run = 0; if (r >= 6) toast(`Seven out after ${r} rolls. Nice run!`, 4); }
  else { CR.run++; SAVE.runBest = Math.max(SAVE.runBest || 0, CR.run); const rb = { 10: 50, 20: 150, 30: 400 }[CR.run];
    if (rb) { addChips(rb); toast(`LONG ROLL! ${CR.run} rolls without a seven  +${rb} chips`, 4.5); pop(T, `${CR.run} ROLLS!`, 0, 1.55, -.1, 1.0, 3.2, '#ff9a3c'); sfx('big'); CROWD.cheer(true); confetti(T.localToWorld(new THREE.Vector3(0, 1.6, -.2)), 120); } }
  { const spec = s === 12 ? 'BOXCARS!' : s === 2 ? 'SNAKE EYES!' : s === 11 ? 'YO-ELEVEN!' : hard && s >= 4 && s <= 10 ? `HARD ${s}!` : ''; if (spec) pop(T, spec, 0, 1.3, -.4, .9, 2.2, '#ff9a3c'); }
  if (ret) { addChips(ret); sfx(ret >= 200 ? 'big' : 'win'); pulsePattern([[.5, 60, 0], [.8, 80, 130], [1, 120, 280]]); confetti(T.localToWorld(toLocal(1000, 640).setY(1.1)), ret >= 200 ? 160 : 60); }
  else if (lost) sfx('lose');
  CR.msg = `Rolled ${s}` + (notes.length ? '  ·  ' + notes.join(' · ') : '') + (ret ? `  ·  +${ret}` : '');
  dirtyChips = dirtyFelt = true; UI.dirty = true; pop(T, String(s), 0, 1.15, -.6, .55, 2.2, '#ffe08a'); void hadPass;
}
function hotStreak() { say('you_know', 'Joe', 'You know!', { now: true }); if (me() !== 'joe') say('joe_hot', 'Joe', 'The dice are hot tonight!');
  pop(T, 'YOU KNOW!', 0, 1.42, -.1, 1.9, 4.4); joeHop(4.4); addChips(100); toast('Hot streak! +100 bonus Freak Chips', 4.4); sfx('big'); CROWD.cheer(true);
  pulsePattern([[1, 150, 0], [1, 150, 300], [1, 300, 600]]); confetti(T.localToWorld(new THREE.Vector3(0, 1.7, -.3)), 260); }

// ---- chips ----
const chipGeo = new THREE.CylinderGeometry(.03, .03, .006, 28); export const CHIPMAT = {};
for (const d of [5, 25, 100, 500]) { const [c, g] = mkCanvas(128, 128); g.fillStyle = CHIPCOL[d]; g.beginPath(); g.arc(64, 64, 64, 0, 7); g.fill(); g.strokeStyle = '#fff'; g.lineWidth = 14; g.setLineDash([18, 22]); g.beginPath(); g.arc(64, 64, 56, 0, 7); g.stroke(); g.setLineDash([]);
  g.fillStyle = '#fff'; g.beginPath(); g.arc(64, 64, 34, 0, 7); g.fill(); g.fillStyle = '#222'; g.font = `900 ${d >= 100 ? 30 : 36}px ${SANS}`; g.textAlign = 'center'; g.textBaseline = 'middle'; g.fillText(String(d), 64, 66);
  const top = new THREE.MeshPhongMaterial({ map: canvasTex(c), shininess: 50 }); CHIPMAT[d] = [new THREE.MeshPhongMaterial({ color: CHIPCOL[d], shininess: 50 }), top, top]; }
export function chipStack(parent, amount, p, off) { let a = amount, n = 0; const g = new THREE.Group(); g.position.copy(p); parent.add(g);
  for (const d of [500, 100, 25, 5]) while (a >= d && n < 26) { const c = new THREE.Mesh(chipGeo, CHIPMAT[d]); c.position.set(rnd(-.0015, .0015), .003 + n * .0062, rnd(-.0015, .0015)); c.rotation.y = rnd(0, 6); g.add(c); a -= d; n++; }
  if (off) { const m = new THREE.Mesh(new THREE.CylinderGeometry(.018, .018, .004, 20), [new THREE.MeshBasicMaterial({ color: '#111' }), PUCK_OFF, PUCK_OFF]); m.position.y = .003 + n * .0062 + .004; g.add(m); } return g; }
function puckTop(on) { const [c, g] = mkCanvas(128, 128); g.fillStyle = on ? '#fff' : '#111'; g.beginPath(); g.arc(64, 64, 64, 0, 7); g.fill(); g.lineWidth = 8; g.strokeStyle = on ? '#111' : '#fff'; g.beginPath(); g.arc(64, 64, 56, 0, 7); g.stroke();
  g.fillStyle = on ? '#111' : '#fff'; g.font = `900 46px ${SANS}`; g.textAlign = 'center'; g.textBaseline = 'middle'; g.fillText(on ? 'ON' : 'OFF', 64, 68); return new THREE.MeshBasicMaterial({ map: canvasTex(c) }); }
const PUCK_ON = puckTop(true), PUCK_OFF = puckTop(false);
const puck = new THREE.Mesh(new THREE.CylinderGeometry(.04, .04, .014, 32), [new THREE.MeshPhongMaterial({ color: '#ddd' }), PUCK_OFF, PUCK_OFF]); T.add(puck);
const puckOff = toLocal(110, 430); puck.position.copy(puckOff).setY(FY + .007);
const CHIPS3D = new THREE.Group(); T.add(CHIPS3D); let dirtyChips = true;
function rebuildChips() { dirtyChips = false; while (CHIPS3D.children.length) CHIPS3D.remove(CHIPS3D.children[0]);
  const S = (a, px, py, off) => a && chipStack(CHIPS3D, a, toLocal(px, py), off);
  S(CR.pass, 1000, 915); S(CR.dp, 1440, 915); S(CR.odds, 1684, 920); S(CR.field, 1740, 760); S(CR.come, 1160, 610); S(CR.dc, 1780, 610);
  PROPS.forEach(p => { const [x, y, w, h] = REG[p[0]]; S(CR.pr[p[0]], x + 78, y + h / 2, p[0][0] === 'h' && CR.phase === 'come'); });
  NUMS.forEach((n, i) => { const bx = BX0 + i * BW; S(CR.pl[n], bx + BW * .72, 475, CR.phase === 'come'); S(CR.cp[n], bx + BW * .28, 475); S(CR.dcp[n], bx + BW * .5, 360); });
  puck.material[1] = puck.material[2] = CR.point ? PUCK_ON : PUCK_OFF; puck.material[0].color.set(CR.point ? '#eee' : '#222'); }

function drawFelt() { dirtyFelt = false; const g = FG;
  const grd = g.createRadialGradient(CW / 2, CH * .55, 100, CW / 2, CH * .55, CW * .7); grd.addColorStop(0, '#148a47'); grd.addColorStop(1, '#0b5a2e'); g.fillStyle = grd; g.fillRect(0, 0, CW, CH);
  g.textAlign = 'center'; g.textBaseline = 'middle';
  const boxS = (k, fn) => { const [x, y, w, h] = REG[k]; const th = CR.take && canClick(k);
    g.fillStyle = th ? 'rgba(255,213,74,.12)' : 'rgba(0,0,0,.08)'; rr(g, x + 4, y + 4, w - 8, h - 8, 18); g.fill();
    g.lineWidth = 5; g.strokeStyle = '#fff'; if (th) { g.setLineDash([22, 14]); g.strokeStyle = '#ffd54a'; } g.stroke(); g.setLineDash([]); fn(x, y, w, h); };
  // center action: hardways and one-roll bets, with little dice so you can read them at a glance
  const pip = (cx, cy, v, sz) => { g.fillStyle = '#fff'; rr(g, cx - sz / 2, cy - sz / 2, sz, sz, 8); g.fill(); g.fillStyle = '#c41d2a'; const P = { 1: [[0, 0]], 2: [[-1, -1], [1, 1]], 3: [[-1, -1], [0, 0], [1, 1]], 4: [[-1, -1], [1, -1], [-1, 1], [1, 1]], 5: [[-1, -1], [1, -1], [0, 0], [-1, 1], [1, 1]], 6: [[-1, -1], [1, -1], [-1, 0], [1, 0], [-1, 1], [1, 1]] }[v];
    for (const [a, b] of P) { g.beginPath(); g.arc(cx + a * sz * .27, cy + b * sz * .27, sz * .09, 0, 7); g.fill(); } };
  const DICEOF = { h4: [2, 2], h6: [3, 3], h8: [4, 4], h10: [5, 5], any7: [1, 6], anyc: [1, 2], p2: [1, 1], p3: [1, 2], p11: [5, 6], p12: [6, 6] };
  PROPS.forEach(([k, name, pays]) => boxS(k, (x, y, w, h) => { const off = k[0] === 'h' && CR.phase === 'come';
    const [a, b] = DICEOF[k]; pip(x + 48, y + h / 2, a, 52); pip(x + 108, y + h / 2, b, 52);
    g.fillStyle = k === 'any7' ? '#ff6b6b' : '#ffe08a'; g.font = `900 ${name.length > 9 ? 34 : 42}px ${SANS}`; g.fillText(name, x + 225, y + 50); g.font = `700 30px ${SANS}`; g.fillStyle = off ? '#9fbfa8' : '#cfe8d6'; g.fillText(off ? 'off on come-out' : 'pays ' + pays, x + 225, y + 98); }));
  NUMS.forEach(n => boxS('pl' + n, (x, y, w) => { const p = PLACE_PAY[n]; g.fillStyle = '#fff'; g.font = `900 ${n === 6 || n === 9 ? 64 : 86}px ${SANS}`; g.fillText(n === 6 ? 'SIX' : n === 9 ? 'NINE' : String(n), x + w / 2, y + 95); g.font = `700 30px ${SANS}`; g.fillStyle = '#cfe8d6'; g.fillText(`place pays ${p[0]} to ${p[1]}`, x + w / 2, y + 168); }));
  const pc = CR.phase === 'point';
  boxS('come', (x, y, w, h) => { g.fillStyle = '#e8343f'; g.font = `900 92px ${SANS}`; g.fillText('COME', x + 190, y + h / 2 + 4); g.font = `700 30px ${SANS}`; g.fillStyle = '#cfe8d6'; g.textAlign = 'left'; g.fillText(pc ? '7 or 11 wins · 2, 3, 12 lose' : 'opens once the point is on', x + 400, y + 50); g.fillText(pc ? 'other numbers move to their box' : '', x + 400, y + 95); g.textAlign = 'center'; });
  boxS('dc', (x, y, w, h) => { g.fillStyle = '#fff'; g.font = `900 50px ${SANS}`; g.fillText("DON'T COME", x + w / 2, y + 50); g.font = `700 28px ${SANS}`; g.fillStyle = '#cfe8d6'; g.fillText(pc ? '2, 3 win · 12 pushes · 7, 11 lose' : 'opens once the point is on', x + w / 2, y + 105); });
  boxS('field', (x, y, w, h) => { g.fillStyle = '#ffe08a'; g.font = `900 70px ${SANS}`; g.fillText('FIELD', x + 220, y + h / 2 + 4); g.fillStyle = '#fff'; g.font = `800 60px ${SANS}`; g.fillText('2 · 3 · 4 · 9 · 10 · 11 · 12', x + w / 2 + 160, y + 58); g.font = `700 28px ${SANS}`; g.fillStyle = '#cfe8d6'; g.fillText('2 and 12 pay double · one roll', x + w / 2 + 160, y + 112); });
  boxS('pass', (x, y, w, h) => { g.fillStyle = '#fff'; g.font = `900 80px ${SANS}`; g.fillText('PASS LINE', x + 300, y + h / 2 + 4); g.font = `700 28px ${SANS}`; g.fillStyle = '#cfe8d6'; g.textAlign = 'left'; g.fillText(CR.phase === 'come' ? '7 or 11 wins now' : 'Point is on:', x + 600, y + 55); g.fillText(CR.phase === 'come' ? 'then the point before 7' : 'roll it before a 7!', x + 600, y + 100); g.textAlign = 'center'; });
  boxS('dp', (x, y, w) => { g.fillStyle = '#fff'; g.font = `900 46px ${SANS}`; g.fillText("DON'T PASS BAR", x + w / 2, y + 50); g.font = `700 26px ${SANS}`; g.fillStyle = '#cfe8d6'; g.fillText(CR.phase === 'come' ? '2, 3 win · 12 push · 7, 11 lose' : '7 wins before the point', x + w / 2, y + 108); });
  boxS('odds', (x, y, w) => { g.fillStyle = '#ffe08a'; g.font = `900 60px ${SANS}`; g.fillText('ODDS', x + w / 2, y + 55); g.font = `700 26px ${SANS}`; g.fillStyle = '#cfe8d6'; const p = CR.point ? ODDS_PAY[CR.point] : null; g.fillText(p ? `pays ${p[0]} to ${p[1]} · max ${ODDS_MAX[CR.point]}x` : 'after the point', x + w / 2, y + 112); });
  g.save(); g.font = `90px ${SANS}`; g.fillText('🦆', 105, 640); g.restore(); g.font = `700 26px ${SANS}`; g.fillStyle = '#e8c35a'; g.fillText('puck', 110, 490);
  g.save(); g.translate(105, 180); g.rotate(-Math.PI / 2); g.font = `900 34px ${SANS}`; g.fillStyle = '#e8c35a'; g.fillText('CENTER ACTION', 0, 0); g.restore();
  feltT.needsUpdate = true; }

// ---- people ----
const BUDDY = me() === 'joe' ? 'ross' : 'joe';
const JOE = standee(T, BUDDY, 1.8, -1.88, -.45); person(JOE, BUDDY); standee(T, 'pit', 1.62, -.75, -1.15); standee(T, 'bot', 1.0, .8, -1.12, { y: .55 });
let joeHopT = 0; const joeHop = d => { joeHopT = Math.max(joeHopT, d); };
const CROWD = crowd(st, [[1.9, -.4], [1.95, .45], [-1.9, .55], [1.05, 1.4], [-1.05, 1.4]], { who: ['stef', 'dylan', 'ross', 'danni', 'joe'], skip: [BUDDY], hfX: .6, hfZ: 1.0 });

// ---- scoreboard + rail buttons ----
export function makeBoard(parent, x, y, z, ry, title, lines) {
  const [c, g] = mkCanvas(1024, 440); const t = canvasTex(c);
  const m = new THREE.Mesh(new THREE.PlaneGeometry(1.55, 1.55 * 440 / 1024), new THREE.MeshBasicMaterial({ map: t, transparent: true })); m.position.set(x, y, z); m.rotation.y = ry; parent.add(m);
  const frame = new THREE.Mesh(new THREE.BoxGeometry(1.62, 1.62 * 440 / 1024 + .05, .04), MAT.gold); frame.position.z = -.025; m.add(frame);
  const pole = new THREE.Mesh(new THREE.CylinderGeometry(.025, .025, y), MAT.gold); pole.position.set(0, -y / 2, -.05); m.add(pole);
  let last = '';
  const paint = g => { const Wd = 1024, Hd = 440; g.clearRect(0, 0, Wd, Hd); g.fillStyle = 'rgba(22,8,14,.96)'; rr(g, 0, 0, Wd, Hd, 34); g.fill(); g.lineWidth = 8; g.strokeStyle = '#c89b3c'; rr(g, 6, 6, Wd - 12, Hd - 12, 30); g.stroke();
    g.textAlign = 'center'; g.textBaseline = 'middle'; g.font = `900 54px ${SANS}`; g.fillStyle = '#ffd54a'; g.fillText(title, Wd / 2, 58);
    const L = lines(); g.textAlign = 'left'; g.font = `800 40px ${SANS}`; g.fillStyle = '#fff'; g.fillText('Freak Chips: ' + SAVE.chips.toLocaleString(), 44, 128);
    g.textAlign = 'right'; g.fillStyle = L.rightCol || '#fff'; g.fillText(L.right || '', Wd - 44, 128);
    g.textAlign = 'left'; g.font = `700 30px ${SANS}`; g.fillStyle = '#ffe9a8'; g.fillText(L.sub || '', 44, 182); g.textAlign = 'right'; g.fillText(L.subR || '', Wd - 44, 182);
    g.textAlign = 'center'; g.font = `800 32px ${SANS}`; const tt = getToast(); g.fillStyle = tt ? '#ffd54a' : '#ffe9a8'; wrap(g, tt || L.msg || '', Wd / 2, 248, Wd - 80, 40, 2);
    if (caption) { g.font = `italic 700 30px ${SANS}`; g.fillStyle = '#ff9fd6'; wrap(g, caption, Wd / 2, 360, Wd - 80, 36, 2); } };
  // only re-upload the texture when what it shows actually changed
  return { m, draw() { const sig = sigOf(paint); if (sig === last) return; last = sig; paint(g); t.needsUpdate = true; } };
}
// records the drawing calls instead of drawing, so a board or button is only redrawn (and re-sent to the GPU) when it changed
const sigOf = (() => { let sig = ''; const grad = { addColorStop() {} };
  const P = new Proxy({}, { get(_, k) { if (k === 'measureText') return s => ({ width: String(s).length * 20 }); if (k === 'createRadialGradient' || k === 'createLinearGradient') return () => grad; return (...a) => { sig += k + a.join() + ';'; }; },
    set(_, k, v) { sig += k + '=' + v + ';'; return true; } });
  return fn => { sig = ''; fn(P); return sig; }; })();
const isShown = o => { while (o) { if (!o.visible) return false; o = o.parent; } return true; };
export const BTNS = [];
export function railButton(parent, w, x, y, z, draw, onClick, tilt = .55) {
  const [c, g] = mkCanvas(Math.round(512 * w / .2), 192); const t = canvasTex(c);
  const m = new THREE.Mesh(new THREE.BoxGeometry(w, .016, .075), [MAT.wood, MAT.wood, new THREE.MeshBasicMaterial({ map: t }), MAT.wood, MAT.gold, MAT.wood]);
  m.position.set(x, y, z); m.rotation.x = tilt; parent.add(m); PICK.push(m);
  const b = { m, c, g, t, draw, hov: {} }; m.userData.click = () => { onClick(); sfx('click'); redraw(b); UI.dirty = true; };
  m.userData.hover = (hit, src) => { b.hov[src] = !!hit; redraw(b); }; BTNS.push(b); redraw(b); return b;
}
export function redraw(b) { if (!isShown(b.m)) { b.stale = true; return; } b.stale = false; const sig = sigOf(g => paintBtn(b, g)); if (sig === b.sig) return; b.sig = sig; paintBtn(b, b.g); b.t.needsUpdate = true; }
function paintBtn(b, g) { const Wc = b.c.width, Hc = b.c.height, hv = Object.values(b.hov).some(Boolean); g.clearRect(0, 0, Wc, Hc); g.fillStyle = hv ? '#5a3410' : '#24120a'; g.fillRect(0, 0, Wc, Hc); g.lineWidth = 12; g.strokeStyle = hv ? '#fff' : '#d9a93e'; g.strokeRect(6, 6, Wc - 12, Hc - 12); g.textAlign = 'center'; g.textBaseline = 'middle'; b.draw(g, Wc, Hc); }
export const btnText = (s, sub, col = '#ffd54a') => (g, Wc) => { g.fillStyle = col; g.font = `900 ${sub ? 64 : 72}px ${SANS}`; g.fillText(typeof s === 'function' ? s() : s, Wc / 2, sub ? 72 : 98); if (sub) { g.font = `700 38px ${SANS}`; g.fillStyle = '#f3d9b0'; g.fillText(typeof sub === 'function' ? sub() : sub, Wc / 2, 140); } };
export function chipButton(parent, d, x, y, z, sel, onPick) { return railButton(parent, .1, x, y, z, (g, Wc, Hc) => { const s = sel() === d; g.fillStyle = CHIPCOL[d]; g.beginPath(); g.arc(Wc / 2, Hc / 2, 74, 0, 7); g.fill(); g.lineWidth = 12; g.strokeStyle = s ? '#ffd54a' : '#fff'; g.setLineDash(s ? [] : [16, 14]); g.beginPath(); g.arc(Wc / 2, Hc / 2, 68, 0, 7); g.stroke(); g.setLineDash([]);
  g.fillStyle = '#fff'; g.beginPath(); g.arc(Wc / 2, Hc / 2, 40, 0, 7); g.fill(); g.fillStyle = '#222'; g.font = `900 40px ${SANS}`; g.fillText(String(d), Wc / 2, Hc / 2 + 2); if (s) { g.strokeStyle = '#ffd54a'; g.lineWidth = 10; g.strokeRect(5, 5, Wc - 10, Hc - 10); } }, () => { onPick(d); sfx('chip'); BTNS.forEach(redraw); }); }
const BOARD = makeBoard(T, 1.0, 1.5, -1.4, -.2, 'FREAKINATOR CRAPS', () => ({ right: CR.point ? 'Point: ' + CR.point : 'Point: OFF', rightCol: CR.point ? '#fff' : '#ffb3b3', sub: `Streak ${CR.streak % 3}/3 · Run ${CR.run} (best ${SAVE.runBest || 0}) · ${CR.hist.slice(-6).join(' ') || 'no rolls yet'}`, subR: `On the table: ${onTable()}`,
  msg: DICE.state === 'remote' ? 'Someone else is shooting. Watch the dice!' : CR.take ? 'Take back: point at a bet to take chips off' : CR.msg || (CR.phase === 'come' ? 'Come-out roll: bet the Pass Line, then grab the dice and throw!' : `Point is ${CR.point}. Roll a ${CR.point} before a 7!`) }));
const RY2 = RY + .045, RZ = HZ + RAILW / 2 + .005;
railButton(T, .2, -1.22, RY2, RZ, btnText('◀ Universe'), () => { leaveAll(); });
railButton(T, .3, -.92, RY2, RZ, btnText(() => SAVE.chips.toLocaleString(), 'Freak Chips', '#fff'), () => {});
DEN.forEach((d, i) => chipButton(T, d, -.66 + i * .11, RY2, RZ, () => CR.denom, v => { CR.denom = v; }));
railButton(T, .22, .3, RY2, RZ, btnText('ROLL', 'for me'), () => autoRoll());
railButton(T, .22, .54, RY2, RZ, btnText(() => CR.take ? 'DONE' : 'TAKE', () => CR.take ? 'taking back' : 'back'), () => toggleTake());
import { toggleMusic } from './core.js';
railButton(T, .18, .76, RY2, RZ, btnText('♪', () => SAVE.music ? 'music on' : 'music off'), () => toggleMusic());
function toggleTake() { if (busy()) return; if (!CR.take && !canTakeAny()) { toast('Nothing you can take back right now'); return; } CR.take = !CR.take; dirtyFelt = true; UI.dirty = true; BTNS.forEach(redraw); }
export function returnBets() { const back = onTable(); if (back) addChips(back); CR.pass = CR.field = CR.come = CR.odds = CR.dp = CR.dc = 0; for (const o of [CR.cp, CR.pl, CR.dcp, CR.pr]) for (const n in o) o[n] = 0; dirtyChips = true; }
export const LEAVERS = [returnBets];
export function leaveAll() { LEAVERS.forEach(f => f()); save(); setTimeout(() => { location.href = '../'; }, 150); }
addEventListener('pagehide', () => { LEAVERS.forEach(f => f()); save(); });

// ---- dice ----
const DS = .038, DH = DS / 2;
function dieFace(v) { const [c, g] = mkCanvas(128, 128); g.fillStyle = '#d8202f'; g.fillRect(0, 0, 128, 128); g.fillStyle = '#ff5c68'; g.fillRect(0, 0, 128, 8); g.fillStyle = '#fff';
  const P = { 1: [[0, 0]], 2: [[-1, -1], [1, 1]], 3: [[-1, -1], [0, 0], [1, 1]], 4: [[-1, -1], [1, -1], [-1, 1], [1, 1]], 5: [[-1, -1], [1, -1], [0, 0], [-1, 1], [1, 1]], 6: [[-1, -1], [1, -1], [-1, 0], [1, 0], [-1, 1], [1, 1]] }[v];
  for (const [a, b] of P) { g.beginPath(); g.arc(64 + a * 34, 64 + b * 34, 12, 0, 7); g.fill(); } return new THREE.MeshPhongMaterial({ map: canvasTex(c), shininess: 60, specular: '#333333' }); }
const FACEV = [3, 4, 1, 6, 2, 5];
const AXES = [[1, 0, 0], [-1, 0, 0], [0, 1, 0], [0, -1, 0], [0, 0, 1], [0, 0, -1]].map(a => new THREE.Vector3(...a));
const dieMats = FACEV.map(dieFace), dieGeo = new THREE.BoxGeometry(DS, DS, DS);
const DIE = [0, 1].map(() => { const m = new THREE.Mesh(dieGeo, dieMats); T.add(m); PICK.push(m);
  const sh = new THREE.Mesh(new THREE.CircleGeometry(DS * .8, 16), new THREE.MeshBasicMaterial({ color: '#000', transparent: true, opacity: .35, depthWrite: false })); sh.rotation.x = -Math.PI / 2; T.add(sh);
  return { m, sh, v: new THREE.Vector3(), w: new THREE.Vector3(), ground: false, settle: 0, done: false, off: false, target: null }; });
const REST = [new THREE.Vector3(-.025, RY + .035 + DH, HZ + RAILW / 2 - .01), new THREE.Vector3(.025, RY + .035 + DH, HZ + RAILW / 2 - .015)];
const DICE = { state: 'rest', t: 0, hitBack: false, from: [], ret: 0, sendT: 0, mine: false };
function restDice() { DIE.forEach((d, i) => { d.m.position.copy(REST[i]); d.m.quaternion.setFromEuler(new THREE.Euler(0, i * .4, 0)); }); DICE.state = 'rest'; dirtyFelt = true; UI.dirty = true; }
restDice();
const diceGrab = new THREE.Mesh(new THREE.BoxGeometry(.17, .09, .12), new THREE.MeshBasicMaterial({ visible: false })); diceGrab.userData.invisiblePick = true; diceGrab.position.copy(REST[0]).add(REST[1]).multiplyScalar(.5); T.add(diceGrab); PICK.push(diceGrab);
for (const m of [diceGrab, ...DIE.map(d => d.m)]) m.userData.click = () => {};
function topFace(d) { let best = -2, bi = 0; const t = new THREE.Vector3(); AXES.forEach((a, i) => { t.copy(a).applyQuaternion(d.m.quaternion); if (t.y > best) { best = t.y; bi = i; } }); return bi; }
const canShoot = () => CR.phase === 'point' || onTable() > 0;
function onGrab() { CR.take = false; BTNS.forEach(redraw); sfx('rattle'); send({ t: 'cr_grab' });
  if (!CR.rolls) say('pit_shake', 'Pit Boss Bot', "Shake 'em up and let 'em fly!", { ifQuiet: true }); else if (BUDDY === 'joe' && Math.random() < .14) say('joe_blow', 'Joe', 'Give them a blow for luck.', { ifQuiet: true }); }
function launch(p0, v, spread = .035) {
  DICE.state = 'fly'; DICE.t = 0; DICE.hitBack = false; DICE.mine = true; CR.rolls++; CR.msg = ''; UI.dirty = true;
  if (Math.random() < .3) say('stick_out', 'Stickman Bot', 'Dice are out! Here we go!', { ifQuiet: true });
  DIE.forEach((d, i) => { d.m.position.copy(p0).add(new THREE.Vector3((i ? 1 : -1) * spread / 2, 0, rnd(-.01, .01))); d.v.copy(v).add(new THREE.Vector3(rnd(-.15, .15), rnd(-.1, .1), rnd(-.15, .15))); d.w.set(rnd(-25, 25), rnd(-25, 25), rnd(-25, 25)); d.ground = false; d.settle = 0; d.done = false; d.off = false; d.target = null; }); }
function autoRoll() { if (DICE.state !== 'rest') return; if (!canShoot()) { toast('Put chips on the Pass Line (or the Field) first'); sfx('back'); return; } onGrab(); launch(new THREE.Vector3(rnd(-.3, .3), RY + .1, HZ - .05), new THREE.Vector3(rnd(-.35, .35), rnd(.2, .45), -rnd(3.6, 4.4))); }
function throwDice(v, p) {
  if (v.length() < .75 || v.z > -.3) { DIE.forEach(d => { d.m.position.y = Math.max(d.m.position.y, FY + DH); }); say('kane_dropped', 'Kane', 'You dropped something!!', { now: true }); sfx('tap', .8); toast('Throw them toward the back wall!');
    DICE.state = 'return'; DICE.ret = 0; DICE.from = DIE.map(d => d.m.position.clone()); send({ t: 'cr_noroll' }); return; }
  if (v.length() > 7) v.setLength(7); launch(p, v, .04); }
const qInv = () => T.getWorldQuaternion(new THREE.Quaternion()).invert();
GRABS.push({ mesh: diceGrab, near: pW => DICE.state === 'rest' && T.worldToLocal(pW.clone()).distanceTo(diceGrab.position) < .18,
  can: () => DICE.state === 'rest' && canShoot(), why: () => { if (DICE.state === 'rest') { toast('Put chips on the Pass Line (or the Field) first'); sfx('back'); } },
  grab() { DICE.state = 'held'; onGrab(); },
  hold(src, pW, t) { const l = T.worldToLocal(pW.clone()); if (src.id === 'mouse') { l.z = clamp(l.z, -.6, HZ + .25); l.x = clamp(l.x, -HX + .05, HX - .05); }
    DIE.forEach((d, i) => { d.m.position.set(l.x + (i ? .02 : -.02), l.y - (src.id === 'mouse' ? 0 : .01), l.z - (src.id === 'mouse' ? 0 : .03)); d.m.rotation.set(t * 3 + i, t * 2.3, i); }); },
  shake() { sfx('rattle'); },
  release(src, vW) { if (DICE.state !== 'held') return; const v = vW.clone().applyQuaternion(qInv());
    if (src.id === 'mouse') { if (v.z < -.4) { v.z = Math.min(v.z * 1.3, -2.8); v.x *= .6; v.y = rnd(.2, .5); } else v.set(0, 0, 0); } else v.multiplyScalar(1.15);
    throwDice(v, DIE[0].m.position.clone().add(DIE[1].m.position).multiplyScalar(.5)); },
  mousePlane: () => new THREE.Plane(new THREE.Vector3(0, 1, 0), -(RY + .14)) });
const tmpQ = new THREE.Quaternion(), tmpV = new THREE.Vector3(), UP = new THREE.Vector3(0, 1, 0);
function stepDie(d, dt) {
  if (d.done) return; const p = d.m.position;
  if (d.target) { d.m.quaternion.slerp(d.target, Math.min(1, dt * 14)); d.settle += dt; if (d.settle > .3) { d.m.quaternion.copy(d.target); d.done = true; } return; }
  d.v.y -= 9.8 * dt; p.addScaledVector(d.v, dt);
  const wl = d.w.length(); if (wl > 1e-4) { tmpQ.setFromAxisAngle(tmpV.copy(d.w).divideScalar(wl), wl * dt); d.m.quaternion.premultiply(tmpQ); }
  if (p.y < BACKH && p.z < -HZ + DH && Math.abs(p.x) < HX && p.z > -HZ - .1 && p.y > FY) { p.z = -HZ + DH; d.v.z = Math.abs(d.v.z) * .42 + .1; d.v.x += rnd(-.5, .5); d.v.y += rnd(0, .6); d.w.set(rnd(-40, 40), rnd(-40, 40), rnd(-40, 40)); if (!DICE.hitBack) { sfx('knock'); pulseAll(.7, 45); } DICE.hitBack = true; }
  const inside = Math.abs(p.x) < HX + .005 && Math.abs(p.z) < HZ + .005;
  if (p.y < RY && inside) {
    if (p.x > HX - DH) { p.x = HX - DH; d.v.x = -Math.abs(d.v.x) * .5; d.w.y += rnd(-10, 10); sfx('tap', .4); }
    if (p.x < -HX + DH) { p.x = -HX + DH; d.v.x = Math.abs(d.v.x) * .5; d.w.y += rnd(-10, 10); sfx('tap', .4); }
    if (p.z > HZ - DH) { p.z = HZ - DH; d.v.z = -Math.abs(d.v.z) * .5; sfx('tap', .4); }
    d.ground = false;
    if (p.y < FY + DH) { p.y = FY + DH; const vy = -d.v.y;
      if (vy > .3) { d.v.y = vy * .33; d.w.x += rnd(-12, 12); d.w.z += rnd(-12, 12); sfx('tap', clamp(vy / 3, .1, 1)); if (DICE.mine) pulseAll(clamp(vy / 3, .15, .8), 22); } else d.v.y = 0;
      d.ground = true; const f = Math.max(0, 1 - 2.2 * dt); d.v.x *= f; d.v.z *= f;
      const roll = tmpV.set(d.v.z, 0, -d.v.x).divideScalar(DH * 2.2); d.w.lerp(roll, Math.min(1, dt * 6)); d.w.multiplyScalar(Math.max(0, 1 - 2.5 * dt)); }
  } else if (p.y < RY - .01 && !inside) { d.off = true; d.done = true; return; }
  if (p.y < .02) { d.off = true; d.done = true; return; }
  if ((d.ground && d.v.length() < .07) || DICE.t > 5) { if (!d.ground) p.y = FY + DH; if (!inside) { d.off = true; d.done = true; return; }
    const up = AXES[topFace(d)].clone().applyQuaternion(d.m.quaternion); d.target = new THREE.Quaternion().setFromUnitVectors(up, UP).multiply(d.m.quaternion); d.v.set(0, 0, 0); d.w.set(0, 0, 0); d.settle = 0; }
}
function finishRoll() {
  if (DIE.some(d => d.off)) { noRoll('offtable', 'Dice off the table! No roll.'); return; }
  if (!DICE.hitBack) { noRoll('short', 'Too short! Gotta hit the back wall.'); return; }
  const v = DIE.map(d => FACEV[topFace(d)]); DICE.state = 'show'; DICE.t = 0; sendDice(true); send({ t: 'cr_roll', d: v }); resolve(v); }
function noRoll(id, s) { CR.rolls = Math.max(0, CR.rolls - 1); toast(s + ' No roll.', 3.5); say(id, 'Stickman Bot', s, { now: true }); sfx('back'); DICE.state = 'show'; DICE.t = 1.2; send({ t: 'cr_noroll' }); }
function afterRoll() { if (!onTable()) refillIfBroke(); }
function sendDice(force) { if (!NET.on) return; DICE.sendT -= 1 / 60; if (!force && DICE.sendT > 0) return; DICE.sendT = 1 / 20;
  send({ t: 'cr_dice', p: DIE.flatMap(d => d.m.position.toArray().map(v => +v.toFixed(4))), q: DIE.flatMap(d => d.m.quaternion.toArray().map(v => +v.toFixed(4))) }); }
onNet('cr_grab', () => { if (DICE.state === 'rest' || DICE.state === 'return' || DICE.state === 'show') { DICE.state = 'remote'; UI.dirty = true; } });
onNet('cr_dice', m => { if (DICE.state !== 'remote') DICE.state = 'remote'; DIE.forEach((d, i) => { d.m.position.fromArray(m.p, i * 3); d.m.quaternion.fromArray(m.q, i * 4); }); });
onNet('cr_roll', m => { DICE.state = 'show'; DICE.t = 0; DICE.mine = false; resolve(m.d); });
onNet('cr_noroll', () => { DICE.state = 'show'; DICE.t = 1.2; });
onNet('hello', () => { if (NET.host) send({ t: 'cr_state', phase: CR.phase, point: CR.point }); });
onNet('cr_state', m => { if (!onTable()) { CR.phase = m.phase; CR.point = m.point; dirtyChips = dirtyFelt = true; UI.dirty = true; } });

onFrame((dt, t) => {
  if (DICE.state === 'fly') { DICE.t += dt; const n = 6; for (let s = 0; s < n; s++) { for (const d of DIE) stepDie(d, dt / n);
      const [a, b] = DIE; if (!a.done && !b.done && !a.target && !b.target) { const dd = tmpV.subVectors(a.m.position, b.m.position), Ln = dd.length(); if (Ln < DS * 1.1 && Ln > 1e-5) { dd.divideScalar(Ln); const push = (DS * 1.1 - Ln) / 2; a.m.position.addScaledVector(dd, push); b.m.position.addScaledVector(dd, -push); const rel = a.v.dot(dd) - b.v.dot(dd); if (rel < 0) { a.v.addScaledVector(dd, -rel * .8); b.v.addScaledVector(dd, rel * .8); } } } }
    sendDice(false); if (DIE.every(d => d.done)) finishRoll(); }
  else if (DICE.state === 'held') sendDice(false);
  else if (DICE.state === 'show') { DICE.t += dt; if (DICE.t > 2.2) { DICE.state = 'return'; DICE.ret = 0; DICE.from = DIE.map(d => d.m.position.clone()); } }
  else if (DICE.state === 'return') { DICE.ret += dt / .7; const u = Math.min(1, DICE.ret), e = u * u * (3 - 2 * u); DIE.forEach((d, i) => { d.m.position.lerpVectors(DICE.from[i], REST[i], e); d.m.position.y += Math.sin(u * Math.PI) * .12; }); if (u >= 1) { restDice(); afterRoll(); } }
  for (const d of DIE) { const p = d.m.position, onT = Math.abs(p.x) < HX && Math.abs(p.z) < HZ; d.sh.visible = onT && DICE.state !== 'rest' && DICE.state !== 'held'; if (d.sh.visible) { d.sh.position.set(p.x, FY + .001, p.z); d.sh.scale.setScalar(clamp(1 - (p.y - FY) * 2, .3, 1)); } }
  const i = NUMS.indexOf(CR.point), want = i >= 0 ? toLocal(BX0 + i * BW + BW / 2, 370) : puckOff; puck.position.x += (want.x - puck.position.x) * Math.min(1, dt * 6); puck.position.z += (want.z - puck.position.z) * Math.min(1, dt * 6);
  if (joeHopT > 0) joeHopT -= dt; JOE.liftY = joeHopT > 0 ? Math.abs(Math.sin(t * 9)) * .12 : 0;
  if (dirtyChips) rebuildChips(); if (dirtyFelt) drawFelt();
});
// boards and buttons: redraw what you can see when something changed; the rest catch up when they come into view
let boardT = 0; onFrame(dt => { boardT -= dt; if (boardT > 0) return; boardT = .1;
  if (UI.dirty) { UI.dirty = false; for (const b of BOARDS) { if (isShown(b.m)) { b.stale = false; b.draw(); } else b.stale = true; } BTNS.forEach(redraw); return; }
  for (const b of BOARDS) if (b.stale && isShown(b.m)) { b.stale = false; b.draw(); } for (const b of BTNS) if (b.stale) redraw(b); });
export const BOARDS = [BOARD];
KEYS.push(e => { if (RIG.at !== 'craps') return; if (e.code === 'Space' || e.code === 'Enter' || e.code === 'KeyR') { e.preventDefault(); autoRoll(); } else if (e.code === 'KeyT' || e.code === 'Backspace') { e.preventDefault(); toggleTake(); } else if (/^Digit[1-4]$/.test(e.code)) { CR.denom = DEN[+e.code.slice(5) - 1]; BTNS.forEach(redraw); sfx('chip'); } });
BUTTONS.push(k => { if (RIG.at !== 'craps') return; if (k === 'a') autoRoll(); else toggleTake(); });
st.onEnter = () => { BUDDY === 'joe' && say('joe_roll', 'Joe', "Let's roll.", { ifQuiet: true }); };
export function crapsGreet() { say('pit_subaru', 'Pit Boss Bot', 'Well, well, well. Welcome back, Subaru!', { now: true }); if (me() === 'stef') say('stef_subaru', 'Stef', 'Subaru?'); else if (me() === 'leanne') say('leanne_happens', 'Leanne', 'What happens in Vegas...'); if (BUDDY === 'joe') say('joe_roll', 'Joe', "Let's roll."); afterRoll(); }
if (/debug/.test(location.search)) window.DBG = Object.assign(window.DBG || {}, { CR, DICE, DIE, placeBet, autoRoll, resolve, hotStreak, CROWD, T, THREE, playClip });
