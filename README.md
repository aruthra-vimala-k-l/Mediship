# MediShip

Find a medicine nearby, fast. Broadcast a request and the first pharmacy that has it accepts.

One Expo codebase runs in **Expo Go** (iOS/Android) and on the **web**.

```bash
npm install
npx expo start          # press w for web, or scan the QR code with Expo Go
```

## Status
- All 23 wireframe screens are ported (customer flow, pharmacy flow, failure states).
- Next: wire the flow (cart, timers, hold), then Supabase for the real broadcast and accept loop.
- `reference/` holds the earlier Next.js prototype of the matching loop.
- `tools/wireframe-gen/` is the script that converted the wireframe HTML into React Native screens.
