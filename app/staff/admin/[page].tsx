import React from 'react';
import { View } from 'react-native';
import { useLocalSearchParams } from 'expo-router';
import { useQueryClient } from '@tanstack/react-query';
import { Empty, Screen } from '@/components/ui';
import { Header } from '@/components/Header';
import { StaffNav } from '@/components/StaffUI';
import { useAuth } from '@/lib/auth';
import * as A from '@/components/admin/AdminScreens';

const PAGES: Record<string, [string, React.ComponentType]> = {
  dashboard: ['Overview', A.Dashboard], users: ['Users', A.Users], rooms: ['Rooms', A.Rooms], refunds: ['Refunds', A.Refunds], payments: ['Payments', A.Payments], moderators: ['Moderators', A.Moderators],
  'compensation-rules': ['Compensation rules', A.CompensationRules], compensation: ['Moderator compensation', A.Compensation], commissions: ['Commission', A.Commissions], wallets: ['Wallets', A.Wallets],
  announcements: ['Announcements', A.Announcements], subscriptions: ['Subscription rooms', A.Subscriptions], delivery: ['Shared delivery fees', A.Delivery], catalog: ['Catalogue', A.Catalog], settings: ['Platform settings', A.Settings], security: ['Account security', A.Security],
};
// One route serves every admin section (/staff/admin/<page>); the server enforces ADMIN on every endpoint regardless of what the client shows.
export default function AdminPage() {
  const { page } = useLocalSearchParams<{ page: string }>(); const { me } = useAuth(); const qc = useQueryClient(); const [refreshing, setRefreshing] = React.useState(false);
  const entry = PAGES[String(page)];
  if (me?.role !== 'ADMIN') return <Screen pad={false}><Header back title="Admin" /><Empty icon="lock-closed-outline" text="You don't have access to this area." /></Screen>;
  if (!entry) return <Screen pad={false}><Header back title="Admin" /><StaffNav current="" /><Empty text="That admin page doesn't exist." /></Screen>;
  const [title, Body] = entry;
  return <Screen pad={false} refreshing={refreshing} onRefresh={async () => { setRefreshing(true); await qc.invalidateQueries(); setRefreshing(false); }}><Header title={title} /><StaffNav current={String(page)} /><View style={{ padding: 16 }}><Body /></View></Screen>;
}
