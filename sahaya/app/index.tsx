import React, { useEffect, useRef, useState } from 'react';
import {
  View,
  Animated,
  TouchableOpacity,
  StyleSheet,
  SafeAreaView,
} from 'react-native';
import { Ionicons } from '@expo/vector-icons';
import { useRouter } from 'expo-router';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import AsyncStorage from '@react-native-async-storage/async-storage';
import { Colors, Spacing, Radii, Shadows } from '../src/config/theme';
import { SText } from '../src/components/SText';
import { useLocalization } from '../src/state/LocalizationContext';
import { LanguageSwitcher } from '../src/components/index';

const ONBOARDING_DONE_KEY = 'sahaya_onboarding_complete';

export default function OnboardingScreen() {
  const router = useRouter();
  const { strings } = useLocalization();
  const insets = useSafeAreaInsets();
  const [checking, setChecking] = useState(true);

  const pulseAnim = useRef(new Animated.Value(1)).current;
  const wave1 = useRef(new Animated.Value(0)).current;
  const wave2 = useRef(new Animated.Value(0)).current;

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
  }, [pulseAnim, wave1, wave2]);

  useEffect(() => {
    const check = async () => {
      try {
        const done = await AsyncStorage.getItem(ONBOARDING_DONE_KEY);
        if (done === 'true') {
          router.replace('/chat');
          return;
        }
      } catch {
        // Proceed to onboarding
      }
      setChecking(false);
    };
    check();
  }, [router]);

  const handleStart = async () => {
    try {
      await AsyncStorage.setItem(ONBOARDING_DONE_KEY, 'true');
    } catch {
      // Non-fatal
    }
    router.replace('/chat');
  };

  if (checking) return null;

  const wave1Y = wave1.interpolate({ inputRange: [0, 1], outputRange: [0, -14] });
  const wave2Y = wave2.interpolate({ inputRange: [0, 1], outputRange: [0, 12] });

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
            <SText
              variant="labelSm"
              color={Colors.onSurfaceVariant}
              style={{ textTransform: 'uppercase', letterSpacing: 2 }}
            >
              gemini live
            </SText>
          </View>
        </View>

        {/* Greeting */}
        <View style={styles.greetingSection}>
          <SText variant="headlineLgMobile" style={{ textAlign: 'center' }}>
            {strings.onboarding.greeting}
          </SText>
          <SText
            variant="bodyMd"
            color={Colors.onSurfaceVariant}
            style={{ textAlign: 'center', marginTop: Spacing.xs }}
          >
            {strings.onboarding.subtitle}
          </SText>
        </View>

        {/* Waveform */}
        <View style={styles.waveSection}>
          <Animated.View style={[styles.waveLine, styles.waveSage, { transform: [{ translateY: wave1Y }] }]} />
          <Animated.View style={[styles.waveLine, styles.wavePeach, { transform: [{ translateY: wave2Y }] }]} />
        </View>

        {/* Connection badge */}
        <View style={styles.cloudSection}>
          <View style={styles.cloudBadge}>
            <Ionicons name="sparkles-outline" size={14} color={Colors.primary} />
            <SText variant="labelSm" color={Colors.onSurface} style={{ fontWeight: '600' }}>
              {strings.onboarding.cloudBadge}
            </SText>
          </View>
          <SText
            variant="labelSm"
            color={Colors.onSurfaceVariant}
            style={{ textAlign: 'center', marginTop: 8, paddingHorizontal: 16 }}
          >
            {strings.onboarding.cloudSubtext}
          </SText>
        </View>

        {/* CTA */}
        <View style={styles.ctaSection}>
          <TouchableOpacity onPress={handleStart} style={styles.ctaButton} activeOpacity={0.85}>
            <SText variant="labelMd" color={Colors.inverseOnSurface} style={{ fontWeight: '500' }}>
              {strings.onboarding.startButton}
            </SText>
            <Ionicons name="arrow-forward" size={18} color={Colors.inverseOnSurface} />
          </TouchableOpacity>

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
  cloudSection: { alignItems: 'center', gap: 8 },
  cloudBadge: {
    flexDirection: 'row', alignItems: 'center', gap: 8,
    backgroundColor: Colors.surfaceContainerLow,
    paddingHorizontal: 20, paddingVertical: 10,
    borderRadius: Radii.full, ...Shadows.card,
  },
  ctaSection: { marginTop: 40, alignItems: 'center', width: '100%', maxWidth: 280 },
  ctaButton: {
    width: '100%', height: 52,
    backgroundColor: Colors.inverseSurface,
    borderRadius: Radii.full,
    flexDirection: 'row', alignItems: 'center', justifyContent: 'center',
    gap: 12, ...Shadows.floating,
  },
});
