import React from 'react';
import { Text, View } from 'react-native';
import { router } from 'expo-router';
import { LinearGradient } from 'expo-linear-gradient';
import { colors, fonts, radius, shadow } from '@/theme';
import { BrandIcon, Icon, Press, ProgressBar, Spread, StatusChip, T } from './ui';
import { naira, pctOf } from '@/lib/format';
import { useBrand } from '@/hooks/useBrand';

const COVER: [string, string][] = [['#34D399', '#0F766E'], ['#2DD4BF', '#065F46'], ['#A3E635', '#047857'], ['#FCD34D', '#059669'], ['#6EE7B7', '#0E7490']];
const EMOJI: Record<string, string> = { Fashion: '👗', Electronics: '🎧', 'Home and Living': '🛋️', Beauty: '💄', Accessories: '⌚', 'General Shopping': '🛍️' };

export function RoomCard({ room, unread }: { room: any; unread?: number }) {
  const brand = useBrand(room.shoppingPlatform);
  const pct = pctOf(room.acceptedProductTotal, room.closingThreshold);
  const cover = COVER[(room.name || 'x').charCodeAt(0) % COVER.length];
  const left = Math.max(0, room.closingThreshold - room.acceptedProductTotal);
  const sub = room.roomType === 'SUBSCRIPTION';
  return (
    <Press onPress={() => router.push(`/room/${room._id}`)} style={{ backgroundColor: colors.card, borderRadius: radius.xl, borderWidth: 1, borderColor: colors.hair, overflow: 'hidden', marginBottom: 14, ...shadow, shadowOpacity: 0.08, elevation: 1 }} accessibilityLabel={`Open room ${room.name}`}>
      <LinearGradient colors={cover} start={{ x: 0, y: 0 }} end={{ x: 1, y: 1 }} style={{ height: 88, padding: 12 }}>
        <View style={{ flexDirection: 'row', gap: 6, flexWrap: 'wrap', paddingRight: 70 }}>
          <View style={{ backgroundColor: 'rgba(255,255,255,.92)', paddingHorizontal: 10, paddingVertical: 4, borderRadius: 99 }}><Text style={{ fontFamily: fonts.bold, fontSize: 11, color: colors.dark }}>{room.shoppingPlatform || 'Subscription'}</Text></View>
          <StatusChip s={room.status} />
        </View>
        <View style={{ position: 'absolute', right: 12, bottom: 10 }}>{brand?.logo ? <BrandIcon logo={brand.logo} name={room.shoppingPlatform} size={52} /> : <Text style={{ fontSize: 44, lineHeight: 57 }}>{sub ? room.subscription?.icon || '💳' : EMOJI[room.category] || '🛍️'}</Text>}</View>
        {unread ? <View style={{ position: 'absolute', top: 10, right: 12, backgroundColor: colors.gold, borderRadius: 99, paddingHorizontal: 8, paddingVertical: 2 }}><Text style={{ fontFamily: fonts.bold, fontSize: 11, color: colors.deep }}>{unread} new</Text></View> : null}
      </LinearGradient>
      <View style={{ padding: 14 }}>
        <Spread style={{ alignItems: 'flex-start' }}>
          <T v="h3" numberOfLines={1} style={{ flex: 1 }}>{room.name}</T>
          {room.match ? <View style={{ backgroundColor: room.match === 'area' ? colors.brand : colors.brand100, paddingHorizontal: 8, paddingVertical: 2, borderRadius: 99 }}><Text style={{ fontFamily: fonts.bold, fontSize: 10, color: room.match === 'area' ? '#fff' : colors.brand700 }}>{room.match === 'area' ? 'In your area' : 'In your state'}</Text></View> : null}
        </Spread>
        {sub ? <T v="small" style={{ marginTop: 2 }}>{room.subscription?.planName} · <T v="label">{naira(room.subscription?.perMemberKobo)}</T> each</T> : null}
        {room.state ? <View style={{ flexDirection: 'row', alignItems: 'center', gap: 4, marginTop: 3 }}><Icon name="location-outline" size={13} color={colors.muted} /><T v="small">{[room.area, room.state].filter(Boolean).join(', ')}</T></View> : null}
        <Spread style={{ marginTop: 12, marginBottom: 6 }}><T v="small"><T v="label">{naira(room.acceptedProductTotal)}</T> of {naira(room.closingThreshold)}</T><T v="label" style={{ color: colors.brand700 }}>{pct}%</T></Spread>
        <ProgressBar value={pct} />
        <Spread style={{ marginTop: 10 }}>
          <View style={{ flexDirection: 'row', gap: 4, alignItems: 'center' }}><Icon name="people-outline" size={14} color={colors.muted} /><T v="small">{room.participantCount ?? '—'}{room.capacity ? `/${room.capacity}` : ''} members</T></View>
          <T v="small">{room.status === 'OPEN' ? `${naira(left)} to go` : sub ? 'Funded' : 'Closed'}</T>
        </Spread>
      </View>
    </Press>
  );
}
