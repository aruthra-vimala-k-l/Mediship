// Customer side of payments. The server decides the amount and creates the hosted payment page; the app only opens it.
// The order becomes "paid" only when the gateway's signed webhook reaches the server, never because the browser came back.
import { Linking, Platform } from 'react-native';
import { backend, Req } from './backend';
import { callFunction } from './supabase';
import type { Profile } from './auth';

const REASONS: Record<string, string> = {
  not_payable: 'This hold has ended. Please send a new request.',
  not_found: 'We could not find that order.',
  delivery_details_missing: 'We need your name, phone and a map location to send a courier.',
};

export async function startPayment(req: Req, profile: Profile, addr?: { line: string; lat?: number; lng?: number }): Promise<string | null> {
  if (req.fulfilment === 'delivery') {
    const phone = (profile.phone ?? '').replace(/\D/g, '').slice(-10);
    if (!profile.name || !/^[6-9]\d{9}$/.test(phone) || !addr || addr.lat == null || addr.lng == null) {
      return 'For delivery we need your name, phone number and an address pinned on the map. Choose pickup, or add them in your profile.';
    }
    const err = await backend.setDeliveryDetails(req.id, { name: profile.name, phone, address: addr.line, lat: addr.lat, lng: addr.lng });
    if (err) return 'Could not save your delivery details. ' + err;
  }
  const r = await callFunction<{ checkoutUrl?: string; error?: string }>('create-payment', { requestId: req.id });
  if (!r.ok || !r.data.checkoutUrl) return REASONS[r.data.error ?? ''] ?? (r.status === 503 ? 'Payments are not switched on yet.' : 'Could not start the payment. Try again.');
  if (Platform.OS === 'web') window.location.assign(r.data.checkoutUrl);
  else await Linking.openURL(r.data.checkoutUrl);
  return null;
}
