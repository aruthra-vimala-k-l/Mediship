# Sortit MVP: simulated user testing (Dec 26 2026)

These are simulated interviews, not real research. Personas, the pharmacist and the lawyer were role-played from general knowledge of Indian retail pharmacy and health-tech rules. They are for finding gaps, not proof of demand, and the legal points are not legal advice: have a real lawyer review before launch.

## Personas (one per region, each with a different need)
| Region | Persona | Need | What they asked |
|---|---|---|---|
| South | Lakshmi, 58, Madurai | Tamil speaker, English UI | "Where do I type Dolo? What does broadcast mean? Why no price?" |
| North | Rajesh, 34, Lucknow | Ordering for father in a village | "Can I use papa's address and phone? Who do I complain to if the counter price differs?" |
| East | Moushumi, 41, Kolkata | Monthly refills, Rx changes | "Can I re-order last month? Can I pick my regular chemist?" |
| West | Pooja, 32, Pune | Handwritten Rx, Rx-only item | "Will a blurry photo be rejected after I wait? Can Rx medicines be delivered?" |
| Central | Sunita, 45, Sagar | Rural edge, slow net, child with fever at night | "Did my request go? Nobody accepted, now what? What dose?" |
Plus a licensed pharmacist (Schedule H, partial stock, price, record keeping) and a health-tech lawyer (e-pharmacy characterisation, Rx delivery, DPDP Act, intermediary liability, advertising and advice).

## Fixed in this build
- Brand name Sortit everywhere users see it; one `src/brand.ts` holds name, tagline and placeholder colour tokens.
- Prescription-only items (pantoprazole, domperidone, silver sulfadiazine, hydrocortisone cream) carry a "Prescription needed" badge and cannot be sent without a photo.
- Rx photo needs an explicit consent tick, with purpose limited to this order.
- Prescription orders are pickup-only in v1 (delivery disabled with a reason), so the pharmacist checks the Rx in person.
- Search understands brand names and symptoms as aliases (dolo, crocin, electral, digene, "loose motion"). Brand names help search only; nothing is sold or promoted by brand, and there are no prices.
- "Can't find it? Ask pharmacies for ...": a typed medicine name goes out as an item for the pharmacy to confirm.
- Plain wording: "Send to nearby pharmacies" instead of "Broadcast"; a "no medical advice, price set at the counter" line on the cart; the matchmaker role line on the Rx and checkout screens.
- "Verified" pharmacy label changed to "Licensed pharmacy (demo)" because no licence check exists yet.
- Pharmacy request screen flags items asked by name and Rx-needed items.
- Map no longer fails silently when it cannot load (slow or no internet): it says so and the typed address still works.
- No more silent default delivery area (it was Chennai for everyone): users now enter their own, and sending is routed to the location step if empty.
- Completion screen lists full item names.

## Not done yet (ranked)
1. Partial accept and substitution notes from the pharmacy (needs a database change).
2. "Ordering for someone else": recipient name, phone, address and delivery OTP.
3. "My regular pharmacy" pin for refills.
4. Rx photo quality check on upload and a "please resend" reply from the pharmacy.
5. Hindi, Tamil, Bengali and Marathi UI.
6. Rx retention: auto-delete after N days and a delete-my-data button (consent text exists, deletion does not).
7. Pharmacy onboarding: licence number and expiry check, registered pharmacist on duty, shop hours and filters.
8. Real pharmacy-side Rx register export.

## Known security gaps (from the automated PR review, still open)
- Prescription photos are readable by any pharmacy app session while a request is open (the pharmacist must see it to decide). Server-side limits, such as showing the image only after verification and rows scoped per pharmacy, need row-level-security work. The consent text now says nearby pharmacies see it while they decide.
- `customer_ref` sits on request rows that are public-read in the demo database. This is only risky once real auth is on (`EXPO_PUBLIC_AUTH=supabase`); it must move behind per-user row security before that switch.
- Items asked by name are not classified: they go out without an Rx, the pharmacy request says so, delivery is disabled for them, and the pharmacist decides at the counter.

## Demo-only
Payment, platform fee Rs 15 and delivery fee Rs 40 (placeholders), delivery partner, OTP login (code 123456), the catalogue (a pharmacist must validate Rx-flags before launch), the pretend pharmacies, distances, and the "18 pharmacies nearby" count.

## Automated browser checks
`tests/e2e/` has two Playwright flows that pass: a prescription order (gating, consent, accept, pay, collect) and an OTC order with delivery. Customer and pharmacy run in two tabs against the local backend. Not covered: real Supabase across two devices, phones in Expo Go, the no-pharmacy timeout, the Rx reject path, refills.
