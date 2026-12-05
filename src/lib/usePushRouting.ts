import { useEffect, useRef } from 'react';
import { AppState } from 'react-native';
import * as Notifications from 'expo-notifications';
import { router } from 'expo-router';
import { registerForPush } from './notifications';
import { routeFromPush } from './linking';

/** Mounted while signed in: keeps the push token registered and opens the right screen when a notification is tapped (app open, backgrounded or killed). */
export function usePushRouting() {
  const handled = useRef<string | null>(null);
  useEffect(() => {
    const open = (r: Notifications.NotificationResponse | null) => {
      if (!r) return;
      const id = r.notification.request.identifier + ':' + r.actionIdentifier;
      if (handled.current === id) return; handled.current = id;
      setTimeout(() => router.push(routeFromPush(r.notification.request.content.data) as any), 50);
    };
    Notifications.getLastNotificationResponseAsync().then(open).catch(() => {}); // cold start from a tap
    const resp = Notifications.addNotificationResponseReceivedListener(open);
    registerForPush();
    // Token rotated by the OS/Expo: register the new one.
    const tok = Notifications.addPushTokenListener(() => { registerForPush({ force: true }); });
    // Permission may have been granted/revoked in system settings while we were away.
    const app = AppState.addEventListener('change', (s) => { if (s === 'active') registerForPush(); });
    return () => { resp.remove(); tok.remove(); app.remove(); };
  }, []);
}
