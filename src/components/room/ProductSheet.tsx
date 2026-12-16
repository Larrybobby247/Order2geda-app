import React, { useState } from 'react';
import { Alert, Image, Pressable, TextInput, View } from 'react-native';
import { api, errMsg } from '@/lib/api';
import { naira, normLink, timeOf } from '@/lib/format';
import { chooseImage, uploadImage } from '@/lib/uploads';
import { colors, fonts } from '@/theme';
import { Button, Card, Icon, Input, Notice, ProgressBar, Row, Sheet, Spread, StatusChip, T, Hero } from '@/components/ui';
import { CheckoutPanel } from '@/components/PayPanels';
import * as H from '@/lib/haptics';

type Draft = { name: string; price: string; quantity: number; link: string; image: { preview: string; url: string | null } | null };
const blank: Draft = { name: '', price: '', quantity: 1, link: '', image: null };
function validate(d: Draft) {
  if (!d.name.trim()) return 'Enter the product name'; if (!(Number(d.price) > 0)) return 'Enter a valid price'; if (!(Number(d.quantity) >= 1)) return 'Quantity must be at least 1';
  const l = normLink(d.link); if (l) { try { new URL(l); } catch { return 'That product link looks invalid'; } }
  if (!d.image) return 'A product photo is required. Take or choose one.';
  if (!d.image.url) return 'Please wait for the photo to finish uploading'; return null;
}
const toItem = (d: Draft) => ({ name: d.name.trim(), price: Math.round(Number(d.price) * 100), quantity: Number(d.quantity), ...(normLink(d.link) && { productUrl: normLink(d.link) }), ...(d.image?.url && { image: d.image.url }) });
const dirty = (d: Draft) => !!(d.name || d.price || d.link || d.image);

function Photo({ image, onChange }: { image: Draft['image']; onChange: (i: Draft['image']) => void }) {
  const [err, setErr] = useState('');
  async function pick() {
    const p = await chooseImage(); if (!p) return; setErr(''); onChange({ preview: p.uri, url: null });
    try { onChange({ preview: p.uri, url: await uploadImage(p.uri, 'product') }); } catch (x) { onChange(null); setErr(errMsg(x)); }
  }
  return (
    <View>
      {image ? <View style={{ height: 150, borderRadius: 18, overflow: 'hidden', borderWidth: 1, borderColor: colors.line }}>
        <Image source={{ uri: image.preview }} style={{ width: '100%', height: '100%' }} />
        {!image.url && <View style={{ ...({ position: 'absolute', inset: 0 } as any), top: 0, bottom: 0, left: 0, right: 0, backgroundColor: 'rgba(0,0,0,.45)', alignItems: 'center', justifyContent: 'center' }}><T style={{ color: '#fff', fontFamily: fonts.semi }}>Uploading…</T></View>}
        <Pressable onPress={() => onChange(null)} accessibilityLabel="Remove photo" style={{ position: 'absolute', top: 8, right: 8, width: 34, height: 34, borderRadius: 17, backgroundColor: 'rgba(0,0,0,.6)', alignItems: 'center', justifyContent: 'center' }}><Icon name="close" size={18} color="#fff" /></Pressable>
      </View> : <Pressable onPress={pick} accessibilityRole="button" accessibilityLabel="Add a product photo" style={{ height: 110, borderRadius: 18, borderWidth: 2, borderStyle: 'dashed', borderColor: colors.brand200, backgroundColor: colors.brand50, alignItems: 'center', justifyContent: 'center', gap: 4 }}>
        <Icon name="camera" size={26} color={colors.brand700} /><T v="label" style={{ color: colors.title }}>Take or choose a photo</T><T v="tiny">Required · camera or gallery</T>
      </Pressable>}
      {err ? <T v="small" style={{ color: colors.danger, marginTop: 4 }}>{err}</T> : null}
    </View>
  );
}
const Stepper = ({ value, onChange }: { value: number; onChange: (n: number) => void }) => (
  <Row style={{ borderWidth: 1.5, borderColor: colors.line, borderRadius: 14, backgroundColor: colors.card, overflow: 'hidden', height: 50 }} gap={0}>
    <Pressable onPress={() => { H.tap(); onChange(Math.max(1, value - 1)); }} accessibilityLabel="Decrease quantity" style={{ width: 46, height: 50, alignItems: 'center', justifyContent: 'center' }}><Icon name="remove" size={18} /></Pressable>
    <TextInput style={{ flex: 1, textAlign: 'center', fontFamily: fonts.bold, fontSize: 16 }} keyboardType="number-pad" value={String(value)} onChangeText={(v) => onChange(Math.max(1, Math.min(99, Number(v.replace(/\D/g, '')) || 1)))} accessibilityLabel="Quantity" />
    <Pressable onPress={() => { H.tap(); onChange(Math.min(99, value + 1)); }} accessibilityLabel="Increase quantity" style={{ width: 46, height: 50, alignItems: 'center', justifyContent: 'center' }}><Icon name="add" size={18} /></Pressable>
  </Row>
);
const ItemForm = ({ d, setD }: { d: Draft; setD: (d: Draft) => void }) => (
  <View>
    <Input label="Product name" value={d.name} onChangeText={(v) => setD({ ...d, name: v })} placeholder="e.g. Wireless earbuds" />
    <Row gap={12} style={{ alignItems: 'flex-start' }}>
      <View style={{ flex: 1 }}><Input label="Price (₦)" value={d.price} onChangeText={(v) => setD({ ...d, price: v.replace(/[^0-9.]/g, '') })} keyboardType="decimal-pad" placeholder="5000" /></View>
      <View style={{ flex: 1, marginTop: 14 }}><T v="label">Quantity</T><View style={{ marginTop: 6 }}><Stepper value={d.quantity} onChange={(q) => setD({ ...d, quantity: q })} /></View></View>
    </Row>
    <Input label="Product link (optional)" icon="link" value={d.link} onChangeText={(v) => setD({ ...d, link: v })} placeholder="Paste the Temu / Shein / AliExpress link" autoCapitalize="none" keyboardType="url" autoCorrect={false} />
    <View style={{ marginTop: 14 }}><T v="label" style={{ marginBottom: 6 }}>Product photo (required)</T><Photo image={d.image} onChange={(image) => setD({ ...d, image })} /></View>
  </View>
);

function DraftRow({ p, onChanged, locked }: { p: any; onChanged: () => void; locked: boolean }) {
  const [edit, setEdit] = useState(false); const [err, setErr] = useState(''); const [busy, setBusy] = useState(false);
  const [f, setF] = useState<Draft>({ name: p.name, price: String(p.price / 100), quantity: p.quantity, link: p.productUrl || '', image: p.image ? { preview: p.image, url: p.image } : null });
  async function save() { const e = validate(f); if (e) return setErr(e); if (busy) return; setBusy(true); try { await api(`/rooms/products/${p._id}`, { method: 'PATCH', body: toItem(f) }); setEdit(false); setErr(''); onChanged(); } catch (x) { setErr(errMsg(x)); } finally { setBusy(false); } }
  const del = () => Alert.alert('Remove item?', `Remove "${p.name}" from your list?`, [{ text: 'Cancel', style: 'cancel' }, { text: 'Remove', style: 'destructive', onPress: async () => { try { await api(`/rooms/products/${p._id}`, { method: 'DELETE' }); H.warn(); onChanged(); } catch (x) { setErr(errMsg(x)); } } }]);
  if (edit) return <Card style={{ borderColor: colors.brand200, backgroundColor: colors.brand50 }}><ItemForm d={f} setD={setF} />{err ? <T v="small" style={{ color: colors.danger, marginTop: 8 }}>{err}</T> : null}<Row style={{ marginTop: 14 }}><View style={{ flex: 1 }}><Button small title="Save changes" busy={busy} onPress={save} /></View><Button small v="outline" full={false} title="Cancel" onPress={() => { setEdit(false); setErr(''); }} /></Row></Card>;
  return (
    <Card pad={false} style={{ padding: 12 }}><Row>
      {p.image ? <Image source={{ uri: p.image }} style={{ width: 56, height: 56, borderRadius: 14 }} /> : <View style={{ width: 56, height: 56, borderRadius: 14, backgroundColor: colors.brand100, alignItems: 'center', justifyContent: 'center' }}><T style={{ fontSize: 24 }}>🛍️</T></View>}
      <View style={{ flex: 1 }}><T v="h3" numberOfLines={1}>{p.name}</T><T v="small">{p.quantity} × {naira(p.price)}</T>{err ? <T v="tiny" style={{ color: colors.danger }}>{err}</T> : null}</View>
      <View style={{ alignItems: 'flex-end' }}><T v="label">{naira(p.price * p.quantity)}</T>{!locked && <Row style={{ marginTop: 6 }} gap={6}>
        <Pressable accessibilityLabel="Edit item" onPress={() => setEdit(true)} style={{ width: 34, height: 34, borderRadius: 10, backgroundColor: colors.brand100, alignItems: 'center', justifyContent: 'center' }}><Icon name="pencil" size={15} color={colors.brand700} /></Pressable>
        <Pressable accessibilityLabel="Delete item" onPress={del} style={{ width: 34, height: 34, borderRadius: 10, backgroundColor: colors.dangerBg, alignItems: 'center', justifyContent: 'center' }}><Icon name="trash" size={15} color={colors.danger} /></Pressable></Row>}</View>
    </Row></Card>
  );
}

export function ProductSheet({ room, mine, cart, open, onClose, onChanged }: { room: any; mine: any[]; cart: any; open: boolean; onClose: () => void; onChanged: () => void }) {
  const roomOpen = room.status === 'OPEN'; const drafts = cart?.items || []; const paid = mine.filter((p) => p.status === 'ACTIVE' && p.locked);
  const [tab, setTab] = useState<'add' | 'list'>(drafts.length ? 'list' : 'add'); const [view, setView] = useState<'list' | 'checkout'>('list');
  const [d, setD] = useState<Draft>(blank); const [staged, setStaged] = useState<{ item: any; preview?: string }[]>([]); const [err, setErr] = useState(''); const [busy, setBusy] = useState(false); const [done, setDone] = useState(0);
  const inFlight = cart?.pending; const left = cart?.capacity?.remaining ?? Math.max(0, room.closingThreshold - room.acceptedProductTotal); const pct = Math.min(100, Math.round((room.acceptedProductTotal / room.closingThreshold) * 100));
  const uploading = !!d.image && !d.image.url; const count = staged.length + (dirty(d) ? 1 : 0);
  const addAnother = () => { const e = validate(d); if (e) return setErr(e); setStaged([...staged, { item: toItem(d), preview: d.image?.preview }]); setD(blank); setErr(''); H.tap(); };
  async function addAll() {
    if (busy) return; let list = staged.map((x) => x.item);
    if (dirty(d)) { const e = validate(d); if (e) return setErr(e); list = [...list, toItem(d)]; }
    if (!list.length) return setErr('Add at least one item first');
    setBusy(true); setErr('');
    try { await api(`/rooms/${room._id}/products`, { method: 'POST', body: { items: list } }); setStaged([]); setD(blank); setDone(list.length); H.success(); onChanged(); setTimeout(() => { setDone(0); setTab('list'); }, 1300); } catch (x) { setErr(errMsg(x)); } finally { setBusy(false); }
  }
  async function cancelPay() { try { await api(`/orders/${inFlight._id}/cancel-payment`, { method: 'POST' }); onChanged(); } catch (x) { setErr(errMsg(x)); } }
  const footer = view === 'checkout' ? undefined : tab === 'add' && roomOpen && !done ? (
    <View style={{ gap: 10 }}>{err ? <Notice tone="err" text={err} /> : null}
      <Row><View style={{ flex: 1 }}><Button v="outline" small icon="add" title="Add another" disabled={busy || uploading} onPress={addAnother} /></View><View style={{ flex: 1.2 }}><Button small icon="bag-handle" title={`Add all${count ? ` (${count})` : ''}`} busy={busy} disabled={uploading || count === 0} onPress={addAll} /></View></Row></View>
  ) : tab === 'list' && roomOpen && drafts.length ? <Button icon="card" title={`Confirm & pay ${naira(cart.summary.total)}`} onPress={() => setView('checkout')} /> : undefined;
  return (
    <Sheet open={open} onClose={onClose} title={view === 'checkout' ? 'Confirm & pay' : roomOpen ? 'Your products' : 'Your items'} subtitle={room.name} footer={footer}>
      {view === 'checkout' ? <CheckoutPanel roomId={room._id} cart={cart} onBack={() => setView('list')} /> : <>
        <Hero style={{ padding: 16 }}><Spread><T v="tiny" style={{ color: colors.brand200 }}>{naira(room.acceptedProductTotal)} paid of {naira(room.closingThreshold)}</T><T style={{ color: '#fff', fontFamily: fonts.bold }}>{pct}%</T></Spread><View style={{ marginTop: 8 }}><ProgressBar value={pct} dark /></View><T v="tiny" style={{ color: 'rgba(209,250,229,.85)', marginTop: 8 }}>{roomOpen ? `Only paid items fill the room. ${naira(left)} still needed. Add your items, then pay once your list is ready.` : 'This room has closed. Unpaid items were removed.'}</T></Hero>
        <Row style={{ marginTop: 14, backgroundColor: colors.sunk, borderRadius: 16, padding: 4 }} gap={4}>{([['add', 'Add items'], ['list', `My list (${drafts.length + paid.length})`]] as const).map(([k, l]) => <Pressable key={k} onPress={() => setTab(k)} style={{ flex: 1, paddingVertical: 10, borderRadius: 12, alignItems: 'center', backgroundColor: tab === k ? '#fff' : 'transparent' }}><T v="label" style={{ color: tab === k ? colors.dark : colors.muted }}>{l}</T></Pressable>)}</Row>
        {tab === 'add' && (!roomOpen ? <View style={{ marginTop: 16 }}><Notice text="This room is closed, so new items can't be added." /></View> : done ? <View style={{ alignItems: 'center', padding: 36 }}><View style={{ width: 64, height: 64, borderRadius: 32, backgroundColor: colors.brand100, alignItems: 'center', justifyContent: 'center' }}><Icon name="checkmark" size={32} color={colors.brand700} /></View><T v="h2" style={{ marginTop: 12 }}>{done} {done === 1 ? 'item' : 'items'} added</T><T v="small" style={{ textAlign: 'center' }}>Review them, then confirm & pay when you're ready.</T></View> : <View>
          <ItemForm d={d} setD={setD} />
          {staged.length > 0 && <View style={{ marginTop: 18 }}><T v="tiny" style={{ letterSpacing: 1 }}>READY TO ADD ({staged.length}) · {naira(staged.reduce((s, x) => s + x.item.price * x.item.quantity, 0))}</T>{staged.map((x, i) => <Row key={i} style={{ marginTop: 8, backgroundColor: colors.brand50, borderRadius: 14, padding: 10 }}>{x.preview ? <Image source={{ uri: x.preview }} style={{ width: 40, height: 40, borderRadius: 10 }} /> : <T style={{ fontSize: 22 }}>🛍️</T>}<View style={{ flex: 1 }}><T v="label" numberOfLines={1}>{x.item.name}</T><T v="tiny">{x.item.quantity} × {naira(x.item.price)}</T></View><Pressable accessibilityLabel="Remove" onPress={() => setStaged(staged.filter((_, j) => j !== i))}><Icon name="close" size={18} color={colors.faint} /></Pressable></Row>)}</View>}
        </View>)}
        {tab === 'list' && <View style={{ marginTop: 16, gap: 12 }}>
          {inFlight && <Notice icon="time" text={<>Payment in progress. Your items are held until {timeOf(inFlight.reservedUntil)}. It will update automatically.{'  '}<T v="label" style={{ color: colors.warnText, textDecorationLine: 'underline' }} onPress={cancelPay}>Cancel payment & edit</T></>} />}
          {err ? <Notice tone="err" text={err} /> : null}
          {drafts.length > 0 && <View style={{ gap: 10 }}><T v="tiny" style={{ letterSpacing: 1 }}>READY TO PAY · NOT YET COUNTED</T>{drafts.map((p: any) => <DraftRow key={p._id} p={p} onChanged={onChanged} locked={!roomOpen || !!inFlight} />)}<Card style={{ backgroundColor: colors.brand50 }}><Spread><T v="label">Subtotal</T><T v="h2" style={{ color: colors.title }}>{naira(cart.summary.productSubtotal)}</T></Spread></Card></View>}
          {paid.length > 0 && <View style={{ gap: 8 }}><Row gap={4}><Icon name="lock-closed" size={12} color={colors.faint} /><T v="tiny" style={{ letterSpacing: 1 }}>PAID AND LOCKED</T></Row>{paid.map((p: any) => <Row key={p._id} style={{ backgroundColor: 'rgba(236,253,245,.7)', borderWidth: 1, borderColor: '#D1FAE5', borderRadius: 16, padding: 10 }}>{p.image ? <Image source={{ uri: p.image }} style={{ width: 48, height: 48, borderRadius: 12 }} /> : <T style={{ fontSize: 22 }}>🛍️</T>}<View style={{ flex: 1 }}><T v="label" numberOfLines={1}>{p.name}</T><T v="tiny">{p.quantity} × {naira(p.price)}</T></View><View style={{ alignItems: 'flex-end', gap: 4 }}><T v="label">{naira(p.price * p.quantity)}</T><StatusChip s="PAID" /></View></Row>)}<T v="small">Paid items can't be edited. To buy something else, add a new item and pay for it separately.</T></View>}
          {!drafts.length && !paid.length && <View style={{ alignItems: 'center', paddingVertical: 28 }}><T style={{ fontSize: 40 }}>🛍️</T><T v="small" style={{ marginTop: 6 }}>Nothing here yet.</T>{roomOpen && <View style={{ marginTop: 12 }}><Button small full={false} title="Add your first item" onPress={() => setTab('add')} /></View>}</View>}
          {roomOpen && !drafts.length && paid.length > 0 && <Button v="outline" title="+ Add another item" onPress={() => setTab('add')} />}
        </View>}
      </>}
    </Sheet>
  );
}
