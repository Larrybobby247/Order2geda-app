import React, { createContext, useCallback, useContext, useEffect, useMemo, useState } from 'react';
import { Appearance, useColorScheme } from 'react-native';
import { applyPalette, Mode } from '@/theme';
import { flags } from './storage';

export type ThemePref = 'light' | 'dark' | 'system';
type Ctx = { pref: ThemePref; resolved: Mode; setPref: (p: ThemePref) => void };
const ThemeCtx = createContext<Ctx>({ pref: 'light', resolved: 'light', setPref: () => {} });
export const useTheme = () => useContext(ThemeCtx);

/** Loads the saved choice (light by default), resolves "system", and swaps the palette before any child renders. */
export function ThemeProvider({ children }: { children: React.ReactNode }) {
  const system = useColorScheme();
  const [pref, setPrefState] = useState<ThemePref | null>(null);
  useEffect(() => { flags.get('theme').then((v) => setPrefState(v === 'dark' || v === 'system' ? v : 'light')); }, []);
  const resolved: Mode = pref === 'dark' || (pref === 'system' && system === 'dark') ? 'dark' : 'light';
  applyPalette(resolved);
  // Keeps native pieces (alerts, keyboard, date pickers) in the same theme as the app.
  useEffect(() => { if (pref) Appearance.setColorScheme(pref === 'system' ? null : pref); }, [pref]);
  const setPref = useCallback((p: ThemePref) => { setPrefState(p); flags.set('theme', p); }, []);
  const value = useMemo(() => ({ pref: pref || 'light', resolved, setPref }), [pref, resolved, setPref]);
  if (!pref) return null; // brief: the splash screen is still showing
  return <ThemeCtx.Provider value={value}>{children}</ThemeCtx.Provider>;
}

/** Remounts its children when the resolved theme changes so every screen re-reads the palette. Navigation state is kept by the router. */
export function ThemeKeyed({ children }: { children: React.ReactNode }) {
  const { resolved } = useTheme();
  return <React.Fragment key={resolved}>{children}</React.Fragment>;
}
