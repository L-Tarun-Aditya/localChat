// Tests: DeterministicMemoryClassifier
import { DeterministicMemoryClassifier } from '../../src/services/memory/MemoryClassifier';

const classifier = new DeterministicMemoryClassifier();

describe('DeterministicMemoryClassifier', () => {
  test('ignores very short/greeting messages', async () => {
    const result = await classifier.classify('hi', []);
    expect(result.action).toBe('ignore');
  });

  test('ignores single-word greetings', async () => {
    const result = await classifier.classify('Hello', []);
    expect(result.action).toBe('ignore');
  });

  test('ignores "yes" and "no" responses', async () => {
    const r1 = await classifier.classify('yes', []);
    const r2 = await classifier.classify('no', []);
    expect(r1.action).toBe('ignore');
    expect(r2.action).toBe('ignore');
  });

  test('creates memory for language preference', async () => {
    const result = await classifier.classify('I prefer to speak in Kannada', []);
    expect(result.action).toBe('create');
    expect(result.topic).toBe('language_preference');
    expect(result.confidence).toBeGreaterThan(0.6);
    expect(result.entities?.some((e) => e.name === 'kannada')).toBe(true);
  });

  test('creates memory for exam preparation', async () => {
    const result = await classifier.classify('I am preparing for KAS', []);
    expect(result.action).toBe('create');
    expect(result.topic).toBe('academic_goal');
    expect(result.entities?.some((e) => e.name === 'KAS')).toBe(true);
  });

  test('creates memory for tech preference', async () => {
    const result = await classifier.classify('I use Python for DSA problems', []);
    expect(result.action).toBe('create');
    expect(result.entities?.some((e) => e.name === 'python')).toBe(true);
  });

  test('extracts relationships from use statements', async () => {
    const result = await classifier.classify('I use Python for my projects', []);
    expect(result.relationships?.some((r) => r.predicate === 'uses' && r.object === 'python')).toBe(true);
  });

  test('returns retention true for memory-worthy content', async () => {
    const result = await classifier.classify('I am preparing for KAS exam this year', []);
    expect(result.retention).toBe(true);
  });

  test('returns retention false for ignored messages', async () => {
    const result = await classifier.classify('ok', []);
    expect(result.retention).toBe(false);
  });

  test('has confidence field as number between 0 and 1', async () => {
    const result = await classifier.classify('I love filter coffee every morning', []);
    expect(typeof result.confidence).toBe('number');
    expect(result.confidence).toBeGreaterThanOrEqual(0);
    expect(result.confidence).toBeLessThanOrEqual(1);
  });

  test('classifies goal pattern', async () => {
    const result = await classifier.classify('I want to become an IAS officer', []);
    expect(result.action).toBe('create');
  });

  test('handles very long messages without crashing', async () => {
    const longMsg = 'I am a software engineer who works with '.repeat(50);
    const result = await classifier.classify(longMsg, []);
    expect(['create', 'ignore', 'update']).toContain(result.action);
  });
});
