import { router } from 'expo-router';
import { act, fireEvent, renderRouter, screen } from 'expo-router/testing-library';
import { Pressable, Text } from 'react-native';

import DecorScreen from '@/app/(tabs)/decor';
import type { Book } from '@/features/books/types';
import { useBooks } from '@/features/books/useBooks';
import { DECORATIONS } from '@/features/rewards/decorations';
import { useRewards } from '@/features/rewards/RewardsProvider';
import { ShelfYearProvider, useShelfYear } from '@/features/shelf/ShelfYear';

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

/** Stands in for the shelf screen: picks a year and shows what Decor asked to place. */
function FakeShelf() {
  const { year, pickYear, placing } = useShelfYear();
  return (
    <>
      <Pressable onPress={() => pickYear(2025)}>
        <Text>Show 2025</Text>
      </Pressable>
      <Text>{`Shelf ${year}, placing ${placing ? `${placing.decorationId} in ${placing.year}` : 'nothing'}`}</Text>
    </>
  );
}
function Layout({ children }: { children?: React.ReactNode }) {
  return <ShelfYearProvider>{children}</ShelfYearProvider>;
}
const renderDecor = (initialUrl = '/decor') =>
  renderRouter(
    {
      _layout: () => {
        const { Slot } = jest.requireActual('expo-router');
        return (
          <Layout>
            <Slot />
          </Layout>
        );
      },
      index: FakeShelf,
      decor: DecorScreen,
    },
    { initialUrl },
  );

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
  expect(screen.getByText('Tap one on a shelf to resize, mirror or take it off.')).toBeTruthy();
  expect(screen.queryByText("You'll be able to arrange these on your shelves soon.")).toBeNull();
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

test('each decoration you have can go on the shelf you were looking at', async () => {
  given([book(1, 2025), book(2)], ['bookend', 'potted-fern'], 'tea-cup');
  await renderDecor('/');
  await fireEvent.press(screen.getByText('Show 2025'));
  await act(() => router.navigate('/decor'));
  expect(screen.getAllByText('Put on the 2025 shelf')).toHaveLength(2);
  await fireEvent.press(screen.getByLabelText('Put the Potted fern on the 2025 shelf'));
  expect(screen).toHavePathname('/');
  expect(screen.getByText('Shelf 2025, placing potted-fern in 2025')).toBeTruthy();
});

test('the button names this year while the shelf follows it', async () => {
  given([book(1)], ['bookend'], 'potted-fern');
  await renderDecor();
  expect(screen.getByText('Put on the 2026 shelf')).toBeTruthy();
});
