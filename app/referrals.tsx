import React, { useState } from 'react';
import { Linking, Share, View } from 'react-native';
import * as Clipboard from 'expo-clipboard';
import { useQuery } from '@tanstack/react-query';
import { Button, Card, ErrorState, Hero, Icon, Row, Screen, SkeletonList, T } from '@/components/ui';
import { Header } from '@/components/Header';
import { api, errMsg } from '@/lib/api';
import { naira } from '@/lib/format';
import { colors, fonts } from '@/theme';
import * as H from '@/lib/haptics';

export default function Referrals() {
  const q = useQuery({ queryKey: ['referrals'], queryFn: () => api('/me/referrals') }); const d = q.data; const [copied, setCopied] = useState(false);
  const copy = async () => { await Clipboard.setStringAsync(d.link); setCopied(true); H.success(); setTimeout(() => setCopied(false), 1600); };
  const msg = d ? `Shop together on Order2Geda: ${d.link}` : '';
  return (
    <Screen pad={false} refreshing={q.isRefetching} onRefresh={() => q.refetch()}>
      <Header back title="Invite friends" />
      <View style={{ padding: 16, gap: 14 }}>
        {q.isLoading ? <SkeletonList n={2} h={140} /> : q.error ? <ErrorState message={errMsg(q.error)} onRetry={() => q.refetch()} /> : <>
          <Hero><Row><Icon name="gift" size={22} color={colors.gold} /><T v="h2" style={{ color: '#fff' }}>Invite friends, earn rewards</T></Row><T style={{ color: 'rgba(209,250,229,.9)', marginTop: 8, fontSize: 14 }}>Rewards are credited to your wallet after your friend's first paid order.</T>
            <View style={{ marginTop: 14, backgroundColor: 'rgba(255,255,255,.12)', borderRadius: 14, padding: 12, alignItems: 'center' }}><T v="tiny" style={{ color: colors.brand200 }}>YOUR CODE</T><T selectable numberOfLines={1} adjustsFontSizeToFit minimumFontScale={0.6} style={{ color: '#fff', fontFamily: fonts.black, fontSize: 24, letterSpacing: 2, paddingHorizontal: 6 }}>{d.code}</T></View></Hero>
          <Button icon="share-social" title="Share invite link" onPress={() => Share.share({ message: msg })} />
          <Row><View style={{ flex: 1 }}><Button v="outline" icon="copy" title={copied ? 'Copied!' : 'Copy link'} onPress={copy} /></View><View style={{ flex: 1 }}><Button v="soft" icon="logo-whatsapp" title="WhatsApp" onPress={() => Linking.openURL(`https://wa.me/?text=${encodeURIComponent(msg)}`).catch(() => Share.share({ message: msg }))} /></View></Row>
          <Row gap={8}>{[['Invited', d.invited], ['Successful', d.successful], ['Pending', d.pending], ['Earned', naira(d.rewards)]].map(([k, v]) => <Card key={k as string} style={{ flex: 1, padding: 10, alignItems: 'center' }}><T v="label" style={{ fontSize: 15 }}>{v}</T><T v="tiny">{k}</T></Card>)}</Row>
        </>}
      </View>
    </Screen>
  );
}
