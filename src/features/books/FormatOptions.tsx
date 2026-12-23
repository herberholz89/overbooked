import { Pressable, StyleSheet, Text, View } from 'react-native';

import { roomFor } from '@/theme/rooms';

import type { BookFormat } from './types';

const { tokens } = roomFor();

const FORMATS: { value: BookFormat; label: string }[] = [
  { value: 'print', label: 'Print' },
  { value: 'ebook', label: 'Ebook' },
  { value: 'audiobook', label: 'Audiobook' },
];

/** A pill that can be selected. `tone="wall"`: drawn on the room's wall. */
export function Option({
  label,
  selected,
  onPress,
  tone,
}: {
  label: string;
  selected: boolean;
  onPress: () => void;
  tone?: 'wall';
}) {
  const look = tone === 'wall' ? wall : light;
  return (
    <Pressable
      accessibilityRole="button"
      accessibilityState={{ selected }}
      onPress={onPress}
      style={[styles.option, look.option, selected && look.optionSelected]}
    >
      <Text style={[styles.optionText, look.optionText, selected && look.optionTextSelected]}>{label}</Text>
    </Pressable>
  );
}

/** Print, Ebook or Audiobook. */
export function FormatOptions({ value, onChange, tone }: { value: BookFormat; onChange: (format: BookFormat) => void; tone?: 'wall' }) {
  return (
    <View style={styles.row}>
      {FORMATS.map((f) => (
        <Option key={f.value} label={f.label} selected={value === f.value} onPress={() => onChange(f.value)} tone={tone} />
      ))}
    </View>
  );
}

export const optionRowStyle = { flexDirection: 'row', gap: 8, marginTop: 8, flexWrap: 'wrap' } as const;

const styles = StyleSheet.create({
  row: optionRowStyle,
  option: { borderWidth: 1, borderRadius: 999, paddingVertical: 8, paddingHorizontal: 16 },
  optionText: { fontSize: 15 },
});

const light = StyleSheet.create({
  option: { borderColor: '#1f3b3a' },
  optionSelected: { backgroundColor: '#1f3b3a' },
  optionText: { color: '#1f3b3a' },
  optionTextSelected: { color: '#fff' },
});

const wall = StyleSheet.create({
  option: { borderColor: tokens.textMuted },
  optionSelected: { backgroundColor: tokens.light, borderColor: tokens.light },
  optionText: { color: tokens.text },
  optionTextSelected: { color: tokens.wall },
});
