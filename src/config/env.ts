import Constants from 'expo-constants';

const extra: any = Constants.expoConfig?.extra || {};
export const APP_ENV: string = extra.appEnv || 'development';
export const IS_PROD = APP_ENV === 'production';
export const PROJECT_ID: string | undefined = extra.eas?.projectId || undefined;

const clean = (v?: string) => (v || '').trim().replace(/\/+$/, '');
export const API_URL = clean(process.env.EXPO_PUBLIC_API_URL) || 'https://order2geda-backend.onrender.com/api' ;
export const SOCKET_URL = clean(process.env.EXPO_PUBLIC_SOCKET_URL) || API_URL.replace(/\/api$/, '');
export const WEB_URL = clean(process.env.EXPO_PUBLIC_WEB_URL) || 'https://order2geda.vercel.app';

// Production and staging builds must never talk to a local or plain-http server.
const bad = !API_URL || (APP_ENV !== 'development' && (/localhost|127\.0\.0\.1|10\.0\.2\.2|192\.168\./.test(API_URL) || !API_URL.startsWith('https://')));
export const CONFIG_ERROR: string | null = bad
  ? `EXPO_PUBLIC_API_URL is ${API_URL ? `"${API_URL}"` : 'missing'}. ${APP_ENV === 'development' ? 'Copy .env.example to .env and set it.' : 'Production/staging builds need a public https API URL (set it with eas env:create).'}`
  : null;
