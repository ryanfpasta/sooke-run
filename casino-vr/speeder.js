// Speeder race (Scene 4 style): race Cayden, Kane and Kaylee down the forest road to the DQ sign.
// Steer with the left stick, or A/D and the arrow keys. Raider drones latch on and drag you back:
// swing your lightsaber (right hand, or the mouse) to cut them down before they zap you.
import { THREE, rnd, pick, clamp, standee, hOf, me, say, sfx, PICK, station, area, onFrame, renderer, pulse, pulseAll, HANDS, handPos, mkCanvas, canvasTex, rr, MAT, box, tex, RIG, SANS, goStation, KEYS, BUTTONS, setRig, camera, addChips, VRS, saveVR, toast, UI, confetti, pop, audio, AC, textPlane } from './core.js';
import { makeBoard, railButton, btnText, BOARDS, BTNS, redraw } from './craps.js';
import { SABER, setSaber, saberColor, carrySaber, segDist } from './saber.js';
import { makeParticles } from './shootfx.js';

const AX = 0, AZ = 600;
const A = area('speeder', AX, AZ, { r: 3, bg: '#bcd7ec', fog: [90, 430], floor: false, noDogs: true }); const G = A.grp;
const st = station('speeder', 'SPEEDER RACE', AX, AZ - 1.15, 0, 'speeder', { place: 'Rooms', noSign: true }); st.grp.visible = false;
const HQ = /Quest 3|Quest Pro/.test(navigator.userAgent) || /[?&]hq/.test(location.search), KQ = HQ ? 1 : .6; // Quest 2 gets lighter scenery
const ss = (a, b, x) => { const t = clamp((x - a) / (b - a), 0, 1); return t * t * (3 - 2 * t); };
function radialTex(size, stops) { const [c, g] = mkCanvas(size, size), r = g.createRadialGradient(size / 2, size / 2, 0, size / 2, size / 2, size / 2); for (const [o, col] of stops) r.addColorStop(o, col); g.fillStyle = r; g.fillRect(0, 0, size, size); return canvasTex(c); }
const GLOW = radialTex(128, [[0, 'rgba(255,255,255,1)'], [.22, 'rgba(255,255,255,.6)'], [1, 'rgba(255,255,255,0)']]);
function glowSprite(color, scale, opacity = 1) { const sp = new THREE.Sprite(new THREE.SpriteMaterial({ map: GLOW, color, transparent: true, opacity, blending: THREE.AdditiveBlending, depthWrite: false, fog: false })); sp.scale.setScalar(scale); return sp; }

// ---- the track: a winding forest road ----
const PTS = [[0, 0], [0, -80], [30, -170], [90, -230], [110, -330], [60, -420], [-20, -470], [-90, -540], [-80, -650], [-10, -720], [70, -800], [80, -900], [30, -980]].map(([x, z]) => new THREE.Vector3(x, 0, z));
const TRACK = new THREE.CatmullRomCurve3(PTS); const LEN = TRACK.getLength(); const W = 7;
const SEG = 400, P = [], Nn = [], Tn = []; for (let i = 0; i <= SEG; i++) { const u = i / SEG, p = TRACK.getPointAt(u), tg = TRACK.getTangentAt(u); P.push(p); Tn.push(tg); Nn.push(new THREE.Vector3(-tg.z, 0, tg.x)); }
function frameAt(s) { const u = clamp(s / LEN, 0, 1) * SEG, i = Math.min(SEG - 1, Math.floor(u)), f = u - i; return { p: P[i].clone().lerp(P[i + 1], f), t: Tn[i].clone().lerp(Tn[i + 1], f).normalize(), n: Nn[i].clone().lerp(Nn[i + 1], f).normalize() }; }
function nearest(x, z) { let bi = 0, bd = 1e18; for (let i = 0; i <= SEG; i += 2) { const dx = P[i].x - x, dz = P[i].z - z, d = dx * dx + dz * dz; if (d < bd) { bd = d; bi = i; } } for (let i = Math.max(0, bi - 1); i <= Math.min(SEG, bi + 1); i++) { const dx = P[i].x - x, dz = P[i].z - z, d = dx * dx + dz * dz; if (d < bd) { bd = d; bi = i; } } return { i: bi, d: Math.sqrt(bd) }; }
const noise = (x, z) => Math.sin(x * .011 + Math.sin(z * .017) * 2) * .5 + Math.sin(z * .013 - x * .009 + 1.3) * .35 + Math.sin((x + z) * .031) * .15;
const FIN = LEN - 30, SB = LEN * .55; // finish line, and the bridge over the creek
function heightAt(x, z, nr) { const { i, d } = nr || nearest(x, z), dd = Math.max(0, d - (W + 1.2)), arc = i * LEN / SEG;
  let h = ((noise(x, z) * .5 + .5) * 7 + noise(x * 2.3 + 9, z * 2.3) * 1.2) * ss(3, 30, dd); h += ss(70, 240, d) * (26 + 70 * (noise(x * .7 + 40, z * .7) * .5 + .5));
  h -= .45 * ss(0, 2, dd) * (1 - ss(2, 6, dd)); const cd = Math.abs(arc - SB); if (cd < 12) h -= 4.2 * (1 - ss(5, 12, cd)) * (1 - ss(60, 90, d)); return h; }

// ---- the sky: gradient dome that follows you, a sun, soft clouds ----
const sky = new THREE.Mesh(new THREE.SphereGeometry(560, 24, 16), new THREE.MeshBasicMaterial({ map: (() => { const [c, g] = mkCanvas(8, 512), gr = g.createLinearGradient(0, 0, 0, 512); [[0, '#1f56b0'], [.3, '#4f8ed6'], [.45, '#a9d0ee'], [.5, '#cfe3f3'], [.56, '#bcd7ec'], [1, '#a4c2da']].forEach(([o, col]) => gr.addColorStop(o, col)); g.fillStyle = gr; g.fillRect(0, 0, 8, 512); return canvasTex(c); })(), side: THREE.BackSide, fog: false, depthWrite: false })); sky.renderOrder = -20; G.add(sky);
const SUNDIR = new THREE.Vector3(-.5, .38, -.78).normalize(); const sunG = glowSprite('#fff2c8', 200, 1), sunC = glowSprite('#ffffff', 52, 1); sunG.position.copy(SUNDIR).multiplyScalar(500); sunC.position.copy(sunG.position); sunG.renderOrder = -19; sunC.renderOrder = -18; sky.add(sunG, sunC);
function cloudTex() { const [c, g] = mkCanvas(256, 128); for (let i = 0; i < 17; i++) { const x = 34 + i * 11 + rnd(-8, 8), y = 74 + rnd(-14, 8) - Math.sin(i / 16 * Math.PI) * 24, r = rnd(22, 44), gr = g.createRadialGradient(x, y, 0, x, y, r); gr.addColorStop(0, 'rgba(255,255,255,.95)'); gr.addColorStop(.6, 'rgba(255,255,255,.5)'); gr.addColorStop(1, 'rgba(255,255,255,0)'); g.fillStyle = gr; g.beginPath(); g.arc(x, y, r, 0, 7); g.fill(); }
  g.globalCompositeOperation = 'source-atop'; const sh = g.createLinearGradient(0, 24, 0, 128); sh.addColorStop(0, 'rgba(255,255,255,0)'); sh.addColorStop(1, 'rgba(118,146,188,.7)'); g.fillStyle = sh; g.fillRect(0, 0, 256, 128); return canvasTex(c); }
{ const CT = [cloudTex(), cloudTex(), cloudTex()]; for (let i = 0; i < 40 * KQ + 12; i++) { const sp = new THREE.Sprite(new THREE.SpriteMaterial({ map: pick(CT), transparent: true, depthWrite: false, opacity: .95 })); const w = rnd(90, 200); sp.position.set(rnd(-420, 480), rnd(45, 130), rnd(-1150, 120)); sp.scale.set(w, w / 2, 1); G.add(sp); } }

// ---- the land: real hills, a ditch beside the road, a creek, rock on the steep bits ----
const terrain = (() => { const geo = new THREE.PlaneGeometry(800, 1330, HQ ? 120 : 90, HQ ? 200 : 150).rotateX(-Math.PI / 2).translate(20, 0, -515), pos = geo.attributes.position, near = [];
  for (let i = 0; i < pos.count; i++) { const x = pos.getX(i), z = pos.getZ(i), nr = nearest(x, z); near.push(nr); pos.setY(i, heightAt(x, z, nr)); } geo.computeVertexNormals();
  const col = new Float32Array(pos.count * 3), nrm = geo.attributes.normal, C = new THREE.Color(), C2 = new THREE.Color();
  for (let i = 0; i < pos.count; i++) { const x = pos.getX(i), z = pos.getZ(i), h = pos.getY(i), dd = Math.max(0, near[i].d - (W + 1.2)), slope = 1 - nrm.getY(i), n1 = noise(x * 3.3, z * 3.3) * .5 + .5, n2 = noise(x * .05 + 7, z * .05) * .5 + .5;
    if (dd < 2) C.set('#7a6244').lerp(C2.set('#5d4c36'), n1); else if (h < -1.2) C.set('#4b4234'); else if (h > 78) C.set('#eef3f7').multiplyScalar(.94 + n1 * .08); else if (slope > .34 || h > 46) C.set('#7b7468').lerp(C2.set('#5d5a52'), n1);
    else { C.set('#4a7a35').lerp(C2.set('#3a6a2c'), n1); if (n2 > .62) C.lerp(C2.set('#7fa23c'), .5); if (dd < 7) C.lerp(C2.set('#6b8a3a'), .3); C.multiplyScalar(.9 + Math.sin(x * .3) * Math.sin(z * .3) * .08); }
    col.set([C.r, C.g, C.b], i * 3); }
  geo.setAttribute('color', new THREE.BufferAttribute(col, 3)); const m = new THREE.Mesh(geo, new THREE.MeshLambertMaterial({ vertexColors: true })); G.add(m); return m; })();
// the road: gravel with tyre tracks, edge lines, a dashed centre, and red-and-white kerbs
function ribbon(o0, o1, y, map, rep, mat) { const pos = [], uv = [], idx = []; for (let i = 0; i <= SEG; i++) { const a = P[i].clone().addScaledVector(Nn[i], o0), b = P[i].clone().addScaledVector(Nn[i], o1); pos.push(a.x, y, a.z, b.x, y, b.z); uv.push(0, i * LEN / SEG / rep, 1, i * LEN / SEG / rep); if (i < SEG) { const k = i * 2; idx.push(k, k + 1, k + 2, k + 1, k + 3, k + 2); } }
  const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3)); g.setAttribute('uv', new THREE.Float32BufferAttribute(uv, 2)); g.setIndex(idx); g.computeVertexNormals(); map.wrapS = map.wrapT = THREE.RepeatWrapping;
  const m = new THREE.Mesh(g, mat || new THREE.MeshLambertMaterial({ map, side: THREE.DoubleSide, polygonOffset: true, polygonOffsetFactor: -2, polygonOffsetUnits: -2 })); G.add(m); return m; }
{ const [c, g] = mkCanvas(256, 512); g.fillStyle = '#4d463e'; g.fillRect(0, 0, 256, 512); for (let i = 0; i < 2600; i++) { g.fillStyle = `rgba(${rnd(70, 140)},${rnd(62, 120)},${rnd(50, 100)},${rnd(.25, .6)})`; g.fillRect(rnd(0, 256), rnd(0, 512), rnd(1, 4), rnd(1, 4)); }
  for (const x of [78, 178]) { g.fillStyle = 'rgba(20,16,12,.28)'; g.fillRect(x - 16, 0, 32, 512); } g.fillStyle = '#d8d2b8'; g.fillRect(8, 0, 7, 512); g.fillRect(241, 0, 7, 512); g.fillStyle = '#e8e2c8'; g.fillRect(124, 0, 8, 256);
  ribbon(-W, W, .08, canvasTex(c), 8); }
{ const [c, g] = mkCanvas(32, 128); g.fillStyle = '#d4202a'; g.fillRect(0, 0, 32, 64); g.fillStyle = '#f4f0e6'; g.fillRect(0, 64, 32, 64); const t = canvasTex(c); ribbon(-W - .9, -W, .13, t, 4); ribbon(W, W + .9, .13, t, 4); }
// trees, rocks
{ const K = (geo, col) => new THREE.InstancedMesh(geo, new THREE.MeshLambertMaterial({ color: col }), 2000);
  const low = new THREE.ConeGeometry(2.5, 5.2, 8).translate(0, 3.7, 0), up = new THREE.ConeGeometry(1.7, 4.2, 8).translate(0, 6.6, 0), trunk = new THREE.CylinderGeometry(.22, .3, 2.2, 6).translate(0, 1.1, 0);
  const NC = Math.round(1500 * KQ), NR = Math.round(260 * KQ), NK = Math.round(220 * KQ); const cl = K(low, '#ffffff'), cu = K(up, '#ffffff'), ct = K(trunk, '#4a3626'), rf = K(new THREE.IcosahedronGeometry(2.3, 1).scale(1, .9, 1).translate(0, 5.2, 0), '#ffffff'), rt = K(trunk, '#4a3626'), rk = K(new THREE.DodecahedronGeometry(1, 0), '#7d776b');
  const m = new THREE.Matrix4(), q = new THREE.Quaternion(), c = new THREE.Color(), up3 = new THREE.Vector3(0, 1, 0);
  const place = (n, set, min, span, k0) => { let k = 0; for (let t = 0; t < n * 4 && k < n; t++) { const s = rnd(0, LEN), f = frameAt(s), off = (Math.random() < .5 ? -1 : 1) * (W + min + Math.pow(Math.random(), 1.6) * span), p = f.p.clone().addScaledVector(f.n, off), h = heightAt(p.x, p.z); if (h < -.8 || (Math.abs(s - SB) < 25)) continue; set(k++, p, h); } return k; };
  const kc = place(NC, (k, p, h) => { const s = rnd(.7, 1.8); m.compose(new THREE.Vector3(p.x, h, p.z), q.setFromAxisAngle(up3, rnd(0, 6)), new THREE.Vector3(s, s * rnd(.9, 1.4), s)); cl.setMatrixAt(k, m); cu.setMatrixAt(k, m); ct.setMatrixAt(k, m); const g = c.setHSL(rnd(.27, .37), rnd(.35, .5), rnd(.13, .22)); cl.setColorAt(k, g); cu.setColorAt(k, g); }, 3.5, 85);
  const kr = place(NR, (k, p, h) => { const s = rnd(.8, 1.5); m.compose(new THREE.Vector3(p.x, h, p.z), q.setFromAxisAngle(up3, rnd(0, 6)), new THREE.Vector3(s, s, s)); rf.setMatrixAt(k, m); rt.setMatrixAt(k, m); rf.setColorAt(k, c.set(pick(['#5a8a38', '#6f9a3a', '#8aa63a', '#c27a2a', '#b8472a']))); }, 4, 60);
  const kk = place(NK, (k, p, h) => { const s = rnd(.5, 2.4); m.compose(new THREE.Vector3(p.x, h + s * .3, p.z), q.setFromAxisAngle(up3, rnd(0, 6)), new THREE.Vector3(s * 1.3, s * rnd(.5, .9), s)); rk.setMatrixAt(k, m); }, 2.5, 70);
  for (const [mesh, n] of [[cl, kc], [cu, kc], [ct, kc], [rf, kr], [rt, kr], [rk, kk]]) { mesh.count = n; mesh.frustumCulled = false; G.add(mesh); } }
// the bridge over the creek, with water, rails and pillars
{ const f = frameAt(SB), g = new THREE.Group(); g.position.copy(f.p); g.rotation.y = Math.atan2(-f.t.x, -f.t.z); G.add(g); const wood = new THREE.MeshLambertMaterial({ color: '#6b4a2e' }), dk = new THREE.MeshLambertMaterial({ color: '#3f2c1a' });
  box(g, 2 * W + 1.6, .3, 19, wood, 0, -.12, 0); for (const sx of [-1, 1]) { box(g, .18, .12, 19, dk, sx * (W + .6), 1.0, 0); box(g, .12, .1, 19, dk, sx * (W + .6), .55, 0); for (let z = -8.5; z <= 8.5; z += 2.125) box(g, .16, 1.1, .16, dk, sx * (W + .6), .5, z); for (const z of [-6, 6]) box(g, .5, 5, .5, dk, sx * (W - .5), -2.5, z); }
  const water = new THREE.Mesh(new THREE.PlaneGeometry(200, 20), new THREE.MeshLambertMaterial({ color: '#2f7aa0', transparent: true, opacity: .9 })); water.rotation.x = -Math.PI / 2; water.position.y = -3.3; g.add(water); }
// banners (start, checkpoints, finish), kilometre-style distance posts and the DQ sign
function banner(s, text, col) { const f = frameAt(s); const g = new THREE.Group(); g.position.copy(f.p); g.rotation.y = Math.atan2(-f.t.x, -f.t.z); G.add(g); for (const sx of [-1, 1]) { box(g, .36, 6, .36, MAT.dark, sx * (W + 1), 3, 0); const lamp = glowSprite('#ffe9a8', 2.4, .9); lamp.position.set(sx * (W + 1), 6.2, 0); g.add(lamp); }
  const [c, gg] = mkCanvas(1024, 160); gg.fillStyle = col; gg.fillRect(0, 0, 1024, 160); gg.fillStyle = 'rgba(255,255,255,.18)'; for (let i = 0; i < 16; i++) gg.fillRect(i * 64 + (i % 2) * 0, i % 2 ? 0 : 80, 64, 80); gg.fillStyle = '#fff'; gg.font = `900 100px ${SANS}`; gg.textAlign = 'center'; gg.fillText(text, 512, 118); const b = new THREE.Mesh(new THREE.PlaneGeometry(2 * W + 2, 1.5), new THREE.MeshBasicMaterial({ map: canvasTex(c), side: THREE.DoubleSide })); b.position.y = 5.3; g.add(b); return g; }
banner(4, 'START', '#7a1020'); banner(FIN, 'FINISH · DQ', '#c41a1a'); for (const k of [.25, .5, .75]) if (Math.abs(k * LEN - SB) > 30) banner(k * LEN, Math.round(k * 100) + '%', '#1a4a8a');
for (let m = 100; m < FIN - 40; m += 100) { const f = frameAt(m), g = new THREE.Group(); g.position.copy(f.p).addScaledVector(f.n, W + 2.2); g.rotation.y = Math.atan2(-f.t.x, -f.t.z); G.add(g); box(g, .08, 1.3, .08, MAT.dark, 0, .65, 0); const [c, gg] = mkCanvas(128, 64); gg.fillStyle = '#f4f0e6'; gg.fillRect(0, 0, 128, 64); gg.fillStyle = '#c41a1a'; gg.fillRect(0, 0, 128, 12); gg.fillStyle = '#222'; gg.font = `900 40px ${SANS}`; gg.textAlign = 'center'; gg.fillText(Math.round(FIN - m), 64, 52); const sg = new THREE.Mesh(new THREE.PlaneGeometry(.9, .45), new THREE.MeshBasicMaterial({ map: canvasTex(c), side: THREE.DoubleSide })); sg.position.y = 1.45; g.add(sg); }
{ const f = frameAt(FIN + 8); const g = new THREE.Group(); g.position.copy(f.p).addScaledVector(f.n, W + 4); G.add(g); box(g, .35, 6, .35, MAT.dark, 0, 3, 0);
  const [c, gg] = mkCanvas(512, 300); gg.fillStyle = '#c41a1a'; gg.beginPath(); gg.ellipse(256, 150, 250, 145, 0, 0, 7); gg.fill(); gg.fillStyle = '#fff'; gg.font = `900 190px ${SANS}`; gg.textAlign = 'center'; gg.fillText('DQ', 256, 215);
  const s = new THREE.Mesh(new THREE.PlaneGeometry(4, 2.4), new THREE.MeshBasicMaterial({ map: canvasTex(c), transparent: true, side: THREE.DoubleSide })); s.position.y = 6.5; s.rotation.y = Math.atan2(-f.t.x, -f.t.z); g.add(s); }
// boost rings and logs on the road
const BOOST = [], LOGS = [];
for (let s = 140; s < FIN - 60; s += rnd(70, 120)) { if (Math.abs(s - SB) < 20) continue; const f = frameAt(s), lat = rnd(-W + 2, W - 2); const r = new THREE.Group(); r.add(new THREE.Mesh(new THREE.TorusGeometry(1.25, .1, 8, 28), new THREE.MeshBasicMaterial({ color: '#7fd3ff' })), new THREE.Mesh(new THREE.TorusGeometry(1.25, .3, 8, 28), new THREE.MeshBasicMaterial({ color: '#7fd3ff', transparent: true, opacity: .22, blending: THREE.AdditiveBlending, depthWrite: false }))); r.position.copy(f.p).addScaledVector(f.n, lat); r.position.y = 1.3; r.rotation.y = Math.atan2(-f.t.x, -f.t.z); G.add(r); BOOST.push({ s, lat, r }); }
const MLOG = new THREE.MeshLambertMaterial({ color: '#6b4a2e' }), MROCK = new THREE.MeshLambertMaterial({ color: '#7d7a72' }), MPOST = new THREE.MeshLambertMaterial({ color: '#2b2f38' }), MGLOW = new THREE.MeshBasicMaterial({ color: '#ffa733' }), GATES = [];
function placeOn(m, s, lat, y) { const f = frameAt(s); m.position.copy(f.p).addScaledVector(f.n, lat); m.position.y = y; m.rotation.y = Math.atan2(-f.t.x, -f.t.z); G.add(m); return m; }
function addLog(s, lat) { const l = new THREE.Mesh(new THREE.CylinderGeometry(.38, .42, 3.4, 12), MLOG); l.rotation.z = Math.PI / 2; placeOn(l, s, lat, .42); LOGS.push({ s, lat, l, w: 1.9, kind: 'log' }); }
function addRock(s, lat) { const r = new THREE.Mesh(new THREE.DodecahedronGeometry(.95, 0), MROCK); r.scale.set(1.25, .85, 1.1); placeOn(r, s, lat, .5); r.rotation.x = rnd(-.3, .3); r.rotation.z = rnd(-.3, .3); LOGS.push({ s, lat, l: r, w: 1.45, kind: 'rock' }); }
function addPost(s, lat) { const g = new THREE.Group(); const po = new THREE.Mesh(new THREE.CylinderGeometry(.18, .24, 2.8, 10), MPOST); po.position.y = 1.4; const cap = new THREE.Mesh(new THREE.SphereGeometry(.26, 12, 8), MGLOW); cap.position.y = 2.9; const gl = glowSprite('#ffa733', 1.6, .8); gl.position.y = 2.9; g.add(po, cap, gl); placeOn(g, s, lat, 0); LOGS.push({ s, lat, l: g, w: .62, kind: 'post', post: true }); }
function addGate(s, c) { addPost(s, c - 1.75); addPost(s, c + 1.75); const b = new THREE.Mesh(new THREE.PlaneGeometry(3.5, .16), new THREE.MeshBasicMaterial({ color: '#ffa733', transparent: true, opacity: .55, side: THREE.DoubleSide, blending: THREE.AdditiveBlending, depthWrite: false })); placeOn(b, s, c, 2.9); GATES.push({ s, lat: c, done: 0 }); }
{ let o = 190; while (o < FIN - 70) { if (Math.abs(o - SB) < 26) { o += 34; continue; } const roll = Math.random();
    if (roll < .28) addLog(o, rnd(-W + 2.5, W - 2.5));
    else if (roll < .5) { addRock(o, rnd(-W + 2, W - 2)); if (Math.random() < .5) addRock(o + 10, rnd(-W + 2, W - 2)); }
    else if (roll < .78) addGate(o, rnd(-3.2, 3.2));
    else { const sd = Math.random() < .5 ? -1 : 1; for (let k = 0; k < 3; k++) addLog(o + k * 24, sd * (k % 2 ? -1 : 1) * 2.6); o += 48; }
    o += rnd(46, 78); } }

// ---- the hover-bikes: our own design, a swept body, side pods, twin thrusters, glowing underside ----
const BG = { body: new THREE.LatheGeometry([[0, -1.0], [.14, -.96], [.25, -.55], [.3, .05], [.26, .65], [.15, 1.15], [.05, 1.5], [0, 1.6]].map(([r, y]) => new THREE.Vector2(r, y)), 20).rotateX(-Math.PI / 2),
  pod: new THREE.LatheGeometry([[0, -.6], [.09, -.55], [.14, 0], [.1, .5], [0, .7]].map(([r, y]) => new THREE.Vector2(r, y)), 12).rotateX(-Math.PI / 2), thr: new THREE.CylinderGeometry(.11, .14, .5, 10).rotateX(Math.PI / 2), flame: new THREE.ConeGeometry(.1, 1.2, 10).translate(0, .6, 0).rotateX(Math.PI / 2),
  screen: new THREE.SphereGeometry(.34, 14, 8, 0, Math.PI * 2, 0, Math.PI / 2).scale(.8, .5, 1.1), shadow: new THREE.PlaneGeometry(1.7, 3.3).rotateX(-Math.PI / 2) };
const SHADOWT = radialTex(64, [[0, 'rgba(0,0,0,.55)'], [1, 'rgba(0,0,0,0)']]);
function speeder(col, accent = '#7fd3ff') { const g = new THREE.Group(), m = new THREE.MeshPhongMaterial({ color: col, shininess: 110, specular: '#ffffff' }), dk = new THREE.MeshPhongMaterial({ color: '#25272d', shininess: 60 }), acc = new THREE.MeshBasicMaterial({ color: accent });
  const put = (geo, mat, x, y, z) => { const o = new THREE.Mesh(geo, mat); o.position.set(x, y, z); g.add(o); return o; };
  put(BG.body, m, 0, .72, 0).scale.y = .72; put(new THREE.BoxGeometry(.05, .02, 1.7), acc, 0, .99, -.15);
  for (const s of [-1, 1]) { put(BG.pod, m, s * .55, .52, .2); put(new THREE.BoxGeometry(.5, .04, .14), dk, s * .3, .58, .15); put(BG.thr, dk, s * .22, .72, .98); put(new THREE.CylinderGeometry(.025, .025, .34, 8).rotateZ(Math.PI / 2), dk, s * .27, .98, -.42).scale.x = 1; put(new THREE.SphereGeometry(.05, 8, 6), acc, s * .55, .52, -.45); }
  put(new THREE.CylinderGeometry(.022, .022, .78, 8).rotateZ(Math.PI / 2), dk, 0, .98, -.42);
  const sc = put(BG.screen, new THREE.MeshPhongMaterial({ color: '#9fd6ff', transparent: true, opacity: .18, shininess: 130 }), 0, .84, -.7); sc.renderOrder = 2;
  const flames = [], glows = []; for (const s of [-1, 1]) { const f = put(BG.flame, new THREE.MeshBasicMaterial({ color: accent, transparent: true, opacity: .6, blending: THREE.AdditiveBlending, depthWrite: false }), s * .22, .72, 1.23); flames.push(f); const gl = glowSprite(accent, 1.1, .9); gl.position.set(s * .22, .72, 1.25); g.add(gl); glows.push(gl); }
  const under = glowSprite(accent, 3.2, .55); under.position.set(0, .06, .1); g.add(under); const sh = put(BG.shadow, new THREE.MeshBasicMaterial({ map: SHADOWT, transparent: true, depthWrite: false, polygonOffset: true, polygonOffsetFactor: -4, polygonOffsetUnits: -4 }), 0, -.08, .1); sh.renderOrder = 1;
  g.userData = { flames, glows, under, acc }; return g; }
function bikeFx(g, v, boost, t) { const k = clamp(v / 30, 0, 1.3) + (boost > 0 ? .5 : 0); for (const f of g.userData.flames) { f.scale.set(1, 1, .4 + k * 1.3 + Math.sin(t * 50 + f.id) * .12); f.material.opacity = .35 + k * .35; } for (const gl of g.userData.glows) gl.scale.setScalar(.8 + k * .8 + Math.sin(t * 40) * .06); g.userData.under.material.opacity = .4 + k * .2; }
const ME = speeder('#d8dbe2', '#7fd3ff'); G.add(ME);
const RIVALS = ['cayden', 'kane', 'kaylee', 'quin'].filter(c => c !== me()).slice(0, 3).map((c, i) => { const col = ['#3aa8ff', '#9fffb0', '#ff7fc8'][i], g = speeder(col, col); const s = standee(g, c, hOf(c) * .8, 0, .2, { y: .55 }); G.add(g); return { c, g, s, d: 0, lat: [-3, 3, 0][i], tlat: [-3, 3, 0][i], v: 0, top: [23.6, 22, 22.9][i], re: rnd(0, 1), pers: ({ cayden: 'block', kane: 'draft', kaylee: 'raid', quin: 'wild' })[c] || 'wild', rt: 9, dr: 0, sling: 0, rboost: 0 }; });
// drift meter in the air in front of you
const DRM = textPlane(ME, 1.5, .3, `800 110px ${SANS}`, '#ffb040', '#1a0e00'); DRM.position.set(0, 1.85, -2.6); DRM.visible = false; DRM.material.depthTest = false; DRM.renderOrder = 16; DRM.userData.last = '';
// race state + board
const R = { ph: 'grid', t: 0, d: 0, lat: 0, latV: 0, v: 0, slow: 0, boost: 0, place: 0, count: 0, next: 0, kills: 0, zaps: 0, yawS: null, roll: 0, cn: -1, bump: 0, streak: 0, bestStreak: 0, dc: 0, dr: false, drDir: 1, dv: 0, slipK: 0, tauntT: 0, line: 0 };
const FX = makeParticles(G), _g = new THREE.Vector3(), _f = new THREE.Vector3();
const toG = p => p.clone().applyMatrix4(ME.matrix);
function sparks(p, n, col = '#ffd890') { const gp = toG(p); for (let i = 0; i < n; i++) { _g.set(rnd(-1, 1), rnd(-.2, 1), rnd(-1, 1)).multiplyScalar(rnd(1.5, 5)); FX.sparks.emit(gp, _g, rnd(.25, .6), rnd(.12, .3), col, { drag: 1.5, g: 5 }); } }
// the countdown in the air in front of you
const CNT = textPlane(ME, 1.6, .7, `900 220px ${SANS}`, '#ffd54a', '#201000'); CNT.position.set(0, 2.2, -2.8); CNT.visible = false; CNT.material.depthTest = false; CNT.renderOrder = 16;
// ---- raider drones: they swoop in, latch on in front of you and drag you back until you cut them down ----
const DR = [], FUSE = 4.5, SWING = 1.4; // seconds before a drone zaps you; how fast the blade must move (m/s) to count
const gunmetal = new THREE.MeshPhongMaterial({ color: '#3a3346', shininess: 90, emissive: '#15101f' }), armour = new THREE.MeshPhongMaterial({ color: '#a8471c', shininess: 90, emissive: '#2a0f05' });
const DGEO = { body: new THREE.SphereGeometry(.16, 18, 14), eye: new THREE.SphereGeometry(.065, 12, 10), ring: new THREE.TorusGeometry(.23, .018, 8, 28), spike: new THREE.ConeGeometry(.035, .14, 6), hit: new THREE.BoxGeometry(.46, .46, .46) };
const tetherGeo = new THREE.CylinderGeometry(.008, .008, 1, 6).translate(0, .5, 0).rotateX(Math.PI / 2), UPD = new THREE.Vector3(0, 1, 0);
const booms = Array.from({ length: 6 }, () => { const m = new THREE.Mesh(new THREE.SphereGeometry(.2, 12, 10), new THREE.MeshBasicMaterial({ color: '#ffb340', transparent: true, opacity: 0, blending: THREE.AdditiveBlending, depthWrite: false })); m.visible = false; ME.add(m); return { m, t: 1 }; }); let boomI = 0;
function boom(p, size) { const b = booms[boomI++ % booms.length]; b.t = 0; b.s = size; b.m.position.copy(p); b.m.visible = true; sparks(p, Math.round(8 + size * 6), size > 1.5 ? '#ffb340' : '#ffe8a0'); }
function drone(big) { const g = new THREE.Group(), body = new THREE.Mesh(DGEO.body, big ? armour : gunmetal); g.add(body);
  const eye = new THREE.Mesh(DGEO.eye, new THREE.MeshBasicMaterial({ color: '#ff3355' })); eye.position.z = .13; g.add(eye);
  const ring = new THREE.Mesh(DGEO.ring, new THREE.MeshBasicMaterial({ color: big ? '#ffb340' : '#8dff5a' })); ring.rotation.x = 1.25; g.add(ring);
  for (let i = 0; i < 4; i++) { const a = i / 4 * Math.PI * 2 + .78, k = new THREE.Mesh(DGEO.spike, big ? armour : gunmetal); k.position.set(Math.cos(a) * .19, Math.sin(a) * .19, 0); k.rotation.z = a - Math.PI / 2; g.add(k); }
  const hb = new THREE.Mesh(DGEO.hit, new THREE.MeshBasicMaterial({ visible: false })); hb.userData.invisiblePick = true; g.add(hb);
  if (big) g.scale.setScalar(1.3); ME.add(g);
  const tether = new THREE.Mesh(tetherGeo, new THREE.MeshBasicMaterial({ color: '#ff3355', transparent: true, opacity: .55 })); tether.visible = false; ME.add(tether);
  return { g, eye, ring, hb, tether, big }; }
const headME = new THREE.Vector3();
function spawn(side) { const big = R.t > 8 && Math.random() < .3; ME.worldToLocal(camera.getWorldPosition(headME));
  if (renderer.xr.isPresenting) ME.worldToLocal(renderer.xr.getCamera().getWorldPosition(headME));
  const d = Object.assign(drone(big), { hp: big ? 2 : 1, t: 0, cool: 0, ph: rnd(0, 7), r: big ? .25 : .19, fuse: FUSE + (big ? 1 : 0),
    home: new THREE.Vector3(headME.x + side * rnd(.25, .65), headME.y - rnd(.15, .55), headME.z - rnd(.85, 1.05)), from: new THREE.Vector3(side * rnd(5, 11), headME.y + rnd(.5, 2.5), -28) });
  d.g.position.copy(d.from); d.hb.userData.click = () => { if (!renderer.xr.isPresenting) strike(d, null); }; PICK.push(d.hb); DR.push(d); sfx('whoosh');
  if (!R.warned) { R.warned = true; say('sp_cayden_saber', 'Cayden', 'Raiders! Get your saber out and cut them down!', { now: true }); } }
function drop(d) { ME.remove(d.g); ME.remove(d.tether); const i = PICK.indexOf(d.hb); if (i >= 0) PICK.splice(i, 1); const k = DR.indexOf(d); if (k >= 0) DR.splice(k, 1); }
function clearDrones() { for (const d of DR.slice()) drop(d); }
function strike(d, H) { if (d.cool > 0 || d.t < .7 || !DR.includes(d)) return; d.cool = .4; d.hp--; sfx('knock'); if (H) pulse(H, 1, 90);
  if (d.hp > 0) { boom(d.g.position, .8); d.home.x += rnd(-.18, .18); d.home.y += rnd(-.1, .1); return; }
  boom(d.g.position, 2.2); sfx('ding'); R.kills++; addChips(15); if (Math.random() < .3 && me() !== 'kane') say('sp_kane_got', 'Kane', 'You got one!', { ifQuiet: true }); drop(d); UI.dirty = true; }
const latched = () => DR.filter(d => d.t > 1.4).length;
const _dw = new THREE.Vector3(), _nose = new THREE.Vector3(0, .85, -1.0);
// the blade as seen from the speeder, so racing at full speed doesn't count as swinging
const bladeB = new THREE.Vector3(), bladeT = new THREE.Vector3(), lastTip = new THREE.Vector3(); let swing = 0;
function holdBlade(dt) { bladeB.copy(SABER.base); bladeT.copy(SABER.tip); ME.worldToLocal(bladeB); ME.worldToLocal(bladeT); swing = lastTip.distanceTo(bladeT) / Math.max(dt, .001); lastTip.copy(bladeT); }
function droneTick(dt, t) {
  if (R.ph === 'race' && R.d < FIN - 110) { R.next -= dt; if (R.next <= 0 && DR.length < 2) { const side = Math.random() < .5 ? -1 : 1; spawn(side); if (R.t > 14 && Math.random() < .3) spawn(-side); R.next = rnd(3.4, 5); } }
  for (const d of DR.slice()) { d.t += dt; d.cool = Math.max(0, d.cool - dt);
    const u = Math.min(1, d.t / 1.4), e = 1 - (1 - u) * (1 - u);
    d.g.position.lerpVectors(d.from, d.home, e); d.g.position.x += Math.sin(d.t * 2.1 + d.ph) * .11 * u; d.g.position.y += Math.sin(d.t * 3.3 + d.ph) * .06 * u;
    d.ring.rotation.z += dt * 9;
    const left = d.fuse - (d.t - 1.4), warn = left < 1.5; d.eye.scale.setScalar(warn ? 1.2 + Math.abs(Math.sin(t * 14)) * .7 : 1);
    d.tether.visible = u >= 1; if (u >= 1) { d.tether.position.copy(_nose); d.tether.scale.set(1, 1, d.g.position.distanceTo(_nose)); d.tether.lookAt(d.g.getWorldPosition(_dw)); }
    if (SABER.on && swing > SWING && swing < 40 && segDist(bladeB, bladeT, d.g.position, d.g.position)[0] < d.r + .04) strike(d, SABER.H);
    if (DR.includes(d) && left <= 0) { boom(d.g.position, 1.6); drop(d); R.slow = 1.4; R.zaps++; R.bump = .6; sfx('slap'); pulseAll(1, 300); toast('Zapped! Swing harder next time', 2); if (me() !== 'cayden') say('sp_cayden_slow', 'Cayden', 'Ha! That one got you!', { ifQuiet: true }); UI.dirty = true; } }
  for (const b of booms) { if (!b.m.visible) continue; b.t += dt / .4; if (b.t >= 1) { b.m.visible = false; continue; } b.m.scale.setScalar(b.s * (.3 + b.t)); b.m.material.opacity = 1 - b.t; } }

// ---- drift: hold SHIFT (or a grip) while steering to slide; a long slide charges a turbo that fires when you let go ----
function endDrift(cash) { if (!R.dr) return; R.dr = false; const c = R.dc; R.dc = 0; if (cash && c >= .22) { const lv = c < .5 ? 1 : c < .85 ? 2 : 3; R.boost = Math.max(R.boost, .7 + c * 2.0); whoosh(); pulseAll(.4 + lv * .2, 160); toast(['', 'MINI TURBO!', 'SUPER TURBO!', 'ULTRA TURBO!'][lv], 1.3); } else if (!cash && c > .1) toast('Drift lost!', 1); }
function bumpStreak(n) { const b = R.streak; R.streak += n; R.bestStreak = Math.max(R.bestStreak, R.streak); if (Math.floor(R.streak / 5) > Math.floor(b / 5)) { addChips(5); toast(`CLEAN RUN x${R.streak}! +5 chips`, 1.6); } }
const nm = c => ({ cayden: 'Cayden', kane: 'Kane', kaylee: 'Kaylee', quin: 'Quin' })[c] || c;
const LINES = { cayden: { pass: ['Eat my dust!', 'See ya, slowpoke!'], lost: ['No way!', 'Hey, come back here!'] }, kane: { pass: ['Too slow!', 'Catch me if you can!'], lost: ['Whoa, nice move!', 'Next lap, mate!'] }, kaylee: { pass: ['Bye bye!', 'Try to keep up!'], lost: ['Ugh! Not fair!', 'I will get you back!'] }, quin: { pass: ['Zoom!', 'Coming through!'], lost: ['Hey!', 'Wow, you are quick!'] } };
const statusMsg = () => { const n = Math.floor(R.dc * 6); const bar = '●'.repeat(n) + '○'.repeat(6 - n); return (R.dr ? 'DRIFT ' + bar + '  ' : '') + (R.streak >= 2 ? 'Clean streak x' + R.streak + '  ' : '') + (R.slipK > .5 ? 'Slipstream! ' : '') || (renderer.xr.isPresenting ? 'Hold a grip in a corner to drift. Cut the drones!' : 'Hold SHIFT in a corner to drift. Swipe the drones!'); };
const board = makeBoard(ME, 0, 1.55, -1.3, 0, 'SPEEDER RACE', () => ({ right: R.ph === 'race' ? `${(R.v * 3.6).toFixed(0)} km/h` : 'Best: ' + (VRS.raceBest ? VRS.raceBest.toFixed(1) + 's' : '—'), sub: R.ph === 'race' ? `Time ${R.t.toFixed(1)}s · ${(Math.max(0, FIN - R.d)).toFixed(0)} m · ${R.kills} drones cut` : 'Race to the DQ sign!', subR: R.ph === 'race' ? `Place ${place()}/4` : '',
  msg: R.ph === 'race' && !latched() ? statusMsg() : latched() ? 'SWING! A drone is slowing you down!' : renderer.xr.isPresenting ? 'Left stick steers, grip drifts. Cut the raider drones. Blue rings boost. Dodge logs and rocks!' : 'A/D steer, hold SHIFT in a corner to drift. Swipe the drones. Blue rings boost. Dodge logs and rocks!' }));
BOARDS.push(board); const bm = ME.children[ME.children.length - 1]; bm.scale.setScalar(.5);
railButton(ME, .3, -.35, 1.05, -.75, btnText(() => R.ph === 'race' ? 'GO!' : 'RACE', 'start'), () => start(), .8);
railButton(ME, .24, .35, 1.05, -.75, btnText('EXIT', 'to casino'), () => goStation('back_speeder'), .8);
function place() { return 1 + RIVALS.filter(r => r.d > R.d).length; }
function start() { if (R.ph === 'race' || R.ph === 'count') return; Object.assign(R, { ph: 'count', count: 3.2, t: 0, d: 0, lat: 0, latV: 0, v: 0, slow: 0, boost: 0, next: 3, kills: 0, zaps: 0, warned: false, cn: -1, bump: 0, streak: 0, bestStreak: 0, dc: 0, dr: false, drDir: 1, dv: 0, slipK: 0, tauntT: 4, slipTold: false, line: 0 }); LOGS.forEach(l => { l.hit = 0; l.pass = 0; }); GATES.forEach(g => g.done = 0); BOOST.forEach(b => b.hit = 0); RIVALS.forEach(r => { r.sling = 0; r.rboost = 0; r.dr = 0; r.rt = rnd(7, 11); r.was = undefined; r.block = 0; r.ring = null; }); clearDrones(); setSaber(true); saberColor('#3aff6a'); RIVALS.forEach(r => { r.d = 0; r.v = 0; r.lat = r.tlat = r.lat; }); say('race_go', 'Cayden', 'Three, two, one, go!', { now: true }); BTNS.forEach(redraw); }
function finish() { R.ph = 'done'; clearDrones(); setSaber(false); const won = place() === 1; if (won) { addBest(); say('race_win', 'Cayden', 'No way! You beat me!', { now: true }); confetti(ME.localToWorld(new THREE.Vector3(0, 2, -2)), 150); pulseAll(.9, 300); }
  else say('race_lose', 'Cayden', "Ha! I win! Ice cream's on you!", { now: true }); toast(`Finished ${['1st', '2nd', '3rd', '4th'][place() - 1]} in ${R.t.toFixed(1)}s · ${R.kills} drones cut · best streak x${R.bestStreak}`, 6); UI.dirty = true; BTNS.forEach(redraw); }
function addBest() { if (!VRS.raceBest || R.t < VRS.raceBest) { VRS.raceBest = R.t; saveVR(); } }
const keys = {}; addEventListener('keydown', e => { if (RIG.area === 'speeder') { keys[e.code] = true; if (e.code === 'Space' || e.code === 'Enter') { e.preventDefault(); start(); } } }); addEventListener('keyup', e => keys[e.code] = false);
BUTTONS.push(k => { if (RIG.area === 'speeder' && k === 'a') start(); });

// ---- sound: a two-voice engine that climbs with speed, wind that rises, countdown beeps, a boost whoosh ----
let nbuf = null; const noiseBuf = () => { if (!nbuf) { nbuf = AC.createBuffer(1, AC.sampleRate * 2, AC.sampleRate); const a = nbuf.getChannelData(0); for (let i = 0; i < a.length; i++) a[i] = Math.random() * 2 - 1; } return nbuf; };
let engine = null;
function engineOn(on) { try { audio(); if (on && !engine) { const o = AC.createOscillator(), o2 = AC.createOscillator(), g = AC.createGain(), f = AC.createBiquadFilter(), ns = AC.createBufferSource(), nf = AC.createBiquadFilter(), ng = AC.createGain(); o.type = o2.type = 'sawtooth'; f.type = 'lowpass'; f.frequency.value = 500; g.gain.value = .03; ns.buffer = noiseBuf(); ns.loop = true; nf.type = 'bandpass'; nf.frequency.value = 900; nf.Q.value = .6; ng.gain.value = 0;
      o.connect(f); o2.connect(f); f.connect(g); g.connect(AC.destination); ns.connect(nf); nf.connect(ng); ng.connect(AC.destination); o.start(); o2.start(); ns.start(); engine = { o, o2, g, f, ns, ng, nf }; }
    else if (!on && engine) { for (const n of [engine.o, engine.o2, engine.ns]) { try { n.stop(); } catch (e) {} } engine = null; } } catch (e) {} }
function beep(f, d = .14, g = .08) { if (!audio()) return; const t = AC.currentTime, o = AC.createOscillator(), v = AC.createGain(); o.type = 'square'; o.frequency.value = f; v.gain.setValueAtTime(g, t); v.gain.exponentialRampToValueAtTime(.001, t + d); o.connect(v); v.connect(AC.destination); o.start(t); o.stop(t + d + .02); }
function whoosh() { if (!audio()) return; const t = AC.currentTime, s = AC.createBufferSource(), f = AC.createBiquadFilter(), g = AC.createGain(); s.buffer = noiseBuf(); f.type = 'bandpass'; f.Q.value = 1.2; f.frequency.setValueAtTime(300, t); f.frequency.exponentialRampToValueAtTime(2800, t + .5); g.gain.setValueAtTime(.001, t); g.gain.linearRampToValueAtTime(.22, t + .15); g.gain.exponentialRampToValueAtTime(.001, t + .7); s.connect(f); f.connect(g); g.connect(AC.destination); s.start(t); s.stop(t + .75); }

// ---- wind streaks: they stretch with speed, and are what makes it feel fast ----
const NS = Math.round(140 * KQ + 40), SP = new Float32Array(NS * 6), SZ = []; const sGeo = new THREE.BufferGeometry(); sGeo.setAttribute('position', new THREE.BufferAttribute(SP, 3));
const streaks = new THREE.LineSegments(sGeo, new THREE.LineBasicMaterial({ color: '#ffffff', transparent: true, opacity: .3, depthWrite: false })); streaks.frustumCulled = false; streaks.visible = false; ME.add(streaks);
const respawnStreak = (s, far) => { const side = Math.random() < .5 ? -1 : 1; s.x = side * (1.3 + Math.random() * 5.5); s.y = rnd(.15, 4.2); s.z = far ? rnd(-48, -2) : rnd(-50, -40); };
for (let i = 0; i < NS; i++) { const s = {}; respawnStreak(s, true); SZ.push(s); }
let far0 = 0, fov0 = 0;
onFrame((dt, t) => {
  if (RIG.area !== 'speeder') { if (engine) engineOn(false); return; }
  // steering input
  let driftIn = !!(keys.ShiftLeft || keys.ShiftRight), steer = 0; if (keys.KeyA || keys.ArrowLeft) steer -= 1; if (keys.KeyD || keys.ArrowRight) steer += 1;
  if (renderer.xr.isPresenting) { let L = null, Rh = null; for (const H of HANDS) { if (!H.src) continue; const gp = H.src.gamepad; if (gp && gp.axes && Math.abs(gp.axes[2] || 0) > .15) steer += gp.axes[2]; if (gp && gp.buttons && gp.buttons[1] && gp.buttons[1].pressed) driftIn = true; if (H.src.handedness === 'left') L = handPos(H); else Rh = handPos(H); }
    if (L && Rh && !DR.length && HANDS.every(H => !H.src || H.isHand)) { const tilt = (Rh.y - L.y) / Math.max(.2, Math.hypot(Rh.x - L.x, Rh.z - L.z)); if (Math.abs(tilt) > .12) steer += clamp(-tilt * 1.6, -1, 1); } }
  steer = clamp(steer, -1, 1);
  if (R.ph === 'count') { R.count -= dt; const n = Math.ceil(R.count - .2); if (n !== R.cn) { R.cn = n; if (n > 0) { CNT.userData.draw(String(n)); CNT.visible = true; beep(520, .16); } } if (R.count <= 0) { R.ph = 'race'; CNT.userData.draw('GO!'); CNT.visible = true; R.goT = 1; beep(1040, .5, .1); sfx('big'); engineOn(true); } }
  if (R.goT > 0) { R.goT -= dt; if (R.goT <= 0) CNT.visible = false; }
  if (R.ph === 'race') { R.t += dt; R.tauntT = Math.max(0, R.tauntT - dt); R.slow = Math.max(0, R.slow - dt); R.boost = Math.max(0, R.boost - dt); const drag = latched();
    // racing line: the inside lane of a bend is faster; the outside is slower
    const fa = frameAt(R.d + 6), fb = frameAt(R.d + 36), tb = fb.t.clone().sub(fa.t), bend = clamp(tb.length() * 4, 0, 1), inside = clamp(Math.sign(tb.dot(fa.n)) * R.lat / 4.5, -1, 1), line = bend * Math.max(0, inside); R.line = line;
    // slipstream: tuck in behind a rival
    let slip = false; for (const r of RIVALS) { const gp = r.d - R.d; if (gp > 2.5 && gp < 13 && Math.abs(r.lat - R.lat) < 1.8) slip = true; } R.slipK += ((slip ? 1 : 0) - R.slipK) * Math.min(1, dt * 3); if (R.slipK > .85 && !R.slipTold) { R.slipTold = true; toast('Slipstream! Tuck in behind a rival', 2); }
    const bonus = 2.5 * line - 1.2 * bend * Math.max(0, -inside) + 3.2 * R.slipK + Math.min(2, R.streak * .25);
    const want = driftIn && R.v > 12 && R.slow <= 0 && !drag && (R.dr || Math.abs(steer) > .25);
    if (want && !R.dr) { R.dr = true; R.drDir = Math.sign(steer); R.dc = 0; sfx('whoosh'); }
    if (R.dr && !want) endDrift(true);
    if (R.dr) R.dc = Math.min(1, R.dc + dt * (.2 + .45 * bend + .15 * Math.min(1, Math.abs(steer))) * (1 + .6 * line) * (1 + .1 * Math.min(R.streak, 8)));
    R.dv += ((R.dr ? 1 : 0) - R.dv) * Math.min(1, dt * 8);
    const top = (R.slow > 0 ? 10 : drag ? 20 - (drag - 1) * 4 : R.boost > 0 ? 36 : 27) * (R.dr ? .95 : 1) + (R.slow > 0 ? 0 : bonus); R.v += (top - R.v) * dt * (R.slow > 0 ? 3 : 1.5);
    R.d += R.v * dt; R.latV += (steer * (R.dr ? 8 : 9) - R.latV) * Math.min(1, dt * 5); R.lat += R.latV * dt; if (R.lat < -W + 1 || R.lat > W - 1) { R.lat = clamp(R.lat, -W + 1, W - 1); R.latV *= .3; if (R.dr) R.dc = Math.max(0, R.dc - dt * 1.2); }
    for (const b of BOOST) if (!b.hit && Math.abs(b.s - R.d) < 1.4 && Math.abs(b.lat - R.lat) < 1.5) { b.hit = 1; R.boost = 2; sfx('ding'); whoosh(); pulseAll(.5, 120); setTimeout(() => b.hit = 0, 4000); }
    for (const l of LOGS) { const dz = l.s - R.d; if (!l.hit && Math.abs(dz) < 1 && Math.abs(l.lat - R.lat) < (l.w || 1.9)) { l.hit = 1; l.pass = 1; R.slow = l.post ? .9 : 1.2; R.bump = .7; R.streak = 0; endDrift(false); sfx('knock'); pulseAll(1, 200); setTimeout(() => l.hit = 0, 4000); }
      else if (!l.pass && !l.post && dz < -1.3) { l.pass = 1; if (!l.hit) { bumpStreak(1); const edge = Math.abs(l.lat - R.lat) - (l.w || 1.9); if (edge < 1.1) { toast('NEAR MISS!', .9); sfx('ding'); if (R.dr) R.dc = Math.min(1, R.dc + .12); } } } }
    for (const g of GATES) if (!g.done && g.s - R.d < .6) { g.done = 1; if (Math.abs(R.lat - g.lat) < 1.15) { bumpStreak(2); R.boost = Math.max(R.boost, .6); sfx('ding'); toast('GATE! Streak x' + R.streak, 1); } }
    RIVALS.forEach(r => { const gap = R.d - r.d, rb = gap > 60 ? 1.08 : gap < -40 ? .95 : 1, ahead = r.d > R.d; r.sling = Math.max(0, r.sling - dt); r.rboost = Math.max(0, r.rboost - dt); r.v += (r.top * rb + (r.sling > 0 ? 8 : 0) + (r.rboost > 0 ? 5 : 0) + Math.sin(t * .3 + r.top) * 1.2 - r.v) * dt * .5; r.d += r.v * dt;
      r.re -= dt; if (r.re <= 0) { r.re = rnd(.4, .9); let lane = r.tlat; for (const l of LOGS) if (!l.post && l.s > r.d && l.s < r.d + 32 && Math.abs(l.lat - lane) < l.w + .6) lane = l.lat > 0 ? l.lat - (l.w + 1.5) : l.lat + (l.w + 1.5); const gt = GATES.find(g => g.s > r.d && g.s < r.d + 34); if (gt) lane = gt.lat + rnd(-.4, .4); if (Math.random() < .25) lane += rnd(-1.5, 1.5); r.tlat = clamp(lane, -W + 1.5, W - 1.5); }
      // personalities: Cayden blocks, Kane slipstreams then slingshots, Kaylee sends raider drones, the rest chase boost rings
      r.block = 0;
      if (r.pers === 'block' && ahead && r.d - R.d < 18 && !LOGS.some(l => !l.post && l.s > r.d && l.s < r.d + 22 && Math.abs(l.lat - R.lat) < 2.6)) { r.tlat = clamp(R.lat + Math.sin(t * 2.2) * .5, -W + 1.5, W - 1.5); r.block = 1; }
      else if (r.pers === 'draft') { const back = R.d - r.d; if (back > 3 && back < 16 && Math.abs(R.lat - r.lat) < 3) { r.dr += dt; r.tlat = clamp(R.lat, -W + 1.5, W - 1.5); if (r.dr > 2 && r.sling <= 0) { r.sling = 1.6; r.dr = 0; r.tlat = clamp(r.lat + (R.lat > 0 ? -3 : 3), -W + 1.5, W - 1.5); toast(nm(r.c) + ': "Slingshot!"', 1.4); sfx('whoosh'); } } else r.dr = Math.max(0, r.dr - dt * 2); }
      else if (r.pers === 'raid') { r.rt -= dt; if (r.rt <= 0 && Math.abs(r.d - R.d) < 40 && DR.length < 2 && R.d < FIN - 120) { spawn(Math.random() < .5 ? -1 : 1); r.rt = rnd(9, 13); toast(nm(r.c) + ': "Raiders, get him!"', 1.8); } }
      else if (r.pers === 'wild') { const b = BOOST.find(b => b.s > r.d && b.s < r.d + 45); if (b) { r.tlat = b.lat; if (Math.abs(b.s - r.d) < 1.6 && r.ring !== b) { r.ring = b; r.rboost = 1.6; } } }
      r.lat += (r.tlat - r.lat) * Math.min(1, dt * (r.block ? 3.2 : 1.6));
      // bikes can bump
      if (Math.abs(r.d - R.d) < 1.8 && Math.abs(r.lat - R.lat) < 1.25) { const sg = Math.sign(R.lat - r.lat) || (Math.random() < .5 ? 1 : -1); R.latV += sg * 6; r.lat -= sg * .5; R.v *= 1 - dt * 1.2; R.bump = Math.max(R.bump, .35); if (R.dr) R.dc *= .5; if (!r.bk || t - r.bk > .7) { r.bk = t; sfx('knock'); pulseAll(.6, 120); } }
      if (r.was !== undefined && r.was !== ahead && R.tauntT <= 0) { R.tauntT = 5; const Ln = LINES[r.c] || LINES.quin; toast(nm(r.c) + ': "' + pick(ahead ? Ln.pass : Ln.lost) + '"', 2); } r.was = ahead; });
    if (Math.floor(R.t * 2) !== Math.floor((R.t - dt) * 2)) UI.dirty = true;
    if (R.d >= FIN) finish(); }
  else if (R.ph === 'done' || R.ph === 'grid') { R.v *= 1 - dt; R.latV *= 1 - dt * 3; if (R.ph === 'done') { R.d = Math.min(LEN - 5, R.d + R.v * dt); for (const r of RIVALS) { r.d = Math.min(LEN - 8, r.d + r.v * dt); r.v *= 1 - dt * .8; } } engineOn(false); }
  if (renderer.xr.isPresenting && R.ph === 'race') for (const H of HANDS) { H.line.visible = false; H.dot.visible = false; }
  if (engine) { const k = clamp(R.v / 30, 0, 1.3); engine.o.frequency.value = 48 + R.v * 3.6 + (R.boost > 0 ? 30 : 0); engine.o2.frequency.value = engine.o.frequency.value * 1.01 + 1.5; engine.f.frequency.value = 320 + R.v * 26; engine.g.gain.value = .03 + k * .02; engine.ng.gain.value = k * .09 + (R.boost > 0 ? .06 : 0); engine.nf.frequency.value = 600 + R.v * 45; }
  // place everything: the world tracks the road, you lean into your steering and bump over logs
  R.bump = Math.max(0, R.bump - dt * 2.2); const f = frameAt(R.d), yaw = Math.atan2(-f.t.x, -f.t.z), p = f.p.clone().addScaledVector(f.n, R.lat);
  if (R.yawS === null) R.yawS = yaw; let dy = yaw - R.yawS; dy = Math.atan2(Math.sin(dy), Math.cos(dy)); R.yawS += dy * Math.min(1, dt * 7);
  R.roll += (-clamp(R.latV / 9, -1, 1) * .2 - R.roll) * Math.min(1, dt * 6);
  const rough = R.ph === 'race' ? clamp(R.v / 30, 0, 1) : 0, bob = Math.sin(t * 9) * .012 * rough + Math.sin(t * 23) * .006 * rough + Math.sin(t * 30) * R.bump * .04, yawF = R.yawS - R.latV * .02 - R.drDir * .42 * R.dv;
  if (SABER.on) { ME.updateMatrixWorld(true); holdBlade(dt); }
  ME.position.copy(p); ME.rotation.y = yawF; ME.rotation.z = R.roll; ME.position.y = .2 + bob + Math.sin(t * 2) * .01; RIG.y = .25 + bob * 1.4; setRig(AX + p.x, AZ + p.z, yawF);
  ME.updateMatrixWorld(true); if (SABER.on) carrySaber(ME.localToWorld(_dw.copy(bladeB)), ME.localToWorld(bladeT.clone())); droneTick(dt, t);
  if (R.ph === 'race' && R.dr) { ME.updateMatrixWorld(); const col = R.dc < .34 ? '#ffd54a' : R.dc < .7 ? '#ff8a2a' : '#5ac8ff'; for (const sd of [-.3, .3]) { _g.set(sd, .12, 1.0).applyMatrix4(ME.matrixWorld); G.worldToLocal(_g); _f.set(rnd(-1, 1) * 2, rnd(.6, 2.2), 2 + rnd(0, 2)).applyQuaternion(ME.quaternion); FX.sparks.emit(_g, _f, rnd(.2, .4), rnd(.06, .12), col, { drag: 1.5, g: 5 }); } }
  { const n6 = Math.floor(R.dc * 6), dtxt = R.ph === 'race' ? (R.dr ? 'DRIFT ' + '●'.repeat(n6) + '○'.repeat(6 - n6) : R.streak >= 3 ? 'CLEAN x' + R.streak : '') : ''; if (dtxt !== DRM.userData.last) { DRM.userData.last = dtxt; if (dtxt) DRM.userData.draw(dtxt); DRM.visible = !!dtxt; } const sig = R.streak * 10 + n6 + (R.dr ? 100 : 0) + (R.slipK > .5 ? 1000 : 0); if (sig !== R._sig) { R._sig = sig; UI.dirty = true; } }
  bikeFx(ME, R.v, R.boost, t);
  RIVALS.forEach((r, i) => { const fr = frameAt(r.d); r.g.position.copy(fr.p).addScaledVector(fr.n, r.lat + (R.ph === 'race' ? Math.sin(t * .7 + i) * .4 : 0)); r.g.position.y = .2 + Math.sin(t * 5 + i) * .03; r.g.rotation.y = Math.atan2(-fr.t.x, -fr.t.z) - (r.tlat - r.lat) * .05; r.g.rotation.z = (r.tlat - r.lat) * -.05; bikeFx(r.g, r.v, 0, t + i);
    if (R.ph === 'race' && Math.random() < .5) { _f.set(0, .1, 1.1).applyMatrix4(r.g.matrixWorld); } });
  // dust kicked up behind every bike: it stays where it was thrown, so you can see how fast you are going
  const dust = (g, v) => { if (v < 4) return; g.updateMatrixWorld(); for (const s of [-.22, .22]) { _g.set(s, .12, 1.1).applyMatrix4(g.matrixWorld); G.worldToLocal(_g); _f.set(rnd(-1, 1) * 1.2, rnd(.4, 1.4), 2 + v * .12 + rnd(0, 1)).applyQuaternion(g.quaternion); FX.smoke.emit(_g, _f, rnd(.7, 1.2), .35, '#9a8a70', { grow: 1.5, drag: 1.2 }); if (v > 22 && Math.random() < .4) FX.sparks.emit(_g, _f, .3, .12, R.boost > 0 ? '#7fd3ff' : '#ffd890', { drag: 1.5 }); } };
  if (R.ph === 'race') { dust(ME, R.v); RIVALS.forEach(r => { if (Math.random() < .6) dust(r.g, r.v * .7); }); } FX.sparks.update(dt); FX.smoke.update(dt);
  // wind streaks stretch with speed and keep clear of your head
  const sv = R.ph === 'race' ? R.v : 0; streaks.visible = sv > 7; if (streaks.visible) { streaks.material.opacity = .2 + clamp(sv / 36, 0, 1) * .22 + (R.boost > 0 ? .15 : 0); const len = sv * (.03 + (R.boost > 0 ? .02 : 0));
    for (let i = 0; i < NS; i++) { const s = SZ[i]; s.z += sv * dt; if (s.z > 3) respawnStreak(s, false); SP[i * 6] = s.x; SP[i * 6 + 1] = s.y; SP[i * 6 + 2] = s.z; SP[i * 6 + 3] = s.x; SP[i * 6 + 4] = s.y; SP[i * 6 + 5] = s.z - len; } sGeo.attributes.position.needsUpdate = true; }
  // flat screen: the view widens as you speed up
  if (!renderer.xr.isPresenting) { const tf = fov0 + (R.ph === 'race' ? clamp(R.v - 16, 0, 20) * .55 + (R.boost > 0 ? 4 : 0) : 0); if (Math.abs(camera.fov - tf) > .05) { camera.fov += (tf - camera.fov) * Math.min(1, dt * 3); camera.updateProjectionMatrix(); } }
  sky.position.set(p.x, 0, p.z);
});
A.onEnter = () => { RIG.lock = true; clearDrones(); R.ph = 'grid'; R.d = 0; R.lat = 0; R.latV = 0; R.v = 0; R.yawS = null; R.roll = 0; CNT.visible = false; RIVALS.forEach(r => { r.d = 0; r.v = 0; r.lat = r.tlat = [-3, 3, 0][RIVALS.indexOf(r)]; }); if (camera.far < 700) { far0 = camera.far; camera.far = 700; } fov0 = camera.fov; camera.updateProjectionMatrix(); say('s_cayden_ride', 'Cayden', 'Speeders, let\'s ride!', { ifQuiet: true }); };
A.onExit = () => { RIG.y = 0; engineOn(false); clearDrones(); setSaber(false); R.ph = 'grid'; CNT.visible = false; if (far0) { camera.far = far0; far0 = 0; } if (fov0) camera.fov = fov0; camera.updateProjectionMatrix(); };
st.desk = [new THREE.Vector3(0, 1.8, .5), new THREE.Vector3(0, 1.25, -3)];
if (/debug/.test(location.search)) window.DBG = Object.assign(window.DBG || {}, { SP: { R, LOGS, GATES, endDrift, DR, start, spawn, strike, latched, FIN, rivals: RIVALS, SABER, ME, camera, swing: () => swing } });
