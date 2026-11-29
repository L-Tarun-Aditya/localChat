// MemoryMaintenanceService — surfaces stale memories for user review.
// Does NOT automatically delete memories. The user must explicitly decide.

import type { Memory } from '../../types';
import type { IMemoryRepository } from '../../repositories/MemoryRepository';
import { appConfig } from '../../config/appConfig';

export interface StaleMemoryReport {
  staleMemories: Memory[];
  staleDaysThreshold: number;
  checkedAt: number;
}

export class MemoryMaintenanceService {
  constructor(private readonly repository: IMemoryRepository) {}

  /**
   * Find memories that haven't been used for the configured stale period.
   * Returns them for the UI to surface — does NOT delete them.
   */
  async getStaleMemories(): Promise<StaleMemoryReport> {
    const threshold = appConfig.memory.staleDaysThreshold;
    const staleMemories = await this.repository.getStaleMemories(threshold);

    return {
      staleMemories,
      staleDaysThreshold: threshold,
      checkedAt: Date.now(),
    };
  }

  /**
   * Mark a memory as archived (user chose to forget it).
   * Does not delete — soft-archives so the source conversation is unaffected.
   */
  async archiveMemory(id: string): Promise<void> {
    await this.repository.updateMemory(id, {
      status: 'archived',
      updatedAt: Date.now(),
    });
  }

  /**
   * Hard-delete a memory. Removes the node and all its relationships.
   * The source conversation is NOT affected.
   */
  async deleteMemory(id: string): Promise<void> {
    await this.repository.deleteMemory(id);
  }

  /**
   * Keep a stale memory by resetting its lastUsedAt so it won't appear
   * as stale again for another staleDaysThreshold period.
   */
  async keepMemory(id: string): Promise<void> {
    await this.repository.markUsed(id);
  }
}
