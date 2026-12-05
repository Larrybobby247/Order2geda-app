import React, { createContext, useContext, useEffect, useState } from 'react';
import { AppState } from 'react-native';
import type { Socket } from 'socket.io-client';
import { useQueryClient } from '@tanstack/react-query';
import { createSocket } from './socket';
import * as H from './haptics';

const Ctx = createContext<Socket | null>(null);
export const useSocket = () => useContext(Ctx);

/** One authenticated socket for the whole signed-in session. Handles notifications/order updates globally; chat screens join rooms on it. */
export function RealtimeProvider({ children }: { children: React.ReactNode }) {
  const qc = useQueryClient();
  const [sock, setSock] = useState<Socket | null>(null);
  useEffect(() => {
    const s = createSocket();
    const bell = () => { qc.invalidateQueries({ queryKey: ['bell'] }); qc.invalidateQueries({ queryKey: ['notifs'] }); };
    s.on('notification:new', () => { H.tap(); bell(); qc.invalidateQueries({ queryKey: ['orders'] }); qc.invalidateQueries({ queryKey: ['wallet'] }); });
    s.on('order:updated', () => { qc.invalidateQueries({ queryKey: ['orders'] }); qc.invalidateQueries({ queryKey: ['order'] }); });
    s.on('connect_error', () => {}); // transient; socket.io keeps retrying with backoff
    setSock(s);
    // Sockets don't survive being backgrounded: close cleanly and reconnect (with a fresh token) when the app returns.
    const sub = AppState.addEventListener('change', (st) => { if (st === 'active') { if (!s.connected) s.connect(); bell(); } else if (st === 'background') s.disconnect(); });
    return () => { sub.remove(); s.removeAllListeners(); s.disconnect(); setSock(null); };
  }, [qc]);
  return <Ctx.Provider value={sock}>{children}</Ctx.Provider>;
}
