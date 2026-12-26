const { chromium } = require('playwright');
const BASE = 'http://localhost:8101';
const T = (p) => p.evaluate(() => document.body.innerText.replace(/\n+/g,' | ').slice(0,1600));
let fails = 0; const ok = (c, m) => { console.log((c ? 'PASS ' : 'FAIL ') + m); if (!c) fails++; };
const has = async (p, t) => (await T(p)).includes(t);
const wait = (p, t, ms=15000) => p.waitForFunction((t) => document.body.innerText.includes(t), t, { timeout: ms }).then(() => true, () => false);
(async () => {
  const b = await chromium.launch(); const ctx = await b.newContext({ viewport: { width: 390, height: 800 } }); const p = await ctx.newPage();
  p.on('pageerror', e => { console.log('PAGEERR', e.message); fails++; });
  await p.goto(BASE + '/'); await p.waitForTimeout(2500);
  await p.getByText('Get started').click(); await p.waitForTimeout(500);
  await p.getByLabel('Mobile number').fill('9876543210'); await p.getByText('Send OTP').click(); await p.waitForTimeout(800);
  await p.keyboard.type('123456'); await p.waitForTimeout(1200);
  await p.getByLabel('Your name').fill('Lakshmi'); await p.getByText('Continue',{exact:true}).click(); await p.waitForTimeout(1500);
  await p.getByText('Set your location').click(); await p.waitForTimeout(1200);
  await p.getByLabel('Address').fill('12 Temple Road, Madurai');
  await p.getByText('Save address').click(); await p.waitForTimeout(1500);
  ok(await has(p, 'Sortit') && await has(p, 'Hi Lakshmi'), 'home shows Sortit and greeting');
  // brand alias search + in-app navigation (client-side, state kept)
  await p.getByLabel('Search medicine name, salt, or OTC').fill('dolo'); await p.keyboard.press('Enter'); await p.waitForTimeout(1200);
  ok(await has(p, 'Paracetamol 650'), 'search "dolo" finds paracetamol');
  await p.getByText('Add', { exact: true }).first().click();
  // Rx item: pantoprazole
  const q = p.getByPlaceholder('Search medicine or category'); await q.fill('pan 40'); await p.waitForTimeout(500);
  ok(await has(p, 'Prescription needed'), 'pantoprazole shows Prescription needed badge');
  await p.getByText('Add', { exact: true }).first().click();
  // custom item
  await q.fill('Shelcal 500'); await p.waitForTimeout(500);
  ok(await has(p, 'Ask pharmacies for'), 'unknown name offers "ask pharmacies" option');
  await p.getByText('Add', { exact: true }).first().click();
  await p.getByText(/View request/).click(); await p.waitForTimeout(800);
  const cart = await T(p); console.log('cart:', cart);
  ok(cart.includes('Shelcal 500') && cart.includes('Pharmacy to confirm'), 'custom item in cart');
  ok(cart.includes('does not give medical advice'), 'cart shows no-advice line');
  await p.getByText('Send to nearby pharmacies').click(); await p.waitForTimeout(800);
  let rx = await T(p); console.log('rx:', rx);
  ok(rx.includes('A prescription is needed for') && rx.includes('Pantoprazole'), 'Rx screen lists Rx-only item');
  ok(rx.includes('Add a prescription to continue'), 'cannot send without Rx');
  // attach rx: tiny png via file chooser
  const png = Buffer.from('iVBORw0KGgoAAAANSUhEUgAAAAEAAAABCAYAAAAfFcSJAAAADUlEQVR42mP8z8BQDwAEhQGAhKmMIQAAAABJRU5ErkJggg==','base64');
  require('fs').writeFileSync('rx.png', png);
  const [fc] = await Promise.all([p.waitForEvent('filechooser'), p.getByText('Choose from gallery').click()]);
  await fc.setFiles('rx.png'); await p.waitForTimeout(2500); console.log('rx2:', await T(p));
  ok(await has(p, 'Tick the consent to continue'), 'consent required after photo');
  await p.getByRole('checkbox').click(); await p.waitForTimeout(300);
  await p.getByText('Send to nearby pharmacies').last().click();
  ok(await wait(p, 'Live broadcast', 8000), 'radar screen after send');
  // pharmacy side
  const ph = await ctx.newPage(); ph.on('pageerror', e => { console.log('PH PAGEERR', e.message); fails++; });
  await ph.goto(BASE + '/pharmacy/request'); await ph.waitForTimeout(2500);
  const pr = await T(ph); console.log('pharmacy req:', pr);
  ok(pr.includes('Pantoprazole') && pr.includes('asked by name'), 'pharmacy sees items, custom flagged');
  ok(pr.includes('Attached'), 'pharmacy sees Rx attached');
  await ph.getByText(/Accept|I have it/i).first().click(); await ph.waitForTimeout(1000);
  console.log('pharmacy confirm:', await T(ph));
  await ph.getByText('Send my offer').click(); await ph.waitForTimeout(1500);
  ok(await wait(p, 'Demo Pharmacy (you)', 15000), 'customer sees pharmacy offer');
  console.log('customer:', await T(p)); await p.screenshot({ path: 'offers.png' });
  const o = await T(p);
  // customer picks the offer
  await p.getByText('Choose this pharmacy').click(); await p.waitForTimeout(1500);
  let m = await T(p); console.log('match:', m);
  await p.getByText('Review and pay').click(); await p.waitForTimeout(1200);
  let c = await T(p); console.log('checkout:', c);
  ok(c.includes('Sortit platform fee'), 'checkout says Sortit fee');
  ok(c.includes('Prescription orders and items asked by name are collected in person'), 'Rx order: delivery blocked note');
  await p.getByText('Delivery partner', {exact:false}).first().click({force:true}).catch(()=>{}); await p.waitForTimeout(500);
  ok(!(await T(p)).includes('Delivery to '), 'delivery cannot be selected for Rx order');
  await p.getByText(/Pay ₹/).first().click(); await p.waitForTimeout(2500);
  console.log('paid:', await T(p));
  await p.screenshot({path:'paid.png'});
  
  await p.getByLabel('Show QR at pharmacy').click(); await p.waitForTimeout(1500);
  const done = await T(p); console.log('done:', done); ok(done.includes('All yours'), 'order completes');
  // history
  await p.goto(BASE + '/orders').catch(()=>{});
  await b.close(); process.exit(fails ? 1 : 0);
  await b.close(); process.exit(fails ? 1 : 0);
})();
