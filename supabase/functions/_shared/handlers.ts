// The four edge functions' logic, with every outside thing (database, auth, provider) passed in, so it can be tested in Node.
import { getPaymentProvider, type PaymentEnv } from './payments.ts';
import { getDeliveryProvider, type DeliveryEnv } from './delivery.ts';
import type { Fetch } from './payments.ts';

export type Deps = {
  env: PaymentEnv & DeliveryEnv & { APP_URL?: string };
  fetch: Fetch;
  /** Resolves a user's JWT to their id, or null. */
  getUser(jwt: string): Promise<string | null>;
  /** Calls a service-role-only database function. */
  rpc(fn: string, args: Record<string, unknown>): Promise<{ data: any; error: { message: string } | null }>;
};

const CORS = { 'access-control-allow-origin': '*', 'access-control-allow-headers': 'authorization, content-type, apikey, x-client-info', 'access-control-allow-methods': 'POST, OPTIONS' };
const json = (status: number, body: unknown) => new Response(JSON.stringify(body), { status, headers: { ...CORS, 'content-type': 'application/json' } });

async function caller(req: Request, d: Deps): Promise<string | null> {
  const jwt = (req.headers.get('authorization') ?? '').replace(/^Bearer\s+/i, '');
  return jwt ? d.getUser(jwt) : null;
}
const bodyOf = async (req: Request) => { try { return await req.json(); } catch { return {}; } };

// Customer taps Pay: the server decides the amount and creates the hosted payment page.
export async function createPayment(req: Request, d: Deps): Promise<Response> {
  if (req.method === 'OPTIONS') return new Response(null, { headers: CORS });
  if (req.method !== 'POST') return json(405, { error: 'POST only' });
  const user = await caller(req, d);
  if (!user) return json(401, { error: 'Sign in first' });
  const { requestId } = await bodyOf(req);
  if (typeof requestId !== 'string' || !requestId) return json(400, { error: 'requestId required' });
  const q = await d.rpc('mediship_payment_quote', { p_request_id: requestId, p_user: user });
  if (q.error) return json(500, { error: 'quote failed' });
  if (!q.data?.ok) return json(409, { error: q.data?.reason ?? 'not_payable' });
  let provider;
  try { provider = getPaymentProvider(d.env, d.fetch); } catch (e) { return json(503, { error: String((e as Error).message) }); }
  try {
    const link = await provider.createPayment({
      requestId, amountPaise: q.data.amount_paise,
      description: `Sortit matching fee${q.data.amount_paise > 1500 ? ' + delivery fee' : ''} for order ${requestId}`,
      callbackUrl: `${d.env.APP_URL ?? ''}/checkout?order=${encodeURIComponent(requestId)}`,
    });
    const rec = await d.rpc('mediship_payment_record', { p_request_id: requestId, p_provider: provider.name, p_ref: link.providerRef, p_amount: q.data.amount_paise });
    if (rec.error) return json(500, { error: 'could not record payment' });
    return json(200, { checkoutUrl: link.checkoutUrl, amountPaise: q.data.amount_paise, provider: provider.name });
  } catch (e) {
    return json(502, { error: 'payment provider error', detail: String((e as Error).message).slice(0, 200) });
  }
}

// The gateway tells us money arrived. Only a correctly signed message counts; the browser redirect never marks anything paid.
export async function paymentWebhook(req: Request, d: Deps): Promise<Response> {
  if (req.method !== 'POST') return json(405, { error: 'POST only' });
  const raw = await req.text();
  let provider;
  try { provider = getPaymentProvider(d.env, d.fetch); } catch { return json(503, { error: 'not configured' }); }
  const ev = await provider.verifyWebhook(raw, req.headers);
  if (!ev) return json(401, { error: 'bad signature' });
  if (ev.kind === 'ignored') return json(200, { ignored: ev.reason });
  const r = await d.rpc('mediship_pay_verified', { p_provider: provider.name, p_ref: ev.providerRef, p_payment_id: ev.paymentId, p_amount_paise: ev.amountPaise, p_event_id: ev.eventId });
  if (r.error) return json(500, { error: 'database error' });   // non-2xx makes the gateway retry
  return json(200, { result: r.data });
}

// The pharmacy has packed the order and billed it: book the courier. The bill amount is what the courier collects for the pharmacy.
export async function createDelivery(req: Request, d: Deps): Promise<Response> {
  if (req.method === 'OPTIONS') return new Response(null, { headers: CORS });
  if (req.method !== 'POST') return json(405, { error: 'POST only' });
  const user = await caller(req, d);
  if (!user) return json(401, { error: 'Sign in first' });
  const { requestId, billInr } = await bodyOf(req);
  const bill = Number(billInr);
  if (typeof requestId !== 'string' || !Number.isFinite(bill) || bill < 0 || bill > 50000) return json(400, { error: 'requestId and billInr (0 to 50000) required' });
  const c = await d.rpc('mediship_delivery_context', { p_request_id: requestId, p_user: user });
  if (c.error) return json(500, { error: 'lookup failed' });
  if (!c.data?.ok) return json(409, { error: c.data?.reason });
  let provider;
  try { provider = getDeliveryProvider(d.env, d.fetch); } catch (e) { return json(503, { error: String((e as Error).message) }); }
  const codPaise = Math.round(bill * 100);
  try {
    const o = await provider.createOrder({ requestId, pickup: c.data.pickup, drop: c.data.drop, codPaise });
    await d.rpc('mediship_delivery_save', { p_request_id: requestId, p_provider: provider.name, p_order_id: o.orderId, p_status: o.status, p_cod_paise: codPaise, p_tracking: o.trackingUrl ?? null, p_error: null });
    return json(200, { provider: provider.name, orderId: o.orderId, trackingUrl: o.trackingUrl ?? null });
  } catch (e) {
    await d.rpc('mediship_delivery_save', { p_request_id: requestId, p_provider: provider.name, p_order_id: null, p_status: 'failed', p_cod_paise: codPaise, p_tracking: null, p_error: String((e as Error).message).slice(0, 300) });
    return json(502, { error: 'delivery partner error' });
  }
}

export async function deliveryWebhook(req: Request, d: Deps): Promise<Response> {
  if (req.method !== 'POST') return json(405, { error: 'POST only' });
  const raw = await req.text();
  let provider;
  try { provider = getDeliveryProvider(d.env, d.fetch); } catch { return json(503, { error: 'not configured' }); }
  const ev = await provider.verifyWebhook(raw, req.headers);
  if (!ev) return json(401, { error: 'bad signature' });
  if (ev.kind === 'ignored') return json(200, { ignored: ev.reason });
  const r = await d.rpc('mediship_delivery_update', { p_provider: provider.name, p_order_id: ev.orderId, p_status: ev.status, p_courier_name: ev.courierName ?? null, p_courier_phone: ev.courierPhone ?? null, p_tracking: ev.trackingUrl ?? null, p_event: ev.raw });
  if (r.error) return json(500, { error: 'database error' });
  return json(200, { result: r.data });
}
