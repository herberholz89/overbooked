import { openLibraryUrl, parseOpenLibrary } from '@/features/search/openLibrary';

test('maps an Open Library search doc', () => {
  const json = {
    docs: [
      {
        key: '/works/OL893414W',
        title: 'Dune',
        author_name: ['Frank Herbert'],
        cover_i: 11481354,
        number_of_pages_median: 605,
        isbn: ['0425080021', '9781427202369'],
      },
    ],
  };
  expect(parseOpenLibrary(json)).toEqual([
    {
      title: 'Dune',
      authors: ['Frank Herbert'],
      pageCount: 605,
      isbn13: '9781427202369',
      coverUrl: 'https://covers.openlibrary.org/b/id/11481354-M.jpg',
      source: 'openlibrary',
      sourceId: '/works/OL893414W',
    },
  ]);
});

test('a sparse doc gets safe defaults', () => {
  expect(parseOpenLibrary({ docs: [{ key: '/works/X', title: 'Plain' }] })).toEqual([
    { title: 'Plain', authors: [], source: 'openlibrary', sourceId: '/works/X' },
  ]);
});

test('builds the search URL', () => {
  expect(openLibraryUrl('dune herbert')).toBe(
    'https://openlibrary.org/search.json?q=dune%20herbert&limit=20&fields=key,title,author_name,isbn,number_of_pages_median,cover_i',
  );
});
