// Pretends to be the courier company while DELIVERY_PROVIDER=mock: posts a signed status event to the delivery-webhook function.
//   SUPABASE_URL=... DELIVERY_MOCK_SECRET=... node tools/sim/mock-courier.mjs <orderId> <created|courier_assigned|picked_up|delivered|cancelled> [courierName]
import { createHmac } from 'node:crypto';
const [orderId, status, courierName] = process.argv.slice(2);
const { SUPABASE_URL, DELIVERY_MOCK_SECRET } = process.env;
if (!orderId || !status || !SUPABASE_URL || !DELIVERY_MOCK_SECRET) { console.error('usage: node mock-courier.mjs <orderId> <status> [courierName]  (needs SUPABASE_URL, DELIVERY_MOCK_SECRET)'); process.exit(1); }
const body = JSON.stringify({ orderId, status, courierName, courierPhone: courierName ? '9000000000' : undefined });
const res = await fetch(`${SUPABASE_URL}/functions/v1/delivery-webhook`, { method: 'POST', headers: { 'content-type': 'application/json', 'x-sortit-signature': createHmac('sha256', DELIVERY_MOCK_SECRET).update(body).digest('hex') }, body });
console.log(res.status, await res.text());
