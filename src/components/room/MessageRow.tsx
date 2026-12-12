import React, { memo } from 'react';
import { Image, Pressable, Text, View } from 'react-native';
import { Gesture, GestureDetector } from 'react-native-gesture-handler';
import Animated, { Extrapolation, interpolate, runOnJS, useAnimatedStyle, useSharedValue, withSpring } from 'react-native-reanimated';
import * as H from '@/lib/haptics';
import { Icon, Avatar } from '@/components/ui';
import { colors, fonts } from '@/theme';
import { timeOf } from '@/lib/format';
import { LinearGradient } from 'expo-linear-gradient';

const PALETTE = ['#6EE7B7', '#FCD34D', '#7DD3FC', '#F9A8D4', '#C4B5FD', '#FDBA74', '#5EEAD4'];
const colorFor = (id = '') => PALETTE[[...String(id)].reduce((a, c) => a + c.charCodeAt(0), 0) % PALETTE.length];

type P = { m: any; own: boolean; showName: boolean; highlight: boolean; onReply: (m: any) => void; onMenu: (m: any) => void; onJump: (id: string) => void; onImage: (uri: string) => void };

const TRIGGER = 36; // px of swipe needed to start a reply (short on purpose)
const MAX = 60;
function Row({ m, own, showName, highlight, onReply, onMenu, onJump, onImage }: P) {
  const tx = useSharedValue(0); const fired = useSharedValue(false);
  const pan = Gesture.Pan().activeOffsetX(8).failOffsetY([-14, 14]).onUpdate((e) => {
    tx.value = Math.max(0, Math.min(MAX, e.translationX));
    if (tx.value >= TRIGGER && !fired.value) { fired.value = true; runOnJS(H.tap)(); }
  }).onEnd(() => { if (fired.value) runOnJS(onReply)(m); fired.value = false; tx.value = withSpring(0, { damping: 18, stiffness: 260 }); }).onFinalize(() => { fired.value = false; tx.value = withSpring(0, { damping: 18, stiffness: 260 }); });
  const slide = useAnimatedStyle(() => ({ transform: [{ translateX: tx.value }] }));
  // The reply icon only exists while swiping: invisible (and not even rendered visibly) at rest.
  const icon = useAnimatedStyle(() => ({ opacity: interpolate(tx.value, [8, TRIGGER], [0, 1], Extrapolation.CLAMP), transform: [{ scale: interpolate(tx.value, [8, TRIGGER], [0.5, 1], Extrapolation.CLAMP) }] }));
  if (m.messageType === 'SYSTEM') return <View style={{ alignItems: 'center', paddingVertical: 6 }}><Text style={{ fontFamily: fonts.medium, fontSize: 11, color: 'rgba(209,250,229,.75)', backgroundColor: 'rgba(255,255,255,.1)', borderRadius: 99, paddingHorizontal: 12, paddingVertical: 4, overflow: 'hidden', textAlign: 'center' }}>{m.content}</Text></View>;
  const ann = m.messageType === 'ANNOUNCEMENT';
  const bubble = (
    <Pressable onLongPress={() => onMenu(m)} delayLongPress={280} accessibilityLabel={`${m.sender?.fullName || 'Member'}: ${m.content || 'Photo'}. Long press for options`}
      style={[{ maxWidth: '100%', paddingHorizontal: 13, paddingVertical: 8, borderRadius: 18 }, ann ? { backgroundColor: 'rgba(251,191,36,.2)', borderWidth: 1, borderColor: 'rgba(252,211,77,.4)' } : own ? { backgroundColor: colors.brand600, borderBottomRightRadius: 5 } : { backgroundColor: 'rgba(255,255,255,.11)', borderWidth: 1, borderColor: 'rgba(255,255,255,.1)', borderBottomLeftRadius: 5 }, highlight && { backgroundColor: 'rgba(251,191,36,.45)' }]}>
      {!own && showName && <Text style={{ fontFamily: fonts.bold, fontSize: 12, marginBottom: 2, color: colorFor(m.sender?._id) }}>{m.sender?.fullName || 'Member'}{m.sender?.role === 'MODERATOR' ? <Text style={{ fontSize: 9, backgroundColor: colors.gold, color: colors.deep }}>  MOD  </Text> : null}</Text>}
      {ann && <Text style={{ fontFamily: fonts.bold, fontSize: 10, letterSpacing: 1, color: '#FDE68A', marginBottom: 2 }}>📢 ANNOUNCEMENT</Text>}
      {m.replyTo ? <Pressable onPress={() => onJump(m.replyTo._id)} style={{ marginBottom: 6, borderLeftWidth: 4, borderLeftColor: own ? colors.gold : colors.brand, backgroundColor: 'rgba(0,0,0,.2)', borderRadius: 8, paddingHorizontal: 9, paddingVertical: 5 }}><Text style={{ fontFamily: fonts.bold, fontSize: 12, color: own ? colors.gold : colors.brand400 }}>{m.replyTo.sender?.fullName || 'Message'}</Text><Text numberOfLines={1} style={{ fontFamily: fonts.regular, fontSize: 12, color: 'rgba(255,255,255,.8)' }}>{m.replyTo.content || 'Photo'}</Text></Pressable> : null}
      {m.attachments?.map((a: string) => <Pressable key={a} onPress={() => onImage(a)} accessibilityLabel="Open photo"><Image source={{ uri: a }} style={{ width: 220, height: 200, borderRadius: 12, marginBottom: 4, backgroundColor: 'rgba(0,0,0,.2)' }} resizeMode="cover" /></Pressable>)}
      {m.content ? <Text style={{ fontFamily: fonts.regular, fontSize: 15, lineHeight: 21, color: ann ? '#FFFBEB' : '#fff' }} selectable>{m.content}</Text> : null}
      <Text style={{ fontFamily: fonts.regular, fontSize: 10, marginTop: 2, textAlign: 'right', color: own ? 'rgba(209,250,229,.85)' : 'rgba(255,255,255,.45)' }}>{m.pinned ? '📌 ' : ''}{timeOf(m.createdAt)}</Text>
    </Pressable>
  );
  return (
    <GestureDetector gesture={pan}>
      <View collapsable={false}>
        <Animated.View pointerEvents="none" style={[{ position: 'absolute', left: 12, top: 0, bottom: 0, justifyContent: 'center', opacity: 0 }, icon]}><View style={{ width: 30, height: 30, borderRadius: 15, backgroundColor: 'rgba(255,255,255,.18)', alignItems: 'center', justifyContent: 'center' }}><Icon name="arrow-undo" size={15} color="#fff" /></View></Animated.View>
        <Animated.View style={[{ flexDirection: 'row', justifyContent: own ? 'flex-end' : 'flex-start', gap: 8, marginTop: showName ? 12 : 2, paddingHorizontal: 12 }, slide]}>
          {!own && <View style={{ width: 32, alignSelf: 'flex-end' }}>{showName ? <Avatar u={m.sender} size={32} /> : null}</View>}
          <View style={{ maxWidth: '78%', alignItems: own ? 'flex-end' : 'flex-start' }}>{bubble}</View>
        </Animated.View>
      </View>
    </GestureDetector>
  );
}
export const MessageRow = memo(Row, (a, b) => a.m === b.m && a.own === b.own && a.showName === b.showName && a.highlight === b.highlight);
