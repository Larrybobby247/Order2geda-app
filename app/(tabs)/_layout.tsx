import React from 'react';
import { Tabs } from 'expo-router';
import { Platform } from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import { Ionicons } from '@expo/vector-icons';
import { useQuery } from '@tanstack/react-query';
import { api } from '@/lib/api';
import { colors, fonts } from '@/theme';
import * as H from '@/lib/haptics';

export default function TabsLayout() {
  const ins = useSafeAreaInsets();
  const mine = useQuery({ queryKey: ['my-rooms'], queryFn: () => api('/rooms/mine'), refetchInterval: 30000 });
  const unread = (mine.data || []).reduce((s: number, r: any) => s + (r.unread || 0), 0);
  const icon = (a: any, b: any) => ({ color, focused, size }: any) => <Ionicons name={focused ? a : b} size={size} color={color} />;
  return (
    <Tabs screenListeners={{ tabPress: () => H.tap() }} screenOptions={{
      headerShown: false, tabBarActiveTintColor: colors.brand700, tabBarInactiveTintColor: colors.faint,
      tabBarLabelStyle: { fontFamily: fonts.semi, fontSize: 11 },
      tabBarStyle: { backgroundColor: colors.card, borderTopColor: colors.hair, height: 56 + ins.bottom, paddingBottom: Math.max(ins.bottom, Platform.OS === 'android' ? 8 : 0), paddingTop: 6 },
      tabBarBadgeStyle: { backgroundColor: colors.gold, color: colors.deep, fontFamily: fonts.bold, fontSize: 10 },
    }}>
      <Tabs.Screen name="home" options={{ title: 'Home', tabBarIcon: icon('home', 'home-outline') }} />
      <Tabs.Screen name="discover" options={{ title: 'Discover', tabBarIcon: icon('search', 'search-outline') }} />
      <Tabs.Screen name="rooms" options={{ title: 'My rooms', tabBarIcon: icon('chatbubbles', 'chatbubbles-outline'), tabBarBadge: unread > 0 ? (unread > 99 ? '99+' : unread) : undefined }} />
      <Tabs.Screen name="orders" options={{ title: 'Orders', tabBarIcon: icon('bag-handle', 'bag-handle-outline') }} />
      <Tabs.Screen name="profile" options={{ title: 'Profile', tabBarIcon: icon('person-circle', 'person-circle-outline') }} />
    </Tabs>
  );
}
