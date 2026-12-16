import React, { useState } from 'react';
import { Pressable, View } from 'react-native';
import { router } from 'expo-router';
import { Button, Card, Field, Icon, Input, Notice, Screen, SectionTitle, T } from '@/components/ui';
import { Header } from '@/components/Header';
import { FAQS } from '@/content/publicData';
import { api, errMsg } from '@/lib/api';
import { colors } from '@/theme';
import * as H from '@/lib/haptics';

function Faq({ q, a }: { q: string; a: string }) {
  const [open, setOpen] = useState(false);
  return <Pressable onPress={() => { H.tap(); setOpen(!open); }} accessibilityRole="button" accessibilityState={{ expanded: open }} style={{ paddingVertical: 14, borderBottomWidth: 1, borderColor: colors.hair }}>
    <View style={{ flexDirection: 'row', justifyContent: 'space-between', gap: 10 }}><T v="label" style={{ flex: 1, fontSize: 15 }}>{q}</T><Icon name={open ? 'chevron-up' : 'chevron-down'} size={18} color={colors.faint} /></View>
    {open ? <T v="small" style={{ marginTop: 8, color: colors.slate, fontSize: 14 }}>{a}</T> : null}
  </Pressable>;
}
export default function Help() {
  const [f, setF] = useState({ name: '', email: '', message: '' }); const [m, setM] = useState<{ ok: boolean; t: string } | null>(null); const [busy, setBusy] = useState(false);
  const send = async () => {
    if (busy) return; if (!f.name.trim() || !f.email.includes('@') || f.message.trim().length < 5) return setM({ ok: false, t: 'Please fill in your name, a valid email and a message.' });
    setBusy(true); setM(null);
    try { await api('/public/contact', { method: 'POST', auth: false, body: f }); H.success(); setM({ ok: true, t: 'Message sent. We will reply by email.' }); setF({ name: '', email: '', message: '' }); } catch (e) { setM({ ok: false, t: errMsg(e) }); } finally { setBusy(false); }
  };
  return (
    <Screen pad={false}><Header back title="Help & support" />
      <View style={{ padding: 16 }}>
        <T v="h2" style={{ marginBottom: 6 }}>Frequently asked questions</T>
        <Card pad={false} style={{ paddingHorizontal: 16 }}>{FAQS.map(([q, a]: any) => <Faq key={q} q={q} a={a} />)}</Card>
        <SectionTitle title="Contact us" />
        <Card>
          <Input label="Your name" value={f.name} onChangeText={(v) => setF({ ...f, name: v })} style={{}} />
          <Input label="Email" value={f.email} onChangeText={(v) => setF({ ...f, email: v })} keyboardType="email-address" autoCapitalize="none" />
          <Input label="How can we help?" value={f.message} onChangeText={(v) => setF({ ...f, message: v })} multiline maxLength={2000} />
          {m ? <View style={{ marginTop: 14 }}><Notice tone={m.ok ? 'ok' : 'err'} text={m.t} /></View> : null}
          <View style={{ marginTop: 16 }}><Button icon="send" title="Send message" busy={busy} onPress={send} /></View>
        </Card>
        <View style={{ marginTop: 14, flexDirection: 'row', gap: 10 }}>{[['Terms', 'terms'], ['Privacy', 'privacy'], ['Refunds', 'refunds'], ['Shipping', 'shipping']].map(([l, s]) => <View key={s} style={{ flex: 1 }}><Button small v="soft" title={l} onPress={() => router.push(`/legal/${s}`)} /></View>)}</View>
      </View>
    </Screen>
  );
}
