import { Pressable, StyleSheet, Text, TextInput, type TextInputProps } from 'react-native';

import { roomFor } from '@/theme/rooms';

const { tokens } = roomFor();

/** `tone="wall"`: drawn for a page on the room's wall (sign-in and sign-up). */
export function Field({ label, tone, ...props }: TextInputProps & { label: string; tone?: 'wall' }) {
  const onWall = tone === 'wall';
  return (
    <>
      <Text style={[styles.label, onWall && wallStyles.text]}>{label}</Text>
      <TextInput
        accessibilityLabel={label}
        style={[styles.input, onWall && wallStyles.input]}
        placeholderTextColor={onWall ? tokens.textMuted : undefined}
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
  /** Colors for a button on a room's wall. */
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
  title: { fontSize: 28, fontWeight: '600', marginBottom: 16 },
  error: { color: '#b3261e', marginTop: 8 },
  notice: { marginTop: 8 },
  row: { flexDirection: 'row', justifyContent: 'center', marginTop: 16 },
});

/** Colors for a sign-in or sign-up page on the room's wall. */
export const wallStyles = StyleSheet.create({
  text: { color: tokens.text },
  input: { backgroundColor: tokens.wallShade, borderColor: tokens.textMuted, color: tokens.text },
  error: { color: tokens.error },
});

/** The main button on the wall: lamplight, with wall-colored text. */
export const wallButton = { background: tokens.light, color: tokens.wall };

const styles = StyleSheet.create({
  label: { fontSize: 14, marginTop: 8 },
  input: { borderWidth: 1, borderColor: '#999', borderRadius: 8, padding: 12, fontSize: 16 },
  button: { backgroundColor: '#1f3b3a', borderRadius: 8, padding: 14, alignItems: 'center', marginTop: 16 },
  buttonDisabled: { opacity: 0.5 },
  buttonText: { color: '#fff', fontSize: 16, fontWeight: '600' },
  textButton: { paddingVertical: 8, alignSelf: 'flex-start' },
  link: { color: '#1f3b3a', textDecorationLine: 'underline', fontSize: 15 },
});
