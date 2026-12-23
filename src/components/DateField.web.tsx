import { StyleSheet, Text } from 'react-native';

import { EARLIEST_FINISH } from '@/features/books/bookRules';
import { SYSTEM_WEB } from '@/theme/fonts';
import { roomFor } from '@/theme/rooms';

import type { DateFieldProps } from './DateField';

const { tokens } = roomFor();

/** Web: a real date input, so iOS Safari shows its date wheel. */
export function DateField({ label, value, onChange, max, onBlur }: DateFieldProps) {
  return (
    <>
      <Text style={styles.label}>{label}</Text>
      <input
        type="date"
        aria-label={label}
        value={value}
        min={EARLIEST_FINISH}
        max={max}
        onChange={(e) => onChange(e.target.value)}
        onBlur={onBlur}
        style={{
          border: `1px solid ${tokens.textMuted}`,
          borderRadius: 8,
          padding: 12,
          fontSize: 16,
          fontFamily: SYSTEM_WEB,
          background: tokens.wallShade,
          color: tokens.text,
          // The date wheel and calendar icon in the wall's dark look.
          colorScheme: 'dark',
        }}
      />
    </>
  );
}

const styles = StyleSheet.create({ label: { fontSize: 14, marginTop: 8, color: tokens.text } });
