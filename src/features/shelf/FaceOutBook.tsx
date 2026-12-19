import { View } from 'react-native';

import { BookCover } from '@/components/BookCover';
import type { Book } from '@/features/books/types';
import type { RoomTokens } from '@/theme/rooms';

import { bookLabel } from './bookLabel';
import { GeneratedCover } from './GeneratedCover';
import { FACEOUT_WIDTH, STANDING_HEIGHT } from './grid';
import { spineColor } from './spineColor';

/** The book being read, standing with its cover showing. */
export function FaceOutBook({ book, unit, tokens }: { book: Book; unit: number; tokens: RoomTokens }) {
  const size = { width: FACEOUT_WIDTH * unit, height: STANDING_HEIGHT * unit };
  const color = spineColor(book.id, tokens.spineColors);

  return (
    <View accessible accessibilityLabel={`Reading now: ${bookLabel(book)}`} style={size}>
      <BookCover
        {...size}
        url={book.coverUrl}
        background={tokens.shadow}
        fallback={<GeneratedCover book={book} {...size} color={color} textColor={tokens.spineText} />}
      />
    </View>
  );
}
