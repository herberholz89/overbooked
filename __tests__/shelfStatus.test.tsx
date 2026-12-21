import { render, screen } from '@testing-library/react-native';

import { ShelfStatus } from '@/features/rewards/ShelfStatus';
import { roomFor } from '@/theme/rooms';

const { tokens } = roomFor();

test('two books toward the streak, with level and books to go', async () => {
  await render(<ShelfStatus finishedInYear={2} finishedThisYear={2} xp={200} tokens={tokens} />);
  expect(screen.getByLabelText('2 of 3 books toward a streak bonus')).toBeTruthy();
  expect(screen.getAllByTestId('pip-filled')).toHaveLength(2);
  expect(screen.getByText('Level 2 · ~3 books to go')).toBeTruthy();
});

test('says "book" in the singular', async () => {
  await render(<ShelfStatus finishedInYear={7} finishedThisYear={7} xp={800} tokens={tokens} />);
  expect(screen.getByText('Level 3 · ~1 book to go')).toBeTruthy();
});

test('no filled pips right after a streak', async () => {
  await render(<ShelfStatus finishedInYear={3} finishedThisYear={3} xp={350} tokens={tokens} />);
  expect(screen.queryAllByTestId('pip-filled')).toHaveLength(0);
  expect(screen.getByLabelText('0 of 3 books toward a streak bonus')).toBeTruthy();
});
