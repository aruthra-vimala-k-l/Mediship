// Order history helpers: the customer's past requests, labels, and "resume / order again" actions.
import { useEffect, useState } from 'react';
import { backend, Item, Req } from './backend';
import { useAuth } from './auth';

export function useMyOrders() {
  const { account } = useAuth();
  const [orders, setOrders] = useState<Req[] | undefined>();
  useEffect(() => {
    if (!account) { setOrders([]); return; }
    let alive = true;
    const pull = () => backend.listMine(account.ref).then((r) => alive && setOrders(r)).catch(() => alive && setOrders((o) => o ?? []));
    pull();
    const off = backend.subscribe(pull);
    const poll = setInterval(pull, 4000);
    return () => { alive = false; off(); clearInterval(poll); };
  }, [account?.ref]); // eslint-disable-line react-hooks/exhaustive-deps
  return orders;
}

export const isActive = (r: Req) => r.status === 'open' || r.status === 'held' || r.status === 'paid';

export function statusLabel(r: Req) {
  switch (r.status) {
    case 'open': return 'Finding a pharmacy';
    case 'held': return 'Pay to confirm';
    case 'paid': return r.fulfilment === 'delivery' ? 'On its way' : 'Ready for pickup';
    case 'collected': return 'Completed';
    case 'expired': return 'Hold expired';
    case 'unmatched': return 'No pharmacy found';
    case 'rx_rejected': return 'Prescription not accepted';
    case 'cancelled': return 'Cancelled';
  }
}
export const statusTone = (r: Req) => (r.status === 'collected' ? 'good' : isActive(r) ? 'live' : 'bad') as 'good' | 'live' | 'bad';

export const itemsLine = (items: Item[], max = 2) => {
  const names = items.map((i) => (i.qty > 1 ? `${i.name} ×${i.qty}` : i.name));
  return names.slice(0, max).join(', ') + (names.length > max ? ` +${names.length - max} more` : '');
};
export const fmtDate = (ms: number) => new Date(ms).toLocaleDateString('en-IN', { day: 'numeric', month: 'short', year: 'numeric' });

// Where an in-progress order continues.
export const resumeRoute = (r: Req) => (r.status === 'open' ? '/radar' : r.status === 'held' ? '/checkout' : '/collect');
