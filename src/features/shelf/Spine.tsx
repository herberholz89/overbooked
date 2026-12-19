import { StyleSheet, Text, View } from 'react-native';

import { displayTitle } from '@/features/books/bookRules';
import type { Book } from '@/features/books/types';
import { SERIF } from '@/theme/fonts';
import type { RoomTokens } from '@/theme/rooms';

import { bookLabel } from './bookLabel';
import { FormatMark } from './FormatMark';
import { STANDING_HEIGHT, thicknessOf } from './grid';
import { spineColor } from './spineColor';

/** Narrower than this, a title is too small to read. */
const MIN_TITLE_WIDTH = 14;
const PADDING = 6;

/** A finished book standing spine out. */
export function Spine({ book, unit, tokens }: { book: Book; unit: number; tokens: RoomTokens }) {
  const width = thicknessOf(book.spine) * unit;
  const height = STANDING_HEIGHT * unit;
  const markSize = Math.min(width * 0.6, unit * 1.2);
  const markSpace = book.format === 'print' ? 0 : markSize + PADDING;
  // Laid out sideways (as long as the spine is tall), then turned to read bottom to top.
  const titleLength = height - 2 * PADDING - markSpace;

  return (
    <View
      accessible
      accessibilityLabel={bookLabel(book)}
      style={[
        styles.spine,
        { width, height, backgroundColor: spineColor(book.id, tokens.spineColors), borderColor: tokens.shadow },
      ]}
    >
      {width >= MIN_TITLE_WIDTH && (
        <View style={[styles.titleArea, { height: titleLength }]}>
          <Text
            numberOfLines={1}
            style={[
              styles.title,
              {
                width: titleLength,
                color: tokens.spineText,
                fontSize: Math.min(width * 0.5, 14),
                lineHeight: Math.min(width * 0.75, 20),
              },
            ]}
          >
            {displayTitle(book)}
          </Text>
        </View>
      )}
      <View style={styles.mark}>
        <FormatMark format={book.format} color={tokens.spineText} size={markSize} />
      </View>
    </View>
  );
}

const styles = StyleSheet.create({
  spine: {
    alignItems: 'center',
    paddingTop: PADDING,
    overflow: 'hidden',
    borderTopLeftRadius: 2,
    borderTopRightRadius: 2,
    borderRightWidth: StyleSheet.hairlineWidth,
  },
  titleArea: { width: '100%', alignItems: 'center', justifyContent: 'center' },
  title: { flexShrink: 0, fontFamily: SERIF, textAlign: 'center', transform: [{ rotate: '-90deg' }] },
  mark: { position: 'absolute', bottom: PADDING },
});
