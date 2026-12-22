import { StyleSheet, Text, View } from 'react-native';

import { displayTitle } from '@/features/books/bookRules';
import type { Book } from '@/features/books/types';
import { SERIF } from '@/theme/fonts';
import type { RoomTokens } from '@/theme/rooms';

import { bookLabel } from './bookLabel';
import { FormatMark } from './FormatMark';
import { LYING_WIDTH, thicknessOf } from './grid';
import { spineColor } from './spineColor';

const PADDING = 4;

/** A book lying flat, spine facing out, as part of a stack. */
export function LyingBook({ book, unit, tokens }: { book: Book; unit: number; tokens: RoomTokens }) {
  const thickness = thicknessOf(book.spine);
  const width = LYING_WIDTH * unit;
  const height = thickness * unit;
  const markSize = Math.min(height * 0.6, unit * 1.2);

  return (
    <View
      accessible
      accessibilityLabel={`Lying flat: ${bookLabel(book)}`}
      style={[
        styles.book,
        { width, height, backgroundColor: spineColor(book.id, tokens.spineColors), borderColor: tokens.shadow },
      ]}
    >
      {/* At one unit a title is too small to read, as on thin standing spines. */}
      {thickness >= 2 && (
        <Text
          numberOfLines={1}
          style={[styles.title, { color: tokens.spineText, fontSize: Math.min(height * 0.5, 12) }]}
        >
          {displayTitle(book)}
        </Text>
      )}
      {book.format !== 'print' && <FormatMark format={book.format} color={tokens.spineText} size={markSize} />}
    </View>
  );
}

const styles = StyleSheet.create({
  book: {
    flexDirection: 'row',
    alignItems: 'center',
    paddingHorizontal: PADDING,
    gap: PADDING,
    overflow: 'hidden',
    borderRadius: 2,
    borderBottomWidth: StyleSheet.hairlineWidth,
  },
  title: { flex: 1, fontFamily: SERIF, textAlign: 'center' },
});
