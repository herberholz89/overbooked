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

const styleOf = (testID: string) => screen.getAllByTestId(testID, { includeHiddenElements: true }).map((e) => StyleSheet.flatten(e.props.style));

test('a spine has one gold band near each end and a darker right edge', async () => {
  await render(<Spine book={book()} unit={11} tokens={tokens} />);
  const [top, bottom, ...others] = styleOf('spine-band');
  expect(others).toEqual([]);
  expect(top.backgroundColor).toBe(tokens.spineBand);
  expect(top.top).toBeGreaterThan(0);
  expect(bottom.bottom).toBe(top.top);
  expect(styleOf('spine-edge')[0]).toEqual(expect.objectContaining({ right: 0, top: 0, bottom: 0 }));
});

// The title used to run right up to the ends of the spine, and long ones were cut off.
test.each(['print', 'audiobook'] as const)('the title of a %s book stays clear of the bands', async (format) => {
  await render(<Spine book={book({ title: 'Wuthering Heights', format })} unit={11} tokens={tokens} />);
  const [band] = styleOf('spine-band');
  const area = styleOf('spine-title')[0];
  expect(area.top).toBeGreaterThanOrEqual(band.top + band.height + 4.9);
  expect(area.top + area.height).toBeLessThanOrEqual(99 - band.top - band.height - 4.9);
  if (format === 'audiobook') {
    const mark = styleOf('spine-mark')[0];
    expect(mark.bottom).toBeGreaterThan(band.top + band.height);
    expect(area.top + area.height).toBeLessThan(99 - mark.bottom - mark.height);
  }
});

test('a long title is shown in full on two lines', async () => {
  await render(<Spine book={book({ title: 'The Seven Husbands of Evelyn Hugo' })} unit={11} tokens={tokens} />);
  expect(screen.getByText('The Seven Husbands')).toBeTruthy();
  expect(screen.getByText('of Evelyn Hugo')).toBeTruthy();
});

test('titles read top to bottom, in a line as long as their room', async () => {
  await render(<Spine book={book()} unit={11} tokens={tokens} />);
  const line = styleOf('spine-title-lines')[0];
  expect(line.transform).toEqual([{ rotate: '90deg' }]);
  // On web, one-line text can't grow past its parent, so the parent must be as long as the room.
  expect(line.width).toBeGreaterThanOrEqual(styleOf('spine-title')[0].height);
});

test('a thin spine shows its title when it is wide enough to read', async () => {
  await render(<Spine book={book({ spine: 'thin' })} unit={11} tokens={tokens} />);
  expect(screen.getByText('Piranesi')).toBeTruthy();
});

test('a spine too narrow to read shows its bands but no title', async () => {
  await render(<Spine book={book({ spine: 'thin' })} unit={9} tokens={tokens} />);
  expect(screen.queryByText('Piranesi')).toBeNull();
  expect(styleOf('spine-band')).toHaveLength(2);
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

describe('a picked color', () => {
  const cream = book({ format: 'ebook', customColor: '#f2ede1' });

  test.each([
    ['standing', Spine, 'Piranesi, by Susanna Clarke'],
    ['lying', LyingBook, 'Lying flat: Piranesi, by Susanna Clarke'],
  ] as const)('shows on a %s book, with a dark title and mark, and the usual gold lines', async (_, Piece, label) => {
    await render(<Piece book={cream} unit={12} tokens={tokens} />);
    expect(StyleSheet.flatten(screen.getByLabelText(label).props.style).backgroundColor).toBe('#f2ede1');
    expect(StyleSheet.flatten(screen.getByText('Piranesi').props.style).color).toBe(tokens.spineTextDark);
    expect(styleOf('format-mark-ebook')[0].borderColor).toBe(tokens.spineTextDark);
    expect(styleOf('spine-band').map((s) => s.backgroundColor)).toEqual([tokens.spineBand, tokens.spineBand]);
  });

  test('shows on the generated cover, with a dark title', async () => {
    await render(<FaceOutBook book={cream} unit={12} tokens={tokens} />);
    expect(styleOf('generated-cover')[0].backgroundColor).toBe('#f2ede1');
    expect(StyleSheet.flatten(screen.getByText('Piranesi').props.style).color).toBe(tokens.spineTextDark);
  });
});

describe('lying books, stacks and decorations', () => {
  const lying = (label: string) => StyleSheet.flatten(screen.getByLabelText(`Lying flat: ${label}`).props.style);

  test('a lying normal book is 7 units long and 2 high, with its title', async () => {
    await render(<LyingBook book={book()} unit={12} tokens={tokens} />);
    expect(lying('Piranesi, by Susanna Clarke')).toEqual(expect.objectContaining({ width: 84, height: 24 }));
    expect(screen.getByText('Piranesi')).toBeTruthy();
  });

  test('a thin lying book has a title only when it is big enough to read', async () => {
    const { rerender } = await render(<LyingBook book={book({ spine: 'thin' })} unit={11} tokens={tokens} />);
    expect(lying('Piranesi, by Susanna Clarke')).toEqual(expect.objectContaining({ width: 77, height: 11 }));
    expect(screen.getByText('Piranesi')).toBeTruthy();
    await rerender(<LyingBook book={book({ spine: 'thin' })} unit={9} tokens={tokens} />);
    expect(screen.queryByText('Piranesi')).toBeNull();
  });

  test.each(['print', 'ebook'] as const)('a lying %s book has a band at each end, clear of its title', async (format) => {
    await render(<LyingBook book={book({ format })} unit={11} tokens={tokens} />);
    const [left, right, ...others] = styleOf('spine-band');
    expect(others).toEqual([]);
    expect(right.right).toBe(left.left);
    const area = styleOf('spine-title')[0];
    expect(area.left).toBeGreaterThan(left.left + left.width + 2);
    expect(area.left + area.width).toBeLessThan(77 - left.left - left.width - 2);
    expect(screen.getByText('Piranesi')).toBeTruthy();
    if (format === 'ebook') {
      const mark = styleOf('spine-mark')[0];
      expect(mark.right).toBeGreaterThan(left.left + left.width);
      expect(area.left + area.width).toBeLessThan(77 - mark.right - mark.width);
    }
  });

  test('a lying book shows a title of ordinary length in full', async () => {
    await render(<LyingBook book={book({ title: 'Great Expectations' })} unit={11} tokens={tokens} />);
    expect(screen.queryByText(/…/)).toBeNull();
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
