// Deletes prescription photos older than 24 hours from private storage (the database column is cleared by mediship_sweep()).
// Schedule it hourly (Supabase Dashboard > Edge Functions > Schedule) and set CRON_SECRET so only the scheduler can call it.
import { createClient } from 'npm:@supabase/supabase-js@2';

const admin = createClient(Deno.env.get('SUPABASE_URL')!, Deno.env.get('SUPABASE_SERVICE_ROLE_KEY')!, { auth: { persistSession: false } });

Deno.serve(async (req) => {
  const secret = Deno.env.get('CRON_SECRET');
  if (!secret || req.headers.get('authorization') !== `Bearer ${secret}`) return new Response('forbidden', { status: 403 });
  await admin.rpc('mediship_sweep');
  const cutoff = Date.now() - 24 * 3600 * 1000;
  let removed = 0;
  const { data: folders } = await admin.storage.from('rx-images').list('', { limit: 1000 });
  for (const f of folders ?? []) {
    const { data: files } = await admin.storage.from('rx-images').list(f.name, { limit: 1000 });
    const old = (files ?? []).filter((x) => x.created_at && new Date(x.created_at).getTime() < cutoff).map((x) => `${f.name}/${x.name}`);
    if (old.length) { await admin.storage.from('rx-images').remove(old); removed += old.length; }
  }
  return Response.json({ removed });
});
