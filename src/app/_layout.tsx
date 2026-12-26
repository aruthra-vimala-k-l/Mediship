import { Redirect, Stack, useSegments } from 'expo-router';
import { StatusBar } from 'expo-status-bar';
import { useFonts } from 'expo-font';
import { Inter_400Regular, Inter_500Medium, Inter_600SemiBold, Inter_700Bold, Inter_800ExtraBold } from '@expo-google-fonts/inter';
import { BricolageGrotesque_700Bold, BricolageGrotesque_800ExtraBold } from '@expo-google-fonts/bricolage-grotesque';
import React from 'react';
import { Platform, Text, View, useWindowDimensions } from 'react-native';
import { SafeAreaProvider, useSafeAreaInsets } from 'react-native-safe-area-context';
import { AppProvider } from '../state';
import { AuthProvider, useAuth } from '../auth';
import { PharmacyProvider } from '../pharmacies';
import { DEMO, IS_PHARMACY_APP } from '../config';

// Screens are designed on a 390pt-wide canvas. Every phone width (Galaxy S24 is ~360pt) scales that
// canvas to fit, so nothing overflows or leaves gaps; height stretches to fill the real screen.
const DESIGN_W = 390;
const MAX_W = 430;

const IS_PHARMACY = IS_PHARMACY_APP;

// Desktop web: show the phone-sized app in a centred frame next to a short brand panel.
function DesktopPanel() {
  return (
    <View style={{ flex: 1, maxWidth: 420, justifyContent: 'center', paddingRight: 48 }}>
      <Text style={{ fontFamily: 'BricolageGrotesque_800ExtraBold', fontSize: 44, color: '#143825', letterSpacing: -1 }}>Sortit</Text>
      <Text style={{ fontFamily: 'Inter_600SemiBold', fontSize: 20, color: '#e0763a', marginTop: 8 }}>
        {IS_PHARMACY ? 'Pharmacy app' : 'Ask every pharmacy near you at once.'}
      </Text>
      <Text style={{ fontFamily: 'Inter_400Regular', fontSize: 15, lineHeight: 22, color: '#55615a', marginTop: 14 }}>
        {IS_PHARMACY
          ? 'See live requests from people nearby and say "I have it" in one tap. You stay the seller: you check, bill at MRP and hand over.'
          : 'The first licensed pharmacy that has your medicine says yes. Sortit only connects you; the pharmacy sells.'}
      </Text>
      <Text style={{ fontFamily: 'Inter_500Medium', fontSize: 12, color: '#8a948d', marginTop: 24 }}>
        {DEMO ? 'Demo mode: pretend payments and simulated pharmacies. ' : 'Payments run in test mode until go-live. '}Over-the-counter and prescription items are checked by the pharmacy.
      </Text>
    </View>
  );
}

function Frame({ children }: { children: React.ReactNode }) {
  const insets = useSafeAreaInsets();
  const { width: winW } = useWindowDimensions();
  const desktop = Platform.OS === 'web' && winW >= 900;
  const [box, setBox] = React.useState<{ w: number; h: number } | null>(null);
  // Measure the real usable area instead of trusting window size: on Samsung (gesture or 3-button bar)
  // the window can extend under the system navigation bar, so we pad the bottom by its inset.
  const frameW = box ? Math.min(box.w, MAX_W) : 0;
  const scale = frameW / DESIGN_W;
  return (
    <View
      onLayout={(e) => setBox({ w: e.nativeEvent.layout.width, h: e.nativeEvent.layout.height })}
      style={{ flex: 1, backgroundColor: Platform.OS === 'web' ? '#e9ede8' : '#f6f8f5', alignItems: 'center', flexDirection: desktop ? 'row' : 'column', justifyContent: desktop ? 'center' : 'flex-start', paddingVertical: desktop ? 24 : 0, paddingBottom: Platform.OS === 'web' ? 0 : Math.max(insets.bottom, 0) }}
    >
      {desktop ? <DesktopPanel /> : null}
      {box ? (
        <View style={{ width: frameW, ...(desktop ? {} : { flex: 1 }), overflow: 'hidden', backgroundColor: '#f6f8f5', ...(desktop ? { height: Math.min(box.h - 48, 860), borderRadius: 32, borderWidth: 6, borderColor: '#143825' } : {}) }}>
          <Inner frameH={desktop ? Math.min(box.h - 48, 860) - 12 : box.h - (Platform.OS === 'web' ? 0 : Math.max(insets.bottom, 0))} scale={scale}>{children}</Inner>
        </View>
      ) : null}
    </View>
  );
}

function Inner({ frameH, scale, children }: { frameH: number; scale: number; children: React.ReactNode }) {
  return (
    <View style={{ width: DESIGN_W, height: frameH / scale, transform: [{ scale }], transformOrigin: 'top left' }}>
      {children}
    </View>
  );
}

// Customer app: everything except the welcome, login, sign-up and OTP screens needs an account.
const PUBLIC = new Set(['', 'login', 'signup', 'otp', 'admin']);
function Guard({ children }: { children: React.ReactNode }) {
  const { ready, account } = useAuth();
  const seg = useSegments();
  if (IS_PHARMACY) return <>{children}</>;
  if (!ready) return null;
  if (!account && !PUBLIC.has(seg[0] ?? '')) return <Redirect href="/login" />;
  return <>{children}</>;
}

export default function RootLayout() {
  const [loaded] = useFonts({
    Inter_400Regular, Inter_500Medium, Inter_600SemiBold, Inter_700Bold, Inter_800ExtraBold,
    BricolageGrotesque_700Bold, BricolageGrotesque_800ExtraBold,
  });
  if (!loaded) return null;
  return (
    <SafeAreaProvider>
      <Frame>
        <StatusBar style="light" />
        <AuthProvider>
          <PharmacyProvider>
            <AppProvider>
              <Guard>
                <Stack screenOptions={{ headerShown: false, animation: 'slide_from_right' }} />
              </Guard>
            </AppProvider>
          </PharmacyProvider>
        </AuthProvider>
      </Frame>
    </SafeAreaProvider>
  );
}
