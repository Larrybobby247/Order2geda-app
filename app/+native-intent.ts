import { webPathToRoute } from '@/lib/linking';

// Runs for every incoming deep/universal link, so https://<web>/app/rooms/123 opens the native chat screen.
export function redirectSystemPath({ path }: { path: string; initial: boolean }) {
  try { return webPathToRoute(path); } catch { return '/'; }
}
