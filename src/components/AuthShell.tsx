import React from 'react';
import { Text, View } from 'react-native';
import { LinearGradient } from 'expo-linear-gradient';
import { SafeAreaView } from 'react-native-safe-area-context';
import { KeyboardAvoidingView, Platform, ScrollView } from 'react-native';
import { colors, fonts } from '@/theme';
import { T } from './ui';

export function AuthShell({ title, sub, children }: { title: string; sub: string; children: React.ReactNode }) {
  return (
    <View style={{ flex: 1, backgroundColor: colors.bg }}>
      <LinearGradient colors={[colors.deep, colors.dark]} style={{ position: 'absolute', top: 0, left: 0, right: 0, height: 250 }} />
      <SafeAreaView style={{ flex: 1 }}>
        <KeyboardAvoidingView style={{ flex: 1 }} behavior={Platform.OS === 'ios' ? 'padding' : undefined}>
          <ScrollView keyboardShouldPersistTaps="handled" contentContainerStyle={{ padding: 20, paddingBottom: 40 }} showsVerticalScrollIndicator={false}>
            <View style={{ flexDirection: 'row', alignItems: 'center', gap: 10, marginTop: 6 }}>
              <LinearGradient colors={[colors.brand, colors.brand600]} style={{ width: 38, height: 38, borderRadius: 12, alignItems: 'center', justifyContent: 'center' }}><Text style={{ color: '#fff', fontFamily: fonts.black, fontSize: 14 }}>O2</Text></LinearGradient>
              <Text style={{ fontFamily: fonts.black, fontSize: 21, lineHeight: 27, color: '#fff' }}>Order<Text style={{ color: colors.gold }}>2</Text>Geda</Text>
            </View>
            <View style={{ marginTop: 22, backgroundColor: colors.card, borderRadius: 28, padding: 22, borderWidth: 1, borderColor: colors.hair, shadowColor: '#064E3B', shadowOpacity: 0.18, shadowRadius: 24, shadowOffset: { width: 0, height: 12 }, elevation: 6 }}>
              <T v="h1">{title}</T><T v="small" style={{ marginTop: 4 }}>{sub}</T>
              {children}
            </View>
          </ScrollView>
        </KeyboardAvoidingView>
      </SafeAreaView>
    </View>
  );
}
