import { useRouter } from 'expo-router';
import { useEffect, useEffectEvent, useRef, useState, type ComponentRef } from 'react';
import { ScrollView, StyleSheet, Text, View, type LayoutChangeEvent } from 'react-native';

import { PrimaryButton } from '@/features/auth/formParts';
import { useAuth } from '@/features/auth/useAuth';
import { finishedBooks, localToday, yearOf } from '@/features/books/bookRules';
import { save } from '@/features/books/save';
import type { Book } from '@/features/books/types';
import { useBooks } from '@/features/books/useBooks';
import { totalXp } from '@/features/books/xp';
import { decorationById, type Variant } from '@/features/rewards/decorations';
import { ShelfStatus } from '@/features/rewards/ShelfStatus';
import { placeDecoration, removeDecoration, setLook } from '@/features/shelf/arrange';
import { BookcaseView } from '@/features/shelf/BookcaseView';
import { bookcaseUnit, scrollToRow } from '@/features/shelf/bookcaseSize';
import { DecorationSheet } from '@/features/shelf/DecorationSheet';
import { footprintOf } from '@/features/shelf/grid';
import { useShelfYear } from '@/features/shelf/ShelfYear';
import { addShelfRow } from '@/features/shelf/shelfStore';
import type { ShelfItem } from '@/features/shelf/types';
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
/** How long a decoration just placed from Decor stays lit, so it's easy to find. */
const FRESH_MS = 2000;
const VARIANTS: Variant[] = ['s', 'm', 'l'];

/** Fits on one screen: year switcher, bookcase, then streak and level. Only added rows scroll. */
export default function HomeScreen() {
  const router = useRouter();
  const { user } = useAuth();
  const booksState = useBooks();
  const { books } = booksState;
  const [space, setSpace] = useState<{ width: number; height: number } | null>(null);

  const currentYear = yearOf(localToday(new Date()));
  const years = shelfYears(books, currentYear);

  const { year, pickYear, placing, requestPlace, donePlacing } = useShelfYear();
  // Only on the year it was meant for: it waits if another is on screen when the connection returns.
  const placingHere = placing?.year === year ? placing.decorationId : null;
  const { loading, items, overflow, rows, caseRowCount, room, booksById, canArrange, arrangeBlocked, arrange } = useShelf(
    year,
    booksState,
  );
  // "Loading your shelf…" only once loading has taken a moment: a quick load shows no flash of text.
  const [slowFor, setSlowFor] = useState<number | null>(null);
  useEffect(() => {
    if (!loading) return;
    const wait = setTimeout(() => setSlowFor(year), SLOW_LOAD_MS);
    return () => clearTimeout(wait);
  }, [loading, year]);
  const slowLoad = loading && slowFor === year;
  // Why a hold didn't drag, shown from that hold until the next change or another year.
  const [blockedIn, setBlockedIn] = useState<number | null>(null);
  // Also while a decoration from Decor waits to be placed, so the tap there isn't met with nothing.
  const blocked = (blockedIn === year || placingHere) && arrangeBlocked ? BLOCKED[arrangeBlocked] : null;
  // "No room for …" after a decoration from Decor didn't fit, until the next change.
  const [noRoom, setNoRoom] = useState<{ year: number; decorationId: string } | null>(null);
  const noRoomHere = noRoom?.year === year ? noRoom : null;
  const onArrange = (next: ShelfItem[]) => {
    setBlockedIn(null);
    setNoRoom(null);
    arrange(next);
  };
  const layout = { items, rows, booksById };

  // "Add a shelf row", from the tap until the new row has been on screen a moment.
  const [adding, setAdding] = useState<{ year: number; rows: number } | null>(null);
  const addingHere = adding?.year === year ? adding : null;
  const rowAdded = addingHere !== null && !loading && rows.length > addingHere.rows;
  const waitingForRow = addingHere !== null && !rowAdded;

  // A decoration asked for on Decor goes in the first free spot once the shelf can be arranged.
  const [fresh, setFresh] = useState<string | null>(null);
  const placed = useRef(false);
  const placeFromDecor = useEffectEvent((decorationId: string) => {
    const next = placeDecoration(layout, decorationId);
    donePlacing();
    if (!next) {
      setNoRoom({ year, decorationId });
      return;
    }
    onArrange(next);
    setFresh(next[next.length - 1].id);
  });
  useEffect(() => {
    // Once per request, even if the effect runs twice before it's cleared.
    if (!placingHere) placed.current = false;
    else if (canArrange && !waitingForRow && !placed.current) {
      placed.current = true;
      placeFromDecor(placingHere);
    }
  }, [placingHere, canArrange, waitingForRow]);
  useEffect(() => {
    if (!fresh) return;
    const timer = setTimeout(() => setFresh(null), FRESH_MS);
    return () => clearTimeout(timer);
  }, [fresh]);
  const freshItem = fresh ? items.find((i) => i.id === fresh) : undefined;
  const freshSpot = freshItem ? footprintOf(freshItem, booksById) : null;

  const addRow = () => {
    if (!user) return;
    setAdding({ year, rows: rows.length });
    save(addShelfRow(db, user.uid, year));
    if (!noRoomHere) return;
    // The decoration that had no room goes on the new row.
    setNoRoom(null);
    requestPlace(noRoomHere.decorationId, year);
  };
  useEffect(() => {
    if (!rowAdded) return;
    const timer = setTimeout(() => setAdding(null), FRESH_MS);
    return () => clearTimeout(timer);
  }, [rowAdded]);

  // The sheet for a tapped decoration: one on the floor, or a stack's topper (by the stack's id).
  const [sheetFor, setSheetFor] = useState<string | null>(null);
  const sheetItem = sheetFor ? items.find((i) => i.id === sheetFor) : undefined;
  const sheetLook = sheetItem?.kind === 'decoration' ? sheetItem : sheetItem?.kind === 'stack' ? sheetItem.topper : undefined;
  const sheetDecoration = sheetLook && decorationById(sheetLook.decorationId);
  const fits = Object.fromEntries(
    VARIANTS.map((v) => [v, !!sheetFor && setLook(layout, sheetFor, { variant: v }) !== null]),
  ) as Record<Variant, boolean>;
  const openSheet = (itemId: string) => (canArrange ? setSheetFor(itemId) : setBlockedIn(year));

  const { tokens } = room;
  const onWall = { background: tokens.text, color: tokens.wall };
  const unit = space && bookcaseUnit(space, rows.slice(0, caseRowCount));

  // Brings what was just added into view, again if the area changes size as a message goes.
  const scroller = useRef<ComponentRef<typeof ScrollView>>(null);
  const showRow = freshSpot?.row ?? (rowAdded ? rows.length - 1 : null);
  const showAt = showRow !== null && rows[showRow] && unit && space ? scrollToRow(rows, showRow, unit, space.height) : null;
  useEffect(() => {
    if (showAt !== null) scroller.current?.scrollTo({ y: showAt, animated: true });
  }, [showAt]);

  const measure = (e: LayoutChangeEvent) => {
    const { width, height } = e.nativeEvent.layout;
    // Hidden under a book's page, the screen measures 0 × 0 on the web. Keep the last real size, or
    // the bookcase is dropped and drawn again from scratch on the way back, and the shelf blinks.
    if (width === 0 || height === 0) return;
    setSpace((was) => (was?.width === width && was.height === height ? was : { width, height }));
  };

  return (
    <View style={[styles.screen, { backgroundColor: tokens.wall }]}>
      <YearSwitcher years={years} year={year} onChange={(y) => pickYear(y === currentYear ? null : y)} tokens={tokens} />

      <View testID="bookcase-area" style={styles.area} onLayout={measure}>
        <ScrollView ref={scroller} contentContainerStyle={styles.scroll}>
          {/* Not while loading: an empty bookcase looked like an empty shelf for a moment. */}
          {unit !== null && !loading && (
            <BookcaseView
              rows={rows}
              items={items}
              booksById={booksById}
              tokens={tokens}
              unit={unit}
              canArrange={canArrange}
              onArrange={onArrange}
              onBlocked={() => setBlockedIn(year)}
              onDecorationTap={openSheet}
              onBookTap={(bookId) => router.push(`/book/${bookId}`)}
              highlight={freshSpot ? { placed: [], target: freshSpot } : undefined}
            />
          )}
        </ScrollView>
        {/* Over the bookcase, so nothing resizes when they go. */}
        {slowLoad && (
          <View pointerEvents="none" style={styles.over}>
            <Text style={[styles.message, styles.onCase, { color: tokens.text, backgroundColor: tokens.wallShade }]}>Loading your shelf…</Text>
          </View>
        )}
        {!loading && books.length === 0 && (
          // box-none: the bookcase behind still takes touches, the button takes its own.
          <View pointerEvents="box-none" style={styles.over}>
            <View style={[styles.onCase, styles.emptyCard, { backgroundColor: tokens.wallShade }]}>
              <Text style={[styles.message, { color: tokens.text }]}>
                Your shelf is empty. Add a book you&apos;ve finished, or the one you&apos;re reading now.
              </Text>
              <PrimaryButton title="Add a book" onPress={() => router.navigate('/add')} />
            </View>
          </View>
        )}
        {/* No button: a past year with nothing on it shouldn't nag. */}
        {!loading && books.length > 0 && items.length === 0 && (
          <View pointerEvents="none" style={styles.over}>
            <Text style={[styles.message, styles.onCase, { color: tokens.text, backgroundColor: tokens.wallShade }]}>
              {`Nothing on the ${year} shelf yet.`}
            </Text>
          </View>
        )}
      </View>

      {blocked && <Text style={[styles.message, { color: tokens.text }]}>{blocked}</Text>}
      {(noRoomHere || overflow.length > 0) && (
        <View style={styles.overflow}>
          {noRoomHere && (
            <Text style={[styles.message, { color: tokens.text }]}>
              {`No room for the ${decorationById(noRoomHere.decorationId)?.name ?? 'decoration'} on this shelf.`}
            </Text>
          )}
          {overflow.length > 0 && (
            <Text style={[styles.message, { color: tokens.text }]}>{`No room for ${leftOut(overflow)} on this shelf.`}</Text>
          )}
          <PrimaryButton title="Add a shelf row" onPress={addRow} {...onWall} />
        </View>
      )}

      {sheetFor && sheetLook && sheetDecoration && (
        <DecorationSheet
          visible
          decoration={sheetDecoration}
          look={{ variant: sheetLook.variant, mirrored: sheetLook.mirrored }}
          fits={fits}
          onLook={(look) => {
            const next = setLook(layout, sheetFor, look);
            if (next) onArrange(next);
          }}
          onRemove={() => {
            onArrange(removeDecoration(layout, sheetFor));
            setSheetFor(null);
          }}
          onClose={() => setSheetFor(null)}
        />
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

const SLOW_LOAD_MS = 1000;

/** "3 more books", "the book you're reading", or both: the one being read is worth telling apart. */
function leftOut(books: Book[]): string {
  const more = books.filter((b) => b.status !== 'reading').length;
  const parts = [
    more < books.length && "the book you're reading",
    more > 0 && `${more} more ${more === 1 ? 'book' : 'books'}`,
  ];
  return parts.filter(Boolean).join(' and ');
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
  emptyCard: { maxWidth: 360 },
  overflow: { gap: 8 },
  message: { fontSize: 16, textAlign: 'center' },
});
