// DeviceCapabilityService — abstracts all device inspection.
// Uses expo-device and expo-file-system to collect capabilities.
// Unavailable values are represented as null, never invented.

import * as Device from 'expo-device';
import * as FileSystem from 'expo-file-system/legacy';
import { Platform } from 'react-native';
import type { DeviceCapabilities } from '../../types';

export class DeviceCapabilityService {
  /**
   * Collect device capabilities.
   * This is async because storage queries are async.
   * All values that cannot be reliably determined are null.
   */
  async getCapabilities(): Promise<DeviceCapabilities> {
    const [storageInfo] = await Promise.allSettled([
      this.getStorageInfo(),
    ]);

    const storage =
      storageInfo.status === 'fulfilled' ? storageInfo.value : null;

    return {
      totalMemoryBytes: this.getTotalMemory(),
      availableStorageBytes: storage?.availableBytes ?? null,
      totalStorageBytes: storage?.totalBytes ?? null,
      cpuArchitecture: this.getCpuArchitecture(),
      deviceModel: Device.modelName ?? null,
      os: this.getOs(),
      osVersion: Device.osVersion ?? null,
      // expo-device does not expose GPU/NPU details.
      // Mark as null rather than guessing.
      hasAccelerator: null,
    };
  }

  private getTotalMemory(): number | null {
    const ram = Device.totalMemory;
    if (ram == null || ram <= 0) return null;
    return ram;
  }

  private async getStorageInfo(): Promise<{
    availableBytes: number | null;
    totalBytes: number | null;
  }> {
    try {
      const info = await FileSystem.getFreeDiskStorageAsync();
      const total = await FileSystem.getTotalDiskCapacityAsync();
      return {
        availableBytes: typeof info === 'number' ? info : null,
        totalBytes: typeof total === 'number' ? total : null,
      };
    } catch {
      return { availableBytes: null, totalBytes: null };
    }
  }

  private getCpuArchitecture(): string | null {
    // expo-device does not expose CPU arch directly.
    // Use platform hints as a best-effort approximation.
    if (Platform.OS === 'ios') {
      // All modern iOS devices are arm64
      return 'arm64';
    }
    if (Platform.OS === 'android') {
      // Cannot reliably determine without native code.
      // Return null to avoid false assumptions.
      return null;
    }
    return null;
  }

  private getOs(): DeviceCapabilities['os'] {
    switch (Platform.OS) {
      case 'android':
        return 'android';
      case 'ios':
        return 'ios';
      default:
        return 'unknown';
    }
  }
}

export const deviceCapabilityService = new DeviceCapabilityService();
