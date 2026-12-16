import React, { useCallback, useState } from 'react';
import { Pressable, ScrollView, Text, View } from 'react-native';
import { router } from 'expo-router';
import { useQuery, useQueryClient } from '@tanstack/react-query';
import Animated, { FadeInDown } from 'react-native-reanimated';
import { Screen, Hero, Icon, IconName, Press, SectionTitle, SkeletonList, Empty, Button, Spread, T, Pill, Row, Card } from '@/components/ui';
import { RoomCard } from '@/components/RoomCard';
import { IconBtn } from '@/components/Header';
import { api } from '@/lib/api';
import { naira } from '@/lib/format';
import { useAuth } from '@/lib/auth';
import { colors, fonts } from '@/theme';

const CATS: [string, string][] = [['Fashion', '👗'], ['Electronics', '🎧'], ['Home and Living', '🛋️'], ['Beauty', '💄'], ['Accessories', '⌚'], ['General Shopping', '🛍️']];

export default function Home() {
  const { me } = useAuth(); const qc = useQueryClient(); const [refreshing, setRefreshing] = useState(false);
  const wallet = useQuery({ queryKey: ['wallet'], queryFn: () => api('/me/wallet') });
  const bell = useQuery({ queryKey: ['bell'], queryFn: () => api('/me/notifications?unread=1'), refetchInterval: 45000 });
  const mine = useQuery({ queryKey: ['my-rooms'], queryFn: () => api('/rooms/mine'), refetchInterval: 30000 });
  const loc = me?.location?.state ? me.location : null;
  const near = useQuery({ queryKey: ['rooms', 'near', loc?.state, loc?.area], enabled: !!loc, meta: { persist: true }, queryFn: () => api(`/rooms?sort=nearby&nearState=${encodeURIComponent(loc!.state!)}&nearArea=${encodeURIComponent(loc!.area || '')}&limit=4`) });
  const open = useQuery({ queryKey: ['rooms', 'home'], meta: { persist: true }, queryFn: () => api('/rooms?sort=progress') });
  const onRefresh = useCallback(async () => { setRefreshing(true); await qc.invalidateQueries(); setRefreshing(false); }, [qc]);
  const h = new Date().getHours(); const greet = h < 12 ? 'Good morning' : h < 17 ? 'Good afternoon' : 'Good evening'; const first = (me?.fullName || '').split(' ')[0];
  const quick: [IconName, string, () => void][] = [['search', 'Discover', () => router.push('/(tabs)/discover')], ['add-circle', 'Create room', () => router.push('/room/create')], ['bag-handle', 'My orders', () => router.push('/(tabs)/orders')], ['person-add', 'Invite friends', () => router.push('/referrals')]];
  return (
    <Screen refreshing={refreshing} onRefresh={onRefresh} pad={false}>
      <View style={{ padding: 16, paddingBottom: 32 }}>
        <Spread style={{ marginBottom: 14 }}>
          <T v="small" style={{ fontFamily: fonts.bold, color: colors.title, fontSize: 18, lineHeight: 23 }}>Order<Text style={{ color: colors.amber }}>2</Text>Geda</T>
          <IconBtn name="notifications-outline" label="Notifications" badge={bell.data?.unread} onPress={() => router.push('/notifications')} />
        </Spread>
        <Animated.View entering={FadeInDown.duration(450)}>
          <Hero>
            <T style={{ color: colors.brand200, fontFamily: fonts.semi }}>{greet}{first ? `, ${first}` : ''} 👋</T>
            <T v="h1" style={{ color: '#fff', fontSize: 24, marginTop: 4 }}>Your next group order starts here.</T>
            <T style={{ color: 'rgba(209,250,229,.85)', fontSize: 14, marginTop: 6 }}>Join a room, add your items and shop together.</T>
            <Row style={{ marginTop: 16 }}>
              <Press onPress={() => router.push('/(tabs)/discover')} style={{ backgroundColor: colors.gold, borderRadius: 16, paddingHorizontal: 16, paddingVertical: 12, flexDirection: 'row', gap: 6, alignItems: 'center' }}><Text style={{ fontFamily: fonts.black, color: colors.deep }}>Explore rooms</Text><Icon name="arrow-forward" size={16} color={colors.deep} /></Press>
              <Press onPress={() => router.push('/wallet')} style={{ backgroundColor: 'rgba(255,255,255,.12)', borderRadius: 16, paddingHorizontal: 14, paddingVertical: 12, flexDirection: 'row', gap: 6, alignItems: 'center' }}><Icon name="wallet-outline" size={16} color="#fff" /><Text style={{ fontFamily: fonts.bold, color: '#fff' }}>{wallet.data ? naira(wallet.data.balance) : '···'}</Text></Press>
            </Row>
          </Hero>
        </Animated.View>

        <View style={{ flexDirection: 'row', gap: 10, marginTop: 16 }}>
          {quick.map(([ic, l, fn], i) => (
            <Animated.View key={l} entering={FadeInDown.delay(80 + i * 60)} style={{ flex: 1 }}>
              <Press onPress={fn} style={{ backgroundColor: colors.card, borderRadius: 18, borderWidth: 1, borderColor: colors.hair, paddingVertical: 12, alignItems: 'center', gap: 8 }}>
                <View style={{ width: 42, height: 42, borderRadius: 14, backgroundColor: colors.brand100, alignItems: 'center', justifyContent: 'center' }}><Icon name={ic} size={20} color={colors.brand700} /></View>
                <Text style={{ fontFamily: fonts.bold, fontSize: 11, color: colors.ink, textAlign: 'center' }}>{l}</Text>
              </Press>
            </Animated.View>
          ))}
        </View>

        {me && me.role !== 'CUSTOMER' && (
          <Press onPress={() => router.push(me.role === 'ADMIN' ? '/staff/admin/dashboard' : '/staff/mod/rooms')} style={{ marginTop: 14, flexDirection: 'row', alignItems: 'center', gap: 12, backgroundColor: colors.deep, borderRadius: 18, padding: 14 }}>
            <Icon name="shield-checkmark" size={22} color={colors.gold} /><View style={{ flex: 1 }}><T v="h3" style={{ color: '#fff' }}>{me.role === 'ADMIN' ? 'Admin tools' : 'Moderator tools'}</T><T v="small" style={{ color: colors.brand200 }}>Manage rooms, payments and shipping</T></View><Icon name="chevron-forward" size={18} color="#fff" />
          </Press>
        )}

        <SectionTitle title="Browse by category" />
        <ScrollView horizontal showsHorizontalScrollIndicator={false} contentContainerStyle={{ gap: 8, paddingRight: 16 }} style={{ marginHorizontal: -16, paddingHorizontal: 16 }}>
          {CATS.map(([c, e]) => <Pill key={c} label={`${e}  ${c}`} onPress={() => router.push({ pathname: '/(tabs)/discover', params: { category: c } })} />)}
        </ScrollView>

        {me && !loc && (
          <Press onPress={() => router.push('/account/location')} style={{ marginTop: 18, flexDirection: 'row', alignItems: 'center', gap: 12, backgroundColor: colors.warnBg, borderRadius: 18, borderWidth: 1, borderColor: '#FDE68A', padding: 14 }}>
            <Icon name="location" size={22} color={colors.amber} /><View style={{ flex: 1 }}><T v="h3">Set your location</T><T v="small">We'll show rooms near you first.</T></View><Icon name="chevron-forward" size={18} />
          </Press>
        )}

        {loc && <>
          <SectionTitle title={`Suggested near ${loc.area || loc.state}`} action="See more" onAction={() => router.push('/(tabs)/discover')} />
          {near.isLoading ? <SkeletonList n={1} h={200} /> : near.data?.length ? near.data.slice(0, 3).map((r: any) => <RoomCard key={r._id} room={r} />) : <Card><T v="small">No open rooms yet in {loc.state}. Start one and neighbours will find it.</T></Card>}
        </>}

        <SectionTitle title="Your rooms" action="See all" onAction={() => router.push('/(tabs)/rooms')} />
        {mine.isLoading ? <SkeletonList n={1} h={200} /> : mine.data?.length ? mine.data.slice(0, 2).map((r: any) => <RoomCard key={r._id} room={r} unread={r.unread} />) : <Empty icon="chatbubbles-outline" text="You haven't joined a room yet. Find one that matches what you want to buy." action={<Button title="Explore rooms" full={false} small onPress={() => router.push('/(tabs)/discover')} />} />}

        <SectionTitle title="Rooms filling up fast" action="Discover" onAction={() => router.push('/(tabs)/discover')} />
        {open.isLoading ? <SkeletonList n={2} h={200} /> : open.data?.length ? open.data.slice(0, 4).map((r: any) => <RoomCard key={r._id} room={r} />) : <Empty text="No public rooms are open right now. Start the first one!" />}

        <Press onPress={() => router.push('/referrals')} style={{ marginTop: 6, flexDirection: 'row', alignItems: 'center', gap: 14, backgroundColor: colors.brand100, borderRadius: 22, borderWidth: 1, borderColor: '#FDE68A', padding: 16 }}>
          <View style={{ width: 48, height: 48, borderRadius: 16, backgroundColor: colors.card, alignItems: 'center', justifyContent: 'center' }}><Icon name="gift" size={24} color={colors.brand700} /></View>
          <View style={{ flex: 1 }}><T v="h3" style={{ color: colors.title }}>Invite friends, earn wallet credit</T><T v="small">You earn ₦500 when a friend completes their first paid order.</T></View>
        </Press>
      </View>
    </Screen>
  );
}
