import { StyleSheet, Text, View } from 'react-native';

import { PrimaryButton, TextButton } from '@/features/auth/formParts';
import { roomFor } from '@/theme/rooms';

import { displayTitle, localToday } from './bookRules';
import type { Book } from './types';

const { tokens } = roomFor();

/** "What about <current book>?" — asked before another book becomes the one being read. */
export function SwapPrompt({
  current,
  onFinish,
  onSetAside,
  onCancel,
}: {
  current: Book;
  onFinish: (finishedAt: string) => void;
  onSetAside: () => void;
  onCancel: () => void;
}) {
  return (
    <View style={styles.container}>
      <Text style={styles.heading}>What about {displayTitle(current)}?</Text>
      <Text style={styles.small}>You can only be reading one book at a time.</Text>
      <PrimaryButton title="I finished it" onPress={() => onFinish(localToday(new Date()))} />
      <PrimaryButton title="Set it aside" onPress={onSetAside} />
      <TextButton title="Cancel" onPress={onCancel} />
    </View>
  );
}

const styles = StyleSheet.create({
  container: { gap: 8 },
  heading: { fontSize: 22, fontWeight: '600', color: tokens.text },
  small: { fontSize: 13, color: tokens.textMuted },
});
