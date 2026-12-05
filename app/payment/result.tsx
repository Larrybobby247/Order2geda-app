import React, { useEffect, useState } from 'react';
import { ActivityIndicator, View } from 'react-native';
import { router, useLocalSearchParams } from 'expo-router';
import { useQueryClient } from '@tanstack/react-query';
import Animated, { ZoomIn } from 'react-native-reanimated';
import { Button, Card, Icon, T, Screen } from '@/components/ui';
import { api } from '@/lib/api';
import { colors } from '@/theme';
import * as H from '@/lib/haptics';

const VIEWS: Record<string, [string, string, string, string]> = {
  checking: ['Confirming your payment…', 'Hang tight while we verify with Paystack.', colors.brand100, 'time'],
  ok: ['Payment successful!', 'Your payment was verified. If it was for a shopping order, your moderator will include your items in the bulk order. If it was for a subscription, your share is now counted in the room.', colors.brand100, 'checkmark-circle'],
  pending: ['Still confirming', 'We have not received confirmation yet. This can take a few minutes. Check My orders shortly. You will not be charged twice.', '#FEF3C7', 'hourglass'],
  review: ['Payment received, needs a check', 'Paystack has your payment but we could not confirm it automatically. We have alerted our team and it will be fixed shortly. You will not be charged twice. Keep this reference.', '#FEF3C7', 'alert-circle'],
  failed: ['Payment failed', 'The payment did not go through. You can safely try again from My orders.', '#FEE2E2', 'close-circle'],
  missing: ['No payment reference', 'Open My orders to see your payment status.', '#F1F5F9', 'help-circle'],
};

export default function PaymentResult() {
  const p = useLocalSearchParams<{ reference?: string; trxref?: string }>(); const ref = p.reference || p.trxref; const qc = useQueryClient();
  const [st, setSt] = useState('checking'); const [n, setN] = useState(0); const [room, setRoom] = useState<string | null>(null);
  useEffect(() => {
    if (!ref) { setSt('missing'); return; }
    let stop = false;
    (async () => {
      for (let i = 0; i < 8 && !stop; i++) {
        try {
          const r = await api('/orders/payments/verify', { method: 'POST', body: { reference: ref } });
          if (r.roomId) setRoom(r.roomId);
          if (r.problem && r.status !== 'SUCCESS') return !stop && setSt('review');
          if (r.status === 'SUCCESS') { H.success(); qc.invalidateQueries(); return !stop && setSt('ok'); }
          if (r.status === 'FAILED') { H.fail(); return !stop && setSt('failed'); }
        } catch { /* offline or not yet recorded: retry */ }
        setN(i + 1); await new Promise((r) => setTimeout(r, 2500));
      }
      if (!stop) setSt('pending');
    })();
    return () => { stop = true; };
  }, [ref]);
  const v = VIEWS[st];
  return (
    <Screen edges={['top', 'bottom']}>
      <View style={{ flex: 1, justifyContent: 'center', paddingTop: 40 }}>
        <Card style={{ alignItems: 'center', padding: 28 }}>
          <Animated.View key={st} entering={ZoomIn.springify()} style={{ width: 84, height: 84, borderRadius: 42, backgroundColor: v[2], alignItems: 'center', justifyContent: 'center' }}>
            {st === 'checking' ? <ActivityIndicator size="large" color={colors.brand} /> : <Icon name={v[3] as any} size={42} color={st === 'ok' ? colors.brand600 : st === 'failed' ? colors.danger : colors.amber} />}
          </Animated.View>
          <T v="h1" style={{ textAlign: 'center', marginTop: 20 }}>{v[0]}</T>
          <T v="small" style={{ textAlign: 'center', marginTop: 8 }}>{st === 'checking' && n ? `${v[1]} (attempt ${n + 1})` : v[1]}</T>
          {ref ? <T v="tiny" style={{ marginTop: 12, textAlign: 'center' }} selectable>Reference: {ref}</T> : null}
          <View style={{ marginTop: 22, gap: 10, alignSelf: 'stretch' }}>
            {room ? <Button title="Back to room" onPress={() => router.replace(`/room/${room}`)} /> : <Button title="My orders" onPress={() => router.replace('/(tabs)/orders')} />}
            <Button v="outline" title="Home" onPress={() => router.replace('/(tabs)/home')} />
          </View>
        </Card>
      </View>
    </Screen>
  );
}
