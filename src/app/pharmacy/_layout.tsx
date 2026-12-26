import { Redirect, Stack, useSegments } from 'expo-router';
import { useAuth } from '../../auth';
import { GATE, isLive, usePharmacy } from '../../pharmacies';

// Only an approved pharmacy gets past this point. Everyone else is sent to register or to wait.
const OPEN = new Set(['register', 'status']);
export default function PharmacyLayout() {
  const { ready, account } = useAuth();
  const { loading, pharmacy } = usePharmacy();
  const seg = useSegments();
  const here = (seg as string[])[1] ?? '';
  if (GATE) {
    if (!ready || (account && loading)) return null;
    if (!account) return <Redirect href="/login" />;
    if (!OPEN.has(here) && !isLive(pharmacy)) return <Redirect href={pharmacy ? '/pharmacy/status' : '/pharmacy/register'} />;
  }
  return <Stack screenOptions={{ headerShown: false, animation: 'slide_from_right' }} />;
}
