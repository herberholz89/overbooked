import { useRef, useState } from 'react';
import { Pressable, StyleSheet, Text, View } from 'react-native';

import { BookCover } from '@/components/BookCover';
import { DateField } from '@/components/DateField';
import { Field, formStyles, PrimaryButton, TextButton } from '@/features/auth/formParts';
import { useAuth } from '@/features/auth/useAuth';
import { GeneratedCover } from '@/features/shelf/GeneratedCover';
import { db } from '@/lib/firebase';
import { roomFor } from '@/theme/rooms';

import { checkFinishDate, localToday } from './bookRules';
import { addFinishedBook, addReadingBook } from './bookStore';
import { save } from './save';
import { SwapPrompt } from './SwapPrompt';
import type { Book, BookCandidate, BookFormat, Swap } from './types';

type Choice = 'finished' | 'reading';

function withoutPages({ pageCount: _pageCount, ...rest }: BookCandidate): BookCandidate {
  return rest;
}

const FORMATS: { value: BookFormat; label: string }[] = [
  { value: 'print', label: 'Print' },
  { value: 'ebook', label: 'Ebook' },
  { value: 'audiobook', label: 'Audiobook' },
];

function Option({ label, selected, onPress }: { label: string; selected: boolean; onPress: () => void }) {
  return (
    <Pressable
      accessibilityRole="button"
      accessibilityState={{ selected }}
      onPress={onPress}
      style={[styles.option, selected && styles.optionSelected]}
    >
      <Text style={[styles.optionText, selected && styles.optionTextSelected]}>{label}</Text>
    </Pressable>
  );
}


const COVER = { width: 120, height: 180 };
const { tokens } = roomFor();

export function AddToShelf({
  candidate,
  readingBook,
  booksLoading,
  onDone,
  onCancel,
}: {
  candidate: BookCandidate;
  readingBook: Book | null;
  /** True until the reader's books have loaded, when readingBook can't be trusted yet. */
  booksLoading: boolean;
  onDone: () => void;
  onCancel: () => void;
}) {
  const uid = useAuth().user?.uid;
  const today = localToday(new Date());
  const [choice, setChoice] = useState<Choice | null>(null);
  const [format, setFormat] = useState<BookFormat>('print');
  const [finishedAt, setFinishedAt] = useState(today);
  const [pages, setPages] = useState(candidate.pageCount ? String(candidate.pageCount) : '');
  const [error, setError] = useState<string | null>(null);
  const [asking, setAsking] = useState(false);
  // A second tap can land before the screen closes; save only once.
  const saved = useRef(false);

  /** The book as it will be saved: no page count when the reader cleared the field. */
  const toSave: BookCandidate = pages.trim() ? candidate : withoutPages(candidate);

  function finish(op: () => Promise<void>) {
    if (saved.current) return;
    saved.current = true;
    save(op());
    onDone();
  }

  /** Only passed when the reader typed a value that differs from the search result. */
  function readPages(): { ok: true; pageCount?: number } | { ok: false } {
    const text = pages.trim();
    if (!text) return { ok: true };
    if (!/^[1-9]\d*$/.test(text)) return { ok: false };
    const typed = Number(text);
    return typed === candidate.pageCount ? { ok: true } : { ok: true, pageCount: typed };
  }

  function startReading(swap?: Swap) {
    if (!uid) return;
    const parsed = readPages();
    if (!parsed.ok) return;
    const opts = { format, ...(parsed.pageCount && { pageCount: parsed.pageCount }) };
    finish(() => addReadingBook(db, uid, toSave, opts, swap));
  }

  function submit() {
    setError(null);
    if (!uid) return;
    const parsed = readPages();
    if (!parsed.ok) {
      setError('Pages should be a whole number, like 320.');
      return;
    }
    const pageOpt = parsed.pageCount ? { pageCount: parsed.pageCount } : {};
    if (choice === 'finished') {
      const dateError = checkFinishDate(finishedAt, today);
      if (dateError) {
        setError(dateError);
        return;
      }
      finish(() => addFinishedBook(db, uid, toSave, { format, finishedAt, ...pageOpt }));
      return;
    }
    if (booksLoading) {
      setError('Still loading your books. Try again in a moment.');
      return;
    }
    if (readingBook) {
      setAsking(true);
      return;
    }
    startReading(undefined);
  }

  if (asking && readingBook) {
    return (
      <View style={styles.container}>
        <SwapPrompt
          current={readingBook}
          onFinish={(date) => startReading({ bookId: readingBook.id, action: 'finish', finishedAt: date })}
          onSetAside={() => startReading({ bookId: readingBook.id, action: 'setAside' })}
          onCancel={() => setAsking(false)}
        />
      </View>
    );
  }

  return (
    <View style={styles.container}>
      {/* Hidden from screen readers: the heading below already says it. */}
      <View aria-hidden style={styles.cover}>
        <BookCover
          {...COVER}
          url={candidate.coverUrl}
          background={tokens.wallShade}
          fallback={<GeneratedCover book={candidate} {...COVER} color={tokens.wall} textColor={tokens.spineText} />}
        />
      </View>
      <Text style={formStyles.title}>Adding {candidate.title}</Text>
      {candidate.authors.length > 0 && <Text style={styles.small}>{candidate.authors.join(', ')}</Text>}

      <View style={styles.optionRow}>
        <Option label="Finished" selected={choice === 'finished'} onPress={() => setChoice('finished')} />
        <Option label="Reading now" selected={choice === 'reading'} onPress={() => setChoice('reading')} />
      </View>

      {choice && (
        <>
          {choice === 'finished' && <DateField label="Finished on" value={finishedAt} onChange={setFinishedAt} max={today} />}
          <Text style={styles.label}>Format</Text>
          <View style={styles.optionRow}>
            {FORMATS.map((f) => (
              <Option key={f.value} label={f.label} selected={format === f.value} onPress={() => setFormat(f.value)} />
            ))}
          </View>
          <Field label="Pages" value={pages} onChangeText={setPages} keyboardType="number-pad" />
          <PrimaryButton title="Add to shelf" onPress={submit} />
          {error && <Text style={formStyles.error}>{error}</Text>}
        </>
      )}

      <TextButton title="Pick a different book" onPress={onCancel} />
    </View>
  );
}

const styles = StyleSheet.create({
  container: { padding: 24, gap: 8, maxWidth: 560, width: '100%', alignSelf: 'center' },
  cover: { alignItems: 'center', marginBottom: 8 },
  label: { fontSize: 14, marginTop: 8 },
  small: { fontSize: 13, opacity: 0.7 },
  optionRow: { flexDirection: 'row', gap: 8, marginTop: 8, flexWrap: 'wrap' },
  option: { borderWidth: 1, borderColor: '#1f3b3a', borderRadius: 999, paddingVertical: 8, paddingHorizontal: 16 },
  optionSelected: { backgroundColor: '#1f3b3a' },
  optionText: { color: '#1f3b3a', fontSize: 15 },
  optionTextSelected: { color: '#fff' },
});
