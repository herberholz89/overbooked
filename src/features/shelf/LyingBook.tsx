import { StyleSheet, View } from 'react-native';

import { displayTitle } from '@/features/books/bookRules';
import type { Book } from '@/features/books/types';
import type { RoomTokens } from '@/theme/rooms';

import { bookLabel } from './bookLabel';
import { FormatMark } from './FormatMark';
import { LYING_WIDTH, thicknessOf } from './grid';
import { spineLook } from './spineColor';
import { SpineTitle, SpineTrim, TITLE_ACROSS } from './SpineParts';
import { fitTitle, titleSizeFor } from './titleFit';

/** In grid units. Tighter than on a standing spine: a lying book is shorter than a standing one is tall. */
const BAND_OFFSET = 0.25;
const BAND = 0.145;
const GAP = 0.25;

/** A book lying flat, spine facing out, as part of a stack. */
export function LyingBook({ book, unit, tokens }: { book: Book; unit: number; tokens: RoomTokens }) {
  const thickness = thicknessOf(book.spine);
  const width = LYING_WIDTH * unit;
  const height = thickness * unit;
  const inset = (BAND_OFFSET + BAND + GAP) * unit;
  const markSize = Math.min(height * 0.6, unit * 0.8);
  const markSpace = book.format === 'print' ? 0 : markSize + GAP * unit;

  const length = width - 2 * inset - markSpace;
  const across = height * TITLE_ACROSS;
  const maxSize = titleSizeFor(thickness, unit);
  const look = spineLook(book, tokens);

  return (
    <View
      accessible
      accessibilityLabel={`Lying flat: ${bookLabel(book)}`}
      style={[
        styles.book,
        { width, height, backgroundColor: look.color, borderColor: tokens.shadow },
      ]}
    >
      <SpineTrim lying offset={BAND_OFFSET * unit} band={BAND * unit} thickness={height} bandColor={look.band} tokens={tokens} />
      {maxSize !== null && (
        <View testID="spine-title" style={[styles.titleArea, { left: inset, width: length, height: across }]}>
          <SpineTitle
            title={fitTitle(displayTitle(book), { length, across, maxSize })}
            length={length}
            color={look.text}
          />
        </View>
      )}
      {book.format !== 'print' && (
        <View testID="spine-mark" style={[styles.mark, { right: inset, width: markSize, height: across }]}>
          <FormatMark format={book.format} color={look.text} size={markSize} />
        </View>
      )}
    </View>
  );
}

const styles = StyleSheet.create({
  book: { overflow: 'hidden', borderRadius: 2, borderBottomWidth: StyleSheet.hairlineWidth },
  titleArea: { position: 'absolute', top: 0, alignItems: 'center', justifyContent: 'center' },
  mark: { position: 'absolute', top: 0, alignItems: 'center', justifyContent: 'center' },
});
