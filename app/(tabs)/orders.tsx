import React, { useState } from 'react';
import { FlatList, RefreshControl, ScrollView, View } from 'react-native';
import { router } from 'expo-router';
import { useQuery } from '@tanstack/react-query';
import { SafeAreaView } from 'react-native-safe-area-context';
import { Button, Card, Empty, ErrorState, Notice, Pill, SkeletonList, Spread, StatusChip, T, Row } from '@/components/ui';
import { Header } from '@/components/Header';
import { api, errMsg } from '@/lib/api';
import { dateOf, naira, words } from '@/lib/format';
import { colors } from '@/theme';

const PROC = ['PAYMENT_COMPLETED', 'AWAITING_SHIPPING_REVIEW', 'SHIPPING_FEE_PENDING', 'SHIPPING_PAYMENT_DUE', 'SHIPPING_PAID', 'READY_FOR_DISPATCH'];
const TABS: [string, string, (o: any) => boolean][] = [['all', 'All', () => true], ['pay', 'Awaiting payment', (o) => o.paymentStatus === 'UNPAID' && o.orderStatus !== 'CANCELLED'], ['proc', 'In progress', (o) => PROC.includes(o.orderStatus)], ['ship', 'Dispatched', (o) => o.orderStatus === 'DISPATCHED'], ['done', 'Delivered', (o) => o.orderStatus === 'DELIVERED'], ['can', 'Cancelled', (o) => o.orderStatus === 'CANCELLED']];

function OrderCard({ o }: { o: any }) {
  const inv = o.shippingInvoice; const cancelled = o.orderStatus === 'CANCELLED';
  return (
    <Card style={{ marginBottom: 12, opacity: cancelled ? 0.85 : 1 }}>
      <Spread style={{ alignItems: 'flex-start' }}>
        <View><T v="h3" style={{ color: colors.title }}>{o.orderReference}</T><T v="tiny">{dateOf(o.createdAt)}</T></View>
        <View style={{ alignItems: 'flex-end', gap: 4 }}><StatusChip s={o.paymentStatus} /><StatusChip s={o.orderStatus} /></View>
      </Spread>
      <Row style={{ marginTop: 12 }} gap={8}>{[['Products', o.productSubtotal], ['Commission', o.commissionAmount], ['Total', o.totalAmount]].map(([k, v]: any) => <View key={k} style={{ flex: 1, backgroundColor: colors.brand50, borderRadius: 12, paddingVertical: 8, alignItems: 'center' }}><T v="tiny">{k}</T><T v="label">{naira(v || 0)}</T></View>)}</Row>
      {inv ? <View style={{ marginTop: 12, backgroundColor: inv.status === 'PAID' ? colors.okBg : colors.orangeBg, borderRadius: 14, padding: 12 }}>
        <Spread><View style={{ flex: 1 }}><T v="label">Shipping fee {naira(inv.amount)}</T><T v="tiny">{inv.status === 'PAID' ? 'Paid' : 'Ready to pay'} · {inv.invoiceNumber}</T></View><Button small full={false} v={inv.status === 'PAID' ? 'outline' : 'primary'} title={inv.status === 'PAID' ? 'Invoice' : 'Pay shipping'} onPress={() => router.push(`/shipping/${inv._id}`)} /></Spread>
      </View> : null}
      <Row style={{ marginTop: 12, flexWrap: 'wrap', justifyContent: 'flex-end' }} gap={8}>
        {o.paymentStatus === 'UNPAID' && !cancelled && <Button small full={false} icon="card" title="Pay now" onPress={() => router.push(`/pay/${o._id}`)} />}
        {o.paymentStatus === 'PAID' && o.refundStatus === 'NONE' && !cancelled && <Button small full={false} v="outline" icon="return-down-back" title="Refund" onPress={() => router.push(`/orders/${o._id}/refund`)} />}
        <Button small full={false} v="outline" title="Details" onPress={() => router.push(`/orders/${o._id}`)} />
      </Row>
      {o.refundStatus !== 'NONE' ? <View style={{ marginTop: 10 }}><Notice text={`Refund ${words(o.refundStatus).toLowerCase()}${cancelled ? ' · this order has been cancelled' : ''}`} /></View> : null}
    </Card>
  );
}

export default function Orders() {
  const [tab, setTab] = useState('all'); const q = useQuery({ queryKey: ['orders'], queryFn: () => api('/orders') });
  const fn = TABS.find((t) => t[0] === tab)![2]; const list = (q.data || []).filter(fn);
  return (
    <SafeAreaView style={{ flex: 1, backgroundColor: colors.bg }} edges={['top']}>
      <Header title="My orders" />
      <View style={{ height: 52 }}><ScrollView horizontal showsHorizontalScrollIndicator={false} contentContainerStyle={{ gap: 8, paddingHorizontal: 16, paddingVertical: 8 }}>{TABS.map(([k, l, f]) => <Pill key={k} label={`${l}${q.data ? ' ' + q.data.filter(f).length : ''}`} on={tab === k} onPress={() => setTab(k)} />)}</ScrollView></View>
      <FlatList data={list} keyExtractor={(o: any) => o._id} contentContainerStyle={{ padding: 16, paddingBottom: 32 }} renderItem={({ item }) => <OrderCard o={item} />}
        refreshControl={<RefreshControl refreshing={q.isRefetching} onRefresh={() => q.refetch()} tintColor={colors.brand} colors={[colors.brand]} />} initialNumToRender={5} windowSize={7}
        ListEmptyComponent={q.isLoading ? <SkeletonList n={3} h={170} /> : q.error ? <ErrorState message={errMsg(q.error)} onRetry={() => q.refetch()} /> : <Empty icon="bag-handle-outline" text={tab === 'all' ? 'No orders yet. Join a room and your order will appear here once you pay.' : 'Nothing in this tab.'} action={tab === 'all' ? <Button full={false} small title="Explore rooms" onPress={() => router.push('/(tabs)/discover')} /> : undefined} />} />
    </SafeAreaView>
  );
}
