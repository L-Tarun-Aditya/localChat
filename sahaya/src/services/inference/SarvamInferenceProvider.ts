// SarvamInferenceProvider — concrete llama.rn implementation of LocalInferenceProvider.
// Wraps the llama.cpp GGUF runtime to run Sarvam 3 270M on-device.
// The chat UI never imports from llama.rn directly — it only uses this adapter.

import {
  initLlama,
  loadLlamaModelInfo,
  type LlamaContext,
  type TokenData,
  type NativeCompletionResult,
} from 'llama.rn';
import type { Message, InferenceOptions, GenerationChunk } from '../../types';
import type { LocalInferenceProvider } from './LocalInferenceProvider';
import {
  samastamGenerationConfig,
  SAMASTAM_SYSTEM_PROMPT,
} from '../models/ModelRegistry';
import { appConfig } from '../../config/appConfig';
import { createAppError } from '../../utils/errors';

// n_ctx for the GGUF context. Matches appConfig.context.maxTokenCapacity.
const N_CTX = appConfig.context.maxTokenCapacity;

// Offload as many layers as possible to Metal (iOS) / OpenCL (Android).
const N_GPU_LAYERS = 99;

export class SarvamInferenceProvider implements LocalInferenceProvider {
  private context: LlamaContext | null = null;
  private activeStopFn: (() => Promise<void>) | null = null;
  private ready = false;

  // ---------------------------------------------------------------------------
  // initialize
  // ---------------------------------------------------------------------------

  async initialize(modelPath: string): Promise<void> {
    if (this.context) {
      await this.dispose();
    }

    // llama.cpp requires a POSIX path, not a URI.
    // Expo FileSystem paths often start with 'file://'
    const posixPath = modelPath.replace(/^file:\/\//, '');

    // Verify the file is readable before attempting full load
    try {
      await loadLlamaModelInfo(posixPath);
    } catch (err) {
      throw createAppError(
        'MODEL_INITIALIZATION_FAILED',
        'Model file could not be read. The file may be corrupt or incomplete.',
        true,
        err,
      );
    }

    try {
      this.context = await initLlama({
        model: posixPath,
        use_mlock: false, // DO NOT lock 2GB in mobile RAM, this causes OS freezing!
        n_ctx: 1024, // Greatly reduced from N_CTX (4096) to save 500MB+ of KV Cache RAM
        n_batch: 256, // Lower batch size to prevent memory spikes
        n_threads: 2, // Reduce CPU thermal throttling
        n_gpu_layers: 0, // Disable GPU offload temporarily. The Q8 quant is too heavy for some mobile GPUs and causes freezes.
        flash_attn: false, // Disable to prevent OpenCL kernel crashes
      });
    } catch (err) {
      throw createAppError(
        'MODEL_INITIALIZATION_FAILED',
        'Failed to initialize Sarvam model context.',
        true,
        err,
      );
    }

    // Smoke test — confirms the model can actually generate
    await this.smokeTest();
    this.ready = true;
  }

  // ---------------------------------------------------------------------------
  // generate (non-streaming — collects full response)
  // ---------------------------------------------------------------------------

  async generate(messages: Message[], options?: InferenceOptions): Promise<string> {
    if (!this.ready || !this.context) {
      throw createAppError('GENERATION_FAILED', 'Model not initialized.', false);
    }
    if (options?.signal?.aborted) {
      throw createAppError('GENERATION_CANCELLED', 'Generation cancelled.', false);
    }

    const params = this.buildParams(messages, options);

    const onAbort = async () => {
      try {
        await this.context?.stopCompletion();
      } catch (err) {}
    };
    if (options?.signal) {
      options.signal.addEventListener('abort', onAbort);
    }

    let result: NativeCompletionResult;
    try {
      result = await this.context.completion(params);
      if (options?.signal?.aborted) {
        throw createAppError('GENERATION_CANCELLED', 'Generation was cancelled.', false);
      }
    } catch (err) {
      if (options?.signal?.aborted) {
        throw createAppError('GENERATION_CANCELLED', 'Generation was cancelled.', false);
      }
      throw createAppError('GENERATION_FAILED', 'Generation failed.', true, err);
    } finally {
      if (options?.signal) {
        options.signal.removeEventListener('abort', onAbort);
      }
    }

    return result.text;
  }

  // ---------------------------------------------------------------------------
  // stream — yields GenerationChunk as tokens arrive via callback
  // ---------------------------------------------------------------------------

  async *stream(
    messages: Message[],
    options?: InferenceOptions,
  ): AsyncGenerator<GenerationChunk> {
    if (!this.ready || !this.context) {
      throw createAppError('GENERATION_FAILED', 'Model not initialized.', false);
    }
    if (options?.signal?.aborted) {
      throw createAppError('GENERATION_CANCELLED', 'Generation cancelled before start.', false);
    }

    const params = this.buildParams(messages, options);

    // Bridge llama.rn's callback-based API to an async generator using a simple queue.
    const queue: Array<{ delta: string; done: boolean }> = [];
    let notify: (() => void) | null = null;
    let completed = false;
    let streamError: unknown = null;

    const enqueue = (chunk: { delta: string; done: boolean }) => {
      queue.push(chunk);
      notify?.();
    };

    // Wire AbortSignal to our stop function
    const onAbort = async () => {
      if (this.activeStopFn) {
        await this.activeStopFn().catch(() => {});
      }
    };
    if (options?.signal) {
      options.signal.addEventListener('abort', onAbort);
    }

    this.activeStopFn = async () => {
      try {
        await this.context?.stopCompletion();
      } catch (err) {
        // Ignore errors during stop
      }
    };

    // Start completion in background. llama.rn fires the callback for each token.
    const completionPromise = this.context
      .completion(params, (data: TokenData) => {
        if (options?.signal?.aborted || completed) return;
        enqueue({ delta: data.token, done: false });
      })
      .then((_result: NativeCompletionResult) => {
        completed = true;
        enqueue({ delta: '', done: true });
        this.activeStopFn = null;
      })
      .catch((err: unknown) => {
        streamError = err;
        completed = true;
        enqueue({ delta: '', done: true });
        this.activeStopFn = null;
      });

    // Drain queue as an async generator
    try {
      while (true) {
        if (queue.length === 0 && !completed) {
          // Wait for the next token
          await new Promise<void>((resolve) => {
            notify = resolve;
          });
          notify = null;
        }

        while (queue.length > 0) {
          const chunk = queue.shift()!;
          yield chunk;
          if (chunk.done) return;
        }

        if (completed && queue.length === 0) {
          if (options?.signal?.aborted) {
            throw createAppError('GENERATION_CANCELLED', 'Generation cancelled.', false);
          }
          if (streamError) {
            throw createAppError(
              'GENERATION_FAILED',
              'Stream generation failed.',
              true,
              streamError,
            );
          }
          return;
        }
      }
    } finally {
      options?.signal?.removeEventListener('abort', onAbort);
      this.activeStopFn = null;
      // Ensure the native completion settles
      await completionPromise.catch(() => {});
    }
  }

  // ---------------------------------------------------------------------------
  // cancel
  // ---------------------------------------------------------------------------

  cancel(): void {
    if (this.activeStopFn) {
      this.activeStopFn().catch(() => {});
      this.activeStopFn = null;
    }
    // Also interrupt via context if available
    // llama.rn does not expose a synchronous interrupt on the non-parallel context,
    // but AbortSignal wired in stream() handles the stop.
  }

  // ---------------------------------------------------------------------------
  // isReady
  // ---------------------------------------------------------------------------

  isReady(): boolean {
    return this.ready && this.context !== null;
  }

  // ---------------------------------------------------------------------------
  // dispose
  // ---------------------------------------------------------------------------

  async dispose(): Promise<void> {
    this.cancel();
    if (this.context) {
      try {
        await this.context.release();
      } catch {
        // Ignore release errors during cleanup
      }
      this.context = null;
    }
    this.ready = false;
  }

  // ---------------------------------------------------------------------------
  // tokenize — for accurate context token counting
  // ---------------------------------------------------------------------------

  async tokenize(text: string): Promise<number[]> {
    if (!this.context) return [];
    try {
      const result = await this.context.tokenize(text);
      return result.tokens;
    } catch {
      return [];
    }
  }

  // ---------------------------------------------------------------------------
  // Private helpers
  // ---------------------------------------------------------------------------

  /**
   * Build the completion params object for llama.rn.
   * Uses the Samastam generation config from ModelRegistry.
   * The model uses Alpaca-like Instruction/Response format.
   */
  private buildParams(
    messages: Message[],
    options?: InferenceOptions,
  ): object {
    const cfg = samastamGenerationConfig;
    const maxTokens = options?.maxTokens ?? cfg.maxNewTokens;

    let contextBlock = `${SAMASTAM_SYSTEM_PROMPT}\n`;
    const chatTurns: Message[] = [];

    // Separate system messages (memory context) from the actual chat turns
    messages.forEach((m) => {
      if (m.role === 'system') {
        contextBlock += `\n${m.content}\n`;
      } else {
        chatTurns.push(m);
      }
    });

    let promptStr = '';
    let isFirstUser = true;

    chatTurns.forEach((m) => {
      if (m.role === 'user') {
        if (isFirstUser) {
          promptStr += `### Instruction:\n${contextBlock}\n${m.content}\n\n`;
          isFirstUser = false;
        } else {
          promptStr += `### Instruction:\n${m.content}\n\n`;
        }
      } else if (m.role === 'assistant') {
        promptStr += `### Response:\n${m.content}\n\n`;
      }
    });

    promptStr += `### Response:\n`;

    return {
      prompt: promptStr,
      n_predict: Math.min(maxTokens, cfg.maxNewTokens),
      temperature: options?.temperature ?? cfg.temperature,
      top_p: options?.topP ?? cfg.topP,
      top_k: cfg.topK,
      min_p: cfg.minP,
      repeat_penalty: cfg.repetitionPenalty,
      stop: cfg.stopTokens,
    };
  }

  /**
   * Minimal smoke test — run once after initialization to confirm
   * the model is functional before marking it as ready.
   * A failed smoke test means the downloaded file is corrupt/incompatible.
   */
  private async smokeTest(): Promise<void> {
    if (!this.context) return;
    try {
      const result = await this.context.completion({
        prompt: '### Instruction:\nHi\n\n### Response:\n',
        n_predict: 8,
        temperature: 0.1,
        stop: samastamGenerationConfig.stopTokens,
      });
      if (!result || typeof result.text !== 'string') {
        throw new Error('Smoke test returned unexpected result');
      }
    } catch (err) {
      throw createAppError(
        'MODEL_INITIALIZATION_FAILED',
        'Model smoke test failed — model may be corrupt or incompatible with this device.',
        true,
        err,
      );
    }
  }
}

export const localInferenceProvider = new SarvamInferenceProvider();
