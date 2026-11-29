import React, { type ReactNode } from 'react';
import { View, type ViewStyle, StyleSheet } from 'react-native';
import { Colors, Radii, Spacing, Shadows } from '../config/theme';

interface CardProps {
  children: ReactNode;
  style?: ViewStyle;
  variant?: 'default' | 'tinted' | 'elevated';
}

export function Card({ children, style, variant = 'default' }: CardProps) {
  const bg =
    variant === 'tinted'
      ? Colors.surfaceContainerLow
      : Colors.surfaceContainerLowest;

  return (
    <View
      style={[
        styles.base,
        { backgroundColor: bg },
        variant === 'elevated' && Shadows.floating,
        style,
      ]}
    >
      {children}
    </View>
  );
}

const styles = StyleSheet.create({
  base: {
    borderRadius: Radii.default,
    padding: Spacing.lg,
    ...Shadows.card,
  },
});
