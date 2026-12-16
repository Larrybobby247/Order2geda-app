import React, { useState } from 'react';
import { FlatList, Pressable, RefreshControl, ScrollView, View } from 'react-native';
import { router } from 'expo-router';
import { useQuery, useQueryClient } from '@tanstack/react-query';
import { SafeAreaView } from 'react-native-safe-area-context';
import Animated, { FadeInDown } from 'react-native-reanimated';
import { Empty, ErrorState, Icon, IconName, Pill, SkeletonList, Spread, T } from '@/components/ui';
import { Header } from '@/components/Header';
import { api, errMsg } from '@/lib/api';
import { ago } from '@/lib/format';
import { routeFromPush } from '@/lib/linking';
import { colors } from '@/theme';
import * as H from '@/lib/haptics';

const ICON: Record<string, IconName> = { payment: 'card', order: 'cube', refund: 'return-down-back', referral: 'gift', room: 'people', announcement: 'megaphone', compensation: 'card', shipping: 'car' };
const TABS: [string, string, (n: any) => boolean][] = [['all', 'All', () => true], ['unread', 'Unread', (n) => !n.readAt], ['order', 'Orders', (n) => n.type === 'order'], ['room', 'Rooms', (n) => n.type === 'room'], ['payment', 'Payments', (n) => ['payment', 'refund', 'shipping'].includes(n.type)], ['referral', 'Referrals', (n) => n.type === 'referral']];

export default function Notifications() {
  const qc = useQueryClient(); const [tab, setTab] = useState('all'); const q = useQuery({ queryKey: ['notifs'], queryFn: () => api('/me/notifications') });
  const refresh = () => { qc.invalidateQueries({ queryKey: ['notifs'] }); qc.invalidateQueries({ queryKey: ['bell'] }); };
  const open = async (n: any) => {
    if (!n.readAt) await api('/me/notifications/read', { method: 'POST', body: { id: n._id } }).catch(() => {}); refresh();
    const e = n.relatedEntity; if (e?.kind) router.push(routeFromPush({ kind: e.kind, id: e.id }) as any);
  };
  const data = q.data; const list = (data?.items || []).filter(TABS.find((t) => t[0] === tab)![2]);
  return (
    <SafeAreaView style={{ flex: 1, backgroundColor: colors.bg }} edges={['top']}>
      <Header back title="Notifications" right={data?.unread > 0 ? <Pressable hitSlop={10} onPress={() => { H.tap(); api('/me/notifications/read', { method: 'POST', body: {} }).then(refresh); }}><T v="label" style={{ color: colors.brand700 }}>Mark all read</T></Pressable> : undefined} />
      <View style={{ height: 52 }}><ScrollView horizontal showsHorizontalScrollIndicator={false} contentContainerStyle={{ gap: 8, paddingHorizontal: 16, paddingVertical: 8 }}>{TABS.map(([k, l]) => <Pill key={k} label={`${l}${k === 'unread' && data?.unread > 0 ? ' ' + data.unread : ''}`} on={tab === k} onPress={() => setTab(k)} />)}</ScrollView></View>
      <FlatList data={list} keyExtractor={(n: any) => n._id} contentContainerStyle={{ padding: 16, paddingBottom: 32 }} refreshControl={<RefreshControl refreshing={q.isRefetching} onRefresh={() => q.refetch()} tintColor={colors.brand} colors={[colors.brand]} />}
        ListEmptyComponent={q.isLoading ? <SkeletonList n={4} h={80} /> : q.error ? <ErrorState message={errMsg(q.error)} onRetry={() => q.refetch()} /> : <Empty icon="notifications-outline" text="You're all caught up." />}
        renderItem={({ item: n, index }) => (
          <Animated.View entering={FadeInDown.delay(Math.min(index, 8) * 40)}>
            <Pressable onPress={() => open(n)} accessibilityRole="button" style={{ flexDirection: 'row', gap: 12, borderRadius: 18, borderWidth: 1, padding: 14, marginBottom: 8, backgroundColor: n.readAt ? '#fff' : colors.brand50, borderColor: n.readAt ? '#E8EFEC' : colors.brand200 }}>
              <View style={{ width: 40, height: 40, borderRadius: 13, backgroundColor: n.readAt ? colors.sunk : colors.brand, alignItems: 'center', justifyContent: 'center' }}><Icon name={ICON[n.type] || 'notifications'} size={18} color={n.readAt ? colors.muted : '#fff'} /></View>
              <View style={{ flex: 1 }}><Spread style={{ alignItems: 'flex-start' }}><T v="label" style={{ flex: 1, fontSize: 14 }}>{n.title}</T><T v="tiny">{ago(n.createdAt)}</T></Spread><T v="small" style={{ marginTop: 2, color: colors.slate }}>{n.body}</T></View>
              {!n.readAt && <View style={{ width: 8, height: 8, borderRadius: 4, backgroundColor: colors.brand, marginTop: 6 }} />}
            </Pressable>
          </Animated.View>
        )} />
    </SafeAreaView>
  );
}
