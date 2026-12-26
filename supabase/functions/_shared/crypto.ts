// Web-standard crypto only, so the same code runs in Deno (Supabase Edge Functions) and Node tests.
const enc = new TextEncoder();

export async function hmacHex(secret: string, body: string): Promise<string> {
  const key = await crypto.subtle.importKey('raw', enc.encode(secret), { name: 'HMAC', hash: 'SHA-256' }, false, ['sign']);
  const sig = new Uint8Array(await crypto.subtle.sign('HMAC', key, enc.encode(body)));
  return Array.from(sig, (b) => b.toString(16).padStart(2, '0')).join('');
}

// Constant-time string compare, so a wrong signature does not leak how many characters matched.
export function safeEqual(a: string, b: string): boolean {
  const x = enc.encode(a), y = enc.encode(b);
  let diff = x.length ^ y.length;
  for (let i = 0; i < Math.max(x.length, y.length); i++) diff |= (x[i] ?? 0) ^ (y[i] ?? 0);
  return diff === 0;
}

export async function verifyHmac(secret: string | undefined, body: string, given: string | null): Promise<boolean> {
  if (!secret || !given) return false;
  return safeEqual(await hmacHex(secret, body), given.trim().toLowerCase());
}
