jest.mock('@react-native-async-storage/async-storage', () =>
  require('@react-native-async-storage/async-storage/jest/async-storage-mock'),
);

import {
  buildGeminiRequestBody,
  extractTextFromGeminiPayload,
  GeminiProvider,
  type FetchLike,
} from '../../src/services/gemini/GeminiProvider';
import { GeminiConfigStore } from '../../src/services/gemini/GeminiConfigStore';
import type { GeminiSettingsConfig } from '../../src/types';

function makeConfigStore(config: GeminiSettingsConfig): GeminiConfigStore {
  return {
    getEnvDefaults: () => config,
    load: async () => config,
    save: async (partial) => ({ ...config, ...partial }),
    clearOverrides: async () => config,
  } as GeminiConfigStore;
}

function makeTextResponse(status: number, bodyText: string): Response {
  return {
    ok: status >= 200 && status < 300,
    status,
    json: async () => JSON.parse(bodyText),
    text: async () => bodyText,
    body: null,
  } as unknown as Response;
}

describe('GeminiProvider helpers', () => {
  test('buildGeminiRequestBody maps roles and merges system instructions', () => {
    const body = buildGeminiRequestBody([
      { role: 'system', content: 'Remember: user prefers Kannada.' },
      { role: 'user', content: 'Hello' },
      { role: 'assistant', content: 'Namaskara!' },
      { role: 'user', content: 'How are you?' },
    ]);

    const sys = body.systemInstruction as { parts: Array<{ text: string }> };
    const contents = body.contents as Array<{ role: string; parts: Array<{ text: string }> }>;

    expect(sys.parts[0].text).toContain('Remember: user prefers Kannada.');
    expect(contents).toEqual([
      { role: 'user', parts: [{ text: 'Hello' }] },
      { role: 'model', parts: [{ text: 'Namaskara!' }] },
      { role: 'user', parts: [{ text: 'How are you?' }] },
    ]);
  });

  test('extractTextFromGeminiPayload joins candidate parts', () => {
    const text = extractTextFromGeminiPayload({
      candidates: [
        {
          content: {
            parts: [{ text: 'Hello ' }, { text: 'world' }],
          },
        },
      ],
    });
    expect(text).toBe('Hello world');
  });
});

describe('GeminiProvider transport resolution and streaming', () => {
  test('auto mode selects usb-proxy when laptop proxy /health is reachable (even without phone API key)', async () => {
    const store = makeConfigStore({
      apiKey: '',
      model: 'gemini-2.5-flash',
      proxyUrl: 'http://127.0.0.1:8787',
      mode: 'auto',
    });

    const mockFetch: FetchLike = jest.fn(async (url) => {
      if (url.endsWith('/health')) {
        return makeTextResponse(200, JSON.stringify({ ok: true, hasApiKey: true, model: 'gemini-2.5-flash' }));
      }
      if (url.endsWith('/api/chat')) {
        const sse = [
          'data: {"delta":"Namaskara "}',
          'data: {"delta":"from USB!"}',
          'data: [DONE]',
        ].join('\n');
        return makeTextResponse(200, sse);
      }
      throw new Error(`Unexpected URL: ${url}`);
    });

    const provider = new GeminiProvider(store, mockFetch);
    const result = await provider.generate([{ role: 'user', content: 'Hi' }]);

    expect(result).toBe('Namaskara from USB!');
    expect(provider.getLastTransport()).toBe('usb-proxy');
  });

  test('auto mode falls back to direct Gemini API when USB proxy is unreachable and phone API key is set', async () => {
    const store = makeConfigStore({
      apiKey: 'AIza-test-key',
      model: 'gemini-2.5-flash',
      proxyUrl: 'http://127.0.0.1:8787',
      mode: 'auto',
    });

    const mockFetch: FetchLike = jest.fn(async (url) => {
      if (url.endsWith('/health')) {
        throw new Error('Connection refused');
      }
      if (url.includes('generativelanguage.googleapis.com')) {
        const sse = [
          'data: {"candidates":[{"content":{"parts":[{"text":"Direct "}]}}]}',
          'data: {"candidates":[{"content":{"parts":[{"text":"Gemini!"}]}}]}',
        ].join('\n');
        return makeTextResponse(200, sse);
      }
      throw new Error(`Unexpected URL: ${url}`);
    });

    const provider = new GeminiProvider(store, mockFetch);
    const result = await provider.generate([{ role: 'user', content: 'Hi' }]);

    expect(result).toBe('Direct Gemini!');
    expect(provider.getLastTransport()).toBe('direct');
  });

  test('throws GEMINI_API_KEY_MISSING when proxy is unreachable and no key is set', async () => {
    const store = makeConfigStore({
      apiKey: '',
      model: 'gemini-2.5-flash',
      proxyUrl: 'http://127.0.0.1:8787',
      mode: 'auto',
    });

    const mockFetch: FetchLike = jest.fn(async () => {
      throw new Error('Connection refused');
    });

    const provider = new GeminiProvider(store, mockFetch);
    await expect(provider.resolveTransport()).rejects.toMatchObject({
      code: 'GEMINI_API_KEY_MISSING',
    });
  });

  test('usb-proxy mode throws USB_PROXY_UNREACHABLE when proxy is down', async () => {
    const store = makeConfigStore({
      apiKey: 'AIza-test-key',
      model: 'gemini-2.5-flash',
      proxyUrl: 'http://127.0.0.1:8787',
      mode: 'usb-proxy',
    });

    const mockFetch: FetchLike = jest.fn(async () => {
      throw new Error('Connection refused');
    });

    const provider = new GeminiProvider(store, mockFetch);
    await expect(provider.resolveTransport()).rejects.toMatchObject({
      code: 'USB_PROXY_UNREACHABLE',
    });
  });
});
