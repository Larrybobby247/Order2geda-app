import React, { useState } from 'react';
import { View } from 'react-native';
import { router, useLocalSearchParams } from 'expo-router';
import { AuthShell } from '@/components/AuthShell';
import { Button, Notice } from '@/components/ui';
import { api, errMsg } from '@/lib/api';
import { useAuth } from '@/lib/auth';
import { pendingRoute } from '@/lib/linking';

export default function Invite() {
  const { token } = useLocalSearchParams<{ token: string }>(); const { status } = useAuth();
  const [err, setErr] = useState(''); const [busy, setBusy] = useState(false);
  const join = async () => {
    if (status !== 'in') { pendingRoute.set(`/invite/${token}`); return router.replace('/(auth)/login'); }
    if (busy) return; setBusy(true); setErr('');
    try { const r = await api('/rooms/join-by-token', { method: 'POST', body: { token } }); router.replace(`/room/${r.roomId}`); }
    catch (e) { setErr(errMsg(e) + ' The link may have expired or been revoked.'); } finally { setBusy(false); }
  };
  return (
    <AuthShell title="Private room invitation" sub={status === 'in' ? 'Joining does not mean you have paid.' : 'Log in or register first, then you will come straight back to this invitation.'}>
      <View style={{ marginTop: 18, gap: 12 }}>{err ? <Notice tone="err" text={err} /> : null}<Button title={status === 'in' ? 'Accept invitation' : 'Log in to accept'} busy={busy} onPress={join} /></View>
    </AuthShell>
  );
}
