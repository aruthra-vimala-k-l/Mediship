import React from 'react';
import { Pressable, Text, View } from 'react-native';
import { Redirect, useRouter } from 'expo-router';
import { INK, MUTED, PrimaryButton, ScreenHeader } from '../ui';
import { useAuth } from '../auth';
import { isLive, usePharmacy } from '../pharmacies';

export default function PharmacyStatusScreen() {
  const router = useRouter();
  const { signOut } = useAuth();
  const { pharmacy, loading } = usePharmacy();
  if (loading) return null;
  if (!pharmacy) return <Redirect href="/pharmacy/register" />;
  if (isLive(pharmacy)) return <Redirect href="/pharmacy" />;
  const lapsed = pharmacy.status === 'approved';
  const copy = lapsed
    ? { t: 'Your licence has expired', b: 'Requests are paused. Update the licence date and photo and send it for review again.', again: true }
    : pharmacy.status === 'pending' ? { t: 'Under review', b: 'We are checking your drug licence. This screen updates by itself when we decide. You will not see requests until you are approved.', again: false }
    : pharmacy.status === 'rejected' ? { t: 'Not approved yet', b: pharmacy.rejectReason ?? 'Please check your details and resubmit.', again: true }
    : { t: 'Account suspended', b: pharmacy.rejectReason ?? 'Contact Sortit support.', again: false };
  return (
    <View style={{ flex: 1, backgroundColor: 'rgb(246,248,245)' }}>
      <ScreenHeader title={pharmacy.name} sub={`Licence ${pharmacy.licenceNo}`} />
      <View style={{ flex: 1, padding: 24, gap: 14 }}>
        <Text accessibilityRole="header" style={{ fontFamily: 'BricolageGrotesque_700Bold', fontSize: 26, color: INK, letterSpacing: -0.5 }}>{copy.t}</Text>
        <Text accessibilityLiveRegion="polite" style={{ fontFamily: 'Inter_400Regular', fontSize: 15, color: MUTED, lineHeight: 22 }}>{copy.b}</Text>
        <View style={{ marginTop: 'auto', gap: 10 }}>
          {copy.again ? <PrimaryButton label="Update and resubmit" onPress={() => router.push('/pharmacy/register')} /> : null}
          <Pressable onPress={() => { void signOut(); }} accessibilityRole="button" style={{ height: 44, alignItems: 'center', justifyContent: 'center' }}>
            <Text style={{ fontFamily: 'Inter_600SemiBold', fontSize: 13, color: INK, textDecorationLine: 'underline' }}>Sign out</Text>
          </Pressable>
        </View>
      </View>
    </View>
  );
}
