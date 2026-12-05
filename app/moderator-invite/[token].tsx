import React, { useState } from 'react';
import { View } from 'react-native';
import { router, useLocalSearchParams } from 'expo-router';
import { useForm } from 'react-hook-form';
import { zodResolver } from '@hookform/resolvers/zod';
import { z } from 'zod';
import { AuthShell } from '@/components/AuthShell';
import { Button, Field, Notice } from '@/components/ui';
import { api, errMsg } from '@/lib/api';
import { useAuth } from '@/lib/auth';

const schema = z.object({ fullName: z.string().trim().min(2, 'Enter your name'), phone: z.string().trim().min(7, 'Enter your phone'), password: z.string().min(8, 'At least 8 characters') });
export default function ModeratorInvite() {
  const { token } = useLocalSearchParams<{ token: string }>(); const { signIn } = useAuth();
  const [err, setErr] = useState(''); const [busy, setBusy] = useState(false);
  const { control, handleSubmit } = useForm({ resolver: zodResolver(schema), defaultValues: { fullName: '', phone: '', password: '' } });
  const submit = handleSubmit(async (v) => {
    if (busy) return; setBusy(true); setErr('');
    try { const r = await api('/moderator/invite/accept', { method: 'POST', auth: false, body: { token, ...v } }); await signIn(r.token); router.replace('/staff/mod/rooms'); } catch (e) { setErr(errMsg(e)); } finally { setBusy(false); }
  });
  return (
    <AuthShell title="Moderator invitation" sub="Existing members: use your current password.">
      <Field control={control} name="fullName" label="Full name" icon="person-outline" />
      <Field control={control} name="phone" label="Phone" icon="call-outline" keyboardType="phone-pad" />
      <Field control={control} name="password" label="Password" icon="lock-closed-outline" secure />
      <View style={{ marginTop: 14, gap: 12 }}>{err ? <Notice tone="err" text={err} /> : null}<Button title="Accept & continue" busy={busy} onPress={submit} /></View>
    </AuthShell>
  );
}
