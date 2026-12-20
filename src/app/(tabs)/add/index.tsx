import { useRouter } from 'expo-router';
import { useRef, useState } from 'react';
import { Pressable, ScrollView, StyleSheet, Text, View } from 'react-native';

import { BookCover } from '@/components/BookCover';
import { Field, formStyles, PrimaryButton, TextButton } from '@/features/auth/formParts';
import { AddToShelf } from '@/features/books/AddToShelf';
import { ManualEntryForm } from '@/features/books/ManualEntryForm';
import { SetAsideList } from '@/features/books/SetAsideList';
import type { BookCandidate } from '@/features/books/types';
import { useBooks } from '@/features/books/useBooks';
import { googleBooksApiKey, SEARCH_UNAVAILABLE, searchBooks } from '@/features/search/searchBooks';
import { roomFor } from '@/theme/rooms';

type SearchState =
  | { kind: 'idle' }
  | { kind: 'searching' }
  | { kind: 'results'; results: BookCandidate[] }
  | { kind: 'error' };

const THUMBNAIL = { width: 48, height: 72 };
const { tokens } = roomFor();

function ResultRow({ book, onPress }: { book: BookCandidate; onPress: () => void }) {
  return (
    <Pressable accessibilityRole="button" onPress={onPress} style={styles.result}>
      <BookCover
        {...THUMBNAIL}
        url={book.coverUrl}
        background={tokens.wallShade}
        fallback={<View testID="blank-cover" style={{ ...THUMBNAIL, backgroundColor: tokens.wall }} />}
      />
      <View style={styles.resultText}>
        <Text style={styles.resultTitle}>{book.title}</Text>
        {book.authors.length > 0 && <Text style={styles.small}>{book.authors.join(', ')}</Text>}
        {book.pageCount !== undefined && <Text style={styles.small}>{book.pageCount} pages</Text>}
      </View>
    </Pressable>
  );
}

export default function AddScreen() {
  const router = useRouter();
  const { books, loading: booksLoading, readingBook } = useBooks();
  const [query, setQuery] = useState('');
  const [search, setSearch] = useState<SearchState>({ kind: 'idle' });
  const [manual, setManual] = useState(false);
  const [picked, setPicked] = useState<BookCandidate | null>(null);
  const latestSearch = useRef(0);

  async function runSearch() {
    const id = ++latestSearch.current;
    setSearch({ kind: 'searching' });
    try {
      const results = await searchBooks(query, {
        fetch: globalThis.fetch.bind(globalThis),
        googleApiKey: googleBooksApiKey(),
      });
      if (id === latestSearch.current) setSearch({ kind: 'results', results });
    } catch {
      if (id === latestSearch.current) setSearch({ kind: 'error' });
    }
  }

  if (picked) {
    return (
      <ScrollView>
        <AddToShelf
          candidate={picked}
          readingBook={readingBook}
          booksLoading={booksLoading}
          onDone={() => router.dismissTo('/')}
          onCancel={() => setPicked(null)}
        />
      </ScrollView>
    );
  }

  return (
    <ScrollView contentContainerStyle={styles.container}>
      <Field
        label="Search by title or author"
        value={query}
        onChangeText={setQuery}
        returnKeyType="search"
        onSubmitEditing={() => void runSearch()}
      />
      <PrimaryButton
        title={search.kind === 'searching' ? 'Searching…' : 'Search'}
        onPress={() => void runSearch()}
        disabled={search.kind === 'searching'}
      />

      {search.kind === 'error' && <Text style={formStyles.error}>{SEARCH_UNAVAILABLE}</Text>}
      {search.kind === 'results' && search.results.length === 0 && (
        <Text style={formStyles.notice}>No matches. Try fewer words, or enter it by hand.</Text>
      )}
      {search.kind === 'results' &&
        search.results.map((book, i) => (
          <ResultRow key={`${book.source}-${book.sourceId ?? i}`} book={book} onPress={() => setPicked(book)} />
        ))}

      {manual ? (
        <View style={styles.section}>
          <Text style={styles.heading}>Enter it by hand</Text>
          <ManualEntryForm onSubmit={setPicked} />
        </View>
      ) : (
        <TextButton title="Enter it by hand" onPress={() => setManual(true)} />
      )}

      <SetAsideList books={books} readingBook={readingBook} />
    </ScrollView>
  );
}

const styles = StyleSheet.create({
  container: { padding: 24, gap: 8, maxWidth: 560, width: '100%', alignSelf: 'center' },
  section: { marginTop: 16 },
  heading: { fontSize: 18, fontWeight: '600' },
  result: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 12,
    paddingVertical: 10,
    borderBottomWidth: StyleSheet.hairlineWidth,
    borderColor: '#999',
  },
  resultText: { flex: 1, gap: 2 },
  resultTitle: { fontSize: 16 },
  small: { fontSize: 13, opacity: 0.7 },
});
