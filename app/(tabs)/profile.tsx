import React, { useState } from 'react';
import { ActivityIndicator, Alert, Pressable, View } from 'react-native';
import { router } from 'expo-router';
import { LinearGradient } from 'expo-linear-gradient';
import { Avatar, Icon, Notice, Screen, T } from '@/components/ui';
import { Header } from '@/components/Header';
import { MenuGroup, MenuRow } from '@/components/Menu';
import { useAuth } from '@/lib/auth';
import { api, errMsg } from '@/lib/api';
import { chooseImage, uploadImage } from '@/lib/uploads';
import { dateOf } from '@/lib/format';
import { colors, fonts } from '@/theme';
import * as H from '@/lib/haptics';
import { useTheme } from '@/lib/theme';
import { Toggle } from '@/components/ui';

export default function Profile() {
  const { me, refresh, signOut } = useAuth(); const { pref, resolved, setPref } = useTheme(); const [up, setUp] = useState(false); const [msg, setMsg] = useState<{ ok: boolean; t: string } | null>(null);
  if (!me) return null;
  const photo = async () => {
    const p = await chooseImage(); if (!p) return; setUp(true); setMsg(null);
    try { const url = await uploadImage(p.uri, 'avatar'); await api('/me/profile', { method: 'PATCH', body: { profileImage: url } }); await refresh(); H.success(); setMsg({ ok: true, t: 'Photo updated' }); } catch (x) { setMsg({ ok: false, t: errMsg(x) }); } finally { setUp(false); }
  };
  const verify = () => api('/auth/resend-verification', { method: 'POST' }).then(() => Alert.alert('Verification email sent', 'Check your inbox and tap the link on this phone.')).catch((e) => Alert.alert('Could not send', errMsg(e)));
  const logout = () => Alert.alert('Log out?', 'You will need to log in again to see your rooms and orders.', [{ text: 'Cancel', style: 'cancel' }, { text: 'Log out', style: 'destructive', onPress: () => signOut() }]);
  return (
    <Screen pad={false} edges={['top']}>
      <Header title="Profile" />
      <View style={{ padding: 16, paddingTop: 4 }}>
        <LinearGradient colors={[colors.deep, colors.dark, '#047857']} start={{ x: 0, y: 0 }} end={{ x: 1, y: 1 }} style={{ borderRadius: 26, padding: 20, overflow: 'hidden' }}>
          <View style={{ position: 'absolute', right: -30, top: -30, width: 130, height: 130, borderRadius: 65, backgroundColor: 'rgba(251,191,36,.22)' }} />
          <View style={{ flexDirection: 'row', alignItems: 'center', gap: 16 }}>
            <Pressable onPress={photo} accessibilityLabel="Change profile photo"><View style={{ borderWidth: 3, borderColor: 'rgba(255,255,255,.3)', borderRadius: 44 }}><Avatar u={me} size={76} /></View>
              <View style={{ position: 'absolute', right: -2, bottom: -2, width: 30, height: 30, borderRadius: 15, backgroundColor: colors.gold, alignItems: 'center', justifyContent: 'center', borderWidth: 2, borderColor: colors.dark }}>{up ? <ActivityIndicator size="small" color={colors.deep} /> : <Icon name="camera" size={14} color={colors.deep} />}</View></Pressable>
            <View style={{ flex: 1 }}><T numberOfLines={1} style={{ color: '#fff', fontFamily: fonts.black, fontSize: 20 }}>{me.fullName}</T><T numberOfLines={1} style={{ color: colors.brand200, fontSize: 13 }}>{me.email}</T>
              <View style={{ flexDirection: 'row', gap: 6, marginTop: 8, flexWrap: 'wrap' }}>
                {me.emailVerified ? <View style={{ flexDirection: 'row', gap: 4, alignItems: 'center', backgroundColor: 'rgba(255,255,255,.15)', borderRadius: 99, paddingHorizontal: 10, paddingVertical: 4 }}><Icon name="checkmark-circle" size={12} color="#fff" /><T v="tiny" style={{ color: '#fff', fontFamily: fonts.bold }}>Email verified</T></View> : <Pressable onPress={verify} style={{ flexDirection: 'row', gap: 4, alignItems: 'center', backgroundColor: colors.gold, borderRadius: 99, paddingHorizontal: 10, paddingVertical: 4 }}><Icon name="mail-unread" size={12} color={colors.deep} /><T v="tiny" style={{ color: colors.deep, fontFamily: fonts.bold }}>Verify email</T></Pressable>}
                {me.createdAt ? <View style={{ backgroundColor: 'rgba(255,255,255,.15)', borderRadius: 99, paddingHorizontal: 10, paddingVertical: 4 }}><T v="tiny" style={{ color: '#fff', fontFamily: fonts.bold }}>Since {dateOf(me.createdAt)}</T></View> : null}
              </View></View>
          </View>
        </LinearGradient>
        {msg ? <View style={{ marginTop: 10 }}><Notice tone={msg.ok ? 'ok' : 'err'} text={msg.t} /></View> : null}

        <MenuGroup>
          <MenuRow icon="person-outline" label="Personal information" sub="Name and phone number" onPress={() => router.push('/account/personal')} />
          <MenuRow icon="home-outline" label="Delivery address" sub="Where your order arrives in Nigeria" onPress={() => router.push('/account/address')} />
          <MenuRow icon="location-outline" label="Your location" sub={me.location?.state ? [me.location.area, me.location.state].filter(Boolean).join(', ') : 'Rooms near you are shown first'} onPress={() => router.push('/account/location')} />
          <MenuRow icon="notifications-outline" label="Notifications" sub="Push and email preferences" onPress={() => router.push('/account/notifications')} />
          <MenuRow icon="lock-closed-outline" label="Security" sub="Change your password" onPress={() => router.push('/account/security')} last />
        </MenuGroup>
        <View style={{ backgroundColor: colors.card, borderRadius: 22, borderWidth: 1, borderColor: colors.hair, marginTop: 14, paddingHorizontal: 16, paddingVertical: 6 }}>
          <T v="tiny" style={{ letterSpacing: 1, marginTop: 8 }}>APPEARANCE</T>
          <Toggle label="Dark mode" desc={pref === 'system' ? 'Following your phone setting' : 'Switch the whole app to a dark theme'} value={resolved === 'dark'} onChange={(v) => setPref(v ? 'dark' : 'light')} />
          <Toggle label="Match my phone's setting" desc="Automatically light or dark with your device" value={pref === 'system'} onChange={(v) => setPref(v ? 'system' : resolved)} />
        </View>
        <MenuGroup>
          <MenuRow icon="wallet-outline" label="Wallet" onPress={() => router.push('/wallet')} />
          <MenuRow icon="gift-outline" label="Invite friends" sub={`Your code: ${me.referralCode}`} onPress={() => router.push('/referrals')} last />
        </MenuGroup>
        {me.role !== 'CUSTOMER' && <MenuGroup><MenuRow icon="shield-checkmark-outline" label={me.role === 'ADMIN' ? 'Admin tools' : 'Moderator tools'} onPress={() => router.push(me.role === 'ADMIN' ? '/staff/admin/dashboard' : '/staff/mod/rooms')} last /></MenuGroup>}
        <MenuGroup>
          <MenuRow icon="help-buoy-outline" label="Help & support" sub="FAQs and contact" onPress={() => router.push('/help')} />
          <MenuRow icon="document-text-outline" label="Terms & Conditions" onPress={() => router.push('/legal/terms')} />
          <MenuRow icon="shield-outline" label="Privacy Policy" onPress={() => router.push('/legal/privacy')} />
          <MenuRow icon="return-down-back-outline" label="Refund Policy" onPress={() => router.push('/legal/refunds')} />
          <MenuRow icon="car-outline" label="Shipping Policy" onPress={() => router.push('/legal/shipping')} last />
        </MenuGroup>
        <MenuGroup><MenuRow icon="log-out-outline" label="Log out" danger onPress={logout} right={<View />} last /></MenuGroup>
        <T v="tiny" style={{ textAlign: 'center', marginTop: 18 }}>Order2Geda · v1.0.0</T>
      </View>
    </Screen>
  );
}
