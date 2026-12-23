import { useRouter } from 'expo-router';
import { Pressable, StyleSheet, Text, View } from 'react-native';

import { roomFor } from '@/theme/rooms';

import { displayTitle } from './bookRules';
import type { Book } from './types';

const { tokens } = roomFor();

/** Books set aside, on Add a book only. Tapping one opens its page, where it can be picked back up. */
export function SetAsideList({ books }: { books: Book[] }) {
  const router = useRouter();
  const setAside = books.filter((b) => b.status === 'setAside');
  if (setAside.length === 0) return null;

  return (
    <View style={styles.section}>
      <Text style={styles.heading}>Set aside</Text>
      {setAside.map((book) => (
        <Pressable
          key={book.id}
          accessibilityRole="button"
          accessibilityLabel={`${displayTitle(book)}, set aside`}
          onPress={() => router.push(`/book/${book.id}`)}
          style={styles.row}
        >
          <Text style={styles.title}>{displayTitle(book)}</Text>
          {book.authors.length > 0 && <Text style={styles.small}>{book.authors.join(', ')}</Text>}
        </Pressable>
      ))}
    </View>
  );
}

const styles = StyleSheet.create({
  section: { marginTop: 24, gap: 8 },
  heading: { fontSize: 18, fontWeight: '600', color: tokens.text },
  row: { paddingVertical: 8, borderBottomWidth: StyleSheet.hairlineWidth, borderColor: tokens.shadow },
  title: { fontSize: 16, color: tokens.text },
  small: { fontSize: 13, color: tokens.textMuted },
});
