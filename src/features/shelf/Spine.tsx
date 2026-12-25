import { StyleSheet, View } from 'react-native';

import { displayTitle } from '@/features/books/bookRules';
import type { Book } from '@/features/books/types';
import type { RoomTokens } from '@/theme/rooms';

import { bookLabel } from './bookLabel';
import { FormatMark } from './FormatMark';
import { STANDING_HEIGHT, thicknessOf } from './grid';
import { spineLook } from './spineColor';
import { SpineTitle, SpineTrim, TITLE_ACROSS } from './SpineParts';
import { fitTitle, titleSizeFor } from './titleFit';

/** In grid units, so a spine looks the same at every shelf size. */
const BAND_OFFSET = 0.64;
const BAND = 0.145;
const GAP = 0.46;

/** A finished book standing spine out. */
export function Spine({ book, unit, tokens }: { book: Book; unit: number; tokens: RoomTokens }) {
  const thickness = thicknessOf(book.spine);
  const width = thickness * unit;
  const height = STANDING_HEIGHT * unit;
  const inset = (BAND_OFFSET + BAND + GAP) * unit;
  const markSize = Math.min(width * 0.6, unit * 1.2);
  const markSpace = book.format === 'print' ? 0 : markSize + GAP * unit;

  const length = height - 2 * inset - markSpace;
  const across = width * TITLE_ACROSS;
  const maxSize = titleSizeFor(thickness, unit);
  const look = spineLook(book, tokens);

  return (
    <View
      accessible
      accessibilityLabel={bookLabel(book)}
      style={[
        styles.spine,
        { width, height, backgroundColor: look.color, borderColor: tokens.shadow },
      ]}
    >
      <SpineTrim offset={BAND_OFFSET * unit} band={BAND * unit} thickness={width} bandColor={look.band} tokens={tokens} />
      {maxSize !== null && (
        <View testID="spine-title" style={[styles.titleArea, { top: inset, width: across, height: length }]}>
          {/* Laid out sideways, as long as its room, then turned to read top to bottom. */}
          <SpineTitle
            title={fitTitle(displayTitle(book), { length, across, maxSize })}
            length={length}
            color={look.text}
            sideways
          />
        </View>
      )}
      {book.format !== 'print' && (
        <View testID="spine-mark" style={[styles.mark, { bottom: inset, width: across, height: markSize }]}>
          <FormatMark format={book.format} color={look.text} size={markSize} />
        </View>
      )}
    </View>
  );
}

const styles = StyleSheet.create({
  spine: {
    overflow: 'hidden',
    borderTopLeftRadius: 2,
    borderTopRightRadius: 2,
    borderRightWidth: StyleSheet.hairlineWidth,
  },
  titleArea: { position: 'absolute', left: 0, alignItems: 'center', justifyContent: 'center' },
  mark: { position: 'absolute', left: 0, alignItems: 'center' },
});
