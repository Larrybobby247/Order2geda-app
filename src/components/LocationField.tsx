import React from 'react';
import { ScrollView, View } from 'react-native';
import { Button, Input, Pill, T } from './ui';
import { Picker } from './Picker';
import { STATES, areasFor } from '@/lib/locations';
import { useLocate } from '@/hooks/useLocate';
import { colors } from '@/theme';

/** State + area chooser with GPS assist. The member can always override what GPS suggests. */
export function LocationField({ value, onChange }: { value: { state: string; area: string }; onChange: (v: { state: string; area: string }) => void }) {
  const loc = useLocate((r) => onChange({ state: r.state, area: r.area || '' }));
  return (
    <View>
      <Picker label="State" value={value.state} options={STATES} onChange={(v) => onChange({ state: v, area: '' })} placeholder="Choose a state" />
      <Input label="Area / neighbourhood" value={value.area} onChangeText={(v) => onChange({ ...value, area: v })} editable={!!value.state} placeholder={value.state ? `e.g. ${areasFor(value.state)[0] || 'your area'}` : 'Choose a state first'} />
      <ScrollView horizontal showsHorizontalScrollIndicator={false} contentContainerStyle={{ gap: 6, paddingTop: 8 }} keyboardShouldPersistTaps="handled">{areasFor(value.state).map((a) => <Pill key={a} label={a} on={value.area === a} onPress={() => onChange({ ...value, area: a })} />)}</ScrollView>
      <View style={{ marginTop: 12 }}><Button small v="outline" icon="locate" title="Use my current location" busy={loc.busy} onPress={loc.locate} /></View>
      {loc.err ? <T v="small" style={{ color: colors.danger, marginTop: 6 }}>{loc.err}</T> : null}
    </View>
  );
}
