// Engine noise, made on the spot: a lumpy firing note and exhaust rumble that climbs through the gears.
const GEARS = [0, 7, 13, 20, 28, 60]; // where each gear tops out, in game speed
let HISS = null;
export function engineSound(AC, car, on) {
  if (!AC || AC.state !== 'running') return;
  let e = car.eng;
  if (!e) { if (!on) return;
    if (!HISS) { HISS = AC.createBuffer(1, AC.sampleRate, AC.sampleRate); const d = HISS.getChannelData(0); for (let i = 0; i < d.length; i++) d[i] = Math.random() * 2 - 1; }
    const out = AC.createGain(), low = AC.createBiquadFilter(), a = AC.createOscillator(), b = AC.createOscillator(), lump = AC.createOscillator(), depth = AC.createGain(), pulse = AC.createGain(), noise = AC.createBufferSource(), band = AC.createBiquadFilter(), air = AC.createGain();
    out.gain.value = 0; low.type = 'lowpass'; a.type = 'sawtooth'; b.type = 'square'; a.frequency.value = 42; b.frequency.value = 21; lump.frequency.value = 10; noise.buffer = HISS; noise.loop = true; band.type = 'bandpass'; band.Q.value = .8; pulse.gain.value = .7;
    a.connect(low); b.connect(low); low.connect(pulse); noise.connect(band); band.connect(air); air.connect(pulse); lump.connect(depth); depth.connect(pulse.gain); pulse.connect(out); out.connect(AC.destination);
    for (const s of [a, b, lump, noise]) s.start();
    e = car.eng = { out, low, a, b, lump, depth, band, air, rev: 0, gear: 0 }; }
  const v = Math.abs(car.v), gas = car.gas || 0, t = AC.currentTime, quad = car.r && car.r.id === 'quad', pipes = !!(car.mods && car.mods.exhaust);
  while (e.gear < 4 && v > GEARS[e.gear + 1]) e.gear++; while (e.gear > 0 && v < GEARS[e.gear] - 1.5) e.gear--;
  const within = Math.max(0, Math.min(1, (v - GEARS[e.gear]) / (GEARS[e.gear + 1] - GEARS[e.gear])));
  const want = v < .5 ? gas * .5 : .25 + within * .65 + gas * .1; e.rev += (want - e.rev) * .2;
  const f = (quad ? 62 : pipes ? 34 : 42) * (1 + e.rev * 1.9) + (car.n || 0) * 2.5;
  e.a.frequency.setTargetAtTime(f, t, .04); e.b.frequency.setTargetAtTime(f * .503, t, .04); e.lump.frequency.setTargetAtTime(f * .25, t, .04); e.depth.gain.setTargetAtTime(.45 - e.rev * .3, t, .05);
  e.low.frequency.setTargetAtTime(180 + e.rev * 500 + gas * 500, t, .05); e.band.frequency.setTargetAtTime(150 + e.rev * 600, t, .05); e.air.gain.setTargetAtTime(.15 + gas * .35, t, .05);
  e.out.gain.setTargetAtTime(on ? (.04 + gas * .035 + e.rev * .02) * (pipes ? 1.4 : 1) : 0, t, .08);
}
export function engineQuiet(car) { const e = car.eng; if (e) { e.out.gain.cancelScheduledValues(0); e.out.gain.value = 0; } }
export function engineOff(car) { const e = car.eng; if (!e) return; engineQuiet(car); for (const s of [e.a, e.b, e.lump]) s.stop(); e.out.disconnect(); car.eng = null; }
