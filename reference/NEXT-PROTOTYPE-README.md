# MediShip v1 (prototype)

Request-and-accept loop from the Notion business study: a user broadcasts an OTC medicine request,
nearby pharmacies see it live, the first one to say "I have it" wins.

Run: `npm install && npm run dev`, open `/` (customer) and `/pharmacy` (in another tab).

Known limits (on purpose for v1):
- Requests live in server memory (`lib/store.ts`), so they reset on restart and won't work on
  multi-instance serverless hosting. Next: Supabase table + realtime.
- No auth, payments, or prescription flow. OTC only, per the study's scope.
- Area matching is exact text. Next: geolocation / radius.
- Colors and name are placeholders (brand direction still open).
