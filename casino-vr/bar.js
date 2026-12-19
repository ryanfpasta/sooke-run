// The Freak Bar: the Bartender Bot shakes a drink and slides it down the bar. Pick it up and sip it,
// carry it to someone in the family, or buy a round for everyone. Under-21s get mocktails.
import { THREE, rnd, pick, hOf, me, say, sfx, PICK, GRABS, station, onFrame, renderer, camW, pulse, confetti, pop, toast, UI, mkCanvas, canvasTex, rr, SANS, MAT, box, KEYS, BUTTONS, RIG, CNAME, addChips, VRS, saveVR } from './core.js';
import { makeBoard, BOARDS } from './craps.js';
import { PEOPLE } from './life.js';
import { send, onNet } from './net.js';
import { standee, playClip } from './core.js';
import * as VOICE from './voice.js';
import * as TALK from './talk.js';
import { makeVoice } from './tts.js';
import { converse } from './converse.js';
import { AX, AZ } from './cantina.js';

const ADULT = [
  { n: 'Freakinator Fizz', d: 'gin, blood orange, fizz', c: ['#ff4fa3', '#ff8a1f', '#ffd54a'] },
  { n: 'Jedi Blue Lagoon', d: 'blue curaçao, lemon', c: ['#1546c4', '#2fa8ff', '#9ff0ff'] },
  { n: 'Sooke Sunset', d: 'rum, mango, grenadine', c: ['#c41d2a', '#ff8a1f', '#ffd54a'] },
  { n: 'Trapper Hat Old Fashioned', d: 'whisky, maple, orange', c: ['#7a3d12', '#a85a1c', '#d9892f'] },
  { n: "Nanna's Cuppa", d: 'a nice cup of tea', c: ['#8a5a2b', '#c99a5e', '#f3e2c4'], cup: true },
  { n: 'Duck Pond Margarita', d: 'tequila, lime, salt', c: ['#2f8f4a', '#8ad94a', '#eaff9a'], duck: true },
];
const KID = [
  { n: 'Lightsaber Lemonade', d: 'lemonade, lime', c: ['#32c463', '#8cf06a', '#eaff9a'] },
  { n: 'Bubblegum Blaster', d: 'bubblegum soda', c: ['#ff4fa3', '#ff8ac6', '#ffd1e8'] },
  { n: 'Galaxy Slushie', d: 'blue raspberry ice', c: ['#3a1d8a', '#3f5bd8', '#7fd3ff'] },
  { n: 'Rubber Ducky Float', d: 'orange soda, ice cream', c: ['#ff8a1f', '#ffc04a', '#fff3c4'], duck: true },
  { n: 'Hot Chocolate', d: 'with marshmallows', c: ['#3a1a0a', '#6b3a1c', '#f7efe2'], cup: true },
  { n: 'Jedi Juice', d: 'fruit punch', c: ['#b3122b', '#e8343f', '#ff9a7a'] },
];
const THANKS = { stef: "Cheers! Now that's a proper drink.", dylan: 'Nice one. Keep them coming.', ross: "Finally. Something I can't get beaten at.", joe: "Oh, that's good stuff.", leanne: 'Ooh, lovely. Cheers, love!',
  jamie: 'Yum! I need that recipe.', imogen: "Thank you! That's so pretty.", tawni: "Okay, that's delicious.", danni: 'For me? Thank you!', mom: 'Oh, how lovely. Just the one, dear.',
  cayden: "Whoa! It's got a straw and everything!", quin: 'Best drink ever!', kaylee: "Ooh, it's sparkly!", kane: 'Can I have another one?' };
const isKid = c => ['cayden', 'quin', 'kaylee', 'kane'].includes(c);
const menuFor = c => isKid(c) ? KID : ADULT;
const thank = (c, opt) => { if (THANKS[c]) say('thx_' + c, CNAME[c], THANKS[c], opt); };
const BOT = (id, text, opt) => say(id, 'Bartender Bot', text, opt);
// only these lines have recordings (vo/<id>.mp3); anything else must use RECORDED or speak it with BV, or it is a silent caption
const RECORDED = ['bar_hello', 'bar_kid', 'bar_round', 'bar_shake', 'bar_slide'];

const st = station('bar', 'FREAK BAR', AX, AZ - 3.3, 0, 'cantina', { place: 'Rooms', noSign: true }); const T = st.grp;
st.desk = [new THREE.Vector3(0, 2.0, 1.85), new THREE.Vector3(0, 1.2, -.2)];
const TOP = 1.0;

// ---- counter and back shelf ----
box(T, 2.2, .96, .42, MAT.wood, 0, .48, .34); box(T, 2.32, .05, .52, MAT.gold, 0, TOP - .025, .34); box(T, 2.1, .04, .02, MAT.gold, 0, .2, .56);
box(T, 2.2, 1.9, .06, MAT.leather, 0, .95, -.98);
for (const y of [.9, 1.35, 1.8]) box(T, 2.1, .03, .18, MAT.gold, 0, y, -.88);
{ const cols = ['#2f8f4a', '#8b3fd9', '#c41d2a', '#2f7bff', '#d9a93a', '#e8e8f0'].map(c => new THREE.MeshPhongMaterial({ color: c, shininess: 110, emissive: c, emissiveIntensity: .18 }));
  const body = new THREE.CylinderGeometry(.045, .045, 1, 12), neck = new THREE.CylinderGeometry(.016, .022, .09, 8);
  [.915, 1.365].forEach((y, row) => { for (let i = 0; i < 14; i++) { const m = cols[(i * 5 + row * 2) % cols.length], h = .2 + (i * 7 % 5) * .022, x = -.91 + i * .14;
    const b = new THREE.Mesh(body, m); b.scale.y = h; b.position.set(x, y + h / 2, -.87); T.add(b); const n = new THREE.Mesh(neck, m); n.position.set(x, y + h + .045, -.87); T.add(n); } }); }

// ---- Shark on the counter: click him for the bark (Ryan's own "Shark Bark" recording) ----
const SHARK = standee(T, 'shark', .75, -.85, .25, { y: TOP + .02 }); let sharkHop = 0;
const shit = new THREE.Mesh(new THREE.BoxGeometry(.4, .75, .3), new THREE.MeshBasicMaterial({ visible: false })); shit.position.set(-.85, TOP + .4, .25); shit.userData.invisiblePick = true; T.add(shit); PICK.push(shit); shit.userData.click = () => { playClip('shark_bark', 1); sharkHop = .5; toast('Shark:  M ũ!', 2); };
onFrame(dt => { if (sharkHop > 0) { sharkHop -= dt; SHARK.grp.position.y = TOP + .02 + Math.abs(Math.sin(sharkHop * 12)) * .1; } else SHARK.grp.position.y = TOP + .02; });

// ---- Bartender Bot ----
const white = new THREE.MeshPhongMaterial({ color: '#e9edf3', shininess: 90 }), metal = new THREE.MeshPhongMaterial({ color: '#b9c2cf', shininess: 140, specular: '#ffffff' });
const red = new THREE.MeshPhongMaterial({ color: '#c41d2a' }), blue = new THREE.MeshBasicMaterial({ color: '#3fb8ff' }), brown = new THREE.MeshPhongMaterial({ color: '#6b4a2c' });
const BOTG = new THREE.Group(); BOTG.position.set(-.2, 0, -.42); T.add(BOTG);
const mesh = (parent, geo, m, x, y, z) => { const o = new THREE.Mesh(geo, m); o.position.set(x, y, z); parent.add(o); return o; };
mesh(BOTG, new THREE.CylinderGeometry(.17, .13, .56, 20), white, 0, 1.03, 0);
mesh(BOTG, new THREE.CylinderGeometry(.1, .16, .76, 16), metal, 0, .38, 0);
const head = new THREE.Group(); head.position.set(0, 1.5, 0); BOTG.add(head);
mesh(head, new THREE.SphereGeometry(.17, 24, 18), white, 0, 0, 0);
mesh(head, new THREE.SphereGeometry(.075, 18, 14), MAT.dark, 0, .01, .125);
mesh(head, new THREE.SphereGeometry(.038, 14, 10), blue, 0, .01, .185);
mesh(head, new THREE.CylinderGeometry(.19, .19, .02, 24), brown, 0, .13, 0); mesh(head, new THREE.CylinderGeometry(.11, .14, .11, 24), brown, 0, .19, 0);
for (const s of [-1, 1]) { const tie = mesh(BOTG, new THREE.ConeGeometry(.04, .08, 10), red, s * .04, 1.29, .16); tie.rotation.z = s * Math.PI / 2; }
const arms = [-1, 1].map(s => { const g = new THREE.Group(); g.position.set(s * .2, 1.22, 0); BOTG.add(g); mesh(g, new THREE.CylinderGeometry(.032, .032, .3, 10), metal, 0, -.13, 0); mesh(g, new THREE.SphereGeometry(.05, 12, 10), white, 0, -.3, 0); g.rotation.x = -.7; return g; });
const shaker = new THREE.Group(); mesh(shaker, new THREE.CylinderGeometry(.052, .04, .15, 18), metal, 0, 0, 0); mesh(shaker, new THREE.CylinderGeometry(.026, .048, .06, 18), metal, 0, .1, 0); T.add(shaker); shaker.visible = false;
const botHit = mesh(BOTG, new THREE.BoxGeometry(.45, .75, .35), new THREE.MeshBasicMaterial({ visible: false }), 0, 1.33, 0); botHit.userData.invisiblePick = true; botHit.userData.click = () => BOT('bar_hello', 'Welcome to the Freak Bar! What can I mix for you?', { now: true }); PICK.push(botHit);

// ---- glasses ----
const G = { shell: new THREE.CylinderGeometry(.042, .03, .14, 20, 1, true), base: new THREE.CircleGeometry(.03, 20).rotateX(-Math.PI / 2), straw: new THREE.CylinderGeometry(.004, .004, .14, 6), handle: new THREE.TorusGeometry(.028, .006, 8, 16), duck: new THREE.SphereGeometry(.018, 10, 8),
  layer: [0, 1, 2].map(i => new THREE.CylinderGeometry(.03 + (i + 1) * .0036, .03 + i * .0036, .04, 20)) };
const glassMat = new THREE.MeshPhongMaterial({ color: '#eaf6ff', transparent: true, opacity: .28, shininess: 160, specular: '#ffffff', side: THREE.DoubleSide, depthWrite: false });
const liq = {}, liquid = c => liq[c] || (liq[c] = new THREE.MeshPhongMaterial({ color: c, emissive: c, emissiveIntensity: .25, shininess: 90 }));
const GARN = { 'Freakinator Fizz': 'orange', 'Jedi Blue Lagoon': 'umbrella', 'Sooke Sunset': 'umbrella', 'Trapper Hat Old Fashioned': 'cherry', 'Duck Pond Margarita': 'lime', 'Lightsaber Lemonade': 'lime', 'Bubblegum Blaster': 'cherry', 'Galaxy Slushie': 'umbrella', 'Rubber Ducky Float': 'cherry', 'Hot Chocolate': 'marsh', 'Jedi Juice': 'orange' };
const gmat = {}, gm = c => gmat[c] || (gmat[c] = new THREE.MeshBasicMaterial({ color: c, side: THREE.DoubleSide }));
function addGarnish(g, k) {
  if (k === 'lime' || k === 'orange') { const w = mesh(g, new THREE.CircleGeometry(.034, 16, 0, Math.PI), gm(k === 'lime' ? '#8fe03a' : '#ff9a1f'), .036, .146, 0); w.rotation.set(0, .5, 0); const r = mesh(g, new THREE.CircleGeometry(.024, 14, 0, Math.PI), gm(k === 'lime' ? '#d8f58a' : '#ffd08a'), .036, .146, .0006); r.rotation.set(0, .5, 0); }
  else if (k === 'cherry') { mesh(g, new THREE.SphereGeometry(.014, 12, 10), gm('#d4142b'), -.012, .155, .012); mesh(g, new THREE.CylinderGeometry(.0018, .0018, .035, 5), gm('#3a5a1a'), -.006, .172, .012).rotation.z = -.5; }
  else if (k === 'umbrella') { mesh(g, new THREE.CylinderGeometry(.0018, .0018, .1, 5), gm('#c8c8d0'), -.022, .165, -.012).rotation.z = .25; mesh(g, new THREE.ConeGeometry(.04, .024, 12), gm('#ff4fa3'), -.036, .215, -.012).rotation.z = .25; }
  else if (k === 'marsh') for (let i = 0; i < 3; i++) mesh(g, new THREE.BoxGeometry(.016, .012, .016), gm('#fff6ea'), (i - 1) * .02, .128 + (i % 2) * .004, i === 1 ? .01 : -.006).rotation.y = i; }
const DRINKLINE = { 'Freakinator Fizz': 'One Freakinator Fizz. Handle with care. It bites back.', 'Jedi Blue Lagoon': 'Blue as a lagoon, smooth as a Jedi.', 'Sooke Sunset': 'A Sooke Sunset. Best enjoyed facing west.', 'Trapper Hat Old Fashioned': 'An Old Fashioned, with a very fashionable hat on top.', "Nanna's Cuppa": "Nanna's Cuppa. Milk first. Do not argue.", 'Duck Pond Margarita': 'One Duck Pond Margarita. Quack responsibly.', 'Lightsaber Lemonade': 'Lightsaber Lemonade. Zzzzhoom!', 'Bubblegum Blaster': 'A Bubblegum Blaster. Pew pew, fizz fizz.', 'Galaxy Slushie': 'Galaxy Slushie. Mind the brain freeze, spacefarer.', 'Rubber Ducky Float': 'One Rubber Ducky Float. Squeak squeak.', 'Hot Chocolate': 'Hot chocolate, extra marshmallows. Do not tell anyone.', 'Jedi Juice': 'Jedi Juice. Fruity, fast and slightly magical.' };
function makeGlass(d) { const g = new THREE.Group(), fill = new THREE.Group(); g.add(fill); fill.position.y = .004;
  d.c.forEach((c, i) => mesh(fill, G.layer[i], liquid(c), 0, .02 + i * .04, 0));
  mesh(g, G.base, glassMat, 0, .002, 0); mesh(g, G.shell, glassMat, 0, .07, 0).renderOrder = 2;
  if (d.cup) mesh(g, G.handle, white, .058, .07, 0); else mesh(g, G.straw, red, .015, .13, 0).rotation.z = -.28;
  if (d.duck) mesh(g, G.duck, liquid('#ffd54a'), -.02, .14, .01);
  { const gk = GARN[d.n]; if (gk) addGarnish(g, gk); }
  g.userData = { d, fill }; return g; }

// ---- what each person is holding ----
function give(p, d) { if (p.drink) p.s.grp.remove(p.drink); const g = makeGlass(d), h = hOf(p.c); g.scale.setScalar(1.25); g.position.set(h * .15, h * .5, .09); p.s.grp.add(g); p.drink = g; p.hop = .9; p.s.wave = 1.2; }
const family = () => PEOPLE.filter(p => THANKS[p.c]);

// ---- your own drink on the bar ----
const SPOT = new THREE.Vector3(.05, TOP, .45);
const BR = { t: -1, drink: null, round: false, mine: null, level: 1, held: null, sipT: 0, msg: 'Point at a card to order.', told: false };
const hit = new THREE.Mesh(new THREE.BoxGeometry(.13, .19, .13), new THREE.MeshBasicMaterial({ visible: false })); hit.userData.invisiblePick = true; hit.visible = false; PICK.push(hit); T.add(hit);
function say2(msg) { BR.msg = msg; UI.dirty = true; }
function clearMine() { if (BR.mine) T.remove(BR.mine); BR.mine = null; BR.held = null; hit.visible = false; }
function order(d, to = null) { if (MERGED) CONV.interrupt(); if (BR.t >= 0 || BR.held) return; clearMine(); Object.assign(BR, { t: 0, drink: d, round: false, to, flair: Math.random() < .3, tossed: false }); say2(`Shaking a ${d.n}${to ? ' for ' + CNAME[to.c] : ''}...`);
  if (isKid(me()) && !BR.told) { BR.told = true; BOT('bar_kid', 'Under twenty-one? No problem. Mocktails only, my friend.', { now: true }); }
  else BOT('bar_shake', 'Shaken, never stirred by a robot. Well. Maybe a little.', { ifQuiet: true }); }
function orderRound() { if (MERGED) CONV.interrupt(); if (BR.t >= 0 || BR.held) return; clearMine(); Object.assign(BR, { t: 0, drink: pick(menuFor(me())), round: true, flair: true, tossed: false }); say2('A round for everyone...');
  BOT('bar_round', "A round for everyone! They're pretend, so I'm feeling generous.", { now: true }); }
function cheers() { const all = family(); all.forEach(p => give(p, p.c === 'mom' ? ADULT[4] : pick(menuFor(p.c)))); sfx('crowd', 1.2); sfx('big');
  pop(T, 'CHEERS!', 0, 2.25, .2, 1.6, 2.6, '#7ff0ff'); confetti(T.localToWorld(new THREE.Vector3(0, 1.9, .2)), 120);
  const p = all.length && pick(all); if (p) thank(p.c, {}); }
function serve() {
  // ordered by voice for someone in the family: it goes straight to them
  if (BR.to && !BR.round) { const p = BR.to; BR.to = null; give(p, BR.drink); sfx('whoosh'); sfx('ding'); thank(p.c, { now: true }); say2(`${CNAME[p.c]} has a ${BR.drink.n}.`); return; }
  tryDrink(BR.drink); BR.mine = makeGlass(BR.drink); BR.level = 1; BR.shown = 1; BR.sipA = 0; BR.mine.position.set(-.2, TOP, .25); T.add(BR.mine); sfx('whoosh');
  if (BR.round) { cheers(); send({ t: 'round' }); say2('Everyone has a drink. Go and see them!'); }
  else { BOT('bar_slide', 'One drink, coming down the bar!', { ifQuiet: true }); { const line = DRINKLINE[BR.drink.n]; if (line) setTimeout(() => toast(line, 4), 3200); } say2(renderer.xr.isPresenting ? `${BR.drink.n}: grab it and lift it to your mouth.` : `${BR.drink.n}: click the glass to sip.`); } }
onNet('round', () => { cheers(); });
// try every drink on your menu: +5 chips for each new one, +100 for the full set
const speakBot = (id, text, opt) => { BOT(id, text, opt); if (!RECORDED.includes(id)) BV.speak(text); };
function tryDrink(d) { VRS.barTried = VRS.barTried || {}; if (VRS.barTried[d.n]) return; VRS.barTried[d.n] = 1; saveVR(); const menu = menuFor(me()), n = menu.filter(x => VRS.barTried[x.n]).length; addChips(5); toast(`New drink: ${d.n}  (${n}/${menu.length} tried)  +5 chips`, 4);
  if (n === menu.length) { addChips(100); pop(T, 'REGULAR!', 0, 2.25, .2, 1.6, 2.6, '#ffd54a'); confetti(T.localToWorld(new THREE.Vector3(0, 1.9, .2)), 140); speakBot('bar_regular', 'You have tried everything on the menu. You are officially a Freak Bar regular! A hundred chips on the house.', { now: true }); } }
function sip(amount) { if (!BR.mine) return; BR.level = Math.max(0, BR.level - amount * .8); BR.sipA = .5; sfx('tap', .25); setTimeout(() => sfx('tap', .2), 140); if (BR.level > 0) say2(`${BR.drink.n}: ${Math.round(BR.level * 100)}% left`);
  if (BR.level <= 0) { const d = BR.drink, H = BR.held; if (H) { H.held = null; pulse(H, .7, 120); } clearMine(); sfx('ding'); say2(`Aah. That ${d.n} hit the spot.`); thank(me(), { now: true }); toast(`You finished a ${d.n}!`, 4); } }
// carry it to someone and let go beside them
function handOver(pos) { let best = null, bd = .55; const v = new THREE.Vector3();
  for (const p of family()) { let o = p.s.grp, vis = true; while (o) { if (!o.visible) vis = false; o = o.parent; } if (!vis) continue; p.s.grp.getWorldPosition(v); const d = Math.hypot(v.x - pos.x, v.z - pos.z); if (d < bd) { bd = d; best = p; } }
  if (!best) return false; give(best, BR.drink); thank(best.c, { now: true }); sfx('ding'); say2(`${CNAME[best.c]} says thanks for the ${BR.drink.n}.`); clearMine(); return true; }
const _v = new THREE.Vector3(), _w = new THREE.Vector3();
GRABS.push({ mesh: hit, near: p => hit.visible && !BR.held && hit.getWorldPosition(_v).distanceTo(p) < .17, can: () => !!BR.mine && !BR.held,
  grab: H => { BR.held = H; }, hold: (H, posW) => { if (!BR.mine) return; BR.mine.position.copy(T.worldToLocal(_w.copy(posW))).y -= .07; hit.position.copy(BR.mine.position).y += .08; },
  release: () => { BR.held = null; if (BR.mine && !handOver(BR.mine.getWorldPosition(_v))) { BR.mine.position.copy(SPOT); sfx('tap', .5); } } });
hit.userData.click = () => { if (!renderer.xr.isPresenting) { sip(.34); } };

// ---- drink cards (your menu depends on who you are) ----
const CARDS = new THREE.Group(); CARDS.position.set(.74, 1.42, .06); CARDS.rotation.y = -.38; T.add(CARDS);
function card(w, h, paint, onClick, x, y) { const [c, g] = mkCanvas(Math.round(w * 1200), Math.round(h * 1200)); g.fillStyle = '#24120a'; rr(g, 3, 3, c.width - 6, c.height - 6, 26); g.fill(); g.lineWidth = 8; g.strokeStyle = '#d9a93e'; rr(g, 6, 6, c.width - 12, c.height - 12, 22); g.stroke(); g.textAlign = 'center'; g.textBaseline = 'middle'; paint(g, c.width, c.height);
  const m = new THREE.Mesh(new THREE.PlaneGeometry(w, h), new THREE.MeshBasicMaterial({ map: canvasTex(c), transparent: true })); m.position.set(x, y, 0); CARDS.add(m); PICK.push(m);
  m.userData.click = () => { onClick(); sfx('click'); }; const hov = {}; m.userData.hover = (h2, src) => { hov[src] = !!h2; const on = Object.values(hov).some(Boolean); m.scale.setScalar(on ? 1.08 : 1); m.position.z = on ? .02 : 0; }; return m; }
menuFor(me()).forEach((d, i) => card(.34, .2, (g, W, H) => { d.c.forEach((col, k) => { g.fillStyle = col; g.fillRect(40 + k * (W - 80) / 3, 30, (W - 80) / 3, 34); });
  g.fillStyle = '#ffd54a'; const words = d.n.split(' '), two = d.n.length > 15, cut = Math.ceil(words.length / 2); g.font = `900 ${two ? 46 : 42}px ${SANS}`;
  if (two) { g.fillText(words.slice(0, cut).join(' '), W / 2, 108); g.fillText(words.slice(cut).join(' '), W / 2, 156); } else g.fillText(d.n, W / 2, 128);
  g.fillStyle = '#f3d9b0'; g.font = `700 30px ${SANS}`; g.fillText(d.d, W / 2, 205); }, () => order(d), (i % 2 - .5) * .36, .22 - Math.floor(i / 2) * .22));
card(.7, .13, (g, W, H) => { g.fillStyle = '#fff'; g.font = `900 56px ${SANS}`; g.fillText('🥂 A round for everyone', W / 2, H / 2 + 3); }, orderRound, 0, -.4);

// ---- order by voice ----
const NAMES = { stef: ['steph', 'stef'], dylan: ['dylan'], ross: ['ross'], joe: ['joe'], leanne: ['leanne', 'lee ann'], jamie: ['jamie'], imogen: ['imogen'], tawni: ['tawny'], danni: ['danny'],
  mom: ['nanna', 'mom', 'nana'], cayden: ['caden', 'hayden'], quin: ['quinn'], kaylee: ['kaylee', 'kay lee'], kane: ['kane', 'cain'] };
const DRINK_WORDS = [ // same order as the two menus
  [/fizz|freak/, /lagoon|blue/, /sunset/, /old fashioned|trapper|whisky|whiskey/, /\btea\b|cup of|cuppa/, /margarita|duck|pond/],
  [/lemonade|light ?saber/, /bubble|blaster/, /slush|galaxy/, /duck|float/, /chocolate|cocoa/, /juice|punch/],
];
const WORDS = ['freak', 'freak in a tor', 'fizz', 'jedi', 'blue', 'lagoon', 'sunset', 'trapper', 'hat', 'old fashioned', 'whisky', 'cuppa', 'cup of tea', 'tea', 'duck', 'pond', 'margarita',
  'lightsaber', 'light saber', 'lemonade', 'bubble gum', 'bubblegum', 'blaster', 'galaxy', 'slush', 'rubber', 'ducky', 'float', 'hot chocolate', 'cocoa', 'juice', 'fruit punch',
  'a round for everyone', 'everyone', 'everybody', 'round', 'for', 'give', 'me', 'a', 'please', 'can i have', 'i want', ...Object.values(NAMES).flat()];
function readOrder(s) {
  const o = { who: null, drink: -1, round: /\bround\b|every ?one|every ?body/.test(s) };
  // a name counts after "for" / "give", or at the start, so "Nanna's Cuppa" is still a drink
  for (const c in NAMES) if (new RegExp(`(\\bfor |\\bgive |^)(${NAMES[c].join('|')})\\b(?!')`).test(s)) { o.who = c; break; }
  if (!o.who && /\bfor me\b/.test(s)) o.who = me();
  o.drink = DRINK_WORDS[isKid(o.who || BR.voiceFor || me()) ? 1 : 0].findIndex(r => r.test(s));
  return o;
}
function heard(text) {
  const o = readOrder(text), who = o.who || BR.voiceFor || me();
  if (o.round) { orderRound(); return true; }
  if (o.drink >= 0) { BR.voiceFor = null; order(menuFor(who)[o.drink], family().find(p => p.c === who && p.c !== me()) || null); return true; }
  if (isKid(who) && DRINK_WORDS[0].some(r => r.test(text))) { say2('Mocktails only for under-21s. Press the mic and try again.'); VOICE.stop(); BOT('bar_kid', 'Under twenty-one? No problem. Mocktails only, my friend.', { now: true }); return true; }
  if (o.who) { BR.voiceFor = o.who; say2(`For ${CNAME[o.who]}. Now say a drink.`); }
  return false;
}
const STATE = { loading: ['Getting the microphone ready...', 'Getting ready...'], listening: ['Listening. Say a drink, or "a fizz for Dylan".', 'Listening...'], timeout: ["I didn't catch that. Press the mic and try again."],
  blocked: ['The mic is blocked. Allow it for this site in the browser, then try again.'], nomic: ['No microphone found. Pick a card instead.'], failed: ['Voice ordering is not working. Pick a card instead.'] };
let micCard = null, listening = false;
const MERGED = TALK.ready && TALK.hasCode(); // one mic button: orders drinks AND chats
function micLabel(label, ui) { listening = ui ? false : !!label; if (!micCard) return; const t = micCard.material.map, c = t.image, g = c.getContext('2d');
  g.clearRect(0, 0, c.width, c.height); g.fillStyle = listening ? '#0f5a6a' : '#12303a'; rr(g, 3, 3, c.width - 6, c.height - 6, 26); g.fill(); g.lineWidth = 8; g.strokeStyle = '#7fd3ff'; rr(g, 6, 6, c.width - 12, c.height - 12, 22); g.stroke();
  g.fillStyle = '#fff'; g.textAlign = 'center'; g.textBaseline = 'middle'; g.font = `900 56px ${SANS}`; g.fillText(label || (MERGED ? '🎤 Talk or order' : '🎤 Order by voice'), c.width / 2, c.height / 2 + 3); t.needsUpdate = true; }
function stopVoice() { VOICE.stop(); BR.voiceFor = null; micLabel(); talkLabel(); }
function toggleVoice() {
  if (MERGED) { CONV.toggle(); return; }
  talkLabel();
  if (listening) { stopVoice(); say2('Point at a card to order.'); return; }
  if (waiting) return;
  if (BR.t >= 0) return;
  if (BR.held) { say2('Finish that one first, then order.'); return; }
  BR.voiceFor = null;
  VOICE.listen(WORDS, text => { const done = heard(text); if (done) micLabel(); return done; }, s => { say2(STATE[s][0]); micLabel(STATE[s][1]); });
}
if (VOICE.supported) { micCard = card(.7, .13, () => {}, toggleVoice, 0, .41); micLabel(); }

// ---- chat with the bartender (Claude, through our relay) ----
let talkCard = null, talking = false, waiting = false;
function paint(mesh, label, on) { const t = mesh.material.map, c = t.image, g = c.getContext('2d');
  g.clearRect(0, 0, c.width, c.height); g.fillStyle = on ? '#6a2a6a' : '#2c1230'; rr(g, 3, 3, c.width - 6, c.height - 6, 26); g.fill(); g.lineWidth = 8; g.strokeStyle = '#ff7fc8'; rr(g, 6, 6, c.width - 12, c.height - 12, 22); g.stroke();
  g.fillStyle = '#fff'; g.textAlign = 'center'; g.textBaseline = 'middle'; g.font = `900 56px ${SANS}`; g.fillText(label, c.width / 2, c.height / 2 + 3); t.needsUpdate = true; }
function talkLabel(label) { if (MERGED) return; talking = !!label; if (talkCard) paint(talkCard, label || '💬 Talk to the bartender', talking); }
function pour(name, forName) {
  const who = Object.keys(CNAME).find(c => CNAME[c].toLowerCase() === forName.toLowerCase() || (c === 'mom' && /nanna|mom/i.test(forName))) || me();
  const d = menuFor(who).find(x => x.n.toLowerCase() === name.toLowerCase()); // a child can never be handed a cocktail
  if (d) order(d, family().find(p => p.c === who && p.c !== me()) || null);
}
async function chat(text) {
  waiting = true; say2(`You: ${text}`); talkLabel('Thinking...');
  const r = await TALK.ask(CNAME[me()], text);
  waiting = false; talkLabel(); if (RIG.at !== 'bar') return;
  if (r.error) { say2(r.error); return; }
  say2(MERGED ? 'Bartender Bot: ' + r.reply.slice(0, 60) + (r.reply.length > 60 ? '...' : '') : 'Press "Talk" to answer.'); BOT('bar_ai', r.reply, { now: true }); BV.speak(r.reply);
  if (r.pour) pour(r.pour[0], r.pour[1]);
}
const BV = makeVoice({ kind: 'robot', pitch: 1.3, rate: 1.08, npc: 'bartender' });
// everything you say at the bar: a drink order if it sounds like one, otherwise a chat with the bartender
async function handleSpeech(text) {
  const o = readOrder(text);
  if ((o.round || o.drink >= 0) && (BR.t >= 0 || BR.held)) { say2('Finish that one first, then order.'); speakBot('bar_wait', 'Finish that one first, my friend.', { now: true }); return; }
  const before = BR.voiceFor;
  if (heard(text)) return;
  if (BR.voiceFor && BR.voiceFor !== before) return; // "for Dylan": keep listening for the drink
  await chat(text);
}
const MLABEL = { listening: '🎤 Listening... just talk', loading: '🎤 Getting ready...', thinking: '💭 Thinking...', wait: '💬 Bartender is talking...', paused: '🎤 Paused. Tap to talk', tap: '🎤 Tap, then just talk', off: '🎤 Talk or order', blocked: '🎤 Mic blocked', nomic: '🎤 No mic found', failed: '🎤 Voice not working' };
const MNOTE = { listening: "I'm listening. Just talk, or order a drink.", loading: 'Getting the microphone ready...', thinking: 'Thinking...', paused: 'Paused. Tap the mic button to talk again.', tap: 'Tap the mic button once, then just talk.', blocked: 'The mic is blocked. Allow it for this site, then reload.', nomic: 'No microphone found. Pick a card instead.', failed: 'Voice is not working. Pick a card instead.' };
const CONV = converse({ at: 'bar', enabled: () => MERGED, handle: handleSpeech, busy: () => waiting || BV.busy() || BR.t >= 0,
  onStatus: s => { micLabel(MLABEL[s] || MLABEL.off, true); if (MNOTE[s]) say2(MNOTE[s]); } });
function toggleTalk() {
  if (waiting) return;
  if (talking) { stopVoice(); say2('Point at a card to order.'); return; }
  if (!TALK.hasCode()) { say2('Type the family code on the start page first, then reload.'); return; }
  if (listening) stopVoice();
  VOICE.listen(null, t => { talkLabel(); setTimeout(() => chat(t), 0); return true; }, s => { say2(s === 'listening' ? "I'm listening..." : STATE[s][0]); talkLabel(s === 'listening' || s === 'loading' ? 'Listening...' : null); });
}
if (VOICE.supported && TALK.ready && !MERGED) { talkCard = card(.7, .13, () => {}, toggleTalk, 0, .555); talkLabel(); }

BOARDS.push(makeBoard(T, -1.2, 1.75, -.15, .5, 'THE FREAK BAR', () => ({ right: 'Drinks are pretend', sub: isKid(me()) ? 'Mocktail menu' : 'Cocktail menu', subR: 'free refills', msg: BR.msg })));

const _head = new THREE.Vector3();
onFrame((dt, t) => {
  if ((listening || talking) && !waiting && RIG.at !== 'bar') stopVoice();
  if (RIG.at !== 'bar' && BV.busy()) BV.stop();
  T.worldToLocal(_head.copy(camW));
  head.rotation.y = Math.max(-.9, Math.min(.9, Math.atan2(_head.x - BOTG.position.x, _head.z - BOTG.position.z)));
  BOTG.position.y = Math.sin(t * 1.8) * .012;
  const shaking = BR.t >= 0 && BR.t < 1.6;
  shaker.visible = shaking; BR.idleT = (BR.idleT === undefined ? rnd(6, 10) : BR.idleT) - dt; if (BR.idleT <= 0 && !shaking && BR.t < 0) { BR.idleT = rnd(9, 15); BR.wipe = 1.8; } BR.wipe = Math.max(0, (BR.wipe || 0) - dt);
  arms.forEach((a, i) => { a.rotation.x = shaking ? -2 + Math.sin(t * 26 + i) * .25 : BR.wipe > 0 && i === 1 ? -1.2 + Math.sin(t * 8) * .3 : -.7 + Math.sin(t * 1.8 + i * 2) * .06; });
  if (shaking) { shaker.position.set(-.2 + Math.sin(t * 9) * .03, 1.42 + Math.sin(t * 26) * .06, -.14); shaker.rotation.z = Math.sin(t * 26) * .6; if (Math.floor(BR.t * 4) !== Math.floor((BR.t - dt) * 4)) sfx('rattle');
    if (BR.flair) { const u = Math.max(0, Math.min(1, (BR.t - .4) / .85)); if (u > 0 && u < 1) { shaker.position.y = 1.42 + Math.sin(u * Math.PI) * .62; shaker.position.x = -.2 + Math.sin(u * Math.PI) * .05; shaker.rotation.set(u * Math.PI * 4, 0, 0); arms.forEach(a => { a.rotation.x = -2.5; }); if (!BR.tossed) { BR.tossed = true; sfx('whoosh'); } } else if (u >= 1 && BR.tossed === true) { BR.tossed = 2; sfx('ding'); pop(T, 'FLAIR!', 0, 2.05, .2, 1.1, 1.4, '#ffd54a'); } } }
  if (BR.t >= 0) { const was = BR.t; BR.t += dt; if (was < 1.6 && BR.t >= 1.6) serve();
    if (BR.t >= 1.6) { if (BR.mine && !BR.held) { const u = Math.min(1, (BR.t - 1.6) / .6); BR.mine.position.lerpVectors(_v.set(-.2, TOP, .25), SPOT, u * u * (3 - 2 * u)); if (u >= 1) BR.t = -1; } else BR.t = -1;
      if (BR.mine) { hit.visible = true; hit.position.copy(BR.mine.position).y += .08; } } }
  if (BR.mine) { BR.shown += (BR.level - BR.shown) * Math.min(1, dt * 6); BR.mine.userData.fill.scale.y = Math.max(.001, BR.shown); if (BR.sipA > 0) { BR.sipA -= dt; BR.mine.rotation.z = Math.sin(Math.max(0, 1 - BR.sipA / .5) * Math.PI) * .6; } else BR.mine.rotation.z = 0; }
  if (BR.held && BR.mine) { BR.mine.getWorldPosition(_v); if (_v.distanceTo(camW) < .3) { BR.sipT += dt; if (BR.sipT > .45) { BR.sipT = 0; pulse(BR.held, .35, 60); sip(.26); } } else BR.sipT = .3; }
});
st.onEnter = () => { BV.stop(); const who = CNAME[me()]; BOT('bar_hello', 'Welcome to the Freak Bar! What can I mix for you?', { ifQuiet: true }); if (who) toast(`Welcome back, ${who}!`, 3); };
KEYS.push(e => { if (RIG.at !== 'bar') return; if (e.code === 'Space') { e.preventDefault(); if (BR.mine && BR.t < 0) sip(.34); } });
BUTTONS.push(k => { if (RIG.at === 'bar' && k === 'a') orderRound(); });
if (/debug/.test(location.search)) window.DBG = Object.assign(window.DBG || {}, { BAR: { tryDrink, makeGlass, ADULT, BR, WORDS, VOICE, handleSpeech, CONV, MERGED, heard, readOrder, toggleVoice, toggleTalk, chat, order, orderRound, menu: () => menuFor(me()), sip, handOver, family } });
