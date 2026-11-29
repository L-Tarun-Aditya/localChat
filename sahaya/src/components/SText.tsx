import React from 'react';
import { Text, type TextProps, type TextStyle } from 'react-native';
import { Typography, Colors } from '../config/theme';

type TypographyVariant = keyof typeof Typography;

interface STextProps extends TextProps {
  variant?: TypographyVariant;
  color?: string;
}

export function SText({ variant = 'bodyMd', color, style, ...props }: STextProps) {
  const base = Typography[variant] as TextStyle;
  return (
    <Text
      style={[base, { color: color ?? Colors.onSurface }, style]}
      {...props}
    />
  );
}
