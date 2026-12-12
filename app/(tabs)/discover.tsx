import React, { useEffect, useMemo, useState } from 'react';
import { FlatList, RefreshControl, ScrollView, View } from 'react-native';
import { router, useLocalSearchParams } from 'expo-router';
import { useInfiniteQuery, useQuery, useQueryClient } from '@tanstack/react-query';
import { SafeAreaView } from 'react-native-safe-area-context';
import { Button, Card, ErrorState, Empty, Icon, Input, Notice, Pill, Press, SkeletonList, Spread, T } from '@/components/ui';
import { Header } from '@/components/Header';
import { Picker } from '@/components/Picker';
import { RoomCard } from '@/components/RoomCard';
import { api, errMsg } from '@/lib/api';
import { useAuth } from '@/lib/auth';
import { useLocate } from '@/hooks/useLocate';
import { STATES, areasFor, locLabel } from '@/lib/locations';
import { colors } from '@/theme';
import * as H from '@/lib/haptics';

const CATS = ['Fashion', 'Electronics', 'Home and Living', 'Beauty', 'Accessories', 'General Shopping']; const PLATFORMS = ['Temu', 'Shein', 'AliExpress', 'Other'];
const LIMIT = 20;

export default function Discover() {
  const { me, refresh } = useAuth(); const qc = useQueryClient(); const params = useLocalSearchParams<{ category?: string }>();
  const [q, setQ] = useState(''); const [dq, setDq] = useState(''); const [sort, setSort] = useState('nearby');
  const [f, setF] = useState({ state: '', area: '', category: '', platform: '', type: '' }); const [showLoc, setShowLoc] = useState(false); const [msg, setMsg] = useState('');
  useEffect(() => { if (params.category) setF((x) => ({ ...x, category: String(params.category), type: '' })); }, [params.category]);
  useEffect(() => { const t = setTimeout(() => setDq(q.trim()), 350); return () => clearTimeout(t); }, [q]);
  const mine = me?.location?.state ? me.location : null; const picked = f.state ? { state: f.state, area: f.area } : null; const prio = picked || mine; // location is a ranking hint only: every public room (incl. subscription rooms) stays in the list
  const qs = useMemo(() => new URLSearchParams({ q: dq, sort, ...Object.fromEntries(Object.entries({ category: f.category, platform: f.platform, type: f.type }).filter(([, v]) => v)), ...(prio ? { nearState: prio.state!, nearArea: prio.area || '' } : {}) }).toString(), [dq, sort, f.category, f.platform, f.type, prio?.state, prio?.area]);
  const list = useInfiniteQuery({ queryKey: ['rooms', qs], initialPageParam: 1, meta: { persist: true }, placeholderData: (p: any) => p,
    queryFn: ({ pageParam }) => api(`/rooms?${qs}&page=${pageParam}&limit=${LIMIT}`), getNextPageParam: (last: any[], all) => (last.length >= LIMIT ? all.length + 1 : undefined) });
  const rooms = (list.data?.pages || []).flat() as any[];
  const loc = useLocate((r) => { setF((x) => ({ ...x, state: r.state, area: r.area || '' })); setShowLoc(true); });
  const saveAsMine = async () => { try { await api('/me/profile', { method: 'PATCH', body: { location: { state: f.state, area: f.area } } }); await refresh(); H.success(); setMsg(`Saved. We'll show rooms near ${locLabel(f)} first.`); } catch (e) { setMsg(errMsg(e)); } };
  const filtered = !!(f.category || f.platform || dq || f.type);
  const set = (o: Partial<typeof f>) => setF((x) => ({ ...x, ...o }));
  const header = (
    <View>
      <Card style={{ marginBottom: 12 }}>
        <Spread>
          <View style={{ flex: 1, flexDirection: 'row', gap: 10, alignItems: 'center' }}>
            <View style={{ width: 38, height: 38, borderRadius: 12, backgroundColor: colors.brand100, alignItems: 'center', justifyContent: 'center' }}><Icon name="location" size={18} color={colors.brand700} /></View>
            <View style={{ flex: 1 }}>{prio ? <><T v="label">Near {locLabel(prio)}</T><T v="tiny">Rooms closest here come first. Other rooms still show</T></> : <><T v="label">Set your location</T><T v="tiny">See rooms near you first</T></>}</View>
          </View>
          {picked ? <Press onPress={() => set({ state: '', area: '' })} style={{ padding: 8 }} accessibilityLabel="Clear location filter"><Icon name="close" size={18} color={colors.faint} /></Press> : null}
          <Button small full={false} v="soft" title={showLoc ? 'Close' : 'Change'} onPress={() => setShowLoc(!showLoc)} />
        </Spread>
        {showLoc && <View style={{ marginTop: 6 }}>
          <Picker label="Prioritise rooms near (state)" value={f.state} options={STATES} allowClear clearLabel="My saved location" onChange={(v) => set({ state: v, area: '' })} />
          <Input label="Area (optional, ranks nearby rooms first)" value={f.area} onChangeText={(v) => set({ area: v })} editable={!!f.state} placeholder={f.state ? `e.g. ${areasFor(f.state)[0] || 'your area'}` : 'Pick a state first'} />
          <ScrollView horizontal showsHorizontalScrollIndicator={false} contentContainerStyle={{ gap: 6, paddingTop: 8 }}>{areasFor(f.state).map((a) => <Pill key={a} label={a} on={f.area === a} onPress={() => set({ area: a })} />)}</ScrollView>
          <View style={{ flexDirection: 'row', gap: 8, marginTop: 12 }}>
            <View style={{ flex: 1 }}><Button small icon="locate" title="Near me now" busy={loc.busy} onPress={loc.locate} /></View>
            {picked ? <View style={{ flex: 1 }}><Button small v="outline" title="Save as mine" onPress={saveAsMine} /></View> : null}
          </View>
          {loc.err ? <T v="small" style={{ color: colors.danger, marginTop: 6 }}>{loc.err}</T> : null}{msg ? <T v="small" style={{ marginTop: 6 }}>{msg}</T> : null}
        </View>}
      </Card>
      <Input value={q} onChangeText={setQ} placeholder="Search rooms" icon="search" returnKeyType="search" autoCorrect={false} right={q ? <Press onPress={() => setQ('')} haptic={false} accessibilityLabel="Clear search"><Icon name="close-circle" size={18} color={colors.faint} /></Press> : undefined} style={{ marginTop: -8 }} />
      <ScrollView horizontal showsHorizontalScrollIndicator={false} contentContainerStyle={{ gap: 8, paddingVertical: 12 }}>
        <Pill label="All rooms" on={!f.type} onPress={() => set({ type: '' })} /><Pill label="🛍️ Group shopping" on={f.type === 'PHYSICAL'} onPress={() => set({ type: f.type === 'PHYSICAL' ? '' : 'PHYSICAL', category: '' })} /><Pill label="💳 Subscriptions" on={f.type === 'SUBSCRIPTION'} onPress={() => set({ type: f.type === 'SUBSCRIPTION' ? '' : 'SUBSCRIPTION', category: '', platform: '' })} />
      </ScrollView>
      {f.type !== 'SUBSCRIPTION' && <>
        <ScrollView horizontal showsHorizontalScrollIndicator={false} contentContainerStyle={{ gap: 8, paddingBottom: 10 }}><Pill label="All stores" on={!f.platform} onPress={() => set({ platform: '' })} />{PLATFORMS.map((p) => <Pill key={p} label={p} on={f.platform === p} onPress={() => set({ platform: f.platform === p ? '' : p })} />)}</ScrollView>
        <ScrollView horizontal showsHorizontalScrollIndicator={false} contentContainerStyle={{ gap: 8, paddingBottom: 10 }}><Pill label="All categories" on={!f.category} onPress={() => set({ category: '' })} />{CATS.map((c) => <Pill key={c} label={c} on={f.category === c} onPress={() => set({ category: f.category === c ? '' : c })} />)}</ScrollView>
      </>}
      <ScrollView horizontal showsHorizontalScrollIndicator={false} contentContainerStyle={{ gap: 8, paddingBottom: 12 }}>{[['nearby', 'Nearest'], ['new', 'Newest'], ['progress', 'Closest to target']].map(([k, l]) => <Pill key={k} label={`Sort: ${l}`} on={sort === k} onPress={() => setSort(k)} />)}</ScrollView>
    </View>
  );
  return (
    <SafeAreaView style={{ flex: 1, backgroundColor: colors.bg }} edges={['top']}>
      <Header title="Discover rooms" sub="Public rooms you can join right now" />
      <FlatList data={rooms} keyExtractor={(r) => r._id} contentContainerStyle={{ padding: 16, paddingBottom: 32 }} keyboardShouldPersistTaps="handled" keyboardDismissMode="on-drag"
        ListHeaderComponent={header} renderItem={({ item }) => <RoomCard room={item} />} initialNumToRender={4} windowSize={7} removeClippedSubviews
        refreshControl={<RefreshControl refreshing={list.isRefetching && !list.isFetchingNextPage} onRefresh={() => list.refetch()} tintColor={colors.brand} colors={[colors.brand]} />}
        onEndReachedThreshold={0.5} onEndReached={() => list.hasNextPage && !list.isFetchingNextPage && list.fetchNextPage()}
        ListFooterComponent={list.isFetchingNextPage ? <SkeletonList n={1} h={160} /> : null}
        ListEmptyComponent={list.isLoading ? <SkeletonList n={3} h={200} /> : list.error ? <ErrorState message={errMsg(list.error)} onRetry={() => list.refetch()} /> : <Empty text={filtered ? 'No rooms match your filters.' : 'No rooms yet. Create the first one!'} action={<Button full={false} small title="Create a room" onPress={() => router.push('/room/create')} />} />} />
    </SafeAreaView>
  );
}
