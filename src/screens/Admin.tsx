// Approval queue for pharmacy applications. Only people in mediship_admins can load it (enforced by the database, not by this screen).
import React, { useCallback, useEffect, useState } from 'react';
import { Image, Pressable, ScrollView, Text, TextInput, View } from 'react-native';
import { useRouter } from 'expo-router';
import { INK, LINE, MUTED, ScreenHeader } from '../ui';
import { PharmacyRec, PharmacyStatus, registry } from '../pharmacies';

const TABS: PharmacyStatus[] = ['pending', 'approved', 'rejected', 'suspended'];

function Card({ r, onDone }: { r: PharmacyRec; onDone(): void }) {
  const [doc, setDoc] = useState<string | undefined>();
  const [reason, setReason] = useState('');
  const [err, setErr] = useState('');
  const act = async (s: PharmacyStatus) => { setErr(''); const e = await registry.review(r.id, s, reason); if (e) setErr(e); else onDone(); };
  const btn = (label: string, s: PharmacyStatus, bg: string) => (
    <Pressable onPress={() => act(s)} accessibilityRole="button" accessibilityLabel={`${label} ${r.name}`} style={{ flex: 1, height: 42, borderRadius: 10, backgroundColor: bg, alignItems: 'center', justifyContent: 'center' }}>
      <Text style={{ fontFamily: 'Inter_700Bold', fontSize: 13, color: '#fff' }}>{label}</Text>
    </Pressable>
  );
  return (
    <View style={{ padding: 14, borderRadius: 14, borderWidth: 1, borderColor: LINE, backgroundColor: '#fff', gap: 6 }} accessibilityLabel={`Application ${r.name}`}>
      <Text style={{ fontFamily: 'Inter_700Bold', fontSize: 16, color: INK }}>{r.name}{r.simulated ? '  (simulator)' : ''}</Text>
      <Text style={{ fontFamily: 'Inter_400Regular', fontSize: 13, color: MUTED }}>{`${r.address}, ${r.city} ${r.pincode}`}</Text>
      <Text style={{ fontFamily: 'Inter_400Regular', fontSize: 13, color: INK }}>{`Licence ${r.licenceNo} (${r.licenceState}), valid until ${r.licenceValidUntil}`}</Text>
      <Text style={{ fontFamily: 'Inter_400Regular', fontSize: 13, color: INK }}>{`Pharmacist ${r.pharmacistName} (${r.pharmacistRegNo})  ·  Owner ${r.ownerName}  ·  ${r.phone}`}</Text>
      <Text style={{ fontFamily: 'Inter_400Regular', fontSize: 12, color: MUTED }}>{r.lat != null ? `Location ${r.lat.toFixed(4)}, ${r.lng!.toFixed(4)}` : 'No location'}</Text>
      {r.rejectReason ? <Text style={{ fontFamily: 'Inter_400Regular', fontSize: 12, color: 'rgb(160,40,20)' }}>{`Reason: ${r.rejectReason}`}</Text> : null}
      {r.licenceDocPath ? (doc ? <Image source={{ uri: doc }} resizeMode="contain" accessibilityLabel="Licence document" style={{ width: '100%', height: 220, backgroundColor: 'rgb(246,248,245)', borderRadius: 8 }} />
        : <Pressable onPress={async () => setDoc(await registry.docUrl(r.licenceDocPath!))} accessibilityRole="button"><Text style={{ fontFamily: 'Inter_600SemiBold', fontSize: 13, color: 'rgb(20,56,37)', textDecorationLine: 'underline' }}>View licence document</Text></Pressable>)
        : <Text style={{ fontFamily: 'Inter_600SemiBold', fontSize: 12, color: 'rgb(160,40,20)' }}>No licence document uploaded</Text>}
      <TextInput value={reason} onChangeText={setReason} placeholder="Reason (needed to reject or suspend)" accessibilityLabel="Reason" placeholderTextColor="rgb(138,148,141)"
        style={{ height: 40, borderRadius: 8, borderWidth: 1, borderColor: LINE, paddingHorizontal: 10, fontFamily: 'Inter_400Regular', fontSize: 13, color: INK }} />
      {err ? <Text accessibilityRole="alert" style={{ fontFamily: 'Inter_600SemiBold', fontSize: 12, color: 'rgb(160,40,20)' }}>{err}</Text> : null}
      <View style={{ flexDirection: 'row', gap: 8 }}>
        {r.status !== 'approved' && btn('Approve', 'approved', 'rgb(20,56,37)')}
        {r.status !== 'rejected' && r.status !== 'suspended' && btn('Reject', 'rejected', 'rgb(160,40,20)')}
        {r.status === 'approved' && btn('Suspend', 'suspended', 'rgb(160,40,20)')}
      </View>
    </View>
  );
}

export default function AdminScreen() {
  const router = useRouter();
  const [ok, setOk] = useState<boolean | undefined>();
  const [tab, setTab] = useState<PharmacyStatus>('pending');
  const [list, setList] = useState<PharmacyRec[]>([]);
  const load = useCallback(async () => { setList(await registry.list()); }, []);
  useEffect(() => { registry.isAdmin().then((a) => { setOk(a); if (a) void load(); }); }, [load]);
  useEffect(() => { if (!ok) return; const t = setInterval(() => { void load(); }, 5000); return () => clearInterval(t); }, [ok, load]);
  if (ok === undefined) return null;
  if (!ok) return (<View style={{ flex: 1, padding: 24, justifyContent: 'center' }}><Text style={{ fontFamily: 'BricolageGrotesque_700Bold', fontSize: 22, color: INK }}>Admins only</Text><Text style={{ fontFamily: 'Inter_400Regular', fontSize: 14, color: MUTED, marginTop: 8 }}>This account is not on the Sortit admin list.</Text></View>);
  const shown = list.filter((r) => r.status === tab);
  return (
    <View style={{ flex: 1, backgroundColor: 'rgb(246,248,245)' }}>
      <ScreenHeader title="Pharmacy approvals" sub={`${list.filter((r) => r.status === 'pending').length} waiting`} onBack={() => router.back()} />
      <View style={{ flexDirection: 'row', gap: 8, padding: 14 }}>
        {TABS.map((t) => (
          <Pressable key={t} onPress={() => { setTab(t); void load(); }} accessibilityRole="tab" accessibilityState={{ selected: tab === t }} style={{ paddingHorizontal: 12, height: 36, borderRadius: 18, alignItems: 'center', justifyContent: 'center', backgroundColor: tab === t ? 'rgb(20,56,37)' : '#fff', borderWidth: 1, borderColor: LINE }}>
            <Text style={{ fontFamily: 'Inter_600SemiBold', fontSize: 13, color: tab === t ? '#fff' : INK }}>{`${t[0].toUpperCase() + t.slice(1)} (${list.filter((r) => r.status === t).length})`}</Text>
          </Pressable>
        ))}
      </View>
      <ScrollView contentContainerStyle={{ padding: 14, paddingTop: 0, gap: 12, paddingBottom: 40 }}>
        {shown.length === 0 ? <Text style={{ fontFamily: 'Inter_400Regular', fontSize: 14, color: MUTED, padding: 12 }}>Nothing here.</Text> : shown.map((r) => <Card key={r.id} r={r} onDone={load} />)}
      </ScrollView>
    </View>
  );
}
