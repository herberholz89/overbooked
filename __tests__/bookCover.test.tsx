import { fireEvent, render, screen } from '@testing-library/react-native';
import { PixelRatio, StyleSheet, Text } from 'react-native';

import { BookCover, fitCover } from '@/components/BookCover';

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

describe('fitCover: the whole picture, in its own shape, as big as fits the space', () => {
  const space = { width: 160, height: 240 };

  test('a book-shaped picture fills the space', () => {
    expect(fitCover(space, { width: 128, height: 192 })).toEqual({ width: 160, height: 240 });
  });

  test('a square picture keeps the width and loses height', () => {
    expect(fitCover(space, { width: 500, height: 500 })).toEqual({ width: 160, height: 160 });
  });

  test('a wide picture keeps the width', () => {
    expect(fitCover(space, { width: 300, height: 200 })).toEqual({ width: 160, height: 160 / 1.5 });
  });

  test('a thinner picture keeps the height', () => {
    expect(fitCover(space, { width: 100, height: 300 })).toEqual({ width: 80, height: 240 });
  });

  test('a picture with no size takes the whole space', () => {
    expect(fitCover(space, { width: 0, height: 0 })).toEqual(space);
  });
});

const frame = () => StyleSheet.flatten(screen.getByTestId('cover-frame').props.style);

test('the cover takes the whole space until its picture loads', async () => {
  await renderCover(saved);
  expect(frame()).toMatchObject({ width: 160, height: 240 });
});

test('a square cover shows whole, in its own shape', async () => {
  await renderCover('https://covers.openlibrary.org/b/id/12544467-M.jpg');
  await fireEvent(screen.getByTestId('cover-image'), 'load', { nativeEvent: { source: { width: 500, height: 489 } } });
  expect(frame()).toMatchObject({ width: 160, height: 160 * (489 / 500) });
  expect(screen.getByTestId('cover-image').props.contentFit).toBe('contain');
});

test('it stands at the bottom of its space, like a book on a shelf', async () => {
  await renderCover(saved);
  expect(StyleSheet.flatten(screen.getByTestId('cover-space').props.style)).toMatchObject({
    width: 160,
    height: 240,
    justifyContent: 'flex-end',
    alignItems: 'center',
  });
});

test('a picture that fails after loading forgets its shape', async () => {
  await renderCover(saved);
  await fireEvent(screen.getByTestId('cover-image'), 'load', { nativeEvent: { source: { width: 500, height: 500 } } });
  await fireEvent(screen.getByTestId('cover-image'), 'error', { nativeEvent: { error: 'gone' } });
  expect(frame()).toMatchObject({ width: 160, height: 240 });
});

test("Open Library's 1 × 1 picture for a missing cover counts as no cover", async () => {
  const blank = () => ({ nativeEvent: { source: { width: 1, height: 1 } } });
  await renderCover('https://covers.openlibrary.org/b/id/1-M.jpg');
  await fireEvent(screen.getByTestId('cover-image'), 'load', blank());
  expect(uri()).toBe('https://covers.openlibrary.org/b/id/1-M.jpg');
  await fireEvent(screen.getByTestId('cover-image'), 'load', blank());
  expect(screen.queryByTestId('cover-image')).toBeNull();
  expect(screen.getByText('generated cover')).toBeTruthy();
});
