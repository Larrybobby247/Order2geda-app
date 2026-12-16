import { Platform, TextStyle } from 'react-native';

// Tokens mirror the website's tailwind.config.js so the app keeps the same brand identity.
export type Mode = 'light' | 'dark';
const light = {
  brand: '#10B981', brand50: '#ECFDF5', brand100: '#D1FAE5', brand200: '#A7F3D0', brand400: '#34D399', brand600: '#059669', brand700: '#047857',
  dark: '#064E3B', deep: '#022C22', gold: '#FBBF24', amber: '#F59E0B', ink: '#17211F', bg: '#F6FAF8', card: '#FFFFFF',
  line: '#E2E8F0', muted: '#64748B', faint: '#94A3B8', danger: '#DC2626', dangerBg: '#FEF2F2', warnBg: '#FFFBEB', warnText: '#92400E', okBg: '#ECFDF5', skyBg: '#E0F2FE', skyText: '#075985', orangeBg: '#FFEDD5', orangeText: '#9A3412',
  title: '#022C22', sunk: '#F1F5F9', hair: '#E8EFEC', slate: '#475569', skel: '#DCE8E3', focusBg: '#F7FFFB', okText: '#065F46',
};
const dark: typeof light = {
  ...light,
  bg: '#07120F', card: '#0F1D19', ink: '#E6F0EB', muted: '#9DB2AA', faint: '#6E877F', line: '#22382F', hair: '#1B2E28',
  title: '#F0FAF5', sunk: '#14251F', slate: '#B4C7C0', skel: '#1A2D27', focusBg: '#10241D',
  brand50: '#0C281F', brand100: '#103A2C', brand700: '#4ADE9F',
  dangerBg: '#3A1514', danger: '#F87171', warnBg: '#33270A', warnText: '#FCD34D', okBg: '#0C281F', okText: '#6EE7B7', skyBg: '#0C2A3D', skyText: '#7DD3FC', orangeBg: '#35200F', orangeText: '#FDBA74',
};
/** Mutable on purpose: switching theme swaps the values in place, then the keyed app tree remounts and reads the new ones. */
export const colors: typeof light = { ...light };
let current: Mode = 'light';
export const applyPalette = (m: Mode) => { current = m; Object.assign(colors, m === 'dark' ? dark : light); };
export const currentMode = () => current;
export const radius = { sm: 10, md: 14, lg: 18, xl: 24, xxl: 28, pill: 999 };
export const space = { xs: 4, sm: 8, md: 12, lg: 16, xl: 20, xxl: 28 };
export const shadow = Platform.select({
  ios: { shadowColor: '#064E3B', shadowOpacity: 0.14, shadowRadius: 14, shadowOffset: { width: 0, height: 8 } },
  default: { elevation: 3 },
}) as any;
export const fonts = { regular: 'Inter_400Regular', medium: 'Inter_500Medium', semi: 'Inter_600SemiBold', bold: 'Inter_700Bold', black: 'Inter_800ExtraBold' };
const makeType = (): Record<string, TextStyle> => ({
  h1: { fontFamily: fonts.black, fontSize: 26, letterSpacing: -0.5, color: colors.title },
  h2: { fontFamily: fonts.black, fontSize: 20, letterSpacing: -0.3, color: colors.title },
  h3: { fontFamily: fonts.bold, fontSize: 16, color: colors.ink },
  body: { fontFamily: fonts.regular, fontSize: 15, color: colors.ink, lineHeight: 21 },
  small: { fontFamily: fonts.regular, fontSize: 13, color: colors.muted, lineHeight: 18 },
  tiny: { fontFamily: fonts.medium, fontSize: 11, color: colors.muted },
  label: { fontFamily: fonts.semi, fontSize: 13, color: colors.ink },
});
let typeCache: Record<string, TextStyle> | null = null; let typeKey = '';
// Evaluated per access so text colours follow the active theme.
export const type: Record<string, TextStyle> = new Proxy({} as Record<string, TextStyle>, {
  get: (_t, k: string) => { const key = current; if (typeKey !== key || !typeCache) { typeCache = makeType(); typeKey = key; } return typeCache[k]; },
});
