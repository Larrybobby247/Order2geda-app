import React, { useState } from 'react';
import { Text, View } from 'react-native';
import { router } from 'expo-router';
import { LinearGradient } from 'expo-linear-gradient';
import Animated, { FadeInDown } from 'react-native-reanimated';
import { SafeAreaView } from 'react-native-safe-area-context';
import { Button, Icon, IconName } from '@/components/ui';
import { colors, fonts } from '@/theme';
import { flags } from '@/lib/storage';
import { pendingRoute } from '@/lib/linking';
import { registerForPush, requestPermission } from '@/lib/notifications';
import * as H from '@/lib/haptics';

const BENEFITS: [IconName, string, string][] = [
  ['chatbubble-ellipses', 'New messages', 'Know when your moderator or room posts an update.'],
  ['card', 'Payments & shipping', 'Get told the moment your shipping fee is ready to pay.'],
  ['cube', 'Order tracking', 'Hear about every stage from the store to your door.'],
];

/** Shown once, after sign-in, with an explanation first. The system prompt only appears when the user taps the button. */
export default function NotificationsPrompt() {
  const [busy, setBusy] = useState(false);
  const go = async () => { await flags.set('push-asked', '1'); router.replace((pendingRoute.take() as any) || '/(tabs)/home'); };
  const enable = async () => {
    setBusy(true);
    try { const ok = await requestPermission(); if (ok) { await registerForPush({ force: true }); H.success(); } } finally { setBusy(false); await go(); }
  };
  return (
    <LinearGradient colors={[colors.deep, colors.dark]} style={{ flex: 1 }}>
      <SafeAreaView style={{ flex: 1, padding: 24, justifyContent: 'space-between' }}>
        <View style={{ flex: 1, justifyContent: 'center' }}>
          <Animated.View entering={FadeInDown} style={{ alignSelf: 'center', width: 104, height: 104, borderRadius: 34, backgroundColor: 'rgba(255,255,255,.1)', alignItems: 'center', justifyContent: 'center' }}><Icon name="notifications" size={52} color={colors.gold} /></Animated.View>
          <Animated.Text entering={FadeInDown.delay(100)} style={{ marginTop: 26, textAlign: 'center', fontFamily: fonts.black, fontSize: 27, color: '#fff' }}>Stay in the loop</Animated.Text>
          <Animated.Text entering={FadeInDown.delay(180)} style={{ marginTop: 10, textAlign: 'center', fontFamily: fonts.regular, fontSize: 15, color: 'rgba(209,250,229,.85)', lineHeight: 22 }}>Turn on notifications so Order2Geda can reach you when it matters. You can change this any time in Profile.</Animated.Text>
          <View style={{ marginTop: 28, gap: 14 }}>
            {BENEFITS.map(([ic, t, d], k) => (
              <Animated.View key={t} entering={FadeInDown.delay(260 + k * 90)} style={{ flexDirection: 'row', gap: 14, alignItems: 'center', backgroundColor: 'rgba(255,255,255,.08)', borderRadius: 18, padding: 14 }}>
                <View style={{ width: 42, height: 42, borderRadius: 14, backgroundColor: 'rgba(16,185,129,.3)', alignItems: 'center', justifyContent: 'center' }}><Icon name={ic} size={20} color={colors.brand200} /></View>
                <View style={{ flex: 1 }}><Text style={{ fontFamily: fonts.bold, color: '#fff', fontSize: 15 }}>{t}</Text><Text style={{ fontFamily: fonts.regular, color: 'rgba(209,250,229,.8)', fontSize: 13, marginTop: 2 }}>{d}</Text></View>
              </Animated.View>
            ))}
          </View>
        </View>
        <View style={{ gap: 10 }}>
          <Button title="Turn on notifications" icon="notifications" v="gold" busy={busy} onPress={enable} />
          <Button title="Maybe later" v="ghost" onPress={go} style={{ backgroundColor: 'rgba(255,255,255,.1)' }} />
        </View>
      </SafeAreaView>
    </LinearGradient>
  );
}
