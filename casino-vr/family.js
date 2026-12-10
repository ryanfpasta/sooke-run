// Family standing around a table: they cheer, groan on a seven-out and hold up a hand for a high five.
import { person } from './life.js';
import { THREE, standee, hOf, me, say, sfx, rnd, pick, confetti, PICK, mkCanvas, canvasTex, pulseAll, CNAME, onFrame, camW, HANDS, renderer } from './core.js';

const NAMES = { stef: 'Stef', dylan: 'Dylan', leanne: 'Leanne', jamie: 'Jamie', imogen: 'Imogen', danni: 'Danni', ross: 'Ross', tawni: 'Tawni', joe: 'Joe' };
const VOICED = ['stef', 'dylan', 'leanne', 'jamie', 'imogen', 'danni', 'ross', 'tawni'];
const palmTex = (() => { const [c, g] = mkCanvas(256, 256); g.font = '200px serif'; g.textAlign = 'center'; g.textBaseline = 'middle'; g.fillText('✋', 128, 140); return canvasTex(c); })();

// spots: [x, z] in the station's local frame; returns a crowd controller
export function crowd(st, spots, opt = {}) {
  const skip = new Set([me(), ...(opt.skip || [])]); if (me() === 'nibs' || me() === 'ryan') { skip.add('nibs'); skip.add('ryan'); }
  // each table has its own people, so nobody shows up twice on the floor
  const who = (opt.who || VOICED).filter(c => !skip.has(c)).slice(0, spots.length);
  const people = who.map((c, i) => { const s = standee(st.grp, c, hOf(c), spots[i][0], spots[i][1]); person(s, c); return { c, s, hop: 0, slump: 0, x: spots[i][0], z: spots[i][1] }; });
  // the high-five hand: shows up near your right side after a win
  const palm = new THREE.Mesh(new THREE.PlaneGeometry(.2, .2), new THREE.MeshBasicMaterial({ map: palmTex, transparent: true, depthWrite: false, side: THREE.DoubleSide }));
  palm.visible = false; st.grp.add(palm); PICK.push(palm);
  const glow = new THREE.Mesh(new THREE.RingGeometry(.11, .14, 32), new THREE.MeshBasicMaterial({ color: '#ffd54a', transparent: true, opacity: .8, side: THREE.DoubleSide })); palm.add(glow);
  let hf = null;
  function highFive() { if (hf) return; const near = people.slice().sort((a, b) => Math.hypot(a.x - (opt.hfX || .7), a.z - 1.1) - Math.hypot(b.x - (opt.hfX || .7), b.z - 1.1))[0]; if (!near) return;
    hf = { p: near, t: 0 }; palm.visible = true; palm.position.set(opt.hfX || .55, 1.3, opt.hfZ || .95); say('hf_' + near.c, NAMES[near.c] || near.c, pick(['Up top!', 'High five!'])); near.hop = .6; }
  function slap(src) { if (!hf) return; const p = hf.p; hf = null; palm.visible = false; sfx('slap'); p.hop = 1; confetti(palm.getWorldPosition(new THREE.Vector3()), 50); if (src && src.src) pulseAll(.9, 90); }
  palm.userData.click = (hit, src) => slap(src);
  onFrame((dt, t) => {
    for (const p of people) { if (p.hop > 0) p.hop -= dt; if (p.slump > 0) p.slump -= dt;
      p.s.liftY = p.hop > 0 ? Math.abs(Math.sin(t * 10 + p.x * 3)) * .12 : 0;
      p.s.tilt = p.slump > 0 ? Math.sin(t * 3 + p.x) * .05 : 0; if (p.slump > 0) p.s.liftY = -.05; }
    if (hf) { hf.t += dt; palm.lookAt(camW); palm.scale.setScalar(1 + Math.sin(t * 8) * .08);
      // touch it with a controller or a real hand
      if (renderer.xr.isPresenting) for (const H of HANDS) { if (!H.src) continue; const hp = H.isHand ? (H.tips[2].visible ? H.tips[2].position : null) : H.grip.getWorldPosition(new THREE.Vector3()); if (hp && hp.distanceTo(palm.getWorldPosition(new THREE.Vector3())) < .17) { slap(H); break; } }
      if (hf && hf.t > 7) { hf = null; palm.visible = false; } }
  });
  return {
    people,
    cheer(big) { sfx('crowd', big ? 1.4 : .9); for (const p of people) p.hop = rnd(.8, 1.6); const p = pick(people); if (p) say('cheer_' + p.c, NAMES[p.c], p.c === 'imogen' ? "You're on fire!" : p.c === 'jamie' ? 'Woo hoo!' : p.c === 'danni' ? 'Woo! Nice one!' : 'Yes!', { ifQuiet: !big }); if (big || Math.random() < .5) setTimeout(highFive, 1400); },
    groan() { sfx('groan', 1.2); for (const p of people) p.slump = rnd(1.4, 2.4); const p = pick(people); if (p) say('gasp_' + p.c, NAMES[p.c], p.c === 'stef' ? 'Seven out? Are you kidding me?' : p.c === 'ross' ? 'Those dice owe me money.' : p.c === 'dylan' ? 'Ohhh, no!' : p.c === 'danni' ? 'Oh no!' : 'Ohhh!'); },
    hop(d = 1) { for (const p of people) p.hop = d; },
    highFive,
  };
}
export { CNAME };
