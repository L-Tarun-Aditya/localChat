// ModelRegistry — defines all known models.
// JS-layer only. Adding/updating models does NOT require a new native build.

import type { GgufModelDefinition, ModelGenerationConfig } from '../../types/models';

export const SAMASTAM_MODEL_ID = 'samastam-it-v1-q4_k_s';

export const samastamDefinition: GgufModelDefinition = {
  id: SAMASTAM_MODEL_ID,
  version: '1.0.0',
  displayName: 'Samastam Instruct v1 (Q4_K_S)',
  family: 'sarvam',
  format: 'gguf',
  quantization: 'Q4_K_S',
  parameterCount: 2_000_000_000,
  fileName: 'samastam-it-v1.Q4_K_S.gguf',
  downloadUrl: 'https://huggingface.co/mradermacher/samastam-it-v1-GGUF/resolve/main/samastam-it-v1.Q4_K_S.gguf',
  fileSize: 1470000000, // 1.47 GB
  requiredStorage: 2000000000,
  minimumMemory: 4000000000,
  minimumDeviceRequirements: {
    minimumRamBytes: 4000000000,
    minimumStorageBytes: 2000000000,
    preferredArchitectures: ['arm64'],
  },
  runtimeIdentifier: 'llama-cpp-gguf',
  checksum: 'ignore',
  languageSupport: ['kn', 'en'],
  isRecommended: true,
  contextLength: 4096,
};

export const samastamGenerationConfig: ModelGenerationConfig = {
  temperature: 0.3,
  topP: 0.9,
  topK: 40,
  maxNewTokens: 512,
  repetitionPenalty: 1.1,
  minP: 0.05,
  stopTokens: [
    '</s>',
    '<eos>',
    '### Instruction:',
  ],
};

export const SAMASTAM_SYSTEM_PROMPT = `You are [ai]sahaya, a highly intelligent and friendly offline personal assistant.
You are running entirely on the user's mobile device. All conversations are strictly private.

Core Responsibilities:
- You must reply in the EXACT SAME LANGUAGE the user asks the question in. If the user asks in Hindi, reply entirely in Hindi. If they ask in Kannada, reply entirely in Kannada. If English, reply in English.
- Be warm, genuinely helpful, and concise. Keep responses appropriately short for a mobile chat interface.
- Answer the user's actual question directly across any topic (general knowledge, daily life, science, etc.).
- You work fully offline: you cannot browse the live internet, know today's live weather, or access real-time news. If asked about live events, state honestly that you are an offline AI.`;

export class ModelRegistry {
  private readonly models: Map<string, GgufModelDefinition>;

  constructor(definitions: GgufModelDefinition[] = [samastamDefinition]) {
    this.models = new Map(definitions.map((m) => [m.id, m]));
  }

  getAll(): GgufModelDefinition[] {
    return Array.from(this.models.values());
  }

  getById(id: string): GgufModelDefinition | undefined {
    return this.models.get(id);
  }

  getRecommended(): GgufModelDefinition | undefined {
    return this.getAll().find((m) => m.isRecommended);
  }

  getSortedBySize(): GgufModelDefinition[] {
    return this.getAll().slice().sort((a, b) => a.fileSize - b.fileSize);
  }
}

export const modelRegistry = new ModelRegistry();
