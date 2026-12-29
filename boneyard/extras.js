// Weapons (one each), and the career: money and truck upgrades for each family member, kept on this computer.
export const WEAPONS = {
  stef: { name: 'Dog on the Road', kind: 'drop', shape: 'dog', fx: 'spin' },
  dylan: { name: 'Snowball Cannon', kind: 'shot', col: '#ffffff', fx: 'spin' },
  ross: { name: 'Holy Splash', kind: 'blast', col: '#6ad0ff', fx: 'slow' },
  joe: { name: 'Lucky Dice', kind: 'shot', shape: 'dice', col: '#f4f4f4', fx: 'spin' },
  leanne: { name: 'Innit! Air Horn', kind: 'blast', col: '#ff6ad0', fx: 'spin', call: 'OI, INNIT!' },
  ryan: { name: 'Shark Bark', kind: 'blast', col: '#9ad8ff', fx: 'spin', clip: 'shark_bark', call: 'SHARK BARK!' },
  kaylee: { name: 'Glitter Bomb', kind: 'shot', col: '#ff8adf', fx: 'blind' },
  kane: { name: 'Mud Slinger', kind: 'shot', col: '#5a3a1a', fx: 'blind' },
  cayden: { name: 'Rocket Boost', kind: 'boost' },
  quin: { name: 'Oil Slick', kind: 'drop', shape: 'oil', fx: 'spin' },
  jamie: { name: 'Log Roll', kind: 'drop', shape: 'log', fx: 'spin' },
  imogen: { name: 'Deep Freeze', kind: 'shot', col: '#8ff0ff', fx: 'slow' },
  tawni: { name: 'Force Bubble', kind: 'shield' },
  danni: { name: 'Firework', kind: 'shot', col: '#ffb02a', fx: 'spin' },
};
export const UPGRADES = [
  { id: 'engine', name: 'Engine', what: 'faster', price: [400, 900, 1600] },
  { id: 'tyres', name: 'Tyres', what: 'better turning', price: [300, 700, 1200] },
  { id: 'shocks', name: 'Shocks', what: 'potholes hurt less', price: [250, 600, 1100] },
  { id: 'bumper', name: 'Bumper', what: 'shake off hits faster', price: [250, 600, 1100] },
  { id: 'weapon', name: 'Weapon', what: 'reloads faster', price: [350, 800, 1400] },
];
// Barry the Burnout hangs about outside the Castle and Buffy's. A buy is a gamble. The kids only ever get offered pop.
export const KIDS = ['kaylee', 'kane', 'cayden', 'quin'];
export const DEAL_PRICE = 100, LUCK = .55; // the chance it's the good stuff
export const GOODS = [
  { id: 'baggie', name: 'Mystery Baggie', good: 'SUPER FOCUS! Faster and sharper', bad: 'BAD BATCH! Everything is wobbly', secs: 18 },
  { id: 'nitro', name: 'Nitrous Off a Truck', good: 'IT WORKS! Big boost', bad: 'BACKFIRE! Engine is coughing', secs: 8 },
  { id: 'tyres', name: '"New" Tyres', good: 'GRIPPY! Potholes are nothing', bad: 'FLAT ONE! Pulling to the side', secs: 22 },
];
export const POP = { id: 'pop', name: 'Ice Cold Pop', price: 5, good: 'SUGAR RUSH! Faster', bad: 'SHOOK-UP CAN! Pop everywhere', secs: 10 };
// Looks you can buy at Banner's Auto Shop (they change nothing but how you look)
export const PAINTS = [['Stock', null], ['Fire Red', '#d8231a'], ['Midnight', '#1c2250'], ['Lime', '#7ad02a'], ['Hot Pink', '#ff4fa8'], ['Primer Grey', '#8a8d90'], ['Gold', '#d8a81c'], ['Purple', '#6a2a9a']];
export const MODS = [{ id: 'paint', name: 'Paint', price: 100 }, { id: 'lift', name: 'Big Tyres + Lift', price: 400 }, { id: 'flames', name: 'Flames', price: 250 }, { id: 'lamps', name: 'Roof Lights', price: 200 }];
export const SHOP = UPGRADES.length + MODS.length;
export const PRIZE = [500, 350, 250, 175, 125, 100], ERRAND = 75, FINE = 150, ESCAPE = 50;
const KEY = 'pdBoneyard';
let DB = {}; try { DB = JSON.parse(localStorage.getItem(KEY) || '{}'); } catch (e) {}
export const career = c => DB[c] || (DB[c] = { cash: 0, wins: 0, races: 0, up: {} });
export const level = (c, id) => career(c).up[id] || 0;
export const saveCareer = () => { try { localStorage.setItem(KEY, JSON.stringify(DB)); } catch (e) {} };
function buyMod(c, m) { const k = career(c), mods = k.mods || (k.mods = {}); if (m.id !== 'paint' && mods[m.id] !== undefined) { mods[m.id] = !mods[m.id]; saveCareer(); return true; } // yours already: on or off
  if (k.cash < m.price) return false; k.cash -= m.price; if (m.id === 'paint') mods.paint = ((mods.paint || 0) + 1) % PAINTS.length; else mods[m.id] = true; saveCareer(); return true; }
export function buy(c, k) { if (k >= UPGRADES.length) return buyMod(c, MODS[k - UPGRADES.length]); const u = UPGRADES[k], l = level(c, u.id); if (l >= 3 || career(c).cash < u.price[l]) return false; career(c).cash -= u.price[l]; career(c).up[u.id] = l + 1; saveCareer(); return true; }
export function pay(c, amount) { career(c).cash = Math.max(0, career(c).cash + amount); saveCareer(); }
