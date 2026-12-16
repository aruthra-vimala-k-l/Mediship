import { Stack } from 'expo-router';
import { StatusBar } from 'expo-status-bar';
import { useFonts } from 'expo-font';
import { Inter_400Regular, Inter_500Medium, Inter_600SemiBold, Inter_700Bold, Inter_800ExtraBold } from '@expo-google-fonts/inter';
import { BricolageGrotesque_700Bold, BricolageGrotesque_800ExtraBold } from '@expo-google-fonts/bricolage-grotesque';
import { Platform, View, useWindowDimensions } from 'react-native';
import { SafeAreaProvider, useSafeAreaInsets } from 'react-native-safe-area-context';
import { AppProvider } from '../state';

// Screens are designed on a 390pt-wide canvas. Every phone width (Galaxy S24 is ~360pt) scales that
// canvas to fit, so nothing overflows or leaves gaps; height stretches to fill the real screen.
const DESIGN_W = 390;
const MAX_W = 430;

function Frame({ children }: { children: React.ReactNode }) {
  const { width, height } = useWindowDimensions();
  const insets = useSafeAreaInsets();
  const frameW = Math.min(width, MAX_W);
  const scale = frameW / DESIGN_W;
  const frameH = height - (Platform.OS === 'web' ? 0 : insets.bottom);
  return (
    <View style={{ flex: 1, backgroundColor: Platform.OS === 'web' ? '#e9ede8' : '#0a1f14', alignItems: 'center' }}>
      <View style={{ width: frameW, height: frameH, overflow: 'hidden', backgroundColor: '#f6f8f5' }}>
        <View
          style={{
            width: DESIGN_W,
            height: frameH / scale,
            transform: [{ scale }],
            transformOrigin: 'top left',
          }}
        >
          {children}
        </View>
      </View>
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
