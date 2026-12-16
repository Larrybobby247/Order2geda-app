import 'react-native-gesture-handler';
import React, { useEffect, useRef } from 'react';
import { View } from 'react-native';
import { Stack, router, useSegments, usePathname } from 'expo-router';
import * as SplashScreen from 'expo-splash-screen';
import { StatusBar } from 'expo-status-bar';
import { GestureHandlerRootView } from 'react-native-gesture-handler';
import { SafeAreaProvider } from 'react-native-safe-area-context';
import { PersistQueryClientProvider } from '@tanstack/react-query-persist-client';
import { useFonts, Inter_400Regular, Inter_500Medium, Inter_600SemiBold, Inter_700Bold, Inter_800ExtraBold } from '@expo-google-fonts/inter';
import { AuthProvider, useAuth } from '@/lib/auth';
import { queryClient, persistOptions } from '@/lib/queryClient';
import { RealtimeProvider } from '@/lib/realtime';
import { usePushRouting } from '@/lib/usePushRouting';
import { pendingRoute, sessionEnded } from '@/lib/linking';
import { permissionState } from '@/lib/notifications';
import { flags } from '@/lib/storage';
import { CONFIG_ERROR } from '@/config/env';
import { Empty, T } from '@/components/ui';
import { OfflineBanner } from '@/components/OfflineBanner';
import { colors } from '@/theme';
import { ThemeKeyed, ThemeProvider, useTheme } from '@/lib/theme';
import * as Device from 'expo-device';

SplashScreen.preventAutoHideAsync().catch(() => {});

const PUBLIC = new Set(['(onboarding)', '(auth)', 'invite', 'reset-password', 'verify-email', 'moderator-invite', 'legal', 'help']);

function SignedInEffects() { usePushRouting(); return null; }

function Gate() {
  const { status, onboarded, me } = useAuth(); const { resolved } = useTheme();
  const segments = useSegments(); const pathname = usePathname();
  const decided = useRef<string | null>(null);
  const seg0 = segments[0] as string | undefined;

  useEffect(() => {
    if (status === 'loading' || onboarded === null) return;
    if (status === 'out') {
      decided.current = null;
      if (!seg0 || PUBLIC.has(seg0)) { if (!seg0) router.replace(onboarded ? '/(auth)/login' : '/(onboarding)/welcome'); return; }
      if (!sessionEnded.v) pendingRoute.set(pathname); // came in through a deep link while logged out (not after an explicit logout)
      router.replace(onboarded ? '/(auth)/login' : '/(onboarding)/welcome');
      return;
    }
    // signed in: leave the auth/onboarding screens once, honouring a remembered deep link
    if (!seg0 || seg0 === '(auth)' || (seg0 === '(onboarding)' && segments[1] !== 'notifications')) {
      if (decided.current === me?._id) return; decided.current = me?._id || 'x';
      (async () => {
        const asked = await flags.get('push-asked');
        const perm = await permissionState().catch(() => 'granted');
        if (!asked && perm === 'undetermined' && Device.isDevice) return router.replace('/(onboarding)/notifications');
        const p = pendingRoute.take();
        router.replace((p as any) || '/(tabs)/home');
      })();
    }
  }, [status, onboarded, seg0, segments[1], me?._id]);

  const ready = status !== 'loading' && onboarded !== null;
  useEffect(() => { if (ready) SplashScreen.hideAsync().catch(() => {}); }, [ready]);

  return (
    <View style={{ flex: 1, backgroundColor: colors.bg }}>
      <StatusBar style={resolved === 'dark' ? 'light' : 'dark'} />
      <Stack screenOptions={{ headerShown: false, contentStyle: { backgroundColor: colors.bg }, animation: 'slide_from_right' }}>
        <Stack.Screen name="(tabs)" options={{ animation: 'fade' }} />
        <Stack.Screen name="room/create" options={{ presentation: 'modal', animation: 'slide_from_bottom' }} />
        <Stack.Screen name="payment/checkout" options={{ presentation: 'fullScreenModal', gestureEnabled: false }} />
      </Stack>
      {status === 'in' && <SignedInEffects />}
      <OfflineBanner />
    </View>
  );
}

function Providers({ children }: { children: React.ReactNode }) {
  const { status } = useAuth();
  return status === 'in' ? <RealtimeProvider>{children}</RealtimeProvider> : <>{children}</>;
}

export default function RootLayout() {
  const [loaded] = useFonts({ Inter_400Regular, Inter_500Medium, Inter_600SemiBold, Inter_700Bold, Inter_800ExtraBold });
  useEffect(() => { if (loaded && CONFIG_ERROR) SplashScreen.hideAsync().catch(() => {}); }, [loaded]);
  if (!loaded) return null;
  if (CONFIG_ERROR) return <View style={{ flex: 1, justifyContent: 'center', backgroundColor: colors.bg }}><Empty icon="construct-outline" text={`App configuration problem.\n${CONFIG_ERROR}`} /></View>;
  return (
    <ThemeProvider>
    <GestureHandlerRootView style={{ flex: 1 }}>
      <SafeAreaProvider>
        <PersistQueryClientProvider client={queryClient} persistOptions={persistOptions}>
          <AuthProvider><Providers><ThemeKeyed><Gate /></ThemeKeyed></Providers></AuthProvider>
        </PersistQueryClientProvider>
      </SafeAreaProvider>
    </GestureHandlerRootView>
    </ThemeProvider>
  );
}
