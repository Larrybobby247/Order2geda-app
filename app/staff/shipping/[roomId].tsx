import React, { useMemo, useState } from 'react';
import { Linking, Pressable, TextInput, View } from 'react-native';
import { router, useLocalSearchParams } from 'expo-router';
import { useQuery, useQueryClient } from '@tanstack/react-query';
import { Button, Card, Empty, ErrorState, Icon, Notice, Pill, ProgressBar, Row, Screen, SkeletonList, Spread, StatusChip, T } from '@/components/ui';
import { Header } from '@/components/Header';
import { confirmAsync } from '@/components/StaffUI';
import { useAuth } from '@/lib/auth';
import { api, errMsg } from '@/lib/api';
import { dateTimeOf, naira, toKobo } from '@/lib/format';
import { colors, fonts } from '@/theme';
import * as H from '@/lib/haptics';

const FILTERS: [string, string, (b: any) => boolean][] = [['all', 'All', () => true], ['nofee', 'No fee', (b) => !b.invoice], ['draft', 'Draft', (b) => b.invoice?.status === 'DRAFT'], ['due', 'Unpaid', (b) => b.invoice?.status === 'PUBLISHED'], ['paid', 'Paid', (b) => b.invoice?.status === 'PAID']];
const NEXT: Record<string, [string, string]> = { SHIPPING_PAID: ['READY_FOR_DISPATCH', 'Ready for dispatch'], READY_FOR_DISPATCH: ['DISPATCHED', 'Dispatched'], DISPATCHED: ['DELIVERED', 'Delivered'] };

export default function ShippingManager() {
  const { roomId } = useLocalSearchParams<{ roomId: string }>(); const { me } = useAuth(); const qc = useQueryClient();
  const q = useQuery({ queryKey: ['shipping', roomId], queryFn: () => api(`/shipping/rooms/${roomId}`) }); const logQ = useQuery({ queryKey: ['shipping-log', roomId], queryFn: () => api(`/shipping/rooms/${roomId}/log`), enabled: false });
  const [tab, setTab] = useState('buyers'); const [filter, setFilter] = useState('all'); const [vals, setVals] = useState<Record<string, string>>({}); const [sel, setSel] = useState<Set<string>>(new Set()); const [open, setOpen] = useState<string | null>(null); const [bulk, setBulk] = useState(''); const [msg, setMsg] = useState<{ ok: boolean; t: string } | null>(null); const [busy, setBusy] = useState('');
  const buyers: any[] = q.data?.buyers || [];
  const current = (b: any) => (vals[b.order._id] !== undefined ? vals[b.order._id] : b.invoice ? String(b.invoice.amount / 100) : '');
  const dirty = useMemo(() => buyers.filter((b) => b.invoice?.status !== 'PAID' && vals[b.order._id] !== undefined && vals[b.order._id] !== '' && toKobo(vals[b.order._id]) !== (b.invoice?.amount ?? -1)), [vals, buyers]);
  if (q.isLoading) return <Screen pad={false}><Header back title="Shipping fees" /><View style={{ padding: 16 }}><SkeletonList n={3} h={110} /></View></Screen>;
  if (q.error) return <Screen pad={false}><Header back title="Shipping fees" /><ErrorState message={errMsg(q.error)} onRetry={() => q.refetch()} /></Screen>;
  const { room, totals } = q.data;
  const run = async (key: string, fn: () => Promise<any>, ok: any) => { setBusy(key); setMsg(null); try { const r = await fn(); await qc.invalidateQueries({ queryKey: ['shipping', roomId] }); H.success(); setMsg({ ok: true, t: typeof ok === 'function' ? ok(r) : ok }); return r; } catch (e: any) { H.fail(); setMsg({ ok: false, t: errMsg(e) + (e.data?.missing ? `: ${e.data.missing.join(', ')}` : '') }); } finally { setBusy(''); } };
  const toggle = (id: string) => setSel((s) => { const n = new Set(s); n.has(id) ? n.delete(id) : n.add(id); return n; });
  const visible = buyers.filter(FILTERS.find((f) => f[0] === filter)![2]); const allSel = visible.length > 0 && visible.every((b) => sel.has(b.order._id));
  const applyBulk = () => { if (!(Number(bulk) > 0)) return setMsg({ ok: false, t: 'Enter a fee greater than ₦0' }); const n = { ...vals }; buyers.filter((b) => sel.has(b.order._id) && b.invoice?.status !== 'PAID').forEach((b) => (n[b.order._id] = bulk)); setVals(n); setMsg({ ok: true, t: 'Applied to selected buyers. Adjust any fee, then save.' }); };
  const save = () => run('save', async () => { const r = await api(`/shipping/rooms/${roomId}/fees`, { method: 'PUT', body: { fees: dirty.map((b) => ({ orderId: b.order._id, amount: toKobo(vals[b.order._id]) })) } }); setVals({}); return r; }, (r: any) => `Saved ${r.results.filter((x: any) => x.ok).length} fee(s)${r.results.some((x: any) => x.revised) ? '. Buyers with revised invoices were notified.' : ''}${r.results.some((x: any) => !x.ok) ? `. ${r.results.filter((x: any) => !x.ok).length} could not be saved.` : ''}`);
  const publish = async () => { if (await confirmAsync('Publish shipping fees?', 'Buyers will be notified and can pay straight away.', 'Publish')) run('pub', () => api(`/shipping/rooms/${roomId}/publish`, { method: 'POST' }), (r: any) => `Published ${r.published} invoice(s). Buyers have been notified.`); };
  const selB = buyers.filter((b) => sel.has(b.order._id)); const stages = [...new Set(selB.map((b) => b.order.orderStatus))].filter((s: any) => NEXT[s]) as string[];
  const fulfil = (from: string) => run('ful', () => api(`/shipping/rooms/${roomId}/fulfilment`, { method: 'POST', body: { orderIds: selB.filter((b) => b.order.orderStatus === from).map((b) => b.order._id), status: NEXT[from][0] } }), (r: any) => `${r.updated} order(s) updated`);
  const applySplit = async () => { if (await confirmAsync('Apply shared split?', "Fill every unpaid buyer's shipping fee with their share of the delivery fee. You can still adjust each fee before publishing.")) run('split', () => api(`/shipping/rooms/${roomId}/fees/apply-split`, { method: 'POST' }), (r: any) => `Applied to ${r.results.filter((x: any) => x.ok).length} buyer(s). Review, then publish.`); };
  const canPublish = !dirty.length && !totals.counts.noFee && totals.counts.draft > 0; const hasDrafts = totals.counts.draft > 0 || dirty.length > 0;
  const card = (label: string, value: any, bg = '#fff') => <View style={{ width: '48%', borderRadius: 16, borderWidth: 1, borderColor: colors.line, backgroundColor: bg, padding: 12 }}><T v="tiny">{label}</T><T v="h2">{value}</T></View>;

  const footer = tab === 'buyers' ? (
    <View style={{ backgroundColor: colors.card, borderTopWidth: 1, borderColor: colors.line, padding: 12, gap: 10 }}>
      {sel.size > 0 && <Row gap={8}><T v="label" style={{ color: colors.brand700 }}>{sel.size} selected</T><View style={{ flex: 1, flexDirection: 'row', alignItems: 'center', borderWidth: 1.5, borderColor: colors.line, borderRadius: 12, paddingHorizontal: 10 }}><T style={{ color: colors.faint }}>₦</T><TextInput value={bulk} onChangeText={setBulk} keyboardType="decimal-pad" placeholder="Same fee for all" style={{ flex: 1, paddingVertical: 8, paddingHorizontal: 6, fontFamily: fonts.bold, fontSize: 15 }} accessibilityLabel="Common fee" /></View><Button small full={false} v="dark" title="Apply" onPress={applyBulk} /></Row>}
      {stages.length > 0 && <Row style={{ flexWrap: 'wrap' }} gap={8}>{stages.map((s) => <Button key={s} small full={false} v="outline" icon={s === 'DISPATCHED' ? 'checkmark-done' : 'car'} busy={busy === 'ful'} title={`Mark ${NEXT[s][1].toLowerCase()} (${selB.filter((b) => b.order.orderStatus === s).length})`} onPress={() => fulfil(s)} />)}</Row>}
      <Row gap={10}><View style={{ flex: 1 }}><Button v="outline" icon="save" title={`Save drafts${dirty.length ? ` (${dirty.length})` : ''}`} disabled={!dirty.length} busy={busy === 'save'} onPress={save} /></View><View style={{ flex: 1 }}><Button icon="send" title="Publish fees" disabled={!canPublish} busy={busy === 'pub'} onPress={publish} /></View></Row>
      {!canPublish && hasDrafts ? <T v="tiny" style={{ textAlign: 'center' }}>{dirty.length ? 'Save your changes, then publish.' : totals.counts.noFee ? `${totals.counts.noFee} buyer(s) still need a fee before you can publish.` : ''}</T> : null}
    </View>
  ) : undefined;

  return (
    <Screen pad={false} footer={footer} edges={['top', 'bottom']} refreshing={q.isRefetching} onRefresh={() => q.refetch()}>
      <Header back title="Shipping fees" sub={`${room.name}${room.state ? ' · ' + [room.area, room.state].filter(Boolean).join(', ') : ''}`} right={<StatusChip s={room.status} />} />
      <View style={{ padding: 16 }}>
        <View style={{ flexDirection: 'row', flexWrap: 'wrap', gap: 10 }}>{card('Received', naira(totals.received), colors.okBg)}{card('Outstanding', naira(totals.outstanding), colors.orangeBg)}{card('Drafts (unpublished)', naira(totals.drafts))}{card('Buyers', totals.buyers)}</View>
        <Card style={{ marginTop: 12 }}><Spread><T v="tiny">{totals.buyers - totals.counts.noFee} of {totals.buyers} fees set</T><T v="tiny">{totals.counts.paid} paid · {totals.counts.due} unpaid · {totals.counts.draft} draft</T></Spread><View style={{ marginTop: 8 }}><ProgressBar value={totals.buyers ? ((totals.buyers - totals.counts.noFee) / totals.buyers) * 100 : 0} /></View></Card>
        {room.delivery && <Card style={{ marginTop: 12 }}><Spread style={{ alignItems: 'flex-start' }}><View style={{ flex: 1 }}><T v="h3">Shared delivery fee</T><T v="small">{room.delivery.method === 'EQUAL' ? 'Split equally' : 'Split by order value'} · {room.delivery.feeStatus === 'CONFIRMED' ? 'actual fee confirmed' : 'still an estimate'}</T></View><T v="h2">{naira(room.delivery.feeKobo || 0)}</T></Spread>
          {room.delivery.feeStatus === 'CONFIRMED' ? <View style={{ marginTop: 12 }}><Button small v="outline" title="Apply shared split to buyers" busy={busy === 'split'} onPress={applySplit} /></View> : <View style={{ marginTop: 10 }}><Notice text="Confirm the actual delivery fee in the room's Delivery section (room chat → Delivery fee) to apply the shared split." /></View>}</Card>}
        <Row style={{ marginTop: 14, backgroundColor: colors.sunk, borderRadius: 16, padding: 4 }} gap={4}>{[['buyers', 'Buyers'], ['invoices', 'Invoices'], ['log', 'History']].map(([k, l]) => <Pressable key={k} onPress={() => { setTab(k); if (k === 'log') logQ.refetch(); }} style={{ flex: 1, paddingVertical: 10, borderRadius: 12, alignItems: 'center', backgroundColor: tab === k ? '#fff' : 'transparent' }}><T v="label" style={{ color: tab === k ? colors.dark : colors.muted }}>{l}</T></Pressable>)}</Row>
        {msg ? <View style={{ marginTop: 12 }}><Notice tone={msg.ok ? 'ok' : 'err'} text={msg.t} /></View> : null}

        {tab === 'buyers' && <>
          <Row style={{ flexWrap: 'wrap', marginTop: 12 }} gap={8}>{FILTERS.map(([k, l, fn]) => <Pill key={k} label={`${l} ${buyers.filter(fn).length}`} on={filter === k} onPress={() => setFilter(k)} />)}</Row>
          {!buyers.length ? <Empty text="No confirmed buyers yet." /> : <>
            <Pressable onPress={() => setSel(allSel ? new Set() : new Set(visible.map((b) => b.order._id)))} style={{ flexDirection: 'row', alignItems: 'center', gap: 8, marginVertical: 12 }}><Icon name={allSel ? 'checkbox' : 'square-outline'} size={22} color={allSel ? colors.brand : colors.faint} /><T v="label">Select all ({visible.length})</T></Pressable>
            {visible.map((b) => {
              const id = b.order._id; const paid = b.invoice?.status === 'PAID'; const isOpen = open === id; const changed = dirty.some((d) => d.order._id === id); const addr = b.customer?.deliveryAddress || {}; const loc = [addr.city || b.customer?.location?.area, addr.state || b.customer?.location?.state].filter(Boolean).join(', ');
              return <Card key={id} pad={false} style={{ marginBottom: 10, borderColor: changed ? colors.brand : '#E8EFEC', borderWidth: changed ? 2 : 1 }}>
                <Row style={{ padding: 14, alignItems: 'flex-start' }} gap={10}>
                  <Pressable onPress={() => toggle(id)} accessibilityLabel="Select buyer" hitSlop={8}><Icon name={sel.has(id) ? 'checkbox' : 'square-outline'} size={22} color={sel.has(id) ? colors.brand : colors.faint} /></Pressable>
                  <View style={{ flex: 1 }}>
                    <Spread style={{ alignItems: 'flex-start' }}><View style={{ flex: 1 }}><T v="h3" numberOfLines={1}>{b.customer?.fullName}</T><T v="tiny">{b.order.orderReference} · {b.items.length} item{b.items.length !== 1 ? 's' : ''} · {naira(b.order.productSubtotal)}</T></View><StatusChip s={b.invoice?.status === 'PAID' ? 'PAID' : b.order.orderStatus} /></Spread>
                    {loc ? <T v="tiny" style={{ marginTop: 4 }}>📍 {loc}</T> : null}
                    <Row style={{ marginTop: 10 }} gap={8}>
                      {paid ? <Row style={{ flex: 1, justifyContent: 'space-between', backgroundColor: colors.okBg, borderRadius: 12, padding: 12 }}><T v="label" style={{ color: '#065F46' }}>🔒 Paid · locked</T><T v="label">{naira(b.invoice.amount)}</T></Row>
                        : <View style={{ flex: 1, flexDirection: 'row', alignItems: 'center', borderWidth: 1.5, borderColor: colors.line, borderRadius: 12, paddingHorizontal: 12 }}><T style={{ color: colors.faint, fontFamily: fonts.bold }}>₦</T><TextInput value={current(b)} onChangeText={(v) => setVals({ ...vals, [id]: v.replace(/[^0-9.]/g, '') })} keyboardType="decimal-pad" placeholder="Shipping fee" accessibilityLabel={`Shipping fee for ${b.customer?.fullName}`} style={{ flex: 1, paddingVertical: 11, paddingHorizontal: 8, fontFamily: fonts.bold, fontSize: 16 }} /></View>}
                      <Pressable onPress={() => setOpen(isOpen ? null : id)} accessibilityLabel="Show order details" style={{ width: 44, height: 44, borderRadius: 12, borderWidth: 1, borderColor: colors.line, alignItems: 'center', justifyContent: 'center' }}><Icon name={isOpen ? 'chevron-up' : 'chevron-down'} size={18} /></Pressable>
                    </Row>
                    {b.invoice?.status === 'PUBLISHED' ? <T v="tiny" style={{ color: '#EA580C', marginTop: 6 }}>Published. Changing this fee notifies the buyer{b.invoice.revision ? ` (revised ${b.invoice.revision}×)` : ''}.</T> : null}
                  </View>
                </Row>
                {isOpen && <View style={{ borderTopWidth: 1, borderColor: colors.hair, backgroundColor: colors.sunk, padding: 14, gap: 8 }}>
                  <T v="tiny" style={{ letterSpacing: 1 }}>ITEMS TO VERIFY</T>
                  {b.items.map((p: any) => <Row key={p._id}><T style={{ flex: 1 }} numberOfLines={1}>{p.name} <T v="small">× {p.quantity}</T></T>{p.productUrl ? <T v="label" style={{ color: colors.brand700 }} onPress={() => Linking.openURL(p.productUrl).catch(() => {})}>link</T> : null}<T v="label">{naira(p.price * p.quantity)}</T></Row>)}
                  <T v="small" style={{ marginTop: 6 }}>📍 {[addr.recipientName, addr.line1, addr.city, addr.state, addr.landmark && `(${addr.landmark})`].filter(Boolean).join(', ') || 'No delivery address saved. Ask the buyer in the room chat.'}</T>
                  {(addr.phone || b.customer?.phone) ? <T v="label" style={{ color: colors.brand700 }} onPress={() => Linking.openURL(`tel:${addr.phone || b.customer.phone}`)}>📞 {addr.phone || b.customer.phone}</T> : null}
                </View>}
              </Card>;
            })}</>}
        </>}
        {tab === 'invoices' && <View style={{ marginTop: 12 }}>{!buyers.some((b) => b.invoice) ? <Empty text="No invoices yet." /> : ['PAID', 'PUBLISHED', 'DRAFT'].map((st) => { const list = buyers.filter((b) => b.invoice?.status === st); if (!list.length) return null; return <View key={st}><T v="tiny" style={{ letterSpacing: 1, marginTop: 12, marginBottom: 6 }}>{st === 'PAID' ? `PAID · ${naira(list.reduce((s, b) => s + b.invoice.amount, 0))}` : st === 'PUBLISHED' ? `UNPAID · ${naira(list.reduce((s, b) => s + b.invoice.amount, 0))}` : 'DRAFTS (buyers cannot see these yet)'}</T>{list.map((b) => <Card key={b.invoice._id} style={{ marginBottom: 8, padding: 14 }}><Spread><View style={{ flex: 1 }}><T v="label" numberOfLines={1}>{b.customer?.fullName}</T><T v="tiny">{b.invoice.invoiceNumber} · {b.order.orderReference}{b.invoice.paidAt ? ` · paid ${dateTimeOf(b.invoice.paidAt)}` : ''}</T></View><T v="label">{naira(b.invoice.amount)}</T></Spread></Card>)}</View>; })}</View>}
        {tab === 'log' && <View style={{ marginTop: 12 }}>{logQ.isFetching ? <SkeletonList n={3} h={60} /> : !logQ.data?.length ? <Empty text="No changes recorded yet." /> : logQ.data.map((l: any) => <Card key={l._id} style={{ marginBottom: 8, padding: 14 }}><Spread><T v="label">{l.action.replace(/_/g, ' ').toLowerCase().replace(/^./, (c: string) => c.toUpperCase())}</T><T v="tiny">{dateTimeOf(l.at)}</T></Spread><T v="small">{l.order?.orderReference} · {l.previousAmount != null ? `${naira(l.previousAmount)} → ` : ''}{naira(l.newAmount)} · {l.by?.fullName || 'System (payment)'}</T></Card>)}</View>}
      </View>
    </Screen>
  );
}
