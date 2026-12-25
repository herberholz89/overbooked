import { useRef, useState } from 'react';
import { StyleSheet, Text, View } from 'react-native';

import { BookCover } from '@/components/BookCover';
import { DateField } from '@/components/DateField';
import { Field, formStyles, PrimaryButton } from '@/features/auth/formParts';
import { useAuth } from '@/features/auth/useAuth';
import { GeneratedCover } from '@/features/shelf/GeneratedCover';
import { spineColor } from '@/features/shelf/spineColor';
import { db } from '@/lib/firebase';
import { roomFor } from '@/theme/rooms';

import { checkFinishDate, localToday, parsePages } from './bookRules';
import { FormatOptions, Option, optionRowStyle } from './FormatOptions';
import { addFinishedBook, addReadingBook } from './bookStore';
import type { ReadingChoice } from './AddBookDraft';
import { save } from './save';
import type { Book, BookCandidate, BookFormat } from './types';

type Choice = 'finished' | 'reading';

function withoutPages({ pageCount: _pageCount, ...rest }: BookCandidate): BookCandidate {
  return rest;
}

const COVER = { width: 120, height: 180 };
const { tokens } = roomFor();

export function AddToShelf({
  candidate,
  readingBook,
  booksLoading,
  onDone,
  onAskSwap,
}: {
  candidate: BookCandidate;
  readingBook: Book | null;
  /** True until the reader's books have loaded, when readingBook can't be trusted yet. */
  booksLoading: boolean;
  onDone: () => void;
  /** Another book is being read: ask about it on its own page before starting this one. */
  onAskSwap: (choice: ReadingChoice) => void;
}) {
  const uid = useAuth().user?.uid;
  const today = localToday(new Date());
  const [choice, setChoice] = useState<Choice | null>(null);
  const [format, setFormat] = useState<BookFormat>('print');
  const [finishedAt, setFinishedAt] = useState(today);
  const [pages, setPages] = useState(candidate.pageCount ? String(candidate.pageCount) : '');
  const [error, setError] = useState<string | null>(null);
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

  function submit() {
    setError(null);
    if (!uid) return;
    const parsed = parsePages(pages);
    if (!parsed.ok) {
      setError(parsed.error);
      return;
    }
    // Only passed when the reader typed a value that differs from the search result.
    const pageOpt = parsed.pageCount && parsed.pageCount !== candidate.pageCount ? { pageCount: parsed.pageCount } : {};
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
      onAskSwap({ candidate: toSave, format, ...pageOpt });
      return;
    }
    finish(() => addReadingBook(db, uid, toSave, { format, ...pageOpt }, undefined));
  }

  return (
    <View style={styles.container}>
      {/* Hidden from screen readers: the heading below already says it. */}
      <View aria-hidden style={styles.cover}>
        <BookCover
          {...COVER}
          url={candidate.coverUrl}
          background={tokens.wallShade}
          fallback={
            // The book has no id yet, so its color on the shelf (picked from the id) can differ.
            <GeneratedCover
              book={candidate}
              {...COVER}
              color={spineColor(candidate.title, tokens.spineColors)}
              textColor={tokens.spineText}
            />
          }
        />
      </View>
      {/* Cut short so the choices below stay on the screen; the book's page shows both in full. */}
      <Text numberOfLines={3} style={styles.title}>
        Adding {candidate.title}
      </Text>
      {candidate.authors.length > 0 && (
        <Text numberOfLines={2} style={styles.small}>
          {candidate.authors.join(', ')}
        </Text>
      )}

      <View style={styles.optionRow}>
        <Option label="Finished" selected={choice === 'finished'} onPress={() => setChoice('finished')} />
        <Option label="Reading now" selected={choice === 'reading'} onPress={() => setChoice('reading')} />
      </View>

      {choice && (
        <>
          {choice === 'finished' && <DateField label="Finished on" value={finishedAt} onChange={setFinishedAt} max={today} />}
          <Text style={styles.label}>Format</Text>
          <FormatOptions value={format} onChange={setFormat} />
          <Field label="Pages" value={pages} onChangeText={setPages} keyboardType="number-pad" />
          <PrimaryButton title="Add to shelf" onPress={submit} />
          {error && <Text style={formStyles.error}>{error}</Text>}
        </>
      )}
    </View>
  );
}

const styles = StyleSheet.create({
  container: { padding: 24, gap: 8, maxWidth: 560, width: '100%', alignSelf: 'center' },
  cover: { alignItems: 'center', marginBottom: 8 },
  title: { fontSize: 22, fontWeight: '600', color: tokens.text },
  label: { fontSize: 14, marginTop: 8, color: tokens.text },
  small: { fontSize: 13, color: tokens.textMuted },
  optionRow: optionRowStyle,
});
