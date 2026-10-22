import { Pressable, StyleSheet, Text, TextInput, View } from 'react-native';
import { colors, radius, spacing } from '@fitness/theme';
import { type FieldDef, formatOption } from './steps';

export function Field({
  def,
  value,
  onChange,
  error,
}: {
  def: FieldDef;
  value: unknown;
  onChange: (value: unknown) => void;
  error?: string;
}) {
  function renderControl() {
    switch (def.type) {
      case 'date':
      case 'text': {
        const v = (value as string | undefined) ?? '';
        return (
          <TextInput
            style={styles.input}
            value={v}
            placeholder={def.type === 'date' ? 'YYYY-MM-DD' : undefined}
            placeholderTextColor={colors.muted}
            autoCapitalize="none"
            onChangeText={(t) => onChange(t === '' ? undefined : t)}
          />
        );
      }
      case 'number': {
        const v = value === undefined || value === null ? '' : String(value);
        return (
          <TextInput
            style={styles.input}
            value={v}
            keyboardType="numeric"
            placeholderTextColor={colors.muted}
            onChangeText={(t) => onChange(t === '' ? undefined : Number(t))}
          />
        );
      }
      case 'boolean': {
        const checked = Boolean(value);
        return (
          <Pressable
            style={[styles.chip, checked && styles.chipActive]}
            onPress={() => onChange(!checked)}
            accessibilityRole="checkbox"
            accessibilityState={{ checked }}
          >
            <Text style={checked ? styles.chipActiveText : styles.chipText}>
              {checked ? '✓ Yes' : 'No'}
            </Text>
          </Pressable>
        );
      }
      case 'select': {
        const numeric = typeof def.options?.[0] === 'number';
        const current = value === undefined ? '' : String(value);
        return (
          <View style={styles.chipRow}>
            {def.options?.map((opt) => {
              const key = String(opt);
              const active = current === key;
              return (
                <Pressable
                  key={key}
                  style={[styles.chip, active && styles.chipActive]}
                  onPress={() => onChange(numeric ? Number(opt) : opt)}
                  accessibilityRole="radio"
                  accessibilityState={{ selected: active }}
                >
                  <Text style={active ? styles.chipActiveText : styles.chipText}>
                    {formatOption(opt)}
                  </Text>
                </Pressable>
              );
            })}
          </View>
        );
      }
      case 'multiselect': {
        const selected = (value as string[] | undefined) ?? [];
        return (
          <View style={styles.chipRow}>
            {def.options?.map((opt) => {
              const key = String(opt);
              const active = selected.includes(key);
              return (
                <Pressable
                  key={key}
                  style={[styles.chip, active && styles.chipActive]}
                  onPress={() =>
                    onChange(active ? selected.filter((v) => v !== key) : [...selected, key])
                  }
                  accessibilityRole="checkbox"
                  accessibilityState={{ checked: active }}
                >
                  <Text style={active ? styles.chipActiveText : styles.chipText}>
                    {formatOption(opt)}
                  </Text>
                </Pressable>
              );
            })}
          </View>
        );
      }
    }
  }

  return (
    <View style={styles.field}>
      <Text style={styles.label}>
        {def.label}
        {def.required ? ' *' : ''}
      </Text>
      {renderControl()}
      {error ? <Text style={styles.error}>{error}</Text> : null}
    </View>
  );
}

const styles = StyleSheet.create({
  field: { gap: spacing.xs, marginBottom: spacing.md },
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
  chipRow: { flexDirection: 'row', flexWrap: 'wrap', gap: spacing.xs },
  chip: {
    borderWidth: 1,
    borderColor: colors.border,
    borderRadius: radius.md,
    paddingHorizontal: spacing.md,
    paddingVertical: spacing.sm,
    backgroundColor: colors.background,
  },
  chipActive: { backgroundColor: colors.foreground, borderColor: colors.foreground },
  chipText: { color: colors.foreground, fontSize: 14 },
  chipActiveText: { color: colors.background, fontSize: 14 },
  error: { color: '#dc2626', fontSize: 13 },
});
