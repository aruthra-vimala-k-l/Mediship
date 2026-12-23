// Home sections that depend on the account: order in progress, refill due, order again.
import React from 'react';
import { Pressable, ScrollView, Text, View } from 'react-native';
import { useRouter } from 'expo-router';
import { dueText, isDue, useAuth } from './auth';
import { useApp } from './state';
import { fmtDate, isActive, itemsLine, resumeRoute, statusLabel, useMyOrders } from './orders';
import { GREEN, INK, LINE, MUTED, ORANGE } from './ui';

export default function HomeExtras() {
  const router = useRouter();
  const { profile } = useAuth();
  const { setReqId, loadItems, setRefillId } = useApp();
  const orders = useMyOrders();
  const active = orders?.find(isActive);
  const done = (orders ?? []).filter((o) => o.status === 'collected').slice(0, 4);
  const due = profile.refills.filter((r) => isDue(r)).sort((a, b) => a.nextDue - b.nextDue)[0];
  return (
    <View style={{ gap: 14 }}>
      {active && (
        <Pressable onPress={() => { setReqId(active.id); router.push(resumeRoute(active) as never); }} accessibilityRole="button" style={{ backgroundColor: '#fff', borderRadius: 18, borderWidth: 1.5, borderColor: ORANGE, padding: 14, flexDirection: 'row', alignItems: 'center', gap: 12 }}>
          <View style={{ width: 10, height: 10, borderRadius: 5, backgroundColor: ORANGE }} />
          <View style={{ flex: 1 }}>
            <Text style={{ fontFamily: 'Inter_700Bold', fontSize: 14, color: INK }}>{statusLabel(active)}</Text>
            <Text numberOfLines={1} style={{ fontFamily: 'Inter_400Regular', fontSize: 12, color: MUTED, marginTop: 2 }}>{itemsLine(active.items, 1)}</Text>
          </View>
          <Text style={{ fontFamily: 'Inter_700Bold', fontSize: 13, color: ORANGE }}>Open</Text>
        </Pressable>
      )}
      {due && (
        <View style={{ backgroundColor: 'rgb(255,243,234)', borderRadius: 18, borderWidth: 1, borderColor: 'rgb(246,180,140)', padding: 14, gap: 10 }}>
          <Text style={{ fontFamily: 'Inter_700Bold', fontSize: 14, color: INK }}>Refill {dueText(due.nextDue).toLowerCase()}: {due.label}</Text>
          <Text numberOfLines={1} style={{ fontFamily: 'Inter_400Regular', fontSize: 12, color: MUTED }}>{itemsLine(due.items)}</Text>
          <Pressable onPress={() => { loadItems(due.items); setRefillId(due.id); router.push('/cart'); }} accessibilityRole="button" style={{ height: 42, borderRadius: 10, backgroundColor: GREEN, alignItems: 'center', justifyContent: 'center' }}>
            <Text style={{ fontFamily: 'Inter_600SemiBold', fontSize: 14, color: '#fff' }}>Order this refill now</Text>
          </Pressable>
        </View>
      )}
      {done.length > 0 && (
        <View style={{ gap: 10 }}>
          <View style={{ flexDirection: 'row', justifyContent: 'space-between', alignItems: 'baseline' }}>
            <Text style={{ fontFamily: 'BricolageGrotesque_700Bold', fontSize: 18, color: INK, letterSpacing: -0.3 }}>Order again</Text>
            <Pressable onPress={() => router.push('/orders')}><Text style={{ fontFamily: 'Inter_600SemiBold', fontSize: 13, color: ORANGE }}>All orders</Text></Pressable>
          </View>
          <ScrollView horizontal showsHorizontalScrollIndicator={false} contentContainerStyle={{ gap: 10 }} style={{ marginHorizontal: -20 }} contentInset={{ left: 20, right: 20 }}>
            <View style={{ width: 10 }} />
            {done.map((o) => (
              <Pressable key={o.id} onPress={() => { loadItems(o.items); router.push('/cart'); }} accessibilityRole="button" accessibilityLabel={`Order again: ${itemsLine(o.items, 2)}`} style={{ width: 210, backgroundColor: '#fff', borderRadius: 16, borderWidth: 1, borderColor: LINE, padding: 14, gap: 6 }}>
                <Text style={{ fontFamily: 'Inter_400Regular', fontSize: 11, color: MUTED }}>{fmtDate(o.createdAt)}{o.pharmacy ? ` · ${o.pharmacy}` : ''}</Text>
                <Text numberOfLines={2} style={{ fontFamily: 'Inter_600SemiBold', fontSize: 14, color: INK, minHeight: 38 }}>{itemsLine(o.items, 2)}</Text>
                <Text style={{ fontFamily: 'Inter_700Bold', fontSize: 13, color: ORANGE }}>Order again</Text>
              </Pressable>
            ))}
            <View style={{ width: 10 }} />
          </ScrollView>
        </View>
      )}
    </View>
  );
}
