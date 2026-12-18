import { googleBooksUrl, parseGoogleBooks } from '@/features/search/googleBooks';

test('maps a full Google Books volume', () => {
  const json = {
    items: [
      {
        id: 'vol1',
        volumeInfo: {
          title: 'Dune',
          subtitle: 'Deluxe Edition',
          authors: ['Frank Herbert'],
          pageCount: 896,
          industryIdentifiers: [
            { type: 'ISBN_10', identifier: '0593099321' },
            { type: 'ISBN_13', identifier: '9780593099322' },
          ],
          imageLinks: { thumbnail: 'http://books.google.com/books/content?id=vol1&zoom=1' },
        },
      },
    ],
  };
  expect(parseGoogleBooks(json)).toEqual([
    {
      title: 'Dune: Deluxe Edition',
      authors: ['Frank Herbert'],
      pageCount: 896,
      isbn13: '9780593099322',
      coverUrl: 'https://books.google.com/books/content?id=vol1&zoom=1',
      source: 'google',
      sourceId: 'vol1',
    },
  ]);
});

test('a sparse volume gets safe defaults and no empty keys', () => {
  const [book] = parseGoogleBooks({ items: [{ id: 'v2', volumeInfo: { title: 'Untitled Notes', pageCount: 0 } }] });
  expect(book).toEqual({ title: 'Untitled Notes', authors: [], source: 'google', sourceId: 'v2' });
  expect(Object.keys(book)).not.toEqual(expect.arrayContaining(['pageCount']));
});

test('no matches gives an empty list', () => {
  expect(parseGoogleBooks({ kind: 'books#volumes', totalItems: 0 })).toEqual([]);
});

test('skips volumes without a title', () => {
  expect(parseGoogleBooks({ items: [{ id: 'v3', volumeInfo: {} }] })).toEqual([]);
});

test('builds the search URL with and without a key', () => {
  expect(googleBooksUrl('dune herbert', 'k')).toBe(
    'https://www.googleapis.com/books/v1/volumes?q=dune%20herbert&maxResults=20&printType=books&key=k',
  );
  expect(googleBooksUrl('dune herbert')).not.toContain('key=');
});
