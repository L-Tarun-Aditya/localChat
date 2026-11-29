import React, { useEffect, useState } from 'react';
import { ActivityIndicator, Modal, Pressable, StyleSheet, TouchableOpacity, View } from 'react-native';
import { Ionicons } from '@expo/vector-icons';
import { appConfig } from '../config/appConfig';
import { Colors, Radii, Spacing } from '../config/theme';
import { SText } from './SText';
import { modelManager } from '../services/models/ModelManager';
import { modelRegistry } from '../services/models/ModelRegistry';
import type { ModelInstallRecord } from '../types';
import { useLocalization } from '../state/LocalizationContext';

type Props = { disabled?: boolean };

export function ChatModelSelector({ disabled = false }: Props) {
  const { strings } = useLocalization();
  const [records, setRecords] = useState<ModelInstallRecord[]>(modelManager.getAllRecords());
  const [visible, setVisible] = useState(false);
  const [switchingId, setSwitchingId] = useState<string | null>(null);
  const [error, setError] = useState('');
  const definitions = modelRegistry.getAll();

  useEffect(() => {
    let mounted = true;
    modelManager.initialize(definitions).then(() => {
      if (mounted) setRecords(modelManager.getAllRecords());
    });
    const unsubscribe = modelManager.subscribe((nextRecords) => setRecords(nextRecords));
    return () => { mounted = false; unsubscribe(); };
  }, []);

  if (!appConfig.ui.chatModelSelectorEnabled) return null;

  const activeRecord = records.find((record) => record.state === 'active');
  const activeDefinition = definitions.find((definition) => definition.id === activeRecord?.modelId);
  const displayDefinition = activeDefinition ?? definitions.find((definition) => {
    const record = records.find((item) => item.modelId === definition.id);
    return record?.localPath;
  }) ?? modelRegistry.getRecommended();
  const statusFor = (record?: ModelInstallRecord) => {
    if (switchingId === record?.modelId) return strings.chat.modelSelector.switching;
    if (record?.state === 'active') return strings.chat.modelSelector.active;
    if (record?.state === 'downloading') return strings.chat.modelSelector.downloading;
    if (record?.state === 'verifying') return strings.chat.modelSelector.verifying;
    if (record?.state === 'error') return strings.chat.modelSelector.failed;
    if (record?.localPath) return strings.chat.modelSelector.installed;
    return strings.chat.modelSelector.notDownloaded;
  };

  const activate = async (modelId: string) => {
    const record = records.find((item) => item.modelId === modelId);
    const definition = definitions.find((item) => item.id === modelId);
    if (!record?.localPath || !definition || record.state === 'active' || switchingId) return;
    setSwitchingId(modelId);
    setError('');
    try {
      await modelManager.activateModel(definition);
      setVisible(false);
    } catch {
      setError(strings.chat.modelSelector.failed);
    } finally {
      setSwitchingId(null);
    }
  };

  return (
    <>
      <TouchableOpacity
        accessibilityRole="button"
        accessibilityLabel={`${strings.chat.modelSelector.title}: ${displayDefinition?.displayName ?? ''}`}
        disabled={disabled}
        onPress={() => { setError(''); setVisible(true); }}
        style={[styles.trigger, disabled && styles.disabled]}
      >
        <View style={styles.triggerIcon}><Ionicons name="sparkles-outline" size={17} color={Colors.primary} /></View>
        <View style={styles.triggerText}>
          <SText variant="labelSm" color={Colors.onSurfaceVariant}>{strings.chat.modelSelector.title}</SText>
          <SText variant="labelMd" numberOfLines={1}>{activeDefinition?.displayName ?? displayDefinition?.displayName ?? '—'}</SText>
        </View>
        <Ionicons name="chevron-down" size={18} color={Colors.onSurfaceVariant} />
      </TouchableOpacity>

      <Modal visible={visible} transparent animationType="fade" onRequestClose={() => setVisible(false)}>
        <Pressable style={styles.backdrop} onPress={() => setVisible(false)}>
          <Pressable style={styles.sheet} onPress={(event) => event.stopPropagation()}>
            <View style={styles.sheetHeading}>
              <SText variant="headlineMd">{strings.chat.modelSelector.title}</SText>
              <TouchableOpacity accessibilityRole="button" accessibilityLabel="Close" onPress={() => setVisible(false)}>
                <Ionicons name="close" size={24} color={Colors.onSurfaceVariant} />
              </TouchableOpacity>
            </View>
            {definitions.map((definition) => {
              const record = records.find((item) => item.modelId === definition.id);
              const isActive = record?.state === 'active';
              const canActivate = Boolean(record?.localPath) && !isActive && !switchingId;
              return (
                <TouchableOpacity
                  key={definition.id}
                  accessibilityRole="button"
                  disabled={!canActivate}
                  onPress={() => activate(definition.id)}
                  style={[styles.option, isActive && styles.activeOption, !canActivate && !isActive && styles.unavailable]}
                >
                  <View style={styles.optionCopy}>
                    <SText variant="labelMd">{definition.displayName}</SText>
                    <SText variant="bodySm" color={isActive ? Colors.primary : Colors.onSurfaceVariant}>
                      {statusFor(record)}
                    </SText>
                  </View>
                  {switchingId === definition.id ? <ActivityIndicator color={Colors.primary} /> : (
                    <Ionicons
                      name={isActive ? 'checkmark-circle' : record?.localPath ? 'radio-button-off' : 'cloud-download-outline'}
                      size={21}
                      color={isActive ? Colors.primary : Colors.onSurfaceVariant}
                    />
                  )}
                </TouchableOpacity>
              );
            })}
            {error ? <SText variant="bodySm" color={Colors.error}>{error}</SText> : null}
          </Pressable>
        </Pressable>
      </Modal>
    </>
  );
}

const styles = StyleSheet.create({
  trigger: { alignSelf: 'center', flexDirection: 'row', alignItems: 'center', gap: Spacing.sm, maxWidth: '94%', paddingHorizontal: 12, paddingVertical: 9, marginBottom: Spacing.md, backgroundColor: Colors.surfaceContainerLow, borderRadius: Radii.full, borderWidth: 1, borderColor: Colors.outlineVariant },
  triggerIcon: { width: 30, height: 30, borderRadius: 15, alignItems: 'center', justifyContent: 'center', backgroundColor: Colors.primaryContainer },
  triggerText: { flex: 1, minWidth: 120 },
  disabled: { opacity: 0.55 },
  backdrop: { flex: 1, justifyContent: 'center', padding: 22, backgroundColor: '#0008' },
  sheet: { width: '100%', maxWidth: 480, alignSelf: 'center', gap: 10, padding: 18, borderRadius: Radii.lg, backgroundColor: Colors.surface },
  sheetHeading: { flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between', marginBottom: 4 },
  option: { minHeight: 64, flexDirection: 'row', alignItems: 'center', gap: 12, padding: 12, borderRadius: Radii.md, backgroundColor: Colors.surfaceContainerLow },
  activeOption: { backgroundColor: Colors.primaryContainer },
  unavailable: { opacity: 0.68 },
  optionCopy: { flex: 1, gap: 3 },
});
