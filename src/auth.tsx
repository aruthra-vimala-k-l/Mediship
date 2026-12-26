// Accounts: who is signed in, their profile, saved addresses and monthly refill plans.
//
// Two modes (see src/config.ts):
//   real (default)  Real Supabase Auth: phone OTP through the SMS provider, Google OAuth. The profile is synced to
//                   mediship_profiles (row-level security: own row only). Before any sign-in starts, the app asks the database
//                   whether its security checks pass (mediship_security_status) and refuses if they do not.
//   demo            EXPO_PUBLIC_DEMO=1 (or EXPO_PUBLIC_BACKEND=local): OTP 123456 and a pretend Google. Account and profile live on
//                   this device only; orders carry an opaque random id.
import React, { createContext, useCallback, useContext, useEffect, useMemo, useRef, useState } from 'react';
import { Platform } from 'react-native';
import AsyncStorage from '@react-native-async-storage/async-storage';
import { IS_PHARMACY_APP, REAL_AUTH } from './config';
import { sb } from './supabase';
import type { Item } from './backend';

export const DEMO_OTP = '123456';
export { REAL_AUTH };
export const REFILL_DAYS = 30;
const DAY = 86400000;

export type Address = { id: string; label: 'Home' | 'Work' | 'Other'; line: string; lat?: number; lng?: number };
export type RefillPlan = {
  id: string; label: string; items: Item[]; nextDue: number; remindDays: number; active: boolean; pharmacy?: string;
};
export type Profile = {
  name: string; email?: string; phone?: string;
  addresses: Address[]; activeAddressId?: string;
  refills: RefillPlan[];
  consent: { personalisation: boolean; analytics: boolean; updates: boolean };
};
export type Account = { ref: string; phone?: string; email?: string; provider: 'phone' | 'google' };

const emptyProfile = (): Profile => ({ name: '', addresses: [], refills: [], consent: { personalisation: true, analytics: true, updates: true } });
const rid = () => Math.random().toString(36).slice(2, 10);
const K = { session: 'mediship.session.v1', acct: (ref: string) => `mediship.acct.${ref}`, byPhone: (p: string) => `mediship.byphone.${p}`, byEmail: (e: string) => `mediship.byemail.${e}` };

// First launch after sign-in: name, then location, then home.
export const nextRoute = (p: Profile) => (IS_PHARMACY_APP ? '/pharmacy' : !p.name ? '/setup' : !p.addresses.length ? '/verified' : '/home');
export const cleanPhone = (v: string) => v.replace(/\D/g, '').replace(/^(91|0)(?=\d{10}$)/, '').slice(0, 10);
export const validPhone = (v: string) => /^[6-9]\d{9}$/.test(cleanPhone(v));
export const validEmail = (v: string) => /^[^\s@]+@[^\s@]+\.[^\s@]{2,}$/.test(v.trim());
export const fmtPhone = (p?: string) => (p ? `+91 ${p.slice(0, 5)} ${p.slice(5)}` : '');

type Ctx = {
  ready: boolean;
  account?: Account;
  profile: Profile;
  activeAddress?: Address;
  pendingPhone: string;
  sendOtp(phone: string, signUp?: { name: string; consent: Profile['consent'] }): Promise<string | null>; // error text or null
  verifyOtp(code: string): Promise<{ error?: string; next?: string }>;
  signInGoogle(email?: string): Promise<{ error?: string; next?: string; redirected?: boolean }>;
  signOut(): Promise<void>;
  updateProfile(patch: Partial<Profile>): void;
  saveAddress(a: Omit<Address, 'id'>): Address;
  removeAddress(id: string): void;
  setActiveAddress(id: string): void;
  addRefill(p: { label: string; items: Item[]; pharmacy?: string; startsInDays?: number }): RefillPlan;
  updateRefill(id: string, patch: Partial<RefillPlan>): void;
  removeRefill(id: string): void;
  advanceRefill(id: string): void; // an order was placed from this plan: next one is a month out
};
const C = createContext<Ctx>(null as never);
export const useAuth = () => useContext(C);

const real = sb;

// Real sign-in refuses to start while the database is open. This asks the live database, not a setting in the app.
async function securityError(): Promise<string | null> {
  try {
    const { data, error } = await real().rpc('mediship_security_status');
    if (error) return 'Sign-in is switched off: the server security check could not run. Apply the latest database migration.';
    if (!data?.ready) return `Sign-in is switched off until the database is locked down (${(data?.problems ?? []).slice(0, 2).join('; ')}).`;
    return null;
  } catch { return 'Sign-in is switched off: could not reach the server to run its security check.'; }
}

export function AuthProvider({ children }: { children: React.ReactNode }) {
  const [ready, setReady] = useState(false);
  const [account, setAccount] = useState<Account | undefined>();
  const [profile, setProfile] = useState<Profile>(emptyProfile());
  const [pendingPhone, setPendingPhone] = useState('');
  const pendingSignUp = useRef<{ name: string; consent: Profile["consent"] } | undefined>(undefined);
  const accountRef = useRef<Account | undefined>(undefined);
  accountRef.current = account;
  const syncTimer = useRef<ReturnType<typeof setTimeout> | undefined>(undefined);

  const loadProfile = useCallback(async (a: Account) => {
    let p = emptyProfile();
    try { const raw = await AsyncStorage.getItem(K.acct(a.ref)); if (raw) p = { ...p, ...JSON.parse(raw) }; } catch {}
    if (REAL_AUTH) {
      try {
        const { data } = await real().from('mediship_profiles').select('data').eq('user_id', a.ref).maybeSingle();
        if (data?.data && Object.keys(data.data).length) p = { ...p, ...(data.data as Partial<Profile>) };
      } catch {}
    }
    if (a.phone && !p.phone) p.phone = a.phone;
    if (a.email && !p.email) p.email = a.email;
    return p;
  }, []);

  // Restore the session on launch.
  useEffect(() => {
    let alive = true;
    (async () => {
      try {
        if (REAL_AUTH) {
          const { data } = await real().auth.getSession();
          const u = data.session?.user;
          if (u && alive) {
            const a: Account = { ref: u.id, phone: u.phone ? u.phone.replace(/^\+?91/, '') : undefined, email: u.email ?? undefined, provider: u.app_metadata?.provider === 'google' ? 'google' : 'phone' };
            setAccount(a); setProfile(await loadProfile(a));
          }
        } else {
          const ref = await AsyncStorage.getItem(K.session);
          if (ref) {
            const raw = await AsyncStorage.getItem(`mediship.acctmeta.${ref}`);
            if (raw && alive) { const a = JSON.parse(raw) as Account; setAccount(a); setProfile(await loadProfile(a)); }
          }
        }
      } catch {} finally { if (alive) setReady(true); }
    })();
    return () => { alive = false; };
  }, [loadProfile]);

  // Persist profile changes (device always; Supabase when real auth is on).
  const persist = useCallback((p: Profile) => {
    const a = accountRef.current;
    if (!a) return;
    void AsyncStorage.setItem(K.acct(a.ref), JSON.stringify(p));
    if (REAL_AUTH) {
      clearTimeout(syncTimer.current);
      syncTimer.current = setTimeout(() => {
        void real().from('mediship_profiles').upsert({ user_id: a.ref, data: p, updated_at: new Date().toISOString() });
      }, 800);
    }
  }, []);
  const mutate = useCallback((fn: (p: Profile) => Profile) => {
    setProfile((cur) => { const next = fn(cur); persist(next); return next; });
  }, [persist]);

  const finishSignIn = useCallback(async (a: Account, isNew: boolean): Promise<Profile> => {
    setAccount(a);
    if (!REAL_AUTH) { await AsyncStorage.multiSet([[K.session, a.ref], [`mediship.acctmeta.${a.ref}`, JSON.stringify(a)]]); }
    let p = await loadProfile(a);
    if (isNew && pendingSignUp.current) { p = { ...p, name: pendingSignUp.current.name || p.name, consent: pendingSignUp.current.consent }; pendingSignUp.current = undefined; }
    setProfile(p);
    void AsyncStorage.setItem(K.acct(a.ref), JSON.stringify(p));
    return p;
  }, [loadProfile]);

  const sendOtp: Ctx['sendOtp'] = async (phone, signUp) => {
    const p = cleanPhone(phone);
    if (!validPhone(p)) return 'Enter a valid 10-digit mobile number.';
    pendingSignUp.current = signUp;
    setPendingPhone(p);
    if (REAL_AUTH) {
      const blocked = await securityError();
      if (blocked) return blocked;
      const { error } = await real().auth.signInWithOtp({ phone: `+91${p}` });
      return error ? error.message : null;
    }
    return null;
  };

  const verifyOtp: Ctx['verifyOtp'] = async (code) => {
    const p = pendingPhone;
    if (!p) return { error: 'Start again from the login screen.' };
    if (REAL_AUTH) {
      const { data, error } = await real().auth.verifyOtp({ phone: `+91${p}`, token: code, type: 'sms' });
      if (error || !data.user) return { error: error?.message ?? 'That code did not work.' };
      const a: Account = { ref: data.user.id, phone: p, provider: 'phone' };
      const exists = !!(await AsyncStorage.getItem(K.acct(a.ref)));
      return { next: nextRoute(await finishSignIn(a, !exists)) };
    }
    if (code !== DEMO_OTP) return { error: 'That code is not right. In demo mode use 123456.' };
    const known = await AsyncStorage.getItem(K.byPhone(p));
    const ref = known ?? `u_${rid()}${rid()}`;
    if (!known) await AsyncStorage.setItem(K.byPhone(p), ref);
    return { next: nextRoute(await finishSignIn({ ref, phone: p, provider: 'phone' }, !known)) };
  };

  const signInGoogle: Ctx['signInGoogle'] = async (email) => {
    if (REAL_AUTH) {
      if (Platform.OS !== 'web') return { error: 'Google sign-in needs the web app or a development build.' };
      const blocked = await securityError();
      if (blocked) return { error: blocked };
      const { error } = await real().auth.signInWithOAuth({ provider: 'google', options: { redirectTo: window.location.origin } });
      return error ? { error: error.message } : { redirected: true };
    }
    const e = (email ?? '').trim().toLowerCase();
    if (!validEmail(e)) return { error: 'Enter an email address.' };
    const known = await AsyncStorage.getItem(K.byEmail(e));
    const ref = known ?? `g_${rid()}${rid()}`;
    if (!known) await AsyncStorage.setItem(K.byEmail(e), ref);
    pendingSignUp.current = undefined;
    return { next: nextRoute(await finishSignIn({ ref, email: e, provider: 'google' }, !known)) };
  };

  const signOut = async () => {
    if (REAL_AUTH) { try { await real().auth.signOut(); } catch {} }
    await AsyncStorage.removeItem(K.session);
    setAccount(undefined); setProfile(emptyProfile());
  };

  const value = useMemo<Ctx>(() => {
    const activeAddress = profile.addresses.find((x) => x.id === profile.activeAddressId) ?? profile.addresses[0];
    return {
      ready, account, profile, activeAddress, pendingPhone, sendOtp, verifyOtp, signInGoogle, signOut,
      updateProfile: (patch) => mutate((p) => ({ ...p, ...patch })),
      saveAddress: (a) => {
        const full: Address = { ...a, id: rid() };
        // One Home and one Work at most: saving again replaces the old one.
        mutate((p) => ({ ...p, addresses: [...p.addresses.filter((x) => a.label === 'Other' || x.label !== a.label), full], activeAddressId: full.id }));
        return full;
      },
      removeAddress: (id) => mutate((p) => {
        const addresses = p.addresses.filter((x) => x.id !== id);
        return { ...p, addresses, activeAddressId: p.activeAddressId === id ? addresses[0]?.id : p.activeAddressId };
      }),
      setActiveAddress: (id) => mutate((p) => ({ ...p, activeAddressId: id })),
      addRefill: ({ label, items, pharmacy, startsInDays = REFILL_DAYS }) => {
        const plan: RefillPlan = { id: rid(), label, items: items.map((i) => ({ ...i })), pharmacy, nextDue: Date.now() + startsInDays * DAY, remindDays: 3, active: true };
        mutate((p) => ({ ...p, refills: [...p.refills, plan] }));
        return plan;
      },
      updateRefill: (id, patch) => mutate((p) => ({ ...p, refills: p.refills.map((r) => (r.id === id ? { ...r, ...patch } : r)) })),
      removeRefill: (id) => mutate((p) => ({ ...p, refills: p.refills.filter((r) => r.id !== id) })),
      advanceRefill: (id) => mutate((p) => ({ ...p, refills: p.refills.map((r) => (r.id === id ? { ...r, nextDue: Math.max(Date.now(), r.nextDue) + REFILL_DAYS * DAY } : r)) })),
    };
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [ready, account, profile, pendingPhone, mutate]);

  return <C.Provider value={value}>{children}</C.Provider>;
}

// "In 5 days" / "Due today" / "3 days overdue"
export function dueText(nextDue: number, now = Date.now()) {
  const d = Math.ceil((nextDue - now) / DAY);
  if (d > 1) return `In ${d} days`;
  if (d === 1) return 'Tomorrow';
  if (d === 0) return 'Due today';
  return `${-d} day${d === -1 ? '' : 's'} overdue`;
}
export const isDue = (r: RefillPlan, now = Date.now()) => r.active && now >= r.nextDue - r.remindDays * DAY;
