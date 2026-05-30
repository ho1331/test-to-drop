import type { ExpoConfig } from 'expo/config';

const isShareableBuild =
  process.env.EAS_BUILD_PROFILE === 'preview' || process.env.EAS_BUILD_PROFILE === 'production';

const config: ExpoConfig = {
  name: 'BookHunter',
  slug: 'bookhunter',
  scheme: 'bookhunter',
  version: '0.1.0',
  orientation: 'portrait',
  platforms: ['ios', 'android'],
  userInterfaceStyle: 'automatic',
  icon: './assets/icon.png',
  ios: {
    bundleIdentifier: 'com.bookhunter.app',
    supportsTablet: true,
  },
  android: {
    package: 'com.bookhunter.app',
    adaptiveIcon: {
      foregroundImage: './assets/adaptive-icon.png',
      backgroundColor: '#F7F3EC',
    },
  },
  plugins: [
    'expo-router',
    ...(isShareableBuild ? [] : ['expo-dev-client']),
    [
      'expo-splash-screen',
      {
        backgroundColor: '#F7F3EC',
        image: './assets/splash-icon.png',
        imageWidth: 200,
      },
    ],
  ],
  extra: {
    apiBaseUrl: process.env.EXPO_PUBLIC_API_BASE_URL ?? 'http://localhost:8000/api/v1',
  },
};

export default config;
