import { Pressable, StyleSheet, Text, View } from 'react-native';

import { SERIF } from '@/theme/fonts';
import type { RoomTokens } from '@/theme/rooms';

/** ‹ 2026 › */
export function YearSwitcher({
  years,
  year,
  onChange,
  tokens,
}: {
  years: number[];
  year: number;
  onChange: (year: number) => void;
  tokens: RoomTokens;
}) {
  const index = years.indexOf(year);
  const arrow = (label: string, glyph: string, target: number | undefined) => {
    const disabled = target === undefined;
    return (
      <Pressable
        accessibilityRole="button"
        accessibilityLabel={label}
        accessibilityState={{ disabled }}
        disabled={disabled}
        onPress={() => target !== undefined && onChange(target)}
        style={[styles.arrow, disabled && styles.disabled]}
      >
        <Text style={[styles.glyph, { color: tokens.text }]}>{glyph}</Text>
      </Pressable>
    );
  };

  return (
    <View style={styles.row}>
      {arrow('Previous year', '‹', years[index - 1])}
      <Text style={[styles.year, { color: tokens.text }]}>{year}</Text>
      {arrow('Next year', '›', years[index + 1])}
    </View>
  );
}

const styles = StyleSheet.create({
  row: { flexDirection: 'row', alignItems: 'center', justifyContent: 'center' },
  arrow: { width: 48, height: 48, alignItems: 'center', justifyContent: 'center' },
  disabled: { opacity: 0.25 },
  glyph: { fontSize: 32, lineHeight: 36 },
  year: { fontFamily: SERIF, fontSize: 26, minWidth: 80, textAlign: 'center' },
});
