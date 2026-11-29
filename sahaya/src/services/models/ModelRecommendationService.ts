// ModelRecommendationService — pure domain logic, no UI dependencies.
// Input: DeviceCapabilities + AvailableModels
// Output: ModelRecommendation (best model, compatibility, warnings)

import type {
  DeviceCapabilities,
  ModelRecommendation,
  CompatibilityLevel,
} from '../../types';
import type { GgufModelDefinition } from '../../types/models';

export class ModelRecommendationService {
  /**
   * Evaluate all available models against the device capabilities
   * and return the best recommendation.
   */
  recommend(
    capabilities: DeviceCapabilities,
    availableModels: GgufModelDefinition[],
  ): ModelRecommendation | null {
    if (availableModels.length === 0) return null;

    const scored = availableModels
      .map((model) => this.evaluate(capabilities, model))
      .filter((r) => r.compatibilityLevel !== 'incompatible')
      .sort((a, b) => this.score(b) - this.score(a));

    return scored[0] ?? this.fallback(capabilities, availableModels[0]);
  }

  /**
   * Evaluate a single model against the device.
   */
  evaluate(
    capabilities: DeviceCapabilities,
    model: GgufModelDefinition,
  ): ModelRecommendation {
    const warnings: string[] = [];
    let compatibilityLevel: CompatibilityLevel = 'recommended';

    // --- RAM check ---
    const ram = capabilities.totalMemoryBytes;
    if (ram !== null) {
      if (ram < model.minimumDeviceRequirements.minimumRamBytes) {
        compatibilityLevel = 'incompatible';
        warnings.push(
          `Insufficient RAM: model requires ${this.formatBytes(model.minimumDeviceRequirements.minimumRamBytes)}, device has ${this.formatBytes(ram)}.`,
        );
      } else if (ram < model.minimumMemory * 1.2) {
        if (compatibilityLevel === 'recommended') compatibilityLevel = 'marginal';
        warnings.push('RAM is close to the minimum requirement. Performance may be slow.');
      }
    } else {
      warnings.push('RAM information unavailable — compatibility cannot be fully verified.');
      if (compatibilityLevel === 'recommended') compatibilityLevel = 'compatible';
    }

    // --- Storage check ---
    const storage = capabilities.availableStorageBytes;
    if (storage !== null) {
      if (storage < model.minimumDeviceRequirements.minimumStorageBytes) {
        compatibilityLevel = 'incompatible';
        warnings.push(
          `Insufficient storage: model requires ${this.formatBytes(model.minimumDeviceRequirements.minimumStorageBytes)}, only ${this.formatBytes(storage)} available.`,
        );
      }
    } else {
      warnings.push('Storage information unavailable — verify before downloading.');
    }

    // --- Architecture check ---
    const arch = capabilities.cpuArchitecture;
    const preferred = model.minimumDeviceRequirements.preferredArchitectures;
    if (arch !== null && preferred.length > 0 && !preferred.includes(arch)) {
      if (compatibilityLevel === 'recommended') compatibilityLevel = 'compatible';
      warnings.push(`Architecture "${arch}" is not in the preferred list: ${preferred.join(', ')}.`);
    }

    const reason = this.buildReason(compatibilityLevel, model);
    return { model, compatibilityLevel, reason, warnings };
  }

  private fallback(
    _capabilities: DeviceCapabilities,
    model: GgufModelDefinition,
  ): ModelRecommendation {
    return {
      model,
      compatibilityLevel: 'incompatible',
      reason: 'No compatible model found for this device.',
      warnings: ['This device may not meet the minimum requirements.'],
    };
  }

  private score(r: ModelRecommendation): number {
    const levelScore: Record<CompatibilityLevel, number> = {
      recommended: 4,
      compatible: 3,
      marginal: 2,
      incompatible: 0,
    };
    // Prefer recommended flag among equal compatibility levels
    return levelScore[r.compatibilityLevel] + (r.model.isRecommended ? 0.5 : 0);
  }

  private buildReason(level: CompatibilityLevel, model: GgufModelDefinition): string {
    switch (level) {
      case 'recommended':
        return `${model.displayName} is fully compatible and recommended for your device.`;
      case 'compatible':
        return `${model.displayName} should work on your device with acceptable performance.`;
      case 'marginal':
        return `${model.displayName} may work but performance could be slow on this device.`;
      case 'incompatible':
        return `${model.displayName} is not compatible with this device.`;
    }
  }

  private formatBytes(bytes: number): string {
    if (bytes >= 1_073_741_824) return `${(bytes / 1_073_741_824).toFixed(1)} GB`;
    if (bytes >= 1_048_576) return `${(bytes / 1_048_576).toFixed(0)} MB`;
    return `${bytes} B`;
  }
}

export const modelRecommendationService = new ModelRecommendationService();
