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
    E.addPanel(p.x, p.z, 0, () => { E.unlock('2'); han.free = true; han.x = hp.x; han.z = hp.z + .6; han.h.play('Pistol_Idle_Loop'); E.say('han', 'About time! I was starting to like the decor. Let\'s go, kid.', 4200); E.objective('Find the keys to family in the guard room.'); E.checkpoint(c(12, 5).x, c(12, 5).z); }, 1.25);
    E.say('han', 'Hey! Over here! Shoot that panel by my door!', 4200);
    E.movie.captive('kaylee', 74, 11.1, 75.3, 10.55, 0);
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
    E.spawn('trooper', gx(25), gz(5), { variant: 'hunter', yaw: -Math.PI / 2 }); E.spawn('drone', gx(26), gz(5), { y: 2 }); E.spawn('drone', gx(28), gz(5), { y: 2.3 }); E.spawn('hound', gx(29.4), gz(5), {});
    E.addTrigger(gx(24), gz(5), 3, () => { E.checkpoint(gx(24), gz(5)); E.say('han', 'Sentry droids. They love a good fireworks show.', 3600); });
    // walker bay
    E.spawn('walker', gx(35.5), gz(5), {});
    for (const [i, j] of [[33, 3.8], [33, 6.2]]) E.addCrate(gx(i), gz(j), 0);
    E.addBarrel(gx(35), gz(3.7)); E.addBarrel(gx(35), gz(6.3)); E.addBarrel(gx(36.4), gz(5)); E.spawn('trooper', gx(34), gz(3.2), { rifle: true }); E.spawn('trooper', gx(37), gz(5), { variant: 'marshal', rifle: true, yaw: -Math.PI / 2 }); E.spawn('trooper', gx(34), gz(6.8), { rifle: true });
    E.addPickup('health', gx(31.5), gz(3.5)); E.addPickup('ammo', gx(31.5), gz(6.5)); E.addPickup('health', gx(32), gz(5));
    E.addTrigger(gx(31), gz(5), 3.2, () => { E.checkpoint(gx(30.6), gz(5)); E.objective('Destroy the walker.'); });
    E.hook((ev, e) => { if (ev === 'kill' && e.type === 'walker') { E.unlock('6'); E.objective('Reach the exit.'); E.say('han', 'Big boy is down. Exit\'s open, let\'s move!', 3800); } });
    E.addTrigger(gx(40), gz(5), 1.6, () => { E.complete(); });
    E.hook((ev, e) => { if (ev === 'kill' && E.alive() === 0 && E.GS.cp) E.say('han', 'All clear. I think.', 2500); });
  }
};

// ================= LEVEL 2: HANGAR BAY =================
const L2 = {
  name: 'Level 2: Hangar Bay', objective: 'Grab the lightsaber from the armoury locker.', models: ['Prop_Crate3', 'Prop_Crate4', 'Column_Round', 'Prop_Barrel_Large'],
  rows() { return grid(24, 10).rect(1, 4, 3, 6).set(1, 5, 'S').set(4, 5, '1').rect(5, 2, 13, 8).set(14, 5, '2').rect(15, 3, 19, 7).set(20, 5, '3').rect(21, 5, 22, 5).rows(); },
  setup(E) {
    const c = E.cell, gx = i => i * 4, gz = j => j * 4;
    E.say('han', 'Armoury. Grab that lightsaber off the rack, kid. You will want it.', 4500);
    E.movie.captive('dylan', 34, 7.1, 35.4, 6.55, 0); E.movie.captive('ry4n', 46, 32.9, 47.4, 33.45, Math.PI);
    E.addPickup('saber', gx(3), gz(5)); E.addPickup('health', gx(1.6), gz(4.3)); E.addPickup('ammo', gx(1.6), gz(5.8)); E.lockDoor('2'); E.lockDoor('3');
    E.hook((ev, e) => { if (ev === 'pickup' && e.kind === 'saber') E.objective('Cross the hangar. Shoot the 3 power couplings on the far wall.'); });
    E.addTrigger(gx(5.5), gz(5), 3, () => { E.checkpoint(gx(5.4), gz(5)); E.say('han', 'Swing it at their bolts and they go right back at them. Tab or B swaps weapons.', 5200); });
    // columns and cargo for cover
    for (const [i, j] of [[7, 3.2], [7, 6.8], [10, 3.2], [10, 6.8]]) { const p = E.addTarget('Column_Round', gx(i), gz(j), 0, { hx: .5, hz: .5, h: 5, r: .55, hp: 0, cover: true }); void p; }
    for (const [i, j, r] of [[8.5, 4.4, .4], [8.5, 5.9, 1.1], [11.5, 5, .2], [6.6, 5, 0], [12, 3.1, .5], [12, 6.9, .1]]) E.addTarget('Prop_Crate4', gx(i), gz(j), r, { py: .56, hx: .56, hz: .56, h: 1.12, r: .6, cover: true });
    for (const [i, j] of [[9.2, 2.6], [9.2, 7.4], [12.5, 4], [12.5, 6.2]]) E.addBarrel(gx(i), gz(j));
    // couplings on the east wall
    let shot = 0; const coup = (z) => E.addPanel(52.9, z, -Math.PI / 2, () => { shot++; E.objective(shot < 3 ? 'Power couplings: ' + shot + ' of 3 shot.' : 'Enter the Sith\'s chamber.'); wave(shot); }, 1.25);
    coup(gz(3)); coup(gz(5)); coup(gz(7));
    function wave(n) { E.SFX.alarm(); if (n === 1) { E.say('han', 'Alarm! Hounds incoming!', 3000); for (const [i, j] of [[5.6, 2.6], [5.6, 7.4], [6.5, 5]]) E.spawn('hound', gx(i), gz(j), { idle: false }); }
      else if (n === 2) { E.say('han', 'More company! Use the barrels!', 3000); for (const [i, j] of [[5.6, 3.2], [5.6, 6.8]]) E.spawn('trooper', gx(i), gz(j), { idle: false, rifle: true }); E.spawn('drone', gx(6), gz(5), { idle: false, y: 2.4 }); E.spawn('drone', gx(6.5), gz(3), { idle: false, y: 2.2 }); E.spawn('walker', gx(5.8), gz(5), { idle: false }); E.spawn('trooper', gx(5.6), gz(5.6), { idle: false, variant: 'hunter' }); }
      else { E.unlock('2'); E.checkpoint(gx(12.6), gz(5)); E.say('han', 'Barrier is down. Whatever is in there, it will not be friendly.', 4200); } }
    for (const [i, j, r] of [[11, 2.6, 1], [11, 7.4, 1], [12.4, 5, 0]]) E.spawn('trooper', gx(i), gz(j), { rifle: r === 1, yaw: Math.PI / 2 });
    E.spawn('drone', gx(9), gz(5), { y: 2.6 }); E.spawn('drone', gx(11), gz(4), { y: 2.2 }); E.spawn('trooper', gx(8), gz(2.4), { variant: 'ember', rifle: true, yaw: Math.PI / 2 }); E.spawn('trooper', gx(8), gz(7.6), { variant: 'ember', rifle: true, yaw: Math.PI / 2 }); E.spawn('trooper', gx(13.2), gz(5), { variant: 'acolyte', yaw: Math.PI / 2 }); E.spawn('trooper', gx(10.8), gz(5), { variant: 'skarn', yaw: Math.PI / 2 });
    E.addPickup('health', gx(6), gz(2.6)); E.addPickup('health', gx(6), gz(7.4)); E.addPickup('ammo', gx(9), gz(8)); E.addPickup('ammo', gx(9), gz(2));
    // the apprentice
    const boss = E.boss({ x: gx(17.4), z: gz(5), yaw: -Math.PI / 2, hp: 420, double: true, name: 'THE CRIMSON APPRENTICE', deathLine: 'Impossible... the master... will avenge me...', onDeath: () => { E.unlock('3'); E.objective('Reach the lift.'); E.say('han', 'Nice work, kid! That was no ordinary goon. Lift\'s open.', 4500); E.checkpoint(gx(16), gz(5)); } });
    E.addTrigger(gx(14.8), gz(5), 2.2, () => { E.lockDoor('2'); E.checkpoint(gx(14.6), gz(5)); boss.activate(); boss.speak('Welcome, rebels. Your journey ends here.', 4200); E.objective('Defeat the Crimson Apprentice. Parry his swing, then strike.'); E.hint('PARRY HIS SWING WITH YOUR BLADE, THEN STRIKE', 5); setTimeout(() => E.say('han', 'Block his swing, then hit him while he stumbles!', 4000), 3500); });
    E.addPickup('health', gx(15.6), gz(3.3)); E.addPickup('health', gx(15.6), gz(6.7));
    E.addTrigger(gx(22), gz(5), 1.6, () => { E.complete(); });
  }
};


function decorThrone(E) { const T = E.THREE, R = E.L.root, M = (c, o = {}) => new T.MeshLambertMaterial(Object.assign({ color: c }, o)), B = (c, o = {}) => new T.MeshBasicMaterial(Object.assign({ color: c }, o));
  // red carpet with gold borders from the door to the throne
  const cc = document.createElement('canvas'); cc.width = 128; cc.height = 512; const cg = cc.getContext('2d'); cg.fillStyle = '#4a0a0e'; cg.fillRect(0, 0, 128, 512); cg.fillStyle = '#c9a23a'; cg.fillRect(6, 0, 5, 512); cg.fillRect(117, 0, 5, 512); cg.fillStyle = '#2a0508'; for (let y = 0; y < 512; y += 64) cg.fillRect(20, y + 24, 88, 16); const ct = new T.CanvasTexture(cc); ct.colorSpace = T.SRGBColorSpace; ct.wrapS = ct.wrapT = T.RepeatWrapping; ct.repeat.set(1, 6);
  const carpet = new T.Mesh(new T.PlaneGeometry(3.2, 44), new T.MeshLambertMaterial({ map: ct })); carpet.rotation.x = -Math.PI / 2; carpet.rotation.z = Math.PI / 2; carpet.position.set(44, .015, 20); R.add(carpet);
  // banners between the columns
  const bc = document.createElement('canvas'); bc.width = 128; bc.height = 400; const bg = bc.getContext('2d'); bg.fillStyle = '#0b0b0f'; bg.fillRect(0, 0, 128, 400); bg.strokeStyle = '#c9a23a'; bg.lineWidth = 6; bg.strokeRect(6, 6, 116, 388); bg.beginPath(); bg.arc(64, 150, 38, 0, 7); bg.stroke(); bg.lineWidth = 10; bg.beginPath(); bg.moveTo(36, 190); bg.lineTo(92, 110); bg.stroke(); bg.fillStyle = '#c9a23a'; bg.beginPath(); bg.moveTo(0, 400); bg.lineTo(64, 360); bg.lineTo(128, 400); bg.fill(); const bt = new T.CanvasTexture(bc); bt.colorSpace = T.SRGBColorSpace;
  for (const x of [32, 44, 56, 66]) for (const sz of [-1, 1]) { const m = new T.Mesh(new T.PlaneGeometry(1.7, 5.3), new T.MeshLambertMaterial({ map: bt, side: T.DoubleSide })); m.position.set(x, 2.35, sz < 0 ? 2.95 : 37.05); m.rotation.y = sz < 0 ? 0 : Math.PI; R.add(m); }
  // red floor strips along both walls and glowing braziers
  for (const z of [3.4, 36.6]) { const m = new T.Mesh(new T.BoxGeometry(46, .04, .12), B('#ff2a1a')); m.position.set(46, .03, z); R.add(m); }
  for (const [x, z] of [[26, 7], [26, 33], [38, 7], [38, 33], [50, 7], [50, 33], [60, 11], [60, 29]]) { const bowl = new T.Mesh(new T.CylinderGeometry(.35, .22, .5, 12), M('#1b1b20')); bowl.position.set(x, .9, z); const stem = new T.Mesh(new T.CylinderGeometry(.08, .12, .9, 8), M('#1b1b20')); stem.position.set(x, .45, z); const fire = new T.Mesh(new T.SphereGeometry(.3, 10, 8), B('#ff6a1a')); fire.scale.y = 1.4; fire.position.set(x, 1.3, z); const glow = new T.Mesh(new T.CircleGeometry(1.6, 20), new T.MeshBasicMaterial({ color: '#ff5a1a', transparent: true, opacity: .22, blending: T.AdditiveBlending, depthWrite: false })); glow.rotation.x = -Math.PI / 2; glow.position.set(x, .03, z); R.add(bowl, stem, fire, glow); E.addFlicker && E.addFlicker(fire); }
  // the throne
  const tm = M('#14141a'), gold = M('#a8832a', { emissive: '#2a1e08' }); const seat = new T.Mesh(new T.BoxGeometry(1.5, .6, 1.4), tm); seat.position.set(68.6, .3, 20); const back = new T.Mesh(new T.BoxGeometry(.4, 3.4, 1.7), tm); back.position.set(69.2, 1.7, 20); R.add(seat, back); for (const dz of [-.8, .8]) { const arm = new T.Mesh(new T.BoxGeometry(1.4, .9, .25), tm); arm.position.set(68.6, .55, 20 + dz); R.add(arm); }
  for (let i = -3; i <= 3; i++) { const sp = new T.Mesh(new T.ConeGeometry(.12, 1.0 + (3 - Math.abs(i)) * .25, 6), tm); sp.position.set(69.2, 3.4 + (3 - Math.abs(i)) * .12, 20 + i * .24); R.add(sp); } const ring = new T.Mesh(new T.TorusGeometry(.7, .06, 8, 24), gold); ring.position.set(69.0, 2.3, 20); ring.rotation.y = Math.PI / 2; R.add(ring);
  const steps = new T.Mesh(new T.BoxGeometry(2.2, .12, 5), M('#2a2a30')); steps.position.set(66.8, .06, 20); R.add(steps); }

// ================= LEVEL 3: THE THRONE ROOM =================
const L3 = {
  name: 'Level 3: The Throne Room', objective: 'Reach the Dark Lord\'s chamber.', models: ['Prop_Crate4', 'Column_Round'],
  rows() { return grid(20, 10).rect(1, 5, 3, 5).set(1, 5, 'S').set(4, 5, '1').rect(5, 1, 17, 9).rows(); },
  setup(E) {
    const gx = i => i * 4, gz = j => j * 4; decorThrone(E);
    E.movie.captive('leanne', 28, 3.1, 29.4, 2.55, 0);
    E.say('han', 'This is it. The throne room. Keep that saber handy, kid.', 4500);
    E.addPickup('health', gx(2), gz(5)); E.addPickup('ammo', gx(3), gz(5.4));
    for (const [i, j] of [[8, 2.2], [8, 7.8], [11, 2.2], [11, 7.8], [14, 2.2], [14, 7.8]]) E.addTarget('Column_Round', gx(i), gz(j), 0, { hx: .5, hz: .5, h: 5, r: .55, hp: 0, cover: true });
    for (const [i, j, r] of [[9.5, 5, .3], [12.5, 3.4, 1], [12.5, 6.6, .5]]) E.addTarget('Prop_Crate4', gx(i), gz(j), r, { py: .56, hx: .56, hz: .56, h: 1.12, r: .6, cover: true });
    for (const [i, j] of [[6.2, 1.8], [6.2, 8.2], [16.2, 1.8], [16.2, 8.2]]) { E.addPickup('health', gx(i), gz(j)); }
    E.spawn('trooper', gx(10.5), gz(2.6), { variant: 'ember', rifle: true, yaw: -Math.PI / 2 }); E.spawn('trooper', gx(10.5), gz(7.4), { variant: 'ember', rifle: true, yaw: -Math.PI / 2 });
    const boss = E.boss({ x: gx(16.4), z: gz(5), yaw: -Math.PI / 2, hp: 820, name: 'DARTH SANCHEZ', onPhase3: () => { for (const [i, j] of [[6.6, 2.4], [6.6, 7.6]]) E.spawn('trooper', gx(i), gz(j), { idle: false, variant: 'ember', rifle: true }); E.spawn('trooper', gx(8), gz(5), { idle: false, variant: 'acolyte' }); E.say('han', 'His elite guard! Ember Guard and an Acolyte!', 3600); E.spawn('drone', gx(7), gz(5), { idle: false, y: 2.5 }); },
      deathLine: 'Stef...? Is that you?', onDeath: () => { E.objective(''); E.movie.finale(); setTimeout(() => E.complete(), 13000); } });
    E.addTrigger(gx(5.8), gz(5), 2.4, () => { E.lockDoor('1'); E.checkpoint(gx(6), gz(5)); E.objective('Defeat Darth Sanchez.'); E.movie.bossStart(); E.say('sith', 'Right! Have you seen my latest AI project? It rules!', 4800); setTimeout(() => { boss.activate(); boss.speak('I have waited a long time for this duel.', 3800); E.hint('PARRY HIS SWING, THEN STRIKE. HE REFLECTS BOLTS WHILE GUARDING.', 6); }, 4800); setTimeout(() => E.say('han', 'Watch his blade. Block the swing and he is wide open!', 4200), 9500); });
  }
};
export const LEVELS = [L1, L2, L3];
