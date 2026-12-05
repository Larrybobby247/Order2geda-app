import React, { useState } from 'react';
import { View } from 'react-native';
import { useForm } from 'react-hook-form';
import { zodResolver } from '@hookform/resolvers/zod';
import { z } from 'zod';
import { Button, Card, Field, Notice, Screen } from '@/components/ui';
import { Header } from '@/components/Header';
import { api, errMsg } from '@/lib/api';
import { tokenStore } from '@/lib/storage';
import * as H from '@/lib/haptics';

const schema = z.object({ currentPassword: z.string().min(1, 'Enter your current password'), newPassword: z.string().min(8, 'New password must be at least 8 characters'), confirm: z.string() }).refine((d) => d.newPassword === d.confirm, { path: ['confirm'], message: 'Passwords do not match' });
export default function Security() {
  const [m, setM] = useState<{ ok: boolean; t: string } | null>(null); const [busy, setBusy] = useState(false);
  const { control, handleSubmit, reset } = useForm({ resolver: zodResolver(schema), defaultValues: { currentPassword: '', newPassword: '', confirm: '' } });
  const save = handleSubmit(async (v) => {
    if (busy) return; setBusy(true); setM(null);
    try { const r = await api('/me/change-password', { method: 'POST', body: { currentPassword: v.currentPassword, newPassword: v.newPassword } }); if (r.token) await tokenStore.set(r.token); reset(); H.success(); setM({ ok: true, t: 'Password changed. Other devices have been signed out.' }); } catch (e) { H.fail(); setM({ ok: false, t: errMsg(e) }); } finally { setBusy(false); }
  });
  return (
    <Screen pad={false}><Header back title="Security" sub="Change your password" /><View style={{ padding: 16 }}><Card>
      <Field control={control} name="currentPassword" label="Current password" icon="lock-closed-outline" secure autoComplete="current-password" />
      <Field control={control} name="newPassword" label="New password (8+ characters)" icon="lock-closed-outline" secure autoComplete="new-password" />
      <Field control={control} name="confirm" label="Confirm new password" icon="lock-closed-outline" secure autoComplete="new-password" />
      {m ? <View style={{ marginTop: 14 }}><Notice tone={m.ok ? 'ok' : 'err'} text={m.t} /></View> : null}
      <View style={{ marginTop: 18 }}><Button v="dark" title="Update password" busy={busy} onPress={save} /></View>
    </Card></View></Screen>
  );
}
