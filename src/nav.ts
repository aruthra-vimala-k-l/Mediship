import { useRouter } from 'expo-router';

// Wireframe link targets -> app routes.
export const ROUTES: Record<string, string> = {
  'Main.dc.html': '/',
  'Login.dc.html': '/login',
  'SignUp.dc.html': '/signup',
  'OTP.dc.html': '/otp',
  'Verified.dc.html': '/verified',
  'Location.dc.html': '/location',
  'Home.dc.html': '/home',
  'Categories.dc.html': '/categories',
  'Cart.dc.html': '/cart',
  'Radar.dc.html': '/radar',
  'Match.dc.html': '/match',
  'Checkout.dc.html': '/checkout',
  'Collect.dc.html': '/collect',
  'Complete.dc.html': '/complete',
  'Refills.dc.html': '/refills',
  'PharmacyAlert.dc.html': '/pharmacy/alert',
  'PharmacyRequest.dc.html': '/pharmacy/request',
  'PharmacyConfirm.dc.html': '/pharmacy/confirm',
  'PharmacyHome.dc.html': '/pharmacy',
  'NoMatch.dc.html': '/nomatch',
  'RxRejected.dc.html': '/rx-rejected',
  'PayFailed.dc.html': '/pay-failed',
  'HoldExpired.dc.html': '/hold-expired',
};

export function useGo() {
  const router = useRouter();
  return (href: string) => {
    const to = ROUTES[href];
    if (to) router.push(to as never);
  };
}
