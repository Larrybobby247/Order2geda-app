import type { ExpoConfig } from 'expo/config';

const env = process.env.APP_ENV || 'development';
const suffix = env === 'production' ? '' : env === 'staging' ? '.staging' : '.dev';
const webUrl = process.env.EXPO_PUBLIC_WEB_URL || 'https://order2geda.com';
const host = webUrl.replace(/^https?:\/\//, '').replace(/\/.*$/, '');
const projectId = process.env.EXPO_PUBLIC_EAS_PROJECT_ID || '';

const config: ExpoConfig = {
  name: env === 'production' ? 'Order2Geda' : `Order2Geda (${env})`,
  slug: 'order2geda',
  scheme: 'order2geda',
  version: '1.0.0',
  orientation: 'portrait',
  userInterfaceStyle: 'automatic', // the in-app theme setting (Profile > Appearance) overrides this
  icon: './assets/icon.png',
  newArchEnabled: false,
  splash: { image: './assets/splash.png', resizeMode: 'contain', backgroundColor: '#022C22' },
  ios: {
    supportsTablet: false,
    bundleIdentifier: `com.order2geda.app${suffix}`,
    associatedDomains: [`applinks:${host}`],
    infoPlist: {
      NSCameraUsageDescription: 'Order2Geda uses the camera so you can photograph products and send pictures in room chats.',
      NSPhotoLibraryUsageDescription: 'Order2Geda uses your photos so you can attach product pictures, a profile photo and chat images.',
      NSLocationWhenInUseUsageDescription: 'Order2Geda uses your location once to suggest the state and area for rooms near you.',
      ITSAppUsesNonExemptEncryption: false,
    },
  },
  android: {
    package: `com.order2geda.app${suffix}`,
    adaptiveIcon: { foregroundImage: './assets/adaptive-icon.png', backgroundColor: '#022C22' },
    // "resize" makes Android shrink the window when the keyboard opens, so the chat composer rides above it.
    softwareKeyboardLayoutMode: 'resize',
    permissions: ['CAMERA', 'ACCESS_COARSE_LOCATION', 'POST_NOTIFICATIONS', 'VIBRATE'],
    intentFilters: [
      {
        action: 'VIEW',
        autoVerify: true,
        data: [{ scheme: 'https', host, pathPrefix: '/app' }, { scheme: 'https', host, pathPrefix: '/invite' }, { scheme: 'https', host, pathPrefix: '/reset-password' }, { scheme: 'https', host, pathPrefix: '/verify-email' }],
        category: ['BROWSABLE', 'DEFAULT'],
      },
    ],
  },
  plugins: [
    'expo-router',
    'expo-secure-store',
    ['expo-notifications', { icon: './assets/notification-icon.png', color: '#10B981', defaultChannel: 'default' }],
    ['expo-image-picker', { photosPermission: 'Order2Geda uses your photos so you can attach pictures.', cameraPermission: 'Order2Geda uses the camera so you can take pictures.' }],
    ['expo-location', { locationWhenInUsePermission: 'Order2Geda uses your location once to suggest the state and area for rooms near you.' }],
    'expo-font',
  ],
  experiments: { typedRoutes: false },
  extra: { appEnv: env, eas: { projectId } },
  owner: undefined,
};

export default config;
