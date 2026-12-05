import React, { useState } from 'react';
import { View } from 'react-native';
import { router, useLocalSearchParams } from 'expo-router';
import { useForm } from 'react-hook-form';
import { zodResolver } from '@hookform/resolvers/zod';
import { z } from 'zod';
import { AuthShell } from '@/components/AuthShell';
import { Button, Field, Notice } from '@/components/ui';
import { api, errMsg } from '@/lib/api';

const schema = z.object({ password: z.string().min(8, 'Use at least 8 characters'), confirm: z.string() }).refine((d) => d.password === d.confirm, { path: ['confirm'], message: 'Passwords do not match' });
export default function Reset() {
  const { token } = useLocalSearchParams<{ token: string }>();
  const [ok, setOk] = useState(false); const [err, setErr] = useState(''); const [busy, setBusy] = useState(false);
  const { control, handleSubmit } = useForm({ resolver: zodResolver(schema), defaultValues: { password: '', confirm: '' } });
  const submit = handleSubmit(async (v) => {
    if (busy) return; setBusy(true); setErr('');
    try { await api('/auth/reset-password', { method: 'POST', auth: false, body: { token, password: v.password } }); setOk(true); setTimeout(() => router.replace('/(auth)/login'), 1400); } catch (e) { setErr(errMsg(e)); } finally { setBusy(false); }
  });
  return (
    <AuthShell title="New password" sub="Choose a strong password you haven't used before.">
      <Field control={control} name="password" label="New password (8+ characters)" icon="lock-closed-outline" secure autoComplete="new-password" />
      <Field control={control} name="confirm" label="Confirm password" icon="lock-closed-outline" secure autoComplete="new-password" />
      <View style={{ marginTop: 14, gap: 12 }}>
        {ok ? <Notice tone="ok" icon="checkmark-circle" text="Password updated. Taking you to log in…" /> : null}
        {err ? <Notice tone="err" text={err} /> : null}
        <Button title="Reset password" busy={busy} disabled={ok} onPress={submit} />
      </View>
    </AuthShell>
  );
}
