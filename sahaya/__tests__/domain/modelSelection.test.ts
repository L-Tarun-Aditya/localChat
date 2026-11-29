// Tests: ModelRecommendationService
import { ModelRecommendationService } from '../../src/services/models/ModelRecommendationService';
import type { DeviceCapabilities } from '../../src/types';
import type { GgufModelDefinition } from '../../src/types/models';

const service = new ModelRecommendationService();

const baseModel: GgufModelDefinition = {
  id: 'test-model',
  version: '1.0.0',
  displayName: 'Test Model',
  family: 'gemma',
  format: 'gguf',
  quantization: 'Q4_0',
  parameterCount: 270_000_000,
  fileName: 'test.gguf',
  downloadUrl: 'https://example.com/test.gguf',
  fileSize: 250_000_000,
  requiredStorage: 300_000_000,
  minimumMemory: 2_000_000_000,
  minimumDeviceRequirements: {
    minimumRamBytes: 2_000_000_000,
    minimumStorageBytes: 400_000_000,
    preferredArchitectures: ['arm64'],
  },
  runtimeIdentifier: 'llama-cpp-gguf',
  checksum: 'sha256-test',
  languageSupport: ['kn', 'en'],
  isRecommended: true,
  contextLength: 4096,
  generationConfig: {
    promptFormat: 'gguf-template',
    systemPromptMode: 'system-role',
    contextSize: 1024,
    temperature: 0.7,
    topP: 0.8,
    topK: 20,
    maxNewTokens: 256,
    repetitionPenalty: 1.1,
    minP: 0,
    stopTokens: ['<end_of_turn>'],
  },
  systemPrompt: 'Be helpful.',
};

const compatibleDevice: DeviceCapabilities = {
  totalMemoryBytes: 6_000_000_000,
  availableStorageBytes: 5_000_000_000,
  totalStorageBytes: 64_000_000_000,
  cpuArchitecture: 'arm64',
  deviceModel: 'Pixel 7',
  os: 'android',
  osVersion: '13',
  hasAccelerator: null,
};

describe('ModelRecommendationService', () => {
  test('recommends model for compatible device', () => {
    const result = service.recommend(compatibleDevice, [baseModel]);
    expect(result).not.toBeNull();
    expect(result!.compatibilityLevel).toBe('recommended');
    expect(result!.model.id).toBe('test-model');
  });

  test('returns incompatible for insufficient RAM', () => {
    const lowRam: DeviceCapabilities = {
      ...compatibleDevice,
      totalMemoryBytes: 1_000_000_000, // 1 GB — below 2 GB min
    };
    const result = service.evaluate(lowRam, baseModel);
    expect(result.compatibilityLevel).toBe('incompatible');
    expect(result.warnings.length).toBeGreaterThan(0);
    expect(result.warnings[0]).toMatch(/RAM/i);
  });

  test('returns incompatible for insufficient storage', () => {
    const lowStorage: DeviceCapabilities = {
      ...compatibleDevice,
      availableStorageBytes: 100_000_000, // 100 MB — below 400 MB min
    };
    const result = service.evaluate(lowStorage, baseModel);
    expect(result.compatibilityLevel).toBe('incompatible');
    expect(result.warnings.some((w) => w.toLowerCase().includes('storage'))).toBe(true);
  });

  test('returns null when no models provided', () => {
    const result = service.recommend(compatibleDevice, []);
    expect(result).toBeNull();
  });

  test('warns about non-preferred architecture', () => {
    const x86Device: DeviceCapabilities = {
      ...compatibleDevice,
      cpuArchitecture: 'x86_64',
    };
    const result = service.evaluate(x86Device, baseModel);
    expect(result.warnings.some((w) => w.includes('x86_64'))).toBe(true);
  });

  test('handles unknown RAM gracefully', () => {
    const unknownRam: DeviceCapabilities = {
      ...compatibleDevice,
      totalMemoryBytes: null,
    };
    const result = service.evaluate(unknownRam, baseModel);
    // Should not be incompatible just because RAM is unknown
    expect(result.compatibilityLevel).not.toBe('incompatible');
    expect(result.warnings.some((w) => w.includes('RAM information'))).toBe(true);
  });

  test('selects recommended model over non-recommended with equal compatibility', () => {
    const nonRec: GgufModelDefinition = { ...baseModel, id: 'non-rec', isRecommended: false };
    const rec: GgufModelDefinition = { ...baseModel, id: 'rec', isRecommended: true };
    const result = service.recommend(compatibleDevice, [nonRec, rec]);
    expect(result!.model.id).toBe('rec');
  });
});
