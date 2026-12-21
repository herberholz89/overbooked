import { renderRouter, screen } from 'expo-router/testing-library';

import DecorScreen from '@/app/(tabs)/decor';
import type { Book } from '@/features/books/types';
import { useBooks } from '@/features/books/useBooks';
import { DECORATIONS } from '@/features/rewards/decorations';
import { useRewards } from '@/features/rewards/RewardsProvider';

jest.mock('@/features/books/useBooks', () => ({ useBooks: jest.fn() }));
jest.mock('@/features/rewards/RewardsProvider', () => ({ useRewards: jest.fn() }));

const book = (i: number, year = 2026): Book => ({
  id: `b${i}`,
  title: `Book ${i}`,
  authors: [],
  source: 'manual',
  format: 'print',
  status: 'finished',
  spine: 'normal',
  finishedAt: `${year}-03-01`,
  year,
  addedAt: '2026-03-01T00:00:00.000Z',
});
const byId = (id: string) => DECORATIONS.find((d) => d.id === id)!;

function given(books: Book[], unlocked: string[], next: string | null) {
  (useBooks as jest.Mock).mockReturnValue({ books, loading: false, readingBook: null, synced: true, localChange: false, pendingIds: [] });
  (useRewards as jest.Mock).mockReturnValue({
    unlocked: unlocked.map(byId),
    next: next && byId(next),
    banner: null,
    dismiss: jest.fn(),
  });
}

beforeEach(() => jest.useFakeTimers({ doNotFake: ['setTimeout', 'setImmediate', 'nextTick', 'queueMicrotask'] }).setSystemTime(new Date(2026, 11, 17)));
afterEach(() => jest.useRealTimers());

const renderDecor = () => renderRouter({ decor: DecorScreen }, { initialUrl: '/decor' });

test('a new reader has the bookend, with the fern next', async () => {
  given([], ['bookend'], 'potted-fern');
  await renderDecor();
  expect(screen.getByText('Decor')).toBeTruthy();
  expect(screen.getByText('Level 1')).toBeTruthy();
  expect(screen.getByText('~2 books to go')).toBeTruthy();
  expect(screen.getByText('Potted fern')).toBeTruthy();
  expect(screen.getByText('Unlocks at level 2')).toBeTruthy();
  expect(screen.getByText('Bookend')).toBeTruthy();
  expect(screen.getByText('Use each one as many times as you like.')).toBeTruthy();
  expect(screen.getByText("You'll be able to arrange these on your shelves soon.")).toBeTruthy();
});

test('three unlocked plus the next one', async () => {
  given([1, 2, 3, 4, 5].map((i) => book(i)), ['bookend', 'potted-fern', 'tea-cup'], 'cactus');
  await renderDecor();
  expect(screen.getByText('Level 3')).toBeTruthy();
  for (const name of ['Bookend', 'Potted fern', 'Cup of tea', 'Cactus']) expect(screen.getByText(name)).toBeTruthy();
  expect(screen.getByText('Unlocks at level 4')).toBeTruthy();
});

test('everything unlocked', async () => {
  given([], DECORATIONS.map((d) => d.id), null);
  await renderDecor();
  expect(screen.getByText("You've unlocked everything there is so far.")).toBeTruthy();
  expect(screen.queryByText(/Unlocks at level/)).toBeNull();
});

test('says "1 book" in the singular', async () => {
  // 7 books this year = 800 XP, level 3; the 8th earns 100 more → 900 = level 4.
  given([1, 2, 3, 4, 5, 6, 7].map((i) => book(i)), ['bookend', 'potted-fern', 'tea-cup'], 'cactus');
  await renderDecor();
  expect(screen.getByText('~1 book to go')).toBeTruthy();
});
