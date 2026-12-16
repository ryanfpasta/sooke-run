// A realistic lightsaber for the shoot-up: machined hilt, white-hot core with layered additive glow, swing trails, ignite/retract animation,
// a hum that rises with swing speed, swing whooshes, clash sounds, and a blade segment the game can use for slicing and deflecting bolts.
import { THREE, audio, AC } from './core.js';

const V = new THREE.Vector3(), Z = new THREE.Vector3(0, 0, -1);
export const BLADE = { red: '#ff1f1f', blue: '#3a9bff', green: '#41ff6a', purple: '#b04cff' };
let NB = null; const noiseBuf = () => { if (NB || !AC) return NB; NB = AC.createBuffer(1, AC.sampleRate * 2, AC.sampleRate); const a = NB.getChannelData(0); for (let i = 0; i < a.length; i++) a[i] = Math.random() * 2 - 1; return NB; };
function pan(pos) { if (!pos) return AC.destination; const p = AC.createPanner(); p.panningModel = 'HRTF'; p.distanceModel = 'inverse'; p.refDistance = 2; p.rolloffFactor = 1; if (p.positionX) { p.positionX.value = pos.x; p.positionY.value = pos.y; p.positionZ.value = pos.z; } else p.setPosition(pos.x, pos.y, pos.z); p.connect(AC.destination); return p; }
const burst = (dst, d, g, lo, hi, sweep = 0, when = 0) => { const t = AC.currentTime + when, s = AC.createBufferSource(); s.buffer = noiseBuf(); s.loop = true; const f = AC.createBiquadFilter(); f.type = 'bandpass'; f.Q.value = 1.1; f.frequency.setValueAtTime(lo, t); f.frequency.exponentialRampToValueAtTime(Math.max(60, hi), t + d); const gn = AC.createGain(); gn.gain.setValueAtTime(.0001, t); gn.gain.exponentialRampToValueAtTime(g, t + d * .35); gn.gain.exponentialRampToValueAtTime(.0001, t + d); s.connect(f); f.connect(gn); gn.connect(dst); s.start(t, Math.random()); s.stop(t + d + .05); void sweep; };
const tone = (dst, f, d, type, g, slide = 0, when = 0) => { const t = AC.currentTime + when, o = AC.createOscillator(), gn = AC.createGain(); o.type = type; o.frequency.setValueAtTime(f, t); if (slide) o.frequency.exponentialRampToValueAtTime(Math.max(30, f + slide), t + d); gn.gain.setValueAtTime(g, t); gn.gain.exponentialRampToValueAtTime(.0001, t + d); o.connect(gn); gn.connect(dst); o.start(t); o.stop(t + d + .03); };
export const SS = {
  ignite(pos) { if (!audio()) return; const d = pan(pos); burst(d, .5, .25, 300, 3500, 0); tone(d, 80, .6, 'sawtooth', .12, 220); tone(d, 160, .5, 'square', .05, 300); },
  retract(pos) { if (!audio()) return; const d = pan(pos); burst(d, .45, .2, 3000, 250); tone(d, 300, .5, 'sawtooth', .1, -230); },
  swing(pos, v = 1) { if (!audio()) return; const d = pan(pos); burst(d, .26, Math.min(.35, .12 * v), 400, 2400); tone(d, 130 + v * 25, .25, 'sawtooth', .06, 90); },
  clash(pos) { if (!audio()) return; const d = pan(pos); burst(d, .22, .4, 2200, 6000); tone(d, 920, .22, 'sawtooth', .13, -500); tone(d, 1380, .16, 'square', .06, -700); tone(d, 90, .2, 'sine', .2); },
  zap(pos) { if (!audio()) return; const d = pan(pos); burst(d, .14, .3, 1500, 7000); tone(d, 600, .12, 'square', .08, -300); },
  sizzle(pos) { if (!audio()) return; const d = pan(pos); burst(d, .35, .18, 1200, 5000); },
};

// distance from point p to segment a-b
export function segDist(a, b, p) { const abx = b.x - a.x, aby = b.y - a.y, abz = b.z - a.z, l2 = abx * abx + aby * aby + abz * abz || 1e-6; let t = ((p.x - a.x) * abx + (p.y - a.y) * aby + (p.z - a.z) * abz) / l2; t = Math.max(0, Math.min(1, t)); const dx = a.x + abx * t - p.x, dy = a.y + aby * t - p.y, dz = a.z + abz * t - p.z; return Math.hypot(dx, dy, dz); }
// distance between two segments (sampled; good enough for blades)
export function segSeg(a0, a1, b0, b1) { let m = 1e9; for (let i = 0; i <= 6; i++) { const t = i / 6; V.set(a0.x + (a1.x - a0.x) * t, a0.y + (a1.y - a0.y) * t, a0.z + (a1.z - a0.z) * t); m = Math.min(m, segDist(b0, b1, V)); } return m; }

const GLOW_V = 'varying vec3 vN; varying vec3 vV; void main(){ vec4 mv = modelViewMatrix * vec4(position,1.); vN = normalize(normalMatrix * normal); vV = normalize(-mv.xyz); gl_Position = projectionMatrix * mv; }';
const GLOW_F = 'uniform vec3 color; uniform float power; uniform float gain; varying vec3 vN; varying vec3 vV; void main(){ float d = abs(dot(normalize(vN), normalize(vV))); float a = pow(d, power) * gain; gl_FragColor = vec4(color * a, a); }';
function glowMat(color, power, gain) { return new THREE.ShaderMaterial({ uniforms: { color: { value: new THREE.Color(color) }, power: { value: power }, gain: { value: gain } }, vertexShader: GLOW_V, fragmentShader: GLOW_F, transparent: true, blending: THREE.AdditiveBlending, depthWrite: false, side: THREE.DoubleSide, fog: false }); }
function bladeMeshes(color, len, glowScale = 1) {
  const g = new THREE.Group(), mk = (r, mat) => { const geo = new THREE.CylinderGeometry(r, r, len, 16, 1, true).rotateX(Math.PI / 2).translate(0, 0, -len / 2); const cap = new THREE.SphereGeometry(r, 16, 10, 0, Math.PI * 2, 0, Math.PI / 2).rotateX(-Math.PI / 2).translate(0, 0, -len); const a = new THREE.Mesh(geo, mat), b = new THREE.Mesh(cap, mat); a.frustumCulled = b.frustumCulled = false; const w = new THREE.Group(); w.add(a, b); return w; };
  g.add(mk(.0085, new THREE.MeshBasicMaterial({ color: '#ffffff', depthWrite: false, fog: false }))); g.add(mk(.017 * glowScale, glowMat(color, 1.6, 1.0))); g.add(mk(.034 * glowScale, glowMat(color, 2.2, .7))); g.add(mk(.07 * glowScale, glowMat(color, 3.2, .42))); return g; }

// opts: color, len, double, toLocal(worldPoint,out) -> level coords, parent for trail (level root), light (bool)
export function makeSaber(o = {}) {
  const color = o.color || BLADE.blue, len = o.len || 1.0, root = new THREE.Group(), hilt = new THREE.Group(); root.add(hilt);
  const steel = new THREE.MeshStandardMaterial({ color: '#b9bec6', metalness: .95, roughness: .28 }), dark = new THREE.MeshStandardMaterial({ color: '#17181b', metalness: .6, roughness: .5 }), brass = new THREE.MeshStandardMaterial({ color: '#b08a3a', metalness: .9, roughness: .35 });
  const cyl = (r, l, z, mat, rt = r) => { const m = new THREE.Mesh(new THREE.CylinderGeometry(r, rt, l, 16).rotateX(Math.PI / 2), mat); m.position.z = z; hilt.add(m); return m; };
  cyl(.016, .21, .0, dark); for (let i = 0; i < 6; i++) cyl(.0185, .012, .075 - i * .028, steel); // grip with ribbing
  cyl(.021, .035, -.125, steel, .018); cyl(.024, .018, -.15, brass, .024); cyl(.019, .03, -.17, steel, .016); // switch box, emitter ring, emitter
  cyl(.02, .02, .12, brass); cyl(.016, .022, .14, steel, .013); const btn = new THREE.Mesh(new THREE.BoxGeometry(.008, .006, .016), new THREE.MeshBasicMaterial({ color: '#ff4040' })); btn.position.set(0, .019, -.07); hilt.add(btn);
  const lightA = new THREE.AmbientLight('#ffffff', .0); void lightA;
  const bladeStart = -.185, blades = [];
  const mkBlade = (flip) => { const b = bladeMeshes(color, len, o.glow || 1); b.position.z = flip ? .13 : bladeStart; if (flip) b.rotation.y = Math.PI; b.scale.z = 0; b.visible = false; root.add(b); blades.push(b); return b; };
  mkBlade(false); if (o.double) { mkBlade(true); }
  let light = null; if (o.light !== false) { light = new THREE.PointLight(color, 0, 5, 1.8); light.position.set(0, 0, bladeStart - len * .5); root.add(light); }
  // trail ribbon (in level coordinates, so it stays put as you swing)
  const N = 16, pos = new Float32Array(N * 2 * 3), col = new Float32Array(N * 2 * 3), idx = []; for (let i = 0; i < N - 1; i++) idx.push(i * 2, i * 2 + 1, i * 2 + 2, i * 2 + 1, i * 2 + 3, i * 2 + 2);
  const tg = new THREE.BufferGeometry(); tg.setAttribute('position', new THREE.BufferAttribute(pos, 3)); tg.setAttribute('color', new THREE.BufferAttribute(col, 3)); tg.setIndex(idx);
  const trail = new THREE.Mesh(tg, new THREE.MeshBasicMaterial({ vertexColors: true, transparent: true, blending: THREE.AdditiveBlending, depthWrite: false, side: THREE.DoubleSide, fog: false })); trail.frustumCulled = false; trail.visible = false; if (o.parent) o.parent.add(trail);
  const tc = new THREE.Color(color); const samples = [];
  const S = { root, hilt, color, len, on: false, ext: 0, target: 0, blades, light, trail, base: new THREE.Vector3(), tip: new THREE.Vector3(), prevTip: new THREE.Vector3(), vel: 0, hum: null, swingCd: 0, clashCd: 0, intensity: 1, pulseHaptic: null, posW: new THREE.Vector3(),
    ignite() { if (S.target === 1) return; S.target = 1; S.blades.forEach(b => b.visible = true); SS.ignite(S.audioPos()); }, retract() { if (S.target === 0) return; S.target = 0; SS.retract(S.audioPos()); },
    audioPos() { if (o.silentPos) return null; root.getWorldPosition(S.posW); return S.posW.clone(); },
    startHum() { if (S.hum || !audio()) return; const dst = pan(null), g = AC.createGain(), lp = AC.createBiquadFilter(), o1 = AC.createOscillator(), o2 = AC.createOscillator(), o3 = AC.createOscillator(); g.gain.value = 0; lp.type = 'lowpass'; lp.frequency.value = 700; o1.type = 'sawtooth'; o2.type = 'square'; o3.type = 'sawtooth'; o1.frequency.value = 86; o2.frequency.value = 129; o3.frequency.value = 87.5; const g2 = AC.createGain(); g2.gain.value = .35; o1.connect(lp); o2.connect(g2); g2.connect(lp); o3.connect(lp); lp.connect(g); g.connect(dst); o1.start(); o2.start(); o3.start(); S.hum = { g, o1, o2, o3, lp, dst }; },
    stopHum() { if (!S.hum) return; const h = S.hum; S.hum = null; try { h.g.gain.setTargetAtTime(0, AC.currentTime, .05); setTimeout(() => { try { h.o1.stop(); h.o2.stop(); h.o3.stop(); } catch (e) {} }, 300); } catch (e) {} },
    // call each frame, after the hilt has been placed. dt seconds, t clock
    update(dt, t) {
      S.ext += (S.target - S.ext) * Math.min(1, dt * (S.target ? 9 : 7)); if (Math.abs(S.ext - S.target) < .01) S.ext = S.target; S.on = S.ext > .05; if (S.target === 0 && S.ext === 0) { S.blades.forEach(b => b.visible = false); }
      for (const b of S.blades) b.scale.z = Math.max(.001, S.ext); const flick = 1 + Math.sin(t * 61) * .06 + Math.sin(t * 23) * .05; S.blades.forEach(b => { const gs = [1.0, .7, .42]; for (let k = 1; k <= 3; k++) b.children[k].children.forEach(m => { m.material.uniforms.gain.value = gs[k - 1] * flick * S.intensity; }); });
      root.updateMatrixWorld(true); const toL = o.toLocal || (v => v); V.set(0, 0, bladeStart); root.localToWorld(V); toL(V, S.base); V.set(0, 0, bladeStart - len * S.ext); root.localToWorld(V); toL(V, S.tip);
      if (o.double) { V.set(0, 0, .13 + len * S.ext); root.localToWorld(V); toL(V, S.tip2 || (S.tip2 = new THREE.Vector3())); V.set(0, 0, .13); root.localToWorld(V); toL(V, S.base2 || (S.base2 = new THREE.Vector3())); }
      const sp = dt > 0 ? S.tip.distanceTo(S.prevTip) / dt : 0; S.vel += (Math.min(sp, 14) - S.vel) * Math.min(1, dt * 12); S.prevTip.copy(S.tip);
      if (S.on) { S.startHum(); if (S.hum) { const v = S.vel; S.hum.o1.frequency.setTargetAtTime(86 + v * 9, AC.currentTime, .04); S.hum.o3.frequency.setTargetAtTime(87.5 + v * 9.4, AC.currentTime, .04); S.hum.o2.frequency.setTargetAtTime(129 + v * 13, AC.currentTime, .04); S.hum.lp.frequency.setTargetAtTime(600 + v * 150, AC.currentTime, .05); S.hum.g.gain.setTargetAtTime((o.hum === undefined ? .05 : o.hum) * (.6 + Math.min(1.2, v * .12)) * S.ext, AC.currentTime, .06); } S.swingCd -= dt; if (sp > 4.2 && S.swingCd <= 0) { S.swingCd = .34; SS.swing(o.silentPos ? null : S.base.clone().add(o.originW || V.set(0, 0, 0)), Math.min(2.2, sp / 5)); } } else S.stopHum();
      if (light) { light.intensity = (o.lightMax || 1.6) * S.ext * flick * S.intensity; light.visible = S.ext > .02; }
      // trail
      if (o.parent) { if (S.on && sp > 2.2) samples.push({ a: S.base.clone(), b: S.tip.clone(), age: 0 }); for (const s of samples) s.age += dt; while (samples.length && samples[0].age > .22) samples.shift(); while (samples.length > N) samples.shift(); trail.visible = samples.length > 1;
        if (trail.visible) { for (let i = 0; i < N; i++) { const s = samples[Math.min(samples.length - 1, Math.max(0, samples.length - N + i))], k = samples.length - N + i; const f = k < 0 ? 0 : Math.max(0, 1 - s.age / .22) * (i / (N - 1)) * .9; pos.set([s.a.x, s.a.y, s.a.z, s.b.x, s.b.y, s.b.z], i * 6); col.set([tc.r * f * .08, tc.g * f * .08, tc.b * f * .08, tc.r * f * .5, tc.g * f * .5, tc.b * f * .5], i * 6); } tg.attributes.position.needsUpdate = true; tg.attributes.color.needsUpdate = true; } }
    },
    dispose() { S.stopHum(); if (trail.parent) trail.parent.remove(trail); }
  };
  return S;
}
