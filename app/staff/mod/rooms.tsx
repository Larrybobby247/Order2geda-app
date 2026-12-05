import React from 'react';
import { View } from 'react-native';
import { router } from 'expo-router';
import { useQuery } from '@tanstack/react-query';
import { Button, Card, Empty, ErrorState, Screen, SkeletonList, Spread, StatusChip, T } from '@/components/ui';
import { Header } from '@/components/Header';
import { StaffNav } from '@/components/StaffUI';
import { api, errMsg } from '@/lib/api';
import { naira, words } from '@/lib/format';
import { Press } from '@/components/ui';

export default function ModeratorRooms() {
  const q = useQuery({ queryKey: ['mod-rooms'], queryFn: () => api('/moderator/rooms') });
  return (
    <Screen pad={false} refreshing={q.isRefetching} onRefresh={() => q.refetch()}>
      <Header title="Assigned rooms" /><StaffNav current="rooms" />
      <View style={{ padding: 16 }}>
        {q.isLoading ? <SkeletonList n={3} h={110} /> : q.error ? <ErrorState message={errMsg(q.error)} onRetry={() => q.refetch()} /> : !q.data.length ? <Empty text="No rooms assigned yet." /> : q.data.map((r: any) => (
          <Card key={r._id} style={{ marginBottom: 12 }}>
            <Press onPress={() => router.push(`/staff/mod/room/${r._id}`)}><Spread><T v="h3" style={{ flex: 1 }}>{r.name}</T><StatusChip s={r.status} /></Spread><T v="small" style={{ marginTop: 4 }}>{naira(r.acceptedProductTotal)} / {naira(r.closingThreshold)}</T>{r.roomType === 'SUBSCRIPTION' ? <T v="tiny" style={{ marginTop: 4 }}>{r.subscription?.productName} · {r.subscription?.planName} · {words(r.subscription?.purchaseStatus || '')}</T> : null}</Press>
            {r.roomType !== 'SUBSCRIPTION' && r.status !== 'OPEN' && <View style={{ marginTop: 12 }}><Button small icon="car" title="Shipping fees" onPress={() => router.push(`/staff/shipping/${r._id}`)} /></View>}
          </Card>
        ))}
      </View>
    </Screen>
  );
}
