// Extended model types for the Gemma runtime integration.
// Extends the base ModelDefinition with GGUF-specific fields.

import type { ModelDefinition } from '../types';

export type ModelFormat = 'gguf';
export type ModelQuantization = 'Q4_0' | 'Q4_K_S' | 'Q4_K_M' | 'Q8_0' | 'F16';
export type ModelFamily = 'gemma' | 'llama' | 'sarvam' | 'mistral' | 'phi';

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
}

/**
 * Generation configuration for a specific model.
 * All values here are changeable without a new native build.
 */
export interface ModelGenerationConfig {
  temperature: number;
  topP: number;
  topK: number;
  maxNewTokens: number;
  repetitionPenalty: number;
  minP: number;
  /** Stop tokens appropriate for this model family */
  stopTokens: string[];
  chatTemplate?: string;
}
