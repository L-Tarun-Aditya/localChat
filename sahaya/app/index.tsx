import React, { useEffect, useRef, useState } from 'react';
import {
  View,
  Animated,
  TouchableOpacity,
  StyleSheet,
  SafeAreaView,
  ActivityIndicator,
} from 'react-native';
import { Ionicons } from '@expo/vector-icons';
import { useRouter } from 'expo-router';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import AsyncStorage from '@react-native-async-storage/async-storage';
import { Colors, Spacing, Radii, Shadows } from '../src/config/theme';
import { SText } from '../src/components/SText';
import { useLocalization } from '../src/state/LocalizationContext';
import { LanguageSwitcher } from '../src/components/index';
import { modelManager } from '../src/services/models/ModelManager';
import { modelRegistry, samastamDefinition } from '../src/services/models/ModelRegistry';
import { localInferenceProvider } from '../src/services/inference/LlamaCppInferenceProvider';
import type { ModelInstallRecord } from '../src/types';

const ONBOARDING_DONE_KEY = 'sahaya_onboarding_complete';

type Phase = 'checking' | 'idle' | 'downloading' | 'initializing' | 'done' | 'error';

export default function OnboardingScreen() {
  const router = useRouter();
  const { strings } = useLocalization();
  const insets = useSafeAreaInsets();

  const [phase, setPhase] = useState<Phase>('checking');
  const [downloadProgress, setDownloadProgress] = useState(0);
  const [statusText, setStatusText] = useState('');
  const [errorMessage, setErrorMessage] = useState('');
  const [elapsedSeconds, setElapsedSeconds] = useState(0);
  const timerRef = useRef<ReturnType<typeof setInterval> | null>(null);

  const progressAnim = useRef(new Animated.Value(0)).current;
  const pulseAnim = useRef(new Animated.Value(1)).current;
  const wave1 = useRef(new Animated.Value(0)).current;
  const wave2 = useRef(new Animated.Value(0)).current;

  // Timer — only runs during initializing phase
  useEffect(() => {
    if (phase === 'initializing') {
      setElapsedSeconds(0);
      timerRef.current = setInterval(() => {
        setElapsedSeconds(s => s + 1);
      }, 1000);
    } else {
      if (timerRef.current) {
        clearInterval(timerRef.current);
        timerRef.current = null;
      }
    }
    return () => {
      if (timerRef.current) clearInterval(timerRef.current);
    };
  }, [phase]);

  // Temporary silent cleanup for old models
  useEffect(() => {
    const FileSystem = require('expo-file-system');
    const oldModels = ['sarvam-2b-v0.5-q8_0.gguf', 'gemma-Kannada-Instruct.Q4_K_M.gguf'];
    for (const m of oldModels) {
      FileSystem.deleteAsync(FileSystem.documentDirectory + 'models/' + m, { idempotent: true })
        .catch(() => {});
    }
  }, []);

  // Keep progress bar in sync with downloadProgress state
  useEffect(() => {
    Animated.timing(progressAnim, {
      toValue: downloadProgress / 100,
      duration: 150,
      useNativeDriver: false,
    }).start();
  }, [downloadProgress]);

  // Ambient animations — always running
  useEffect(() => {
    Animated.loop(
      Animated.sequence([
        Animated.timing(pulseAnim, { toValue: 1.4, duration: 900, useNativeDriver: true }),
        Animated.timing(pulseAnim, { toValue: 1, duration: 900, useNativeDriver: true }),
      ]),
    ).start();
    Animated.loop(
      Animated.sequence([
        Animated.timing(wave1, { toValue: 1, duration: 3000, useNativeDriver: true }),
        Animated.timing(wave1, { toValue: 0, duration: 3000, useNativeDriver: true }),
      ]),
    ).start();
    Animated.loop(
      Animated.sequence([
        Animated.timing(wave2, { toValue: 1, duration: 3500, useNativeDriver: true }),
        Animated.timing(wave2, { toValue: 0, duration: 3500, useNativeDriver: true }),
      ]),
    ).start();
  }, []);

  // On mount — check if onboarding was already completed
  useEffect(() => {
    const check = async () => {
      try {
        const done = await AsyncStorage.getItem(ONBOARDING_DONE_KEY);
        if (done === 'true') {
          router.replace('/chat');
          return;
        }
        // Initialize model manager to check existing install state
        await modelManager.initialize(modelRegistry.getAll());
        const definition = await modelManager.getPreferredInstalledModel(modelRegistry.getAll());
        const record = definition && modelManager.getRecord(definition.id);

        if (definition && record?.localPath && (record.state === 'active' || record.state === 'installed')) {
          setPhase('initializing');
          setStatusText('Loading model...');
          setDownloadProgress(99);
          if (record.localPath && !localInferenceProvider.isReady()) {
            await modelManager.activateModel(definition);
          }
          await navigateToChatAndMarkDone();
        } else {
          setPhase('idle');
        }
      } catch {
        setPhase('idle');
      }
    };
    check();
  }, []);

  // Subscribe to model manager for live download progress
  useEffect(() => {
    const unsub = modelManager.subscribe((records: ModelInstallRecord[]) => {
      const record = records.find(r => r.modelId === samastamDefinition.id);
      if (!record) return;

      if (record.state === 'downloading' || record.state === 'verifying') {
        setDownloadProgress(record.downloadProgress);
        setStatusText(
          record.state === 'verifying'
            ? 'Verifying download...'
            : `Downloading model... ${record.downloadProgress}%`
        );
      }
    });
    return unsub;
  }, []);

  const navigateToChatAndMarkDone = async () => {
    setPhase('done');
    setDownloadProgress(100);
    // Animate to 100% then navigate
    Animated.timing(progressAnim, {
      toValue: 1,
      duration: 400,
      useNativeDriver: false,
    }).start(async () => {
      await AsyncStorage.setItem(ONBOARDING_DONE_KEY, 'true');
      router.replace('/chat');
    });
  };

  const handleStart = async () => {
    setPhase('downloading');
    setStatusText('Starting download...');
    setErrorMessage('');

    try {
      // downloadModel handles the full flow:
      // download → verify → rename → initialize → smoke test → mark active
      await modelManager.downloadModel(
        samastamDefinition,
        (status: string) => {
          setStatusText(status);
          if (status.toLowerCase().includes('initializ')) {
            setPhase('initializing');
            setDownloadProgress(99);
          }
        },
      );
      // downloadModel already initialized the provider internally — just navigate
      await navigateToChatAndMarkDone();
    } catch (err: unknown) {
      console.error('🚀 SETUP FAILED WITH ERROR:', err);
      const msg = err instanceof Error ? err.message : 'Download failed. Please try again.';
      if (!msg.toLowerCase().includes('cancel')) {
        setErrorMessage(msg);
        setPhase('error');
      } else {
        setPhase('idle');
      }
      setDownloadProgress(0);
    }
  };

  const handleCancel = async () => {
    await modelManager.cancelDownload(samastamDefinition);
    setPhase('idle');
    setDownloadProgress(0);
    setStatusText('');
  };

  const handleRetry = () => {
    setErrorMessage('');
    handleStart();
  };

  const wave1Y = wave1.interpolate({ inputRange: [0, 1], outputRange: [0, -14] });
  const wave2Y = wave2.interpolate({ inputRange: [0, 1], outputRange: [0, 12] });
  const progressWidth = progressAnim.interpolate({
    inputRange: [0, 1],
    outputRange: ['0%', '100%'],
  });

  // Show nothing while checking AsyncStorage (avoids flash)
  if (phase === 'checking') return null;

  const isDownloading = phase === 'downloading' || phase === 'initializing';
  const progressLabel = phase === 'idle'
    ? strings.onboarding.progressLabel
    : statusText || strings.onboarding.progressLabel;

  return (
    <SafeAreaView style={styles.safe}>
      <View style={styles.container}>
        {/* Language switcher */}
        <View style={[styles.topBar, { paddingTop: insets.top + 8 }]}>
          <LanguageSwitcher />
        </View>

        {/* Status badge */}
        <View style={styles.badgeRow}>
          <View style={styles.badge}>
            <Animated.View style={[styles.pulseDot, { transform: [{ scale: pulseAnim }] }]} />
            <SText variant="labelSm" color={Colors.onSurfaceVariant} style={{ textTransform: 'uppercase', letterSpacing: 2 }}>
              local chat
            </SText>
          </View>
        </View>

        {/* Greeting */}
        <View style={styles.greetingSection}>
          <SText variant="headlineLgMobile" style={{ textAlign: 'center' }}>
            {strings.onboarding.greeting}
          </SText>
          <SText variant="bodyMd" color={Colors.onSurfaceVariant} style={{ textAlign: 'center', marginTop: Spacing.xs }}>
            {strings.onboarding.subtitle}
          </SText>
        </View>

        {/* Waveform */}
        <View style={styles.waveSection}>
          <Animated.View style={[styles.waveLine, styles.waveSage, { transform: [{ translateY: wave1Y }] }]} />
          <Animated.View style={[styles.waveLine, styles.wavePeach, { transform: [{ translateY: wave2Y }] }]} />
        </View>

        {/* Progress bar — only shown when downloading or done */}
        {(isDownloading || phase === 'done') && (
          <View style={styles.progressSection}>
            <View style={styles.progressTrack}>
              <Animated.View style={[styles.progressBar, { width: progressWidth }]} />
            </View>
            <View style={styles.progressLabels}>
              <SText variant="labelSm" color={Colors.onSurfaceVariant} style={{ flex: 1 }}>
                {progressLabel}
              </SText>
              <SText variant="labelSm" color={Colors.primary} style={{ fontWeight: '600' }}>
                {downloadProgress}%
              </SText>
            </View>
          </View>
        )}

        {/* Privacy badge */}
        <View style={styles.privacySection}>
          <View style={styles.privacyBadge}>
            <Ionicons name="lock-closed-outline" size={14} color={Colors.primary} />
            <SText variant="labelSm" color={Colors.onSurface} style={{ fontWeight: '600' }}>
              {strings.onboarding.privacyBadge}
            </SText>
          </View>
          <SText variant="labelSm" color={Colors.onSurfaceVariant} style={{ textAlign: 'center', marginTop: 8 }}>
            {strings.onboarding.privacySubtext}
          </SText>
        </View>

        {/* Error message */}
        {phase === 'error' && errorMessage ? (
          <View style={styles.errorBox}>
            <Ionicons name="alert-circle-outline" size={16} color={Colors.error} />
            <SText variant="labelSm" color={Colors.error} style={{ flex: 1 }}>
              {errorMessage}
            </SText>
          </View>
        ) : null}

        {/* CTA */}
        <View style={styles.ctaSection}>
          {phase === 'idle' && (
            <TouchableOpacity onPress={handleStart} style={styles.ctaButton} activeOpacity={0.85}>
              <SText variant="labelMd" color={Colors.inverseOnSurface} style={{ fontWeight: '500' }}>
                {strings.onboarding.startButton}
              </SText>
              <Ionicons name="arrow-forward" size={18} color={Colors.inverseOnSurface} />
            </TouchableOpacity>
          )}

          {phase === 'downloading' && (
            <TouchableOpacity onPress={handleCancel} style={styles.cancelButton} activeOpacity={0.85}>
              <SText variant="labelMd" color={Colors.onSurfaceVariant} style={{ fontWeight: '500' }}>
                Cancel
              </SText>
            </TouchableOpacity>
          )}

          {phase === 'initializing' && (
            <View style={styles.initializingRow}>
              <ActivityIndicator size="small" color={Colors.primary} />
              <View>
                <SText variant="labelMd" color={Colors.onSurfaceVariant}>
                  {statusText || 'Loading model...'}
                </SText>
                <SText variant="labelSm" color={Colors.outline}>
                  {elapsedSeconds}s elapsed
                </SText>
              </View>
            </View>
          )}

          {phase === 'error' && (
            <TouchableOpacity onPress={handleRetry} style={styles.ctaButton} activeOpacity={0.85}>
              <Ionicons name="refresh-outline" size={18} color={Colors.inverseOnSurface} />
              <SText variant="labelMd" color={Colors.inverseOnSurface} style={{ fontWeight: '500' }}>
                Retry
              </SText>
            </TouchableOpacity>
          )}

          <SText variant="labelSm" color={Colors.outline} style={{ marginTop: 12, textAlign: 'center' }}>
            {strings.appTagline}
          </SText>
        </View>
      </View>
    </SafeAreaView>
  );
}

const styles = StyleSheet.create({
  safe: { flex: 1, backgroundColor: Colors.surface },
  container: { flex: 1, paddingHorizontal: Spacing.margin, alignItems: 'center' },
  topBar: { width: '100%', alignItems: 'flex-end', paddingTop: 12 },
  badgeRow: { marginTop: 8, marginBottom: 24 },
  badge: {
    flexDirection: 'row', alignItems: 'center', gap: 8,
    backgroundColor: Colors.surfaceContainerLow,
    paddingHorizontal: 16, paddingVertical: 6,
    borderRadius: Radii.full, ...Shadows.card,
  },
  pulseDot: { width: 8, height: 8, borderRadius: 4, backgroundColor: Colors.primary },
  greetingSection: { alignItems: 'center', marginTop: 16, marginBottom: 8 },
  waveSection: {
    width: '100%', height: 120,
    alignItems: 'center', justifyContent: 'center',
    marginVertical: 24,
  },
  waveLine: { position: 'absolute', width: '80%', height: 3, borderRadius: 2 },
  waveSage: { backgroundColor: Colors.primaryContainer, top: 56 },
  wavePeach: { backgroundColor: Colors.secondaryContainer, top: 64 },
  progressSection: { width: '100%', maxWidth: 280, alignItems: 'center', marginBottom: 24 },
  progressTrack: {
    width: '100%', height: 6,
    backgroundColor: Colors.surfaceContainerHigh,
    borderRadius: Radii.full, overflow: 'hidden',
  },
  progressBar: { height: '100%', backgroundColor: Colors.primary, borderRadius: Radii.full },
  progressLabels: {
    flexDirection: 'row', justifyContent: 'space-between',
    width: '100%', marginTop: 6,
  },
  privacySection: { alignItems: 'center', gap: 8 },
  privacyBadge: {
    flexDirection: 'row', alignItems: 'center', gap: 8,
    backgroundColor: Colors.surfaceContainerLow,
    paddingHorizontal: 20, paddingVertical: 10,
    borderRadius: Radii.full, ...Shadows.card,
  },
  errorBox: {
    flexDirection: 'row', alignItems: 'flex-start', gap: 8,
    backgroundColor: Colors.errorContainer + '40',
    borderRadius: Radii.default, padding: Spacing.md,
    marginTop: Spacing.md, width: '100%',
  },
  ctaSection: { marginTop: 40, alignItems: 'center', width: '100%', maxWidth: 280 },
  ctaButton: {
    width: '100%', height: 52,
    backgroundColor: Colors.inverseSurface,
    borderRadius: Radii.full,
    flexDirection: 'row', alignItems: 'center', justifyContent: 'center',
    gap: 12, ...Shadows.floating,
  },
  cancelButton: {
    width: '100%', height: 52,
    backgroundColor: Colors.surfaceContainerHigh,
    borderRadius: Radii.full,
    alignItems: 'center', justifyContent: 'center',
  },
  initializingRow: {
    flexDirection: 'row', alignItems: 'center', gap: 12,
    height: 52, justifyContent: 'center',
  },
});
