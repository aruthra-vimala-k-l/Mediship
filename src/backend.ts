// Backend adapter for the broadcast / accept / hold loop.
// LocalBackend keeps everything on the device (and syncs browser tabs), so the app works with no setup.
// A Supabase backend plugs into the same interface (see ./supabase.ts once the project exists).
import AsyncStorage from '@react-native-async-storage/async-storage';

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

export const backend: Backend = new LocalBackend();
