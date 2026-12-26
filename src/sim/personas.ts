// Six simulated pharmacies for testing, each with a different place, a different stock "database" and a different problem.
// No imports on purpose: the app (demo mode) and the Node bot runner (tools/sim) both use this file.
//
//   chennai-good   Krishna Medicals       T. Nagar, Chennai    Full stock, answers in seconds. The happy path.
//   chennai-slow   Sri Balaji Pharmacy    Adyar, Chennai       Slow: replies in 1 to 2.5 minutes, often after the customer gave up.
//   chennai-messy  Annai Medicals         Velachery, Chennai   Stock list is brand names and misspellings: matches under half the generic names.
//   delhi-strict   Lajpat Nagar Chemist   Delhi                No pharmacist on duty for Rx: rejects every prescription order. Fast on OTC.
//   kolkata-flaky  Salt Lake Health Point Kolkata              Sparse stock. Says yes, then goes quiet: never answers chat, lets holds run out.
//   mumbai-offline Bandra Wellness Pharma Mumbai               Full stock but its billing system drops: about one request in five gets no answer. Books couriers.

export type StockKind = 'full' | 'partial' | 'messy' | 'sparse';
export type Persona = {
  key: string; name: string; city: string; area: string; pincode: string; lat: number; lng: number; state: string;
  licenceNo: string; phone: string; pharmacist: string;
  stock: StockKind; coverage: number;            // share of requested items it can supply
  replyMs: [number, number];                     // how long it takes to answer a new request
  answerRate: number;                            // chance it answers at all
  rejectsRx: boolean; ignoresChat: boolean; letsHoldExpire: boolean; offersDelivery: boolean;
  holdMin: number;
  problem: string;
};

export const PERSONAS: Persona[] = [
  { key: 'chennai-good', name: 'Krishna Medicals', city: 'Chennai', area: 'T. Nagar', pincode: '600017', lat: 13.0418, lng: 80.2341, state: 'TN', licenceNo: 'TN/20/2019/4411', phone: '9000000101', pharmacist: 'R. Krishnan',
    stock: 'full', coverage: 0.97, replyMs: [4000, 12000], answerRate: 1, rejectsRx: false, ignoresChat: false, letsHoldExpire: false, offersDelivery: false, holdMin: 30, problem: 'None: the happy path.' },
  { key: 'chennai-slow', name: 'Sri Balaji Pharmacy', city: 'Chennai', area: 'Adyar', pincode: '600020', lat: 13.0067, lng: 80.2570, state: 'TN', licenceNo: 'TN/20/2017/2790', phone: '9000000102', pharmacist: 'S. Balaji',
    stock: 'partial', coverage: 0.7, replyMs: [60000, 150000], answerRate: 0.9, rejectsRx: false, ignoresChat: false, letsHoldExpire: false, offersDelivery: false, holdMin: 45, problem: 'Slow to reply; often answers after the customer has moved on.' },
  { key: 'chennai-messy', name: 'Annai Medicals', city: 'Chennai', area: 'Velachery', pincode: '600042', lat: 12.9750, lng: 80.2210, state: 'TN', licenceNo: 'TN/20/2015/1038', phone: '9000000103', pharmacist: 'A. Meenakshi',
    stock: 'messy', coverage: 0.45, replyMs: [8000, 25000], answerRate: 0.8, rejectsRx: false, ignoresChat: false, letsHoldExpire: false, offersDelivery: false, holdMin: 20, problem: 'Stock list is brand names and misspellings, so it misses many generic names.' },
  { key: 'delhi-strict', name: 'Lajpat Nagar Chemist', city: 'Delhi', area: 'Lajpat Nagar', pincode: '110024', lat: 28.5677, lng: 77.2433, state: 'DL', licenceNo: 'DL/RX/2018/77120', phone: '9000000104', pharmacist: 'V. Arora',
    stock: 'full', coverage: 0.9, replyMs: [3000, 9000], answerRate: 1, rejectsRx: true, ignoresChat: false, letsHoldExpire: false, offersDelivery: false, holdMin: 30, problem: 'No pharmacist on duty for prescriptions: rejects every Rx order.' },
  { key: 'kolkata-flaky', name: 'Salt Lake Health Point', city: 'Kolkata', area: 'Salt Lake', pincode: '700091', lat: 22.5867, lng: 88.4173, state: 'WB', licenceNo: 'WB/RD/2020/5530', phone: '9000000105', pharmacist: 'P. Sen',
    stock: 'sparse', coverage: 0.3, replyMs: [5000, 20000], answerRate: 0.85, rejectsRx: false, ignoresChat: true, letsHoldExpire: true, offersDelivery: false, holdMin: 15, problem: 'Thin stock. Says yes, then never answers chat and lets the hold run out.' },
  { key: 'mumbai-offline', name: 'Bandra Wellness Pharma', city: 'Mumbai', area: 'Bandra West', pincode: '400050', lat: 19.0596, lng: 72.8295, state: 'MH', licenceNo: 'MH/20/2016/33901', phone: '9000000106', pharmacist: 'N. D\'Souza',
    stock: 'full', coverage: 0.95, replyMs: [6000, 18000], answerRate: 0.8, rejectsRx: false, ignoresChat: false, letsHoldExpire: false, offersDelivery: true, holdMin: 40, problem: 'Billing system drops: about one request in five gets no answer. Books couriers.' },
];

// 15 pharmacy accounts: the 6 simulators above plus 9 for hand testing the approval flow.
export type AccountKind = 'simulator' | 'manual-approved' | 'pending' | 'pending-incomplete' | 'rejected' | 'suspended';
export type PharmacyAccount = {
  n: number; kind: AccountKind; name: string; city: string; area: string; pincode: string; lat: number; lng: number; state: string;
  licenceNo: string; licenceValidUntil: string; phone: string; hasDoc: boolean; rejectReason?: string; persona?: string; note: string;
};
const acct = (n: number, kind: AccountKind, o: Partial<PharmacyAccount> & Pick<PharmacyAccount, 'name' | 'city' | 'area' | 'pincode' | 'lat' | 'lng' | 'state' | 'licenceNo' | 'note'>): PharmacyAccount =>
  ({ n, kind, licenceValidUntil: '2030-03-31', phone: `9000000${100 + n}`, hasDoc: true, ...o });

export const ACCOUNTS: PharmacyAccount[] = [
  ...PERSONAS.map((p, i) => acct(i + 1, 'simulator', { name: p.name, city: p.city, area: p.area, pincode: p.pincode, lat: p.lat, lng: p.lng, state: p.state, licenceNo: p.licenceNo, persona: p.key, note: p.problem })),
  acct(7, 'manual-approved', { name: 'Test Pharmacy A (Anna Nagar)', city: 'Chennai', area: 'Anna Nagar', pincode: '600040', lat: 13.0850, lng: 80.2101, state: 'TN', licenceNo: 'TN/20/2021/9001', note: 'Approved. You operate it by hand in the pharmacy app.' }),
  acct(8, 'manual-approved', { name: 'Test Pharmacy B (Tambaram)', city: 'Chennai', area: 'Tambaram', pincode: '600045', lat: 12.9249, lng: 80.1000, state: 'TN', licenceNo: 'TN/20/2021/9002', note: 'Approved, about 17 km from T. Nagar: should NOT receive T. Nagar requests.' }),
  acct(9, 'manual-approved', { name: 'Test Pharmacy C (Connaught Place)', city: 'Delhi', area: 'Connaught Place', pincode: '110001', lat: 28.6315, lng: 77.2167, state: 'DL', licenceNo: 'DL/RX/2021/9003', note: 'Approved, in Delhi.' }),
  acct(10, 'pending', { name: 'New Pharmacy Waiting (Mylapore)', city: 'Chennai', area: 'Mylapore', pincode: '600004', lat: 13.0339, lng: 80.2619, state: 'TN', licenceNo: 'TN/20/2026/9004', note: 'Pending with documents: approve it in the admin screen and watch it start receiving requests.' }),
  acct(11, 'pending-incomplete', { name: 'Incomplete Application (Porur)', city: 'Chennai', area: 'Porur', pincode: '600116', lat: 13.0382, lng: 80.1565, state: 'TN', licenceNo: 'TN/20/2026/9005', hasDoc: false, note: 'Pending, no licence document: admin cannot approve until it is uploaded.' }),
  acct(12, 'pending', { name: 'Krishna Medicals', city: 'Mumbai', area: 'Andheri', pincode: '400058', lat: 19.1136, lng: 72.8697, state: 'MH', licenceNo: 'MH/20/2026/9006', note: 'Pending, same name as a live pharmacy in another city: tests name clashes.' }),
  acct(13, 'rejected', { name: 'Blurry Licence Pharmacy', city: 'Kolkata', area: 'Howrah', pincode: '711101', lat: 22.5958, lng: 88.2636, state: 'WB', licenceNo: 'WB/RD/2026/9007', rejectReason: 'Licence photo is unreadable. Please upload a clear scan of both pages.', note: 'Rejected: resubmit flow.' }),
  acct(14, 'rejected', { name: 'Expired Licence Chemist', city: 'Delhi', area: 'Karol Bagh', pincode: '110005', lat: 28.6519, lng: 77.1909, state: 'DL', licenceNo: 'DL/RX/2019/9008', licenceValidUntil: '2025-06-30', rejectReason: 'Drug licence expired on 30 Jun 2025.', note: 'Rejected: expired licence.' }),
  acct(15, 'suspended', { name: 'Suspended After Complaint', city: 'Chennai', area: 'Guindy', pincode: '600032', lat: 13.0067, lng: 80.2206, state: 'TN', licenceNo: 'TN/20/2020/9009', rejectReason: 'Suspended while a customer complaint is reviewed.', note: 'Suspended: must not receive requests.' }),
];

export const TEST_CUSTOMERS = [
  { name: 'Test Customer Chennai', phone: '9000000201', lat: 13.0418, lng: 80.2341, area: 'T. Nagar, Chennai' },
  { name: 'Test Customer Delhi', phone: '9000000202', lat: 28.5700, lng: 77.2400, area: 'Lajpat Nagar, Delhi' },
  { name: 'Test Customer Mumbai', phone: '9000000203', lat: 19.0620, lng: 72.8300, area: 'Bandra West, Mumbai' },
];
export const TEST_ADMIN = { name: 'Test Admin', phone: '9000000301' };
export const TEST_OTP = '123456';
/** The string to paste into Supabase: Authentication > Providers > Phone > Test Phone Numbers and OTPs. */
export const testPhoneList = () => [...ACCOUNTS.map((a) => a.phone), ...TEST_CUSTOMERS.map((c) => c.phone), TEST_ADMIN.phone].map((p) => `91${p}=${TEST_OTP}`).join(',');

// ---- behaviour -----------------------------------------------------------------------------------------------------
const hash = (s: string) => { let h = 2166136261; for (let i = 0; i < s.length; i++) { h ^= s.charCodeAt(i); h = Math.imul(h, 16777619); } h ^= h >>> 16; h = Math.imul(h, 0x85ebca6b); h ^= h >>> 13; h = Math.imul(h, 0xc2b2ae35); h ^= h >>> 16; return (h >>> 0) / 4294967296; };
export type SimItem = { name: string; rx?: boolean };
export type SimRequest = { id: string; items: SimItem[]; hasRx: boolean };
export type Decision =
  | { action: 'offer'; delayMs: number; holdMin: number; why: string }
  | { action: 'reject_rx'; delayMs: number; why: string }
  | { action: 'ignore'; why: string };

/** Does this pharmacy's stock cover the item? Deterministic, so a test run repeats exactly. */
export function hasStock(p: Persona, itemName: string): boolean {
  const n = itemName.toLowerCase();
  if (p.stock === 'messy' && /\s|\d/.test(n.trim()) === false) return hash(p.key + ':' + n) < p.coverage * 0.6;  // single generic words are what its brand-name list misses most
  return hash(p.key + ':' + n) < p.coverage;
}

/** What this pharmacy does with a new request. `roll` is 0..1 (Math.random() live; fixed in tests). */
export function decide(p: Persona, r: SimRequest, roll = Math.random()): Decision {
  const delay = Math.round(p.replyMs[0] + (p.replyMs[1] - p.replyMs[0]) * hash(p.key + r.id));
  if (roll > p.answerRate) return { action: 'ignore', why: p.stock === 'full' ? 'billing system dropped the request' : 'did not see the alert' };
  if (r.hasRx && p.rejectsRx) return { action: 'reject_rx', delayMs: delay, why: 'no pharmacist on duty for prescriptions' };
  const missing = r.items.filter((i) => !hasStock(p, i.name));
  if (missing.length) return { action: 'ignore', why: `no stock: ${missing.map((m) => m.name).join(', ')}` };
  return { action: 'offer', delayMs: delay, holdMin: p.holdMin, why: 'has everything' };
}

export const chatReply = (p: Persona, msg: string): string | null => {
  if (p.ignoresChat) return null;
  if (/deliver/i.test(msg)) return p.offersDelivery ? 'Yes, we send it with a courier.' : 'Sorry, pickup only from our counter.';
  if (/ready|when|how long/i.test(msg)) return 'Your order is packed and ready.';
  return 'Sure, noted. We will keep it ready for you.';
};

export const kmBetween = (aLat: number, aLng: number, bLat: number, bLng: number) => {
  const r = (d: number) => (d * Math.PI) / 180;
  const h = Math.sin(r(bLat - aLat) / 2) ** 2 + Math.cos(r(aLat)) * Math.cos(r(bLat)) * Math.sin(r(bLng - aLng) / 2) ** 2;
  return Math.round(12742 * Math.asin(Math.min(1, Math.sqrt(h))) * 10) / 10;
};
