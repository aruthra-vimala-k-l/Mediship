# Supabase

Schema is in `migrations/`; edge functions in `functions/`. Go-live steps are in [docs/go-live.md](../docs/go-live.md).

## Security model (after `20261227_real_payments_pharmacies_delivery.sql`)

| Who | Can do |
| --- | --- |
| Signed-in customer | Create requests (with a map location) and read their own. Choose an offer, pay, chat, review on their own orders only. Read their own profile and delivery details. |
| Approved pharmacy (licence in date) | Call `mediship_pharmacy_open()` for open requests **within 5 km**, `mediship_pharmacy_held()` for their own orders. Cannot read the requests table, so never sees the customer's account id; location is rounded to ~1 km. Make offers under the name on their approved account (the caller cannot choose the name). |
| Prescription photos | Private `rx-images` bucket, own folder. A pharmacy can read one only while the request is open and nearby, or after the customer picked that pharmacy. Short-lived signed links. |
| Pharmacy licence documents | Private `pharmacy-licences` bucket. Owner and admins only. |
| Admin (`mediship_admins`) | Read applications, approve / reject / suspend with `mediship_review_pharmacy()`. A reason is required to reject or suspend. Approval needs location, a licence document and an in-date licence. |
| Anyone else (anon) | Nothing. |
| Edge functions (service role) | Create payment links, apply verified payments, book couriers, apply courier updates. Browser clients are revoked from these functions. |

Three switches in `mediship_config` (default `false`) bring back the open prototype for a throwaway demo project only:
`demo_payments`, `demo_pharmacies`, `demo_open_access`. `mediship_security_status()` reports `ready: false` while any is on, and the
app **refuses to start phone or Google sign-in** until it says `ready: true` (it also checks RLS is on everywhere, no read-everything
policy exists, and both buckets are private).

## Tests

```bash
npm run test:db          # runs the migration on an in-memory Postgres (PGlite) and checks who can see/do what
npm run test:functions   # payment + delivery edge function logic with fake gateway, courier and database
npm run test:sim         # simulated pharmacy accounts and behaviour
```
