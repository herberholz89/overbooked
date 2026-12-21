import { StyleSheet, Text, View } from 'react-native';

import { booksToNextLevel, levelProgress, streakPips } from '@/features/books/xp';
import type { RoomTokens } from '@/theme/rooms';

/** Under the shelf: the year's 3-book streak, the reader's level, and roughly how far to the next. */
export function ShelfStatus({
  finishedInYear,
  finishedThisYear,
  xp,
  tokens,
}: {
  /** Finished books on the shelf being shown, for the streak pips. */
  finishedInYear: number;
  /** Finished books this calendar year, for "books to go". */
  finishedThisYear: number;
  xp: number;
  tokens: RoomTokens;
}) {
  const pips = streakPips(finishedInYear);
  const { level, earned, needed } = levelProgress(xp);
  const toGo = booksToNextLevel(xp, finishedThisYear);
  return (
    <View style={styles.container}>
      <View style={styles.line}>
        <View accessible accessibilityLabel={`${pips} of 3 books toward a streak bonus`} style={styles.pips}>
          {[0, 1, 2].map((i) => (
            <View
              key={i}
              testID={i < pips ? 'pip-filled' : 'pip-empty'}
              style={[styles.pip, i < pips ? { backgroundColor: tokens.reward } : { borderColor: tokens.textMuted }]}
            />
          ))}
        </View>
        <Text style={[styles.text, { color: tokens.text }]}>
          {`Level ${level} · ~${toGo} ${toGo === 1 ? 'book' : 'books'} to go`}
        </Text>
      </View>
      <View style={[styles.track, { backgroundColor: tokens.wallShade }]}>
        <View style={[styles.fill, { width: `${(earned / needed) * 100}%`, backgroundColor: tokens.reward }]} />
      </View>
    </View>
  );
}

const PIP = 10;
const styles = StyleSheet.create({
  container: { gap: 6, paddingVertical: 8 },
  line: { flexDirection: 'row', alignItems: 'center', justifyContent: 'center', gap: 10 },
  pips: { flexDirection: 'row', gap: 4 },
  pip: { width: PIP, height: PIP, borderRadius: PIP / 2, borderWidth: 1.5, borderColor: 'transparent' },
  text: { fontSize: 14 },
  track: { height: 4, borderRadius: 2, overflow: 'hidden' },
  fill: { height: 4 },
});
