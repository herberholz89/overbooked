import { useState } from 'react';
import { ScrollView, StyleSheet, Text, View } from 'react-native';

import { DateField } from '@/components/DateField';
import { Field, TextButton, wallStyles } from '@/features/auth/formParts';
import { useAuth } from '@/features/auth/useAuth';
import { db } from '@/lib/firebase';
import { SERIF } from '@/theme/fonts';
import { roomFor } from '@/theme/rooms';

import { checkFinishDate, cleanCustomTitle, displayTitle, localToday } from './bookRules';
import { updateBook, type BookEdit } from './bookStore';
import { FlipCover } from './FlipCover';
import { FormatOptions } from './FormatOptions';
import { save } from './save';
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

/**
 * A text field's value that follows the saved one: typing changes it here, and a new saved value
 * (from this device or another) replaces it.
 */
function useEditable(saved: string): [string, (value: string) => void] {
  const [value, setValue] = useState(saved);
  const [seen, setSeen] = useState(saved);
  if (saved !== seen) {
    setSeen(saved);
    setValue(saved);
  }
  return [value, setValue];
}

/** A book's page: its cover turning to face you, its details, and the edits that save as you make them. */
export function BookPage({ book }: { book: Book }) {
  const uid = useAuth().user?.uid;
  const today = localToday(new Date());
  const custom = displayTitle(book) !== book.title;
  const [name, setName] = useEditable(book.customTitle ?? '');
  const [date, setDate] = useEditable(book.finishedAt ?? '');
  const [dateError, setDateError] = useState<string | null>(null);

  const edit = (changes: BookEdit) => {
    if (uid) save(updateBook(db, uid, book.id, changes));
  };
  const saveName = (text: string) => {
    const next = cleanCustomTitle(text, book.title);
    if (next !== (book.customTitle?.trim() || null)) edit({ customTitle: next });
  };
  const changeDate = (next: string) => {
    setDate(next);
    const problem = checkFinishDate(next, today);
    setDateError(problem);
    if (!problem && next !== book.finishedAt) edit({ finishedAt: next });
  };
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

      <Field
        tone="wall"
        label="Custom name"
        value={name}
        onChangeText={setName}
        onBlur={() => saveName(name)}
        onSubmitEditing={() => saveName(name)}
        placeholder={book.title}
        maxLength={120}
        returnKeyType="done"
      />
      {book.customTitle?.trim() && (
        <TextButton title="Use the original title" onPress={() => edit({ customTitle: null })} color={tokens.text} />
      )}

      <Text style={[styles.label, styles.text]}>Format</Text>
      <FormatOptions value={book.format} onChange={(format) => format !== book.format && edit({ format })} tone="wall" />

      {book.status === 'finished' && (
        <>
          <DateField tone="wall" label="Finished on" value={date} onChange={changeDate} max={today} />
          {dateError && <Text style={wallStyles.error}>{dateError}</Text>}
        </>
      )}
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
  label: { fontSize: 14, marginTop: 8 },
  title: { fontFamily: SERIF, fontSize: 26, color: tokens.text },
  ...bookPageStyles,
});
