// The one Supabase client. In real mode it keeps the signed-in session, so database calls and file uploads carry the user's identity
// and row-level security can tell customers, pharmacies and admins apart.
import AsyncStorage from '@react-native-async-storage/async-storage';
import { createClient, SupabaseClient } from '@supabase/supabase-js';
import { Platform } from 'react-native';
import { DEMO, SUPABASE_KEY, SUPABASE_URL } from './config';

let client: SupabaseClient | null = null;
export function sb(): SupabaseClient {
  if (!client) {
    client = createClient(SUPABASE_URL, SUPABASE_KEY, {
      auth: { storage: AsyncStorage, persistSession: !DEMO, autoRefreshToken: !DEMO, detectSessionInUrl: !DEMO && Platform.OS === 'web' },
    });
  }
  return client;
}

// Calls a Supabase Edge Function as the signed-in user.
export async function callFunction<T = any>(name: string, body: unknown): Promise<{ ok: boolean; status: number; data: T }> {
  const { data } = await sb().auth.getSession();
  const res = await fetch(`${SUPABASE_URL}/functions/v1/${name}`, {
    method: 'POST',
    headers: { 'content-type': 'application/json', apikey: SUPABASE_KEY, authorization: `Bearer ${data.session?.access_token ?? SUPABASE_KEY}` },
    body: JSON.stringify(body),
  });
  let json: any = {};
  try { json = await res.json(); } catch {}
  return { ok: res.ok, status: res.status, data: json };
}
