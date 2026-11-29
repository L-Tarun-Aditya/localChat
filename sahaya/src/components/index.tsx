import React, { useRef, useEffect } from 'react';
import {
  View,
  TextInput,
  TouchableOpacity,
  ActivityIndicator,
  Animated,
  StyleSheet,
  type TextInputProps,
  type ViewStyle,
} from 'react-native';
import { Ionicons } from '@expo/vector-icons';
import { Colors, Radii, Spacing, Shadows, Typography } from '../config/theme';
import { SText } from './SText';

// ---------------------------------------------------------------------------
// FloatingInput — the pill-shaped input dock
// ---------------------------------------------------------------------------
interface FloatingInputProps {
  value: string;
  onChangeText: (t: string) => void;
  onSend: () => void;
  onMic?: () => void;
  placeholder?: string;
  isListening?: boolean;
  disabled?: boolean;
  style?: ViewStyle;
}

export function FloatingInput({
  value,
  onChangeText,
  onSend,
  onMic,
  placeholder = 'Ask anything...',
  isListening = false,
  disabled = false,
  style,
}: FloatingInputProps) {
  return (
    <View style={[styles.inputContainer, Shadows.floating, style]}>
      {onMic && (
        <TouchableOpacity
          onPress={onMic}
          style={[styles.micButton, isListening && { backgroundColor: Colors.primaryContainer }]}
          activeOpacity={0.8}
        >
          <Ionicons name="mic-outline" size={20} color={Colors.onPrimary} />
        </TouchableOpacity>
      )}
      <TextInput
        value={value}
        onChangeText={onChangeText}
        placeholder={placeholder}
        placeholderTextColor={Colors.onSurfaceVariant + '80'}
        style={styles.textInput}
        multiline={false}
        returnKeyType="send"
        onSubmitEditing={onSend}
        editable={!disabled}
      />
      <TouchableOpacity
        onPress={onSend}
        style={styles.sendButton}
        activeOpacity={0.8}
        disabled={disabled || value.trim().length === 0}
      >
        <Ionicons
          name="arrow-up-circle"
          size={32}
          color={value.trim() ? Colors.primary : Colors.outline}
        />
      </TouchableOpacity>
    </View>
  );
}

// ---------------------------------------------------------------------------
// LoadingState
// ---------------------------------------------------------------------------
interface LoadingStateProps {
  label?: string;
  style?: ViewStyle;
}

export function LoadingState({ label, style }: LoadingStateProps) {
  return (
    <View style={[styles.centeredState, style]}>
      <ActivityIndicator size="large" color={Colors.primary} />
      {label && (
        <SText variant="bodySm" color={Colors.onSurfaceVariant} style={{ marginTop: Spacing.sm }}>
          {label}
        </SText>
      )}
    </View>
  );
}

// ---------------------------------------------------------------------------
// EmptyState
// ---------------------------------------------------------------------------
interface EmptyStateProps {
  title: string;
  subtitle?: string;
  style?: ViewStyle;
}

export function EmptyState({ title, subtitle, style }: EmptyStateProps) {
  return (
    <View style={[styles.centeredState, style]}>
      <SText variant="headlineMd" color={Colors.onSurfaceVariant} style={{ textAlign: 'center' }}>
        {title}
      </SText>
      {subtitle && (
        <SText variant="bodySm" color={Colors.outline} style={{ textAlign: 'center', marginTop: Spacing.sm }}>
          {subtitle}
        </SText>
      )}
    </View>
  );
}

// ---------------------------------------------------------------------------
// ErrorState
// ---------------------------------------------------------------------------
interface ErrorStateProps {
  message: string;
  onRetry?: () => void;
  retryLabel?: string;
  style?: ViewStyle;
}

export function ErrorState({ message, onRetry, retryLabel = 'Try again', style }: ErrorStateProps) {
  return (
    <View style={[styles.centeredState, style]}>
      <SText variant="bodyMd" color={Colors.error} style={{ textAlign: 'center' }}>
        {message}
      </SText>
      {onRetry && (
        <TouchableOpacity onPress={onRetry} style={styles.retryButton}>
          <SText variant="labelMd" color={Colors.primary}>
            {retryLabel}
          </SText>
        </TouchableOpacity>
      )}
    </View>
  );
}

// ---------------------------------------------------------------------------
// LanguageSwitcher — compact pill, usable in header
// ---------------------------------------------------------------------------
import { useLocalization } from '../state/LocalizationContext';
import { LANGUAGE_CODES, type SupportedLanguage } from '../localization';

interface LanguageSwitcherProps {
  style?: ViewStyle;
}

export function LanguageSwitcher({ style }: LanguageSwitcherProps) {
  const { language, setLanguage } = useLocalization();

  const toggle = () => {
    setLanguage(language === 'en' ? 'kn' : 'en');
  };

  return (
    <TouchableOpacity onPress={toggle} style={[styles.langPill, style]} activeOpacity={0.8}>
      <SText variant="labelSm" color={Colors.primary} style={{ fontWeight: '600' }}>
        {LANGUAGE_CODES[language]}
      </SText>
    </TouchableOpacity>
  );
}

// ---------------------------------------------------------------------------
// WaveformAnimation — the organic sage/peach wave (RN Animated version)
// ---------------------------------------------------------------------------
export function WaveformAnimation({ style }: { style?: ViewStyle }) {
  const anim = useRef(new Animated.Value(0)).current;

  useEffect(() => {
    Animated.loop(
      Animated.sequence([
        Animated.timing(anim, { toValue: 1, duration: 3000, useNativeDriver: true }),
        Animated.timing(anim, { toValue: 0, duration: 3000, useNativeDriver: true }),
      ]),
    ).start();
  }, [anim]);

  const translateY1 = anim.interpolate({ inputRange: [0, 1], outputRange: [0, -10] });
  const translateY2 = anim.interpolate({ inputRange: [0, 1], outputRange: [0, 8] });

  return (
    <View style={[styles.waveContainer, style]}>
      <Animated.View style={[styles.waveLine, styles.waveSage, { transform: [{ translateY: translateY1 }] }]} />
      <Animated.View style={[styles.waveLine, styles.wavePeach, { transform: [{ translateY: translateY2 }] }]} />
    </View>
  );
}

// ---------------------------------------------------------------------------
// BottomNav
// ---------------------------------------------------------------------------
import { useRouter, usePathname } from 'expo-router';

type IoniconName = React.ComponentProps<typeof Ionicons>['name'];

interface NavItem {
  path: string;
  icon: IoniconName;
  iconActive: IoniconName;
  label: string;
}

const NAV_ITEMS: NavItem[] = [
  { path: '/chat', icon: 'chatbubble-ellipses-outline', iconActive: 'chatbubble-ellipses', label: 'Chat' },
  { path: '/conversations', icon: 'time-outline', iconActive: 'time', label: 'History' },
  { path: '/memory', icon: 'sparkles-outline', iconActive: 'sparkles', label: 'Memory' },
];

export function BottomNav() {
  const router = useRouter();
  const pathname = usePathname();

  return (
    <View style={styles.navContainer}>
      <View style={styles.navPill}>
        {NAV_ITEMS.map((item) => {
          const isActive = pathname === item.path || pathname.startsWith(item.path + '/');
          return (
            <TouchableOpacity
              key={item.path}
              onPress={() => router.push(item.path as any)}
              style={[styles.navItem, isActive && styles.navItemActive]}
              activeOpacity={0.8}
            >
              <Ionicons
                name={isActive ? item.iconActive : item.icon}
                size={24}
                color={isActive ? Colors.inverseOnSurface : Colors.inverseOnSurface + '99'}
              />
            </TouchableOpacity>
          );
        })}
      </View>
    </View>
  );
}

// ---------------------------------------------------------------------------
// SettingsRow
// ---------------------------------------------------------------------------
interface SettingsRowProps {
  label: string;
  value?: string;
  onPress?: () => void;
  icon?: IoniconName;
  style?: ViewStyle;
}

export function SettingsRow({ label, value, onPress, icon, style }: SettingsRowProps) {
  return (
    <TouchableOpacity
      onPress={onPress}
      activeOpacity={onPress ? 0.7 : 1}
      style={[styles.settingsRow, style]}
    >
      <View style={styles.settingsRowLeft}>
        {icon && (
          <Ionicons name={icon} size={16} color={Colors.onSurfaceVariant} style={{ marginRight: 8 }} />
        )}
        <SText variant="labelSm" color={Colors.onSurfaceVariant} style={{ textTransform: 'uppercase', letterSpacing: 1 }}>
          {label}
        </SText>
      </View>
      {value && (
        <SText variant="bodySm" color={Colors.onSurface} style={{ fontWeight: '500' }}>
          {value}
        </SText>
      )}
    </TouchableOpacity>
  );
}

// ---------------------------------------------------------------------------
// Styles
// ---------------------------------------------------------------------------
const styles = StyleSheet.create({
  inputContainer: {
    backgroundColor: Colors.surfaceContainerLowest,
    borderRadius: Radii.full,
    flexDirection: 'row',
    alignItems: 'center',
    paddingHorizontal: 6,
    paddingVertical: 6,
  },
  micButton: {
    width: 44,
    height: 44,
    borderRadius: 22,
    backgroundColor: Colors.primary,
    alignItems: 'center',
    justifyContent: 'center',
  },
  textInput: {
    flex: 1,
    paddingHorizontal: 12,
    ...Typography.bodySm,
    color: Colors.onSurface,
  },
  sendButton: {
    width: 40,
    height: 40,
    borderRadius: 20,
    alignItems: 'center',
    justifyContent: 'center',
  },
  centeredState: {
    flex: 1,
    alignItems: 'center',
    justifyContent: 'center',
    padding: Spacing.xl,
  },
  retryButton: {
    marginTop: Spacing.md,
    paddingHorizontal: Spacing.lg,
    paddingVertical: Spacing.sm,
    borderRadius: Radii.full,
    backgroundColor: Colors.primaryFixed,
  },
  langPill: {
    paddingHorizontal: 10,
    paddingVertical: 4,
    borderRadius: Radii.full,
    backgroundColor: Colors.surfaceContainerLow,
    alignItems: 'center',
    justifyContent: 'center',
  },
  waveContainer: {
    height: 80,
    width: '100%',
    alignItems: 'center',
    justifyContent: 'center',
    overflow: 'hidden',
  },
  waveLine: {
    position: 'absolute',
    width: '85%',
    height: 3,
    borderRadius: 2,
  },
  waveSage: {
    backgroundColor: Colors.primaryContainer,
    top: 36,
  },
  wavePeach: {
    backgroundColor: Colors.secondaryContainer,
    top: 44,
  },
  navContainer: {
    position: 'absolute',
    bottom: 0,
    left: 0,
    right: 0,
    paddingBottom: 24,
    paddingHorizontal: 24,
    alignItems: 'center',
    pointerEvents: 'box-none',
  },
  navPill: {
    backgroundColor: Colors.inverseSurface,
    borderRadius: Radii.full,
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    paddingHorizontal: 24,
    paddingVertical: 10,
    gap: 32,
    shadowColor: '#1a1918',
    shadowOffset: { width: 0, height: 12 },
    shadowOpacity: 0.18,
    shadowRadius: 24,
    elevation: 12,
  },
  navItem: {
    width: 44,
    height: 44,
    borderRadius: 22,
    alignItems: 'center',
    justifyContent: 'center',
  },
  navItemActive: {
    backgroundColor: 'rgba(255,255,255,0.12)',
  },
  settingsRow: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    paddingHorizontal: 12,
    paddingVertical: 8,
    borderRadius: 12,
    backgroundColor: Colors.surfaceContainerLow + 'B3',
  },
  settingsRowLeft: {
    flexDirection: 'row',
    alignItems: 'center',
  },
});
