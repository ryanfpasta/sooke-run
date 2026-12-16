// BLASTER RUN missions. Each mission has a map (cells are 4 m), and a setup(E) that places enemies, cover, pickups, panels and the story beats.
// Map letters: S start, '.' floor, digits 1-9 sliding doors.
function grid(w, h) { const g = Array.from({ length: h }, () => Array(w).fill(' ')); const api = { rect(i0, j0, i1, j1) { for (let j = j0; j <= j1; j++) for (let i = i0; i <= i1; i++) g[j][i] = '.'; return api; }, set(i, j, ch) { g[j][i] = ch; return api; }, rows() { return g.map(r => r.join('')); } }; return api; }

// ================= LEVEL 1: DETENTION BLOCK =================
const L1 = {
  name: 'Level 1: Detention Block', objective: 'Shoot the control panel to free your cell mate.',
  rows() { return grid(42, 10).rect(1, 5, 8, 5).set(1, 5, 'S').set(9, 5, '1').rect(10, 4, 14, 6).rect(10, 3, 10, 3).rect(14, 3, 14, 3).rect(12, 2, 12, 2).set(12, 3, '2').set(15, 5, '3').rect(16, 3, 22, 7).set(23, 5, '4').rect(24, 5, 29, 5).set(30, 5, '5').rect(31, 3, 37, 7).set(38, 5, '6').rect(39, 5, 40, 5).rows(); },
  setup(E) {
    const c = E.cell, GS = E.GS;
    // Han is locked in the cell until you shoot the panel by the door
    const hp = c(12, 2); const han = E.spawnHan(hp.x, hp.z - .5); han.free = false; han.yaw = 0; han.h.play('Idle_Talking_Loop');
    E.lockDoor('2'); E.lockDoor('4', true); E.lockDoor('6');
    const p = c(11, 4, 0, -1.45);
    E.addPanel(p.x, p.z, 0, () => { E.unlock('2'); han.free = true; han.x = hp.x; han.z = hp.z + .6; han.h.play('Pistol_Idle_Loop'); E.say('han', 'About time! I was starting to like the decor. Let\'s go, kid.', 4200); E.objective('Find the keycard in the guard room.'); E.checkpoint(c(12, 5).x, c(12, 5).z); }, 1.25);
    E.say('han', 'Hey! Over here! Shoot that panel by my door!', 4200);
    // first contact
    const a = c(14, 5, 0, 0); E.spawn('trooper', a.x, a.z - 3, { yaw: -Math.PI / 2 }); E.spawn('trooper', a.x, a.z + 3, { yaw: -Math.PI / 2, patrol: [[a.x - 2, a.z + 3], [a.x - 8, a.z + 3]] });
    E.addPickup('rifle', c(10, 6).x, c(10, 6).z + .2); E.addPickup('health', c(14, 3).x, c(14, 3).z); E.addBarrel(c(14, 6).x, c(14, 6).z + 1.1); E.addBarrel(c(10, 3).x, c(10, 3).z - 1);
    // guard room: crates for cover, barrels to blow up, keycard at the far side
    const gx = i => i * 4, gz = j => j * 4;
    for (const [i, j] of [[17.6, 4.2], [17.6, 5.8], [19.6, 5], [21, 3.7], [21, 6.3]]) E.addCrate(gx(i), gz(j), Math.random() * 3);
    E.addBarrel(gx(22.1), gz(3.4)); E.addBarrel(gx(22.1) - .1, gz(3.4) + .85); E.addBarrel(gx(16.6), gz(7.1));
    E.spawn('trooper', gx(21.3), gz(4.5), { rifle: true, yaw: -Math.PI / 2 }); E.spawn('trooper', gx(21.3), gz(5.5), { rifle: true, yaw: -Math.PI / 2 }); E.spawn('trooper', gx(20), gz(3.4), { yaw: -Math.PI / 2 }); E.spawn('trooper', gx(20), gz(6.6), { yaw: -Math.PI / 2 });
    E.addPickup('key', gx(22.4), gz(5)); E.addPickup('ammo', gx(16.4), gz(3.5)); E.addPickup('health', gx(16.4), gz(6.5));
    E.addTrigger(gx(16), gz(5), 3, () => { E.checkpoint(gx(15.4), gz(5)); E.say('han', 'Crates for cover and barrels that go boom. Use both.', 4200); });
    // corridor: drones and a hound
    E.spawn('drone', gx(26), gz(5), { y: 2 }); E.spawn('drone', gx(28), gz(5), { y: 2.3 }); E.spawn('hound', gx(29.4), gz(5), {});
    E.addTrigger(gx(24), gz(5), 3, () => { E.checkpoint(gx(24), gz(5)); E.say('han', 'Sentry droids. They love a good fireworks show.', 3600); });
    // walker bay
    E.spawn('walker', gx(35.5), gz(5), {});
    for (const [i, j] of [[33, 3.8], [33, 6.2]]) E.addCrate(gx(i), gz(j), 0);
    E.addBarrel(gx(35), gz(3.7)); E.addBarrel(gx(35), gz(6.3)); E.addBarrel(gx(36.4), gz(5)); E.spawn('trooper', gx(34), gz(3.2), { rifle: true }); E.spawn('trooper', gx(34), gz(6.8), { rifle: true });
    E.addPickup('health', gx(31.5), gz(3.5)); E.addPickup('ammo', gx(31.5), gz(6.5)); E.addPickup('health', gx(32), gz(5));
    E.addTrigger(gx(31), gz(5), 3.2, () => { E.checkpoint(gx(30.6), gz(5)); E.objective('Destroy the walker.'); });
    E.hook((ev, e) => { if (ev === 'kill' && e.type === 'walker') { E.unlock('6'); E.objective('Reach the exit.'); E.say('han', 'Big boy is down. Exit\'s open, let\'s move!', 3800); } });
    E.addTrigger(gx(40), gz(5), 1.6, () => { E.complete(); });
    E.hook((ev, e) => { if (ev === 'kill' && E.alive() === 0 && E.GS.cp) E.say('han', 'All clear. I think.', 2500); });
  }
};
export const LEVELS = [L1];
