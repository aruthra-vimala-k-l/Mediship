// Pharmacy onboarding: register with a drug licence, wait for an admin to approve, and only then receive requests.
// Two implementations behind one interface: Supabase (real) and a device-only one for demo mode and the browser tests.
import React, { createContext, useCallback, useContext, useEffect, useMemo, useState } from 'react';
import AsyncStorage from '@react-native-async-storage/async-storage';
import { BACKEND_LOCAL, DEMO, IS_PHARMACY_APP } from './config';
import { DEMO_PHARMACY_NAME } from './backend';
import { sb } from './supabase';
import { useAuth } from './auth';

export type PharmacyStatus = 'pending' | 'approved' | 'rejected' | 'suspended';
export type PharmacyForm = {
  name: string; ownerName: string; phone: string; address: string; city: string; pincode: string; lat?: number; lng?: number;
  licenceNo: string; licenceState: string; licenceValidUntil: string; pharmacistName: string; pharmacistRegNo: string;
};
export type PharmacyRec = PharmacyForm & { id: string; userId: string; status: PharmacyStatus; rejectReason?: string; licenceDocPath?: string; createdAt: string; simulated?: boolean };
export type LicenceDoc = { base64: string; mime: 'image/jpeg' | 'image/png' };

/** In demo mode the approval step is skipped unless EXPO_PUBLIC_PHARMACY_GATE=1 (used by the browser tests of the onboarding flow). */
export const GATE = !DEMO || process.env.EXPO_PUBLIC_PHARMACY_GATE === '1';

// Same checks the database enforces, so people see the problem before they submit.
export function validateForm(f: PharmacyForm, hasDoc: boolean): string | null {
  if (f.name.trim().length < 2) return 'Enter the pharmacy name.';
  if (f.ownerName.trim().length < 2) return 'Enter the owner name.';
  if (!/^[6-9]\d{9}$/.test(f.phone.replace(/\D/g, '').slice(-10))) return 'Enter a 10-digit mobile number for the pharmacy.';
  if (f.address.trim().length < 5) return 'Enter the full shop address.';
  if (!f.city.trim()) return 'Enter the city.';
  if (!/^[1-9]\d{5}$/.test(f.pincode.trim())) return 'Enter a 6-digit PIN code.';
  if (f.lat == null || f.lng == null || Number.isNaN(f.lat) || Number.isNaN(f.lng)) return 'Add the shop location (use the location button) so nearby customers can be matched.';
  if (f.licenceNo.trim().length < 5) return 'Enter the drug licence number (Form 20 / 21).';
  if (!f.licenceState.trim()) return 'Enter the state that issued the licence.';
  if (!/^\d{4}-\d{2}-\d{2}$/.test(f.licenceValidUntil) || new Date(f.licenceValidUntil) < new Date(new Date().toDateString())) return 'Enter a licence expiry date in the future (YYYY-MM-DD).';
  if (!f.pharmacistName.trim() || !f.pharmacistRegNo.trim()) return 'Enter the registered pharmacist on duty and their registration number.';
  if (!hasDoc) return 'Upload a clear photo of the drug licence.';
  return null;
}

export interface Registry {
  mine(userId: string): Promise<PharmacyRec | undefined>;
  register(userId: string, f: PharmacyForm, doc: LicenceDoc): Promise<string | null>;
  resubmit(userId: string, f: PharmacyForm, doc?: LicenceDoc): Promise<string | null>;
  isAdmin(): Promise<boolean>;
  list(): Promise<PharmacyRec[]>;
  review(id: string, status: PharmacyStatus, reason?: string): Promise<string | null>;
  docUrl(path: string): Promise<string | undefined>;
}

const rid = () => Math.random().toString(36).slice(2, 10);
const expired = (r: PharmacyRec) => r.licenceValidUntil < new Date().toISOString().slice(0, 10);
export const isLive = (r?: PharmacyRec) => !!r && r.status === 'approved' && !expired(r);

// ---- device-only ---------------------------------------------------------------------------------------------------
const LKEY = 'sortit.pharmacies.v1';
class LocalRegistry implements Registry {
  private async all(): Promise<PharmacyRec[]> { try { return JSON.parse((await AsyncStorage.getItem(LKEY)) ?? '[]'); } catch { return []; } }
  private async save(l: PharmacyRec[]) { await AsyncStorage.setItem(LKEY, JSON.stringify(l)); }
  async mine(u: string) { return (await this.all()).find((r) => r.userId === u); }
  async register(u: string, f: PharmacyForm, doc: LicenceDoc) {
    const l = await this.all();
    if (l.some((r) => r.licenceNo.toUpperCase() === f.licenceNo.toUpperCase() && r.licenceState.toUpperCase() === f.licenceState.toUpperCase())) return 'That licence number is already registered.';
    l.push({ ...f, id: rid(), userId: u, status: 'pending', licenceDocPath: 'local:' + doc.base64, createdAt: new Date().toISOString() });
    await this.save(l); return null;
  }
  async resubmit(u: string, f: PharmacyForm, doc?: LicenceDoc) {
    const l = await this.all(); const r = l.find((x) => x.userId === u);
    if (!r || !['pending', 'rejected'].includes(r.status)) return 'This application cannot be changed now.';
    Object.assign(r, f, { status: 'pending', rejectReason: undefined }); if (doc) r.licenceDocPath = 'local:' + doc.base64;
    await this.save(l); return null;
  }
  async isAdmin() { return true; }   // device-only demo: whoever opens /admin is the admin
  async list() { return this.all(); }
  async review(id: string, status: PharmacyStatus, reason?: string) {
    const l = await this.all(); const r = l.find((x) => x.id === id); if (!r) return 'Not found';
    if (['rejected', 'suspended'].includes(status) && !reason?.trim()) return 'A reason is required.';
    if (status === 'approved' && (!r.licenceDocPath || r.lat == null || expired(r))) return 'Cannot approve: location, licence document and a valid licence date are required.';
    r.status = status; r.rejectReason = ['rejected', 'suspended'].includes(status) ? reason : undefined; await this.save(l); return null;
  }
  async docUrl(path: string) { return path.startsWith('local:') ? `data:image/jpeg;base64,${path.slice(6)}` : undefined; }
}

// ---- Supabase ------------------------------------------------------------------------------------------------------
type DbRow = Record<string, any>;
const fromRow = (r: DbRow): PharmacyRec => ({
  id: r.id, userId: r.user_id, name: r.name, ownerName: r.owner_name, phone: r.phone ?? '', address: r.address, city: r.city, pincode: r.pincode,
  lat: r.lat ?? undefined, lng: r.lng ?? undefined, licenceNo: r.licence_no, licenceState: r.licence_state, licenceValidUntil: r.licence_valid_until,
  licenceDocPath: r.licence_doc_path ?? undefined, pharmacistName: r.pharmacist_name, pharmacistRegNo: r.pharmacist_reg_no,
  status: r.status, rejectReason: r.reject_reason ?? undefined, createdAt: r.created_at, simulated: r.is_simulated,
});
const toRow = (f: PharmacyForm) => ({
  name: f.name.trim(), owner_name: f.ownerName.trim(), phone: f.phone.replace(/\D/g, '').slice(-10), address: f.address.trim(), city: f.city.trim(), pincode: f.pincode.trim(),
  lat: f.lat, lng: f.lng, licence_no: f.licenceNo.trim(), licence_state: f.licenceState.trim(), licence_valid_until: f.licenceValidUntil,
  pharmacist_name: f.pharmacistName.trim(), pharmacist_reg_no: f.pharmacistRegNo.trim(),
});
const friendly = (m: string) => /mediship_pharmacies_licence_uq|duplicate key/.test(m) ? 'That licence number is already registered.' : m;

class SupabaseRegistry implements Registry {
  private async upload(u: string, doc: LicenceDoc) {
    const path = `${u}/licence-${Date.now()}.${doc.mime === 'image/png' ? 'png' : 'jpg'}`;
    const { error } = await sb().storage.from('pharmacy-licences').upload(path, Uint8Array.from(atob(doc.base64), (c) => c.charCodeAt(0)), { contentType: doc.mime });
    return error ? { error: error.message } : { path };
  }
  async mine(u: string) { const { data } = await sb().from('mediship_pharmacies').select('*').eq('user_id', u).maybeSingle(); return data ? fromRow(data) : undefined; }
  async register(u: string, f: PharmacyForm, doc: LicenceDoc) {
    const up = await this.upload(u, doc); if ('error' in up) return 'Could not upload the licence: ' + up.error;
    const { error } = await sb().from('mediship_pharmacies').insert({ ...toRow(f), user_id: u, licence_doc_path: up.path });
    return error ? friendly(error.message) : null;
  }
  async resubmit(u: string, f: PharmacyForm, doc?: LicenceDoc) {
    const extra: DbRow = {};
    if (doc) { const up = await this.upload(u, doc); if ('error' in up) return 'Could not upload the licence: ' + up.error; extra.licence_doc_path = up.path; }
    const { error } = await sb().from('mediship_pharmacies').update({ ...toRow(f), ...extra, status: 'pending', updated_at: new Date().toISOString() }).eq('user_id', u);
    return error ? friendly(error.message) : null;
  }
  async isAdmin() { const { data } = await sb().rpc('mediship_is_admin'); return data === true; }
  async list() { const { data } = await sb().from('mediship_pharmacies').select('*').order('created_at', { ascending: false }).limit(200); return (data ?? []).map(fromRow); }
  async review(id: string, status: PharmacyStatus, reason?: string) {
    const { error } = await sb().rpc('mediship_review_pharmacy', { p_id: id, p_status: status, p_reason: reason ?? null });
    return error ? error.message : null;
  }
  async docUrl(path: string) { const { data } = await sb().storage.from('pharmacy-licences').createSignedUrl(path, 300); return data?.signedUrl; }
}

export const registry: Registry = BACKEND_LOCAL ? new LocalRegistry() : new SupabaseRegistry();

// ---- app state -----------------------------------------------------------------------------------------------------
type Ctx = { loading: boolean; pharmacy?: PharmacyRec; live: boolean; name: string; refresh(): Promise<void> };
const C = createContext<Ctx>({ loading: true, live: false, name: '', refresh: async () => {} });
export const usePharmacy = () => useContext(C);

export function PharmacyProvider({ children }: { children: React.ReactNode }) {
  const { account, ready } = useAuth();
  const [pharmacy, setPharmacy] = useState<PharmacyRec | undefined>();
  const [loading, setLoading] = useState(true);
  const refresh = useCallback(async () => {
    if (!IS_PHARMACY_APP || !account) { setPharmacy(undefined); setLoading(false); return; }
    setPharmacy(await registry.mine(account.ref)); setLoading(false);
  }, [account?.ref]); // eslint-disable-line react-hooks/exhaustive-deps
  useEffect(() => { if (ready) void refresh(); }, [ready, refresh]);
  // Approvals happen on another device: look again every few seconds while waiting.
  useEffect(() => {
    if (!IS_PHARMACY_APP || !account || pharmacy?.status === 'approved') return;
    const t = setInterval(() => { void refresh(); }, 5000); return () => clearInterval(t);
  }, [account?.ref, pharmacy?.status, refresh]); // eslint-disable-line react-hooks/exhaustive-deps
  const value = useMemo<Ctx>(() => ({
    loading, pharmacy, live: GATE ? isLive(pharmacy) : true,
    name: GATE ? (isLive(pharmacy) ? pharmacy!.name : '') : DEMO_PHARMACY_NAME, refresh,
  }), [loading, pharmacy, refresh]);
  return <C.Provider value={value}>{children}</C.Provider>;
}
