import { StyleSheet, Text, View } from 'react-native';

import { displayTitle } from '@/features/books/bookRules';
import type { Book } from '@/features/books/types';
import { SERIF } from '@/theme/fonts';

/** The cover for a book without a picture: a plain color with its title and authors. */
export function GeneratedCover({
  book,
  width,
  height,
  color,
  textColor,
}: {
  book: Pick<Book, 'title' | 'customTitle' | 'authors'>;
  width: number;
  height: number;
  color: string;
  textColor: string;
}) {
  const text = { color: textColor };
  return (
    <View testID="generated-cover" style={[styles.cover, { width, height, padding: width * 0.08, backgroundColor: color }]}>
      <Text numberOfLines={4} style={[styles.title, text, { fontSize: width * 0.16, lineHeight: width * 0.21 }]}>
        {displayTitle(book)}
      </Text>
      {book.authors.length > 0 && (
        <Text numberOfLines={2} style={[styles.authors, text, { fontSize: width * 0.12 }]}>
          {book.authors.join(', ')}
        </Text>
      )}
    </View>
  );
}

const styles = StyleSheet.create({
  cover: { justifyContent: 'space-between' },
  title: { fontFamily: SERIF },
  authors: { opacity: 0.85 },
});
