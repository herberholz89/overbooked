import { fireEvent, render, screen } from '@testing-library/react-native';

import { ManualEntryForm } from '@/features/books/ManualEntryForm';

async function fill(fields: { title?: string; author?: string; pages?: string }) {
  const onSubmit = jest.fn();
  await render(<ManualEntryForm onSubmit={onSubmit} />);
  if (fields.title !== undefined) await fireEvent.changeText(screen.getByLabelText('Title'), fields.title);
  if (fields.author !== undefined) await fireEvent.changeText(screen.getByLabelText('Author'), fields.author);
  if (fields.pages !== undefined) await fireEvent.changeText(screen.getByLabelText('Pages'), fields.pages);
  await fireEvent.press(screen.getByRole('button', { name: 'Continue' }));
  return onSubmit;
}

test('builds a candidate from the fields', async () => {
  const onSubmit = await fill({ title: ' Piranesi ', author: 'Susanna Clarke', pages: '272' });
  expect(onSubmit).toHaveBeenCalledWith({
    title: 'Piranesi',
    authors: ['Susanna Clarke'],
    pageCount: 272,
    source: 'manual',
  });
});

test('splits several authors on commas', async () => {
  const onSubmit = await fill({ title: 'Good Omens', author: 'Terry Pratchett, , Neil Gaiman ' });
  expect(onSubmit.mock.calls[0][0].authors).toEqual(['Terry Pratchett', 'Neil Gaiman']);
});

test('title is required', async () => {
  const onSubmit = await fill({ title: '  ' });
  expect(screen.getByText('Add a title.')).toBeTruthy();
  expect(onSubmit).not.toHaveBeenCalled();
});

test.each(['3.5', '-2', 'abc', '0'])('pages must be a whole number (%s)', async (pages) => {
  const onSubmit = await fill({ title: 'X', pages });
  expect(screen.getByText('Pages should be a whole number, like 320.')).toBeTruthy();
  expect(onSubmit).not.toHaveBeenCalled();
});

test('blank pages are fine', async () => {
  const onSubmit = await fill({ title: 'X', pages: ' ' });
  expect(onSubmit.mock.calls[0][0]).toEqual({ title: 'X', authors: [], source: 'manual' });
  expect(Object.keys(onSubmit.mock.calls[0][0])).not.toContain('pageCount');
});
