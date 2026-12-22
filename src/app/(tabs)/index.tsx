import { useState } from 'react';
import { ScrollView, StyleSheet, Text, View, type LayoutChangeEvent } from 'react-native';

import { PrimaryButton } from '@/features/auth/formParts';
import { useAuth } from '@/features/auth/useAuth';
import { finishedBooks, localToday, yearOf } from '@/features/books/bookRules';
import { save } from '@/features/books/save';
import { useBooks } from '@/features/books/useBooks';
import { totalXp } from '@/features/books/xp';
import { ShelfStatus } from '@/features/rewards/ShelfStatus';
import { BookcaseView } from '@/features/shelf/BookcaseView';
import { bookcaseUnit } from '@/features/shelf/bookcaseSize';
import { addShelfRow } from '@/features/shelf/shelfStore';
import { useShelf } from '@/features/shelf/useShelf';
import { YearSwitcher } from '@/features/shelf/YearSwitcher';
import { shelfYears } from '@/features/shelf/years';
import { db } from '@/lib/firebase';

const PADDING = 12;
const BLOCKED = {
  offline: 'Arranging needs a connection.',
  newer: 'This shelf was arranged in a newer version of Overbooked. Reload the app to arrange it.',
};
const MAX_WIDTH = 560;

/** Fits on one screen: year switcher, bookcase, then streak and level. Only added rows scroll. */
export default function HomeScreen() {
  const { user } = useAuth();
  const booksState = useBooks();
  const { books } = booksState;
  const [space, setSpace] = useState<{ width: number; height: number } | null>(null);

  const currentYear = yearOf(localToday(new Date()));
  const years = shelfYears(books, currentYear);
  // null follows this year, so an app left open over New Year moves to the new shelf.
  const [pickedYear, setPickedYear] = useState<number | null>(null);
  const year = pickedYear !== null && years.includes(pickedYear) ? pickedYear : currentYear;

  const { loading, items, overflow, rows, caseRowCount, room, booksById, canArrange, arrangeBlocked, arrange } = useShelf(
    year,
    booksState,
  );
  // Why a hold didn't drag, shown from that hold until the next change or another year.
  const [blockedIn, setBlockedIn] = useState<number | null>(null);
  const blocked = blockedIn === year && arrangeBlocked ? BLOCKED[arrangeBlocked] : null;
  const onArrange = (next: typeof items) => {
    setBlockedIn(null);
    arrange(next);
  };
  const { tokens } = room;
  const onWall = { background: tokens.text, color: tokens.wall };
  const unit = space && bookcaseUnit(space, rows.slice(0, caseRowCount));

  const measure = (e: LayoutChangeEvent) => {
    const { width, height } = e.nativeEvent.layout;
    setSpace((was) => (was?.width === width && was.height === height ? was : { width, height }));
  };

  return (
    <View style={[styles.screen, { backgroundColor: tokens.wall }]}>
      <YearSwitcher years={years} year={year} onChange={(y) => setPickedYear(y === currentYear ? null : y)} tokens={tokens} />

      <View testID="bookcase-area" style={styles.area} onLayout={measure}>
        <ScrollView contentContainerStyle={styles.scroll}>
          {unit !== null && (
            <BookcaseView
              rows={rows}
              items={items}
              booksById={booksById}
              tokens={tokens}
              unit={unit}
              canArrange={canArrange}
              onArrange={onArrange}
              onBlocked={() => setBlockedIn(year)}
            />
          )}
        </ScrollView>
        {/* Over the bookcase, so nothing resizes when they go. */}
        {loading && (
          <View pointerEvents="none" style={styles.over}>
            <Text style={[styles.message, styles.onCase, { color: tokens.text, backgroundColor: tokens.wallShade }]}>Loading your shelf…</Text>
          </View>
        )}
        {!loading && books.length === 0 && (
          <View pointerEvents="none" style={styles.over}>
            <Text style={[styles.message, styles.onCase, { color: tokens.text, backgroundColor: tokens.wallShade }]}>
              Your shelf is empty. Add a book you&apos;ve finished, or the one you&apos;re reading now.
            </Text>
          </View>
        )}
      </View>

      {blocked && <Text style={[styles.message, { color: tokens.text }]}>{blocked}</Text>}

      {overflow.length > 0 && (
        <View style={styles.overflow}>
          <Text style={[styles.message, { color: tokens.text }]}>
            {`No room for ${overflow.length} more ${overflow.length === 1 ? 'book' : 'books'} on this shelf.`}
          </Text>
          <PrimaryButton
            title="Add a shelf row"
            onPress={() => user && save(addShelfRow(db, user.uid, year))}
            {...onWall}
          />
        </View>
      )}

      <ShelfStatus
        finishedInYear={finishedBooks(books, year).length}
        finishedThisYear={finishedBooks(books, currentYear).length}
        xp={totalXp(books)}
        tokens={tokens}
      />
    </View>
  );
}

const styles = StyleSheet.create({
  screen: {
    flex: 1,
    paddingHorizontal: PADDING,
    paddingTop: PADDING,
    gap: 8,
    maxWidth: MAX_WIDTH + 2 * PADDING,
    width: '100%',
    alignSelf: 'center',
  },
  area: { flex: 1, minHeight: 0 },
  scroll: { flexGrow: 1, justifyContent: 'center' },
  over: { ...StyleSheet.absoluteFill, justifyContent: 'center', alignItems: 'center', padding: 24 },
  onCase: { borderRadius: 8, padding: 12, overflow: 'hidden' },
  overflow: { gap: 8 },
  message: { fontSize: 16, textAlign: 'center' },
});
