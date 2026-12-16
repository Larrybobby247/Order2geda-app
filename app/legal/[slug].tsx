import { colors } from '@/theme';
import React from 'react';
import { View } from 'react-native';
import { useLocalSearchParams } from 'expo-router';
import { Card, Empty, Notice, Screen, T } from '@/components/ui';
import { Header } from '@/components/Header';
import { POLICIES } from '@/content/publicData';

export default function Legal() {
  const { slug } = useLocalSearchParams<{ slug: string }>(); const p: any = (POLICIES as any)[String(slug)];
  if (!p) return <Screen pad={false}><Header back title="Not found" /><Empty text="That page doesn't exist." /></Screen>;
  return (
    <Screen pad={false}><Header back title={p.title} sub={p.sub} /><View style={{ padding: 16, gap: 12 }}>
      {p.draft ? <Notice text={String(p.draft)} icon="information-circle" /> : null}
      {p.sections.map(([h, b]: [string, string]) => <Card key={h}><T v="h3" style={{ marginBottom: 6 }}>{h}</T><T style={{ color: colors.slate }}>{b}</T></Card>)}
    </View></Screen>
  );
}
