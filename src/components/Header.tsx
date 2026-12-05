import React from 'react';
import { Pressable, View } from 'react-native';
import { router } from 'expo-router';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import { colors } from '@/theme';
import { Icon, IconName, Spread, T } from './ui';

export const IconBtn = ({ name, onPress, badge, label, dark }: { name: IconName; onPress: () => void; badge?: number; label: string; dark?: boolean }) => (
  <Pressable onPress={onPress} accessibilityRole="button" accessibilityLabel={label} hitSlop={6} style={{ width: 42, height: 42, borderRadius: 21, backgroundColor: dark ? 'rgba(255,255,255,.12)' : '#fff', borderWidth: dark ? 0 : 1, borderColor: colors.line, alignItems: 'center', justifyContent: 'center' }}>
    <Icon name={name} size={20} color={dark ? '#fff' : colors.ink} />
    {badge ? <View style={{ position: 'absolute', top: -3, right: -3, minWidth: 18, height: 18, borderRadius: 9, paddingHorizontal: 4, backgroundColor: colors.gold, alignItems: 'center', justifyContent: 'center' }}><T v="tiny" style={{ color: colors.deep, fontFamily: 'Inter_700Bold', fontSize: 10 }}>{badge > 9 ? '9+' : badge}</T></View> : null}
  </Pressable>
);

/** Large title header for tab screens; compact back-header for pushed screens. */
export function Header({ title, sub, back, right }: { title: string; sub?: string; back?: boolean; right?: React.ReactNode }) {
  return (
    <Spread style={{ paddingHorizontal: 16, paddingTop: 8, paddingBottom: 6 }}>
      <View style={{ flexDirection: 'row', alignItems: 'center', gap: 10, flex: 1 }}>
        {back ? <IconBtn name="chevron-back" label="Go back" onPress={() => (router.canGoBack() ? router.back() : router.replace('/(tabs)/home'))} /> : null}
        <View style={{ flex: 1 }}><T v={back ? 'h2' : 'h1'} numberOfLines={1}>{title}</T>{sub ? <T v="small" numberOfLines={1}>{sub}</T> : null}</View>
      </View>
      {right}
    </Spread>
  );
}
export const useTopPad = () => useSafeAreaInsets().top;
