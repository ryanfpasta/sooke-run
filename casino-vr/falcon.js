// Falcon quest: sit in the gunner's seat with the family and fight off the Freak Raiders over Sooke.
// Three waves and a mothership. Aim with a controller (or your hand, mouse or gamepad) and hold fire.
import { THREE, rnd, pick, clamp, standee, hOf, me, say, sfx, PICK, AC, audio, pulse, HANDS, handRay, pick3, camera, VRS, saveVR, addChips, pop, textPlane, COMFORT, NAV, station, area, door, onFrame, renderer, pulseAll, mkCanvas, canvasTex, rr, MAT, box, tex, RIG, SANS, goStation, KEYS, BUTTONS, setRig, applyRig, WORLD, scene, UI, confetti, toast } from './core.js';
import { railButton, btnText, BTNS, redraw } from './craps.js';
import { makeParticles } from './shootfx.js';

const AX = -300, AZ = 0;
const A = area('falcon', AX, AZ, { r: 1.5, bg: '#a9cdea', fog: [120, 600], floor: false, noDogs: true }); const G = A.grp;
const mix = (a, b, t) => a + (b - a) * t, ss = (a, b, x) => { const t = clamp((x - a) / (b - a), 0, 1); return t * t * (3 - 2 * t); };
function radialTex(size, stops) { const [c, g] = mkCanvas(size, size), r = g.createRadialGradient(size / 2, size / 2, 0, size / 2, size / 2, size / 2); for (const [o, col] of stops) r.addColorStop(o, col); g.fillStyle = r; g.fillRect(0, 0, size, size); return canvasTex(c); }
const GLOW = radialTex(128, [[0, 'rgba(255,255,255,1)'], [.22, 'rgba(255,255,255,.6)'], [1, 'rgba(255,255,255,0)']]);
function glowSprite(color, scale, opacity = 1) { const sp = new THREE.Sprite(new THREE.SpriteMaterial({ map: GLOW, color, transparent: true, opacity, blending: THREE.AdditiveBlending, depthWrite: false, fog: false })); sp.scale.setScalar(scale); return sp; }
// the loop over Sooke (defined early: the cloud puffs hug it)
const PATH = new THREE.CatmullRomCurve3([[0, 0, 0], [0, 14, -40], [20, 40, -140], [150, 60, -200], [260, 55, -40], [220, 50, 140], [40, 40, 230], [-140, 55, 120], [-180, 45, -60], [-70, 30, -50], [-15, 14, -10]].map(p => new THREE.Vector3(...p)), true);

// ---- the sky: a gradient dome that follows you, a sun, and soft clouds ----
const sky = new THREE.Mesh(new THREE.SphereGeometry(650, 24, 16), new THREE.MeshBasicMaterial({ map: (() => { const [c, g] = mkCanvas(8, 512), gr = g.createLinearGradient(0, 0, 0, 512); [[0, '#1f56b0'], [.3, '#4f8ed6'], [.45, '#a9d0ee'], [.5, '#dcebf6'], [.56, '#bcd6ea'], [1, '#9dbdd6']].forEach(([o, col]) => gr.addColorStop(o, col)); g.fillStyle = gr; g.fillRect(0, 0, 8, 512); return canvasTex(c); })(), side: THREE.BackSide, fog: false, depthWrite: false })); sky.renderOrder = -20; G.add(sky);
const SUNDIR = new THREE.Vector3(.55, .42, -.72).normalize();
const sunG = glowSprite('#fff2c8', 230, 1), sunC = glowSprite('#ffffff', 60, 1); sunG.position.copy(SUNDIR).multiplyScalar(560); sunC.position.copy(sunG.position); sunG.renderOrder = -19; sunC.renderOrder = -18; sky.add(sunG, sunC);
function cloudTex() { const [c, g] = mkCanvas(256, 128); for (let i = 0; i < 17; i++) { const x = 34 + i * 11 + rnd(-8, 8), y = 74 + rnd(-14, 8) - Math.sin(i / 16 * Math.PI) * 24, r = rnd(22, 44), gr = g.createRadialGradient(x, y, 0, x, y, r); gr.addColorStop(0, 'rgba(255,255,255,.95)'); gr.addColorStop(.6, 'rgba(255,255,255,.5)'); gr.addColorStop(1, 'rgba(255,255,255,0)'); g.fillStyle = gr; g.beginPath(); g.arc(x, y, r, 0, 7); g.fill(); }
  g.globalCompositeOperation = 'source-atop'; const sh = g.createLinearGradient(0, 24, 0, 128); sh.addColorStop(0, 'rgba(255,255,255,0)'); sh.addColorStop(1, 'rgba(118,146,188,.7)'); g.fillStyle = sh; g.fillRect(0, 0, 256, 128); return canvasTex(c); }
const CLOUDT = [cloudTex(), cloudTex(), cloudTex()], CLOUDS = [];
function cloud(x, y, z, w) { const sp = new THREE.Sprite(new THREE.SpriteMaterial({ map: pick(CLOUDT), transparent: true, depthWrite: false, opacity: .95 })); sp.position.set(x, y, z); sp.scale.set(w, w / 2, 1); G.add(sp); CLOUDS.push(sp); return sp; }
for (let i = 0; i < 46; i++) cloud(rnd(-460, 460), rnd(34, 120), rnd(-460, 460), rnd(80, 190));
{ const q = new THREE.Vector3(); for (let i = 0; i < 26; i++) { PATH.getPointAt(rnd(0, 1), q); let dx, dz; do { dx = rnd(-90, 90); dz = rnd(-90, 90); } while (Math.hypot(dx, dz) < 38); cloud(q.x + dx, q.y + rnd(-26, -8), q.z + dz, rnd(24, 52)); } } // wisps close to the flight path: they are what makes it feel fast

// ---- Sooke from above: real terrain with a coast, hills, mountains, forest and the town ----
const noise = (x, z) => Math.sin(x * .011 + Math.sin(z * .017) * 2) * .5 + Math.sin(z * .013 - x * .009 + 1.3) * .35 + Math.sin((x + z) * .031) * .15;
const coast = x => 150 + 40 * Math.sin(x * .012) + 20 * Math.sin(x * .031 + 1);
function hgt(x, z) { const inl = coast(x) - z, rr2 = Math.hypot(x, z); if (inl <= 0) return -1.2;
  let h = (5 + 16 * (noise(x * 1.7, z * 1.7) * .5 + .5)) * ss(0, 90, inl) * ss(40, 190, rr2); h += ss(300, 470, rr2) * (36 + 84 * (noise(x * .8 + 50, z * .8) * .5 + .5)) * ss(20, 120, inl); return h; }
const terrain = (() => { const geo = new THREE.PlaneGeometry(1000, 1000, 130, 130).rotateX(-Math.PI / 2), pos = geo.attributes.position, col = new Float32Array(pos.count * 3), C = new THREE.Color();
  for (let i = 0; i < pos.count; i++) { const x = pos.getX(i), z = pos.getZ(i), h = hgt(x, z), inl = coast(x) - z, n = noise(x * 3.1, z * 3.1) * .5 + .5; pos.setY(i, h);
    if (inl <= 0) { C.set('#3f93bb').lerp(new THREE.Color('#1c5688'), clamp(-inl / 140, 0, 1)); C.multiplyScalar(.92 + n * .16); }
    else if (inl < 9) C.set('#cdbb8e').multiplyScalar(.9 + n * .2);
    else if (h > 86) C.set('#eef3f7').multiplyScalar(.94 + n * .08);
    else if (h > 56) C.set('#6f6a60').lerp(new THREE.Color('#9a968c'), n);
    else if (h > 30) C.set('#2f4f2a').lerp(new THREE.Color('#6f6a60'), ss(30, 56, h) * .8).multiplyScalar(.9 + n * .2);
    else C.set('#3b6a2c').lerp(new THREE.Color('#4f7d36'), n).lerp(new THREE.Color('#2b5224'), ss(8, 28, h)).multiplyScalar(.92 + Math.sin(x * .2) * Math.sin(z * .2) * .06);
    col.set([C.r, C.g, C.b], i * 3); }
  geo.setAttribute('color', new THREE.BufferAttribute(col, 3)); geo.computeVertexNormals(); const m = new THREE.Mesh(geo, new THREE.MeshLambertMaterial({ vertexColors: true })); m.position.y = -.5; G.add(m); return m; })();
{ const geo = new THREE.ConeGeometry(2.1, 9, 7); geo.translate(0, 4.5, 0); const N = 900, trees = new THREE.InstancedMesh(geo, new THREE.MeshLambertMaterial({ color: '#ffffff' }), N), m = new THREE.Matrix4(), c = new THREE.Color(); let k = 0;
  for (let t = 0; t < 4000 && k < N; t++) { const x = rnd(-480, 480), z = rnd(-480, 480), h = hgt(x, z); if (coast(x) - z < 14 || h < .6 || h > 52 || Math.hypot(x, z) < 70) continue; const s = rnd(.7, 1.7); m.compose(new THREE.Vector3(x, h - .5, z), new THREE.Quaternion().setFromAxisAngle(new THREE.Vector3(0, 1, 0), rnd(0, 6)), new THREE.Vector3(s, s * rnd(.9, 1.4), s)); trees.setMatrixAt(k, m); trees.setColorAt(k, c.setHSL(rnd(.26, .36), rnd(.35, .5), rnd(.14, .24))); k++; }
  trees.count = k; trees.frustumCulled = false; G.add(trees); }
{ const geo = new THREE.BoxGeometry(1, 1, 1); geo.translate(0, .5, 0); const N = 70, town = new THREE.InstancedMesh(geo, new THREE.MeshLambertMaterial({ color: '#ffffff' }), N), m = new THREE.Matrix4(), c = new THREE.Color();
  for (let i = 0; i < N; i++) { const x = rnd(-150, -50), z = coast(x) - rnd(14, 70), h = hgt(x, z); const w = rnd(4, 9), ht = rnd(3, 7); m.compose(new THREE.Vector3(x, h - .5, z), new THREE.Quaternion().setFromAxisAngle(new THREE.Vector3(0, 1, 0), rnd(-.2, .2)), new THREE.Vector3(w, ht, rnd(4, 9))); town.setMatrixAt(i, m); town.setColorAt(i, c.set(pick(['#d8d2c4', '#b8584a', '#e6e2d8', '#7d8590', '#c9a06a', '#6f8f7a']))); }
  town.frustumCulled = false; G.add(town); }
// a landing pad with a ring of lights
const pad = new THREE.Mesh(new THREE.CircleGeometry(9, 40), new THREE.MeshLambertMaterial({ color: '#5d6068' })); pad.rotation.x = -Math.PI / 2; pad.position.y = -.46; G.add(pad);
const padRing = new THREE.Mesh(new THREE.RingGeometry(8.2, 8.7, 48), new THREE.MeshBasicMaterial({ color: '#ffd54a' })); padRing.rotation.x = -Math.PI / 2; padRing.position.y = -.44; G.add(padRing);

// ---- the cockpit (moves; you sit in it) ----
const CP = new THREE.Group(); G.add(CP);
const hull = new THREE.MeshPhongMaterial({ color: '#aeb4be', shininess: 70, specular: '#778' }), dark = new THREE.MeshPhongMaterial({ color: '#23262c', shininess: 40 }), glowBlue = new THREE.MeshBasicMaterial({ color: '#56d0ff' }), glowAmber = new THREE.MeshBasicMaterial({ color: '#ffb340' });
box(CP, 2.6, .1, 3.2, dark, 0, -.05, .2); // floor
const dashC = mkCanvas(1024, 256), dashT = canvasTex(dashC[0]);
const dashMat = new THREE.MeshBasicMaterial({ map: dashT }); const dash = new THREE.Mesh(new THREE.BoxGeometry(2.2, .5, .5), [hull, hull, dashMat, hull, dashMat, hull]); dash.position.set(0, .85, -.95); dash.rotation.x = -.5; CP.add(dash);
box(CP, 2.4, .14, .22, dark, 0, .66, -.78).rotation.x = -.5; box(CP, 2.46, .03, .04, glowBlue, 0, .75, -.7).rotation.x = -.5;
// low side sills with light strips, a rear bulkhead, and a slim canopy frame (thin ribs, so the view stays open)
for (const s of [-1, 1]) { box(CP, .18, .9, 3.1, dark, s * 1.27, .45, .3); box(CP, .03, .03, 3.0, glowBlue, s * 1.17, .92, .3); box(CP, .035, 1.35, .035, hull, s * 1.1, 1.6, -1.25).rotation.x = .19; }
box(CP, 2.6, 2.5, .1, dark, 0, 1.25, 1.95); box(CP, 2.6, .1, 3.4, dark, 0, 2.5, .3);
for (const z of [-1.38, -.4, .75]) { const rib = new THREE.Mesh(new THREE.TorusGeometry(1.2, .028, 8, 28, Math.PI), hull); rib.position.set(0, .98, z); rib.rotation.z = 0; CP.add(rib); }
box(CP, 2.5, .07, .07, hull, 0, 2.2, -1.38);
const seat = (x, z) => { box(CP, .55, .45, .5, new THREE.MeshLambertMaterial({ color: '#4a3a30' }), x, .22, z); box(CP, .55, .7, .1, new THREE.MeshLambertMaterial({ color: '#4a3a30' }), x, .7, z + .25); };
seat(1.0, .35); seat(-.75, .9); seat(.75, .9);
const crew = []; const PIL = me() === 'dylan' ? 'stef' : 'dylan'; crew.push(standee(CP, PIL, hOf(PIL) * .7, 1.0, .3, { y: .3 }));
for (const [c, x, z] of [['kane', -.75, .85], ['kaylee', .75, .85]]) if (c !== me()) crew.push(standee(CP, c, hOf(c) * .7, x, z, { y: .3 }));
crew.forEach(s => s.face = false);
// ---- buttons ----
const st = station('falcon', 'FALCON RIDE', AX, AZ, 0, 'falcon', { place: 'Rooms', noSign: true }); st.grp.visible = false;
const btnGrp = new THREE.Group(); CP.add(btnGrp);
const Q = { on: false, t: 0, u: 0, wave: 0, score: 0, shields: 100, drive: 60, vol: 0, drives: 0, left: 0, next: 0, pause: 0, boss: null, shots: 0, hits: 0, party: 0, end: 0, cool: 0, msg: 'Press START QUEST', flash: 0, side: 0, shake: 0, alarm: 0, combo: 0, comboT: 0, mult: 1, rapid: 0, wsh: 0, wh: 0, told: 0, downs: 0, maxCombo: 0, squads: 0, perfect: 0, waveHurt: false, lastSq: 0, seen: {} };
const HIT = { t: 0, kill: 0 };
const EYE = new THREE.Vector3(0, 1.45, .3);
// three levels: ROOKIE is the old gentle dog-fight; PILOT and ACE shoot back harder, dodge, and give less aim help
const LV = [{ name: 'ROOKIE', hp: 1, bolt: 6, bspd: 36, dodge: 0, assist: 1, spd: 1, n: 1, heal: 12, bheal: 20, bossHp: .9, shots: [[-48, -24], [-60, -40, -22]] },
  { name: 'PILOT', hp: 1.4, bolt: 7, bspd: 44, dodge: .6, assist: .65, spd: 1.12, n: 1.2, heal: 10, bheal: 16, bossHp: 1.2, shots: [[-54, -34, -22], [-62, -46, -32, -20]] },
  { name: 'ACE', hp: 2, bolt: 11, bspd: 56, dodge: 1.2, assist: .35, spd: 1.3, n: 1.6, heal: 5, bheal: 8, bossHp: 1.6, shots: [[-62, -46, -30], [-68, -56, -44, -32, -20]] }];
const lvl = () => LV[clamp(VRS.falconLvl === undefined ? 1 : VRS.falconLvl, 0, 2)];
railButton(btnGrp, .44, -.55, .92, -.6, btnText(() => !Q.on ? 'START' : Q.party > 0 ? 'PARTY!' : Q.drive >= 100 ? 'ENGAGE!' : Math.floor(Q.drive) + '%', () => !Q.on ? 'begin the quest' : Q.party > 0 ? 'Party Drive on' : Q.drive >= 100 ? 'PARTY DRIVE' : 'Party Drive charging'), () => Q.on ? engage() : start(), .55);
railButton(btnGrp, .3, 0, .92, -.6, btnText(() => lvl().name, 'difficulty'), () => { if (!Q.on) { VRS.falconLvl = ((VRS.falconLvl === undefined ? 1 : VRS.falconLvl) + 1) % 3; saveVR(); Q.msg = 'Difficulty: ' + lvl().name; BTNS.forEach(redraw); sfx('click'); } }, .55);
railButton(btnGrp, .3, .55, .92, -.6, btnText('EXIT', 'to casino'), () => goStation('back_falcon'), .55);

// ---- your seat, the gun stick and the two cannons ----
seat(0, .35);
const metal = new THREE.MeshPhongMaterial({ color: '#8d939c', shininess: 100 }), grip = new THREE.MeshPhongMaterial({ color: '#c41d2a', shininess: 60 });
const STICK = new THREE.Group(); STICK.position.set(0, .6, -.32); CP.add(STICK);
const sm = (geo, m, x, y, z) => { const o = new THREE.Mesh(geo, m); o.position.set(x, y, z); STICK.add(o); return o; };
sm(new THREE.CylinderGeometry(.025, .035, .26, 12), metal, 0, .13, 0); sm(new THREE.BoxGeometry(.3, .045, .045), dark, 0, .27, 0);
for (const x of [-.15, .15]) { sm(new THREE.CylinderGeometry(.028, .028, .12, 12), grip, x, .3, 0); sm(new THREE.SphereGeometry(.018, 10, 8), new THREE.MeshBasicMaterial({ color: '#ffd54a' }), x, .37, 0); }
// two cannon barrels out on the wings: they recoil, glow at the muzzle and flash when they fire
const CANNON = [-1, 1].map(s => new THREE.Vector3(s * 1.05, .9, -1.7)), CG = [], MUZ = [];
CANNON.forEach(c => { const g = new THREE.Group(); g.position.copy(c); CP.add(g); const bar = new THREE.Mesh(new THREE.CylinderGeometry(.045, .06, 1.5, 12).rotateX(Math.PI / 2), metal); bar.position.z = -.35; g.add(bar);
  for (const z of [-.2, -.55]) { const r = new THREE.Mesh(new THREE.TorusGeometry(.075, .018, 8, 16), dark); r.position.z = z; g.add(r); }
  const shroud = new THREE.Mesh(new THREE.CylinderGeometry(.09, .09, .5, 12).rotateX(Math.PI / 2), hull); shroud.position.z = .1; g.add(shroud);
  const tip = new THREE.Mesh(new THREE.SphereGeometry(.05, 10, 8), new THREE.MeshBasicMaterial({ color: '#ff9a3a' })); tip.position.z = -1.1; g.add(tip);
  const m = glowSprite('#9dff7a', 1.1, 0); m.position.z = -1.15; g.add(m); MUZ.push(m); CG.push({ g, recoil: 0, flash: 0, tip }); });

// ---- the Freak Raiders (our own ships): swept wings, twin engines, glowing canopies ----
const phong = (c, e = .3) => new THREE.MeshPhongMaterial({ color: c, emissive: c, emissiveIntensity: e, shininess: 90, specular: '#aab' });
const M = { scout: phong('#7a3ed0', .18), ace: phong('#ff7a22', .2), boss: phong('#5a2a7a', .22), trim: new THREE.MeshPhongMaterial({ color: '#2b2b33', shininess: 60 }), lime: new THREE.MeshPhongMaterial({ color: '#8dff5a', emissive: '#4fe030', emissiveIntensity: .8, transparent: true, opacity: .92 }), pink: new THREE.MeshBasicMaterial({ color: '#ff3d9a' }), fire: new THREE.MeshBasicMaterial({ color: '#ffb340' }), jet: new THREE.MeshBasicMaterial({ color: '#ff9a3a', transparent: true, opacity: .55, blending: THREE.AdditiveBlending, depthWrite: false }) };
const WINGSHAPE = new THREE.Shape(); WINGSHAPE.moveTo(0, .7); WINGSHAPE.lineTo(2.1, -.75); WINGSHAPE.lineTo(2.1, -1.25); WINGSHAPE.lineTo(.25, -.95); WINGSHAPE.lineTo(0, -.95); WINGSHAPE.closePath();
const GEO = { wing: new THREE.ExtrudeGeometry(WINGSHAPE, { depth: .07, bevelEnabled: true, bevelThickness: .03, bevelSize: .03, bevelSegments: 1 }).rotateX(Math.PI / 2),
  body: new THREE.LatheGeometry([[0, -1.32], [.2, -1.3], [.34, -1.1], [.44, -.7], [.46, -.1], [.38, .5], [.22, 1.1], [.07, 1.5], [0, 1.6]].map(([r, y]) => new THREE.Vector2(r, y)), 18).rotateX(Math.PI / 2),
  dome: new THREE.SphereGeometry(.3, 14, 10).scale(1, .8, 1.7), pod: new THREE.CylinderGeometry(.17, .21, 1.3, 10).rotateX(Math.PI / 2), flame: new THREE.ConeGeometry(.2, 2, 10).rotateX(-Math.PI / 2), fin: new THREE.BoxGeometry(.06, .7, .55), gun: new THREE.CylinderGeometry(.03, .03, .8, 6).rotateX(Math.PI / 2),
  saucer: new THREE.LatheGeometry([[0, -1.7], [2.2, -1.5], [5.8, -.95], [7.2, -.25], [7.45, 0], [6.9, .5], [4.2, 1.2], [2.2, 1.8], [1.2, 2.3], [0, 2.45]].map(([r, y]) => new THREE.Vector2(r, y)), 44), torus: new THREE.TorusGeometry(7.5, .32, 8, 56).rotateX(Math.PI / 2), core: new THREE.SphereGeometry(1.5, 18, 14), spike: new THREE.ConeGeometry(.5, 2.4, 6), bead: new THREE.SphereGeometry(.26, 8, 6) };
const WINGMAT = { scout: Object.assign(M.scout.clone(), { side: THREE.DoubleSide }), ace: Object.assign(M.ace.clone(), { side: THREE.DoubleSide }) };
const put = (g, geo, m, x, y, z) => { const o = new THREE.Mesh(geo, m); o.position.set(x, y, z); g.add(o); return o; };
function raider(kind) { const g = new THREE.Group(), ace = kind === 'ace', body = ace ? M.ace : M.scout;
  put(g, GEO.body, body, 0, 0, 0); put(g, GEO.dome, M.lime, 0, .3, .35);
  for (const s of [-1, 1]) { const w = put(g, GEO.wing, WINGMAT[kind], s * .3, -.05, -.1); w.scale.x = s; w.rotation.z = s * -.08;
    put(g, GEO.pod, M.trim, s * .62, -.05, -.65); const f = put(g, GEO.flame, M.jet, s * .62, -.05, -1.95); f.userData.flame = true; const gl = glowSprite(ace ? '#ffb060' : '#c890ff', 1.4, .9); gl.position.set(s * .62, -.05, -1.4); g.add(gl);
    put(g, GEO.gun, M.trim, s * 2.35, -.1, -.55); const lamp = put(g, GEO.bead, ace ? M.fire : M.pink, s * 2.3, -.1, -1.0); lamp.scale.setScalar(.7);
    if (ace) { const fin = put(g, GEO.fin, body, s * .62, .4, -.8); fin.rotation.z = s * .35; } }
  if (!ace) put(g, GEO.fin, body, 0, .42, -.9);
  g.scale.setScalar(ace ? 2.3 : 1.95); g.userData.flames = g.children.filter(c => c.userData.flame); return g; }
const BM = { body: phong('#2f8f4a', .2), wing: Object.assign(phong('#2f8f4a', .2), { side: THREE.DoubleSide }) };
function bomberShip() { const g = raider('scout'); g.traverse(c => { if (c.material === M.scout) c.material = BM.body; else if (c.material === WINGMAT.scout) c.material = BM.wing; }); g.scale.setScalar(3.1); g.userData.flames = g.children.filter(c => c.userData.flame); return g; }
function mothership() { const g = new THREE.Group(); put(g, GEO.saucer, M.boss, 0, 0, 0); put(g, GEO.torus, M.trim, 0, 0, 0);
  const core = put(g, GEO.core, M.pink, 0, .15, 5.1); g.userData.core = core; const halo = glowSprite('#ff5fb0', 9, .9); core.add(halo); g.userData.halo = halo;
  const ring = new THREE.Group(); g.add(ring); g.userData.ring = ring; for (let i = 0; i < 28; i++) { const a = i / 28 * Math.PI * 2, b = put(ring, GEO.bead, i % 2 ? M.fire : new THREE.MeshBasicMaterial({ color: '#8dff5a' }), Math.cos(a) * 7.5, .1, Math.sin(a) * 7.5); b.scale.setScalar(1.3); }
  for (let i = 0; i < 8; i++) { const a = i / 8 * Math.PI * 2; const sp = put(g, GEO.spike, M.ace, Math.cos(a) * 4.6, -1.9, Math.sin(a) * 4.6); sp.rotation.x = Math.PI; }
  g.rotation.x = .12; g.scale.setScalar(1.5); return g; }
const SHIPS = new THREE.Group(); CP.add(SHIPS); const EN = [];
function addShip(kind, speed) { if (Q.seen && !Q.seen[kind] && (kind === 'ace' || kind === 'bomber')) { Q.seen[kind] = 1; toast(kind === 'ace' ? 'ACE RAIDER! Faster and tougher' : 'BOMBER! Heavy shots, shoot them down', 2.6); } const boss = kind === 'boss', g = boss ? mothership() : kind === 'bomber' ? bomberShip() : raider(kind); SHIPS.add(g); const D = lvl(), hp = boss ? Math.round(70 * D.bossHp) : Math.round((kind === 'ace' ? 4 : kind === 'bomber' ? 5 : 2) * D.hp);
  const glow = glowSprite('#ffffff', boss ? 28 : kind === 'bomber' ? 9 : 6.5, 0); g.add(glow);
  const e = { kind, g, boss, hp, max: hp, r: boss ? 8 : kind === 'bomber' ? 4.6 : kind === 'ace' ? 3.4 : 2.8, speed, t: 0, ph: rnd(0, 7), fire: boss ? 3 : 0, spawn: 5, x0: rnd(-24, 24), y0: rnd(0, 16), tx: rnd(-6, 6), ty: rnd(2.6, 6), peel: null, flash: 0, jv: 0, dodgeCool: 0, glow, prev: new THREE.Vector3(), dying: 0, boomT: 0, spin: Math.random() < .5 ? 1 : -1 };
  g.position.set(boss ? 0 : e.x0, boss ? 7 : e.y0, boss ? -125 : -95); e.prev.copy(g.position); EN.push(e); return e; }

// squadrons: a few raiders flying in a V together; take them all down for a bonus
const SQ = {}; let squadN = 0;
function addSquad(kind, n, speed) { const id = ++squadN, bx = rnd(-12, 12), by = rnd(3, 11), c = (n - 1) / 2; SQ[id] = n;
  for (let i = 0; i < n; i++) { const off = i - c, e = addShip(kind, speed); e.squad = id; e.ph = 0; e.x0 = clamp(bx + off * 7, -26, 26); e.y0 = by + Math.abs(off) * 1.6; e.tx = off * 2.4; e.ty = 3.5 + Math.abs(off) * .8; e.g.position.set(e.x0, e.y0, -95 - Math.abs(off) * 7); e.prev.copy(e.g.position); }
  toast('SQUADRON! ' + n + ' raiders in formation', 2.4); }
// ---- lasers, enemy bolts, explosions, aim ----
const LAS = []; for (let i = 0; i < 20; i++) { const g = new THREE.Group(), core = new THREE.Mesh(new THREE.BoxGeometry(.03, .03, 2).translate(0, 0, 1), new THREE.MeshBasicMaterial({ color: '#f4fff0', fog: false })), glow = new THREE.Mesh(new THREE.BoxGeometry(.16, .16, 2.3).translate(0, 0, 1.05), new THREE.MeshBasicMaterial({ color: '#3dff55', transparent: true, opacity: .45, blending: THREE.AdditiveBlending, depthWrite: false, fog: false })); g.add(core, glow); g.visible = false; CP.add(g); LAS.push({ m: g, t: 1, a: new THREE.Vector3(), b: new THREE.Vector3() }); } let lasI = 0;
const BOLTS = []; let aimed = null;
const FX = makeParticles(CP);
const FLASH = []; for (let i = 0; i < 8; i++) { const sp = glowSprite('#ffb340', 1, 0); sp.visible = false; sp.renderOrder = 5; CP.add(sp); FLASH.push({ sp, t: 1, s: 1 }); } let flashI = 0;
const RINGS = []; for (let i = 0; i < 4; i++) { const m = new THREE.Mesh(new THREE.RingGeometry(.85, 1, 40), new THREE.MeshBasicMaterial({ color: '#ffd8a0', transparent: true, opacity: 0, blending: THREE.AdditiveBlending, depthWrite: false, side: THREE.DoubleSide })); m.visible = false; CP.add(m); RINGS.push({ m, t: 1, s: 1 }); } let ringI = 0;
const _v = new THREE.Vector3(), _w = new THREE.Vector3();
function flashAt(p, size, color = '#ffb340') { const f = FLASH[flashI++ % FLASH.length]; f.t = 0; f.s = size; f.sp.material.color.set(color); f.sp.position.copy(p); f.sp.visible = true; }
function boom(p, size) { flashAt(p, size * 2.6, '#ffc060'); const n = Math.round(14 + size * 5);
  for (let i = 0; i < n; i++) { _v.set(rnd(-1, 1), rnd(-1, 1), rnd(-1, 1)).normalize().multiplyScalar(rnd(2, 10) * size / 3); FX.sparks.emit(p, _v, rnd(.4, 1), rnd(.5, 1.2) * size / 3 + .25, pick(['#fff4c0', '#ffb340', '#ff7a22', '#ff4a1a']), { drag: 1.1 }); }
  for (let i = 0; i < n / 3; i++) { _v.set(rnd(-1, 1), rnd(-.3, 1), rnd(-1, 1)).multiplyScalar(size * .55); FX.smoke.emit(p, _v, rnd(1, 1.9), size * .45 + .4, '#44444c', { drag: 1.4, grow: size * .7 }); }
  if (size > 3) { const r = RINGS[ringI++ % RINGS.length]; r.t = 0; r.s = size; r.m.position.copy(p); r.m.visible = true; }
  boomSound(size); Q.shake = Math.max(Q.shake, clamp(size * .05 * clamp(1 - p.distanceTo(EYE) / 90, 0, 1), 0, .1)); }
function sparkAt(p, n = 6, color = '#fff0b0') { for (let i = 0; i < n; i++) { _v.set(rnd(-1, 1), rnd(-1, 1), rnd(-1, 1)).normalize().multiplyScalar(rnd(2, 6)); FX.sparks.emit(p, _v, rnd(.2, .45), rnd(.3, .6), color, { drag: 1.5 }); } }
const mkRet = lock => { const [c, g] = mkCanvas(128, 128); g.strokeStyle = lock ? '#ff4a3a' : '#8dffa0'; g.lineWidth = lock ? 8 : 6;
  if (lock) { for (const [x, y, sx, sy] of [[14, 14, 1, 1], [114, 14, -1, 1], [14, 114, 1, -1], [114, 114, -1, -1]]) { g.beginPath(); g.moveTo(x, y + 30 * sy); g.lineTo(x, y); g.lineTo(x + 30 * sx, y); g.stroke(); } g.fillStyle = '#ff4a3a'; g.beginPath(); g.arc(64, 64, 5, 0, 7); g.fill(); }
  else { g.beginPath(); g.arc(64, 64, 38, 0, 7); g.stroke(); for (const [a, b, d, e] of [[64, 6, 64, 30], [64, 98, 64, 122], [6, 64, 30, 64], [98, 64, 122, 64]]) { g.beginPath(); g.moveTo(a, b); g.lineTo(d, e); g.stroke(); } g.fillStyle = '#fff'; g.beginPath(); g.arc(64, 64, 4, 0, 7); g.fill(); } return canvasTex(c); };
const RETT = [mkRet(false), mkRet(true)];
const RET = new THREE.Mesh(new THREE.PlaneGeometry(1, 1), new THREE.MeshBasicMaterial({ map: RETT[0], transparent: true, depthTest: false, depthWrite: false, opacity: .9 })); RET.renderOrder = 18; CP.add(RET);
const HITM = new THREE.Mesh(new THREE.PlaneGeometry(1, 1), new THREE.MeshBasicMaterial({ map: (() => { const [c, g] = mkCanvas(64, 64); g.strokeStyle = '#fff'; g.lineWidth = 6; for (const [a, b, d, e] of [[8, 8, 24, 24], [56, 8, 40, 24], [8, 56, 24, 40], [56, 56, 40, 40]]) { g.beginPath(); g.moveTo(a, b); g.lineTo(d, e); g.stroke(); } return canvasTex(c); })(), transparent: true, depthTest: false, depthWrite: false, opacity: 0 })); HITM.renderOrder = 19; CP.add(HITM);
const hurtM = new THREE.Mesh(new THREE.PlaneGeometry(3.4, 2), new THREE.MeshBasicMaterial({ map: radialTex(128, [[0, 'rgba(255,30,40,0)'], [.55, 'rgba(255,30,40,0)'], [1, 'rgba(255,30,40,.7)']]), transparent: true, opacity: 0, depthWrite: false, depthTest: false })); hurtM.position.set(0, 1.55, -1.2); hurtM.renderOrder = 17; CP.add(hurtM);

// ---- sound: layered lasers, real explosions, an engine you can feel, a warning beep ----
let nbuf = null; const noiseBuf = () => { if (!nbuf) { nbuf = AC.createBuffer(1, AC.sampleRate, AC.sampleRate); const a = nbuf.getChannelData(0); for (let i = 0; i < a.length; i++) a[i] = Math.random() * 2 - 1; } return nbuf; };
function zapSound(f = 1500, g = .06, type = 'sawtooth') { if (!audio()) return; const t = AC.currentTime, k = rnd(.93, 1.08);
  for (const [fr, ty, vol, d] of [[f * k, type, g, .13], [f * .5 * k, 'square', g * .5, .09]]) { const o = AC.createOscillator(), v = AC.createGain(); o.type = ty; o.frequency.setValueAtTime(fr, t); o.frequency.exponentialRampToValueAtTime(Math.max(90, fr * .12), t + d); v.gain.setValueAtTime(vol, t); v.gain.exponentialRampToValueAtTime(.001, t + d + .02); o.connect(v); v.connect(AC.destination); o.start(t); o.stop(t + d + .04); } }
function tickSound() { if (!audio()) return; const t = AC.currentTime, o = AC.createOscillator(), v = AC.createGain(); o.type = 'sine'; o.frequency.setValueAtTime(2100, t); o.frequency.exponentialRampToValueAtTime(1400, t + .05); v.gain.setValueAtTime(.07, t); v.gain.exponentialRampToValueAtTime(.001, t + .06); o.connect(v); v.connect(AC.destination); o.start(t); o.stop(t + .08); }
function boomSound(size) { if (!audio()) return; const t = AC.currentTime, s = AC.createBufferSource(), f = AC.createBiquadFilter(), g = AC.createGain(), dur = .5 + size * .06; s.buffer = noiseBuf(); f.type = 'lowpass'; f.frequency.setValueAtTime(2200, t); f.frequency.exponentialRampToValueAtTime(110, t + dur); g.gain.setValueAtTime(clamp(.22 + size * .03, .2, .6), t); g.gain.exponentialRampToValueAtTime(.001, t + dur); s.connect(f); f.connect(g); g.connect(AC.destination); s.start(t); s.stop(t + dur + .1);
  const o = AC.createOscillator(), og = AC.createGain(); o.frequency.setValueAtTime(95, t); o.frequency.exponentialRampToValueAtTime(26, t + dur); og.gain.setValueAtTime(.4, t); og.gain.exponentialRampToValueAtTime(.001, t + dur); o.connect(og); og.connect(AC.destination); o.start(t); o.stop(t + dur + .05); }
let eng = null;
function engineOn() { if (eng || !audio()) return; const o1 = AC.createOscillator(), o2 = AC.createOscillator(), g = AC.createGain(), f = AC.createBiquadFilter(); o1.type = o2.type = 'sawtooth'; o1.frequency.value = 54; o2.frequency.value = 55.6; f.type = 'lowpass'; f.frequency.value = 240; g.gain.value = 0; o1.connect(f); o2.connect(f); f.connect(g); g.connect(AC.destination); o1.start(); o2.start(); eng = { o1, o2, g, f }; }
function engineOff() { if (!eng) return; try { eng.g.gain.setTargetAtTime(0, AC.currentTime, .15); eng.o1.stop(AC.currentTime + .6); eng.o2.stop(AC.currentTime + .6); } catch (e) {} eng = null; }
function beep() { if (!audio()) return; const t = AC.currentTime, o = AC.createOscillator(), v = AC.createGain(); o.type = 'square'; o.frequency.value = 880; v.gain.setValueAtTime(.035, t); v.gain.exponentialRampToValueAtTime(.001, t + .12); o.connect(v); v.connect(AC.destination); o.start(t); o.stop(t + .14); }

// ---- score display and the radar on the dash ----
const [hudC, hudG] = mkCanvas(1024, 250), hudT = canvasTex(hudC);
const HUD = new THREE.Mesh(new THREE.PlaneGeometry(1.0, 1.0 * 250 / 1024), new THREE.MeshBasicMaterial({ map: hudT, transparent: true, depthTest: false })); HUD.position.set(0, 2.08, -1.05); HUD.rotation.x = .3; HUD.renderOrder = 15; CP.add(HUD);
let hudSig = '';
function drawHud() { const sig = [Q.score, Q.wave, Math.round(Q.shields), Q.msg, VRS.falconBest || 0, Q.boss ? Math.ceil(Q.boss.hp) : '', Q.mult, Q.rapid > 0 ? 1 : 0, Math.floor(Q.drive / 2), Math.ceil(Q.party), Q.drive >= 100 ? Math.floor(performance.now() / 250) % 2 : 0].join('|'); if (sig === hudSig) return; hudSig = sig; const g = hudG;
  g.clearRect(0, 0, 1024, 250); g.fillStyle = 'rgba(8,10,20,.62)'; rr(g, 2, 2, 1020, 246, 30); g.fill(); g.lineWidth = 4; g.strokeStyle = 'rgba(255,213,74,.85)'; rr(g, 5, 5, 1014, 240, 26); g.stroke(); g.textBaseline = 'middle';
  g.textAlign = 'left'; g.fillStyle = '#ffd54a'; g.font = `900 76px ${SANS}`; g.fillText('SCORE ' + Q.score.toLocaleString(), 34, 66);
  if (Q.mult > 1) { g.textAlign = 'left'; g.fillStyle = '#ff7a3a'; g.font = `900 64px ${SANS}`; g.fillText('x' + Q.mult, 640, 66); } if (Q.rapid > 0) { g.textAlign = 'left'; g.fillStyle = '#ffe27a'; g.font = `800 26px ${SANS}`; g.fillText('RAPID FIRE', 760, 90); }
  g.textAlign = 'right'; g.font = `800 36px ${SANS}`; g.fillStyle = '#fff'; g.fillText(Q.wave > 3 ? 'MOTHERSHIP' : Q.wave ? `WAVE ${Q.wave} of 3` : 'FALCON QUEST', 990, 46); g.fillStyle = '#9fd6ff'; g.font = `700 28px ${SANS}`; g.fillText('Best ' + (VRS.falconBest || 0).toLocaleString(), 990, 90);
  g.textAlign = 'left'; g.fillStyle = '#fff'; g.font = `800 28px ${SANS}`; g.fillText('SHIELDS', 34, 130); g.fillStyle = 'rgba(255,255,255,.18)'; g.fillRect(176, 114, 300, 32); g.fillStyle = Q.shields > 50 ? '#3ddc6a' : Q.shields > 25 ? '#ffb340' : '#ff4040'; g.fillRect(176, 114, 3 * Q.shields, 32);
  if (Q.boss) { g.fillStyle = '#fff'; g.fillText('BOSS', 510, 130); g.fillStyle = 'rgba(255,255,255,.18)'; g.fillRect(600, 114, 390, 32); g.fillStyle = '#ff3d9a'; g.fillRect(600, 114, 390 * Math.max(0, Q.boss.hp) / Q.boss.max, 32); }
  { const on = Q.party > 0, full = Q.drive >= 100, blink = full && Math.floor(performance.now() / 250) % 2, k = on ? Q.party / DRIVE_T : Q.drive / 100; g.textAlign = 'left'; g.fillStyle = '#ff9ff0'; g.font = `800 28px ${SANS}`; g.fillText('PARTY DRIVE', 34, 178); g.fillStyle = 'rgba(255,255,255,.18)'; g.fillRect(240, 162, 750, 32); g.fillStyle = on ? '#ff5fe0' : full ? (blink ? '#ffffff' : '#ffd54a') : '#b04ad0'; g.fillRect(240, 162, 750 * clamp(k, 0, 1), 32);
    if (full || on) { g.textAlign = 'center'; g.fillStyle = '#1a0620'; g.font = `900 28px ${SANS}`; g.fillText(on ? 'PARTY!  DOUBLE POINTS' : 'READY!  Grip / A / B to engage', 615, 179); } }
  g.textAlign = 'center'; g.fillStyle = '#ffe9a8'; g.font = `700 30px ${SANS}`; g.fillText(Q.msg, 512, 223); hudT.needsUpdate = true; }
let dashAt = 0;
function drawDash(t, party) { if (t - dashAt < .066) return; dashAt = t; const g = dashC[1]; g.fillStyle = '#10141c'; g.fillRect(0, 0, 1024, 256);
  // radar: a forward fan; you at the bottom, raiders as dots, their shots as small red ones
  const rx = 20, ry = 16, rw = 300, rh = 224; g.fillStyle = '#06210f'; g.fillRect(rx, ry, rw, rh); g.strokeStyle = 'rgba(80,255,140,.35)'; g.lineWidth = 2; g.strokeRect(rx, ry, rw, rh);
  for (let i = 1; i < 4; i++) { g.beginPath(); g.arc(rx + rw / 2, ry + rh, rh * i / 4, Math.PI, 0); g.stroke(); } g.beginPath(); g.moveTo(rx + rw / 2, ry); g.lineTo(rx + rw / 2, ry + rh); g.stroke();
  const sw = (t * 1.6) % 2 - 1; g.strokeStyle = 'rgba(120,255,160,.7)'; g.beginPath(); g.moveTo(rx + rw / 2, ry + rh); g.lineTo(rx + rw / 2 + sw * rw / 2, ry); g.stroke();
  const dot = (p, r, col) => { const fx = -(p.z - EYE.z), px = rx + rw / 2 + clamp((p.x - EYE.x) / 60, -1, 1) * rw / 2, py = ry + rh - clamp(fx / 125, 0, 1) * rh; g.fillStyle = col; g.beginPath(); g.arc(px, py, r, 0, 7); g.fill(); };
  for (const e of EN) if (!e.dying) dot(e.g.position, e.boss ? 14 : e.kind === 'bomber' ? 9 : e.kind === 'ace' ? 7 : 5, e.boss ? '#ff3d9a' : e.kind === 'bomber' ? '#5cff8a' : e.kind === 'ace' ? '#ff9a3a' : '#c890ff'); for (const b of BOLTS) dot(b.m.position, 2.5, '#ff4a4a');
  g.fillStyle = '#7dff9a'; g.beginPath(); g.moveTo(rx + rw / 2, ry + rh - 12); g.lineTo(rx + rw / 2 - 7, ry + rh); g.lineTo(rx + rw / 2 + 7, ry + rh); g.fill();
  // panel lights and the name
  for (let i = 0; i < 24; i++) { const on = Math.sin(t * (2 + i % 5) + i) > 0, col = party ? `hsl(${(i * 37 + t * 300) % 360},90%,60%)` : on ? ['#ff4040', '#40ff70', '#ffd54a', '#7fd3ff'][i % 4] : '#2c313c'; g.fillStyle = col; g.fillRect(360 + (i % 12) * 52, 40 + Math.floor(i / 12) * 58, 34, 34); }
  g.fillStyle = Q.shields > 25 || Math.floor(t * 4) % 2 ? '#7fd3ff' : '#ff4040'; g.font = `800 40px ${SANS}`; g.textAlign = 'center'; g.fillText(party ? '★ PARTY DRIVE ★' : 'FREAKINATOR GUNSHIP', 690, 206);
  g.fillStyle = Q.drive >= 100 || party ? '#ffd54a' : '#444'; g.beginPath(); g.arc(960, 80, 36, 0, 7); g.fill(); g.fillStyle = '#10141c'; g.font = `900 20px ${SANS}`; g.fillText('PARTY', 960, 82); dashT.needsUpdate = true; }
const BANNER = textPlane(CP, 2.2, .42, `900 130px ${SANS}`, '#7ff0ff', '#10103a'); BANNER.position.set(0, 1.78, -2.1); BANNER.material.depthTest = false; BANNER.renderOrder = 16; let bannerT = 0;
function banner(s, d = 2.5) { BANNER.userData.draw(s); BANNER.visible = true; bannerT = d; }

// ---- the quest ----
const WAVES = [{ n: 16, every: 1.05, speed: 12, ace: .12, name: 'RAIDERS!' }, { n: 21, every: .95, speed: 13.5, ace: .25, name: 'WAVE 2' }, { n: 26, every: .85, speed: 15, ace: .4, name: 'WAVE 3' }];
function clearShips() { for (const o of PICKS) SHIPS.remove(o.m); PICKS.length = 0; for (const e of EN) SHIPS.remove(e.g); EN.length = 0; for (const b of BOLTS) SHIPS.remove(b.m); BOLTS.length = 0; Q.boss = null; for (const k in SQ) delete SQ[k]; }
function start() { if (Q.on) return; Q.party = 0; driveEnd(); if (Q.end > 0) { CP.position.set(0, 0, 0); CP.rotation.y = 0; } clearShips(); Object.assign(Q, { on: true, t: 0, u: 0, wave: 0, score: 0, shields: 100, drive: 60, vol: 0, drives: 0, left: 0, next: 0, pause: 4, shots: 0, hits: 0, party: 0, end: 0, shake: 0, combo: 0, comboT: 0, mult: 1, rapid: 0, wsh: 0, wh: 0, told: 0, downs: 0, maxCombo: 0, squads: 0, perfect: 0, waveHurt: false, lastSq: 0, seen: {}, msg: 'Hold fire! Kills charge the PARTY DRIVE.' });
  say('falcon_board', 'Stef', 'Everybody in! Next stop, Sooke!', { now: true }); say('q_dylan_start', 'Dylan', "Raiders dead ahead! Grab the gun and blast 'em!"); sfx('whoosh'); engineOn(); BTNS.forEach(redraw); }
function nextWave() { Q.wave++; if (Q.wave <= 3) { const w = WAVES[Q.wave - 1]; Q.left = Math.round(w.n * lvl().n); Q.next = 0; Q.wsh = 0; Q.wh = 0; Q.waveHurt = false; banner(w.name); if (Q.wave > 1) { Q.shields = Math.min(100, Q.shields + lvl().heal); say('q_stef_wave', 'Stef', 'More of them! Keep shooting!'); } }
  else { Q.boss = addShip('boss', 14); Q.shields = Math.min(100, Q.shields + lvl().bheal); Q.msg = 'Shoot the glowing pink core!'; banner('THE MOTHERSHIP!', 3); say('q_dylan_boss', 'Dylan', "Uh oh. That's the mothership. Give it everything!", { now: true }); } }
const land = { p: new THREE.Vector3(), yaw: 0 };
function finish(won) { Q.on = false; const bonus = won ? Math.round(Q.shields) * 10 : 0; Q.score += bonus; const best = Q.score > (VRS.falconBest || 0); if (best) { VRS.falconBest = Q.score; saveVR(); }
  const acc = Q.shots ? Math.min(1, (Q.hits + Q.downs) / Q.shots) : 0, rp = (won ? 40 : 0) + Math.min(30, acc * 40) + Math.min(20, Q.shields / 5) + Math.min(10, Q.perfect * 5), rank = rp >= 85 ? 'S' : rp >= 68 ? 'A' : rp >= 50 ? 'B' : rp >= 32 ? 'C' : 'D', chips = Math.round(Q.score / 20) + ({ S: 100, A: 50, B: 25, C: 10, D: 0 })[rank]; if (chips) addChips(chips);
  setTimeout(() => { if (!Q.on && Q.end > 0) toast(`${Math.round(acc * 100)}% accuracy`, 2); banner(`RANK ${rank}`, 4); }, 2800); setTimeout(() => { if (!Q.on && Q.end > 0) toast(`Shot-downs ${Q.downs} · Best combo x${Q.maxCombo} · Squadrons ${Q.squads} · Perfect waves ${Q.perfect}`, 5); }, 3400); clearShips(); Q.end = 7; land.p.copy(CP.position); land.yaw = CP.rotation.y; engineOff();
  Q.msg = `${won ? 'Quest complete!' : 'Shields gone.'} +${chips} chips · RANK ${rank}${best ? ' · NEW BEST!' : ''}`; banner(won ? 'SOOKE IS SAVED!' : 'TRY AGAIN!', 6);
  if (won) { say('q_stef_win', 'Stef', 'You did it! Sooke is saved!', { now: true }); confetti(CP.localToWorld(new THREE.Vector3(0, 2, -1.5)), 250); pulseAll(.9, 500); sfx('big'); }
  else say('q_dylan_lose', 'Dylan', 'Shields are gone! Limping home. Want another go?', { now: true }); BTNS.forEach(redraw); }
// PARTY DRIVE: kills charge it. Engaged, both cannons lock on to the five nearest raiders at once, their shots are swatted down,
// you cannot be hurt, points double, and a fresh swarm flies in so there is plenty to hit.
const DRIVE_T = 9, DRIVE_HITS = 5;
function charge(n) { if (!Q.on || Q.party > 0 || Q.drive >= 100) return; Q.drive = Math.min(100, Q.drive + n); if (Q.drive >= 100) { banner('PARTY DRIVE READY!', 2); toast('Party Drive ready: squeeze the grip, press A or B, or hit ENGAGE', 4); sfx('ding'); pulseAll(.7, 250); } BTNS.forEach(redraw); }
function engage() { if (!Q.on || Q.party > 0) return; if (Q.drive < 100) { sfx('back'); toast('Party Drive is ' + Math.floor(Q.drive) + '% charged. Keep shooting!', 1.6); return; }
  Q.drive = 0; Q.party = DRIVE_T; Q.vol = 0; Q.drives++; say('s_party_drive', 'Dylan', 'Engage Party Drive!', { now: true }); sfx('big'); pulseAll(1, 500); streaks.visible = true; Q.shake = .06; banner('PARTY DRIVE!', 2);
  for (const b of BOLTS) { sparkAt(b.m.position, 5, '#ff8080'); SHIPS.remove(b.m); } BOLTS.length = 0;
  const sp = (Q.wave >= 1 && Q.wave <= 3 ? WAVES[Q.wave - 1].speed : 13) * lvl().spd * .8; addSquad('scout', 5, sp); addSquad('scout', 4, sp * .85); BTNS.forEach(redraw); }
function volley() { const list = EN.filter(e => !e.dying && e.g.position.z > -115).sort((p, q) => q.g.position.z - p.g.position.z).slice(0, DRIVE_HITS); Q.side ^= 1;
  list.forEach((e, i) => { const end = e.boss ? CP.worldToLocal(e.g.userData.core.getWorldPosition(new THREE.Vector3())) : e.g.position.clone(); const L = LAS[lasI++ % LAS.length], s = (Q.side + i) & 1; L.a.copy(CANNON[s]); L.b.copy(end); L.t = 0; L.m.visible = true; L.m.children[1].material.color.setHSL(Math.random(), 1, .6); CG[s].recoil = 1; CG[s].flash = 1; damage(e, e.boss ? .45 : 1.1); });
  if (list.length) { zapSound(rnd(1300, 2300), .045); pulseAll(.25, 25); } for (const o of PICKS.slice()) grab(o); }
function driveTick(dt) { if (!Q.on || Q.party <= 0) return; Q.vol -= dt; if (Q.vol <= 0) { Q.vol = .14; volley(); }
  for (const b of BOLTS.slice()) if (b.t > .45) shootDown(b); }
function driveEnd() { streaks.visible = false; for (const L of LAS) L.m.children[1].material.color.set('#3dff55'); BTNS.forEach(redraw); }
const wpos = e => e.boss ? e.g.userData.core.getWorldPosition(new THREE.Vector3()) : e.g.getWorldPosition(new THREE.Vector3());
function damage(e, n) { if (e.dying) return; e.hp -= n; e.flash = 1; const local = CP.worldToLocal(wpos(e));
  if (e.boss) { Q.score += Math.round(25 * Math.min(n, e.hp + n)); charge(n * 2.2); } if (e.hp > 0) { sparkAt(local, e.boss ? 10 : 7, '#ffd890'); if (e.boss && Math.random() < .3) boom(local.clone().add(_w.set(rnd(-3, 3), rnd(-2, 2), rnd(-1, 1))), 2); return; }
  Q.combo++; Q.maxCombo = Math.max(Q.maxCombo, Q.combo); Q.comboT = 4.5; Q.mult = Math.min(5, 1 + Math.floor(Q.combo / 3)); const pts = (e.boss ? 5000 : e.kind === 'bomber' ? 600 : e.kind === 'ace' ? 400 : 150) * Q.mult * (Q.party > 0 ? 2 : 1); Q.score += pts; charge(e.kind === 'bomber' ? 18 : e.kind === 'ace' ? 13 : 9); if (!e.boss && Math.random() < (e.kind === 'bomber' ? .7 : e.kind === 'ace' ? .35 : .1)) dropOrb(local); pop(CP, '+' + pts + (Q.mult > 1 ? '  x' + Q.mult : ''), local.x, local.y + 1.5, local.z, e.boss ? 8 : 4, 1, '#ffd54a'); pulseAll(.5, 60); HIT.kill = .35;
  if (!e.boss && Math.random() < .09 && me() !== 'kane') say('q_kane_shot', 'Kane', 'Nice shot!', { ifQuiet: true });
  e.dying = e.boss ? 2.6 : .5; e.boomT = 0; e.peel = null; if (e.boss) Q.boss = null;
  if (e.squad && SQ[e.squad] !== undefined) { SQ[e.squad]--; if (SQ[e.squad] <= 0) { delete SQ[e.squad]; const bp = 300 * Q.mult; Q.score += bp; Q.squads++; pop(CP, 'SQUADRON DOWN! +' + bp, local.x, local.y + 3, local.z, 5, 1, '#7ff0ff'); dropOrb(local); sfx('big'); } } }
function hurt(n) { if (Q.party > 0) return; Q.waveHurt = true; Q.combo = 0; Q.mult = 1; Q.shields = Math.max(0, Q.shields - n); Q.flash = 1; Q.shake = Math.max(Q.shake, .05); sfx('slap'); pulseAll(.9, 150); if (Q.shields <= 50 && Q.shields + n > 50 && me() !== 'kaylee') say('q_kaylee_hit', 'Kaylee', "We're getting hit!", { ifQuiet: true }); if (Q.shields <= 0) finish(false); }

// ---- aiming ----
const AIM = { o: new THREE.Vector3(), d: new THREE.Vector3(0, 0, -1), yaw: 0, pitch: .06, H: null, mouse: false, down: false };
const mray = new THREE.Raycaster(), mv = new THREE.Vector2(), keys = {}; const cvs = document.querySelector('canvas');
function mouseAim(e) { const r = cvs.getBoundingClientRect(); mv.set((e.clientX - r.left) / r.width * 2 - 1, -(e.clientY - r.top) / r.height * 2 + 1); AIM.mouse = true; }
addEventListener('pointermove', e => { if (RIG.area === 'falcon' && e.target.tagName === 'CANVAS') mouseAim(e); });
addEventListener('pointerdown', e => { if (RIG.area !== 'falcon' || e.target.tagName !== 'CANVAS' || renderer.xr.isPresenting) return; if (e.button === 2) return; mouseAim(e); mray.setFromCamera(mv, camera); const h = pick3(mray.ray.origin, mray.ray.direction); if (!(h && h.object.userData.click)) { AIM.down = true; toLocal(mray.ray.origin, mray.ray.direction); fire(); } });
addEventListener('pointerup', () => AIM.down = false);
addEventListener('keydown', e => { if (RIG.area === 'falcon') keys[e.code] = true; }); addEventListener('keyup', e => keys[e.code] = false);
const _a = new THREE.Vector3(), _b = new THREE.Vector3();
function toLocal(o, d) { CP.updateMatrixWorld(true); AIM.o.copy(o); CP.worldToLocal(AIM.o); AIM.d.copy(o).add(d); CP.worldToLocal(AIM.d).sub(AIM.o).normalize(); }
function updateAim(dt) { let trigger = false;
  if (renderer.xr.isPresenting) { // the controller that pulled the trigger last does the aiming (right hand to start)
    const list = HANDS.filter(H => H.src); for (const H of list) { const gp = H.src.gamepad, on = H.isHand ? H.pinch : !!(gp && gp.buttons[0] && gp.buttons[0].pressed); if (on) { if (!AIM.H || !AIM.H.on) AIM.H = H; } H.on = on; if (gp && gp.buttons[1] && gp.buttons[1].pressed && Q.on && Q.party <= 0 && Q.drive >= 100) engage(); }
    const H = AIM.H && AIM.H.src ? AIM.H : list.find(h => h.src.handedness === 'right') || list[0]; if (H) { const [o, d] = handRay(H); toLocal(o, d); const h = pick3(o, d); trigger = !!H.on && !(h && h.object.userData.click); AIM.H = H; } }
  else { const pads = navigator.getGamepads ? [...navigator.getGamepads()].filter(Boolean) : [], gp = pads[0];
    let ax = (keys.ArrowRight || keys.KeyD ? 1 : 0) - (keys.ArrowLeft || keys.KeyA ? 1 : 0), ay = (keys.ArrowUp || keys.KeyW ? 1 : 0) - (keys.ArrowDown || keys.KeyS ? 1 : 0);
    if (gp) { if (Math.abs(gp.axes[0]) > .15) ax += gp.axes[0]; if (Math.abs(gp.axes[1]) > .15) ay -= gp.axes[1]; const b = i => !!(gp.buttons[i] && gp.buttons[i].pressed); if (b(0) || b(7)) trigger = true;
      if ((b(9) || b(3)) && !AIM.padStart) Q.on ? engage() : start(); AIM.padStart = b(9) || b(3); if (b(0) && !Q.on && Q.end <= 4 && !AIM.padA) start(); AIM.padA = b(0); }
    if (ax || ay) AIM.mouse = false;
    if (AIM.mouse) { mray.setFromCamera(mv, camera); toLocal(mray.ray.origin, mray.ray.direction); }
    else { AIM.yaw = clamp(AIM.yaw + ax * dt * .9, -.6, .6); AIM.pitch = clamp(AIM.pitch + ay * dt * .7, -.12, .42); AIM.o.copy(EYE); AIM.d.set(Math.sin(AIM.yaw), Math.sin(AIM.pitch), -Math.cos(AIM.yaw)).normalize(); }
    if (AIM.down || keys.Space) trigger = true; }
  return trigger; }
// what the sights are on: a little aim help so it feels good
function target() { let best = null, bd = 1e9; for (const e of EN) { if (e.dying) continue; const c = e.boss ? e.g.userData.core.getWorldPosition(_a) : e.g.getWorldPosition(_a); CP.worldToLocal(c); _b.subVectors(c, AIM.o); const along = _b.dot(AIM.d); if (along < 2) continue;
    const off = _b.addScaledVector(AIM.d, -along).length(); if (off < ((e.boss ? 3 : e.r) + along * .012) * lvl().assist && along < bd) { bd = along; best = e; } }
  return [best, best ? bd : 30]; }
// ---- orbs: green repairs your shields, yellow gives rapid fire. They drift to you; shoot one to grab it early ----
const PICKS = [];
function dropOrb(local) { const kind = Math.random() < .55 ? 'shield' : 'rapid', col = kind === 'shield' ? '#46ff8a' : '#ffd23a', g = new THREE.Group(); g.add(new THREE.Mesh(new THREE.SphereGeometry(.45, 12, 10), new THREE.MeshBasicMaterial({ color: '#ffffff', fog: false }))); g.add(glowSprite(col, 3.4, .95));
  const ring = new THREE.Mesh(new THREE.TorusGeometry(.8, .05, 6, 24), new THREE.MeshBasicMaterial({ color: col, fog: false })); g.add(ring); g.userData.ring = ring; g.position.copy(local); SHIPS.add(g); PICKS.push({ m: g, kind, col }); }
function grab(o) { const i = PICKS.indexOf(o); if (i < 0) return; PICKS.splice(i, 1); SHIPS.remove(o.m); const p = o.m.position; sparkAt(p, 14, o.col); flashAt(p, 3, o.col); tickSound(); zapSound(2400, .05, 'sine'); pulseAll(.4, 80);
  if (o.kind === 'shield') { Q.shields = Math.min(100, Q.shields + 25); pop(CP, '+25 SHIELDS', p.x, p.y + 1, p.z, 4, 1, '#7dff9a'); } else { Q.rapid = 9; banner('RAPID FIRE!', 1.6); pop(CP, 'RAPID FIRE', p.x, p.y + 1, p.z, 4, 1, '#ffe27a'); } }
function pickOrb() { let best = null, bd = 1e9; for (const o of PICKS) { _b.subVectors(o.m.position, AIM.o); const along = _b.dot(AIM.d); if (along < 3) continue; const off = _b.addScaledVector(AIM.d, -along).length(); if (off < 1.8 + along * .03 && along < bd) { bd = along; best = o; } } return best; }
// their shots can be shot down too
function pickBolt() { let best = null, bd = 1e9; for (const b of BOLTS) { _b.subVectors(b.m.position, AIM.o); const along = _b.dot(AIM.d); if (along < 3) continue; const off = _b.addScaledVector(AIM.d, -along).length(); if (off < 1.7 + along * .04 && along < bd) { bd = along; best = b; } } pickBolt.d = bd; return best; }
function shootDown(b) { Q.downs++; Q.combo++; Q.maxCombo = Math.max(Q.maxCombo, Q.combo); Q.comboT = 4.5; Q.mult = Math.min(5, 1 + Math.floor(Q.combo / 3)); const i = BOLTS.indexOf(b); if (i < 0) return; BOLTS.splice(i, 1); SHIPS.remove(b.m); sparkAt(b.m.position, 12, '#ff9ac0'); flashAt(b.m.position, 4, '#ff6aa8'); Q.score += 10 * Q.mult; charge(3); tickSound(); HIT.t = .15; boomSound(.6); }
function fire() { if (!Q.on || Q.cool > 0) return; Q.cool = Q.rapid > 0 ? .065 : .11; Q.side ^= 1; let [e, dist] = target(), bolt = pickBolt(), orb = null; if (bolt && e && pickBolt.d > dist) bolt = null; if (bolt) { e = null; dist = pickBolt.d; } else if (!e) orb = pickOrb(); const end = AIM.o.clone().addScaledVector(AIM.d, e || bolt ? dist : 70); if (bolt) end.copy(bolt.m.position); else if (orb) end.copy(orb.m.position);
  const L = LAS[lasI++ % LAS.length]; if (bolt) Q.wh++; Q.wsh++; L.a.copy(CANNON[Q.side]); L.b.copy(end); L.t = 0; L.m.visible = true; CG[Q.side].recoil = 1; CG[Q.side].flash = 1;
  Q.shots++; zapSound(); if (AIM.H) pulse(AIM.H, .3, 20); if (e) { Q.hits++; Q.wh++; HIT.t = .12; tickSound(); damage(e, .55); } else if (bolt) shootDown(bolt); else if (orb) grab(orb); }

// hyperspace streaks for the party bomb
const SN = 300, sp = new Float32Array(SN * 6); const sGeo = new THREE.BufferGeometry(); sGeo.setAttribute('position', new THREE.BufferAttribute(sp, 3));
const streaks = new THREE.LineSegments(sGeo, new THREE.LineBasicMaterial({ color: '#dff3ff', transparent: true, opacity: .8 })); streaks.visible = false; streaks.frustumCulled = false; CP.add(streaks);
const SZ = []; for (let i = 0; i < SN; i++) SZ.push({ x: rnd(-8, 8), y: rnd(-5, 7), z: rnd(-60, -3) });

const FLY_T = 85; const _p = new THREE.Vector3(), _tn = new THREE.Vector3(); const seatOff = { x: 0, y: 0, z: 0, ok: false, t: 0 }, shk = { x: 0, y: 0, z: 0 };
NAV.push(n => { if (n === 'falcon') seatOff.ok = false; });
function sit(dt) { // put your head in the gunner's seat, whether you are standing or sitting
  if (renderer.xr.isPresenting) { if (!seatOff.ok) { seatOff.t += dt; const h = renderer.xr.getCamera().position; if (seatOff.t > .25 && h.y > .3) { Object.assign(seatOff, { x: h.x - EYE.x, z: h.z - EYE.z, y: EYE.y - h.y - (COMFORT.seated ? .5 : 0), ok: true, t: 0 }); } } }
  else Object.assign(seatOff, { x: 0, y: 0, z: 0, ok: false, t: 0 });
  const k = renderer.xr.isPresenting ? .3 : 1, sh = Q.shake * k, ms = performance.now(); shk.x = Math.sin(ms * .09) * sh; shk.y = Math.sin(ms * .13 + 1) * sh; shk.z = Math.cos(ms * .11) * sh * .6;
  const yaw = CP.rotation.y, c = Math.cos(yaw), s = Math.sin(yaw); RIG.y = CP.position.y + seatOff.y + shk.y; setRig(AX + CP.position.x - (c * seatOff.x + s * seatOff.z) + shk.x, AZ + CP.position.z - (-s * seatOff.x + c * seatOff.z) + shk.z, yaw); }

onFrame((dt, t) => {
  if (RIG.area !== 'falcon') return;
  drawDash(t, Q.party > 0);
  if (Q.on) { const spd = ss(0, 4, Q.t); Q.u = (Q.u + dt / FLY_T * (.25 + .75 * spd)) % 1; PATH.getPointAt(Q.u, _p); PATH.getTangentAt(Q.u, _tn); CP.position.copy(_p); const yaw = Math.atan2(-_tn.x, -_tn.z); let dy = yaw - CP.rotation.y; dy = Math.atan2(Math.sin(dy), Math.cos(dy)); CP.rotation.y += dy * Math.min(1, dt * .8); }
  else if (Q.end > 0) { const u = ss(0, 1, 1 - Q.end / 7); CP.position.lerpVectors(land.p, _p.set(0, 0, 0), u); CP.rotation.y = land.yaw * (1 - u); } // glide back down to the pad
  if (!Q.on && Q.end > 0) { Q.end -= dt; if (Q.end <= 0) { CP.position.set(0, 0, 0); CP.rotation.y = 0; Q.msg = 'Press START to fly again'; say('falcon_land', 'Dylan', 'Bringing her back to the casino. Hold on to your ducks!'); } }
  sky.position.set(CP.position.x, 0, CP.position.z); Q.shake = Math.max(0, Q.shake - dt * .12);
  sit(dt);
  const trigger = updateAim(dt); Q.cool = Math.max(0, Q.cool - dt); if (trigger) fire(); driveTick(dt);
  const [on, dist] = target(); aimed = on; const bl = Q.on ? pickBolt() : null, lock = !!on || !!bl, rd = Math.min(bl && (!on || pickBolt.d < dist) ? pickBolt.d : dist, 30); RET.position.copy(AIM.o).addScaledVector(AIM.d, rd); RET.scale.setScalar(rd * (lock ? .07 : .045)); RET.quaternion.setFromUnitVectors(_a.set(0, 0, 1), _b.copy(AIM.d).negate()); RET.material.map = RETT[lock ? 1 : 0]; RET.visible = Q.on;
  HIT.t = Math.max(0, HIT.t - dt); HIT.kill = Math.max(0, HIT.kill - dt); HITM.visible = HIT.t > 0 || HIT.kill > 0; if (HITM.visible) { HITM.position.copy(RET.position); HITM.scale.setScalar(rd * (HIT.kill > 0 ? .1 : .075)); HITM.quaternion.copy(RET.quaternion); HITM.material.color.set(HIT.kill > 0 ? '#ff5a4a' : '#ffffff'); HITM.material.opacity = clamp((HIT.t + HIT.kill) * 7, 0, 1); }
  STICK.rotation.set(clamp(AIM.d.y, -.4, .4), clamp(-AIM.d.x, -.5, .5), clamp(-AIM.d.x * .6, -.35, .35));
  for (const c of CG) { c.recoil = Math.max(0, c.recoil - dt * 9); c.flash = Math.max(0, c.flash - dt * 14); c.g.position.z = CANNON[0].z + c.recoil * .09; c.tip.material.color.setRGB(1, .45 + c.flash * .5, .15 + c.flash * .5); } MUZ.forEach((m, i) => { m.material.opacity = CG[i].flash; m.scale.setScalar(.6 + CG[i].flash * .9); });
  if (Q.on) {
    Q.t += dt; if (Q.comboT > 0) { Q.comboT -= dt; if (Q.comboT <= 0) { Q.combo = 0; Q.mult = 1; } } if (Q.rapid > 0) Q.rapid -= dt;
    if (Q.pause > 0) { Q.pause -= dt; if (Q.pause <= 0) nextWave(); }
    else if (Q.wave <= 3) { const w = WAVES[Q.wave - 1]; if (Q.left > 0) { Q.next -= dt; if (Q.next <= 0) { Q.next = w.every * rnd(.7, 1.3) / (1 + (lvl().n - 1) * .6); if (Q.left >= 4 && Q.t - Q.lastSq > 9 && Math.random() < .34) { const n = Math.min(Q.left, Math.random() < .5 ? 5 : 4); Q.left -= n; Q.lastSq = Q.t; addSquad(Math.random() < .3 ? 'ace' : 'scout', n, w.speed * lvl().spd); Q.next += 2.2; } else { Q.left--; const bomber = Q.wave >= 2 && Math.random() < (Q.wave === 2 ? .04 : .1); addShip(bomber ? 'bomber' : Math.random() < Math.min(.8, w.ace * (lvl().n)) ? 'ace' : 'scout', w.speed * lvl().spd * rnd(.85, 1.15) * (bomber ? .6 : 1)); } } } else if (!EN.length && !BOLTS.length) { Q.pause = 2.6; const acc = Q.wsh ? Q.wh / Q.wsh : 0, bonus = Math.round(acc * 400 * Q.wave); Q.score += bonus; const perf = Q.waveHurt ? 0 : 300 * Q.wave; Q.score += perf; if (perf) Q.perfect++; Q.msg = `Wave clear! Accuracy ${Math.round(acc * 100)}%  +${bonus}${perf ? '  PERFECT +' + perf : ''}`; banner(perf ? 'PERFECT WAVE!' : 'WAVE CLEAR!', 2); sfx('big'); } }
    if (Q.shields < 25 && Q.shields > 0) { Q.alarm -= dt; if (Q.alarm <= 0) { Q.alarm = .9; beep(); } }
    if (eng) { const pb = Q.party > 0 ? 40 : 0; eng.g.gain.setTargetAtTime(.045 + (pb ? .01 : 0), AC.currentTime, .3); eng.o1.frequency.setTargetAtTime(52 + pb + Math.sin(t * .7) * 2, AC.currentTime, .3); eng.o2.frequency.setTargetAtTime(53.6 + pb, AC.currentTime, .3); }
  }
  for (let i = EN.length - 1; i >= 0; i--) { const e = EN[i]; if (!e) continue; e.t += dt; const p = e.g.position; e.prev.copy(p);
    if (e.flash > 0) { e.flash = Math.max(0, e.flash - dt * 7); e.glow.material.opacity = e.flash * .75; } for (const f of e.g.userData.flames || []) f.scale.set(1, 1, .75 + Math.sin(t * 40 + e.ph) * .25 + .25);
    if (e.dying) { e.dying -= dt;
      if (e.boss) { e.g.rotation.z += dt * .12; p.y -= dt * 1.6; e.boomT -= dt; if (e.boomT <= 0) { e.boomT = .17; boom(CP.worldToLocal(wpos(e)).add(_w.set(rnd(-6, 6), rnd(-3, 3), rnd(-5, 5))), rnd(2, 5)); } e.g.userData.ring.rotation.y += dt * 2;
        if (e.dying <= 0) { const lp = CP.worldToLocal(wpos(e)); boom(lp, 13); for (let k = 0; k < 6; k++) boom(lp.clone().add(_w.set(rnd(-7, 7), rnd(-3, 4), rnd(-4, 4))), rnd(3, 6)); confetti(wpos(e), 200); SHIPS.remove(e.g); EN.splice(i, 1); finish(true); } }
      else { p.y -= dt * (6 + e.dying * 10); p.z += e.speed * dt * .5; e.g.rotation.z += e.spin * dt * 9; e.g.rotation.x += dt * 2; FX.sparks.emit(p, _v.set(rnd(-1, 1), rnd(-1, 1), rnd(-3, 0)), .35, 1.1, '#ff8a2a', { drag: 1 }); FX.smoke.emit(p, _v.set(rnd(-1, 1), rnd(0, 1), rnd(-2, 0)), 1.1, 1, '#2f2f36', { grow: 1.6 });
        if (e.dying <= 0) { boom(CP.worldToLocal(wpos(e)), e.kind === 'bomber' ? 7 : e.kind === 'ace' ? 5 : 4.2); confetti(wpos(e), 40); SHIPS.remove(e.g); EN.splice(i, 1); } } continue; }
    if (e.boss) { p.z = Math.min(-46, p.z + dt * e.speed); p.x = Math.sin(e.t * .45) * 13; p.y = 7 + Math.sin(e.t * .8) * 3; e.g.rotation.y = Math.sin(e.t * .45) * .2; e.g.userData.core.scale.setScalar(1 + Math.sin(t * 7) * .12); e.g.userData.ring.rotation.y += dt * .9; e.g.userData.halo.material.opacity = .6 + Math.sin(t * 7) * .3;
      if (!e.rage && e.hp < e.max * .5) { e.rage = true; banner('IT IS ENRAGED!', 2.4); boom(CP.worldToLocal(wpos(e)), 6); Q.shake = Math.max(Q.shake, .06); sfx('big'); say('q_dylan_rage', 'Dylan', 'It is getting angry! Keep shooting!', { ifQuiet: true }); }
      const rg = e.rage ? 1.3 : 1; e.fire -= dt; if (e.fire <= 0 && p.z > -60) { e.fire = 1.2 / (1 + (lvl().n - 1) * .8) / rg; shoot(e, 6); shoot(e, 6); if (lvl().n > 1.5 || e.rage) shoot(e, 6); } e.spawn -= dt; if (e.spawn <= 0) { e.spawn = 3.2 / rg; addShip(Math.random() < .35 ? 'ace' : 'scout', 15); } continue; }
    e.dodgeCool -= dt; if (!e.peel && lvl().dodge && e.kind !== 'bomber' && e === aimed && e.dodgeCool <= 0 && Math.random() < lvl().dodge * dt * 2.2) { e.jv = (p.x > 0 ? -1 : 1) * rnd(16, 26) * (Math.random() < .25 ? -1 : 1); e.dodgeCool = 1.1; e.g.rotation.z += e.jv * .02; }
    if (e.jv) { p.x = clamp(p.x + e.jv * dt, -30, 30); e.jv *= Math.max(0, 1 - dt * 3.2); if (Math.abs(e.jv) < .3) e.jv = 0; }
    if (!e.peel) { const u = clamp((p.z + 95) / 83, 0, 1); p.z += e.speed * dt; p.x = e.x0 + (e.tx - e.x0) * u + Math.sin(e.t * 1.7 + e.ph) * 5 * (1 - u * .6); p.y = e.y0 + (e.ty - e.y0) * u + Math.cos(e.t * 1.3 + e.ph) * 1.5;
      const shots = lvl().shots[e.kind !== 'scout' ? 1 : 0]; if (e.fire < shots.length && p.z > shots[e.fire]) { e.fire++; shoot(e, 6); }
      if (p.z > -18) e.peel = new THREE.Vector3(p.x > 0 ? 22 : -22, 14, 6); }
    else { p.addScaledVector(e.peel, dt); }
    // face where it is going and lean into the turns
    _v.subVectors(p, e.prev).divideScalar(Math.max(dt, .001)); const hz = Math.hypot(_v.x, _v.z) || 1, yaw = Math.atan2(_v.x, _v.z), pitch = -Math.atan2(_v.y, hz), roll = clamp(-_v.x * .05, -.8, .8) + Math.sin(e.t * 2 + e.ph) * .1 + (e.peel ? 1.4 * Math.sign(e.peel.x) : 0), k = Math.min(1, dt * 6);
    e.g.rotation.order = 'YXZ'; e.g.rotation.y += (yaw - e.g.rotation.y) * k; e.g.rotation.x += (pitch - e.g.rotation.x) * k; e.g.rotation.z += (roll - e.g.rotation.z) * k;
    if (e.peel && (Math.abs(p.x) > 30 || p.y > 28)) { SHIPS.remove(e.g); EN.splice(i, 1); } }
  for (let i = BOLTS.length - 1; i >= 0; i--) { const b = BOLTS[i]; if (!b) continue; b.t += dt / b.d; b.m.position.lerpVectors(b.a, b.b, b.t); b.m.scale.setScalar(1 + Math.sin(t * 30) * .2); if (b.t >= 1) { SHIPS.remove(b.m); BOLTS.splice(i, 1); if (Q.on) hurt(b.n); } }
  for (let i = PICKS.length - 1; i >= 0; i--) { const o = PICKS[i], p = o.m.position; _v.copy(EYE).sub(p); const d = _v.length(); if (d < 4) { grab(o); continue; } p.addScaledVector(_v.normalize(), Math.min(d, 9 * dt)); o.m.userData.ring.rotation.x += dt * 3; o.m.userData.ring.rotation.y += dt * 2; o.m.scale.setScalar(Math.max(.3, Math.min(1, d / 14)) * (1 + Math.sin(t * 8) * .12)); }
  for (const L of LAS) { if (!L.m.visible) continue; L.t += dt / .12; if (L.t >= 1) { L.m.visible = false; sparkAt(L.b, 3, '#c8ffb0'); continue; } L.m.position.lerpVectors(L.a, L.b, L.t); L.m.lookAt(CP.localToWorld(_a.copy(L.b))); }
  for (const f of FLASH) { if (!f.sp.visible) continue; f.t += dt / .35; if (f.t >= 1) { f.sp.visible = false; continue; } f.sp.scale.setScalar(f.s * (.4 + f.t * .9)); f.sp.material.opacity = (1 - f.t) * (1 - f.t); }
  for (const r of RINGS) { if (!r.m.visible) continue; r.t += dt / .6; if (r.t >= 1) { r.m.visible = false; continue; } r.m.scale.setScalar(r.s * (.5 + r.t * 3)); r.m.material.opacity = (1 - r.t) * .8; r.m.quaternion.copy(camera.quaternion); }
  FX.sparks.update(dt); FX.smoke.update(dt);
  Q.flash = Math.max(0, Q.flash - dt * 2.2); hurtM.material.opacity = Q.flash; hurtM.visible = Q.flash > 0;
  if (bannerT > 0) { bannerT -= dt; if (bannerT <= 0) BANNER.visible = false; }
  if (Q.party > 0) { Q.party -= dt; if (Q.party <= 0) { Q.party = 0; driveEnd(); } }
  if (Q.on && Q.drive >= 100 && Math.floor(t * 4) !== Math.floor((t - dt) * 4)) hudSig = '';
  if (streaks.visible) { for (let i = 0; i < SN; i++) { const s = SZ[i]; s.z += dt * 90; if (s.z > 0) { s.z = rnd(-60, -30); s.x = rnd(-8, 8); s.y = rnd(-5, 7); } sp.set([s.x, s.y, s.z, s.x, s.y, s.z - 3], i * 6); } sGeo.attributes.position.needsUpdate = true; }
  drawHud();
  crew.forEach((s, i) => s.liftY = Q.party > 0 || Q.end > 0 ? Math.abs(Math.sin(t * 10 + i)) * .06 : Q.on ? Math.sin(t * 3 + i) * .01 : 0);
});
// their shots: glowing pink orbs with a hot white heart, coming at you
const boltOrb = () => { const g = new THREE.Group(); g.add(new THREE.Mesh(new THREE.SphereGeometry(.18, 10, 8), new THREE.MeshBasicMaterial({ color: '#ffffff', fog: false }))); g.add(glowSprite('#ff3d9a', 2.2, .95)); return g; };
function shoot(e, n) { const m = boltOrb(); SHIPS.add(m); const a = e.boss ? CP.worldToLocal(e.g.userData.core.getWorldPosition(new THREE.Vector3())) : e.g.position.clone(); const b = new THREE.Vector3(rnd(-.8, .8), rnd(1.1, 1.9), -1.4); m.position.copy(a); if (!Q.told) { Q.told = 1; Q.msg = 'Shoot their pink shots to destroy them!'; } BOLTS.push({ m, a, b, t: 0, d: a.distanceTo(b) / lvl().bspd, n: lvl().bolt * (e.kind === 'bomber' ? 1.25 : 1) }); zapSound(520, .035, 'triangle'); }
let far0 = 0;
A.onEnter = () => { RIG.lock = true; CP.position.set(0, 0, 0); CP.rotation.y = 0; seatOff.ok = false; seatOff.t = 0; Q.msg = 'Press START to begin the quest'; if (camera.far < 800) { far0 = camera.far; camera.far = 800; camera.updateProjectionMatrix(); } };
A.onExit = () => { RIG.y = 0; Q.on = false; Q.end = 0; Q.party = 0; driveEnd(); clearShips(); streaks.visible = false; BANNER.visible = false; engineOff(); if (far0) { camera.far = far0; far0 = 0; camera.updateProjectionMatrix(); } BTNS.forEach(redraw); };
KEYS.push(e => { if (RIG.area !== 'falcon') return; if (e.code === 'Enter') { e.preventDefault(); Q.on ? engage() : start(); } else if (e.code === 'Space') { e.preventDefault(); if (!Q.on) start(); } else if (e.code === 'KeyB') engage(); });
cvs.addEventListener('contextmenu', e => { if (RIG.area === 'falcon') { e.preventDefault(); engage(); } });
BUTTONS.push(k => { if (RIG.area !== 'falcon') return; if (k === 'a') Q.on ? engage() : start(); else if (k === 'b') engage(); });
st.desk = [new THREE.Vector3(0, 1.45, .6), new THREE.Vector3(0, 1.45, -3)];
if (/debug/.test(location.search)) window.DBG = Object.assign(window.DBG || {}, { FQ: { Q, SQ, addSquad, EN, BOLTS, PICKS, addShip, dropOrb, pickBolt, AIM, start, engage, charge, fire, finish, camera, autoAim() { const e = EN.find(x => !x.dying && x.g.position.z > -70); if (!e) return false; const c = wpos(e); CP.worldToLocal(c); AIM.mouse = false; AIM.yaw = Math.atan2(c.x - EYE.x, -(c.z - EYE.z)); AIM.pitch = Math.asin((c.y - EYE.y) / c.distanceTo(EYE)); AIM.o.copy(EYE); AIM.d.subVectors(c, EYE).normalize(); return e; } } });
