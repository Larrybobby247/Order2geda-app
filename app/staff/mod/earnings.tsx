import React from 'react';
import { View } from 'react-native';
import { useQuery } from '@tanstack/react-query';
import { Card, Empty, ErrorState, Screen, SkeletonList, Spread, T } from '@/components/ui';
import { Header } from '@/components/Header';
import { StaffNav } from '@/components/StaffUI';
import { api, errMsg } from '@/lib/api';
import { naira, words } from '@/lib/format';

export default function ModeratorEarnings() {
  const q = useQuery({ queryKey: ['mod-earn'], queryFn: () => api('/moderator/earnings') });
  return (
    <Screen pad={false} refreshing={q.isRefetching} onRefresh={() => q.refetch()}>
      <Header title="Earnings" sub="Separate from platform commission. Read-only." /><StaffNav current="earnings" />
      <View style={{ padding: 16 }}>
        {q.isLoading ? <SkeletonList n={3} h={70} /> : q.error ? <ErrorState message={errMsg(q.error)} onRetry={() => q.refetch()} /> : !q.data.length ? <Empty icon="cash-outline" text="No earnings yet." /> : q.data.map((c: any) => <Card key={c._id} style={{ marginBottom: 8, padding: 14 }}><Spread><View style={{ flex: 1 }}><T v="label">{words(c.compensationType)} · {words(c.calculationBasis)}</T><T v="small">{words(c.status)}{c.payoutReference ? ' · ' + c.payoutReference : ''}</T></View><T v="label">{naira(c.compensationAmount)}</T></Spread></Card>)}
      </View>
    </Screen>
  );
}
