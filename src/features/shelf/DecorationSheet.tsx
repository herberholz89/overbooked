import { Modal, Pressable, StyleSheet, Text, View } from 'react-native';

import { PrimaryButton, TextButton, wallButton } from '@/features/auth/formParts';
import type { Decoration, DecorLook, Variant } from '@/features/rewards/decorations';
import { SERIF } from '@/theme/fonts';
import { roomFor } from '@/theme/rooms';

const { tokens } = roomFor();
const SIZES: { variant: Variant; label: string }[] = [
  { variant: 's', label: 'Small' },
  { variant: 'm', label: 'Medium' },
  { variant: 'l', label: 'Large' },
];

/**
 * What a tap on a decoration on a shelf opens: its size, mirroring, and taking this copy off. Sizes
 * that wouldn't fit where it stands are disabled. Every change is saved as it's made.
 */
export function DecorationSheet({
  visible,
  decoration,
  look,
  fits,
  onLook,
  onRemove,
  onClose,
}: {
  visible: boolean;
  decoration: Decoration;
  look: DecorLook;
  fits: Record<Variant, boolean>;
  onLook: (look: DecorLook) => void;
  onRemove: () => void;
  onClose: () => void;
}) {
  const variant = look.variant ?? 'm';
  const mirrored = !!look.mirrored;
  return (
    <Modal visible={visible} transparent animationType="slide" onRequestClose={onClose}>
      <Pressable style={styles.backdrop} onPress={onClose} accessibilityLabel="Close" />
      <View style={styles.sheet}>
        <Text style={styles.heading} accessibilityRole="header">
          {decoration.name}
        </Text>

        <View style={styles.row}>
          {SIZES.map(({ variant: v, label }) => {
            const selected = v === variant;
            const disabled = !selected && !fits[v];
            return (
              <Pressable
                key={v}
                accessibilityRole="button"
                accessibilityLabel={label}
                accessibilityState={{ selected, disabled }}
                disabled={disabled}
                onPress={() => !selected && onLook({ variant: v })}
                style={[styles.size, selected && styles.sizeSelected, disabled && styles.sizeDisabled]}
              >
                <Text style={[styles.sizeText, selected && styles.sizeTextSelected]}>{label}</Text>
              </Pressable>
            );
          })}
        </View>

        <Pressable
          accessibilityRole="switch"
          accessibilityLabel="Mirror"
          accessibilityState={{ checked: mirrored }}
          onPress={() => onLook({ mirrored: !mirrored })}
          style={styles.toggle}
        >
          <Text style={styles.toggleText}>Mirror</Text>
          <View style={[styles.track, mirrored && styles.trackOn]}>
            <View style={[styles.knob, mirrored && styles.knobOn]} />
          </View>
        </Pressable>

        <TextButton title="Take off the shelf" onPress={onRemove} color={tokens.textMuted} />
        <PrimaryButton title="Done" onPress={onClose} {...wallButton} />
      </View>
    </Modal>
  );
}

const styles = StyleSheet.create({
  backdrop: { flex: 1 },
  sheet: {
    backgroundColor: tokens.wallShade,
    borderTopLeftRadius: 16,
    borderTopRightRadius: 16,
    padding: 24,
    paddingBottom: 40,
    gap: 16,
    maxWidth: 560,
    width: '100%',
    alignSelf: 'center',
  },
  heading: { fontFamily: SERIF, fontSize: 22, color: tokens.text },
  row: { flexDirection: 'row', gap: 8 },
  size: {
    flex: 1,
    paddingVertical: 10,
    borderRadius: 8,
    borderWidth: 1,
    borderColor: tokens.textMuted,
    alignItems: 'center',
  },
  sizeSelected: { backgroundColor: tokens.light, borderColor: tokens.light },
  sizeDisabled: { opacity: 0.35 },
  sizeText: { color: tokens.text, fontSize: 15 },
  sizeTextSelected: { color: tokens.wall, fontWeight: '600' },
  toggle: { flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between', paddingVertical: 4 },
  toggleText: { color: tokens.text, fontSize: 16 },
  track: { width: 44, height: 26, borderRadius: 13, backgroundColor: tokens.wall, padding: 3 },
  trackOn: { backgroundColor: tokens.light },
  knob: { width: 20, height: 20, borderRadius: 10, backgroundColor: tokens.textMuted },
  knobOn: { backgroundColor: tokens.wall, alignSelf: 'flex-end' },
});
