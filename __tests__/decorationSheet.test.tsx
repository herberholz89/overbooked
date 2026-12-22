import { fireEvent, render, screen } from '@testing-library/react-native';

import { decorationById } from '@/features/rewards/decorations';
import { DecorationSheet } from '@/features/shelf/DecorationSheet';

const bookend = decorationById('bookend')!;

async function renderSheet(look = {}, fits = { s: true, m: true, l: false }) {
  const handlers = { onLook: jest.fn(), onRemove: jest.fn(), onClose: jest.fn() };
  await render(<DecorationSheet visible decoration={bookend} look={look} fits={fits} {...handlers} />);
  return handlers;
}

test("names the decoration and marks the size it's at", async () => {
  await renderSheet({ variant: 's' });
  expect(screen.getByText('Bookend')).toBeTruthy();
  expect(screen.getByRole('button', { name: 'Small' })).toBeSelected();
  expect(screen.getByRole('button', { name: 'Medium' })).not.toBeSelected();
});

test('medium is the size when none is saved', async () => {
  await renderSheet();
  expect(screen.getByRole('button', { name: 'Medium' })).toBeSelected();
});

test("a size that doesn't fit is disabled", async () => {
  const { onLook } = await renderSheet();
  const large = screen.getByRole('button', { name: 'Large' });
  expect(large).toBeDisabled();
  await fireEvent.press(large);
  expect(onLook).not.toHaveBeenCalled();
  await fireEvent.press(screen.getByRole('button', { name: 'Small' }));
  expect(onLook).toHaveBeenCalledWith({ variant: 's' });
});

test('Mirror toggles', async () => {
  const { onLook } = await renderSheet({ mirrored: true });
  const mirror = screen.getByRole('switch', { name: 'Mirror' });
  expect(mirror).toBeChecked();
  await fireEvent.press(mirror);
  expect(onLook).toHaveBeenCalledWith({ mirrored: false });
});

test('Take off the shelf removes this copy', async () => {
  const { onRemove } = await renderSheet();
  await fireEvent.press(screen.getByText('Take off the shelf'));
  expect(onRemove).toHaveBeenCalledTimes(1);
});

test('Done closes it', async () => {
  const { onClose } = await renderSheet();
  await fireEvent.press(screen.getByText('Done'));
  expect(onClose).toHaveBeenCalledTimes(1);
});
