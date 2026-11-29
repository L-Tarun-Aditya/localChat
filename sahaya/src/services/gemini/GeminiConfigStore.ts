import AsyncStorage from '@react-native-async-storage/async-storage';
import Constants from 'expo-constants';
import { appConfig } from '../../config/appConfig';
import type { GeminiConnectionMode, GeminiSettingsConfig } from '../../types';

const STORAGE_KEYS = {
  apiKey: 'sahaya_gemini_api_key',
  model: 'sahaya_gemini_model',
  proxyUrl: 'sahaya_gemini_proxy_url',
  mode: 'sahaya_gemini_mode',
} as const;

function readEnv(name: string): string {
  try {
    const val = process.env?.[name];
    return typeof val === 'string' ? val.trim() : '';
  } catch {
    return '';
  }
}

function readExtra(key: string): string {
  try {
    const extra = Constants.expoConfig?.extra as Record<string, unknown> | undefined;
    const val = extra?.[key];
    return typeof val === 'string' ? val.trim() : '';
  } catch {
    return '';
  }
}

function normalizeMode(raw: string): GeminiConnectionMode {
  if (raw === 'usb-proxy' || raw === 'direct' || raw === 'auto') {
    return raw;
  }
  return 'usb-proxy';
}

export class GeminiConfigStore {
  getEnvDefaults(): GeminiSettingsConfig {
    const apiKey = readEnv('EXPO_PUBLIC_GEMINI_API_KEY');
    const model =
      readEnv('EXPO_PUBLIC_GEMINI_MODEL') ||
      readExtra('geminiModel') ||
      appConfig.gemini.defaultModel;
    const proxyUrl =
      readEnv('EXPO_PUBLIC_GEMINI_PROXY_URL') ||
      readExtra('geminiProxyUrl') ||
      appConfig.gemini.defaultProxyUrl;
    const mode = normalizeMode(
      readEnv('EXPO_PUBLIC_GEMINI_MODE') ||
        readExtra('geminiMode') ||
        'usb-proxy',
    );

    return { apiKey, model, proxyUrl, mode };
  }

  async load(): Promise<GeminiSettingsConfig> {
    const defaults = this.getEnvDefaults();
    try {
      const [storedKey, storedModel, storedProxyUrl, storedMode] = await Promise.all([
        AsyncStorage.getItem(STORAGE_KEYS.apiKey),
        AsyncStorage.getItem(STORAGE_KEYS.model),
        AsyncStorage.getItem(STORAGE_KEYS.proxyUrl),
        AsyncStorage.getItem(STORAGE_KEYS.mode),
      ]);

      return {
        apiKey: storedKey?.trim() || defaults.apiKey,
        model: storedModel?.trim() || defaults.model,
        proxyUrl: storedProxyUrl?.trim() || defaults.proxyUrl,
        mode: storedMode ? normalizeMode(storedMode.trim()) : defaults.mode,
      };
    } catch {
      return defaults;
    }
  }

  async save(partial: Partial<GeminiSettingsConfig>): Promise<GeminiSettingsConfig> {
    const writes: Array<Promise<void>> = [];

    if (partial.apiKey !== undefined) {
      const trimmed = partial.apiKey.trim();
      writes.push(
        trimmed
          ? AsyncStorage.setItem(STORAGE_KEYS.apiKey, trimmed)
          : AsyncStorage.removeItem(STORAGE_KEYS.apiKey),
      );
    }

    if (partial.model !== undefined) {
      const trimmed = partial.model.trim();
      writes.push(
        trimmed
          ? AsyncStorage.setItem(STORAGE_KEYS.model, trimmed)
          : AsyncStorage.removeItem(STORAGE_KEYS.model),
      );
    }

    if (partial.proxyUrl !== undefined) {
      const trimmed = partial.proxyUrl.trim();
      writes.push(
        trimmed
          ? AsyncStorage.setItem(STORAGE_KEYS.proxyUrl, trimmed)
          : AsyncStorage.removeItem(STORAGE_KEYS.proxyUrl),
      );
    }

    if (partial.mode !== undefined) {
      writes.push(AsyncStorage.setItem(STORAGE_KEYS.mode, partial.mode));
    }

    await Promise.all(writes);
    return this.load();
  }

  async clearOverrides(): Promise<GeminiSettingsConfig> {
    await Promise.all([
      AsyncStorage.removeItem(STORAGE_KEYS.apiKey),
      AsyncStorage.removeItem(STORAGE_KEYS.model),
      AsyncStorage.removeItem(STORAGE_KEYS.proxyUrl),
      AsyncStorage.removeItem(STORAGE_KEYS.mode),
    ]);
    return this.load();
  }
}

export const geminiConfigStore = new GeminiConfigStore();
