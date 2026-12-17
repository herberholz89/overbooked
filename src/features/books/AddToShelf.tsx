import { useState } from 'react';
import { Pressable, StyleSheet, Text, View } from 'react-native';

import { DateField } from '@/components/DateField';
import { Field, formStyles, PrimaryButton, TextButton } from '@/features/auth/formParts';
import { useAuth } from '@/features/auth/useAuth';
import { db } from '@/lib/firebase';

import { checkFinishDate, displayTitle, localToday } from './bookRules';
import { addFinishedBook, addReadingBook } from './bookStore';
import type { Book, BookCandidate, BookFormat, Swap } from './types';

type Choice = 'finished' | 'reading';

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

/** Started, not awaited: Firestore shows the change at once (offline too) and syncs later. */
function save(op: Promise<void>) {
  void op.catch((e) => console.error('Saving the book failed', e));
}

export function AddToShelf({
  candidate,
  readingBook,
  onDone,
  onCancel,
}: {
  candidate: BookCandidate;
  readingBook: Book | null;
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
    save(addReadingBook(db, uid, candidate, { format, ...(parsed.pageCount && { pageCount: parsed.pageCount }) }, swap));
    onDone();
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
      save(addFinishedBook(db, uid, candidate, { format, finishedAt, ...pageOpt }));
      onDone();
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
        <Text style={styles.heading}>What about {displayTitle(readingBook)}?</Text>
        <Text style={styles.small}>You can only be reading one book at a time.</Text>
        <PrimaryButton
          title="I finished it"
          onPress={() => startReading({ bookId: readingBook.id, action: 'finish', finishedAt: today })}
        />
        <PrimaryButton title="Set it aside" onPress={() => startReading({ bookId: readingBook.id, action: 'setAside' })} />
        <TextButton title="Cancel" onPress={() => setAsking(false)} />
      </View>
    );
  }

  return (
    <View style={styles.container}>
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
  heading: { fontSize: 22, fontWeight: '600' },
  label: { fontSize: 14, marginTop: 8 },
  small: { fontSize: 13, opacity: 0.7 },
  optionRow: { flexDirection: 'row', gap: 8, marginTop: 8, flexWrap: 'wrap' },
  option: { borderWidth: 1, borderColor: '#1f3b3a', borderRadius: 999, paddingVertical: 8, paddingHorizontal: 16 },
  optionSelected: { backgroundColor: '#1f3b3a' },
  optionText: { color: '#1f3b3a', fontSize: 15 },
  optionTextSelected: { color: '#fff' },
});
