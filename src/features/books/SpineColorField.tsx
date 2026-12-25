import { Pressable, StyleSheet, Text, View } from 'react-native';

import { ColorPickerButton } from '@/components/ColorPickerButton';
import { TextButton } from '@/features/auth/formParts';
import { bookColor, spineColor } from '@/features/shelf/spineColor';
import { roomFor } from '@/theme/rooms';
import { SPINE_SWATCHES } from '@/theme/spineSwatches';

import type { Book } from './types';

const { tokens } = roomFor();

/** The book's spine color, picked from swatches or the phone's color picker. `onChange` gets null to go back to the original. */
export function SpineColorField({ book, onChange }: { book: Book; onChange: (color: string | null) => void }) {
  const current = bookColor(book, tokens.spineColors);
  const original = spineColor(book.id, tokens.spineColors);

  const pick = (color: string) => {
    if (color !== current) onChange(color === original ? null : color);
  };

  return (
    <>
      <Text style={styles.label}>Spine color</Text>
      <View style={styles.swatches}>
        {SPINE_SWATCHES.map(({ color, name }) => (
          <Pressable
            key={color}
            accessibilityRole="button"
            accessibilityLabel={name}
            accessibilityState={{ selected: color === current }}
            // The web drops accessibilityState.
            aria-pressed={color === current}
            onPress={() => pick(color)}
            style={styles.cell}
          >
            <View style={[styles.ring, color === current && styles.ringSelected]}>
              <View style={[styles.swatch, { backgroundColor: color }]} />
            </View>
          </Pressable>
        ))}
      </View>
      <ColorPickerButton
        label="Any color"
        value={current}
        selected={SPINE_SWATCHES.every(({ color }) => color !== current)}
        onPick={pick}
      />
      {current !== original && (
        <TextButton title="Use the original color" onPress={() => pick(original)} color={tokens.text} />
      )}
    </>
  );
}

const styles = StyleSheet.create({
  label: { fontSize: 14, marginTop: 8, color: tokens.text },
  // Six to a row at every width.
  swatches: { flexDirection: 'row', flexWrap: 'wrap', maxWidth: 336 },
  cell: { width: `${100 / 6}%`, minHeight: 48, alignItems: 'center', justifyContent: 'center' },
  ring: { padding: 2, borderWidth: 2, borderRadius: 999, borderColor: 'transparent' },
  ringSelected: { borderColor: tokens.light },
  // The edge keeps dark colors visible on the wall.
  swatch: { width: 36, height: 36, borderRadius: 18, borderWidth: 1, borderColor: tokens.textMuted },
});
