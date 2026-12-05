import * as SecureStore from 'expo-secure-store';
import AsyncStorage from '@react-native-async-storage/async-storage';

// Auth token: SecureStore (Keychain / Android Keystore). Everything else non-secret: AsyncStorage.
const TOKEN = 'o2g_token';
const PUSH = 'o2g_push_token';
let memToken: string | null | undefined;

export const tokenStore = {
  async get() {
    if (memToken !== undefined) return memToken;
    try { memToken = await SecureStore.getItemAsync(TOKEN); } catch { memToken = null; }
    return memToken;
  },
  async set(t: string) { memToken = t; await SecureStore.setItemAsync(TOKEN, t); },
  async clear() { memToken = null; try { await SecureStore.deleteItemAsync(TOKEN); } catch {} },
  peek: () => memToken,
};
export const pushTokenStore = {
  get: () => SecureStore.getItemAsync(PUSH).catch(() => null),
  set: (t: string) => SecureStore.setItemAsync(PUSH, t).catch(() => {}),
  clear: () => SecureStore.deleteItemAsync(PUSH).catch(() => {}),
};
export const flags = {
  async get(k: string) { try { return await AsyncStorage.getItem('o2g:' + k); } catch { return null; } },
  async set(k: string, v: string) { try { await AsyncStorage.setItem('o2g:' + k, v); } catch {} },
  async del(k: string) { try { await AsyncStorage.removeItem('o2g:' + k); } catch {} },
};
// Unsent chat drafts survive navigation and app restarts.
export const drafts = {
  get: (roomId: string) => flags.get('draft:' + roomId),
  set: (roomId: string, v: string) => (v ? flags.set('draft:' + roomId, v) : flags.del('draft:' + roomId)),
};
