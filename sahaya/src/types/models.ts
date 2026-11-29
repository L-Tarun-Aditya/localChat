// Extended model types for the Gemma runtime integration.
// Extends the base ModelDefinition with GGUF-specific fields.

import type { ModelDefinition } from '../types';

export type ModelFormat = 'gguf';
export type ModelQuantization = 'Q4_0' | 'Q4_K_S' | 'Q4_K_M' | 'Q8_0' | 'F16';
export type ModelFamily = 'gemma' | 'llama' | 'sarvam' | 'mistral' | 'phi' | 'qwen';
export type PromptFormat = 'gguf-template' | 'alpaca';
export type SystemPromptMode = 'system-role' | 'prepend-to-user';

export interface GgufModelDefinition extends ModelDefinition {
  format: ModelFormat;
  quantization: ModelQuantization;
  family: ModelFamily;
  parameterCount: number;
  /** The actual filename used locally and in the download URL */
  fileName: string;
  /**
   * Context window size for this model.
   * Used to configure n_ctx in llama.rn and set compression thresholds.
   */
  contextLength: number;
  /** Prompt serialization is model-specific; GGUF chat templates come from file metadata. */
  generationConfig: ModelGenerationConfig;
  systemPrompt: string;
}

/**
 * Generation configuration for a specific model.
 * All values here are changeable without a new native build.
 */
export interface ModelGenerationConfig {
  promptFormat: PromptFormat;
  systemPromptMode: SystemPromptMode;
  contextSize: number;
  temperature: number;
  topP: number;
  topK: number;
  maxNewTokens: number;
  repetitionPenalty: number;
  minP: number;
  presencePenalty?: number;
  chatTemplateKwargs?: Record<string, unknown>;
  /** Stop tokens appropriate for this model family */
  stopTokens: string[];
  chatTemplate?: string;
}
