import React from 'react';
import { Pressable, ScrollView, Text, View } from 'react-native';
import { useRouter } from 'expo-router';
import { PrimaryButton, ScreenHeader, GREEN, INK, LINE, MUTED } from '../ui';
import { useAuth } from '../auth';

export default function AddressesScreen() {
  const router = useRouter();
  const { profile, activeAddress, setActiveAddress, removeAddress } = useAuth();
  const [sure, setSure] = React.useState<string | undefined>();
  const back = () => (router.canGoBack() ? router.back() : router.replace('/home'));
  return (
    <View style={{ flex: 1, backgroundColor: 'rgb(246,248,245)' }}>
      <ScreenHeader title="Where should we look?" sub="Pharmacies near this address are asked" onBack={back} />
      <ScrollView contentContainerStyle={{ padding: 16, gap: 12, paddingBottom: 40 }}>
        {profile.addresses.map((a) => {
          const on = activeAddress?.id === a.id;
          return (
            <Pressable key={a.id} onPress={() => { setActiveAddress(a.id); back(); }} accessibilityRole="radio" accessibilityState={{ selected: on }} style={{ backgroundColor: '#fff', borderRadius: 18, borderWidth: on ? 2 : 1, borderColor: on ? GREEN : LINE, padding: 16, gap: 8 }}>
              <View style={{ flexDirection: 'row', alignItems: 'center', gap: 10 }}>
                <View style={{ backgroundColor: 'rgb(233,239,232)', borderRadius: 10, paddingHorizontal: 10, paddingVertical: 3 }}>
                  <Text style={{ fontFamily: 'Inter_700Bold', fontSize: 12, color: GREEN }}>{a.label}</Text>
                </View>
                {on && <Text style={{ fontFamily: 'Inter_600SemiBold', fontSize: 12, color: GREEN }}>Selected</Text>}
                <View style={{ flex: 1 }} />
                <Pressable onPress={() => (sure === a.id ? (removeAddress(a.id), setSure(undefined)) : setSure(a.id))} accessibilityRole="button" hitSlop={8}>
                  <Text style={{ fontFamily: 'Inter_600SemiBold', fontSize: 12, color: sure === a.id ? 'rgb(180,40,30)' : MUTED }}>{sure === a.id ? 'Tap again to delete' : 'Delete'}</Text>
                </Pressable>
              </View>
              <Text style={{ fontFamily: 'Inter_500Medium', fontSize: 15, color: INK }}>{a.line}</Text>
            </Pressable>
          );
        })}
        {!profile.addresses.length && <Text style={{ textAlign: 'center', color: MUTED, fontFamily: 'Inter_400Regular', marginTop: 20 }}>No saved addresses yet.</Text>}
        <PrimaryButton label="Add a new address" onPress={() => router.push('/location')} ghost />
      </ScrollView>
    </View>
  );
}
