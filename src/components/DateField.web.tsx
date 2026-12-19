import { StyleSheet, Text } from 'react-native';

import { SYSTEM_WEB } from '@/theme/fonts';

import type { DateFieldProps } from './DateField';

/** Web: a real date input, so iOS Safari shows its date wheel. */
export function DateField({ label, value, onChange, max }: DateFieldProps) {
  return (
    <>
      <Text style={styles.label}>{label}</Text>
      <input
        type="date"
        aria-label={label}
        value={value}
        max={max}
        onChange={(e) => onChange(e.target.value)}
        style={{
          border: '1px solid #999',
          borderRadius: 8,
          padding: 12,
          fontSize: 16,
          fontFamily: SYSTEM_WEB,
          background: 'transparent',
          color: 'inherit',
        }}
      />
    </>
  );
}

const styles = StyleSheet.create({ label: { fontSize: 14, marginTop: 8 } });
