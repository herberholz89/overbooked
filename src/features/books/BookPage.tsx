import { ScrollView, StyleSheet, Text, View } from 'react-native';

import { SERIF } from '@/theme/fonts';
import { roomFor } from '@/theme/rooms';

import { displayTitle } from './bookRules';
import { FlipCover } from './FlipCover';
import type { Book } from './types';

const { tokens } = roomFor();
const COVER = { width: 160, height: 240 };
const MONTHS = [
  'January',
  'February',
  'March',
  'April',
  'May',
  'June',
  'July',
  'August',
  'September',
  'October',
  'November',
  'December',
];

/** "3 December 2026", from the YYYY-MM-DD parts (a Date would read it as UTC and could show the day before). */
export function longDate(date: string): string {
  const [y, m, d] = date.split('-').map(Number);
  return `${d} ${MONTHS[m - 1]} ${y}`;
}

function statusLine(book: Book): string {
  if (book.status === 'reading') return 'Reading now';
  if (book.status === 'setAside') return 'Set aside';
  return book.finishedAt ? `Finished ${longDate(book.finishedAt)}` : 'Finished';
}

/** A book's page: its cover turning to face you, then its details. */
export function BookPage({ book }: { book: Book }) {
  const custom = displayTitle(book) !== book.title;
  return (
    <ScrollView contentContainerStyle={styles.container}>
      <View style={styles.cover}>
        <FlipCover book={book} {...COVER} tokens={tokens} />
      </View>
      <Text style={styles.title}>{displayTitle(book)}</Text>
      {custom && <Text style={styles.small}>Originally {book.title}</Text>}
      {book.authors.length > 0 && <Text style={styles.text}>{book.authors.join(', ')}</Text>}
      {book.pageCount !== undefined && <Text style={styles.small}>{book.pageCount} pages</Text>}
      <Text style={styles.text}>{statusLine(book)}</Text>
    </ScrollView>
  );
}

export const bookPageStyles = StyleSheet.create({
  text: { fontSize: 16, color: tokens.text },
  small: { fontSize: 13, color: tokens.textMuted },
});

const styles = StyleSheet.create({
  container: { padding: 24, gap: 6, maxWidth: 560, width: '100%', alignSelf: 'center' },
  cover: { alignItems: 'center', marginBottom: 12 },
  title: { fontFamily: SERIF, fontSize: 26, color: tokens.text },
  ...bookPageStyles,
});
