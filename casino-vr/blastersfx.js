// Layered blaster shots, rendered into plain sample arrays: a sharp crack, a falling zap, a low thump and short echoes off the corridor walls.
const KINDS = {
  player: { f0: 2600, f1: 170, zap: .030, len: .42, thump: 135, gain: 1 },
  han: { f0: 1900, f1: 130, zap: .040, len: .46, thump: 115, gain: .9 },
  enemy: { f0: 1300, f1: 90, zap: .055, len: .5, thump: 95, gain: .85 },
};
export function renderShot(kind, rate, seed = 1) {
  const k = KINDS[kind] || KINDS.enemy, n = Math.floor(rate * k.len), dry = new Float32Array(n); let s = seed * 9301 + 49297;
  const rand = () => ((s = (s * 9301 + 49297) % 233280) / 233280) * 2 - 1, tune = 1 + rand() * .04;
  let ph = 0, ph2 = 0, lp = 0, prev = 0;
  for (let i = 0; i < n; i++) {
    const t = i / rate, w = rand(), hp = w - prev; prev = w; lp += (w - lp) * .12;
    const f = (k.f1 + (k.f0 - k.f1) * Math.exp(-t / k.zap)) * tune; ph += 2 * Math.PI * f / rate; ph2 += 2 * Math.PI * f * 1.503 / rate;
    const attack = Math.min(1, t / .0015);
    const zap = Math.tanh(2.4 * Math.sin(ph + 1.8 * Math.sin(ph2))) * Math.exp(-t / .055);
    const crack = hp * Math.exp(-t / .006);
    const thump = Math.sin(2 * Math.PI * (k.thump * t - k.thump * 3 * t * t)) * Math.exp(-t / .045) * (t < .16 ? 1 : 0);
    const air = lp * Math.exp(-t / .09);
    dry[i] = attack * (zap * .5 + crack * .55 + thump * .7 + air * .5);
  }
  const out = dry.slice(); let soft = 0;
  for (const [d, g] of [[.043, .28], [.079, .19], [.127, .12], [.19, .07]]) { const o = Math.floor(d * rate); soft = 0; for (let i = o; i < n; i++) { soft += (dry[i - o] - soft) * .25; out[i] += soft * g; } }
  let peak = 0; for (const v of out) peak = Math.max(peak, Math.abs(v));
  const fade = Math.floor(rate * .03);
  for (let i = 0; i < n; i++) out[i] *= (.8 * k.gain / peak) * Math.min(1, (n - i) / fade);
  return out;
}
