import { router } from 'expo-router';

/** Paystack's hosted checkout opens in an in-app WebView (app/payment/checkout.tsx). The result screen then asks the backend to verify the reference, exactly like the website's /app/payment/success page. */
export function startPaystack(authorizationUrl: string, reference?: string) {
  router.push({ pathname: '/payment/checkout', params: { url: authorizationUrl, reference: reference || '' } });
}
