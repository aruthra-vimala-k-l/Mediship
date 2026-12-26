# Sortit

Find a medicine nearby, fast. Broadcast a request and the first pharmacy that has it accepts.

One Expo codebase runs in **Expo Go** (iOS/Android) and on the **web**.

```bash
npm install
npx expo start          # press w for web, or scan the QR code with Expo Go
```

## Try the flow
Web: open two tabs. Tab 1 is the customer (`/cart`, tap Broadcast request). Tab 2 is a pharmacy (`/pharmacy/request`, Accept, pick a hold, Confirm and hold). Back in tab 1 you get "Pharmacy found!", then pay and collect.
On your own, a pretend pharmacy (Krishna Medicals) accepts after 7 seconds. Turn it off with `EXPO_PUBLIC_DEMO_PHARMACY=off`.
Payment is simulated: tap Pay to succeed, long-press Pay to preview the failed-payment screen.
Requests live in Supabase (Supabase project, still named `MediShip` internally; tables keep the `mediship_` prefix), so a customer and a pharmacy on two different phones really match. Set `EXPO_PUBLIC_BACKEND=local` to keep everything on-device instead.

## Status
- All 23 wireframe screens are ported (customer flow, pharmacy flow, failure states).
- The broadcast, accept, 5-minute pay window, hold and pickup loop works end to end on the device.
- Supabase backend is live (first pharmacy to accept wins, enforced in the database).
- Next: phone-OTP sign-in and tighter row-level security, a medicine search/picker, the desktop website layout.
- `reference/` holds the earlier Next.js prototype of the matching loop.
- `tools/wireframe-gen/` is the script that converted the wireframe HTML into React Native screens.
