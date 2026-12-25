import { fireEvent, render, screen } from '@testing-library/react-native';
import { StyleSheet } from 'react-native';

import { ColorPickerButton } from '@/components/ColorPickerButton.web';
import { SpineColorField } from '@/features/books/SpineColorField';
import type { Book } from '@/features/books/types';
import { spineColor } from '@/features/shelf/spineColor';
import { roomFor } from '@/theme/rooms';

// The book page as the web app has it; the native button is checked on its own below.
jest.mock('@/components/ColorPickerButton', () => jest.requireActual('@/components/ColorPickerButton.web'));
const { ColorPickerButton: NativeColorPickerButton } = jest.requireActual('@/components/ColorPickerButton');

const MUSTARD = '#e8c33a';
const input = () => screen.getByLabelText('Any color');
const slideTo = (value: string) => fireEvent(input(), 'change', { target: { value } });

describe('the web button', () => {
  const button = (onPick: (color: string) => void, value = MUSTARD) => (
    <ColorPickerButton label="Any color" value={value} selected={false} onPick={onPick} />
  );

  test('opens on the current color, also after an earlier pick', async () => {
    const { rerender } = await render(button(jest.fn()));
    expect(input().props).toEqual(expect.objectContaining({ type: 'color', value: MUSTARD }));
    await slideTo('#123456');
    await fireEvent(input(), 'blur');
    await rerender(button(jest.fn(), '#2563a8'));
    expect(input().props.value).toBe('#2563a8');
  });

  test('a color saved on another device leaves an open picker alone', async () => {
    const onPick = jest.fn();
    const { rerender } = await render(button(onPick));
    await slideTo('#111111');
    await rerender(button(onPick, '#2563a8'));
    expect(onPick).not.toHaveBeenCalled();
    expect(input().props.value).toBe('#111111');
    await slideTo('#222222');
    await fireEvent(input(), 'blur');
    expect(onPick.mock.calls).toEqual([['#222222']]);
  });

  test('the button shows the color while choosing', async () => {
    await render(button(jest.fn()));
    expect(screen.queryByTestId('picked-color')).toBeNull();
    await slideTo('#123456');
    expect(StyleSheet.flatten(screen.getByTestId('picked-color').props.style).backgroundColor).toBe('#123456');
  });

  // iOS reports every color passed over, and leaves the field only when the picker closes.
  test('sliding through colors reports only the last one, on closing', async () => {
    const onPick = jest.fn();
    await render(button(onPick));
    for (const color of ['#111111', '#222222', '#ABCDEF']) await slideTo(color);
    expect(onPick).not.toHaveBeenCalled();
    await fireEvent(input(), 'blur');
    expect(onPick.mock.calls).toEqual([['#abcdef']]);
    await fireEvent(input(), 'blur');
    expect(onPick).toHaveBeenCalledTimes(1);
  });

  test('closing without choosing reports nothing', async () => {
    const onPick = jest.fn();
    const { unmount } = await render(button(onPick));
    await fireEvent(input(), 'blur');
    await unmount();
    expect(onPick).not.toHaveBeenCalled();
  });

  test('a color chosen just before leaving the page is kept', async () => {
    const onPick = jest.fn();
    const { unmount } = await render(button(onPick));
    await slideTo('#123456');
    await unmount();
    expect(onPick.mock.calls).toEqual([['#123456']]);
  });
});

test('native has no color picker yet, so no button', async () => {
  await render(<NativeColorPickerButton label="Any color" value={MUSTARD} selected={false} onPick={jest.fn()} />);
  expect(screen.queryByText('Any color…')).toBeNull();
});

describe('on the book page', () => {
  const book: Book = {
    id: 'd1',
    title: 'Dune',
    authors: [],
    source: 'manual',
    format: 'print',
    status: 'finished',
    spine: 'normal',
    addedAt: '2026-11-01T00:00:00.000Z',
  };
  const original = spineColor('d1', roomFor().tokens.spineColors);

  test('any color can be picked, starting from the current one', async () => {
    const onChange = jest.fn();
    await render(<SpineColorField book={book} onChange={onChange} />);
    expect(input().props.value).toBe(original);
    await slideTo('#123456');
    await fireEvent(input(), 'blur');
    expect(onChange.mock.calls).toEqual([['#123456']]);
  });

  test('picking the original color goes back to it', async () => {
    const onChange = jest.fn();
    await render(<SpineColorField book={{ ...book, customColor: '#123456' }} onChange={onChange} />);
    await slideTo(original);
    await fireEvent(input(), 'blur');
    expect(onChange.mock.calls).toEqual([[null]]);
  });

  test('a color that is no swatch shows on the button', async () => {
    const { rerender } = await render(<SpineColorField book={book} onChange={jest.fn()} />);
    expect(screen.queryByTestId('picked-color')).toBeNull();
    await rerender(<SpineColorField book={{ ...book, customColor: '#123456' }} onChange={jest.fn()} />);
    expect(screen.getByTestId('picked-color')).toBeTruthy();
  });
});
