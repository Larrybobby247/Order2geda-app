import React, { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import { ActivityIndicator, Alert, AppState, FlatList, Image, KeyboardAvoidingView, Modal, Platform, Pressable, StyleSheet, Text, TextInput, View } from 'react-native';
import { router, useLocalSearchParams } from 'expo-router';
import { StatusBar } from 'expo-status-bar';
import * as Clipboard from 'expo-clipboard';
import { useQuery, useQueryClient } from '@tanstack/react-query';
import { SafeAreaView, useSafeAreaInsets } from 'react-native-safe-area-context';
import { LinearGradient } from 'expo-linear-gradient';
import { useAuth } from '@/lib/auth';
import { useSocket } from '@/lib/realtime';
import { api, errMsg } from '@/lib/api';
import { drafts } from '@/lib/storage';
import { chooseImage, uploadImage } from '@/lib/uploads';
import { naira, pctOf, timeOf } from '@/lib/format';
import { useKeyboard } from '@/hooks/useKeyboard';
import { useBrand } from '@/hooks/useBrand';
import { colors, fonts } from '@/theme';
import { Avatar, BrandIcon, Button, Card, Empty, ErrorState, Hero, Icon, Notice, ProgressBar, Row, Sheet, Skeleton, Spread, StatusChip, T } from '@/components/ui';
import { MessageRow } from '@/components/room/MessageRow';
import { ProductSheet } from '@/components/room/ProductSheet';
import { CommunicationControl, DeliverySheet, FundingCard, MemberPayments, PaymentSheet, PurchaseControls, SubscriptionHeaderAction, useFunding } from '@/components/room/panels';
import * as H from '@/lib/haptics';

const BG = '#032F25';

/* ---------------- Not a member yet: preview + join ---------------- */
function Preview({ room, refresh }: { room: any; refresh: () => void }) {
  const brand = useBrand(room.shoppingPlatform); const [err, setErr] = useState(''); const [busy, setBusy] = useState(false);
  const open = room.status === 'OPEN'; const pct = pctOf(room.acceptedProductTotal, room.closingThreshold); const members = room.participants?.length ?? 0; const full = !!room.capacity && members >= room.capacity;
  const join = async () => { if (busy) return; setBusy(true); setErr(''); try { await api(`/rooms/${room._id}/join`, { method: 'POST' }); H.success(); refresh(); } catch (x) { setErr(errMsg(x)); } finally { setBusy(false); } };
  const sub = room.roomType === 'SUBSCRIPTION';
  return (
    <SafeAreaView style={{ flex: 1, backgroundColor: colors.bg }}>
      <View style={{ padding: 12 }}><Pressable onPress={() => (router.canGoBack() ? router.back() : router.replace('/(tabs)/discover'))} accessibilityLabel="Back" style={{ flexDirection: 'row', alignItems: 'center', gap: 4 }}><Icon name="chevron-back" size={20} color={colors.brand700} /><T v="label" style={{ color: colors.brand700 }}>Discover</T></Pressable></View>
      <FlatList data={[0]} keyExtractor={() => 'p'} contentContainerStyle={{ padding: 16, paddingTop: 0 }} renderItem={() => (
        <Card pad={false} style={{ overflow: 'hidden' }}>
          <LinearGradient colors={[colors.brand, colors.brand600, colors.dark]} style={{ height: 120, padding: 14, justifyContent: 'flex-end' }}>
            <Row style={{ flexWrap: 'wrap' }} gap={6}>
              <View style={{ backgroundColor: 'rgba(255,255,255,.92)', borderRadius: 99, paddingHorizontal: 12, paddingVertical: 4, flexDirection: 'row', gap: 6, alignItems: 'center' }}>{brand?.logo ? <BrandIcon logo={brand.logo} name={room.shoppingPlatform} size={16} /> : null}<Text style={{ fontFamily: fonts.bold, fontSize: 12, color: colors.dark }}>{room.shoppingPlatform || 'Subscription'}</Text></View>
              {room.state ? <View style={{ backgroundColor: 'rgba(0,0,0,.3)', borderRadius: 99, paddingHorizontal: 12, paddingVertical: 4 }}><Text style={{ fontFamily: fonts.bold, fontSize: 12, color: '#fff' }}>📍 {[room.area, room.state].filter(Boolean).join(', ')}</Text></View> : null}
              <StatusChip s={room.status} />
            </Row>
          </LinearGradient>
          <View style={{ padding: 20 }}>
            <T v="h1">{room.name}</T>{room.description ? <T style={{ marginTop: 4, color: colors.muted }}>{room.description}</T> : null}
            <Spread style={{ marginTop: 18 }}><T v="small"><T v="h2">{naira(room.acceptedProductTotal)}</T> of {naira(room.closingThreshold)}</T><T v="h3" style={{ color: colors.brand700 }}>{pct}%</T></Spread><View style={{ marginTop: 8 }}><ProgressBar value={pct} /></View>
            <Row style={{ marginTop: 14 }} gap={8}>{[[`${members}${room.capacity ? '/' + room.capacity : ''}`, 'members'], [naira(room.targetAmount), 'target'], [open ? naira(Math.max(0, room.closingThreshold - room.acceptedProductTotal)) : '—', 'to go']].map(([a, b]) => <View key={b} style={{ flex: 1, backgroundColor: colors.brand50, borderRadius: 14, paddingVertical: 10, alignItems: 'center' }}><T v="label">{a}</T><T v="tiny">{b}</T></View>)}</Row>
            <Card style={{ marginTop: 16, backgroundColor: colors.sunk }}>
              {sub ? <><T v="h3">{room.subscription?.productName} · {room.subscription?.planName}</T><T v="small" style={{ marginTop: 6 }}>Each member pays {naira(room.subscription?.perMemberKobo || 0)}. Total subscription cost {naira(room.subscription?.totalKobo || 0)}. {room.capacity ? `${Math.max(0, room.capacity - members)} of ${room.capacity} spots left.` : ''}</T><T v="small" style={{ marginTop: 6 }}>1. Join the room (free). 2. Tap Make Payment in the chat. 3. When every share is paid, the moderator buys the subscription and confirms it in the chat.</T>{room.subscription?.sharingNotes ? <T v="small" style={{ marginTop: 6, color: colors.warnText }}>{room.subscription.sharingNotes}</T> : null}</>
                : <><T v="h3">How it works</T><T v="small" style={{ marginTop: 6 }}>1. Join the room (free). You'll land in the room chat.</T><T v="small" style={{ marginTop: 4 }}>2. Add your products in the chat, then pay once your list is ready. Only paid items count toward the room.</T><T v="small" style={{ marginTop: 4 }}>3. When paid items reach {naira(room.closingThreshold)} the room closes and unpaid items are removed. Delivery is shared{room.delivery?.method ? (room.delivery.method === 'EQUAL' ? ' equally' : ' by order value') : ''} and billed separately by your moderator.</T></>}
            </Card>
            {!open ? <View style={{ marginTop: 14 }}><Notice text={`This room is ${String(room.status).toLowerCase()}, so new members can't join.`} /></View> : full ? <View style={{ marginTop: 14 }}><Notice text={`This room is full (${room.capacity} members).`} /></View> : null}
            {err ? <View style={{ marginTop: 14 }}><Notice tone="err" text={err} /></View> : null}
            {open && (room.visibility === 'PUBLIC' ? <View style={{ marginTop: 18 }}><Button title="Join room & open chat" busy={busy} disabled={full} onPress={join} /></View> : <Row style={{ marginTop: 18 }} gap={6}><Icon name="lock-closed" size={15} color={colors.muted} /><T v="small" style={{ flex: 1 }}>Private room: join using the invitation link you were sent.</T></Row>)}
          </View>
        </Card>
      )} />
    </SafeAreaView>
  );
}

/* ---------------- Info sheet ---------------- */
function InfoSheet({ open, onClose, room, members, pct, isSub, funding, isMod, isAdmin, refresh, onFunding }: any) {
  const left = Math.max(0, room.closingThreshold - room.acceptedProductTotal); const mod = members?.moderator; const comm = room.communicationStatus === 'CLOSED';
  return (
    <Sheet open={open} onClose={onClose} title={room.name} subtitle={`${room.shoppingPlatform || 'Store'}${isSub ? ' · ' + (room.subscription?.planName || '') : ''} · ${room.visibility === 'PRIVATE' ? 'Private' : 'Public'}${!isSub && room.state ? ' · ' + [room.area, room.state].filter(Boolean).join(', ') : ''}`}>
      <View style={{ gap: 14 }}>
        <Row style={{ flexWrap: 'wrap' }} gap={6}><Row gap={4} style={{ backgroundColor: colors.sunk, borderRadius: 99, paddingHorizontal: 10, paddingVertical: 4 }}><T v="tiny">Ordering:</T><StatusChip s={room.status} /></Row><View style={{ backgroundColor: comm ? colors.line : '#D1FAE5', borderRadius: 99, paddingHorizontal: 10, paddingVertical: 6 }}><T v="tiny" style={{ color: comm ? colors.muted : '#065F46', fontFamily: fonts.bold }}>Communication {comm ? 'closed' : 'open'}</T></View>{room.capacity ? <View style={{ backgroundColor: colors.brand100, borderRadius: 99, paddingHorizontal: 10, paddingVertical: 6 }}><T v="tiny" style={{ color: colors.brand700, fontFamily: fonts.bold }}>{members?.members?.length || 0}/{room.capacity} members</T></View> : null}</Row>
        {isSub ? (funding ? <>
          <FundingCard s={funding} />
          <View style={{ flexDirection: 'row', flexWrap: 'wrap', gap: 10 }}>{[['Service', funding.service.product], ['Plan', funding.service.plan], ['Each pays', naira(funding.perMemberKobo)], ['Duration', funding.service.durationMonths ? `${funding.service.durationMonths} month${funding.service.durationMonths > 1 ? 's' : ''}` : 'One-time']].map(([k, v]) => <View key={k} style={{ width: '48%', backgroundColor: colors.sunk, borderRadius: 16, borderWidth: 1, borderColor: colors.line, padding: 12 }}><T v="tiny">{k}</T><T v="label" style={{ color: colors.title }}>{v}</T></View>)}</View>
          {funding.note ? <Notice tone="ok" text={`Moderator note: ${funding.note}`} /> : null}{funding.service.sharingNotes ? <Notice text={funding.service.sharingNotes} /> : null}</> : <T v="small">Loading funding…</T>)
        : <>
          <Hero><Spread><StatusChip s={room.status} /><T style={{ color: '#fff', fontFamily: fonts.black, fontSize: 28 }}>{pct}%</T></Spread><View style={{ marginTop: 12 }}><ProgressBar value={pct} dark /></View><T v="small" style={{ color: colors.brand200, marginTop: 8 }}>{naira(room.acceptedProductTotal)} of {naira(room.closingThreshold)}</T></Hero>
          <View style={{ flexDirection: 'row', flexWrap: 'wrap', gap: 10 }}>{[['Original target', naira(room.targetAmount)], ['Closing buffer', `${room.bufferPercentage ?? 5}%`], ['Closes at', naira(room.closingThreshold)], ['Remaining', room.status === 'OPEN' ? naira(left) : '—']].map(([k, v]) => <View key={k} style={{ width: '48%', backgroundColor: colors.sunk, borderRadius: 16, borderWidth: 1, borderColor: colors.line, padding: 12 }}><T v="tiny">{k}</T><T v="label" style={{ color: colors.title }}>{v}</T></View>)}</View></>}
        <Card><Row><View style={{ width: 44, height: 44, borderRadius: 16, backgroundColor: colors.deep, alignItems: 'center', justifyContent: 'center' }}><Icon name="shield-checkmark" size={20} color={colors.gold} /></View><View style={{ flex: 1 }}><T v="tiny">Assigned moderator</T><T v="h3">{mod?.fullName || 'Not assigned yet'}</T>{!mod && <T v="tiny">An admin will assign one soon.</T>}</View></Row></Card>
        {isSub && funding ? <MemberPayments s={funding} /> : <View><T v="h3"><Icon name="people" size={15} /> Members ({members?.members?.length || 0}{room.capacity ? `/${room.capacity}` : ''})</T>{members?.members?.map((u: any) => <Row key={u._id} style={{ marginTop: 10 }}><Avatar u={u} size={34} /><T style={{ flex: 1 }}>{u.fullName}</T>{u._id === members.creator && <View style={{ backgroundColor: colors.brand100, borderRadius: 99, paddingHorizontal: 8, paddingVertical: 2 }}><T v="tiny" style={{ color: colors.brand700 }}>Creator</T></View>}</Row>)}</View>}
        {isMod && isSub && funding && <PurchaseControls s={funding} roomId={room._id} onChanged={() => { onFunding(); refresh(); }} />}
        {isMod && <CommunicationControl room={room} onChanged={refresh} />}
        {isMod && <Button v="dark" icon="construct" title={isAdmin ? 'Open admin room tools' : 'Open moderator tools'} onPress={() => { onClose(); router.push(isAdmin ? '/staff/admin/rooms' : `/staff/mod/room/${room._id}`); }} />}
        <Notice tone="info" text={isSub ? 'Only verified payments count toward funding. When every share is paid the room closes to new payments and the moderator buys the subscription, then confirms here. Closing the room never closes the conversation.' : `Only paid items count toward the room. When paid items reach ${naira(room.closingThreshold)} the room closes and unpaid items are removed. Your moderator then reviews each order and sets a separate shipping fee. The conversation stays open.`} />
      </View>
    </Sheet>
  );
}

/* ---------------- Chat ---------------- */
function RoomChat({ id, room, members, me, refresh }: any) {
  const qc = useQueryClient(); const ins = useSafeAreaInsets(); const kb = useKeyboard(); const sock = useSocket(); const brand = useBrand(room.shoppingPlatform);
  const listRef = useRef<FlatList>(null); const inputRef = useRef<TextInput>(null); const sending = useRef(false); const lastTyping = useRef(0); const msgsRef = useRef<any[]>([]);
  const [msgs, setMsgs] = useState<any[]>([]); const [loaded, setLoaded] = useState(false); const [more, setMore] = useState(false); const [text, setText] = useState(''); const [att, setAtt] = useState<{ preview: string; url?: string; uploading?: boolean } | null>(null);
  const [reply, setReply] = useState<any>(null); const [menu, setMenu] = useState<any>(null); const [online, setOnline] = useState(0); const [typers, setTypers] = useState<Record<string, number>>({}); const [sheet, setSheet] = useState<string | null>(null);
  const [err, setErr] = useState(''); const [atBottom, setAtBottom] = useState(true); const [busySend, setBusySend] = useState(false); const [hl, setHl] = useState<string | null>(null); const [photo, setPhoto] = useState<string | null>(null); const [showPins, setShowPins] = useState(false); const [connected, setConnected] = useState(true);

  const open = room.status === 'OPEN'; const isSub = room.roomType === 'SUBSCRIPTION'; const isAdmin = me?.role === 'ADMIN';
  const isMod = isAdmin || (!!members?.moderator?._id && members.moderator._id === me?._id); // only THIS room's moderator (or an admin)
  const canPost = room.communicationStatus !== 'CLOSED' || isMod;
  const funding = useFunding(id, isSub); const pinnedQ = useQuery({ queryKey: ['pinned', id], queryFn: () => api(`/messages/room/${id}/pinned`) });
  const mine = useQuery({ queryKey: ['mine', id], queryFn: () => api(`/rooms/${id}/products/mine`), enabled: !isSub });
  const cart = useQuery({ queryKey: ['cart', id], queryFn: () => api(`/orders/room/${id}/cart`), enabled: !isSub, refetchInterval: (q: any) => (q.state.data?.pending ? 8000 : false) });
  const items = cart.data?.items || []; const subtotal = cart.data?.summary?.productSubtotal || 0; const paidOrders = (cart.data?.paidOrders || []).filter((o: any) => o.orderStatus !== 'CANCELLED'); const paidTotal = paidOrders.reduce((s: number, o: any) => s + o.productSubtotal, 0);
  const pct = pctOf(room.acceptedProductTotal, room.closingThreshold);
  useEffect(() => { msgsRef.current = msgs; }, [msgs]);

  const markRead = useCallback(() => { if (AppState.currentState === 'active') api(`/rooms/${id}/read`, { method: 'POST' }).then(() => qc.invalidateQueries({ queryKey: ['my-rooms'] })).catch(() => {}); }, [id, qc]);
  const merge = (a: any[], b: any[]) => { const seen = new Map(a.map((m) => [m._id, m])); b.forEach((m) => seen.set(m._id, m)); return [...seen.values()].sort((x, y) => +new Date(x.createdAt) - +new Date(y.createdAt)); };

  // Draft survives navigation and restarts.
  useEffect(() => { drafts.get(id).then((d) => d && setText((t) => t || d)); }, [id]);
  useEffect(() => { const t = setTimeout(() => drafts.set(id, text), 400); return () => clearTimeout(t); }, [text, id]);

  // Join the room on the shared socket (re-joins and re-syncs after every reconnect).
  useEffect(() => {
    if (!sock) return;
    const join = () => sock.emit('room:join', id, (r: any) => {
      if (r?.ok) api(`/rooms/${id}/messages`).then((m) => { setMsgs((x) => merge(x, m)); setMore(m.length >= 40); setLoaded(true); markRead(); }).catch(() => setLoaded(true)); else setLoaded(true);
    });
    const onConnect = () => { setConnected(true); join(); }; const onDisc = () => setConnected(false);
    const onNew = (m: any) => { setMsgs((x) => (x.some((y) => y._id === m._id) ? x : [...x, m])); if (m.sender?._id !== me?._id) H.tap(); markRead(); };
    const onDel = ({ id: d }: any) => setMsgs((x) => x.filter((m) => m._id !== d));
    const onPin = ({ id: d, pinned }: any) => { setMsgs((x) => x.map((m) => (m._id === d ? { ...m, pinned } : m))); qc.invalidateQueries({ queryKey: ['pinned', id] }); };
    const onPresence = (e: any) => setOnline(e.online); const onTyping = ({ userId }: any) => setTypers((t) => ({ ...t, [userId]: Date.now() }));
    const inv = () => { refresh(); ['mine', 'cart', 'funding', 'delivery'].forEach((k) => qc.invalidateQueries({ queryKey: [k, id] })); };
    const ev = ['room:progress-updated', 'room:closed', 'room:member-joined', 'room:communication', 'room:delivery-updated'];
    sock.on('connect', onConnect); sock.on('disconnect', onDisc); sock.on('message:new', onNew); sock.on('message:deleted', onDel); sock.on('message:pinned', onPin); sock.on('presence:update', onPresence); sock.on('message:typing', onTyping); ev.forEach((e) => sock.on(e, inv));
    setConnected(sock.connected); if (sock.connected) join();
    const iv = setInterval(() => setTypers((t) => Object.fromEntries(Object.entries(t).filter(([, v]) => Date.now() - v < 2500))), 1000);
    return () => { clearInterval(iv); sock.emit('room:leave', id); sock.off('connect', onConnect); sock.off('disconnect', onDisc); sock.off('message:new', onNew); sock.off('message:deleted', onDel); sock.off('message:pinned', onPin); sock.off('presence:update', onPresence); sock.off('message:typing', onTyping); ev.forEach((e) => sock.off(e, inv)); };
  }, [sock, id]);

  const data = useMemo(() => [...msgs].reverse(), [msgs]); // inverted list: index 0 is the newest message, always anchored above the composer
  const loadOlder = async () => { try { const o = await api(`/rooms/${id}/messages?before=${encodeURIComponent(msgs[0].createdAt)}`); setMsgs((x) => merge(o, x)); setMore(o.length >= 40); } catch (x) { setErr(errMsg(x)); } };
  const toBottom = () => listRef.current?.scrollToOffset({ offset: 0, animated: true });
  const jump = (mid: string) => { const i = data.findIndex((m) => m._id === mid); if (i < 0) return; listRef.current?.scrollToIndex({ index: i, viewPosition: 0.5, animated: true }); setHl(mid); setTimeout(() => setHl(null), 1400); };

  async function send() {
    if (sending.current || att?.uploading) return;
    const content = text.trim(); if (!content && !att?.url) return;
    if (!sock?.connected) { setErr("You're offline. Your message was not sent."); H.fail(); return; }
    sending.current = true; setBusySend(true); setErr('');
    const keep = { text, att, reply }; const payload = { roomId: id, content, attachments: att?.url ? [att.url] : [], replyTo: reply?._id };
    setText(''); setAtt(null); setReply(null); drafts.set(id, '');
    const restore = (msg: string) => { setText(keep.text); setAtt(keep.att); setReply(keep.reply); setErr(msg); H.fail(); };
    sock.timeout(10000).emit('message:new', payload, async (e: any, r: any) => {
      if (e) { // ack lost: check whether the server saved it before offering a retry, so nothing is sent twice
        try { const list = await api(`/rooms/${id}/messages`); const dup = list.find((m: any) => m.sender?._id === me?._id && m.content === content && Date.now() - +new Date(m.createdAt) < 60000); setMsgs((x) => merge(x, list)); if (!dup) restore('Message not sent. Check your connection and tap send to retry.'); } catch { restore('Message not sent. Check your connection and tap send to retry.'); }
      } else if (r?.error) restore(r.error === 'communication_closed' ? 'Communication is closed for this room. You can still read earlier messages.' : 'Message not sent. Please try again.');
      else H.tap();
      sending.current = false; setBusySend(false);
    });
    toBottom();
  }
  async function attach() {
    const p = await chooseImage(); if (!p) return; setErr(''); setAtt({ preview: p.uri, uploading: true });
    try { setAtt({ preview: p.uri, url: await uploadImage(p.uri, 'chat') }); } catch (x) { setAtt(null); setErr(errMsg(x)); }
  }
  const onType = (v: string) => { setText(v); if (sock?.connected && Date.now() - lastTyping.current > 1200) { lastTyping.current = Date.now(); sock.emit('message:typing', id); } };
  const del = (m: any) => api(`/messages/${m._id}`, { method: 'DELETE' }).catch((x) => setErr(errMsg(x)));
  const pin = (m: any) => api(`/messages/${m._id}/pin`, { method: 'POST' }).catch((x) => setErr(errMsg(x)));
  const startReply = useCallback((m: any) => { setReply(m); H.tap(); inputRef.current?.focus(); }, []);
  const names = Object.keys(typers).filter((u) => u !== me?._id).map((u) => members?.members?.find((x: any) => x._id === u)?.fullName?.split(' ')[0] || 'Someone');
  const pinnedList = pinnedQ.data || []; const pinned = pinnedList[0];
  const canSend = (!!text.trim() || !!att?.url) && !att?.uploading && !busySend;

  const renderItem = useCallback(({ item, index }: any) => {
    const own = item.sender?._id === me?._id; const prev = data[index + 1]; // older neighbour (list is inverted)
    const showName = !own && (!prev || prev.sender?._id !== item.sender?._id || prev.messageType === 'SYSTEM');
    return <MessageRow m={item} own={own} showName={showName} highlight={hl === item._id} onReply={startReply} onMenu={setMenu} onJump={jump} onImage={setPhoto} />;
  }, [data, me?._id, hl]);

  return (
    <View style={{ flex: 1, backgroundColor: BG }}>
      <StatusBar style="light" />
      <KeyboardAvoidingView style={{ flex: 1 }} behavior={Platform.OS === 'ios' ? 'padding' : undefined}>
        {/* header */}
        <View style={{ backgroundColor: colors.dark, paddingTop: ins.top, borderBottomWidth: 1, borderColor: 'rgba(255,255,255,.1)' }}>
          <Row style={{ height: 56, paddingHorizontal: 6 }} gap={4}>
            <Pressable onPress={() => (router.canGoBack() ? router.back() : router.replace('/(tabs)/rooms'))} accessibilityLabel="Back" hitSlop={8} style={{ width: 42, height: 42, alignItems: 'center', justifyContent: 'center' }}><Icon name="chevron-back" size={26} color="#fff" /></Pressable>
            <Pressable onPress={() => setSheet('info')} style={{ flex: 1, flexDirection: 'row', alignItems: 'center', gap: 10 }} accessibilityLabel="Room info">
              {brand?.logo ? <BrandIcon logo={brand.logo} name={room.shoppingPlatform} size={40} /> : <LinearGradient colors={[colors.brand, colors.gold]} style={{ width: 40, height: 40, borderRadius: 14, alignItems: 'center', justifyContent: 'center' }}><Text style={{ fontFamily: fonts.black, color: colors.deep, fontSize: 18, lineHeight: 23 }}>{room.name[0]}</Text></LinearGradient>}
              <View style={{ flex: 1 }}><Text numberOfLines={1} style={{ fontFamily: fonts.bold, color: '#fff', fontSize: 16 }}>{room.name}</Text><Text style={{ fontFamily: fonts.regular, color: 'rgba(167,243,208,.85)', fontSize: 12 }}>{members?.members?.length || 0} members · <Text style={{ color: '#6EE7B7' }}>● {online} online</Text>{!connected ? ' · reconnecting…' : ''}</Text></View>
            </Pressable>
            <Pressable onPress={() => setSheet('info')} accessibilityLabel="Room details" hitSlop={8} style={{ width: 42, height: 42, alignItems: 'center', justifyContent: 'center' }}><Icon name="information-circle-outline" size={24} color="#fff" /></Pressable>
          </Row>
          <Pressable onPress={() => setSheet('info')} style={{ paddingHorizontal: 16, paddingBottom: 10 }} accessibilityLabel="View room progress details">
            <Spread><Text style={{ fontFamily: fonts.regular, fontSize: 11, color: 'rgba(209,250,229,.9)' }}>{naira(room.acceptedProductTotal)} of {naira(room.closingThreshold)}</Text><Text style={{ fontFamily: fonts.bold, fontSize: 11, color: 'rgba(209,250,229,.9)' }}>{open ? `${pct}%` : 'Closed'} · details ›</Text></Spread>
            <View style={{ marginTop: 4 }}><ProgressBar value={pct} dark /></View>
          </Pressable>
          <View style={{ paddingHorizontal: 12, paddingBottom: 12, gap: 8 }}>
            {isSub ? (funding.data ? <SubscriptionHeaderAction s={funding.data} onPay={() => setSheet('pay')} /> : <Skeleton h={58} style={{ backgroundColor: 'rgba(255,255,255,.1)' }} />) : <>
              {open ? <Pressable onPress={() => setSheet('products')} style={{ flexDirection: 'row', alignItems: 'center', gap: 12, backgroundColor: 'rgba(251,191,36,.18)', borderWidth: 1, borderColor: 'rgba(251,191,36,.4)', borderRadius: 16, padding: 10 }} accessibilityRole="button" accessibilityLabel="Your products">
                <View style={{ width: 40, height: 40, borderRadius: 12, backgroundColor: colors.gold, alignItems: 'center', justifyContent: 'center' }}><Icon name="bag-handle" size={19} color={colors.deep} /></View>
                <View style={{ flex: 1 }}><Text numberOfLines={1} style={{ fontFamily: fonts.bold, color: '#fff', fontSize: 14 }}>{items.length ? `Your list: ${items.length} ${items.length === 1 ? 'item' : 'items'} · ${naira(subtotal)}` : paidTotal ? `You've paid ${naira(paidTotal)} · add more` : 'Add your products'}</Text><Text numberOfLines={1} style={{ fontFamily: fonts.regular, color: 'rgba(209,250,229,.85)', fontSize: 12 }}>{items.length ? (cart.data?.pending ? 'Payment in progress…' : 'Tap to review & pay. Only paid items count') : 'Add items, then pay when your list is ready'}</Text></View>
                <View style={{ backgroundColor: colors.gold, borderRadius: 99, paddingHorizontal: 12, paddingVertical: 7 }}><Text style={{ fontFamily: fonts.black, fontSize: 12, color: colors.deep }}>{items.length ? 'Pay' : '+ Add'}</Text></View>
              </Pressable>
              : paidOrders.length ? <Pressable onPress={() => router.push(`/orders/${paidOrders[0]._id}`)} style={{ flexDirection: 'row', alignItems: 'center', gap: 10, backgroundColor: 'rgba(16,185,129,.2)', borderWidth: 1, borderColor: 'rgba(52,211,153,.4)', borderRadius: 16, padding: 12 }}><Icon name="checkmark-circle" size={22} color="#6EE7B7" /><Text style={{ flex: 1, fontFamily: fonts.regular, color: '#fff', fontSize: 13 }}><Text style={{ fontFamily: fonts.bold }}>Your order is confirmed</Text> · {naira(paidTotal)} paid. Track it and your shipping fee</Text><Icon name="chevron-forward" size={16} color="#fff" /></Pressable>
              : <View style={{ backgroundColor: 'rgba(255,255,255,.1)', borderRadius: 16, padding: 12 }}><Text style={{ fontFamily: fonts.regular, color: '#fff', fontSize: 13 }}>Room closed. {cart.data ? 'Unpaid items were removed automatically.' : ''}</Text></View>}
              {room.delivery?.method ? <Pressable onPress={() => setSheet('delivery')} style={{ flexDirection: 'row', alignItems: 'center', gap: 10, backgroundColor: 'rgba(255,255,255,.1)', borderRadius: 14, paddingHorizontal: 12, paddingVertical: 9 }}><Icon name="cube" size={18} color={colors.gold} /><Text style={{ flex: 1, fontFamily: fonts.semi, color: '#fff', fontSize: 13 }}>Delivery fee · {room.delivery.feeStatus === 'CONFIRMED' ? 'Confirmed' : 'Estimated'}, tap to see your share</Text><Icon name="chevron-forward" size={15} color="#fff" /></Pressable> : null}
            </>}
          </View>
        </View>

        {pinnedList.length > 0 && <View style={{ backgroundColor: 'rgba(255,255,255,.07)', borderBottomWidth: 1, borderColor: 'rgba(255,255,255,.1)' }}>
          <Row style={{ paddingHorizontal: 16, paddingVertical: 8 }} gap={8}><Icon name="pin" size={13} color={colors.gold} /><Pressable style={{ flex: 1 }} onPress={() => jump(pinned._id)}><Text numberOfLines={1} style={{ fontFamily: fonts.regular, fontSize: 12, color: '#fff' }}><Text style={{ fontFamily: fonts.bold, color: colors.gold }}>Pinned{pinnedList.length > 1 ? ` (${pinnedList.length})` : ''}: </Text>{pinned.content || 'Photo'}</Text></Pressable>{pinnedList.length > 1 && <Pressable onPress={() => setShowPins(!showPins)} hitSlop={8}><Text style={{ fontFamily: fonts.semi, fontSize: 12, color: colors.brand200 }}>{showPins ? 'Hide' : 'All'}</Text></Pressable>}</Row>
          {showPins && <View style={{ paddingHorizontal: 16, paddingBottom: 8, gap: 6 }}>{pinnedList.slice(1).map((m: any) => <Pressable key={m._id} onPress={() => jump(m._id)} style={{ backgroundColor: 'rgba(255,255,255,.1)', borderRadius: 10, paddingHorizontal: 12, paddingVertical: 6 }}><Text numberOfLines={1} style={{ fontFamily: fonts.regular, fontSize: 12, color: '#fff' }}>{m.sender?.fullName ? `${m.sender.fullName}: ` : ''}{m.content || 'Photo'}</Text></Pressable>)}</View>}
        </View>}

        {/* messages */}
        <View style={{ flex: 1 }}>
          {!loaded ? <View style={{ flex: 1, alignItems: 'center', paddingTop: 40 }}><ActivityIndicator color={colors.brand400} /></View> : !msgs.length ? (
            <View style={{ flex: 1, alignItems: 'center', justifyContent: 'center', padding: 30 }}><Text style={{ fontSize: 50, lineHeight: 65 }}>👋</Text><Text style={{ fontFamily: fonts.bold, color: '#fff', fontSize: 17, lineHeight: 22, marginTop: 10 }}>Start the conversation</Text><Text style={{ fontFamily: fonts.regular, color: 'rgba(209,250,229,.7)', marginTop: 4, textAlign: 'center' }}>{isSub ? 'Say hello to your co-subscribers.' : 'Say hello to your fellow shoppers.'}</Text></View>
          ) : (
            <FlatList ref={listRef} inverted data={data} keyExtractor={(m) => m._id} renderItem={renderItem} keyboardShouldPersistTaps="handled" keyboardDismissMode={Platform.OS === 'ios' ? 'interactive' : 'on-drag'}
              contentContainerStyle={{ paddingVertical: 12 }} initialNumToRender={18} maxToRenderPerBatch={12} windowSize={9} removeClippedSubviews={Platform.OS === 'android'}
              maintainVisibleContentPosition={{ minIndexForVisible: 0, autoscrollToTopThreshold: 90 }}
              onScroll={(e) => setAtBottom(e.nativeEvent.contentOffset.y < 140)} scrollEventThrottle={64}
              onScrollToIndexFailed={(i) => setTimeout(() => listRef.current?.scrollToOffset({ offset: i.averageItemLength * i.index, animated: true }), 120)}
              ListFooterComponent={more ? <Pressable onPress={loadOlder} style={{ alignSelf: 'center', backgroundColor: 'rgba(255,255,255,.1)', borderRadius: 99, paddingHorizontal: 16, paddingVertical: 6, marginVertical: 8 }}><Text style={{ fontFamily: fonts.semi, fontSize: 12, color: colors.brand200 }}>Load earlier messages</Text></Pressable> : null} />
          )}
          {!atBottom && <Pressable onPress={toBottom} accessibilityLabel="Scroll to latest" style={{ position: 'absolute', right: 14, bottom: 10, width: 42, height: 42, borderRadius: 21, backgroundColor: colors.brand, alignItems: 'center', justifyContent: 'center', elevation: 4 }}><Icon name="chevron-down" size={22} color="#fff" /></Pressable>}
        </View>

        {/* composer: always above the keyboard; safe-area padding only while the keyboard is hidden */}
        <View style={{ backgroundColor: colors.dark, borderTopWidth: 1, borderColor: 'rgba(255,255,255,.1)', paddingHorizontal: 10, paddingTop: 6, paddingBottom: kb.visible ? 8 : Math.max(ins.bottom, 10) }}>
          <Text style={{ height: 16, fontFamily: fonts.regular, fontSize: 11, color: 'rgba(167,243,208,.8)', paddingHorizontal: 4 }}>{names.length > 0 ? `${names.join(', ')} ${names.length > 1 ? 'are' : 'is'} typing…` : ''}</Text>
          {err ? <Pressable onPress={() => setErr('')} accessibilityRole="alert" style={{ backgroundColor: 'rgba(239,68,68,.15)', borderRadius: 10, paddingHorizontal: 12, paddingVertical: 6, marginBottom: 6, flexDirection: 'row', justifyContent: 'space-between', gap: 8 }}><Text style={{ flex: 1, fontFamily: fonts.regular, fontSize: 12, color: '#FCA5A5' }}>{err}</Text><Icon name="close" size={14} color="#FCA5A5" /></Pressable> : null}
          {reply && <Row style={{ backgroundColor: 'rgba(255,255,255,.1)', borderLeftWidth: 4, borderLeftColor: colors.gold, borderRadius: 12, paddingHorizontal: 12, paddingVertical: 8, marginBottom: 6 }}><Icon name="arrow-undo" size={15} color={colors.gold} /><View style={{ flex: 1 }}><Text style={{ fontFamily: fonts.bold, fontSize: 12, color: colors.gold }}>Replying to {reply.sender?._id === me?._id ? 'yourself' : reply.sender?.fullName || 'message'}</Text><Text numberOfLines={1} style={{ fontFamily: fonts.regular, fontSize: 12, color: 'rgba(255,255,255,.7)' }}>{reply.content || 'Photo'}</Text></View><Pressable onPress={() => setReply(null)} accessibilityLabel="Cancel reply" hitSlop={8}><Icon name="close" size={16} color="#fff" /></Pressable></Row>}
          {att && <View style={{ alignSelf: 'flex-start', marginBottom: 6 }}><Image source={{ uri: att.preview }} style={{ height: 76, width: 76, borderRadius: 14, borderWidth: 1, borderColor: 'rgba(255,255,255,.2)' }} />{att.uploading && <View style={{ position: 'absolute', top: 0, bottom: 0, left: 0, right: 0, borderRadius: 14, backgroundColor: 'rgba(0,0,0,.5)', alignItems: 'center', justifyContent: 'center' }}><ActivityIndicator color="#fff" /></View>}<Pressable onPress={() => setAtt(null)} accessibilityLabel="Remove attachment" style={{ position: 'absolute', top: -7, right: -7, width: 24, height: 24, borderRadius: 12, backgroundColor: '#fff', alignItems: 'center', justifyContent: 'center' }}><Icon name="close" size={13} color={colors.deep} /></Pressable></View>}
          {canPost ? <Row style={{ alignItems: 'flex-end' }} gap={8}>
            <Pressable onPress={attach} accessibilityLabel="Attach a photo" style={{ width: 44, height: 44, borderRadius: 22, backgroundColor: 'rgba(255,255,255,.1)', alignItems: 'center', justifyContent: 'center' }}><Icon name="attach" size={22} color="#fff" /></Pressable>
            <TextInput ref={inputRef} value={text} onChangeText={onType} multiline maxLength={2000} placeholder="Message the room…" placeholderTextColor="rgba(255,255,255,.4)" accessibilityLabel="Message" textAlignVertical="center" blurOnSubmit={false}
              style={{ flex: 1, minHeight: 44, maxHeight: 120, borderRadius: 22, backgroundColor: 'rgba(255,255,255,.1)', borderWidth: 1, borderColor: 'rgba(255,255,255,.1)', color: '#fff', paddingHorizontal: 16, paddingTop: Platform.OS === 'ios' ? 12 : 8, paddingBottom: Platform.OS === 'ios' ? 12 : 8, fontFamily: fonts.regular, fontSize: 16, lineHeight: 21 }} />
            <Pressable onPress={send} disabled={!canSend} accessibilityLabel="Send message" style={{ width: 44, height: 44, borderRadius: 22, backgroundColor: colors.brand, alignItems: 'center', justifyContent: 'center', opacity: canSend ? 1 : 0.4 }}>{busySend ? <ActivityIndicator color="#fff" /> : <Icon name="send" size={19} color="#fff" />}</Pressable>
          </Row> : <Text style={{ textAlign: 'center', fontFamily: fonts.regular, fontSize: 13, color: 'rgba(209,250,229,.85)', backgroundColor: 'rgba(255,255,255,.1)', borderRadius: 16, padding: 12 }}>Communication is closed for this room. You can still read earlier messages and updates.</Text>}
        </View>
      </KeyboardAvoidingView>

      <InfoSheet open={sheet === 'info'} onClose={() => setSheet(null)} room={room} members={members} pct={pct} isSub={isSub} funding={funding.data} isMod={isMod} isAdmin={isAdmin} refresh={refresh} onFunding={() => funding.refetch()} />
      {isSub && funding.data && <PaymentSheet open={sheet === 'pay'} onClose={() => setSheet(null)} roomId={id} s={funding.data} />}
      {!isSub && <DeliverySheet open={sheet === 'delivery'} onClose={() => setSheet(null)} room={room} me={me} isMod={isMod} />}
      {sheet === 'products' && cart.data && <ProductSheet room={room} mine={mine.data || []} cart={cart.data} open onClose={() => setSheet(null)} onChanged={() => { refresh(); qc.invalidateQueries({ queryKey: ['mine', id] }); qc.invalidateQueries({ queryKey: ['cart', id] }); }} />}
      <Sheet open={!!menu} onClose={() => setMenu(null)} title="Message">
        {menu && <View>
          {[['arrow-undo', 'Reply', () => startReply(menu), true], ['copy', 'Copy text', () => menu.content && Clipboard.setStringAsync(menu.content).then(() => H.success()), !!menu.content], ['pin', menu.pinned ? 'Unpin' : 'Pin to top', () => pin(menu), isMod], ['trash', 'Delete', () => Alert.alert('Delete message?', 'This removes it for everyone in the room.', [{ text: 'Cancel', style: 'cancel' }, { text: 'Delete', style: 'destructive', onPress: () => del(menu) }]), menu.sender?._id === me?._id || isMod]].filter((a: any) => a[3]).map(([ic, l, fn]: any) => (
            <Pressable key={l} onPress={() => { setMenu(null); setTimeout(fn, 150); }} style={{ flexDirection: 'row', alignItems: 'center', gap: 14, paddingVertical: 14, borderBottomWidth: 1, borderColor: colors.hair }}><Icon name={ic} size={20} color={l === 'Delete' ? colors.danger : colors.ink} /><T style={{ color: l === 'Delete' ? colors.danger : colors.ink }}>{l}</T></Pressable>
          ))}
        </View>}
      </Sheet>
      <Modal visible={!!photo} transparent animationType="fade" onRequestClose={() => setPhoto(null)} statusBarTranslucent>
        <Pressable style={{ flex: 1, backgroundColor: 'rgba(0,0,0,.94)', alignItems: 'center', justifyContent: 'center' }} onPress={() => setPhoto(null)} accessibilityLabel="Close photo">{photo ? <Image source={{ uri: photo }} style={{ width: '100%', height: '80%' }} resizeMode="contain" /> : null}<View style={{ position: 'absolute', top: ins.top + 10, right: 16 }}><Icon name="close" size={28} color="#fff" /></View></Pressable>
      </Modal>
    </View>
  );
}

/* ---------------- Route ---------------- */
export default function RoomScreen() {
  const { id } = useLocalSearchParams<{ id: string }>(); const qc = useQueryClient(); const { me } = useAuth();
  const room = useQuery({ queryKey: ['room', id], queryFn: () => api(`/rooms/${id}`) });
  const mem = useQuery({ queryKey: ['members', id], queryFn: () => api(`/rooms/${id}/members`), retry: false });
  const refresh = useCallback(() => { qc.invalidateQueries({ queryKey: ['room', id] }); qc.invalidateQueries({ queryKey: ['members', id] }); qc.invalidateQueries({ queryKey: ['my-rooms'] }); }, [qc, id]);
  if (room.error) return <SafeAreaView style={{ flex: 1, backgroundColor: colors.bg, justifyContent: 'center' }}><ErrorState message={errMsg(room.error)} onRetry={() => room.refetch()} /><View style={{ paddingHorizontal: 40 }}><Button v="outline" title="Back" onPress={() => (router.canGoBack() ? router.back() : router.replace('/(tabs)/discover'))} /></View></SafeAreaView>;
  if (room.isLoading || mem.isLoading || !me) return <SafeAreaView style={{ flex: 1, backgroundColor: colors.bg, padding: 16 }}><Skeleton h={120} /><Skeleton h={60} /><Skeleton h={300} /></SafeAreaView>;
  if (mem.data && room.data) return <RoomChat id={id} room={room.data} members={mem.data} me={me} refresh={refresh} />;
  return <Preview room={room.data} refresh={refresh} />;
}
