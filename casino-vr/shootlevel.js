// Builds a level from an ASCII map of 4 m cells using the Modular SciFi MegaKit, and answers collision / line-of-sight questions about it.
// Legend: ' ' void | '.' floor | 'S' player start | digits '1'-'9' = sliding doors (open/closed at runtime) | any other letter = floor with a marker you can look up in level.marks
import { THREE } from './core.js';
import * as K from './shootkit.js';
import { addGrime } from './shootgrime.js';

export const CELL = 4, WALL_IN = 1.56, HEIGHT = 5;
export const PIECES = ['WallAstra_Straight', 'WallAstra_Straight_Window', 'WallBand_Straight', 'TopSimple_Straight', 'TopCables_Straight', 'TopPlastic_Straight', 'Platform_Metal', 'Platform_Metal2', 'Platform_DarkPlates', 'Door_Frame_A', 'Door_Frame_Square', 'Door_Metal', 'Door_Simple',
  'Column_Astra', 'Column_Round', 'Prop_Light_Wide', 'Prop_Light_Small', 'Prop_Vent_Big', 'Prop_Computer', 'Prop_AccessPoint', 'Prop_Crate3', 'Prop_Crate4', 'Prop_Barrel_Large', 'Prop_Cable_1', 'Prop_Fan_Small', 'ShortWall_Metal2_Straight', 'ShortWall_DarkMetal2_Straight', 'WallAstra_Corner_Square_Inner', 'WallAstra_Corner_Square_Outer'];

export function parse(rows) {
  const h = rows.length, w = Math.max(...rows.map(r => r.length)), cells = [], marks = {}, doors = {};
  for (let j = 0; j < h; j++) { cells.push([]); for (let i = 0; i < w; i++) { const ch = rows[j][i] || ' '; const c = { ch, floor: ch !== ' ', door: null }; if (/[1-9]/.test(ch)) { c.door = { id: ch, open: 0, target: 0, i, j }; doors[ch] = c.door; }
      if (/[A-Za-z]/.test(ch)) (marks[ch] = marks[ch] || []).push({ i, j, x: i * CELL, z: j * CELL }); cells[j].push(c); } }
  return { rows, w, h, cells, marks, doors };
}
const cellAt = (L, x, z) => { const i = Math.round(x / CELL), j = Math.round(z / CELL); return (j >= 0 && j < L.h && i >= 0 && i < L.w) ? L.cells[j][i] : null; };
export const isFloor = (c) => !!c && c.floor && !(c.door && c.door.open < .55);

// can a body of radius r stand at (x,z)? (walls sit 1.56 m in from the cell edge; closed doors count as walls)
export function canStand(L, x, z, r = .35) {
  const c = cellAt(L, x, z); if (!isFloor(c)) return false;
  const i = Math.round(x / CELL), j = Math.round(z / CELL), lx = x - i * CELL, lz = z - j * CELL, lim = WALL_IN - r, nb = (di, dj) => { const cc = (j + dj >= 0 && j + dj < L.h && i + di >= 0 && i + di < L.w) ? L.cells[j + dj][i + di] : null; return isFloor(cc); };
  if (!nb(-1, 0) && lx < -lim) return false; if (!nb(1, 0) && lx > lim) return false; if (!nb(0, -1) && lz < -lim) return false; if (!nb(0, 1) && lz > lim) return false;
  // diagonal corners
  if (nb(-1, 0) && nb(0, -1) && !nb(-1, -1) && lx < -lim && lz < -lim) return false; if (nb(1, 0) && nb(0, -1) && !nb(1, -1) && lx > lim && lz < -lim) return false;
  if (nb(-1, 0) && nb(0, 1) && !nb(-1, 1) && lx < -lim && lz > lim) return false; if (nb(1, 0) && nb(0, 1) && !nb(1, 1) && lx > lim && lz > lim) return false;
  for (const p of L.props) if (p.solid && p.on !== false) { const dx = x - p.x, dz = z - p.z; if (Math.abs(dx) < p.hx + r && Math.abs(dz) < p.hz + r) return false; }
  return true;
}
// moves a body with wall sliding; returns the new position
export function slide(L, x, z, dx, dz, r = .35) {
  if (canStand(L, x + dx, z + dz, r)) return [x + dx, z + dz]; if (canStand(L, x + dx, z, r)) return [x + dx, z]; if (canStand(L, x, z + dz, r)) return [x, z + dz]; return [x, z];
}
// is the point (in level coordinates) inside solid geometry? (used by bolts and sight lines; props only count up to their height)
export function solidAt(L, x, y, z) {
  if (y < 0 || y > HEIGHT) return true; const c = cellAt(L, x, z); if (!isFloor(c)) return true;
  const i = Math.round(x / CELL), j = Math.round(z / CELL), lx = x - i * CELL, lz = z - j * CELL, nb = (di, dj) => { const cc = (j + dj >= 0 && j + dj < L.h && i + di >= 0 && i + di < L.w) ? L.cells[j + dj][i + di] : null; return isFloor(cc); };
  if (!nb(-1, 0) && lx < -WALL_IN) return true; if (!nb(1, 0) && lx > WALL_IN) return true; if (!nb(0, -1) && lz < -WALL_IN) return true; if (!nb(0, 1) && lz > WALL_IN) return true;
  for (const p of L.props) if (p.solid && p.on !== false && y < p.h && Math.abs(x - p.x) < p.hx && Math.abs(z - p.z) < p.hz) return true;
  return false;
}
// first solid point along a ray, or null. Steps of 0.25 m.
export function raycast(L, o, d, max) { const s = .25, p = new THREE.Vector3(); for (let t = s; t < max; t += s) { p.copy(o).addScaledVector(d, t); if (solidAt(L, p.x, p.y, p.z)) { const q = p.clone().addScaledVector(d, -s * .5); return { t, point: q, hitPoint: p.clone() }; } } return null; }
export const hasLOS = (L, a, b) => { const d = new THREE.Vector3().subVectors(b, a), len = d.length(); if (len < .01) return true; d.divideScalar(len); return !raycast(L, a, d, len); };

// ---- building ----
const rnd = (() => { let s = 5; return () => (s = (s * 16807) % 2147483647) / 2147483647; })();
export function build(rows, opt = {}) {
  const L = parse(rows); L.props = []; L.lights = []; L.root = new THREE.Group(); const rooms = new Map(); const roomOf = (i, j) => { const k = Math.floor(i / 5) + ',' + Math.floor(j / 5); let g = rooms.get(k); if (!g) { g = new THREE.Group(); rooms.set(k, g); } return g; };
  const place = (parent, name, x, y, z, ry = 0, rx = 0) => { const p = K.make(name); p.position.set(x, y, z); p.rotation.set(rx, ry, 0); parent.add(p); return p; };
  for (let j = 0; j < L.h; j++) for (let i = 0; i < L.w; i++) { const c = L.cells[j][i]; if (!c.floor) continue; const g = roomOf(i, j), x = i * CELL, z = j * CELL;
    place(g, (i + j) % 3 === 0 ? 'Platform_Metal2' : 'Platform_Metal', x, 0, z); place(g, 'Platform_Metal', x, HEIGHT, z, 0, Math.PI); // floor and ceiling
    const nb = (di, dj) => (j + dj >= 0 && j + dj < L.h && i + di >= 0 && i + di < L.w) ? L.cells[j + dj][i + di].floor : false;
    const wallAt = (ry, k) => { const wall = place(g, (i * 7 + j * 3 + k) % 5 === 0 ? 'WallAstra_Straight_Window' : (i * 5 + j + k) % 4 === 0 ? 'WallBand_Straight' : 'WallAstra_Straight', x, 0, z, ry); place(g, ['TopSimple_Straight', 'TopCables_Straight', 'TopPlastic_Straight'][(i + j + k) % 3], x, 0, z, ry);
      if ((i * 3 + j + k) % 7) { const logos = []; wall.traverse(o => { if (o.isMesh && /Decal/.test(o.material.name)) logos.push(o); }); for (const o of logos) o.removeFromParent(); } }; // a logo here and there, not on every panel
    if (!nb(-1, 0)) wallAt(0, 0); if (!nb(1, 0)) wallAt(Math.PI, 1); if (!nb(0, -1)) wallAt(-Math.PI / 2, 2); if (!nb(0, 1)) wallAt(Math.PI / 2, 3);
    if (c.door) { /* the door frame and leaves are placed below */ } }
  // doors: a frame across the doorway and two sliding leaves
  for (const id in L.doors) { const d = L.doors[id], x = d.i * CELL, z = d.j * CELL; const horizontal = !(L.cells[d.j][d.i - 1] && L.cells[d.j][d.i - 1].floor && L.cells[d.j][d.i + 1] && L.cells[d.j][d.i + 1].floor); // door leaves block movement along x if neighbours are east-west
    const along = (L.cells[d.j][d.i - 1] && L.cells[d.j][d.i - 1].floor) || (L.cells[d.j][d.i + 1] && L.cells[d.j][d.i + 1].floor); const ry = along ? Math.PI / 2 : 0; const g = new THREE.Group(); g.position.set(x, 0, z); g.rotation.y = ry; L.root.add(g); d.group = g; void horizontal;
    const fr = K.make('Door_Frame_A'); g.add(fr); const a = K.make('Door_Metal'), b = K.make('Door_Metal'); b.rotation.y = Math.PI; g.add(a, b); d.leaves = [a, b]; d.ry = ry; }
  for (const g of rooms.values()) { const merged = K.mergeStatic(g); addGrime(merged); L.root.add(merged); }
  return L;
}
export function updateDoors(L, dt) { for (const id in L.doors) { const d = L.doors[id]; d.open += (d.target - d.open) * Math.min(1, dt * 4); if (Math.abs(d.target - d.open) < .005) d.open = d.target; const s = d.open * 1.9; if (d.leaves) { d.leaves[0].position.x = -s; d.leaves[1].position.x = s; } } }
export function addProp(L, name, x, y, z, ry, opt = {}) { const p = K.make(name); p.position.set(x, y, z); p.rotation.y = ry || 0; if (opt.scale) p.scale.setScalar(opt.scale); L.root.add(p); const rec = Object.assign({ x, z, hx: .5, hz: .5, h: 1, solid: false, obj: p, on: true }, opt); L.props.push(rec); return rec; }
