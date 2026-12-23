import { sizedCoverUrl } from '@/components/coverUrl';

const google =
  'https://books.google.com/books/content?id=B1hSG45JCX4C&printsec=frontcover&img=1&zoom=1&edge=curl&source=gbs_api';

// zoom=1 stays: without it Google sends "image not available", or a thin strip, for some books that
// have a real cover at zoom=1 (checked 2026-12-22 on 15 results for "dune frank herbert").
test('a Google thumbnail asks for the width, keeping zoom=1', () => {
  expect(sizedCoverUrl(google, 480)).toBe(
    'https://books.google.com/books/content?id=B1hSG45JCX4C&printsec=frontcover&img=1&zoom=1&source=gbs_api&fife=w500',
  );
});

test('a Google address without zoom gets zoom=1', () => {
  expect(sizedCoverUrl('https://books.google.com/books/content?id=x&img=1', 480)).toBe(
    'https://books.google.com/books/content?id=x&img=1&zoom=1&fife=w500',
  );
});

test('widths round up to a hundred', () => {
  expect(sizedCoverUrl(google, 144)).toContain('fife=w200');
  expect(sizedCoverUrl(google, 500)).toContain('fife=w500');
});

test('a googleusercontent publisher cover is sized too', () => {
  expect(sizedCoverUrl('https://books.googleusercontent.com/books/publisher/content?id=x&zoom=1', 480)).toBe(
    'https://books.googleusercontent.com/books/publisher/content?id=x&zoom=1&fife=w500',
  );
});

test('Open Library medium for small, large for big', () => {
  const ol = 'https://covers.openlibrary.org/b/id/8231856-M.jpg';
  expect(sizedCoverUrl(ol, 144)).toBe(ol);
  expect(sizedCoverUrl(ol, 480)).toBe('https://covers.openlibrary.org/b/id/8231856-L.jpg');
  expect(sizedCoverUrl('https://covers.openlibrary.org/b/id/8231856-S.jpg', 480)).toBe(
    'https://covers.openlibrary.org/b/id/8231856-L.jpg',
  );
  expect(sizedCoverUrl('https://covers.openlibrary.org/b/isbn/9780441013593-L.jpg', 144)).toBe(
    'https://covers.openlibrary.org/b/isbn/9780441013593-M.jpg',
  );
});

test('other addresses are left alone', () => {
  expect(sizedCoverUrl('https://example.com/cover.jpg', 480)).toBe('https://example.com/cover.jpg');
  expect(sizedCoverUrl('not a url', 480)).toBe('not a url');
});
