import { useEffect, useEffectEvent, useState } from 'react';
import { StyleSheet, Text, View } from 'react-native';

import { roomFor } from '@/theme/rooms';

import type { ColorPickerButtonProps } from './ColorPickerButton';

const { tokens } = roomFor();

/**
 * Web: a real color input, invisible over the button, so a tap opens the phone's own picker.
 * iOS reports every color passed over, as `input` and `change` alike, and leaves the field once,
 * when the picker closes. So the last color is reported on leaving, or when the page closes first.
 */
export function ColorPickerButton({ label, value, selected, onPick }: ColorPickerButtonProps) {
  /** The color being chosen. Until it's reported, it wins over one saved on another device. */
  const [choosing, setChoosing] = useState<string | null>(null);
  const report = () => {
    if (choosing) onPick(choosing);
  };
  const reportOnClose = useEffectEvent(report);
  useEffect(() => () => reportOnClose(), []);

  return (
    <View style={[styles.button, selected && styles.selected]}>
      {(selected || choosing) && (
        <View testID="picked-color" style={[styles.dot, { backgroundColor: choosing ?? value }]} />
      )}
      <Text aria-hidden style={styles.text}>
        {label}…
      </Text>
      <input
        type="color"
        aria-label={label}
        value={choosing ?? value}
        onChange={(e) => setChoosing(e.target.value.toLowerCase())}
        onBlur={() => {
          report();
          setChoosing(null);
        }}
        style={{ position: 'absolute', inset: 0, width: '100%', height: '100%', opacity: 0, cursor: 'pointer' }}
      />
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
