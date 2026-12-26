// Demo mode with the six simulated pharmacies on: each answers (or not) as its persona does.
// Build:  EXPO_PUBLIC_BACKEND=local npx expo export --platform web --output-dir /tmp/dist-sim
// Serve:  python3 tests/e2e/spa.py /tmp/dist-sim 8103 &      Run: node tests/e2e/sim-pharmacies.js
const { chromium } = require('playwright');
const BASE = 'http://localhost:8103';
const T = (p) => p.evaluate(() => document.body.innerText.replace(/\n+/g, ' | ').slice(0, 2400));
let fails = 0; const ok = (c, m) => { console.log((c ? 'PASS ' : 'FAIL ') + m); if (!c) fails++; };
const wait = (p, t, ms = 20000) => p.waitForFunction((t) => document.body.innerText.includes(t), t, { timeout: ms }).then(() => true, () => false);
(async () => {
  const { PERSONAS, hasStock } = await import('../../src/sim/personas.ts');
  const b = await chromium.launch(); const ctx = await b.newContext({ viewport: { width: 390, height: 800 } }); const p = await ctx.newPage();
  p.on('pageerror', (e) => { console.log('PAGEERR', e.message); fails++; });
  await p.goto(BASE + '/'); await p.waitForTimeout(2500);
  await p.getByText('Get started').click(); await p.waitForTimeout(500);
  await p.getByLabel('Mobile number').fill('9876543211'); await p.getByText('Send OTP').click(); await p.waitForTimeout(800);
  await p.keyboard.type('123456'); await p.waitForTimeout(1200);
  await p.getByLabel('Your name').fill('Test'); await p.getByText('Continue', { exact: true }).click(); await p.waitForTimeout(1500);
  await p.getByText('Set your location').click(); await p.waitForTimeout(1200);
  await p.getByLabel('Address').fill('T Nagar, Chennai'); await p.getByText('Save address').click(); await p.waitForTimeout(1500);
  await p.getByLabel('Search medicine name, salt, or OTC').fill('electral'); await p.keyboard.press('Enter'); await p.waitForTimeout(1200);
  await p.getByText('Add', { exact: true }).first().click();
  await p.getByText(/View request/).click(); await p.waitForTimeout(800);
  await p.getByText('Send to nearby pharmacies').click(); await p.waitForTimeout(800);
  const itemName = 'Oral rehydration salts';
  await p.getByText('Send to nearby pharmacies').last().click();
  ok(await wait(p, 'Live broadcast', 8000), 'request broadcast');
  const stocking = PERSONAS.filter((x) => hasStock(x, itemName)).map((x) => x.name);
  const lacking = PERSONAS.filter((x) => !hasStock(x, itemName)).map((x) => x.name);
  console.log('expected to be able to answer:', stocking.join(', '), '| no stock:', lacking.join(', '));
  ok(await wait(p, 'Krishna Medicals', 40000), 'the good pharmacy answers within seconds');
  await p.waitForTimeout(20000);
  const t = await T(p); console.log(t.slice(0, 600));
  for (const n of lacking) ok(!t.includes(n), `${n} has no stock so does not answer`);
  const answered = stocking.filter((n) => t.includes(n));
  ok(answered.length >= 1, `at least one stocking pharmacy answered (${answered.join(', ')})`);
  ok(!t.includes('Sri Balaji Pharmacy'), 'the slow pharmacy has not answered inside the first 40 seconds');
  await b.close(); process.exit(fails ? 1 : 0);
})();
