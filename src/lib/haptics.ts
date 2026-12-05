import * as Haptics from 'expo-haptics';
const safe = (fn: () => Promise<any>) => { fn().catch(() => {}); };
export const tap = () => safe(() => Haptics.impactAsync(Haptics.ImpactFeedbackStyle.Light));
export const press = () => safe(() => Haptics.impactAsync(Haptics.ImpactFeedbackStyle.Medium));
export const success = () => safe(() => Haptics.notificationAsync(Haptics.NotificationFeedbackType.Success));
export const warn = () => safe(() => Haptics.notificationAsync(Haptics.NotificationFeedbackType.Warning));
export const fail = () => safe(() => Haptics.notificationAsync(Haptics.NotificationFeedbackType.Error));
