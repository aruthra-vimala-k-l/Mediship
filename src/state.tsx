import React, { createContext, useContext, useEffect, useMemo, useState } from 'react';
import AsyncStorage from '@react-native-async-storage/async-storage';
import { DEMO_PHARMACY_NAME, Item, Msg, Offer, Req, backend } from './backend';
import { Med, packLabel } from './catalog';
import { useAuth } from './auth';


type Ctx = {
  name: string; setName(n: string): void;
  phone: string; setPhone(p: string): void;
  area: string; setArea(a: string): void;
  pharmacyName: string; setPharmacyName(n: string): void;
  items: Item[]; loadItems(items: Item[]): void; addItem(m: Med): void; addCustom(name: string): void; setQty(id: string, qty: number): void; remove(id: string): void; resetCart(): void;
  reqId?: string; setReqId(id?: string): void;
  refillId?: string; setRefillId(id?: string): void; // set while an order started from a monthly refill plan is being placed
  rx?: string; setRx(v?: string): void; // prescription photo (base64 JPEG), optional
};
const C = createContext<Ctx>(null as never);
export const useApp = () => useContext(C);

export function AppProvider({ children }: { children: React.ReactNode }) {
  const auth = useAuth();
  const [, setName] = useState('');
  const [phone, setPhone] = useState('');
  const name = auth.profile.name;
  const [area, setArea] = useState('');
  const [pharmacyName, setPharmacyName] = useState(DEMO_PHARMACY_NAME);
  const [items, setItems] = useState<Item[]>([]);
  const [reqId, setReqId] = useState<string | undefined>();
  const [rx, setRx] = useState<string | undefined>();
  const [refillId, setRefillId] = useState<string | undefined>();
  // The delivery area follows the address the customer picked.
  useEffect(() => { if (auth.activeAddress) setArea(auth.activeAddress.line); }, [auth.activeAddress?.id, auth.activeAddress?.line]); // eslint-disable-line react-hooks/exhaustive-deps
  const value = useMemo<Ctx>(() => ({
    name, setName, phone, setPhone, area, setArea, pharmacyName, setPharmacyName, items, reqId, setReqId, refillId, setRefillId, rx, setRx,
    setQty: (id, qty) => setItems((a) => a.map((i) => (i.id === id ? { ...i, qty: Math.max(1, Math.min(20, qty)) } : i))),
    remove: (id) => setItems((a) => a.filter((i) => i.id !== id)),
    loadItems: (list) => { setRefillId(undefined); setRx(undefined); setItems(list.map((i) => ({ ...i }))); },
    resetCart: () => { setItems([]); setRx(undefined); },
    addItem: (m) => setItems((a) => a.some((i) => i.id === m.id) ? a.map((i) => (i.id === m.id ? { ...i, qty: Math.min(20, i.qty + 1) } : i)) : [...a, { id: m.id, name: m.name, pack: packLabel(m), unit: m.unit, mrp: m.mrp, qty: 1, ...(m.rx ? { rx: true } : {}) }]),
    addCustom: (nm) => { const clean = nm.replace(/\s+/g, ' ').slice(0, 60); if (!clean) return; setItems((a) => a.some((i) => i.name.toLowerCase() === clean.toLowerCase()) ? a : [...a, { id: 'custom-' + [...clean.toLowerCase()].reduce((h, c) => (h * 31 + c.codePointAt(0)!) >>> 0, 7).toString(36), name: clean, pack: 'Pharmacy to confirm', unit: 'item', mrp: 0, qty: 1, custom: true }]); },
  }), [name, phone, area, pharmacyName, items, reqId, refillId, rx]);
  return <C.Provider value={value}>{children}</C.Provider>;
}

// Live request: re-reads on every backend change and on a 1s tick so countdowns and expiries update.
export function useRequest(id?: string) {
  const [req, setReq] = useState<Req | undefined>();
  const [now, setNow] = useState(Date.now());
  useEffect(() => {
    if (!id) return;
    let alive = true;
    const pull = () => backend.get(id).then((r) => alive && setReq(r ? { ...r } : r));
    pull();
    const off = backend.subscribe(pull);
    const tick = setInterval(() => setNow(Date.now()), 1000);
    const poll = setInterval(pull, 3000);
    return () => { alive = false; off(); clearInterval(tick); clearInterval(poll); };
  }, [id]);
  return { req, now };
}

export function mmss(ms: number) {
  const s = Math.max(0, Math.ceil(ms / 1000));
  return `${String(Math.floor(s / 60)).padStart(2, '0')}:${String(s % 60).padStart(2, '0')}`;
}

export function usePersisted(key: string, initial = '') {
  const [v, setV] = useState(initial);
  useEffect(() => { AsyncStorage.getItem(key).then((x) => x && setV(x)); }, [key]);
  return [v, (n: string) => { setV(n); void AsyncStorage.setItem(key, n); }] as const;
}

export function useMyRequest() {
  const { reqId } = useApp();
  return useRequest(reqId);
}

// Open requests (pharmacy side) polled every second.
// Requests this device's pharmacy has already responded to (hidden from its incoming list).
export const offered = new Set<string>();

export function useOpenRequests() {
  const [list, setList] = useState<Req[]>([]);
  const [now, setNow] = useState(Date.now());
  useEffect(() => {
    let alive = true;
    const pull = () => backend.listOpen().then((r) => alive && setList(r.filter((q) => !offered.has(q.id))));
    pull();
    const off = backend.subscribe(pull);
    const tick = setInterval(() => setNow(Date.now()), 1000);
    const poll = setInterval(pull, 3000);
    return () => { alive = false; off(); clearInterval(tick); clearInterval(poll); };
  }, []);
  return { list, now };
}

export function useHeld(pharmacy: string) {
  const [list, setList] = useState<Req[]>([]);
  const [now, setNow] = useState(Date.now());
  useEffect(() => {
    let alive = true;
    const pull = () => backend.listHeld(pharmacy).then((r) => alive && setList(r));
    pull();
    const off = backend.subscribe(pull);
    const tick = setInterval(() => setNow(Date.now()), 1000);
    const poll = setInterval(pull, 3000);
    return () => { alive = false; off(); clearInterval(tick); clearInterval(poll); };
  }, [pharmacy]);
  return { list, now };
}

export function useLiveValue<T>(load: () => Promise<T>, initial: T, deps: unknown[]) { return useLive<T>(load, initial, deps); }
function useLive<T>(load: () => Promise<T>, initial: T, deps: unknown[]) {
  const [v, setV] = useState<T>(initial);
  useEffect(() => {
    let alive = true;
    const pull = () => load().then((r) => alive && setV(r));
    pull();
    const off = backend.subscribe(pull);
    const poll = setInterval(pull, 3000);
    return () => { alive = false; off(); clearInterval(poll); };
  }, deps); // eslint-disable-line react-hooks/exhaustive-deps
  return v;
}

export const useOffers = (id?: string) => useLive<Offer[]>(() => (id ? backend.listOffers(id) : Promise.resolve([])), [], [id]);
export const useMessages = (id?: string) => useLive<Msg[]>(() => (id ? backend.messages(id) : Promise.resolve([])), [], [id]);
