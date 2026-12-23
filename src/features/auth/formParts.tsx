import { Pressable, StyleSheet, Text, TextInput, type TextInputProps } from 'react-native';

import { roomFor } from '@/theme/rooms';

const { tokens } = roomFor();

/** A labelled text field, drawn on the room's wall like every page. */
export function Field({ label, style, ...props }: TextInputProps & { label: string }) {
  return (
    <>
      <Text style={styles.label}>{label}</Text>
      <TextInput
        accessibilityLabel={label}
        style={[styles.input, style]}
        placeholderTextColor={tokens.textMuted}
        autoCorrect={false}
        {...props}
      />
    </>
  );
}

export function PrimaryButton({
  title,
  onPress,
  disabled,
  background,
  color,
}: {
  title: string;
  onPress: () => void;
  disabled?: boolean;
  /** Other colors than the lamplight button with wall-colored text. */
  background?: string;
  color?: string;
}) {
  return (
    <Pressable
      accessibilityRole="button"
      accessibilityState={{ disabled: !!disabled }}
      disabled={disabled}
      onPress={onPress}
      style={[styles.button, background ? { backgroundColor: background } : null, disabled && styles.buttonDisabled]}
    >
      <Text style={[styles.buttonText, color ? { color } : null]}>{title}</Text>
    </Pressable>
  );
}

export function TextButton({ title, onPress, color }: { title: string; onPress: () => void; color?: string }) {
  return (
    <Pressable accessibilityRole="button" onPress={onPress} style={styles.textButton}>
      <Text style={[styles.link, color ? { color } : null]}>{title}</Text>
    </Pressable>
  );
}

export const formStyles = StyleSheet.create({
  screen: { flex: 1, justifyContent: 'center', padding: 24, gap: 8, maxWidth: 420, width: '100%', alignSelf: 'center' },
  title: { fontSize: 28, fontWeight: '600', marginBottom: 16, color: tokens.text },
  error: { color: tokens.error, marginTop: 8 },
  notice: { color: tokens.text, marginTop: 8 },
  row: { flexDirection: 'row', justifyContent: 'center', marginTop: 16 },
});

/** Text on the room's wall. */
export const wallStyles = StyleSheet.create({
  text: { color: tokens.text },
  error: { color: tokens.error },
});

/** The main button on the wall: lamplight, with wall-colored text. */
export const wallButton = { background: tokens.light, color: tokens.wall };

const styles = StyleSheet.create({
  label: { fontSize: 14, marginTop: 8, color: tokens.text },
  input: {
    borderWidth: 1,
    borderColor: tokens.textMuted,
    borderRadius: 8,
    padding: 12,
    fontSize: 16,
    backgroundColor: tokens.wallShade,
    color: tokens.text,
  },
  button: { backgroundColor: tokens.light, borderRadius: 8, padding: 14, alignItems: 'center', marginTop: 16 },
  buttonDisabled: { opacity: 0.5 },
  buttonText: { color: tokens.wall, fontSize: 16, fontWeight: '600' },
  textButton: { paddingVertical: 8, alignSelf: 'flex-start' },
  link: { color: tokens.text, textDecorationLine: 'underline', fontSize: 15 },
});
