import { Redirect } from 'expo-router';
import Screen from '../screens/Splash';

// One codebase, two apps on the same Supabase database:
//   EXPO_PUBLIC_VARIANT=customer (default) or EXPO_PUBLIC_VARIANT=pharmacy.
export default function Index() {
  if (process.env.EXPO_PUBLIC_VARIANT === 'pharmacy') return <Redirect href="/pharmacy" />;
  return <Screen />;
}
