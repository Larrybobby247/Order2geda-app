import React, { useState } from 'react';
import { View } from 'react-native';
import { Button, Card, Notice, Screen } from '@/components/ui';
import { Header } from '@/components/Header';
import { LocationField } from '@/components/LocationField';
import { useAuth } from '@/lib/auth';
import { api, errMsg } from '@/lib/api';
import * as H from '@/lib/haptics';

export default function LocationScreen() {
  const { me, refresh } = useAuth(); const [loc, setLoc] = useState({ state: me?.location?.state || '', area: me?.location?.area || '' }); const [m, setM] = useState<{ ok: boolean; t: string } | null>(null); const [busy, setBusy] = useState(false);
  const save = async () => { if (busy) return; setBusy(true); setM(null); try { await api('/me/profile', { method: 'PATCH', body: { location: loc } }); await refresh(); H.success(); setM({ ok: true, t: 'Location saved. Suggested rooms will update.' }); } catch (e) { setM({ ok: false, t: errMsg(e) }); } finally { setBusy(false); } };
  return (
    <Screen pad={false}><Header back title="Your location" sub="Rooms near you are shown first" /><View style={{ padding: 16 }}><Card>
      <LocationField value={loc} onChange={setLoc} />
      {m ? <View style={{ marginTop: 14 }}><Notice tone={m.ok ? 'ok' : 'err'} text={m.t} /></View> : null}
      <View style={{ marginTop: 18 }}><Button title="Save location" busy={busy} disabled={!loc.state} onPress={save} /></View>
    </Card></View></Screen>
  );
}
