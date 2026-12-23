import { useFonts } from 'expo-font';
import { router } from 'expo-router';
import { act, fireEvent, renderRouter, screen } from 'expo-router/testing-library';
import { AccessibilityInfo } from 'react-native';

import { updateBook } from '@/features/books/bookStore';
import type { Book } from '@/features/books/types';

jest.mock('expo-font', () => ({ ...jest.requireActual('expo-font'), useFonts: jest.fn(() => [true, null]) }));
jest.mock('@/lib/firebase', () => ({ db: { fake: 'db' } }));
jest.mock('@/features/auth/useAuth', () => ({
  useAuth: () => ({ user: { uid: 'alice', displayName: 'Alice' }, loading: false }),
}));
let mockBooks: Book[] = [];
let mockEmit: ((books: Book[]) => void) | null = null;
jest.mock('@/features/books/bookStore', () => ({
  subscribeBooks: jest.fn((_db, _uid, onBooks) => {
    mockEmit = (books: Book[]) => onBooks(books, false, []);
    onBooks(mockBooks, false, []);
    return () => {};
  }),
  syncProfileXp: jest.fn().mockResolvedValue(undefined),
  updateBook: jest.fn().mockResolvedValue(undefined),
  finishBook: jest.fn().mockResolvedValue(undefined),
  setAsideBook: jest.fn().mockResolvedValue(undefined),
  pickBackUp: jest.fn().mockResolvedValue(undefined),
  removeBook: jest.fn().mockResolvedValue(undefined),
}));
jest.mock('@/features/profile/userProfile', () => ({
  subscribeUnlocks: jest.fn((_db, _uid, onUnlocks) => {
    onUnlocks(['bookend']);
    return () => {};
  }),
}));
jest.mock('@/features/shelf/shelfStore', () => ({
  subscribeShelf: jest.fn((_db, _uid, _year, onShelf) => {
    onShelf(null, false);
    return () => {};
  }),
  saveShelfItems: jest.fn().mockResolvedValue(undefined),
  addShelfRow: jest.fn(),
}));

function book(id: string, overrides: Partial<Book> = {}): Book {
  return {
    id,
    title: id,
    authors: [],
    source: 'manual',
    format: 'print',
    status: 'finished',
    spine: 'normal',
    addedAt: '2026-11-01T00:00:00.000Z',
    ...overrides,
  };
}

const dune = book('d1', {
  title: 'Dune',
  authors: ['Frank Herbert'],
  pageCount: 412,
  finishedAt: '2026-12-03',
  year: 2026,
});

beforeEach(() => {
  jest.clearAllMocks();
  (useFonts as jest.Mock).mockReturnValue([true, null]);
  jest.spyOn(AccessibilityInfo, 'isReduceMotionEnabled').mockResolvedValue(false);
  jest.useFakeTimers().setSystemTime(new Date(2026, 11, 21, 21, 0));
  mockBooks = [dune];
});

afterEach(() => jest.useRealTimers());

const db = { fake: 'db' };
const press = (name: string) => fireEvent.press(screen.getByRole('button', { name }));
const nameField = () => screen.getByLabelText('Custom name');

const open = (id: string) => renderRouter('./src/app', { initialUrl: `/book/${id}` });

test('shows a finished book', async () => {
  await open('d1');
  expect(screen.getByText('Dune')).toBeTruthy();
  expect(screen.getByText('Frank Herbert')).toBeTruthy();
  expect(screen.getByText('412 pages')).toBeTruthy();
  expect(screen.getByText('Finished 3 December 2026')).toBeTruthy();
});

test('shows the original title under a custom name', async () => {
  mockBooks = [{ ...dune, title: 'Dune (Deluxe Edition)', customTitle: 'Dune' }];
  await open('d1');
  expect(screen.getByText('Dune')).toBeTruthy();
  expect(screen.getByText('Originally Dune (Deluxe Edition)')).toBeTruthy();
});

test('shows a reading book', async () => {
  mockBooks = [book('r1', { title: 'Piranesi', status: 'reading' })];
  await open('r1');
  expect(screen.getByText('Reading now')).toBeTruthy();
});

test('shows a set-aside book', async () => {
  mockBooks = [book('s1', { title: 'Middlemarch', status: 'setAside' })];
  await open('s1');
  expect(screen.getByText('Set aside')).toBeTruthy();
});

test("a book that's gone says so", async () => {
  await open('nope');
  expect(screen.getByText("This book isn't on your shelves anymore.")).toBeTruthy();
  await fireEvent.press(screen.getByRole('button', { name: 'Back to the shelf' }));
  expect(screen).toHavePathname('/');
});

test('follows changes from elsewhere', async () => {
  await open('d1');
  await act(() => mockEmit?.([{ ...dune, customTitle: 'Spice' }]));
  expect(screen.getByText('Spice')).toBeTruthy();
  await act(() => mockEmit?.([]));
  expect(screen.getByText("This book isn't on your shelves anymore.")).toBeTruthy();
});

test('the cover turns to face the reader', async () => {
  await open('d1');
  const cover = screen.getByTestId('flip-cover', { includeHiddenElements: true });
  expect(cover).toHaveStyle({ transform: [{ perspective: 800 }, { rotateY: '90deg' }] });
  await act(() => jest.advanceTimersByTime(400));
  expect(screen.getByTestId('flip-cover', { includeHiddenElements: true })).toHaveStyle({
    transform: [{ perspective: 800 }, { rotateY: '0deg' }],
  });
});

test('with Reduce Motion the cover just shows', async () => {
  jest.spyOn(AccessibilityInfo, 'isReduceMotionEnabled').mockResolvedValue(true);
  await open('d1');
  expect(screen.getByTestId('flip-cover', { includeHiddenElements: true })).toHaveStyle({
    transform: [{ perspective: 800 }, { rotateY: '0deg' }],
  });
});

describe('editing', () => {
  test('a custom name saves when you leave the field', async () => {
    await open('d1');
    await fireEvent.changeText(nameField(), 'Spice');
    await fireEvent(nameField(), 'blur');
    expect(updateBook).toHaveBeenCalledTimes(1);
    expect(updateBook).toHaveBeenCalledWith(db, 'alice', 'd1', { customTitle: 'Spice' });
  });

  test('a custom name also saves on Return', async () => {
    await open('d1');
    await fireEvent.changeText(nameField(), 'Spice');
    await fireEvent(nameField(), 'submitEditing');
    expect(updateBook).toHaveBeenCalledWith(db, 'alice', 'd1', { customTitle: 'Spice' });
  });

  test('clearing the name restores the original', async () => {
    mockBooks = [{ ...dune, customTitle: 'Spice' }];
    await open('d1');
    expect(nameField().props.value).toBe('Spice');
    await fireEvent.changeText(nameField(), '  ');
    await fireEvent(nameField(), 'blur');
    expect(updateBook).toHaveBeenCalledWith(db, 'alice', 'd1', { customTitle: null });
  });

  test('"Use the original title" clears the custom name', async () => {
    mockBooks = [{ ...dune, customTitle: 'Spice' }];
    await open('d1');
    await press('Use the original title');
    expect(updateBook).toHaveBeenCalledWith(db, 'alice', 'd1', { customTitle: null });
  });

  test('no "Use the original title" without a custom name', async () => {
    await open('d1');
    expect(screen.queryByRole('button', { name: 'Use the original title' })).toBeNull();
  });

  test('an unchanged name saves nothing', async () => {
    mockBooks = [{ ...dune, customTitle: 'Spice' }];
    await open('d1');
    await fireEvent(nameField(), 'blur');
    await fireEvent.changeText(nameField(), ' Spice ');
    await fireEvent(nameField(), 'blur');
    expect(updateBook).not.toHaveBeenCalled();
  });

  test('a format tap saves it', async () => {
    await open('d1');
    expect(screen.getByRole('button', { name: 'Print' }).props.accessibilityState).toEqual({ selected: true });
    await press('Print');
    expect(updateBook).not.toHaveBeenCalled();
    await press('Audiobook');
    expect(updateBook).toHaveBeenCalledWith(db, 'alice', 'd1', { format: 'audiobook' });
  });

  test('a new date in 2025 saves it', async () => {
    await open('d1');
    await fireEvent.changeText(screen.getByLabelText('Finished on'), '2025-06-01');
    expect(updateBook).toHaveBeenCalledWith(db, 'alice', 'd1', { finishedAt: '2025-06-01' });
  });

  test("a date that hasn't happened yet isn't saved", async () => {
    await open('d1');
    await fireEvent.changeText(screen.getByLabelText('Finished on'), '2026-12-25');
    expect(screen.getByText("That date hasn't happened yet.")).toBeTruthy();
    expect(updateBook).not.toHaveBeenCalled();
  });

  test('no finish date on a reading or set-aside book', async () => {
    mockBooks = [book('r1', { status: 'reading' }), book('s1', { status: 'setAside' })];
    await open('r1');
    expect(screen.queryByLabelText('Finished on')).toBeNull();
    await act(() => router.push('/book/s1'));
    expect(screen.queryByLabelText('Finished on')).toBeNull();
  });
});
