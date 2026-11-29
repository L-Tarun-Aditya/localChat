import { appConfig } from '../../config/appConfig';
import { createAppError, isAppError } from '../../utils/errors';
import type {
  GeminiConnectionMode,
  GeminiMessage,
  GeminiOptions,
  GeminiSettingsConfig,
  GeminiTransport,
  GenerationChunk,
} from '../../types';
import { geminiConfigStore, GeminiConfigStore } from './GeminiConfigStore';

export type FetchLike = (
  input: string,
  init?: RequestInit,
) => Promise<Response>;

export interface ProxyHealthStatus {
  reachable: boolean;
  hasApiKey: boolean;
  model?: string;
  error?: string;
}

export interface ConnectionTestResult {
  proxy: ProxyHealthStatus;
  directConfigured: boolean;
  effectiveTransport: GeminiTransport | null;
}

function getDefaultFetch(): FetchLike {
  try {
    // Prefer expo/fetch in React Native for true ReadableStream SSE support.
    // eslint-disable-next-line @typescript-eslint/no-require-imports
    const expoFetchModule = require('expo/fetch');
    if (typeof expoFetchModule?.fetch === 'function') {
      return expoFetchModule.fetch as FetchLike;
    }
  } catch {
    // Fall back to global fetch (e.g., Jest or web).
  }
  return globalThis.fetch.bind(globalThis) as FetchLike;
}

export function buildGeminiRequestBody(
  messages: GeminiMessage[],
  options?: GeminiOptions,
): Record<string, unknown> {
  const systemParts = [appConfig.gemini.systemInstruction];
  const contents: Array<{ role: 'user' | 'model'; parts: Array<{ text: string }> }> = [];

  for (const msg of messages) {
    const content = msg.content.trim();
    if (!content) continue;

    if (msg.role === 'system') {
      systemParts.push(content);
      continue;
    }

    const role: 'user' | 'model' = msg.role === 'assistant' ? 'model' : 'user';
    const last = contents[contents.length - 1];
    if (last && last.role === role) {
      last.parts[0].text += `\n\n${content}`;
    } else {
      contents.push({ role, parts: [{ text: content }] });
    }
  }

  return {
    systemInstruction: {
      parts: [{ text: systemParts.join('\n\n') }],
    },
    contents,
    generationConfig: {
      temperature: options?.temperature ?? 0.7,
      maxOutputTokens: options?.maxOutputTokens ?? 2048,
    },
  };
}

export function extractTextFromGeminiPayload(payload: unknown): string {
  const data = payload as {
    candidates?: Array<{
      content?: {
        parts?: Array<{ text?: string }>;
      };
    }>;
  };
  const parts = data?.candidates?.[0]?.content?.parts ?? [];
  return parts
    .map((p) => (typeof p?.text === 'string' ? p.text : ''))
    .join('');
}

export class GeminiProvider {
  private lastTransport: GeminiTransport | null = null;

  constructor(
    private readonly configStore: GeminiConfigStore = geminiConfigStore,
    private readonly fetchImpl: FetchLike = getDefaultFetch(),
  ) {}

  getLastTransport(): GeminiTransport | null {
    return this.lastTransport;
  }

  async probeProxy(proxyUrl: string): Promise<ProxyHealthStatus> {
    const cleanBase = proxyUrl.trim().replace(/\/$/, '');
    if (!cleanBase) {
      return { reachable: false, hasApiKey: false, error: 'Proxy URL is empty.' };
    }

    const controller = new AbortController();
    const timer = setTimeout(() => controller.abort(), appConfig.gemini.proxyProbeTimeoutMs);

    try {
      const response = await this.fetchImpl(`${cleanBase}/health`, {
        method: 'GET',
        signal: controller.signal,
      });
      if (!response.ok) {
        return {
          reachable: false,
          hasApiKey: false,
          error: `Proxy health check returned HTTP ${response.status}`,
        };
      }
      const data = (await response.json()) as {
        ok?: boolean;
        hasApiKey?: boolean;
        model?: string;
      };
      return {
        reachable: Boolean(data?.ok),
        hasApiKey: Boolean(data?.hasApiKey),
        model: data?.model,
      };
    } catch (err) {
      return {
        reachable: false,
        hasApiKey: false,
        error: err instanceof Error ? err.message : 'Proxy unreachable',
      };
    } finally {
      clearTimeout(timer);
    }
  }

  async testConnection(): Promise<ConnectionTestResult> {
    const cfg = await this.configStore.load();
    const proxy = await this.probeProxy(cfg.proxyUrl);
    const directConfigured = cfg.apiKey.length > 0;

    let effectiveTransport: GeminiTransport | null = null;
    if (cfg.mode === 'usb-proxy') {
      effectiveTransport = proxy.reachable ? 'usb-proxy' : null;
    } else if (cfg.mode === 'direct') {
      effectiveTransport = directConfigured ? 'direct' : null;
    } else {
      if (proxy.reachable && (proxy.hasApiKey || directConfigured)) {
        effectiveTransport = 'usb-proxy';
      } else if (directConfigured) {
        effectiveTransport = 'direct';
      }
    }

    return { proxy, directConfigured, effectiveTransport };
  }

  async resolveTransport(config?: GeminiSettingsConfig): Promise<{
    transport: GeminiTransport;
    config: GeminiSettingsConfig;
  }> {
    const cfg = config ?? (await this.configStore.load());
    const mode: GeminiConnectionMode = cfg.mode;

    if (mode === 'usb-proxy') {
      const health = await this.probeProxy(cfg.proxyUrl);
      if (!health.reachable) {
        throw createAppError(
          'USB_PROXY_UNREACHABLE',
          'USB laptop proxy is not reachable. Connect USB, run `npm run usb-proxy` on your laptop, or switch to Direct mode.',
          true,
        );
      }
      if (!health.hasApiKey && !cfg.apiKey) {
        throw createAppError(
          'GEMINI_API_KEY_MISSING',
          'GEMINI_API_KEY is missing in sahaya/.env on your laptop.',
          false,
        );
      }
      return { transport: 'usb-proxy', config: cfg };
    }

    if (mode === 'direct') {
      if (!cfg.apiKey) {
        throw createAppError(
          'GEMINI_API_KEY_MISSING',
          'Gemini API key is missing. Add EXPO_PUBLIC_GEMINI_API_KEY in .env or paste it in Settings.',
          false,
        );
      }
      return { transport: 'direct', config: cfg };
    }

    // Auto mode: prefer USB proxy if reachable (for offline phone over USB),
    // otherwise fall back to direct Gemini API if an API key is configured.
    const health = await this.probeProxy(cfg.proxyUrl);
    if (health.reachable) {
      if (!health.hasApiKey && !cfg.apiKey) {
        throw createAppError(
          'GEMINI_API_KEY_MISSING',
          'USB proxy is connected, but GEMINI_API_KEY is missing in sahaya/.env on your laptop.',
          false,
        );
      }
      return { transport: 'usb-proxy', config: cfg };
    }

    if (cfg.apiKey) {
      return { transport: 'direct', config: cfg };
    }

    throw createAppError(
      'GEMINI_API_KEY_MISSING',
      'No Gemini API key configured and USB laptop proxy is not running. Paste your API key in .env / Settings, or run `npm run usb-proxy` on your laptop.',
      true,
    );
  }

  async generate(
    messages: GeminiMessage[],
    options?: GeminiOptions,
  ): Promise<string> {
    let full = '';
    for await (const chunk of this.stream(messages, options)) {
      if (!chunk.done) {
        full += chunk.delta;
      }
    }
    return full;
  }

  async *stream(
    messages: GeminiMessage[],
    options?: GeminiOptions,
  ): AsyncGenerator<GenerationChunk> {
    const { transport, config } = await this.resolveTransport();
    this.lastTransport = transport;
    const model = options?.model || config.model || appConfig.gemini.defaultModel;

    if (transport === 'usb-proxy') {
      yield* this.streamViaProxy(config, model, messages, options);
    } else {
      yield* this.streamDirect(config, model, messages, options);
    }
  }

  private async *streamViaProxy(
    config: GeminiSettingsConfig,
    model: string,
    messages: GeminiMessage[],
    options?: GeminiOptions,
  ): AsyncGenerator<GenerationChunk> {
    const baseUrl = config.proxyUrl.trim().replace(/\/$/, '');
    const url = `${baseUrl}/api/chat`;
    const { controller, cleanup } = this.createLinkedController(options?.signal);

    try {
      const response = await this.fetchImpl(url, {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
          Accept: 'text/event-stream',
        },
        body: JSON.stringify({
          model,
          messages,
          stream: true,
          temperature: options?.temperature,
          maxOutputTokens: options?.maxOutputTokens,
          // Forward client key only if user entered one in app Settings and laptop didn't set one
          apiKey: config.apiKey || undefined,
        }),
        signal: controller.signal,
      });

      if (!response.ok) {
        const errText = await safeReadText(response);
        throw createAppError(
          'GEMINI_REQUEST_FAILED',
          extractErrorMessage(errText, `USB proxy returned HTTP ${response.status}.`),
          response.status >= 500,
        );
      }

      yield* this.consumeSseResponse(response, 'usb-proxy', (lineData) => {
        if (lineData === '[DONE]') return { done: true, delta: '' };
        const parsed = JSON.parse(lineData) as { delta?: string; error?: string };
        if (parsed.error) {
          throw createAppError('GEMINI_REQUEST_FAILED', parsed.error, true);
        }
        return { done: false, delta: parsed.delta ?? '' };
      }, controller, options?.signal);
    } catch (err: unknown) {
      throw this.normalizeError(err, options?.signal);
    } finally {
      cleanup();
    }
  }

  private async *streamDirect(
    config: GeminiSettingsConfig,
    model: string,
    messages: GeminiMessage[],
    options?: GeminiOptions,
  ): AsyncGenerator<GenerationChunk> {
    const cleanModel = model.replace(/^models\//, '');
    const url =
      `${appConfig.gemini.apiBaseUrl}/models/${encodeURIComponent(cleanModel)}` +
      `:streamGenerateContent?alt=sse&key=${encodeURIComponent(config.apiKey)}`;
    const body = buildGeminiRequestBody(messages, options);
    const { controller, cleanup } = this.createLinkedController(options?.signal);

    try {
      const response = await this.fetchImpl(url, {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
          Accept: 'text/event-stream',
        },
        body: JSON.stringify(body),
        signal: controller.signal,
      });

      if (!response.ok) {
        const errText = await safeReadText(response);
        throw createAppError(
          'GEMINI_REQUEST_FAILED',
          extractErrorMessage(errText, `Gemini API returned HTTP ${response.status}.`),
          response.status >= 500 || response.status === 429,
        );
      }

      yield* this.consumeSseResponse(response, 'direct', (lineData) => {
        if (lineData === '[DONE]') return { done: true, delta: '' };
        const parsed = JSON.parse(lineData) as unknown;
        const delta = extractTextFromGeminiPayload(parsed);
        return { done: false, delta };
      }, controller, options?.signal);
    } catch (err: unknown) {
      throw this.normalizeError(err, options?.signal);
    } finally {
      cleanup();
    }
  }

  private async *consumeSseResponse(
    response: Response,
    transport: GeminiTransport,
    parseEventData: (data: string) => { done: boolean; delta: string },
    controller: AbortController,
    callerSignal?: AbortSignal,
  ): AsyncGenerator<GenerationChunk> {
    const reader = response.body?.getReader?.();
    if (!reader) {
      // Fallback for runtimes where response.body.getReader() is unavailable
      const rawText = await response.text();
      const lines = rawText.split('\n');
      let yieldedAny = false;
      for (const rawLine of lines) {
        const line = rawLine.trim();
        if (!line.startsWith('data:')) continue;
        const data = line.slice(5).trim();
        if (!data) continue;
        const parsed = parseEventData(data);
        if (parsed.done) break;
        if (parsed.delta) {
          yieldedAny = true;
          yield { delta: parsed.delta, done: false, transport };
        }
      }
      if (!yieldedAny && rawText.trim()) {
        // Handle non-SSE JSON fallback
        try {
          const obj = JSON.parse(rawText) as { text?: string };
          const fallbackText = obj.text || extractTextFromGeminiPayload(obj);
          if (fallbackText) {
            yield { delta: fallbackText, done: false, transport };
          }
        } catch {
          // Ignore non-JSON body
        }
      }
      yield { delta: '', done: true, transport };
      return;
    }

    const decoder = new TextDecoder();
    let buffer = '';

    while (true) {
      if (callerSignal?.aborted || controller.signal.aborted) {
        await reader.cancel().catch(() => {});
        throw createAppError('GENERATION_CANCELLED', 'Generation cancelled.', false);
      }

      const { done, value } = await reader.read();
      if (done) break;

      buffer += decoder.decode(value, { stream: true });
      const lines = buffer.split('\n');
      buffer = lines.pop() ?? '';

      for (const rawLine of lines) {
        const line = rawLine.trim();
        if (!line.startsWith('data:')) continue;
        const data = line.slice(5).trim();
        if (!data) continue;

        try {
          const parsed = parseEventData(data);
          if (parsed.done) {
            yield { delta: '', done: true, transport };
            return;
          }
          if (parsed.delta) {
            yield { delta: parsed.delta, done: false, transport };
          }
        } catch (err) {
          if (isAppError(err)) throw err;
          // Skip malformed SSE chunks
        }
      }
    }

    yield { delta: '', done: true, transport };
  }

  private createLinkedController(callerSignal?: AbortSignal): {
    controller: AbortController;
    cleanup: () => void;
  } {
    const controller = new AbortController();
    const timeout = setTimeout(
      () => controller.abort(),
      appConfig.gemini.requestTimeoutMs,
    );

    const onAbort = () => controller.abort();
    if (callerSignal) {
      if (callerSignal.aborted) {
        controller.abort();
      } else {
        callerSignal.addEventListener('abort', onAbort, { once: true });
      }
    }

    return {
      controller,
      cleanup: () => {
        clearTimeout(timeout);
        callerSignal?.removeEventListener('abort', onAbort);
      },
    };
  }

  private normalizeError(err: unknown, callerSignal?: AbortSignal): unknown {
    if (callerSignal?.aborted) {
      return createAppError('GENERATION_CANCELLED', 'Generation cancelled.', false, err);
    }
    if (isAppError(err)) return err;
    const msg = err instanceof Error ? err.message : 'Gemini request failed.';
    return createAppError('GEMINI_REQUEST_FAILED', msg, true, err);
  }
}

async function safeReadText(response: Response): Promise<string> {
  try {
    return await response.text();
  } catch {
    return '';
  }
}

function extractErrorMessage(raw: string, fallback: string): string {
  if (!raw) return fallback;
  try {
    const parsed = JSON.parse(raw) as {
      error?: string | { message?: string };
      message?: string;
    };
    if (typeof parsed.error === 'string') return parsed.error;
    if (parsed.error && typeof parsed.error.message === 'string') {
      return parsed.error.message;
    }
    if (typeof parsed.message === 'string') return parsed.message;
  } catch {
    // Not JSON
  }
  return fallback;
}

export const geminiProvider = new GeminiProvider();
