import { StyleSheet, View } from 'react-native';

import type { Book } from '@/features/books/types';
import type { RoomTokens } from '@/theme/rooms';

import { FaceOutBook } from './FaceOutBook';
import { Spine } from './Spine';
import type { RowSpec, ShelfItem } from './types';

/** The bookcase, drawn from its rows, with one unit of frame around it. */
export function BookcaseView({
  rows,
  items,
  booksById,
  tokens,
  width,
}: {
  rows: RowSpec[];
  items: ShelfItem[];
  booksById: Map<string, Book>;
  tokens: RoomTokens;
  width: number;
}) {
  const unit = Math.floor(width / (rows[0].width + 2));

  return (
    <View style={[styles.frame, { padding: unit, paddingBottom: 0, backgroundColor: tokens.caseWoodDark }]}>
      {rows.map((row, index) => (
        <View key={index}>
          <View
            style={{ width: row.width * unit, height: row.clearance * unit, backgroundColor: tokens.caseBack }}
          >
            {items
              .filter((item) => item.row === index)
              .map((item) => {
                const book = booksById.get(item.bookId);
                if (!book) return null;
                const Piece = item.kind === 'faceout' ? FaceOutBook : Spine;
                return (
                  <View key={item.id} testID={`item-${item.id}`} style={[styles.item, { left: item.offset * unit }]}>
                    <Piece book={book} unit={unit} tokens={tokens} />
                  </View>
                );
              })}
          </View>
          <View style={{ height: unit, backgroundColor: tokens.caseWood }} />
        </View>
      ))}
    </View>
  );
}

const styles = StyleSheet.create({
  frame: { alignSelf: 'center', borderRadius: 4 },
  item: { position: 'absolute', bottom: 0 },
});
