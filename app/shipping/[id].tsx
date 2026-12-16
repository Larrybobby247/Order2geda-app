import React, { useState } from 'react';
import { Share, View } from 'react-native';
import { router, useLocalSearchParams } from 'expo-router';
import { useQuery } from '@tanstack/react-query';
import { Button, Card, Check, ErrorState, Hero, Icon, Notice, Screen, SkeletonList, Spread, T } from '@/components/ui';
import { Header } from '@/components/Header';
import { api, errMsg } from '@/lib/api';
import { dateOf, dateTimeOf, naira } from '@/lib/format';
import { startPaystack } from '@/lib/pay';
import { colors, fonts } from '@/theme';

export default function ShippingInvoice() {
  const { id } = useLocalSearchParams<{ id: string }>();
  const q = useQuery({ queryKey: ['invoice', id], queryFn: () => api(`/shipping/invoices/${id}`) }); const inv = q.data;
  const [agree, setAgree] = useState(false); const [busy, setBusy] = useState(false); const [err, setErr] = useState('');
  if (q.isLoading) return <Screen pad={false}><Header back title="Shipping invoice" /><View style={{ padding: 16 }}><SkeletonList n={2} h={200} /></View></Screen>;
  if (q.error) return <Screen pad={false}><Header back title="Shipping invoice" /><ErrorState message={errMsg(q.error)} onRetry={() => q.refetch()} /></Screen>;
  const paid = inv.status === 'PAID'; const addr = inv.customer?.deliveryAddress || {};
  const pay = async () => {
    if (busy) return; setBusy(true); setErr('');
    try { const r = await api(`/shipping/invoices/${id}/pay`, { method: 'POST', body: { acceptPolicies: true } }); if (!r.authorizationUrl) throw new Error('Payment could not be started. Please try again shortly.'); startPaystack(r.authorizationUrl, r.reference); } catch (x) { setErr(errMsg(x)); } finally { setBusy(false); }
  };
  const field = (k: string, v: string, sub?: string) => <View style={{ width: '48%' }}><T v="tiny">{k}</T><T v="label">{v}</T>{sub ? <T v="small">{sub}</T> : null}</View>;
  return (
    <Screen pad={false} refreshing={q.isRefetching} onRefresh={() => q.refetch()}>
      <Header back title="Shipping invoice" />
      <View style={{ padding: 16 }}>
        <Card pad={false} style={{ overflow: 'hidden' }}>
          <Hero style={{ borderRadius: 0 }}><Spread style={{ alignItems: 'flex-start' }}><View><T style={{ color: '#fff', fontFamily: fonts.black, fontSize: 20 }}>Order<T style={{ color: colors.gold }}>2</T>Geda</T><T v="tiny" style={{ color: colors.brand200 }}>Shipping invoice</T></View><View style={{ alignItems: 'flex-end' }}><T style={{ color: '#fff', fontFamily: fonts.bold }}>{inv.invoiceNumber}</T><T v="tiny" style={{ color: colors.brand200 }}>Issued {dateOf(inv.publishedAt || inv.createdAt)}</T>{paid ? <View style={{ marginTop: 4, backgroundColor: 'rgba(255,255,255,.18)', borderRadius: 99, paddingHorizontal: 10, paddingVertical: 2 }}><T v="tiny" style={{ color: '#fff' }}>✓ PAID</T></View> : null}</View></Spread></Hero>
          <View style={{ padding: 18, gap: 16 }}>
            <View style={{ flexDirection: 'row', flexWrap: 'wrap', gap: 14 }}>
              {field('Billed to', inv.customer?.fullName, inv.customer?.email)}
              {field('Deliver to', addr.recipientName || inv.customer?.fullName, [addr.line1, addr.city, addr.state].filter(Boolean).join(', ') || 'No delivery address saved')}
              {field('Order', inv.order?.orderReference)}{field('Room', inv.room?.name)}
            </View>
            <View><T v="tiny" style={{ letterSpacing: 1, marginBottom: 6 }}>ITEMS SHIPPED</T>{inv.order?.products?.filter((p: any) => p.status === 'ACTIVE').map((p: any) => <Spread key={p._id} style={{ paddingVertical: 6, borderTopWidth: 1, borderColor: colors.hair }}><T style={{ flex: 1 }}>{p.name} <T v="small">× {p.quantity}</T></T></Spread>)}</View>
            {inv.note ? <Notice tone="ok" text={inv.note} /> : null}
            <Card style={{ backgroundColor: colors.brand50 }}><Spread><Row2 /><T v="h1" style={{ color: colors.title }}>{naira(inv.amount)}</T></Spread></Card>
            {inv.revision > 0 && !paid ? <T v="small">This fee was revised by your moderator (revision {inv.revision}).</T> : null}
            {paid ? <Notice tone="ok" text={`Paid on ${dateTimeOf(inv.paidAt)} · ref ${inv.paymentReference}`} /> : <View>
              <Check on={agree} onPress={() => setAgree(!agree)} label={<T v="small" style={{ color: colors.ink }}>I accept the <T v="label" style={{ color: colors.brand700 }} onPress={() => router.push('/legal/shipping')}>shipping</T> and <T v="label" style={{ color: colors.brand700 }} onPress={() => router.push('/legal/refunds')}>refund</T> policies.</T>} />
              {err ? <View style={{ marginTop: 12 }}><Notice tone="err" text={err} /></View> : null}
              <View style={{ marginTop: 14 }}><Button icon="lock-closed" title={`Pay ${naira(inv.amount)}`} disabled={!agree} busy={busy} onPress={pay} /></View>
              <T v="tiny" style={{ textAlign: 'center', marginTop: 10 }}>Separate from your product payment. Verified by Paystack.</T>
            </View>}
          </View>
        </Card>
        <View style={{ marginTop: 12 }}><Button v="ghost" icon="share-outline" title="Share invoice details" onPress={() => Share.share({ message: `Order2Geda shipping invoice ${inv.invoiceNumber} · ${naira(inv.amount)} · ${paid ? 'PAID' : 'Unpaid'}` })} /></View>
      </View>
    </Screen>
  );
}
const Row2 = () => <View style={{ flexDirection: 'row', alignItems: 'center', gap: 8 }}><Icon name="car" size={18} color={colors.brand700} /><T v="label">Shipping fee</T></View>;
