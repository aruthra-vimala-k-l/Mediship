// Delivery partner adapter. Pickup is the default; delivery is an extra the customer opts into, never for prescription orders.
// Borzo (borzodelivery.com/in) is the first real adapter because it has a public business API and a separate test server.
// A mock adapter exists for development and for any partner without a sandbox.
import { verifyHmac } from './crypto.ts';
import type { Fetch } from './payments.ts';

export type Party = { name: string; phone: string; address: string; lat: number; lng: number };
export type DeliveryStatus = 'created' | 'courier_assigned' | 'picked_up' | 'delivered' | 'cancelled';
export type CreateDeliveryInput = { requestId: string; pickup: Party; drop: Party; codPaise: number };
export type CreatedDelivery = { orderId: string; status: DeliveryStatus; trackingUrl?: string };
export type DeliveryEvent =
  | { kind: 'update'; orderId: string; status: DeliveryStatus; courierName?: string; courierPhone?: string; trackingUrl?: string; raw: unknown }
  | { kind: 'ignored'; reason: string };

export interface DeliveryProvider {
  readonly name: string;
  createOrder(input: CreateDeliveryInput): Promise<CreatedDelivery>;
  verifyWebhook(rawBody: string, headers: Headers): Promise<DeliveryEvent | null>;
}

export type DeliveryEnv = {
  DELIVERY_PROVIDER?: string;
  BORZO_API_BASE?: string; BORZO_TOKEN?: string; BORZO_CALLBACK_TOKEN?: string; BORZO_VEHICLE_TYPE_ID?: string;
  DELIVERY_MOCK_SECRET?: string;
};

const e164 = (p: string) => (p.startsWith('+') ? p : `+91${p.replace(/\D/g, '').slice(-10)}`);

export class BorzoProvider implements DeliveryProvider {
  readonly name = 'borzo';
  // Default is Borzo's TEST server (no real couriers, no real money). Production host is set explicitly at go-live.
  private base: string;
  private env: DeliveryEnv; private f: Fetch;
  constructor(env: DeliveryEnv, f: Fetch = fetch) {
    this.env = env; this.f = f;
    if (!env.BORZO_TOKEN) throw new Error('BORZO_TOKEN is not set');
    this.base = (env.BORZO_API_BASE ?? 'https://robotapitest-in.borzodelivery.com/api/business/1.6').replace(/\/$/, '');
  }
  async createOrder(i: CreateDeliveryInput): Promise<CreatedDelivery> {
    const point = (p: Party, extra: Record<string, unknown>) => ({
      address: p.address, latitude: p.lat, longitude: p.lng, contact_person: { name: p.name, phone: e164(p.phone) }, ...extra,
    });
    const res = await this.f(`${this.base}/create-order`, {
      method: 'POST', headers: { 'content-type': 'application/json', 'x-dv-auth-token': this.env.BORZO_TOKEN! },
      body: JSON.stringify({
        type: 'standard', matter: 'Medicines in a sealed pharmacy bag', vehicle_type_id: Number(this.env.BORZO_VEHICLE_TYPE_ID ?? 8), total_weight_kg: 1,
        points: [
          point(i.pickup, { client_order_id: `${i.requestId}-pickup`, note: 'Collect the sealed bag from the pharmacy counter' }),
          // Cash on delivery: the courier collects the pharmacy's bill from the customer (Borzo remits it to the sender).
          point(i.drop, { client_order_id: `${i.requestId}-drop`, ...(i.codPaise > 0 ? { taking_amount: (i.codPaise / 100).toFixed(2), is_cod_cash_voucher_required: true } : {}) }),
        ],
      }),
    });
    const j = await res.json().catch(() => ({}));
    if (!res.ok || j.is_successful === false || !j.order?.order_id) throw new Error(`Borzo create failed: ${res.status} ${JSON.stringify(j?.errors ?? j?.parameter_errors ?? '').slice(0, 300)}`);
    return { orderId: String(j.order.order_id), status: 'created', trackingUrl: j.order.points?.[1]?.tracking_url ?? j.order.points?.[0]?.tracking_url };
  }
  async verifyWebhook(raw: string, h: Headers): Promise<DeliveryEvent | null> {
    // UNVERIFIED against live docs: Borzo signs callbacks with HMAC-SHA256 of the raw body using the callback token, sent as X-DV-Signature.
    if (!(await verifyHmac(this.env.BORZO_CALLBACK_TOKEN, raw, h.get('x-dv-signature')))) return null;
    let e: any;
    try { e = JSON.parse(raw); } catch { return { kind: 'ignored', reason: 'not json' }; }
    const o = e.order ?? e;
    if (!o?.order_id) return { kind: 'ignored', reason: 'no order' };
    const status = mapBorzoStatus(o);
    if (!status) return { kind: 'ignored', reason: `status ${o.status}` };
    const c = e.courier ?? o.courier;
    return { kind: 'update', orderId: String(o.order_id), status, courierName: c?.name ?? undefined, courierPhone: c?.phone ?? undefined,
             trackingUrl: o.points?.[1]?.tracking_url ?? undefined, raw: e };
  }
}

// Borzo order statuses: new, available (looking for a courier), active (courier on the way), completed, canceled, delayed.
export function mapBorzoStatus(o: any): DeliveryStatus | null {
  switch (o.status) {
    case 'new': case 'available': return 'created';
    case 'completed': return 'delivered';
    case 'canceled': case 'cancelled': return 'cancelled';
    case 'active': case 'delayed': {
      const pickedUp = ['finished', 'completed'].includes(o.points?.[0]?.delivery?.status ?? o.points?.[0]?.status);
      return pickedUp ? 'picked_up' : 'courier_assigned';
    }
    default: return null;
  }
}

// Pretend courier for development: creates an id and waits for events posted to delivery-webhook (see tools/sim/mock-courier.mjs).
export class MockDeliveryProvider implements DeliveryProvider {
  readonly name = 'mock';
  private env: DeliveryEnv;
  constructor(env: DeliveryEnv) { this.env = env; }
  async createOrder(i: CreateDeliveryInput): Promise<CreatedDelivery> {
    return { orderId: `MOCK-${i.requestId}-${Date.now().toString(36)}`, status: 'created' };
  }
  async verifyWebhook(raw: string, h: Headers): Promise<DeliveryEvent | null> {
    if (!(await verifyHmac(this.env.DELIVERY_MOCK_SECRET, raw, h.get('x-sortit-signature')))) return null;
    let e: any;
    try { e = JSON.parse(raw); } catch { return { kind: 'ignored', reason: 'not json' }; }
    if (!e.orderId || !['created', 'courier_assigned', 'picked_up', 'delivered', 'cancelled'].includes(e.status)) return { kind: 'ignored', reason: 'bad event' };
    return { kind: 'update', orderId: e.orderId, status: e.status, courierName: e.courierName, courierPhone: e.courierPhone, trackingUrl: e.trackingUrl, raw: e };
  }
}

export function getDeliveryProvider(env: DeliveryEnv, f: Fetch = fetch): DeliveryProvider {
  const name = env.DELIVERY_PROVIDER ?? 'mock';
  if (name === 'borzo') return new BorzoProvider(env, f);
  if (name === 'mock') return new MockDeliveryProvider(env);
  throw new Error(`Unknown DELIVERY_PROVIDER "${name}". Add an adapter in _shared/delivery.ts (Porter, Shadowfax Flash would slot in here).`);
}
