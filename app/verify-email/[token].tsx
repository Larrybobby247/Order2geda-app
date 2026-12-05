import React, { useEffect, useState } from 'react';
import { ActivityIndicator, View } from 'react-native';
import { router, useLocalSearchParams } from 'expo-router';
import { AuthShell } from '@/components/AuthShell';
import { Button, Notice } from '@/components/ui';
import { api, errMsg } from '@/lib/api';
import { useAuth } from '@/lib/auth';
import { colors } from '@/theme';

export default function VerifyEmail() {
  const { token } = useLocalSearchParams<{ token: string }>(); const { status, refresh } = useAuth();
  const [state, setState] = useState<'busy' | 'ok' | 'err'>('busy'); const [msg, setMsg] = useState('');
  useEffect(() => { api('/auth/verify-email', { method: 'POST', auth: false, body: { token } }).then(() => { setState('ok'); refresh(); }).catch((e) => { setState('err'); setMsg(errMsg(e)); }); }, [token]);
  return (
    <AuthShell title="Verify email" sub="Confirming your email address.">
      <View style={{ marginTop: 18, gap: 12 }}>
        {state === 'busy' ? <ActivityIndicator color={colors.brand} /> : state === 'ok' ? <Notice tone="ok" icon="checkmark-circle" text="Email verified. Thank you!" /> : <Notice tone="err" text={msg || 'Invalid or used link'} />}
        <Button title={status === 'in' ? 'Continue' : 'Go to log in'} onPress={() => router.replace(status === 'in' ? '/(tabs)/home' : '/(auth)/login')} />
      </View>
    </AuthShell>
  );
}
