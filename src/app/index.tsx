import { useRouter } from 'expo-router';
import { ScrollView, StyleSheet, Text, View } from 'react-native';

import { signOutUser } from '@/features/auth/authService';
import { PrimaryButton, TextButton } from '@/features/auth/formParts';
import { useAuth } from '@/features/auth/useAuth';
import { displayTitle, finishedBooks } from '@/features/books/bookRules';
import type { Book } from '@/features/books/types';
import { useBooks } from '@/features/books/useBooks';

function BookRow({ book }: { book: Book }) {
  return (
    <View style={styles.row}>
      <Text style={styles.bookTitle}>{displayTitle(book)}</Text>
      {book.authors.length > 0 && <Text style={styles.authors}>{book.authors.join(', ')}</Text>}
    </View>
  );
}

/** Finished books grouped by year, newest year first; newest finish date first within a year. */
function byYear(books: Book[]): [number, Book[]][] {
  const groups = new Map<number, Book[]>();
  for (const b of finishedBooks(books)) {
    if (b.year === undefined) continue;
    groups.set(b.year, [...(groups.get(b.year) ?? []), b]);
  }
  return [...groups.entries()]
    .sort(([a], [b]) => b - a)
    .map(([year, list]) => [year, [...list].sort((a, b) => (b.finishedAt ?? '').localeCompare(a.finishedAt ?? ''))]);
}

// Milestone 2 home: a plain list until the shelf arrives in milestone 3.
export default function HomeScreen() {
  const router = useRouter();
  const { user } = useAuth();
  const { books, loading, readingBook } = useBooks();
  const years = byYear(books);
  const empty = !loading && !readingBook && years.length === 0;
  const buildTime = process.env.EXPO_PUBLIC_BUILD_TIME ?? 'dev';

  return (
    <ScrollView contentContainerStyle={styles.container}>
      <Text style={styles.title}>Overbooked</Text>
      <PrimaryButton title="Add a book" onPress={() => router.push('/add')} />

      {readingBook && (
        <View style={styles.section}>
          <Text style={styles.heading}>Reading now</Text>
          <BookRow book={readingBook} />
        </View>
      )}

      {years.map(([year, list]) => (
        <View key={year} style={styles.section}>
          <Text style={styles.heading}>Finished in {year}</Text>
          {list.map((b) => (
            <BookRow key={b.id} book={b} />
          ))}
        </View>
      ))}

      {empty && (
        <Text style={styles.empty}>No books yet. Add one you&apos;ve finished, or the one you&apos;re reading now.</Text>
      )}

      <View style={styles.footer}>
        <Text style={styles.small}>Signed in as {user?.displayName ?? user?.email ?? 'unknown'}</Text>
        <Text style={styles.small}>Build {buildTime}</Text>
        <TextButton title="Sign out" onPress={() => void signOutUser()} />
      </View>
    </ScrollView>
  );
}

const styles = StyleSheet.create({
  container: { padding: 24, gap: 8, maxWidth: 560, width: '100%', alignSelf: 'center' },
  title: { fontSize: 28, fontWeight: '600', marginBottom: 8 },
  section: { marginTop: 16, gap: 8 },
  heading: { fontSize: 18, fontWeight: '600' },
  row: { paddingVertical: 4 },
  bookTitle: { fontSize: 16 },
  authors: { fontSize: 13, opacity: 0.7 },
  empty: { marginTop: 24, opacity: 0.8 },
  footer: { marginTop: 32, gap: 4 },
  small: { fontSize: 12, opacity: 0.7 },
});
