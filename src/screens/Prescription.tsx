import React from 'react';
import { Image, Platform, Text, View } from 'react-native';
import { useRouter } from 'expo-router';
import * as ImagePicker from 'expo-image-picker';
import { INK, MUTED, PrimaryButton, ScreenHeader } from '../ui';
import { useApp } from '../state';
import { useAuth } from '../auth';
import { backend } from '../backend';




// Step between cart and broadcast: attach a prescription photo (optional for OTC items).
export default function PrescriptionScreen() {
  const router = useRouter();
  const { items, area, rx, setRx, setReqId, refillId, setRefillId } = useApp();
  const { account, advanceRefill } = useAuth();
  const [busy, setBusy] = React.useState(false);
  const [err, setErr] = React.useState('');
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
  const broadcast = async () => {
    if (!items.length || busy) return;
    setBusy(true);
    try {
      const r = await backend.create({ items, area, hasRx: !!rx, rxImage: rx, customerRef: account?.ref });
      setReqId(r.id);
      if (refillId) { advanceRefill(refillId); setRefillId(undefined); }
      router.replace('/radar');
    } finally { setBusy(false); }
  };
  return (
    <View style={{ flex: 1, backgroundColor: 'rgb(246,248,245)' }}>
      <ScreenHeader title="Prescription" sub="Step 2 of 2" onBack={() => router.back()} />
      <View style={{ flex: 1, padding: 20, gap: 14 }}>
        <Text style={{ fontFamily: 'BricolageGrotesque_700Bold', fontSize: 22, color: INK, letterSpacing: -0.4 }}>Have a prescription?</Text>
        <Text style={{ fontFamily: 'Inter_400Regular', fontSize: 14, color: MUTED, lineHeight: 20 }}>
          Pharmacies check it before they accept. Plain over-the-counter items can skip this step.
        </Text>
        {rx ? (
          <View style={{ gap: 10 }}>
            <Image source={{ uri: `data:image/jpeg;base64,${rx}` }} resizeMode="contain" style={{ width: '100%', height: 240, borderRadius: 16, backgroundColor: '#fff', borderWidth: 1, borderColor: 'rgb(221,229,221)' }} />
            <PrimaryButton ghost label="Remove and choose another" onPress={() => setRx(undefined)} />
          </View>
        ) : (
          <View style={{ gap: 10 }}>
            {Platform.OS !== 'web' && <PrimaryButton ghost label="Take a photo" onPress={() => take(true)} />}
            <PrimaryButton ghost label="Choose from gallery" onPress={() => take(false)} />
          </View>
        )}
        {!!err && <Text style={{ color: '#b3261e', fontFamily: 'Inter_400Regular', fontSize: 13 }}>{err}</Text>}
        <View style={{ flex: 1 }} />
        <PrimaryButton label={rx ? 'Broadcast with prescription' : 'Broadcast without prescription'} disabled={busy || !items.length} onPress={broadcast} />
      </View>
    </View>
  );
}
