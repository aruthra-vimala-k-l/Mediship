// Payment provider adapter. The app only ever talks to this interface; going live means new credentials, not new code.
// Sortit's own revenue is the flat fee. The amount is computed in the database (mediship_payment_quote), never by the client.
import { verifyHmac } from './crypto.ts';

export type Fetch = typeof fetch;
export type CreatePaymentInput = { requestId: string; amountPaise: number; description: string; callbackUrl: string };
export type CreatedPayment = { providerRef: string; checkoutUrl: string };
export type PaymentEvent =
  | { kind: 'paid'; providerRef: string; paymentId: string; amountPaise: number; eventId: string | null }
  | { kind: 'ignored'; reason: string };

export interface PaymentProvider {
  readonly name: string;
  createPayment(input: CreatePaymentInput): Promise<CreatedPayment>;
  /** Returns null when the signature is wrong. Never trust a body that did not pass this. */
  verifyWebhook(rawBody: string, headers: Headers): Promise<PaymentEvent | null>;
}

export type PaymentEnv = {
  PAYMENT_PROVIDER?: string;
  RAZORPAY_KEY_ID?: string; RAZORPAY_KEY_SECRET?: string; RAZORPAY_WEBHOOK_SECRET?: string;
  ALLOW_LIVE_PAYMENTS?: string;
  RAZORPAY_API_BASE?: string;
};

// Razorpay Payment Links: a hosted page that takes UPI, cards and netbanking, so it works the same in Expo Go and on the web.
export class RazorpayProvider implements PaymentProvider {
  readonly name = 'razorpay';
  private env: PaymentEnv; private f: Fetch;
  constructor(env: PaymentEnv, f: Fetch = fetch) {
    this.env = env; this.f = f;
    if (!env.RAZORPAY_KEY_ID || !env.RAZORPAY_KEY_SECRET) throw new Error('Razorpay keys are not set');
    // Test mode first: a live key is refused until someone sets ALLOW_LIVE_PAYMENTS=yes on purpose.
    if (env.RAZORPAY_KEY_ID.startsWith('rzp_live_') && env.ALLOW_LIVE_PAYMENTS !== 'yes') throw new Error('Live Razorpay key refused: set ALLOW_LIVE_PAYMENTS=yes to go live');
  }
  async createPayment(i: CreatePaymentInput): Promise<CreatedPayment> {
    const auth = 'Basic ' + btoa(`${this.env.RAZORPAY_KEY_ID}:${this.env.RAZORPAY_KEY_SECRET}`);
    const res = await this.f(`${this.env.RAZORPAY_API_BASE ?? 'https://api.razorpay.com'}/v1/payment_links`, {
      method: 'POST',
      headers: { 'content-type': 'application/json', authorization: auth },
      body: JSON.stringify({
        amount: i.amountPaise, currency: 'INR', accept_partial: false,
        reference_id: `${i.requestId}-${Date.now().toString(36)}`, description: i.description.slice(0, 2000),
        expire_by: Math.floor(Date.now() / 1000) + 20 * 60,       // Razorpay needs at least 15 minutes
        notify: { sms: false, email: false }, reminder_enable: false,
        callback_url: i.callbackUrl, callback_method: 'get',
        notes: { request_id: i.requestId },
      }),
    });
    const j = await res.json().catch(() => ({}));
    if (!res.ok || !j.id || !j.short_url) throw new Error(`Razorpay create failed: ${res.status} ${j?.error?.description ?? ''}`);
    return { providerRef: j.id, checkoutUrl: j.short_url };
  }
  async verifyWebhook(raw: string, h: Headers): Promise<PaymentEvent | null> {
    if (!(await verifyHmac(this.env.RAZORPAY_WEBHOOK_SECRET, raw, h.get('x-razorpay-signature')))) return null;
    let e: any;
    try { e = JSON.parse(raw); } catch { return { kind: 'ignored', reason: 'not json' }; }
    if (e.event !== 'payment_link.paid') return { kind: 'ignored', reason: String(e.event) };
    const link = e.payload?.payment_link?.entity, pay = e.payload?.payment?.entity;
    if (!link?.id || !pay?.id || typeof pay.amount !== 'number') return { kind: 'ignored', reason: 'missing fields' };
    if (pay.status && pay.status !== 'captured') return { kind: 'ignored', reason: `payment ${pay.status}` };
    return { kind: 'paid', providerRef: link.id, paymentId: pay.id, amountPaise: pay.amount, eventId: h.get('x-razorpay-event-id') };
  }
}

export function getPaymentProvider(env: PaymentEnv, f: Fetch = fetch): PaymentProvider {
  const name = env.PAYMENT_PROVIDER ?? 'razorpay';
  if (name === 'razorpay') return new RazorpayProvider(env, f);
  throw new Error(`Unknown PAYMENT_PROVIDER "${name}". Add an adapter in _shared/payments.ts (Cashfree would slot in here).`);
}
