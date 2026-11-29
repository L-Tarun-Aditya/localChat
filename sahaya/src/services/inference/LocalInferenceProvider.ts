// LocalInferenceProvider — interface contract.
// The chat UI and all domain services import this interface only.
// The concrete llama.cpp implementation is in LlamaCppInferenceProvider.ts.

import type { Message, InferenceOptions, GenerationChunk } from '../../types';
import type { GgufModelDefinition } from '../../types/models';

export interface LocalInferenceProvider {
  initialize(modelPath: string, definition?: GgufModelDefinition): Promise<void>;
  generate(messages: Message[], options?: InferenceOptions): Promise<string>;
  stream(messages: Message[], options?: InferenceOptions): AsyncGenerator<GenerationChunk>;
  cancel(): void;
  isReady(): boolean;
  dispose(): Promise<void>;
}

// ---------------------------------------------------------------------------
// Stub — for unit tests that don't need a real model
// ---------------------------------------------------------------------------

export class StubLocalInferenceProvider implements LocalInferenceProvider {
  private ready = false;
  private cancelled = false;

  async initialize(_modelPath: string, _definition?: GgufModelDefinition): Promise<void> {
    await new Promise((r) => setTimeout(r, 50));
    this.ready = true;
  }

  async generate(messages: Message[], options?: InferenceOptions): Promise<string> {
    if (!this.ready) throw new Error('Model not initialized');
    if (options?.signal?.aborted) throw new Error('Generation cancelled');
    const lastUser = [...messages].reverse().find((m) => m.role === 'user');
    await new Promise((r) => setTimeout(r, 50));
    return `[Stub] ${lastUser?.content?.slice(0, 40) ?? ''}`;
  }

  async *stream(
    messages: Message[],
    options?: InferenceOptions,
  ): AsyncGenerator<GenerationChunk> {
    const text = await this.generate(messages, options);
    const words = text.split(' ');
    this.cancelled = false;
    for (let i = 0; i < words.length; i++) {
      if (options?.signal?.aborted || this.cancelled) {
        yield { delta: '', done: true };
        return;
      }
      yield { delta: (i === 0 ? '' : ' ') + words[i], done: i === words.length - 1 };
    }
  }

  cancel(): void {
    this.cancelled = true;
  }

  isReady(): boolean {
    return this.ready;
  }

  async dispose(): Promise<void> {
    this.ready = false;
    this.cancelled = false;
  }
}
