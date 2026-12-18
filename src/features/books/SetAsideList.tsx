import { useRef, useState } from 'react';
import { StyleSheet, Text, View } from 'react-native';

import { DateField } from '@/components/DateField';
import { formStyles, PrimaryButton, TextButton } from '@/features/auth/formParts';
import { useAuth } from '@/features/auth/useAuth';
import { db } from '@/lib/firebase';

import { checkFinishDate, displayTitle, localToday } from './bookRules';
import { finishBook, pickBackUp, removeBook } from './bookStore';
import { save } from './save';
import { SwapPrompt } from './SwapPrompt';
import type { Book, Swap } from './types';

type Mode = { bookId: string; kind: 'swap' | 'finish' | 'remove' } | null;

function FinishForm({ onSave, onCancel }: { onSave: (date: string) => void; onCancel: () => void }) {
  const today = localToday(new Date());
  const [date, setDate] = useState(today);
  const [error, setError] = useState<string | null>(null);
  function submit() {
    const problem = checkFinishDate(date, today);
    if (problem) setError(problem);
    else onSave(date);
  }
  return (
    <View>
      <DateField label="Finished on" value={date} onChange={setDate} max={today} />
      <PrimaryButton title="Save" onPress={submit} />
      {error && <Text style={formStyles.error}>{error}</Text>}
      <TextButton title="Cancel" onPress={onCancel} />
    </View>
  );
}

/** Books set aside, with their actions inline until milestone 6's book detail screen. */
export function SetAsideList({ books, readingBook }: { books: Book[]; readingBook: Book | null }) {
  const uid = useAuth().user?.uid;
  const [mode, setMode] = useState<Mode>(null);
  // Books already acted on: a second tap before the list updates does nothing.
  const handled = useRef(new Set<string>());
  const setAside = books.filter((b) => b.status === 'setAside');
  if (setAside.length === 0 || !uid) return null;
  const userId = uid;

  const done = (bookId: string, op: () => Promise<void>) => {
    if (handled.current.has(bookId)) return;
    handled.current.add(bookId);
    save(op());
    setMode(null);
  };
  const resume = (book: Book, swap?: Swap) => done(book.id, () => pickBackUp(db, uid, book.id, swap));

  function renderActions(book: Book) {
    if (mode?.bookId !== book.id) {
      return (
        <View style={styles.actions}>
          <TextButton
            title="Pick it back up"
            onPress={() => (readingBook ? setMode({ bookId: book.id, kind: 'swap' }) : resume(book))}
          />
          <TextButton title="Finished it" onPress={() => setMode({ bookId: book.id, kind: 'finish' })} />
          <TextButton title="Remove" onPress={() => setMode({ bookId: book.id, kind: 'remove' })} />
        </View>
      );
    }
    if (mode.kind === 'swap' && readingBook) {
      return (
        <SwapPrompt
          current={readingBook}
          onFinish={(date) => resume(book, { bookId: readingBook.id, action: 'finish', finishedAt: date })}
          onSetAside={() => resume(book, { bookId: readingBook.id, action: 'setAside' })}
          onCancel={() => setMode(null)}
        />
      );
    }
    if (mode.kind === 'finish') {
      return <FinishForm onSave={(date) => done(book.id, () => finishBook(db, userId, book.id, date))} onCancel={() => setMode(null)} />;
    }
    return (
      <View>
        <Text>Remove {displayTitle(book)}? This can&apos;t be undone.</Text>
        <View style={styles.actions}>
          <TextButton title="Remove" onPress={() => done(book.id, () => removeBook(db, userId, book.id))} />
          <TextButton title="Keep it" onPress={() => setMode(null)} />
        </View>
      </View>
    );
  }

  return (
    <View style={styles.section}>
      <Text style={styles.heading}>Set aside</Text>
      {setAside.map((book) => (
        <View key={book.id} style={styles.row}>
          <Text style={styles.title}>{displayTitle(book)}</Text>
          {book.authors.length > 0 && <Text style={styles.small}>{book.authors.join(', ')}</Text>}
          {renderActions(book)}
        </View>
      ))}
    </View>
  );
}

const styles = StyleSheet.create({
  section: { marginTop: 24, gap: 8 },
  heading: { fontSize: 18, fontWeight: '600' },
  row: { paddingVertical: 8, borderBottomWidth: StyleSheet.hairlineWidth, borderColor: '#999' },
  title: { fontSize: 16 },
  small: { fontSize: 13, opacity: 0.7 },
  actions: { flexDirection: 'row', gap: 16, flexWrap: 'wrap' },
});
