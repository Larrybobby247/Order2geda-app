import React, { useEffect, useState } from 'react';
import { Pressable, Share, View } from 'react-native';
import { router } from 'expo-router';
import * as Clipboard from 'expo-clipboard';
import { useQuery } from '@tanstack/react-query';
import { Button, Card, Empty, Hero, Icon, Input, Notice, Screen, Skeleton, SkeletonList, Spread, T, Row, BrandIcon, Press } from '@/components/ui';
import { Header } from '@/components/Header';
import { Picker } from '@/components/Picker';
import { LocationField } from '@/components/LocationField';
import { api, errMsg } from '@/lib/api';
import { naira } from '@/lib/format';
import { locLabel } from '@/lib/locations';
import { useAuth } from '@/lib/auth';
import { WEB_URL } from '@/config/env';
import { colors, fonts } from '@/theme';
import * as H from '@/lib/haptics';

const CATS = ['Fashion', 'Electronics', 'Home and Living', 'Beauty', 'Accessories', 'General Shopping'];
const PERIOD: any = { MONTHLY: 'Monthly', QUARTERLY: '3 months', SEMI_ANNUAL: '6 months', YEARLY: 'Yearly', ONE_TIME: 'One-time' };
const BILLING: any = { MONTHLY: 'month', QUARTERLY: '3 months', SEMI_ANNUAL: '6 months', YEARLY: 'year', ONE_TIME: 'one-time' };
const baseName = (n: string) => n.replace(/\s*\((monthly|quarterly|yearly|annual)\)\s*$/i, '');
const officialPrice = (p: any) => (p.currency === 'USD' ? `$${(p.officialPrice / 100).toFixed(2)}` : naira(p.officialPrice));

const Choice = ({ on, onPress, disabled, children }: any) => <Press onPress={onPress} disabled={disabled} style={{ borderRadius: 18, borderWidth: 2, borderColor: on ? colors.brand : colors.line, backgroundColor: on ? colors.brand50 : colors.card, padding: 14 }}>{children}</Press>;
function Capacity({ value, onChange, min = 2, max = 10 }: any) {
  return <View style={{ marginTop: 16 }}><T v="label"><Icon name="people" size={14} /> Room size <T v="small">(you count as member #1)</T></T>
    <View style={{ flexDirection: 'row', flexWrap: 'wrap', gap: 8, marginTop: 8 }}>{Array.from({ length: 9 }, (_, i) => i + 2).map((n) => { const off = n < min || n > max; return <Pressable key={n} disabled={off} onPress={() => { H.tap(); onChange(n); }} accessibilityState={{ selected: value === n, disabled: off }} style={{ width: '18%', paddingVertical: 12, borderRadius: 16, borderWidth: 2, alignItems: 'center', borderColor: value === n ? colors.brand : colors.line, backgroundColor: value === n ? colors.brand50 : colors.card, opacity: off ? 0.3 : 1 }}><T v="label">{n}</T></Pressable>; })}</View></View>;
}
const Rows = ({ list }: { list: [string, any][] }) => <View>{list.map(([k, v]) => <Spread key={k} style={{ paddingVertical: 8, borderBottomWidth: 1, borderColor: colors.hair }}><T v="small">{k}</T><T v="label" style={{ textAlign: 'right', flexShrink: 1 }}>{String(v)}</T></Spread>)}</View>;

export default function CreateRoom() {
  const { me } = useAuth(); const cq = useQuery({ queryKey: ['catalog'], queryFn: () => api('/catalog'), staleTime: 60000 });
  const [step, setStep] = useState(0); const [cat, setCat] = useState<any>(null); const [prod, setProd] = useState<any>(null); const [plan, setPlan] = useState<any>(null); const [choice, setChoice] = useState<any>({});
  const [f, setF] = useState<any>({ name: '', category: 'General Shopping', description: '', orderNaira: '30000', capacity: 10, visibility: 'PUBLIC', state: '', area: '' });
  const [err, setErr] = useState(''); const [busy, setBusy] = useState(false); const [invite, setInvite] = useState<{ id: string; link: string } | null>(null); const [copied, setCopied] = useState(false); const [email, setEmail] = useState(''); const [msg, setMsg] = useState('');
  useEffect(() => { const l = me?.location; if (l?.state) setF((x: any) => (x.state ? x : { ...x, state: l.state, area: l.area || '' })); }, [me?.location?.state]);
  const set = (k: string, v: any) => setF((x: any) => ({ ...x, [k]: v })); const lim = cq.data?.limits || { minPhysicalOrderKobo: 2000000, capacityMin: 2, capacityMax: 10, capacityDefault: 10 };
  const sub = cat?.kind === 'SUBSCRIPTION'; const steps = !cat ? ['Category'] : sub ? ['Category', 'Service', 'Plan', 'Room', 'Review'] : ['Category', 'Store', 'Basics', 'Order', 'Visibility', 'Review'];
  const lo = plan ? Math.max(2, plan.minMembers) : 2; const hi = plan ? Math.min(10, plan.maxMembers) : 10;
  const quote = useQuery({ queryKey: ['quote', plan?._id, f.capacity], queryFn: () => api(`/catalog/plans/${plan._id}/quote?capacity=${f.capacity}`), enabled: sub && !!plan && step >= 3, retry: false });
  const orderNaira = Number(f.orderNaira) || 0; const target = Math.round(orderNaira * 100); const threshold = target + Math.round(target * 0.05);
  const pickCat = (c: any) => { setCat(c); setProd(null); setPlan(null); setErr(''); setStep(1); setF((x: any) => ({ ...x, capacity: lim.capacityDefault })); };
  const pickPlan = (p: any) => { setPlan(p); setF((x: any) => ({ ...x, capacity: Math.min(Math.max(x.capacity, Math.max(2, p.minMembers)), Math.min(10, p.maxMembers)) })); setErr(''); };
  const name = steps[step];
  const samePlan = (a: any, b: any) => (a.planGroup || a._id) === (b.planGroup || b._id); const byLength = (a: any, b: any) => a.durationMonths - b.durationMonths;
  const groups: any[] = prod && sub ? Object.values(prod.plans.reduce((m: any, p: any) => { const k = p.planGroup || p._id; (m[k] ||= { key: k, variants: [] }).variants.push(p); return m; }, {})).map((g: any) => ({ ...g, variants: g.variants.sort(byLength) })) : [];
  const variants: any[] = plan && prod ? prod.plans.filter((p: any) => samePlan(p, plan)).sort(byLength) : [];
  function next() {
    setErr('');
    if (name === 'Store' && !prod) return setErr('Choose a store'); if (name === 'Service' && !prod) return setErr('Choose a service'); if (name === 'Plan' && !plan) return setErr('Choose a plan');
    if (name === 'Basics' && f.name.trim().length < 3) return setErr('Give your room a name (3+ characters)');
    if (name === 'Basics' && (!f.state || f.area.trim().length < 2)) return setErr('Choose the state and area this room is for, so nearby members can find it');
    if (name === 'Order' && target < lim.minPhysicalOrderKobo) return setErr(`The estimated order value must be at least ${naira(lim.minPhysicalOrderKobo)}. Delivery fees are not counted.`);
    H.tap(); setStep(step + 1);
  }
  async function submit() {
    if (busy) return; setBusy(true); setErr('');
    try {
      const body = sub ? { roomType: 'SUBSCRIPTION', planId: plan._id, capacity: f.capacity, visibility: f.visibility, ...(f.name.trim() && { name: f.name.trim() }), ...(f.description && { description: f.description }) }
        : { name: f.name.trim(), shoppingPlatform: prod.name, category: f.category, description: f.description || undefined, visibility: f.visibility, targetAmount: target, capacity: f.capacity, state: f.state, area: f.area.trim() };
      const { room, inviteToken } = await api('/rooms', { method: 'POST', body }); H.success();
      if (inviteToken) setInvite({ id: room._id, link: `${WEB_URL}/invite/${inviteToken}` }); else router.replace(`/room/${room._id}`);
    } catch (x) { H.fail(); setErr(errMsg(x)); } finally { setBusy(false); }
  }
  const q = quote.data;

  if (invite) return (
    <Screen edges={['top', 'bottom']}><View style={{ paddingTop: 30 }}><Card style={{ alignItems: 'center', padding: 26 }}>
      <View style={{ width: 66, height: 66, borderRadius: 33, backgroundColor: colors.brand100, alignItems: 'center', justifyContent: 'center' }}><Icon name="lock-closed" size={28} color={colors.brand700} /></View>
      <T v="h1" style={{ marginTop: 14 }}>Private room created</T><T v="small" style={{ textAlign: 'center', marginTop: 4 }}>Share this invitation link. It expires in 7 days.</T>
      <T selectable v="small" style={{ marginTop: 14, backgroundColor: colors.sunk, borderWidth: 1, borderColor: colors.line, borderRadius: 12, padding: 12, color: colors.ink }}>{invite.link}</T>
      <View style={{ alignSelf: 'stretch', gap: 10, marginTop: 14 }}>
        <Button icon="copy" title={copied ? 'Copied!' : 'Copy link'} onPress={async () => { await Clipboard.setStringAsync(invite.link); setCopied(true); H.success(); }} />
        <Button icon="share-outline" v="outline" title="Share invitation" onPress={() => Share.share({ message: `Join my Order2Geda room: ${invite.link}` })} />
      </View>
      <View style={{ alignSelf: 'stretch' }}><Input value={email} onChangeText={setEmail} placeholder="Or email an invite" keyboardType="email-address" autoCapitalize="none" icon="mail-outline" />
        <View style={{ marginTop: 10 }}><Button small v="soft" title="Send email invite" disabled={!email.includes('@')} onPress={async () => { try { await api(`/rooms/${invite.id}/invite/email`, { method: 'POST', body: { email } }); setMsg('Invitation emailed. (It replaces the link above.)'); setEmail(''); } catch (x) { setMsg(errMsg(x)); } }} /></View></View>
      {msg ? <T v="small" style={{ marginTop: 8 }}>{msg}</T> : null}
      <View style={{ marginTop: 14 }}><Button v="ghost" title="Open room →" onPress={() => router.replace(`/room/${invite.id}`)} /></View>
    </Card></View></Screen>
  );

  const visibility = <View style={{ gap: 10, marginTop: 8 }}>{[['PUBLIC', 'globe-outline', 'Public', 'Anyone can discover and join your room.'], ['PRIVATE', 'lock-closed-outline', 'Private', 'Hidden from discovery. Join by secure invitation link only.']].map(([v, ic, t, d]) => <Choice key={v} on={f.visibility === v} onPress={() => set('visibility', v)}><Row gap={12}><View style={{ width: 44, height: 44, borderRadius: 14, backgroundColor: f.visibility === v ? colors.brand : colors.sunk, alignItems: 'center', justifyContent: 'center' }}><Icon name={ic as any} size={20} color={f.visibility === v ? '#fff' : colors.muted} /></View><View style={{ flex: 1 }}><T v="h3">{t}</T><T v="small">{d}</T></View></Row></Choice>)}</View>;

  return (
    <Screen pad={false} edges={['top', 'bottom']}>
      <Header back title={!cat ? 'Create a room' : sub ? `Create a ${cat.name} room` : 'Create a shopping room'} />
      <View style={{ padding: 16 }}>
        <Row style={{ marginBottom: 16 }} gap={4}>{steps.map((l, i) => <View key={l} style={{ flex: 1, alignItems: 'center' }}><View style={{ height: 6, alignSelf: 'stretch', borderRadius: 3, backgroundColor: step >= i ? colors.brand : colors.line }} /><T v="tiny" style={{ marginTop: 4, color: step === i ? colors.dark : colors.faint, fontFamily: step === i ? fonts.bold : fonts.medium }}>{l}</T></View>)}</Row>
        <Card>
          {step === 0 && <>
            <T v="small">What would you like to buy together?</T>
            {cq.isLoading ? <View style={{ marginTop: 12 }}><SkeletonList n={3} h={80} /></View> : cq.error ? <T style={{ color: colors.danger, marginTop: 8 }}>{errMsg(cq.error)}</T> : !cq.data.categories.length ? <Empty text="No categories are available right now." /> :
              <View style={{ gap: 10, marginTop: 12 }}>{cq.data.categories.map((c: any) => <Press key={c.slug} onPress={() => pickCat(c)} style={{ borderRadius: 18, borderWidth: 2, borderColor: colors.line, padding: 14, flexDirection: 'row', gap: 12, alignItems: 'center' }}><BrandIcon logo={c.logo} emoji={c.icon || '📦'} name={c.name} size={48} /><View style={{ flex: 1 }}><T v="h3" style={{ color: colors.title }}>{c.name}</T><T v="small">{c.description}</T></View><Icon name="chevron-forward" size={18} color={colors.faint} /></Press>)}</View>}</>}
          {(name === 'Store' || name === 'Service') && <>
            <T v="label">{sub ? 'Choose a service' : 'Choose a store'}</T>
            {!cat.products.length ? <T v="small" style={{ marginTop: 8 }}>Nothing is available in this category yet.</T> : <View style={{ flexDirection: 'row', flexWrap: 'wrap', gap: 10, marginTop: 10 }}>{cat.products.map((p: any) => { const none = sub && !p.plans.length; return <View key={p._id} style={{ width: '48%' }}><Choice on={prod?._id === p._id} disabled={none} onPress={() => { setProd(p); setPlan(null); }}><BrandIcon logo={p.logo} emoji={p.icon || '📦'} name={p.name} size={44} /><T v="h3" style={{ marginTop: 6 }}>{p.name}</T>{sub && <T v="small">{none ? 'No plans yet' : `${p.plans.length} plan${p.plans.length === 1 ? '' : 's'}`}</T>}</Choice></View>; })}</View>}</>}
          {name === 'Plan' && <>
            <T v="label">Choose a {prod.name} plan</T>
            <View style={{ gap: 12, marginTop: 10 }}>{groups.map((g) => {
              const sel = !!plan && g.variants.some((v: any) => v._id === plan._id); const cur = sel ? plan : g.variants.find((v: any) => v._id === choice[g.key]) || g.variants.find((v: any) => v.available) || g.variants[0]; const usable = g.variants.some((v: any) => v.available);
              return <View key={g.key} style={{ borderRadius: 18, borderWidth: 2, borderColor: sel ? colors.brand : colors.line, backgroundColor: sel ? colors.brand50 : colors.card, opacity: usable ? 1 : 0.55 }}>
                <Pressable disabled={!cur.available} onPress={() => pickPlan(cur)} style={{ padding: 14 }}>
                  <Spread><T v="h3" style={{ flex: 1 }} numberOfLines={1}>{baseName(cur.name)}</T><View style={{ alignItems: 'flex-end' }}><T v="h3" style={{ color: colors.title }}>{naira(cur.convertedKobo)}</T><T v="tiny">per {BILLING[cur.billingPeriod] || 'period'}</T></View></Spread>
                  <T v="small" style={{ marginTop: 6 }}>Official price: {officialPrice(cur)}{cur.currency === 'USD' ? ` × ₦${Number(cur.exchangeRate).toLocaleString()}` : ''} · {cur.minMembers}-{cur.maxMembers} members{cur.billingPeriod === 'YEARLY' ? ` · about ${naira(Math.round(cur.convertedKobo / 12))}/month` : ''}</T>
                  {cur.sharingNotes ? <View style={{ marginTop: 8 }}><Notice text={cur.sharingNotes} icon="information-circle" /></View> : null}{!cur.available ? <T v="small" style={{ color: colors.danger, marginTop: 8 }}>{cur.unavailableReason}</T> : null}
                </Pressable>
                {g.variants.length > 1 && <View style={{ paddingHorizontal: 14, paddingBottom: 14 }}><T v="tiny" style={{ marginBottom: 6 }}>Billing period</T><Row gap={8}>{g.variants.map((v: any) => <Pressable key={v._id} disabled={!v.available} onPress={() => { setChoice((c: any) => ({ ...c, [g.key]: v._id })); pickPlan(v); }} style={{ flex: 1, borderRadius: 12, borderWidth: 2, paddingVertical: 8, alignItems: 'center', borderColor: cur._id === v._id ? colors.brand : colors.line, backgroundColor: colors.card, opacity: v.available ? 1 : 0.4 }}><T v="label" style={{ fontSize: 12 }}>{PERIOD[v.billingPeriod] || v.billingPeriod}</T><T v="tiny">{naira(v.convertedKobo)}</T></Pressable>)}</Row></View>}
              </View>;
            })}</View>
            <T v="small" style={{ marginTop: 10 }}>Prices are set by Order2geda from the provider's official pricing. You can't change them.</T></>}
          {name === 'Basics' && <>
            <Input label="Room name" value={f.name} onChangeText={(v) => set('name', v)} placeholder={`e.g. ${prod.name} Home Haul`} style={{ marginTop: 0 }} />
            <Picker label="Category" value={f.category} options={CATS} onChange={(v) => set('category', v)} />
            <View style={{ backgroundColor: colors.brand50, borderRadius: 18, borderWidth: 1, borderColor: colors.brand100, padding: 14, marginTop: 16 }}><T v="h3">Where is this room for?</T><T v="small">Members in this state and area will see your room first.</T><LocationField value={{ state: f.state, area: f.area }} onChange={(l) => setF((x: any) => ({ ...x, ...l }))} /></View>
            <Input label="Description (optional)" multiline value={f.description} onChangeText={(v) => set('description', v)} /></>}
          {name === 'Order' && <>
            <Input label="Estimated total order value (₦)" value={f.orderNaira} onChangeText={(v) => set('orderNaira', v.replace(/[^0-9]/g, ''))} keyboardType="number-pad" hint={`Minimum ${naira(lim.minPhysicalOrderKobo)}. Delivery is not counted.`} style={{ marginTop: 0 }} />
            <Card style={{ marginTop: 14, backgroundColor: colors.brand50 }}><Spread><T v="small">Original target</T><T v="label">{naira(target)}</T></Spread><Spread style={{ marginTop: 4 }}><T v="small">Closing buffer</T><T v="label">5%</T></Spread><Spread style={{ marginTop: 8, paddingTop: 8, borderTopWidth: 1, borderColor: colors.brand200 }}><T v="label">Room closes at</T><T v="h2" style={{ color: colors.title }}>{naira(threshold)}</T></Spread></Card>
            <Capacity value={f.capacity} onChange={(n: number) => set('capacity', n)} min={lim.capacityMin} max={lim.capacityMax} />
            <View style={{ marginTop: 14 }}><Notice tone="info" icon="information-circle" text="Delivery is billed separately after the room closes. Your moderator manages the delivery fee and how it is shared." /></View></>}
          {name === 'Room' && <>
            {variants.length > 1 && <View><T v="label">Billing period</T><Row gap={8} style={{ marginTop: 8 }}>{variants.map((v: any) => <Pressable key={v._id} disabled={!v.available} onPress={() => pickPlan(v)} style={{ flex: 1, borderRadius: 12, borderWidth: 2, paddingVertical: 10, alignItems: 'center', borderColor: plan._id === v._id ? colors.brand : colors.line, backgroundColor: plan._id === v._id ? colors.brand50 : colors.card, opacity: v.available ? 1 : 0.4 }}><T v="label">{PERIOD[v.billingPeriod] || v.billingPeriod}</T><T v="tiny">{naira(v.convertedKobo)}</T></Pressable>)}</Row></View>}
            <Capacity value={f.capacity} onChange={(n: number) => set('capacity', n)} min={lo} max={hi} />
            <View style={{ marginTop: 14 }}>{quote.isLoading ? <Skeleton h={130} /> : quote.error ? <T style={{ color: colors.danger }}>{errMsg(quote.error)}</T> : q && <Hero style={{ alignItems: 'center' }}><T v="tiny" style={{ color: colors.brand200, letterSpacing: 1.5 }}>EACH MEMBER PAYS</T><T style={{ color: '#fff', fontFamily: fonts.black, fontSize: 36 }}>{naira(q.perMemberKobo)}</T><T v="tiny" style={{ color: 'rgba(209,250,229,.85)' }}>for {f.capacity} members · {BILLING[plan.billingPeriod] ? `per ${BILLING[plan.billingPeriod]}` : ''}</T></Hero>}</View>
            {q && <View style={{ marginTop: 10 }}><Rows list={[['Service', prod.name], ['Plan', baseName(plan.name)], ['Billing', PERIOD[plan.billingPeriod] || plan.billingPeriod], ['Official price', `${officialPrice(plan)}${plan.currency === 'USD' ? ` × ₦${Number(q.exchangeRate).toLocaleString()}` : ''}`], ['Total subscription cost', naira(q.totalKobo)], ['Members', f.capacity], ['Duration', plan.durationMonths ? `${plan.durationMonths} month${plan.durationMonths > 1 ? 's' : ''}` : 'One-time']]} /></View>}
            <Input label="Room name (optional)" value={f.name} onChangeText={(v) => set('name', v)} placeholder={`${plan.name} group`} />{visibility}</>}
          {name === 'Visibility' && visibility}
          {name === 'Review' && (sub ? (q ? <Rows list={[['Service', prod.name], ['Plan', baseName(plan.name)], ['Billing', PERIOD[plan.billingPeriod] || plan.billingPeriod], ['Total cost', naira(q.totalKobo)], ['Members', f.capacity], ['Each pays', naira(q.perMemberKobo)], ['Funding target', naira(q.fundingTargetKobo)], ['Visibility', f.visibility]]} /> : <Skeleton h={160} />) : <Rows list={[['Name', f.name], ['Store', prod.name], ['Category', f.category], ['Location', locLabel({ state: f.state, area: f.area })], ['Est. order value', naira(target)], ['Closes at', naira(threshold)], ['Members', f.capacity], ['Visibility', f.visibility]]} />)}
          {sub && name === 'Review' && <View style={{ marginTop: 12 }}><Notice tone="info" text="Each member pays their share; the subscription is only bought by the moderator once the room is fully funded." /></View>}
          {err ? <View style={{ marginTop: 14 }}><Notice tone="err" text={err} /></View> : null}
          {step > 0 && <Row style={{ marginTop: 18 }}><Button v="outline" full={false} title="Back" onPress={() => { setErr(''); setStep(step - 1); }} /><View style={{ flex: 1 }}>{name !== 'Review' ? <Button title="Continue" onPress={next} /> : <Button title="Create room" busy={busy} disabled={sub && !q} onPress={submit} />}</View></Row>}
        </Card>
      </View>
    </Screen>
  );
}
