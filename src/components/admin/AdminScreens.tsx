import React, { useState } from 'react';
import { Alert, Pressable, View } from 'react-native';
import { router } from 'expo-router';
import { useQuery, useQueryClient } from '@tanstack/react-query';
import { Button, Card, Empty, ErrorState, Input, Notice, Pill, ProgressBar, Row, SkeletonList, Spread, StatusChip, T, Toggle } from '@/components/ui';
import { Picker } from '@/components/Picker';
import { PayChip } from '@/components/room/panels';
import { PromptBox, TwoFactorCard, confirmAsync } from '@/components/StaffUI';
import { api, errMsg } from '@/lib/api';
import { dateOf, dateTimeOf, naira, words } from '@/lib/format';
import { colors, fonts } from '@/theme';
import * as H from '@/lib/haptics';

const useQ = (key: any[], path: string, extra: any = {}) => useQuery({ queryKey: key, queryFn: () => api(path), ...extra });
function Load({ q, children }: { q: any; children: (d: any) => React.ReactNode }) {
  if (q.isLoading) return <SkeletonList n={3} h={90} />;
  if (q.error) return <ErrorState message={errMsg(q.error)} onRetry={() => q.refetch()} />;
  return <>{children(q.data)}</>;
}
const Stat = ({ k, v }: { k: string; v: any }) => <View style={{ width: '48%', backgroundColor: colors.card, borderRadius: 16, borderWidth: 1, borderColor: colors.line, padding: 12 }}><T v="tiny">{k}</T><T v="h2">{v}</T></View>;
const Grid = ({ children }: any) => <View style={{ flexDirection: 'row', flexWrap: 'wrap', gap: 10 }}>{children}</View>;
const Msg = ({ m }: { m: { ok: boolean; t: string } | null }) => (m ? <View style={{ marginVertical: 10 }}><Notice tone={m.ok ? 'ok' : 'err'} text={m.t} /></View> : null);
function useAct() {
  const qc = useQueryClient(); const [m, setM] = useState<{ ok: boolean; t: string } | null>(null);
  const run = async (fn: () => Promise<any>, ok: string | ((r: any) => string) = 'Done', keys?: any[]) => { try { const r = await fn(); H.success(); setM({ ok: true, t: typeof ok === 'function' ? ok(r) : ok }); keys ? keys.forEach((k) => qc.invalidateQueries({ queryKey: [k] })) : qc.invalidateQueries(); return r; } catch (e) { H.fail(); setM({ ok: false, t: errMsg(e) }); } };
  return { m, run, setM };
}
const Bars = ({ rows, label, value, color = colors.brand }: { rows: any[]; label: (r: any) => string; value: (r: any) => number; color?: string }) => {
  const max = Math.max(1, ...rows.map(value));
  return <View style={{ gap: 6, marginTop: 6 }}>{rows.length ? rows.slice(-14).map((r, i) => <Row key={i} gap={8}><T v="tiny" style={{ width: 56 }} numberOfLines={1}>{label(r)}</T><View style={{ flex: 1, height: 12, backgroundColor: colors.line, borderRadius: 6, overflow: 'hidden' }}><View style={{ width: `${(value(r) / max) * 100}%`, height: '100%', backgroundColor: color, borderRadius: 6 }} /></View><T v="tiny" style={{ width: 52, textAlign: 'right' }}>{Math.round(value(r) * 100) / 100}</T></Row>) : <T v="small">No data in this period.</T>}</View>;
};

export function Dashboard() {
  const [days, setDays] = useState(30); const d = useQ(['a-dash'], '/admin/dashboard'); const an = useQ(['a-an', days], `/admin/analytics?days=${days}`);
  return <Load q={d}>{(data) => <View>
    <Grid><Stat k="Customers" v={data.customers} /><Stat k="Active rooms" v={data.activeRooms} /><Stat k="Subscription rooms" v={`${data.subscriptionRoomsFunded || 0} funded / ${data.subscriptionRooms || 0}`} /><Stat k="Orders" v={data.orders} /><Stat k="Product value" v={naira(data.gross)} /><Stat k="Commission" v={naira(data.commission)} /><Stat k="Pending refunds" v={data.pendingRefunds} /><Stat k="Shipping received" v={naira(data.shippingReceived || 0)} /><Stat k="Shipping outstanding" v={naira(data.shippingOutstanding || 0)} /></Grid>
    <Row style={{ marginTop: 16 }} gap={8}>{[7, 30, 90].map((n) => <Pill key={n} label={`Last ${n} days`} on={days === n} onPress={() => setDays(n)} />)}</Row>
    {!an.data ? <View style={{ marginTop: 12 }}><SkeletonList n={2} h={140} /></View> : <View style={{ gap: 12, marginTop: 12 }}>
      <Card><T v="h3">Revenue (₦)</T><Bars rows={an.data.revenue || []} label={(r) => String(r._id).slice(5)} value={(r) => r.amount / 100} color={colors.dark} /></Card>
      <Card><T v="h3">Commission (₦)</T><Bars rows={an.data.revenue || []} label={(r) => String(r._id).slice(5)} value={(r) => r.commission / 100} /></Card>
      <Card><T v="h3">Orders over time</T><Bars rows={an.data.orders || []} label={(r) => String(r._id).slice(5)} value={(r) => r.n} /></Card>
      <Card><T v="h3">New customers</T><Bars rows={an.data.signups || []} label={(r) => String(r._id).slice(5)} value={(r) => r.n} /></Card>
      <Card><T v="h3">Rooms by status</T><Bars rows={an.data.rooms || []} label={(r) => words(r._id)} value={(r) => r.n} /></Card>
      <Card><T v="h3">Moderator workload</T><Bars rows={an.data.workload || []} label={(r) => r.name || '—'} value={(r) => r.n} /></Card>
      <Card><T v="h3">Referral conversions</T><Bars rows={an.data.referrals || []} label={(r) => words(r._id)} value={(r) => r.n} /></Card></View>}
  </View>}</Load>;
}

export function Users() {
  const q = useQ(['a-users'], '/admin/users'); const [s, setS] = useState(''); const { m, run } = useAct();
  const toggle = async (u: any) => { if (await confirmAsync(u.accountStatus === 'ACTIVE' ? 'Suspend user?' : 'Reactivate user?', u.fullName)) run(() => api(`/admin/users/${u._id}/status`, { method: 'PATCH', body: { status: u.accountStatus === 'ACTIVE' ? 'SUSPENDED' : 'ACTIVE' } }), 'Updated', ['a-users']); };
  return <View><Input placeholder="Search users" icon="search" value={s} onChangeText={setS} style={{}} /><Msg m={m} />
    <Load q={q}>{(data) => (data as any[]).filter((u) => (u.fullName + u.email).toLowerCase().includes(s.toLowerCase())).slice(0, 100).map((u) => <Card key={u._id} style={{ marginTop: 10, padding: 14 }}><Spread><View style={{ flex: 1 }}><T v="label">{u.fullName} · {u.role}</T><T v="small" numberOfLines={1}>{u.email}</T><StatusChip s={u.accountStatus} /></View><Button small full={false} v="outline" title={u.accountStatus === 'ACTIVE' ? 'Suspend' : 'Reactivate'} onPress={() => toggle(u)} /></Spread></Card>)}</Load></View>;
}

export function Rooms() {
  const q = useQ(['a-rooms'], '/admin/rooms'); const { m, run } = useAct(); const [ask, setAsk] = useState<{ id: string; kind: string } | null>(null);
  const submit = (t: string) => { const a = ask!; setAsk(null); if (a.kind === 'SHIPPING') run(() => api(`/admin/rooms/${a.id}/shipping`, { method: 'POST', body: { totalShipping: Math.round(Number(t) * 100) } })); else run(() => api(`/admin/rooms/${a.id}/status`, { method: 'POST', body: { status: a.kind, reason: t } })); };
  return <View><Msg m={m} /><PromptBox visible={!!ask} title={ask?.kind === 'SHIPPING' ? 'Actual group shipping cost (₦)' : `Reason to mark room ${ask?.kind} (min 5 characters)`} onCancel={() => setAsk(null)} onSubmit={submit} />
    <Load q={q}>{(data) => (data as any[]).map((r) => <Card key={r._id} style={{ marginTop: 10 }}>
      <Spread style={{ alignItems: 'flex-start' }}><T v="h3" style={{ flex: 1 }}>{r.roomType === 'SUBSCRIPTION' ? '💳 ' : '🛍️ '}{r.name}</T><StatusChip s={r.status} /></Spread>
      <T v="small">{r.visibility} · chat {r.communicationStatus || 'OPEN'} · {naira(r.acceptedProductTotal)} / {naira(r.closingThreshold)} · {r.participants.length}{r.capacity ? `/${r.capacity}` : ''} members{r.roomType === 'SUBSCRIPTION' ? ` · ${r.subscription?.productName} ${r.subscription?.planName} · ${words(r.subscription?.purchaseStatus || '')}` : ''}</T>
      <Row style={{ marginTop: 10, flexWrap: 'wrap' }} gap={8}>
        <Button small full={false} v="outline" icon="chatbubbles" title="Chat" onPress={() => router.push(`/room/${r._id}`)} />
        {r.roomType !== 'SUBSCRIPTION' && ['CLOSED', 'PROCESSING', 'COMPLETED'].includes(r.status) && <Button small full={false} icon="car" title="Shipping" onPress={() => router.push(`/staff/shipping/${r._id}`)} />}
        {['OPEN', 'CLOSED'].includes(r.status) && <><Button small full={false} v="outline" title="Close" onPress={() => setAsk({ id: r._id, kind: 'CLOSED' })} /><Button small full={false} v="danger" title="Cancel" onPress={() => setAsk({ id: r._id, kind: 'CANCELLED' })} /></>}
      </Row></Card>)}</Load></View>;
}

export function Refunds() {
  const q = useQ(['admin-refunds'], '/admin/refunds'); const { m, run } = useAct(); const [ask, setAsk] = useState<string | null>(null);
  const act = async (id: string, status: string) => { if (status === 'COMPLETED') { if (!(await confirmAsync('Complete this refund?', "Completing this refund cancels the customer's ENTIRE order and removes it from bulk-order processing. Other customers are unaffected. If the external order was placed, it will be flagged.", 'Continue'))) return; setAsk(id); return; } run(() => api(`/admin/refunds/${id}/status`, { method: 'PATCH', body: { status } }), 'Updated', ['admin-refunds']); };
  const reveal = async (id: string) => { try { const b = await api(`/admin/refunds/${id}/bank`); Alert.alert('Bank details (access logged)', `${b.bankName}\n${b.accountName}\n${b.accountNumber}`); } catch (e) { Alert.alert('Could not reveal', errMsg(e)); } };
  return <View><Msg m={m} /><PromptBox visible={!!ask} title="Bank transfer reference" onCancel={() => setAsk(null)} onSubmit={(t: string) => { const id = ask!; setAsk(null); if (t.trim()) run(() => api(`/admin/refunds/${id}/status`, { method: 'PATCH', body: { status: 'COMPLETED', transferReference: t.trim() } }), 'Refund completed', ['admin-refunds']); }} />
    <Load q={q}>{(data) => !data.length ? <Empty text="No refund requests." /> : (data as any[]).map((r) => <Card key={r._id} style={{ marginTop: 10 }}>
      <Spread><T v="h3">{naira(r.requestedAmount)}</T><StatusChip s={r.status} /></Spread><T v="small">{r.reason}</T><T v="small">{r.bankName} · {r.accountName}</T>
      <T v="label" style={{ color: colors.brand700, marginTop: 6 }} onPress={() => reveal(r._id)}>Reveal account number (logged)</T>
      <Row style={{ marginTop: 10 }} gap={8}>{r.status === 'PENDING' && <><Button small full={false} title="Approve" onPress={() => act(r._id, 'APPROVED')} /><Button small full={false} v="outline" title="Reject" onPress={() => act(r._id, 'REJECTED')} /></>}{['APPROVED', 'PROCESSING'].includes(r.status) && <Button small full={false} v="dark" title="Mark completed" onPress={() => act(r._id, 'COMPLETED')} />}</Row></Card>)}</Load></View>;
}

export function Payments() {
  const q = useQ(['a-pay'], '/admin/payments'); const { m, run } = useAct();
  return <View><T v="small">Statuses come from verified Paystack data and cannot be edited here. If Paystack shows a payment as successful but it is still pending here, press Re-verify.</T><Msg m={m} />
    <Load q={q}>{(data) => !data.length ? <Empty text="No payments yet." /> : (data as any[]).map((p) => <Card key={p._id} style={{ marginTop: 10 }}>
      <Spread style={{ alignItems: 'flex-start' }}><View style={{ flex: 1 }}><T v="label">{p.kind === 'SUBSCRIPTION' ? `Subscription · ${p.room?.name || ''}` : p.order?.orderReference} · {p.customer?.fullName}</T><T v="tiny" selectable>{p.providerReference} · {dateTimeOf(p.createdAt)}</T></View><View style={{ alignItems: 'flex-end' }}><T v="label">{naira(p.amount)}</T><StatusChip s={p.status} />{p.flag ? <T v="tiny" style={{ color: colors.danger, fontFamily: fonts.bold }}>{words(p.flag)}</T> : null}</View></Spread>
      {p.status !== 'SUCCESS' && <View style={{ marginTop: 10 }}><Button small full={false} v="outline" title="Re-verify with Paystack" onPress={() => run(() => api(`/admin/payments/${p._id}/reverify`, { method: 'POST' }), (r) => r.message, ['a-pay'])} /></View>}</Card>)}</Load></View>;
}

export function Moderators() {
  const mods = useQ(['a-mods'], '/admin/moderators'); const inv = useQ(['a-inv'], '/admin/moderators/invitations'); const rooms = useQ(['a-rooms'], '/admin/rooms'); const { m, run } = useAct(); const [email, setEmail] = useState(''); const [assign, setAssign] = useState<Record<string, string>>({});
  const names = (mods.data || []).map((x: any) => x.fullName); const byName = (n: string) => (mods.data || []).find((x: any) => x.fullName === n)?._id;
  return <View>
    <Card><T v="h3">Invite a moderator</T><Input placeholder="Moderator email" value={email} onChangeText={setEmail} keyboardType="email-address" autoCapitalize="none" style={{}} /><View style={{ marginTop: 12 }}><Button small title="Send invitation" disabled={!email.includes('@')} onPress={() => run(() => api('/admin/moderators/invite', { method: 'POST', body: { email } }), (r) => (r.devInviteToken ? `Invite created (dev token: ${r.devInviteToken})` : 'Invitation sent'), ['a-inv']).then(() => setEmail(''))} /></View></Card>
    <Msg m={m} />
    <T v="h2" style={{ marginTop: 16 }}>Moderators</T>
    <Load q={mods}>{(d) => !d.length ? <Empty text="No moderators yet." /> : (d as any[]).map((x) => <Card key={x._id} style={{ marginTop: 8, padding: 14 }}><Spread><View style={{ flex: 1 }}><T v="label">{x.fullName}</T><T v="tiny">{x.email}</T></View><T v="label">{x.activeRooms} / {x.maxActiveRooms} rooms</T></Spread></Card>)}</Load>
    <T v="h2" style={{ marginTop: 16 }}>Invitations</T>
    {(inv.data || []).map((i: any) => <Spread key={i._id} style={{ paddingVertical: 8 }}><T style={{ flex: 1 }}>{i.email} · {i.status}</T>{i.status === 'PENDING' && <T v="label" style={{ color: colors.danger }} onPress={() => run(() => api(`/admin/moderators/invitations/${i._id}/revoke`, { method: 'POST' }), 'Revoked', ['a-inv'])}>Revoke</T>}</Spread>)}
    <T v="h2" style={{ marginTop: 16 }}>Assign rooms</T>
    {(rooms.data || []).filter((r: any) => ['OPEN', 'CLOSED', 'PROCESSING'].includes(r.status)).map((r: any) => <Card key={r._id} style={{ marginTop: 8 }}><T v="label">{r.name} ({r.status})</T><Picker value={names.find((n: string) => byName(n) === assign[r._id])} options={names} placeholder="Choose moderator…" onChange={(n) => setAssign({ ...assign, [r._id]: byName(n) })} /><View style={{ marginTop: 10 }}><Button small full={false} v="outline" title="Assign" disabled={!assign[r._id]} onPress={() => run(() => api(`/admin/rooms/${r._id}/assign`, { method: 'POST', body: { moderatorId: assign[r._id] } }), 'Assigned')} /></View></Card>)}
  </View>;
}

export function CompensationRules() {
  const rules = useQ(['a-rules'], '/admin/compensation/rules'); const mods = useQ(['a-mods'], '/admin/moderators'); const rooms = useQ(['a-rooms'], '/admin/rooms'); const { m, run } = useAct();
  const [f, setF] = useState({ mod: '', room: '', type: 'PERCENTAGE', rate: '', basis: 'PRODUCT_VALUE', eff: '' });
  const mn = (mods.data || []).map((x: any) => x.fullName); const rn = (rooms.data || []).map((x: any) => x.name);
  return <View><T v="small">A room-specific rule overrides the moderator's general rule. Rules apply from their effective date. Separate from the 10% platform commission.</T>
    <Card style={{ marginTop: 10 }}>
      <Picker label="Moderator" value={f.mod} options={mn} onChange={(v) => setF({ ...f, mod: v })} /><Picker label="Room" value={f.room} options={rn} allowClear clearLabel="All rooms (general rule)" onChange={(v) => setF({ ...f, room: v })} placeholder="All rooms (general rule)" />
      <Picker label="Type" value={f.type} options={['PERCENTAGE', 'FIXED']} onChange={(v) => setF({ ...f, type: v })} /><Input label={f.type === 'FIXED' ? '₦ amount per completed room' : '% rate'} value={f.rate} onChangeText={(v) => setF({ ...f, rate: v.replace(/[^0-9.]/g, '') })} keyboardType="decimal-pad" />
      {f.type === 'PERCENTAGE' && <Picker label="Basis" value={f.basis} options={['PRODUCT_VALUE', 'PAID_ORDER_VALUE']} onChange={(v) => setF({ ...f, basis: v })} />}<Input label="Effective from (YYYY-MM-DD, optional)" value={f.eff} onChangeText={(v) => setF({ ...f, eff: v })} />
      <T v="tiny" style={{ marginTop: 8 }}>{f.type === 'PERCENTAGE' ? 'Example: 5% of ₦100,000 eligible value = ₦5,000' : 'Example: fixed ₦3,000 per completed room = ₦3,000'}</T>
      <View style={{ marginTop: 14 }}><Button title="Save rule" disabled={!f.mod || !(Number(f.rate) > 0)} onPress={() => run(() => api('/admin/compensation/rules', { method: 'POST', body: { moderatorId: (mods.data || []).find((x: any) => x.fullName === f.mod)?._id, roomId: (rooms.data || []).find((x: any) => x.name === f.room)?._id || undefined, type: f.type, rate: f.type === 'FIXED' ? Math.round(Number(f.rate) * 100) : Number(f.rate), basis: f.basis, effectiveFrom: f.eff || undefined } }), 'Rule saved', ['a-rules'])} /></View></Card>
    <Msg m={m} />
    <Load q={rules}>{(d) => (d as any[]).map((r) => <Card key={r._id} style={{ marginTop: 8, padding: 14 }}><Spread><View style={{ flex: 1 }}><T v="label">{r.moderator?.fullName} · {r.room?.name || 'all rooms'}</T><T v="small">{r.compensationType === 'FIXED' ? naira(r.rate) : r.rate + '%'} · {words(r.calculationBasis)} · from {dateOf(r.effectiveFrom)} · {r.status}</T></View>{r.status === 'ACTIVE' && <Button small full={false} v="outline" title="Deactivate" onPress={() => run(() => api(`/admin/compensation/rules/${r._id}/deactivate`, { method: 'PATCH' }), 'Deactivated', ['a-rules'])} />}</Spread></Card>)}</Load></View>;
}

export function Compensation() {
  const q = useQ(['a-comp'], '/admin/compensation'); const rooms = useQ(['a-rooms'], '/admin/rooms'); const { m, run } = useAct(); const [ask, setAsk] = useState<string | null>(null);
  const [f, setF] = useState({ room: '', type: 'PERCENTAGE', rate: '5', basis: 'PRODUCT_VALUE', useRule: false }); const rn = (rooms.data || []).map((x: any) => x.name);
  return <View><T v="small">Separate from the platform's 10% commission.</T>
    <Load q={q}>{(data) => <>
      <Grid><Stat k="Pending" v={naira(data.totals.pending)} /><Stat k="Approved" v={naira(data.totals.approved)} /><Stat k="Paid" v={naira(data.totals.paid)} /></Grid>
      <Card style={{ marginTop: 12 }}><T v="h3">Calculate & record</T><Picker label="Room" value={f.room} options={rn} onChange={(v) => setF({ ...f, room: v })} />
        <Toggle label="Use the configured rule" desc="Room must be COMPLETED" value={f.useRule} onChange={(v) => setF({ ...f, useRule: v })} />
        {!f.useRule && <><Picker label="Type" value={f.type} options={['PERCENTAGE', 'FIXED']} onChange={(v) => setF({ ...f, type: v })} /><Input label={f.type === 'FIXED' ? 'Amount (₦)' : 'Percent'} value={f.rate} onChangeText={(v) => setF({ ...f, rate: v.replace(/[^0-9.]/g, '') })} keyboardType="decimal-pad" />{f.type === 'PERCENTAGE' && <Picker label="Basis" value={f.basis} options={['PRODUCT_VALUE', 'PAID_ORDER_VALUE']} onChange={(v) => setF({ ...f, basis: v })} />}</>}
        <View style={{ marginTop: 14 }}><Button title="Calculate & record" disabled={!f.room} onPress={() => run(() => api(`/admin/compensation/calculate/${(rooms.data || []).find((x: any) => x.name === f.room)?._id}`, { method: 'POST', body: f.useRule ? { useRule: true } : { type: f.type, rate: f.type === 'FIXED' ? Math.round(Number(f.rate) * 100) : Number(f.rate), basis: f.basis } }), 'Recorded as pending', ['a-comp'])} /></View></Card>
      <Msg m={m} /><PromptBox visible={!!ask} title="Payout reference" onCancel={() => setAsk(null)} onSubmit={(t: string) => { const id = ask!; setAsk(null); t.trim() && run(() => api(`/admin/compensation/${id}`, { method: 'PATCH', body: { status: 'PAID', payoutReference: t.trim() } }), 'Marked paid', ['a-comp']); }} />
      {data.items.map((c: any) => <Card key={c._id} style={{ marginTop: 8 }}><Spread style={{ alignItems: 'flex-start' }}><View style={{ flex: 1 }}><T v="label">{c.moderator?.fullName} · {c.room?.name}</T><T v="small">{c.compensationType} · {words(c.calculationBasis)} · {c.status}{c.payoutReference ? ' · ' + c.payoutReference : ''}</T></View><T v="label">{naira(c.compensationAmount)}</T></Spread>
        <Row style={{ marginTop: 10 }} gap={8}>{c.status === 'PENDING' && <><Button small full={false} title="Approve" onPress={() => run(() => api(`/admin/compensation/${c._id}`, { method: 'PATCH', body: { status: 'APPROVED' } }), 'Approved', ['a-comp'])} /><Button small full={false} v="outline" title="Reverse" onPress={() => run(() => api(`/admin/compensation/${c._id}`, { method: 'PATCH', body: { status: 'REVERSED' } }), 'Reversed', ['a-comp'])} /></>}{c.status === 'APPROVED' && <Button small full={false} v="dark" title="Mark paid" onPress={() => setAsk(c._id)} />}</Row></Card>)}</>}</Load></View>;
}

export function Commissions() { const q = useQ(['a-comm'], '/admin/commissions'); return <Load q={q}>{(d) => <Grid><Stat k="Gross" v={naira(d.gross)} /><Stat k="Refunded" v={naira(d.refunded)} /><Stat k="Net" v={naira(d.net)} /></Grid>}</Load>; }

export function Settings() {
  const q = useQ(['a-set'], '/admin/settings'); const { m, run } = useAct(); const [vals, setVals] = useState<Record<string, string>>({});
  const fields: [string, string, number][] = [['commissionRate', 'Commission % (future orders only)', 10], ['bufferPercentage', 'Room closing buffer %', 5], ['maxBufferPercentage', 'Max buffer creators may set %', 10], ['referralReward', 'Referral reward (₦)', 500]];
  return <Load q={q}>{(data) => <View><Msg m={m} />{fields.map(([k, label, def]) => { const cur = data[k] ?? (k === 'referralReward' ? 50000 : def); const shown = vals[k] ?? String(k === 'referralReward' ? cur / 100 : cur); return <Card key={k} style={{ marginTop: 10 }}><Input label={label} value={shown} onChangeText={(v) => setVals({ ...vals, [k]: v.replace(/[^0-9.]/g, '') })} keyboardType="decimal-pad" style={{}} /><View style={{ marginTop: 12 }}><Button small full={false} title="Save" onPress={() => run(() => api(`/admin/settings/${k}`, { method: 'PUT', body: { value: k === 'referralReward' ? Math.round(Number(shown) * 100) : Number(shown) } }), 'Saved', ['a-set'])} /></View></Card>; })}</View>}</Load>;
}

export function Wallets() {
  const users = useQ(['a-users'], '/admin/users'); const [uid, setUid] = useState(''); const [name, setName] = useState(''); const [amt, setAmt] = useState(''); const [reason, setReason] = useState(''); const { m, run } = useAct();
  const w = useQuery({ queryKey: ['a-wallet', uid], queryFn: () => api(`/admin/wallets/${uid}`), enabled: !!uid }); const opts = (users.data || []).slice(0, 300).map((u: any) => `${u.fullName} · ${u.email}`);
  return <View><Picker label="User" value={name} options={opts} placeholder="Select user…" onChange={(v) => { setName(v); setUid((users.data || []).find((u: any) => `${u.fullName} · ${u.email}` === v)?._id || ''); }} /><Msg m={m} />
    {uid && (w.isLoading ? <SkeletonList n={2} h={80} /> : w.data && <>
      <Card style={{ marginTop: 12 }}><T v="tiny">Balance</T><T v="h1">{naira(w.data.wallet?.availableBalance || 0)}</T></Card>
      <Card style={{ marginTop: 10 }}><T v="h3">Adjust balance</T><Input label="± Amount (₦)" value={amt} onChangeText={(v) => setAmt(v.replace(/[^0-9.-]/g, ''))} keyboardType="numbers-and-punctuation" style={{}} /><Input label="Reason (required)" value={reason} onChangeText={setReason} /><View style={{ marginTop: 12 }}><Button small title="Apply" disabled={!amt || reason.trim().length < 5} onPress={() => run(() => api(`/admin/wallets/${uid}/adjust`, { method: 'POST', body: { amount: Math.round(Number(amt) * 100), reason } }), 'Adjustment recorded', ['a-wallet']).then(() => { setAmt(''); setReason(''); })} /></View></Card>
      {w.data.transactions.map((t: any) => <Spread key={t._id} style={{ paddingVertical: 8, borderBottomWidth: 1, borderColor: colors.hair }}><T style={{ flex: 1 }} v="small">{t.description}</T><T v="label">{t.type} {naira(t.amount)}</T></Spread>)}</>)}</View>;
}

export function Announcements() {
  const [title, setTitle] = useState(''); const [body, setBody] = useState(''); const { m, run } = useAct();
  return <Card><Input label="Title" value={title} onChangeText={setTitle} style={{}} /><Input label="Message" value={body} onChangeText={setBody} multiline /><Msg m={m} /><View style={{ marginTop: 12 }}><Button icon="megaphone" title="Send to all users" disabled={!title.trim() || !body.trim()} onPress={async () => { if (await confirmAsync('Send to ALL users?', 'This notifies every user in the app and by email/push.', 'Send')) run(() => api('/admin/announcements', { method: 'POST', body: { title, body } }), (r) => `Queued for ${r.queued} users`).then(() => { setTitle(''); setBody(''); }); }} /></View></Card>;
}

export function Subscriptions() {
  const q = useQ(['a-subs'], '/admin/subscriptions/rooms', { refetchInterval: 30000 }); const [open, setOpen] = useState<string | null>(null); const det = useQuery({ queryKey: ['a-sub', open], queryFn: () => api(`/admin/subscriptions/rooms/${open}`), enabled: !!open }); const { m, run } = useAct(); const [ask, setAsk] = useState<string | null>(null);
  return <View><Msg m={m} /><Button small v="outline" title="Reconcile pending payments" onPress={() => run(() => api('/admin/payments/reconcile', { method: 'POST' }), (r) => `Checked ${r.checked}, confirmed ${r.confirmed}, failed ${r.failed}`)} />
    <PromptBox visible={!!ask} title="Bank transfer reference for this refund" onCancel={() => setAsk(null)} onSubmit={(t: string) => { const id = ask!; setAsk(null); t.trim() && run(() => api(`/admin/subscriptions/contributions/${id}/refund`, { method: 'POST', body: { transferReference: t.trim() } }), (r) => `Refund of ${naira(r.refundedKobo)} recorded`); }} />
    <Load q={q}>{(data) => <View style={{ marginTop: 12 }}><Grid><Stat k="Rooms" v={data.totals.rooms} /><Stat k="Fully funded" v={data.totals.fundedRooms} /><Stat k="Funding received" v={naira(data.totals.raisedKobo)} /><Stat k="Refunds due" v={data.totals.refundsDue} /></Grid>
      {!data.rooms.length && <Empty text="No subscription rooms yet." />}
      {data.rooms.map((r: any) => <Card key={r._id} style={{ marginTop: 10 }}>
        <Spread style={{ alignItems: 'flex-start' }}><View style={{ flex: 1 }}><T v="h3">{r.name}</T><T v="small">{r.product} · {r.plan} · {r.members}/{r.capacity} members</T></View><View style={{ alignItems: 'flex-end' }}><StatusChip s={r.status} /><T v="tiny">{words(r.purchaseStatus || '')}</T></View></Spread>
        <View style={{ marginTop: 10 }}><ProgressBar value={Math.round(((r.raisedKobo || 0) / (r.fundingTargetKobo || 1)) * 100)} /></View><Spread style={{ marginTop: 6 }}><T v="tiny">{naira(r.raisedKobo)} of {naira(r.fundingTargetKobo || 0)} · {r.paidMembers} paid</T>{r.refundsDue > 0 && <T v="tiny" style={{ color: colors.warnText, fontFamily: fonts.bold }}>{r.refundsDue} refund(s) due</T>}</Spread>
        <Row style={{ marginTop: 10 }} gap={8}><Button small full={false} v="outline" title={open === r._id ? 'Hide payments' : 'Member payments'} onPress={() => setOpen(open === r._id ? null : r._id)} /><Button small full={false} v="outline" icon="chatbubbles" title="Chat" onPress={() => router.push(`/room/${r._id}`)} /></Row>
        {open === r._id && (det.data ? <View style={{ marginTop: 10 }}>{det.data.summary.members.map((mm: any) => { const c = det.data.contributions.find((x: any) => String(x.member) === String(mm.id)); return <Spread key={mm.id} style={{ paddingVertical: 8, borderTopWidth: 1, borderColor: colors.hair }}><View style={{ flex: 1 }}><T v="label">{mm.fullName}</T><T v="tiny">{naira(mm.paidKobo)} / {naira(mm.requiredKobo)}{c?.unappliedKobo ? ` · ${naira(c.unappliedKobo)} unapplied` : ''}</T></View><View style={{ alignItems: 'flex-end', gap: 4 }}><PayChip s={mm.status} />{c && (c.paidKobo + c.unappliedKobo + c.feePaidKobo > 0) && <Button small full={false} v="outline" title="Record refund" onPress={() => setAsk(c._id)} />}</View></Spread>; })}<T v="tiny" style={{ marginTop: 10, letterSpacing: 1 }}>PAYMENTS</T>{det.data.payments.map((p: any) => <Spread key={p._id} style={{ paddingVertical: 6 }}><T v="tiny" style={{ flex: 1 }} selectable>{p.customer?.fullName} · {p.providerReference}{p.flag ? ` · ${p.flag}` : ''}</T><T v="tiny">{naira(p.amount)} · {p.status}</T></Spread>)}</View> : <SkeletonList n={1} h={80} />)}
      </Card>)}</View>}</Load></View>;
}

export function Delivery() {
  const q = useQ(['a-deliv'], '/admin/delivery/rooms'); const { m, run } = useAct();
  return <View><T v="small">Shopping rooms only. The room's moderator sets the delivery fee; you check and verify it here. Subscription rooms never have delivery fees.</T><Msg m={m} />
    <Load q={q}>{(data) => !data.length ? <Empty text="No shopping rooms with delivery settings yet." /> : (data as any[]).map((r) => <Card key={r._id} style={{ marginTop: 10 }}>
      <Spread style={{ alignItems: 'flex-start' }}><View style={{ flex: 1 }}><T v="h3">{r.name}</T><T v="tiny">Moderator: {r.moderator || 'not assigned'}</T></View><View style={{ alignItems: 'flex-end' }}><StatusChip s={r.status} /><T v="tiny" style={{ color: r.verified ? '#047857' : colors.warnText, fontFamily: fonts.bold }}>{r.verified ? '✓ Verified' : r.totalFeeKobo ? 'Awaiting verification' : 'Fee not set'}</T></View></Spread>
      <Grid><Stat k={`Fee (${String(r.feeStatus).toLowerCase()})`} v={naira(r.totalFeeKobo)} /><Stat k={`Split (${r.sharedBy} members)`} v={r.method === 'EQUAL' ? 'Equal' : 'By value'} /><Stat k="Received" v={naira(r.receivedKobo)} /><Stat k="Outstanding" v={naira(r.outstandingKobo)} /></Grid>
      {!r.verified && r.totalFeeKobo ? <View style={{ marginTop: 10 }}><Button small title="Verify delivery fee" onPress={() => run(() => api(`/admin/delivery/rooms/${r._id}/verify`, { method: 'POST' }), 'Delivery fee verified', ['a-deliv'])} /></View> : null}</Card>)}</Load></View>;
}

export function Catalog() {
  const q = useQ(['a-catalog'], '/admin/catalog'); const { m, run } = useAct(); const [rate, setRate] = useState('');
  const save = (kind: string, id: string, body: any) => run(() => api(`/admin/catalog/${kind}/${id}`, { method: 'PATCH', body }), 'Saved', ['a-catalog', 'catalog']);
  const flags = (kind: string, item: any, keys: [string, string][]) => <View style={{ flexDirection: 'row', flexWrap: 'wrap', gap: 6, marginTop: 8 }}>{keys.map(([k, l]) => <Pill key={k} label={`${item[k] ? '✓ ' : ''}${l}`} on={!!item[k]} onPress={() => save(kind, item._id, { [k]: !item[k] })} />)}</View>;
  return <Load q={q}>{(d) => <View>
    <Card><T v="h3">USD → NGN exchange rate</T><T v="small">Changing the rate affects only rooms created afterwards; existing rooms keep their price snapshot. Current: ₦{Number(d.exchangeRate).toLocaleString()}</T><Input value={rate} onChangeText={(v) => setRate(v.replace(/[^0-9.]/g, ''))} keyboardType="decimal-pad" placeholder="New rate" /><View style={{ marginTop: 12 }}><Button small full={false} title="Update rate" disabled={!(Number(rate) >= 1)} onPress={() => run(() => api('/admin/catalog/rate', { method: 'PUT', body: { rate: Number(rate) } }), 'Rate updated', ['a-catalog']).then(() => setRate(''))} /></View></Card>
    <Msg m={m} />
    {d.categories.map((c: any) => <View key={c._id} style={{ marginTop: 14 }}>
      <Card><Spread><T v="h3">{c.icon || '📦'} {c.name}</T><T v="tiny">{c.kind}</T></Spread>{flags('categories', c, [['active', 'Active']])}</Card>
      {d.products.filter((p: any) => p.category === c.slug).map((p: any) => <Card key={p._id} style={{ marginTop: 8, marginLeft: 14 }}><T v="label">{p.icon || '📦'} {p.name}</T>{flags('products', p, [['active', 'Active']])}
        {d.plans.filter((pl: any) => String(pl.product) === String(p._id)).map((pl: any) => <View key={pl._id} style={{ marginTop: 10, paddingTop: 10, borderTopWidth: 1, borderColor: colors.hair, opacity: pl.active ? 1 : 0.6 }}><T v="label" style={{ fontSize: 13 }}>{pl.name}</T><T v="tiny">{pl.currency === 'USD' ? `$${(pl.officialPrice / 100).toFixed(2)}` : naira(pl.officialPrice)} · {pl.minMembers}-{pl.maxMembers} members · {words(pl.billingPeriod)}</T>{flags('plans', pl, [['active', 'Active'], ['groupEligible', 'Group sharing allowed'], ['priceVerified', 'Price verified']])}</View>)}</Card>)}
    </View>)}
    <T v="small" style={{ marginTop: 16 }}>Adding new stores, services and plans (with logos and pricing) is available in the web admin console.</T>
  </View>}</Load>;
}

export const Security = () => <TwoFactorCard />;
