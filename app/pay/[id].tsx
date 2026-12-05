import React from 'react';
import { View } from 'react-native';
import { router, useLocalSearchParams } from 'expo-router';
import { useQuery } from '@tanstack/react-query';
import { Button, Card, Empty, ErrorState, Screen, SkeletonList, T } from '@/components/ui';
import { Header } from '@/components/Header';
import { PayPanel } from '@/components/PayPanels';
import { api, errMsg } from '@/lib/api';

export default function PayNow() {
  const { id } = useLocalSearchParams<{ id: string }>();
  const q = useQuery({ queryKey: ['pay-order', id], queryFn: () => api(`/orders/${id}`) }); const o = q.data;
  return (
    <Screen pad={false}>
      <Header back title="Complete your payment" />
      <View style={{ padding: 16 }}>
        {q.isLoading ? <SkeletonList n={1} h={380} /> : q.error ? <ErrorState message={errMsg(q.error)} onRetry={() => q.refetch()} /> : o.orderStatus === 'CANCELLED' ? <Empty icon="close-circle-outline" text="This order was cancelled." /> : o.paymentStatus === 'PAID' ? <Empty icon="checkmark-circle-outline" text="This order is already paid." action={<Button full={false} small title="Track order" onPress={() => router.replace(`/orders/${o._id}`)} />} /> : <Card><PayPanel order={o} /></Card>}
      </View>
    </Screen>
  );
}
