import { Stack } from 'expo-router';
import { StatusBar } from 'expo-status-bar';
import { useFonts } from 'expo-font';
import { Inter_400Regular, Inter_500Medium, Inter_600SemiBold, Inter_700Bold, Inter_800ExtraBold } from '@expo-google-fonts/inter';
import { BricolageGrotesque_700Bold, BricolageGrotesque_800ExtraBold } from '@expo-google-fonts/bricolage-grotesque';
import React from 'react';
import { Platform, View } from 'react-native';
import { SafeAreaProvider, useSafeAreaInsets } from 'react-native-safe-area-context';
import { AppProvider } from '../state';

// Screens are designed on a 390pt-wide canvas. Every phone width (Galaxy S24 is ~360pt) scales that
// canvas to fit, so nothing overflows or leaves gaps; height stretches to fill the real screen.
const DESIGN_W = 390;
const MAX_W = 430;

function Frame({ children }: { children: React.ReactNode }) {
  const insets = useSafeAreaInsets();
  const [box, setBox] = React.useState<{ w: number; h: number } | null>(null);
  // Measure the real usable area instead of trusting window size: on Samsung (gesture or 3-button bar)
  // the window can extend under the system navigation bar, so we pad the bottom by its inset.
  const frameW = box ? Math.min(box.w, MAX_W) : 0;
  const scale = frameW / DESIGN_W;
  return (
    <View
      onLayout={(e) => setBox({ w: e.nativeEvent.layout.width, h: e.nativeEvent.layout.height })}
      style={{ flex: 1, backgroundColor: Platform.OS === 'web' ? '#e9ede8' : '#f6f8f5', alignItems: 'center', paddingBottom: Platform.OS === 'web' ? 0 : Math.max(insets.bottom, 0) }}
    >
      {box ? (
        <View style={{ width: frameW, flex: 1, overflow: 'hidden', backgroundColor: '#f6f8f5' }}>
          <Inner frameH={box.h - (Platform.OS === 'web' ? 0 : Math.max(insets.bottom, 0))} scale={scale}>{children}</Inner>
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
        <AppProvider>
          <Stack screenOptions={{ headerShown: false, animation: 'slide_from_right' }} />
        </AppProvider>
      </Frame>
    </SafeAreaProvider>
  );
}
