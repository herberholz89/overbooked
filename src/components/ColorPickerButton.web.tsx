import { useEffect, useEffectEvent, useRef } from 'react';
import { StyleSheet, Text, View } from 'react-native';

import { roomFor } from '@/theme/rooms';

import type { ColorPickerButtonProps } from './ColorPickerButton';

const { tokens } = roomFor();

/**
 * Web: a real color input, invisible over the button, so a tap opens the phone's own picker.
 * iOS reports every color passed over, as `input` and `change` alike, and leaves the field once,
 * when the picker closes. So the last color is reported on leaving, or when the page closes first.
 */
function ColorInput({ label, value, onPick }: Pick<ColorPickerButtonProps, 'label' | 'value' | 'onPick'>) {
  const pending = useRef<string | null>(null);
  const report = () => {
    const color = pending.current;
    pending.current = null;
    if (color) onPick(color);
  };
  const reportOnClose = useEffectEvent(report);
  useEffect(() => () => reportOnClose(), []);

  return (
    <input
      type="color"
      aria-label={label}
      defaultValue={value}
      onChange={(e) => {
        pending.current = e.target.value.toLowerCase();
      }}
      onBlur={report}
      style={{ position: 'absolute', inset: 0, width: '100%', height: '100%', opacity: 0, cursor: 'pointer' }}
    />
  );
}

export function ColorPickerButton({ label, value, selected, onPick }: ColorPickerButtonProps) {
  return (
    <View style={[styles.button, selected && styles.selected]}>
      {selected && <View testID="picked-color" style={[styles.dot, { backgroundColor: value }]} />}
      <Text aria-hidden style={styles.text}>
        {label}…
      </Text>
      {/* A new input for each saved color, so it always opens on that one. */}
      <ColorInput key={value} label={label} value={value} onPick={onPick} />
    </View>
  );
}

const styles = StyleSheet.create({
  button: {
    flexDirection: 'row',
    alignItems: 'center',
    alignSelf: 'flex-start',
    gap: 8,
    minHeight: 44,
    marginTop: 4,
    paddingHorizontal: 16,
    borderWidth: 1,
    borderRadius: 999,
    borderColor: tokens.textMuted,
  },
  selected: { borderColor: tokens.light, borderWidth: 2 },
  dot: { width: 20, height: 20, borderRadius: 10, borderWidth: 1, borderColor: tokens.textMuted },
  text: { fontSize: 15, color: tokens.text },
});
