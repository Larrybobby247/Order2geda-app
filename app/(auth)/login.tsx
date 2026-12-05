import React, { useState } from 'react';
import { Pressable, View } from 'react-native';
import { Link, router } from 'expo-router';
import { useForm } from 'react-hook-form';
import { zodResolver } from '@hookform/resolvers/zod';
import { z } from 'zod';
import { AuthShell } from '@/components/AuthShell';
import { Button, Field, Notice, T } from '@/components/ui';
import { api, errMsg } from '@/lib/api';
import { useAuth } from '@/lib/auth';
import { colors } from '@/theme';
import * as H from '@/lib/haptics';

const schema = z.object({ email: z.string().trim().email('Enter a valid email address'), password: z.string().min(1, 'Enter your password'), code: z.string().optional() });

export default function Login() {
  const { signIn } = useAuth();
  const [need2fa, setNeed2fa] = useState(false); const [err, setErr] = useState(''); const [busy, setBusy] = useState(false);
  const { control, handleSubmit } = useForm({ resolver: zodResolver(schema), defaultValues: { email: '', password: '', code: '' } });
  const submit = handleSubmit(async (v) => {
    if (busy) return; setBusy(true); setErr('');
    try {
      const r = await api('/auth/login', { method: 'POST', auth: false, body: { email: v.email, password: v.password, code: v.code || undefined } });
      if (r.twoFactorRequired) { setNeed2fa(true); return; }
      H.success(); await signIn(r.token); // the gate in _layout.tsx moves us on
    } catch (e) { H.fail(); setErr(errMsg(e)); } finally { setBusy(false); }
  });
  return (
    <AuthShell title="Welcome back" sub="Log in to continue to your rooms.">
      <Field control={control} name="email" label="Email address" icon="mail-outline" keyboardType="email-address" autoCapitalize="none" autoComplete="email" textContentType="emailAddress" />
      <Field control={control} name="password" label="Password" icon="lock-closed-outline" secure autoComplete="current-password" textContentType="password" />
      {need2fa && <Field control={control} name="code" label="Authentication code (6 digits)" icon="shield-checkmark-outline" keyboardType="number-pad" autoComplete="one-time-code" maxLength={6} />}
      <View style={{ alignItems: 'flex-end', marginTop: 12 }}><Link href="/(auth)/forgot-password"><T v="label" style={{ color: colors.brand700 }}>Forgot password?</T></Link></View>
      {err ? <View style={{ marginTop: 14 }}><Notice tone="err" text={err} /></View> : null}
      <View style={{ marginTop: 18 }}><Button title="Log in" busy={busy} onPress={submit} /></View>
      <View style={{ flexDirection: 'row', justifyContent: 'center', gap: 6, marginTop: 18 }}><T v="small">New to Order2Geda?</T><Pressable onPress={() => router.replace('/(auth)/register')}><T v="label" style={{ color: colors.brand700 }}>Create an account</T></Pressable></View>
    </AuthShell>
  );
}
