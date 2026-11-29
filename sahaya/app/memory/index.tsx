import React, { useState, useEffect, useCallback } from 'react';
import {
  View,
  ScrollView,
  TouchableOpacity,
  Alert,
  Animated,
  StyleSheet,
  SafeAreaView,
} from 'react-native';
import { Ionicons } from '@expo/vector-icons';
import { useRouter } from 'expo-router';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import { Colors, Spacing, Radii, Shadows } from '../../src/config/theme';
import { SText } from '../../src/components/SText';
import { EmptyState, BottomNav, LanguageSwitcher, LoadingState } from '../../src/components/index';
import { useLocalization } from '../../src/state/LocalizationContext';
import { memoryRepository } from '../../src/repositories/MemoryRepository';
import { MemoryMaintenanceService } from '../../src/services/memory/MemoryMaintenanceService';
import type { Memory } from '../../src/types';

const maintenanceService = new MemoryMaintenanceService(memoryRepository);

export default function MemoryScreen() {
  const router = useRouter();
  const { strings } = useLocalization();
  const insets = useSafeAreaInsets();
  const [memories, setMemories] = useState<Memory[]>([]);
  const [staleIds, setStaleIds] = useState<Set<string>>(new Set());
  const [loading, setLoading] = useState(true);
  const [keptIds, setKeptIds] = useState<Set<string>>(new Set());

  const load = useCallback(async () => {
    try {
      await memoryRepository.initialize();
      const all = await memoryRepository.getActiveMemories();
      setMemories(all);
      const staleReport = await maintenanceService.getStaleMemories();
      setStaleIds(new Set(staleReport.staleMemories.map((m) => m.id)));
    } catch {
      setMemories([]);
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => { load(); }, [load]);

  const handleKeep = async (id: string) => {
    await maintenanceService.keepMemory(id);
    setKeptIds((prev) => new Set([...prev, id]));
    setStaleIds((prev) => { const n = new Set(prev); n.delete(id); return n; });
  };

  const handleForget = async (id: string) => {
    await maintenanceService.archiveMemory(id);
    setMemories((prev) => prev.filter((m) => m.id !== id));
    setStaleIds((prev) => { const n = new Set(prev); n.delete(id); return n; });
  };

  const handleDelete = (id: string) => {
    Alert.alert(
      strings.memory.deleteTitle,
      strings.memory.deleteMessage,
      [
        { text: strings.memory.deleteCancel, style: 'cancel' },
        {
          text: strings.memory.deleteConfirm,
          style: 'destructive',
          onPress: async () => {
            await memoryRepository.deleteMemory(id);
            setMemories((prev) => prev.filter((m) => m.id !== id));
          },
        },
      ],
    );
  };

  const categoryIconName = (type: Memory['type']): React.ComponentProps<typeof Ionicons>['name'] => {
    switch (type) {
      case 'preference': return 'leaf-outline';
      case 'goal': return 'book-outline';
      case 'fact': return 'bulb-outline';
      case 'skill': return 'flash-outline';
      case 'relationship': return 'people-outline';
      default: return 'sparkles-outline';
    }
  };

  const categoryLabel = (type: Memory['type']): string => {
    switch (type) {
      case 'preference': return strings.memory.categories.languageTone;
      case 'goal': return strings.memory.categories.lifeAmbition;
      default: return type.charAt(0).toUpperCase() + type.slice(1);
    }
  };

  if (loading) return <LoadingState label={strings.common.loading} />;

  return (
    <SafeAreaView style={styles.safe}>
      {/* Header */}
      <View style={[styles.header, { paddingTop: insets.top + 8 }]}>
        <TouchableOpacity onPress={() => router.back()} style={styles.backBtn}>
          <Ionicons name="arrow-back" size={22} color={Colors.onSurface} />
        </TouchableOpacity>
        <SText variant="headlineMd" style={{ fontWeight: '600' }}>[ai]sahaya</SText>
        <LanguageSwitcher />
      </View>

      <ScrollView
        style={styles.scroll}
        contentContainerStyle={styles.scrollContent}
        showsVerticalScrollIndicator={false}
      >
        {/* Title */}
        <View style={styles.titleSection}>
          <View style={styles.titleRow}>
            <SText variant="headlineLgMobile" style={{ fontWeight: '600' }}>
              {strings.memory.title}
            </SText>
            <View style={styles.titleBadge}>
              <SText variant="labelSm" color={Colors.onSurfaceVariant}>
                {strings.memory.titleKannada}
              </SText>
            </View>
          </View>
          <SText variant="bodySm" color={Colors.onSurfaceVariant + 'CC'} style={{ marginTop: 4 }}>
            {strings.memory.subtitle}
          </SText>
        </View>

        {/* Memory cards */}
        {memories.length === 0 ? (
          <EmptyState
            title={strings.memory.noMemories}
            subtitle={strings.memory.noMemoriesSubtext}
            style={{ paddingVertical: 40 }}
          />
        ) : (
          <View style={styles.cardList}>
            {memories.map((memory) => {
              const isStale = staleIds.has(memory.id);
              const wasKept = keptIds.has(memory.id);

              if (isStale && !wasKept) {
                return (
                  <View key={memory.id} style={styles.staleCard}>
                    <View style={styles.cardHeader}>
                      <View style={styles.cardIconRow}>
                        <View style={[styles.iconCircle, { backgroundColor: Colors.surfaceVariant }]}>
                          <Ionicons name="time-outline" size={16} color={Colors.tertiary} />
                        </View>
                        <SText variant="labelSm" color={Colors.tertiary} style={{ textTransform: 'uppercase', letterSpacing: 1 }}>
                          {strings.memory.staleTitle}
                        </SText>
                      </View>
                    </View>
                    <SText variant="bodyMd" style={{ marginTop: Spacing.xs }}>
                      Haven't used <SText variant="bodyMd" style={{ fontWeight: '600' }}>"{memory.content.slice(0, 40)}"</SText> in a while.
                    </SText>
                    <SText variant="bodySm" color={Colors.onSurfaceVariant + 'CC'} style={{ marginTop: 4 }}>
                      {strings.memory.staleSubtext}
                    </SText>
                    <View style={styles.staleActions}>
                      <TouchableOpacity onPress={() => handleKeep(memory.id)} style={styles.keepBtn}>
                        <Ionicons name="bookmark-outline" size={16} color={Colors.onSurface} />
                        <SText variant="labelMd">{strings.memory.keepMemory}</SText>
                      </TouchableOpacity>
                      <TouchableOpacity onPress={() => handleForget(memory.id)} style={styles.forgetBtn}>
                        <Ionicons name="trash-outline" size={16} color={Colors.onSurfaceVariant} />
                        <SText variant="labelMd" color={Colors.onSurfaceVariant}>
                          {strings.memory.forgetMemory}
                        </SText>
                      </TouchableOpacity>
                    </View>
                  </View>
                );
              }

              return (
                <View key={memory.id} style={[styles.memoryCard, wasKept && styles.keptCard]}>
                  <View style={styles.cardHeader}>
                    <View style={styles.cardIconRow}>
                      <View style={[styles.iconCircle, { backgroundColor: Colors.primaryFixed }]}>
                        <Ionicons name={categoryIconName(memory.type)} size={16} color={Colors.primary} />
                      </View>
                      <SText variant="labelSm" color={Colors.primary} style={{ textTransform: 'uppercase', letterSpacing: 1 }}>
                        {categoryLabel(memory.type)}
                      </SText>
                    </View>
                    <TouchableOpacity onPress={() => handleDelete(memory.id)} style={styles.moreBtn}>
                      <SText style={{ fontSize: 18, color: Colors.outline }}>···</SText>
                    </TouchableOpacity>
                  </View>

                  {wasKept ? (
                    <View style={styles.keptConfirm}>
                      <Ionicons name="checkmark-circle-outline" size={18} color={Colors.primary} />
                      <SText variant="labelMd" color={Colors.primary}>{strings.memory.keepConfirm}</SText>
                    </View>
                  ) : (
                    <>
                      <SText variant="bodyLg" style={{ marginTop: Spacing.sm }}>
                        {memory.content}
                      </SText>
                      <View style={styles.cardFooter}>
                        <SText variant="labelSm" color={Colors.outline}>
                          {new Date(memory.createdAt).toLocaleDateString()}
                        </SText>
                        <TouchableOpacity style={styles.editBtn}>
                          <Ionicons name="pencil-outline" size={13} color={Colors.onSurfaceVariant + 'B3'} />
                          <SText variant="labelSm" color={Colors.onSurfaceVariant + 'B3'}>{strings.memory.editMemory}</SText>
                        </TouchableOpacity>
                      </View>
                    </>
                  )}
                </View>
              );
            })}
          </View>
        )}

        {/* Add memory button */}
        <TouchableOpacity style={styles.addBtn} activeOpacity={0.85}>
          <SText style={{ fontSize: 18 }}>+</SText>
          <SText variant="labelMd" color={Colors.onPrimaryContainer}>
            {strings.memory.addMemory}
          </SText>
        </TouchableOpacity>
      </ScrollView>

      <BottomNav />
    </SafeAreaView>
  );
}

const styles = StyleSheet.create({
  safe: { flex: 1, backgroundColor: Colors.surface },
  header: {
    height: 64,
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    paddingHorizontal: Spacing.margin,
  },
  backBtn: { width: 40, height: 40, alignItems: 'center', justifyContent: 'center' },
  scroll: { flex: 1 },
  scrollContent: { paddingHorizontal: Spacing.margin, paddingBottom: 160 },
  titleSection: { marginTop: 8, marginBottom: Spacing.lg },
  titleRow: { flexDirection: 'row', alignItems: 'center', gap: 10 },
  titleBadge: {
    backgroundColor: Colors.surfaceContainerHigh,
    paddingHorizontal: 10, paddingVertical: 2,
    borderRadius: Radii.full,
  },
  cardList: { gap: Spacing.md },
  memoryCard: {
    backgroundColor: Colors.surfaceContainerLowest,
    borderRadius: Radii.default,
    padding: Spacing.lg,
    ...Shadows.card,
  },
  keptCard: { opacity: 0.85 },
  staleCard: {
    backgroundColor: Colors.surfaceContainerHigh,
    borderRadius: Radii.default,
    padding: Spacing.lg,
    ...Shadows.card,
  },
  cardHeader: { flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between' },
  cardIconRow: { flexDirection: 'row', alignItems: 'center', gap: 8 },
  iconCircle: {
    width: 32, height: 32, borderRadius: 16,
    alignItems: 'center', justifyContent: 'center',
  },
  moreBtn: { width: 28, height: 28, alignItems: 'center', justifyContent: 'center' },
  cardFooter: { flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between', marginTop: Spacing.md, paddingTop: Spacing.xs },
  editBtn: { flexDirection: 'row', alignItems: 'center', gap: 2 },
  staleActions: { flexDirection: 'row', gap: Spacing.sm, marginTop: Spacing.md },
  keepBtn: {
    flex: 1, height: 44, borderRadius: Radii.full,
    backgroundColor: Colors.surfaceContainerLowest,
    alignItems: 'center', justifyContent: 'center',
    flexDirection: 'row', gap: 6, ...Shadows.card,
  },
  forgetBtn: {
    flex: 1, height: 44, borderRadius: Radii.full,
    backgroundColor: Colors.surfaceContainer,
    alignItems: 'center', justifyContent: 'center',
    flexDirection: 'row', gap: 6,
  },
  keptConfirm: { flexDirection: 'row', alignItems: 'center', gap: 8, paddingVertical: 8, justifyContent: 'center' },
  addBtn: {
    marginTop: Spacing.lg,
    height: 52,
    backgroundColor: Colors.primaryContainer,
    borderRadius: Radii.full,
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    gap: 8,
    ...Shadows.floating,
  },
});
