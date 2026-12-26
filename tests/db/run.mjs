// Runs the Dec 27 migration on an in-memory Postgres (PGlite) and checks who can see and do what.
import { PGlite } from '@electric-sql/pglite';
import { readFileSync } from 'node:fs';
import assert from 'node:assert/strict';

const db = new PGlite();
const here = new URL('.', import.meta.url);
await db.exec(readFileSync(new URL('base.sql', here), 'utf8'));
await db.exec(readFileSync(new URL('../../supabase/migrations/20261227_real_payments_pharmacies_delivery.sql', here), 'utf8'));

let pass = 0, fail = 0;
const t = async (name, fn) => { try { await fn(); pass++; console.log('PASS', name); } catch (e) { fail++; console.log('FAIL', name, '\n   ', String(e.message).split("\n").slice(0,6).join(" | ")); } };
const uid = (n) => `00000000-0000-4000-8000-${String(n).padStart(12, '0')}`;
const [CUST_A, CUST_B, PH_NEAR, PH_FAR, PH_PEND, PH_EXP, ADMIN, PH_NEAR2] = [1, 2, 3, 4, 5, 6, 7, 8].map(uid);

// run sql as a role/user; always resets afterwards
async function as(role, user, sql, params) {
  await db.exec(`set role ${role}; select set_config('request.jwt.claim.sub', '${user ?? ''}', false);`);
  try { return await db.query(sql, params); } finally { await db.exec(`reset role; select set_config('request.jwt.claim.sub', '', false);`); }
}
const sys = (sql, p) => db.query(sql, p);
const fails = async (p, re) => { await assert.rejects(p, re ?? /./); };

for (const u of [CUST_A, CUST_B, PH_NEAR, PH_FAR, PH_PEND, PH_EXP, ADMIN, PH_NEAR2]) await sys('insert into auth.users (id) values ($1)', [u]);
await sys('insert into mediship_admins (user_id) values ($1)', [ADMIN]);

// Chennai T. Nagar is the customer. Near = 1 km away, Far = Bengaluru.
const CUST = { lat: 13.0418, lng: 80.2341 };
const ph = (user, name, lat, lng, lic, status, valid = '2030-01-01') => sys(
  `insert into mediship_pharmacies (user_id, name, owner_name, phone, address, city, pincode, lat, lng, licence_no, licence_state, licence_valid_until, licence_doc_path, pharmacist_name, pharmacist_reg_no, status)
   values ($1,$2,'Owner','9876543210','12 Main Rd','Chennai','600017',$3,$4,$5,'TN',$6,'x/lic.pdf','Pharm','TN-1',$7)`, [user, name, lat, lng, lic, valid, status]);
await ph(PH_NEAR, 'Near Medicals', 13.0500, 80.2400, 'TN-20-001', 'approved');
await ph(PH_NEAR2, 'Near Two', 13.0300, 80.2300, 'TN-20-002', 'approved');
await ph(PH_FAR, 'Far Pharmacy', 12.9716, 77.5946, 'KA-20-001', 'approved');
await ph(PH_PEND, 'Pending Pharmacy', 13.0450, 80.2350, 'TN-20-003', 'pending');
await ph(PH_EXP, 'Expired Licence', 13.0450, 80.2350, 'TN-20-004', 'approved', '2020-01-01');

const mkReq = (user, id, extra = {}) => as('authenticated', user,
  `insert into mediship_requests (id, items, area, total, broadcast_ends_at, customer_ref, lat, lng, has_rx, rx_image)
   values ($1, '[]', 'T Nagar', 0, now() + interval '3 minutes', $2, $3, $4, $5, $6)`,
  [id, user, extra.lat ?? CUST.lat, extra.lng ?? CUST.lng, extra.rx ?? false, extra.rxImage ?? null]);

await t('security status is ready with the demo switches off', async () => {
  const r = await as('anon', null, 'select mediship_security_status() s');
  assert.equal(r.rows[0].s.ready, true, JSON.stringify(r.rows[0].s));
});
await t('security status goes red when a demo switch is on, green again after', async () => {
  await sys("update mediship_config set value='true' where key='demo_payments'");
  assert.equal((await as('anon', null, 'select mediship_security_status() s')).rows[0].s.ready, false);
  await sys("update mediship_config set value='false' where key='demo_payments'");
  assert.equal((await as('anon', null, 'select mediship_security_status() s')).rows[0].s.ready, true);
});
await t('security status goes red if RLS is switched off or an open read policy returns', async () => {
  await sys('alter table mediship_requests disable row level security');
  assert.equal((await as('anon', null, 'select mediship_security_status() s')).rows[0].s.ready, false);
  await sys('alter table mediship_requests enable row level security');
  await sys('create policy leak on mediship_offers for select using (true)');
  assert.equal((await as('anon', null, 'select mediship_security_status() s')).rows[0].s.ready, false);
  await sys('drop policy leak on mediship_offers');
});

await mkReq(CUST_A, 'reqA1');
await t('customer cannot create a request without coordinates', async () => {
  await fails(as('authenticated', CUST_A, `insert into mediship_requests (id, items, area, total, broadcast_ends_at, customer_ref) values ('nocoord','[]','x',0, now()+interval '3 min', $1)`, [CUST_A]));
});
await t('customer cannot create a request in someone else\'s name', async () => { await fails((async () => as('authenticated', CUST_B, `insert into mediship_requests (id, items, area, total, broadcast_ends_at, customer_ref, lat, lng) values ('spoof2','[]','x',0, now()+interval '3 min', $1, 1, 1)`, [CUST_A]))()); });
await t('customer sees only their own requests; anon and others see none', async () => {
  assert.equal((await as('authenticated', CUST_A, "select id from mediship_requests where id='reqA1'")).rows.length, 1);
  assert.equal((await as('authenticated', CUST_B, "select id from mediship_requests where id='reqA1'")).rows.length, 0);
  assert.equal((await as('anon', null, 'select id from mediship_requests')).rows.length, 0);
});
await t('a pharmacy cannot read the requests table directly', async () => {
  assert.equal((await as('authenticated', PH_NEAR, 'select id from mediship_requests')).rows.length, 0);
});
await t('only approved, in-date, nearby pharmacies receive open requests', async () => {
  const names = async (u) => (await as('authenticated', u, 'select mediship_pharmacy_open() r')).rows.length;
  assert.equal(await names(PH_NEAR), 1); assert.equal(await names(PH_NEAR2), 1);
  assert.equal(await names(PH_FAR), 0, 'far'); assert.equal(await names(PH_PEND), 0, 'pending'); assert.equal(await names(PH_EXP), 0, 'expired licence');
  assert.equal(await names(CUST_B), 0, 'customer');
  assert.equal((await as('anon', null, 'select mediship_pharmacy_open() r')).rows.length, 0, 'anon');
});
await t('pharmacy view hides account id and rounds the location', async () => {
  const r = (await as('authenticated', PH_NEAR, 'select mediship_pharmacy_open() r')).rows[0].r;
  assert.equal(r.customer_ref, undefined); assert.equal(r.lat, 13.04); assert.equal(r.lng, 80.23);
});
await t('offers: nearby approved pharmacy ok; far, pending, expired and customers refused', async () => {
  const offer = (u, name = 'Whatever') => as('authenticated', u, 'select to_jsonb(mediship_make_offer($1,$2,30)) r', ['reqA1', name]);
  assert.ok((await offer(PH_NEAR, 'Evil Name')).rows[0].r.id);
  assert.equal((await offer(PH_FAR)).rows[0].r, null);
  await fails(offer(PH_PEND)); await fails(offer(PH_EXP)); await fails(offer(CUST_B));
  await fails(as('anon', null, "select mediship_make_offer('reqA1','x',30)"));
  const o = (await sys("select pharmacy, distance_km from mediship_offers where request_id='reqA1'")).rows;
  assert.deepEqual(o.map((x) => x.pharmacy), ['Near Medicals'], 'name comes from the account, not the caller');
  assert.ok(Number(o[0].distance_km) > 0 && Number(o[0].distance_km) < 2, 'real distance: ' + o[0].distance_km);
});
await t('offers are visible to the customer and the offering pharmacy only', async () => {
  assert.equal((await as('authenticated', CUST_A, 'select * from mediship_offers')).rows.length, 1);
  assert.equal((await as('authenticated', PH_NEAR, 'select * from mediship_offers')).rows.length, 1);
  assert.equal((await as('authenticated', PH_NEAR2, 'select * from mediship_offers')).rows.length, 0);
  assert.equal((await as('authenticated', CUST_B, 'select * from mediship_offers')).rows.length, 0);
});
const offerId = (await sys("select id from mediship_offers where request_id='reqA1'")).rows[0].id;
await t('only the owner can choose an offer', async () => {
  assert.equal((await as('authenticated', CUST_B, "select to_jsonb(mediship_choose_offer('reqA1', $1, 'delivery')) r", [offerId])).rows[0].r, null);
  const r = (await as('authenticated', CUST_A, "select to_jsonb(mediship_choose_offer('reqA1', $1, 'delivery')) r", [offerId])).rows[0].r;
  assert.equal(r.status, 'held'); assert.equal(r.fulfilment, 'delivery'); assert.equal(r.delivery_fee, 40);
});
await t('the demo pay function is refused when demo_payments is off', async () => {
  await fails(as('authenticated', CUST_A, "select mediship_pay('reqA1')"), /gateway/);
});
await t('a customer cannot call the service-only payment functions', async () => {
  await fails(as('authenticated', CUST_A, "select mediship_pay_verified('razorpay','x','p',100,'e')"), /permission denied/);
  await fails(as('anon', null, "select mediship_payment_quote('reqA1', $1)", [CUST_A]), /permission denied/);
});
await t('payment quote needs delivery details, then returns fee + delivery fee in paise', async () => {
  let q = (await sys('select mediship_payment_quote($1,$2) q', ['reqA1', CUST_A])).rows[0].q;
  assert.equal(q.ok, false); assert.equal(q.reason, 'delivery_details_missing');
  await fails(as('authenticated', CUST_B, "select mediship_set_delivery_details('reqA1','n','9876543210','a',1,1)"));
  await as('authenticated', CUST_A, "select mediship_set_delivery_details('reqA1','Aru','9876543210','12 Lake View Rd',13.04,80.23)");
  q = (await sys('select mediship_payment_quote($1,$2) q', ['reqA1', CUST_A])).rows[0].q;
  assert.equal(q.ok, true); assert.equal(q.amount_paise, 5500);
  assert.equal((await sys('select mediship_payment_quote($1,$2) q', ['reqA1', CUST_B])).rows[0].q.reason, 'not_found');
});
await t('delivery details are private to the owner', async () => {
  assert.equal((await as('authenticated', CUST_A, 'select * from mediship_delivery_details')).rows.length, 1);
  assert.equal((await as('authenticated', PH_NEAR, 'select * from mediship_delivery_details')).rows.length, 0);
});
await t('payment webhook: wrong amount is rejected, right amount pays once, repeats are harmless', async () => {
  await sys("select mediship_payment_record('reqA1','razorpay','plink_1',5500)");
  assert.equal((await sys("select mediship_pay_verified('razorpay','plink_1','pay_1',100,'evt0') r")).rows[0].r, 'amount_mismatch');
  await sys("update mediship_payments set status='created'");
  assert.equal((await sys("select mediship_pay_verified('razorpay','plink_1','pay_1',5500,'evt1') r")).rows[0].r, 'paid');
  assert.equal((await sys("select mediship_pay_verified('razorpay','plink_1','pay_1',5500,'evt1') r")).rows[0].r, 'duplicate');
  assert.equal((await sys("select mediship_pay_verified('razorpay','plink_1','pay_1',5500,'evt2') r")).rows[0].r, 'duplicate');
  assert.equal((await sys("select mediship_pay_verified('razorpay','nope','pay_9',5500,'evt3') r")).rows[0].r, 'unknown');
  assert.equal((await sys("select status from mediship_requests where id='reqA1'")).rows[0].status, 'paid');
});
await t('late payment after the hold ended is flagged for refund, order untouched', async () => {
  await mkReq(CUST_A, 'reqLate');
  await as('authenticated', PH_NEAR, "select mediship_make_offer('reqLate','x',30)");
  const oid = (await sys("select id from mediship_offers where request_id='reqLate'")).rows[0].id;
  await as('authenticated', CUST_A, "select mediship_choose_offer('reqLate',$1,'pickup')", [oid]);
  await sys("select mediship_payment_record('reqLate','razorpay','plink_late',1500)");
  await sys("update mediship_requests set pay_by_at = now() - interval '1 minute' where id='reqLate'");
  await sys('select mediship_sweep()');
  assert.equal((await sys("select mediship_pay_verified('razorpay','plink_late','pay_l',1500,'e9') r")).rows[0].r, 'late');
  const r = (await sys("select status, needs_refund from mediship_requests where id='reqLate'")).rows[0];
  assert.deepEqual([r.status, r.needs_refund], ['expired', true]);
});
await t('payment landing after the hold deadline but before the sweep is late, not paid', async () => {
  await mkReq(CUST_A, 'reqEdge');
  await as('authenticated', PH_NEAR, "select mediship_make_offer('reqEdge','x',30)");
  const oid = (await sys("select id from mediship_offers where request_id='reqEdge'")).rows[0].id;
  await as('authenticated', CUST_A, "select mediship_choose_offer('reqEdge',$1,'pickup')", [oid]);
  await sys("select mediship_payment_record('reqEdge','razorpay','plink_edge',1500)");
  await sys("update mediship_requests set pay_by_at = now() - interval '1 second' where id='reqEdge'");   // no sweep run
  assert.equal((await sys("select mediship_pay_verified('razorpay','plink_edge','pay_e',1500,'e10') r")).rows[0].r, 'late');
  const r = (await sys("select status, needs_refund from mediship_requests where id='reqEdge'")).rows[0];
  assert.notEqual(r.status, 'paid'); assert.equal(r.needs_refund, true);
});
await t('rx rejection: refused for an OTC order and for a pharmacy that is out of range', async () => {
  await mkReq(CUST_A, 'reqOtc');
  assert.equal((await as('authenticated', PH_NEAR, "select (mediship_reject_rx('reqOtc','x')).id r")).rows[0].r, null);
  await mkReq(CUST_A, 'reqRxFar', { rx: true, rxImage: `storage:${CUST_A}/reqRxFar.jpg` });
  assert.equal((await as('authenticated', PH_FAR, "select (mediship_reject_rx('reqRxFar','x')).id r")).rows[0].r, null);
  assert.equal((await sys("select status from mediship_requests where id in ('reqOtc','reqRxFar') and status='rx_rejected'")).rows.length, 0);
  const ok = (await as('authenticated', PH_NEAR, "select to_jsonb(mediship_reject_rx('reqRxFar','x')) r")).rows[0].r;
  assert.equal(ok.status, 'rx_rejected');
  await sys("update mediship_requests set status='cancelled' where id='reqOtc'");
});
await t('ownership follows the pharmacy account, not its name', async () => {
  // approved names must be unique ...
  await fails(sys("update mediship_pharmacies set name='Near Medicals' where user_id=$1", [PH_NEAR2]), /unique|duplicate/);
  // ... and even if two accounts did end up sharing a name, the second one gets nothing of the first one's order
  await sys('drop index mediship_pharmacies_name_approved_uq');
  await sys("update mediship_pharmacies set name='Near Medicals' where user_id=$1", [PH_NEAR2]);
  assert.equal((await as('authenticated', PH_NEAR2, "select mediship_pharmacy_has('reqA1') h")).rows[0].h, false);
  assert.equal((await as('authenticated', PH_NEAR2, "select mediship_pharmacy_held(null) r")).rows.length, 0);
  assert.equal((await as('authenticated', PH_NEAR2, "select mediship_can_read_rx('x/y.jpg') r")).rows[0].r, false);
  await fails(as('authenticated', PH_NEAR2, "select mediship_send_message('reqA1','pharmacy','hi')"));
  assert.equal((await as('authenticated', PH_NEAR, "select mediship_pharmacy_has('reqA1') h")).rows[0].h, true);
  await sys("update mediship_pharmacies set name='Near Two' where user_id=$1", [PH_NEAR2]);
  await sys("create unique index mediship_pharmacies_name_approved_uq on mediship_pharmacies (lower(btrim(name))) where status = 'approved'");
});
await t('delivery context: only the holding approved pharmacy, only when paid + delivery', async () => {
  const ctx = (u) => sys('select mediship_delivery_context($1,$2) c', ['reqA1', u]).then((r) => r.rows[0].c);
  assert.equal((await ctx(PH_NEAR2)).reason, 'not_your_order');
  assert.equal((await ctx(PH_PEND)).reason, 'pharmacy_not_approved');
  const c = await ctx(PH_NEAR);
  assert.equal(c.ok, true); assert.equal(c.drop.phone, '9876543210'); assert.equal(c.pickup.name, 'Near Medicals');
});
await t('delivery lifecycle: created, courier assigned, no going backwards, delivered completes the order', async () => {
  await sys("select mediship_delivery_save('reqA1','borzo','B100','created',45000,'https://t/1',null)");
  assert.equal((await sys('select mediship_delivery_context($1,$2) c', ['reqA1', PH_NEAR])).rows[0].c.reason, 'already_created');
  const up = (s, n = null) => sys('select mediship_delivery_update($1,$2,$3,$4,$5,$6,$7) r', ['borzo', 'B100', s, n, n ? '9000000000' : null, null, '{}']).then((r) => r.rows[0].r);
  assert.equal(await up('courier_assigned', 'Ravi'), 'ok');
  assert.equal(await up('created'), 'stale');
  assert.equal(await up('picked_up'), 'ok');
  assert.equal(await up('delivered'), 'ok');
  assert.equal(await up('picked_up'), 'stale');
  assert.equal((await sys("select status from mediship_requests where id='reqA1'")).rows[0].status, 'collected');
  assert.equal((await sys("select mediship_delivery_update('borzo','NOPE','delivered',null,null,null,'{}') r")).rows[0].r, 'unknown');
});
await t('Rx orders cannot be switched to delivery', async () => {
  await mkReq(CUST_A, 'reqRx', { rx: true, rxImage: `storage:${CUST_A}/reqRx.jpg` });
  await as('authenticated', PH_NEAR, "select mediship_make_offer('reqRx','x',30)");
  const oid = (await sys("select id from mediship_offers where request_id='reqRx'")).rows[0].id;
  const r = (await as('authenticated', CUST_A, "select to_jsonb(mediship_choose_offer('reqRx',$1,'delivery')) r", [oid])).rows[0].r;
  assert.equal(r.fulfilment, 'pickup'); assert.equal(r.delivery_fee, 0);
});
await t('Rx photo path must live in the customer\'s own folder', async () => {
  await fails(as('authenticated', CUST_B, `insert into mediship_requests (id, items, area, total, broadcast_ends_at, customer_ref, lat, lng, has_rx, rx_image)
    values ('rxbad','[]','x',0, now()+interval '3 min', $1, 1, 1, true, $2)`, [CUST_B, `storage:${CUST_A}/steal.jpg`]));
});
await t('Rx photo is readable by the owner and the pharmacy deciding, not by others', async () => {
  const can = (u, p) => as('authenticated', u, 'select mediship_can_read_rx($1) c', [p]).then((r) => r.rows[0].c);
  await mkReq(CUST_A, 'reqRx2', { rx: true, rxImage: `storage:${CUST_A}/reqRx2.jpg` });
  const p = `${CUST_A}/reqRx2.jpg`;
  assert.equal(await can(CUST_A, p), true); assert.equal(await can(PH_NEAR, p), true); assert.equal(await can(PH_NEAR2, p), true);
  assert.equal(await can(PH_FAR, p), false); assert.equal(await can(PH_PEND, p), false); assert.equal(await can(CUST_B, p), false);
  await sys(`update mediship_requests set status='held', pharmacy='Near Medicals', pharmacy_id=(select id from mediship_pharmacies where user_id='${PH_NEAR}') where id='reqRx2'`);   // chosen: now only the holder
  assert.equal(await can(PH_NEAR2, p), false); assert.equal(await can(PH_NEAR, p), true);
});
await t('messages: only the two sides of an order, sender is derived from who is calling', async () => {
  await as('authenticated', CUST_A, "select mediship_send_message('reqRx','pharmacy','hi')");        // claims to be pharmacy, is the customer
  await as('authenticated', PH_NEAR, "select mediship_send_message('reqRx','customer','ok')");
  await fails(as('authenticated', PH_NEAR2, "select mediship_send_message('reqRx','pharmacy','x')"));
  await fails(as('authenticated', CUST_B, "select mediship_send_message('reqRx','customer','x')"));
  const m = (await sys("select sender, body from mediship_messages order by id")).rows;
  assert.deepEqual(m.map((x) => x.sender), ['customer', 'pharmacy']);
  assert.equal((await as('authenticated', CUST_B, 'select * from mediship_messages')).rows.length, 0);
  assert.equal((await as('authenticated', PH_NEAR2, 'select * from mediship_messages')).rows.length, 0);
});
await t('pharmacy application: owner can register but cannot approve themselves', async () => {
  const NEW = uid(20); await sys('insert into auth.users (id) values ($1)', [NEW]);
  const ins = (status) => as('authenticated', NEW, `insert into mediship_pharmacies (user_id,name,owner_name,address,city,pincode,licence_no,licence_state,licence_valid_until,pharmacist_name,pharmacist_reg_no${status ? ',status' : ''})
    values ($1,'New Shop','Owner','5 Street Rd','Chennai','600001','TN-20-099','TN','2030-01-01','Pharm','R1'${status ? ',$2' : ''})`, status ? [NEW, status] : [NEW]);
  await fails(ins('approved'));
  await ins();
  await fails(as('authenticated', NEW, "update mediship_pharmacies set status='approved'"));
  await fails(as('authenticated', NEW, "update mediship_pharmacies set reviewed_by=user_id"));
  await fails(as('authenticated', CUST_B, "select mediship_review_pharmacy((select id from mediship_pharmacies where licence_no='TN-20-099'),'approved')"));
  assert.equal((await as('authenticated', CUST_B, 'select * from mediship_pharmacies')).rows.length, 0);
  assert.equal((await as('authenticated', ADMIN, 'select * from mediship_pharmacies')).rows.length, 6);
});
await t('a licence number can be registered only once', async () => {
  const NEW2 = uid(21); await sys('insert into auth.users (id) values ($1)', [NEW2]);
  await fails(as('authenticated', NEW2, `insert into mediship_pharmacies (user_id,name,owner_name,address,city,pincode,licence_no,licence_state,licence_valid_until,pharmacist_name,pharmacist_reg_no)
    values ($1,'Copycat','Owner','5 Street Rd','Chennai','600001','tn-20-099','tn','2030-01-01','Pharm','R1')`, [NEW2]), /unique/);
});
await t('admin review: needs a reason to reject, needs documents + location to approve, then the pharmacy receives requests', async () => {
  const id = (await sys("select id from mediship_pharmacies where licence_no='TN-20-099'")).rows[0].id;
  await fails(as('authenticated', ADMIN, "select mediship_review_pharmacy($1,'rejected','')", [id]));
  await fails(as('authenticated', ADMIN, "select mediship_review_pharmacy($1,'approved')", [id]), /cannot approve/);
  await sys("update mediship_pharmacies set lat=13.04, lng=80.23, licence_doc_path='u/doc.pdf' where id=$1", [id]);
  const r = (await as('authenticated', ADMIN, "select to_jsonb(mediship_review_pharmacy($1,'approved')) r", [id])).rows[0].r;
  assert.equal(r.status, 'approved'); assert.ok(r.reviewed_by);
  const NEW = uid(20);
  await mkReq(CUST_A, 'reqFresh');
  assert.equal((await as('authenticated', NEW, 'select mediship_pharmacy_open() r')).rows.length, 1);
  await as('authenticated', ADMIN, "select mediship_review_pharmacy($1,'suspended','complaint')", [id]);
  assert.equal((await as('authenticated', NEW, 'select mediship_pharmacy_open() r')).rows.length, 0);
});
await t('demo switches restore the open prototype behaviour (and only then)', async () => {
  await sys("update mediship_config set value='true' where key in ('demo_pharmacies','demo_payments','demo_open_access')");
  assert.ok((await as('anon', null, 'select id from mediship_requests')).rows.length > 0);
  await as('anon', null, `insert into mediship_requests (id, items, area, total, broadcast_ends_at, lat, lng) values ('demo1','[]','x',0, now()+interval '3 min', 1, 1)`);
  assert.ok((await as('anon', null, "select to_jsonb(mediship_make_offer('demo1','Pretend Pharmacy',20)) r")).rows[0].r.id);
  await sys("update mediship_config set value='false' where key in ('demo_pharmacies','demo_payments','demo_open_access')");
  assert.equal((await as('anon', null, 'select id from mediship_requests')).rows.length, 0);
});

console.log(`\n${pass} passed, ${fail} failed`);
process.exit(fail ? 1 : 0);
