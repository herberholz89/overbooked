import { useRouter } from 'expo-router';
import { useRef, useState } from 'react';
import { Pressable, ScrollView, StyleSheet, Text, View } from 'react-native';

import { BookCover } from '@/components/BookCover';
import { Field, formStyles, PrimaryButton, TextButton } from '@/features/auth/formParts';
import { useAddBookDraft } from '@/features/books/AddBookDraft';
import { pagesLabel } from '@/features/books/bookRules';
import { ManualEntryForm } from '@/features/books/ManualEntryForm';
import { SetAsideList } from '@/features/books/SetAsideList';
import type { BookCandidate } from '@/features/books/types';
import { useBooks } from '@/features/books/useBooks';
import { googleBooksApiKey, isOffline, SEARCH_OFFLINE, SEARCH_UNAVAILABLE, searchBooks } from '@/features/search/searchBooks';
import { roomFor } from '@/theme/rooms';

type SearchState =
  | { kind: 'idle' }
  | { kind: 'searching' }
  | { kind: 'results'; results: BookCandidate[] }
  | { kind: 'error'; offline: boolean };

const THUMBNAIL = { width: 48, height: 72 };
const { tokens } = roomFor();

function ResultRow({ book, onPress }: { book: BookCandidate; onPress: () => void }) {
  return (
    <Pressable accessibilityRole="button" onPress={onPress} style={styles.result}>
      <BookCover
        {...THUMBNAIL}
        url={book.coverUrl}
        background={tokens.wallShade}
        fallback={<View testID="blank-cover" style={{ ...THUMBNAIL, backgroundColor: tokens.wallShade }} />}
      />
      <View style={styles.resultText}>
        <Text numberOfLines={3} style={styles.resultTitle}>
          {book.title}
        </Text>
        {book.authors.length > 0 && (
          <Text numberOfLines={1} style={styles.small}>
            {book.authors.join(', ')}
          </Text>
        )}
        {book.pageCount !== undefined && <Text style={styles.small}>{pagesLabel(book.pageCount)}</Text>}
      </View>
    </Pressable>
  );
}

export default function AddScreen() {
  // A new session after each added book starts the search over.
  const { session } = useAddBookDraft();
  return <SearchPage key={session} />;
}

function SearchPage() {
  const router = useRouter();
  const { pick } = useAddBookDraft();
  const { books } = useBooks();
  const [query, setQuery] = useState('');
  const [search, setSearch] = useState<SearchState>({ kind: 'idle' });
  const [manual, setManual] = useState(false);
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
      if (id === latestSearch.current) setSearch({ kind: 'error', offline: isOffline() });
    }
  }

  function clearSearch() {
    latestSearch.current += 1; // a search still running won't fill the list back in
    setQuery('');
    setSearch({ kind: 'idle' });
  }

  function choose(candidate: BookCandidate) {
    pick(candidate);
    router.push('/add/confirm');
  }

  return (
    <ScrollView testID="add-search" style={styles.page} contentContainerStyle={styles.container}>
      <View style={styles.searchField}>
        <Field
          label="Search by title or author"
          value={query}
          onChangeText={setQuery}
          returnKeyType="search"
          onSubmitEditing={() => void runSearch()}
          style={styles.searchInput}
        />
        {query !== '' && (
          <Pressable
            accessibilityRole="button"
            accessibilityLabel="Clear search"
            onPress={clearSearch}
            hitSlop={8}
            style={styles.clear}
          >
            <Text style={styles.clearMark}>×</Text>
          </Pressable>
        )}
      </View>
      <PrimaryButton
        title={search.kind === 'searching' ? 'Searching…' : 'Search'}
        onPress={() => void runSearch()}
        disabled={search.kind === 'searching'}
      />

      {search.kind === 'error' && (
        <Text style={formStyles.error}>{search.offline ? SEARCH_OFFLINE : SEARCH_UNAVAILABLE}</Text>
      )}
      {search.kind === 'results' && search.results.length === 0 && (
        <Text style={formStyles.notice}>No matches. Try fewer words, or enter it by hand.</Text>
      )}
      {search.kind === 'results' &&
        search.results.map((book, i) => (
          <ResultRow key={`${book.source}-${book.sourceId ?? i}`} book={book} onPress={() => choose(book)} />
        ))}

      {manual ? (
        <View style={styles.section}>
          <Text style={styles.heading}>Enter it by hand</Text>
          <ManualEntryForm onSubmit={choose} />
        </View>
      ) : (
        <TextButton title="Enter it by hand" onPress={() => setManual(true)} />
      )}

      <SetAsideList books={books} />
    </ScrollView>
  );
}

const styles = StyleSheet.create({
  page: { backgroundColor: tokens.wall },
  container: { padding: 24, gap: 8, maxWidth: 560, width: '100%', alignSelf: 'center' },
  section: { marginTop: 16 },
  searchField: { gap: 8 },
  // Room on the right for the clear button; the rest of the look comes from Field.
  searchInput: { paddingRight: 44 },
  // Sits inside the field's right end, level with the text.
  clear: {
    position: 'absolute',
    right: 6,
    bottom: 6,
    width: 32,
    height: 32,
    borderRadius: 16,
    alignItems: 'center',
    justifyContent: 'center',
    backgroundColor: tokens.wall,
  },
  clearMark: { fontSize: 20, lineHeight: 22, color: tokens.text },
  heading: { fontSize: 18, fontWeight: '600', color: tokens.text },
  result: {
    flexDirection: 'row',
    alignItems: 'flex-start',
    gap: 12,
    paddingVertical: 10,
    borderBottomWidth: StyleSheet.hairlineWidth,
    borderColor: tokens.shadow,
  },
  resultText: { flex: 1, gap: 2 },
  resultTitle: { fontSize: 16, color: tokens.text },
  small: { fontSize: 13, color: tokens.textMuted },
});
