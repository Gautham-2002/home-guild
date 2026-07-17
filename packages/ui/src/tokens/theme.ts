/**
 * KaamWala Design Tokens
 *
 * Single source of truth for all visual design decisions.
 * Lock these values in Week 1 — changes here ripple through every screen.
 *
 * Styling approach: StyleSheet API + theme tokens (Option B)
 * No NativeWind — zero build overhead, bulletproof cross-Android compatibility.
 */

export const theme = {
  colors: {
    // Brand
    primary: '#2563EB',       // Blue — trust, reliability
    primaryLight: '#EFF6FF',
    secondary: '#16A34A',     // Green — success, money
    secondaryLight: '#F0FDF4',

    // Semantic
    error: '#DC2626',
    errorLight: '#FEF2F2',
    warning: '#D97706',
    warningLight: '#FFFBEB',
    info: '#0891B2',
    infoLight: '#E0F2FE',

    // Neutrals
    text: {
      primary: '#111827',
      secondary: '#6B7280',
      disabled: '#D1D5DB',
      inverse: '#FFFFFF',
      link: '#2563EB',
    },
    background: {
      primary: '#FFFFFF',
      secondary: '#F9FAFB',
      tertiary: '#F3F4F6',
    },
    border: '#E5E7EB',
    borderFocus: '#2563EB',

    // Overlay
    overlay: 'rgba(0, 0, 0, 0.5)',

    // Job status badge colors — matches JobStatus enum from shared-types
    status: {
      posted:      { bg: '#EFF6FF', text: '#2563EB' },
      bidding:     { bg: '#FEF9C3', text: '#854D0E' },
      matched:     { bg: '#F0FDF4', text: '#166534' },
      in_progress: { bg: '#FEF3C7', text: '#92400E' },
      completed:   { bg: '#D1FAE5', text: '#065F46' },
      disputed:    { bg: '#FEE2E2', text: '#991B1B' },
      cancelled:   { bg: '#F3F4F6', text: '#6B7280' },
      expired:     { bg: '#F3F4F6', text: '#6B7280' },
    },

    // KYC status badge colors
    kycStatus: {
      pending:   { bg: '#FEF9C3', text: '#854D0E' },
      in_review: { bg: '#EFF6FF', text: '#2563EB' },
      approved:  { bg: '#D1FAE5', text: '#065F46' },
      rejected:  { bg: '#FEE2E2', text: '#991B1B' },
    },
  },

  spacing: {
    xs:  4,
    sm:  8,
    md:  16,
    lg:  24,
    xl:  32,
    xxl: 48,
  },

  typography: {
    // System font stack — no custom fonts (adds app size + load time)
    // San Francisco on iOS, Roboto on Android
    sizes: {
      xs:   12,
      sm:   14,
      base: 16,
      lg:   18,
      xl:   20,
      '2xl': 24,
      '3xl': 30,
    },
    weights: {
      normal:   '400' as const,
      medium:   '500' as const,
      semibold: '600' as const,
      bold:     '700' as const,
    },
    lineHeights: {
      tight:  1.25,
      normal: 1.5,
      loose:  1.75,
    },
  },

  radii: {
    sm:   6,
    md:   10,
    lg:   16,
    xl:   24,
    full: 9999,
  },

  shadows: {
    sm: {
      shadowColor: '#000',
      shadowOffset: { width: 0, height: 1 },
      shadowOpacity: 0.05,
      shadowRadius: 2,
      elevation: 2,
    },
    md: {
      shadowColor: '#000',
      shadowOffset: { width: 0, height: 2 },
      shadowOpacity: 0.1,
      shadowRadius: 4,
      elevation: 4,
    },
    lg: {
      shadowColor: '#000',
      shadowOffset: { width: 0, height: 4 },
      shadowOpacity: 0.15,
      shadowRadius: 8,
      elevation: 8,
    },
  },

  // Bottom navigation bar height (accounts for safe area on most devices)
  tabBarHeight: 56,

  // Header heights
  headerHeight: {
    default: 56,
    large:   96,
  },
} as const;

export type Theme = typeof theme;
export type ThemeColors = typeof theme.colors;
export type StatusKey = keyof typeof theme.colors.status;
