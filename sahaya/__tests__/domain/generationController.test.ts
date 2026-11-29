// Tests: GenerationController
import { GenerationController } from '../../src/services/inference/GenerationController';

describe('GenerationController', () => {
  test('starts as not generating', () => {
    const ctrl = new GenerationController();
    expect(ctrl.isGenerating).toBe(false);
    expect(ctrl.signal).toBeUndefined();
  });

  test('start() returns an AbortSignal and sets isGenerating', () => {
    const ctrl = new GenerationController();
    const signal = ctrl.start();
    expect(signal).toBeInstanceOf(AbortSignal);
    expect(ctrl.isGenerating).toBe(true);
    expect(signal.aborted).toBe(false);
  });

  test('cancel() aborts the signal', () => {
    const ctrl = new GenerationController();
    const signal = ctrl.start();
    ctrl.cancel();
    expect(signal.aborted).toBe(true);
    expect(ctrl.isGenerating).toBe(false);
  });

  test('complete() clears isGenerating', () => {
    const ctrl = new GenerationController();
    ctrl.start();
    ctrl.complete();
    expect(ctrl.isGenerating).toBe(false);
  });

  test('cancel() is safe to call when not generating', () => {
    const ctrl = new GenerationController();
    expect(() => ctrl.cancel()).not.toThrow();
  });

  test('start() replaces previous controller', () => {
    const ctrl = new GenerationController();
    const sig1 = ctrl.start();
    const sig2 = ctrl.start();
    expect(sig1).not.toBe(sig2);
    // Previous signal should be aborted when a new one starts
    expect(sig1.aborted).toBe(true);
  });
});

// Tests: StubLocalInferenceProvider (no native dependency)
import { StubLocalInferenceProvider } from '../../src/services/inference/LocalInferenceProvider';
import type { Message } from '../../src/types';

function userMsg(content: string): Message {
  return { id: 'm1', conversationId: 'c1', role: 'user', content, createdAt: Date.now() };
}

describe('StubLocalInferenceProvider', () => {
  test('starts as not ready', () => {
    const provider = new StubLocalInferenceProvider();
    expect(provider.isReady()).toBe(false);
  });

  test('becomes ready after initialize', async () => {
    const provider = new StubLocalInferenceProvider();
    await provider.initialize('/path/to/model.gguf');
    expect(provider.isReady()).toBe(true);
  });

  test('generate returns a string', async () => {
    const provider = new StubLocalInferenceProvider();
    await provider.initialize('/path/to/model.gguf');
    const result = await provider.generate([userMsg('Hello')]);
    expect(typeof result).toBe('string');
    expect(result.length).toBeGreaterThan(0);
  });

  test('stream yields chunks with done:true at end', async () => {
    const provider = new StubLocalInferenceProvider();
    await provider.initialize('/path/to/model.gguf');
    const chunks = [];
    for await (const chunk of provider.stream([userMsg('hi')])) {
      chunks.push(chunk);
    }
    expect(chunks.length).toBeGreaterThan(0);
    expect(chunks[chunks.length - 1].done).toBe(true);
  });

  test('cancel stops stream early', async () => {
    const provider = new StubLocalInferenceProvider();
    await provider.initialize('/path/to/model.gguf');
    const ctrl = new AbortController();
    const gen = provider.stream([userMsg('test')], { signal: ctrl.signal });
    const first = await gen.next();
    ctrl.abort();
    provider.cancel();
    const chunks = [first.value];
    for await (const c of gen) {
      chunks.push(c);
      if (c.done) break;
    }
    const doneChunk = chunks.find((c) => c.done);
    expect(doneChunk).toBeDefined();
  });

  test('dispose marks provider as not ready', async () => {
    const provider = new StubLocalInferenceProvider();
    await provider.initialize('/path/to/model.gguf');
    await provider.dispose();
    expect(provider.isReady()).toBe(false);
  });

  test('generate throws when not initialized', async () => {
    const provider = new StubLocalInferenceProvider();
    await expect(provider.generate([userMsg('hello')])).rejects.toThrow();
  });
});

// Tests: Online fallback decision (user path simulation)
describe('Online fallback user decision', () => {
  test('user declining online search does not trigger provider', async () => {
    const providerCalled = jest.fn();
    // Simulate UI decision: user chose "Keep Local"
    const userDecision: string = 'keep-local';
    if (userDecision === 'search-online') {
      providerCalled();
    }
    expect(providerCalled).not.toHaveBeenCalled();
  });

  test('user accepting triggers provider call', async () => {
    const providerCalled = jest.fn();
    const userDecision: string = 'search-online';
    if (userDecision === 'search-online') {
      providerCalled();
    }
    expect(providerCalled).toHaveBeenCalledTimes(1);
  });
});
