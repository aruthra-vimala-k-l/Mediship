// Backend adapter for the broadcast / accept / hold loop.
// LocalBackend keeps everything on the device (and syncs browser tabs), so the app works with no setup.
// A Supabase backend plugs into the same interface (see ./supabase.ts once the project exists).
import AsyncStorage from '@react-native-async-storage/async-storage';
import { createClient, SupabaseClient } from '@supabase/supabase-js';

export type Item = { id: string; name: string; pack: string; unit: string; mrp: number; qty: number };
export type Status = 'open' | 'held' | 'paid' | 'collected' | 'expired' | 'unmatched' | 'rx_rejected' | 'cancelled';

export type Req = {
  id: string;
  items: Item[];
  area: string;
  hasRx: boolean;
  total: number; // medicines at MRP
  status: Status;
  pharmacy?: string;
  pharmacyDistanceKm?: number;
  respondedCount: number;
  nearbyCount: number;
  createdAt: number;
  broadcastEndsAt: number;
  payByAt?: number; // customer must pay before this
  holdMin?: number;
  pickupUntil?: number;
};

export const PLATFORM_FEE = 15;
export const BROADCAST_SECONDS = 180;
export const PAY_SECONDS = 300;

export interface Backend {
  create(input: { items: Item[]; area: string; hasRx: boolean }): Promise<Req>;
  get(id: string): Promise<Req | undefined>;
  listOpen(): Promise<Req[]>;
  listHeld(pharmacy: string): Promise<Req[]>; // held (awaiting payment) or paid (awaiting pickup)
  // pharmacy side
  confirmHold(id: string, pharmacy: string, holdMin: number): Promise<Req | undefined>;
  rejectRx(id: string, pharmacy: string): Promise<Req | undefined>;
  decline(id: string): Promise<void>;
  // customer side
  pay(id: string): Promise<Req | undefined>;
  collect(id: string): Promise<Req | undefined>;
  cancel(id: string): Promise<void>;
  expireIfDue(id: string): Promise<Req | undefined>;
  subscribe(cb: () => void): () => void;
}

const KEY = 'mediship.requests.v1';

class LocalBackend implements Backend {
  private reqs = new Map<string, Req>();
  private listeners = new Set<() => void>();
  private ready: Promise<void>;
  private chan: BroadcastChannel | null = null;

  constructor() {
    this.ready = this.load();
    if (typeof BroadcastChannel !== 'undefined') {
      this.chan = new BroadcastChannel('mediship');
      this.chan.onmessage = () => this.load().then(() => this.emit(false));
    }
  }
  private async load() {
    try {
      const raw = await AsyncStorage.getItem(KEY);
      if (raw) this.reqs = new Map(Object.entries(JSON.parse(raw) as Record<string, Req>));
    } catch {}
  }
  private async save() {
    await AsyncStorage.setItem(KEY, JSON.stringify(Object.fromEntries(this.reqs)));
    this.chan?.postMessage('changed');
  }
  private emit(persist = true) {
    this.listeners.forEach((l) => l());
    if (persist) void this.save();
  }
  private sweep() {
    const now = Date.now();
    for (const r of this.reqs.values()) {
      if (r.status === 'open' && now > r.broadcastEndsAt) r.status = 'unmatched';
      if (r.status === 'held' && r.payByAt && now > r.payByAt) r.status = 'expired';
    }
  }
  async create(input: { items: Item[]; area: string; hasRx: boolean }) {
    await this.ready;
    const now = Date.now();
    const r: Req = {
      id: Math.random().toString(36).slice(2, 8),
      items: input.items,
      area: input.area,
      hasRx: input.hasRx,
      total: input.items.reduce((s, i) => s + i.mrp * i.qty, 0),
      status: 'open',
      respondedCount: 0,
      nearbyCount: 18,
      createdAt: now,
      broadcastEndsAt: now + BROADCAST_SECONDS * 1000,
    };
    this.reqs.set(r.id, r);
    this.emit();
    // Demo pharmacy: with nobody else on the network yet, a pretend shop accepts after a few seconds.
    // Switch off with EXPO_PUBLIC_DEMO_PHARMACY=off. A real pharmacy accepting first still wins.
    if (process.env.EXPO_PUBLIC_DEMO_PHARMACY !== 'off') {
      setTimeout(() => { void this.confirmHold(r.id, 'Krishna Medicals', 30); }, 7000);
    }
    return r;
  }
  async get(id: string) { await this.ready; this.sweep(); return this.reqs.get(id); }
  async listOpen() { await this.ready; this.sweep(); return [...this.reqs.values()].filter((r) => r.status === 'open').sort((a, b) => b.createdAt - a.createdAt); }
  async listHeld(pharmacy: string) { await this.ready; this.sweep(); return [...this.reqs.values()].filter((r) => (r.status === 'held' || r.status === 'paid') && r.pharmacy === pharmacy); }
  async confirmHold(id: string, pharmacy: string, holdMin: number) {
    await this.ready; this.sweep();
    const r = this.reqs.get(id);
    if (!r || r.status !== 'open') return undefined; // someone else got there first
    r.status = 'held'; r.pharmacy = pharmacy; r.holdMin = holdMin; r.pharmacyDistanceKm = 1.2;
    r.payByAt = Date.now() + PAY_SECONDS * 1000; r.respondedCount = 3;
    this.emit(); return r;
  }
  async rejectRx(id: string, pharmacy: string) {
    await this.ready; const r = this.reqs.get(id); if (!r || r.status !== 'open') return undefined;
    r.status = 'rx_rejected'; r.pharmacy = pharmacy; this.emit(); return r;
  }
  async decline(_id: string) { /* a decline just hides the request for this pharmacy (handled in UI) */ }
  async pay(id: string) {
    await this.ready; this.sweep(); const r = this.reqs.get(id);
    if (!r || r.status !== 'held') return r;
    r.status = 'paid'; r.pickupUntil = Date.now() + (r.holdMin ?? 30) * 60000; this.emit(); return r;
  }
  async collect(id: string) { await this.ready; const r = this.reqs.get(id); if (r) { r.status = 'collected'; this.emit(); } return r; }
  async cancel(id: string) { await this.ready; const r = this.reqs.get(id); if (r && r.status === 'open') { r.status = 'cancelled'; this.emit(); } }
  async expireIfDue(id: string) { await this.ready; this.sweep(); this.emit(); return this.reqs.get(id); }
  subscribe(cb: () => void) { this.listeners.add(cb); return () => { this.listeners.delete(cb); }; }
}

// ---------------------------------------------------------------------------------------------
// Supabase: lets a customer and a pharmacy on different phones match. The URL and publishable key are
// public by design (row-level security guards the data). Override with EXPO_PUBLIC_SUPABASE_URL / _KEY,
// or set EXPO_PUBLIC_BACKEND=local to stay on-device.
const SB_URL = process.env.EXPO_PUBLIC_SUPABASE_URL ?? 'https://mmlkaxmerxbalxxreesw.supabase.co';
const SB_KEY = process.env.EXPO_PUBLIC_SUPABASE_KEY ?? 'sb_publishable_zex7tJySiCKdFgHfnnnilw_iDoGkLXM';

type Row = {
  id: string; items: Item[]; area: string; has_rx: boolean; total: number; status: Status; pharmacy: string | null;
  pharmacy_distance_km: number | null; responded_count: number; nearby_count: number; created_at: string;
  broadcast_ends_at: string; pay_by_at: string | null; hold_min: number | null; pickup_until: string | null;
};
const ms = (t: string | null) => (t ? new Date(t).getTime() : undefined);
// Expiry is derived on the client from the timestamps, so polling needs one request, not two.
const derive = (r: Req): Req => {
  const now = Date.now();
  if (r.status === 'open' && now > r.broadcastEndsAt) return { ...r, status: 'unmatched' };
  if (r.status === 'held' && r.payByAt && now > r.payByAt) return { ...r, status: 'expired' };
  return r;
};
const toReq = (r: Row): Req => derive({
  id: r.id, items: r.items, area: r.area, hasRx: r.has_rx, total: r.total, status: r.status,
  pharmacy: r.pharmacy ?? undefined, pharmacyDistanceKm: r.pharmacy_distance_km ?? undefined,
  respondedCount: r.responded_count, nearbyCount: r.nearby_count, createdAt: ms(r.created_at)!,
  broadcastEndsAt: ms(r.broadcast_ends_at)!, payByAt: ms(r.pay_by_at), holdMin: r.hold_min ?? undefined,
  pickupUntil: ms(r.pickup_until),
});

class SupabaseBackend implements Backend {
  private sb: SupabaseClient = createClient(SB_URL, SB_KEY, { auth: { persistSession: false, autoRefreshToken: false } });
  private listeners = new Set<() => void>();
  constructor() {
    this.sb.channel('mediship-requests').on('postgres_changes', { event: '*', schema: 'public', table: 'mediship_requests' }, () => this.emit()).subscribe();
  }
  private emit() { this.listeners.forEach((l) => l()); }
  private async sweep() { await this.sb.rpc('mediship_sweep'); }
  async create(input: { items: Item[]; area: string; hasRx: boolean }) {
    const now = Date.now();
    const row = {
      id: Math.random().toString(36).slice(2, 8), items: input.items, area: input.area, has_rx: input.hasRx,
      total: input.items.reduce((s, i) => s + i.mrp * i.qty, 0), status: 'open', nearby_count: 18,
      broadcast_ends_at: new Date(now + BROADCAST_SECONDS * 1000).toISOString(),
    };
    const { data, error } = await this.sb.from('mediship_requests').insert(row).select().single();
    if (error) throw error;
    if (process.env.EXPO_PUBLIC_DEMO_PHARMACY !== 'off') setTimeout(() => { void this.confirmHold(row.id, 'Krishna Medicals', 30); }, 7000);
    return toReq(data as Row);
  }
  async get(id: string) {
    const { data } = await this.sb.from('mediship_requests').select().eq('id', id).maybeSingle();
    return data ? toReq(data as Row) : undefined;
  }
  async listOpen() {
    const { data } = await this.sb.from('mediship_requests').select().eq('status', 'open').gt('broadcast_ends_at', new Date().toISOString()).order('created_at', { ascending: false });
    return ((data ?? []) as Row[]).map(toReq);
  }
  async listHeld(pharmacy: string) {
    const { data } = await this.sb.from('mediship_requests').select().in('status', ['held', 'paid']).eq('pharmacy', pharmacy);
    return ((data ?? []) as Row[]).map(toReq);
  }
  private one(data: unknown) { const r = data as Row | null; return r && r.id ? toReq(r) : undefined; }
  async confirmHold(id: string, pharmacy: string, holdMin: number) { const { data } = await this.sb.rpc('mediship_confirm_hold', { p_id: id, p_pharmacy: pharmacy, p_hold_min: holdMin }); return this.one(data); }
  async rejectRx(id: string, pharmacy: string) { const { data } = await this.sb.rpc('mediship_reject_rx', { p_id: id, p_pharmacy: pharmacy }); return this.one(data); }
  async decline(_id: string) {}
  async pay(id: string) { const { data } = await this.sb.rpc('mediship_pay', { p_id: id }); return this.one(data); }
  async collect(id: string) { await this.sb.rpc('mediship_collect', { p_id: id }); return this.get(id); }
  async cancel(id: string) { await this.sb.rpc('mediship_cancel', { p_id: id }); }
  async expireIfDue(id: string) { return this.get(id); }
  subscribe(cb: () => void) { this.listeners.add(cb); return () => { this.listeners.delete(cb); }; }
}

export const backend: Backend = process.env.EXPO_PUBLIC_BACKEND === 'local' ? new LocalBackend() : new SupabaseBackend();
