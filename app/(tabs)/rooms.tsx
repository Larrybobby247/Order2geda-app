import React from 'react';
import { FlatList, RefreshControl } from 'react-native';
import { router } from 'expo-router';
import { useQuery } from '@tanstack/react-query';
import { SafeAreaView } from 'react-native-safe-area-context';
import { Button, Empty, ErrorState, SkeletonList } from '@/components/ui';
import { Header, IconBtn } from '@/components/Header';
import { RoomCard } from '@/components/RoomCard';
import { api, errMsg } from '@/lib/api';
import { colors } from '@/theme';

export default function MyRooms() {
  const q = useQuery({ queryKey: ['my-rooms'], queryFn: () => api('/rooms/mine'), refetchInterval: 30000 });
  return (
    <SafeAreaView style={{ flex: 1, backgroundColor: colors.bg }} edges={['top']}>
      <Header title="My rooms" sub="Chats, funding and orders in one place" right={<IconBtn name="add" label="Create a room" onPress={() => router.push('/room/create')} />} />
      <FlatList data={q.data || []} keyExtractor={(r: any) => r._id} contentContainerStyle={{ padding: 16, paddingBottom: 32 }} renderItem={({ item }) => <RoomCard room={item} unread={item.unread} />}
        refreshControl={<RefreshControl refreshing={q.isRefetching} onRefresh={() => q.refetch()} tintColor={colors.brand} colors={[colors.brand]} />} initialNumToRender={4} windowSize={7}
        ListEmptyComponent={q.isLoading ? <SkeletonList n={3} h={200} /> : q.error ? <ErrorState message={errMsg(q.error)} onRetry={() => q.refetch()} /> : <Empty icon="chatbubbles-outline" text="You haven't joined any rooms yet." action={<Button full={false} small title="Explore rooms" onPress={() => router.push('/(tabs)/discover')} />} />} />
    </SafeAreaView>
  );
}
