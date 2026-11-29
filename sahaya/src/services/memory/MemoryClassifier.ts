// MemoryClassifier — decides what to do with a user message from a memory perspective.
// The interface is designed to be swappable (LLM-backed, rule-based, etc).
// The deterministic implementation is used until a model-backed classifier is integrated.

import type { MemoryClassifierResult, MemoryEntity, MemoryRelationship } from '../../types';
import { appConfig } from '../../config/appConfig';

export interface IMemoryClassifier {
  classify(
    userMessage: string,
    existingMemoryIds: string[],
  ): Promise<MemoryClassifierResult>;
}

// ---------------------------------------------------------------------------
// Deterministic implementation
// Identifies memory-worthy signals using keyword/pattern matching.
// This produces structured output without depending on the main LLM.
// ---------------------------------------------------------------------------

const PREFERENCE_PATTERNS = [
  /\bi (like|love|prefer|enjoy|use|always use)\b/i,
  /\bmy favourite\b/i,
  /\bi (don't|do not) like\b/i,
  /\bi (usually|typically|always|never)\b/i,
  /\bplease (always|never)\b/i,
];

const FACT_PATTERNS = [
  /\bi (am|work|live|study|am learning|am preparing)\b/i,
  /\bmy name is\b/i,
  /\bi (have|own|use)\b/i,
  /\bi (am) (a|an)\b/i,
];

const GOAL_PATTERNS = [
  /\bi want to\b/i,
  /\bi am (trying|planning|going) to\b/i,
  /\bmy goal\b/i,
  /\bi (need|must)\b/i,
  /\bi (want|need) (you|to)\b/i,
];

const IGNORE_PATTERNS = [
  /^(hi|hello|hey|ok|okay|yes|no|thanks|thank you|bye|goodbye)\.?$/i,
  /^\?+$/,
  /^.{1,10}$/,  // Very short messages unlikely to contain memory content
];

// Simple entity extraction — finds capitalized words and known keywords
const LANGUAGE_KEYWORDS = ['kannada', 'english', 'hindi', 'tamil', 'telugu'];
const EXAM_KEYWORDS = ['kas', 'upsc', 'ias', 'neet', 'jee', 'gate', 'cat', 'gmat', 'gre'];
const TECH_KEYWORDS = ['python', 'java', 'javascript', 'typescript', 'react', 'node', 'dsa', 'leetcode'];

function extractEntities(text: string): MemoryEntity[] {
  const entities: MemoryEntity[] = [];
  const lower = text.toLowerCase();

  // Detect languages
  for (const lang of LANGUAGE_KEYWORDS) {
    if (lower.includes(lang)) {
      entities.push({ name: lang, type: 'language' });
    }
  }

  // Detect exams / goals
  for (const exam of EXAM_KEYWORDS) {
    if (lower.includes(exam)) {
      entities.push({ name: exam.toUpperCase(), type: 'exam' });
    }
  }

  // Detect tech topics
  for (const tech of TECH_KEYWORDS) {
    if (lower.includes(tech)) {
      entities.push({ name: tech, type: 'technology' });
    }
  }

  // Extract capitalized proper nouns (crude NER)
  const capitalWords = text.match(/\b[A-Z][a-z]{2,}\b/g) ?? [];
  for (const word of capitalWords) {
    if (!entities.find((e) => e.name.toLowerCase() === word.toLowerCase())) {
      entities.push({ name: word, type: 'entity' });
    }
  }

  return entities;
}

function extractRelationships(
  text: string,
  entities: MemoryEntity[],
): MemoryRelationship[] {
  const relationships: MemoryRelationship[] = [];
  const lower = text.toLowerCase();

  // "I use Python for DSA" → user → uses → Python
  const useMatch = lower.match(/i (?:use|prefer|like) (\w+)/i);
  if (useMatch) {
    relationships.push({
      subject: 'user',
      predicate: 'uses',
      object: useMatch[1],
    });
  }

  // "I am preparing for KAS" → user → preparing_for → KAS
  const prepMatch = lower.match(/(?:preparing|studying) for (\w+)/i);
  if (prepMatch) {
    relationships.push({
      subject: 'user',
      predicate: 'preparing_for',
      object: prepMatch[1].toUpperCase(),
    });
  }

  // "I am a [role]" → user → is_a → role
  const roleMatch = lower.match(/i am (?:a |an )?(\w+)/i);
  if (roleMatch) {
    relationships.push({
      subject: 'user',
      predicate: 'is_a',
      object: roleMatch[1],
    });
  }

  return relationships;
}

function classifyTopic(text: string): string {
  const lower = text.toLowerCase();
  if (LANGUAGE_KEYWORDS.some((l) => lower.includes(l))) return 'language_preference';
  if (EXAM_KEYWORDS.some((e) => lower.includes(e))) return 'academic_goal';
  if (TECH_KEYWORDS.some((t) => lower.includes(t))) return 'technology_preference';
  if (GOAL_PATTERNS.some((p) => p.test(text))) return 'personal_goal';
  if (PREFERENCE_PATTERNS.some((p) => p.test(text))) return 'preference';
  if (FACT_PATTERNS.some((p) => p.test(text))) return 'personal_fact';
  return 'general';
}

export class DeterministicMemoryClassifier implements IMemoryClassifier {
  async classify(
    userMessage: string,
    existingMemoryIds: string[],
  ): Promise<MemoryClassifierResult> {
    const text = userMessage.trim();

    // --- Ignore check ---
    const shouldIgnore = IGNORE_PATTERNS.some((p) => p.test(text));
    if (shouldIgnore) {
      return {
        action: 'ignore',
        topic: 'none',
        relatedMemoryIds: [],
        confidence: 0.95,
        retention: false,
      };
    }

    const entities = extractEntities(text);
    const relationships = extractRelationships(text, entities);
    const topic = classifyTopic(text);

    // Determine if this message has memory-worthy content
    const hasMemorySignal =
      PREFERENCE_PATTERNS.some((p) => p.test(text)) ||
      FACT_PATTERNS.some((p) => p.test(text)) ||
      GOAL_PATTERNS.some((p) => p.test(text)) ||
      entities.length > 0;

    if (!hasMemorySignal) {
      return {
        action: 'ignore',
        topic,
        relatedMemoryIds: [],
        confidence: 0.70,
        retention: false,
      };
    }

    // Confidence based on signal strength
    const confidence = entities.length >= 2 ? 0.80 : relationships.length > 0 ? 0.72 : 0.65;

    // Determine action
    // In the deterministic implementation, we always 'create' since we don't
    // have a semantic similarity check. The full LLM-backed classifier would
    // determine 'update' by finding similar existing memories.
    const action =
      confidence >= appConfig.memory.createConfidenceThreshold ? 'create' : 'ignore';

    return {
      action,
      topic,
      relatedMemoryIds: [],
      confidence,
      retention: true,
      suggestedContent: text,
      entities,
      relationships,
    };
  }
}

export const memoryClassifier: IMemoryClassifier = new DeterministicMemoryClassifier();
