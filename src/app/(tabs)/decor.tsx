import { router } from 'expo-router';
import { Pressable, ScrollView, StyleSheet, Text, View } from 'react-native';

import { finishedBooks, localToday, yearOf } from '@/features/books/bookRules';
import { useBooks } from '@/features/books/useBooks';
import { booksToNextLevel, levelProgress, totalXp } from '@/features/books/xp';
import { DecorationArt } from '@/features/rewards/DecorationArt';
import { useRewards } from '@/features/rewards/RewardsProvider';
import { useShelfYear } from '@/features/shelf/ShelfYear';
import { SERIF } from '@/theme/fonts';
import { roomFor } from '@/theme/rooms';

const { tokens } = roomFor();
const UNIT = 9;

export default function DecorScreen() {
  const { books } = useBooks();
  const { unlocked, next } = useRewards();
  // The shelf last on screen, where a decoration goes.
  const { year, requestPlace } = useShelfYear();
  const place = (id: string) => {
    requestPlace(id, year);
    router.navigate('/');
  };
  const xp = totalXp(books);
  const { level, earned, needed } = levelProgress(xp);
  const thisYear = finishedBooks(books, yearOf(localToday(new Date()))).length;
  const toGo = booksToNextLevel(xp, thisYear);

  return (
    <ScrollView style={{ backgroundColor: tokens.wall }} contentContainerStyle={styles.container}>
      <Text style={styles.heading}>Decor</Text>

      <View style={styles.progress}>
        <Text style={styles.level}>{`Level ${level}`}</Text>
        <View
          style={styles.track}
          accessibilityRole="progressbar"
          accessibilityValue={{ min: 0, max: needed, now: earned }}
        >
          <View style={[styles.fill, { width: `${(earned / needed) * 100}%` }]} />
        </View>
        <Text style={styles.muted}>{`~${toGo} ${toGo === 1 ? 'book' : 'books'} to go`}</Text>
      </View>

      <Text style={styles.section}>Next</Text>
      {next ? (
        <View style={styles.next}>
          <View style={styles.case}>
            <DecorationArt decoration={next} unit={UNIT} locked />
          </View>
          <View style={styles.nextText}>
            <Text style={styles.name}>{next.name}</Text>
            <Text style={styles.muted}>{`Unlocks at level ${next.unlockLevel}`}</Text>
          </View>
        </View>
      ) : (
        <Text style={styles.muted}>You&apos;ve unlocked everything there is so far.</Text>
      )}

      <Text style={styles.section}>Yours</Text>
      <View style={styles.grid}>
        {unlocked.map((d) => (
          <View key={d.id} style={styles.item}>
            <View style={styles.case}>
              <DecorationArt decoration={d} unit={UNIT} />
            </View>
            <Text style={styles.itemName}>{d.name}</Text>
            <Pressable
              accessibilityRole="button"
              accessibilityLabel={`Put the ${d.name} on the ${year} shelf`}
              onPress={() => place(d.id)}
              style={styles.place}
            >
              <Text style={styles.placeText}>{`Put on the ${year} shelf`}</Text>
            </Pressable>
          </View>
        ))}
      </View>
      <Text style={styles.muted}>Use each one as many times as you like.</Text>
      <Text style={styles.muted}>Tap one on a shelf to resize, mirror or take it off.</Text>
    </ScrollView>
  );
}

const styles = StyleSheet.create({
  container: { padding: 24, gap: 12, maxWidth: 560, width: '100%', alignSelf: 'center' },
  heading: { fontFamily: SERIF, fontSize: 28, color: tokens.text },
  progress: { gap: 6 },
  level: { color: tokens.reward, fontSize: 18, fontWeight: '700' },
  track: { height: 8, borderRadius: 4, backgroundColor: tokens.wallShade, overflow: 'hidden' },
  fill: { height: 8, backgroundColor: tokens.reward },
  section: { fontFamily: SERIF, fontSize: 20, color: tokens.text, marginTop: 12 },
  next: { flexDirection: 'row', alignItems: 'center', gap: 16 },
  nextText: { gap: 2, flex: 1 },
  name: { color: tokens.text, fontSize: 16 },
  muted: { color: tokens.textMuted, fontSize: 14 },
  grid: { flexDirection: 'row', flexWrap: 'wrap', gap: 12 },
  item: { width: 96, alignItems: 'center', gap: 4 },
  itemName: { color: tokens.text, fontSize: 13, textAlign: 'center' },
  place: { paddingVertical: 6, paddingHorizontal: 4 },
  placeText: { color: tokens.light, fontSize: 12, textAlign: 'center', textDecorationLine: 'underline' },
  // The bookcase back, so the art is seen as it will be on a shelf.
  case: {
    backgroundColor: tokens.caseBack,
    borderRadius: 6,
    width: 96,
    height: 96,
    alignItems: 'center',
    justifyContent: 'flex-end',
    paddingBottom: 6,
    overflow: 'hidden',
  },
});
