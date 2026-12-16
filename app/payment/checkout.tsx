import React, { useRef, useState } from 'react';
import { ActivityIndicator, Alert, Pressable, View } from 'react-native';
import { router, useLocalSearchParams } from 'expo-router';
import { WebView } from 'react-native-webview';
import { SafeAreaView } from 'react-native-safe-area-context';
import { Icon, T } from '@/components/ui';
import { WEB_URL } from '@/config/env';
import { colors } from '@/theme';

/** Paystack hosted checkout. Paystack redirects to {WEB_URL}/app/payment/success?reference=… when the customer finishes; we catch that redirect, never load it, and hand the reference to the verify screen. */
export default function Checkout() {
  const { url, reference } = useLocalSearchParams<{ url: string; reference?: string }>();
  const [loading, setLoading] = useState(true); const done = useRef(false);
  const finish = (ref?: string | null) => { if (done.current) return; done.current = true; router.replace({ pathname: '/payment/result', params: { reference: ref || reference || '' } }); };
  const check = (u: string) => {
    if (u.startsWith(`${WEB_URL}/app/payment/success`) || u.includes('/payment/success?')) { const m = u.match(/[?&](?:reference|trxref)=([^&#]+)/); finish(m ? decodeURIComponent(m[1]) : null); return false; }
    return true;
  };
  const close = () => Alert.alert('Leave payment?', 'If you already paid, we will confirm it for you. Otherwise nothing is charged.', [{ text: 'Stay', style: 'cancel' }, { text: 'Leave', onPress: () => (reference ? finish(reference) : router.back()) }]);
  return (
    <SafeAreaView style={{ flex: 1, backgroundColor: colors.card }}>
      <View style={{ flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between', paddingHorizontal: 14, height: 48, borderBottomWidth: 1, borderColor: colors.hair }}>
        <View style={{ flexDirection: 'row', alignItems: 'center', gap: 6 }}><Icon name="lock-closed" size={15} color={colors.brand700} /><T v="label">Secure checkout · Paystack</T></View>
        <Pressable onPress={close} hitSlop={12} accessibilityLabel="Close checkout"><Icon name="close" size={24} /></Pressable>
      </View>
      {url ? <WebView source={{ uri: String(url) }} onShouldStartLoadWithRequest={(r) => check(r.url)} onNavigationStateChange={(s) => { check(s.url); }} onLoadEnd={() => setLoading(false)} javaScriptEnabled domStorageEnabled startInLoadingState sharedCookiesEnabled originWhitelist={['https://*']} setSupportMultipleWindows={false} />
        : <View style={{ flex: 1, alignItems: 'center', justifyContent: 'center' }}><T>Missing payment link.</T></View>}
      {loading && <View pointerEvents="none" style={{ position: 'absolute', top: 120, left: 0, right: 0, alignItems: 'center' }}><ActivityIndicator color={colors.brand} /></View>}
    </SafeAreaView>
  );
}
