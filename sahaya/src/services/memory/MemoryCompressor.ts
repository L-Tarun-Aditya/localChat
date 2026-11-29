// MemoryCompressor — extracts candidate memories from a conversation.
// Accepts a set of messages and returns structured memory candidates.
// The compressor is replaceable: a model-backed version would pass the
// conversation to Gemini or a lightweight classifier.

import type { Message, Memory, MemoryType } from '../../types';
import type { IMemoryClassifier } from './MemoryClassifier';
import { appConfig } from '../../config/appConfig';

export interface MemoryCandidate {
  content: string;
  type: MemoryType;
  confidence: number;
  entities: Array<{ name: string; type: string }>;
  relationships: Array<{ subject: string; predicate: string; object: string }>;
  sourceConversationId: string;
}

export class MemoryCompressor {
  constructor(private readonly classifier: IMemoryClassifier) {}

  /**
   * Extract memory candidates from a conversation.
   * Only processes user messages — the model's responses are not persisted as memories.
   * Returns candidates that pass the configured confidence threshold.
   */
  async compress(
    conversationId: string,
    messages: Message[],
  ): Promise<MemoryCandidate[]> {
    const userMessages = messages.filter((m) => m.role === 'user');
    const candidates: MemoryCandidate[] = [];

    for (const message of userMessages) {
      try {
        const result = await this.classifier.classify(message.content, []);

        if (
          result.action === 'ignore' ||
          result.confidence < appConfig.memory.createConfidenceThreshold
        ) {
          continue;
        }

        // Avoid duplicating essentially identical content
        const isDuplicate = candidates.some(
          (c) => this.similarity(c.content, message.content) > 0.85,
        );
        if (isDuplicate) continue;

        const memoryType = this.inferType(result.topic);

        candidates.push({
          content: result.suggestedContent ?? message.content,
          type: memoryType,
          confidence: result.confidence,
          entities: result.entities ?? [],
          relationships: result.relationships ?? [],
          sourceConversationId: conversationId,
        });
      } catch {
        // Per message errors should not break the entire compression
        continue;
      }
    }

    return candidates;
  }

  private inferType(topic: string): MemoryType {
    switch (topic) {
      case 'language_preference':
      case 'preference':
        return 'preference';
      case 'academic_goal':
      case 'personal_goal':
        return 'goal';
      case 'technology_preference':
        return 'skill';
      case 'personal_fact':
        return 'fact';
      default:
        return 'other';
    }
  }

  /**
   * Very rough string similarity check (character overlap).
   * Good enough for deduplication during compression.
   */
  private similarity(a: string, b: string): number {
    const shorter = a.length < b.length ? a : b;
    const longer = a.length < b.length ? b : a;
    if (longer.length === 0) return 1.0;
    const matches = shorter.split('').filter((c, i) => longer[i] === c).length;
    return matches / longer.length;
  }
}
