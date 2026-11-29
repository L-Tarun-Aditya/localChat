import React from 'react';
import {
  TouchableOpacity,
  ActivityIndicator,
  type ViewStyle,
  type TextStyle,
  StyleSheet,
} from 'react-native';
import { Colors, Typography, Radii, Spacing } from '../config/theme';
import { SText } from './SText';

type ButtonVariant = 'primary' | 'secondary' | 'ghost' | 'danger';

interface ButtonProps {
  label: string;
  onPress: () => void;
  variant?: ButtonVariant;
  loading?: boolean;
  disabled?: boolean;
  fullWidth?: boolean;
  style?: ViewStyle;
}

const STYLES: Record<ButtonVariant, { container: ViewStyle; text: TextStyle }> = {
  primary: {
    container: { backgroundColor: Colors.inverseSurface },
    text: { color: Colors.inverseOnSurface },
  },
  secondary: {
    container: { backgroundColor: Colors.secondaryFixed },
    text: { color: Colors.secondary },
  },
  ghost: {
    container: { backgroundColor: 'transparent' },
    text: { color: Colors.onSurface },
  },
  danger: {
    container: { backgroundColor: Colors.errorContainer },
    text: { color: Colors.error },
  },
};

export function Button({
  label,
  onPress,
  variant = 'primary',
  loading = false,
  disabled = false,
  fullWidth = false,
  style,
}: ButtonProps) {
  const vs = STYLES[variant];
  return (
    <TouchableOpacity
      onPress={onPress}
      disabled={disabled || loading}
      activeOpacity={0.8}
      style={[
        styles.base,
        vs.container,
        fullWidth && { width: '100%' },
        (disabled || loading) && { opacity: 0.5 },
        style,
      ]}
    >
      {loading ? (
        <ActivityIndicator color={vs.text.color as string} size="small" />
      ) : (
        <SText
          variant="labelMd"
          style={[Typography.labelMd, vs.text]}
        >
          {label}
        </SText>
      )}
    </TouchableOpacity>
  );
}

const styles = StyleSheet.create({
  base: {
    height: 52,
    paddingHorizontal: Spacing.lg,
    borderRadius: Radii.full,
    alignItems: 'center',
    justifyContent: 'center',
    flexDirection: 'row',
    gap: 8,
  },
});
