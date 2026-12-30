// Lightsaber duel: the swing comes from the left, from above or from the right. Block that side in time.
export const NEED = 6, LIVES = 3;
const SIDES = ['l', 'u', 'r'], ARROW = { l: '⬅', u: '⬆', r: '➡' };

function tone(AC, type, from, to, secs, vol) { if (!AC || AC.state !== 'running') return; const o = AC.createOscillator(), g = AC.createGain(), now = AC.currentTime; o.type = type; o.frequency.setValueAtTime(from, now); o.frequency.exponentialRampToValueAtTime(to, now + secs);
  g.gain.setValueAtTime(vol, now); g.gain.exponentialRampToValueAtTime(.001, now + secs); o.connect(g); g.connect(AC.destination); o.start(); o.stop(now + secs); }
export const sounds = { ignite: AC => tone(AC, 'sawtooth', 40, 130, .8, .18), swing: AC => tone(AC, 'sawtooth', 90, 190, .3, .14), clash: AC => { tone(AC, 'square', 900, 120, .25, .2); tone(AC, 'sawtooth', 1800, 300, .15, .12); }, hit: AC => tone(AC, 'square', 160, 50, .4, .25) };

export function newDuel(me, foe, audio) { sounds.ignite(audio()); return { me, foe, blocks: 0, lives: LIVES, phase: 'ready', t: 2, side: null, mine: 'u', said: 'READY…' }; }
// one frame. press: 'l', 'u', 'r' or null. Returns true or false once it is won or lost, else null
export function duelTick(d, dt, press, audio, rnd = Math.random) {
  d.t -= dt;
  if (d.phase === 'attack') {
    if (press) d.mine = press;
    if (press === d.side) { d.blocks++; d.phase = 'gap'; d.t = .7; d.said = 'BLOCKED!'; sounds.clash(audio()); }
    else if (press || d.t <= 0) { d.lives--; d.phase = 'gap'; d.t = .9; d.said = 'OUCH!'; sounds.hit(audio()); }
  } else if (d.t <= 0) {
    if (d.phase === 'over') return d.blocks >= NEED;
    if (d.blocks >= NEED || d.lives <= 0) { d.phase = 'over'; d.t = 1.8; d.said = d.lives > 0 ? 'YOU WIN!' : 'DEFEATED'; }
    else if (d.phase === 'attack') return null;
    else { d.phase = 'attack'; d.side = SIDES[Math.floor(rnd() * 3)]; d.t = Math.max(.75, 1.6 - d.blocks * .15); d.said = 'BLOCK!'; sounds.swing(audio()); }
  }
  return null;
}
const name = c => c[0].toUpperCase() + c.slice(1);
export function duelHtml(d, keyboard) { const hit = d.phase === 'attack';
  return `<div class="ring"><img src="../casino-vr/img/${d.me}.webp" alt="${name(d.me)}"><i class="blade mine ${d.mine}"></i><div class="cue">${hit ? ARROW[d.side] : ''}</div><i class="blade foe ${hit ? d.side : 'u'}"></i><img src="../casino-vr/img/${d.foe}.webp" alt="${name(d.foe)}"></div>
    <b>${d.said}</b><span>${'⚔'.repeat(d.blocks)}${'·'.repeat(NEED - d.blocks)} &nbsp; ${'♥'.repeat(d.lives)}</span><small>${keyboard ? 'Arrow keys (or A W D)' : 'Left stick or d-pad'}: block the side ${name(d.foe)} swings from</small>`; }
