import React from 'react';
import { Image, Platform, Pressable, Text, View } from 'react-native';
import { useRouter } from 'expo-router';
import * as ImagePicker from 'expo-image-picker';
import { INK, MUTED, PrimaryButton, ScreenHeader } from '../ui';
import { useApp } from '../state';
import { useAuth } from '../auth';
import { backend } from '../backend';
import { needsRx } from '../catalog';
import { ROLE_LINE } from '../brand';




// Step between cart and broadcast: attach a prescription photo (optional for OTC items).
export default function PrescriptionScreen() {
  const router = useRouter();
  const { items, area, rx, setRx, setReqId, refillId, setRefillId } = useApp();
  const { account, advanceRefill, activeAddress } = useAuth();
  const [busy, setBusy] = React.useState(false);
  const [err, setErr] = React.useState('');
  const [consent, setConsent] = React.useState(false);
  const sending = React.useRef(false);
  const take = async (camera: boolean) => {
    setErr('');
    try {
      if (camera && Platform.OS !== 'web') {
        const p = await ImagePicker.requestCameraPermissionsAsync();
        if (!p.granted) return setErr('Camera permission is off. You can pick from your gallery instead.');
      }
      const opts: ImagePicker.ImagePickerOptions = { mediaTypes: ['images'], quality: 0.4, base64: true, allowsEditing: false };
      const res = camera && Platform.OS !== 'web' ? await ImagePicker.launchCameraAsync(opts) : await ImagePicker.launchImageLibraryAsync(opts);
      const b = res.assets?.[0]?.base64;
      if (!res.canceled && b) setRx(b);
    } catch { setErr('Could not open the picker. Try again.'); }
  };
  const rxItems = items.filter((i) => i.rx || needsRx(i.id));
  const blocked = (rxItems.length > 0 && !rx) || (!!rx && !consent); // prescription-only medicines never go out without a photo
  const broadcast = async () => {
    if (!items.length || busy || blocked || sending.current) return;
    sending.current = true;
    if (!area.trim()) { router.push('/location'); return; } // pharmacies are matched by area, so we need one
    setBusy(true);
    try {
      const r = await backend.create({ items, area, hasRx: !!rx, rxImage: rx, customerRef: account?.ref, lat: activeAddress?.lat, lng: activeAddress?.lng });
      setReqId(r.id);
      if (refillId) { advanceRefill(refillId); setRefillId(undefined); }
      router.replace('/radar');
    } catch (e) { setErr((e as Error).message); } finally { setBusy(false); sending.current = false; }
  };
  return (
    <View style={{ flex: 1, backgroundColor: 'rgb(246,248,245)' }}>
      <ScreenHeader title="Prescription" sub="Step 2 of 2" onBack={() => router.back()} />
      <View style={{ flex: 1, padding: 20, gap: 14 }}>
        <Text style={{ fontFamily: 'BricolageGrotesque_700Bold', fontSize: 22, color: INK, letterSpacing: -0.4 }}>Have a prescription?</Text>
        <Text style={{ fontFamily: 'Inter_400Regular', fontSize: 14, color: MUTED, lineHeight: 20 }}>
          Pharmacies check it before they accept. Plain over-the-counter items can skip this step.
        </Text>
        {items.some((i) => i.custom) && !rx && (
          <Text style={{ fontFamily: 'Inter_400Regular', fontSize: 12, color: MUTED }}>Items you asked for by name: if one needs a prescription, the pharmacy will tell you before you collect.</Text>
        )}
        {rxItems.length > 0 && (
          <View accessibilityRole="alert" style={{ padding: 12, borderRadius: 12, backgroundColor: 'rgb(255,232,214)', gap: 4 }}>
            <Text style={{ fontFamily: 'Inter_700Bold', fontSize: 13, color: '#8a3b12' }}>A prescription is needed for:</Text>
            {rxItems.map((i) => <Text key={i.id} style={{ fontFamily: 'Inter_400Regular', fontSize: 13, color: '#8a3b12' }}>• {i.name}</Text>)}
            <Text style={{ fontFamily: 'Inter_400Regular', fontSize: 12, color: '#8a3b12' }}>These are usually sold only on a doctor's prescription. Add a clear photo, or remove them from the request.</Text>
          </View>
        )}
        {rx ? (
          <View style={{ gap: 10 }}>
            <Image source={{ uri: `data:image/jpeg;base64,${rx}` }} resizeMode="contain" style={{ width: '100%', height: 240, borderRadius: 16, backgroundColor: '#fff', borderWidth: 1, borderColor: 'rgb(221,229,221)' }} />
            <PrimaryButton ghost label="Remove and choose another" onPress={() => { setRx(undefined); setConsent(false); }} />
          </View>
        ) : (
          <View style={{ gap: 10 }}>
            {Platform.OS !== 'web' && <PrimaryButton ghost label="Take a photo" onPress={() => take(true)} />}
            <PrimaryButton ghost label="Choose from gallery" onPress={() => take(false)} />
          </View>
        )}
        {!!err && <Text style={{ color: '#b3261e', fontFamily: 'Inter_400Regular', fontSize: 13 }}>{err}</Text>}
        {!!rx && (
          <Pressable onPress={() => setConsent((c) => !c)} accessibilityRole="checkbox" accessibilityState={{ checked: consent }} style={{ flexDirection: 'row', gap: 10, alignItems: 'flex-start' }}>
            <View style={{ width: 22, height: 22, borderRadius: 6, borderWidth: 2, borderColor: INK, backgroundColor: consent ? INK : '#fff', alignItems: 'center', justifyContent: 'center' }}>{consent && <Text style={{ color: '#fff', fontSize: 13, fontWeight: '700' }}>✓</Text>}</View>
            <Text style={{ flex: 1, fontFamily: 'Inter_400Regular', fontSize: 12, color: MUTED, lineHeight: 17 }}>I agree to share this prescription photo with nearby pharmacies, only to fill this order. It is not used for anything else. Delivery is not available for prescription orders yet: you collect in person.</Text>
          </Pressable>
        )}
        <View style={{ flex: 1 }} />
        <Text style={{ fontFamily: 'Inter_400Regular', fontSize: 12, color: MUTED, textAlign: 'center' }}>Nearby pharmacies see your prescription photo while they decide whether to accept. {ROLE_LINE}</Text>
        <PrimaryButton label={blocked ? (rx ? 'Tick the consent to continue' : 'Add a prescription to continue') : rx ? 'Send to nearby pharmacies' : 'Send to nearby pharmacies'} disabled={busy || !items.length || blocked} onPress={broadcast} />
      </View>
    </View>
  );
}
