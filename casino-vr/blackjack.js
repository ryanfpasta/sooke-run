// Blackjack against the cheeky dealer bot, played like a real table: three seats (Imogen, you, Tawni), 6-deck shoe,
// dealer peeks for blackjack, insurance on an ace (pays 2 to 1), double down, split (once; split aces get one card),
// late surrender, dealer stands on all 17s, blackjack pays 3 to 2. The family plays basic strategy in their own seats.
import { THREE, SANS, SAVE, addChips, toast, UI, refillIfBroke, sfx, say, mkCanvas, canvasTex, rr, MAT, box, standee, station, PICK, onFrame, KEYS, BUTTONS, RIG, pop, pulseAll, pulsePattern, confetti, HANDS, renderer, me, pick } from './core.js';
import { makeBoard, railButton, chipStack, BOARDS, LEAVERS, BTNS, redraw } from './craps.js';
import { crowd } from './family.js';

const st = station('blackjack', 'BLACKJACK', 4.6, .6, -Math.PI / 2); const T = st.grp;
const FY = .76, RY = .86, HX = 1.15, HZ = .55, RAILW = .12;
box(T, 2 * HX + 2 * RAILW, FY - .02, 2 * HZ + 2 * RAILW, MAT.wood, 0, (FY - .02) / 2, 0);
box(T, 2 * HX + 2 * RAILW + .02, RY - FY, RAILW, MAT.leather, 0, (FY + RY) / 2, HZ + RAILW / 2); box(T, 2 * HX + 2 * RAILW, RY - FY, RAILW, MAT.wood, 0, (FY + RY) / 2, -HZ - RAILW / 2);
box(T, RAILW, RY - FY, 2 * HZ, MAT.wood, -HX - RAILW / 2, (FY + RY) / 2, 0); box(T, RAILW, RY - FY, 2 * HZ, MAT.wood, HX + RAILW / 2, (FY + RY) / 2, 0);
const lamp = new THREE.PointLight('#ffe2a8', 4, 5, 1.4); lamp.position.set(0, 2.5, 0); T.add(lamp);

// ---- seats: family to your left and right ----
const FAM = ['imogen', 'tawni'].filter(c => c !== me());
const SEATS = [];
if (FAM.includes('tawni')) SEATS.push({ k: 'R', c: 'tawni', name: 'Tawni', x: .74, z: .1, ai: true });
SEATS.push({ k: 'me', c: me(), name: 'You', x: 0, z: .18, ai: false });
if (FAM.includes('imogen')) SEATS.push({ k: 'L', c: 'imogen', name: 'Imogen', x: -.74, z: .1, ai: true });
const MY = SEATS.find(s => s.k === 'me');
const CROWD = crowd(st, FAM.map(c => c === 'tawni' ? [1.3, .75] : [-1.3, .75]), { who: FAM, hfX: .5, hfZ: .9 });
SEATS.forEach(s => { if (s.ai) s.p = CROWD.people.find(p => p.c === s.c); });

// ---- felt ----
const PXW = 2048, PXH = 980, px = x => (x + HX) / (2 * HX) * PXW, py = z => (z + HZ) / (2 * HZ) * PXH;
const [fc, g] = mkCanvas(PXW, PXH); { g.fillStyle = '#106b3a'; g.fillRect(0, 0, PXW, PXH); const gr = g.createRadialGradient(1024, 300, 50, 1024, 300, 1100); gr.addColorStop(0, 'rgba(80,200,120,.25)'); gr.addColorStop(1, 'rgba(0,0,0,.3)'); g.fillStyle = gr; g.fillRect(0, 0, PXW, PXH);
  g.textAlign = 'center'; g.textBaseline = 'middle';
  g.fillStyle = '#ffe08a'; g.font = `900 58px ${SANS}`; g.fillText('BLACKJACK PAYS 3 TO 2', 1024, 345);
  g.font = `700 34px ${SANS}`; g.fillStyle = '#cfe8d6'; g.fillText('Dealer must stand on all 17s · Insurance pays 2 to 1', 1024, 400);
  g.strokeStyle = 'rgba(255,224,138,.85)'; g.lineWidth = 5; g.beginPath(); g.ellipse(1024, -40, 900, 520, 0, .18, Math.PI - .18); g.stroke();
  g.font = `800 30px ${SANS}`; g.fillStyle = '#ffe08a'; g.fillText('INSURANCE PAYS 2 TO 1', 1024, 500);
  for (const s of SEATS) { const cx = px(s.x), cy = py(s.z + .19); g.strokeStyle = '#fff'; g.lineWidth = 6; g.beginPath(); g.arc(cx, cy, 70, 0, 7); g.stroke(); g.font = `700 26px ${SANS}`; g.fillStyle = '#fff'; g.fillText(s.ai ? s.name.toUpperCase() : 'YOU', cx, cy + 100); }
  g.font = `700 28px ${SANS}`; g.fillStyle = '#ffe08a'; g.fillText('tap the felt to HIT · wave your hand to STAND', 1024, 950); }
const felt = new THREE.Mesh(new THREE.PlaneGeometry(2 * HX, 2 * HZ), new THREE.MeshLambertMaterial({ map: canvasTex(fc) })); felt.rotation.x = -Math.PI / 2; felt.position.y = FY; T.add(felt); PICK.push(felt);

// ---- cards ----
const CW = .13, CHh = .182, cardGeo = new THREE.PlaneGeometry(CW, CHh), CACHE = {};
function cardMat(c) { const k = c ? c.r + c.su : 'back'; if (CACHE[k]) return CACHE[k]; const [cc, x] = mkCanvas(256, 358);
  if (!c) { x.fillStyle = '#fff'; rr(x, 0, 0, 256, 358, 20); x.fill(); x.fillStyle = '#7a1020'; rr(x, 14, 14, 228, 330, 14); x.fill(); x.strokeStyle = '#ffd54a'; x.lineWidth = 6; for (let i = -10; i < 20; i++) { x.beginPath(); x.moveTo(i * 30, 14); x.lineTo(i * 30 + 330, 344); x.stroke(); } x.fillStyle = '#ffd54a'; x.font = `900 60px ${SANS}`; x.textAlign = 'center'; x.textBaseline = 'middle'; x.fillText('CF', 128, 180); }
  else { const red = c.su === '♥' || c.su === '♦'; x.fillStyle = '#fff'; rr(x, 0, 0, 256, 358, 20); x.fill(); x.strokeStyle = '#bbb'; x.lineWidth = 3; x.stroke(); x.fillStyle = red ? '#c41d2a' : '#111'; x.textAlign = 'center'; x.textBaseline = 'middle';
    x.font = `900 76px ${SANS}`; x.fillText(c.r, 54, 60); x.font = `70px ${SANS}`; x.fillText(c.su, 54, 130); x.font = `150px ${SANS}`; x.fillText(c.su, 128, 210); x.save(); x.translate(202, 298); x.rotate(Math.PI); x.font = `900 76px ${SANS}`; x.fillText(c.r, 0, 0); x.restore(); }
  return CACHE[k] = new THREE.MeshPhongMaterial({ map: canvasTex(cc), side: THREE.DoubleSide, shininess: 30 }); }
const BJBETS = [10, 25, 50, 100, 250, 500];
const BJ = { shoe: [], bet: 25, ph: 'bet', d: [], hole: true, msg: '', q: [], turn: -1, ins: 0, insOffered: false };
// each seat has hands: [{ cards, bet, done, dbl, split, aces, res }]
function newShoe() { const s = []; for (let k = 0; k < 6; k++) for (const su of '♠♥♦♣') for (const r of ['A', '2', '3', '4', '5', '6', '7', '8', '9', '10', 'J', 'Q', 'K']) s.push({ r, su }); for (let i = s.length - 1; i > 0; i--) { const j = Math.floor(Math.random() * (i + 1)); [s[i], s[j]] = [s[j], s[i]]; } return s; }
function draw1() { if (BJ.shoe.length < 60) { BJ.shoe = newShoe(); say('deal_shuffle', 'Dealer Bot', 'Fresh shoe! Shuffling up.', { ifQuiet: true }); } return { ...BJ.shoe.pop() }; }
const cv = c => c.r === 'A' ? 11 : 'JQK'.includes(c.r) || c.r === '10' ? 10 : +c.r;
function handVal(h) { let v = 0, a = 0; for (const c of h) { v += cv(c); if (c.r === 'A') a++; } while (v > 21 && a) { v -= 10; a--; } return v; }
const isSoft = h => { let v = 0, a = 0; for (const c of h) { v += cv(c); if (c.r === 'A') a++; } while (v > 21 && a) { v -= 10; a--; } return a > 0 && v <= 21; };
const natural = H => H.cards.length === 2 && handVal(H.cards) === 21 && !H.split;
const SHOE = new THREE.Vector3(HX - .22, FY + .05, -HZ + .16); box(T, .16, .1, .22, MAT.dark, SHOE.x, FY + .05, SHOE.z);
const CARDS = new THREE.Group(); T.add(CARDS); const ENT = [];
function handAnchor(s, hi) { const n = s.hands.length; return [s.x + (n > 1 ? (hi ? .17 : -.17) : 0), s.z]; }
function cardTarget(e) { if (e.dealer) return new THREE.Vector3(-.2 + e.i * .14, FY + .002 + e.i * .001, -.3);
  const [x, z] = handAnchor(e.s, e.h); return new THREE.Vector3(x - .05 + e.i * .04, FY + .002 + e.i * .0012, z - e.i * .035); }
function addCard(c, s, h, faceDown) { const H = s ? s.hands[h] : null; const i = s ? H.cards.length - 1 : BJ.d.length - 1;
  const m = new THREE.Mesh(cardGeo, cardMat(faceDown ? null : c)); m.rotation.x = -Math.PI / 2; m.position.copy(SHOE); if (H && H.dbl && i === 2) m.rotation.z = Math.PI / 2; CARDS.add(m);
  const e = { m, c, s, h, i, dealer: !s, from: SHOE.clone(), t: 0 }; e.to = cardTarget(e); ENT.push(e); sfx('card'); pulseAll(.1, 12); return e; }
function relayout(s) { for (const e of ENT) if (e.s === s) { e.from = e.m.position.clone(); e.to = cardTarget(e); e.t = 0; } }
function flipHole() { const e = ENT.find(x => x.dealer && x.i === 1); if (e) e.m.material = cardMat(e.c); BJ.hole = false; sfx('card'); }
// little tags in front of each hand: the total, BUST, BLACKJACK, WIN +50
const TAGS = [];
function tag(x, z, txt, col = '#fff') { const [c, x2] = mkCanvas(256, 80); x2.fillStyle = 'rgba(10,20,14,.82)'; rr(x2, 4, 4, 248, 72, 30); x2.fill(); x2.fillStyle = col; x2.font = `900 44px ${SANS}`; x2.textAlign = 'center'; x2.textBaseline = 'middle'; x2.fillText(txt, 128, 44);
  const m = new THREE.Mesh(new THREE.PlaneGeometry(.24, .075), new THREE.MeshBasicMaterial({ map: canvasTex(c), transparent: true, depthWrite: false })); m.position.set(x, FY + .11, z); m.rotation.x = -.35; T.add(m); TAGS.push(m); return m; }
function clearTags() { TAGS.forEach(m => T.remove(m)); TAGS.length = 0; }
function retag() { clearTags(); for (const s of SEATS) s.hands.forEach((H, hi) => { if (!H.cards.length) return; const [x, z] = handAnchor(s, hi); const v = handVal(H.cards);
    const txt = H.res || (natural(H) ? 'BJ!' : v > 21 ? 'BUST' : (isSoft(H.cards) && v < 21 ? 'soft ' : '') + v); const col = H.res ? (/WIN|BJ/.test(H.res) ? '#7dff9a' : H.res === 'PUSH' ? '#ffe08a' : '#ff8a8a') : v > 21 ? '#ff8a8a' : '#fff';
    tag(x, z - .17, txt, col); if (BJ.turn >= 0 && SEATS[BJ.turn] === s && s.cur === hi && BJ.ph === 'play') tag(x, z - .17, s.ai ? 'thinking...' : 'YOUR TURN', '#ffd54a').position.y = FY + .17; });
  if (BJ.d.length) tag(-.13, -.45, BJ.hole ? 'Dealer ' + cv(BJ.d[0]) + ' + ?' : handVal(BJ.d) > 21 ? 'Dealer BUST' : 'Dealer ' + handVal(BJ.d), '#ffe08a'); }
// chips in the bet circles
const STACKS = new THREE.Group(); T.add(STACKS);
function showBets() { while (STACKS.children.length) STACKS.remove(STACKS.children[0]);
  for (const s of SEATS) { if (!s.hands) continue; s.hands.forEach((H, hi) => { if (H.bet) { const [x, z] = handAnchor(s, hi); chipStack(STACKS, H.bet, new THREE.Vector3(x, FY, z + .19)); } }); }
  if (BJ.ins) chipStack(STACKS, BJ.ins, new THREE.Vector3(.12, FY, -.05)); }

// ---- the action queue: everything at the table happens one step at a time, like a real dealer ----
const later = (wait, fn) => BJ.q.push({ wait, fn });
function idle() { return BJ.ph === 'bet' || BJ.ph === 'done'; }
function deal() { if (!idle()) return;
  if (SAVE.chips < BJ.bet) { if (!refillIfBroke()) { BJ.bet = BJBETS.filter(b => b <= SAVE.chips).pop() || 5; toast('Bet lowered to ' + BJ.bet); BTNS.forEach(redraw); } return; }
  addChips(-BJ.bet); BJ.q.length = 0; while (CARDS.children.length) CARDS.remove(CARDS.children[0]); ENT.length = 0; clearTags();
  for (const s of SEATS) { s.hands = [{ cards: [], bet: s.ai ? pick([10, 25, 25, 50, 100]) : BJ.bet }]; s.cur = 0; }
  BJ.d = []; BJ.hole = true; BJ.msg = ''; BJ.ins = 0; BJ.insOffered = false; BJ.turn = -1; BJ.ph = 'dealing'; showBets();
  for (let r = 0; r < 2; r++) { for (const s of SEATS) later(.32, () => { const c = draw1(); s.hands[0].cards.push(c); addCard(c, s, 0); });
    later(.32, () => { const c = draw1(); BJ.d.push(c); addCard(c, null, 0, r === 1); }); }
  later(.4, afterDeal); UI.dirty = true; BTNS.forEach(redraw); }
function afterDeal() { retag(); const up = BJ.d[0];
  if (up.r === 'A') { BJ.ph = 'ins'; BJ.insOffered = true; say('deal_ins', 'Dealer Bot', 'Dealer shows an ace. Insurance, anyone?', { now: true }); BJ.msg = 'Dealer shows an ace: INSURANCE costs half your bet and pays 2 to 1 if the dealer has blackjack.';
    for (const s of SEATS) if (s.ai && s.p) s.p.s.wave = .6; UI.dirty = true; BTNS.forEach(redraw); return; }
  peek(); }
function insure(yes) { if (BJ.ph !== 'ins') return; if (yes) { const amt = Math.floor(MY.hands[0].bet / 2); if (SAVE.chips < amt) { toast('Not enough chips for insurance'); return; } addChips(-amt); BJ.ins = amt; showBets(); sfx('chip'); }
  BJ.ph = 'peek'; BTNS.forEach(redraw); later(.6, peek); }
function peek() { const up = cv(BJ.d[0]);
  if (up >= 10) { BJ.ph = 'peek'; BJ.msg = 'Dealer peeks for blackjack...'; UI.dirty = true;
    later(1.0, () => { if (handVal(BJ.d) === 21) { flipHole(); say('deal_hasbj', 'Dealer Bot', 'Dealer has blackjack! Sorry, folks.', { now: true }); BJ.msg = 'Dealer has blackjack.'; settle(); }
      else { if (BJ.ins) { BJ.msg = 'No dealer blackjack. Insurance loses.'; BJ.ins = 0; showBets(); } say('deal_peek', 'Dealer Bot', 'Nope, no blackjack. Play on!', { now: true }); startTurns(); } }); return; }
  startTurns(); }
function startTurns() { BJ.ph = 'play'; BJ.turn = -1; nextSeat(); }
function nextSeat() { BJ.turn++; if (BJ.turn >= SEATS.length) { BJ.turn = -1; return dealerPlay(); }
  const s = SEATS[BJ.turn]; s.cur = 0;
  if (natural(s.hands[0])) { if (s.ai) famSay(s, 'bj'); else { pop(T, 'BLACKJACK!', 0, 1.35, -.1, 1.4, 2.2); sfx('big'); } s.hands[0].done = true; later(.6, nextSeat); retag(); return; }
  retag(); UI.dirty = true; BTNS.forEach(redraw);
  if (s.ai) later(1.1, () => aiStep(s)); else { say('deal_turn', 'Dealer Bot', 'Your move, Jedi.', { ifQuiet: true }); BJ.msg = ''; } }
function nextHand(s) { const H = s.hands[s.cur]; H.done = true; if (s.cur + 1 < s.hands.length) { s.cur++; const N = s.hands[s.cur];
    if (N.cards.length < 2) { later(.4, () => { const c = draw1(); N.cards.push(c); addCard(c, s, s.cur); retag(); if (N.aces || handVal(N.cards) === 21) later(.5, () => nextHand(s)); else if (s.ai) later(1, () => aiStep(s)); UI.dirty = true; BTNS.forEach(redraw); }); return; } }
  else later(.5, nextSeat); retag(); UI.dirty = true; BTNS.forEach(redraw); }
const myTurn = () => BJ.ph === 'play' && BJ.turn >= 0 && SEATS[BJ.turn] === MY && !BJ.q.length;
const curH = s => s.hands[s.cur];
const canDouble = s => { const H = curH(s); return H.cards.length === 2 && !H.aces; };
const canSplit = s => { const H = curH(s); return s.hands.length === 1 && H.cards.length === 2 && cv(H.cards[0]) === cv(H.cards[1]); };
const canSurrender = s => s.hands.length === 1 && curH(s).cards.length === 2;
// ---- what you (or the family) can do ----
function doHit(s) { const H = curH(s), c = draw1(); H.cards.push(c); addCard(c, s, s.cur); const v = handVal(H.cards); retag();
  if (v > 21) { H.res = 'BUST'; if (s.ai) famSay(s, 'bust'); else { say('deal_bust', 'Dealer Bot', "Bust! Ooh, that's gotta hurt.", { now: true }); sfx('lose'); pulseAll(.7, 150); } later(.7, () => nextHand(s)); }
  else if (v === 21) later(.6, () => nextHand(s)); else if (s.ai) later(1.0, () => aiStep(s)); UI.dirty = true; }
function doStand(s) { nextHand(s); }
function doDouble(s) { const H = curH(s); if (!s.ai) { if (SAVE.chips < H.bet) { toast('Not enough chips to double'); return false; } addChips(-H.bet); say('deal_double', 'Dealer Bot', 'Double down? Bold move, Jedi.', { now: true }); }
  H.bet *= 2; H.dbl = true; showBets(); const c = draw1(); H.cards.push(c); addCard(c, s, s.cur); retag(); if (handVal(H.cards) > 21) { H.res = 'BUST'; if (s.ai) famSay(s, 'bust'); }
  later(.8, () => nextHand(s)); return true; }
function doSplit(s) { const H = curH(s); if (!s.ai) { if (SAVE.chips < H.bet) { toast('Not enough chips to split'); return false; } addChips(-H.bet); say('deal_split', 'Dealer Bot', 'Splitting! Two hands, twice the fun.', { now: true }); }
  const aces = H.cards[0].r === 'A', b = { cards: [H.cards.pop()], bet: H.bet, split: true, aces }; H.split = true; H.aces = aces; s.hands.push(b);
  const moved = ENT.find(e => e.s === s && e.h === 0 && e.i === 1); if (moved) { moved.h = 1; moved.i = 0; } relayout(s); showBets(); sfx('chip');
  later(.5, () => { const c = draw1(); H.cards.push(c); addCard(c, s, 0); retag(); if (aces || handVal(H.cards) === 21) later(.5, () => nextHand(s)); else if (s.ai) later(1, () => aiStep(s)); UI.dirty = true; BTNS.forEach(redraw); }); return true; }
function doSurrender(s) { const H = curH(s); H.res = 'GAVE UP'; H.surr = true; if (!s.ai) say('deal_surr', 'Dealer Bot', "Surrender? I'll take half. Thank you very much.", { now: true }); retag(); later(.5, () => nextHand(s)); }
function act(kind) { if (!myTurn()) { if (kind === 'hit' && idle()) deal(); return; } const s = MY;
  if (kind === 'hit') doHit(s); else if (kind === 'stand') { sfx('click'); doStand(s); }
  else if (kind === 'double') { if (!canDouble(s)) { toast('You can only double on your first two cards'); sfx('back'); return; } doDouble(s); }
  else if (kind === 'split') { if (!canSplit(s)) { toast('Split needs a pair (two cards of the same value), once per hand'); sfx('back'); return; } doSplit(s); }
  else if (kind === 'surrender') { if (!canSurrender(s)) { toast('Surrender only on your first two cards'); sfx('back'); return; } doSurrender(s); }
  UI.dirty = true; BTNS.forEach(redraw); }

// ---- the family plays basic strategy (multi-deck, dealer stands on soft 17) ----
function strategy(H, up, first, pairOK) { const v = handVal(H.cards), soft = isSoft(H.cards);
  if (pairOK && H.cards.length === 2 && cv(H.cards[0]) === cv(H.cards[1])) { const p = cv(H.cards[0]);
    if (p === 11 || p === 8) return 'split'; if (p === 9 && ![7, 10, 11].includes(up)) return 'split'; if ((p === 7 || p === 2 || p === 3) && up <= 7) return 'split'; if (p === 6 && up <= 6) return 'split'; if (p === 4 && (up === 5 || up === 6)) return 'split'; }
  if (first && !soft && ((v === 16 && up >= 9) || (v === 15 && up === 10))) return 'surrender';
  if (soft) { if (v >= 19) return 'stand'; if (v === 18) return first && up >= 3 && up <= 6 ? 'double' : up >= 9 ? 'hit' : 'stand';
    if (v === 17) return first && up >= 3 && up <= 6 ? 'double' : 'hit'; if (v >= 15) return first && up >= 4 && up <= 6 ? 'double' : 'hit'; return first && up >= 5 && up <= 6 ? 'double' : 'hit'; }
  if (v >= 17) return 'stand'; if (v >= 13) return up <= 6 ? 'stand' : 'hit'; if (v === 12) return up >= 4 && up <= 6 ? 'stand' : 'hit';
  if (v === 11) return first && up <= 10 ? 'double' : 'hit'; if (v === 10) return first && up <= 9 ? 'double' : 'hit'; if (v === 9) return first && up >= 3 && up <= 6 ? 'double' : 'hit'; return 'hit'; }
function aiStep(s) { if (BJ.ph !== 'play' || SEATS[BJ.turn] !== s) return; const H = curH(s); if (H.done) return; if (handVal(H.cards) >= 21) return nextHand(s);
  const m = strategy(H, cv(BJ.d[0]), H.cards.length === 2 && !H.aces, s.hands.length === 1);
  if (m === 'hit') { famSay(s, 'hit'); later(.5, () => doHit(s)); } else if (m === 'stand') { famSay(s, 'stand'); later(.4, () => doStand(s)); }
  else if (m === 'double') { famSay(s, 'double'); later(.5, () => doDouble(s)); } else if (m === 'split') { famSay(s, 'split'); later(.5, () => doSplit(s)); }
  else { famSay(s, 'surr'); later(.4, () => doSurrender(s)); } }
const FL = { imogen: { hit: 'Hit me!', stand: "I'll stay.", double: 'Double down!', split: 'Split them!', surr: "I'll give this one up.", bj: 'Blackjack, baby!', bust: 'Oh, bust!', win: 'Yes! Winner!', lose: 'Oh, rubbish.', push: 'Push. Fair enough.' },
  tawni: { hit: 'Hit me, please.', stand: "I'm good.", double: "Let's double it!", split: 'Split!', surr: 'Nope. I surrender.', bj: 'Blackjack!', bust: 'Aw, I busted.', win: 'Woo! I won!', lose: 'Darn it.', push: 'A push. Okay!' } };
function famSay(s, k, opt = { now: false }) { const t = FL[s.c] && FL[s.c][k]; if (!t) return; say(`bj_${s.c}_${k}`, s.name, t, opt);
  if (s.p) { if (k === 'win' || k === 'bj') s.p.hop = 1.4; else if (k === 'bust' || k === 'lose') s.p.slump = 1.6; else s.p.s.wave = .5; } }

// ---- the dealer plays, then everyone gets paid ----
function dealerPlay() { BJ.ph = 'dealer'; UI.dirty = true; BTNS.forEach(redraw);
  const live = SEATS.some(s => s.hands.some(H => !H.surr && handVal(H.cards) <= 21 && !natural(H)));
  later(.7, () => { flipHole(); retag(); if (!live) return later(.8, settle); const step = () => { if (handVal(BJ.d) < 17) { later(.8, () => { const c = draw1(); BJ.d.push(c); addCard(c, null, 0); retag(); step(); }); } else later(.8, settle); }; step(); }); }
function settle() { BJ.ph = 'done'; if (BJ.hole) flipHole(); const dv = handVal(BJ.d), dbj = BJ.d.length === 2 && dv === 21; let mine = 0, myBet = 0, best = '';
  if (BJ.ins) { if (dbj) { addChips(BJ.ins * 3); toast(`Insurance pays 2 to 1: +${BJ.ins * 2}`); } BJ.ins = 0; }
  for (const s of SEATS) { let net = 0; s.hands.forEach(H => { const pv = handVal(H.cards); let ret = 0;
      if (H.surr) { ret = H.bet / 2; H.res = 'GAVE UP'; }
      else if (natural(H)) { ret = dbj ? H.bet : H.bet * 2.5; H.res = dbj ? 'PUSH' : 'BJ +' + H.bet * 1.5; }
      else if (pv > 21) { ret = 0; H.res = 'BUST'; }
      else if (dbj) { ret = 0; H.res = 'LOSE'; }
      else if (dv > 21 || pv > dv) { ret = H.bet * 2; H.res = 'WIN +' + H.bet; }
      else if (pv === dv) { ret = H.bet; H.res = 'PUSH'; } else { ret = 0; H.res = 'LOSE'; }
      ret = Math.round(ret); net += ret - H.bet; if (!s.ai) { mine += ret; myBet += H.bet; } });
    s.net = net; if (s.ai) setTimeout(() => famSay(s, s.hands.some(H => /BJ/.test(H.res)) ? 'bj' : net > 0 ? 'win' : net < 0 ? (s.hands.every(H => H.res === 'BUST') ? 'bust' : 'lose') : 'push'), 900 + 700 * SEATS.indexOf(s)); }
  if (mine) addChips(mine); const net = mine - myBet; best = MY.hands.map(H => H.res).join(' · ');
  if (dv > 21) say('deal_ibust', 'Dealer Bot', 'I bust? Must be a glitch in my programming.', { now: true });
  if (net > 0) { BJ.msg = `${best}  ·  you're up ${net}!`; sfx(net >= 200 ? 'big' : 'win'); pulsePattern([[.5, 60, 0], [.8, 80, 130], [1, 120, 280]]); confetti(T.localToWorld(new THREE.Vector3(0, 1.1, .1)), 60); if (dv <= 21) say('deal_youwin', 'Dealer Bot', 'Fine. You win. This time.'); CROWD.cheer(net >= 100); }
  else if (net < 0) { BJ.msg = `${best}  ·  down ${-net}`; sfx('lose'); if (dv <= 21 && Math.random() < .6) say('deal_win', 'Dealer Bot', 'House wins. As usual.'); }
  else { BJ.msg = `${best}  ·  even money, your chips come back`; if (Math.random() < .5) say('deal_push', 'Dealer Bot', 'Push. Nobody wins. How boring.'); }
  retag(); UI.dirty = true; BTNS.forEach(redraw); later(2.5, () => { for (const s of SEATS) s.hands.forEach(H => H.bet = 0); showBets(); }); }
felt.userData.click = () => { if (myTurn()) act('hit'); else if (idle()) deal(); };

let waveT = 0; onFrame((dt) => {
  if (BJ.q.length) { const h = BJ.q[0]; h.wait -= dt * (BJ.speed || 1); if (h.wait <= 0) { BJ.q.shift(); h.fn(); if (!BJ.q.length) BTNS.forEach(redraw); } }
  for (const e of ENT) { if (e.t < 1) { e.t = Math.min(1, e.t + dt * 3.5); const u = e.t * e.t * (3 - 2 * e.t); e.m.position.lerpVectors(e.from, e.to, u); e.m.position.y += Math.sin(u * Math.PI) * .06; } }
  // wave a hand flat over the table to stand
  if (myTurn() && renderer.xr.isPresenting && RIG.at === 'blackjack') { waveT = Math.max(0, waveT - dt); for (const H of HANDS) { const n = H.hist.length; if (!H.src || n < 4 || H.held) continue; const a = T.worldToLocal(H.hist[n - 4].p.clone()), b = T.worldToLocal(H.hist[n - 1].p.clone()), dtt = H.hist[n - 1].t - H.hist[n - 4].t;
      if (dtt > 0 && Math.abs(b.y - FY) < .3 && Math.abs(b.z) < HZ && Math.abs(b.x - a.x) / dtt > 1.3 && Math.abs(b.z - a.z) < .05) { waveT += .4; if (waveT > .5) { waveT = 0; act('stand'); } } } }
});

// ---- dealer, board, buttons ----
standee(T, 'bot', 1.05, 0, -.85, { y: .6 });
const myV = () => MY.hands && MY.hands[MY.cur] && MY.hands[MY.cur].cards.length ? handVal(MY.hands[MY.cur].cards) : 0;
BOARDS.push(makeBoard(T, .75, 1.38, -1.0, -.15, 'DEALER BOT BLACKJACK', () => ({ right: myV() ? 'You: ' + myV() + (MY.hands.length > 1 ? ` (hand ${MY.cur + 1} of 2)` : '') : 'Bet: ' + BJ.bet,
  sub: BJ.d.length ? 'Dealer: ' + (BJ.hole ? cv(BJ.d[0]) + ' + ?' : handVal(BJ.d)) : 'Imogen and Tawni play the other seats', subR: 'Shoe: ' + BJ.shoe.length + ' cards',
  msg: BJ.ph === 'ins' ? 'Dealer shows an ace. INSURE (half your bet, pays 2 to 1) or NO THANKS?' : myTurn() ? 'Your turn: HIT, STAND, DOUBLE' + (canSplit(MY) ? ', SPLIT' : '') + (canSurrender(MY) ? ' or GIVE UP (get half back)' : '') : BJ.ph === 'play' ? `${SEATS[BJ.turn] ? SEATS[BJ.turn].name : ''} is playing...` : BJ.ph === 'dealing' || BJ.ph === 'peek' || BJ.ph === 'dealer' ? BJ.msg || 'Dealer bot is dealing...' : BJ.msg || 'Pick a bet and press DEAL (or tap the felt)' })));
const RY2 = RY + .045, RZ = HZ + RAILW / 2 + .005;
// buttons dim when you can't use them right now
const bjBtn = (label, sub, on) => (x, Wc) => { const ok = on(); x.globalAlpha = ok ? 1 : .3; x.fillStyle = '#ffd54a'; x.font = `900 ${sub ? 58 : 68}px ${SANS}`; x.fillText(typeof label === 'function' ? label() : label, Wc / 2, sub ? 72 : 98);
  if (sub) { x.font = `700 34px ${SANS}`; x.fillStyle = '#f3d9b0'; x.fillText(typeof sub === 'function' ? sub() : sub, Wc / 2, 140); } x.globalAlpha = 1; };
BJBETS.forEach((b, i) => railButton(T, .085, -1.02 + i * .093, RY2, RZ, (x, Wc, Hc) => { const s = BJ.bet === b; x.globalAlpha = idle() ? 1 : .45; x.fillStyle = s ? '#ffd54a' : '#f3d9b0'; x.font = `900 ${b >= 100 ? 66 : 76}px ${SANS}`; x.fillText(String(b), Wc / 2, Hc / 2 + 4); if (s) { x.strokeStyle = '#ffd54a'; x.lineWidth = 14; x.strokeRect(8, 8, Wc - 16, Hc - 16); } x.globalAlpha = 1; }, () => { if (idle()) { BJ.bet = b; BTNS.forEach(redraw); UI.dirty = true; } }));
railButton(T, .2, -.37, RY2, RZ, bjBtn(() => BJ.ph === 'ins' ? 'INSURE' : 'DEAL', () => BJ.ph === 'ins' ? 'half bet · 2 to 1' : 'bet ' + BJ.bet, () => idle() || BJ.ph === 'ins'), () => BJ.ph === 'ins' ? insure(true) : deal());
railButton(T, .17, -.17, RY2, RZ, bjBtn(() => BJ.ph === 'ins' ? 'NO' : 'HIT', () => BJ.ph === 'ins' ? 'no thanks' : 'take a card', () => myTurn() || BJ.ph === 'ins'), () => BJ.ph === 'ins' ? insure(false) : act('hit'));
railButton(T, .17, .01, RY2, RZ, bjBtn('STAND', 'stay', myTurn), () => act('stand'));
railButton(T, .18, .195, RY2, RZ, bjBtn('DOUBLE', 'one more card', () => myTurn() && canDouble(MY)), () => act('double'));
railButton(T, .16, .375, RY2, RZ, bjBtn('SPLIT', 'a pair', () => myTurn() && canSplit(MY)), () => act('split'));
railButton(T, .17, .55, RY2, RZ, bjBtn('GIVE UP', 'half back', () => myTurn() && canSurrender(MY)), () => act('surrender'));
railButton(T, .24, .8, RY2, RZ, bjBtn(() => SAVE.chips.toLocaleString(), 'Freak Chips', () => true), () => {});
LEAVERS.push(() => { if (!idle() && MY.hands) { let back = BJ.ins; MY.hands.forEach(H => back += H.bet); if (back) addChips(back); MY.hands.forEach(H => H.bet = 0); BJ.ins = 0; } });
st.onEnter = () => { if (!BJ.shoe.length) BJ.shoe = newShoe(); say('deal_bets', 'Dealer Bot', 'Place your bet, Jedi. If you dare.', { ifQuiet: true }); };
KEYS.push(e => { if (RIG.at !== 'blackjack') return; const k = e.code;
  if (BJ.ph === 'ins') { if (k === 'KeyI' || k === 'KeyY') insure(true); else if (k === 'KeyN' || k === 'Space' || k === 'Enter') { e.preventDefault(); insure(false); } return; }
  if (k === 'Space' || k === 'Enter') { e.preventDefault(); myTurn() ? act('hit') : deal(); } else if (k === 'KeyH') act('hit'); else if (k === 'KeyX') act('stand'); else if (k === 'KeyD') myTurn() ? act('double') : deal(); else if (k === 'KeyP') act('split'); else if (k === 'KeyU') act('surrender'); });
BUTTONS.push(k => { if (RIG.at !== 'blackjack') return; if (BJ.ph === 'ins') return insure(k === 'a'); if (k === 'a') (myTurn() ? act('hit') : deal()); else act('stand'); });
if (/debug/.test(location.search)) window.DBG = Object.assign(window.DBG || {}, { BJ, SEATS, deal, act, insure, strategy, bjRig: cards => { BJ.shoe = newShoe().concat(cards.slice().reverse().map(r => ({ r, su: '♠' }))); } });
