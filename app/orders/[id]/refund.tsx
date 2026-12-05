import React, { useState } from 'react';
import { View } from 'react-native';
import { router, useLocalSearchParams } from 'expo-router';
import { useForm, Controller } from 'react-hook-form';
import { zodResolver } from '@hookform/resolvers/zod';
import { z } from 'zod';
import { Button, Card, Check, Field, Icon, Notice, Screen, T } from '@/components/ui';
import { Header } from '@/components/Header';
import { Picker } from '@/components/Picker';
import { api, errMsg } from '@/lib/api';
import { colors } from '@/theme';
import * as H from '@/lib/haptics';

const REASONS = ['Changed my mind', 'Item unavailable', 'Incorrect charge', 'Delivery problem', 'Other'];
const schema = z.object({ reason: z.string().min(1, 'Select a reason'), description: z.string().optional(), bankName: z.string().trim().min(2, 'Enter your bank name'), accountName: z.string().trim().min(2, 'Enter the account name'), accountNumber: z.string().regex(/^\d{10}$/, 'Account number must be 10 digits') });

export default function RefundRequest() {
  const { id } = useLocalSearchParams<{ id: string }>(); const [agree, setAgree] = useState(false); const [err, setErr] = useState(''); const [busy, setBusy] = useState(false); const [ok, setOk] = useState(false);
  const { control, handleSubmit } = useForm({ resolver: zodResolver(schema), defaultValues: { reason: '', description: '', bankName: '', accountName: '', accountNumber: '' } });
  const submit = handleSubmit(async (v) => {
    if (busy) return; setBusy(true); setErr('');
    try { await api(`/orders/${id}/refunds`, { method: 'POST', body: { ...v, description: v.description || undefined } }); H.success(); setOk(true); setTimeout(() => router.replace('/(tabs)/orders'), 2200); } catch (x) { H.fail(); setErr(errMsg(x)); } finally { setBusy(false); }
  });
  if (ok) return <Screen><View style={{ paddingTop: 50 }}><Card style={{ alignItems: 'center', padding: 28 }}><View style={{ width: 66, height: 66, borderRadius: 33, backgroundColor: colors.brand100, alignItems: 'center', justifyContent: 'center' }}><Icon name="shield-checkmark" size={30} color={colors.brand700} /></View><T v="h1" style={{ marginTop: 14 }}>Refund requested</T><T v="small" style={{ textAlign: 'center', marginTop: 4 }}>An administrator will review it. We'll notify you at every step.</T></Card></View></Screen>;
  return (
    <Screen pad={false}>
      <Header back title="Request a refund" />
      <View style={{ padding: 16, gap: 14 }}>
        <Notice tone="ok" text={'Before you submit:\n• Eligible orders are refunded in full, including the 10% commission.\n• When the refund transfer is confirmed, your entire individual order is cancelled and removed from the group\'s bulk order.\n• Other participants\' orders are not affected.\n• If the bulk order was already placed, resolution may take longer.'} />
        <Card>
          <Controller control={control} name="reason" render={({ field, fieldState }) => <View><Picker label="Reason" value={field.value} options={REASONS} onChange={field.onChange} />{fieldState.error ? <T v="small" style={{ color: colors.danger, marginTop: 4 }}>{fieldState.error.message}</T> : null}</View>} />
          <Field control={control} name="description" label="Details (optional)" multiline />
          <Field control={control} name="bankName" label="Bank name" />
          <Field control={control} name="accountName" label="Account name" />
          <Field control={control} name="accountNumber" label="Account number (10 digits)" keyboardType="number-pad" maxLength={10} />
          <T v="small" style={{ marginTop: 8 }}>Your account number is stored encrypted and only shown to authorised admins.</T>
          <Check on={agree} onPress={() => setAgree(!agree)} label={<T v="small" style={{ color: colors.ink }}>I understand my entire order will be cancelled once the refund is completed. <T v="label" style={{ color: colors.brand700 }} onPress={() => router.push('/legal/refunds')}>Refund policy</T></T>} />
          {err ? <View style={{ marginTop: 12 }}><Notice tone="err" text={err} /></View> : null}
          <View style={{ marginTop: 16 }}><Button title="Submit refund request" busy={busy} disabled={!agree} onPress={submit} /></View>
        </Card>
      </View>
    </Screen>
  );
}
