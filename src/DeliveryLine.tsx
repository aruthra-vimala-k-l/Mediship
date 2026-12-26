import React from 'react';
import { Linking, Pressable, Text, View } from 'react-native';
import { backend, DeliveryInfo, Req } from './backend';
import { useLiveValue } from './state';

const LABEL: Record<string, string> = {
  pending: 'Waiting for the pharmacy to hand it to a courier', created: 'Courier requested', courier_assigned: 'Courier is on the way to the pharmacy',
  picked_up: 'Picked up and on the way to you', delivered: 'Delivered', cancelled: 'Delivery cancelled', failed: 'Courier booking failed. The pharmacy will retry.',
};

// Shows where a delivery order is. Pickup orders show nothing.
export function DeliveryLine({ req }: { req: Req }) {
  const d = useLiveValue<DeliveryInfo | undefined>(() => backend.delivery(req.id), undefined, [req.id, req.status]);
  if (req.fulfilment !== 'delivery') return null;
  return (
    <View style={{ alignSelf: 'stretch', padding: 12, borderRadius: 12, backgroundColor: 'rgb(234,239,232)', gap: 4 }} accessibilityLiveRegion="polite">
      <Text style={{ fontFamily: 'Inter_700Bold', fontSize: 14, color: 'rgb(18,22,26)' }}>{LABEL[d?.status ?? 'pending'] ?? d?.status}</Text>
      {d?.courierName ? <Text style={{ fontFamily: 'Inter_400Regular', fontSize: 13, color: 'rgb(85,97,90)' }}>{`Courier: ${d.courierName}`}</Text> : null}
      {d?.trackingUrl ? <Pressable onPress={() => Linking.openURL(d.trackingUrl!)} accessibilityRole="link"><Text style={{ fontFamily: 'Inter_600SemiBold', fontSize: 13, color: 'rgb(20,56,37)', textDecorationLine: 'underline' }}>Track on the courier's page</Text></Pressable> : null}
    </View>
  );
}
