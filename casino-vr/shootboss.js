// The Sith duel: Darth Sanchez (final boss) and a double-bladed apprentice (mid-boss). A telegraphed saber duel:
//  - he winds up (glow and hum rise), swings; if your blade meets his you PARRY, he staggers and takes big damage;
//  - he deflects blaster bolts back at you while he is guarding, but not while he swings or is staggered;
//  - phase 2 adds Force-thrown crates (slice them or dodge), phase 3 adds a fast combo and calls for troopers.
import { THREE } from './core.js';
import { makeSaber, BLADE, segDist, segSeg, SS } from './saberx.js';
import { makeVoice } from './tts.js';

const V = new THREE.Vector3(), V2 = new THREE.Vector3();
const rnd = (a, b) => a + Math.random() * (b - a), pick = a => a[Math.floor(Math.random() * a.length)];
const SV = makeVoice({ kind: 'male', pitch: .35, rate: .8, npc: 'landlord' });
const ATT = { A: { clip: 'Sword_Regular_A', t0: .28, t1: .62, dmg: 16 }, B: { clip: 'Sword_Regular_B', t0: .28, t1: .62, dmg: 16 }, C: { clip: 'Sword_Regular_C', t0: .3, t1: .66, dmg: 20 }, combo: { clip: 'Sword_Regular_Combo', t0: .22, t1: .85, dmg: 14, multi: true } };

export function makeBoss(E, o = {}) {
  const L = E.L, h = E.HU.makeHuman('sith', { gun: false, photo: o.double ? null : 'img/ryan.webp' }), name = o.name || 'DARTH SANCHEZ', double = !!o.double;
  const e = { type: 'boss', boss: true, name, x: o.x, z: o.z, y: 0, yaw: o.yaw || 0, hp: o.hp || 700, max: o.hp || 700, r: .45, h, root: h.root, dead: false, state: 'intro', st: 0, phase: 1, cd: 1.2, strafe: 1, stT: 0, att: null, attT: 0, parried: false, hitDone: false, guardT: 0, stag: 0, projs: [], tele: 0, score: 3000, group: o.group || 'boss', tag: 'boss', hurt: 0, adds: false, lastQuip: 0 };
  const sab = makeSaber({ color: BLADE.red, len: double ? .85 : 1.1, double, toLocal: (w, out) => E.sw2l(w, out), parent: L.root, originW: E.origin, lightMax: 1.3, hum: .04, light: E.HQ });
  e.sab = sab; L.root.add(sab.trail); const hand = h.bones.handR; hand.add(sab.root); sab.root.position.set(0, 0, 0); sab.root.rotation.set(-Math.PI / 2, 0, 0); // blade up and forward out of the fist
  h.play('Sword_Idle'); h.root.position.set(e.x, 0, e.z); L.root.add(h.root); E.ENEMIES.push(e);
  const speak = (txt, ms = 4200) => { E.say('sith', txt, ms); if (E.now() - e.lastQuip > 4) { e.lastQuip = E.now(); try { SV.speak(txt); } catch (x) {} } };
  e.speak = speak;
  e.activate = () => { if (e.state !== 'intro') return; e.state = 'ignite'; e.st = 0; sab.ignite(); h.play('Idle_FoldArms_Loop'); };
  const dist = (pl) => Math.hypot(pl.x - e.x, pl.z - e.z);
  const clip = n => E.HU.clipNames().includes(n) ? n : 'Sword_Idle';
  function startAttack(kind) { const a = ATT[kind]; e.att = a; e.attKind = kind; e.attT = 0; e.state = 'attack'; e.parried = false; e.hitDone = false; e.hits = 0; const sp = 1 + (e.phase - 1) * .18; e.attSpeed = sp; e.attDur = Math.max(.5, h.dur(clip(a.clip))) / sp; h.play(clip(a.clip), { once: true, speed: sp, fade: .12, restart: true }); e.tele = 1; SS.swing(E.toW(V.set(e.x, 1.4, e.z)), .6); }
  function startForce() { e.state = 'force'; e.st = 0; e.thrown = false; h.play('Spell_Simple_Enter', { once: true, fade: .1, restart: true }); speak(pick(['Feel the Force!', 'Not so brave now!', 'Catch!']), 2200); e.tele = 1; }
  function crate() { const m = E.K.make('e_Prop_Crate'); m.scale.setScalar(.45); L.root.add(m); return m; }
  e.deflect = (b) => { if (e.dead || e.state === 'ignite' || e.state === 'intro') return false; if (e.state === 'attack' || e.state === 'stagger' || e.state === 'force') return false; if (Math.random() > (e.phase === 1 ? .8 : .92)) return false; // blocks the bolt with the saber and sends it back
    V.copy(E.playerL()); V.y -= .4; const dir = V2.copy(V).sub(b.p).normalize(); dir.x += rnd(-.08, .08); dir.y += rnd(-.04, .04); dir.z += rnd(-.08, .08); E.bolts().fire('enemy', b.p.clone(), dir.clone().normalize(), 16, 5, { owner: e, len: .9 }); E.impact(b.p, V.set(0, 1, 0), 'metal'); SS.zap(E.toW(b.p)); return true; };
  e.takeDamage = (n, zone, byPlayer, p, nrm) => { if (e.dead || e.state === 'intro' || e.state === 'ignite') return; const vul = e.state === 'stagger'; let d = n * (vul ? 2.6 : e.state === 'attack' ? 1 : .4); if (zone === 'head') d *= 1.4; e.hp -= d; e.hurt = .2; if (p) { E.impact(p, nrm || V.set(0, 1, 0), 'blood'); if (E.GS.gore) E.blood(p, nrm || V.set(0, 0, 0), .8); } SS.sizzle(E.toW(V.set(e.x, 1.4, e.z))); E.GS.score += Math.round(d); phaseCheck(); if (e.hp <= 0) die(); };
  function phaseCheck() { const r = e.hp / e.max, ph = r > .66 ? 1 : r > .33 ? 2 : 3; if (ph > e.phase) { e.phase = ph; e.stag = 0; e.state = 'taunt'; e.st = 0; h.play('Idle_Shield_Break', { once: true, fade: .1, restart: true }); speak(ph === 2 ? 'You fight well. It will not save you!' : 'ENOUGH! Guards! Destroy them!', 3600); E.SFX.alarm(); if (ph === 3 && !e.adds) { e.adds = true; if (o.onPhase3) o.onPhase3(e); } } }
  function die() { e.dead = true; e.state = 'dead'; e.deadT = 0; sab.retract(); h.play('Death01', { once: true, fade: .15, speed: .6, restart: true }); speak(o.deathLine || 'Impossible... I was only the apprentice of the Dark Pasta Lord...', 5200); E.GS.score += e.score; E.hookFire('kill', e); if (o.onDeath) o.onDeath(e); for (const p of e.projs) L.root.remove(p.m); e.projs.length = 0; }
  const faceTo = (tx, tz, dt, rate = 7) => E.face(e, tx, tz, dt, rate);
  e.update = (dt, t) => { const pl = E.playerL(), d = dist(pl), SB = E.sab(); const sp = 2.3 + (e.phase - 1) * .5; e.st += dt; e.hurt -= dt; e.tele = Math.max(0, e.tele - dt * 2);
    sab.intensity = 1 + e.tele * .9 + (e.hurt > 0 ? .4 : 0);
    if (e.state === 'intro') { faceTo(pl.x, pl.z, dt, 2); }
    else if (e.state === 'ignite') { faceTo(pl.x, pl.z, dt, 3); if (e.st > 1.0) { h.play('Sword_Idle', { fade: .3 }); } if (e.st > 1.6) { e.state = 'approach'; e.cd = .8; } }
    else if (e.state === 'taunt') { faceTo(pl.x, pl.z, dt, 4); if (e.st > 1.6) { e.state = 'approach'; e.cd = .6; h.play('Sword_Idle', { fade: .2 }); } }
    else if (e.state === 'approach') { faceTo(pl.x, pl.z, dt, 8); e.cd -= dt; e.guardT -= dt;
      if (d > 2.4) { E.stepTo(e, pl.x, pl.z, sp * (d > 7 ? 1.7 : 1), dt); h.play(d > 7 ? 'Jog_Fwd_Loop' : 'Walk_Formal_Loop'); }
      else { e.stT -= dt; if (e.stT <= 0) { e.stT = rnd(.8, 1.6); e.strafe = -e.strafe; } E.stepTo(e, e.x + Math.cos(e.yaw) * e.strafe, e.z - Math.sin(e.yaw) * e.strafe, sp * .45, dt); h.play('Sword_Idle'); }
      if (e.cd <= 0) { const r = Math.random(); if (e.phase >= 2 && r < .28 && d > 3.2) startForce(); else if (d < 3.4) { const keys = e.phase === 3 ? ['A', 'B', 'C', 'combo', 'combo'] : e.phase === 2 ? ['A', 'B', 'C', 'C'] : ['A', 'B']; startAttack(pick(keys)); } else e.cd = .3; } }
    else if (e.state === 'attack') { e.attT += dt; const a = e.att, f = e.attT / e.attDur, act = f > a.t0 && f < a.t1; if (f < a.t0) faceTo(pl.x, pl.z, dt, 10); else if (d > 1.1 && f < a.t0 + .1) E.stepTo(e, pl.x, pl.z, 3.6, dt);
      if (act) { if (a.multi && f > (a.t0 + a.t1) / 2 && e.hits === 0) { e.hitDone = false; e.parried = false; e.hits = 1; } const b0 = sab.base, b1 = sab.tip, b2 = double ? sab.tip2 : null;
        if (!e.parried && SB && SB.on && (segSeg(b0, b1, SB.base, SB.tip) < .5 || (b2 && segSeg(sab.base2, b2, SB.base, SB.tip) < .5))) { // PARRY
          e.parried = true; e.hitDone = true; V.copy(b0).lerp(b1, .6); E.impact(V.clone(), V2.set(0, 1, 0), 'metal'); for (let i = 0; i < 14; i++) E.FX().sparks.emit(V, V2.set(rnd(-1, 1), rnd(-.3, 1), rnd(-1, 1)).multiplyScalar(rnd(2, 6)), rnd(.2, .5), .07, pick(['#ffffff', '#ffd27a', '#ff6a3a']), { g: 4 }); SS.clash(E.toW(V)); E.pulseH(1, 140); E.GS.score += 25; E.hint('PARRY! Strike him now!', 2);
          if (a.multi && e.hits === 0) { /* a parried combo opener still staggers */ } e.state = 'stagger'; e.st = 0; e.stag = 1.9 - (e.phase - 1) * .25; h.play('Hit_Knockback', { once: true, fade: .08, restart: true }); }
        else if (!e.hitDone) { const body = V.set(pl.x, pl.y - .55, pl.z), head = V2.set(pl.x, pl.y - .05, pl.z); if (segDist(b0, b1, body) < .5 || segDist(b0, b1, head) < .4 || (b2 && (segDist(sab.base2, b2, body) < .5))) { e.hitDone = true; E.hurtPlayer(a.dmg * (E.GS.hp < 40 ? .8 : 1)); E.pulseH(1, 160); SS.sizzle(E.toW(V.set(pl.x, pl.y, pl.z))); } } }
      if (e.attT >= e.attDur) { e.state = 'approach'; e.cd = rnd(.5, 1.3) / (1 + (e.phase - 1) * .25); h.play('Sword_Idle', { fade: .2 }); } }
    else if (e.state === 'stagger') { if (e.st > e.stag) { e.state = 'approach'; e.cd = .5; h.play('Sword_Idle', { fade: .2 }); } }
    else if (e.state === 'force') { faceTo(pl.x, pl.z, dt, 9); if (!e.thrown && e.st > .7) { e.thrown = true; h.play('Spell_Simple_Shoot', { once: true, fade: .05, restart: true }); const n = e.phase === 3 ? 3 : 2; for (let i = 0; i < n; i++) { const m = crate(); const sx = e.x + Math.sin(e.yaw) * 1.2 + (i - (n - 1) / 2) * .9 * Math.cos(e.yaw), sz = e.z + Math.cos(e.yaw) * 1.2 - (i - (n - 1) / 2) * .9 * Math.sin(e.yaw); m.position.set(sx, 1.5 + i * .25, sz); const tgt = V.set(pl.x + (i - (n - 1) / 2) * .7, pl.y - .5, pl.z), dir = V2.copy(tgt).sub(m.position).normalize(); e.projs.push({ m, d: dir.clone(), v: 8.5 + e.phase, life: 3, spin: new THREE.Vector3(rnd(-3, 3), rnd(-3, 3), rnd(-3, 3)), delay: i * .22 }); } SS.zap(E.toW(V.set(e.x, 1.6, e.z))); E.SFX.explode(E.toW(V.set(e.x, 1.2, e.z)), .3); }
      if (e.st > 1.7) { e.state = 'approach'; e.cd = rnd(.8, 1.4); h.play('Sword_Idle', { fade: .2 }); } }
    else if (e.state === 'dead') { e.deadT += dt; }
    // thrown crates
    for (let i = e.projs.length - 1; i >= 0; i--) { const p = e.projs[i]; p.delay -= dt; if (p.delay > 0) continue; p.life -= dt; p.m.position.addScaledVector(p.d, p.v * dt); p.m.rotation.x += p.spin.x * dt; p.m.rotation.y += p.spin.y * dt; p.m.rotation.z += p.spin.z * dt; let end = p.life <= 0; const pp = p.m.position;
      if (!end && E.L && E.LV.solidAt(L, pp.x, pp.y, pp.z)) end = 'wall'; if (!end && SB && SB.on && SB.vel > 1.6 && segDist(SB.base, SB.tip, pp) < .55) { end = 'sliced'; E.GS.score += 40; SS.sizzle(E.toW(pp)); for (let k = 0; k < 10; k++) E.FX().sparks.emit(pp, V.set(rnd(-1, 1), rnd(-.5, 1), rnd(-1, 1)).multiplyScalar(rnd(2, 5)), rnd(.2, .5), .07, '#8cc8ff', { g: 5 }); }
      if (!end && Math.hypot(pp.x - pl.x, pp.z - pl.z) < .55 && Math.abs(pp.y - (pl.y - .6)) < 1.1) { end = 'hit'; E.hurtPlayer(20); }
      if (end) { if (end === 'wall' || end === 'hit') E.impact(pp.clone(), V.set(0, 1, 0), 'wall', .4); for (let k = 0; k < 8; k++) E.FX().smoke.emit(pp, V.set(rnd(-1, 1), rnd(0, 1), rnd(-1, 1)).multiplyScalar(1.2), .8, .25, '#777', { grow: .5, drag: 1.5 }); L.root.remove(p.m); e.projs.splice(i, 1); } }
    // the player's blade can hurt him too: not while he guards in his idle stance (it clashes), always while he swings or is staggered
    if (SB && SB.on && SB.vel > (E.xr() ? 2.2 : 1.3) && !e.dead && e.state !== 'intro' && e.state !== 'ignite') { e.sabCd = (e.sabCd || 0) - dt; if (e.sabCd <= 0) { const c = V.set(e.x, e.y + 1.1, e.z); if (segDist(SB.base, SB.tip, c) < .75 || segDist(SB.base, SB.tip, V.set(e.x, e.y + 1.6, e.z)) < .5) { e.sabCd = .4; V.set(e.x, 1.3, e.z); if (e.state === 'stagger' || e.state === 'attack') { e.takeDamage(55 + SB.vel * 4, 'body', true, V.clone(), V2.set(rnd(-1, 1), .3, rnd(-1, 1)).normalize().clone()); E.pulseH(1, 100); SS.clash(E.toW(V)); } else { E.impact(V.clone(), V2.set(0, 1, 0), 'metal'); SS.clash(E.toW(V)); E.pulseH(.8, 80); e.takeDamage(8, 'body', true); } } } }
    e.root.position.set(e.x, 0, e.z); e.root.rotation.y = e.yaw; h.update(dt); h.setCape(t); sab.update(dt, t); };
  return e;
}
