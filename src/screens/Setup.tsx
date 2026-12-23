import React from 'react';
import { Text, TextInput, View } from 'react-native';
import { useRouter } from 'expo-router';
import { PrimaryButton, ScreenHeader, INK, LINE, MUTED } from '../ui';
import { nextRoute, useAuth, validEmail } from '../auth';

// First sign-in with no name on file (login without sign-up, or Google): ask once, like any delivery app.
export default function SetupScreen() {
  const router = useRouter();
  const { profile, updateProfile, account } = useAuth();
  const [name, setName] = React.useState(profile.name);
  const [email, setEmail] = React.useState(profile.email ?? '');
  const [err, setErr] = React.useState('');
  const go = () => {
    if (name.trim().length < 2) return setErr('Tell us your name.');
    if (email.trim() && !validEmail(email)) return setErr('That email does not look right.');
    updateProfile({ name: name.trim(), email: email.trim() || undefined });
    router.replace(nextRoute({ ...profile, name: name.trim() }) as never);
  };
  const field = { height: 50, borderRadius: 10, borderWidth: 1, borderColor: LINE, backgroundColor: '#fff', paddingHorizontal: 14, fontFamily: 'Inter_400Regular', fontSize: 15, color: INK, outlineStyle: 'none' } as never;
  return (
    <View style={{ flex: 1, backgroundColor: 'rgb(246,248,245)' }}>
      <ScreenHeader title="Almost there" sub="Tell us who is ordering" />
      <View style={{ flex: 1, padding: 20, gap: 14 }}>
        <Text style={{ fontFamily: 'BricolageGrotesque_700Bold', fontSize: 24, color: INK, letterSpacing: -0.5 }}>What should we call you?</Text>
        <Text style={{ fontFamily: 'Inter_400Regular', fontSize: 14, color: MUTED, lineHeight: 20 }}>
          Pharmacies see your first name on a request so they can greet you at the counter.
        </Text>
        <TextInput value={name} onChangeText={(t) => { setName(t); setErr(''); }} placeholder="Your name" placeholderTextColor="#8a948d" accessibilityLabel="Your name" style={field} />
        <TextInput value={email} onChangeText={(t) => { setEmail(t); setErr(''); }} autoCapitalize="none" keyboardType="email-address" placeholder={account?.email ? account.email : 'Email (optional)'} placeholderTextColor="#8a948d" accessibilityLabel="Email" style={field} />
        {!!err && <Text style={{ color: 'rgb(180,40,30)', fontFamily: 'Inter_500Medium', fontSize: 13 }}>{err}</Text>}
        <View style={{ flex: 1 }} />
        <PrimaryButton label="Continue" onPress={go} />
      </View>
    </View>
  );
}
