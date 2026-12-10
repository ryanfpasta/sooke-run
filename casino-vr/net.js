// Play together: PeerJS (public PeerJS cloud). The host's headset relays messages to everyone.
import { THREE, STATIONS, RIG, WORLD, standee, hOf, onFrame, renderer, camera, HANDS, handPos, say, me, CNAME, mkCanvas, canvasTex, setStandeeImg } from './core.js';
export const NET = { on: false, host: false, code: '', id: 'me', status: '', handlers: {}, conns: [], names: {}, listeners: [] };
const PREFIX = 'pdcasino-vr-';
export function onNet(t, f) { (NET.handlers[t] = NET.handlers[t] || []).push(f); }
function dispatch(m) { (NET.handlers[m.t] || []).forEach(f => f(m)); }
export function send(m) { if (!NET.on) return; m.from = NET.id; const s = JSON.stringify(m); for (const c of NET.conns) if (c.open) try { c.send(s); } catch (e) {} }
function status(s) { NET.status = s; NET.listeners.forEach(f => f(s)); }
function wire(conn) {
  conn.on('open', () => { NET.conns.push(conn); NET.on = true; status(NET.host ? `Hosting table ${NET.code} · ${NET.conns.length + 1} players` : `Joined table ${NET.code}`); send({ t: 'hello', c: me() }); });
  conn.on('data', d => { let m; try { m = typeof d === 'string' ? JSON.parse(d) : d; } catch (e) { return; }
    if (NET.host) { const s = JSON.stringify(m); for (const c of NET.conns) if (c !== conn && c.open) try { c.send(s); } catch (e) {} }
    if (m.t === 'hello') { NET.names[m.from] = m.c; if (NET.host) say('pit_join', 'Pit Boss Bot', 'A new player has joined the table!'); }
    if (m.t === 'bye') dropAvatar(m.from);
    dispatch(m); });
  conn.on('close', () => { NET.conns = NET.conns.filter(c => c !== conn); if (NET.host) status(`Hosting table ${NET.code} · ${NET.conns.length + 1} players`); else status('Lost the host. Reload to rejoin.'); });
}
export function host() { if (!window.Peer) { status('Could not load the multiplayer library'); return; }
  NET.host = true; NET.code = String(1000 + Math.floor(Math.random() * 9000)); NET.id = 'p' + Math.random().toString(36).slice(2, 7);
  const peer = new window.Peer(PREFIX + NET.code, { debug: 0 }); NET.peer = peer; status('Opening a table...');
  peer.on('open', () => { NET.on = true; status(`Hosting table ${NET.code}. Family joins with this code.`); });
  peer.on('connection', c => wire(c)); peer.on('error', e => { if (e.type === 'unavailable-id') { peer.destroy(); host(); } else status('Multiplayer error: ' + e.type); }); }
export function join(code) { if (!window.Peer) { status('Could not load the multiplayer library'); return; }
  NET.host = false; NET.code = code; NET.id = 'p' + Math.random().toString(36).slice(2, 7); const peer = new window.Peer(undefined, { debug: 0 }); NET.peer = peer; status('Joining table ' + code + '...');
  peer.on('open', () => wire(peer.connect(PREFIX + code, { reliable: true }))); peer.on('error', e => status(e.type === 'peer-unavailable' ? `No table ${code} found. Check the code.` : 'Multiplayer error: ' + e.type)); }
addEventListener('pagehide', () => { send({ t: 'bye' }); });

// ---- avatars: everyone else shows up as their cast cutout plus two glowing hands ----
const AV = {};
function label(txt) { const [c, g] = mkCanvas(512, 96); g.fillStyle = 'rgba(22,8,14,.85)'; g.fillRect(0, 0, 512, 96); g.fillStyle = '#ffd54a'; g.font = '800 56px system-ui,sans-serif'; g.textAlign = 'center'; g.textBaseline = 'middle'; g.fillText(txt, 256, 50);
  return new THREE.Mesh(new THREE.PlaneGeometry(.5, .094), new THREE.MeshBasicMaterial({ map: canvasTex(c), transparent: true, depthWrite: false })); }
function avatar(id, c) { if (AV[id]) return AV[id]; const st = STATIONS.craps; const s = standee(st.grp, c, hOf(c), 0, 0); const tag = label(CNAME[c] || c); s.grp.add(tag); tag.position.y = hOf(c) + .12;
  const hand = () => { const m = new THREE.Mesh(new THREE.SphereGeometry(.04, 12, 10), new THREE.MeshBasicMaterial({ color: '#7fd3ff', transparent: true, opacity: .8 })); st.grp.add(m); return m; };
  return AV[id] = { s, c, tag, hands: [hand(), hand()], at: 'craps', last: 0 }; }
function dropAvatar(id) { const a = AV[id]; if (!a) return; a.s.grp.parent.remove(a.s.grp); a.hands.forEach(h => h.parent && h.parent.remove(h)); a.s.face = false; delete AV[id]; }
onNet('pose', m => { const a = avatar(m.from, m.c); if (a.c !== m.c) { a.c = m.c; setStandeeImg(a.s, m.c); }
  const st = STATIONS[m.at] || STATIONS.craps; if (a.s.grp.parent !== st.grp) { st.grp.add(a.s.grp); a.hands.forEach(h => st.grp.add(h)); }
  const [x, y, z] = m.h; a.s.grp.position.set(x, Math.max(0, y + .12 - hOf(a.c)), z); a.tag.lookAt(camW2());
  a.hands.forEach((h, i) => { const p = m.hd[i]; h.visible = !!p; if (p) h.position.set(p[0], p[1], p[2]); }); a.last = performance.now(); });
const _cw = new THREE.Vector3(); function camW2() { (renderer.xr.isPresenting ? renderer.xr.getCamera() : camera).getWorldPosition(_cw); return _cw; }
let poseT = 0;
onFrame(dt => { if (!NET.on) return; poseT -= dt; if (poseT > 0) return; poseT = 1 / 12;
  const st = STATIONS[RIG.at] || STATIONS.craps; const head = new THREE.Vector3(); (renderer.xr.isPresenting ? renderer.xr.getCamera() : camera).getWorldPosition(head); const h = st.grp.worldToLocal(head);
  const hd = HANDS.map(H => H.src ? st.grp.worldToLocal(handPos(H)).toArray().map(v => +v.toFixed(3)) : null);
  send({ t: 'pose', c: me(), at: st.name, h: h.toArray().map(v => +v.toFixed(3)), hd });
  for (const id in AV) if (performance.now() - AV[id].last > 15000) dropAvatar(id); });
