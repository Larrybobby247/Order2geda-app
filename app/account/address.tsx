import React, { useState } from 'react';
import { View } from 'react-native';
import { Controller, useForm } from 'react-hook-form';
import { zodResolver } from '@hookform/resolvers/zod';
import { z } from 'zod';
import { Button, Card, Field, Notice, Screen, T } from '@/components/ui';
import { Header } from '@/components/Header';
import { Picker } from '@/components/Picker';
import { useAuth } from '@/lib/auth';
import { api, errMsg } from '@/lib/api';
import { STATES } from '@/lib/locations';
import { colors } from '@/theme';
import * as H from '@/lib/haptics';

const schema = z.object({ recipientName: z.string().trim().optional(), phone: z.string().trim().optional(), line1: z.string().trim().optional(), city: z.string().trim().optional(), state: z.string().optional(), landmark: z.string().trim().optional() });
export default function Address() {
  const { me, refresh } = useAuth(); const a = me?.deliveryAddress || {}; const [m, setM] = useState<{ ok: boolean; t: string } | null>(null); const [busy, setBusy] = useState(false);
  const { control, handleSubmit } = useForm({ resolver: zodResolver(schema), defaultValues: { recipientName: a.recipientName || me?.fullName || '', phone: a.phone || me?.phone || '', line1: a.line1 || '', city: a.city || '', state: a.state || '', landmark: a.landmark || '' } });
  const save = handleSubmit(async (v) => { if (busy) return; setBusy(true); setM(null); try { await api('/me/profile', { method: 'PATCH', body: { deliveryAddress: v } }); await refresh(); H.success(); setM({ ok: true, t: 'Address saved' }); } catch (e) { H.fail(); setM({ ok: false, t: errMsg(e) }); } finally { setBusy(false); } });
  return (
    <Screen pad={false}><Header back title="Delivery address" sub="Used when your order arrives in Nigeria" /><View style={{ padding: 16 }}><Card>
      <Field control={control} name="recipientName" label="Recipient name" icon="person-outline" />
      <Field control={control} name="phone" label="Recipient phone" icon="call-outline" keyboardType="phone-pad" />
      <Field control={control} name="line1" label="Street address" icon="home-outline" placeholder="House number, street, area" />
      <Field control={control} name="city" label="City" icon="business-outline" />
      <Controller control={control} name="state" render={({ field }) => <Picker label="State" value={field.value} options={STATES} onChange={field.onChange} />} />
      <Field control={control} name="landmark" label="Landmark (optional)" placeholder="Near…" />
      {m ? <View style={{ marginTop: 14 }}><Notice tone={m.ok ? 'ok' : 'err'} text={m.t} /></View> : null}
      <View style={{ marginTop: 18 }}><Button title="Save address" busy={busy} onPress={save} /></View>
    </Card></View></Screen>
  );
}
