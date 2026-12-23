import { StyleSheet, Text, View } from 'react-native';

import { PrimaryButton, TextButton, wallButton } from '@/features/auth/formParts';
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
  tone,
}: {
  current: Book;
  /** Drawn on the room's wall. */
  tone?: 'wall';
  onFinish: (finishedAt: string) => void;
  onSetAside: () => void;
  onCancel: () => void;
}) {
  const onWall = tone === 'wall';
  const text = onWall ? { color: tokens.text } : null;
  const button = onWall ? wallButton : {};
  return (
    <View style={styles.container}>
      <Text style={[styles.heading, text]}>What about {displayTitle(current)}?</Text>
      <Text style={[styles.small, text]}>You can only be reading one book at a time.</Text>
      <PrimaryButton title="I finished it" onPress={() => onFinish(localToday(new Date()))} {...button} />
      <PrimaryButton title="Set it aside" onPress={onSetAside} {...button} />
      <TextButton title="Cancel" onPress={onCancel} color={onWall ? tokens.text : undefined} />
    </View>
  );
}

const styles = StyleSheet.create({
  container: { gap: 8 },
  heading: { fontSize: 22, fontWeight: '600' },
  small: { fontSize: 13, opacity: 0.7 },
});
