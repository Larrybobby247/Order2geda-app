import React from 'react';
import { Image, View } from 'react-native';
import { router, useLocalSearchParams } from 'expo-router';
import { useQuery } from '@tanstack/react-query';
import { Button, Card, ErrorState, Icon, Notice, Row, Screen, SkeletonList, Spread, StatusChip, T } from '@/components/ui';
import { Header } from '@/components/Header';
import { api, errMsg } from '@/lib/api';
import { dateTimeOf, naira } from '@/lib/format';
import { colors, fonts } from '@/theme';

const STAGES: [string, string][] = [['PAYMENT_COMPLETED', 'Payment confirmed'], ['AWAITING_SHIPPING_REVIEW', 'Waiting for shipping review'], ['SHIPPING_FEE_PENDING', 'Shipping fee being prepared'], ['SHIPPING_PAYMENT_DUE', 'Shipping fee ready to pay'], ['SHIPPING_PAID', 'Shipping paid'], ['READY_FOR_DISPATCH', 'Ready for dispatch'], ['DISPATCHED', 'Dispatched'], ['DELIVERED', 'Delivered']];
const BULK: Record<string, string> = { ORDER_PLACED: 'Group order placed with the store', PROCESSING: 'Store is processing the group order', SHIPPED: 'Group order shipped', IN_TRANSIT: 'Group order in transit', CUSTOMS_CLEARANCE: 'Clearing customs', ARRIVED_IN_NIGERIA: 'Group order arrived in Nigeria', SORTING_ORDERS: 'Sorting orders', READY_FOR_COLLECTION: 'Ready for collection', OUT_FOR_DELIVERY: 'Out for delivery', COMPLETED: 'Group order complete' };

export default function OrderDetails() {
  const { id } = useLocalSearchParams<{ id: string }>();
  const q = useQuery({ queryKey: ['order', id], queryFn: () => api(`/orders/${id}`), refetchInterval: 30000 }); const o = q.data;
  if (q.isLoading) return <Screen pad={false}><Header back title="Order" /><View style={{ padding: 16 }}><SkeletonList n={3} h={140} /></View></Screen>;
  if (q.error) return <Screen pad={false}><Header back title="Order" /><ErrorState message={errMsg(q.error)} onRetry={() => q.refetch()} /></Screen>;
  const cur = STAGES.findIndex((s) => s[0] === o.orderStatus); const cancelled = o.orderStatus === 'CANCELLED'; const inv = o.shippingInvoice;
  return (
    <Screen pad={false} refreshing={q.isRefetching} onRefresh={() => q.refetch()}>
      <Header back title={o.orderReference} sub={dateTimeOf(o.createdAt)} right={<View style={{ gap: 4, alignItems: 'flex-end' }}><StatusChip s={o.paymentStatus} /><StatusChip s={o.orderStatus} /></View>} />
      <View style={{ padding: 16, gap: 14 }}>
        {!cancelled && o.paymentStatus === 'UNPAID' && <Button icon="card" title={`Pay ${naira(o.totalAmount || 0)} now`} onPress={() => router.push(`/pay/${o._id}`)} />}
        {o.refundStatus === 'DUE' && <Notice icon="warning" text={<>A full refund is due. {o.cancellationReason || 'We could not apply your payment to this order.'} <T v="label" style={{ color: colors.brand700 }} onPress={() => router.push(`/orders/${o._id}/refund`)}>Request your refund</T></>} />}
        {cancelled && o.refundStatus !== 'DUE' && <Notice icon="warning" text={`This order was cancelled. ${o.cancellationReason || 'It was removed from the group order.'}${o.flaggedForAdmin ? ' Our team is resolving any external purchase or shipping payment.' : ''} Other participants are unaffected.`} />}
        {inv && <Card style={{ backgroundColor: inv.status === 'PAID' ? colors.okBg : colors.orangeBg, borderColor: inv.status === 'PAID' ? '#D1FAE5' : '#FED7AA' }}>
          <Row><View style={{ width: 44, height: 44, borderRadius: 16, backgroundColor: colors.card, alignItems: 'center', justifyContent: 'center' }}><Icon name="car" size={20} color={colors.brand700} /></View><View style={{ flex: 1 }}><T v="tiny">Shipping fee · {inv.invoiceNumber}</T><T v="h2">{naira(inv.amount)}</T></View><StatusChip s={inv.status === 'PAID' ? 'PAID' : 'SHIPPING_PAYMENT_DUE'} /></Row>
          <View style={{ marginTop: 12 }}><Button v={inv.status === 'PAID' ? 'outline' : 'primary'} title={inv.status === 'PAID' ? 'View invoice' : `Pay shipping ${naira(inv.amount)}`} onPress={() => router.push(`/shipping/${inv._id}`)} /></View>
        </Card>}
        {!cancelled && o.paymentStatus === 'PAID' && <Card>
          <T v="h2" style={{ marginBottom: 14 }}>Progress</T>
          {STAGES.map(([k, l], i) => { const done = cur >= i; const last = i === STAGES.length - 1; return (
            <View key={k} style={{ flexDirection: 'row', gap: 14 }}>
              <View style={{ alignItems: 'center' }}><View style={{ width: 28, height: 28, borderRadius: 14, backgroundColor: done ? colors.brand : colors.sunk, alignItems: 'center', justifyContent: 'center' }}>{done ? <Icon name="checkmark" size={15} color="#fff" /> : <View style={{ width: 8, height: 8, borderRadius: 4, backgroundColor: '#CBD5E1' }} />}</View>{!last && <View style={{ width: 2, height: 30, backgroundColor: cur > i ? colors.brand : colors.line }} />}</View>
              <T style={{ paddingBottom: 22, paddingTop: 4, fontFamily: done ? fonts.bold : fonts.regular, color: done ? colors.deep : colors.faint }}>{l}{cur === i ? '   NOW' : ''}</T>
            </View>); })}
          {o.bulkStatus ? <View style={{ backgroundColor: colors.brand50, borderRadius: 12, padding: 10 }}><T v="small">Group order: <T v="label">{BULK[o.bulkStatus] || String(o.bulkStatus).replace(/_/g, ' ').toLowerCase()}</T></T></View> : null}
        </Card>}
        <Card><T v="h2" style={{ marginBottom: 8 }}>Products</T>{o.products?.map((p: any) => <Row key={p._id} style={{ paddingVertical: 10, borderTopWidth: 1, borderColor: colors.hair }}>{p.image ? <Image source={{ uri: p.image }} style={{ width: 48, height: 48, borderRadius: 12 }} /> : <View style={{ width: 48, height: 48, borderRadius: 12, backgroundColor: colors.brand100, alignItems: 'center', justifyContent: 'center' }}><T>🛍️</T></View>}<View style={{ flex: 1 }}><T v="label" numberOfLines={1}>{p.name}</T><T v="tiny">Qty {p.quantity}</T></View><T v="label">{naira(p.price * p.quantity)}</T></Row>)}</Card>
        <Card>
          {[['Products', o.productSubtotal], [`Commission (${o.commissionRate ?? 10}%)`, o.commissionAmount]].map(([k, v]: any) => <Spread key={k} style={{ paddingVertical: 4 }}><T v="small">{k}</T><T v="label">{naira(v || 0)}</T></Spread>)}
          <Spread style={{ paddingTop: 10, marginTop: 6, borderTopWidth: 1, borderColor: colors.line }}><T v="h3">Product payment</T><T v="h2" style={{ color: colors.title }}>{naira(o.totalAmount || 0)}</T></Spread>
          <T v="tiny" style={{ marginTop: 8 }}>Shipping is a separate payment set by your moderator.</T>
        </Card>
      </View>
    </Screen>
  );
}
