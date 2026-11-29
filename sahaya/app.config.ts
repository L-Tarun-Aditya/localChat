import { ExpoConfig, ConfigContext } from 'expo/config';

export default ({ config }: ConfigContext): ExpoConfig => ({
  ...config,
  name: '[ai]sahaya',
  slug: 'sahaya',
  version: '1.0.0',
  orientation: 'portrait',
  icon: './assets/icon.png',
  userInterfaceStyle: 'light',
  scheme: 'sahaya',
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
    bundleIdentifier: 'com.sahaya.app',
    infoPlist: {
      NSMicrophoneUsageDescription:
        'Sahaya uses the microphone for voice input so you can speak your questions naturally.',
      NSLocalNetworkUsageDescription:
        'Sahaya may access the local network to communicate with a locally running model server.',
    },
  },
  android: {
    adaptiveIcon: {
      foregroundImage: './assets/android-icon-foreground.png',
      backgroundColor: '#fdf8f6',
    },
    package: 'com.sahaya.app',
    permissions: [
      'RECORD_AUDIO',
      'READ_EXTERNAL_STORAGE',
      'WRITE_EXTERNAL_STORAGE',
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
    // llama.rn — llama.cpp native inference runtime
    // enableOpenCL: enables GPU acceleration on supported Android devices
    // forceCxx20: required for llama.cpp C++20 features
    [
      'llama.rn',
      {
        enableEntitlements: true,
        entitlementsProfile: 'production',
        forceCxx20: true,
        enableOpenCL: true,
      },
    ],
    // expo-build-properties for llama.rn iOS/Android build config
    [
      'expo-build-properties',
      {
        android: {
          // Required for llama.rn native libs
          packagingOptions: {
            pickFirst: ['**/libc++_shared.so'],
          },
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
    // Non-secret runtime config. Never put API keys here.
    // The Sarvam API key must live server-side behind a proxy.
    onlineProviderProxyUrl: process.env.ONLINE_PROVIDER_PROXY_URL ?? '',
    easProjectId: process.env.EAS_PROJECT_ID ?? '',
    eas: {
      projectId: 'd2f891bd-2e6a-4c6e-92f8-5c1d3938d1a0',
    },
  },
});
