import { fireEvent, render, screen } from '@testing-library/react-native';
import { StyleSheet } from 'react-native';

import type { Book } from '@/features/books/types';
import { DecorationPiece } from '@/features/shelf/DecorationPiece';
import { FaceOutBook } from '@/features/shelf/FaceOutBook';
import { LyingBook } from '@/features/shelf/LyingBook';
import { StackView } from '@/features/shelf/StackView';
import type { StackItem } from '@/features/shelf/types';
import { Spine } from '@/features/shelf/Spine';
import { roomFor } from '@/theme/rooms';

const { tokens } = roomFor();

const book = (overrides: Partial<Book> = {}): Book => ({
  id: 'a',
  title: 'Piranesi',
  authors: ['Susanna Clarke'],
  source: 'manual',
  format: 'print',
  status: 'finished',
  spine: 'normal',
  addedAt: '2026-03-01T00:00:00.000Z',
  ...overrides,
});

test.each([
  ['thin', 12],
  ['normal', 24],
  ['thick', 36],
] as const)('a %s spine is %ipt wide at 12pt a unit', async (spine, width) => {
  await render(<Spine book={book({ spine })} unit={12} tokens={tokens} />);
  const style = StyleSheet.flatten(screen.getByLabelText('Piranesi, by Susanna Clarke').props.style);
  expect(style).toEqual(expect.objectContaining({ width, height: 108 }));
});

test("a spine shows the reader's own name for the book", async () => {
  await render(<Spine book={book({ customTitle: 'The House' })} unit={12} tokens={tokens} />);
  expect(screen.getByText('The House')).toBeTruthy();
  expect(screen.queryByText('Piranesi')).toBeNull();
  expect(screen.getByLabelText('The House, by Susanna Clarke')).toBeTruthy();
});

test('a book with no authors is labelled by title alone', async () => {
  await render(<Spine book={book({ authors: [] })} unit={12} tokens={tokens} />);
  expect(screen.getByLabelText('Piranesi')).toBeTruthy();
});

test('long titles stay on one line', async () => {
  const title = 'x'.repeat(120);
  await render(<Spine book={book({ title })} unit={12} tokens={tokens} />);
  expect(screen.getByText(title).props.numberOfLines).toBe(1);
});

// On web, one-line text can't grow past its parent, so the parent must be as long as the spine is tall.
test('the title has the full height of the spine to run along', async () => {
  await render(<Spine book={book()} unit={12} tokens={tokens} />);
  const line = StyleSheet.flatten(screen.getByText('Piranesi').parent!.props.style);
  expect(line).toEqual(expect.objectContaining({ width: 96, transform: [{ rotate: '-90deg' }] }));
});

test('a spine too narrow to read shows no title', async () => {
  await render(<Spine book={book({ spine: 'thin' })} unit={12} tokens={tokens} />);
  expect(screen.queryByText('Piranesi')).toBeNull();
});

test.each([
  ['audiobook', 1, 0],
  ['ebook', 0, 1],
  ['print', 0, 0],
] as const)('format mark for %s', async (format, audiobook, ebook) => {
  await render(<Spine book={book({ format })} unit={12} tokens={tokens} />);
  expect(screen.queryAllByTestId('format-mark-audiobook')).toHaveLength(audiobook);
  expect(screen.queryAllByTestId('format-mark-ebook')).toHaveLength(ebook);
});

const coverUrl = 'https://covers.openlibrary.org/b/id/1-M.jpg';

test('the face-out book shows its cover', async () => {
  await render(<FaceOutBook book={book({ coverUrl })} unit={12} tokens={tokens} />);
  const style = StyleSheet.flatten(screen.getByLabelText('Reading now: Piranesi, by Susanna Clarke').props.style);
  expect(style).toEqual(expect.objectContaining({ width: 60, height: 108 }));
  expect(JSON.stringify(screen.getByTestId('cover-image').props.source)).toContain(coverUrl);
  expect(screen.queryByText('Piranesi')).toBeNull();
});

test('falls back to the generated cover when the image fails', async () => {
  await render(<FaceOutBook book={book({ coverUrl })} unit={12} tokens={tokens} />);
  await fireEvent(screen.getByTestId('cover-image'), 'error', { nativeEvent: { error: 'gone' } });
  expect(screen.getByText('Piranesi')).toBeTruthy();
  expect(screen.queryByTestId('cover-image')).toBeNull();
});

test('a new book gets to try its own cover after another one failed', async () => {
  const { rerender } = await render(<FaceOutBook book={book({ coverUrl })} unit={12} tokens={tokens} />);
  await fireEvent(screen.getByTestId('cover-image'), 'error', { nativeEvent: { error: 'gone' } });
  await rerender(<FaceOutBook book={book({ id: 'b', coverUrl: 'https://example.test/b.jpg' })} unit={12} tokens={tokens} />);
  expect(screen.getByTestId('cover-image')).toBeTruthy();
});

test('with no cover it shows the generated cover', async () => {
  await render(<FaceOutBook book={book()} unit={12} tokens={tokens} />);
  expect(screen.getByText('Piranesi')).toBeTruthy();
  expect(screen.getByText('Susanna Clarke')).toBeTruthy();
});

describe('lying books, stacks and decorations', () => {
  const lying = (label: string) => StyleSheet.flatten(screen.getByLabelText(`Lying flat: ${label}`).props.style);

  test('a lying normal book is 5 units long and 2 high, with its title', async () => {
    await render(<LyingBook book={book()} unit={12} tokens={tokens} />);
    expect(lying('Piranesi, by Susanna Clarke')).toEqual(expect.objectContaining({ width: 60, height: 24 }));
    expect(screen.getByText('Piranesi')).toBeTruthy();
  });

  test('a thin lying book has no title', async () => {
    await render(<LyingBook book={book({ spine: 'thin' })} unit={12} tokens={tokens} />);
    expect(lying('Piranesi, by Susanna Clarke')).toEqual(expect.objectContaining({ width: 60, height: 12 }));
    expect(screen.queryByText('Piranesi')).toBeNull();
  });

  test('a stack draws its books bottom first, with the topper above', async () => {
    const books = ['a', 'b', 'c'].map((id) => book({ id, title: id, authors: [] }));
    const pile: StackItem = { id: 's', kind: 'stack', row: 0, offset: 0, bookIds: ['a', 'b', 'c'], topper: { decorationId: 'tea-cup' } };
    await render(<StackView stack={pile} booksById={new Map(books.map((b) => [b.id, b]))} unit={10} tokens={tokens} />);
    // Drawn top to bottom: the cup, then c, b, a.
    expect(screen.getAllByLabelText(/^(Lying flat: |Cup of tea)/).map((e) => e.props.accessibilityLabel)).toEqual([
      'Cup of tea',
      'Lying flat: c',
      'Lying flat: b',
      'Lying flat: a',
    ]);
  });

  test('a large bookend is 5 × 8 units', async () => {
    await render(<DecorationPiece decorationId="bookend" look={{ variant: 'l' }} unit={10} />);
    expect(StyleSheet.flatten(screen.getByLabelText('Bookend').props.style)).toEqual(
      expect.objectContaining({ width: 50, height: 80 }),
    );
  });

  test('hanging leaves are cut off at the floor, except while the piece is dragged', async () => {
    const style = () => StyleSheet.flatten(screen.getByLabelText('Trailing plant').props.style);
    await render(<DecorationPiece decorationId="trailing-plant" look={{}} unit={10} />);
    expect(style().overflow).toBe('hidden');
    await render(<DecorationPiece decorationId="trailing-plant" look={{}} unit={10} whole />);
    expect(style().overflow).toBe('visible');
  });

  test('a mirrored decoration is flipped and says so', async () => {
    await render(<DecorationPiece decorationId="bookend" look={{ mirrored: true }} unit={10} />);
    expect(screen.getByLabelText('Bookend, mirrored')).toBeTruthy();
    expect(StyleSheet.flatten(screen.getByTestId('decoration-bookend', { includeHiddenElements: true }).props.style).transform).toEqual([{ scaleX: -1 }]);
  });
});
