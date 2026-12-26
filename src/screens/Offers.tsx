import React, { useEffect } from 'react';
import { Pressable, ScrollView, Text, View } from 'react-native';
import { useRouter } from 'expo-router';
import { PrimaryButton, ScreenHeader } from '../ui';
import { mmss, useMyRequest, useOffers } from '../state';
import { backend } from '../backend';

const INK = 'rgb(18,22,26)';
const MUTED = 'rgb(85,97,90)';

// Customer picks one of the pharmacies that accepted the broadcast.
export default function OffersScreen() {
  const router = useRouter();
  const { req, now } = useMyRequest();
  const offers = useOffers(req?.id);
  useEffect(() => {
    if (!req) return;
    if (req.status === 'held') router.replace('/match');
    else if (req.status === 'unmatched') router.replace('/nomatch');
  }, [req?.status]);
  if (!req) return null;
  const listening = now < req.broadcastEndsAt;
  const choose = async (offerId: string) => {
    const r = await backend.chooseOffer(req.id, offerId, 'pickup');
    if (r?.status === 'held') router.replace('/match');
  };
  const nearest = offers[0]?.id;
  return (
    <View style={{ flex: 1, backgroundColor: 'rgb(246,248,245)' }}>
      <ScreenHeader
        title={`${offers.length} ${offers.length === 1 ? 'pharmacy' : 'pharmacies'} responded`}
        sub={listening ? `Still listening · ${mmss(req.broadcastEndsAt - now)}` : 'Pick one to continue'}
        onBack={() => { if (req && req.status === 'open') void backend.cancel(req.id); router.replace('/cart'); }}
      />
      <ScrollView contentContainerStyle={{ padding: 16, gap: 12, paddingBottom: 40 }}>
        <Text style={{ fontFamily: 'Inter_400Regular', fontSize: 13, color: MUTED }}>
          Every pharmacy bills the same MRP. Pick by distance and how long they will hold your order.
        </Text>
        {offers.map((o) => (
          <View key={o.id} style={{ backgroundColor: '#fff', borderRadius: 18, borderWidth: 1, borderColor: 'rgb(221,229,221)', padding: 16, gap: 12 }}>
            <View style={{ flexDirection: 'row', alignItems: 'center', gap: 12 }}>
              <View style={{ width: 44, height: 44, borderRadius: 14, backgroundColor: 'rgb(233,239,232)', alignItems: 'center', justifyContent: 'center' }}>
                <Text style={{ fontFamily: 'BricolageGrotesque_800ExtraBold', fontSize: 18, color: 'rgb(20,56,37)' }}>{o.pharmacy[0]}</Text>
              </View>
              <View style={{ flex: 1 }}>
                <Text numberOfLines={1} style={{ fontFamily: 'Inter_700Bold', fontSize: 16, color: INK }}>{o.pharmacy}</Text>
                <Text style={{ fontFamily: 'Inter_400Regular', fontSize: 12, color: MUTED }}>
                  {o.distanceKm} km away · holds for {o.holdMin} min{o.id === nearest ? ' · nearest' : ''}
                </Text>
              </View>
              <Text style={{ fontFamily: 'Inter_700Bold', fontSize: 16, color: INK }}>{"At MRP"}</Text>
            </View>
            <PrimaryButton label="Choose this pharmacy" onPress={() => choose(o.id)} />
          </View>
        ))}
        {!offers.length && <Text style={{ textAlign: 'center', color: MUTED, fontFamily: 'Inter_400Regular', marginTop: 30 }}>Waiting for the first pharmacy...</Text>}
      </ScrollView>
    </View>
  );
}
