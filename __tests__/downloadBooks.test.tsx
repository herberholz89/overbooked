import { router } from 'expo-router';
import { Tabs } from 'expo-router/js-tabs';
import { act, fireEvent, renderRouter, screen } from 'expo-router/testing-library';
import { Text } from 'react-native';

import { readBackup, type Backup } from '@/features/profile/backup';
import { DownloadBooks, READ_LIMIT_MS } from '@/features/profile/DownloadBooks';
import { isOffline } from '@/lib/network';
import { canSaveFiles, saveFile } from '@/lib/saveFile';

jest.mock('@/lib/firebase', () => ({ db: 'db' }));
jest.mock('@/lib/network', () => ({ isOffline: jest.fn() }));
jest.mock('@/lib/saveFile', () => ({ canSaveFiles: jest.fn(), saveFile: jest.fn() }));
jest.mock('@/features/profile/backup', () => ({
  readBackup: jest.fn(),
  backupFileName: () => 'overbooked-2026-12-23.json',
}));

const backup: Backup = {
  app: 'overbooked',
  version: 1,
  exportedAt: '2026-12-23T12:00:00.000Z',
  profile: { displayName: 'Alice' },
  books: [{ id: 'b1', title: 'Émile' }],
  shelves: [{ id: '2026', year: 2026 }],
};

let logged: jest.SpyInstance;
beforeEach(() => {
  jest.mocked(isOffline).mockReturnValue(false);
  jest.mocked(canSaveFiles).mockReturnValue(true);
  jest.mocked(readBackup).mockReset().mockResolvedValue(backup);
  jest.mocked(saveFile).mockReset().mockResolvedValue('done');
  logged = jest.spyOn(console, 'error').mockImplementation(() => {});
});
afterEach(() => logged.mockRestore());

// Footer screens stay mounted when the reader leaves them, so this uses real tabs.
const show = () =>
  renderRouter(
    {
      _layout: () => (
        <Tabs>
          <Tabs.Screen name="profile" />
          <Tabs.Screen name="elsewhere" />
        </Tabs>
      ),
      profile: () => <DownloadBooks uid="alice" />,
      elsewhere: () => <Text>Elsewhere</Text>,
    },
    { initialUrl: '/profile' },
  );
const button = (name: string) => screen.queryByRole('button', { name });
const press = (name: string) => fireEvent.press(screen.getByRole('button', { name }));
const goTo = (path: '/profile' | '/elsewhere') => act(async () => router.navigate(path as never));

test('gets the books, then saves the file', async () => {
  await show();
  expect(screen.getByText('Saves a copy of your books, shelves and decorations to a file.')).toBeTruthy();
  await press('Download my books');
  expect(readBackup).toHaveBeenCalledWith('db', 'alice', expect.any(Date));
  expect(saveFile).not.toHaveBeenCalled();
  await press('Save the file');
  const [name, text] = jest.mocked(saveFile).mock.calls[0];
  expect(name).toBe('overbooked-2026-12-23.json');
  expect(JSON.parse(text)).toEqual(backup);
  expect(button('Download my books')).toBeTruthy();
});

test('says it is getting the books, with no button to press twice', async () => {
  jest.mocked(readBackup).mockReturnValue(new Promise(() => {}));
  await show();
  await press('Download my books');
  expect(screen.getByText('Getting your books…')).toBeTruthy();
  expect(button('Download my books')).toBeNull();
  expect(button('Save the file')).toBeNull();
});

test('offline says it needs a connection', async () => {
  jest.mocked(isOffline).mockReturnValue(true);
  await show();
  await press('Download my books');
  expect(screen.getByText('Downloading needs a connection.')).toBeTruthy();
  expect(button('Download my books')).toBeTruthy();
  expect(readBackup).not.toHaveBeenCalled();
});

test('a failed read can be tried again', async () => {
  jest.mocked(readBackup).mockRejectedValueOnce(new Error('unavailable'));
  await show();
  await press('Download my books');
  expect(screen.getByText("Couldn't get your books. Try again in a moment.")).toBeTruthy();
  await press('Download my books');
  expect(button('Save the file')).toBeTruthy();
  expect(screen.queryByText(/Couldn't/)).toBeNull();
});

test('a read that stalls gives up, and can be tried again', async () => {
  let finish!: (b: Backup) => void;
  jest.mocked(readBackup).mockReturnValueOnce(new Promise((resolve) => (finish = resolve)));
  await show();
  jest.useFakeTimers();
  try {
    await press('Download my books');
    await act(async () => jest.advanceTimersByTime(READ_LIMIT_MS - 1));
    expect(screen.getByText('Getting your books…')).toBeTruthy();
    await act(async () => jest.advanceTimersByTime(1));
    expect(screen.getByText("Couldn't get your books. Try again in a moment.")).toBeTruthy();
    // The stalled read coming back later changes nothing.
    await act(async () => finish(backup));
    expect(button('Save the file')).toBeNull();
    await press('Download my books');
    expect(button('Save the file')).toBeTruthy();
  } finally {
    jest.useRealTimers();
  }
});

test('closing the share sheet keeps the file ready', async () => {
  jest.mocked(saveFile).mockResolvedValue('cancelled');
  await show();
  await press('Download my books');
  await press('Save the file');
  expect(button('Save the file')).toBeTruthy();
  expect(screen.queryByText(/Couldn't/)).toBeNull();
});

test('a failed save can be tried again', async () => {
  jest.mocked(saveFile).mockRejectedValueOnce(new Error('no'));
  await show();
  await press('Download my books');
  await press('Save the file');
  expect(screen.getByText("Couldn't save the file. Try again.")).toBeTruthy();
  await press('Save the file');
  expect(button('Download my books')).toBeTruthy();
  expect(screen.queryByText(/Couldn't/)).toBeNull();
});

test('leaving Profile drops the prepared file', async () => {
  await show();
  await press('Download my books');
  expect(button('Save the file')).toBeTruthy();
  await goTo('/elsewhere');
  await goTo('/profile');
  expect(button('Download my books')).toBeTruthy();
  expect(button('Save the file')).toBeNull();
});

test('a read that finishes after leaving is ignored', async () => {
  let finish!: (b: Backup) => void;
  jest.mocked(readBackup).mockReturnValue(new Promise((resolve) => (finish = resolve)));
  await show();
  await press('Download my books');
  await goTo('/elsewhere');
  await act(async () => finish(backup));
  await goTo('/profile');
  expect(button('Download my books')).toBeTruthy();
  expect(button('Save the file')).toBeNull();
});

test("no button where files can't be saved", async () => {
  jest.mocked(canSaveFiles).mockReturnValue(false);
  await show();
  expect(button('Download my books')).toBeNull();
  expect(screen.queryByText(/Saves a copy/)).toBeNull();
});
