# MediShip customer app: user flow

```
Welcome ──(signed in already)──────────────────────────────► Home
   │
   ▼
Login ── phone number ─► OTP ─┐
   │                          ├─ new user, no name ─► Name setup ─► "You're in!" ─► Set location ─► Home
   ├─ Continue with Google ───┤
   └─ Sign up (name + DPDP consent) ─► OTP        returning user ─────────────────────────────────► Home

Home
 ├─ location chip ─► Saved addresses (Home / Work / Other) ─► Add address (map pin + label)
 ├─ search / categories / Snap Rx ─► Cart ─► Prescription (optional) ─► Radar ─► Offers ─► Pay ─► Collect ─► Rate
 ├─ "Order in progress" banner ─► resumes the order where it stopped
 ├─ "Refill due" banner ─► cart pre-filled from the refill plan
 ├─ "Order again" cards ─► cart pre-filled from a past order
 ├─ Refills tab ─► monthly refill plans (pause, remind, order early, remove)
 ├─ Orders tab ─► history ─► Order details ─► Order again / Repeat every month
 └─ Profile tab ─► name, saved addresses, orders, refills, data choices (DPDP), log out
```

Rules
- Every screen except Welcome, Login, Sign up and OTP needs an account; logged-out visits go to Login.
- Orders carry an opaque account id, so history follows the account, not the phone.
- A monthly refill never charges or sends anything by itself. It reminds, and one tap asks nearby pharmacies.
- Pharmacies still bill medicines at MRP at the counter; the app only takes the matching fee.

Demo vs real sign-in (`EXPO_PUBLIC_AUTH`)
- default (demo): OTP code is `123456`, "Google" asks for any email. The profile (name, addresses, refills) is kept on the device only.
- `supabase`: real phone OTP and Google through Supabase Auth, profile synced to `mediship_profiles` (own row only).
  Needs Phone (with an SMS provider) and Google enabled in the Supabase dashboard first. Not yet tested against real providers.
