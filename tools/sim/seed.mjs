// Creates the 15 pharmacy test accounts (+ 3 customers and 1 admin) in a Supabase project, with sign-in by phone.
//
//   SUPABASE_URL=https://<ref>.supabase.co SUPABASE_SERVICE_ROLE_KEY=... SIM_PASSWORD=... node tools/sim/seed.mjs --yes
//
// The service-role key and the password come from your own shell (never paste them into a chat). Safe to run again: it updates in place.
// Only run it against a TEST project. It writes pharmacies straight into the approved/pending/rejected states described in src/sim/personas.ts.
import { createClient } from '@supabase/supabase-js';
import { ACCOUNTS, TEST_ADMIN, TEST_CUSTOMERS, TEST_OTP, testPhoneList } from '../../src/sim/personas.ts';

const url = process.env.SUPABASE_URL, key = process.env.SUPABASE_SERVICE_ROLE_KEY, pw = process.env.SIM_PASSWORD;
if (!url || !key || !pw) { console.error('Set SUPABASE_URL, SUPABASE_SERVICE_ROLE_KEY and SIM_PASSWORD (12+ characters).'); process.exit(1); }
if (pw.length < 12) { console.error('SIM_PASSWORD must be at least 12 characters.'); process.exit(1); }
if (!/^https:\/\/[a-z0-9]+\.supabase\.co$/.test(url)) { console.error('SUPABASE_URL does not look like a Supabase project URL.'); process.exit(1); }
if (!process.argv.includes('--yes')) { console.error(`This will create test users and pharmacies in ${url}.\nRun again with --yes to continue. Use a TEST project only.`); process.exit(1); }

const sb = createClient(url, key, { auth: { persistSession: false } });
// A 1x1 placeholder image standing in for a licence scan.
const PNG = Uint8Array.from(atob('iVBORw0KGgoAAAANSUhEUgAAAAEAAAABCAYAAAAfFcSJAAAADUlEQVR42mP8z8BQDwAEhQGAhKmMIQAAAABJRU5ErkJggg=='), (c) => c.charCodeAt(0));

async function findUser(phone) {
  for (let page = 1; page < 20; page++) {
    const { data, error } = await sb.auth.admin.listUsers({ page, perPage: 200 });
    if (error) throw error;
    const hit = data.users.find((u) => u.phone === `91${phone}`);
    if (hit) return hit;
    if (data.users.length < 200) return null;
  }
  return null;
}
async function ensureUser(phone, meta) {
  const have = await findUser(phone);
  if (have) { await sb.auth.admin.updateUserById(have.id, { password: pw, phone_confirm: true, user_metadata: meta }); return have.id; }
  const { data, error } = await sb.auth.admin.createUser({ phone: `+91${phone}`, password: pw, phone_confirm: true, user_metadata: meta });
  if (error) throw new Error(`createUser ${phone}: ${error.message}`);
  return data.user.id;
}

const rows = [];
for (const a of ACCOUNTS) {
  const id = await ensureUser(a.phone, { simulated: true, role: 'pharmacy', persona: a.persona ?? null });
  let doc = null;
  if (a.hasDoc) {
    doc = `${id}/licence-seed.png`;
    const { error } = await sb.storage.from('pharmacy-licences').upload(doc, PNG, { contentType: 'image/png', upsert: true });
    if (error) throw new Error('upload: ' + error.message);
  }
  const status = a.kind === 'simulator' || a.kind === 'manual-approved' ? 'approved' : a.kind === 'rejected' ? 'rejected' : a.kind === 'suspended' ? 'suspended' : 'pending';
  const row = {
    user_id: id, name: a.name, owner_name: 'Test Owner', phone: a.phone, address: `${a.area} main road`, city: a.city, pincode: a.pincode, lat: a.lat, lng: a.lng,
    licence_no: a.licenceNo, licence_state: a.state, licence_valid_until: a.licenceValidUntil, licence_doc_path: doc,
    pharmacist_name: 'Test Pharmacist', pharmacist_reg_no: `REG-${a.n}`, status, reject_reason: a.rejectReason ?? null,
    reviewed_at: status === 'pending' ? null : new Date().toISOString(), is_simulated: true,
  };
  const { error } = await sb.from('mediship_pharmacies').upsert(row, { onConflict: 'user_id' });
  if (error) throw new Error(`pharmacy ${a.name}: ${error.message}`);
  rows.push({ n: a.n, phone: a.phone, name: a.name, city: a.city, status, kind: a.kind });
}
for (const c of TEST_CUSTOMERS) await ensureUser(c.phone, { simulated: true, role: 'customer', name: c.name });
const adminId = await ensureUser(TEST_ADMIN.phone, { simulated: true, role: 'admin' });
const { error: ae } = await sb.from('mediship_admins').upsert({ user_id: adminId }, { onConflict: 'user_id' });
if (ae) throw new Error('admin: ' + ae.message);

console.table(rows);
console.log(`\nAdmin: ${TEST_ADMIN.phone}   Customers: ${TEST_CUSTOMERS.map((c) => c.phone).join(', ')}`);
console.log(`\nTo sign in by hand without paying for SMS, paste this into Supabase > Authentication > Providers > Phone > Test Phone Numbers and OTPs (code ${TEST_OTP}):\n${testPhoneList()}`);
