import { act, fireEvent, render, screen } from '@testing-library/react-native';
import { GestureHandlerRootView, State } from 'react-native-gesture-handler';
import { fireGestureHandler, getByGestureTestId } from 'react-native-gesture-handler/jest-utils';

import { decorationById } from '@/features/rewards/decorations';
import { DecorationSheet } from '@/features/shelf/DecorationSheet';

const bookend = decorationById('bookend')!;

async function renderSheet(look = {}, fits = { s: true, m: true, l: false }) {
  const handlers = { onLook: jest.fn(), onRemove: jest.fn(), onClose: jest.fn() };
  await render(
    <GestureHandlerRootView>
      <DecorationSheet visible decoration={bookend} look={look} fits={fits} {...handlers} />
    </GestureHandlerRootView>,
  );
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

describe('swiping', () => {
  beforeEach(() => jest.useFakeTimers());
  afterEach(() => jest.useRealTimers());

  async function swipe(dy: number, velocityY = 0, last: State = State.END) {
    await act(() =>
      fireGestureHandler(getByGestureTestId('decoration-sheet-swipe'), [
        { state: State.BEGAN, translationY: 0, velocityY: 0 },
        { state: State.ACTIVE, translationY: 0, velocityY: 0 },
        { state: State.ACTIVE, translationY: dy, velocityY },
        { state: last, translationY: dy, velocityY },
      ]),
    );
    await act(() => jest.advanceTimersByTime(500));
  }

  test('a swipe down closes it', async () => {
    const { onClose } = await renderSheet();
    await swipe(120);
    expect(onClose).toHaveBeenCalledTimes(1);
  });

  test('a short, quick flick down closes it', async () => {
    const { onClose } = await renderSheet();
    await swipe(30, 900);
    expect(onClose).toHaveBeenCalledTimes(1);
  });

  test.each([
    ['a small, slow drag', 30, 50],
    ['a swipe up', -120, -900],
    ['a long drag flicked back up', 120, -900],
  ])('%s leaves it open', async (_, dy, velocity) => {
    const { onClose } = await renderSheet();
    await swipe(dy, velocity);
    expect(onClose).not.toHaveBeenCalled();
  });

  test('a swipe the phone interrupts leaves it open', async () => {
    const { onClose } = await renderSheet();
    await swipe(120, 0, State.CANCELLED);
    expect(onClose).not.toHaveBeenCalled();
  });

  test("a swipe that starts on a button doesn't press it", async () => {
    // A browser sends the click after the drag ends, as the button moved along under the finger.
    const { onLook, onRemove, onClose } = await renderSheet({ variant: 's' });
    await act(() =>
      fireGestureHandler(getByGestureTestId('decoration-sheet-swipe'), [
        { state: State.BEGAN, translationY: 0, velocityY: 0 },
        { state: State.ACTIVE, translationY: 30, velocityY: 0 },
        { state: State.END, translationY: 30, velocityY: 0 },
      ]),
    );
    await fireEvent.press(screen.getByText('Take off the shelf'));
    await fireEvent.press(screen.getByRole('button', { name: 'Medium' }));
    await fireEvent.press(screen.getByRole('switch', { name: 'Mirror' }));
    await fireEvent.press(screen.getByText('Done'));
    expect(onRemove).not.toHaveBeenCalled();
    expect(onLook).not.toHaveBeenCalled();
    expect(onClose).not.toHaveBeenCalled();

    // A tap after that counts again.
    await act(() => jest.advanceTimersByTime(500));
    await fireEvent.press(screen.getByText('Take off the shelf'));
    expect(onRemove).toHaveBeenCalledTimes(1);
  });
});
