import { StyleSheet } from 'react-native';
import { colors, radius, spacing } from '@fitness/theme';

/** Shared styles for the auth screens (tokens only — no shared UI components, per ADR-003). */
export const authStyles = StyleSheet.create({
  container: {
    flex: 1,
    justifyContent: 'center',
    gap: spacing.md,
    padding: spacing.lg,
    backgroundColor: colors.background,
  },
  title: { fontSize: 24, fontWeight: '600', color: colors.foreground },
  subtitle: { fontSize: 14, color: colors.muted },
  field: { gap: spacing.xs },
  label: { fontSize: 13, fontWeight: '500', color: colors.foreground },
  input: {
    borderWidth: 1,
    borderColor: colors.border,
    borderRadius: radius.md,
    paddingHorizontal: spacing.md,
    paddingVertical: spacing.sm,
    fontSize: 15,
    color: colors.foreground,
  },
  button: {
    backgroundColor: colors.foreground,
    borderRadius: radius.md,
    paddingVertical: spacing.md,
    alignItems: 'center',
    marginTop: spacing.sm,
  },
  buttonDisabled: { opacity: 0.6 },
  buttonText: { color: colors.background, fontWeight: '600', fontSize: 15 },
  link: { color: colors.muted, fontSize: 13 },
  error: { color: '#dc2626', fontSize: 13 },
});
