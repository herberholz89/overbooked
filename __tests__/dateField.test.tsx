import { fireEvent, render, screen } from '@testing-library/react-native';

import { DateField } from '@/components/DateField';
import { DateField as WebDateField } from '@/components/DateField.web';

test('the native field shows its value and reports typed text', async () => {
  const onChange = jest.fn();
  await render(<DateField label="Finished on" value="2026-12-17" onChange={onChange} max="2026-12-17" />);
  const input = screen.getByLabelText('Finished on');
  expect(input.props.value).toBe('2026-12-17');
  await fireEvent.changeText(input, '2026-12-01');
  expect(onChange).toHaveBeenCalledWith('2026-12-01');
});

// The page itself has no font set, so inheriting one gives the browser's serif default.
test('the web field shows its date in the system font', async () => {
  await render(<WebDateField label="Finished on" value="2026-12-17" onChange={jest.fn()} max="2026-12-17" />);
  expect(screen.getByLabelText('Finished on').props.style.fontFamily).toMatch(/^-apple-system,/);
});

test("the web field's picker starts at the earliest finish date", async () => {
  await render(<WebDateField label="Finished on" value="2026-12-17" onChange={jest.fn()} max="2026-12-17" />);
  expect(screen.getByLabelText('Finished on').props.min).toBe('1900-01-01');
});
