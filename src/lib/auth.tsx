import React, { createContext, useCallback, useContext, useEffect, useMemo, useRef, useState } from 'react';
import { api, onUnauthorized } from './api';
import { tokenStore, flags } from './storage';
import { clearCache } from './queryClient';
import { unregisterPush } from './notifications';
import { pendingRoute, sessionEnded } from './linking';
import type { Me } from '@/types';

type Status = 'loading' | 'out' | 'in';
type Ctx = {
  status: Status; me: Me | null; refresh: () => Promise<void>;
  signIn: (token: string) => Promise<void>; signOut: () => Promise<void>;
  onboarded: boolean | null; finishOnboarding: () => Promise<void>;
};
const AuthCtx = createContext<Ctx>(null as any);
export const useAuth = () => useContext(AuthCtx);

export function AuthProvider({ children }: { children: React.ReactNode }) {
  const [status, setStatus] = useState<Status>('loading');
  const [me, setMe] = useState<Me | null>(null);
  const [onboarded, setOnboarded] = useState<boolean | null>(null);
  const signingOut = useRef(false);

  const load = useCallback(async () => {
    try { setMe(await api<Me>('/auth/me')); setStatus('in'); }
    catch (e: any) {
      // A network failure at launch must not log the user out; only a real 401 does.
      if (e?.status === 401) { await tokenStore.clear(); setMe(null); setStatus('out'); }
      else if (tokenStore.peek()) setStatus('in');
      else setStatus('out');
    }
  }, []);

  useEffect(() => {
    (async () => {
      setOnboarded((await flags.get('onboarded')) === '1');
      const t = await tokenStore.get();
      if (!t) return setStatus('out');
      await load();
    })();
  }, [load]);

  const signOut = useCallback(async () => {
    if (signingOut.current) return; signingOut.current = true;
    try { sessionEnded.v = true; pendingRoute.set(null); await unregisterPush().catch(() => {}); await tokenStore.clear(); await clearCache(); setMe(null); setStatus('out'); }
    finally { signingOut.current = false; }
  }, []);
  useEffect(() => onUnauthorized(() => { signOut(); }), [signOut]);

  const signIn = useCallback(async (token: string) => { sessionEnded.v = false; await tokenStore.set(token); await clearCache(); await load(); }, [load]);
  const finishOnboarding = useCallback(async () => { await flags.set('onboarded', '1'); setOnboarded(true); }, []);
  const refresh = useCallback(async () => { try { setMe(await api<Me>('/auth/me')); } catch {} }, []);

  const value = useMemo(() => ({ status, me, refresh, signIn, signOut, onboarded, finishOnboarding }), [status, me, refresh, signIn, signOut, onboarded, finishOnboarding]);
  return <AuthCtx.Provider value={value}>{children}</AuthCtx.Provider>;
}
