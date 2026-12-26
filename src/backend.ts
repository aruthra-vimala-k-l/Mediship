// Backend adapter for the broadcast / accept / hold loop.
// LocalBackend keeps everything on the device (and syncs browser tabs), so the app works with no setup.
// A Supabase backend plugs into the same interface (see ./supabase.ts once the project exists).
import AsyncStorage from '@react-native-async-storage/async-storage';
import { SupabaseClient } from '@supabase/supabase-js';
import { BACKEND_LOCAL, DEMO, SIM_PHARMACIES } from './config';
import { callFunction, sb } from './supabase';
import { PERSONAS, chatReply, decide, kmBetween } from './sim/personas';

export type Item = { id: string; name: string; pack: string; unit: string; mrp: number; qty: number; rx?: boolean; custom?: boolean };
export type Status = 'open' | 'held' | 'paid' | 'collected' | 'expired' | 'unmatched' | 'rx_rejected' | 'cancelled';

export type Fulfilment = 'pickup' | 'delivery';
export type Offer = { id: string; pharmacy: string; distanceKm: number; holdMin: number };
export type Msg = { id: number; sender: 'customer' | 'pharmacy'; body: string; at: number };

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
  fulfilment: Fulfilment;
  deliveryFee: number;
  deliveryPartner?: string;
  rxImage?: string; // small base64 JPEG; prototype only, moves to private storage with sign-in
  rating?: number;
  remarks?: string;
  customerRef?: string; // account id, set when the customer is signed in (never shown to pharmacies)
  lat?: number; lng?: number; // where the customer is; pharmacies only ever get these rounded to ~1 km
  needsRefund?: boolean; // money arrived after the hold ended
};
export type DeliveryInfo = { status: string; trackingUrl?: string; courierName?: string; courierPhone?: string; provider: string };
export type CreateInput = { items: Item[]; area: string; hasRx: boolean; rxImage?: string; customerRef?: string; lat?: number; lng?: number };

export const PLATFORM_FEE = 15;
export const BROADCAST_SECONDS = 180;
export const PAY_SECONDS = 300;
export const DELIVERY_FEE = 40; // the partner's fee passed through to the customer; must equal mediship_config.delivery_fee_inr
export const OFFER_WINDOW_MIN = 10;
export const MATCH_RADIUS_KM = 5;       // must equal mediship_config.match_radius_km
export const DEMO_PHARMACY_NAME = 'Demo Pharmacy (you)'; // the pharmacy app's name in demo mode

export interface Backend {
  create(input: CreateInput): Promise<Req>;
  listMine(customerRef: string): Promise<Req[]>; // order history for a signed-in account, newest first
  get(id: string, as?: 'pharmacy'): Promise<Req | undefined>;
  // delivery
  setDeliveryDetails(id: string, d: { name: string; phone: string; address: string; lat: number; lng: number }): Promise<string | null>; // error text or null
  delivery(id: string): Promise<DeliveryInfo | undefined>;
  bookCourier(id: string, billInr: number): Promise<string | null>; // pharmacy: error text or null
  rxUrl(r: Req): Promise<string | undefined>; // viewable address for the prescription photo
  listOpen(): Promise<Req[]>;
  listHeld(pharmacy: string): Promise<Req[]>; // held (awaiting payment) or paid (awaiting pickup)
  // pharmacy side
  makeOffer(id: string, pharmacy: string, holdMin: number): Promise<Req | undefined>;
  rejectRx(id: string, pharmacy: string): Promise<Req | undefined>;
  decline(id: string): Promise<void>;
  // customer side
  listOffers(id: string): Promise<Offer[]>;
  chooseOffer(id: string, offerId: string, fulfilment: Fulfilment): Promise<Req | undefined>;
  setFulfilment(id: string, f: Fulfilment): Promise<Req | undefined>;
  messages(id: string): Promise<Msg[]>;
  sendMessage(id: string, sender: 'customer' | 'pharmacy', body: string): Promise<void>;
  review(id: string, rating: number, remarks: string): Promise<void>;
  pay(id: string): Promise<Req | undefined>;
  collect(id: string): Promise<Req | undefined>;
  cancel(id: string): Promise<void>;
  expireIfDue(id: string): Promise<Req | undefined>;
  subscribe(cb: () => void): () => void;
}

const KEY = 'mediship.requests.v2'; // key keeps the old prefix on purpose (existing demo data)

// Simulated pharmacies (demo mode only): each answers as its persona would, or not at all. See src/sim/personas.ts.
const personaByName = (n?: string) => PERSONAS.find((p) => p.name === n);
function runSims(b: Backend, r: Req) {
  if (!SIM_PHARMACIES) return;
  for (const p of PERSONAS) {
    if (r.lat != null && kmBetween(r.lat, r.lng!, p.lat, p.lng) > MATCH_RADIUS_KM) continue; // too far to hear the broadcast
    const d = decide(p, { id: r.id, hasRx: r.hasRx, items: r.items });
    if (d.action === 'offer') setTimeout(() => { void b.makeOffer(r.id, p.name, d.holdMin); }, d.delayMs);
    else if (d.action === 'reject_rx') setTimeout(() => { void b.rejectRx(r.id, p.name); }, d.delayMs);
  }
}
function simChat(b: Backend, r: Req | undefined, body: string) {
  const p = personaByName(r?.pharmacy);
  if (!SIM_PHARMACIES || !r || !p) return;
  const reply = chatReply(p, body);
  if (reply) setTimeout(() => { void b.sendMessage(r.id, 'pharmacy', reply); }, 2500);
}

class LocalBackend implements Backend {
  private reqs = new Map<string, Req>();
  private offers: Record<string, Offer[]> = {};
  private msgs: Record<string, Msg[]> = {};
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
      if (raw) {
        const j = JSON.parse(raw) as { reqs: Record<string, Req>; offers: Record<string, Offer[]>; msgs: Record<string, Msg[]> };
        this.reqs = new Map(Object.entries(j.reqs ?? {})); this.offers = j.offers ?? {}; this.msgs = j.msgs ?? {};
      }
    } catch {}
  }
  private async save() {
    await AsyncStorage.setItem(KEY, JSON.stringify({ reqs: Object.fromEntries(this.reqs), offers: this.offers, msgs: this.msgs }));
    this.chan?.postMessage('changed');
  }
  private emit(persist = true) {
    this.listeners.forEach((l) => l());
    if (persist) void this.save();
  }
  private sweep() {
    const now = Date.now();
    for (const r of this.reqs.values()) {
      if (r.status === 'open' && ((now > r.broadcastEndsAt && !r.respondedCount) || now > r.createdAt + OFFER_WINDOW_MIN * 60000)) r.status = 'unmatched';
      if (r.status === 'held' && r.payByAt && now > r.payByAt) r.status = 'expired';
    }
  }
  async create(input: CreateInput) {
    await this.ready;
    const now = Date.now();
    const r: Req = {
      id: Math.random().toString(36).slice(2, 8),
      items: input.items,
      area: input.area,
      hasRx: input.hasRx,
      rxImage: input.rxImage,
      customerRef: input.customerRef, lat: input.lat, lng: input.lng,
      fulfilment: 'pickup',
      deliveryFee: 0,
      total: input.items.reduce((s, i) => s + i.mrp * i.qty, 0),
      status: 'open',
      respondedCount: 0,
      nearbyCount: 18,
      createdAt: now,
      broadcastEndsAt: now + BROADCAST_SECONDS * 1000,
    };
    this.reqs.set(r.id, r);
    this.emit();
    runSims(this, r);
    return r;
  }
  async get(id: string, _as?: 'pharmacy') { await this.ready; this.sweep(); return this.reqs.get(id); }
  async setDeliveryDetails() { return null; }
  async delivery(id: string): Promise<DeliveryInfo | undefined> { const r = this.reqs.get(id); return r?.deliveryPartner ? { status: r.status === 'collected' ? 'delivered' : 'created', provider: 'demo', courierName: r.deliveryPartner } : undefined; }
  async bookCourier(id: string) { const r = this.reqs.get(id); if (r) { r.deliveryPartner = 'Ravi K (demo courier)'; this.emit(); } return null; }
  async rxUrl(r: Req) { return r.rxImage ? `data:image/jpeg;base64,${r.rxImage}` : undefined; }
  async listMine(ref: string) { await this.ready; this.sweep(); return [...this.reqs.values()].filter((r) => r.customerRef === ref).sort((a, b) => b.createdAt - a.createdAt); }
  async listOpen() { await this.ready; this.sweep(); return [...this.reqs.values()].filter((r) => r.status === 'open').sort((a, b) => b.createdAt - a.createdAt); }
  async listHeld(pharmacy: string) { await this.ready; this.sweep(); return [...this.reqs.values()].filter((r) => (r.status === 'held' || r.status === 'paid') && r.pharmacy === pharmacy); }
  async makeOffer(id: string, pharmacy: string, holdMin: number) {
    await this.ready; this.sweep();
    const r = this.reqs.get(id);
    if (!r || r.status !== 'open' || Date.now() > r.broadcastEndsAt) return undefined;
    const list = (this.offers[id] ??= []);
    const per = personaByName(pharmacy);
    const dist = r.lat != null && per ? kmBetween(r.lat, r.lng!, per.lat, per.lng) : Math.round((0.4 + (pharmacy.length * 7 % 21) / 10) * 10) / 10;
    const ex = list.find((o) => o.pharmacy === pharmacy);
    if (ex) ex.holdMin = holdMin; else list.push({ id: Math.random().toString(36).slice(2, 10), pharmacy, distanceKm: dist, holdMin });
    r.respondedCount = list.length; this.emit(); return r;
  }
  async listOffers(id: string) { await this.ready; return [...(this.offers[id] ?? [])].sort((a, b) => a.distanceKm - b.distanceKm); }
  async chooseOffer(id: string, offerId: string, fulfilment: Fulfilment) {
    await this.ready; this.sweep();
    const r = this.reqs.get(id); const o = (this.offers[id] ?? []).find((x) => x.id === offerId);
    if (!r || !o || r.status !== 'open') return undefined;
    r.status = 'held'; r.pharmacy = o.pharmacy; r.pharmacyDistanceKm = o.distanceKm; r.holdMin = o.holdMin;
    r.payByAt = Date.now() + PAY_SECONDS * 1000; r.fulfilment = fulfilment; r.deliveryFee = fulfilment === 'delivery' ? DELIVERY_FEE : 0;
    this.emit(); return r;
  }
  async setFulfilment(id: string, f: Fulfilment) {
    await this.ready; const r = this.reqs.get(id); if (!r || r.status !== 'held') return r;
    r.fulfilment = f; r.deliveryFee = f === 'delivery' ? DELIVERY_FEE : 0; this.emit(); return r;
  }
  async messages(id: string) { await this.ready; return this.msgs[id] ?? []; }
  async sendMessage(id: string, sender: 'customer' | 'pharmacy', body: string) {
    await this.ready; const r = this.reqs.get(id); if (!r || !['held', 'paid', 'collected'].includes(r.status)) return;
    (this.msgs[id] ??= []).push({ id: Date.now() + Math.random(), sender, body: body.slice(0, 500), at: Date.now() });
    this.emit();
    if (sender === 'customer') simChat(this, r, body);
  }
  async review(id: string, rating: number, remarks: string) { await this.ready; const r = this.reqs.get(id); if (r) { r.rating = rating; r.remarks = remarks; this.emit(); } }
  async rejectRx(id: string, pharmacy: string) {
    await this.ready; const r = this.reqs.get(id); if (!r || r.status !== 'open' || (this.offers[id] ?? []).length) return undefined;
    r.status = 'rx_rejected'; r.pharmacy = pharmacy; this.emit(); return r;
  }
  async decline(_id: string) { /* a decline just hides the request for this pharmacy (handled in UI) */ }
  async pay(id: string) {
    await this.ready; this.sweep(); const r = this.reqs.get(id);
    if (!r || r.status !== 'held') return r;
    r.status = 'paid'; r.pickupUntil = Date.now() + (r.holdMin ?? 30) * 60000;
    this.emit(); return r;
  }
  async collect(id: string) { await this.ready; const r = this.reqs.get(id); if (r && r.status === 'paid') { r.status = 'collected'; this.emit(); } return r; }
  async cancel(id: string) { await this.ready; const r = this.reqs.get(id); if (r && r.status === 'open') { r.status = 'cancelled'; this.emit(); } }
  async expireIfDue(id: string) { await this.ready; this.sweep(); this.emit(); return this.reqs.get(id); }
  subscribe(cb: () => void) { this.listeners.add(cb); return () => { this.listeners.delete(cb); }; }
}

// ---------------------------------------------------------------------------------------------
// Supabase: lets a customer and a pharmacy on different phones match. The URL and publishable key are
// public by design (row-level security guards the data). Override with EXPO_PUBLIC_SUPABASE_URL / _KEY (src/config.ts),
// or set EXPO_PUBLIC_BACKEND=local to stay on-device.

type Row = {
  id: string; items: Item[]; area: string; has_rx: boolean; total: number; status: Status; pharmacy: string | null;
  pharmacy_distance_km: number | null; responded_count: number; nearby_count: number; created_at: string;
  broadcast_ends_at: string; pay_by_at: string | null; hold_min: number | null; pickup_until: string | null;
  fulfilment: Fulfilment; delivery_fee: number; delivery_partner: string | null; rx_image: string | null; rating: number | null; remarks: string | null; customer_ref?: string | null; lat?: number | null; lng?: number | null; needs_refund?: boolean | null;
};
const ms = (t: string | null) => (t ? new Date(t).getTime() : undefined);
// Expiry is derived on the client from the timestamps, so polling needs one request, not two.
const derive = (r: Req): Req => {
  const now = Date.now();
  if (r.status === 'open' && ((now > r.broadcastEndsAt && !r.respondedCount) || now > r.createdAt + OFFER_WINDOW_MIN * 60000)) return { ...r, status: 'unmatched' };
  if (r.status === 'held' && r.payByAt && now > r.payByAt) return { ...r, status: 'expired' };
  return r;
};
const toReq = (r: Row): Req => derive({
  id: r.id, items: r.items, area: r.area, hasRx: r.has_rx, total: r.total, status: r.status,
  pharmacy: r.pharmacy ?? undefined, pharmacyDistanceKm: r.pharmacy_distance_km ?? undefined,
  respondedCount: r.responded_count, nearbyCount: r.nearby_count, createdAt: ms(r.created_at)!,
  broadcastEndsAt: ms(r.broadcast_ends_at)!, payByAt: ms(r.pay_by_at), holdMin: r.hold_min ?? undefined,
  pickupUntil: ms(r.pickup_until), fulfilment: r.fulfilment, deliveryFee: r.delivery_fee,
  deliveryPartner: r.delivery_partner ?? undefined, rxImage: r.rx_image ?? undefined, rating: r.rating ?? undefined, remarks: r.remarks ?? undefined, customerRef: r.customer_ref ?? undefined,
  lat: r.lat ?? undefined, lng: r.lng ?? undefined, needsRefund: r.needs_refund ?? undefined,
});

class SupabaseBackend implements Backend {
  private sb: SupabaseClient = sb();
  private listeners = new Set<() => void>();
  constructor() {
    this.sb.channel('mediship-requests').on('postgres_changes', { event: '*', schema: 'public', table: 'mediship_requests' }, () => this.emit()).subscribe();
    for (const table of ['mediship_offers', 'mediship_messages'])
      this.sb.channel(table).on('postgres_changes', { event: '*', schema: 'public', table }, () => this.emit()).subscribe();
  }
  private emit() { this.listeners.forEach((l) => l()); }
  private async sweep() { await this.sb.rpc('mediship_sweep'); }
  // Prescription photos go to the private rx-images bucket (own folder) and the request keeps only the path.
  private async uploadRx(id: string, rx: string, uid?: string): Promise<string> {
    if (rx.startsWith('storage:') || DEMO || !uid) return rx;          // already uploaded (re-broadcast) or demo project
    const bytes = Uint8Array.from(atob(rx), (c) => c.charCodeAt(0));
    const path = `${uid}/${id}.jpg`;
    const { error } = await this.sb.storage.from('rx-images').upload(path, bytes, { contentType: 'image/jpeg', upsert: true });
    if (error) throw new Error('Could not upload the prescription photo: ' + error.message);
    return 'storage:' + path;
  }
  async create(input: CreateInput) {
    const now = Date.now();
    const id = Math.random().toString(36).slice(2, 8);
    if (!DEMO && (input.lat == null || input.lng == null)) throw new Error('Set your delivery location on the map first, so nearby pharmacies can be found.');
    const rx = input.rxImage ? await this.uploadRx(id, input.rxImage, input.customerRef) : null;
    const row = {
      id, items: input.items, area: input.area, has_rx: input.hasRx, rx_image: rx, customer_ref: input.customerRef ?? null, lat: input.lat ?? null, lng: input.lng ?? null,
      total: input.items.reduce((s, i) => s + i.mrp * i.qty, 0), status: 'open', nearby_count: 18,
      broadcast_ends_at: new Date(now + BROADCAST_SECONDS * 1000).toISOString(),
    };
    const { data, error } = await this.sb.from('mediship_requests').insert(row).select().single();
    if (error) throw error;
    const req = toReq(data as Row);
    runSims(this, req);
    return req;
  }
  async get(id: string, as?: 'pharmacy') {
    if (as === 'pharmacy') { const { data } = await this.sb.rpc('mediship_pharmacy_request', { p_id: id }); return data ? toReq(data as Row) : undefined; }
    const { data } = await this.sb.from('mediship_requests').select().eq('id', id).maybeSingle();
    return data ? toReq(data as Row) : undefined;
  }
  async setDeliveryDetails(id: string, d: { name: string; phone: string; address: string; lat: number; lng: number }) {
    const { error } = await this.sb.rpc('mediship_set_delivery_details', { p_id: id, p_name: d.name, p_phone: d.phone, p_address: d.address, p_lat: d.lat, p_lng: d.lng });
    return error ? error.message : null;
  }
  async delivery(id: string): Promise<DeliveryInfo | undefined> {
    const { data } = await this.sb.from('mediship_deliveries').select('status,tracking_url,courier_name,courier_phone,provider').eq('request_id', id).maybeSingle();
    return data ? { status: data.status, trackingUrl: data.tracking_url ?? undefined, courierName: data.courier_name ?? undefined, courierPhone: data.courier_phone ?? undefined, provider: data.provider } : undefined;
  }
  async bookCourier(id: string, billInr: number) {
    const r = await callFunction('create-delivery', { requestId: id, billInr });
    return r.ok ? null : r.data?.error ?? 'Could not book the courier';
  }
  async rxUrl(r: Req) {
    if (!r.rxImage) return undefined;
    if (!r.rxImage.startsWith('storage:')) return `data:image/jpeg;base64,${r.rxImage}`;
    const { data } = await this.sb.storage.from('rx-images').createSignedUrl(r.rxImage.slice(8), 300);   // five minutes, then it stops working
    return data?.signedUrl;
  }
  async listMine(ref: string) {
    const cols = 'id,items,area,has_rx,total,status,pharmacy,pharmacy_distance_km,responded_count,nearby_count,created_at,broadcast_ends_at,pay_by_at,hold_min,pickup_until,fulfilment,delivery_fee,delivery_partner,rating,remarks,customer_ref';
    const { data } = await this.sb.from('mediship_requests').select(cols).eq('customer_ref', ref).order('created_at', { ascending: false }).limit(50);
    return ((data ?? []) as unknown as Row[]).map(toReq);
  }
  // Pharmacies never read the requests table: these functions return only open requests near them, without account id or exact location.
  async listOpen() {
    const { data } = await this.sb.rpc('mediship_pharmacy_open');
    return ((data ?? []) as Row[]).map(toReq);
  }
  async listHeld(pharmacy: string) {
    const { data } = await this.sb.rpc('mediship_pharmacy_held', { p_pharmacy: pharmacy });
    return ((data ?? []) as Row[]).map(toReq);
  }
  private one(data: unknown) { const r = data as Row | null; return r && r.id ? toReq(r) : undefined; }
  async makeOffer(id: string, pharmacy: string, holdMin: number) { const { data } = await this.sb.rpc('mediship_make_offer', { p_id: id, p_pharmacy: pharmacy, p_hold_min: holdMin }); return this.one(data); }
  async listOffers(id: string) {
    const { data } = await this.sb.from('mediship_offers').select().eq('request_id', id).order('distance_km');
    return ((data ?? []) as any[]).map((o) => ({ id: o.id, pharmacy: o.pharmacy, distanceKm: Number(o.distance_km), holdMin: o.hold_min }));
  }
  async chooseOffer(id: string, offerId: string, fulfilment: Fulfilment) { const { data } = await this.sb.rpc('mediship_choose_offer', { p_id: id, p_offer: offerId, p_fulfilment: fulfilment }); return this.one(data); }
  async setFulfilment(id: string, f: Fulfilment) { const { data } = await this.sb.rpc('mediship_set_fulfilment', { p_id: id, p_fulfilment: f }); return this.one(data); }
  async messages(id: string) {
    const { data } = await this.sb.from('mediship_messages').select().eq('request_id', id).order('id');
    return ((data ?? []) as any[]).map((m) => ({ id: m.id, sender: m.sender, body: m.body, at: new Date(m.created_at).getTime() }));
  }
  async sendMessage(id: string, sender: 'customer' | 'pharmacy', body: string) {
    await this.sb.rpc('mediship_send_message', { p_id: id, p_sender: sender, p_body: body });
    if (sender === 'customer' && SIM_PHARMACIES) simChat(this, await this.get(id), body);
  }
  async review(id: string, rating: number, remarks: string) { await this.sb.rpc('mediship_review', { p_id: id, p_rating: rating, p_remarks: remarks }); }
  async rejectRx(id: string, pharmacy: string) { const { data } = await this.sb.rpc('mediship_reject_rx', { p_id: id, p_pharmacy: pharmacy }); return this.one(data); }
  async decline(_id: string) {}
  async pay(id: string) { const { data } = await this.sb.rpc('mediship_pay', { p_id: id }); return this.one(data); }
  async collect(id: string) { await this.sb.rpc('mediship_collect', { p_id: id }); return this.get(id); }
  async cancel(id: string) { await this.sb.rpc('mediship_cancel', { p_id: id }); }
  async expireIfDue(id: string) { return this.get(id); }
  subscribe(cb: () => void) { this.listeners.add(cb); return () => { this.listeners.delete(cb); }; }
}

export const backend: Backend = BACKEND_LOCAL ? new LocalBackend() : new SupabaseBackend();
