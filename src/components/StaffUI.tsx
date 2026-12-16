import React, { useState } from 'react';
import { Alert, Platform, Pressable, ScrollView, View } from 'react-native';
import { router } from 'expo-router';
import { useAuth } from '@/lib/auth';
import { api, errMsg } from '@/lib/api';
import { colors } from '@/theme';
import { Button, Card, Input, Notice, Pill, T } from './ui';
import * as H from '@/lib/haptics';

/** Section switcher shown at the top of staff list screens. */
export function StaffNav({ current }: { current: string }) {
  const { me } = useAuth();
  const mod: [string, string, string][] = [['rooms', 'Rooms', '/staff/mod/rooms'], ['earnings', 'Earnings', '/staff/mod/earnings'], ['security', 'Security', '/staff/mod/security']];
  const adm: [string, string, string][] = [['dashboard', 'Dashboard', '/staff/admin/dashboard'], ['users', 'Users', '/staff/admin/users'], ['rooms', 'Rooms', '/staff/admin/rooms'], ['refunds', 'Refunds', '/staff/admin/refunds'], ['payments', 'Payments', '/staff/admin/payments'], ['moderators', 'Moderators', '/staff/admin/moderators'], ['compensation-rules', 'Pay rules', '/staff/admin/compensation-rules'], ['compensation', 'Pay', '/staff/admin/compensation'], ['delivery', 'Delivery', '/staff/admin/delivery'], ['commissions', 'Commission', '/staff/admin/commissions'], ['wallets', 'Wallets', '/staff/admin/wallets'], ['announcements', 'Announce', '/staff/admin/announcements'], ['subscriptions', 'Subscriptions', '/staff/admin/subscriptions'], ['catalog', 'Catalogue', '/staff/admin/catalog'], ['settings', 'Settings', '/staff/admin/settings'], ['security', 'Security', '/staff/admin/security']];
  const items = me?.role === 'ADMIN' ? adm : mod;
  return <View style={{ height: 52 }}><ScrollView horizontal showsHorizontalScrollIndicator={false} contentContainerStyle={{ gap: 8, paddingHorizontal: 16, paddingVertical: 8 }}>
    {items.map(([k, l, to]) => <Pill key={k} label={l} on={current === k} onPress={() => current !== k && router.replace(to as any)} />)}
    <Pill label="← Customer app" onPress={() => router.replace('/(tabs)/home')} />
  </ScrollView></View>;
}

/** Cross-platform text prompt (Alert.prompt is iOS-only). */
export function PromptBox({ visible, title, placeholder, onSubmit, onCancel, multiline }: any) {
  const [v, setV] = useState('');
  if (!visible) return null;
  return <Card style={{ marginTop: 10, borderColor: colors.brand200 }}><T v="label">{title}</T><Input value={v} onChangeText={setV} placeholder={placeholder} multiline={multiline} autoFocus /><View style={{ flexDirection: 'row', gap: 8, marginTop: 12 }}><View style={{ flex: 1 }}><Button small v="outline" title="Cancel" onPress={() => { setV(''); onCancel(); }} /></View><View style={{ flex: 1 }}><Button small title="Submit" onPress={() => { const t = v; setV(''); onSubmit(t); }} /></View></View></Card>;
}
export const confirmAsync = (title: string, msg: string, ok = 'Confirm') => new Promise<boolean>((res) => Alert.alert(title, msg, [{ text: 'Cancel', style: 'cancel', onPress: () => res(false) }, { text: ok, onPress: () => res(true) }], { cancelable: true, onDismiss: () => res(false) }));

export function TwoFactorCard() {
  const [setup, setSetup] = useState<any>(null); const [code, setCode] = useState(''); const [msg, setMsg] = useState<{ ok: boolean; t: string } | null>(null);
  const start = () => api('/auth/2fa/setup', { method: 'POST' }).then(setSetup).catch((e) => setMsg({ ok: false, t: errMsg(e) }));
  const enable = () => api('/auth/2fa/enable', { method: 'POST', body: { code } }).then(() => { H.success(); setMsg({ ok: true, t: 'Two-factor authentication enabled' }); setSetup(null); setCode(''); }).catch((x) => setMsg({ ok: false, t: errMsg(x) }));
  return <Card><T v="h3">Two-factor authentication</T><T v="small" style={{ marginTop: 4 }}>Protect your account with an authenticator app (Google Authenticator, Authy, Microsoft Authenticator).</T>
    {!setup ? <View style={{ marginTop: 12 }}><Button small title="Set up 2FA" onPress={start} /></View> : <View><T v="small" style={{ marginTop: 10 }}>Add this key in your app (manual entry):</T><T selectable style={{ backgroundColor: colors.sunk, borderRadius: 10, padding: 10, marginTop: 6 }}>{setup.secret}</T><Input value={code} onChangeText={setCode} placeholder="6-digit code" keyboardType="number-pad" maxLength={6} /><View style={{ marginTop: 12 }}><Button small title="Verify & enable" onPress={enable} /></View></View>}
    {msg ? <View style={{ marginTop: 10 }}><Notice tone={msg.ok ? 'ok' : 'err'} text={msg.t} /></View> : null}</Card>;
}
