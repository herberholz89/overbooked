import { fireEvent, renderRouter, screen } from 'expo-router/testing-library';

import { SetAsideList } from '@/features/books/SetAsideList';
import type { Book } from '@/features/books/types';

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

const piranesi = book('p1', { title: 'Piranesi', authors: ['Susanna Clarke'] });
const dune = book('dune1', { title: 'Dune', status: 'reading' });

const renderList = (books: Book[]) =>
  renderRouter({ index: () => <SetAsideList books={books} />, 'book/[id]': () => null }, { initialUrl: '/' });

test('lists set-aside books only', async () => {
  await renderList([
    piranesi,
    book('c1', { title: 'Circe', customTitle: 'Circe (again)' }),
    dune,
    book('f1', { title: 'Done Already', status: 'finished', finishedAt: '2026-01-01', year: 2026 }),
  ]);
  expect(screen.getByText('Set aside')).toBeTruthy();
  expect(screen.getByRole('button', { name: 'Piranesi, set aside' })).toBeTruthy();
  expect(screen.getByText('Susanna Clarke')).toBeTruthy();
  expect(screen.getByRole('button', { name: 'Circe (again), set aside' })).toBeTruthy();
  expect(screen.queryByText('Dune')).toBeNull();
  expect(screen.queryByText('Done Already')).toBeNull();
});

test('has no actions of its own', async () => {
  await renderList([piranesi]);
  for (const name of ['Pick it back up', 'Finished it', 'Remove']) {
    expect(screen.queryByRole('button', { name })).toBeNull();
  }
});

test('tapping one opens its page', async () => {
  await renderList([piranesi]);
  await fireEvent.press(screen.getByRole('button', { name: 'Piranesi, set aside' }));
  expect(screen).toHavePathname('/book/p1');
});

test('shows nothing when no book is set aside', async () => {
  await renderList([dune]);
  expect(screen.queryByText('Set aside')).toBeNull();
});
