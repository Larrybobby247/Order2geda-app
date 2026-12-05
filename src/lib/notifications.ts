import * as Notifications from 'expo-notifications';
import * as Device from 'expo-device';
import { Platform } from 'react-native';
import { PROJECT_ID } from '@/config/env';
import { api } from './api';
import { pushTokenStore } from './storage';

// Foreground behaviour: show the banner, no sound (the chat has its own live updates).
Notifications.setNotificationHandler({
  handleNotification: async () => ({ shouldShowAlert: true, shouldPlaySound: false, shouldSetBadge: false }),
});

export async function setupAndroidChannel() {
  if (Platform.OS !== 'android') return;
  await Notifications.setNotificationChannelAsync('default', {
    name: 'Order2Geda', importance: Notifications.AndroidImportance.HIGH, vibrationPattern: [0, 200, 100, 200], lightColor: '#10B981',
  });
}

export type PermState = 'granted' | 'denied' | 'undetermined';
export async function permissionState(): Promise<PermState> {
  const p = await Notifications.getPermissionsAsync();
  return p.granted ? 'granted' : p.canAskAgain === false ? 'denied' : 'undetermined';
}
export async function requestPermission(): Promise<boolean> {
  await setupAndroidChannel();
  const cur = await Notifications.getPermissionsAsync();
  if (cur.granted) return true;
  if (!cur.canAskAgain) return false;
  return (await Notifications.requestPermissionsAsync({ ios: { allowAlert: true, allowBadge: true, allowSound: true } })).granted;
}

let inflight: Promise<string | null> | null = null;
/** Gets the Expo push token (if permission is granted) and registers it with the backend. Safe to call repeatedly: it only posts when the token is new. */
export function registerForPush(opts: { force?: boolean } = {}): Promise<string | null> {
  if (inflight) return inflight;
  inflight = (async () => {
    try {
      if (!Device.isDevice) return null; // simulators cannot receive remote push
      await setupAndroidChannel();
      if ((await permissionState()) !== 'granted') return null;
      if (!PROJECT_ID) { console.warn('EXPO_PUBLIC_EAS_PROJECT_ID is not set: cannot obtain an Expo push token.'); return null; }
      const { data: token } = await Notifications.getExpoPushTokenAsync({ projectId: PROJECT_ID });
      if (!token) return null;
      if (opts.force || (await pushTokenStore.get()) !== token) {
        await api('/me/push-token', { method: 'POST', body: { token, platform: Platform.OS } });
        await pushTokenStore.set(token);
      }
      return token;
    } catch (e) { console.warn('push registration failed', (e as Error).message); return null; }
    finally { inflight = null; }
  })();
  return inflight;
}

/** Called on logout so the next person on this phone never receives this account's notifications. */
export async function unregisterPush() {
  const token = await pushTokenStore.get();
  if (!token) return;
  try { await api('/me/push-token/remove', { method: 'POST', body: { token } }); } catch {}
  await pushTokenStore.clear();
}
