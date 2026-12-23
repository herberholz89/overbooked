import { useLocalSearchParams, useRouter } from 'expo-router';
import { StyleSheet, Text, View } from 'react-native';

import { PrimaryButton, wallButton } from '@/features/auth/formParts';
import { BookPage } from '@/features/books/BookPage';
import { useBooks } from '@/features/books/useBooks';
import { roomFor } from '@/theme/rooms';

const { tokens } = roomFor();

/** /book/{id}: the book's page, or a line saying it's gone (removed elsewhere, or an old link). */
export default function BookScreen() {
  const router = useRouter();
  const { id } = useLocalSearchParams<{ id: string }>();
  const { books, loading } = useBooks();
  const book = books.find((b) => b.id === id);

  if (book) return <BookPage book={book} />;
  return (
    <View style={styles.container}>
      {loading ? (
        <Text style={styles.text}>Loading…</Text>
      ) : (
        <>
          <Text style={styles.text}>This book isn&apos;t on your shelves anymore.</Text>
          <PrimaryButton title="Back to the shelf" onPress={() => router.dismissTo('/')} {...wallButton} />
        </>
      )}
    </View>
  );
}

const styles = StyleSheet.create({
  container: { padding: 24, gap: 8, maxWidth: 560, width: '100%', alignSelf: 'center' },
  text: { fontSize: 16, color: tokens.text },
});
