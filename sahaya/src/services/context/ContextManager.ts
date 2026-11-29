// ContextManager — tracks token usage and triggers compression when needed.
// Uses the local inference provider's tokenize() for accurate counts when available,
// falls back to the character approximation from appConfig.

import type { Message, ContextState } from '../../types';
import { appConfig } from '../../config/appConfig';

export class ContextManager {
  private approximateTokenCount = 0;

  /**
   * Rebuild the token count from a full message list.
   * Call this after loading a conversation.
   */
  async rebuildCount(
    messages: Message[],
    tokenizeFn?: (text: string) => Promise<number[]>,
  ): Promise<ContextState> {
    const text = messages.map((m) => m.content).join(' ');
    this.approximateTokenCount = await this.countTokens(text, tokenizeFn);
    return this.getState();
  }

  /**
   * Add the token count of a single message to the running total.
   */
  async addMessage(
    message: Message,
    tokenizeFn?: (text: string) => Promise<number[]>,
  ): Promise<ContextState> {
    const tokens = await this.countTokens(message.content, tokenizeFn);
    this.approximateTokenCount += tokens;
    return this.getState();
  }

  /**
   * Reset the token count (e.g. after compression).
   */
  reset(newCount = 0): ContextState {
    this.approximateTokenCount = newCount;
    return this.getState();
  }

  getState(): ContextState {
    const capacity = appConfig.context.maxTokenCapacity;
    const threshold = Math.floor(
      capacity * appConfig.context.compressionThresholdFraction,
    );

    return {
      approximateTokenCount: this.approximateTokenCount,
      configuredCapacity: capacity,
      compressionThreshold: threshold,
      compressionRecommended: this.approximateTokenCount >= threshold,
    };
  }

  /**
   * Count tokens in a string.
   * Uses the runtime tokenizer if provided, otherwise uses the
   * character approximation documented in appConfig.
   */
  private async countTokens(
    text: string,
    tokenizeFn?: (text: string) => Promise<number[]>,
  ): Promise<number> {
    if (tokenizeFn) {
      try {
        const tokens = await tokenizeFn(text);
        return tokens.length;
      } catch {
        // Fall through to approximation
      }
    }
    return Math.ceil(text.length / appConfig.context.charsPerTokenApproximation);
  }
}

export const contextManager = new ContextManager();
