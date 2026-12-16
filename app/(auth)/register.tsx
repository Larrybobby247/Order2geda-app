import React, { useState } from 'react';
import { Pressable, View } from 'react-native';
import { router, useLocalSearchParams } from 'expo-router';
import { useForm, useWatch } from 'react-hook-form';
import { zodResolver } from '@hookform/resolvers/zod';
import { z } from 'zod';
import { AuthShell } from '@/components/AuthShell';
import { Button, Check, Field, Notice, T } from '@/components/ui';
import { api, errMsg } from '@/lib/api';
import { useAuth } from '@/lib/auth';
import { colors } from '@/theme';
import * as H from '@/lib/haptics';

const strength = (p = '') => [p.length >= 8, /[A-Z]/.test(p), /[0-9]/.test(p), /[^A-Za-z0-9]/.test(p)].filter(Boolean).length;
const schema = z.object({
  fullName: z.string().trim().min(2, 'Enter your full name'),
  phone: z.string().trim().min(7, 'Enter a valid phone number'),
  email: z.string().trim().email('Enter a valid email address'),
  password: z.string().min(8, 'Use at least 8 characters').refine((p) => strength(p) >= 3, 'Add an uppercase letter and a number'),
  confirm: z.string(), referralCode: z.string().trim().optional(),
}).refine((d) => d.password === d.confirm, { path: ['confirm'], message: 'Passwords do not match' });

export default function Register() {
  const { signIn } = useAuth(); const { ref } = useLocalSearchParams<{ ref?: string }>();
  const [terms, setTerms] = useState(false); const [termsErr, setTermsErr] = useState(false); const [err, setErr] = useState(''); const [busy, setBusy] = useState(false);
  const { control, handleSubmit } = useForm({ resolver: zodResolver(schema), defaultValues: { fullName: '', phone: '', email: '', password: '', confirm: '', referralCode: ref || '' } });
  const pw = useWatch({ control, name: 'password' }); const sc = strength(pw);
  const submit = handleSubmit(async (v) => {
    if (!terms) { setTermsErr(true); return; }
    if (busy) return; setBusy(true); setErr('');
    try {
      const r = await api('/auth/register', { method: 'POST', auth: false, body: { fullName: v.fullName, email: v.email, phone: v.phone, password: v.password, referralCode: v.referralCode || undefined } });
      H.success(); await signIn(r.token);
    } catch (e) { H.fail(); setErr(errMsg(e)); } finally { setBusy(false); }
  });
  return (
    <AuthShell title="Create your account" sub="Join free and start shopping together.">
      <Field control={control} name="fullName" label="Full name" icon="person-outline" autoComplete="name" textContentType="name" />
      <Field control={control} name="phone" label="Phone number" icon="call-outline" keyboardType="phone-pad" autoComplete="tel" />
      <Field control={control} name="email" label="Email address" icon="mail-outline" keyboardType="email-address" autoCapitalize="none" autoComplete="email" />
      <Field control={control} name="password" label="Password" icon="lock-closed-outline" secure autoComplete="new-password" textContentType="newPassword" />
      {!!pw && <View style={{ flexDirection: 'row', gap: 6, marginTop: 8 }}>{[0, 1, 2, 3].map((i) => <View key={i} style={{ flex: 1, height: 6, borderRadius: 3, backgroundColor: i < sc ? ['#F87171', '#FBBF24', '#84CC16', colors.brand][sc - 1] : colors.line }} />)}</View>}
      <Field control={control} name="confirm" label="Confirm password" icon="lock-closed-outline" secure autoComplete="new-password" />
      <Field control={control} name="referralCode" label="Referral code (optional)" icon="gift-outline" autoCapitalize="characters" />
      <Check on={terms} onPress={() => { setTerms(!terms); setTermsErr(false); }} label={<T v="small" style={{ color: colors.ink }}>I agree to the <T v="label" style={{ color: colors.brand700 }} onPress={() => router.push('/legal/terms')}>Terms</T> and <T v="label" style={{ color: colors.brand700 }} onPress={() => router.push('/legal/privacy')}>Privacy Policy</T>.</T>} />
      {termsErr && <T v="small" style={{ color: colors.danger, marginTop: 4 }}>Please accept the terms to continue.</T>}
      {err ? <View style={{ marginTop: 14 }}><Notice tone="err" text={err} /></View> : null}
      <View style={{ marginTop: 18 }}><Button title="Create account" busy={busy} onPress={submit} /></View>
      <View style={{ flexDirection: 'row', justifyContent: 'center', gap: 6, marginTop: 18 }}><T v="small">Already have an account?</T><Pressable onPress={() => router.replace('/(auth)/login')}><T v="label" style={{ color: colors.brand700 }}>Log in</T></Pressable></View>
    </AuthShell>
  );
}
