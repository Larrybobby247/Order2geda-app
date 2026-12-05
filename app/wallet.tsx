import React from 'react';
import { View } from 'react-native';
import { useQuery } from '@tanstack/react-query';
import { Empty, ErrorState, Hero, Screen, SkeletonList, Spread, T, Card } from '@/components/ui';
import { Header } from '@/components/Header';
import { api, errMsg } from '@/lib/api';
import { dateOf, naira } from '@/lib/format';
import { colors, fonts } from '@/theme';

export default function Wallet() {
  const q = useQuery({ queryKey: ['wallet'], queryFn: () => api('/me/wallet') }); const d = q.data;
  return (
    <Screen pad={false} refreshing={q.isRefetching} onRefresh={() => q.refetch()}>
      <Header back title="Wallet" />
      <View style={{ padding: 16 }}>
        {q.isLoading ? <SkeletonList n={3} h={90} /> : q.error ? <ErrorState message={errMsg(q.error)} onRetry={() => q.refetch()} /> : <>
          <Hero><T v="small" style={{ color: colors.brand200 }}>Available balance</T><T style={{ color: '#fff', fontFamily: fonts.black, fontSize: 36, marginTop: 2 }}>{naira(d.balance)}</T><T v="small" style={{ color: colors.brand200, marginTop: 6 }}>Total earned {naira(d.totalEarned)}</T></Hero>
          <T v="h2" style={{ marginTop: 22, marginBottom: 10 }}>Transactions</T>
          {!d.transactions.length ? <Empty icon="wallet-outline" text="No transactions yet. Referral rewards and credits will show up here." /> : d.transactions.map((t: any) => (
            <Card key={t._id} style={{ marginBottom: 8, padding: 14 }}><Spread><View style={{ flex: 1 }}><T v="label">{t.description}</T><T v="tiny">{dateOf(t.createdAt)}</T></View><T v="label" style={{ color: t.type === 'CREDIT' ? '#16A34A' : colors.danger }}>{t.type === 'CREDIT' ? '+' : '−'}{naira(t.amount)}</T></Spread></Card>
          ))}
        </>}
      </View>
    </Screen>
  );
}
