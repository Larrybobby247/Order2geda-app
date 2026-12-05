import { io, Socket } from 'socket.io-client';
import { SOCKET_URL } from '@/config/env';
import { tokenStore } from './storage';

// `auth` is a function so every automatic reconnect uses the current token.
export function createSocket(): Socket {
  return io(SOCKET_URL, {
    auth: (cb) => cb({ token: tokenStore.peek() }),
    transports: ['websocket'], reconnection: true, reconnectionDelay: 800, reconnectionDelayMax: 8000, timeout: 12000,
  });
}
