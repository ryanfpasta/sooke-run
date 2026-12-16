// Loads and prepares the free CC0 3D models (Quaternius Modular SciFi MegaKit + Sci-Fi Essentials Kit) for the shoot-up game.
// The Quest 2 gets plain lit materials with colour, glow and baked-style ambient occlusion; the Quest 3 / PC also gets normal maps.
import { THREE, SAVE } from './core.js';
import { GLTFLoader } from 'three/addons/loaders/GLTFLoader.js';
import { clone as cloneSkinned } from 'three/addons/utils/SkeletonUtils.js';

export const GFX = { hq: /Quest 3|Quest Pro/i.test(navigator.userAgent) || /[?&]hq\b/.test(location.search) };
if (/[?&]lq\b/.test(location.search)) GFX.hq = false;
const loader = new GLTFLoader().setPath('shoot/m/');
const cache = new Map(), pending = new Map(), MATS = new Map();

function adapt(m) {
  const key = [m.name, m.map && m.map.name, m.normalMap && m.normalMap.name, m.emissiveMap && m.emissiveMap.name].join('|');
  if (MATS.has(key)) { for (const k of ['map', 'normalMap', 'metalnessMap', 'emissiveMap']) if (m[k] && m[k].source) { try { m[k].source.data.close && m[k].source.data.close(); } catch (e) {} m[k].dispose(); } return MATS.get(key); }
  const o = { color: m.color, map: m.map, side: m.side === THREE.DoubleSide ? THREE.DoubleSide : THREE.FrontSide, transparent: m.transparent, opacity: m.opacity, alphaTest: m.alphaTest };
  if (m.emissiveMap) { o.emissiveMap = m.emissiveMap; o.emissive = new THREE.Color(1, 1, 1); o.emissiveIntensity = 1.4; } else if (m.emissive && (m.emissive.r + m.emissive.g + m.emissive.b) > 0) { o.emissive = m.emissive; o.emissiveIntensity = m.emissiveIntensity; }
  if (GFX.hq && m.normalMap) { o.normalMap = m.normalMap; o.normalScale = new THREE.Vector2(.8, .8); }
  if (m.metalnessMap) { o.aoMap = m.metalnessMap; o.aoMapIntensity = .85; } // the ORM texture's red channel is the ambient occlusion
  const out = new THREE.MeshLambertMaterial(o); out.name = m.name; MATS.set(key, out); return out;
}

export function load(name) {
  if (cache.has(name)) return Promise.resolve(cache.get(name));
  if (pending.has(name)) return pending.get(name);
  const p = new Promise(res => loader.load(name + '.gltf', g => {
    g.scene.traverse(o => { if (o.isMesh) { o.material = Array.isArray(o.material) ? o.material.map(adapt) : adapt(o.material); o.frustumCulled = true; o.castShadow = o.receiveShadow = false; } });
    const e = { scene: g.scene, anims: g.animations || [] }; cache.set(name, e); res(e);
  }, undefined, err => { console.warn('model failed', name, err); const e = { scene: new THREE.Group(), anims: [] }; cache.set(name, e); res(e); }));
  pending.set(name, p); return p;
}
export const loadAll = names => Promise.all([...new Set(names)].map(load));
// a fresh copy of a loaded model (skinned models are cloned with their skeleton); returns a Group with .userData.anims
export function make(name) {
  const e = cache.get(name); if (!e) return new THREE.Group(); const g = new THREE.Group(); const c = cloneSkinned(e.scene); g.add(c); g.userData.anims = e.anims; g.userData.model = c; return g;
}

// Joins all the static meshes under a group into a few big meshes (one per material), so a whole level is a handful of draw calls.
export function mergeStatic(root, opt = {}) {
  root.updateMatrixWorld(true); const inv = new THREE.Matrix4().copy(root.matrixWorld).invert(), buckets = new Map(), nm = new THREE.Matrix3();
  root.traverse(o => { if (!o.isMesh || o.isSkinnedMesh) return; const g = o.geometry, mats = Array.isArray(o.material) ? o.material : [o.material]; const m4 = new THREE.Matrix4().multiplyMatrices(inv, o.matrixWorld); nm.getNormalMatrix(m4);
    const groups = g.groups && g.groups.length ? g.groups : [{ start: 0, count: g.index ? g.index.count : g.attributes.position.count, materialIndex: 0 }];
    for (const gr of groups) { const mat = mats[gr.materialIndex || 0]; let b = buckets.get(mat); if (!b) { b = { mat, pos: [], nor: [], uv: [], idx: [], n: 0 }; buckets.set(mat, b); }
      const P = g.attributes.position, N = g.attributes.normal, U = g.attributes.uv, I = g.index; const used = new Map(); const v = new THREE.Vector3();
      const addV = i => { let k = used.get(i); if (k !== undefined) return k; k = b.n++; used.set(i, k); v.fromBufferAttribute(P, i).applyMatrix4(m4); b.pos.push(v.x, v.y, v.z); if (N) { v.fromBufferAttribute(N, i).applyMatrix3(nm).normalize(); b.nor.push(v.x, v.y, v.z); } else b.nor.push(0, 1, 0); if (U) b.uv.push(U.getX(i), U.getY(i)); else b.uv.push(0, 0); return k; };
      for (let t = gr.start; t < gr.start + gr.count; t += 3) { const a = I ? I.getX(t) : t, c = I ? I.getX(t + 1) : t + 1, d = I ? I.getX(t + 2) : t + 2; b.idx.push(addV(a), addV(c), addV(d)); } }
    o.visible = false; });
  const out = new THREE.Group();
  for (const b of buckets.values()) { const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.Float32BufferAttribute(b.pos, 3)); g.setAttribute('normal', new THREE.Float32BufferAttribute(b.nor, 3)); g.setAttribute('uv', new THREE.Float32BufferAttribute(b.uv, 2)); g.setIndex(b.n > 65535 ? new THREE.Uint32BufferAttribute(b.idx, 1) : new THREE.Uint16BufferAttribute(b.idx, 1)); g.computeBoundingSphere(); g.computeBoundingBox();
    const m = new THREE.Mesh(g, b.mat); m.matrixAutoUpdate = false; out.add(m); }
  return out;
}
