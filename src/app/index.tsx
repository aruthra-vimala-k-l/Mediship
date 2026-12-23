import { Redirect } from 'expo-router';
import Screen from '../screens/Splash';
import { nextRoute, useAuth } from '../auth';

// One codebase, two apps on the same Supabase database:
//   EXPO_PUBLIC_VARIANT=customer (default) or EXPO_PUBLIC_VARIANT=pharmacy.
export default function Index() {
  const { ready, account, profile } = useAuth();
  if (process.env.EXPO_PUBLIC_VARIANT === 'pharmacy') return <Redirect href="/pharmacy" />;
  if (!ready) return null;
  // Already signed in: skip the welcome screen, like any delivery app.
  if (account) return <Redirect href={nextRoute(profile) === '/verified' ? '/location' : (nextRoute(profile) as never)} />;
  return <Screen />;
}
