export const colors = {
  primary: '#4f46e5',
  primaryLight: '#eef2ff',
  primaryMuted: '#c7d2fe',
  success: '#22c55e',
  successLight: '#dcfce7',
  successDark: '#166534',
  warning: '#f97316',
  warningLight: '#fff7ed',
  error: '#ef4444',
  errorLight: '#fee2e2',
  errorDark: '#991b1b',
  yellow: '#eab308',
  white: '#ffffff',
  background: '#f5f5f5',
  card: '#ffffff',
  border: '#f0f0f0',
  textPrimary: '#111111',
  textSecondary: '#666666',
  textMuted: '#999999',
  mono: '#333333',
};

export const spacing = {
  xs: 4,
  sm: 8,
  md: 12,
  lg: 16,
  xl: 20,
  xxl: 24,
};

export const radius = {
  sm: 6,
  md: 10,
  lg: 14,
};

export const font = {
  sm: 11,
  md: 13,
  lg: 15,
  xl: 18,
  xxl: 22,
};

export const shadow = {
  elevation: 2,
};

// ── Reusable shared styles ──────────────────────────────

import { StyleSheet } from 'react-native';

export const shared = StyleSheet.create({
  container: {
    flex: 1,
    backgroundColor: colors.background,
    padding: spacing.lg,
  },
  card: {
    backgroundColor: colors.card,
    borderRadius: radius.md,
    padding: spacing.lg,
    marginBottom: spacing.md,
    elevation: shadow.elevation,
  },
  sectionTitle: {
    fontSize: font.md,
    fontWeight: '700',
    color: colors.primary,
    marginBottom: spacing.md,
  },
  row: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    paddingVertical: spacing.xs + 1,
  },
  label: {
    fontSize: font.md,
    color: colors.textSecondary,
    flex: 1,
  },
  value: {
    fontSize: font.md,
    color: colors.textPrimary,
    flex: 2,
    textAlign: 'right',
  },
  mono: {
    fontFamily: 'monospace',
    fontSize: font.sm,
    color: colors.mono,
  },
  badge: {
    paddingHorizontal: spacing.sm,
    paddingVertical: spacing.xs - 1,
    borderRadius: radius.sm,
    fontSize: font.sm,
  },
  primaryBtn: {
    backgroundColor: colors.primary,
    padding: spacing.md,
    borderRadius: radius.md,
    alignItems: 'center',
    marginTop: spacing.md,
  },
  primaryBtnText: {
    color: colors.white,
    fontWeight: '600',
    fontSize: font.lg,
  },
  dangerBtn: {
    backgroundColor: colors.error,
    padding: spacing.md,
    borderRadius: radius.md,
    alignItems: 'center',
    marginTop: spacing.md,
  },
  emptyCenter: {
    flex: 1,
    justifyContent: 'center',
    alignItems: 'center',
    padding: spacing.xxl * 2,
  },
  emptyText: {
    fontSize: font.lg,
    fontWeight: '600',
    color: colors.textSecondary,
    textAlign: 'center',
  },
  emptySubText: {
    fontSize: font.md,
    color: colors.textMuted,
    textAlign: 'center',
    marginTop: spacing.sm,
  },
  naText: {
    fontSize: font.md,
    color: colors.textMuted,
    fontStyle: 'italic',
  },
  divider: {
    height: 0.5,
    backgroundColor: colors.border,
    marginVertical: spacing.xs,
  },
});