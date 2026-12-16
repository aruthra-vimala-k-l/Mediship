import { Stack } from 'expo-router';
import { StatusBar } from 'expo-status-bar';
import { useFonts } from 'expo-font';
import { Inter_400Regular, Inter_500Medium, Inter_600SemiBold, Inter_700Bold, Inter_800ExtraBold } from '@expo-google-fonts/inter';
import { BricolageGrotesque_700Bold, BricolageGrotesque_800ExtraBold } from '@expo-google-fonts/bricolage-grotesque';
import { Platform, View } from 'react-native';
import { AppProvider } from '../state';

export default function RootLayout() {
  const [loaded] = useFonts({
    Inter_400Regular, Inter_500Medium, Inter_600SemiBold, Inter_700Bold, Inter_800ExtraBold,
    BricolageGrotesque_700Bold, BricolageGrotesque_800ExtraBold,
  });
  if (!loaded) return null;
  return (
    <View style={{ flex: 1, backgroundColor: Platform.OS === 'web' ? '#e9ede8' : '#f6f8f5', alignItems: 'center' }}>
      {/* Web preview keeps the phone-sized layout until the desktop design lands. */}
      <View style={{ flex: 1, width: '100%', maxWidth: Platform.OS === 'web' ? 430 : undefined }}>
        <StatusBar style="light" />
        <AppProvider>
          <Stack screenOptions={{ headerShown: false, animation: 'slide_from_right' }} />
        </AppProvider>
      </View>
    </View>
  );
}
