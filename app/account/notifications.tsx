import React, { useCallback, useEffect, useState } from 'react';
import { AppState, Linking, View } from 'react-native';
import { Button, Card, Notice, Screen, Toggle, T } from '@/components/ui';
import { Header } from '@/components/Header';
import { useAuth } from '@/lib/auth';
import { api, errMsg } from '@/lib/api';
import { PermState, permissionState, registerForPush, requestPermission } from '@/lib/notifications';
import * as H from '@/lib/haptics';

export default function NotificationSettings() {
  const { me, refresh } = useAuth(); const np = me?.notificationPreferences || {};
  const [pref, setPref] = useState({ email: np.email !== false, push: np.push !== false, chatEmail: !!np.chatEmail }); const [perm, setPerm] = useState<PermState>('undetermined'); const [m, setM] = useState<{ ok: boolean; t: string } | null>(null); const [busy, setBusy] = useState(false);
  const check = useCallback(() => permissionState().then(setPerm).catch(() => {}), []);
  useEffect(() => { check(); const s = AppState.addEventListener('change', (st) => st === 'active' && check()); return () => s.remove(); }, [check]);
  const enable = async () => { const ok = await requestPermission(); await check(); if (ok) { await registerForPush({ force: true }); H.success(); } else if (perm === 'denied') Linking.openSettings(); };
  const save = async () => { if (busy) return; setBusy(true); setM(null); try { await api('/me/preferences', { method: 'PATCH', body: pref }); await refresh(); H.success(); setM({ ok: true, t: 'Preferences saved' }); } catch (e) { setM({ ok: false, t: errMsg(e) }); } finally { setBusy(false); } };
  return (
    <Screen pad={false}><Header back title="Notifications" sub="Choose how we reach you" /><View style={{ padding: 16, gap: 14 }}>
      {perm === 'granted' ? <Notice tone="ok" icon="checkmark-circle" text="Push notifications are allowed on this phone." /> : <Card><T v="h3">Push notifications are off on this phone</T><T v="small" style={{ marginTop: 4 }}>{perm === 'denied' ? 'You blocked notifications. Open Settings to allow them so we can alert you about messages, payments and delivery.' : 'Allow notifications to get alerts about messages, payments and delivery.'}</T><View style={{ marginTop: 12 }}><Button small icon={perm === 'denied' ? 'settings-outline' : 'notifications'} title={perm === 'denied' ? 'Open Settings' : 'Allow notifications'} onPress={perm === 'denied' ? () => Linking.openSettings() : enable} /></View></Card>}
      <Card>
        <Toggle label="Email notifications" desc="Payments, order updates and refunds" value={pref.email} onChange={(v) => setPref({ ...pref, email: v })} />
        <Toggle label="Push notifications" desc="Alerts on this phone" value={pref.push} onChange={(v) => setPref({ ...pref, push: v })} />
        <Toggle label="Chat messages by email" desc="Off by default to avoid inbox spam" value={pref.chatEmail} onChange={(v) => setPref({ ...pref, chatEmail: v })} />
        {m ? <View style={{ marginTop: 10 }}><Notice tone={m.ok ? 'ok' : 'err'} text={m.t} /></View> : null}
        <View style={{ marginTop: 14 }}><Button title="Save preferences" busy={busy} onPress={save} /></View>
      </Card>
    </View></Screen>
  );
}
