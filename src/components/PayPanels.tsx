import React, { useState } from 'react';
import { Image, View } from 'react-native';
import { router } from 'expo-router';
import { api, errMsg } from '@/lib/api';
import { naira } from '@/lib/format';
import { startPaystack } from '@/lib/pay';
import { colors, fonts } from '@/theme';
import { Button, Card, Check, Hero, Icon, Notice, Row, Spread, T } from './ui';

const Items = ({ items }: { items: any[] }) => (
  <View style={{ gap: 10, marginTop: 14 }}>{items.map((p) => (
    <Row key={p._id}>{p.image ? <Image source={{ uri: p.image }} style={{ width: 40, height: 40, borderRadius: 12 }} /> : <View style={{ width: 40, height: 40, borderRadius: 12, backgroundColor: colors.brand100, alignItems: 'center', justifyContent: 'center' }}><T>🛍️</T></View>}
      <T style={{ flex: 1 }} numberOfLines={1}>{p.name} <T v="small">× {p.quantity}</T></T><T v="label">{naira(p.price * p.quantity)}</T></Row>
  ))}</View>
);
const Policies = ({ agree, setAgree }: any) => (
  <Check on={agree} onPress={() => setAgree(!agree)} label={<T v="small" style={{ color: colors.ink }}>I accept the purchasing, <T v="label" style={{ color: colors.brand700 }} onPress={() => router.push('/legal/shipping')}>shipping</T> and <T v="label" style={{ color: colors.brand700 }} onPress={() => router.push('/legal/refunds')}>refund</T> policies.</T>} />
);
const Secure = () => <Row style={{ justifyContent: 'center', marginTop: 12 }} gap={6}><Icon name="shield-checkmark" size={14} color={colors.faint} /><T v="tiny">Secured by Paystack. We never see your card details.</T></Row>;

/** Pay a whole order (/app/pay/:id, the link emailed to participants). */
export function PayPanel({ order }: { order: any }) {
  const [agree, setAgree] = useState(false); const [busy, setBusy] = useState(false); const [err, setErr] = useState('');
  const items = (order.products || []).filter((p: any) => p.status === 'ACTIVE');
  const rows: [string, number][] = [['Products', order.productSubtotal], [`Service commission (${order.commissionRate ?? 10}%)`, order.commissionAmount], ...(order.walletCreditUsed ? [['Wallet credit', -order.walletCreditUsed] as [string, number]] : [])];
  async function pay() {
    if (busy) return; setBusy(true); setErr('');
    try { const r = await api(`/orders/${order._id}/pay`, { method: 'POST', body: { acceptPolicies: true } }); if (!r.authorizationUrl) throw new Error('Payment could not be started. Please try again shortly.'); startPaystack(r.authorizationUrl, r.reference); }
    catch (x) { setErr(errMsg(x)); } finally { setBusy(false); }
  }
  return (
    <View>
      <Hero style={{ alignItems: 'center' }}><T v="tiny" style={{ color: colors.brand200, letterSpacing: 1.5 }}>TOTAL DUE NOW</T><T style={{ color: '#fff', fontFamily: fonts.black, fontSize: 36, marginTop: 4 }}>{naira(order.totalAmount || 0)}</T><T v="tiny" style={{ color: 'rgba(209,250,229,.85)' }}>Order {order.orderReference}</T></Hero>
      <Items items={items} />
      <Card style={{ marginTop: 14, backgroundColor: colors.brand50 }}>{rows.map(([k, v]) => <Spread key={k} style={{ paddingVertical: 4 }}><T v="small">{k}</T><T v="label">{naira(v || 0)}</T></Spread>)}<Spread style={{ paddingTop: 8, marginTop: 4, borderTopWidth: 1, borderColor: colors.brand200 }}><T v="h3">Total</T><T v="h3" style={{ color: colors.title }}>{naira(order.totalAmount || 0)}</T></Spread></Card>
      <T v="small" style={{ marginTop: 12 }}>Shipping is billed separately: after the room closes your moderator reviews the orders and sets your shipping fee, and you pay it in a second step.</T>
      <Policies agree={agree} setAgree={setAgree} />
      {err ? <View style={{ marginTop: 12 }}><Notice tone="err" text={err} /></View> : null}
      <View style={{ marginTop: 16 }}><Button icon="lock-closed" title={`Pay ${naira(order.totalAmount || 0)} now`} disabled={!agree} busy={busy} onPress={pay} /></View><Secure />
    </View>
  );
}

/** "Confirm & pay" for the member's unpaid list in a room. */
export function CheckoutPanel({ roomId, cart, onBack }: { roomId: string; cart: any; onBack?: () => void }) {
  const [agree, setAgree] = useState(false); const [busy, setBusy] = useState(false); const [err, setErr] = useState('');
  const { items, summary: s, capacity: c } = cart; const fills = s.productSubtotal >= c.available;
  async function pay() {
    if (busy) return; setBusy(true); setErr('');
    try { const r = await api(`/orders/room/${roomId}/pay`, { method: 'POST', body: { acceptPolicies: true } }); if (!r.authorizationUrl) throw new Error('Payment could not be started. Please try again shortly.'); startPaystack(r.authorizationUrl, r.reference); }
    catch (x) { setErr(errMsg(x)); } finally { setBusy(false); }
  }
  return (
    <View>
      {onBack ? <T v="label" style={{ color: colors.brand700, marginBottom: 12 }} onPress={onBack}>← Back to my list</T> : null}
      <Hero style={{ alignItems: 'center' }}><T v="tiny" style={{ color: colors.brand200, letterSpacing: 1.5 }}>YOU PAY NOW</T><T style={{ color: '#fff', fontFamily: fonts.black, fontSize: 36, marginTop: 4 }}>{naira(s.total)}</T><T v="tiny" style={{ color: 'rgba(209,250,229,.85)' }}>{items.length} {items.length === 1 ? 'item' : 'items'}</T></Hero>
      <Items items={items} />
      <Card style={{ marginTop: 14, backgroundColor: colors.brand50 }}>
        <Spread style={{ paddingVertical: 4 }}><T v="small">Products</T><T v="label">{naira(s.productSubtotal)}</T></Spread>
        <Spread style={{ paddingVertical: 4 }}><T v="small">Service commission ({s.commissionRate}%)</T><T v="label">{naira(s.commissionAmount)}</T></Spread>
        <Spread style={{ paddingTop: 8, marginTop: 4, borderTopWidth: 1, borderColor: colors.brand200 }}><T v="h3">Total</T><T v="h3" style={{ color: colors.title }}>{naira(s.total)}</T></Spread>
      </Card>
      <View style={{ gap: 8, marginTop: 12 }}>
        {['Once paid, these items are locked and can\'t be edited. You can still add and pay for more items later.', 'Shipping is billed separately after the room closes, when your moderator sets your fee.', c.available <= 0 ? 'Only paid items fill the room. The room is nearly full right now.' : `Only paid items fill the room. The room needs ${naira(c.remaining)} more${fills ? '. Your payment will fill it 🎉' : '.'}`].map((t) => <Row key={t} gap={8} style={{ alignItems: 'flex-start' }}><Icon name="information-circle" size={15} color={colors.brand} /><T v="small" style={{ flex: 1 }}>{t}</T></Row>)}
      </View>
      <Policies agree={agree} setAgree={setAgree} />
      {err ? <View style={{ marginTop: 12 }}><Notice tone="err" text={err} /></View> : null}
      <View style={{ marginTop: 16 }}><Button icon="lock-closed" title={`Confirm & pay ${naira(s.total)}`} disabled={!agree || c.available <= 0} busy={busy} onPress={pay} /></View><Secure />
    </View>
  );
}
