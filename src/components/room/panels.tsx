import React, { useState } from 'react';
import { Pressable, Text, TextInput, View } from 'react-native';
import { router } from 'expo-router';
import { useQuery, useQueryClient } from '@tanstack/react-query';
import { api, errMsg } from '@/lib/api';
import { naira } from '@/lib/format';
import { startPaystack } from '@/lib/pay';
import { colors, fonts } from '@/theme';
import { BrandIcon, Button, Card, Check, Icon, Input, KV, Notice, Sheet, Spread, StatusChip, T, Avatar, Hero, Press } from '@/components/ui';
import { useBrand } from '@/hooks/useBrand';
import * as H from '@/lib/haptics';

const PAY: Record<string, [string, string, string]> = { AWAITING_PAYMENT: ['Awaiting payment', '#FEF3C7', '#92400E'], PARTIALLY_PAID: ['Partially paid', colors.skyBg, colors.skyText], FULLY_PAID: ['Fully paid', '#D1FAE5', '#065F46'], PAYMENT_FAILED: ['Payment failed', '#FEE2E2', '#991B1B'], REFUNDED: ['Refunded', '#E2E8F0', '#475569'] };
export const PayChip = ({ s }: { s: string }) => { const [t, bg, fg] = PAY[s] || PAY.AWAITING_PAYMENT; return <View style={{ backgroundColor: bg, paddingHorizontal: 10, paddingVertical: 4, borderRadius: 99 }}><Text style={{ fontFamily: fonts.semi, fontSize: 11, color: fg }}>{t}</Text></View>; };
const PURCHASE: Record<string, string> = { AWAITING_FUNDING: 'Collecting contributions', FUNDED: 'Fully funded · purchase pending', PURCHASED: 'Purchased · activation pending', ACTIVATED: 'Activated' };
const PERIOD: Record<string, string> = { MONTHLY: 'month', QUARTERLY: '3 months', SEMI_ANNUAL: '6 months', YEARLY: 'year', ONE_TIME: 'one-time' };
export const useFunding = (roomId: string, enabled: boolean) => useQuery({ queryKey: ['funding', roomId], queryFn: () => api(`/subscriptions/rooms/${roomId}`), enabled, refetchInterval: 20000 });

export function FundingCard({ s }: { s: any }) {
  return (
    <Hero>
      <Spread><T v="tiny" style={{ color: colors.brand200, letterSpacing: 1 }}>ROOM FUNDING</T><T style={{ color: '#fff', fontFamily: fonts.black, fontSize: 28 }}>{s.pct}%</T></Spread>
      <View style={{ height: 12, borderRadius: 6, backgroundColor: 'rgba(255,255,255,.16)', marginTop: 10, overflow: 'hidden' }}><View style={{ height: '100%', width: `${s.pct}%`, backgroundColor: colors.gold, borderRadius: 6 }} /></View>
      <View style={{ flexDirection: 'row', marginTop: 14 }}>{[['Total cost', s.totalKobo], ['Received', s.raisedKobo], ['Remaining', s.remainingKobo]].map(([k, v]: any) => <View key={k} style={{ flex: 1, alignItems: 'center' }}><T v="tiny" style={{ color: colors.brand200 }}>{k}</T><T style={{ color: '#fff', fontFamily: fonts.bold, fontSize: 14 }}>{naira(v)}</T></View>)}</View>
      <T v="tiny" style={{ color: 'rgba(209,250,229,.85)', textAlign: 'center', marginTop: 12 }}>{s.paidCount} of {s.capacity} members fully paid · {PURCHASE[s.purchaseStatus]}</T>
    </Hero>
  );
}

export function MemberPayments({ s }: { s: any }) {
  return (
    <View style={{ marginTop: 14 }}>
      <T v="h3">Members ({s.memberCount}/{s.capacity})</T>
      {s.members.map((m: any) => (
        <Spread key={m.id} style={{ marginTop: 10 }}>
          <Avatar u={m} size={32} /><View style={{ flex: 1 }}><T v="label" numberOfLines={1}>{m.fullName}{m.isCreator ? '  · Creator' : ''}</T><T v="tiny">{naira(m.paidKobo)} / {naira(m.requiredKobo)}</T></View><PayChip s={m.status} />
        </Spread>
      ))}
      {s.spotsLeft > 0 && <T v="small" style={{ marginTop: 8 }}>{s.spotsLeft} open spot{s.spotsLeft === 1 ? '' : 's'} · each new member pays {naira(s.perMemberKobo)}</T>}
    </View>
  );
}

/** "Make Payment": the server decides what is owed; the member can optionally pay part now. */
export function PaymentSheet({ open, onClose, roomId, s }: { open: boolean; onClose: () => void; roomId: string; s: any }) {
  const [agree, setAgree] = useState(false); const [busy, setBusy] = useState(false); const [err, setErr] = useState(''); const [part, setPart] = useState('');
  const me = s.me; const canPay = s.status === 'OPEN' && s.purchaseStatus === 'AWAITING_FUNDING' && me && me.remainingKobo > 0;
  const partKobo = part ? Math.round(Number(part) * 100) : undefined; const fee = s.feeRate ? Math.round((((partKobo || me?.remainingKobo || 0)) * s.feeRate) / 100) : 0;
  async function pay() {
    if (busy) return; setBusy(true); setErr('');
    try { const r = await api(`/subscriptions/rooms/${roomId}/pay`, { method: 'POST', body: { acceptPolicies: true, ...(partKobo && { amountKobo: partKobo }) } }); onClose(); startPaystack(r.authorizationUrl, r.reference); }
    catch (x) { setErr(errMsg(x)); } finally { setBusy(false); }
  }
  return (
    <Sheet open={open} onClose={onClose} title="Make payment" subtitle={`${s.service.product} · ${s.service.plan}`}>
      <Hero style={{ alignItems: 'center' }}><T v="tiny" style={{ color: colors.brand200, letterSpacing: 1 }}>YOUR CONTRIBUTION</T><T style={{ color: '#fff', fontFamily: fonts.black, fontSize: 36 }}>{naira(s.perMemberKobo)}</T>{me ? <View style={{ marginTop: 6 }}><PayChip s={me.status} /></View> : null}</Hero>
      <Card style={{ marginTop: 14, backgroundColor: colors.brand50 }}>
        {[['Subscription', `${s.service.product} · ${s.service.plan}`], ['Total room cost', naira(s.totalKobo)], ['Room members', `${s.memberCount} of ${s.capacity}`], ['Your share', naira(s.perMemberKobo)], ['You have paid', naira(me?.paidKobo || 0)], ['Left for you to pay', naira(me?.remainingKobo ?? s.perMemberKobo)], ['Room remaining', naira(s.remainingKobo)]].map(([k, v]) => <KV key={k} k={k} v={v} />)}
      </Card>
      {s.price ? <T v="small" style={{ marginTop: 10 }}>Official price {s.price.currency === 'USD' ? `$${(s.price.officialPrice / 100).toFixed(2)} × ₦${s.price.exchangeRate?.toLocaleString()}` : naira(s.price.officialPrice)} per {PERIOD[s.service.billingPeriod] || 'period'}, locked when the room was created.{s.feeRate ? ` A ${s.feeRate}% platform fee is added at checkout and shown separately.` : ''}</T> : null}
      {me?.refundDue ? <View style={{ marginTop: 12 }}><Notice icon="warning" text="A payment of yours could not be applied. An admin will refund it." /></View> : null}
      {s.paymentInProgress ? <View style={{ marginTop: 12 }}><Notice tone="info" icon="time" text="A payment is being confirmed. It will show here automatically. Starting a new one replaces it; you will not be charged twice for your share." /></View> : null}
      {canPay ? <>
        {me.remainingKobo > 10000 && <Input label="Pay part now (₦, optional)" keyboardType="decimal-pad" value={part} onChangeText={(v) => setPart(v.replace(/[^0-9.]/g, ''))} placeholder={`Full: ${me.remainingKobo / 100}`} />}
        <Check on={agree} onPress={() => setAgree(!agree)} label={<T v="small" style={{ color: colors.ink }}>I accept the payment and <T v="label" style={{ color: colors.brand700 }} onPress={() => { onClose(); router.push('/legal/refunds'); }}>refund policies</T>. I understand the subscription is bought by the moderator once the room is fully funded.</T>} />
        {err ? <View style={{ marginTop: 12 }}><Notice tone="err" text={err} /></View> : null}
        <View style={{ marginTop: 16 }}><Button icon="lock-closed" title={`Pay ${naira((partKobo || me.remainingKobo) + fee)} now`} disabled={!agree} busy={busy} onPress={pay} /></View>
        <T v="small" style={{ textAlign: 'center', marginTop: 10 }}>Secured by Paystack. Only verified payments count.</T>
      </> : <View style={{ marginTop: 14 }}><Notice tone="ok" icon="checkmark-circle" text={me?.status === 'FULLY_PAID' ? 'Your share is fully paid. Thank you!' : 'This room is no longer collecting contributions.'} /></View>}
    </Sheet>
  );
}

/** Strip shown in the chat header of a subscription room (replaces "Add products"). */
export function SubscriptionHeaderAction({ s, onPay }: { s: any; onPay: () => void }) {
  const brand = useBrand(s.service.product); const done = s.me?.status === 'FULLY_PAID'; const open = s.status === 'OPEN' && s.purchaseStatus === 'AWAITING_FUNDING';
  return (
    <Press onPress={onPay} style={{ flexDirection: 'row', alignItems: 'center', gap: 12, backgroundColor: 'rgba(251,191,36,.18)', borderWidth: 1, borderColor: 'rgba(251,191,36,.4)', borderRadius: 16, padding: 10 }}>
      {brand?.logo ? <BrandIcon logo={brand.logo} name={s.service.product} size={40} /> : <View style={{ width: 40, height: 40, borderRadius: 12, backgroundColor: colors.gold, alignItems: 'center', justifyContent: 'center' }}><Text style={{ fontSize: 18, lineHeight: 23 }}>{s.service.icon || '💳'}</Text></View>}
      <View style={{ flex: 1 }}><T v="label" style={{ color: '#fff' }} numberOfLines={1}>{s.service.product} · {s.service.plan}</T><T v="tiny" style={{ color: 'rgba(209,250,229,.85)' }}>{done ? 'Your share is paid' : open ? `Your share ${naira(s.me?.remainingKobo ?? s.perMemberKobo)} · ${PAY[s.me?.status || 'AWAITING_PAYMENT'][0]}` : PURCHASE[s.purchaseStatus]}</T></View>
      <View style={{ backgroundColor: colors.gold, borderRadius: 99, paddingHorizontal: 12, paddingVertical: 7 }}><Text style={{ fontFamily: fonts.black, fontSize: 12, color: colors.deep }}>{open && !done ? 'Make Payment' : 'Details'}</Text></View>
    </Press>
  );
}

// Moderator/admin only: funding alone never marks a subscription as bought.
export function PurchaseControls({ s, roomId, onChanged }: { s: any; roomId: string; onChanged: () => void }) {
  const [note, setNote] = useState(''); const [busy, setBusy] = useState(false); const [err, setErr] = useState('');
  const next = ({ FUNDED: ['PURCHASED', 'I have purchased the subscription'], PURCHASED: ['ACTIVATED', 'The subscription is activated'] } as any)[s.purchaseStatus];
  async function go() { if (busy) return; setBusy(true); setErr(''); try { await api(`/subscriptions/rooms/${roomId}/purchase-status`, { method: 'POST', body: { status: next[0], note: note || undefined } }); setNote(''); H.success(); onChanged(); } catch (x) { setErr(errMsg(x)); } finally { setBusy(false); } }
  return (
    <Card style={{ marginTop: 14 }}>
      <T v="h3"><Icon name="ribbon" size={16} /> Subscription status</T><T v="small" style={{ marginTop: 2 }}>{PURCHASE[s.purchaseStatus]}</T>
      {next ? <><Input value={note} onChangeText={setNote} maxLength={300} placeholder={next[0] === 'PURCHASED' ? 'Purchase reference or note (members can see this)' : 'Optional note (members can see this)'} />{err ? <T v="small" style={{ color: colors.danger, marginTop: 6 }}>{err}</T> : null}<View style={{ marginTop: 12 }}><Button small busy={busy} disabled={next[0] === 'PURCHASED' && !note.trim()} title={`Confirm: ${next[1]}`} onPress={go} /></View></> : s.purchaseStatus === 'AWAITING_FUNDING' ? <T v="small" style={{ marginTop: 6 }}>You can confirm the purchase once every share is paid.</T> : null}
    </Card>
  );
}

export function CommunicationControl({ room, onChanged }: { room: any; onChanged: () => void }) {
  const closed = room.communicationStatus === 'CLOSED'; const [busy, setBusy] = useState(false); const [err, setErr] = useState('');
  const run = async () => { setBusy(true); setErr(''); try { await api(`/rooms/${room._id}/communication`, { method: 'POST', body: { status: closed ? 'OPEN' : 'CLOSED' } }); onChanged(); } catch (x) { setErr(errMsg(x)); } finally { setBusy(false); } };
  const toggle = () => { if (closed) return run(); import('react-native').then(({ Alert }) => Alert.alert('Close communication?', 'Members will still be able to read earlier messages and updates, but cannot post. You can reopen it any time.', [{ text: 'Cancel', style: 'cancel' }, { text: 'Close chat', style: 'destructive', onPress: run }])); };
  return (
    <Card style={{ marginTop: 14 }}>
      <T v="h3"><Icon name={closed ? 'chatbubble-outline' : 'chatbubbles'} size={16} /> Member communication: {closed ? 'Closed' : 'Open'}</T>
      <T v="small" style={{ marginTop: 2 }}>Separate from ordering. Closing ordering never silences the room; close communication only when everything is finished.</T>
      {err ? <T v="small" style={{ color: colors.danger, marginTop: 6 }}>{err}</T> : null}
      <View style={{ marginTop: 12 }}><Button small v="outline" busy={busy} title={closed ? 'Reopen communication' : 'Close communication'} onPress={toggle} /></View>
    </Card>
  );
}

/** Delivery fee sharing (shopping rooms). Estimated vs confirmed is always labelled; only the moderator/admin edits it. */
export function DeliverySheet({ open, onClose, room, me, isMod }: { open: boolean; onClose: () => void; room: any; me: any; isMod: boolean }) {
  const qc = useQueryClient(); const q = useQuery({ queryKey: ['delivery', room._id], queryFn: () => api(`/rooms/${room._id}/delivery`), enabled: open });
  const [val, setVal] = useState(''); const [busy, setBusy] = useState(''); const [err, setErr] = useState(''); const d = q.data; const mine = d?.members.find((m: any) => m.userId === me?._id);
  async function save(confirm: boolean) {
    const kobo = Math.round(Number(val) * 100); if (!(kobo >= 0) || val === '') return setErr('Enter the delivery fee in naira');
    setBusy(confirm ? 'c' : 'e'); setErr('');
    try { await api(`/rooms/${room._id}/delivery`, { method: 'PUT', body: { feeKobo: kobo, confirm } }); setVal(''); H.success(); qc.invalidateQueries({ queryKey: ['delivery', room._id] }); } catch (x) { setErr(errMsg(x)); } finally { setBusy(''); }
  }
  async function method(m: string) { try { await api(`/rooms/${room._id}/delivery`, { method: 'PUT', body: { method: m } }); qc.invalidateQueries({ queryKey: ['delivery', room._id] }); } catch (x) { setErr(errMsg(x)); } }
  return (
    <Sheet open={open} onClose={onClose} title="Delivery fee" subtitle={room.name}>
      {q.error ? <T style={{ color: colors.danger }}>{errMsg(q.error)}</T> : !d ? <T v="small" style={{ textAlign: 'center', paddingVertical: 30 }}>Loading…</T> : <>
        <Hero>
          <Spread><T v="tiny" style={{ color: colors.brand200, letterSpacing: 1 }}>TOTAL DELIVERY FEE</T><View style={{ flexDirection: 'row', gap: 6 }}>{d.verified ? <View style={{ backgroundColor: '#fff', borderRadius: 99, paddingHorizontal: 9, paddingVertical: 3 }}><Text style={{ fontFamily: fonts.bold, fontSize: 10, color: colors.title }}>✓ Admin verified</Text></View> : null}<View style={{ backgroundColor: d.feeStatus === 'CONFIRMED' ? '#34D399' : colors.gold, borderRadius: 99, paddingHorizontal: 9, paddingVertical: 3 }}><Text style={{ fontFamily: fonts.bold, fontSize: 10, color: colors.title }}>{d.feeStatus === 'CONFIRMED' ? 'Confirmed' : 'Estimated'}</Text></View></View></Spread>
          <T style={{ color: '#fff', fontFamily: fonts.black, fontSize: 32, marginTop: 6 }}>{d.totalFeeKobo ? naira(d.totalFeeKobo) : 'Not set yet'}</T>
          <T v="tiny" style={{ color: 'rgba(209,250,229,.85)', marginTop: 4 }}>Shared {d.method === 'EQUAL' ? 'equally' : 'in proportion to order value'} between {d.memberCount} member{d.memberCount === 1 ? '' : 's'} {d.basis === 'CONFIRMED_BUYERS' ? '(confirmed buyers)' : '(members with items so far)'}</T>
        </Hero>
        {mine ? <Card style={{ marginTop: 12, backgroundColor: colors.brand50 }}><T v="small">Your {d.feeStatus === 'CONFIRMED' ? 'confirmed' : 'estimated'} share</T><T style={{ fontFamily: fonts.black, fontSize: 22, color: colors.title }}>{naira(mine.shareKobo)}{d.method === 'PROPORTIONAL' ? <T v="small">  ({mine.percent}% of order value)</T> : null}</T></Card> : null}
        {d.members.map((m: any) => <Card key={m.userId} style={{ marginTop: 8 }}><Spread><View style={{ flex: 1 }}><T v="label" numberOfLines={1}>{m.fullName}</T><T v="tiny">Items {naira(m.orderValueKobo)}{d.method === 'PROPORTIONAL' ? ` · ${m.percent}%` : ''}</T></View><View style={{ alignItems: 'flex-end', gap: 4 }}><T v="label">{naira(m.shareKobo)}</T><StatusChip s={m.invoice ? m.invoice.status : m.status} /></View></Spread></Card>)}
        {!d.members.length ? <T v="small" style={{ marginTop: 10 }}>Nobody has added items yet.</T> : null}
        <View style={{ marginTop: 12 }}><Notice tone="info" icon="information-circle" text="Shares are recalculated when members add, remove or change items. You are notified if your share changes. The moderator sets the delivery fee and an admin checks it. Final amounts are billed as shipping invoices after the room closes." /></View>
        {isMod && room.status !== 'CANCELLED' && <Card style={{ marginTop: 14 }}>
          <T v="h3">Update delivery fee</T>
          <View style={{ flexDirection: 'row', gap: 8, marginTop: 10 }}>{[['EQUAL', 'Equal'], ['PROPORTIONAL', 'By order value']].map(([v, l]) => <Pressable key={v} disabled={d.members.some((m: any) => m.invoice)} onPress={() => method(v)} style={{ flex: 1, paddingVertical: 10, borderRadius: 12, borderWidth: 2, borderColor: d.method === v ? colors.brand : colors.line, backgroundColor: d.method === v ? colors.brand50 : colors.card, alignItems: 'center' }}><Text style={{ fontFamily: fonts.bold, fontSize: 13 }}>{l}</Text></Pressable>)}</View>
          <Input value={val} onChangeText={(v) => setVal(v.replace(/[^0-9.]/g, ''))} keyboardType="decimal-pad" placeholder="Fee in naira" icon="cash-outline" />
          {err ? <T v="small" style={{ color: colors.danger, marginTop: 6 }}>{err}</T> : null}
          <View style={{ flexDirection: 'row', gap: 8, marginTop: 12 }}><View style={{ flex: 1 }}><Button small v="outline" title="Save estimate" disabled={d.feeStatus === 'CONFIRMED'} busy={busy === 'e'} onPress={() => save(false)} /></View><View style={{ flex: 1 }}><Button small title="Confirm actual fee" busy={busy === 'c'} onPress={() => save(true)} /></View></View>
        </Card>}
      </>}
    </Sheet>
  );
}
