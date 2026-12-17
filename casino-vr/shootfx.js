// Effects for the shoot-up game: blaster bolts, sparks, smoke, scorch marks, light flashes and spatial sound. Everything is pooled (no allocation in the loop).
import { THREE, audio, AC, camera, renderer, isQuiet } from './core.js';
import { renderShot } from './blastersfx.js';

const V = new THREE.Vector3(), V2 = new THREE.Vector3(), Q = new THREE.Quaternion(), M = new THREE.Matrix4(), UP = new THREE.Vector3(0, 1, 0), FWD = new THREE.Vector3(0, 0, -1);
export const COL = { player: 0x58ff8a, han: 0x62b4ff, enemy: 0xff3b2e, sith: 0xff1a1a };

// ---------------- bolts: instanced tapered tracers with a soft glow, one pair of draw calls per colour ----------------
const NB = 40;
export function makeBolts(parent) {
  // rotated so the head is at -z and the tail at +z; both taper toward the tail, and the glow also fades out there
  const core = new THREE.CylinderGeometry(.002, .01, 1, 6, 1, true).rotateX(Math.PI / 2), glow = new THREE.CylinderGeometry(.008, .038, 1, 8, 4, true).rotateX(Math.PI / 2);
  const P = glow.attributes.position, shade = new Float32Array(P.count * 3); for (let i = 0; i < P.count; i++) shade.fill(Math.pow(Math.max(0, .5 - P.getZ(i)), 1.4), i * 3, i * 3 + 3); glow.setAttribute('color', new THREE.BufferAttribute(shade, 3));
  const sets = {}; const all = []; const WID = { enemy: 1.5, sith: 1.5 };
  for (const k in COL) { const c = new THREE.InstancedMesh(core, new THREE.MeshBasicMaterial({ color: new THREE.Color(COL[k]).lerp(new THREE.Color(0xffffff), .7), fog: false }), NB), g = new THREE.InstancedMesh(glow, new THREE.MeshBasicMaterial({ color: COL[k], vertexColors: true, transparent: true, opacity: .8, blending: THREE.AdditiveBlending, depthWrite: false, fog: false }), NB);
    c.frustumCulled = g.frustumCulled = false; c.count = g.count = 0; parent.add(c, g); sets[k] = { c, g, list: [], w: WID[k] || 1 }; }
  const api = {
    list: all,
    fire(kind, from, dir, speed, dmg, opt = {}) { const s = sets[kind] || sets.enemy; if (s.list.length >= NB) return null; const b = { kind, p: from.clone(), d: dir.clone().normalize(), v: speed, dmg, life: opt.life || 2.2, len: opt.len || .9, owner: opt.owner || null, set: s, dead: false, deflectable: opt.deflectable !== false }; s.list.push(b); all.push(b); return b; },
    kill(b) { b.dead = true; },
    update(dt) { for (const k in sets) { const s = sets[k]; for (let i = s.list.length - 1; i >= 0; i--) { const b = s.list[i]; b.life -= dt; if (b.life <= 0) b.dead = true; if (b.dead) { s.list.splice(i, 1); const j = all.indexOf(b); if (j >= 0) all.splice(j, 1); } }
        let n = 0; for (const b of s.list) { Q.setFromUnitVectors(FWD, b.d); V.copy(b.p).addScaledVector(b.d, -b.len * .5); M.compose(V, Q, V2.set(s.w, s.w, b.len)); s.c.setMatrixAt(n, M); M.compose(V, Q, V2.set(s.w, s.w, b.len)); s.g.setMatrixAt(n, M); n++; }
        s.c.count = s.g.count = n; s.c.instanceMatrix.needsUpdate = s.g.instanceMatrix.needsUpdate = true; } }
  };
  return api;
}

// ---------------- sparks and smoke: two Points systems ----------------
function dotTex(soft) { const c = document.createElement('canvas'); c.width = c.height = 64; const g = c.getContext('2d'), r = g.createRadialGradient(32, 32, 0, 32, 32, 32); r.addColorStop(0, 'rgba(255,255,255,1)'); r.addColorStop(soft ? .35 : .5, 'rgba(255,255,255,' + (soft ? .6 : .8) + ')'); r.addColorStop(1, 'rgba(255,255,255,0)'); g.fillStyle = r; g.fillRect(0, 0, 64, 64); const t = new THREE.CanvasTexture(c); t.colorSpace = THREE.SRGBColorSpace; return t; }
function particles(parent, n, opt) {
  const pos = new Float32Array(n * 3), col = new Float32Array(n * 3), siz = new Float32Array(n), P = []; for (let i = 0; i < n; i++) P.push({ life: 0, max: 1, v: new THREE.Vector3(), g: 0, drag: 0, grow: 0, s: 1, c: new THREE.Color(), fade: 1 }); pos.fill(-9999);
  const geo = new THREE.BufferGeometry(); geo.setAttribute('position', new THREE.BufferAttribute(pos, 3)); geo.setAttribute('color', new THREE.BufferAttribute(col, 3)); geo.setAttribute('size', new THREE.BufferAttribute(siz, 1));
  const mat = new THREE.ShaderMaterial({ transparent: true, depthWrite: false, blending: opt.additive ? THREE.AdditiveBlending : THREE.NormalBlending, uniforms: { map: { value: dotTex(!opt.additive) }, scale: { value: 700 } }, vertexColors: true,
    vertexShader: 'attribute float size; uniform float scale; varying vec3 vC; void main(){ vC=color; vec4 mv=modelViewMatrix*vec4(position,1.); gl_PointSize=size*scale/max(.1,-mv.z); gl_Position=projectionMatrix*mv; }',
    fragmentShader: 'uniform sampler2D map; varying vec3 vC; void main(){ vec4 t=texture2D(map,gl_PointCoord); gl_FragColor=vec4(vC*t.a, t.a); if(t.a<.01) discard; }' });
  const pts = new THREE.Points(geo, mat); pts.frustumCulled = false; parent.add(pts); let head = 0;
  return { pts, mat,
    emit(p, v, life, size, color, o = {}) { const q = P[head], i = head; head = (head + 1) % n; q.life = q.max = life; q.v.copy(v); q.g = o.g || 0; q.drag = o.drag || 0; q.grow = o.grow || 0; q.s = size; q.c.set(color); q.fade = o.fade === undefined ? 1 : o.fade; pos[i * 3] = p.x; pos[i * 3 + 1] = p.y; pos[i * 3 + 2] = p.z; siz[i] = size; },
    update(dt) { for (let i = 0; i < n; i++) { const q = P[i]; if (q.life <= 0) { if (siz[i]) { siz[i] = 0; pos[i * 3 + 1] = -9999; } continue; } q.life -= dt; q.v.y -= q.g * dt; if (q.drag) q.v.multiplyScalar(Math.max(0, 1 - q.drag * dt)); pos[i * 3] += q.v.x * dt; pos[i * 3 + 1] += q.v.y * dt; pos[i * 3 + 2] += q.v.z * dt; q.s += q.grow * dt; siz[i] = q.s; const f = Math.max(0, q.life / q.max) * (q.fade ? 1 : 1); col[i * 3] = q.c.r * f; col[i * 3 + 1] = q.c.g * f; col[i * 3 + 2] = q.c.b * f; }
      geo.attributes.position.needsUpdate = geo.attributes.color.needsUpdate = geo.attributes.size.needsUpdate = true; mat.uniforms.scale.value = (renderer.domElement.height || 600) * .9; } };
}
export function makeParticles(parent) { return { sparks: particles(parent, 220, { additive: true }), smoke: particles(parent, 160, { additive: false }) }; }

// ---------------- scorch marks and blood spatter: pooled little planes stuck on surfaces ----------------
function scorchTex(kind) { const c = document.createElement('canvas'); c.width = c.height = 64; const g = c.getContext('2d'), r = g.createRadialGradient(32, 32, 1, 32, 32, 30);
  if (kind === 'blood') { r.addColorStop(0, 'rgba(90,6,8,.95)'); r.addColorStop(.5, 'rgba(70,4,6,.7)'); r.addColorStop(1, 'rgba(60,0,0,0)'); } else { r.addColorStop(0, 'rgba(0,0,0,.95)'); r.addColorStop(.45, 'rgba(10,8,6,.75)'); r.addColorStop(1, 'rgba(0,0,0,0)'); }
  g.fillStyle = r; g.fillRect(0, 0, 64, 64); if (kind === 'blood') for (let i = 0; i < 9; i++) { g.fillStyle = 'rgba(80,4,6,.8)'; g.beginPath(); g.arc(32 + (Math.random() - .5) * 52, 32 + (Math.random() - .5) * 52, Math.random() * 4 + 1, 0, 7); g.fill(); } const t = new THREE.CanvasTexture(c); t.colorSpace = THREE.SRGBColorSpace; return t; }
export function makeDecals(parent, n = 36) {
  const mats = { scorch: new THREE.MeshBasicMaterial({ map: scorchTex('scorch'), transparent: true, depthWrite: false, polygonOffset: true, polygonOffsetFactor: -2 }), blood: new THREE.MeshBasicMaterial({ map: scorchTex('blood'), transparent: true, depthWrite: false, polygonOffset: true, polygonOffsetFactor: -2 }) };
  const geo = new THREE.PlaneGeometry(1, 1), pool = []; let i = 0; for (let k = 0; k < n; k++) { const m = new THREE.Mesh(geo, mats.scorch); m.visible = false; parent.add(m); pool.push(m); }
  return { add(kind, p, nrm, size = .3) { const m = pool[i]; i = (i + 1) % n; m.material = mats[kind] || mats.scorch; m.position.copy(p).addScaledVector(nrm, .012); Q.setFromUnitVectors(new THREE.Vector3(0, 0, 1), nrm); m.quaternion.copy(Q); m.rotateZ(Math.random() * 6.28); m.scale.setScalar(size * (.8 + Math.random() * .5)); m.visible = true; } };
}

// ---------------- sound: synthesised, with 3D positioning ----------------
let lastListener = 0;
export function listenerUpdate() { if (!AC) return; const l = AC.listener; camera.updateMatrixWorld(); const cam = renderer.xr.isPresenting ? renderer.xr.getCamera() : camera; cam.getWorldPosition(V); cam.getWorldDirection(V2); const up = UP;
  try { if (l.positionX) { l.positionX.value = V.x; l.positionY.value = V.y; l.positionZ.value = V.z; l.forwardX.value = V2.x; l.forwardY.value = V2.y; l.forwardZ.value = V2.z; l.upX.value = 0; l.upY.value = 1; l.upZ.value = 0; } else { l.setPosition(V.x, V.y, V.z); l.setOrientation(V2.x, V2.y, V2.z, up.x, up.y, up.z); } } catch (e) {} }
function out(pos) { if (!pos) return AC.destination; const p = AC.createPanner(); p.panningModel = 'HRTF'; p.distanceModel = 'inverse'; p.refDistance = 2.5; p.rolloffFactor = 1.1; p.maxDistance = 60; if (p.positionX) { p.positionX.value = pos.x; p.positionY.value = pos.y; p.positionZ.value = pos.z; } else p.setPosition(pos.x, pos.y, pos.z); p.connect(AC.destination); return p; }
function tone(dst, f, d, type = 'sine', gain = .2, when = 0, slide = 0) { const t = AC.currentTime + when, o = AC.createOscillator(), g = AC.createGain(); o.type = type; o.frequency.setValueAtTime(f, t); if (slide) o.frequency.exponentialRampToValueAtTime(Math.max(25, f + slide), t + d); g.gain.setValueAtTime(gain, t); g.gain.exponentialRampToValueAtTime(.0001, t + d); o.connect(g); g.connect(dst); o.start(t); o.stop(t + d + .03); }
let NBUF = null; function noiseBuf() { if (NBUF) return NBUF; NBUF = AC.createBuffer(1, AC.sampleRate * 2, AC.sampleRate); const a = NBUF.getChannelData(0); for (let i = 0; i < a.length; i++) a[i] = Math.random() * 2 - 1; return NBUF; }
function noise(dst, d, gain = .2, when = 0, hp = 500, lp = 0, sweep = 0) { const t = AC.currentTime + when, s = AC.createBufferSource(); s.buffer = noiseBuf(); s.loop = true; const f = AC.createBiquadFilter(); f.type = 'highpass'; f.frequency.value = hp; s.connect(f); let n = f; if (lp) { const l = AC.createBiquadFilter(); l.type = 'lowpass'; l.frequency.setValueAtTime(lp, t); if (sweep) l.frequency.exponentialRampToValueAtTime(Math.max(80, lp + sweep), t + d); n.connect(l); n = l; } const g = AC.createGain(); g.gain.setValueAtTime(gain, t); g.gain.exponentialRampToValueAtTime(.0001, t + d); n.connect(g); g.connect(dst); s.start(t, Math.random()); s.stop(t + d + .03); }
// three takes of each shot, rendered once
const KIND = { player: 'player', han: 'han' }, SHOTS = {};
function shotSet(kind) { return SHOTS[kind] || (SHOTS[kind] = [1, 2, 3].map(seed => { const a = renderShot(kind, AC.sampleRate, seed), b = AC.createBuffer(1, a.length, AC.sampleRate); b.getChannelData(0).set(a); return b; })); }
export const SFX = {
  ready() { audio(); return !!AC; },
  shot(pos, kind = 'player') { if (!this.ready()) return; const d = out(pos), src = AC.createBufferSource(), g = AC.createGain(), set = shotSet(KIND[kind] || 'enemy');
    src.buffer = set[Math.floor(Math.random() * set.length)]; src.playbackRate.value = .95 + Math.random() * .1; g.gain.value = .65; src.connect(g); g.connect(d); src.start(); },
  hit(pos) { if (!this.ready()) return; const d = out(pos); noise(d, .09, .16, 0, 1500, 6000); tone(d, 230, .08, 'square', .09, 0, -110); },
  ricochet(pos) { if (!this.ready()) return; const d = out(pos); tone(d, 2400, .22, 'sine', .07, 0, -1700); noise(d, .08, .08, 0, 3000, 9000); },
  explode(pos, big = 1) { if (!this.ready()) return; const d = out(pos); noise(d, .9 * big, .55, 0, 40, 1400, -1100); tone(d, 90, .6 * big, 'sine', .5, 0, -60); noise(d, .25, .3, 0, 1000, 8000); },
  clank(pos) { if (!this.ready()) return; const d = out(pos); tone(d, 340, .18, 'triangle', .12); tone(d, 510, .14, 'square', .05, .02); noise(d, .04, .1, 0, 2000, 8000); },
  door(pos, open = true) { if (!this.ready()) return; const d = out(pos); noise(d, .55, .16, 0, 120, 1800, open ? 900 : -900); tone(d, open ? 160 : 220, .5, 'sawtooth', .05, 0, open ? 90 : -100); },
  pick(pos) { if (!this.ready()) return; const d = out(pos); tone(d, 660, .08, 'triangle', .14); tone(d, 990, .12, 'triangle', .12, .07); },
  reload(pos) { if (!this.ready()) return; const d = out(pos); tone(d, 180, .07, 'square', .1); noise(d, .05, .1, .05, 1500, 5000); tone(d, 420, .06, 'square', .12, .42); noise(d, .04, .12, .42, 2000, 6000); },
  empty(pos) { if (!this.ready()) return; const d = out(pos); tone(d, 1100, .03, 'square', .08); tone(d, 700, .03, 'square', .06, .03); },
  hurt() { if (!this.ready()) return; const d = AC.destination; noise(d, .18, .22, 0, 60, 900); tone(d, 110, .3, 'sawtooth', .13, 0, -50); },
  shieldDown() { if (!this.ready()) return; tone(AC.destination, 520, .5, 'sawtooth', .1, 0, -380); },
  shieldUp() { if (!this.ready()) return; tone(AC.destination, 300, .5, 'sine', .1, 0, 500); },
  servo(pos) { if (!this.ready()) return; const d = out(pos); tone(d, 130, .25, 'sawtooth', .05, 0, 120); },
  chime(ok = true) { if (!this.ready()) return; const d = AC.destination; (ok ? [660, 880, 1320] : [330, 262]).forEach((f, i) => tone(d, f, .25, 'triangle', .13, i * .09)); },
  alarm() { if (!this.ready()) return; const d = AC.destination; for (let i = 0; i < 4; i++) tone(d, i % 2 ? 620 : 880, .22, 'square', .07, i * .24); },
};
// a looping engine-like hum that follows something (hover drones); returns {stop(), pos(v)}
export function hum(pos, f = 90, gain = .05) { if (!SFX.ready()) return { stop() {}, move() {} }; const p = out(pos), o = AC.createOscillator(), g = AC.createGain(), l = AC.createBiquadFilter(); o.type = 'sawtooth'; o.frequency.value = f; l.type = 'lowpass'; l.frequency.value = 500; g.gain.value = gain; o.connect(l); l.connect(g); g.connect(p); o.start(); return { stop() { try { o.stop(); } catch (e) {} }, move(v) { if (p.positionX) { p.positionX.value = v.x; p.positionY.value = v.y; p.positionZ.value = v.z; } else if (p.setPosition) p.setPosition(v.x, v.y, v.z); }, o, g }; }
