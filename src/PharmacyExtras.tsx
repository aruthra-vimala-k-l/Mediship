import React, { useEffect, useState } from 'react';
import { Pressable, Text, TextInput, View } from 'react-native';
import { useRouter } from 'expo-router';
import { backend, Req } from './backend';
import { DeliveryLine } from './DeliveryLine';
import { useAuth } from './auth';
import { registry } from './pharmacies';
import { INK, LINE, MUTED } from './ui';

// Extra pharmacy-home controls: hand a paid delivery order to a courier, open the admin queue, sign out.
export function PharmacyExtras({ order }: { order?: Req }) {
  const router = useRouter();
  const { signOut, account } = useAuth();
  const [bill, setBill] = useState('');
  const [err, setErr] = useState('');
  const [busy, setBusy] = useState(false);
  const [admin, setAdmin] = useState(false);
  useEffect(() => { if (account) registry.isAdmin().then(setAdmin).catch(() => setAdmin(false)); }, [account?.ref]); // eslint-disable-line react-hooks/exhaustive-deps
  const book = async () => {
    if (!order || busy) return;
    const n = Number(bill);
    if (!bill.trim() || !Number.isFinite(n) || n < 0) return setErr('Enter the bill amount in rupees (0 if the customer already paid you).');
    setBusy(true); setErr('');
    const e = await backend.bookCourier(order.id, n);
    setBusy(false);
    if (e) setErr(e);
  };
  const delivery = order?.status === 'paid' && order.fulfilment === 'delivery';
  return (
    <View style={{ gap: 10 }}>
      {delivery ? (
        <View style={{ padding: 14, borderRadius: 14, borderWidth: 1, borderColor: LINE, backgroundColor: '#fff', gap: 8 }}>
          <Text style={{ fontFamily: 'Inter_700Bold', fontSize: 14, color: INK }}>Delivery order: pack, bill, then call a courier</Text>
          <Text style={{ fontFamily: 'Inter_400Regular', fontSize: 12, color: MUTED }}>The courier collects your bill from the customer at the door and it is paid to you. Sortit never handles the medicine money.</Text>
          <TextInput value={bill} onChangeText={setBill} keyboardType="numeric" placeholder="Bill amount (₹)" accessibilityLabel="Bill amount" placeholderTextColor="rgb(138,148,141)"
            style={{ height: 44, borderRadius: 10, borderWidth: 1, borderColor: LINE, paddingHorizontal: 12, fontFamily: 'Inter_400Regular', fontSize: 15, color: INK }} />
          <Pressable onPress={book} accessibilityRole="button" style={{ height: 46, borderRadius: 10, backgroundColor: 'rgb(20,56,37)', alignItems: 'center', justifyContent: 'center', opacity: busy ? 0.6 : 1 }}>
            <Text style={{ fontFamily: 'Inter_700Bold', fontSize: 14, color: '#fff' }}>{busy ? 'Booking…' : 'Book courier'}</Text>
          </Pressable>
          {err ? <Text accessibilityRole="alert" style={{ fontFamily: 'Inter_600SemiBold', fontSize: 12, color: 'rgb(160,40,20)' }}>{err}</Text> : null}
          <DeliveryLine req={order} />
        </View>
      ) : null}
      <View style={{ flexDirection: 'row', gap: 18, justifyContent: 'center' }}>
        {admin ? <Pressable onPress={() => router.push('/admin')} accessibilityRole="link"><Text style={{ fontFamily: 'Inter_600SemiBold', fontSize: 13, color: INK, textDecorationLine: 'underline' }}>Approvals (admin)</Text></Pressable> : null}
        <Pressable onPress={() => { void signOut(); }} accessibilityRole="button"><Text style={{ fontFamily: 'Inter_600SemiBold', fontSize: 13, color: INK, textDecorationLine: 'underline' }}>Sign out</Text></Pressable>
      </View>
    </View>
  );
}
