# Supabase

Project: MediShip (ap-south-1). The schema lives in `migrations/` (applied through the Supabase connector).

Prototype security notes:
- No customer names or phone numbers are stored, and requests are deleted after 24 hours.
- Anyone with the public key can read requests and call the `mediship_*` functions. Before real users,
  add phone-OTP sign-in and row-level security (customers see their own requests, pharmacies see open ones).
