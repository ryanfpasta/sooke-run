// Kitchen island home base (Scene 9): Jamie's Chocolate You Know Cake, Joe's "You know!", the family, and your saved progress on the fridge.
import { THREE, rnd, pick, standee, hOf, me, say, sfx, PICK, station, area, door, onFrame, renderer, pulse, mkCanvas, canvasTex, rr, MAT, box, tex, RIG, SANS, goStation, VRS, SAVE, confetti, pop, toast, UI, playerW, playerFwdW, WORLD } from './core.js';
import { person, DOGS } from './life.js';

const AX = 0, AZ = -600;
const A = area('kitchen', AX, AZ, { r: 4, bg: '#2a2420', fog: [14, 40], floorCol: '#b08a5a' }); const G = A.grp;
const back = new THREE.Mesh(new THREE.PlaneGeometry(10.6, 5.96), new THREE.MeshBasicMaterial({ map: tex('img/pl_kitchen9.webp') })); back.position.set(0, 2.98, -4.4); G.add(back);
for (const sx of [-1, 1]) { const w = new THREE.Mesh(new THREE.PlaneGeometry(9, 6), new THREE.MeshLambertMaterial({ color: '#efe9dc' })); w.position.set(sx * 5.3, 3, 0); w.rotation.y = -sx * Math.PI / 2; G.add(w); }
const st = station('kitchen', 'KITCHEN (HOME)', AX, AZ - .2, 0, 'kitchen', { place: 'Rooms', noSign: true }); const T = st.grp;
st.desk = [new THREE.Vector3(0, 1.75, 1.5), new THREE.Vector3(0, 1.0, -1.2)];
// the island
const marble = new THREE.MeshPhongMaterial({ color: '#f4f2ee', shininess: 90 }); box(T, 2.4, .88, 1.0, new THREE.MeshLambertMaterial({ color: '#5a3a24' }), 0, .44, .2); box(T, 2.55, .05, 1.12, marble, 0, .905, .2);
// Jamie's Chocolate You Know Cake
const cake = new THREE.Group(); cake.position.set(0, .93, .35); T.add(cake);
const choc = new THREE.MeshPhongMaterial({ color: '#4a2412', shininess: 50 }), frost = new THREE.MeshPhongMaterial({ color: '#c9945a', shininess: 70 });
const c1 = new THREE.Mesh(new THREE.CylinderGeometry(.2, .2, .12, 32), choc); c1.position.y = .06; cake.add(c1); const c2 = new THREE.Mesh(new THREE.CylinderGeometry(.2, .2, .03, 32), frost); c2.position.y = .135; cake.add(c2);
const c3 = new THREE.Mesh(new THREE.CylinderGeometry(.205, .205, .02, 32), choc); c3.position.y = .16; cake.add(c3);
const plateM = new THREE.Mesh(new THREE.CylinderGeometry(.26, .24, .015, 32), marble); plateM.position.y = -.005; cake.add(plateM);
const tag = (() => { const [c, g] = mkCanvas(512, 128); g.fillStyle = '#fff8e8'; rr(g, 4, 4, 504, 120, 20); g.fill(); g.fillStyle = '#4a2412'; g.font = `700 44px "Segoe Print","Comic Sans MS",${SANS}`; g.textAlign = 'center'; g.fillText('Chocolate You Know Cake', 256, 80); const m = new THREE.Mesh(new THREE.PlaneGeometry(.4, .1), new THREE.MeshBasicMaterial({ map: canvasTex(c), transparent: true })); m.position.set(0, .05, .27); m.rotation.x = -.6; cake.add(m); return m; })();
const cakeHit = new THREE.Mesh(new THREE.CylinderGeometry(.24, .24, .25, 12), new THREE.MeshBasicMaterial({ visible: false })); cakeHit.position.y = .1; cakeHit.userData.invisiblePick = true; cake.add(cakeHit);
let slices = 0; const SLICES = [];
cakeHit.userData.click = (h, src) => giveSlice(src); PICK.push(cakeHit);
function giveSlice(src) { sfx('chip'); if (src && src.src) pulse(src, .4, 60); slices++; say('jamie_slice', 'Jamie', 'Here you go! One slice of Chocolate You Know Cake.', { now: true });
  const s = new THREE.Group(); const w = new THREE.Mesh(new THREE.CylinderGeometry(.09, .09, .1, 3, 1, false, 0, .9), choc); s.add(w); const pl = new THREE.Mesh(new THREE.CylinderGeometry(.09, .09, .01, 20), marble); pl.position.y = -.055; s.add(pl);
  s.position.set(rnd(-.8, .8), .97, .55); T.add(s); SLICES.push(s); if (SLICES.length > 6) T.remove(SLICES.shift());
  // the dogs always want some, but dogs never get chocolate
  for (const d of DOGS) d.beg = 6; if (slices % 2 === 1) setTimeout(() => say('s_stef_nochoc', 'Stef', 'No chocolate for the dogs!'), 3200); }
// the family around the island
const FAM = [['jamie', .45, -.55], ['joe', -.5, -.55], ['dylan', -1.65, .1], ['leanne', 1.65, -.1], ['stef', -1.75, 1.0], ['imogen', 1.8, .95], ['kaylee', -1.0, -.75], ['kane', 1.0, -.8]].filter(([c]) => c !== me());
for (const [c, x, z] of FAM) { const s = standee(T, c, hOf(c), x, z);
  const touch = { joe: () => say('you_know', 'Joe', 'You know!', { now: true }), dylan: () => say('dylan_100', 'Dylan', 'Absolutely one hundred percent!', { now: true }), jamie: (p, src) => giveSlice(src),
    stef: () => say('stef_kitchen', 'Stef', 'Welcome home! Grab some cake. Not you, Garry.', { now: true }) }[c];
  person(s, c, touch ? { onTouch: (p, src) => touch(p, src) } : {}); }
// your saved progress, stuck on the fridge
const fridgeC = mkCanvas(768, 1024), fridgeT = canvasTex(fridgeC[0]);
const fridge = new THREE.Mesh(new THREE.PlaneGeometry(.9, 1.2), new THREE.MeshBasicMaterial({ map: fridgeT })); fridge.position.set(-2.4, 1.55, .3); fridge.rotation.y = .9; T.add(fridge);
function drawFridge() { const g = fridgeC[1]; g.fillStyle = '#fffdf6'; g.fillRect(0, 0, 768, 1024); g.strokeStyle = '#d6a640'; g.lineWidth = 16; g.strokeRect(8, 8, 752, 1008);
  g.fillStyle = '#7a1020'; g.font = `900 64px ${SANS}`; g.textAlign = 'center'; g.fillText('MY PROGRESS', 384, 92); g.font = `600 30px ${SANS}`; g.fillStyle = '#555'; g.fillText('saved on this headset', 384, 134);
  let hats = []; try { const w = JSON.parse(localStorage.getItem('pdWardrobe') || '{}'); hats = Object.keys(w.owned || w.items || {}).length ? Object.keys(w.owned || w.items) : (w.hat ? [w.hat] : []); } catch (e) {}
  const rows = [['Freak Chips', SAVE.chips.toLocaleString()], ['Best chips ever', (SAVE.bestChips || SAVE.chips).toLocaleString()], ['Holocrons found', VRS.holo.length + ' / 8'], ['Photos taken', VRS.photos], ['Duels won vs Darth Sanchez', VRS.duelWins], ['Saber training best', VRS.trainBest + ' / 20'],
    ['Buffet best', VRS.buffetBest + ' chips'], ['Speeder race best', VRS.raceBest ? VRS.raceBest.toFixed(1) + ' s' : '—'], ['Drum combo best', VRS.drumBest], ['London km ridden', VRS.londonKm.toFixed(2)], ['Treats for the dogs', VRS.treats], ['Games of fetch', VRS.fetches], ['Hats & capes', hats.length || '—']];
  g.textAlign = 'left'; rows.forEach(([k, v], i) => { const y = 200 + i * 62; g.fillStyle = i % 2 ? '#f3ece0' : '#fffdf6'; g.fillRect(30, y - 40, 708, 58); g.fillStyle = '#333'; g.font = `600 34px ${SANS}`; g.fillText(k, 46, y); g.textAlign = 'right'; g.fillStyle = '#7a1020'; g.font = `800 36px ${SANS}`; g.fillText(String(v), 722, y); g.textAlign = 'left'; });
  fridgeT.needsUpdate = true; }
drawFridge();
door(G, '◀ CASINO', 'neon', 3.9, 2.2, -Math.PI / 2 - .5, () => goStation('back_kitchen'));
st.onEnter = () => { drawFridge(); if (me() !== 'stef') say('stef_kitchen', 'Stef', 'Welcome home! Grab some cake. Not you, Garry.', { ifQuiet: true }); else say('s_jamie_cake', 'Jamie', 'Here, have some Chocolate You Know Cake!', { ifQuiet: true }); };
onFrame((dt, t) => { if (RIG.area !== 'kitchen') return; tag.position.y = .05 + Math.sin(t * 2) * .005; });
