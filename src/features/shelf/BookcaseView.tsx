import { StyleSheet, View } from 'react-native';

import type { Book } from '@/features/books/types';
import { DecorationArt } from '@/features/rewards/DecorationArt';
import { decorationById, sizeOf } from '@/features/rewards/decorations';
import type { RoomTokens } from '@/theme/rooms';

import { DecorationPiece } from './DecorationPiece';
import { FaceOutBook } from './FaceOutBook';
import { Spine } from './Spine';
import { StackView } from './StackView';
import type { DecorationItem, Placed, RowSpec, ShelfItem } from './types';

/** One item, drawn where it stands in its row. */
function Piece({
  item,
  booksById,
  tokens,
  unit,
}: {
  item: ShelfItem;
  booksById: Map<string, Book>;
  tokens: RoomTokens;
  unit: number;
}) {
  switch (item.kind) {
    case 'book':
    case 'faceout': {
      const book = booksById.get(item.bookId);
      if (!book) return null;
      const Book = item.kind === 'faceout' ? FaceOutBook : Spine;
      return <Book book={book} unit={unit} tokens={tokens} />;
    }
    case 'stack':
      return <StackView stack={item} booksById={booksById} unit={unit} tokens={tokens} />;
    case 'decoration':
      return <DecorationPiece decorationId={item.decorationId} look={item} unit={unit} />;
  }
}

/** Where each row's top edge is, in units from the top of the frame (the frame is one unit thick). */
function rowTops(rows: RowSpec[]): number[] {
  const tops: number[] = [];
  let top = 1;
  for (const row of rows) {
    tops.push(top);
    top += row.clearance + 1;
  }
  return tops;
}

/** A floor decoration's hanging leaves, over the row below. The last row has only its board below it. */
function Hang({ item, rows, tops, unit }: { item: DecorationItem; rows: RowSpec[]; tops: number[]; unit: number }) {
  const decoration = decorationById(item.decorationId);
  const row = rows[item.row];
  if (!decoration || !row) return null;
  const { width, height, hang } = sizeOf(decoration, item.variant);
  if (hang === 0) return null;
  const shown = item.row === rows.length - 1 ? Math.min(hang, 1) : hang;
  return (
    <View
      testID={`hang-${item.id}`}
      pointerEvents="none"
      style={{
        position: 'absolute',
        left: (1 + item.offset) * unit,
        top: (tops[item.row] + row.clearance) * unit,
        width: width * unit,
        height: shown * unit,
        overflow: 'hidden',
      }}
    >
      <View style={{ marginTop: -height * unit }}>
        <DecorationArt decoration={decoration} unit={unit} variant={item.variant} mirrored={item.mirrored} />
      </View>
    </View>
  );
}

/** The bookcase, drawn from its rows, with one unit of frame around it. */
export function BookcaseView({
  rows,
  items,
  booksById,
  tokens,
  unit,
  highlight,
}: {
  rows: RowSpec[];
  items: ShelfItem[];
  booksById: Map<string, Book>;
  tokens: RoomTokens;
  /** Points per grid unit (see bookcaseUnit). */
  unit: number;
  /** While dragging: every place that would take the piece, and the one it would land in now. */
  highlight?: { placed: Placed[]; target: Placed | null };
}) {
  const tops = rowTops(rows);
  const box = (spot: Placed) => ({ left: spot.offset * unit, width: spot.width * unit, height: spot.height * unit });

  return (
    <View style={[styles.frame, { padding: unit, paddingBottom: 0, backgroundColor: tokens.caseWoodDark }]}>
      {rows.map((row, index) => (
        <View key={index}>
          <View
            style={{ width: row.width * unit, height: row.clearance * unit, backgroundColor: tokens.caseBack }}
          >
            {highlight?.placed
              .filter((spot) => spot.row === index)
              .map((spot, i) => (
                <View
                  key={`option-${i}`}
                  pointerEvents="none"
                  style={[styles.item, styles.option, box(spot), { borderColor: tokens.light }]}
                />
              ))}
            {highlight?.target?.row === index && (
              <View
                testID="drop-target"
                pointerEvents="none"
                style={[styles.item, styles.target, box(highlight.target), { backgroundColor: tokens.light }]}
              />
            )}
            {items
              .filter((item) => item.row === index)
              .map((item) => (
                <View key={item.id} testID={`item-${item.id}`} style={[styles.item, { left: item.offset * unit }]}>
                  <Piece item={item} booksById={booksById} tokens={tokens} unit={unit} />
                </View>
              ))}
          </View>
          <View style={{ height: unit, backgroundColor: tokens.caseWood }} />
        </View>
      ))}
      {items.map((item) =>
        item.kind === 'decoration' ? <Hang key={item.id} item={item} rows={rows} tops={tops} unit={unit} /> : null,
      )}
    </View>
  );
}

const styles = StyleSheet.create({
  frame: { alignSelf: 'center', borderRadius: 4 },
  item: { position: 'absolute', bottom: 0 },
  option: { borderWidth: 1, borderRadius: 2, opacity: 0.6 },
  target: { opacity: 0.3, borderRadius: 2 },
});
