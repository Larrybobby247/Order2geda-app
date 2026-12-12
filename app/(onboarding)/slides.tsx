import React, { useRef, useState } from 'react';
import { FlatList, Pressable, Text, View, useWindowDimensions } from 'react-native';
import { router } from 'expo-router';
import { LinearGradient } from 'expo-linear-gradient';
import Animated, { FadeInDown, interpolate, useAnimatedScrollHandler, useAnimatedStyle, useSharedValue, Extrapolation, useSharedValue as useSV } from 'react-native-reanimated';
import { SafeAreaView } from 'react-native-safe-area-context';
import { Button, Icon, IconName, ProgressBar } from '@/components/ui';
import { colors, fonts } from '@/theme';
import { useAuth } from '@/lib/auth';
import * as H from '@/lib/haptics';

const SLIDES: { icon: IconName; accent: string; title: string; text: string; chips: [IconName, string][] }[] = [
  { icon: 'people', accent: colors.brand, title: 'Join a room, hit the minimum', text: 'Stores have minimum orders. Rooms let you combine your cart with other shoppers so nobody has to pad their order.', chips: [['bag-handle', '₦5,000 item added'], ['hand-left', 'Chidi joined']] },
  { icon: 'card', accent: colors.gold, title: 'Add items, pay when ready', text: 'Building your list is free. Pay securely with Paystack once it is ready: product price plus a clear 10% service fee.', chips: [['lock-closed', 'Secured by Paystack'], ['checkmark-circle', 'No hidden charges']] },
  { icon: 'chatbubbles', accent: colors.brand400, title: 'Chat live with your group', text: 'Every room has a real-time chat with your moderator and fellow shoppers, plus push alerts so you never miss an update.', chips: [['notifications', 'Live updates'], ['image', 'Share photos']] },
  { icon: 'cube', accent: colors.amber, title: 'Track it to your door', text: 'Follow your group order from the store to Nigeria, pay your shipping fee when it is ready, and get it delivered.', chips: [['airplane', 'In transit'], ['home', 'Out for delivery']] },
];

function Slide({ item, index, x, w }: { item: (typeof SLIDES)[number]; index: number; x: any; w: number }) {
  const a = useAnimatedStyle(() => ({
    transform: [{ scale: interpolate(x.value, [(index - 1) * w, index * w, (index + 1) * w], [0.78, 1, 0.78], Extrapolation.CLAMP) }, { translateX: interpolate(x.value, [(index - 1) * w, index * w, (index + 1) * w], [60, 0, -60], Extrapolation.CLAMP) }],
    opacity: interpolate(x.value, [(index - 1) * w, index * w, (index + 1) * w], [0.2, 1, 0.2], Extrapolation.CLAMP),
  }));
  return (
    <View style={{ width: w, paddingHorizontal: 28, alignItems: 'center', justifyContent: 'center' }}>
      <Animated.View style={[{ alignItems: 'center' }, a]}>
        <View style={{ width: 230, height: 230, alignItems: 'center', justifyContent: 'center' }}>
          <View style={{ position: 'absolute', width: 230, height: 230, borderRadius: 115, backgroundColor: 'rgba(255,255,255,.08)' }} />
          <View style={{ position: 'absolute', width: 170, height: 170, borderRadius: 85, backgroundColor: 'rgba(255,255,255,.1)' }} />
          <LinearGradient colors={[item.accent, colors.dark]} style={{ width: 118, height: 118, borderRadius: 36, alignItems: 'center', justifyContent: 'center' }}><Icon name={item.icon} size={56} color="#fff" /></LinearGradient>
          <View style={{ position: 'absolute', top: 14, right: -6, backgroundColor: '#fff', borderRadius: 14, paddingHorizontal: 10, paddingVertical: 7, flexDirection: 'row', gap: 6, alignItems: 'center' }}><Icon name={item.chips[0][0]} size={14} color={colors.brand700} /><Text style={{ fontFamily: fonts.semi, fontSize: 11, color: colors.deep }}>{item.chips[0][1]}</Text></View>
          <View style={{ position: 'absolute', bottom: 18, left: -10, backgroundColor: colors.deep, borderRadius: 14, paddingHorizontal: 10, paddingVertical: 7, flexDirection: 'row', gap: 6, alignItems: 'center', borderWidth: 1, borderColor: 'rgba(255,255,255,.2)' }}><Icon name={item.chips[1][0]} size={14} color={colors.gold} /><Text style={{ fontFamily: fonts.semi, fontSize: 11, color: '#fff' }}>{item.chips[1][1]}</Text></View>
        </View>
        <Text style={{ marginTop: 34, fontFamily: fonts.black, fontSize: 27, color: '#fff', textAlign: 'center', letterSpacing: -0.6, lineHeight: 33 }}>{item.title}</Text>
        <Text style={{ marginTop: 14, fontFamily: fonts.regular, fontSize: 15.5, color: 'rgba(209,250,229,.88)', textAlign: 'center', lineHeight: 23 }}>{item.text}</Text>
      </Animated.View>
    </View>
  );
}

export default function Slides() {
  const { width } = useWindowDimensions(); const { finishOnboarding } = useAuth();
  const ref = useRef<FlatList>(null); const [i, setI] = useState(0); const x = useSharedValue(0);
  const onScroll = useAnimatedScrollHandler((e) => { x.value = e.contentOffset.x; });
  const last = i === SLIDES.length - 1;
  const done = async (to: '/(auth)/register' | '/(auth)/login') => { H.press(); await finishOnboarding(); router.replace(to); };
  const next = () => { H.tap(); if (last) return done('/(auth)/register'); ref.current?.scrollToIndex({ index: i + 1, animated: true }); };
  return (
    <LinearGradient colors={[colors.deep, colors.dark, '#065F46']} style={{ flex: 1 }}>
      <SafeAreaView style={{ flex: 1 }}>
        <View style={{ flexDirection: 'row', justifyContent: 'space-between', alignItems: 'center', paddingHorizontal: 24, paddingTop: 8 }}>
          <Text style={{ fontFamily: fonts.black, fontSize: 18, lineHeight: 23, color: '#fff' }}>Order<Text style={{ color: colors.gold }}>2</Text>Geda</Text>
          {!last && <Pressable onPress={() => done('/(auth)/register')} hitSlop={12} accessibilityRole="button" accessibilityLabel="Skip introduction"><Text style={{ fontFamily: fonts.semi, color: colors.brand200, fontSize: 15 }}>Skip</Text></Pressable>}
        </View>
        <Animated.FlatList ref={ref as any} data={SLIDES} keyExtractor={(s) => s.title} horizontal pagingEnabled showsHorizontalScrollIndicator={false} onScroll={onScroll} scrollEventThrottle={16}
          onMomentumScrollEnd={(e) => setI(Math.round(e.nativeEvent.contentOffset.x / width))} getItemLayout={(_, k) => ({ length: width, offset: width * k, index: k })}
          renderItem={({ item, index }) => <Slide item={item} index={index} x={x} w={width} />} style={{ flex: 1 }} />
        <View style={{ paddingHorizontal: 24, paddingBottom: 16, gap: 18 }}>
          <View style={{ flexDirection: 'row', gap: 6, justifyContent: 'center' }} accessibilityLabel={`Step ${i + 1} of ${SLIDES.length}`}>{SLIDES.map((_, k) => <View key={k} style={{ height: 7, width: k === i ? 26 : 7, borderRadius: 4, backgroundColor: k === i ? colors.gold : 'rgba(255,255,255,.3)' }} />)}</View>
          <Button title={last ? 'Create my account' : 'Continue'} icon={last ? 'sparkles' : 'arrow-forward'} v="gold" onPress={next} />
          {last ? <Pressable onPress={() => done('/(auth)/login')} style={{ alignItems: 'center' }}><Text style={{ fontFamily: fonts.semi, color: colors.brand200 }}>I already have an account</Text></Pressable> : <View style={{ height: 20 }} />}
        </View>
      </SafeAreaView>
    </LinearGradient>
  );
}
