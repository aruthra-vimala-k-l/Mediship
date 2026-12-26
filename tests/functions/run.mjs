// Edge-function logic with a fake database, fake gateway and fake courier. Run: node tests/functions/run.mjs
import assert from 'node:assert/strict';
import { createPayment, paymentWebhook, createDelivery, deliveryWebhook } from '../../supabase/functions/_shared/handlers.ts';
import { hmacHex } from '../../supabase/functions/_shared/crypto.ts';
import { mapBorzoStatus } from '../../supabase/functions/_shared/delivery.ts';

let pass = 0, fail = 0;
const t = async (n, f) => { try { await f(); pass++; console.log('PASS', n); } catch (e) { fail++; console.log('FAIL', n, '\n   ', e.message.split('\n').slice(0, 4).join(' | ')); } };

const env = { PAYMENT_PROVIDER: 'razorpay', RAZORPAY_KEY_ID: 'rzp_test_abc', RAZORPAY_KEY_SECRET: 'sec', RAZORPAY_WEBHOOK_SECRET: 'whsec', APP_URL: 'https://app.test',
  DELIVERY_PROVIDER: 'borzo', BORZO_TOKEN: 'tok', BORZO_CALLBACK_TOKEN: 'cbtok' };
function deps(over = {}) {
  const calls = [], fetches = [];
  const d = {
    env: { ...env }, calls, fetches,
    fetch: async (url, init) => { fetches.push({ url, init }); return d.fetchReply(url, init); },
    fetchReply: () => new Response('{}', { status: 500 }),
    getUser: async (jwt) => (jwt === 'good' ? 'user-1' : null),
    rpc: async (fn, args) => { calls.push([fn, args]); return d.rpcReply(fn, args); },
    rpcReply: () => ({ data: null, error: null }),
    ...over,
  };
  return d;
}
const post = (body, headers = {}, raw) => new Request('https://fn.test/', { method: 'POST', headers: { 'content-type': 'application/json', ...headers }, body: raw ?? JSON.stringify(body) });
const authed = (body) => post(body, { authorization: 'Bearer good' });

await t('create-payment: needs sign-in', async () => {
  assert.equal((await createPayment(post({ requestId: 'r1' }), deps())).status, 401);
});
await t('create-payment: amount comes from the database quote, never the request body', async () => {
  const d = deps();
  d.rpcReply = (fn) => (fn === 'mediship_payment_quote' ? { data: { ok: true, amount_paise: 5500 }, error: null } : { data: null, error: null });
  d.fetchReply = () => new Response(JSON.stringify({ id: 'plink_1', short_url: 'https://rzp.io/i/abc' }), { status: 200 });
  const res = await createPayment(authed({ requestId: 'r1', amountPaise: 1 }), d);
  assert.equal(res.status, 200); assert.equal((await res.json()).checkoutUrl, 'https://rzp.io/i/abc');
  const sent = JSON.parse(d.fetches[0].init.body);
  assert.equal(sent.amount, 5500); assert.equal(sent.currency, 'INR');
  assert.match(d.fetches[0].init.headers.authorization, /^Basic /);
  assert.deepEqual(d.calls.find((c) => c[0] === 'mediship_payment_record')[1], { p_request_id: 'r1', p_provider: 'razorpay', p_ref: 'plink_1', p_amount: 5500 });
  assert.equal(d.calls[0][1].p_user, 'user-1');
});
await t('create-payment: not payable / not yours returns 409 and never calls the gateway', async () => {
  const d = deps(); d.rpcReply = () => ({ data: { ok: false, reason: 'not_payable' }, error: null });
  assert.equal((await createPayment(authed({ requestId: 'r1' }), d)).status, 409); assert.equal(d.fetches.length, 0);
});
await t('create-payment: a live Razorpay key is refused unless explicitly allowed', async () => {
  const d = deps(); d.env.RAZORPAY_KEY_ID = 'rzp_live_x';
  d.rpcReply = () => ({ data: { ok: true, amount_paise: 1500 }, error: null });
  const res = await createPayment(authed({ requestId: 'r1' }), d);
  assert.equal(res.status, 503); assert.match((await res.json()).error, /ALLOW_LIVE_PAYMENTS/); assert.equal(d.fetches.length, 0);
});
await t('create-payment: gateway failure is a clean 502', async () => {
  const d = deps(); d.rpcReply = () => ({ data: { ok: true, amount_paise: 1500 }, error: null });
  assert.equal((await createPayment(authed({ requestId: 'r1' }), d)).status, 502);
});

const paidEvent = (over = {}) => JSON.stringify({ event: 'payment_link.paid', payload: { payment_link: { entity: { id: 'plink_1' } }, payment: { entity: { id: 'pay_1', amount: 5500, status: 'captured' } } }, ...over });
const signed = async (raw, secret = 'whsec', extra = {}) => post(null, { 'x-razorpay-signature': await hmacHex(secret, raw), 'x-razorpay-event-id': 'evt_1', ...extra }, raw);

await t('payment webhook: wrong or missing signature is rejected and touches nothing', async () => {
  const d = deps(); const raw = paidEvent();
  assert.equal((await paymentWebhook(await signed(raw, 'wrong'), d)).status, 401);
  assert.equal((await paymentWebhook(post(null, {}, raw), d)).status, 401);
  assert.equal(d.calls.length, 0);
});
await t('payment webhook: a body changed after signing is rejected', async () => {
  const d = deps(); const raw = paidEvent(); const req = await signed(raw);
  const tampered = post(null, { 'x-razorpay-signature': req.headers.get('x-razorpay-signature') }, raw.replace('5500', '100'));
  assert.equal((await paymentWebhook(tampered, d)).status, 401);
});
await t('payment webhook: valid paid event calls the verified-pay function with the gateway amount', async () => {
  const d = deps(); d.rpcReply = () => ({ data: 'paid', error: null });
  const res = await paymentWebhook(await signed(paidEvent()), d);
  assert.equal(res.status, 200); assert.equal((await res.json()).result, 'paid');
  assert.deepEqual(d.calls[0], ['mediship_pay_verified', { p_provider: 'razorpay', p_ref: 'plink_1', p_payment_id: 'pay_1', p_amount_paise: 5500, p_event_id: 'evt_1' }]);
});
await t('payment webhook: other events are acknowledged and ignored; database errors ask for a retry', async () => {
  const d = deps();
  const r = await paymentWebhook(await signed(JSON.stringify({ event: 'payment.failed' })), d);
  assert.equal(r.status, 200); assert.equal(d.calls.length, 0);
  d.rpcReply = () => ({ data: null, error: { message: 'boom' } });
  assert.equal((await paymentWebhook(await signed(paidEvent()), d)).status, 500);
});

const ctxOk = { ok: true, pickup: { name: 'Shop', phone: '9876543210', address: '1 Rd', lat: 13.05, lng: 80.24 }, drop: { name: 'Aru', phone: '9123456780', address: '2 Rd', lat: 13.04, lng: 80.23 } };
await t('create-delivery: books a Borzo order with COD for the bill, saves it', async () => {
  const d = deps(); d.rpcReply = (fn) => (fn === 'mediship_delivery_context' ? { data: ctxOk, error: null } : { data: null, error: null });
  d.fetchReply = () => new Response(JSON.stringify({ is_successful: true, order: { order_id: 777, status: 'new', points: [{ tracking_url: 'https://t/p' }, { tracking_url: 'https://t/d' }] } }), { status: 200 });
  const res = await createDelivery(authed({ requestId: 'r1', billInr: 450 }), d);
  assert.equal(res.status, 200); assert.equal((await res.json()).orderId, '777');
  const f = d.fetches[0]; assert.match(f.url, /robotapitest-in\.borzodelivery\.com/); assert.equal(f.init.headers['x-dv-auth-token'], 'tok');
  const body = JSON.parse(f.init.body); assert.equal(body.points.length, 2); assert.equal(body.points[1].taking_amount, '450.00'); assert.equal(body.points[0].contact_person.phone, '+919876543210');
  const save = d.calls.find((c) => c[0] === 'mediship_delivery_save')[1];
  assert.equal(save.p_status, 'created'); assert.equal(save.p_cod_paise, 45000); assert.equal(save.p_tracking, 'https://t/d');
});
await t('create-delivery: refused when the database says not your order / Rx / not paid', async () => {
  for (const reason of ['not_your_order', 'rx_pickup_only', 'not_ready_for_delivery', 'pharmacy_not_approved']) {
    const d = deps(); d.rpcReply = () => ({ data: { ok: false, reason }, error: null });
    const res = await createDelivery(authed({ requestId: 'r1', billInr: 10 }), d);
    assert.equal(res.status, 409); assert.equal((await res.json()).error, reason); assert.equal(d.fetches.length, 0);
  }
});
await t('create-delivery: partner failure is recorded as failed so it can be retried', async () => {
  const d = deps(); d.rpcReply = (fn) => (fn === 'mediship_delivery_context' ? { data: ctxOk, error: null } : { data: null, error: null });
  assert.equal((await createDelivery(authed({ requestId: 'r1', billInr: 0 }), d)).status, 502);
  assert.equal(d.calls.find((c) => c[0] === 'mediship_delivery_save')[1].p_status, 'failed');
});
await t('create-delivery: bad input and no sign-in', async () => {
  assert.equal((await createDelivery(post({ requestId: 'r1', billInr: 1 }), deps())).status, 401);
  assert.equal((await createDelivery(authed({ requestId: 'r1', billInr: -5 }), deps())).status, 400);
  assert.equal((await createDelivery(authed({ requestId: 'r1', billInr: 'x' }), deps())).status, 400);
});
await t('mock delivery provider books without any network', async () => {
  const d = deps(); d.env.DELIVERY_PROVIDER = 'mock'; d.rpcReply = (fn) => (fn === 'mediship_delivery_context' ? { data: ctxOk, error: null } : { data: null, error: null });
  const res = await createDelivery(authed({ requestId: 'r1', billInr: 100 }), d);
  assert.equal(res.status, 200); assert.match((await res.json()).orderId, /^MOCK-r1-/); assert.equal(d.fetches.length, 0);
});
const borzoEvent = (order) => JSON.stringify({ event_type: 'order_changed', order: { order_id: 777, ...order }, courier: order.courier });
await t('delivery webhook: signature required; statuses map; courier details pass through', async () => {
  const d = deps(); d.rpcReply = () => ({ data: 'ok', error: null });
  const raw = borzoEvent({ status: 'active', courier: { name: 'Ravi', phone: '9000000000' }, points: [{ delivery: { status: 'planned' } }, {}] });
  assert.equal((await deliveryWebhook(post(null, { 'x-dv-signature': 'nope' }, raw), d)).status, 401);
  const ok = await deliveryWebhook(post(null, { 'x-dv-signature': await hmacHex('cbtok', raw) }, raw), d);
  assert.equal(ok.status, 200);
  const a = d.calls[0][1]; assert.equal(a.p_status, 'courier_assigned'); assert.equal(a.p_courier_name, 'Ravi'); assert.equal(a.p_order_id, '777');
  assert.equal(mapBorzoStatus({ status: 'completed' }), 'delivered'); assert.equal(mapBorzoStatus({ status: 'canceled' }), 'cancelled');
  assert.equal(mapBorzoStatus({ status: 'active', points: [{ delivery: { status: 'finished' } }] }), 'picked_up');
});
await t('delivery webhook (mock provider): signed events from the simulator are applied', async () => {
  const d = deps(); d.env.DELIVERY_PROVIDER = 'mock'; d.env.DELIVERY_MOCK_SECRET = 'm'; d.rpcReply = () => ({ data: 'ok', error: null });
  const raw = JSON.stringify({ orderId: 'MOCK-1', status: 'delivered' });
  assert.equal((await deliveryWebhook(post(null, { 'x-sortit-signature': await hmacHex('m', raw) }, raw), d)).status, 200);
  assert.equal(d.calls[0][1].p_status, 'delivered');
  assert.equal((await deliveryWebhook(post(null, { 'x-sortit-signature': 'bad' }, raw), d)).status, 401);
});
await t('unconfigured provider answers 503 instead of crashing', async () => {
  const d = deps(); d.env = {};
  assert.equal((await paymentWebhook(post(null, {}, '{}'), d)).status, 503);
});

console.log(`\n${pass} passed, ${fail} failed`); process.exit(fail ? 1 : 0);
