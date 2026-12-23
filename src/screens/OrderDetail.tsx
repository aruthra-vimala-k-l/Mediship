import React from 'react';
import { ScrollView, Text, View } from 'react-native';
import { useLocalSearchParams, useRouter } from 'expo-router';
import { PrimaryButton, ScreenHeader, INK, LINE, MUTED } from '../ui';
import { useApp } from '../state';
import { useAuth } from '../auth';
import { PLATFORM_FEE } from '../backend';
import { fmtDate, isActive, itemsLine, resumeRoute, statusLabel, useMyOrders } from '../orders';

const Row = ({ k, v }: { k: string; v: string }) => (
  <View style={{ flexDirection: 'row', justifyContent: 'space-between' }}>
    <Text style={{ fontFamily: 'Inter_400Regular', fontSize: 14, color: MUTED }}>{k}</Text>
    <Text style={{ fontFamily: 'Inter_600SemiBold', fontSize: 14, color: INK }}>{v}</Text>
  </View>
);

export default function OrderDetailScreen() {
  const router = useRouter();
  const { id } = useLocalSearchParams<{ id: string }>();
  const { setReqId, loadItems } = useApp();
  const { addRefill, profile } = useAuth();
  const orders = useMyOrders();
  const o = orders?.find((x) => x.id === id);
  const [added, setAdded] = React.useState(false);
  const back = () => (router.canGoBack() ? router.back() : router.replace('/orders'));
  if (!o) return (
    <View style={{ flex: 1, backgroundColor: 'rgb(246,248,245)' }}>
      <ScreenHeader title="Order" onBack={back} />
      <Text style={{ textAlign: 'center', color: MUTED, fontFamily: 'Inter_400Regular', marginTop: 40 }}>{orders ? 'This order was not found.' : 'Loading...'}</Text>
    </View>
  );
  const paid = o.status === 'paid' || o.status === 'collected';
  const hasPlan = profile.refills.some((r) => r.items.map((i) => i.id).sort().join() === o.items.map((i) => i.id).sort().join());
  return (
    <View style={{ flex: 1, backgroundColor: 'rgb(246,248,245)' }}>
      <ScreenHeader title="Order details" sub={`${fmtDate(o.createdAt)} · ${statusLabel(o)}`} onBack={back} />
      <ScrollView contentContainerStyle={{ padding: 16, gap: 14, paddingBottom: 40 }}>
        <View style={{ backgroundColor: '#fff', borderRadius: 18, borderWidth: 1, borderColor: LINE, padding: 16, gap: 10 }}>
          <Text style={{ fontFamily: 'Inter_700Bold', fontSize: 13, color: MUTED }}>ITEMS</Text>
          {o.items.map((i) => (
            <View key={i.id} style={{ flexDirection: 'row', justifyContent: 'space-between', gap: 10 }}>
              <Text style={{ flex: 1, fontFamily: 'Inter_600SemiBold', fontSize: 14, color: INK }}>{i.name}</Text>
              <Text style={{ fontFamily: 'Inter_400Regular', fontSize: 14, color: MUTED }}>×{i.qty} {i.unit}</Text>
            </View>
          ))}
        </View>
        <View style={{ backgroundColor: '#fff', borderRadius: 18, borderWidth: 1, borderColor: LINE, padding: 16, gap: 8 }}>
          {o.pharmacy && <Row k="Pharmacy" v={o.pharmacy} />}
          <Row k="Area" v={o.area.split(',')[0]} />
          {o.pharmacy && <Row k="How you got it" v={o.fulfilment === 'delivery' ? 'Delivery partner' : 'Pickup'} />}
          {paid && <Row k="Paid in app" v={`₹${PLATFORM_FEE + o.deliveryFee}`} />}
          {paid && <Text style={{ fontFamily: 'Inter_400Regular', fontSize: 12, color: MUTED }}>Medicines are billed by the pharmacy at MRP. The app fee covers matching{o.deliveryFee ? ' and the delivery partner' : ''}. Demo payment.</Text>}
          {o.rating ? <Row k="Your rating" v={'★'.repeat(o.rating)} /> : null}
          {o.remarks ? <Text style={{ fontFamily: 'Inter_400Regular', fontSize: 13, color: MUTED }}>“{o.remarks}”</Text> : null}
        </View>
        {isActive(o) ? (
          <PrimaryButton label="Continue this order" onPress={() => { setReqId(o.id); router.push(resumeRoute(o) as never); }} />
        ) : (
          <>
            <PrimaryButton label="Order again" onPress={() => { loadItems(o.items); router.push('/cart'); }} />
            {o.status === 'collected' && (
              hasPlan || added
                ? <PrimaryButton ghost label="Monthly refill is on" onPress={() => router.push('/refills')} />
                : <PrimaryButton ghost label="Repeat every month" onPress={() => { addRefill({ label: itemsLine(o.items, 1), items: o.items, pharmacy: o.pharmacy }); setAdded(true); router.push('/refills'); }} />
            )}
          </>
        )}
      </ScrollView>
    </View>
  );
}
