import { useRouter } from 'expo-router';
import { useEffect, useEffectEvent, useRef, useState } from 'react';
import { ScrollView, StyleSheet, Text, View } from 'react-native';

import { DateField } from '@/components/DateField';
import { Field, PrimaryButton, TextButton, wallButton, wallStyles } from '@/features/auth/formParts';
import { useAuth } from '@/features/auth/useAuth';
import { useShelfYear } from '@/features/shelf/ShelfYear';
import { db } from '@/lib/firebase';
import { SERIF } from '@/theme/fonts';
import { roomFor } from '@/theme/rooms';

import { checkFinishDate, cleanCustomTitle, displayTitle, localToday, pagesLabel, yearOf } from './bookRules';
import { finishBook, pickBackUp, removeBook, setAsideBook, updateBook, type BookEdit } from './bookStore';
import { FinishForm } from './FinishForm';
import { FlipCover } from './FlipCover';
import { FormatOptions } from './FormatOptions';
import { save } from './save';
import { SpineColorField } from './SpineColorField';
import { SwapPrompt } from './SwapPrompt';
import type { Book, Swap } from './types';
import { useBooks } from './useBooks';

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

type Mode = 'finish' | 'swap' | 'remove' | null;

/**
 * What can happen to the book next: finish, set aside, pick back up or remove it. Each goes back to
 * the shelf, and only the first tap counts (a second can land before the page closes).
 */
function Actions({ book, uid, onRemove }: { book: Book; uid: string; onRemove: () => void }) {
  const router = useRouter();
  const { readingBook } = useBooks();
  const { pickYear } = useShelfYear();
  const [mode, setMode] = useState<Mode>(null);
  const acted = useRef(false);
  const thisYear = yearOf(localToday(new Date()));

  /** Saves the change, then shows the shelf: `year` picks which one (null: this year; undefined: as it was). */
  const act = (op: () => Promise<void>, year?: number | null) => {
    if (acted.current) return;
    acted.current = true;
    save(op());
    if (year !== undefined) pickYear(year);
    router.dismissTo('/');
  };
  const remove = () => {
    onRemove();
    act(() => removeBook(db, uid, book.id));
  };
  const finish = (date: string) => act(() => finishBook(db, uid, book.id, date), yearOf(date) === thisYear ? null : yearOf(date));
  const pickUp = (swap?: Swap) => act(() => pickBackUp(db, uid, book.id, swap), null);
  const other = readingBook && readingBook.id !== book.id ? readingBook : null;
  const link = { color: tokens.text };

  if (mode === 'finish') return <FinishForm onSave={finish} onCancel={() => setMode(null)} />;
  if (mode === 'swap' && other) {
    return (
      <SwapPrompt
        current={other}
        onFinish={(date) => pickUp({ bookId: other.id, action: 'finish', finishedAt: date })}
        onSetAside={() => pickUp({ bookId: other.id, action: 'setAside' })}
        onCancel={() => setMode(null)}
      />
    );
  }
  if (mode === 'remove') {
    return (
      <View>
        <Text style={styles.text}>Remove {displayTitle(book)}? This can&apos;t be undone.</Text>
        <View style={styles.actions}>
          <TextButton title="Remove" onPress={remove} {...link} />
          <TextButton title="Keep it" onPress={() => setMode(null)} {...link} />
        </View>
      </View>
    );
  }
  return (
    <View style={styles.actions}>
      {book.status === 'reading' && (
        <>
          <PrimaryButton title="Finished it" onPress={() => setMode('finish')} {...wallButton} />
          <TextButton title="Set it aside" onPress={() => act(() => setAsideBook(db, uid, book.id))} {...link} />
        </>
      )}
      {book.status === 'setAside' && (
        <>
          <PrimaryButton title="Pick it back up" onPress={() => (other ? setMode('swap') : pickUp())} {...wallButton} />
          <TextButton title="Finished it" onPress={() => setMode('finish')} {...link} />
        </>
      )}
      <TextButton title="Remove" onPress={() => setMode('remove')} {...link} />
    </View>
  );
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
  // Going back with the field still in use closes the page without a blur, so save the name then too.
  const removed = useRef(false);
  const saveNameOnClose = useEffectEvent(() => {
    if (!removed.current) saveName(name);
  });
  useEffect(() => () => saveNameOnClose(), []);
  // Checked as it changes, saved only when the field is left: a date part-way through an edit
  // (or a wheel passing another year) would otherwise move the book off its spot on the shelf.
  const changeDate = (next: string) => {
    setDate(next);
    setDateError(checkFinishDate(next, today));
  };
  const saveDate = () => {
    if (!checkFinishDate(date, today) && date !== book.finishedAt) edit({ finishedAt: date });
  };
  return (
    <ScrollView contentContainerStyle={styles.container}>
      <View style={styles.cover}>
        <FlipCover book={book} {...COVER} tokens={tokens} />
      </View>
      <Text style={styles.title}>{displayTitle(book)}</Text>
      {custom && <Text style={styles.small}>Originally {book.title}</Text>}
      {book.authors.length > 0 && <Text style={styles.text}>{book.authors.join(', ')}</Text>}
      {book.pageCount !== undefined && <Text style={styles.small}>{pagesLabel(book.pageCount)}</Text>}
      <Text style={styles.text}>{statusLine(book)}</Text>

      {/* Close to the cover, so a color can be matched to it. */}
      <SpineColorField book={book} onChange={(customColor) => edit({ customColor })} />

      <Field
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
      <FormatOptions value={book.format} onChange={(format) => format !== book.format && edit({ format })} />

      {book.status === 'finished' && (
        <>
          <DateField label="Finished on" value={date} onChange={changeDate} onBlur={saveDate} max={today} />
          {dateError && <Text style={wallStyles.error}>{dateError}</Text>}
        </>
      )}

      {uid && (
        <View style={styles.section}>
          <Actions book={book} uid={uid} onRemove={() => (removed.current = true)} />
        </View>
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
  section: { marginTop: 24 },
  actions: { gap: 4 },
  title: { fontFamily: SERIF, fontSize: 26, color: tokens.text },
  ...bookPageStyles,
});
