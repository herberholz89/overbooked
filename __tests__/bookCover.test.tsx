import { fireEvent, render, screen } from '@testing-library/react-native';
import { PixelRatio, Text } from 'react-native';

import { BookCover } from '@/components/BookCover';

const saved = 'https://books.google.com/books/content?id=x&printsec=frontcover&img=1&zoom=1&edge=curl&source=gbs_api';

beforeEach(() => jest.spyOn(PixelRatio, 'get').mockReturnValue(3));
afterEach(() => jest.restoreAllMocks());

const uri = (): string => {
  const { source } = screen.getByTestId('cover-image').props;
  return (Array.isArray(source) ? source[0] : source).uri;
};

async function renderCover(url: string) {
  await render(
    <BookCover url={url} width={160} height={240} background="#000" fallback={<Text>generated cover</Text>} />,
  );
}

test('asks for a picture sized for the screen', async () => {
  await renderCover(saved);
  expect(uri()).toContain('fife=w500');
  expect(uri()).not.toContain('edge=curl');
});

test('falls back to the saved picture, then the generated cover', async () => {
  await renderCover(saved);
  await fireEvent(screen.getByTestId('cover-image'), 'error', { nativeEvent: { error: 'gone' } });
  expect(uri()).toBe(saved);
  await fireEvent(screen.getByTestId('cover-image'), 'error', { nativeEvent: { error: 'gone' } });
  expect(screen.queryByTestId('cover-image')).toBeNull();
  expect(screen.getByText('generated cover')).toBeTruthy();
});

test('an Open Library cover that fails at -L shows the saved -M', async () => {
  await renderCover('https://covers.openlibrary.org/b/id/1-M.jpg');
  expect(uri()).toBe('https://covers.openlibrary.org/b/id/1-L.jpg');
  await fireEvent(screen.getByTestId('cover-image'), 'error', { nativeEvent: { error: 'gone' } });
  expect(uri()).toBe('https://covers.openlibrary.org/b/id/1-M.jpg');
});

test('an address that is already the right size fails straight to the generated cover', async () => {
  await renderCover('https://example.com/cover.jpg');
  await fireEvent(screen.getByTestId('cover-image'), 'error', { nativeEvent: { error: 'gone' } });
  expect(screen.getByText('generated cover')).toBeTruthy();
});
