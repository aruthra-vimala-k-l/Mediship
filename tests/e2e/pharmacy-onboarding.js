// Pharmacy registration -> pending -> admin rejects (reason needed) -> resubmit -> admin approves -> pharmacy home.
// Build:  EXPO_PUBLIC_VARIANT=pharmacy EXPO_PUBLIC_PHARMACY_GATE=1 EXPO_PUBLIC_BACKEND=local npx expo export --platform web --output-dir /tmp/dist-ph
// Serve:  python3 tests/e2e/spa.py /tmp/dist-ph 8102 &      Run: node tests/e2e/pharmacy-onboarding.js
const { chromium } = require('playwright');
const BASE = 'http://localhost:8102';
const T = (p) => p.evaluate(() => document.body.innerText.replace(/\n+/g, ' | ').slice(0, 2000));
let fails = 0; const ok = (c, m) => { console.log((c ? 'PASS ' : 'FAIL ') + m); if (!c) fails++; };
const wait = (p, t, ms = 12000) => p.waitForFunction((t) => document.body.innerText.includes(t), t, { timeout: ms }).then(() => true, () => false);
const PNG = Buffer.from('iVBORw0KGgoAAAANSUhEUgAAAAEAAAABCAYAAAAfFcSJAAAADUlEQVR42mP8z8BQDwAEhQGAhKmMIQAAAABJRU5ErkJggg==', 'base64');
(async () => {
  const b = await chromium.launch(); const ctx = await b.newContext({ viewport: { width: 390, height: 900 } }); const p = await ctx.newPage();
  p.on('pageerror', (e) => { console.log('PAGEERR', e.message); fails++; });
  await p.goto(BASE + '/pharmacy'); await p.waitForTimeout(2500);
  ok(await wait(p, 'Mobile number') || (await T(p)).includes('Continue'), 'not signed in: sent to login');
  await p.getByLabel('Mobile number').fill('9000000107'); await p.getByText('Send OTP').click(); await p.waitForTimeout(800);
  await p.keyboard.type('123456'); await p.waitForTimeout(2500);
  ok(await wait(p, 'Register your pharmacy'), 'signed in with no pharmacy: sent to registration');

  // validation
  await p.getByText('Send for review').click(); await p.waitForTimeout(400);
  ok((await T(p)).includes('Enter the pharmacy name'), 'empty form is refused with a plain message');

  const fill = async (o) => { for (const [id, v] of Object.entries(o)) await p.locator(`#${id}, [id="${id}"]`).first().fill(v); };
  await fill({ 'ph-name': 'Test Pharmacy A (Anna Nagar)', 'ph-owner': 'Meena', 'ph-phone': '9000000107', 'ph-address': '14 Second Avenue', 'ph-city': 'Chennai', 'ph-pin': '600040', 'ph-lat': '13.085', 'ph-lng': '80.2101',
    'ph-licno': 'TN/20/2021/9001', 'ph-licstate': 'TN', 'ph-licvalid': '2020-01-01', 'ph-rph': 'K. Rao', 'ph-rphreg': 'TN-5521' });
  const [fc] = await Promise.all([p.waitForEvent('filechooser'), p.getByText('Choose licence photo').click()]);
  await fc.setFiles({ name: 'licence.png', mimeType: 'image/png', buffer: PNG }); await p.waitForTimeout(600);
  await p.getByText('Send for review').click(); await p.waitForTimeout(400);
  ok((await T(p)).includes('expiry date in the future'), 'expired licence date is refused');
  await fill({ 'ph-licvalid': '2031-01-01' });
  await p.getByText('Send for review').click();
  ok(await wait(p, 'Under review'), 'application submitted: shows "Under review"');
  ok(!(await T(p)).includes('Hi,') , 'pending pharmacy cannot reach the home screen');
  await p.goto(BASE + '/pharmacy/request'); await p.waitForTimeout(1500);
  ok(await wait(p, 'Under review'), 'pending pharmacy is bounced from request screens');

  // admin (second tab, same browser = same device registry)
  const a = await ctx.newPage(); a.on('pageerror', (e) => { console.log('ADMIN PAGEERR', e.message); fails++; });
  await a.goto(BASE + '/admin'); await a.waitForTimeout(2000);
  ok(await wait(a, 'Pharmacy approvals'), 'admin screen opens');
  ok(await wait(a, 'Test Pharmacy A (Anna Nagar)'), 'application is in the pending queue');
  ok((await T(a)).includes('TN/20/2021/9001'), 'admin sees the licence number');
  await a.getByLabel('Reject Test Pharmacy A (Anna Nagar)').click(); await a.waitForTimeout(400);
  ok((await T(a)).includes('A reason is required'), 'rejecting without a reason is refused');
  await a.getByLabel('Reason').fill('Licence photo is unreadable'); await a.getByLabel('Reject Test Pharmacy A (Anna Nagar)').click(); await a.waitForTimeout(800);
  ok(await wait(p, 'Not approved yet', 15000), 'pharmacy sees the rejection by itself');
  ok((await T(p)).includes('Licence photo is unreadable'), 'pharmacy sees the reason');

  await p.getByText('Update and resubmit').click(); await p.waitForTimeout(800);
  ok((await T(p)).includes('Update your application'), 'resubmit form opens, prefilled');
  await p.getByText('Send for review again').click();
  ok(await wait(p, 'Under review'), 'resubmitted: back to review');
  await a.getByText(/^Pending \(/).click(); await a.waitForTimeout(500);
  await a.getByLabel('Approve Test Pharmacy A (Anna Nagar)').click(); await a.waitForTimeout(800);
  ok(await p.waitForFunction(() => !document.body.innerText.includes('Under review') && document.body.innerText.includes('Test Pharmacy A (Anna Nagar)'), null, { timeout: 15000 }).then(() => true, () => false), 'approved: pharmacy home opens by itself with its own name');
  await p.screenshot({ path: '/tmp/pharmacy-home.png' });
  await b.close(); process.exit(fails ? 1 : 0);
})();
