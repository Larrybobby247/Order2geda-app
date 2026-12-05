// Maps URLs/paths that exist on the website (emails, push payloads, shared links) to native routes.
export function webPathToRoute(input: string): string {
  let path = input || '/'; let query = '';
  try { if (/^[a-z][a-z0-9+.-]*:\/\//i.test(path)) { const u = new URL(path); path = (u.host && u.protocol === 'order2geda:' ? '/' + u.host : '') + u.pathname; query = u.search; } } catch {}
  if (path.includes('?')) { const [p, q] = path.split('?'); path = p; query = '?' + q; }
  path = path.replace(/\/+$/, '') || '/';
  const rules: [RegExp, (m: RegExpMatchArray) => string][] = [
    [/^\/app\/rooms\/create$/, () => '/room/create'],
    [/^\/app\/rooms\/([^/]+)$/, (m) => `/room/${m[1]}`],
    [/^\/app\/home$/, () => '/(tabs)/home'],
    [/^\/app\/discover$/, () => '/(tabs)/discover'],
    [/^\/app\/my-rooms$/, () => '/(tabs)/rooms'],
    [/^\/app\/orders$/, () => '/(tabs)/orders'],
    [/^\/app\/orders\/([^/]+)\/refund$/, (m) => `/orders/${m[1]}/refund`],
    [/^\/app\/orders\/([^/]+)$/, (m) => `/orders/${m[1]}`],
    [/^\/app\/pay\/([^/]+)$/, (m) => `/pay/${m[1]}`],
    [/^\/app\/shipping\/([^/]+)$/, (m) => `/shipping/${m[1]}`],
    [/^\/app\/notifications$/, () => '/notifications'],
    [/^\/app\/wallet$/, () => '/wallet'],
    [/^\/app\/referrals$/, () => '/referrals'],
    [/^\/app\/settings$/, () => '/(tabs)/profile'],
    [/^\/app\/payment\/success$/, () => '/payment/result' + query],
    [/^\/moderator\/rooms\/([^/]+)\/shipping$/, (m) => `/staff/shipping/${m[1]}`],
    [/^\/moderator\/rooms\/([^/]+)$/, (m) => `/staff/mod/room/${m[1]}`],
    [/^\/moderator\/(dashboard|rooms)$/, () => '/staff/mod/rooms'],
    [/^\/moderator\/invite\/([^/]+)$/, (m) => `/moderator-invite/${m[1]}`],
    [/^\/admin\/rooms\/([^/]+)\/shipping$/, (m) => `/staff/shipping/${m[1]}`],
    [/^\/admin\/([a-z-]+)$/, (m) => `/staff/admin/${m[1]}`],
    [/^\/app$/, () => '/(tabs)/home'],
    [/^\/login$/, () => '/(auth)/login' + query],
    [/^\/register$/, () => '/(auth)/register' + query],
    [/^\/forgot-password$/, () => '/(auth)/forgot-password'],
    [/^\/(terms|privacy)$/, (m) => `/legal/${m[1]}`],
    [/^\/refund-policy$/, () => '/legal/refunds'],
    [/^\/shipping-policy$/, () => '/legal/shipping'],
    [/^\/(faq|contact)$/, () => '/help'],
  ];
  for (const [re, f] of rules) { const m = path.match(re); if (m) return f(m); }
  return path + query; // /invite/:token, /reset-password/:token, /verify-email/:token and native paths pass through
}

// Push payloads carry { kind, id, path } (see server/src/services/notify.js).
export function routeFromPush(data: any): string {
  if (!data) return '/notifications';
  if (data.kind === 'Room' && data.id) return `/room/${data.id}`;
  if (data.kind === 'Order' && data.id) return `/orders/${data.id}`;
  if (data.kind === 'Invoice' && data.id) return `/shipping/${data.id}`;
  if (data.path) return webPathToRoute(String(data.path));
  return '/notifications';
}

// A link opened while logged out is remembered and followed after sign-in.
let pending: string | null = null;
export const pendingRoute = { set: (p: string | null) => { pending = p; }, take: () => { const p = pending; pending = null; return p; } };

// Set on explicit logout so the next person to sign in on this phone is never dropped onto the previous user's screen.
export const sessionEnded = { v: false };
