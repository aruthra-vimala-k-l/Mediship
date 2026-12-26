// Pharmacy registration / resubmission. Hand-built (not from a wireframe).
import React, { useEffect, useState } from 'react';
import { Image, Platform, ScrollView, Text, TextInput, View, Pressable } from 'react-native';
import * as ImagePicker from 'expo-image-picker';
import * as ExpoLocation from 'expo-location';
import { useRouter } from 'expo-router';
import { INK, MUTED, LINE, PrimaryButton, ScreenHeader } from '../ui';
import { useAuth } from '../auth';
import { LicenceDoc, PharmacyForm, registry, usePharmacy, validateForm } from '../pharmacies';

const empty: PharmacyForm = { name: '', ownerName: '', phone: '', address: '', city: '', pincode: '', licenceNo: '', licenceState: '', licenceValidUntil: '', pharmacistName: '', pharmacistRegNo: '' };

function Field({ label, value, onChange, hint, keyboard, id }: { label: string; value: string; onChange(v: string): void; hint?: string; keyboard?: 'numeric' | 'phone-pad'; id: string }) {
  return (
    <View style={{ gap: 4 }}>
      <Text style={{ fontFamily: 'Inter_600SemiBold', fontSize: 13, color: INK }}>{label}</Text>
      <TextInput value={value} onChangeText={onChange} nativeID={id} accessibilityLabel={label} placeholder={hint} placeholderTextColor="rgb(138,148,141)" keyboardType={keyboard}
        style={{ height: 46, borderRadius: 10, borderWidth: 1, borderColor: LINE, backgroundColor: '#fff', paddingHorizontal: 12, fontFamily: 'Inter_400Regular', fontSize: 15, color: INK }} />
    </View>
  );
}

export default function PharmacyRegisterScreen() {
  const router = useRouter();
  const { account } = useAuth();
  const { pharmacy, refresh } = usePharmacy();
  const [f, setF] = useState<PharmacyForm>(empty);
  const [doc, setDoc] = useState<LicenceDoc | undefined>();
  const [err, setErr] = useState('');
  const [busy, setBusy] = useState(false);
  const resubmitting = !!pharmacy;
  useEffect(() => { if (pharmacy) setF({ name: pharmacy.name, ownerName: pharmacy.ownerName, phone: pharmacy.phone, address: pharmacy.address, city: pharmacy.city, pincode: pharmacy.pincode, lat: pharmacy.lat, lng: pharmacy.lng, licenceNo: pharmacy.licenceNo, licenceState: pharmacy.licenceState, licenceValidUntil: pharmacy.licenceValidUntil, pharmacistName: pharmacy.pharmacistName, pharmacistRegNo: pharmacy.pharmacistRegNo }); }, [pharmacy?.id]); // eslint-disable-line react-hooks/exhaustive-deps
  const set = (k: keyof PharmacyForm) => (v: string) => setF((x) => ({ ...x, [k]: v }));
  const setNum = (k: 'lat' | 'lng') => (v: string) => setF((x) => ({ ...x, [k]: v === '' ? undefined : Number(v) }));

  const pickDoc = async () => {
    setErr('');
    try {
      const res = await ImagePicker.launchImageLibraryAsync({ mediaTypes: ['images'], quality: 0.7, base64: true });
      const a = res.assets?.[0];
      if (!res.canceled && a?.base64) setDoc({ base64: a.base64, mime: a.mimeType === 'image/png' ? 'image/png' : 'image/jpeg' });
    } catch { setErr('Could not open the picker. Try again.'); }
  };
  const here = async () => {
    setErr('');
    try {
      const perm = await ExpoLocation.requestForegroundPermissionsAsync();
      if (perm.status !== 'granted') return setErr('Location permission is off. You can type the latitude and longitude instead.');
      const pos = await ExpoLocation.getCurrentPositionAsync({});
      setF((x) => ({ ...x, lat: Number(pos.coords.latitude.toFixed(6)), lng: Number(pos.coords.longitude.toFixed(6)) }));
    } catch { setErr('Could not get the location. You can type the latitude and longitude instead.'); }
  };
  const submit = async () => {
    if (!account || busy) return;
    const problem = validateForm(f, !!doc || !!pharmacy?.licenceDocPath);
    if (problem) return setErr(problem);
    setBusy(true); setErr('');
    const e = resubmitting ? await registry.resubmit(account.ref, f, doc) : await registry.register(account.ref, f, doc!);
    setBusy(false);
    if (e) return setErr(e);
    await refresh();
    router.replace('/pharmacy/status');
  };

  return (
    <View style={{ flex: 1, backgroundColor: 'rgb(246,248,245)' }}>
      <ScreenHeader title={resubmitting ? 'Update your application' : 'Register your pharmacy'} sub="Licensed pharmacies only" onBack={() => router.back()} />
      <ScrollView contentContainerStyle={{ padding: 20, gap: 12, paddingBottom: 40 }} keyboardShouldPersistTaps="handled">
        <Text style={{ fontFamily: 'Inter_400Regular', fontSize: 13, color: MUTED, lineHeight: 19 }}>
          Sortit only connects customers to licensed shops. We check your drug licence before you can see any request. The pharmacy stays the seller: you check, bill at MRP and hand over.
        </Text>
        <Field id="ph-name" label="Pharmacy name" value={f.name} onChange={set('name')} />
        <Field id="ph-owner" label="Owner name" value={f.ownerName} onChange={set('ownerName')} />
        <Field id="ph-phone" label="Shop mobile number" value={f.phone} onChange={set('phone')} keyboard="phone-pad" hint="10 digits" />
        <Field id="ph-address" label="Shop address" value={f.address} onChange={set('address')} />
        <Field id="ph-city" label="City" value={f.city} onChange={set('city')} />
        <Field id="ph-pin" label="PIN code" value={f.pincode} onChange={set('pincode')} keyboard="numeric" />
        <View style={{ flexDirection: 'row', gap: 10 }}>
          <View style={{ flex: 1 }}><Field id="ph-lat" label="Latitude" value={f.lat == null ? '' : String(f.lat)} onChange={setNum('lat')} keyboard="numeric" /></View>
          <View style={{ flex: 1 }}><Field id="ph-lng" label="Longitude" value={f.lng == null ? '' : String(f.lng)} onChange={setNum('lng')} keyboard="numeric" /></View>
        </View>
        <PrimaryButton ghost label="Use my current location" onPress={here} />
        <Field id="ph-licno" label="Drug licence number (Form 20 / 21)" value={f.licenceNo} onChange={set('licenceNo')} />
        <Field id="ph-licstate" label="Issuing state" value={f.licenceState} onChange={set('licenceState')} hint="e.g. TN" />
        <Field id="ph-licvalid" label="Licence valid until" value={f.licenceValidUntil} onChange={set('licenceValidUntil')} hint="YYYY-MM-DD" />
        <Field id="ph-rph" label="Registered pharmacist on duty" value={f.pharmacistName} onChange={set('pharmacistName')} />
        <Field id="ph-rphreg" label="Pharmacist registration number" value={f.pharmacistRegNo} onChange={set('pharmacistRegNo')} />
        <Text style={{ fontFamily: 'Inter_600SemiBold', fontSize: 13, color: INK }}>Photo of the drug licence</Text>
        {doc ? <Image accessibilityLabel="Licence photo" source={{ uri: `data:${doc.mime};base64,${doc.base64}` }} resizeMode="contain" style={{ width: '100%', height: 160, borderRadius: 10, backgroundColor: '#fff' }} /> : null}
        <PrimaryButton ghost label={doc || pharmacy?.licenceDocPath ? 'Replace licence photo' : 'Choose licence photo'} onPress={pickDoc} />
        {err ? <Text accessibilityRole="alert" style={{ fontFamily: 'Inter_600SemiBold', fontSize: 13, color: 'rgb(160,40,20)' }}>{err}</Text> : null}
        <PrimaryButton label={busy ? 'Sending…' : resubmitting ? 'Send for review again' : 'Send for review'} onPress={submit} disabled={busy} />
        <Text style={{ fontFamily: 'Inter_400Regular', fontSize: 12, color: MUTED }}>Your licence photo is stored privately and shown only to the Sortit reviewer.</Text>
      </ScrollView>
    </View>
  );
}
