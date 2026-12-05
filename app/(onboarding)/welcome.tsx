import React from 'react';
import { Text, View } from 'react-native';
import { router } from 'expo-router';
import { LinearGradient } from 'expo-linear-gradient';
import Animated, { FadeInDown, FadeInUp, useAnimatedStyle, useSharedValue, withRepeat, withTiming, Easing } from 'react-native-reanimated';
import { SafeAreaView } from 'react-native-safe-area-context';
import { Button, Icon } from '@/components/ui';
import { colors, fonts } from '@/theme';
import { useAuth } from '@/lib/auth';

export function Logo({ size = 84 }: { size?: number }) {
  const y = useSharedValue(0);
  React.useEffect(() => { y.value = withRepeat(withTiming(-8, { duration: 1800, easing: Easing.inOut(Easing.quad) }), -1, true); }, []);
  const a = useAnimatedStyle(() => ({ transform: [{ translateY: y.value }] }));
  return (
    <Animated.View style={a}>
      <LinearGradient colors={[colors.brand, colors.dark]} start={{ x: 0, y: 0 }} end={{ x: 1, y: 1 }} style={{ width: size, height: size, borderRadius: size * 0.3, alignItems: 'center', justifyContent: 'center', shadowColor: colors.brand, shadowOpacity: 0.6, shadowRadius: 24, shadowOffset: { width: 0, height: 12 }, elevation: 12 }}>
        <Text style={{ color: '#fff', fontFamily: fonts.black, fontSize: size * 0.36 }}>O2</Text>
      </LinearGradient>
    </Animated.View>
  );
}

export default function Welcome() {
  const { finishOnboarding } = useAuth();
  return (
    <LinearGradient colors={[colors.deep, colors.dark, '#065F46']} style={{ flex: 1 }}>
      <View style={{ position: 'absolute', top: -80, right: -80, width: 260, height: 260, borderRadius: 130, backgroundColor: 'rgba(16,185,129,.35)' }} />
      <View style={{ position: 'absolute', bottom: 120, left: -90, width: 220, height: 220, borderRadius: 110, backgroundColor: 'rgba(251,191,36,.16)' }} />
      <SafeAreaView style={{ flex: 1, padding: 24, justifyContent: 'space-between' }}>
        <View style={{ flex: 1, alignItems: 'center', justifyContent: 'center' }}>
          <Animated.View entering={FadeInDown.duration(600)}><Logo size={96} /></Animated.View>
          <Animated.Text entering={FadeInDown.delay(150).duration(600)} style={{ marginTop: 28, fontFamily: fonts.black, fontSize: 34, color: '#fff', letterSpacing: -1 }}>Order<Text style={{ color: colors.gold }}>2</Text>Geda</Animated.Text>
          <Animated.Text entering={FadeInDown.delay(300).duration(600)} style={{ marginTop: 14, fontFamily: fonts.bold, fontSize: 24, color: '#fff', textAlign: 'center', lineHeight: 30 }}>Shop together.{'\n'}<Text style={{ color: colors.brand400 }}>Spend smarter.</Text></Animated.Text>
          <Animated.Text entering={FadeInDown.delay(450).duration(600)} style={{ marginTop: 14, fontFamily: fonts.regular, fontSize: 15, color: 'rgba(209,250,229,.85)', textAlign: 'center', lineHeight: 22, maxWidth: 300 }}>Group buying for Nigerians: pool orders from Temu, Shein, AliExpress and more, or split subscriptions with friends.</Animated.Text>
        </View>
        <Animated.View entering={FadeInUp.delay(600).duration(500)} style={{ gap: 12 }}>
          <Button title="Get started" icon="arrow-forward" v="gold" onPress={() => router.push('/(onboarding)/slides')} />
          <Button title="I already have an account" v="ghost" style={{ backgroundColor: 'rgba(255,255,255,.12)' }} onPress={async () => { await finishOnboarding(); router.replace('/(auth)/login'); }} />
        </Animated.View>
      </SafeAreaView>
    </LinearGradient>
  );
}
