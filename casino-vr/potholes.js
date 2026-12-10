// Sooke Potholes: a calm spot by the waterfall. Dad and Uncle Jingles are here as Force ghosts, and the ghost dogs too.
import { THREE, rnd, pick, clamp, standee, me, say, sfx, PICK, GRABS, station, area, door, onFrame, renderer, pulse, pulseAll, mkCanvas, canvasTex, MAT, box, tex, RIG, SANS, goStation, AC, audio, confetti, pop, WORLD, camW, toast, playerW, playerFwdW, KEYS, HANDS, handPos } from './core.js';
import { person, ghostMat } from './life.js';

const AX = -600, AZ = 0;
const A = area('potholes', AX, AZ, { r: 4.5, bg: '#2a3a4a', fog: [18, 60], floorCol: '#9a8f7a', musMul: 0 }); const G = A.grp;
// the real Potholes picture as a wide curved backdrop
const pano = new THREE.Mesh(new THREE.CylinderGeometry(11, 11, 11.6, 40, 1, true, -Math.PI / 3 + Math.PI, Math.PI * 2 / 3), new THREE.MeshBasicMaterial({ map: (() => { const t = tex('img/potholes.webp'); t.wrapS = THREE.RepeatWrapping; t.repeat.x = -1; return t; })(), side: THREE.BackSide, fog: false })); pano.position.y = 4.2; G.add(pano);
const back = new THREE.Mesh(new THREE.CylinderGeometry(11.2, 11.2, 14, 40, 1, true), new THREE.MeshBasicMaterial({ color: '#1e3324', side: THREE.BackSide })); back.position.y = 5; G.add(back);
// rocks and the pool
const rockM = new THREE.MeshLambertMaterial({ color: '#a69b86' }); for (let i = 0; i < 26; i++) { const a = rnd(-2.6, 2.6) + Math.PI, r = rnd(5, 8.5); const m = new THREE.Mesh(new THREE.DodecahedronGeometry(rnd(.5, 1.4), 0), rockM); m.position.set(Math.sin(a) * r, rnd(-.3, .2), Math.cos(a) * r); m.rotation.set(rnd(0, 3), rnd(0, 3), 0); m.scale.y = .55; G.add(m); }
const waterC = mkCanvas(256, 256), waterT = canvasTex(waterC[0]); waterT.wrapS = waterT.wrapT = THREE.RepeatWrapping; waterT.repeat.set(4, 4);
{ const g = waterC[1]; g.fillStyle = '#1f6f7a'; g.fillRect(0, 0, 256, 256); for (let i = 0; i < 160; i++) { g.strokeStyle = `rgba(200,240,255,${rnd(.05, .25)})`; g.lineWidth = rnd(1, 3); g.beginPath(); const x = rnd(0, 256), y = rnd(0, 256); g.arc(x, y, rnd(6, 26), rnd(0, 3), rnd(3, 6)); g.stroke(); } waterT.needsUpdate = true; }
const pool = new THREE.Mesh(new THREE.CircleGeometry(4.2, 48), new THREE.MeshPhongMaterial({ map: waterT, transparent: true, opacity: .88, shininess: 120, specular: '#cfefff' })); pool.rotation.x = -Math.PI / 2; pool.position.set(0, .04, -4.6); G.add(pool);
// a 3D waterfall
const fallC = mkCanvas(64, 256), fallT = canvasTex(fallC[0]); fallT.wrapS = fallT.wrapT = THREE.RepeatWrapping; { const g = fallC[1]; g.fillStyle = 'rgba(210,240,255,.55)'; g.fillRect(0, 0, 64, 256); for (let i = 0; i < 120; i++) { g.fillStyle = `rgba(255,255,255,${rnd(.2, .8)})`; g.fillRect(rnd(0, 64), rnd(0, 256), rnd(1, 3), rnd(10, 40)); } fallT.needsUpdate = true; }
const fall = new THREE.Mesh(new THREE.PlaneGeometry(2.2, 4.5), new THREE.MeshBasicMaterial({ map: fallT, transparent: true, opacity: .85, depthWrite: false })); fall.position.set(0, 2.25, -8.3); G.add(fall);
// fireflies
const FN = 70, fpos = new Float32Array(FN * 3), FF = []; for (let i = 0; i < FN; i++) FF.push({ x: rnd(-6, 6), y: rnd(.5, 3), z: rnd(-8, 3), p: rnd(0, 6) });
const fgeo = new THREE.BufferGeometry(); fgeo.setAttribute('position', new THREE.BufferAttribute(fpos, 3)); const flies = new THREE.Points(fgeo, new THREE.PointsMaterial({ color: '#fff3a0', size: .05, transparent: true, opacity: .9, blending: THREE.AdditiveBlending, depthWrite: false })); flies.frustumCulled = false; G.add(flies);
const st = station('potholes', 'SOOKE POTHOLES', AX, AZ + 1.2, 0, 'potholes', { place: 'Rooms', noSign: true });
st.desk = [new THREE.Vector3(0, 1.6, 1.2), new THREE.Vector3(0, 1.6, -4)];
// ---- Dad and Uncle Jingles ----
function ghost(img, h, x, z) { const s = standee(G, img, h, x, z, { y: .25, flat: true }); ghostMat(s); s.alive = false; return s; }
const DAD = ghost('dadghost', 1.9, -1.1, -2.6), JING = ghost('jinglesghost', 1.95, 1.1, -2.7);
const isRyan = me() === 'ryan' || me() === 'nibs';
const PERSONAL = { stef: ['dad_stef', "Stefano. I am always right beside you, even though you don't see me. You always open your heart to everyone you meet. Just know that I am never that far away."],
  dylan: ['dad_dylan', "Dylan. You have raised such a beautiful family, and I couldn't be prouder of you."], kaylee: ['dad_kaylee', 'Kaylee, my beloved princess. You have grown so much.'],
  kane: ['dad_kane', 'And Kane. You always make me laugh.'], cayden: ['dad_cayden', 'Cayden, you are an absolute treasure.'], quin: ['dad_quin', 'Quin, I miss our lazy summer days out on the deck.'],
  tawni: ['dad_tawni', "Tawni. Your laugh still fills the whole room. I'm so proud of you."], ryan: ['s_pops_end', 'Welcome home, son.'], nibs: ['s_pops_end', 'Welcome home, son.'] };
const myLine = () => PERSONAL[me()] || (me() === 'mom' ? null : ['dad_thanks', 'Thank you for looking after my family.']);
let visited = false;
person(DAD, 'dad', { r: 2.4, onGreet: () => { if (visited) return; visited = true; chime(); say('dad_hello', 'Dad', 'Hello, kiddo. Come sit with us for a while.'); const l = myLine(); if (l) say(l[0], 'Dad', l[1]); setTimeout(throwKeys, 9000); },
  onTouch: (p, src) => { chime(); if (src && src.src) pulse(src, .3, 400); const l = myLine() || ['dad_hello', 'Hello, kiddo. Come sit with us for a while.']; say(l[0], 'Dad', l[1], { now: true }); } });
person(JING, 'jingles', { r: 2.4, onGreet: () => say('jing_hi', 'Uncle Jingles', 'Ha ha! Look who it is!', { ifQuiet: true }), onTouch: () => { say('s_jingles_end', 'Uncle Jingles', 'Ha ha ha ha! Here, catch! The keys to family!', { now: true }); throwKeys(); } });
// the keys to family: Jingles tosses them, catch them with your hand
const keys = new THREE.Group(); G.add(keys); keys.visible = false;
{ const ring = new THREE.Mesh(new THREE.TorusGeometry(.045, .006, 8, 24), MAT.gold); keys.add(ring); for (let i = 0; i < 3; i++) { const k = new THREE.Group(); const sh = box(k, .012, .07, .004, MAT.gold, 0, -.05, 0); const hd = new THREE.Mesh(new THREE.CylinderGeometry(.018, .018, .005, 12), MAT.gold); hd.rotation.x = Math.PI / 2; k.add(hd); k.position.set(Math.sin(i * 1.2 - 1.2) * .045, -.045, 0); k.rotation.z = (i - 1) * .4; keys.add(k); } }
const KY = { mode: 'none', t: 0, from: new THREE.Vector3(), to: new THREE.Vector3() };
function throwKeys() { if (KY.mode !== 'none' && KY.mode !== 'caught') return; keys.visible = true; KY.mode = 'fly'; KY.t = 0; KY.from.copy(JING.grp.position).add(new THREE.Vector3(0, 1.3, 0)); sfx('whoosh');
  const pw = G.worldToLocal(WORLD.localToWorld(playerW())), fw = playerFwdW(); KY.to.set(pw.x + fw.x * .45 + .15, Math.max(1.0, pw.y - .35), pw.z + fw.z * .45); setTimeout(() => say('s_jingles_end', 'Uncle Jingles', 'Ha ha ha ha! Here, catch! The keys to family!'), 300); }
function caught(H) { if (KY.mode !== 'hover') return; KY.mode = 'caught'; sfx('ding'); if (H && H.src) pulse(H, .8, 200); confetti(keys.getWorldPosition(new THREE.Vector3()), 60); say('jing_keys', 'Uncle Jingles', "These are the keys to family. Don't ever lose them."); toast('🔑 You caught the keys to family', 6); }
const keyHit = new THREE.Mesh(new THREE.SphereGeometry(.12, 8, 6), new THREE.MeshBasicMaterial({ visible: false })); keyHit.userData.invisiblePick = true; keys.add(keyHit); keyHit.userData.click = (h, src) => caught(src); PICK.push(keyHit);
GRABS.push({ mesh: keyHit, near: p => keys.visible && KY.mode === 'hover' && keys.getWorldPosition(new THREE.Vector3()).distanceTo(p) < .18, can: () => KY.mode === 'hover', grab: H => caught(H), hold: () => {}, release: () => {} });
// ghost dogs here too
const GD = ['sabiang', 'darbyg', 'nootkag'].map((img, i) => { const s = ghost(img, .7, -2.4 + i * 2.4, -1.2); s.grp.position.y = .1; return s; });
let ambience = null;
function waterSound(on) { try { audio(); if (on && !ambience) { const n = AC.sampleRate * 2, b = AC.createBuffer(1, n, AC.sampleRate), a = b.getChannelData(0); let last = 0; for (let i = 0; i < n; i++) { last = (last + .02 * (Math.random() * 2 - 1)) / 1.02; a[i] = last * 3; } const s = AC.createBufferSource(); s.buffer = b; s.loop = true; const f = AC.createBiquadFilter(); f.type = 'lowpass'; f.frequency.value = 900; const g = AC.createGain(); g.gain.value = .5; s.connect(f); f.connect(g); g.connect(AC.destination); s.start(); ambience = { s, g }; } else if (!on && ambience) { ambience.s.stop(); ambience = null; } } catch (e) {} }
function chime() { try { audio(); const t = AC.currentTime; [523, 784, 1046, 1318].forEach((f, i) => { const o = AC.createOscillator(), g = AC.createGain(); o.frequency.value = f; g.gain.setValueAtTime(.05, t + i * .25); g.gain.exponentialRampToValueAtTime(.001, t + i * .25 + 2.5); o.connect(g); g.connect(AC.destination); o.start(t + i * .25); o.stop(t + i * .25 + 2.6); }); } catch (e) {} }
const _hp = new THREE.Vector3();
onFrame((dt, t) => {
  if (RIG.area !== 'potholes') return;
  waterT.offset.set(Math.sin(t * .1) * .05, t * .01); fallT.offset.y = t * .8;
  for (let i = 0; i < FN; i++) { const f = FF[i]; fpos.set([f.x + Math.sin(t * .3 + f.p) * .4, f.y + Math.sin(t * .5 + f.p * 2) * .2, f.z + Math.cos(t * .27 + f.p) * .4], i * 3); } fgeo.attributes.position.needsUpdate = true; flies.material.opacity = .5 + Math.sin(t * 2) * .3;
  for (const [s, k] of [[DAD, 0], [JING, 1]]) { s.grp.position.y = .25 + Math.sin(t * .9 + k * 2) * .06; s.mesh.material.opacity = .75 + Math.sin(t * 1.3 + k) * .15; }
  GD.forEach((s, i) => { s.grp.position.x = -2.4 + i * 2.4 + Math.sin(t * .4 + i * 2) * .8; s.grp.position.y = .1 + Math.abs(Math.sin(t * 2 + i)) * .1; });
  if (KY.mode === 'fly') { KY.t += dt / 1.1; const u = Math.min(1, KY.t); keys.position.lerpVectors(KY.from, KY.to, u); keys.position.y += Math.sin(u * Math.PI) * .8; keys.rotation.z += dt * 12; if (u >= 1) KY.mode = 'hover'; }
  else if (KY.mode === 'hover') { keys.rotation.y += dt * 1.5; keys.position.y = KY.to.y + Math.sin(t * 2.5) * .02; if (renderer.xr.isPresenting) for (const H of HANDS) { if (!H.src) continue; if (handPos(H).distanceTo(keys.getWorldPosition(_hp)) < .14) { caught(H); break; } } }
  else if (KY.mode === 'caught') { const H = HANDS.find(h => h.src); if (H && renderer.xr.isPresenting) keys.position.copy(G.worldToLocal(handPos(H).clone())); else { keys.position.y += dt * .3; if (keys.position.y > 4) { keys.visible = false; KY.mode = 'none'; } } }
});
A.onEnter = () => { waterSound(true); visited = false; };
A.onExit = () => { waterSound(false); keys.visible = false; KY.mode = 'none'; };
door(G, '◀ CASINO', 'neon', 3.6, 2.4, -Math.PI / 2 - .6, () => goStation('back_potholes'));
KEYS.push(e => { if (RIG.area === 'potholes' && (e.code === 'Space' || e.code === 'Enter')) { e.preventDefault(); if (KY.mode === 'hover') caught(); else throwKeys(); } });
