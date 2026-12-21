import { act, fireEvent, render, screen } from '@testing-library/react-native';
import { Text } from 'react-native';

import { subscribeBooks } from '@/features/books/bookStore';
import { BooksProvider } from '@/features/books/BooksProvider';
import type { Book } from '@/features/books/types';
import { subscribeUnlocks } from '@/features/profile/userProfile';
import { RewardBanner } from '@/features/rewards/RewardBanner';
import { RewardsProvider, useRewards } from '@/features/rewards/RewardsProvider';

jest.mock('@/lib/firebase', () => ({ db: {} }));
jest.mock('@/features/auth/useAuth', () => ({ useAuth: () => ({ user: { uid: 'alice' }, loading: false }) }));
jest.mock('@/features/books/bookStore', () => ({
  subscribeBooks: jest.fn(),
  syncProfileXp: jest.fn(() => Promise.resolve()),
}));
jest.mock('@/features/profile/userProfile', () => ({ subscribeUnlocks: jest.fn() }));

type OnBooks = (books: Book[], fromCache: boolean, localChange: boolean) => void;
let emit: OnBooks = () => {};
let emitUnlocks: (ids: string[]) => void = () => {};

beforeEach(() => {
  jest.useFakeTimers();
  (subscribeBooks as jest.Mock).mockImplementation((_db, _uid, onBooks: OnBooks) => {
    emit = onBooks;
    return () => {};
  });
  (subscribeUnlocks as jest.Mock).mockImplementation((_db, _uid, onUnlocks: (ids: string[]) => void) => {
    emitUnlocks = onUnlocks;
    onUnlocks(['bookend']);
    return () => {};
  });
});
afterEach(() => jest.useRealTimers());

let n = 0;
const book = (): Book => {
  n += 1;
  return {
    id: `b${n}`,
    title: `Book ${n}`,
    authors: [],
    source: 'manual',
    format: 'print',
    status: 'finished',
    spine: 'normal',
    finishedAt: '2026-03-01',
    year: 2026,
    addedAt: '2026-03-01T00:00:00.000Z',
  };
};

function Unlocked() {
  const { unlocked, next } = useRewards();
  return <Text>{`have ${unlocked.map((d) => d.id).join(',')}; next ${next?.id ?? 'none'}`}</Text>;
}

async function show() {
  await render(
    <BooksProvider>
      <RewardsProvider>
        <Unlocked />
        <RewardBanner />
      </RewardsProvider>
    </BooksProvider>,
  );
}
const banner = () => screen.queryByLabelText(/XP/);

test('shows what a finished book earned', async () => {
  await show();
  const first = book();
  await act(() => emit([first], false, false));
  await act(() => emit([first, book()], false, true));
  expect(screen.getByText('+100 XP')).toBeTruthy();
  expect(screen.getByText('Level 2')).toBeTruthy();
  expect(screen.getByText('Potted fern unlocked')).toBeTruthy();
});

test('says the streak on the 3rd book of a year', async () => {
  await show();
  const two = [book(), book()];
  await act(() => emit(two, false, false));
  await act(() => emit([...two, book()], false, true));
  expect(screen.getByText('+150 XP')).toBeTruthy();
  expect(screen.getByText('3-book streak!')).toBeTruthy();
});

test('says nothing when books load or sync', async () => {
  await show();
  const first = book();
  await act(() => emit([first], true, false));
  expect(banner()).toBeNull();
  await act(() => emit([first, book()], false, false));
  expect(banner()).toBeNull();
});

test('works offline', async () => {
  await show();
  await act(() => emit([], true, false));
  await act(() => emit([book()], true, true));
  expect(screen.getByText('+100 XP')).toBeTruthy();
});

test('goes away after 6 seconds', async () => {
  await show();
  await act(() => emit([], false, false));
  await act(() => emit([book()], false, true));
  await act(() => jest.advanceTimersByTime(5900));
  expect(banner()).toBeTruthy();
  await act(() => jest.advanceTimersByTime(200));
  expect(banner()).toBeNull();
});

test('goes away when tapped', async () => {
  await show();
  await act(() => emit([], false, false));
  await act(() => emit([book()], false, true));
  await fireEvent.press(banner()!);
  expect(banner()).toBeNull();
});

test("the server confirming the book doesn't repeat or hide it", async () => {
  await show();
  await act(() => emit([], false, false));
  const added = [book()];
  await act(() => emit(added, false, true));
  await act(() => jest.advanceTimersByTime(3000));
  await act(() => emit([...added], false, false));
  expect(screen.getByText('+100 XP')).toBeTruthy();
  await act(() => jest.advanceTimersByTime(3100));
  expect(banner()).toBeNull();
});

test('knows what is unlocked, kept even when the level drops', async () => {
  await show();
  await act(() => emitUnlocks(['bookend', 'potted-fern', 'tea-cup']));
  await act(() => emit([], false, false));
  expect(screen.getByText('have bookend,potted-fern,tea-cup; next cactus')).toBeTruthy();
});
