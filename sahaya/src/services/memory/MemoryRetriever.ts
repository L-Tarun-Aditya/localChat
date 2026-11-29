// MemoryRetriever — retrieves relevant memories for a given user message.
// Pipeline: message → classifier/router → entities → repository → ranked results → compact context

import type { Memory } from '../../types';
import type { IMemoryRepository } from '../../repositories/MemoryRepository';
import type { IMemoryClassifier } from './MemoryClassifier';
import { appConfig } from '../../config/appConfig';

export interface RetrievalResult {
  memories: Memory[];
  /** Compact memory context block ready to inject into the prompt */
  contextBlock: string;
}

export class MemoryRetriever {
  constructor(
    private readonly repository: IMemoryRepository,
    private readonly classifier: IMemoryClassifier,
  ) {}

  /**
   * Retrieve memories relevant to the current user message.
   * Returns at most appConfig.memory.maxRetrievedMemories memories
   * and a compact context block for prompt injection.
   */
  async retrieve(userMessage: string): Promise<RetrievalResult> {
    // Step 1: classify to extract entities/topics
    const classification = await this.classifier.classify(userMessage, []);

    let memories: Memory[] = [];

    if (classification.entities && classification.entities.length > 0) {
      // Step 2: find by entity names
      const entityNames = classification.entities.map((e) => e.name);
      memories = await this.repository.findRelatedMemories(
        entityNames,
        appConfig.memory.maxRetrievedMemories,
      );
    }

    // Step 3: fallback to keyword search if entity search returned nothing
    if (memories.length === 0 && userMessage.length > 10) {
      const keywords = this.extractKeywords(userMessage);
      for (const keyword of keywords) {
        if (memories.length >= appConfig.memory.maxRetrievedMemories) break;
        const found = await this.repository.searchMemories(
          keyword,
          appConfig.memory.maxRetrievedMemories,
        );
        for (const m of found) {
          if (!memories.find((existing) => existing.id === m.id)) {
            memories.push(m);
          }
        }
      }
    }

    // Step 4: rank by recency and confidence
    memories = this.rank(memories).slice(0, appConfig.memory.maxRetrievedMemories);

    // Step 5: mark used
    await Promise.allSettled(memories.map((m) => this.repository.markUsed(m.id)));

    // Step 6: build compact context block
    const contextBlock = this.buildContextBlock(memories);

    return { memories, contextBlock };
  }

  /**
   * Build a compact memory context block suitable for injecting into the system prompt.
   * Stays within appConfig.memory.maxMemoryContextChars.
   */
  private buildContextBlock(memories: Memory[]): string {
    if (memories.length === 0) return '';

    const lines = memories.map((m) => `- ${m.content}`);
    let block = 'Relevant remembered information:\n' + lines.join('\n');

    // Truncate if over the configured limit
    if (block.length > appConfig.memory.maxMemoryContextChars) {
      block = block.slice(0, appConfig.memory.maxMemoryContextChars - 3) + '...';
    }

    return block;
  }

  /** Rank memories: active > higher confidence > more recently used */
  private rank(memories: Memory[]): Memory[] {
    return memories.slice().sort((a, b) => {
      // Active memories first
      if (a.status === 'active' && b.status !== 'active') return -1;
      if (b.status === 'active' && a.status !== 'active') return 1;
      // Higher confidence first
      const confDiff = b.confidence - a.confidence;
      if (Math.abs(confDiff) > 0.1) return confDiff;
      // More recently used first
      return b.lastUsedAt - a.lastUsedAt;
    });
  }

  /** Extract simple keywords from a message for fallback search */
  private extractKeywords(message: string): string[] {
    return message
      .replace(/[^a-zA-Z0-9\u0C80-\u0CFF\s]/g, '') // keep Kannada unicode range
      .split(/\s+/)
      .filter((w) => w.length > 4)
      .slice(0, 5);
  }
}
