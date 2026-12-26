// One place for "is this the real thing or a demo?".
//
// Default (nothing set): REAL. Phone OTP and Google sign-in through Supabase, payments through the gateway, pharmacies registered
// and approved, and a database that refuses to sign anyone in until its security checks pass.
//
// EXPO_PUBLIC_DEMO=1 turns every pretend behaviour on at once, for development and for the browser tests:
//   demo OTP 123456, "Google" asks for any email, pretend payment, simulated pharmacies answer requests, no approval step.
// EXPO_PUBLIC_BACKEND=local (everything stays on the device) always implies DEMO, because there is no server to be real with.
export const BACKEND_LOCAL = process.env.EXPO_PUBLIC_BACKEND === 'local';
export const DEMO = process.env.EXPO_PUBLIC_DEMO === '1' || BACKEND_LOCAL;
export const REAL_AUTH = !DEMO;
export const DEMO_PAYMENTS = DEMO;
export const DEMO_PHARMACIES = DEMO;
// Simulated pharmacies (see src/sim/personas.ts) reply automatically in demo mode. EXPO_PUBLIC_DEMO_PHARMACY=off silences them.
export const SIM_PHARMACIES = DEMO && process.env.EXPO_PUBLIC_DEMO_PHARMACY !== 'off';
export const IS_PHARMACY_APP = process.env.EXPO_PUBLIC_VARIANT === 'pharmacy';
// The payment page runs in the gateway's TEST mode until EXPO_PUBLIC_PAYMENTS_LIVE=1 (and the server has live keys + ALLOW_LIVE_PAYMENTS=yes).
export const PAYMENTS_TEST = process.env.EXPO_PUBLIC_PAYMENTS_LIVE !== '1';
export const SUPABASE_URL = process.env.EXPO_PUBLIC_SUPABASE_URL ?? 'https://mmlkaxmerxbalxxreesw.supabase.co';
export const SUPABASE_KEY = process.env.EXPO_PUBLIC_SUPABASE_KEY ?? 'sb_publishable_zex7tJySiCKdFgHfnnnilw_iDoGkLXM';
