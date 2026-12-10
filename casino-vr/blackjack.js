// Blackjack against the cheeky dealer bot (same rules as the 2D game: 6-deck shoe, dealer stands on 17, blackjack pays 3 to 2).
import { THREE, rnd, SANS, SAVE, addChips, toast, UI, refillIfBroke, sfx, say, mkCanvas, canvasTex, rr, MAT, box, standee, station, PICK, onFrame, KEYS, BUTTONS, RIG, pop, pulseAll, pulsePattern, confetti, HANDS, renderer } from './core.js';
import { makeBoard, railButton, btnText, chipStack, BOARDS, LEAVERS, BTNS, redraw } from './craps.js';
import { crowd } from './family.js';

const st = station('blackjack', 'BLACKJACK', 4.6, .6, -Math.PI / 2); const T = st.grp;
const FY = .76, RY = .86, HX = 1.15, HZ = .55, RAILW = .12;
box(T, 2 * HX + 2 * RAILW, FY - .02, 2 * HZ + 2 * RAILW, MAT.wood, 0, (FY - .02) / 2, 0);
box(T, 2 * HX + 2 * RAILW + .02, RY - FY, RAILW, MAT.leather, 0, (FY + RY) / 2, HZ + RAILW / 2); box(T, 2 * HX + 2 * RAILW, RY - FY, RAILW, MAT.wood, 0, (FY + RY) / 2, -HZ - RAILW / 2);
box(T, RAILW, RY - FY, 2 * HZ, MAT.wood, -HX - RAILW / 2, (FY + RY) / 2, 0); box(T, RAILW, RY - FY, 2 * HZ, MAT.wood, HX + RAILW / 2, (FY + RY) / 2, 0);
const lamp = new THREE.PointLight('#ffe2a8', 4, 5, 1.4); lamp.position.set(0, 2.5, 0); T.add(lamp);
const [fc, g] = mkCanvas(2048, 980); { g.fillStyle = '#106b3a'; g.fillRect(0, 0, 2048, 980); const gr = g.createRadialGradient(1024, 300, 50, 1024, 300, 1100); gr.addColorStop(0, 'rgba(80,200,120,.25)'); gr.addColorStop(1, 'rgba(0,0,0,.3)'); g.fillStyle = gr; g.fillRect(0, 0, 2048, 980);
  g.strokeStyle = 'rgba(255,224,138,.85)'; g.lineWidth = 6; g.beginPath(); g.ellipse(1024, 0, 820, 620, 0, .25, Math.PI - .25); g.stroke();
  g.fillStyle = '#ffe08a'; g.textAlign = 'center'; g.textBaseline = 'middle'; g.font = `900 70px ${SANS}`; g.fillText('BLACKJACK PAYS 3 TO 2', 1024, 470); g.font = `700 40px ${SANS}`; g.fillStyle = '#cfe8d6'; g.fillText('Dealer bot stands on all 17s · pretend Freak Chips only', 1024, 540);
  g.strokeStyle = '#fff'; g.lineWidth = 6; g.beginPath(); g.arc(1024, 800, 90, 0, 7); g.stroke(); g.font = `700 30px ${SANS}`; g.fillStyle = '#fff'; g.fillText('BET', 1024, 800);
  g.font = `700 34px ${SANS}`; g.fillStyle = '#ffe08a'; g.fillText('tap the felt to HIT · wave your hand to STAND', 1024, 930); }
const felt = new THREE.Mesh(new THREE.PlaneGeometry(2 * HX, 2 * HZ), new THREE.MeshLambertMaterial({ map: canvasTex(fc) })); felt.rotation.x = -Math.PI / 2; felt.position.y = FY; T.add(felt); PICK.push(felt);

// ---- cards ----
const CW = .15, CHh = .21, cardGeo = new THREE.PlaneGeometry(CW, CHh), CACHE = {};
function cardMat(c) { const k = c ? c.r + c.su : 'back'; if (CACHE[k]) return CACHE[k]; const [cc, x] = mkCanvas(256, 358);
  if (!c) { x.fillStyle = '#fff'; rr(x, 0, 0, 256, 358, 20); x.fill(); x.fillStyle = '#7a1020'; rr(x, 14, 14, 228, 330, 14); x.fill(); x.strokeStyle = '#ffd54a'; x.lineWidth = 6; for (let i = -10; i < 20; i++) { x.beginPath(); x.moveTo(i * 30, 14); x.lineTo(i * 30 + 330, 344); x.stroke(); } x.fillStyle = '#ffd54a'; x.font = `900 60px ${SANS}`; x.textAlign = 'center'; x.textBaseline = 'middle'; x.fillText('CF', 128, 180); }
  else { const red = c.su === '♥' || c.su === '♦'; x.fillStyle = '#fff'; rr(x, 0, 0, 256, 358, 20); x.fill(); x.strokeStyle = '#bbb'; x.lineWidth = 3; x.stroke(); x.fillStyle = red ? '#c41d2a' : '#111'; x.textAlign = 'center'; x.textBaseline = 'middle';
    x.font = `900 76px ${SANS}`; x.fillText(c.r, 54, 60); x.font = `70px ${SANS}`; x.fillText(c.su, 54, 130); x.font = `150px ${SANS}`; x.fillText(c.su, 128, 210); x.save(); x.translate(202, 298); x.rotate(Math.PI); x.font = `900 76px ${SANS}`; x.fillText(c.r, 0, 0); x.restore(); }
  return CACHE[k] = new THREE.MeshPhongMaterial({ map: canvasTex(cc), side: THREE.DoubleSide, shininess: 30 }); }
const BJ = { shoe: [], bet: 25, ph: 'bet', p: [], d: [], hole: true, t: 0, msg: '', staked: 0, queue: [] };
const BJBETS = [10, 25, 50, 100, 250, 500];
function newShoe() { const s = []; for (let k = 0; k < 6; k++) for (const su of '♠♥♦♣') for (const r of ['A', '2', '3', '4', '5', '6', '7', '8', '9', '10', 'J', 'Q', 'K']) s.push({ r, su }); for (let i = s.length - 1; i > 0; i--) { const j = Math.floor(Math.random() * (i + 1)); [s[i], s[j]] = [s[j], s[i]]; } return s; }
function draw1() { if (BJ.shoe.length < 60) BJ.shoe = newShoe(); return { ...BJ.shoe.pop() }; }
function handVal(h) { let v = 0, a = 0; for (const c of h) { if (c.r === 'A') { v += 11; a++; } else if ('JQK'.includes(c.r) || c.r === '10') v += 10; else v += +c.r; } while (v > 21 && a) { v -= 10; a--; } return v; }
const isBJ = h => h.length === 2 && handVal(h) === 21;
const SHOE = new THREE.Vector3(HX - .2, FY + .05, -HZ + .15); box(T, .16, .1, .22, MAT.dark, SHOE.x, FY + .05, SHOE.z);
const CARDS = new THREE.Group(); T.add(CARDS); const meshes = [];
function addCard(c, who, i) { const m = new THREE.Mesh(cardGeo, cardMat(who === 'd' && i === 1 && BJ.hole ? null : c)); m.rotation.x = -Math.PI / 2; m.position.copy(SHOE); CARDS.add(m);
  const to = new THREE.Vector3(-.16 + i * .11, FY + .002 + i * .001, who === 'p' ? .22 : -.22); meshes.push({ m, c, who, i, to, t: 0 }); sfx('card'); pulseAll(.12, 15); }
function flipHole() { const e = meshes.find(x => x.who === 'd' && x.i === 1); if (e) e.m.material = cardMat(e.c); BJ.hole = false; sfx('card'); }
function clearCards() { while (CARDS.children.length) CARDS.remove(CARDS.children[0]); meshes.length = 0; }
let betStack = null; function showBet() { if (betStack) T.remove(betStack); betStack = BJ.staked ? chipStack(T, BJ.staked, new THREE.Vector3(0, FY, HZ - .08)) : null; }
function deal() { if (BJ.ph !== 'bet' && BJ.ph !== 'done') return;
  if (SAVE.chips < BJ.bet) { if (!refillIfBroke()) { BJ.bet = BJBETS.filter(b => b <= SAVE.chips).pop() || 5; toast('Bet lowered to ' + BJ.bet); BTNS.forEach(redraw); } return; }
  addChips(-BJ.bet); BJ.staked = BJ.bet; showBet(); clearCards(); BJ.p = []; BJ.d = []; BJ.hole = true; BJ.msg = ''; BJ.ph = 'dealing'; BJ.queue = ['p', 'd', 'p', 'd']; BJ.t = 0; UI.dirty = true; BTNS.forEach(redraw); }
function hit() { if (BJ.ph !== 'play') return; const c = draw1(); BJ.p.push(c); addCard(c, 'p', BJ.p.length - 1); if (handVal(BJ.p) > 21) finish('pbust'); else if (handVal(BJ.p) === 21) stand(); UI.dirty = true; }
function stand() { if (BJ.ph !== 'play') return; BJ.ph = 'dealer'; BJ.t = 0; UI.dirty = true; BTNS.forEach(redraw); }
function double() { if (BJ.ph !== 'play' || BJ.p.length !== 2) return; if (SAVE.chips < BJ.staked) { toast('Not enough chips to double'); return; } addChips(-BJ.staked); BJ.staked *= 2; showBet(); say('deal_double', 'Dealer Bot', 'Double down? Bold move, Jedi.', { now: true }); const c = draw1(); BJ.p.push(c); addCard(c, 'p', 2); if (handVal(BJ.p) > 21) finish('pbust'); else stand(); }
function finish(kind) { BJ.ph = 'done'; if (BJ.hole) flipHole(); const pv = handVal(BJ.p), dv = handVal(BJ.d); let ret = 0;
  if (kind === 'pbust') { BJ.msg = `Bust with ${pv}!`; say('deal_bust', 'Dealer Bot', "Bust! Ooh, that's gotta hurt.", { now: true }); CROWD.groan(); sfx('lose'); pulseAll(.8, 200); }
  else if (kind === 'pbj') { ret = Math.round(BJ.staked * 2.5); BJ.msg = `BLACKJACK! +${ret}`; say('deal_bj', 'Dealer Bot', 'Blackjack! Show-off.', { now: true }); pop(T, 'BLACKJACK!', 0, 1.35, -.2, 1.6, 2.4); CROWD.cheer(true); sfx('big'); }
  else if (kind === 'dbj') { BJ.msg = 'Dealer has blackjack.'; say('deal_win', 'Dealer Bot', 'House wins. As usual.', { now: true }); sfx('lose'); }
  else if (kind === 'push' || (kind === 'cmp' && pv === dv && dv <= 21)) { ret = BJ.staked; BJ.msg = 'Push. Your bet comes back.'; say('deal_push', 'Dealer Bot', 'Push. Nobody wins. How boring.', { now: true }); }
  else if (dv > 21) { ret = BJ.staked * 2; BJ.msg = `Dealer busts with ${dv}! +${ret}`; say('deal_ibust', 'Dealer Bot', 'I bust? Must be a glitch in my programming.', { now: true }); CROWD.cheer(false); sfx('win'); }
  else if (pv > dv) { ret = BJ.staked * 2; BJ.msg = `${pv} beats ${dv}! +${ret}`; say('deal_youwin', 'Dealer Bot', 'Fine. You win. This time.', { now: true }); CROWD.cheer(false); sfx('win'); }
  else { BJ.msg = `Dealer ${dv} beats ${pv}.`; if (Math.random() < .6) say('deal_win', 'Dealer Bot', 'House wins. As usual.', { now: true }); sfx('lose'); }
  if (ret) { addChips(ret); pulsePattern([[.5, 60, 0], [.8, 80, 130], [1, 120, 280]]); confetti(T.localToWorld(new THREE.Vector3(0, 1.1, .1)), 60); }
  BJ.staked = 0; setTimeout(showBet, 1200); UI.dirty = true; BTNS.forEach(redraw); }
felt.userData.click = () => { if (BJ.ph === 'play') hit(); else if (BJ.ph === 'bet' || BJ.ph === 'done') deal(); };
// wave a hand over the table to stand
let waveT = 0; onFrame((dt) => {
  BJ.t += dt;
  for (const e of meshes) { if (e.t < 1) { e.t = Math.min(1, e.t + dt * 3.5); const u = e.t * e.t * (3 - 2 * e.t); e.m.position.lerpVectors(SHOE, e.to, u); e.m.position.y += Math.sin(u * Math.PI) * .06; } }
  if (BJ.ph === 'dealing' && BJ.t > .35) { BJ.t = 0; const w = BJ.queue.shift(); const h = w === 'p' ? BJ.p : BJ.d; const c = draw1(); h.push(c); addCard(c, w, h.length - 1);
    if (!BJ.queue.length) { if (isBJ(BJ.p) || isBJ(BJ.d)) { BJ.ph = 'wait'; setTimeout(() => finish(isBJ(BJ.p) && isBJ(BJ.d) ? 'push' : isBJ(BJ.p) ? 'pbj' : 'dbj'), 600); } else { BJ.ph = 'play'; say('deal_hit', 'Dealer Bot', 'Tap the table to hit. Wave it off to stand.', { ifQuiet: true }); } BTNS.forEach(redraw); UI.dirty = true; } }
  if (BJ.ph === 'dealer' && BJ.t > .75) { BJ.t = 0; if (BJ.hole) flipHole(); else if (handVal(BJ.d) < 17) { const c = draw1(); BJ.d.push(c); addCard(c, 'd', BJ.d.length - 1); } else finish('cmp'); UI.dirty = true; }
  if (BJ.ph === 'play' && renderer.xr.isPresenting && RIG.at === 'blackjack') { waveT = Math.max(0, waveT - dt); for (const H of HANDS) { const n = H.hist.length; if (!H.src || n < 4 || H.held) continue; const a = T.worldToLocal(H.hist[n - 4].p.clone()), b = T.worldToLocal(H.hist[n - 1].p.clone()), dtt = H.hist[n - 1].t - H.hist[n - 4].t;
      if (dtt > 0 && Math.abs(b.y - FY) < .3 && Math.abs(b.z) < HZ && Math.abs(b.x - a.x) / dtt > 1.3 && Math.abs(b.z - a.z) < .05) { waveT += .4; if (waveT > .5) { waveT = 0; sfx('click'); stand(); } } } }
});

// ---- people, board, buttons ----
standee(T, 'bot', 1.05, 0, -.85, { y: .6 });
const CROWD = crowd(st, [[HX + .35, -.2], [HX + .35, .5], [-HX - .35, .4], [.95, 1.35], [-.95, 1.35]], { hfX: .55, hfZ: .85 });
BOARDS.push(makeBoard(T, .75, 1.38, -1.0, -.15, 'DEALER BOT BLACKJACK', () => ({ right: BJ.p.length ? 'You: ' + handVal(BJ.p) : '', sub: BJ.d.length ? 'Dealer: ' + (BJ.hole ? handVal([BJ.d[0]]) + ' + ?' : handVal(BJ.d)) : 'Bet: ' + BJ.bet, subR: BJ.staked ? 'Staked: ' + BJ.staked : '',
  msg: BJ.ph === 'play' ? 'HIT, STAND or DOUBLE (tap the felt to hit, wave to stand)' : BJ.ph === 'dealer' || BJ.ph === 'dealing' || BJ.ph === 'wait' ? 'Dealer bot is dealing...' : BJ.msg || 'Pick a bet and press DEAL (or tap the felt)' })));
const RY2 = RY + .045, RZ = HZ + RAILW / 2 + .005;
BJBETS.forEach((b, i) => railButton(T, .085, -1.0 + i * .095, RY2, RZ, (x, Wc, Hc) => { const s = BJ.bet === b; x.fillStyle = s ? '#ffd54a' : '#f3d9b0'; x.font = `900 ${b >= 100 ? 66 : 76}px ${SANS}`; x.fillText(String(b), Wc / 2, Hc / 2 + 4); if (s) { x.strokeStyle = '#ffd54a'; x.lineWidth = 14; x.strokeRect(8, 8, Wc - 16, Hc - 16); } }, () => { if (BJ.ph === 'bet' || BJ.ph === 'done') { BJ.bet = b; BTNS.forEach(redraw); UI.dirty = true; } }));
railButton(T, .18, -.33, RY2, RZ, btnText('DEAL'), deal);
railButton(T, .16, -.14, RY2, RZ, btnText('HIT'), hit); railButton(T, .18, .05, RY2, RZ, btnText('STAND'), stand); railButton(T, .2, .26, RY2, RZ, btnText('DOUBLE'), double);
railButton(T, .26, .55, RY2, RZ, btnText(() => SAVE.chips.toLocaleString(), 'Freak Chips', '#fff'), () => {});
LEAVERS.push(() => { if (BJ.staked && (BJ.ph === 'bet' || BJ.ph === 'dealing')) { addChips(BJ.staked); BJ.staked = 0; } });
st.onEnter = () => { if (!BJ.shoe.length) BJ.shoe = newShoe(); say('deal_bets', 'Dealer Bot', 'Place your bet, Jedi. If you dare.', { ifQuiet: true }); };
KEYS.push(e => { if (RIG.at !== 'blackjack') return; const k = e.code; if (k === 'Space' || k === 'Enter') { e.preventDefault(); BJ.ph === 'play' ? hit() : deal(); } else if (k === 'KeyH') hit(); else if (k === 'KeyX') stand(); else if (k === 'KeyD') BJ.ph === 'play' ? double() : deal(); });
BUTTONS.push(k => { if (RIG.at !== 'blackjack') return; if (k === 'a') (BJ.ph === 'play' ? hit() : deal()); else stand(); });
if (/debug/.test(location.search)) window.DBG = Object.assign(window.DBG || {}, { BJ, deal, hit, stand });
void rnd;
