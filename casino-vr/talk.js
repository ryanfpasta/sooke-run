// Chat with the Bartender Bot. The page only knows the relay's address and the family code you type in;
// the AI key stays on the relay. Only the recognised words are sent, never sound.
const RELAY = 'https://floral-leaf-243f.ryan-pasta.workers.dev'; // the Cloudflare Worker that talks to the AI
const test = /debug/.test(location.search) && /^(127\.0\.0\.1|localhost)$/.test(location.hostname) ? new URLSearchParams(location.search).get('relay') : null;
const url = test || RELAY;
export const ready = !!url;
const KEY = 'freakbar-code';
export const getCode = () => { try { return localStorage.getItem(KEY) || ''; } catch (e) { return ''; } };
export const setCode = v => { try { localStorage.setItem(KEY, v.trim()); } catch (e) {} };
export const hasCode = () => !!getCode();
const histories = {};
const KIDS = ['Cayden', 'Quin', 'Kaylee', 'Kane'];
// the landlord is a proper cheeky British publican for the grown-ups (never for the children)
const STYLE = '[Game note] The players here are adults and this pub banter is not kid friendly. Be properly cheeky, like a true British publican: take the mickey, roast the customer, sarcasm, and mild to moderate swearing (bloody, bollocks, git, sod off). Stay warm underneath. Still only one or two short sentences.';
const BOT_STYLE = '[Game note] The players here are adults and this bar banter is not kid friendly. You are a cheeky, sarcastic robot bartender with a dirty sense of humour: take the mickey, roast the customer, innuendo, dry sarcasm, and mild to moderate swearing (bloody, bollocks, git, sod off). Stay a lovable robot underneath. Still only one or two short sentences.';
const withStyle = (who, npc, h) => (npc !== 'landlord' && npc !== 'bartender') || KIDS.includes(who) ? h.slice(-11) : [{ role: 'user', content: npc === 'landlord' ? STYLE : BOT_STYLE }, { role: 'assistant', content: npc === 'landlord' ? 'Right you are, guv. Cheeky it is.' : 'Beep boop. Filthy and sarcastic it is.' }, ...h.slice(-9)];
export async function ask(who, text, npc = 'bartender') {
  const history = histories[npc] || (histories[npc] = []);
  history.push({ role: 'user', content: text });
  const fail = error => { history.pop(); return { error }; };
  try {
    const r = await fetch(url, { method: 'POST', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify({ code: getCode(), who, npc, messages: withStyle(who, npc, history) }), signal: AbortSignal.timeout(20000) });
    const d = await r.json();
    if (!r.ok) return fail(d.error === 'code' ? 'That family code is not right.' : (npc === 'han' ? 'Han is busy. Try again in a moment.' : 'The bartender is busy. Try again in a moment.'));
    const tag = d.reply.match(/\[\[\s*pour:\s*([^|\]]+)\|\s*([^\]]+)\]\]/i);
    const reply = d.reply.replace(/\[\[[^\]]*\]\]/g, '').trim() || 'Coming right up!';
    history.push({ role: 'assistant', content: d.reply });
    return { reply, pour: tag ? [tag[1].trim(), tag[2].trim()] : null };
  } catch (e) { return fail('I cannot reach them. Check the internet and try again.'); }
}

// the character's spoken voice, made by the relay (a mp3). Returns null when the relay has no voice, and the page then uses the browser's own voice.
// why: the reason, shown on screen if there is no browser voice either.
let noVoice = false; export let why = '';
export async function speech(text, npc = 'bartender') {
  if (noVoice) return null;
  try {
    const send = () => fetch(url, { method: 'POST', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify({ code: getCode(), speak: true, npc, text }), signal: AbortSignal.timeout(9000) });
    let r = await send().catch(() => null); if (!r || r.status === 502 || r.status === 429) r = await send(); // one retry for a dropped or busy call
    if (!r.ok) { if (r.status === 501) noVoice = true;
      why = r.status === 501 ? 'the relay needs a Workers AI binding named AI' : r.status === 400 ? 'the relay is the old version, without voices' : r.status === 401 ? 'the family code was refused' : r.status === 502 ? 'the relay could not make the voice' : 'relay error ' + r.status;
      return null; }
    why = ''; return await r.blob();
  } catch (e) { why = 'the relay did not answer'; return null; }
}
