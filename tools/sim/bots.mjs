// Runs the six simulated pharmacies against a real Supabase project: each signs in as its own approved account, listens for nearby
// open requests, and answers (or not) the way its persona behaves. See src/sim/personas.ts for who does what and why.
//
//   SUPABASE_URL=... SUPABASE_ANON_KEY=... SIM_PASSWORD=... node tools/sim/bots.mjs [--minutes 30]
//
// Uses the public anon key and each pharmacy's own login, so the bots are held to the same row-level security as any real pharmacy.
import { createClient } from '@supabase/supabase-js';
import { PERSONAS, chatReply, decide } from '../../src/sim/personas.ts';

const url = process.env.SUPABASE_URL, anon = process.env.SUPABASE_ANON_KEY ?? process.env.EXPO_PUBLIC_SUPABASE_KEY, pw = process.env.SIM_PASSWORD;
if (!url || !anon || !pw) { console.error('Set SUPABASE_URL, SUPABASE_ANON_KEY and SIM_PASSWORD.'); process.exit(1); }
const minutes = Number(process.argv[process.argv.indexOf('--minutes') + 1]) || 60;
const log = (p, event, extra = {}) => console.log(JSON.stringify({ at: new Date().toISOString(), pharmacy: p.name, event, ...extra }));

async function runBot(p) {
  const sb = createClient(url, anon, { auth: { persistSession: false } });
  const { data, error } = await sb.auth.signInWithPassword({ phone: `91${p.phone}`, password: pw });
  if (error) { log(p, 'sign_in_failed', { error: error.message }); return; }
  log(p, 'online', { problem: p.problem });
  const seen = new Set(), chatSeen = new Map(), booked = new Set();
  const tick = async () => {
    const { data: open } = await sb.rpc('mediship_pharmacy_open');
    for (const r of open ?? []) {
      if (seen.has(r.id)) continue; seen.add(r.id);
      const d = decide(p, { id: r.id, hasRx: r.has_rx, items: r.items });
      log(p, 'saw_request', { id: r.id, decision: d.action, why: d.why, inMs: d.delayMs });
      if (d.action === 'offer') setTimeout(async () => { const { error: e } = await sb.rpc('mediship_make_offer', { p_id: r.id, p_pharmacy: p.name, p_hold_min: d.holdMin }); log(p, e ? 'offer_failed' : 'offered', { id: r.id, error: e?.message }); }, d.delayMs);
      if (d.action === 'reject_rx') setTimeout(async () => { await sb.rpc('mediship_reject_rx', { p_id: r.id, p_pharmacy: p.name }); log(p, 'rejected_rx', { id: r.id }); }, d.delayMs);
    }
    const { data: held } = await sb.rpc('mediship_pharmacy_held', { p_pharmacy: p.name });
    for (const r of held ?? []) {
      if (!p.ignoresChat) {
        const { data: msgs } = await sb.from('mediship_messages').select().eq('request_id', r.id).order('id');
        const last = chatSeen.get(r.id) ?? 0;
        for (const m of (msgs ?? []).filter((x) => x.id > last)) { chatSeen.set(r.id, m.id); if (m.sender === 'customer') { const reply = chatReply(p, m.body); if (reply) await sb.rpc('mediship_send_message', { p_id: r.id, p_sender: 'pharmacy', p_body: reply }); log(p, 'chat', { id: r.id, said: reply }); } }
      }
      if (p.offersDelivery && r.status === 'paid' && r.fulfilment === 'delivery' && !booked.has(r.id)) {
        booked.add(r.id);
        setTimeout(async () => {
          const res = await fetch(`${url}/functions/v1/create-delivery`, { method: 'POST', headers: { 'content-type': 'application/json', apikey: anon, authorization: `Bearer ${(await sb.auth.getSession()).data.session.access_token}` }, body: JSON.stringify({ requestId: r.id, billInr: 150 + Math.floor(Math.random() * 450) }) });
          log(p, 'booked_courier', { id: r.id, status: res.status });
        }, 20000);
      }
    }
  };
  const t = setInterval(() => tick().catch((e) => log(p, 'error', { error: String(e.message ?? e) })), 3000);
  setTimeout(() => { clearInterval(t); log(p, 'offline'); }, minutes * 60000);
}
await Promise.all(PERSONAS.map(runBot));
setTimeout(() => process.exit(0), minutes * 60000 + 2000);
