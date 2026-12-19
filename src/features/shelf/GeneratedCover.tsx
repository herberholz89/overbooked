import { StyleSheet, Text, View } from 'react-native';

import { displayTitle } from '@/features/books/bookRules';
import type { Book } from '@/features/books/types';
import { SERIF } from '@/theme/fonts';
import type { RoomTokens } from '@/theme/rooms';

import { spineColor } from './spineColor';

/** The cover for a book without a picture: its spine color, title and authors. */
export function GeneratedCover({
  book,
  width,
  height,
  tokens,
}: {
  book: Book;
  width: number;
  height: number;
  tokens: RoomTokens;
}) {
  const text = { color: tokens.spineText };
  return (
    <View
      style={[
        styles.cover,
        { width, height, padding: width * 0.08, backgroundColor: spineColor(book.id, tokens.spineColors) },
      ]}
    >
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
