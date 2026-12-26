# Sortit: from demo to working (payments, OTP, delivery, pharmacies)

Everything below sits behind an adapter, so going live is credentials and switches, not new code.
Real mode is the default. `EXPO_PUBLIC_DEMO=1` (or `EXPO_PUBLIC_BACKEND=local`) brings back the pretend OTP (123456), pretend payment and simulated pharmacies.

## What is real now

| Area | How it works | Provider swap |
| --- | --- | --- |
| **Payments** | Customer taps Pay → `create-payment` edge function asks the database what is owed (flat Sortit fee ₹15, plus the courier fee if delivery) and creates a **Razorpay Payment Link** (UPI, cards, netbanking on a hosted page, so it works in Expo Go and on the web). The order becomes *paid* only when Razorpay's **signed webhook** reaches `payment-webhook`. Duplicate events are harmless; a payment after the hold ended is flagged `refund_due`. Live keys are refused unless `ALLOW_LIVE_PAYMENTS=yes`. Sortit never takes a cut of the medicine price: the customer pays the pharmacy at MRP at the counter. | `_shared/payments.ts` (add a Cashfree class next to `RazorpayProvider`) |
| **Login** | Real Supabase phone OTP and Google. The demo OTP exists only with `EXPO_PUBLIC_DEMO=1`. Sign-in **refuses to start** while the database fails `mediship_security_status()`. | Supabase dashboard |
| **Delivery** | Pickup stays the default; delivery is optional and never for prescription orders. After the pharmacy packs and bills, it enters the bill and taps *Book courier* → `create-delivery` books a **Borzo** order (courier collects the pharmacy's bill as cash on delivery, remitted to the pharmacy) → `delivery-webhook` moves status along → customer sees courier and tracking link. | `_shared/delivery.ts` (`mock` for development; Porter / Shadowfax Flash would be another class) |
| **Pharmacies** | Register (shop, address, map location, **drug licence number + expiry, registered pharmacist, licence photo**) → *pending* → admin approves in `/admin` → only then does the pharmacy receive requests, and only within 5 km. Rejections carry a reason and can be resubmitted. A lapsed licence date stops requests automatically. | – |

Why Borzo: it has a public business API with a separate test server and COD support. Porter and Shadowfax need a sales onboarding before their API is visible, so I could not check their docs.

## Tested here vs only written

| Piece | Status |
| --- | --- |
| Database migration, RLS, approvals, payments, delivery, Rx access, security status | **Tested** on in-memory Postgres (`npm run test:db`, 28 checks). Not yet applied to a real Supabase project. |
| Payment and delivery function logic (signatures, amounts, retries, refusals) | **Tested** with fake gateway/courier (`npm run test:functions`, 17 checks). |
| Razorpay and Borzo HTTP calls against the real services | **Not tested**: this sandbox cannot reach them. Request shapes follow their docs; test-mode run is step 5 below. |
| Borzo webhook signature header and status names | **Unconfirmed**: written from memory of the docs (`X-DV-Signature`, HMAC-SHA256 of the body with the callback token). Check against a real test callback. |
| Phone OTP and Google through Supabase | **Not tested** (sandbox cannot send SMS or open Google). The app code path and the security gate are in place. |
| Pharmacy registration → pending → reject → resubmit → approve, admin screen | **Tested in a browser** against the on-device registry (`tests/e2e/pharmacy-onboarding.js`). The Supabase registry has the same interface but is untested against a live project. |
| Six simulated pharmacies | Behaviour **tested** (`npm run test:sim`, and in a browser in demo mode). The bots against a live project are **not run yet**. |
| Existing customer flows (OTC + delivery, Rx order) | **Still pass** in the browser in demo mode. |
| Real map and Expo Go | Not tested (sandbox blocks the map host and Expo). |

## Your checklist (about an hour, in this order)

Never paste keys or passwords into chat. Put them in the dashboards named below or in your own terminal.

1. **Supabase project**: use a **test/staging project first**, not the live prototype. Apply the migrations in `supabase/migrations/` in order (SQL editor, or `supabase db push`).
   For the *existing* prototype project, either leave it as the open demo (set the three `mediship_config` switches to `'true'` and run with `EXPO_PUBLIC_DEMO=1`) or apply the migration and accept that the old open behaviour stops.
2. **Phone sign-in**: Authentication → Providers → Phone → enable, pick an SMS provider (Twilio, MessageBird or Vonage; India needs a DLT-registered sender and template for real SMS, which takes days: start now). For testing, paste the *Test Phone Numbers and OTPs* list printed by `node tools/sim/seed.mjs` so no SMS is needed.
3. **Google sign-in**: Authentication → Providers → Google → create an OAuth client in Google Cloud Console, add Supabase's callback URL, paste the client id and secret in Supabase. Add your app URL to Authentication → URL Configuration.
4. **Make yourself admin**: sign in once, then in the SQL editor: `insert into mediship_admins (user_id) select id from auth.users where phone = '91XXXXXXXXXX';`
5. **Razorpay (test mode)**: create an account, stay in *Test Mode*. Copy the test Key Id and Secret into Edge Function secrets (`RAZORPAY_KEY_ID`, `RAZORPAY_KEY_SECRET`). Add a webhook → `https://<project>.functions.supabase.co/payment-webhook`, event **payment_link.paid**, type a secret and put the same in `RAZORPAY_WEBHOOK_SECRET`. Set `APP_URL` to your web app's address. Deploy `create-payment` and `payment-webhook`. Pay with the test UPI id `success@razorpay`.
   *Going live later needs Razorpay KYC (business PAN, bank account, website with refund policy), the live keys, and `ALLOW_LIVE_PAYMENTS=yes`.*
6. **Delivery**: start with `DELIVERY_PROVIDER=mock` (nothing to sign up for; simulate courier steps with `tools/sim/mock-courier.mjs`). For Borzo: create a business account at borzodelivery.com/in, request API access, put the **test** token and callback token in secrets, set `DELIVERY_PROVIDER=borzo`, and set the callback URL in Borzo's dashboard (Integration) to `.../delivery-webhook`. Deploy `create-delivery` and `delivery-webhook`. Production needs a funded Borzo wallet.
7. **Seed the test accounts** (your own terminal, test project only): `SUPABASE_URL=… SUPABASE_SERVICE_ROLE_KEY=… SIM_PASSWORD=… node tools/sim/seed.mjs --yes`, then start the simulated pharmacies: `SUPABASE_URL=… SUPABASE_ANON_KEY=… SIM_PASSWORD=… node tools/sim/bots.mjs --minutes 60`.
8. **Schedule `sweep-rx`** hourly (deletes prescription photos older than 24 hours); set `CRON_SECRET`.
9. **Real pharmacies**: they register in the pharmacy app; you approve in `/admin` after checking the licence against the state drug controller's records.

## Things to decide or have checked before real customers

- **Delivery money.** The customer pays a flat ₹40 delivery fee inside the app; Borzo charges Sortit its actual price, which varies with distance and may be more. Either quote the real price at checkout or accept a loss/margin. Holding the delivery fee also means Sortit handles money beyond its own fee: have your CA confirm how that is booked.
- **Medicine money on delivery** goes courier → pharmacy (cash on delivery), not through Sortit. Check Borzo's COD remittance terms and whether a courier may carry prescription medicines.
- **Refunds.** A payment that arrives after the 5-minute hold is marked `refund_due`; there is no refund button yet. Refunds are done from the Razorpay dashboard for now.
- **Legal.** Sortit stays a matchmaker: the pharmacy checks any prescription, bills at MRP and hands over. Prescription orders stay pickup only. Get a lawyer to read the pharmacy terms and the privacy notice (prescription photos and phone numbers are personal data) before launch.
- **Radius and distance.** Matching uses straight-line distance within 5 km (`match_radius_km` in `mediship_config`).

## Simulated pharmacies and 15 test accounts

`src/sim/personas.ts` defines them; the same file drives demo mode and the bots.

| # | Pharmacy | Where | Problem it simulates |
| - | --- | --- | --- |
| 1 | Krishna Medicals | T. Nagar, Chennai | None: full stock, answers in seconds |
| 2 | Sri Balaji Pharmacy | Adyar, Chennai | Slow: replies in 1 to 2.5 minutes, usually after the customer gave up |
| 3 | Annai Medicals | Velachery, Chennai | Messy stock list (brand names, misspellings): misses many generic names |
| 4 | Lajpat Nagar Chemist | Delhi | No pharmacist on duty: rejects every prescription order |
| 5 | Salt Lake Health Point | Kolkata | Thin stock; says yes, then ignores chat and lets the hold run out |
| 6 | Bandra Wellness Pharma | Mumbai | Billing system drops about 1 in 5 requests; books couriers |
| 7–9 | Test Pharmacy A, B, C | Anna Nagar, Tambaram (17 km away: must NOT get T. Nagar requests), Connaught Place | Approved, operated by hand |
| 10 | New Pharmacy Waiting | Mylapore | Pending with documents: approve it and watch it start receiving requests |
| 11 | Incomplete Application | Porur | Pending without a licence document: cannot be approved |
| 12 | Krishna Medicals (Andheri) | Mumbai | Pending, same name as a live pharmacy in another city |
| 13 | Blurry Licence Pharmacy | Kolkata | Rejected: resubmit flow |
| 14 | Expired Licence Chemist | Delhi | Rejected: licence expired |
| 15 | Suspended After Complaint | Chennai | Suspended: must receive nothing |

Plus three test customers (Chennai, Delhi, Mumbai) and one admin. All sign in with fixed OTP `123456` once the test numbers are pasted into Supabase.
In **demo mode** (no server) the same six personas answer automatically on the device; the Chennai customer in T. Nagar hears from Krishna, Lajpat Nagar and Bandra within seconds, never from Annai, and Sri Balaji only after the 3-minute window.
