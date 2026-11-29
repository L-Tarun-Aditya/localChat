import React, { useState, useEffect, useCallback } from 'react';
import {
  View,
  ScrollView,
  TouchableOpacity,
  StyleSheet,
  SafeAreaView,
} from 'react-native';
import { Ionicons } from '@expo/vector-icons';
import { useRouter } from 'expo-router';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import { Colors, Spacing, Radii, Shadows } from '../../src/config/theme';
import { SText } from '../../src/components/SText';
import { LoadingState, ErrorState, LanguageSwitcher } from '../../src/components/index';
import { useLocalization } from '../../src/state/LocalizationContext';
import { modelManager } from '../../src/services/models/ModelManager';
import { modelRegistry, samastamDefinition } from '../../src/services/models/ModelRegistry';
import { deviceCapabilityService } from '../../src/services/device/DeviceCapabilityService';
import { modelRecommendationService } from '../../src/services/models/ModelRecommendationService';
import type { ModelInstallRecord } from '../../src/types';
import type { GgufModelDefinition } from '../../src/types/models';

export default function ModelScreen() {
  const router = useRouter();
  const { strings } = useLocalization();
  const insets = useSafeAreaInsets();
  const [records, setRecords] = useState<ModelInstallRecord[]>([]);
  const [initProgress, setInitProgress] = useState('');
  const [recommendation, setRecommendation] = useState<string>('');
  const [loading, setLoading] = useState(true);

  const load = useCallback(async () => {
    try {
      const definitions = modelRegistry.getAll();
      await modelManager.initialize(definitions);
      setRecords(modelManager.getAllRecords());

      // Get device recommendation
      const caps = await deviceCapabilityService.getCapabilities();
      const rec = modelRecommendationService.recommend(caps, definitions);
      if (rec) setRecommendation(rec.reason);
    } catch {
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    const unsub = modelManager.subscribe(setRecords);
    load();
    return unsub;
  }, [load]);

  const getRecord = (id: string) => records.find((r) => r.modelId === id);

  const handleDownload = async (def: GgufModelDefinition) => {
    try {
      await modelManager.downloadModel(def, setInitProgress);
    } catch (err: unknown) {
      const msg = err instanceof Error ? err.message : strings.errors.modelDownloadFailed;
      setInitProgress(msg);
    }
  };

  const handleActivate = async (def: GgufModelDefinition) => {
    try {
      setInitProgress(strings.model.activateButton + '...');
      await modelManager.activateModel(def, setInitProgress);
      setInitProgress('');
    } catch {
      setInitProgress(strings.errors.modelInitFailed);
    }
  };

  const handleRemove = async (def: GgufModelDefinition) => {
    await modelManager.removeModel(def);
  };

  const handleCancel = async (def: GgufModelDefinition) => {
    await modelManager.cancelDownload(def);
  };

  const stateLabel = (state: ModelInstallRecord['state']): string => {
    switch (state) {
      case 'not-installed': return strings.model.downloadButton;
      case 'downloading': return strings.model.downloadingLabel;
      case 'verifying': return strings.model.verifyingLabel;
      case 'installed': return strings.model.installedLabel;
      case 'active': return strings.model.activeLabel;
      case 'update-available': return strings.model.updateAvailable;
      case 'error': return strings.model.errorLabel;
    }
  };

  const stateColor = (state: ModelInstallRecord['state']): string => {
    switch (state) {
      case 'active': return Colors.primary;
      case 'error': return Colors.error;
      case 'downloading':
      case 'verifying': return Colors.secondary;
      default: return Colors.onSurfaceVariant;
    }
  };

  if (loading) return <LoadingState label={strings.common.loading} />;

  const definitions = modelRegistry.getAll();

  return (
    <SafeAreaView style={styles.safe}>
      <View style={[styles.header, { paddingTop: insets.top + 8 }]}>
        <TouchableOpacity onPress={() => router.back()} style={styles.backBtn}>
          <Ionicons name="arrow-back" size={22} color={Colors.onSurface} />
        </TouchableOpacity>
        <SText variant="headlineMd" style={{ fontWeight: '600' }}>{strings.model.title}</SText>
        <LanguageSwitcher />
      </View>

      <ScrollView contentContainerStyle={styles.scrollContent} showsVerticalScrollIndicator={false}>
        <SText variant="bodySm" color={Colors.onSurfaceVariant} style={{ marginBottom: Spacing.lg }}>
          {strings.model.subtitle}
        </SText>

        {recommendation ? (
          <View style={styles.recCard}>
            <Ionicons name="bulb-outline" size={18} color={Colors.primary} />
            <SText variant="bodySm" color={Colors.onSurface} style={{ flex: 1 }}>{recommendation}</SText>
          </View>
        ) : null}

        {initProgress ? (
          <View style={styles.progressCard}>
            <SText variant="bodySm" color={Colors.primary}>{initProgress}</SText>
          </View>
        ) : null}

        {definitions.map((def) => {
          const record = getRecord(def.id);
          const state = record?.state ?? 'not-installed';
          const progress = record?.downloadProgress ?? 0;

          return (
            <View key={def.id} style={styles.modelCard}>
              <View style={styles.modelHeader}>
                <View style={styles.modelHeaderLeft}>
                  <Ionicons name="flash-outline" size={22} color={Colors.primary} />
                  <View style={{ flex: 1 }}>
                    <View style={{ flexDirection: 'row', alignItems: 'center', gap: 8 }}>
                      <SText variant="bodyMd" style={{ fontWeight: '600' }}>{def.displayName}</SText>
                      {def.isRecommended && (
                        <View style={styles.recBadge}>
                          <SText variant="labelSm" style={{ fontSize: 10, fontWeight: '600', color: Colors.primary }}>
                            Recommended
                          </SText>
                        </View>
                      )}
                    </View>
                    <SText variant="labelSm" color={Colors.onSurfaceVariant} style={{ marginTop: 2 }}>
                      {(def.fileSize / 1e6).toFixed(0)} MB • Q4_0 GGUF • Kannada + English
                    </SText>
                  </View>
                </View>
                <View style={[styles.statePill, { backgroundColor: stateColor(state) + '20' }]}>
                  <SText variant="labelSm" style={{ color: stateColor(state), fontWeight: '600', fontSize: 11 }}>
                    {stateLabel(state)}
                  </SText>
                </View>
              </View>

              {/* Download progress bar */}
              {(state === 'downloading' || state === 'verifying') && (
                <View style={styles.progressTrack}>
                  <View style={[styles.progressBar, { width: `${progress}%` }]} />
                </View>
              )}

              {/* Storage info */}
              <View style={styles.storageRow}>
                <Ionicons name="save-outline" size={13} color={Colors.onSurfaceVariant} />
                <SText variant="labelSm" color={Colors.onSurfaceVariant}>
                  {strings.model.storageRequired}: {(def.requiredStorage / 1e6).toFixed(0)} MB
                </SText>
                <Ionicons name="lock-closed-outline" size={13} color={Colors.onSurfaceVariant} />
                <SText variant="labelSm" color={Colors.onSurfaceVariant}>
                  RAM: {(def.minimumMemory / 1e9).toFixed(1)} GB min
                </SText>
              </View>

              {/* Action buttons */}
              <View style={styles.actions}>
                {state === 'not-installed' && (
                  <TouchableOpacity onPress={() => handleDownload(def)} style={styles.primaryBtn}>
                    <SText variant="labelMd" color={Colors.onPrimary}>{strings.model.downloadButton}</SText>
                  </TouchableOpacity>
                )}
                {(state === 'downloading' || state === 'verifying') && (
                  <TouchableOpacity onPress={() => handleCancel(def)} style={styles.secondaryBtn}>
                    <SText variant="labelMd" color={Colors.onSurfaceVariant}>{strings.model.cancelDownload}</SText>
                  </TouchableOpacity>
                )}
                {state === 'installed' && (
                  <>
                    <TouchableOpacity onPress={() => handleActivate(def)} style={styles.primaryBtn}>
                      <SText variant="labelMd" color={Colors.onPrimary}>{strings.model.activateButton}</SText>
                    </TouchableOpacity>
                    <TouchableOpacity onPress={() => handleRemove(def)} style={styles.dangerBtn}>
                      <SText variant="labelMd" color={Colors.error}>{strings.model.removeButton}</SText>
                    </TouchableOpacity>
                  </>
                )}
                {state === 'active' && (
                  <TouchableOpacity onPress={() => handleRemove(def)} style={styles.dangerBtn}>
                    <SText variant="labelMd" color={Colors.error}>{strings.model.removeButton}</SText>
                  </TouchableOpacity>
                )}
                {state === 'error' && (
                  <>
                    <TouchableOpacity onPress={() => handleDownload(def)} style={styles.primaryBtn}>
                      <SText variant="labelMd" color={Colors.onPrimary}>{strings.model.retryButton}</SText>
                    </TouchableOpacity>
                  </>
                )}
                {state === 'update-available' && (
                  <TouchableOpacity onPress={() => handleDownload(def)} style={styles.primaryBtn}>
                    <SText variant="labelMd" color={Colors.onPrimary}>{strings.model.updateButton}</SText>
                  </TouchableOpacity>
                )}
              </View>

              {record?.errorMessage && (
                <SText variant="labelSm" color={Colors.error} style={{ marginTop: 8 }}>
                  {record.errorMessage}
                </SText>
              )}
            </View>
          );
        })}
      </ScrollView>
    </SafeAreaView>
  );
}

const styles = StyleSheet.create({
  safe: { flex: 1, backgroundColor: Colors.surface },
  header: {
    height: 64, flexDirection: 'row', alignItems: 'center',
    justifyContent: 'space-between', paddingHorizontal: Spacing.margin,
  },
  backBtn: { width: 40, height: 40, alignItems: 'center', justifyContent: 'center' },
  scrollContent: { paddingHorizontal: Spacing.margin, paddingBottom: 40 },
  recCard: {
    flexDirection: 'row', alignItems: 'flex-start', gap: 10,
    backgroundColor: Colors.primaryFixed + '40',
    borderRadius: Radii.default, padding: Spacing.md, marginBottom: Spacing.md,
  },
  progressCard: {
    backgroundColor: Colors.surfaceContainerLow, borderRadius: Radii.default,
    padding: Spacing.md, marginBottom: Spacing.md,
  },
  modelCard: {
    backgroundColor: Colors.surfaceContainerLowest,
    borderRadius: Radii.default, padding: Spacing.lg,
    marginBottom: Spacing.md, ...Shadows.card,
  },
  modelHeader: { flexDirection: 'row', alignItems: 'flex-start', justifyContent: 'space-between', marginBottom: Spacing.sm },
  modelHeaderLeft: { flexDirection: 'row', alignItems: 'flex-start', gap: 12, flex: 1, marginRight: 8 },
  statePill: { paddingHorizontal: 10, paddingVertical: 4, borderRadius: Radii.full },
  recBadge: {
    backgroundColor: Colors.primaryFixed, paddingHorizontal: 8,
    paddingVertical: 2, borderRadius: Radii.full,
  },
  progressTrack: {
    width: '100%', height: 4, backgroundColor: Colors.surfaceContainerHigh,
    borderRadius: 2, overflow: 'hidden', marginBottom: Spacing.sm,
  },
  progressBar: { height: '100%', backgroundColor: Colors.primary, borderRadius: 2 },
  storageRow: { flexDirection: 'row', alignItems: 'center', gap: 6, marginBottom: Spacing.sm },
  actions: { flexDirection: 'row', gap: 8, marginTop: Spacing.xs },
  primaryBtn: {
    flex: 1, height: 44, borderRadius: Radii.full,
    backgroundColor: Colors.primary, alignItems: 'center', justifyContent: 'center',
  },
  secondaryBtn: {
    flex: 1, height: 44, borderRadius: Radii.full,
    backgroundColor: Colors.surfaceContainerHigh, alignItems: 'center', justifyContent: 'center',
  },
  dangerBtn: {
    flex: 1, height: 44, borderRadius: Radii.full,
    backgroundColor: Colors.errorContainer + '40', alignItems: 'center', justifyContent: 'center',
  },
});
