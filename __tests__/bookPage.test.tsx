import { useFonts } from 'expo-font';
import { router } from 'expo-router';
import { act, fireEvent, renderRouter, screen } from 'expo-router/testing-library';
import { AccessibilityInfo, StyleSheet } from 'react-native';

import { finishBook, pickBackUp, removeBook, setAsideBook, updateBook } from '@/features/books/bookStore';
import type { Book } from '@/features/books/types';
import { spineColor } from '@/features/shelf/spineColor';
import { roomFor } from '@/theme/rooms';
import { SPINE_SWATCHES } from '@/theme/spineSwatches';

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

test('a one-page book says "1 page"', async () => {
  mockBooks = [{ ...dune, pageCount: 1 }];
  await open('d1');
  expect(screen.getByText('1 page')).toBeTruthy();
});

test('the finish form keeps its label clear of the date', async () => {
  mockBooks = [book('r1', { title: 'Piranesi', status: 'reading' })];
  await open('r1');
  await press('Finished it');
  expect(StyleSheet.flatten(screen.getByLabelText('Finished on').parent?.props.style)?.gap).toBeGreaterThan(0);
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

  test('a custom name saves when the page closes with the field still in use', async () => {
    await renderRouter('./src/app', { initialUrl: '/' });
    await act(() => router.push('/book/d1'));
    await fireEvent.changeText(nameField(), 'Spice');
    expect(updateBook).not.toHaveBeenCalled();
    await act(() => router.back());
    expect(screen).toHavePathname('/');
    expect(updateBook).toHaveBeenCalledTimes(1);
    expect(updateBook).toHaveBeenCalledWith(db, 'alice', 'd1', { customTitle: 'Spice' });
  });

  test('closing the page with nothing typed saves nothing', async () => {
    await renderRouter('./src/app', { initialUrl: '/' });
    await act(() => router.push('/book/d1'));
    await act(() => router.back());
    expect(updateBook).not.toHaveBeenCalled();
  });

  test("a half-typed name isn't saved to a book being removed", async () => {
    (removeBook as jest.Mock).mockImplementationOnce(async () => mockEmit?.([]));
    await renderRouter('./src/app', { initialUrl: '/' });
    await act(() => router.push('/book/d1'));
    await fireEvent.changeText(nameField(), 'Spice');
    await press('Remove');
    await press('Remove');
    expect(removeBook).toHaveBeenCalledTimes(1);
    expect(screen).toHavePathname('/');
    expect(updateBook).not.toHaveBeenCalled();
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

  test('a new date in 2025 saves it when you leave the field', async () => {
    await open('d1');
    const field = screen.getByLabelText('Finished on');
    await fireEvent.changeText(field, '2025-06-01');
    expect(updateBook).not.toHaveBeenCalled();
    await fireEvent(field, 'blur');
    expect(updateBook).toHaveBeenCalledTimes(1);
    expect(updateBook).toHaveBeenCalledWith(db, 'alice', 'd1', { finishedAt: '2025-06-01' });
  });

  test('a date changed and changed back saves nothing', async () => {
    await open('d1');
    const field = screen.getByLabelText('Finished on');
    await fireEvent.changeText(field, '2025-12-03');
    await fireEvent.changeText(field, '2026-12-03');
    await fireEvent(field, 'blur');
    expect(updateBook).not.toHaveBeenCalled();
  });

  test("a date that hasn't happened yet isn't saved", async () => {
    await open('d1');
    const field = screen.getByLabelText('Finished on');
    await fireEvent.changeText(field, '2026-12-25');
    expect(screen.getByText("That date hasn't happened yet.")).toBeTruthy();
    await fireEvent(field, 'blur');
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

describe('spine color', () => {
  const MUSTARD = '#e8c33a';
  const nameOf = (color: string) => SPINE_SWATCHES.find((s) => s.color === color)!.name;
  const original = nameOf(spineColor('d1', roomFor().tokens.spineColors));
  const ringed = () =>
    SPINE_SWATCHES.map((s) => s.name).filter(
      (name) => screen.getByRole('button', { name }).props.accessibilityState.selected,
    );
  const undo = () => screen.queryByRole('button', { name: 'Use the original color' });

  test('a swatch tap saves the color', async () => {
    await open('d1');
    await press('Mustard');
    expect(updateBook).toHaveBeenCalledTimes(1);
    expect(updateBook).toHaveBeenCalledWith(db, 'alice', 'd1', { customColor: MUSTARD });
  });

  test('the original color is ringed until another is picked', async () => {
    await open('d1');
    expect(ringed()).toEqual([original]);
    await act(() => mockEmit?.([{ ...dune, customColor: MUSTARD }]));
    expect(ringed()).toEqual(['Mustard']);
  });

  // Lower down, the cover has scrolled away on a small phone, and there's nothing to match.
  test('the colors come right after the book, before its other settings', async () => {
    await open('d1');
    const page = JSON.stringify(screen.toJSON());
    expect(page.indexOf('Finished 3 December 2026')).toBeLessThan(page.indexOf('Spine color'));
    expect(page.indexOf('Spine color')).toBeLessThan(page.indexOf('Custom name'));
  });

  // react-native-web drops accessibilityState, so browsers need this one.
  test('a browser is told which swatch is the current one', async () => {
    mockBooks = [{ ...dune, customColor: MUSTARD }];
    await open('d1');
    expect(screen.getByRole('button', { name: 'Mustard' }).props['aria-pressed']).toBe(true);
    expect(screen.getByRole('button', { name: 'Navy' }).props['aria-pressed']).toBe(false);
  });

  test('the generated cover on the page takes the color', async () => {
    mockBooks = [{ ...dune, customColor: MUSTARD }];
    await open('d1');
    const cover = screen.getByTestId('generated-cover', { includeHiddenElements: true });
    expect(StyleSheet.flatten(cover.props.style).backgroundColor).toBe(MUSTARD);
  });

  test('"Use the original color" clears it', async () => {
    mockBooks = [{ ...dune, customColor: MUSTARD }];
    await open('d1');
    await press('Use the original color');
    expect(updateBook).toHaveBeenCalledTimes(1);
    expect(updateBook).toHaveBeenCalledWith(db, 'alice', 'd1', { customColor: null });
  });

  test('no "Use the original color" on an untouched book', async () => {
    await open('d1');
    expect(undo()).toBeNull();
  });

  test('tapping the original swatch clears a picked color', async () => {
    mockBooks = [{ ...dune, customColor: MUSTARD }];
    await open('d1');
    await press(original);
    expect(updateBook).toHaveBeenCalledWith(db, 'alice', 'd1', { customColor: null });
  });

  test('tapping the current color saves nothing', async () => {
    await open('d1');
    await press(original);
    expect(updateBook).not.toHaveBeenCalled();
  });

  test('a color outside the swatches rings none of them', async () => {
    mockBooks = [{ ...dune, customColor: '#123456' }];
    await open('d1');
    expect(ringed()).toEqual([]);
    expect(undo()).toBeTruthy();
  });

  test('a half-typed name survives a color change', async () => {
    await open('d1');
    await fireEvent.changeText(nameField(), 'Spice');
    await press('Mustard');
    await act(() => mockEmit?.([{ ...dune, customColor: MUSTARD }]));
    expect(nameField().props.value).toBe('Spice');
    await fireEvent(nameField(), 'blur');
    expect((updateBook as jest.Mock).mock.calls.map((call) => call[3])).toEqual([
      { customColor: MUSTARD },
      { customTitle: 'Spice' },
    ]);
  });

  test.each(['reading', 'setAside'] as const)('a %s book has spine colors too', async (status) => {
    mockBooks = [book('r1', { status })];
    await open('r1');
    expect(screen.getByRole('button', { name: 'Mustard' })).toBeTruthy();
  });
});

describe('actions', () => {
  const piranesi = book('p1', { title: 'Piranesi', status: 'reading' });
  const middlemarch = book('m1', { title: 'Middlemarch', status: 'setAside' });

  test('finishing the reading book', async () => {
    mockBooks = [piranesi];
    await open('p1');
    await press('Finished it');
    await fireEvent.changeText(screen.getByLabelText('Finished on'), '2026-12-20');
    await press('Save');
    expect(finishBook).toHaveBeenCalledWith(db, 'alice', 'p1', '2026-12-20');
    expect(screen).toHavePathname('/');
    expect(screen.getByText('2026')).toBeTruthy();
  });

  test("finishing on a past year's date shows that year's shelf", async () => {
    mockBooks = [piranesi];
    (finishBook as jest.Mock).mockImplementation(async () => {
      mockEmit?.([{ ...piranesi, status: 'finished', finishedAt: '2025-12-30', year: 2025 }]);
    });
    await open('p1');
    await press('Finished it');
    await fireEvent.changeText(screen.getByLabelText('Finished on'), '2025-12-30');
    await press('Save');
    expect(screen).toHavePathname('/');
    expect(screen.getByText('2025')).toBeTruthy();
  });

  test('a finish date in the future is refused', async () => {
    mockBooks = [piranesi];
    await open('p1');
    await press('Finished it');
    await fireEvent.changeText(screen.getByLabelText('Finished on'), '2026-12-25');
    await press('Save');
    expect(screen.getByText("That date hasn't happened yet.")).toBeTruthy();
    expect(finishBook).not.toHaveBeenCalled();
  });

  test('setting the reading book aside', async () => {
    mockBooks = [piranesi];
    await open('p1');
    await press('Set it aside');
    expect(setAsideBook).toHaveBeenCalledWith(db, 'alice', 'p1');
    expect(screen).toHavePathname('/');
  });

  test('picking a set-aside book back up', async () => {
    mockBooks = [middlemarch];
    await open('m1');
    await press('Pick it back up');
    expect(pickBackUp).toHaveBeenCalledWith(db, 'alice', 'm1', undefined);
    expect(screen).toHavePathname('/');
  });

  test('picking up while another book is reading asks about it', async () => {
    mockBooks = [piranesi, middlemarch];
    await open('m1');
    await press('Pick it back up');
    expect(screen.getByText('What about Piranesi?')).toBeTruthy();
    await press('Cancel');
    expect(pickBackUp).not.toHaveBeenCalled();
    expect(screen.getByRole('button', { name: 'Pick it back up' })).toBeTruthy();
    await press('Pick it back up');
    await press('Set it aside');
    expect(pickBackUp).toHaveBeenCalledWith(db, 'alice', 'm1', { bookId: 'p1', action: 'setAside' });
    expect(screen).toHavePathname('/');
  });

  test('the swap prompt names the book reading now, even one started elsewhere', async () => {
    mockBooks = [middlemarch];
    await open('m1');
    await act(() => mockEmit?.([middlemarch, book('c1', { title: 'Circe', status: 'reading' })]));
    await press('Pick it back up');
    expect(screen.getByText('What about Circe?')).toBeTruthy();
  });

  test('finishing a set-aside book', async () => {
    mockBooks = [middlemarch];
    await open('m1');
    await press('Finished it');
    await press('Save');
    expect(finishBook).toHaveBeenCalledWith(db, 'alice', 'm1', '2026-12-21');
  });

  test('remove asks first', async () => {
    await open('d1');
    await press('Remove');
    expect(screen.getByText("Remove Dune? This can't be undone.")).toBeTruthy();
    await press('Keep it');
    expect(removeBook).not.toHaveBeenCalled();
    await press('Remove');
    await press('Remove');
    expect(removeBook).toHaveBeenCalledWith(db, 'alice', 'd1');
    expect(screen).toHavePathname('/');
  });

  test('a second tap does nothing', async () => {
    mockBooks = [piranesi];
    await open('p1');
    const setAside = screen.getByRole('button', { name: 'Set it aside' });
    await fireEvent.press(setAside);
    await fireEvent.press(setAside);
    expect(setAsideBook).toHaveBeenCalledTimes(1);
  });

  test('a finished book has only Remove', async () => {
    await open('d1');
    expect(screen.getByRole('button', { name: 'Remove' })).toBeTruthy();
    for (const name of ['Finished it', 'Set it aside', 'Pick it back up']) {
      expect(screen.queryByRole('button', { name })).toBeNull();
    }
  });

  test('the reading book can be removed', async () => {
    mockBooks = [piranesi];
    await open('p1');
    expect(screen.getByRole('button', { name: 'Remove' })).toBeTruthy();
    expect(screen.queryByRole('button', { name: 'Pick it back up' })).toBeNull();
  });
});
