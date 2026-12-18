import { fireEvent, render, screen } from '@testing-library/react-native';

import { DateField } from '@/components/DateField';

test('the native field shows its value and reports typed text', async () => {
  const onChange = jest.fn();
  await render(<DateField label="Finished on" value="2026-12-17" onChange={onChange} max="2026-12-17" />);
  const input = screen.getByLabelText('Finished on');
  expect(input.props.value).toBe('2026-12-17');
  await fireEvent.changeText(input, '2026-12-01');
  expect(onChange).toHaveBeenCalledWith('2026-12-01');
});
