import { ExpoConfig, ConfigContext } from 'expo/config';

export default ({ config }: ConfigContext): ExpoConfig => ({
  ...config,
  name: 'localchat',
  slug: 'sahaya',
  version: '1.0.0',
  orientation: 'portrait',
  icon: './assets/icon.png',
  userInterfaceStyle: 'light',
  scheme: 'localchat',
  // Runtime version strategy: fingerprint so native changes
  // automatically trigger a new build boundary while JS-only
  // changes remain deliverable via EAS Update.
  runtimeVersion: {
    policy: 'fingerprint',
  },
  updates: {
    url: 'https://u.expo.dev/sahaya-placeholder',
    fallbackToCacheTimeout: 0,
  },
  assetBundlePatterns: ['**/*'],
  ios: {
    supportsTablet: false,
    bundleIdentifier: 'com.localchat.app',
    infoPlist: {
      NSMicrophoneUsageDescription:
        'localchat uses the microphone for voice input so you can speak your questions naturally.',
      NSLocalNetworkUsageDescription:
        'localchat may connect to a USB/local proxy on your laptop to reach Gemini.',
    },
  },
  android: {
    adaptiveIcon: {
      foregroundImage: './assets/android-icon-foreground.png',
      backgroundColor: '#fdf8f6',
    },
    package: 'com.localchat.app',
    permissions: [
      'RECORD_AUDIO',
      'INTERNET',
      'ACCESS_NETWORK_STATE',
    ],
  },
  web: {
    favicon: './assets/favicon.png',
    bundler: 'metro',
  },
  plugins: [
    'expo-router',
    'expo-font',
    [
      'expo-splash-screen',
      {
        backgroundColor: '#fdf8f6',
        image: './assets/splash-icon.png',
        imageWidth: 200,
      },
    ],
    'expo-sqlite',
    [
      'expo-build-properties',
      {
        android: {
          // Allow http://127.0.0.1:8787 over ADB USB reverse tunnel
          usesCleartextTraffic: true,
        },
        ios: {
          deploymentTarget: '16.4',
        },
      },
    ],
  ],
  experiments: {
    typedRoutes: true,
  },
  extra: {
    geminiProxyUrl: process.env.EXPO_PUBLIC_GEMINI_PROXY_URL ?? 'http://127.0.0.1:8787',
    geminiModel: process.env.EXPO_PUBLIC_GEMINI_MODEL ?? 'gemini-3-flash-preview',
    geminiMode: process.env.EXPO_PUBLIC_GEMINI_MODE ?? 'usb-proxy',
    easProjectId: process.env.EAS_PROJECT_ID ?? '',
    eas: {
      projectId: 'd2f891bd-2e6a-4c6e-92f8-5c1d3938d1a0',
    },
  },
});
