import { Pressable, StyleSheet, Text, View } from 'react-native';

import { roomFor } from '@/theme/rooms';

import type { BookFormat } from './types';

const { tokens } = roomFor();

const FORMATS: { value: BookFormat; label: string }[] = [
  { value: 'print', label: 'Print' },
  { value: 'ebook', label: 'Ebook' },
  { value: 'audiobook', label: 'Audiobook' },
];

/** A pill that can be selected, on the room's wall. */
export function Option({ label, selected, onPress }: { label: string; selected: boolean; onPress: () => void }) {
  return (
    <Pressable
      accessibilityRole="button"
      accessibilityState={{ selected }}
      onPress={onPress}
      style={[styles.option, selected && styles.optionSelected]}
    >
      <Text style={[styles.optionText, selected && styles.optionTextSelected]}>{label}</Text>
    </Pressable>
  );
}

/** Print, Ebook or Audiobook. */
export function FormatOptions({ value, onChange }: { value: BookFormat; onChange: (format: BookFormat) => void }) {
  return (
    <View style={styles.row}>
      {FORMATS.map((f) => (
        <Option key={f.value} label={f.label} selected={value === f.value} onPress={() => onChange(f.value)} />
      ))}
    </View>
  );
}

export const optionRowStyle = { flexDirection: 'row', gap: 8, marginTop: 8, flexWrap: 'wrap' } as const;

const styles = StyleSheet.create({
  row: optionRowStyle,
  option: { borderWidth: 1, borderRadius: 999, paddingVertical: 8, paddingHorizontal: 16, borderColor: tokens.textMuted },
  optionSelected: { backgroundColor: tokens.light, borderColor: tokens.light },
  optionText: { fontSize: 15, color: tokens.text },
  optionTextSelected: { color: tokens.wall },
});
