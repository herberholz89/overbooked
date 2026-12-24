import { useRef, useState, type ReactNode } from 'react';
import { StyleSheet, View } from 'react-native';

import type { Book } from '@/features/books/types';
import { DecorationArt } from '@/features/rewards/DecorationArt';
import { decorationById, sizeOf } from '@/features/rewards/decorations';
import type { RoomTokens } from '@/theme/rooms';

import {
  applyDrop,
  dropTarget,
  grabFor,
  liftPiece,
  stacksTaking,
  toggleLie,
  type Grab,
  type Layout,
  type Target,
} from './arrange';
import { DecorationPiece } from './DecorationPiece';
import { Draggable, type DragMove } from './Draggable';
import { FaceOutBook } from './FaceOutBook';
import { footprintOf, LYING_WIDTH, thicknessOf } from './grid';
import { Spine } from './Spine';
import { StackView, type StackPiece } from './StackView';
import type { DecorationItem, Placed, RowSpec, ShelfItem, StackItem } from './types';

/** A drag in progress: what it lifts, and where the pressed piece sat, in grid units. */
type Drag = { key: string; grab: Grab; left: number; top: number; width: number; landWidth: number };
type Highlight = { placed: Placed[]; target: Placed | null };

/** One item, drawn where it stands in its row. */
function Piece({
  item,
  booksById,
  tokens,
  unit,
  wrap,
  dragging = false,
}: {
  item: ShelfItem;
  booksById: Map<string, Book>;
  tokens: RoomTokens;
  unit: number;
  wrap: (piece: StackPiece, node: ReactNode) => ReactNode;
  /** Being dragged: a decoration is drawn whole, hanging leaves included. */
  dragging?: boolean;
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
      return <StackView stack={item} booksById={booksById} unit={unit} tokens={tokens} wrap={wrap} />;
    case 'decoration':
      return <DecorationPiece decorationId={item.decorationId} look={item} unit={unit} whole={dragging} />;
  }
}

/** Where a stack piece sits, in grid units: its left edge, top edge and width. */
function stackPieceBox(stack: StackItem, piece: StackPiece, floorTop: number, booksById: Map<string, Book>) {
  const thickness = (id: string) => {
    const book = booksById.get(id);
    return book ? thicknessOf(book.spine) : 0;
  };
  const books = stack.bookIds.reduce((sum, id) => sum + thickness(id), 0);
  if (piece.kind === 'topper') {
    const decoration = stack.topper && decorationById(stack.topper.decorationId);
    const { width, height } = decoration ? sizeOf(decoration, stack.topper?.variant) : { width: 0, height: 0 };
    return { left: stack.offset + (LYING_WIDTH - width) / 2, top: floorTop - books - height, width };
  }
  const below = stack.bookIds.slice(0, stack.bookIds.indexOf(piece.bookId) + 1);
  return { left: stack.offset, top: floorTop - below.reduce((sum, id) => sum + thickness(id), 0), width: LYING_WIDTH };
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

/**
 * The bookcase, drawn from its rows, with one unit of frame around it. Every piece can be held and
 * dragged, and books double-tapped to lie down or stand up; each change goes to `onArrange` whole.
 */
export function BookcaseView({
  rows,
  items,
  booksById,
  tokens,
  unit,
  canArrange = false,
  onArrange,
  onBlocked,
  onDecorationTap,
  onBookTap,
  highlight: shown,
}: {
  rows: RowSpec[];
  items: ShelfItem[];
  booksById: Map<string, Book>;
  tokens: RoomTokens;
  /** Points per grid unit (see bookcaseUnit). */
  unit: number;
  canArrange?: boolean;
  onArrange?: (items: ShelfItem[]) => void;
  /** A hold while arranging is off. */
  onBlocked?: () => void;
  /** A tap on a floor decoration (its id) or on a stack's topper (the stack's id). */
  onDecorationTap?: (itemId: string) => void;
  /** A tap on a book: standing, face out, or any book in a stack (its own id). Works while arranging is off. */
  onBookTap?: (bookId: string) => void;
  /** Extra highlight from outside, such as a newly placed decoration. */
  highlight?: Highlight;
}) {
  const tops = rowTops(rows);
  const box = (spot: Placed) => ({ left: spot.offset * unit, width: spot.width * unit, height: spot.height * unit });
  const layout: Layout = { items, rows, booksById };

  // The drag lives in a ref for the gesture callbacks (which may run before a re-render), and in
  // state for drawing.
  const [drag, setDragState] = useState<Drag | null>(null);
  const dragRef = useRef<Drag | null>(null);
  const setDrag = (d: Drag | null) => {
    dragRef.current = d;
    setDragState(d);
  };
  const [dragLight, setDragLight] = useState<Highlight | null>(null);
  const [shake, setShake] = useState({ key: '', n: 0 });
  const lastTarget = useRef<string>('');
  const highlight = dragLight ?? shown;

  const nope = (key: string) => setShake((was) => ({ key, n: was.n + 1 }));
  const where = (d: Drag, m: DragMove) => {
    const finger = { x: d.left + (m.x + m.dx) / unit, y: d.top + (m.y + m.dy) / unit };
    // The piece that lands is centered where the pressed one is (a book off a stack lands standing).
    const leftX = d.left + m.dx / unit + (d.width - d.landWidth) / 2;
    return dropTarget(layout, d.grab, { leftX, finger });
  };
  const targetBox = (d: Drag, target: Target | null): Placed | null => {
    if (!target) return null;
    if (target.kind === 'floor') {
      const lifted = liftPiece(layout, d.grab);
      return lifted && { row: target.row, offset: target.offset, width: lifted.width, height: lifted.height };
    }
    const other = items.find((i) => i.id === target.itemId);
    return other ? footprintOf(other, booksById) : null;
  };

  /** Touch handling for one pressable piece: a whole item, or one piece of a stack (`bookId`: the book pressed). */
  const handlers = (
    item: ShelfItem,
    key: string,
    grab: Grab,
    origin: { left: number; top: number; width: number },
    bookId?: string,
  ) => {
    const decorationId = item.kind === 'decoration' ? item.id : grab.part === 'top' && item.kind === 'stack' && item.topper ? item.id : null;
    return {
      testID: `drag-${key}`,
      enabled: canArrange,
      shakeKey: shake.key === key ? shake.n : 0,
      onBlocked,
      onStart: () => {
        const lifted = liftPiece(layout, grab);
        if (!lifted) return;
        const d = { key, grab, ...origin, landWidth: lifted.width };
        setDrag(d);
        lastTarget.current = '';
        // A decoration lights up every stack that would take it.
        setDragLight({ placed: stacksTaking(layout, grab), target: null });
      },
      onMove: (m: DragMove) => {
        const d = dragRef.current;
        if (!d) return;
        const target = where(d, m);
        const id = JSON.stringify(target);
        if (id === lastTarget.current) return;
        lastTarget.current = id;
        setDragLight((was) => ({ placed: was?.placed ?? [], target: targetBox(d, target) }));
      },
      onDrop: (m: DragMove) => {
        const d = dragRef.current;
        setDrag(null);
        setDragLight(null);
        const target = d && where(d, m);
        const next = target && applyDrop(layout, grab, target);
        if (!next || !onArrange) {
          nope(key);
          return null;
        }
        return () => onArrange(next);
      },
      onCancel: () => {
        setDrag(null);
        setDragLight(null);
      },
      onDoubleTap:
        item.kind === 'decoration' || (grab.part === 'top' && decorationId)
          ? undefined
          : () => {
              if (!canArrange) return onBlocked?.();
              const next = toggleLie(layout, item.id);
              if (next && onArrange) onArrange(next);
              else nope(key);
            },
      onTap: decorationId
        ? onDecorationTap && (() => onDecorationTap(decorationId))
        : bookId && onBookTap
          ? () => onBookTap(bookId)
          : undefined,
    };
  };

  const dragRow = drag ? items.find((i) => i.id === drag.grab.itemId)?.row : undefined;
  const floorTop = (row: number) => tops[row] - 1 + rows[row].clearance;
  const wrapItem = (item: ShelfItem, node: ReactNode) => {
    const spot = footprintOf(item, booksById);
    if (!spot) return node;
    const origin = { left: spot.offset, top: floorTop(item.row) - spot.height, width: spot.width };
    const bookId = item.kind === 'book' || item.kind === 'faceout' ? item.bookId : undefined;
    return <Draggable {...handlers(item, item.id, { itemId: item.id, part: 'whole' }, origin, bookId)}>{node}</Draggable>;
  };
  const wrapStackPiece = (stack: StackItem) =>
    function wrapPiece(piece: StackPiece, node: ReactNode) {
      const key = `${stack.id}-${piece.kind === 'book' ? piece.bookId : 'topper'}`;
      const grab = grabFor(stack, piece.kind, piece.kind === 'book' ? piece.bookId : undefined);
      const origin = stackPieceBox(stack, piece, floorTop(stack.row), booksById);
      const bookId = piece.kind === 'book' ? piece.bookId : undefined;
      return <Draggable {...handlers(stack, key, grab, origin, bookId)}>{node}</Draggable>;
    }

  return (
    <View style={[styles.frame, { padding: unit, paddingBottom: 0, backgroundColor: tokens.caseWoodDark }]}>
      {rows.map((row, index) => (
        // On the web every View is its own stacking layer, so a piece's zIndex only lifts it within its
        // row. The dragged piece's row, and its space above its own board, go on top instead.
        <View key={index} testID={`row-${index}`} style={index === dragRow ? styles.lifted : undefined}>
          <View
            style={[
              { width: row.width * unit, height: row.clearance * unit, backgroundColor: tokens.caseBack },
              index === dragRow && styles.lifted,
            ]}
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
                <View
                  key={item.id}
                  testID={`item-${item.id}`}
                  style={[styles.item, { left: item.offset * unit, zIndex: drag?.grab.itemId === item.id ? 1 : 0 }]}
                >
                  {item.kind === 'stack' ? (
                    <Piece item={item} booksById={booksById} tokens={tokens} unit={unit} wrap={wrapStackPiece(item)} />
                  ) : (
                    wrapItem(
                      item,
                      <Piece
                        item={item}
                        booksById={booksById}
                        tokens={tokens}
                        unit={unit}
                        wrap={(_, n) => n}
                        dragging={drag?.grab.itemId === item.id}
                      />,
                    )
                  )}
                </View>
              ))}
          </View>
          <View style={{ height: unit, backgroundColor: tokens.caseWood }} />
        </View>
      ))}
      {/* A dragged plant's leaves aren't drawn here: they'd stay behind while the plant moves. */}
      {items.map((item) =>
        item.kind === 'decoration' && drag?.grab.itemId !== item.id ? (
          <Hang key={item.id} item={item} rows={rows} tops={tops} unit={unit} />
        ) : null,
      )}
    </View>
  );
}

const styles = StyleSheet.create({
  // A hold drags; on iOS it would also start selecting the art under the finger.
  frame: { alignSelf: 'center', borderRadius: 4, userSelect: 'none' },
  item: { position: 'absolute', bottom: 0 },
  lifted: { zIndex: 1 },
  option: { borderWidth: 1, borderRadius: 2, opacity: 0.6 },
  target: { opacity: 0.3, borderRadius: 2 },
});
