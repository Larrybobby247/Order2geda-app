import React, { useState } from 'react';
import { Linking, View } from 'react-native';
import { router, useLocalSearchParams } from 'expo-router';
import { useQuery, useQueryClient } from '@tanstack/react-query';
import { Button, Card, Empty, ErrorState, Input, Notice, Pill, Row, Screen, SectionTitle, SkeletonList, Spread, T } from '@/components/ui';
import { Header } from '@/components/Header';
import { PromptBox, confirmAsync } from '@/components/StaffUI';
import { CommunicationControl, FundingCard, MemberPayments, PurchaseControls, useFunding } from '@/components/room/panels';
import { api, errMsg } from '@/lib/api';
import { naira, words } from '@/lib/format';
import { colors } from '@/theme';
import * as H from '@/lib/haptics';

const FLOW = ['PROCESSING', 'SHIPPED', 'IN_TRANSIT', 'CUSTOMS_CLEARANCE', 'ARRIVED_IN_NIGERIA', 'SORTING_ORDERS', 'READY_FOR_COLLECTION', 'OUT_FOR_DELIVERY', 'COMPLETED'];

function Subscription({ roomId, room }: any) {
  const qc = useQueryClient(); const f = useFunding(roomId, true); const refresh = () => { f.refetch(); qc.invalidateQueries({ queryKey: ['mod-room', roomId] }); };
  return <View style={{ padding: 16 }}>{!f.data ? <SkeletonList n={2} h={150} /> : <><FundingCard s={f.data} /><MemberPayments s={f.data} /><PurchaseControls s={f.data} roomId={roomId} onChanged={refresh} /><CommunicationControl room={{ ...room, _id: roomId }} onChanged={refresh} /></>}<T v="small" style={{ marginTop: 14 }}>Subscription rooms have no product orders or shipping. Only mark the subscription purchased after you have actually bought it.</T></View>;
}

export default function ModeratorRoom() {
  const { id: roomId } = useLocalSearchParams<{ id: string }>(); const qc = useQueryClient(); const [msg, setMsg] = useState<{ ok: boolean; t: string } | null>(null);
  const roomQ = useQuery({ queryKey: ['mod-room', roomId], queryFn: () => api(`/moderator/rooms/${roomId}`) });
  const shop = roomQ.data && roomQ.data.roomType !== 'SUBSCRIPTION';
  const prods = useQuery({ queryKey: ['mp', roomId], queryFn: () => api(`/moderator/rooms/${roomId}/products`), enabled: !!shop }); const bulk = useQuery({ queryKey: ['mb', roomId], queryFn: () => api(`/moderator/rooms/${roomId}/bulk-order`), enabled: !!shop });
  const [ext, setExt] = useState({ externalPlatform: '', externalOrderReference: '', externalShipping: '' }); const [note, setNote] = useState<{ pid: string; status: string } | null>(null); const [ann, setAnn] = useState(false);
  const run = async (fn: () => Promise<any>) => { try { await fn(); H.success(); setMsg({ ok: true, t: 'Done' }); qc.invalidateQueries(); } catch (x) { H.fail(); setMsg({ ok: false, t: errMsg(x) }); } };
  const verify = (pid: string, status: string, notes = '') => run(() => api(`/moderator/rooms/${roomId}/products/${pid}/verify`, { method: 'POST', body: { status, notes } }));
  const place = async () => { if (await confirmAsync('Place the bulk order?', 'Only paid, non-cancelled orders are included.', 'Place order')) run(() => api(`/moderator/rooms/${roomId}/bulk-order/place`, { method: 'POST', body: { ...ext, externalShipping: Math.round(Number(ext.externalShipping || 0) * 100) } })); };
  const status = async (s: string) => { if (await confirmAsync('Update status', `Move all active orders to ${words(s)}?`)) run(() => api(`/moderator/rooms/${roomId}/status`, { method: 'PATCH', body: { status: s } })); };
  if (roomQ.isLoading) return <Screen pad={false}><Header back title="Room management" /><View style={{ padding: 16 }}><SkeletonList n={3} /></View></Screen>;
  if (roomQ.error) return <Screen pad={false}><Header back title="Room management" /><ErrorState message={errMsg(roomQ.error)} onRetry={() => roomQ.refetch()} /></Screen>;
  const room = roomQ.data;
  return (
    <Screen pad={false} refreshing={roomQ.isRefetching} onRefresh={() => { roomQ.refetch(); prods.refetch(); bulk.refetch(); }}>
      <Header back title={room.name} sub="Room management" />
      <Row style={{ paddingHorizontal: 16, flexWrap: 'wrap' }} gap={8}>
        <Button small full={false} v="outline" icon="chatbubbles" title="Open chat" onPress={() => router.push(`/room/${roomId}`)} />
        {shop && <Button small full={false} icon="car" title="Shipping" onPress={() => router.push(`/staff/shipping/${roomId}`)} />}
        {shop && <Button small full={false} v="outline" icon="megaphone" title="Pin announcement" onPress={() => setAnn(true)} />}
      </Row>
      <View style={{ paddingHorizontal: 16 }}>
        <PromptBox visible={ann} title="Announcement (pinned to the room)" multiline onCancel={() => setAnn(false)} onSubmit={(t: string) => { setAnn(false); t.trim() && run(() => api(`/messages/room/${roomId}/announce`, { method: 'POST', body: { content: t, pin: true } })); }} />
        {msg ? <View style={{ marginTop: 12 }}><Notice tone={msg.ok ? 'ok' : 'err'} text={msg.t} /></View> : null}
      </View>
      {!shop ? <Subscription roomId={roomId} room={room} /> : <View style={{ padding: 16 }}>
        <T v="h2">Product review</T>
        <PromptBox visible={!!note} title="Reason / note (the buyer can see this)" onCancel={() => setNote(null)} onSubmit={(t: string) => { const n = note!; setNote(null); verify(n.pid, n.status, t); }} />
        {!prods.data ? <SkeletonList n={2} h={90} /> : !prods.data.length ? <Empty text="No products yet." /> : prods.data.map((p: any) => (
          <Card key={p._id} style={{ marginTop: 10 }}>
            <T v="label">{p.name} × {p.quantity} · {naira(p.price)}</T><T v="small">{p.customer?.fullName} · {words(p.verificationStatus)} · {words(p.status)}</T>
            {p.productUrl ? <T v="small" style={{ color: colors.brand700 }} onPress={() => Linking.openURL(p.productUrl).catch(() => {})}>Open product link</T> : null}
            <Row style={{ marginTop: 10 }} gap={8}><View style={{ flex: 1 }}><Button small title="Verify" onPress={() => verify(p._id, 'VERIFIED')} /></View><View style={{ flex: 1 }}><Button small v="outline" title="Flag" onPress={() => setNote({ pid: p._id, status: 'FLAGGED' })} /></View><View style={{ flex: 1 }}><Button small v="outline" title="N/A" onPress={() => setNote({ pid: p._id, status: 'UNAVAILABLE' })} /></View></Row>
          </Card>
        ))}
        <SectionTitle title="Consolidated bulk order" />
        {bulk.data && <><Row gap={8}>{[['Paid orders', bulk.data.orders.length], ['Value', naira(bulk.data.totalValue)], ['Cancelled', bulk.data.cancelledCount]].map(([k, v]) => <Card key={k as string} style={{ flex: 1, padding: 10, alignItems: 'center' }}><T v="label">{v}</T><T v="tiny">{k}</T></Card>)}</Row>
          {bulk.data.orders.map((o: any) => <View key={o._id} style={{ paddingVertical: 10, borderBottomWidth: 1, borderColor: colors.hair }}><T v="label">{o.customer?.fullName} · {o.orderReference}</T><T v="small">{naira(o.productSubtotal)} · {words(o.orderStatus)}</T><T v="tiny">{o.products.map((p: any) => `${p.name}×${p.quantity}`).join(', ')}</T></View>)}</>}
        <Card style={{ marginTop: 14 }}>
          <T v="h3">Place bulk order</T>
          <Input label="Platform" value={ext.externalPlatform} onChangeText={(v) => setExt({ ...ext, externalPlatform: v })} /><Input label="External order reference" value={ext.externalOrderReference} onChangeText={(v) => setExt({ ...ext, externalOrderReference: v })} /><Input label="Shipping (₦)" value={ext.externalShipping} onChangeText={(v) => setExt({ ...ext, externalShipping: v.replace(/[^0-9.]/g, '') })} keyboardType="decimal-pad" />
          <View style={{ marginTop: 14 }}><Button title="Place bulk order" onPress={place} /></View>
        </Card>
        <T v="label" style={{ marginTop: 16, marginBottom: 8 }}>Move all active orders to…</T>
        <View style={{ flexDirection: 'row', flexWrap: 'wrap', gap: 8 }}>{FLOW.map((s) => <Pill key={s} label={words(s)} onPress={() => status(s)} />)}</View>
      </View>}
    </Screen>
  );
}
