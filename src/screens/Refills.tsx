// Monthly refills: real plans created from past orders ("Repeat every month"). No auto-charge: when a plan
// comes due the app reminds the customer and one tap sends the request to nearby pharmacies.
import React from 'react';
import { Pressable, ScrollView, Text, View } from 'react-native';
import { useRouter } from 'expo-router';
import { PrimaryButton, ScreenHeader, GREEN, INK, LINE, MUTED, ORANGE } from '../ui';
import { dueText, isDue, useAuth } from '../auth';
import { useApp } from '../state';
import { itemsLine } from '../orders';

export default function RefillsScreen() {
  const router = useRouter();
  const { profile, updateRefill, removeRefill } = useAuth();
  const { loadItems, setRefillId } = useApp();
  const [sure, setSure] = React.useState<string | undefined>();
  const back = () => (router.canGoBack() ? router.back() : router.replace('/home'));
  const plans = [...profile.refills].sort((a, b) => a.nextDue - b.nextDue);
  return (
    <View style={{ flex: 1, backgroundColor: 'rgb(246,248,245)' }}>
      <ScreenHeader title="Monthly Refills" sub="We remind you. You choose when to order." onBack={back} />
      <ScrollView contentContainerStyle={{ padding: 16, gap: 14, paddingBottom: 40 }}>
        {!plans.length && (
          <View style={{ alignItems: 'center', gap: 10, marginTop: 36 }}>
            <Text style={{ fontFamily: 'BricolageGrotesque_700Bold', fontSize: 22, color: INK }}>No refills set up</Text>
            <Text style={{ fontFamily: 'Inter_400Regular', fontSize: 14, color: MUTED, textAlign: 'center', lineHeight: 20 }}>
              Open a past order and tap “Repeat every month”. A few days before it runs out, we remind you and one tap asks nearby pharmacies again.
            </Text>
            <View style={{ alignSelf: 'stretch', marginTop: 10 }}><PrimaryButton label="See past orders" onPress={() => router.replace('/orders')} /></View>
          </View>
        )}
        {plans.map((r) => {
          const due = isDue(r);
          return (
            <View key={r.id} style={{ backgroundColor: '#fff', borderRadius: 18, borderWidth: due ? 1.5 : 1, borderColor: due ? ORANGE : LINE, padding: 16, gap: 10, opacity: r.active ? 1 : 0.65 }}>
              <View style={{ flexDirection: 'row', alignItems: 'center', gap: 10 }}>
                <Text numberOfLines={1} style={{ flex: 1, fontFamily: 'Inter_700Bold', fontSize: 16, color: INK }}>{r.label}</Text>
                <View style={{ backgroundColor: due ? 'rgb(255,236,222)' : 'rgb(233,239,232)', borderRadius: 12, paddingHorizontal: 10, paddingVertical: 4 }}>
                  <Text style={{ fontFamily: 'Inter_700Bold', fontSize: 11, color: due ? ORANGE : GREEN }}>{r.active ? dueText(r.nextDue) : 'Paused'}</Text>
                </View>
              </View>
              <Text style={{ fontFamily: 'Inter_400Regular', fontSize: 13, color: MUTED, lineHeight: 19 }}>{itemsLine(r.items, 4)}</Text>
              <Pressable onPress={() => updateRefill(r.id, { remindDays: r.remindDays === 3 ? 0 : 3 })} accessibilityRole="switch" accessibilityState={{ checked: r.remindDays > 0 }} style={{ flexDirection: 'row', alignItems: 'center', gap: 8 }}>
                <View style={{ width: 20, height: 20, borderRadius: 4, borderWidth: 1.5, borderColor: GREEN, backgroundColor: r.remindDays ? GREEN : '#fff', alignItems: 'center', justifyContent: 'center' }}>
                  {r.remindDays ? <Text style={{ color: '#fff', fontSize: 12, fontFamily: 'Inter_700Bold' }}>✓</Text> : null}
                </View>
                <Text style={{ fontFamily: 'Inter_500Medium', fontSize: 13, color: INK }}>Remind me {r.remindDays ? '3 days before' : 'on the day'}</Text>
              </Pressable>
              <PrimaryButton label={due ? 'Order this refill now' : 'Order early'} onPress={() => { loadItems(r.items); setRefillId(r.id); router.push('/cart'); }} ghost={!due} />
              <View style={{ flexDirection: 'row', justifyContent: 'space-between' }}>
                <Pressable onPress={() => updateRefill(r.id, { active: !r.active })} accessibilityRole="button" hitSlop={8}>
                  <Text style={{ fontFamily: 'Inter_600SemiBold', fontSize: 13, color: GREEN }}>{r.active ? 'Pause' : 'Resume'}</Text>
                </Pressable>
                <Pressable onPress={() => (sure === r.id ? (removeRefill(r.id), setSure(undefined)) : setSure(r.id))} accessibilityRole="button" hitSlop={8}>
                  <Text style={{ fontFamily: 'Inter_600SemiBold', fontSize: 13, color: sure === r.id ? 'rgb(180,40,30)' : MUTED }}>{sure === r.id ? 'Tap again to remove' : 'Remove'}</Text>
                </Pressable>
              </View>
            </View>
          );
        })}
        {!!plans.length && <Text style={{ fontFamily: 'Inter_400Regular', fontSize: 12, color: MUTED, textAlign: 'center' }}>Reminders show in the app for now. Phone notifications come with the full launch.</Text>}
      </ScrollView>
    </View>
  );
}
