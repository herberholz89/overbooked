import { View } from 'react-native';

import type { Book } from '@/features/books/types';
import type { RoomTokens } from '@/theme/rooms';

import { DecorationPiece } from './DecorationPiece';
import { LYING_WIDTH } from './grid';
import { LyingBook } from './LyingBook';
import type { StackItem } from './types';

/** Books lying flat, bottom first in the data and drawn bottom-up, with the topper centered on top. */
export function StackView({
  stack,
  booksById,
  unit,
  tokens,
}: {
  stack: StackItem;
  booksById: Map<string, Book>;
  unit: number;
  tokens: RoomTokens;
}) {
  const { topper } = stack;
  return (
    <View style={{ width: LYING_WIDTH * unit, alignItems: 'center' }}>
      {topper && <DecorationPiece decorationId={topper.decorationId} look={topper} unit={unit} />}
      {[...stack.bookIds].reverse().map((id) => {
        const book = booksById.get(id);
        return book ? <LyingBook key={id} book={book} unit={unit} tokens={tokens} /> : null;
      })}
    </View>
  );
}
