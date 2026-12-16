import React, { useEffect, useState } from 'react';
import { ActivityIndicator, Modal, Pressable, RefreshControl, ScrollView, StyleProp, StyleSheet, Switch, Text, TextInput, TextInputProps, TextStyle, View, ViewStyle, KeyboardAvoidingView, Platform, Image } from 'react-native';
import Animated, { Easing, FadeInDown, useAnimatedStyle, useSharedValue, withRepeat, withSpring, withTiming } from 'react-native-reanimated';
import { LinearGradient } from 'expo-linear-gradient';
import { Ionicons } from '@expo/vector-icons';
import { Controller } from 'react-hook-form';
import { SafeAreaView, useSafeAreaInsets } from 'react-native-safe-area-context';
import { colors, fonts, radius, shadow, type } from '@/theme';
import * as H from '@/lib/haptics';
import { words } from '@/lib/format';

export type IconName = keyof typeof Ionicons.glyphMap;
export const Icon = ({ name, size = 20, color = colors.ink }: { name: IconName; size?: number; color?: string }) => <Ionicons name={name} size={size} color={color} />;

/** Text with a line-height that always fits the final font size (a body line-height under a 36px amount was clipping prices). Amounts shrink to fit one line instead of being cut off. */
export const T = ({ v = 'body', style, children, ...p }: { v?: keyof typeof type; style?: StyleProp<TextStyle>; children?: React.ReactNode } & React.ComponentProps<typeof Text>) => {
  const flat = (StyleSheet.flatten([type[v], style]) || {}) as TextStyle;
  const fs = flat.fontSize ?? 15; const lh = Math.max(flat.lineHeight ?? 0, Math.ceil(fs * 1.3));
  const txt = React.Children.toArray(children).filter((c) => typeof c === 'string' || typeof c === 'number').join('');
  const money = txt.includes('₦') && txt.length <= 26 && p.numberOfLines === undefined;
  return <Text {...(money ? { numberOfLines: 1, adjustsFontSizeToFit: true, minimumFontScale: 0.6 } : {})} {...p} style={[flat, { lineHeight: lh }]}>{children}</Text>;
};

/** Any pressable surface gets a subtle spring press + optional haptic. */
export function Press({ onPress, style, children, haptic = true, disabled, ...p }: { onPress?: () => void; style?: StyleProp<ViewStyle>; children: React.ReactNode; haptic?: boolean; disabled?: boolean } & Omit<React.ComponentProps<typeof Pressable>, 'style' | 'onPress' | 'children'>) {
  const s = useSharedValue(1);
  const a = useAnimatedStyle(() => ({ transform: [{ scale: s.value }] }));
  return (
    <Pressable {...p} disabled={disabled} onPress={() => { if (haptic) H.tap(); onPress?.(); }} onPressIn={() => (s.value = withSpring(0.97, { damping: 18, stiffness: 300 }))} onPressOut={() => (s.value = withSpring(1, { damping: 14, stiffness: 260 }))}>
      <Animated.View style={[a, style, disabled && { opacity: 0.5 }]}>{children}</Animated.View>
    </Pressable>
  );
}

type BtnV = 'primary' | 'dark' | 'outline' | 'ghost' | 'gold' | 'danger' | 'soft' | 'light';
export function Button({ title, onPress, v = 'primary', busy, disabled, icon, style, small, full = true }: { title: string; onPress?: () => void; v?: BtnV; busy?: boolean; disabled?: boolean; icon?: IconName; style?: StyleProp<ViewStyle>; small?: boolean; full?: boolean }) {
  const dis = disabled || busy;
  const fg = v === 'primary' || v === 'dark' || v === 'danger' || v === 'light' ? '#fff' : v === 'gold' ? colors.deep : v === 'soft' ? colors.brand700 : v === 'outline' ? colors.brand700 : colors.brand700;
  const inner = (
    <View style={[S().btn, small && S().btnSm, full ? null : { alignSelf: 'flex-start' }]}>
      {busy ? <ActivityIndicator color={fg} /> : <>{icon && <Icon name={icon} size={small ? 15 : 18} color={fg} />}<Text numberOfLines={1} adjustsFontSizeToFit minimumFontScale={0.75} style={[S().btnT, small && { fontSize: 13, lineHeight: 18 }, { color: fg, flexShrink: 1 }]}>{title}</Text></>}
    </View>
  );
  const wrap: ViewStyle[] = [{ borderRadius: radius.md, overflow: 'hidden' }];
  return (
    <Press onPress={onPress} disabled={dis} style={[...wrap, v === 'outline' && S().outline, v === 'soft' && { backgroundColor: colors.brand100 }, v === 'danger' && { backgroundColor: colors.danger }, v === 'gold' && { backgroundColor: colors.gold }, v === 'light' && { backgroundColor: 'rgba(255,255,255,.16)', borderWidth: 1, borderColor: 'rgba(255,255,255,.4)' }, v === 'dark' && { backgroundColor: colors.dark }, style]} accessibilityRole="button" accessibilityLabel={title} accessibilityState={{ disabled: !!dis, busy: !!busy }}>
      {v === 'primary' ? <LinearGradient colors={[colors.brand, colors.brand600]} start={{ x: 0, y: 0 }} end={{ x: 1, y: 1 }}>{inner}</LinearGradient> : inner}
    </Press>
  );
}

export function Input({ label, error, icon, hint, right, style, ...p }: TextInputProps & { label?: string; error?: string; icon?: IconName; hint?: string; right?: React.ReactNode }) {
  const [focus, setFocus] = useState(false);
  return (
    <View style={{ marginTop: 14 }}>
      {label ? <Text style={type.label}>{label}</Text> : null}
      <View style={[S().inputWrap, focus && S().inputFocus, !!error && { borderColor: colors.danger }]}>
        {icon && <Icon name={icon} size={18} color={colors.faint} />}
        <TextInput placeholderTextColor={colors.faint} {...p} onFocus={(e) => { setFocus(true); p.onFocus?.(e); }} onBlur={(e) => { setFocus(false); p.onBlur?.(e); }} style={[S().input, p.multiline && { minHeight: 84, textAlignVertical: 'top', paddingTop: 12 }, style]} />
        {right}
      </View>
      {error ? <Text style={S().err}>{error}</Text> : hint ? <Text style={[type.small, { marginTop: 4 }]}>{hint}</Text> : null}
    </View>
  );
}
/** react-hook-form binding for Input. */
export function Field({ control, name, secure, ...p }: { control: any; name: string; secure?: boolean } & Omit<React.ComponentProps<typeof Input>, 'value' | 'onChangeText' | 'error'>) {
  const [show, setShow] = useState(false);
  return (
    <Controller control={control} name={name} render={({ field, fieldState }) => (
      <Input {...p} value={field.value == null ? '' : String(field.value)} onChangeText={field.onChange} onBlur={field.onBlur} error={fieldState.error?.message} secureTextEntry={secure && !show}
        right={secure ? <Pressable hitSlop={10} onPress={() => setShow(!show)} accessibilityLabel={show ? 'Hide password' : 'Show password'}><Icon name={show ? 'eye-off-outline' : 'eye-outline'} size={18} color={colors.faint} /></Pressable> : p.right} />
    )} />
  );
}

export const Card = ({ children, style, pad = true }: { children: React.ReactNode; style?: StyleProp<ViewStyle>; pad?: boolean }) => <View style={[S().card, pad && { padding: 16 }, style]}>{children}</View>;
export const Row = ({ children, style, gap = 10 }: { children: React.ReactNode; style?: StyleProp<ViewStyle>; gap?: number }) => <View style={[{ flexDirection: 'row', alignItems: 'center', gap }, style]}>{children}</View>;
export const Spread = ({ children, style }: { children: React.ReactNode; style?: StyleProp<ViewStyle> }) => <View style={[{ flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between', gap: 10 }, style]}>{children}</View>;
export const SectionTitle = ({ title, action, onAction }: { title: string; action?: string; onAction?: () => void }) => <Spread style={{ marginTop: 22, marginBottom: 10 }}><T v="h2">{title}</T>{action && <Pressable onPress={onAction} hitSlop={10}><T v="label" style={{ color: colors.brand700 }}>{action}</T></Pressable>}</Spread>;
export const KV = ({ k, v, bold }: { k: string; v: React.ReactNode; bold?: boolean }) => <Spread style={{ paddingVertical: 6 }}><T v="small" style={{ flex: 1 }}>{k}</T><T v="label" style={[{ textAlign: 'right', flexShrink: 1 }, bold && { fontFamily: fonts.black, fontSize: 16, color: colors.title }]}>{v}</T></Spread>;

const CHIP: Record<string, [string, string]> = {
  OPEN: ['#D1FAE5', '#065F46'], CLOSED: ['#FEF3C7', '#92400E'], PROCESSING: [colors.skyBg, colors.skyText], COMPLETED: [colors.dark, '#fff'], CANCELLED: ['#E2E8F0', '#475569'],
  PAID: ['#D1FAE5', '#065F46'], UNPAID: ['#FEF3C7', '#92400E'], SUCCESS: ['#D1FAE5', '#065F46'], PENDING: ['#FEF3C7', '#92400E'], FAILED: ['#FEE2E2', '#991B1B'],
  AWAITING_PAYMENT: ['#FEF3C7', '#92400E'], PAYMENT_COMPLETED: ['#D1FAE5', '#065F46'], SHIPPED: [colors.skyBg, colors.skyText], IN_TRANSIT: [colors.skyBg, colors.skyText],
  AWAITING_SHIPPING_REVIEW: ['#FEF3C7', '#92400E'], SHIPPING_FEE_PENDING: ['#FEF3C7', '#92400E'], SHIPPING_PAYMENT_DUE: [colors.orangeBg, colors.orangeText], SHIPPING_PAID: ['#D1FAE5', '#065F46'],
  READY_FOR_DISPATCH: [colors.skyBg, colors.skyText], DISPATCHED: [colors.skyBg, colors.skyText], DELIVERED: [colors.dark, '#fff'], DRAFT: ['#F1F5F9', '#475569'], PUBLISHED: [colors.orangeBg, colors.orangeText],
  APPROVED: ['#D1FAE5', '#065F46'], REJECTED: ['#FEE2E2', '#991B1B'], ACTIVE: ['#D1FAE5', '#065F46'], SUSPENDED: ['#FEE2E2', '#991B1B'],
};
export function StatusChip({ s: st }: { s: string }) {
  const [bg, fg] = CHIP[st] || ['#F1F5F9', '#475569'];
  return <View style={[S().chip, { backgroundColor: bg }]}><Text style={[S().chipT, { color: fg }]}>{words(st)}</Text></View>;
}
export const Pill = ({ label, on, onPress }: { label: string; on?: boolean; onPress?: () => void }) => (
  <Press onPress={onPress} style={[S().pill, on && { backgroundColor: colors.dark, borderColor: colors.dark }]} accessibilityRole="button" accessibilityState={{ selected: !!on }}><Text style={[S().pillT, on && { color: '#fff' }]}>{label}</Text></Press>
);

export function ProgressBar({ value, dark }: { value: number; dark?: boolean }) {
  const w = useSharedValue(0);
  useEffect(() => { w.value = withTiming(Math.max(0, Math.min(100, value)), { duration: 900, easing: Easing.out(Easing.cubic) }); }, [value]);
  const a = useAnimatedStyle(() => ({ width: `${w.value}%` }));
  return <View style={[S().track, dark && { backgroundColor: 'rgba(255,255,255,.18)' }]}><Animated.View style={[{ height: '100%', borderRadius: 99, overflow: 'hidden' }, a]}><LinearGradient colors={[colors.brand400, dark ? colors.gold : colors.brand600]} start={{ x: 0, y: 0 }} end={{ x: 1, y: 0 }} style={{ flex: 1 }} /></Animated.View></View>;
}

export function Skeleton({ h = 110, w, style }: { h?: number; w?: number | string; style?: StyleProp<ViewStyle> }) {
  const o = useSharedValue(0.5);
  useEffect(() => { o.value = withRepeat(withTiming(1, { duration: 800 }), -1, true); }, []);
  const a = useAnimatedStyle(() => ({ opacity: o.value }));
  return <Animated.View style={[{ height: h, width: w as any, borderRadius: radius.lg, backgroundColor: colors.skel, marginBottom: 12 }, a, style]} />;
}
export const SkeletonList = ({ n = 3, h = 120 }: { n?: number; h?: number }) => <View>{Array.from({ length: n }, (_, i) => <Skeleton key={i} h={h} />)}</View>;

export function Empty({ text, icon = 'bag-handle-outline', action }: { text: string; icon?: IconName; action?: React.ReactNode }) {
  return (
    <Animated.View entering={FadeInDown.duration(400)} style={{ alignItems: 'center', paddingVertical: 44, paddingHorizontal: 24 }}>
      <View style={{ width: 92, height: 92, borderRadius: 46, backgroundColor: colors.brand100, alignItems: 'center', justifyContent: 'center' }}><Icon name={icon} size={40} color={colors.brand600} /></View>
      <T v="small" style={{ textAlign: 'center', marginTop: 14, maxWidth: 280 }}>{text}</T>
      {action ? <View style={{ marginTop: 16 }}>{action}</View> : null}
    </Animated.View>
  );
}
export const ErrorState = ({ message, onRetry }: { message: string; onRetry?: () => void }) => <Empty icon="cloud-offline-outline" text={message} action={onRetry ? <Button title="Try again" onPress={onRetry} v="soft" full={false} small /> : undefined} />;

export const Notice = ({ text, tone = 'warn', icon }: { text: React.ReactNode; tone?: 'warn' | 'ok' | 'err' | 'info'; icon?: IconName }) => {
  const m = { warn: [colors.warnBg, colors.warnText], ok: [colors.okBg, colors.okText], err: [colors.dangerBg, colors.danger], info: [colors.skyBg, colors.skyText] }[tone];
  return <View style={{ backgroundColor: m[0], borderRadius: radius.md, padding: 12, flexDirection: 'row', gap: 8, alignItems: 'flex-start' }}>{icon && <Icon name={icon} size={16} color={m[1]} />}<Text style={{ flex: 1, fontFamily: fonts.medium, fontSize: 13, color: m[1], lineHeight: 18 }}>{text}</Text></View>;
};

export function Toggle({ label, desc, value, onChange }: { label: string; desc?: string; value: boolean; onChange: (v: boolean) => void }) {
  return <Spread style={{ paddingVertical: 10 }}><View style={{ flex: 1 }}><T v="label" style={{ fontSize: 14 }}>{label}</T>{desc && <T v="small">{desc}</T>}</View><Switch value={value} onValueChange={(v) => { H.tap(); onChange(v); }} trackColor={{ true: colors.brand, false: '#CBD5E1' }} thumbColor="#fff" /></Spread>;
}

export function Avatar({ u, size = 34 }: { u?: { fullName?: string; profileImage?: string }; size?: number }) {
  if (u?.profileImage) return <Image source={{ uri: u.profileImage }} style={{ width: size, height: size, borderRadius: size / 2 }} />;
  return <LinearGradient colors={[colors.brand, colors.dark]} style={{ width: size, height: size, borderRadius: size / 2, alignItems: 'center', justifyContent: 'center' }}><Text style={{ color: '#fff', fontFamily: fonts.bold, fontSize: size * 0.4 }}>{(u?.fullName || '?')[0]}</Text></LinearGradient>;
}
export function BrandIcon({ logo, emoji, name = '', size = 40 }: { logo?: string; emoji?: string; name?: string; size?: number }) {
  const [bad, setBad] = useState(false);
  if (logo && !bad) return <View style={{ width: size, height: size, borderRadius: size * 0.28, backgroundColor: '#fff', alignItems: 'center', justifyContent: 'center', ...shadow }}><Image source={{ uri: logo }} onError={() => setBad(true)} style={{ width: '70%', height: '70%' }} resizeMode="contain" /></View>;
  return <View style={{ width: size, height: size, alignItems: 'center', justifyContent: 'center' }}><Text style={{ fontSize: size * 0.55 }}>{emoji || (name || '?')[0]}</Text></View>;
}

/** Dark-green hero card used across dashboards, payments and funding. */
export const Hero = ({ children, style }: { children: React.ReactNode; style?: StyleProp<ViewStyle> }) => (
  <LinearGradient colors={[colors.deep, colors.dark, '#047857']} start={{ x: 0, y: 0 }} end={{ x: 1, y: 1 }} style={[{ borderRadius: radius.xl, padding: 20, overflow: 'hidden' }, style]}>
    <View style={{ position: 'absolute', right: -30, top: -30, width: 130, height: 130, borderRadius: 65, backgroundColor: 'rgba(251,191,36,.22)' }} />{children}
  </LinearGradient>
);

/** Page wrapper: safe areas, scrolling, pull-to-refresh and keyboard-safe forms. */
export function Screen({ children, scroll = true, refreshing, onRefresh, pad = true, footer, style, edges = ['top'] }: { children: React.ReactNode; scroll?: boolean; refreshing?: boolean; onRefresh?: () => void; pad?: boolean; footer?: React.ReactNode; style?: StyleProp<ViewStyle>; edges?: ('top' | 'bottom')[] }) {
  const body = scroll ? (
    <ScrollView keyboardShouldPersistTaps="handled" keyboardDismissMode={Platform.OS === 'ios' ? 'interactive' : 'on-drag'} contentContainerStyle={[pad && { padding: 16, paddingBottom: 32 }, style]} showsVerticalScrollIndicator={false} refreshControl={onRefresh ? <RefreshControl refreshing={!!refreshing} onRefresh={onRefresh} tintColor={colors.brand} colors={[colors.brand]} /> : undefined}>{children}</ScrollView>
  ) : <View style={[{ flex: 1 }, pad && { padding: 16 }, style]}>{children}</View>;
  return (
    <SafeAreaView style={{ flex: 1, backgroundColor: colors.bg }} edges={edges}>
      <KeyboardAvoidingView style={{ flex: 1 }} behavior={Platform.OS === 'ios' ? 'padding' : undefined}>{body}{footer}</KeyboardAvoidingView>
    </SafeAreaView>
  );
}

/** Bottom sheet (modal) with its own keyboard handling and safe-area footer. */
export function Sheet({ open, onClose, title, subtitle, children, footer }: { open: boolean; onClose: () => void; title: string; subtitle?: string; children: React.ReactNode; footer?: React.ReactNode }) {
  const ins = useSafeAreaInsets();
  return (
    <Modal visible={open} transparent animationType="slide" onRequestClose={onClose} statusBarTranslucent>
      <KeyboardAvoidingView style={{ flex: 1, justifyContent: 'flex-end' }} behavior={Platform.OS === 'ios' ? 'padding' : undefined}>
        <Pressable style={StyleSheet.absoluteFill} onPress={onClose} accessibilityLabel="Close"><View style={{ flex: 1, backgroundColor: 'rgba(0,0,0,.55)' }} /></Pressable>
        <View style={{ maxHeight: '92%', backgroundColor: colors.card, borderTopLeftRadius: 28, borderTopRightRadius: 28, overflow: 'hidden' }}>
          <View style={{ alignItems: 'center', paddingTop: 8 }}><View style={{ width: 40, height: 5, borderRadius: 3, backgroundColor: colors.line }} /></View>
          <Spread style={{ paddingHorizontal: 20, paddingTop: 10, paddingBottom: 12, borderBottomWidth: 1, borderColor: colors.hair }}>
            <View style={{ flex: 1 }}><T v="h2" numberOfLines={1}>{title}</T>{subtitle ? <T v="small" numberOfLines={1}>{subtitle}</T> : null}</View>
            <Pressable onPress={onClose} hitSlop={10} accessibilityLabel="Close" style={{ width: 34, height: 34, borderRadius: 17, backgroundColor: colors.sunk, alignItems: 'center', justifyContent: 'center' }}><Icon name="close" size={18} /></Pressable>
          </Spread>
          <ScrollView keyboardShouldPersistTaps="handled" contentContainerStyle={{ padding: 20, paddingBottom: footer ? 12 : 20 + ins.bottom }}>{children}</ScrollView>
          {footer ? <View style={{ padding: 16, paddingBottom: 16 + ins.bottom, borderTopWidth: 1, borderColor: colors.hair }}>{footer}</View> : null}
        </View>
      </KeyboardAvoidingView>
    </Modal>
  );
}

export const Check = ({ on, onPress, label }: { on: boolean; onPress: () => void; label: React.ReactNode }) => (
  <Pressable onPress={() => { H.tap(); onPress(); }} style={{ flexDirection: 'row', gap: 10, alignItems: 'flex-start', marginTop: 12 }} accessibilityRole="checkbox" accessibilityState={{ checked: on }}>
    <View style={{ width: 22, height: 22, borderRadius: 7, borderWidth: 2, borderColor: on ? colors.brand : '#CBD5E1', backgroundColor: on ? colors.brand : colors.card, alignItems: 'center', justifyContent: 'center', marginTop: 1 }}>{on && <Icon name="checkmark" size={15} color="#fff" />}</View>
    <View style={{ flex: 1 }}>{typeof label === 'string' ? <T v="small" style={{ color: colors.ink }}>{label}</T> : label}</View>
  </Pressable>
);

const makeStyles = () => StyleSheet.create({
  btn: { minHeight: 52, paddingHorizontal: 18, flexDirection: 'row', gap: 8, alignItems: 'center', justifyContent: 'center' },
  btnSm: { minHeight: 40, paddingHorizontal: 14 }, btnT: { fontFamily: fonts.bold, fontSize: 16, lineHeight: 22 },
  outline: { borderWidth: 2, borderColor: colors.brand, backgroundColor: colors.card },
  inputWrap: { marginTop: 6, flexDirection: 'row', alignItems: 'center', gap: 8, borderWidth: 1.5, borderColor: colors.line, borderRadius: radius.md, backgroundColor: colors.card, paddingHorizontal: 14, minHeight: 50 },
  inputFocus: { borderColor: colors.brand, backgroundColor: colors.focusBg },
  input: { flex: 1, fontFamily: fonts.regular, fontSize: 16, color: colors.ink, paddingVertical: 10 },
  err: { color: colors.danger, fontFamily: fonts.medium, fontSize: 12, marginTop: 4 },
  card: { backgroundColor: colors.card, borderRadius: radius.xl, borderWidth: 1, borderColor: colors.hair, ...shadow, shadowOpacity: 0.07, elevation: 1 },
  chip: { paddingHorizontal: 10, paddingVertical: 4, borderRadius: 99, alignSelf: 'flex-start' }, chipT: { fontFamily: fonts.semi, fontSize: 11, letterSpacing: 0.3 },
  pill: { paddingHorizontal: 16, paddingVertical: 9, borderRadius: 99, borderWidth: 1, borderColor: colors.line, backgroundColor: colors.card }, pillT: { fontFamily: fonts.semi, fontSize: 13, color: colors.muted },
  track: { height: 10, borderRadius: 99, backgroundColor: colors.line, overflow: 'hidden' },
});
let _s: any = null; let _k = '';
const S = () => { const k = colors.card + colors.bg; if (_k !== k || !_s) { _s = makeStyles(); _k = k; } return _s; };
