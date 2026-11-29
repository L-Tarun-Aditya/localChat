// Model catalog. Add model artifacts and their inference profile here; downloads
// and activation use the same registry without adding model-specific UI code.

import type { GgufModelDefinition, ModelGenerationConfig } from '../../types/models';

export const SAMASTAM_MODEL_ID = 'samastam-it-v1-q4_k_s';
export const GEMMA_3_1B_MODEL_ID = 'gemma-3-1b-it-q4_k_m';
export const QWEN3_1_7B_MODEL_ID = 'qwen3-1.7b-q4_k_m';

export const SAMASTAM_SYSTEM_PROMPT = `You are [ai]sahaya, a highly intelligent and friendly offline personal assistant.
You are running entirely on the user's mobile device. All conversations are strictly private.

Core Responsibilities:
- You must reply in the EXACT SAME LANGUAGE the user asks the question in. If the user asks in Kannada, reply entirely in Kannada. If English, reply in English.
- Be warm, helpful, and concise. Keep responses appropriately short for a mobile chat interface.
- Answer simple everyday questions directly.
- You work fully offline: you cannot browse the live internet, know today's live weather, or access real-time news. If asked about live events, state honestly that you are an offline AI.`;

const defaultSystemPrompt = SAMASTAM_SYSTEM_PROMPT;

export const samastamGenerationConfig: ModelGenerationConfig = {
  promptFormat: 'alpaca',
  systemPromptMode: 'prepend-to-user',
  contextSize: 1024,
  temperature: 0.3,
  topP: 0.9,
  topK: 40,
  maxNewTokens: 512,
  repetitionPenalty: 1.1,
  minP: 0.05,
  stopTokens: ['</s>', '<eos>', '### Instruction:'],
};

const gemmaGenerationConfig: ModelGenerationConfig = {
  promptFormat: 'gguf-template',
  // Gemma's chat template handles system instructions by incorporating them
  // into the first user turn.
  systemPromptMode: 'prepend-to-user',
  contextSize: 1024,
  temperature: 0.7,
  topP: 0.95,
  topK: 64,
  maxNewTokens: 512,
  repetitionPenalty: 1.1,
  minP: 0,
  stopTokens: ['<end_of_turn>', '<eos>'],
};

const qwenGenerationConfig: ModelGenerationConfig = {
  promptFormat: 'gguf-template',
  systemPromptMode: 'system-role',
  contextSize: 1024,
  temperature: 0.7,
  topP: 0.8,
  topK: 20,
  maxNewTokens: 512,
  repetitionPenalty: 1.1,
  minP: 0,
  presencePenalty: 1.5,
  chatTemplateKwargs: { enable_thinking: false },
  stopTokens: ['<|im_end|>', '<|endoftext|>'],
};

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
  fileSize: 1_470_000_000,
  requiredStorage: 2_000_000_000,
  minimumMemory: 4_000_000_000,
  minimumDeviceRequirements: {
    minimumRamBytes: 4_000_000_000,
    minimumStorageBytes: 2_000_000_000,
    preferredArchitectures: ['arm64'],
  },
  runtimeIdentifier: 'llama-cpp-gguf',
  checksum: 'ignore',
  languageSupport: ['kn', 'en'],
  isRecommended: true,
  contextLength: 4096,
  generationConfig: samastamGenerationConfig,
  systemPrompt: defaultSystemPrompt,
};

export const gemma1bDefinition: GgufModelDefinition = {
  id: GEMMA_3_1B_MODEL_ID,
  version: '1.0.0',
  displayName: 'Gemma 3 1B IT (Q4_K_M)',
  family: 'gemma',
  format: 'gguf',
  quantization: 'Q4_K_M',
  parameterCount: 1_000_000_000,
  fileName: 'gemma-3-1b-it-Q4_K_M.gguf',
  downloadUrl: 'https://huggingface.co/ggml-org/gemma-3-1b-it-GGUF/resolve/main/gemma-3-1b-it-Q4_K_M.gguf',
  fileSize: 806_058_240,
  requiredStorage: 1_000_000_000,
  minimumMemory: 3_000_000_000,
  minimumDeviceRequirements: {
    minimumRamBytes: 3_000_000_000,
    minimumStorageBytes: 1_200_000_000,
    preferredArchitectures: ['arm64'],
  },
  runtimeIdentifier: 'llama-cpp-gguf',
  checksum: 'ignore',
  languageSupport: ['kn', 'en'],
  isRecommended: false,
  contextLength: 4096,
  generationConfig: gemmaGenerationConfig,
  systemPrompt: defaultSystemPrompt,
};

export const qwen1_7bDefinition: GgufModelDefinition = {
  id: QWEN3_1_7B_MODEL_ID,
  version: '1.0.0',
  displayName: 'Qwen3 1.7B (Q4_K_M)',
  family: 'qwen',
  format: 'gguf',
  quantization: 'Q4_K_M',
  parameterCount: 1_700_000_000,
  fileName: 'Qwen3-1.7B-Q4_K_M.gguf',
  downloadUrl: 'https://huggingface.co/unsloth/Qwen3-1.7B-GGUF/resolve/main/Qwen3-1.7B-Q4_K_M.gguf',
  fileSize: 1_107_409_472,
  requiredStorage: 1_400_000_000,
  minimumMemory: 3_500_000_000,
  minimumDeviceRequirements: {
    minimumRamBytes: 3_500_000_000,
    minimumStorageBytes: 1_600_000_000,
    preferredArchitectures: ['arm64'],
  },
  runtimeIdentifier: 'llama-cpp-gguf',
  checksum: 'ignore',
  languageSupport: ['kn', 'en'],
  isRecommended: false,
  contextLength: 4096,
  generationConfig: qwenGenerationConfig,
  systemPrompt: defaultSystemPrompt,
};

export class ModelRegistry {
  private readonly models: Map<string, GgufModelDefinition>;

  constructor(definitions: GgufModelDefinition[] = [
    samastamDefinition,
    gemma1bDefinition,
    qwen1_7bDefinition,
  ]) {
    this.models = new Map(definitions.map((model) => [model.id, model]));
  }

  getAll(): GgufModelDefinition[] {
    return Array.from(this.models.values());
  }

  getById(id: string): GgufModelDefinition | undefined {
    return this.models.get(id);
  }

  getRecommended(): GgufModelDefinition | undefined {
    return this.getAll().find((model) => model.isRecommended);
  }

  getSortedBySize(): GgufModelDefinition[] {
    return this.getAll().slice().sort((a, b) => a.fileSize - b.fileSize);
  }
}

export const modelRegistry = new ModelRegistry();
