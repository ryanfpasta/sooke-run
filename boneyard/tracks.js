// The four tracks and everything that stands beside them. build() throws away the old one and makes the new one.
import * as THREE from 'three';

export const ART = '../casino-vr/img/';

const rnd = (a, b) => a + Math.random() * (b - a);
export const lam = (color, o = {}) => new THREE.MeshLambertMaterial(Object.assign({ color }, o));
export const add = (geo, mat, x, y, z, parent) => { const m = new THREE.Mesh(geo, mat); m.position.set(x, y, z); parent.add(m); return m; };
export function canvas(w, h, draw) { const c = document.createElement('canvas'); c.width = w; c.height = h; draw(c.getContext('2d'), w, h); const t = new THREE.CanvasTexture(c); t.colorSpace = THREE.SRGBColorSpace; t.wrapS = t.wrapT = THREE.RepeatWrapping; return t; }
const speckle = (base, cols, n, r) => (g, w, h) => { g.fillStyle = base; g.fillRect(0, 0, w, h); for (let i = 0; i < n; i++) { g.fillStyle = cols[i % cols.length]; g.beginPath(); g.arc(rnd(0, w), rnd(0, h), rnd(1, r), 0, 7); g.fill(); } };
const basicMat = c => new THREE.MeshBasicMaterial({ color: c });
const loader = new THREE.TextureLoader(), TEX = {};
export const tex = c => TEX[c] || (TEX[c] = loader.load(ART + c + '.webp', t => { t.colorSpace = THREE.SRGBColorSpace; }));
export function standee(c, h, parent) { const m = new THREE.Mesh(new THREE.PlaneGeometry(1, 1), new THREE.MeshBasicMaterial({ map: tex(c), alphaTest: .5, side: THREE.DoubleSide })); m.scale.set(h * .45, h, 1); m.position.y = h / 2; m.userData.h = h; parent.add(m); return m; }
export const fitted = m => { const img = m.material.map.image; if (img) m.scale.x = m.userData.h * img.width / img.height; };

// a loop drawn as distance from the middle at even steps round the circle, so it can never cross itself
const loop = (radii, sx = 1, sz = 1) => radii.map((r, k) => { const a = k / radii.length * Math.PI * 2; return [Math.cos(a) * r * sx, Math.sin(a) * r * sz]; });
export const TRACKS = [
  { id: 'boneyard', name: 'The Boneyard', blurb: 'Gravel, stumps and pallet fires', sky: '#d99a6c', ground: ['#6e5a3c', ['#5d4a30', '#7f6c48', '#56603a', '#8a744e']], road: 'gravel', holes: 1, cops: [.55],
    ctrl: [[0, 0], [0, -60], [18, -108], [70, -122], [104, -92], [84, -52], [112, -18], [150, -38], [176, -4], [160, 52], [112, 60], [92, 100], [42, 118], [6, 90], [30, 56], [8, 36]] },
  { id: 'upsooke', name: 'Up Sooke', blurb: "Beer run: the Castle and Buffy's", sky: '#9fc6e8', ground: ['#3f5c34', ['#35502c', '#4c6a3c', '#5c6b3a', '#2f4a2a']], road: 'paved', holes: .5, cops: [.3, .75],
    ctrl: loop([120, 118, 92, 105, 135, 110, 88, 100, 128, 130, 96, 84, 102, 125], 1.15, .9) },
  { id: 'village', name: 'The Village', blurb: 'Pizza and chips by the harbour', sky: '#b8d0e0', ground: ['#5b7446', ['#4e663c', '#6a8250', '#7a7a60', '#55704a']], road: 'paved', holes: .7, cops: [.2, .65],
    ctrl: loop([95, 72, 70, 96, 100, 74, 92, 98, 70, 76, 102, 90], 1.25, .85) },
  { id: 'langford', name: 'Run to Langford', blurb: 'Big box stores and plenty of RCMP', sky: '#a8b8c8', ground: ['#6f7568', ['#646a5e', '#7b8174', '#58604e', '#86857a']], road: 'paved', holes: .25, cops: [.15, .45, .7, .9], half: 11, traffic: 38,
    ctrl: loop([150, 148, 130, 112, 128, 152, 150, 120, 108, 110, 134, 156, 140, 118, 126, 146], 1.3, .8) },
  { id: 'victoria', name: 'Downtown Victoria', blurb: 'The long haul: lights and crowds', sky: '#c8b8c8', ground: ['#6a6e66', ['#5e625a', '#767a72', '#54604a', '#807c74']], road: 'paved', holes: .2, cops: [.22, .5, .7, .88], half: 8.5, laps: 2, traffic: 30,
    lights: [.42, .52, .6, .67, .73, .79, .84, .89, .94],
    ctrl: loop([290, 285, 255, 230, 262, 300, 292, 250, 236, 268, 298, 280, 240, 225, 255, 288, 270, 244, 262, 286], 1.15, .85) },
];

export function build(scene, id) {
  const def = TRACKS.find(t => t.id === id), group = new THREE.Group(); scene.add(group); const HALF = def.half || 5.5, wide = HALF - 5.5;
  scene.background = new THREE.Color(def.sky); scene.fog = new THREE.Fog(def.sky, 70, 210);
  const curve = new THREE.CatmullRomCurve3(def.ctrl.map(([x, z]) => new THREE.Vector3(x, 0, z)), true, 'centripetal');
  const LEN = curve.getLength(), N = Math.round(LEN / 1.06), PTS = curve.getSpacedPoints(N).slice(0, N);
  const DIR = PTS.map((p, i) => new THREE.Vector3().subVectors(PTS[(i + 1) % N], PTS[(i + N - 1) % N]).normalize());
  const side = i => ({ x: -DIR[i].z, z: DIR[i].x });
  const at = (i, off) => { const j = ((i % N) + N) % N, s = side(j); return { x: PTS[j].x + s.x * off, z: PTS[j].z + s.z * off }; };
  const nearest = (x, z, from, span) => { let best = from, bd = 1e9; for (let k = -span; k <= span; k++) { const i = (from + k + N) % N, d = (PTS[i].x - x) ** 2 + (PTS[i].z - z) ** 2; if (d < bd) { bd = d; best = i; } } return { i: best, d: Math.sqrt(bd) }; };
  const roadDist = (x, z) => { let bd = 1e9; for (let i = 0; i < N; i += 3) bd = Math.min(bd, (PTS[i].x - x) ** 2 + (PTS[i].z - z) ** 2); return Math.sqrt(bd); };
  const box = PTS.reduce((b, p) => ({ x0: Math.min(b.x0, p.x), x1: Math.max(b.x1, p.x), z0: Math.min(b.z0, p.z), z1: Math.max(b.z1, p.z) }), { x0: 1e9, x1: -1e9, z0: 1e9, z1: -1e9 });
  const mx = (box.x0 + box.x1) / 2, mz = (box.z0 + box.z1) / 2;
  const T = { def, group, HALF, EDGE: HALF + 8.5, LEN, N, PTS, DIR, at, nearest, side, box, HOLES: [], MUD: [], STOPS: [], FLAMES: [], GUESTS: [], COPS: def.cops.map(f => Math.floor(f * N)) };

  const ground = canvas(512, 512, speckle(def.ground[0], def.ground[1], 2600, 5)); ground.repeat.set(70, 70);
  add(new THREE.PlaneGeometry(1400, 1400), lam('#ffffff', { map: ground }), mx, -.02, mz, group).rotation.x = -Math.PI / 2;
  { const paved = def.road === 'paved';
    const t = canvas(256, 256, (g, w, h) => { if (paved) { speckle('#4a4c52', ['#404248', '#55575e', '#3a3c42'], 1500, 3)(g, w, h); g.fillStyle = '#e8e8e8'; g.fillRect(8, 0, 6, h); g.fillRect(w - 14, 0, 6, h); g.fillStyle = '#f2c230'; if (HALF > 7) { g.fillRect(w / 2 - 5, 0, 3, h); g.fillRect(w / 2 + 2, 0, 3, h); g.fillStyle = '#e8e8e8'; for (const x of [.25, .75]) g.fillRect(x * w - 2, 0, 4, h * .5); } else g.fillRect(w / 2 - 4, 0, 8, h * .55); }
      else { speckle('#a8998a', ['#8f8174', '#c2b5a4', '#7a6e62', '#b7a58e'], 1500, 4)(g, w, h); g.fillStyle = 'rgba(70,55,40,.28)'; for (const x of [.27, .68]) g.fillRect(x * w - 18, 0, 36, h); } });
    const pos = [], uv = [], idx = [];
    for (let i = 0; i <= N; i++) { for (const [k, off] of [[0, -HALF], [1, HALF]]) { const p = at(i, off); pos.push(p.x, .01, p.z); uv.push(k, i * LEN / N / 9); } if (i < N) { const a = i * 2; idx.push(a, a + 1, a + 2, a + 1, a + 3, a + 2); } }
    const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3)); g.setAttribute('uv', new THREE.Float32BufferAttribute(uv, 2)); g.setIndex(idx); g.computeVertexNormals();
    add(g, lam('#ffffff', { map: t, side: THREE.DoubleSide }), 0, 0, 0, group); }

  const BARK = lam('#5a3b24'), CUT = lam('#c49a62'), PINE = lam('#24422c'), DRY = lam('#7a6248');
  // places beside the road that must stay clear of trees: the shops and their parking
  const clear = [];
  const faceRoad = (g, i, sgn) => { const s = side(i); g.rotation.y = Math.atan2(-s.x * sgn, -s.z * sgn); };
  const signBoard = (text, sub, bg, fg, w, h, x, y, z, parent) => { const t = canvas(1024, 256, g => { g.fillStyle = bg; g.fillRect(0, 0, 1024, 256); g.fillStyle = fg; g.textAlign = 'center'; g.textBaseline = 'middle'; g.font = '900 118px system-ui,sans-serif'; g.fillText(text, 512, sub ? 96 : 132, 980); if (sub) { g.font = '800 62px system-ui,sans-serif'; g.fillText(sub, 512, 204, 980); } });
    return add(new THREE.PlaneGeometry(w, h), new THREE.MeshBasicMaterial({ map: t }), x, y, z, parent); };
  const boxAt = (g, w, h, d, m, x, y, z) => add(new THREE.BoxGeometry(w, h, d), m, x, y, z, g);
  function shop(frac, sgn, kind) {
    const i = Math.floor(frac * N), c = at(i, sgn * 17), g = new THREE.Group(); g.position.set(c.x, 0, c.z); faceRoad(g, i, sgn); group.add(g);
    const pad = at(i, sgn * 9), m = add(new THREE.CircleGeometry(5, 24), lam(def.road === 'paved' ? '#5a5c62' : '#b0a08a'), pad.x, .015, pad.z, group); m.rotation.x = -Math.PI / 2;
    clear.push({ x: c.x, z: c.z, r: 13 }, { x: pad.x, z: pad.z, r: 7 });
    let item = 'beer';
    if (kind === 'castle') { const stone = lam('#9a968c'), dark = lam('#6c685f'); boxAt(g, 9, 4.6, 5, stone, 0, 2.3, 0);
      for (const x of [-5.3, 5.3]) { add(new THREE.CylinderGeometry(1.5, 1.7, 7, 12), stone, x, 3.5, .4, g); for (let k = 0; k < 7; k++) { const a = k / 7 * Math.PI * 2; boxAt(g, .5, .7, .5, dark, x + Math.cos(a) * 1.3, 7.3, .4 + Math.sin(a) * 1.3); } }
      for (let x = -3.6; x <= 3.7; x += 1.2) boxAt(g, .6, .7, .5, dark, x, 4.95, 2.3); boxAt(g, 1.6, 2.4, .1, lam('#4a2c18'), 0, 1.2, 2.55); signBoard('THE CASTLE', 'COLD BEER', '#2a2018', '#ffd54a', 6, 1.5, 0, 3.6, 2.56, g); }
    else if (kind === 'buffys') { boxAt(g, 10, 3.4, 5, lam('#e8dcc0'), 0, 1.7, 0); const roof = add(new THREE.ConeGeometry(7.4, 2.4, 4), lam('#a33428'), 0, 4.6, 0, g); roof.rotation.y = Math.PI / 4; roof.scale.z = .55;
      for (const x of [-3.4, 3.4]) boxAt(g, 1.8, 1.3, .08, lam('#ffdc80', { emissive: '#806020' }), x, 1.8, 2.54); boxAt(g, 1.4, 2.3, .1, lam('#2f4a30'), 0, 1.15, 2.55); signBoard("BUFFY'S PUB", 'COLD BEER TO GO', '#7a1f18', '#fff3d6', 5.2, 1.05, 0, 2.85, 2.62, g); }
    else if (kind === 'village') { item = 'pizza'; boxAt(g, 11, 3.6, 5, lam('#f4ead8'), 0, 1.8, 0); for (let k = 0; k < 11; k++) { const a = boxAt(g, 1, .14, 1.4, lam(k % 2 ? '#ffffff' : '#c8352a'), -5 + k, 2.75, 3.1); a.rotation.x = .35; }
      boxAt(g, 6, 1.6, .08, lam('#bfe0f0', { emissive: '#405060' }), -1.4, 1.4, 2.54); boxAt(g, 1.4, 2.3, .1, lam('#c8352a'), 3.6, 1.15, 2.55); signBoard('VILLAGE PIZZA', 'FRESH CHIPS', '#1f5a3a', '#fff3d6', 8, 2, 0, 4.7, 2.3, g);
      const slice = add(new THREE.CylinderGeometry(1.6, 1.6, .3, 3), lam('#f2c04a', { emissive: '#503000' }), 4.6, 6.3, 1, g); slice.rotation.x = Math.PI / 2; for (const [x, y] of [[4.3, 6.6], [4.9, 6.2], [4.5, 5.9]]) add(new THREE.SphereGeometry(.22, 8, 6), lam('#b0281c'), x, y, 1.2, g); }
    if (kind === 'castle' || kind === 'buffys') barry(i, sgn);
    const want = at(i, sgn * 8), icon = new THREE.Group(); icon.position.set(want.x, 1.6, want.z); group.add(icon);
    if (item === 'beer') { boxAt(icon, 1.1, .75, .75, lam('#d8a020', { emissive: '#604000' }), 0, 0, 0); signBoard('BEER', '', '#7a1f18', '#fff', 1, .25, 0, 0, .39, icon); } else { boxAt(icon, 1.2, .25, 1.2, lam('#e8d8b0', { emissive: '#504020' }), 0, 0, 0); boxAt(icon, .5, .6, .3, lam('#c8352a'), 0, .5, 0); }
    T.STOPS.push({ x: want.x, z: want.z, i, item, kind, icon, building: c });
  }
  // Barry the Burnout: skinny, hunched and washed out, greasy hair under a saggy toque, ratty hoodie
  function barry(i, sgn) {
    const p = at(i + 5, sgn * 9), who = new THREE.Group(); who.position.set(p.x, 0, p.z); faceRoad(who, i, sgn); group.add(who); clear.push({ x: p.x, z: p.z, r: 3 });
    const skin = lam('#c4bca4'), hoodie = lam('#57584a'), jeans = lam('#33404e'), hair = lam('#4a3a24'), shade = lam('#6a4a58'), stubble = lam('#6e6a5a'), dark = lam('#141210'), red = lam('#c04038');
    const limb = (m, r, a, b, g) => { const from = new THREE.Vector3(...a), to = new THREE.Vector3(...b), l = add(new THREE.CylinderGeometry(r, r, from.distanceTo(to), 7), m, 0, 0, 0, g); l.position.copy(from).lerp(to, .5); l.quaternion.setFromUnitVectors(new THREE.Vector3(0, 1, 0), to.sub(from).normalize()); };
    const ball = (m, r, x, y, z, g = who) => add(new THREE.SphereGeometry(r, 10, 8), m, x, y, z, g);
    for (const x of [-1, 1]) { limb(jeans, .11, [x * .24, .08, .05], [x * .15, .55, .14], who); limb(jeans, .12, [x * .15, .55, .14], [x * .13, .95, -.04], who); boxAt(who, .24, .14, .42, dark, x * .25, .07, .13); }
    boxAt(who, .13, .09, .03, skin, -.14, .56, .26); // hole in the knee
    limb(hoodie, .25, [0, .9, -.05], [0, 1.55, .14], who); ball(hoodie, .29, 0, 1.5, .06);
    boxAt(who, .15, .13, .04, lam('#8a5a30'), .1, 1.22, .3); boxAt(who, .11, .15, .04, lam('#3a3a34'), -.12, 1.42, .34); // patches
    // one arm hangs, the other scratches at his neck
    limb(hoodie, .09, [-.27, 1.5, .1], [-.42, 1.08, .12], who); limb(skin, .055, [-.42, 1.08, .12], [-.4, .72, .22], who); ball(skin, .08, -.4, .7, .23);
    limb(hoodie, .09, [.27, 1.5, .1], [.5, 1.2, .3], who); limb(skin, .055, [.5, 1.2, .3], [.2, 1.62, .42], who); ball(skin, .08, .2, 1.63, .41);
    const head = new THREE.Group(); head.position.set(0, 1.86, .3); head.rotation.set(.16, 0, -.2); who.add(head);
    ball(skin, .25, 0, 0, 0, head).scale.set(.92, 1.14, .92);
    for (const x of [-.095, .095]) { ball(shade, .078, x, .035, .195, head).scale.z = .5; ball(lam('#e8c8b8'), .045, x, .04, .232, head); ball(red, .022, x, .035, .275, head); boxAt(head, .13, .035, .05, skin, x, .082, .25); }
    ball(skin, .045, .01, -.04, .24, head); boxAt(head, .15, .035, .03, dark, .01, -.135, .21).rotation.z = .18;
    for (let k = 0; k < 34; k++) { const a = k * 2.4; boxAt(head, .014, .014, .014, stubble, Math.sin(a) * .13 * ((k % 5) / 4), -.17 - (k % 3) * .025, .2 - (k % 3) * .015); }
    for (let k = 0; k < 17; k++) { const a = .95 + k / 16 * (Math.PI * 2 - 1.9), len = .3 + (k * 7 % 5) * .07, s = boxAt(head, .035, len, .035, hair, Math.sin(a) * .25, .11 - len / 2, Math.cos(a) * .24); s.rotation.z = ((k % 3) - 1) * .16; }
    for (const [x, len] of [[-.15, .17], [.06, .11], [.13, .21]]) boxAt(head, .028, len, .02, hair, x, .2 - len / 2, .235).rotation.z = x * -1.5;
    const toque = lam('#7a3a2a'); add(new THREE.SphereGeometry(.265, 14, 8, 0, Math.PI * 2, 0, 1.25), toque, 0, .08, 0, head); const flop = add(new THREE.ConeGeometry(.15, .36, 9), toque, -.08, .36, -.12, head); flop.rotation.set(-.8, 0, .5);
    boxAt(who, .3, .24, .2, lam('#c8b890'), -.42, .72, .34); // the goods
    signBoard('PSST...', '', '#15130f', '#8fe07a', 2.6, .72, 0, 2.95, 0, who);
  }
  function bigStore(frac, sgn, name, bg, fg) { const i = Math.floor(frac * N), c = at(i, sgn * (26 + wide)), g = new THREE.Group(); g.position.set(c.x, 0, c.z); faceRoad(g, i, sgn); group.add(g); clear.push({ x: c.x, z: c.z, r: 18 });
    boxAt(g, 24, 8, 10, lam('#c9c6bd'), 0, 4, 0); boxAt(g, 24.2, 1.6, 10.2, lam(bg), 0, 7.4, 0); signBoard(name, '', bg, fg, 14, 3.5, 0, 6.4, 5.15, g); boxAt(g, 5, 3, .2, lam('#8fb8cc', { emissive: '#304858' }), 0, 1.5, 5.05);
    const lot = at(i, sgn * (13 + wide)); for (let k = -3; k <= 3; k++) { const p = at(i + k * 3, sgn * (12.5 + wide)); boxAt(group, 1.8, .9, 3.2, lam(['#b23a2a', '#3a6ea8', '#ddd', '#333', '#5d7a3a'][(k + 3) % 5]), p.x, .7, p.z).rotation.y = g.rotation.y; } clear.push({ x: lot.x, z: lot.z, r: 11 }); }

  function autoShop(frac, sgn) { const i = Math.floor(frac * N), c = at(i, sgn * 18), g = new THREE.Group(); g.position.set(c.x, 0, c.z); faceRoad(g, i, sgn); group.add(g); T.AUTO = { i, x: c.x, z: c.z }; clear.push({ x: c.x, z: c.z, r: 15 });
    boxAt(g, 13, 4.4, 6, lam('#7d8894'), 0, 2.2, 0); boxAt(g, 13.4, .35, 6.4, lam('#c8352a'), 0, 4.55, 0);
    for (const x of [-3.6, .2]) { boxAt(g, 3.2, 2.9, .1, lam('#2a2e34'), x, 1.45, 3.02); for (let k = 0; k < 4; k++) boxAt(g, 3.2, .06, .14, lam('#9aa2aa'), x, .6 + k * .65, 3.04); }
    boxAt(g, 1.3, 2.3, .1, lam('#c8352a'), 4.6, 1.15, 3.03); signBoard("BANNER'S AUTO SHOP", 'TYRES · PAINT · POWER', '#10203a', '#ffd54a', 11, 2.75, 0, 6.1, 2.6, g);
    for (let k = 0; k < 4; k++) add(new THREE.TorusGeometry(.55, .25, 8, 16), lam('#141414'), 7.6, .25 + k * .48, 2.6, g).rotation.x = Math.PI / 2; }
  if (id === 'village') autoShop(.6, -1);
  if (id === 'victoria') victoria();
  function victoria() {
    const stone = lam('#b8b0a0'), copper = lam('#4a9a82'), brick = lam('#9a4a38'), glow = basicMat('#ffe6a0');
    const place = (frac, sgn, dist, r) => { const i = Math.floor(frac * N), c = at(i, sgn * (HALF + dist)), g = new THREE.Group(); g.position.set(c.x, 0, c.z); faceRoad(g, i, sgn); group.add(g); clear.push({ x: c.x, z: c.z, r }); return g; };
    const p = place(.12, -1, 26, 28); boxAt(p, 30, 8, 9, stone, 0, 4, 0); for (const x of [-17, 17]) { boxAt(p, 6, 10, 10, stone, x, 5, 0); add(new THREE.SphereGeometry(3, 14, 8, 0, 7, 0, 1.6), copper, x, 10, 0, p); }
    boxAt(p, 9, 12, 10, stone, 0, 6, .2); add(new THREE.SphereGeometry(4.6, 18, 12, 0, 7, 0, 1.6), copper, 0, 12, .2, p); add(new THREE.CylinderGeometry(.5, .7, 3, 8), copper, 0, 17.5, .2, p); add(new THREE.SphereGeometry(.6, 8, 6), lam('#e8b820'), 0, 19.4, .2, p);
    for (let x = -14; x <= 14; x += 1) add(new THREE.SphereGeometry(.14, 6, 5), glow, x, 8.2, 4.6, p); for (let x = -13; x <= 13; x += 2.6) boxAt(p, 1, 2.6, .1, glow, x, 3.2, 4.55);
    signBoard('PARLIAMENT BUILDINGS', '', '#2a2a30', '#ffe6a0', 12, 3, 0, 2, 11, p);
    const e = place(.28, 1, 24, 24); boxAt(e, 26, 14, 9, brick, 0, 7, 0); for (const x of [-9, 0, 9]) { const r = add(new THREE.ConeGeometry(5.4, 6, 4), copper, x, 17, 0, e); r.rotation.y = Math.PI / 4; }
    for (let y = 2; y < 13; y += 2.6) for (let x = -11; x <= 11; x += 2.4) boxAt(e, 1, 1.4, .1, glow, x, y, 4.55); signBoard('THE EMPRESS', '', '#20301f', '#ffe6a0', 10, 2.5, 0, 1.8, 7, e);
    // downtown: shop fronts crowd in on both sides for the second half of the lap
    const fronts = ['#c89078', '#8aa0b8', '#d8cfc0', '#9a5a48', '#7a8a6a', '#b8a0b0'].map(c => lam(c)), win = basicMat('#cfe4f0');
    for (let f = .4, k = 0; f < .97; f += 9 / LEN, k++) for (const sgn of [-1, 1]) { const h = 5 + (k * 7 + (sgn > 0 ? 3 : 0)) % 9, g = place(f, sgn, 7.5, 6); boxAt(g, 7.6, h, 5, fronts[(k + (sgn > 0 ? 2 : 0)) % 6], 0, h / 2, 0); boxAt(g, 6.4, 1.7, .08, win, 0, 1.3, 2.53); for (let y = 3.6; y < h - .8; y += 2.2) boxAt(g, 6, 1, .06, win, 0, y, 2.52); }
    add(new THREE.PlaneGeometry(900, 200), lam('#3a6a8a', { emissive: '#10283a' }), mx, .0, box.z1 + 130, group).rotation.x = -Math.PI / 2; clear.push({ x: mx, z: box.z1 + 130, r: 105 });
  }
  if (id === 'upsooke') { shop(.22, -1, 'castle'); shop(.68, 1, 'buffys'); }
  if (id === 'village') { shop(.4, -1, 'village'); shop(.85, 1, 'buffys');
    for (let k = 0; k < 16; k++) { const f = .03 + k * .06; if (Math.abs(f - .4) < .08 || Math.abs(f - .85) < .08 || Math.abs(f - .6) < .08) continue; const i = Math.floor(f * N), sgn = k % 2 ? 1 : -1, c = at(i, sgn * 15), g = new THREE.Group(); g.position.set(c.x, 0, c.z); faceRoad(g, i, sgn); group.add(g); clear.push({ x: c.x, z: c.z, r: 6 });
      boxAt(g, 6, 3, 5, lam(['#d8cfc0', '#8aa8c0', '#c89078', '#a8c098', '#e0d090'][k % 5]), 0, 1.5, 0); const r = add(new THREE.ConeGeometry(4.6, 2, 4), lam(['#5a3a2a', '#3a4a5a', '#7a2a20'][k % 3]), 0, 4, 0, g); r.rotation.y = Math.PI / 4; boxAt(g, 1, 1.8, .1, lam('#4a2c18'), 0, .9, 2.52); }
    add(new THREE.PlaneGeometry(500, 160), lam('#3a6a8a', { emissive: '#10283a' }), mx, 0, box.z1 + 108, group).rotation.x = -Math.PI / 2; clear.push({ x: mx, z: box.z1 + 108, r: 90 }); }
  if (id === 'langford') { [['MEGA MART', '#1f4f9a', '#ffffff'], ['BUILDER BARN', '#e0701a', '#ffffff'], ['BULK BARGAINS', '#b02020', '#ffffff'], ['FURNITURE CITY', '#202020', '#ffd54a'], ['PET PALACE', '#2a7a4a', '#ffffff'], ['GADGET WORLD', '#5a2a8a', '#ffffff']].forEach(([n, b, f], k) => bigStore(.08 + k * .16, k % 2 ? 1 : -1, n, b, f)); }

  // scenery, scattered beside the road
  const M4 = new THREE.Matrix4(), Q = new THREE.Quaternion(), E = new THREE.Euler(), V = new THREE.Vector3(), S3 = new THREE.Vector3();
  function scatter(geo, mat, n, min, max, place) { const im = new THREE.InstancedMesh(geo, mat, n); let c = 0, tries = 0; while (c < n && tries++ < n * 8) { const i = Math.floor(rnd(0, N)), p = at(i, rnd(min, max) * (Math.random() < .5 ? -1 : 1)); if (roadDist(p.x, p.z) < min - .5 || clear.some(o => Math.hypot(o.x - p.x, o.z - p.z) < o.r)) continue;
      const [y, s, rx, ry, rz, sy] = place(); Q.setFromEuler(E.set(rx, ry, rz)); M4.compose(V.set(p.x, y, p.z), Q, S3.set(s, sy ?? s, s)); im.setMatrixAt(c++, M4); } im.count = c; group.add(im); }
  const cut = id === 'boneyard';
  if (cut) { scatter(new THREE.CylinderGeometry(.42, .55, .7, 9), [BARK, CUT, CUT], 700, HALF + 2.2, 34, () => { const s = rnd(.5, 1.4); return [.3 * s, s, 0, rnd(0, 6), 0]; });
    scatter(new THREE.CylinderGeometry(.18, .22, 4, 7), DRY, 420, HALF + 3, 32, () => [rnd(.15, .6), rnd(.6, 1.2), Math.PI / 2 + rnd(-.2, .2), 0, rnd(0, 6)]); }
  scatter(new THREE.ConeGeometry(.9, 1, 6), lam('#5f6b36'), 500, HALF + 2, 30, () => [.2, rnd(.4, .9), 0, rnd(0, 6), 0, rnd(.4, .8)]);
  scatter(new THREE.ConeGeometry(2.2, 9, 8), PINE, cut ? 45 : id === 'upsooke' ? 420 : id === 'victoria' ? 60 : 110, HALF + 9, 38, () => { const s = rnd(.6, 1.2); return [4.5 * s + 1, s, 0, 0, 0]; });
  scatter(new THREE.ConeGeometry(3, 12, 7), lam('#1c3426'), 700, 40, 75, () => { const s = rnd(.8, 1.4); return [6 * s, s, 0, 0, 0]; });
  for (let i = 0; i < 14; i++) { const a = i / 14 * Math.PI * 2, far = Math.max(box.x1 - box.x0, box.z1 - box.z0) / 2 + 170, m = add(new THREE.SphereGeometry(1, 20, 10, 0, Math.PI * 2, 0, Math.PI / 2), lam('#3c4a3a'), mx + Math.cos(a) * far, -2, mz + Math.sin(a) * far, group); m.scale.set(rnd(50, 80), rnd(20, 45), rnd(50, 80)); }
  if (cut || id === 'upsooke') for (const [f, off] of [[.16, -10], [.47, 10.5], [.78, -10.5]]) { const i = Math.floor(f * N), p = at(i, off), g = new THREE.Group(); g.position.set(p.x, 0, p.z); g.rotation.y = Math.atan2(DIR[i].x, DIR[i].z); group.add(g);
    for (let r = 0; r < 3; r++) for (let k = 0; k < 4 - r; k++) add(new THREE.CylinderGeometry(.45, .45, 7, 10), [BARK, CUT, CUT], (k - (3 - r) / 2) * .92, .45 + r * .8, 0, g).rotation.x = Math.PI / 2; }

  // potholes and mud
  { const water = lam('#35291d', { emissive: '#0d1216' }), rim = lam(def.road === 'paved' ? '#2a2a2e' : '#8a785c'), mud = lam('#4a3522');
    let seed = 7; const r = () => (seed = seed * 16807 % 2147483647) / 2147483647;
    for (let i = 40; i < N - 20; i += Math.floor((13 + r() * 16) / def.holes)) { const n = r() < .25 ? 2 : 1; for (let k = 0; k < n; k++) { const p = at(i + k * 5, (r() * 2 - 1) * (HALF - 1.3)), s = .75 + r() * .65;
      add(new THREE.CircleGeometry(s, 14), water, p.x, .03, p.z, group).rotation.x = -Math.PI / 2; add(new THREE.RingGeometry(s, s + .3, 14), rim, p.x, .025, p.z, group).rotation.x = -Math.PI / 2; T.HOLES.push({ x: p.x, z: p.z, r: s, i: (i + k * 5) % N }); } }
    if (cut) for (const f of [.21, .56, .86]) { const p = at(Math.floor(f * N), f === .56 ? 2 : -2); add(new THREE.CircleGeometry(3.4, 20), mud, p.x, .02, p.z, group).rotation.x = -Math.PI / 2; T.MUD.push({ x: p.x, z: p.z, r: 3.4 }); } }

  // the start and finish
  { const line = canvas(256, 32, g => { for (let x = 0; x < 16; x++) for (let y = 0; y < 2; y++) { g.fillStyle = (x + y) % 2 ? '#111' : '#eee'; g.fillRect(x * 16, y * 16, 16, 16); } });
    const g = new THREE.Group(); g.position.set(PTS[0].x, 0, PTS[0].z); g.rotation.y = Math.atan2(DIR[0].x, DIR[0].z); group.add(g);
    add(new THREE.PlaneGeometry(HALF * 2, 1.4), new THREE.MeshBasicMaterial({ map: line }), 0, .04, 0, g).rotation.x = -Math.PI / 2;
    for (const x of [-HALF - .6, HALF + .6]) add(new THREE.CylinderGeometry(.2, .26, 6, 8), BARK, x, 3, 0, g);
    signBoard(def.name.toUpperCase(), '', '#8a6236', '#fff3d6', HALF * 2 + 1.2, 2.6, 0, 5.2, 0, g).rotation.y = Math.PI; }

  // the party at the Boneyard: pallet fires, people round them, the odd fight
  if (cut) {
    const fire = (x, z) => { const g = new THREE.Group(); g.position.set(x, 0, z); group.add(g);
      for (let k = 0; k < 4; k++) { const p = new THREE.Group(); p.position.y = .15 + k * .3; p.rotation.set(rnd(-.15, .15), k * .7, rnd(-.15, .15)); g.add(p); for (let s = -2; s <= 2; s++) add(new THREE.BoxGeometry(1.9, .08, .26), CUT, 0, .1, s * .4, p); for (const s of [-.8, 0, .8]) add(new THREE.BoxGeometry(.14, .14, 1.9), DRY, s, 0, 0, p); }
      for (let k = 0; k < 9; k++) { const f = add(new THREE.ConeGeometry(rnd(.25, .5), rnd(1.2, 2.6), 7), new THREE.MeshBasicMaterial({ color: ['#ff6a1a', '#ffb02a', '#ffe06a'][k % 3], transparent: true, opacity: .82, depthWrite: false }), rnd(-.6, .6), 2, rnd(-.6, .6), g); f.userData.ph = rnd(0, 7); T.FLAMES.push(f); }
      const l = new THREE.PointLight('#ff8a2a', 40, 22); l.position.set(0, 2.5, 0); g.add(l); };
    const who = ['stef', 'leanne', 'dylan', 'jamie', 'kaylee', 'ryan', 'danni', 'cayden', 'tawni', 'imogen', 'kane', 'quin'];
    const guest = (c, x, z, ph, scrap) => { const m = standee(c, 1.8, group); m.position.set(x, .9, z); T.GUESTS.push({ m, x, z, ph, scrap }); };
    for (const [n, off] of [[0, -12], [1, 13]]) { const c = at(14, off); fire(c.x, c.z); for (let k = 0; k < 6; k++) { const a = k / 6 * Math.PI * 2 + .4; guest(who[n * 6 + k], c.x + Math.cos(a) * 2.9, c.z + Math.sin(a) * 2.9, rnd(0, 7)); } }
    const f3 = at(Math.floor(N / 2), 12); fire(f3.x, f3.z);
    const s = at(34, 10.5); guest('joe', s.x, s.z, 0, 1); guest('ross', s.x + .8, s.z, 0, -1);
    for (const [i, off] of [[6, 9], [24, -9], [30, -10.5]]) { const p = at(i, off); add(new THREE.BoxGeometry(.9, .55, .55), lam('#c0392b'), p.x, .28, p.z, group); add(new THREE.BoxGeometry(.95, .14, .6), lam('#f4f4f4'), p.x, .62, p.z, group); }
  }
  return T;
}
export function destroy(scene, T) { scene.remove(T.group); T.group.traverse(o => { if (o.geometry) o.geometry.dispose(); }); }
