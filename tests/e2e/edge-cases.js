const { chromium } = require('playwright');
const BASE = 'http://localhost:8101';
const T = (p) => p.evaluate(() => document.body.innerText.replace(/\n+/g,' | ').slice(0,1600));
let fails = 0; const ok = (c, m) => { console.log((c ? 'PASS ' : 'FAIL ') + m); if (!c) fails++; };
const wait = (p, t, ms=12000) => p.waitForFunction((t) => document.body.innerText.includes(t), t, { timeout: ms }).then(() => true, () => false);
async function login(p, name) {
  await p.goto(BASE + '/'); await p.waitForTimeout(2500);
  await p.getByText('Get started').click(); await p.waitForTimeout(500);
  await p.getByLabel('Mobile number').fill('9876543210'); await p.getByText('Send OTP').click(); await p.waitForTimeout(800);
  await p.keyboard.type('123456'); await p.waitForTimeout(1200);
  await p.getByLabel('Your name').fill(name); await p.getByText('Continue',{exact:true}).click(); await p.waitForTimeout(1500);
  await p.getByText('Set your location').click(); await p.waitForTimeout(1200);
  await p.getByLabel('Address').fill('12 Temple Road, Madurai'); await p.getByText('Save address').click(); await p.waitForTimeout(1500);
}
const png = Buffer.from('iVBORw0KGgoAAAANSUhEUgAAAAEAAAABCAYAAAAfFcSJAAAADUlEQVR42mP8z8BQDwAEhQGAhKmMIQAAAABJRU5ErkJggg==','base64');
require('fs').writeFileSync('rx.png', png);
(async () => {
  const b = await chromium.launch(); const ctx = await b.newContext({ viewport: { width: 390, height: 800 } }); const p = await ctx.newPage();
  p.on('pageerror', e => { console.log('PAGEERR', e.message); fails++; });
  await login(p, 'Tester');
  // --- custom id collisions
  await p.goto(BASE + '/search'); await p.waitForTimeout(1500);
  const q = p.getByPlaceholder('Search medicine or category');
  for (const n of ['Dolo 650x', 'dolo-650x', '???']) { await q.fill(n); await p.waitForTimeout(300); await p.getByText('Add', { exact: true }).last().click(); }
  await p.getByText(/View request/).click(); await p.waitForTimeout(800);
  const cart = await T(p);
  ok(/Dolo 650x/.test(cart) && /dolo-650x/.test(cart) && /\?\?\?/.test(cart), 'three custom names kept as separate rows');
  // --- Rx reject reaches the customer
  await p.goto(BASE + '/search?q=pan 40'); await p.waitForTimeout(2500);
  await p.getByText('Add', { exact: true }).first().click();
  await p.getByText(/View request/).click(); await p.waitForTimeout(800);
  await p.getByText('Send to nearby pharmacies').click(); await p.waitForTimeout(800);
  const [fc] = await Promise.all([p.waitForEvent('filechooser'), p.getByText('Choose from gallery').click()]);
  await fc.setFiles('rx.png'); await p.waitForTimeout(2000);
  await p.getByRole('checkbox').click(); await p.getByText('Send to nearby pharmacies').last().click();
  ok(await wait(p, 'Live broadcast', 8000), 'rx request sent');
  const ph = await ctx.newPage(); ph.on('pageerror', e => { console.log('PH PAGEERR', e.message); fails++; });
  await ph.goto(BASE + '/pharmacy/request'); await ph.waitForTimeout(2500);
  await ph.getByText('Accept request').click(); await ph.waitForTimeout(1000);
  await ph.getByText(/Reject it/).click(); await ph.waitForTimeout(1500);
  ok(await wait(p, 'Prescription', 8000) && !(await T(p)).includes('Asking 18 pharmacies'), 'customer leaves Radar after Rx reject');
  console.log('after reject:', (await T(p)).slice(0,300));
  // --- back from Radar cancels the request
  await p.goto(BASE + '/search?q=electral'); await p.waitForTimeout(2500);
  await p.getByText('Add', { exact: true }).first().click();
  await p.getByText(/View request/).click(); await p.waitForTimeout(800);
  await p.getByText('Send to nearby pharmacies').click(); await p.waitForTimeout(800);
  await p.getByText('Send to nearby pharmacies').last().click();
  ok(await wait(p, 'Live broadcast', 8000), 'otc request sent');
  await ph.goto(BASE + '/pharmacy/request'); await ph.waitForTimeout(2500);
  ok((await T(ph)).includes('Oral rehydration'), 'pharmacy sees open request');
  await p.getByLabel('Back').last().click({timeout:5000}); await p.waitForTimeout(1500);
  await ph.goto(BASE + '/pharmacy/request'); await ph.waitForTimeout(2500);
  ok((await T(ph)).includes('No open requests'), 'request cancelled when customer backs out');
  // --- collect needs payment: opening /complete for an open request must not complete it
  await b.close(); process.exit(fails ? 1 : 0);
})();
