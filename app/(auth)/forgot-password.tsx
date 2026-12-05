import React, { useState } from 'react';
import { View } from 'react-native';
import { router } from 'expo-router';
import { useForm } from 'react-hook-form';
import { zodResolver } from '@hookform/resolvers/zod';
import { z } from 'zod';
import { AuthShell } from '@/components/AuthShell';
import { Button, Field, Notice } from '@/components/ui';
import { api, errMsg } from '@/lib/api';

export default function Forgot() {
  const [sent, setSent] = useState(false); const [err, setErr] = useState(''); const [busy, setBusy] = useState(false);
  const { control, handleSubmit } = useForm({ resolver: zodResolver(z.object({ email: z.string().trim().email('Enter a valid email address') })), defaultValues: { email: '' } });
  const submit = handleSubmit(async (v) => {
    if (busy) return; setBusy(true); setErr('');
    try { await api('/auth/forgot-password', { method: 'POST', auth: false, body: { email: v.email } }); setSent(true); } catch (e) { setErr(errMsg(e)); } finally { setBusy(false); }
  });
  return (
    <AuthShell title="Forgot password" sub="We'll email you a reset link.">
      <Field control={control} name="email" label="Email address" icon="mail-outline" keyboardType="email-address" autoCapitalize="none" autoComplete="email" />
      <View style={{ marginTop: 14, gap: 12 }}>
        {sent ? <Notice tone="ok" icon="checkmark-circle" text="If that email exists, a reset link is on its way. Open it on this phone to choose a new password." /> : null}
        {err ? <Notice tone="err" text={err} /> : null}
        <Button title={sent ? 'Send again' : 'Send reset link'} busy={busy} onPress={submit} />
        <Button title="Back to log in" v="ghost" onPress={() => (router.canGoBack() ? router.back() : router.replace('/(auth)/login'))} />
      </View>
    </AuthShell>
  );
}
