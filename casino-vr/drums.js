// Art Farm drums: a real drum kit you hit with your hands (or sticks on your controllers). The dogs bob along.
import { THREE, rnd, pick, clamp, standee, hOf, me, say, sfx, PICK, station, area, door, onFrame, renderer, pulse, HANDS, handPos, handRay, joint, mkCanvas, canvasTex, rr, MAT, box, tex, RIG, SANS, goStation, KEYS, BUTTONS, AC, audio, VRS, saveVR, toast, UI, confetti, pop, scene } from './core.js';
import { person, DOGS } from './life.js';

const AX = 0, AZ = -300;
const A = area('artfarm', AX, AZ, { r: 4, bg: '#1a120c', fog: [12, 30], floorCol: '#6b4a2e', musMul: 0 }); const G = A.grp;
// the studio: the real Art Farm studio picture as the back wall, wood floor, walls
const back = new THREE.Mesh(new THREE.PlaneGeometry(10.6, 5.96), new THREE.MeshBasicMaterial({ map: tex('img/pl_studio.webp') })); back.position.set(0, 2.6, -4.6); G.add(back);
for (const sx of [-1, 1]) { const w = new THREE.Mesh(new THREE.PlaneGeometry(9, 5), new THREE.MeshLambertMaterial({ color: '#3a2a20' })); w.position.set(sx * 5.3, 2.5, 0); w.rotation.y = -sx * Math.PI / 2; G.add(w); }
const rug = new THREE.Mesh(new THREE.CircleGeometry(1.6, 32), new THREE.MeshLambertMaterial({ color: '#7a1020' })); rug.rotation.x = -Math.PI / 2; rug.position.set(0, .01, -.4); G.add(rug);
const st = station('artfarm', 'ART FARM DRUMS', AX, AZ - 1.0, 0, 'artfarm', { place: 'Rooms', noSign: true }); const T = st.grp;
st.desk = [new THREE.Vector3(0, 1.55, 1.75), new THREE.Vector3(0, .8, .2)];
// ---- synth drums ----
function env(g, t, a, d) { g.gain.setValueAtTime(a, t); g.gain.exponentialRampToValueAtTime(.001, t + d); }
function nz(d) { const n = Math.floor(AC.sampleRate * d), b = AC.createBuffer(1, n, AC.sampleRate), a = b.getChannelData(0); for (let i = 0; i < n; i++) a[i] = Math.random() * 2 - 1; const s = AC.createBufferSource(); s.buffer = b; return s; }
let out = null;
function hit(kind, v = 1) { if (!audio()) return; if (!out) { out = AC.createGain(); out.gain.value = .9; out.connect(AC.destination); } const t = AC.currentTime; v = clamp(v, .25, 1.2);
  const tone = (f0, f1, d, g, type = 'sine') => { const o = AC.createOscillator(), gg = AC.createGain(); o.type = type; o.frequency.setValueAtTime(f0, t); o.frequency.exponentialRampToValueAtTime(f1, t + d); env(gg, t, g * v, d); o.connect(gg); gg.connect(out); o.start(t); o.stop(t + d + .05); };
  const noise = (d, g, type, f) => { const s = nz(d), fl = AC.createBiquadFilter(); fl.type = type; fl.frequency.value = f; const gg = AC.createGain(); env(gg, t, g * v, d); s.connect(fl); fl.connect(gg); gg.connect(out); s.start(t); };
  if (kind === 'kick') { tone(150, 42, .35, 1.0); noise(.03, .3, 'lowpass', 1500); }
  else if (kind === 'snare') { tone(220, 150, .12, .45, 'triangle'); noise(.22, .55, 'highpass', 1400); }
  else if (kind === 'hat') noise(.06, .35, 'highpass', 7500);
  else if (kind === 'tom1') tone(260, 150, .3, .7); else if (kind === 'tom2') tone(190, 110, .35, .7); else if (kind === 'floor') tone(130, 70, .45, .8);
  else if (kind === 'crash') { noise(1.4, .45, 'highpass', 3500); noise(.6, .2, 'bandpass', 6000); }
  else if (kind === 'ride') { tone(1850, 1800, .8, .12, 'square'); noise(.5, .12, 'highpass', 6000); }
}
// ---- the kit ----
const chrome = new THREE.MeshPhongMaterial({ color: '#d8dbe2', shininess: 120 }), shell = new THREE.MeshPhongMaterial({ color: '#8a1020', shininess: 70 }), head = new THREE.MeshLambertMaterial({ color: '#f2ede0' }), brass = new THREE.MeshPhongMaterial({ color: '#d6a640', shininess: 100, side: THREE.DoubleSide });
const PADS = [];
function drum(kind, x, y, z, r, depth, tilt = .25, key) {
  const g = new THREE.Group(); g.position.set(x, y, z); g.rotation.x = tilt; T.add(g);
  const s = new THREE.Mesh(new THREE.CylinderGeometry(r, r, depth, 28, 1, true), shell); s.position.y = -depth / 2; g.add(s);
  const h = new THREE.Mesh(new THREE.CircleGeometry(r, 28), head); h.rotation.x = -Math.PI / 2; g.add(h);
  const rim = new THREE.Mesh(new THREE.TorusGeometry(r, .008, 6, 28), chrome); rim.rotation.x = Math.PI / 2; g.add(rim);
  const stand = new THREE.Mesh(new THREE.CylinderGeometry(.012, .012, y), chrome); stand.position.set(x, y / 2, z); T.add(stand);
  return pad(kind, g, h, r, key);
}
function cymbal(kind, x, y, z, r, tilt, key) { const g = new THREE.Group(); g.position.set(x, y, z); g.rotation.x = tilt; T.add(g);
  const c = new THREE.Mesh(new THREE.ConeGeometry(r, .04, 32, 1, true), brass); c.position.y = .0; g.add(c);
  const stand = new THREE.Mesh(new THREE.CylinderGeometry(.01, .01, y), chrome); stand.position.set(x, y / 2, z); T.add(stand); return pad(kind, g, c, r, key); }
function pad(kind, g, m, r, key) { const p = { kind, g, m, r, key, wob: 0, lock: {} }; m.userData.click = (hit, src) => strike(p, .9, src); PICK.push(m); PADS.push(p); return p; }
drum('snare', -.32, .72, .5, .18, .14, .3, 'KeyS'); drum('tom1', -.16, .95, .18, .15, .16, .5, 'KeyD'); drum('tom2', .2, .95, .18, .16, .17, .5, 'KeyF'); drum('floor', .48, .62, .55, .21, .4, .15, 'KeyJ');
cymbal('hat', -.62, .95, .45, .17, .2, 'KeyA'); cymbal('crash', -.55, 1.38, .05, .24, .45, 'KeyK'); cymbal('ride', .62, 1.25, .15, .26, .4, 'KeyL');
// kick drum on its side, and a KICK pad you can hit by hand
const kick = new THREE.Mesh(new THREE.CylinderGeometry(.3, .3, .4, 32), shell); kick.rotation.x = Math.PI / 2; kick.position.set(0, .3, -.1); T.add(kick);
const kf = new THREE.Mesh(new THREE.CircleGeometry(.29, 32), new THREE.MeshBasicMaterial({ map: (() => { const [c, g] = mkCanvas(256, 256); g.fillStyle = '#f2ede0'; g.beginPath(); g.arc(128, 128, 126, 0, 7); g.fill(); g.fillStyle = '#7a1020'; g.font = `900 44px ${SANS}`; g.textAlign = 'center'; g.fillText('ART', 128, 112); g.fillText('FARM', 128, 160); return canvasTex(c); })() })); kf.position.set(0, .3, .101); T.add(kf);
const kp = drum('kick', .02, .62, .72, .12, .06, .9, 'Space');
const label = (p, txt) => { const [c, g] = mkCanvas(256, 64); g.fillStyle = '#ffd54a'; g.font = `800 40px ${SANS}`; g.textAlign = 'center'; g.fillText(txt, 128, 46); const m = new THREE.Mesh(new THREE.PlaneGeometry(.16, .04), new THREE.MeshBasicMaterial({ map: canvasTex(c), transparent: true, depthWrite: false })); m.position.set(0, .02, p.r + .03); m.rotation.x = -Math.PI / 2; p.g.add(m); };
label(kp, 'KICK');
// the people
const stef = standee(G, me() === 'stef' ? 'dylan' : 'stef', 1.8, -2.2, -1.6); person(stef, me() === 'stef' ? 'dylan' : 'stef');
const kane = me() === 'kane' ? null : standee(G, 'kane', 1.3, 2.1, -1.4); if (kane) person(kane, 'kane', { onTouch: () => say('s_kane_drums', 'Kane', "I'm really getting my four four drum beat!", { now: true }) });
door(G, '◀ CASINO', 'neon', 4.2, 1.6, -Math.PI / 2 - .4, () => goStation('back_artfarm'));
// hits
const DR = { hits: 0, combo: 0, last: 0, best: VRS.drumBest, shout: 0 };
function strike(p, v, H) { hit(p.kind, v); p.wob = .25; if (H && H.src) pulse(H, clamp(v, .2, 1), 30);
  const now = performance.now() / 1000; DR.combo = now - DR.last < .7 ? DR.combo + 1 : 1; DR.last = now; DR.hits++; if (DR.combo > DR.best) { DR.best = DR.combo; VRS.drumBest = DR.best; saveVR(); }
  for (const d of DOGS) d.p.hop = Math.max(d.p.hop, .35);
  if (DR.combo === 32 && DR.shout < 1) { DR.shout = 1; say('s_stef_drums_end', 'Stef', "Now that's how you rock the Art Farm!", { now: true }); confetti(T.localToWorld(new THREE.Vector3(0, 1.6, 0)), 80); }
  if (DR.combo === 64 && DR.shout < 2) { DR.shout = 2; say('s_kane_drums', 'Kane', "I'm really getting my four four drum beat!", { now: true }); }
  if (DR.combo % 16 === 0) pop(T, DR.combo + ' combo!', 0, 1.7, 0, .9, 1, '#ffd54a'); }
// stick or fingertip hits: a downward move through the drum head
const _tip = new THREE.Vector3(), _loc = new THREE.Vector3();
const STICK = []; for (let i = 0; i < 2; i++) { const s = new THREE.Mesh(new THREE.CylinderGeometry(.007, .01, .4, 8), new THREE.MeshPhongMaterial({ color: '#e8c890' })); s.visible = false; scene.add(s); STICK.push(s); }
onFrame((dt, t) => {
  for (const p of PADS) { if (p.wob > 0) { p.wob -= dt; p.g.position.y += Math.sin(p.wob * 60) * .002; } }
  if (RIG.area !== 'artfarm') { STICK.forEach(s => s.visible = false); return; }
  for (const d of DOGS) if (performance.now() / 1000 - DR.last < 1.2) d.s.tilt = Math.sin(t * 10 + d.side) * .08; // dogs bob to the drums
  if (!renderer.xr.isPresenting) return;
  HANDS.forEach((H, i) => { const S = STICK[i]; if (!H.src) { S.visible = false; return; }
    if (H.isHand) { const b = joint(H, 'index-finger-tip'); if (!b) return; _tip.copy(b); S.visible = false; }
    else { const [o, dir] = handRay(H); const base = handPos(H); _tip.copy(base).addScaledVector(dir, .38); S.visible = true; S.position.copy(base).addScaledVector(dir, .19); S.quaternion.setFromUnitVectors(new THREE.Vector3(0, 1, 0), dir); }
    const prev = H.drumPrev || _tip.clone(); const vel = _tip.clone().sub(prev).divideScalar(Math.max(dt, .001)); H.drumPrev = _tip.clone();
    for (const p of PADS) { p.g.worldToLocal(_loc.copy(_tip)); const inside = Math.hypot(_loc.x, _loc.z) < p.r + .02 && _loc.y < .02 && _loc.y > -.12;
      if (inside && !p.lock[i] && vel.y < -.3) { p.lock[i] = true; strike(p, -vel.y / 3, H); } else if (!inside || _loc.y > .04) p.lock[i] = false; } });
});
KEYS.push(e => { if (RIG.area !== 'artfarm') return; const p = PADS.find(p => p.key === e.code); if (p) { e.preventDefault(); strike(p, .9); } });
BUTTONS.push(k => { if (RIG.area === 'artfarm' && k === 'a') strike(kp, 1); });
st.onEnter = () => { say('s_stef_drums', 'Stef', 'Welcome to the Art Farm! Grab the sticks and keep the beat.', { ifQuiet: true }); if (!renderer.xr.isPresenting) toast('Click the drums, or keys A S D F J K L and Space for the kick', 6); };
