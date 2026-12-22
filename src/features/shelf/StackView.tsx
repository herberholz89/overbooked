import type { ReactNode } from 'react';
import { View } from 'react-native';

import type { Book } from '@/features/books/types';
import type { RoomTokens } from '@/theme/rooms';

import { DecorationPiece } from './DecorationPiece';
import { LYING_WIDTH } from './grid';
import { LyingBook } from './LyingBook';
import type { StackItem } from './types';

/** One piece of a stack: a book in it, or the decoration on top. */
export type StackPiece = { kind: 'book'; bookId: string } | { kind: 'topper' };

/**
 * Books lying flat, bottom first in the data and drawn bottom-up, with the topper centered on top.
 * `wrap` lets the bookcase make each piece draggable on its own.
 */
export function StackView({
  stack,
  booksById,
  unit,
  tokens,
  wrap = (_piece, node) => node,
}: {
  wrap?: (piece: StackPiece, node: ReactNode) => ReactNode;
  stack: StackItem;
  booksById: Map<string, Book>;
  unit: number;
  tokens: RoomTokens;
}) {
  const { topper } = stack;
  return (
    <View style={{ width: LYING_WIDTH * unit, alignItems: 'center' }}>
      {topper && (
        <View key="topper">
          {wrap({ kind: 'topper' }, <DecorationPiece decorationId={topper.decorationId} look={topper} unit={unit} />)}
        </View>
      )}
      {[...stack.bookIds].reverse().map((id) => {
        const book = booksById.get(id);
        return book ? (
          <View key={id}>{wrap({ kind: 'book', bookId: id }, <LyingBook book={book} unit={unit} tokens={tokens} />)}</View>
        ) : null;
      })}
    </View>
  );
}
