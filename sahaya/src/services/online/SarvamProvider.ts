// OnlineFallbackProvider — interface and Sarvam V1 adapter.
// The UI only calls onlineProvider.generate(). Sarvam-specific details
// are encapsulated entirely within SarvamProvider.
// The Sarvam API key NEVER appears in this file or any client code.
// It lives server-side behind a proxy.

import type {
  OnlineProviderMessage,
  OnlineProviderOptions,
  GenerationChunk,
} from '../../types';
import { appConfig } from '../../config/appConfig';
import { createAppError } from '../../utils/errors';
import Constants from 'expo-constants';

export interface OnlineFallbackProvider {
  generate(messages: OnlineProviderMessage[], options?: OnlineProviderOptions): Promise<string>;
  stream(
    messages: OnlineProviderMessage[],
    options?: OnlineProviderOptions,
  ): AsyncGenerator<GenerationChunk>;
  isAvailable(): Promise<boolean>;
}

// ---------------------------------------------------------------------------
// SarvamProvider — Sarvam V1 Chat Completions via server-side proxy
// ---------------------------------------------------------------------------

export class SarvamProvider implements OnlineFallbackProvider {
  /**
   * The proxy URL comes from app.config.ts extra.onlineProviderProxyUrl.
   * It is NOT a secret and does not contain the Sarvam API key.
   * The proxy server appends the Authorization header server-side.
   */
  private get proxyBaseUrl(): string {
    const url = Constants.expoConfig?.extra?.onlineProviderProxyUrl ?? '';
    return url as string;
  }

  async isAvailable(): Promise<boolean> {
    return this.proxyBaseUrl.length > 0;
  }

  /**
   * Non-streaming generation via Sarvam V1 Chat Completions.
   */
  async generate(
    messages: OnlineProviderMessage[],
    options?: OnlineProviderOptions,
  ): Promise<string> {
    const url = this.buildUrl();
    const controller = new AbortController();
    const timeout = setTimeout(
      () => controller.abort(),
      appConfig.online.requestTimeoutMs,
    );

    // Chain with the caller's signal
    if (options?.signal) {
      options.signal.addEventListener('abort', () => controller.abort());
    }

    try {
      const response = await fetch(url, {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
          Accept: 'application/json',
        },
        body: JSON.stringify({
          model: appConfig.online.sarvamModel,
          messages: messages.map((m) => ({ role: m.role, content: m.content })),
          stream: false,
        }),
        signal: controller.signal,
      });

      if (!response.ok) {
        const status = response.status;
        if (status === 0 || status === undefined) {
          throw createAppError('NETWORK_UNAVAILABLE', 'No internet connection.', true);
        }
        throw createAppError(
          'ONLINE_PROVIDER_FAILED',
          `Sarvam API responded with status ${status}.`,
          status >= 500,
        );
      }

      const data = await response.json();
      const content = data?.choices?.[0]?.message?.content ?? '';
      if (!content) {
        throw createAppError('ONLINE_PROVIDER_FAILED', 'Empty response from online provider.', true);
      }
      return content;
    } catch (err: unknown) {
      if (options?.signal?.aborted) {
        throw createAppError('GENERATION_CANCELLED', 'Online generation cancelled.', false);
      }
      if ((err as { code?: string }).code) throw err;
      throw createAppError('ONLINE_PROVIDER_FAILED', 'Online request failed.', true, err);
    } finally {
      clearTimeout(timeout);
    }
  }

  /**
   * Streaming generation via Sarvam V1 SSE.
   */
  async *stream(
    messages: OnlineProviderMessage[],
    options?: OnlineProviderOptions,
  ): AsyncGenerator<GenerationChunk> {
    const url = this.buildUrl();
    const controller = new AbortController();
    const timeout = setTimeout(
      () => controller.abort(),
      appConfig.online.requestTimeoutMs,
    );

    if (options?.signal) {
      options.signal.addEventListener('abort', () => controller.abort());
    }

    try {
      const response = await fetch(url, {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
          Accept: 'text/event-stream',
        },
        body: JSON.stringify({
          model: appConfig.online.sarvamModel,
          messages: messages.map((m) => ({ role: m.role, content: m.content })),
          stream: true,
        }),
        signal: controller.signal,
      });

      if (!response.ok || !response.body) {
        throw createAppError(
          'ONLINE_PROVIDER_FAILED',
          `Sarvam stream failed with status ${response.status}.`,
          true,
        );
      }

      const reader = response.body.getReader();
      const decoder = new TextDecoder();
      let buffer = '';

      while (true) {
        const { done, value } = await reader.read();
        if (done) break;
        if (options?.signal?.aborted || controller.signal.aborted) {
          await reader.cancel();
          break;
        }

        buffer += decoder.decode(value, { stream: true });
        const lines = buffer.split('\n');
        buffer = lines.pop() ?? '';

        for (const line of lines) {
          if (!line.startsWith('data: ')) continue;
          const data = line.slice(6).trim();
          if (data === '[DONE]') {
            yield { delta: '', done: true };
            return;
          }
          try {
            const parsed = JSON.parse(data);
            const delta = parsed?.choices?.[0]?.delta?.content ?? '';
            if (delta) {
              yield { delta, done: false };
            }
          } catch {
            // Malformed SSE line — skip
          }
        }
      }

      yield { delta: '', done: true };
    } catch (err: unknown) {
      if (options?.signal?.aborted || controller.signal.aborted) {
        throw createAppError('GENERATION_CANCELLED', 'Online stream cancelled.', false);
      }
      throw createAppError('ONLINE_PROVIDER_FAILED', 'Online stream failed.', true, err);
    } finally {
      clearTimeout(timeout);
    }
  }

  private buildUrl(): string {
    const base = this.proxyBaseUrl.replace(/\/$/, '');
    return `${base}${appConfig.online.sarvamEndpointPath}`;
  }
}

export const sarvamProvider = new SarvamProvider();
