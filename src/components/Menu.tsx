import React from 'react';
import { Pressable, View } from 'react-native';
import { colors } from '@/theme';
import { Icon, IconName, T } from './ui';
import * as H from '@/lib/haptics';

export function MenuGroup({ children }: { children: React.ReactNode }) {
  return <View style={{ backgroundColor: colors.card, borderRadius: 22, borderWidth: 1, borderColor: colors.hair, overflow: 'hidden', marginTop: 14 }}>{children}</View>;
}
export function MenuRow({ icon, label, sub, onPress, danger, last, right }: { icon: IconName; label: string; sub?: string; onPress: () => void; danger?: boolean; last?: boolean; right?: React.ReactNode }) {
  return (
    <Pressable onPress={() => { H.tap(); onPress(); }} accessibilityRole="button" accessibilityLabel={label} android_ripple={{ color: '#E2F3EC' }} style={{ flexDirection: 'row', alignItems: 'center', gap: 14, paddingHorizontal: 16, paddingVertical: 14, borderBottomWidth: last ? 0 : 1, borderColor: colors.hair }}>
      <View style={{ width: 38, height: 38, borderRadius: 12, backgroundColor: danger ? colors.dangerBg : colors.brand100, alignItems: 'center', justifyContent: 'center' }}><Icon name={icon} size={18} color={danger ? colors.danger : colors.brand700} /></View>
      <View style={{ flex: 1 }}><T v="label" style={{ fontSize: 15, color: danger ? colors.danger : colors.ink }}>{label}</T>{sub ? <T v="tiny">{sub}</T> : null}</View>
      {right ?? <Icon name="chevron-forward" size={18} color={colors.faint} />}
    </Pressable>
  );
}
