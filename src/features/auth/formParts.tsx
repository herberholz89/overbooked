import { Pressable, StyleSheet, Text, TextInput, type TextInputProps } from 'react-native';

export function Field({ label, ...props }: TextInputProps & { label: string }) {
  return (
    <>
      <Text style={styles.label}>{label}</Text>
      <TextInput accessibilityLabel={label} style={styles.input} autoCorrect={false} {...props} />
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

const styles = StyleSheet.create({
  label: { fontSize: 14, marginTop: 8 },
  input: { borderWidth: 1, borderColor: '#999', borderRadius: 8, padding: 12, fontSize: 16 },
  button: { backgroundColor: '#1f3b3a', borderRadius: 8, padding: 14, alignItems: 'center', marginTop: 16 },
  buttonDisabled: { opacity: 0.5 },
  buttonText: { color: '#fff', fontSize: 16, fontWeight: '600' },
  textButton: { paddingVertical: 8, alignSelf: 'flex-start' },
  link: { color: '#1f3b3a', textDecorationLine: 'underline', fontSize: 15 },
});
