import { fireEvent, render, screen } from '@testing-library/react-native';

import { AddToShelf } from '@/features/books/AddToShelf';
import { addFinishedBook, addReadingBook } from '@/features/books/bookStore';
import type { Book, BookCandidate } from '@/features/books/types';

jest.mock('@/lib/firebase', () => ({ db: { fake: 'db' } }));
jest.mock('@/features/auth/useAuth', () => ({ useAuth: () => ({ user: { uid: 'alice' }, loading: false }) }));
jest.mock('@/features/books/bookStore', () => ({
  addFinishedBook: jest.fn(),
  addReadingBook: jest.fn(),
}));

const db = { fake: 'db' };
const candidate: BookCandidate = { title: 'Piranesi', authors: ['Susanna Clarke'], source: 'manual' };
const dune: Book = {
  id: 'dune1',
  title: 'Dune',
  authors: ['Frank Herbert'],
  source: 'google',
  format: 'print',
  status: 'reading',
  spine: 'thick',
  addedAt: '2026-11-01T00:00:00.000Z',
};

const onDone = jest.fn();
const onCancel = jest.fn();

beforeEach(() => {
  jest.clearAllMocks();
  jest.useFakeTimers().setSystemTime(new Date(2026, 11, 17, 21, 0));
  (addFinishedBook as jest.Mock).mockResolvedValue(undefined);
  (addReadingBook as jest.Mock).mockResolvedValue(undefined);
});

afterEach(() => jest.useRealTimers());

async function show(props: { candidate?: BookCandidate; readingBook?: Book | null } = {}) {
  await render(
    <AddToShelf
      candidate={props.candidate ?? candidate}
      readingBook={props.readingBook ?? null}
      onDone={onDone}
      onCancel={onCancel}
    />,
  );
}

const press = (name: string) => fireEvent.press(screen.getByRole('button', { name }));

test('Finished: defaults to today and print, and adds the book', async () => {
  await show();
  await press('Finished');
  await press('Add to shelf');
  expect(addFinishedBook).toHaveBeenCalledWith(db, 'alice', candidate, { format: 'print', finishedAt: '2026-12-17' });
  expect(onDone).toHaveBeenCalled();
});

test('Finished: refuses a future date', async () => {
  await show();
  await press('Finished');
  await fireEvent.changeText(screen.getByLabelText('Finished on'), '2026-12-18');
  await press('Add to shelf');
  expect(screen.getByText("That date hasn't happened yet.")).toBeTruthy();
  expect(addFinishedBook).not.toHaveBeenCalled();
  expect(onDone).not.toHaveBeenCalled();
});

test('Format can be changed', async () => {
  await show();
  await press('Finished');
  await press('Audiobook');
  await press('Add to shelf');
  expect((addFinishedBook as jest.Mock).mock.calls[0][3]).toEqual(expect.objectContaining({ format: 'audiobook' }));
});

test('Pages can be filled in when the result has none', async () => {
  await show();
  await press('Finished');
  await fireEvent.changeText(screen.getByLabelText('Pages'), '350');
  await press('Add to shelf');
  expect((addFinishedBook as jest.Mock).mock.calls[0][3]).toEqual(expect.objectContaining({ pageCount: 350 }));
});

test('Pages must be a whole number', async () => {
  await show();
  await press('Finished');
  await fireEvent.changeText(screen.getByLabelText('Pages'), '12.5');
  await press('Add to shelf');
  expect(screen.getByText('Pages should be a whole number, like 320.')).toBeTruthy();
  expect(addFinishedBook).not.toHaveBeenCalled();
});

test('Reading now with nothing reading adds it as reading', async () => {
  await show();
  await press('Reading now');
  await press('Add to shelf');
  expect(addReadingBook).toHaveBeenCalledWith(db, 'alice', candidate, { format: 'print' }, undefined);
  expect(onDone).toHaveBeenCalled();
});

test('Reading now while another book is reading asks about it', async () => {
  await show({ readingBook: dune });
  await press('Reading now');
  await press('Add to shelf');
  expect(screen.getByText('What about Dune?')).toBeTruthy();
  expect(screen.getByRole('button', { name: 'I finished it' })).toBeTruthy();
  expect(screen.getByRole('button', { name: 'Set it aside' })).toBeTruthy();
  expect(screen.getByRole('button', { name: 'Cancel' })).toBeTruthy();
  expect(addReadingBook).not.toHaveBeenCalled();
});

test('the prompt uses the current book’s custom name', async () => {
  await show({ readingBook: { ...dune, customTitle: 'The spice one' } });
  await press('Reading now');
  await press('Add to shelf');
  expect(screen.getByText('What about The spice one?')).toBeTruthy();
});

test('"I finished it" finishes the current book (date defaults to today) and starts the new one', async () => {
  await show({ readingBook: dune });
  await press('Reading now');
  await press('Add to shelf');
  await press('I finished it');
  expect(addReadingBook).toHaveBeenCalledWith(db, 'alice', candidate, { format: 'print' }, {
    bookId: 'dune1',
    action: 'finish',
    finishedAt: '2026-12-17',
  });
  expect(onDone).toHaveBeenCalled();
});

test('"Set it aside" sets the current book aside and starts the new one', async () => {
  await show({ readingBook: dune });
  await press('Reading now');
  await press('Add to shelf');
  await press('Set it aside');
  expect(addReadingBook).toHaveBeenCalledWith(db, 'alice', candidate, { format: 'print' }, {
    bookId: 'dune1',
    action: 'setAside',
  });
});

test('Cancel changes nothing', async () => {
  await show({ readingBook: dune });
  await press('Reading now');
  await press('Add to shelf');
  await press('Cancel');
  expect(addReadingBook).not.toHaveBeenCalled();
  expect(onDone).not.toHaveBeenCalled();
  expect(screen.queryByText('What about Dune?')).toBeNull();
  expect(screen.getByRole('button', { name: 'Add to shelf' })).toBeTruthy();
});

test('does not wait for the server before going back', async () => {
  (addFinishedBook as jest.Mock).mockReturnValue(new Promise(() => {}));
  await show();
  await press('Finished');
  await press('Add to shelf');
  expect(onDone).toHaveBeenCalled();
});

test('"Pick a different book" cancels', async () => {
  await show();
  await press('Pick a different book');
  expect(onCancel).toHaveBeenCalled();
});
