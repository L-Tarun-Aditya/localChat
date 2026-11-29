// Serene Breath Design System — Theme Constants
// All values are sourced directly from the DESIGN.md specification.
// Do not scatter raw values throughout the codebase — import from here.

export const Colors = {
  // Surface family
  surface: '#fdf8f6',
  surfaceDim: '#ddd9d7',
  surfaceBright: '#fdf8f6',
  surfaceContainerLowest: '#ffffff',
  surfaceContainerLow: '#f7f3f0',
  surfaceContainer: '#f2edeb',
  surfaceContainerHigh: '#ece7e5',
  surfaceContainerHighest: '#e6e2df',

  // On-surface
  onSurface: '#1c1b1a',
  onSurfaceVariant: '#404943',

  // Inverse
  inverseSurface: '#31302f',
  inverseOnSurface: '#f4f0ee',

  // Outline
  outline: '#707973',
  outlineVariant: '#bfc9c1',

  // Primary — Deep Sage / Herb
  primary: '#115238',
  onPrimary: '#ffffff',
  primaryContainer: '#2e6b4f',
  onPrimaryContainer: '#a9e9c6',
  inversePrimary: '#95d4b2',
  primaryFixed: '#b0f1cd',
  primaryFixedDim: '#95d4b2',
  onPrimaryFixed: '#002113',
  onPrimaryFixedVariant: '#0e5137',
  surfaceTint: '#2c694d',

  // Secondary — Terracotta
  secondary: '#994619',
  onSecondary: '#ffffff',
  secondaryContainer: '#ff9561',
  onSecondaryContainer: '#752d00',
  secondaryFixed: '#ffdbcc',
  secondaryFixedDim: '#ffb694',
  onSecondaryFixed: '#351000',
  onSecondaryFixedVariant: '#7a2f01',

  // Tertiary
  tertiary: '#3c4c43',
  onTertiary: '#ffffff',
  tertiaryContainer: '#54645b',
  onTertiaryContainer: '#cee0d4',
  tertiaryFixed: '#d5e7db',
  tertiaryFixedDim: '#b9cbbf',
  onTertiaryFixed: '#101f17',
  onTertiaryFixedVariant: '#3a4a42',

  // Error
  error: '#ba1a1a',
  onError: '#ffffff',
  errorContainer: '#ffdad6',
  onErrorContainer: '#93000a',

  // Background
  background: '#fdf8f6',
  onBackground: '#1c1b1a',
  surfaceVariant: '#e6e2df',
} as const;

export const Typography = {
  displayLg: {
    fontFamily: 'PlusJakartaSans_600SemiBold',
    fontSize: 40,
    lineHeight: 52,
    letterSpacing: -0.03 * 40,
    fontWeight: '600' as const,
  },
  headlineLg: {
    fontFamily: 'PlusJakartaSans_600SemiBold',
    fontSize: 30,
    lineHeight: 40,
    letterSpacing: -0.02 * 30,
    fontWeight: '600' as const,
  },
  headlineLgMobile: {
    fontFamily: 'PlusJakartaSans_600SemiBold',
    fontSize: 26,
    lineHeight: 34,
    letterSpacing: -0.02 * 26,
    fontWeight: '600' as const,
  },
  headlineMd: {
    fontFamily: 'PlusJakartaSans_500Medium',
    fontSize: 22,
    lineHeight: 32,
    letterSpacing: -0.01 * 22,
    fontWeight: '500' as const,
  },
  bodyLg: {
    fontFamily: 'PlusJakartaSans_400Regular',
    fontSize: 18,
    lineHeight: 30,
    letterSpacing: 0,
    fontWeight: '400' as const,
  },
  bodyMd: {
    fontFamily: 'PlusJakartaSans_400Regular',
    fontSize: 16,
    lineHeight: 26,
    letterSpacing: 0,
    fontWeight: '400' as const,
  },
  bodySm: {
    fontFamily: 'PlusJakartaSans_400Regular',
    fontSize: 14,
    lineHeight: 22,
    letterSpacing: 0.01 * 14,
    fontWeight: '400' as const,
  },
  labelMd: {
    fontFamily: 'PlusJakartaSans_500Medium',
    fontSize: 14,
    lineHeight: 20,
    letterSpacing: 0.02 * 14,
    fontWeight: '500' as const,
  },
  labelSm: {
    fontFamily: 'PlusJakartaSans_500Medium',
    fontSize: 12,
    lineHeight: 16,
    letterSpacing: 0.03 * 12,
    fontWeight: '500' as const,
  },
} as const;

export const Spacing = {
  xs: 6,    // 0.375rem
  sm: 12,   // 0.75rem
  gutter: 16, // 1rem
  margin: 24, // 1.5rem
  md: 20,   // 1.25rem
  lg: 28,   // 1.75rem
  xl: 40,   // 2.5rem
} as const;

export const Radii = {
  sm: 8,     // 0.5rem
  default: 16, // 1rem
  md: 24,   // 1.5rem
  lg: 32,   // 2rem
  xl: 48,   // 3rem
  full: 9999,
} as const;

export const Shadows = {
  // Soft ambient elevation for floating surfaces
  floating: {
    shadowColor: '#1a1918',
    shadowOffset: { width: 0, height: 4 },
    shadowOpacity: 0.06,
    shadowRadius: 16,
    elevation: 4,
  },
  card: {
    shadowColor: '#1a1918',
    shadowOffset: { width: 0, height: 2 },
    shadowOpacity: 0.04,
    shadowRadius: 8,
    elevation: 2,
  },
} as const;

export type ColorKey = keyof typeof Colors;
export type TypographyKey = keyof typeof Typography;
