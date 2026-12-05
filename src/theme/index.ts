import { Platform, TextStyle } from 'react-native';

// Tokens mirror the website's tailwind.config.js so the app keeps the same brand identity.
export const colors = {
  brand: '#10B981', brand50: '#ECFDF5', brand100: '#D1FAE5', brand200: '#A7F3D0', brand400: '#34D399', brand600: '#059669', brand700: '#047857',
  dark: '#064E3B', deep: '#022C22', gold: '#FBBF24', amber: '#F59E0B', ink: '#17211F', bg: '#F6FAF8', card: '#FFFFFF',
  line: '#E2E8F0', muted: '#64748B', faint: '#94A3B8', danger: '#DC2626', dangerBg: '#FEF2F2', warnBg: '#FFFBEB', warnText: '#92400E', okBg: '#ECFDF5', skyBg: '#E0F2FE', skyText: '#075985', orangeBg: '#FFEDD5', orangeText: '#9A3412',
};
export const radius = { sm: 10, md: 14, lg: 18, xl: 24, xxl: 28, pill: 999 };
export const space = { xs: 4, sm: 8, md: 12, lg: 16, xl: 20, xxl: 28 };
export const shadow = Platform.select({
  ios: { shadowColor: '#064E3B', shadowOpacity: 0.14, shadowRadius: 14, shadowOffset: { width: 0, height: 8 } },
  default: { elevation: 3 },
}) as any;
export const fonts = { regular: 'Inter_400Regular', medium: 'Inter_500Medium', semi: 'Inter_600SemiBold', bold: 'Inter_700Bold', black: 'Inter_800ExtraBold' };
export const type: Record<string, TextStyle> = {
  h1: { fontFamily: fonts.black, fontSize: 26, letterSpacing: -0.5, color: colors.deep },
  h2: { fontFamily: fonts.black, fontSize: 20, letterSpacing: -0.3, color: colors.deep },
  h3: { fontFamily: fonts.bold, fontSize: 16, color: colors.ink },
  body: { fontFamily: fonts.regular, fontSize: 15, color: colors.ink, lineHeight: 21 },
  small: { fontFamily: fonts.regular, fontSize: 13, color: colors.muted, lineHeight: 18 },
  tiny: { fontFamily: fonts.medium, fontSize: 11, color: colors.muted },
  label: { fontFamily: fonts.semi, fontSize: 13, color: colors.ink },
};
