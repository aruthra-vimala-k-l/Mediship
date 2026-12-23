import React from 'react';
import { Pressable, ScrollView, Text, View } from 'react-native';
import { useRouter } from 'expo-router';
import { PrimaryButton, ScreenHeader, GREEN, INK, LINE, MUTED, ORANGE } from '../ui';
import { useApp } from '../state';
import { fmtDate, isActive, itemsLine, resumeRoute, statusLabel, statusTone, useMyOrders } from '../orders';

const TONE = { good: ['rgb(226,240,230)', GREEN], live: ['rgb(255,236,222)', ORANGE], bad: ['rgb(238,240,238)', MUTED] } as const;

export default function OrdersScreen() {
  const router = useRouter();
  const { setReqId, loadItems } = useApp();
  const orders = useMyOrders();
  const back = () => (router.canGoBack() ? router.back() : router.replace('/home'));
  return (
    <View style={{ flex: 1, backgroundColor: 'rgb(246,248,245)' }}>
      <ScreenHeader title="Your orders" sub={orders ? `${orders.length} so far` : undefined} onBack={back} />
      <ScrollView contentContainerStyle={{ padding: 16, gap: 12, paddingBottom: 40 }}>
        {orders && !orders.length && (
          <View style={{ alignItems: 'center', gap: 10, marginTop: 40 }}>
            <Text style={{ fontFamily: 'BricolageGrotesque_700Bold', fontSize: 22, color: INK }}>No orders yet</Text>
            <Text style={{ fontFamily: 'Inter_400Regular', fontSize: 14, color: MUTED, textAlign: 'center' }}>Your requests and receipts show up here, so you can order the same thing again in one tap.</Text>
            <View style={{ alignSelf: 'stretch', marginTop: 10 }}><PrimaryButton label="Find a medicine" onPress={() => router.replace('/search')} /></View>
          </View>
        )}
        {(orders ?? []).map((o) => {
          const [bg, fg] = TONE[statusTone(o)];
          return (
            <Pressable key={o.id} onPress={() => router.push({ pathname: '/order', params: { id: o.id } })} accessibilityRole="button" style={{ backgroundColor: '#fff', borderRadius: 18, borderWidth: 1, borderColor: LINE, padding: 16, gap: 10 }}>
              <View style={{ flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between' }}>
                <Text style={{ fontFamily: 'Inter_400Regular', fontSize: 12, color: MUTED }}>{fmtDate(o.createdAt)}{o.pharmacy ? ` · ${o.pharmacy}` : ''}</Text>
                <View style={{ backgroundColor: bg, borderRadius: 12, paddingHorizontal: 10, paddingVertical: 4 }}>
                  <Text style={{ fontFamily: 'Inter_700Bold', fontSize: 11, color: fg }}>{statusLabel(o)}</Text>
                </View>
              </View>
              <Text numberOfLines={2} style={{ fontFamily: 'Inter_600SemiBold', fontSize: 15, color: INK }}>{itemsLine(o.items, 3)}</Text>
              {isActive(o) ? (
                <Pressable onPress={() => { setReqId(o.id); router.push(resumeRoute(o) as never); }} accessibilityRole="button"><Text style={{ fontFamily: 'Inter_700Bold', fontSize: 13, color: ORANGE }}>Continue this order</Text></Pressable>
              ) : (
                <Pressable onPress={() => { loadItems(o.items); router.push('/cart'); }} accessibilityRole="button"><Text style={{ fontFamily: 'Inter_700Bold', fontSize: 13, color: ORANGE }}>Order again</Text></Pressable>
              )}
            </Pressable>
          );
        })}
      </ScrollView>
    </View>
  );
}
