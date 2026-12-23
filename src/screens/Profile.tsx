import React from 'react';
import { Pressable, ScrollView, Text, TextInput, View } from 'react-native';
import { useRouter } from 'expo-router';
import { Check, PrimaryButton, ScreenHeader, GREEN, INK, LINE, MUTED } from '../ui';
import { fmtPhone, useAuth } from '../auth';
import { useMyOrders } from '../orders';

const Card = ({ children }: { children: React.ReactNode }) => (
  <View style={{ backgroundColor: '#fff', borderRadius: 18, borderWidth: 1, borderColor: LINE, padding: 16, gap: 4 }}>{children}</View>
);
const Row = ({ title, sub, onPress }: { title: string; sub?: string; onPress(): void }) => (
  <Pressable onPress={onPress} accessibilityRole="button" style={{ minHeight: 48, flexDirection: 'row', alignItems: 'center', gap: 10 }}>
    <View style={{ flex: 1 }}>
      <Text style={{ fontFamily: 'Inter_600SemiBold', fontSize: 15, color: INK }}>{title}</Text>
      {sub ? <Text numberOfLines={1} style={{ fontFamily: 'Inter_400Regular', fontSize: 12, color: MUTED, marginTop: 2 }}>{sub}</Text> : null}
    </View>
    <Text style={{ fontSize: 20, color: MUTED }}>›</Text>
  </Pressable>
);

export default function ProfileScreen() {
  const router = useRouter();
  const { account, profile, activeAddress, updateProfile, signOut } = useAuth();
  const orders = useMyOrders();
  const [editing, setEditing] = React.useState(false);
  const [name, setName] = React.useState(profile.name);
  const back = () => (router.canGoBack() ? router.back() : router.replace('/home'));
  const active = profile.refills.filter((r) => r.active).length;
  const contact = account?.phone ? fmtPhone(account.phone) : account?.email ?? '';
  return (
    <View style={{ flex: 1, backgroundColor: 'rgb(246,248,245)' }}>
      <ScreenHeader title="Profile" onBack={back} />
      <ScrollView contentContainerStyle={{ padding: 16, gap: 14, paddingBottom: 40 }}>
        <Card>
          <View style={{ flexDirection: 'row', alignItems: 'center', gap: 14 }}>
            <View style={{ width: 56, height: 56, borderRadius: 28, backgroundColor: GREEN, alignItems: 'center', justifyContent: 'center' }}>
              <Text style={{ fontFamily: 'BricolageGrotesque_800ExtraBold', fontSize: 24, color: '#fff' }}>{(profile.name[0] ?? '?').toUpperCase()}</Text>
            </View>
            <View style={{ flex: 1 }}>
              {editing ? (
                <TextInput value={name} onChangeText={setName} autoFocus accessibilityLabel="Your name" style={{ height: 40, borderBottomWidth: 1, borderColor: GREEN, fontFamily: 'Inter_700Bold', fontSize: 18, color: INK, outlineStyle: 'none' } as never} />
              ) : (
                <Text numberOfLines={1} style={{ fontFamily: 'BricolageGrotesque_700Bold', fontSize: 22, color: INK }}>{profile.name || 'Your name'}</Text>
              )}
              <Text style={{ fontFamily: 'Inter_400Regular', fontSize: 13, color: MUTED, marginTop: 2 }}>{contact}{account?.provider === 'google' ? ' · Google' : ''}</Text>
            </View>
            <Pressable onPress={() => { if (editing && name.trim().length > 1) updateProfile({ name: name.trim() }); setEditing(!editing); }} accessibilityRole="button" hitSlop={8}>
              <Text style={{ fontFamily: 'Inter_700Bold', fontSize: 13, color: 'rgb(216,95,38)' }}>{editing ? 'Save' : 'Edit'}</Text>
            </Pressable>
          </View>
        </Card>
        <Card>
          <Row title="Saved addresses" sub={activeAddress ? `${activeAddress.label}: ${activeAddress.line}` : 'None yet'} onPress={() => router.push('/addresses')} />
          <Row title="Your orders" sub={orders ? `${orders.length} so far` : undefined} onPress={() => router.push('/orders')} />
          <Row title="Monthly refills" sub={active ? `${active} active` : 'Set one up from a past order'} onPress={() => router.push('/refills')} />
        </Card>
        <Card>
          <Text style={{ fontFamily: 'BricolageGrotesque_700Bold', fontSize: 16, color: INK, marginBottom: 4 }}>Your data choices (DPDP 2023)</Text>
          {(['personalisation', 'analytics', 'updates'] as const).map((k) => (
            <View key={k} style={{ height: 44, flexDirection: 'row', alignItems: 'center', gap: 12 }}>
              <Check value={profile.consent[k]} onChange={(v) => updateProfile({ consent: { ...profile.consent, [k]: v } })} />
              <Text style={{ fontFamily: 'Inter_400Regular', fontSize: 15, color: INK, textTransform: 'capitalize' }}>{k}</Text>
            </View>
          ))}
        </Card>
        <PrimaryButton ghost label="Log out" onPress={async () => { await signOut(); router.replace('/login'); }} />
        <Text style={{ textAlign: 'center', fontFamily: 'Inter_400Regular', fontSize: 12, color: MUTED }}>MediShip v1 prototype</Text>
      </ScrollView>
    </View>
  );
}
