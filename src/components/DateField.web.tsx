import { StyleSheet, Text } from 'react-native';

import { SYSTEM_WEB } from '@/theme/fonts';
import { roomFor } from '@/theme/rooms';

import type { DateFieldProps } from './DateField';

const { tokens } = roomFor();

/** Web: a real date input, so iOS Safari shows its date wheel. */
export function DateField({ label, value, onChange, max, tone, onBlur }: DateFieldProps) {
  const onWall = tone === 'wall';
  return (
    <>
      <Text style={[styles.label, onWall && { color: tokens.text }]}>{label}</Text>
      <input
        type="date"
        aria-label={label}
        value={value}
        max={max}
        onChange={(e) => onChange(e.target.value)}
        onBlur={onBlur}
        style={{
          border: `1px solid ${onWall ? tokens.textMuted : '#999'}`,
          borderRadius: 8,
          padding: 12,
          fontSize: 16,
          fontFamily: SYSTEM_WEB,
          background: onWall ? tokens.wallShade : 'transparent',
          color: onWall ? tokens.text : 'inherit',
          // The date wheel and calendar icon in the wall's dark look.
          colorScheme: onWall ? 'dark' : undefined,
        }}
      />
    </>
  );
}

const styles = StyleSheet.create({ label: { fontSize: 14, marginTop: 8 } });
