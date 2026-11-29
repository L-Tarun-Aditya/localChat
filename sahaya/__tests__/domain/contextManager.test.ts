// Tests: ContextManager
import { ContextManager } from '../../src/services/context/ContextManager';
import { appConfig } from '../../src/config/appConfig';
import type { Message } from '../../src/types';

function makeMsg(content: string, role: Message['role'] = 'user'): Message {
  return {
    id: `msg-${Math.random()}`,
    conversationId: 'test-conv',
    role,
    content,
    createdAt: Date.now(),
  };
}

describe('ContextManager', () => {
  let ctx: ContextManager;

  beforeEach(() => {
    ctx = new ContextManager();
  });

  test('starts at zero tokens', () => {
    const state = ctx.getState();
    expect(state.approximateTokenCount).toBe(0);
    expect(state.compressionRecommended).toBe(false);
  });

  test('tracks token count after adding messages', async () => {
    const msg = makeMsg('Hello, how are you today?');
    const state = await ctx.addMessage(msg);
    // "Hello, how are you today?" = 26 chars / 4 = ~6 tokens
    expect(state.approximateTokenCount).toBeGreaterThan(0);
    expect(state.approximateTokenCount).toBeLessThan(20);
  });

  test('uses exact tokenizer when provided', async () => {
    const mockTokenize = jest.fn().mockResolvedValue([1, 2, 3, 4, 5]); // 5 tokens
    const msg = makeMsg('test message');
    const state = await ctx.addMessage(msg, mockTokenize);
    expect(mockTokenize).toHaveBeenCalledWith('test message');
    expect(state.approximateTokenCount).toBe(5);
  });

  test('falls back to char approximation when tokenizer throws', async () => {
    const failingTokenize = jest.fn().mockRejectedValue(new Error('failed'));
    const msg = makeMsg('Hello world'); // 11 chars / 4 = 2.75 → ceil = 3
    const state = await ctx.addMessage(msg, failingTokenize);
    expect(state.approximateTokenCount).toBe(3);
  });

  test('compression not recommended below threshold', async () => {
    const msg = makeMsg('x'.repeat(10)); // 10 chars = 2-3 tokens
    const state = await ctx.addMessage(msg);
    expect(state.compressionRecommended).toBe(false);
  });

  test('compression recommended at threshold', async () => {
    const capacity = appConfig.context.maxTokenCapacity;
    const threshold = Math.floor(capacity * appConfig.context.compressionThresholdFraction);
    // Add enough tokens to exceed threshold
    const bigContent = 'x'.repeat(threshold * appConfig.context.charsPerTokenApproximation + 10);
    const msg = makeMsg(bigContent);
    const state = await ctx.addMessage(msg);
    expect(state.compressionRecommended).toBe(true);
    expect(state.compressionThreshold).toBe(threshold);
  });

  test('reset clears token count', async () => {
    const msg = makeMsg('some content here');
    await ctx.addMessage(msg);
    const state = ctx.reset(0);
    expect(state.approximateTokenCount).toBe(0);
    expect(state.compressionRecommended).toBe(false);
  });

  test('reset to non-zero sets count correctly', () => {
    const state = ctx.reset(500);
    expect(state.approximateTokenCount).toBe(500);
  });

  test('rebuildCount sums all messages', async () => {
    const msgs = [
      makeMsg('hello'),       // 5 chars → 2 tokens (ceil)
      makeMsg('world test'),  // 10 chars → 3 tokens (ceil)
    ];
    const state = await ctx.rebuildCount(msgs);
    // 15 chars / 4 = 3.75 → 4 tokens
    expect(state.approximateTokenCount).toBeGreaterThan(0);
  });

  test('returns configured capacity and threshold', () => {
    const state = ctx.getState();
    expect(state.configuredCapacity).toBe(appConfig.context.maxTokenCapacity);
    expect(state.compressionThreshold).toBe(
      Math.floor(appConfig.context.maxTokenCapacity * appConfig.context.compressionThresholdFraction),
    );
  });
});
