import React, { useState } from 'react';
import { View } from 'react-native';
import { useForm } from 'react-hook-form';
import { zodResolver } from '@hookform/resolvers/zod';
import { z } from 'zod';
import { Button, Card, Field, Input, Notice, Screen, T } from '@/components/ui';
import { Header } from '@/components/Header';
import { useAuth } from '@/lib/auth';
import { api, errMsg } from '@/lib/api';
import * as H from '@/lib/haptics';

const schema = z.object({ fullName: z.string().trim().min(2, 'Enter your full name'), phone: z.string().trim().min(7, 'Enter a valid phone number') });
export default function Personal() {
  const { me, refresh } = useAuth(); const [m, setM] = useState<{ ok: boolean; t: string } | null>(null); const [busy, setBusy] = useState(false);
  const { control, handleSubmit } = useForm({ resolver: zodResolver(schema), defaultValues: { fullName: me?.fullName || '', phone: me?.phone || '' } });
  const save = handleSubmit(async (v) => { if (busy) return; setBusy(true); setM(null); try { await api('/me/profile', { method: 'PATCH', body: v }); await refresh(); H.success(); setM({ ok: true, t: 'Profile saved' }); } catch (e) { H.fail(); setM({ ok: false, t: errMsg(e) }); } finally { setBusy(false); } });
  return (
    <Screen pad={false}><Header back title="Personal information" /><View style={{ padding: 16 }}><Card>
      <Field control={control} name="fullName" label="Full name" icon="person-outline" autoComplete="name" style={{}} />
      <Field control={control} name="phone" label="Phone number" icon="call-outline" keyboardType="phone-pad" autoComplete="tel" />
      <Input label="Email" value={me?.email} editable={false} hint="Contact support to change your email." style={{ color: '#64748B' }} />
      {m ? <View style={{ marginTop: 14 }}><Notice tone={m.ok ? 'ok' : 'err'} text={m.t} /></View> : null}
      <View style={{ marginTop: 18 }}><Button title="Save changes" busy={busy} onPress={save} /></View>
    </Card></View></Screen>
  );
}
