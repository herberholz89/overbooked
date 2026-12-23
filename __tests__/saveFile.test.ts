import { canSaveFiles, saveFile } from '@/lib/saveFile';

const globals = ['document', 'navigator', 'matchMedia'] as const;
const originals = globals.map((name) => [name, Object.getOwnPropertyDescriptor(globalThis, name)] as const);
const originalUrl = { create: URL.createObjectURL, revoke: URL.revokeObjectURL };

const setGlobal = (name: string, value: unknown) =>
  Object.defineProperty(globalThis, name, { value, configurable: true, writable: true });

const link = { href: '', download: '', click: jest.fn(), remove: jest.fn() };

/** A browser: `standalone` is the installed app; `share` left out means it can't share files. */
function browser({ standalone, share }: { standalone: boolean; share?: jest.Mock }) {
  setGlobal('document', { createElement: () => link, body: { appendChild: jest.fn() } });
  setGlobal('matchMedia', () => ({ matches: standalone }));
  setGlobal('navigator', share ? { share, canShare: () => true } : {});
}

const failure = (name: string) => Object.assign(new Error(name), { name });

beforeEach(() => {
  jest.useFakeTimers();
  link.click.mockClear();
  link.href = link.download = '';
  URL.createObjectURL = jest.fn(() => 'blob:file');
  URL.revokeObjectURL = jest.fn();
});
afterEach(() => {
  jest.useRealTimers();
  URL.createObjectURL = originalUrl.create;
  URL.revokeObjectURL = originalUrl.revoke;
  for (const [name, original] of originals) {
    if (original) Object.defineProperty(globalThis, name, original);
    else delete (globalThis as Record<string, unknown>)[name];
  }
});

test('the installed app opens the share sheet', async () => {
  const share = jest.fn().mockResolvedValue(undefined);
  browser({ standalone: true, share });
  expect(await saveFile('books.json', '{"a":"é"}')).toBe('done');
  expect(share).toHaveBeenCalledTimes(1);
  const shared = share.mock.calls[0][0];
  expect(Object.keys(shared)).toEqual(['files']);
  expect(shared.files).toHaveLength(1);
  expect(shared.files[0]).toMatchObject({ name: 'books.json', type: 'application/json' });
  expect(await shared.files[0].text()).toBe('{"a":"é"}');
  expect(link.click).not.toHaveBeenCalled();
});

test('the share sheet opens in the same tap', () => {
  const share = jest.fn().mockResolvedValue(undefined);
  browser({ standalone: true, share });
  void saveFile('books.json', '{}');
  // Safari refuses the sheet once anything has been waited for.
  expect(share).toHaveBeenCalledTimes(1);
});

test('closing the share sheet is not an error', async () => {
  browser({ standalone: true, share: jest.fn().mockRejectedValue(failure('AbortError')) });
  expect(await saveFile('books.json', '{}')).toBe('cancelled');
});

test('any other share failure is passed on', async () => {
  browser({ standalone: true, share: jest.fn().mockRejectedValue(failure('NotAllowedError')) });
  await expect(saveFile('books.json', '{}')).rejects.toThrow('NotAllowedError');
});

test('a browser tab downloads the file', async () => {
  const share = jest.fn();
  browser({ standalone: false, share });
  expect(await saveFile('books.json', '{}')).toBe('done');
  expect(link).toMatchObject({ href: 'blob:file', download: 'books.json' });
  expect(link.click).toHaveBeenCalledTimes(1);
  expect(share).not.toHaveBeenCalled();
  // Still there while the browser reads it, then let go.
  expect(URL.revokeObjectURL).not.toHaveBeenCalled();
  jest.advanceTimersByTime(60_000);
  expect(URL.revokeObjectURL).toHaveBeenCalledWith('blob:file');
});

test("an installed app that can't share files downloads instead", async () => {
  browser({ standalone: true });
  expect(await saveFile('books.json', '{}')).toBe('done');
  expect(link.click).toHaveBeenCalledTimes(1);
});

test("can't save files without a document", () => {
  expect(canSaveFiles()).toBe(false);
  browser({ standalone: false });
  expect(canSaveFiles()).toBe(true);
});
