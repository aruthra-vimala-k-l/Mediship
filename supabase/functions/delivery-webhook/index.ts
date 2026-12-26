// Supabase Edge Function. Logic lives in ../_shared/handlers.ts so it can be tested without Deno.
import { createClient } from 'npm:@supabase/supabase-js@2';
import { deliveryWebhook } from '../_shared/handlers.ts';

const admin = createClient(Deno.env.get('SUPABASE_URL')!, Deno.env.get('SUPABASE_SERVICE_ROLE_KEY')!, { auth: { persistSession: false } });

Deno.serve((req) => deliveryWebhook(req, {
  env: Deno.env.toObject(),
  fetch,
  getUser: async (jwt) => (await admin.auth.getUser(jwt)).data.user?.id ?? null,
  rpc: (fn, args) => admin.rpc(fn, args) as never,
}));
