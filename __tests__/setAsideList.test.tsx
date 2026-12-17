import { fireEvent, render, screen } from '@testing-library/react-native';

import { finishBook, pickBackUp, removeBook } from '@/features/books/bookStore';
import { SetAsideList } from '@/features/books/SetAsideList';
import type { Book } from '@/features/books/types';

jest.mock('@/lib/firebase', () => ({ db: { fake: 'db' } }));
jest.mock('@/features/auth/useAuth', () => ({ useAuth: () => ({ user: { uid: 'alice' }, loading: false }) }));
jest.mock('@/features/books/bookStore', () => ({
  pickBackUp: jest.fn(),
  finishBook: jest.fn(),
  removeBook: jest.fn(),
}));

const db = { fake: 'db' };

function book(id: string, overrides: Partial<Book> = {}): Book {
  return {
    id,
    title: id,
    authors: [],
    source: 'manual',
    format: 'print',
    status: 'setAside',
    spine: 'normal',
    addedAt: '2026-11-01T00:00:00.000Z',
    ...overrides,
  };
}

const piranesi = book('p1', { title: 'Piranesi' });
const dune = book('dune1', { title: 'Dune', status: 'reading' });

beforeEach(() => {
  jest.clearAllMocks();
  jest.useFakeTimers().setSystemTime(new Date(2026, 11, 17, 21, 0));
  for (const fn of [pickBackUp, finishBook, removeBook]) (fn as jest.Mock).mockResolvedValue(undefined);
});

afterEach(() => jest.useRealTimers());

const press = (name: string) => fireEvent.press(screen.getByRole('button', { name }));

test('lists only set-aside books, under "Set aside"', async () => {
  await render(
    <SetAsideList
      books={[
        piranesi,
        book('c1', { title: 'Circe', customTitle: 'Circe (again)' }),
        dune,
        book('f1', { title: 'Done Already', status: 'finished', finishedAt: '2026-01-01', year: 2026 }),
      ]}
      readingBook={dune}
    />,
  );
  expect(screen.getByText('Set aside')).toBeTruthy();
  expect(screen.getByText('Piranesi')).toBeTruthy();
  expect(screen.getByText('Circe (again)')).toBeTruthy();
  expect(screen.queryByText('Dune')).toBeNull();
  expect(screen.queryByText('Done Already')).toBeNull();
});

test('renders nothing when there are none', async () => {
  await render(<SetAsideList books={[dune]} readingBook={dune} />);
  expect(screen.queryByText('Set aside')).toBeNull();
});

test('Pick it back up with nothing reading', async () => {
  await render(<SetAsideList books={[piranesi]} readingBook={null} />);
  await press('Pick it back up');
  expect(pickBackUp).toHaveBeenCalledWith(db, 'alice', 'p1', undefined);
});

test('Pick it back up while another is reading asks first', async () => {
  await render(<SetAsideList books={[piranesi, dune]} readingBook={dune} />);
  await press('Pick it back up');
  expect(screen.getByText('What about Dune?')).toBeTruthy();
  expect(screen.getByRole('button', { name: 'I finished it' })).toBeTruthy();
  expect(screen.getByRole('button', { name: 'Cancel' })).toBeTruthy();
  expect(pickBackUp).not.toHaveBeenCalled();
  await press('Set it aside');
  expect(pickBackUp).toHaveBeenCalledWith(db, 'alice', 'p1', { bookId: 'dune1', action: 'setAside' });
});

test('"I finished it" finishes the current book today and picks this one up', async () => {
  await render(<SetAsideList books={[piranesi, dune]} readingBook={dune} />);
  await press('Pick it back up');
  await press('I finished it');
  expect(pickBackUp).toHaveBeenCalledWith(db, 'alice', 'p1', {
    bookId: 'dune1',
    action: 'finish',
    finishedAt: '2026-12-17',
  });
});

test('Cancel in the prompt changes nothing', async () => {
  await render(<SetAsideList books={[piranesi, dune]} readingBook={dune} />);
  await press('Pick it back up');
  await press('Cancel');
  expect(pickBackUp).not.toHaveBeenCalled();
  expect(screen.queryByText('What about Dune?')).toBeNull();
});

test('Finished it asks for the date, defaulting to today', async () => {
  await render(<SetAsideList books={[piranesi]} readingBook={null} />);
  await press('Finished it');
  expect(screen.getByLabelText('Finished on').props.value).toBe('2026-12-17');
  await press('Save');
  expect(finishBook).toHaveBeenCalledWith(db, 'alice', 'p1', '2026-12-17');
});

test('Finished it refuses a future date', async () => {
  await render(<SetAsideList books={[piranesi]} readingBook={null} />);
  await press('Finished it');
  await fireEvent.changeText(screen.getByLabelText('Finished on'), '2027-01-01');
  await press('Save');
  expect(screen.getByText("That date hasn't happened yet.")).toBeTruthy();
  expect(finishBook).not.toHaveBeenCalled();
});

test('Remove asks to confirm', async () => {
  await render(<SetAsideList books={[piranesi]} readingBook={null} />);
  await press('Remove');
  expect(screen.getByText("Remove Piranesi? This can't be undone.")).toBeTruthy();
  expect(removeBook).not.toHaveBeenCalled();
  await press('Remove');
  expect(removeBook).toHaveBeenCalledWith(db, 'alice', 'p1');
});

test('"Keep it" removes nothing', async () => {
  await render(<SetAsideList books={[piranesi]} readingBook={null} />);
  await press('Remove');
  await press('Keep it');
  expect(removeBook).not.toHaveBeenCalled();
  expect(screen.queryByText("Remove Piranesi? This can't be undone.")).toBeNull();
});

test('a double tap on "Pick it back up" picks it up once', async () => {
  await render(<SetAsideList books={[piranesi]} readingBook={null} />);
  const button = screen.getByRole('button', { name: 'Pick it back up' });
  await fireEvent.press(button);
  await fireEvent.press(button);
  expect(pickBackUp).toHaveBeenCalledTimes(1);
});
