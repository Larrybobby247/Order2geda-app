import React, { useMemo, useState } from 'react';
import { FlatList, Pressable, View } from 'react-native';
import { colors } from '@/theme';
import { Icon, Input, Sheet, T } from './ui';

/** Native-feeling select: a field that opens a searchable bottom sheet. */
export function Picker({ label, value, options, onChange, placeholder = 'Select…', allowClear, clearLabel = 'Any', disabled }: { label?: string; value?: string; options: string[]; onChange: (v: string) => void; placeholder?: string; allowClear?: boolean; clearLabel?: string; disabled?: boolean }) {
  const [open, setOpen] = useState(false); const [q, setQ] = useState('');
  const list = useMemo(() => options.filter((o) => o.toLowerCase().includes(q.toLowerCase())), [options, q]);
  return (
    <View style={{ marginTop: 14 }}>
      {label ? <T v="label">{label}</T> : null}
      <Pressable disabled={disabled} onPress={() => { setQ(''); setOpen(true); }} accessibilityRole="button" accessibilityLabel={label || placeholder} style={{ marginTop: 6, minHeight: 50, borderWidth: 1.5, borderColor: colors.line, borderRadius: 14, backgroundColor: disabled ? colors.sunk : '#fff', paddingHorizontal: 14, flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between' }}>
        <T style={{ color: value ? colors.ink : colors.faint, fontSize: 16 }}>{value || placeholder}</T><Icon name="chevron-down" size={18} color={colors.faint} />
      </Pressable>
      <Sheet open={open} onClose={() => setOpen(false)} title={label || 'Choose'}>
        {options.length > 8 && <Input placeholder="Search" value={q} onChangeText={setQ} icon="search" autoCorrect={false} />}
        <FlatList scrollEnabled={false} data={allowClear && !q ? ['', ...list] : list} keyExtractor={(o) => o || '__clear'} renderItem={({ item }) => (
          <Pressable onPress={() => { onChange(item); setOpen(false); }} style={{ paddingVertical: 14, flexDirection: 'row', justifyContent: 'space-between', borderBottomWidth: 1, borderColor: colors.hair }}>
            <T style={{ fontFamily: item === value ? 'Inter_700Bold' : 'Inter_400Regular' }}>{item || clearLabel}</T>{item === (value || '') ? <Icon name="checkmark" size={18} color={colors.brand} /> : null}
          </Pressable>
        )} />
      </Sheet>
    </View>
  );
}
