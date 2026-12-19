import { fireEvent, render, screen } from '@testing-library/react-native';

import { YearSwitcher } from '@/features/shelf/YearSwitcher';
import { roomFor } from '@/theme/rooms';

const { tokens } = roomFor();
const years = [2024, 2025, 2026];
const onChange = jest.fn();
beforeEach(() => onChange.mockClear());

const renderAt = (year: number) =>
  render(<YearSwitcher years={years} year={year} onChange={onChange} tokens={tokens} />);
const button = (name: string) => screen.getByRole('button', { name });

test('shows the year and moves one year each way', async () => {
  await renderAt(2025);
  expect(screen.getByText('2025')).toBeTruthy();
  await fireEvent.press(button('Previous year'));
  expect(onChange).toHaveBeenLastCalledWith(2024);
  await fireEvent.press(button('Next year'));
  expect(onChange).toHaveBeenLastCalledWith(2026);
});

test.each([
  ['Next year', 2026],
  ['Previous year', 2024],
])('%s stops at %i', async (name, year) => {
  await renderAt(year);
  expect(button(name)).toBeDisabled();
  await fireEvent.press(button(name));
  expect(onChange).not.toHaveBeenCalled();
});
